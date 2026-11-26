pub mod backup;
pub mod canvas_export;
pub mod env_guard;
pub mod knowledge;
pub mod schema;
pub mod snapshots;

use backup::BackupReport;
use env_guard::EnvironmentGuard;
use knowledge::{BreadcrumbItem, KnowledgeNode};
use rusqlite::{params, Connection, OptionalExtension};
use serde_json::{json, Map, Value};
use snapshots::{CreateSnapshotResult, RestoreSnapshotResult, SnapshotDiffResult, SnapshotMeta};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

pub const CURRENT_SCHEMA_VERSION: i64 = 3;

pub struct DatabaseService {
    conn: Connection,
    pub db_path: PathBuf,
    pub vault_path: PathBuf,
}

impl DatabaseService {
    pub fn init(vault_path: &Path) -> Result<Self, String> {
        // Hard Dev/Prod Isolation Guard (ADR-002)
        EnvironmentGuard::validate_vault_path(vault_path)?;
        fs::create_dir_all(vault_path).map_err(|e| format!("Failed to create vault dir: {e}"))?;

        let db_path = vault_path.join("raven.db");
        let existed_non_empty = db_path.exists()
            && fs::metadata(&db_path).map(|m| m.len() > 0).unwrap_or(false);

        let conn = Connection::open(&db_path).map_err(|e| format!("Failed to open DB: {e}"))?;

        // Performance Pragmas (matching Crow Value architecture)
        let _ = conn.pragma_update(None, "journal_mode", "WAL");
        let _ = conn.pragma_update(None, "synchronous", "NORMAL");
        let _ = conn.pragma_update(None, "cache_size", -64000);
        let _ = conn.pragma_update(None, "mmap_size", 268435456);
        let _ = conn.pragma_update(None, "foreign_keys", "ON");
        let _ = conn.pragma_update(None, "temp_store", "MEMORY");

        // Pre-migration Atomic Backup Guard (Negative Constraint #2)
        // Runs only when an existing DB needs schema initialization/migration (user_version < CURRENT_SCHEMA_VERSION).
        let current_version: i64 = conn
            .pragma_query_value(None, "user_version", |row| row.get(0))
            .unwrap_or(0);

        if existed_non_empty && current_version < CURRENT_SCHEMA_VERSION {
            let backup_dir = vault_path.join(".backup");
            let report = backup::create_atomic_backup(&conn, &backup_dir)?;
            if report.db_backup_bytes == 0 || report.md_zip_bytes == 0 {
                return Err("Pre-migration atomic backup verification failed (0 bytes)".to_string());
            }
        }

        // Initialize schema (creates tables if missing)
        conn.execute_batch(schema::INITIAL_SCHEMA)
            .map_err(|e| format!("Failed to initialize schema: {e}"))?;

        if current_version < CURRENT_SCHEMA_VERSION {
            conn.pragma_update(None, "user_version", CURRENT_SCHEMA_VERSION)
                .map_err(|e| format!("Failed to update schema user_version: {e}"))?;
        }

        Ok(Self {
            conn,
            db_path,
            vault_path: vault_path.to_path_buf(),
        })
    }

    pub fn create_backup(&self, dest_dir: Option<&Path>) -> Result<BackupReport, String> {
        let target_dir = dest_dir
            .map(|p| p.to_path_buf())
            .unwrap_or_else(|| self.vault_path.join(".backup"));
        backup::create_atomic_backup(&self.conn, &target_dir)
    }

