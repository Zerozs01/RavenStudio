use crate::db::env_guard::EnvironmentGuard;
use chrono::Local;
use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashSet;
use std::fs::{self, File};
use std::io::Write;
use std::path::{Path, PathBuf};
use zip::write::SimpleFileOptions;
use zip::CompressionMethod;
use zip::ZipWriter;

pub const MAX_BACKUP_RETENTION: usize = 30;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupReport {
    pub backup_dir: String,
    pub db_backup_path: String,
    pub db_backup_bytes: u64,
    pub md_zip_path: String,
    pub md_zip_bytes: u64,
    pub exported_docs: usize,
    pub pruned_count: usize,
    pub created_at: String,
}

/// Runs an atomic SQLite `VACUUM INTO` snapshot + Markdown Zip export,
/// verifies both artifacts are > 0 bytes, and enforces retention of 30 sets.
pub fn create_atomic_backup(conn: &Connection, dest_dir: &Path) -> Result<BackupReport, String> {
    // Hard Dev/Prod Isolation Guard: prevent Dev mode from writing or pruning in Prod paths
    EnvironmentGuard::validate_vault_path(dest_dir)?;

    fs::create_dir_all(dest_dir)
        .map_err(|e| format!("Failed to create backup directory '{}': {}", dest_dir.display(), e))?;

    let timestamp = Local::now().format("%Y%m%d_%H%M%S_%3f").to_string();
    let db_filename = format!("raven_backup_{}.db", timestamp);
    let zip_filename = format!("raven_markdown_{}.zip", timestamp);

    let db_backup_path = dest_dir.join(&db_filename);
    let md_zip_path = dest_dir.join(&zip_filename);

    // 1. Atomic SQLite VACUUM INTO (safe during active WAL mode)
    let escaped_path = db_backup_path
        .to_string_lossy()
        .replace('\'', "''");
    let vacuum_sql = format!("VACUUM INTO '{}'", escaped_path);
    conn.execute(&vacuum_sql, [])
        .map_err(|e| format!("Atomic VACUUM INTO failed: {}", e))?;

    let db_meta = fs::metadata(&db_backup_path)
        .map_err(|e| format!("Failed to stat DB backup '{}': {}", db_backup_path.display(), e))?;
    if db_meta.len() == 0 {
        return Err("DB backup verification failed: file size is 0 bytes".to_string());
    }

    // 2. Export documents as Markdown inside a Zip archive
    let exported_docs = export_markdown_zip(conn, &md_zip_path)?;
    let zip_meta = fs::metadata(&md_zip_path)
        .map_err(|e| format!("Failed to stat Markdown Zip '{}': {}", md_zip_path.display(), e))?;
    if zip_meta.len() == 0 {
        return Err("Markdown Zip verification failed: file size is 0 bytes".to_string());
    }

    // 3. Enforce retention (keep newest MAX_BACKUP_RETENTION of each kind)
    let pruned_db = enforce_retention(dest_dir, "raven_backup_", ".db", MAX_BACKUP_RETENTION)?;
    let pruned_zip = enforce_retention(dest_dir, "raven_markdown_", ".zip", MAX_BACKUP_RETENTION)?;

    Ok(BackupReport {
        backup_dir: dest_dir.to_string_lossy().to_string(),
        db_backup_path: db_backup_path.to_string_lossy().to_string(),
        db_backup_bytes: db_meta.len(),
        md_zip_path: md_zip_path.to_string_lossy().to_string(),
        md_zip_bytes: zip_meta.len(),
        exported_docs,
        pruned_count: pruned_db + pruned_zip,
        created_at: timestamp,
    })
}

