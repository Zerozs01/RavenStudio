use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::time::{SystemTime, UNIX_EPOCH};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KnowledgeNode {
    pub id: String,
    pub project_id: Option<String>,
    pub parent_id: Option<String>,
    pub node_type: String,
    pub title: String,
    pub icon: Option<String>,
    pub cover_color: Option<String>,
    pub content_json: Option<String>,
    pub schema_json: Option<Value>,
    pub properties_json: Option<Value>,
    pub updated_by: String,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BreadcrumbItem {
    pub id: String,
    pub title: String,
    pub node_type: String,
}

fn now_millis() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn parse_optional_json(raw: Option<String>) -> Option<Value> {
    raw.and_then(|s| serde_json::from_str::<Value>(&s).ok())
}

fn map_node_row(row: &rusqlite::Row<'_>) -> rusqlite::Result<KnowledgeNode> {
    Ok(KnowledgeNode {
        id: row.get(0)?,
        project_id: row.get(1)?,
        parent_id: row.get(2)?,
        node_type: row.get(3)?,
        title: row.get(4)?,
        icon: row.get(5)?,
        cover_color: row.get(6)?,
        content_json: row.get(7)?,
        schema_json: parse_optional_json(row.get(8)?),
        properties_json: parse_optional_json(row.get(9)?),
        updated_by: row.get(10)?,
        created_at: row.get(11)?,
        updated_at: row.get(12)?,
    })
}

pub fn default_database_schema() -> Value {
    json!({
        "columns": [
            { "id": "status", "name": "Status", "type": "status", "options": ["Idea", "Drafting", "Canon", "Archived"] },
            { "id": "note", "name": "Colored Note", "type": "colored_text", "defaultColor": "#f59e0b" },
            { "id": "url", "name": "Reference URL", "type": "url" },
            { "id": "tags", "name": "Tags", "type": "tags" }
        ]
    })
}

pub fn create_node(
    conn: &Connection,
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
    let id = Uuid::now_v7().to_string();
    let now = now_millis();

    let effective_schema = if node_type == "database" && schema_json.is_none() {
        Some(default_database_schema())
    } else {
        schema_json.cloned()
    };

    let schema_str = effective_schema.as_ref().map(|v| v.to_string());
    let props_str = properties_json.map(|v| v.to_string());

    conn.execute(
        "INSERT INTO knowledge_nodes
         (id, project_id, parent_id, node_type, title, icon, cover_color, content_json, schema_json, properties_json, updated_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        params![
            id,
            project_id,
            parent_id,
            node_type,
            title,
            icon,
            cover_color,
            content_json,
            schema_str,
            props_str,
            updated_by,
            now,
            now
        ],
    )
    .map_err(|e| format!("Failed to create knowledge_node: {e}"))?;

    get_node(conn, &id)?.ok_or_else(|| "Created node not found".to_string())
}

pub fn get_node(conn: &Connection, id: &str) -> Result<Option<KnowledgeNode>, String> {
    conn.query_row(
        "SELECT id, project_id, parent_id, node_type, title, icon, cover_color, content_json, schema_json, properties_json, updated_by, created_at, updated_at
         FROM knowledge_nodes WHERE id = ? AND deleted_at IS NULL",
        params![id],
        map_node_row,
    )
    .optional()
    .map_err(|e| e.to_string())
}

pub fn get_breadcrumbs(conn: &Connection, id: &str) -> Result<Vec<BreadcrumbItem>, String> {
    let mut chain = Vec::new();
    let mut current_id = Some(id.to_string());
    let mut guard = 0usize;

    while let Some(nid) = current_id {
        if guard > 32 {
            break;
        }
        guard += 1;
        let row: Option<(String, String, String, Option<String>)> = conn
            .query_row(
                "SELECT id, title, node_type, parent_id FROM knowledge_nodes WHERE id = ? AND deleted_at IS NULL",
                params![nid],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
            )
            .optional()
            .map_err(|e| e.to_string())?;

        if let Some((rid, title, node_type, parent_id)) = row {
            chain.push(BreadcrumbItem {
                id: rid,
                title,
                node_type,
            });
            current_id = parent_id;
        } else {
            break;
        }
    }

    chain.reverse();
    Ok(chain)
}

pub fn list_nodes(
    conn: &Connection,
    parent_id: Option<&str>,
    project_id: Option<&str>,
) -> Result<Vec<KnowledgeNode>, String> {
    let mut nodes = Vec::new();
    if let Some(pid) = parent_id {
        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, parent_id, node_type, title, icon, cover_color, content_json, schema_json, properties_json, updated_by, created_at, updated_at
                 FROM knowledge_nodes
                 WHERE parent_id = ? AND deleted_at IS NULL
                 ORDER BY created_at ASC",
            )
            .map_err(|e| e.to_string())?;
        let rows = stmt.query_map(params![pid], map_node_row).map_err(|e| e.to_string())?;
        for r in rows.flatten() {
            nodes.push(r);
        }
    } else if let Some(proj) = project_id {
        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, parent_id, node_type, title, icon, cover_color, content_json, schema_json, properties_json, updated_by, created_at, updated_at
                 FROM knowledge_nodes
                 WHERE parent_id IS NULL AND (project_id = ? OR project_id IS NULL) AND deleted_at IS NULL
                 ORDER BY updated_at DESC",
            )
            .map_err(|e| e.to_string())?;
        let rows = stmt.query_map(params![proj], map_node_row).map_err(|e| e.to_string())?;
        for r in rows.flatten() {
            nodes.push(r);
        }
    } else {
        let mut stmt = conn
            .prepare(
                "SELECT id, project_id, parent_id, node_type, title, icon, cover_color, content_json, schema_json, properties_json, updated_by, created_at, updated_at
                 FROM knowledge_nodes
                 WHERE deleted_at IS NULL
                 ORDER BY updated_at DESC",
            )
            .map_err(|e| e.to_string())?;
        let rows = stmt.query_map([], map_node_row).map_err(|e| e.to_string())?;
        for r in rows.flatten() {
            nodes.push(r);
        }
    }
    Ok(nodes)
}