    pub fn list(&self, category: &str) -> Result<Vec<Value>, String> {
        let table = normalize_category(category);
        let query_str = match table {
            "tags" => "SELECT * FROM tags WHERE id IS NOT NULL ORDER BY name ASC".to_string(),
            "ideas" => "SELECT * FROM ideas WHERE id IS NOT NULL ORDER BY heat DESC, updated_at DESC".to_string(),
            "documents" => "SELECT * FROM documents WHERE id IS NOT NULL ORDER BY pinned DESC, updated_at DESC".to_string(),
            _ => format!("SELECT * FROM {table} WHERE id IS NOT NULL ORDER BY updated_at DESC"),
        };

        let mut stmt = match self.conn.prepare(&query_str) {
            Ok(s) => s,
            Err(_) => self.conn.prepare(&format!("SELECT * FROM {table} WHERE id IS NOT NULL")).map_err(|e| e.to_string())?,
        };

        let column_names: Vec<String> = stmt
            .column_names()
            .into_iter()
            .map(|s| s.to_string())
            .collect();

        let rows = stmt
            .query_map([], |row| {
                let mut map = Map::new();
                for (i, name) in column_names.iter().enumerate() {
                    let val: rusqlite::types::Value = row.get(i)?;
                    let json_val = match val {
                        rusqlite::types::Value::Null => Value::Null,
                        rusqlite::types::Value::Integer(n) => json!(n),
                        rusqlite::types::Value::Real(f) => json!(f),
                        rusqlite::types::Value::Text(s) => {
                            if (s.starts_with('{') && s.ends_with('}'))
                                || (s.starts_with('[') && s.ends_with(']'))
                            {
                                serde_json::from_str(&s).unwrap_or(Value::String(s))
                            } else {
                                Value::String(s)
                            }
                        }
                        rusqlite::types::Value::Blob(b) => json!(b),
                    };
                    map.insert(name.clone(), json_val);
                }
                Ok(map)
            })
            .map_err(|e| e.to_string())?;

        let mut results = Vec::new();
        for r in rows {
            if let Ok(map) = r {
                if let Some(processed) = post_process_row(table, map) {
                    results.push(processed);
                }
            }
        }
        Ok(results)
    }

    pub fn get(&self, category: &str, id: &str) -> Result<Option<Value>, String> {
        let table = normalize_category(category);
        let query = format!("SELECT * FROM {table} WHERE id = ? LIMIT 1");
        let mut stmt = self.conn.prepare(&query).map_err(|e| e.to_string())?;

        let column_names: Vec<String> = stmt
            .column_names()
            .into_iter()
            .map(|s| s.to_string())
            .collect();

        let result = stmt
            .query_row(params![id], |row| {
                let mut map = Map::new();
                for (i, name) in column_names.iter().enumerate() {
                    let val: rusqlite::types::Value = row.get(i)?;
                    let json_val = match val {
                        rusqlite::types::Value::Null => Value::Null,
                        rusqlite::types::Value::Integer(n) => json!(n),
                        rusqlite::types::Value::Real(f) => json!(f),
                        rusqlite::types::Value::Text(s) => {
                            if (s.starts_with('{') && s.ends_with('}'))
                                || (s.starts_with('[') && s.ends_with(']'))
                            {
                                serde_json::from_str(&s).unwrap_or(Value::String(s))
                            } else {
                                Value::String(s)
                            }
                        }
                        rusqlite::types::Value::Blob(b) => json!(b),
                    };
                    map.insert(name.clone(), json_val);
                }
                Ok(map)
            })
            .optional()
            .map_err(|e| e.to_string())?;

        Ok(result.and_then(|map| post_process_row(table, map)))
    }

