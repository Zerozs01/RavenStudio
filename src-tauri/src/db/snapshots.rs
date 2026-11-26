use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::time::{SystemTime, UNIX_EPOCH};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SnapshotMeta {
    pub id: String,
    pub target_type: String,
    pub target_id: String,
    pub label: Option<String>,
    pub trigger_source: String,
    pub content_hash: String,
    pub word_count: i64,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateSnapshotResult {
    pub created: bool,
    pub deduplicated: bool,
    pub id: String,
    pub content_hash: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiffLine {
    pub kind: String, // "same" | "added" | "removed"
    pub text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SnapshotDiffResult {
    pub snapshot_id: String,
    pub label: Option<String>,
    pub created_at: i64,
    pub lines: Vec<DiffLine>,
    pub added_count: usize,
    pub removed_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RestoreSnapshotResult {
    pub success: bool,
    pub restored_id: String,
    pub pre_restore_snapshot_id: String,
    pub content_snapshot: String,
}

pub fn compute_content_hash(content: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(content.as_bytes());
    hex::encode(hasher.finalize())
}

fn now_millis() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn count_words(content: &str) -> i64 {
    content.split_whitespace().count() as i64
}

/// Creates a snapshot in `document_snapshots`.
/// Deduplicates against the latest snapshot for `(target_type, target_id)` using SHA-256 `content_hash`.
pub fn create_snapshot(
    conn: &Connection,
    target_type: &str,
    target_id: &str,
    label: Option<&str>,
    trigger_source: &str,
    content_snapshot: &str,
    word_count: Option<i64>,
) -> Result<CreateSnapshotResult, String> {
    let content_hash = compute_content_hash(content_snapshot);

    // Dedup check against latest snapshot for this target
    let latest: Option<(String, String)> = conn
        .query_row(
            "SELECT id, content_hash FROM document_snapshots
             WHERE target_type = ? AND target_id = ?
             ORDER BY created_at DESC LIMIT 1",
            params![target_type, target_id],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .optional()
        .map_err(|e| format!("Failed to check latest snapshot: {e}"))?;

    if let Some((existing_id, existing_hash)) = latest {
        if existing_hash == content_hash && trigger_source != "pre_restore" {
            return Ok(CreateSnapshotResult {
                created: false,
                deduplicated: true,
                id: existing_id,
                content_hash,
            });
        }
    }

    let id = Uuid::now_v7().to_string();
    let wc = word_count.unwrap_or_else(|| count_words(content_snapshot));
    let created_at = now_millis();

    conn.execute(
        "INSERT INTO document_snapshots
         (id, target_type, target_id, label, trigger_source, content_hash, content_snapshot, word_count, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        params![
            id,
            target_type,
            target_id,
            label,
            trigger_source,
            content_hash,
            content_snapshot,
            wc,
            created_at
        ],
    )
    .map_err(|e| format!("Failed to insert snapshot: {e}"))?;

    Ok(CreateSnapshotResult {
        created: true,
        deduplicated: false,
        id,
        content_hash,
    })
}

pub fn list_snapshots(
    conn: &Connection,
    target_type: &str,
    target_id: &str,
    limit: usize,
) -> Result<Vec<SnapshotMeta>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, target_type, target_id, label, trigger_source, content_hash, word_count, created_at
             FROM document_snapshots
             WHERE target_type = ? AND target_id = ?
             ORDER BY created_at DESC
             LIMIT ?",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map(params![target_type, target_id, limit as i64], |row| {
            Ok(SnapshotMeta {
                id: row.get(0)?,
                target_type: row.get(1)?,
                target_id: row.get(2)?,
                label: row.get(3)?,
                trigger_source: row.get(4)?,
                content_hash: row.get(5)?,
                word_count: row.get(6)?,
                created_at: row.get(7)?,
            })
        })
        .map_err(|e| e.to_string())?;

    Ok(rows.flatten().collect())
}

pub fn get_snapshot_diff(
    conn: &Connection,
    snapshot_id: &str,
    current_content: &str,
) -> Result<SnapshotDiffResult, String> {
    let (label, created_at, snapshot_content): (Option<String>, i64, String) = conn
        .query_row(
            "SELECT label, created_at, content_snapshot FROM document_snapshots WHERE id = ?",
            params![snapshot_id],
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
        )
        .map_err(|e| format!("Snapshot '{}' not found: {}", snapshot_id, e))?;

    let old_lines: Vec<&str> = snapshot_content.lines().collect();
    let new_lines: Vec<&str> = current_content.lines().collect();
    let diff = compute_line_diff(&old_lines, &new_lines);

    let added_count = diff.iter().filter(|l| l.kind == "added").count();
    let removed_count = diff.iter().filter(|l| l.kind == "removed").count();

    Ok(SnapshotDiffResult {
        snapshot_id: snapshot_id.to_string(),
        label,
        created_at,
        lines: diff,
        added_count,
        removed_count,
    })
}

/// Restores a snapshot after forcibly creating a `pre_restore` safety snapshot of `current_content`.
pub fn restore_snapshot(
    conn: &Connection,
    snapshot_id: &str,
    current_content: &str,
) -> Result<RestoreSnapshotResult, String> {
    let (target_type, target_id, content_snapshot): (String, String, String) = conn
        .query_row(
            "SELECT target_type, target_id, content_snapshot FROM document_snapshots WHERE id = ?",
            params![snapshot_id],
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
        )
        .map_err(|e| format!("Snapshot '{}' not found: {}", snapshot_id, e))?;

    // Mandatory Pre-Restore Safety Net (Negative Constraint #4)
    let safety = create_snapshot(
        conn,
        &target_type,
        &target_id,
        Some("Auto-saved before restore"),
        "pre_restore",
        current_content,
        None,
    )?;

    Ok(RestoreSnapshotResult {
        success: true,
        restored_id: snapshot_id.to_string(),
        pre_restore_snapshot_id: safety.id,
        content_snapshot,
    })
}

/// Simple LCS-based line diff for text comparison.
fn compute_line_diff(old_lines: &[&str], new_lines: &[&str]) -> Vec<DiffLine> {
    let m = old_lines.len();
    let n = new_lines.len();
    let mut dp = vec![vec![0usize; n + 1]; m + 1];

    for i in (0..m).rev() {
        for j in (0..n).rev() {
            if old_lines[i] == new_lines[j] {
                dp[i][j] = dp[i + 1][j + 1] + 1;
            } else {
                dp[i][j] = dp[i + 1][j].max(dp[i][j + 1]);
            }
        }
    }

    let mut out = Vec::new();
    let (mut i, mut j) = (0, 0);
    while i < m && j < n {
        if old_lines[i] == new_lines[j] {
            out.push(DiffLine {
                kind: "same".to_string(),
                text: old_lines[i].to_string(),
            });
            i += 1;
            j += 1;
        } else if dp[i + 1][j] >= dp[i][j + 1] {
            out.push(DiffLine {
                kind: "removed".to_string(),
                text: old_lines[i].to_string(),
            });
            i += 1;
        } else {
            out.push(DiffLine {
                kind: "added".to_string(),
                text: new_lines[j].to_string(),
            });
            j += 1;
        }
    }
    while i < m {
        out.push(DiffLine {
            kind: "removed".to_string(),
            text: old_lines[i].to_string(),
        });
        i += 1;
    }
    while j < n {
        out.push(DiffLine {
            kind: "added".to_string(),
            text: new_lines[j].to_string(),
        });
        j += 1;
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::schema::INITIAL_SCHEMA;
    use std::env;
    use std::fs;

    fn setup_wal_conn(name: &str) -> (Connection, std::path::PathBuf) {
        let dir = env::temp_dir().join(format!("raven_snap_{}_{}", name, std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        let conn = Connection::open(dir.join("test.db")).unwrap();
        conn.pragma_update(None, "journal_mode", "WAL").unwrap();
        conn.execute_batch(INITIAL_SCHEMA).unwrap();
        (conn, dir)
    }

    #[test]
    fn test_invariant_1_rapid_snapshots_no_db_lock() {
        let (conn, dir) = setup_wal_conn("rapid");
        for i in 0..50 {
            let res = create_snapshot(
                &conn,
                "scene",
                "doc_1:sc_1",
                None,
                "auto_interval",
                &format!("Draft iteration {}", i),
                None,
            )
            .expect("Rapid snapshot must not hit DB lock");
            assert!(res.created);
        }
        let list = list_snapshots(&conn, "scene", "doc_1:sc_1", 100).unwrap();
        assert_eq!(list.len(), 50);
        drop(conn);
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_invariant_2_identical_content_is_deduplicated() {
        let (conn, dir) = setup_wal_conn("dedup");
        let first = create_snapshot(&conn, "scene", "doc_1:sc_1", None, "auto_interval", "Same text", None).unwrap();
        assert!(first.created);
        assert!(!first.deduplicated);

        let second = create_snapshot(&conn, "scene", "doc_1:sc_1", None, "auto_interval", "Same text", None).unwrap();
        assert!(!second.created);
        assert!(second.deduplicated);
        assert_eq!(second.id, first.id);

        let list = list_snapshots(&conn, "scene", "doc_1:sc_1", 10).unwrap();
        assert_eq!(list.len(), 1);
        drop(conn);
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_invariant_3_restore_always_creates_pre_restore_snapshot() {
        let (conn, dir) = setup_wal_conn("restore");
        let v1 = create_snapshot(&conn, "scene", "doc_1:sc_1", Some("V1"), "manual", "Line A\nLine B", None).unwrap();
        let restored = restore_snapshot(&conn, &v1.id, "Line A\nLine C").unwrap();
        assert!(restored.success);
        assert_eq!(restored.content_snapshot, "Line A\nLine B");

        let list = list_snapshots(&conn, "scene", "doc_1:sc_1", 10).unwrap();
        assert_eq!(list.len(), 2);
        assert_eq!(list[0].trigger_source, "pre_restore");
        assert_eq!(list[0].id, restored.pre_restore_snapshot_id);
        drop(conn);
        let _ = fs::remove_dir_all(&dir);
    }
}