pub fn update_node(conn: &Connection, id: &str, patch: &Value) -> Result<Option<KnowledgeNode>, String> {
    let existing = match get_node(conn, id)? {
        Some(n) => n,
        None => return Ok(None),
    };

    let title = patch
        .get("title")
        .and_then(|v| v.as_str())
        .unwrap_or(&existing.title);
    let icon = patch
        .get("icon")
        .and_then(|v| v.as_str())
        .or(existing.icon.as_deref());
    let cover_color = patch
        .get("cover_color")
        .or_else(|| patch.get("coverColor"))
        .and_then(|v| v.as_str())
        .or(existing.cover_color.as_deref());
    let content_json = patch
        .get("content_json")
        .or_else(|| patch.get("contentJson"))
        .and_then(|v| v.as_str())
        .or(existing.content_json.as_deref());
    let schema_str = patch
        .get("schema_json")
        .or_else(|| patch.get("schemaJson"))
        .map(|v| v.to_string())
        .or_else(|| existing.schema_json.as_ref().map(|v| v.to_string()));
    let props_str = patch
        .get("properties_json")
        .or_else(|| patch.get("propertiesJson"))
        .map(|v| v.to_string())
        .or_else(|| existing.properties_json.as_ref().map(|v| v.to_string()));
    let updated_by = patch
        .get("updated_by")
        .and_then(|v| v.as_str())
        .unwrap_or("user");
    let now = now_millis();

    conn.execute(
        "UPDATE knowledge_nodes
         SET title = ?, icon = ?, cover_color = ?, content_json = ?, schema_json = ?, properties_json = ?, updated_by = ?, updated_at = ?
         WHERE id = ?",
        params![title, icon, cover_color, content_json, schema_str, props_str, updated_by, now, id],
    )
    .map_err(|e| format!("Failed to update knowledge_node: {e}"))?;

    get_node(conn, id)
}

pub fn delete_node(conn: &Connection, id: &str) -> Result<bool, String> {
    let now = now_millis();
    let changed = conn
        .execute(
            "UPDATE knowledge_nodes SET deleted_at = ? WHERE id = ?",
            params![now, id],
        )
        .map_err(|e| e.to_string())?;
    let _ = conn.execute(
        "DELETE FROM cross_links WHERE (source_type = 'node' AND source_id = ?) OR (target_type = 'node' AND target_id = ?)",
        params![id, id],
    );
    Ok(changed > 0)
}

pub fn search_link_targets(conn: &Connection, query: &str) -> Result<Vec<Value>, String> {
    let like_pat = format!("%{}%", query.trim());
    let mut results = Vec::new();

    // 1. Search knowledge_nodes across all projects + global
    let mut stmt_nodes = conn
        .prepare(
            "SELECT id, project_id, node_type, title FROM knowledge_nodes
             WHERE deleted_at IS NULL AND title LIKE ?
             ORDER BY updated_at DESC LIMIT 20",
        )
        .map_err(|e| e.to_string())?;
    let node_rows = stmt_nodes
        .query_map(params![like_pat], |row| {
            Ok(json!({
                "targetType": "node",
                "targetId": row.get::<_, String>(0)?,
                "projectId": row.get::<_, Option<String>>(1)?,
                "nodeType": row.get::<_, String>(2)?,
                "title": row.get::<_, String>(3)?,
            }))
        })
        .map_err(|e| e.to_string())?;
    for r in node_rows.flatten() {
        results.push(r);
    }

    // 2. Search documents/scenes across projects
    let mut stmt_docs = conn
        .prepare(
            "SELECT id, title, type FROM documents
             WHERE id IS NOT NULL AND title LIKE ?
             ORDER BY updated_at DESC LIMIT 15",
        )
        .map_err(|e| e.to_string())?;
    let doc_rows = stmt_docs
        .query_map(params![like_pat], |row| {
            Ok(json!({
                "targetType": "scene",
                "targetId": row.get::<_, String>(0)?,
                "nodeType": row.get::<_, Option<String>>(2)?.unwrap_or_else(|| "document".to_string()),
                "title": row.get::<_, String>(1)?,
            }))
        })
        .map_err(|e| e.to_string())?;
    for r in doc_rows.flatten() {
        results.push(r);
    }

    Ok(results)
}