    pub fn save(&self, category: &str, id: &str, data: &Value) -> Result<bool, String> {
        let table = normalize_category(category);
        match table {
            "canvases" => {
                let name = data.get("name").and_then(|v| v.as_str()).unwrap_or("Untitled Canvas");
                let nodes_str = data.get("nodes").map(|v| v.to_string()).unwrap_or_else(|| "[]".into());
                let edges_str = data.get("edges").map(|v| v.to_string()).unwrap_or_else(|| "[]".into());
                let viewport_str = data.get("viewport").map(|v| v.to_string()).unwrap_or_else(|| "{}".into());
                let meta_str = data.get("meta").map(|v| v.to_string()).unwrap_or_else(|| "{}".into());

                let query = "INSERT OR REPLACE INTO canvases (id, name, nodes, edges, viewport, meta, updated_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))";
                self.conn
                    .execute(query, params![id, name, nodes_str, edges_str, viewport_str, meta_str])
                    .map_err(|e| e.to_string())?;
                Ok(true)
            }
            "documents" => {
                let title = data.get("title").and_then(|v| v.as_str()).unwrap_or("Untitled");
                let content = data.get("content").and_then(|v| v.as_str()).unwrap_or("");
                let doc_type = data.get("type").and_then(|v| v.as_str()).unwrap_or("document");
                let icon = data.get("icon").and_then(|v| v.as_str());
                let pinned = data.get("pinned").and_then(|v| v.as_i64()).unwrap_or(0);
                let manuscript_str: Option<String> = match data.get("manuscript") {
                    None | Some(Value::Null) => None,
                    Some(Value::String(s)) => {
                        let trimmed = s.trim();
                        if trimmed.is_empty() || trimmed == "null" {
                            None
                        } else {
                            Some(s.clone())
                        }
                    }
                    Some(other) => Some(other.to_string()),
                };
                let meta_str = data.get("meta").map(|v| v.to_string()).unwrap_or_else(|| {
                    serde_json::to_string(data).unwrap_or_else(|_| "{}".into())
                });

                let query = "INSERT OR REPLACE INTO documents (id, title, content, type, icon, pinned, manuscript, meta, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))";
                self.conn
                    .execute(query, params![id, title, content, doc_type, icon, pinned, manuscript_str, meta_str])
                    .map_err(|e| e.to_string())?;
                Ok(true)
            }
            "characters" => {
                let name = data.get("name").and_then(|v| v.as_str()).unwrap_or("Unnamed");
                let role = data.get("role").and_then(|v| v.as_str());
                let desc = data.get("desc").and_then(|v| v.as_str());
                let stamina = data.get("stamina").and_then(|v| v.as_i64()).unwrap_or(100);
                let kinks = data.get("kinks").map(|v| v.to_string());
                let relationship = data.get("relationship").map(|v| v.to_string());
                let avatar = data.get("avatar").and_then(|v| v.as_str());
                let meta_str = data.get("meta").map(|v| v.to_string());

                let query = "INSERT OR REPLACE INTO characters (id, name, role, desc, stamina, kinks, relationship, avatar, meta, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))";
                self.conn
                    .execute(query, params![id, name, role, desc, stamina, kinks, relationship, avatar, meta_str])
                    .map_err(|e| e.to_string())?;
                Ok(true)
            }
            "atlas" => {
                let name = data.get("name").and_then(|v| v.as_str()).unwrap_or("Untitled");
                let item_type = data.get("type").and_then(|v| v.as_str());
                let desc = data.get("desc").and_then(|v| v.as_str());
                let tags = data.get("tags").map(|v| v.to_string());
                let linked_to = data.get("linked_to").or_else(|| data.get("linkedTo")).map(|v| v.to_string());
                let meta_str = data.get("meta").map(|v| v.to_string()).unwrap_or_else(|| serde_json::to_string(data).unwrap_or_else(|_| "{}".into()));

                let query = "INSERT OR REPLACE INTO atlas (id, name, type, desc, tags, linked_to, meta, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))";
                self.conn
                    .execute(query, params![id, name, item_type, desc, tags, linked_to, meta_str])
                    .map_err(|e| e.to_string())?;
                Ok(true)
            }
            "places" => {
                let name = data.get("name").and_then(|v| v.as_str()).unwrap_or("Unnamed Place");
                let item_type = data.get("type").and_then(|v| v.as_str());
                let cover = data.get("cover").and_then(|v| v.as_str());
                let sensory = data.get("sensory").map(|v| v.to_string());
                let hidden_features = data.get("hidden_features").or_else(|| data.get("hiddenFeatures")).map(|v| v.to_string());
                let project_id = data.get("project_id").or_else(|| data.get("projectId")).and_then(|v| v.as_str());
                let meta_str = data.get("meta").map(|v| v.to_string()).unwrap_or_else(|| serde_json::to_string(data).unwrap_or_else(|_| "{}".into()));

                let query = "INSERT OR REPLACE INTO places (id, name, type, cover, sensory, hidden_features, project_id, meta, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))";
                self.conn
                    .execute(query, params![id, name, item_type, cover, sensory, hidden_features, project_id, meta_str])
                    .map_err(|e| e.to_string())?;
                Ok(true)
            }
            "archive" => {
                let title = data.get("title").or_else(|| data.get("name")).and_then(|v| v.as_str()).unwrap_or("Untitled Entry");
                let author = data.get("author").and_then(|v| v.as_str());
                let link = data.get("link").and_then(|v| v.as_str());
                let item_type = data.get("type").and_then(|v| v.as_str());
                let notes = data.get("notes").and_then(|v| v.as_str());
                let rating = data.get("rating").and_then(|v| v.as_i64()).unwrap_or(0);

                let query = "INSERT OR REPLACE INTO archive (id, title, author, link, type, notes, rating, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))";
                self.conn
                    .execute(query, params![id, title, author, link, item_type, notes, rating])
                    .map_err(|e| e.to_string())?;
                Ok(true)
            }
            "ideas" => {
                let title = data.get("title").or_else(|| data.get("name")).and_then(|v| v.as_str()).unwrap_or("Untitled Idea");
                let desc = data.get("desc").and_then(|v| v.as_str());
                let heat = data.get("heat").and_then(|v| v.as_i64()).unwrap_or(50);
                let tags = data.get("tags").map(|v| v.to_string());

                let query = "INSERT OR REPLACE INTO ideas (id, title, desc, heat, tags, updated_at) VALUES (?, ?, ?, ?, ?, datetime('now'))";
                self.conn
                    .execute(query, params![id, title, desc, heat, tags])
                    .map_err(|e| e.to_string())?;
                Ok(true)
            }
            "tags" => {
                let name = data.get("name").or_else(|| data.get("title")).and_then(|v| v.as_str()).unwrap_or("tag");
                let color = data.get("color").and_then(|v| v.as_str());
                let parent_id = data.get("parent_id").or_else(|| data.get("parentId")).and_then(|v| v.as_str());
                let meta_str = data.get("meta").map(|v| v.to_string());

                let query = "INSERT OR REPLACE INTO tags (id, name, color, parent_id, meta) VALUES (?, ?, ?, ?, ?)";
                self.conn
                    .execute(query, params![id, name, color, parent_id, meta_str])
                    .map_err(|e| e.to_string())?;
                Ok(true)
            }
            _ => {
                let meta_str = serde_json::to_string(data).unwrap_or_else(|_| "{}".into());
                let name = data.get("name").or_else(|| data.get("title")).and_then(|v| v.as_str()).unwrap_or("Item");
                let query = format!("INSERT OR REPLACE INTO {table} (id, name, meta, updated_at) VALUES (?, ?, ?, datetime('now'))");
                if let Err(_) = self.conn.execute(&query, params![id, name, meta_str]) {
                    let fallback = format!("INSERT OR REPLACE INTO {table} (id, meta, updated_at) VALUES (?, ?, datetime('now'))");
                    self.conn.execute(&fallback, params![id, meta_str]).map_err(|e| e.to_string())?;
                }
                Ok(true)
            }
        }
    }