fn export_markdown_zip(conn: &Connection, zip_path: &Path) -> Result<usize, String> {
    let file = File::create(zip_path)
        .map_err(|e| format!("Failed to create zip '{}': {}", zip_path.display(), e))?;
    let mut zip = ZipWriter::new(file);
    let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);

    let mut count = 0usize;
    let has_docs: bool = conn
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='documents')",
            [],
            |r| r.get(0),
        )
        .unwrap_or(false);

    if has_docs {
        let has_manuscript_col: bool = conn
            .prepare("PRAGMA table_info(documents)")
            .and_then(|mut s| {
                let names: Vec<String> = s
                    .query_map([], |row| row.get::<_, String>(1))?
                    .flatten()
                    .collect();
                Ok(names.iter().any(|n| n == "manuscript"))
            })
            .unwrap_or(false);

        let sql = if has_manuscript_col {
            "SELECT id, title, content, manuscript, type FROM documents WHERE id IS NOT NULL"
        } else {
            "SELECT id, title, content, '' as manuscript, type FROM documents WHERE id IS NOT NULL"
        };

        let mut stmt = conn
            .prepare(sql)
            .map_err(|e| format!("Failed to query documents for markdown export: {}", e))?;

        let rows = stmt
            .query_map([], |row| {
                let id: String = row.get(0)?;
                let title: String = row.get::<_, Option<String>>(1)?.unwrap_or_else(|| "Untitled".to_string());
                let content: String = row.get::<_, Option<String>>(2)?.unwrap_or_default();
                let manuscript: String = row.get::<_, Option<String>>(3)?.unwrap_or_default();
                let doc_type: String = row.get::<_, Option<String>>(4)?.unwrap_or_else(|| "document".to_string());
                Ok((id, title, content, manuscript, doc_type))
            })
            .map_err(|e| e.to_string())?;

        let mut used_entries: HashSet<String> = HashSet::new();
        for row in rows.flatten() {
            let (id, title, content, manuscript, doc_type) = row;
            let safe_type = sanitize_filename(&doc_type);
            let safe_title = sanitize_filename(&title);
            let safe_id = sanitize_filename(&id);
            let mut entry_name = format!("{}/{}_{}.md", safe_type, safe_title, safe_id);

            let mut suffix = 1usize;
            while used_entries.contains(&entry_name) {
                entry_name = format!("{}/{}_{}_{}.md", safe_type, safe_title, safe_id, suffix);
                suffix += 1;
            }
            used_entries.insert(entry_name.clone());

            let rendered_manuscript = render_manuscript_markdown(&manuscript);
            let mut md_body = format!("# {}\n\n", title);
            if !content.trim().is_empty() {
                md_body.push_str(&content);
                md_body.push_str("\n\n");
            }
            if !rendered_manuscript.is_empty() {
                md_body.push_str(&rendered_manuscript);
            }

            zip.start_file(entry_name, options)
                .map_err(|e| format!("Zip start_file error: {}", e))?;
            zip.write_all(md_body.as_bytes())
                .map_err(|e| format!("Zip write error: {}", e))?;
            count += 1;
        }
    }

    if count == 0 {
        zip.start_file("README.md", options)
            .map_err(|e| format!("Zip start_file error: {}", e))?;
        zip.write_all(b"# RavenStudio Backup\n\nNo documents found at backup time.\n")
            .map_err(|e| format!("Zip write error: {}", e))?;
    }

    zip.finish()
        .map_err(|e| format!("Failed to finalize zip: {}", e))?;

    Ok(count)
}

fn render_manuscript_markdown(raw_manuscript: &str) -> String {
    let trimmed = raw_manuscript.trim();
    if trimmed.is_empty() {
        return String::new();
    }
    let parsed: Value = match serde_json::from_str(trimmed) {
        Ok(v) => v,
        Err(_) => return String::new(),
    };

    let mut out = String::new();
    let chapters = parsed
        .as_array()
        .or_else(|| parsed.get("chapters").and_then(|v| v.as_array()));

    if let Some(ch_list) = chapters {
        for (idx, ch) in ch_list.iter().enumerate() {
            let ch_title = ch
                .get("title")
                .and_then(|v| v.as_str())
                .unwrap_or("Chapter");
            out.push_str(&format!("## {}. {}\n\n", idx + 1, ch_title));
            if let Some(scenes) = ch.get("scenes").and_then(|v| v.as_array()) {
                for sc in scenes {
                    let sc_title = sc
                        .get("title")
                        .and_then(|v| v.as_str())
                        .unwrap_or("Scene");
                    let sc_content = sc
                        .get("content")
                        .and_then(|v| v.as_str())
                        .unwrap_or("");
                    out.push_str(&format!("### {}\n\n{}\n\n", sc_title, sc_content));
                }
            }
        }
    }
    out
}