pub fn upsert_cross_link(
    conn: &Connection,
    source_type: &str,
    source_id: &str,
    target_type: &str,
    target_id: &str,
    link_label: Option<&str>,
) -> Result<Value, String> {
    let id = Uuid::now_v7().to_string();
    let now = now_millis();

    conn.execute(
        "INSERT INTO cross_links (id, source_type, source_id, target_type, target_id, link_label, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(source_type, source_id, target_type, target_id)
         DO UPDATE SET link_label = excluded.link_label",
        params![id, source_type, source_id, target_type, target_id, link_label, now],
    )
    .map_err(|e| format!("Failed to upsert cross_link: {e}"))?;

    Ok(json!({
        "success": true,
        "sourceType": source_type,
        "sourceId": source_id,
        "targetType": target_type,
        "targetId": target_id,
        "linkLabel": link_label
    }))
}

pub fn list_backlinks(
    conn: &Connection,
    target_type: &str,
    target_id: &str,
) -> Result<Vec<Value>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, source_type, source_id, link_label, created_at
             FROM cross_links
             WHERE target_type = ? AND target_id = ?
             ORDER BY created_at DESC",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map(params![target_type, target_id], |row| {
            Ok(json!({
                "id": row.get::<_, String>(0)?,
                "sourceType": row.get::<_, String>(1)?,
                "sourceId": row.get::<_, String>(2)?,
                "linkLabel": row.get::<_, Option<String>>(3)?,
                "createdAt": row.get::<_, i64>(4)?,
            }))
        })
        .map_err(|e| e.to_string())?;

    Ok(rows.flatten().collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::schema::INITIAL_SCHEMA;

    fn setup_mem_conn() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        conn.pragma_update(None, "foreign_keys", "ON").unwrap();
        conn.execute_batch(INITIAL_SCHEMA).unwrap();
        conn
    }

    #[test]
    fn test_recursive_subpages_4_levels_and_breadcrumbs() {
        let conn = setup_mem_conn();
        let l1 = create_node(&conn, Some("proj_a"), None, "page", "Level 1", None, None, None, None, None, "user").unwrap();
        let l2 = create_node(&conn, Some("proj_a"), Some(&l1.id), "page", "Level 2", None, None, None, None, None, "user").unwrap();
        let l3 = create_node(&conn, Some("proj_a"), Some(&l2.id), "page", "Level 3", None, None, None, None, None, "user").unwrap();
        let l4 = create_node(&conn, Some("proj_a"), Some(&l3.id), "page", "Level 4", None, None, None, None, None, "user").unwrap();

        let crumbs = get_breadcrumbs(&conn, &l4.id).unwrap();
        let titles: Vec<&str> = crumbs.iter().map(|c| c.title.as_str()).collect();
        assert_eq!(titles, vec!["Level 1", "Level 2", "Level 3", "Level 4"]);
    }

    #[test]
    fn test_database_node_and_colored_row_with_cross_project_link() {
        let conn = setup_mem_conn();
        let db_node = create_node(&conn, None, None, "database", "World Lore DB", None, None, None, None, None, "user").unwrap();
        assert!(db_node.schema_json.is_some());

        let row_props = json!({
            "status": "Canon",
            "note": { "text": "Ancient Sword", "color": "#ef4444" },
            "url": "https://example.com/lore"
        });
        let row = create_node(&conn, None, Some(&db_node.id), "db_row", "Excalibur", None, None, Some("Full page lore"), None, Some(&row_props), "user").unwrap();
        assert_eq!(row.properties_json.as_ref().unwrap()["note"]["color"], "#ef4444");

        upsert_cross_link(&conn, "scene", "proj_a:sc_1", "node", &row.id, Some("Excalibur")).unwrap();
        let backlinks = list_backlinks(&conn, "node", &row.id).unwrap();
        assert_eq!(backlinks.len(), 1);
        assert_eq!(backlinks[0]["sourceId"], "proj_a:sc_1");
    }
}