    pub fn delete(&self, category: &str, id: &str) -> Result<bool, String> {
        let table = normalize_category(category);
        let query = format!("DELETE FROM {table} WHERE id = ?");
        let count = self.conn.execute(&query, params![id]).map_err(|e| e.to_string())?;
        Ok(count > 0)
    }

    pub fn search(&self, query: &str) -> Result<Vec<Value>, String> {
        let clean_query = query.replace(['\'', '"', '*'], "").trim().to_string();
        if clean_query.is_empty() {
            return Ok(vec![]);
        }

        let fts_pattern = format!("\"{}\"*", clean_query);
        let mut results = Vec::new();

        // 1. Search documents FTS
        let doc_query = "SELECT d.id, d.title, d.type, d.updated_at, f.rank as search_rank FROM documents d JOIN documents_fts f ON d.rowid = f.rowid WHERE documents_fts MATCH ? ORDER BY rank LIMIT 30";
        if let Ok(mut stmt) = self.conn.prepare(doc_query) {
            let rows = stmt.query_map(params![fts_pattern], |row| {
                Ok(json!({
                    "id": row.get::<_, String>(0)?,
                    "title": row.get::<_, String>(1)?,
                    "type": row.get::<_, Option<String>>(2)?,
                    "updated_at": row.get::<_, Option<String>>(3)?,
                    "_category": "documents",
                    "search_rank": row.get::<_, f64>(4)?,
                }))
            });
            if let Ok(iter) = rows {
                for r in iter.flatten() {
                    results.push(r);
                }
            }
        }

        // 2. Search characters FTS
        let char_query = "SELECT c.id, c.name, c.role, c.updated_at, f.rank as search_rank FROM characters c JOIN characters_fts f ON c.rowid = f.rowid WHERE characters_fts MATCH ? ORDER BY rank LIMIT 30";
        if let Ok(mut stmt) = self.conn.prepare(char_query) {
            let rows = stmt.query_map(params![fts_pattern], |row| {
                Ok(json!({
                    "id": row.get::<_, String>(0)?,
                    "name": row.get::<_, String>(1)?,
                    "role": row.get::<_, Option<String>>(2)?,
                    "updated_at": row.get::<_, Option<String>>(3)?,
                    "_category": "characters",
                    "search_rank": row.get::<_, f64>(4)?,
                }))
            });
            if let Ok(iter) = rows {
                for r in iter.flatten() {
                    results.push(r);
                }
            }
        }

        // 3. Fallback LIKE search across Canvases
        let canvas_query = "SELECT id, name, updated_at FROM canvases WHERE name LIKE ? LIMIT 10";
        if let Ok(mut stmt) = self.conn.prepare(canvas_query) {
            let like_pattern = format!("%{}%", clean_query);
            let rows = stmt.query_map(params![like_pattern], |row| {
                Ok(json!({
                    "id": row.get::<_, String>(0)?,
                    "name": row.get::<_, String>(1)?,
                    "updated_at": row.get::<_, Option<String>>(2)?,
                    "_category": "canvases",
                }))
            });
            if let Ok(iter) = rows {
                for r in iter.flatten() {
                    results.push(r);
                }
            }
        }

        Ok(results)
    }