fn sanitize_filename(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|c| match c {
            '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '_',
            c if c.is_control() => '_',
            _ => c,
        })
        .collect();
    let trimmed = cleaned.trim();
    if trimmed.is_empty() || trimmed == "." || trimmed == ".." {
        "untitled".to_string()
    } else {
        trimmed.chars().take(64).collect()
    }
}

fn enforce_retention(
    dir: &Path,
    prefix: &str,
    suffix: &str,
    max_keep: usize,
) -> Result<usize, String> {
    let mut matching: Vec<(String, PathBuf)> = Vec::new();
    let entries = fs::read_dir(dir)
        .map_err(|e| format!("Failed to read backup dir '{}': {}", dir.display(), e))?;

    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_file() {
            if let Some(name) = path.file_name().and_then(|n| n.to_str()) {
                if name.starts_with(prefix) && name.ends_with(suffix) {
                    matching.push((name.to_string(), path));
                }
            }
        }
    }

    // Filenames contain YYYYMMDD_HHMMSS_mmm so lexicographical sort = chronological order
    matching.sort_by(|a, b| a.0.cmp(&b.0));

    let mut pruned = 0usize;
    if matching.len() > max_keep {
        let remove_count = matching.len() - max_keep;
        for (_, path) in matching.into_iter().take(remove_count) {
            if fs::remove_file(&path).is_ok() {
                pruned += 1;
            }
        }
    }
    Ok(pruned)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;

    fn temp_test_dir(name: &str) -> PathBuf {
        let dir = env::temp_dir().join(format!("raven_test_{}_{}", name, std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn test_vacuum_into_succeeds_under_active_wal_mode() {
        let dir = temp_test_dir("wal_vacuum");
        let db_path = dir.join("raven.db");
        let backup_dir = dir.join("backups");

        let conn = Connection::open(&db_path).unwrap();
        conn.pragma_update(None, "journal_mode", "WAL").unwrap();
        conn.execute_batch(
            "CREATE TABLE documents (id TEXT PRIMARY KEY, title TEXT, content TEXT, manuscript TEXT, type TEXT);
             INSERT INTO documents (id, title, content, manuscript, type) VALUES ('doc-1', 'Chapter 1', 'Hello Raven', '{\"chapters\":[{\"title\":\"Ch1\",\"scenes\":[{\"title\":\"Sc1\",\"content\":\"Scene text\"}]}]}', 'scene');",
        )
        .unwrap();

        let report = create_atomic_backup(&conn, &backup_dir).expect("Atomic backup should succeed in WAL mode");
        assert!(report.db_backup_bytes > 0, "DB backup must be > 0 bytes");
        assert!(report.md_zip_bytes > 0, "Markdown zip must be > 0 bytes");
        assert_eq!(report.exported_docs, 1);

        // Verify backed-up SQLite DB is readable and has the row
        let backup_conn = Connection::open(&report.db_backup_path).unwrap();
        let title: String = backup_conn
            .query_row("SELECT title FROM documents WHERE id = 'doc-1'", [], |r| r.get(0))
            .unwrap();
        assert_eq!(title, "Chapter 1");

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_backup_retention_keeps_max_30() {
        let dir = temp_test_dir("retention");
        for i in 0..35 {
            let p = dir.join(format!("raven_backup_20260101_0000{:02}_000.db", i));
            fs::write(&p, b"dummy").unwrap();
        }

        let pruned = enforce_retention(&dir, "raven_backup_", ".db", MAX_BACKUP_RETENTION).unwrap();
        assert_eq!(pruned, 5);

        let remaining = fs::read_dir(&dir).unwrap().count();
        assert_eq!(remaining, 30);

        let _ = fs::remove_dir_all(&dir);
    }
}