    pub fn get_stats(&self) -> Result<Value, String> {
        let tables = ["documents", "characters", "atlas", "places", "archive", "ideas", "canvases", "tags"];
        let mut map = Map::new();
        for t in &tables {
            let count: i64 = self
                .conn
                .query_row(&format!("SELECT COUNT(*) FROM {t} WHERE id IS NOT NULL"), [], |r| r.get(0))
                .unwrap_or(0);
            map.insert(t.to_string(), json!(count));
        }
        Ok(Value::Object(map))
    }

    pub fn list_rel_timeline(&self, character_id: &str, project_id: &str) -> Result<Vec<Value>, String> {
        let mut stmt = self
            .conn
            .prepare("SELECT id, character_id, project_id, chapter_key, chapter_title, snapshot, diff_note, created_at FROM character_rel_timeline WHERE character_id = ? AND project_id = ? ORDER BY created_at ASC")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map(params![character_id, project_id], map_rel_timeline_row)
            .map_err(|e| e.to_string())?;
        Ok(rows.flatten().collect())
    }

    pub fn list_rel_timeline_by_project(&self, project_id: &str) -> Result<Vec<Value>, String> {
        let mut stmt = self
            .conn
            .prepare("SELECT id, character_id, project_id, chapter_key, chapter_title, snapshot, diff_note, created_at FROM character_rel_timeline WHERE project_id = ? ORDER BY created_at ASC")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map(params![project_id], map_rel_timeline_row)
            .map_err(|e| e.to_string())?;
        Ok(rows.flatten().collect())
    }

    pub fn save_rel_timeline(&self, id: &str, data: &Value) -> Result<bool, String> {
        let character_id = data
            .get("characterId")
            .or_else(|| data.get("character_id"))
            .and_then(|v| v.as_str())
            .unwrap_or("");
        let project_id = data
            .get("projectId")
            .or_else(|| data.get("project_id"))
            .and_then(|v| v.as_str())
            .unwrap_or("");
        let chapter_key = data
            .get("chapterKey")
            .or_else(|| data.get("chapter_key"))
            .and_then(|v| v.as_str())
            .unwrap_or("");
        let chapter_title = data
            .get("chapterTitle")
            .or_else(|| data.get("chapter_title"))
            .and_then(|v| v.as_str());
        let snapshot_str = match data.get("snapshot") {
            Some(Value::String(s)) => s.clone(),
            Some(other) => other.to_string(),
            None => "[]".to_string(),
        };
        let diff_note = data
            .get("diffNote")
            .or_else(|| data.get("diff_note"))
            .and_then(|v| v.as_str());
        let created_at = data
            .get("createdAt")
            .or_else(|| data.get("created_at"))
            .and_then(|v| v.as_str());

        self.conn
            .execute(
                "INSERT OR REPLACE INTO character_rel_timeline (id, character_id, project_id, chapter_key, chapter_title, snapshot, diff_note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')))",
                params![id, character_id, project_id, chapter_key, chapter_title, snapshot_str, diff_note, created_at],
            )
            .map_err(|e| e.to_string())?;
        Ok(true)
    }

    pub fn delete_rel_timeline(&self, id: &str) -> Result<bool, String> {
        let changed = self
            .conn
            .execute("DELETE FROM character_rel_timeline WHERE id = ?", params![id])
            .map_err(|e| e.to_string())?;
        Ok(changed > 0)
    }

    pub fn delete_rel_timeline_by_char(&self, character_id: &str) -> Result<usize, String> {
        let changed = self
            .conn
            .execute(
                "DELETE FROM character_rel_timeline WHERE character_id = ?",
                params![character_id],
            )
            .map_err(|e| e.to_string())?;
        Ok(changed)
    }

    pub fn create_doc_snapshot(
        &self,
        target_type: &str,
        target_id: &str,
        label: Option<&str>,
        trigger_source: &str,
        content_snapshot: &str,
        word_count: Option<i64>,
    ) -> Result<CreateSnapshotResult, String> {
        snapshots::create_snapshot(
            &self.conn,
            target_type,
            target_id,
            label,
            trigger_source,
            content_snapshot,
            word_count,
        )
    }

    pub fn list_doc_snapshots(
        &self,
        target_type: &str,
        target_id: &str,
        limit: usize,
    ) -> Result<Vec<SnapshotMeta>, String> {
        snapshots::list_snapshots(&self.conn, target_type, target_id, limit)
    }

    pub fn get_doc_snapshot_diff(
        &self,
        snapshot_id: &str,
        current_content: &str,
    ) -> Result<SnapshotDiffResult, String> {
        snapshots::get_snapshot_diff(&self.conn, snapshot_id, current_content)
    }

    pub fn restore_doc_snapshot(
        &self,
        snapshot_id: &str,
        current_content: &str,
    ) -> Result<RestoreSnapshotResult, String> {
        snapshots::restore_snapshot(&self.conn, snapshot_id, current_content)
    }

    pub fn create_knowledge_node(
        &self,
        project_id: Option<&str>,
        parent_id: Option<&str>,
        node_type: &str,
        title: &str,
        icon: Option<&str>,
        cover_color: Option<&str>,
        content_json: Option<&str>,
        schema_json: Option<&Value>,
        properties_json: Option<&Value>,
        updated_by: &str,
    ) -> Result<KnowledgeNode, String> {
        knowledge::create_node(
            &self.conn,
            project_id,
            parent_id,
            node_type,
            title,
            icon,
            cover_color,
            content_json,
            schema_json,
            properties_json,
            updated_by,
        )
    }

    pub fn get_knowledge_node_with_breadcrumbs(
        &self,
        id: &str,
    ) -> Result<Option<(KnowledgeNode, Vec<BreadcrumbItem>)>, String> {
        match knowledge::get_node(&self.conn, id)? {
            Some(node) => {
                let breadcrumbs = knowledge::get_breadcrumbs(&self.conn, id)?;
                Ok(Some((node, breadcrumbs)))
            }
            None => Ok(None),
        }
    }

    pub fn list_knowledge_nodes(
        &self,
        parent_id: Option<&str>,
        project_id: Option<&str>,
    ) -> Result<Vec<KnowledgeNode>, String> {
        knowledge::list_nodes(&self.conn, parent_id, project_id)
    }

    pub fn update_knowledge_node(
        &self,
        id: &str,
        patch: &Value,
    ) -> Result<Option<KnowledgeNode>, String> {
        knowledge::update_node(&self.conn, id, patch)
    }

    pub fn delete_knowledge_node(&self, id: &str) -> Result<bool, String> {
        knowledge::delete_node(&self.conn, id)
    }

    pub fn search_cross_link_targets(&self, query: &str) -> Result<Vec<Value>, String> {
        knowledge::search_link_targets(&self.conn, query)
    }

    pub fn upsert_cross_link(
        &self,
        source_type: &str,
        source_id: &str,
        target_type: &str,
        target_id: &str,
        link_label: Option<&str>,
    ) -> Result<Value, String> {
        knowledge::upsert_cross_link(&self.conn, source_type, source_id, target_type, target_id, link_label)
    }

    pub fn list_cross_backlinks(
        &self,
        target_type: &str,
        target_id: &str,
    ) -> Result<Vec<Value>, String> {
        knowledge::list_backlinks(&self.conn, target_type, target_id)
    }
}

fn map_rel_timeline_row(row: &rusqlite::Row<'_>) -> rusqlite::Result<Value> {
    let raw_snap: Option<String> = row.get(5)?;
    let parsed_snap = raw_snap
        .as_deref()
        .and_then(|s| serde_json::from_str::<Value>(s).ok())
        .unwrap_or_else(|| json!([]));
    Ok(json!({
        "id": row.get::<_, String>(0)?,
        "character_id": row.get::<_, String>(1)?,
        "project_id": row.get::<_, String>(2)?,
        "chapter_key": row.get::<_, String>(3)?,
        "chapter_title": row.get::<_, Option<String>>(4)?,
        "snapshot": parsed_snap,
        "diff_note": row.get::<_, Option<String>>(6)?,
        "created_at": row.get::<_, Option<String>>(7)?,
    }))
}

pub struct DbState(pub Mutex<DatabaseService>);

fn normalize_category(category: &str) -> &'static str {
    match category.trim().to_lowercase().as_str() {
        "documents" | "doc" => "documents",
        "characters" | "character" => "characters",
        "atlas" => "atlas",
        "places" | "place" => "places",
        "archive" | "library" => "archive",
        "ideas" | "idea" => "ideas",
        "tags" | "tag" => "tags",
        "canvases" | "canvas" => "canvases",
        "research_files" => "research_files",
        _ => "documents",
    }
}

/**
 * Post-processes a row map from SQLite:
 * 1. Filters out ghost rows without valid ID.
 * 2. Unpacks and merges the `meta` column into the root object (critical for parentId, tags, status, etc.).
 * 3. Injects camelCase aliases (parentId, createdAt, updatedAt, title) for 100% frontend compatibility.
 */
fn post_process_row(table: &str, mut map: Map<String, Value>) -> Option<Value> {
    // 1. Sanitize: filter out ghost rows without valid ID
    let id_valid = match map.get("id") {
        Some(Value::String(s)) => !s.trim().is_empty(),
        _ => false,
    };
    if !id_valid {
        return None;
    }

    // 2. Unpack `meta` if present (mirrors database.cjs _parseJsonFields)
    if let Some(meta_val) = map.remove("meta") {
        let meta_obj = match meta_val {
            Value::Object(o) => Some(o),
            Value::String(ref s) if s.starts_with('{') && s.ends_with('}') => {
                serde_json::from_str::<Map<String, Value>>(s).ok()
            }
            _ => None,
        };

        if let Some(meta_map) = meta_obj {
            for (k, v) in meta_map {
                // Don't overwrite explicit non-null DB columns
                let should_insert = match map.get(&k) {
                    None => true,
                    Some(Value::Null) => true,
                    Some(Value::String(s)) => s.is_empty(),
                    _ => false,
                };
                if should_insert {
                    map.insert(k, v);
                }
            }
        }
    }

    // 3. Compatibility aliases
    if let Some(pid) = map.get("parent_id").cloned() {
        if !map.contains_key("parentId") {
            map.insert("parentId".to_string(), pid);
        }
    }
    if let Some(ca) = map.get("created_at").cloned() {
        if !map.contains_key("createdAt") {
            map.insert("createdAt".to_string(), ca);
        }
    }
    if let Some(ua) = map.get("updated_at").cloned() {
        if !map.contains_key("updatedAt") {
            map.insert("updatedAt".to_string(), ua);
        }
    }
    if table == "tags" {
        if let Some(name_val) = map.get("name").cloned() {
            if !map.contains_key("title") {
                map.insert("title".to_string(), name_val);
            }
        }
    }

    Some(Value::Object(map))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;

    #[test]
    fn test_init_rejects_prod_path_in_dev_mode() {
        let prod_path = env::temp_dir().join("RavenStudio-Prod");
        let res = DatabaseService::init(&prod_path);
        assert!(res.is_err(), "DatabaseService::init must reject Prod path in Dev mode");
    }

    #[test]
    fn test_init_runs_pre_migration_backup_only_on_version_upgrade() {
        let dir = env::temp_dir().join(format!("raven_init_test_{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();

        // Create pre-existing DB at user_version = 0
        {
            let conn = Connection::open(dir.join("raven.db")).unwrap();
            conn.execute_batch("CREATE TABLE legacy_t (id TEXT PRIMARY KEY); INSERT INTO legacy_t VALUES ('1');")
                .unwrap();
        }

        // First init: user_version 0 -> 1 must trigger pre-migration backup
        let db = DatabaseService::init(&dir).expect("Init should succeed");
        let ver: i64 = db
            .conn
            .pragma_query_value(None, "user_version", |r| r.get(0))
            .unwrap();
        assert_eq!(ver, CURRENT_SCHEMA_VERSION);
        drop(db);

        let backup_count_after_first = fs::read_dir(dir.join(".backup")).unwrap().count();
        assert_eq!(backup_count_after_first, 2, "Expected 1 db backup + 1 md zip");

        // Second init: user_version == CURRENT_SCHEMA_VERSION must NOT create redundant backup
        let _db2 = DatabaseService::init(&dir).expect("Second init should succeed");
        let backup_count_after_second = fs::read_dir(dir.join(".backup")).unwrap().count();
        assert_eq!(backup_count_after_second, 2, "Should not duplicate backup when schema is up-to-date");

        let _ = fs::remove_dir_all(&dir);
    }
}
