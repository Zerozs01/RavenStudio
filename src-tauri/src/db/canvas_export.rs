use crate::db::knowledge;
use crate::db::DatabaseService;
use serde_json::{json, Value};
use uuid::Uuid;

/// Exports a project's manuscript tree (chapters/scenes) and associated knowledge nodes
/// into a ReactFlow-compatible Canvas record saved in `canvases`.
pub fn export_project_tree_to_canvas(
    db: &DatabaseService,
    project_id: &str,
) -> Result<Value, String> {
    let doc = db
        .get("documents", project_id)?
        .ok_or_else(|| format!("Project '{}' not found", project_id))?;

    let project_title = doc
        .get("title")
        .and_then(|v| v.as_str())
        .unwrap_or("Untitled Project");

    let mut nodes: Vec<Value> = Vec::new();
    let mut edges: Vec<Value> = Vec::new();

    let root_node_id = format!("tree_root_{}", project_id);
    nodes.push(json!({
        "id": root_node_id,
        "type": "sceneNode",
        "position": { "x": 400, "y": 40 },
        "data": {
            "title": format!("📘 {}", project_title),
            "summary": "Project Root",
            "status": "writing",
            "targetDocId": project_id
        }
    }));

    // 1. Manuscript Chapters & Scenes
    if let Some(manuscript) = doc.get("manuscript").and_then(|v| v.as_array()) {
        for (ch_idx, chapter) in manuscript.iter().enumerate() {
            let ch_title = chapter
                .get("title")
                .and_then(|v| v.as_str())
                .unwrap_or("Chapter");
            let ch_node_id = format!("tree_ch_{}_{}", project_id, ch_idx);
            let ch_x = (ch_idx as i64) * 320;

            nodes.push(json!({
                "id": ch_node_id,
                "type": "sceneNode",
                "position": { "x": ch_x, "y": 220 },
                "data": {
                    "title": format!("📂 {}", ch_title),
                    "summary": format!("Chapter {}", ch_idx + 1),
                    "status": "writing",
                    "targetDocId": project_id
                }
            }));
            edges.push(json!({
                "id": format!("e_{}_{}", root_node_id, ch_node_id),
                "source": root_node_id,
                "target": ch_node_id,
                "type": "smoothstep"
            }));

            if let Some(scenes) = chapter.get("scenes").and_then(|v| v.as_array()) {
                for (sc_idx, scene) in scenes.iter().enumerate() {
                    let sc_title = scene
                        .get("title")
                        .and_then(|v| v.as_str())
                        .unwrap_or("Scene");
                    let sc_status = scene
                        .get("status")
                        .and_then(|v| v.as_str())
                        .unwrap_or("draft");
                    let sc_node_id = format!("tree_sc_{}_{}_{}", project_id, ch_idx, sc_idx);
                    let sc_y = 400 + (sc_idx as i64) * 160;

                    nodes.push(json!({
                        "id": sc_node_id,
                        "type": "sceneNode",
                        "position": { "x": ch_x, "y": sc_y },
                        "data": {
                            "title": sc_title,
                            "summary": scene.get("synopsis").and_then(|v| v.as_str()).unwrap_or(""),
                            "status": sc_status,
                            "targetDocId": project_id
                        }
                    }));
                    edges.push(json!({
                        "id": format!("e_{}_{}", ch_node_id, sc_node_id),
                        "source": ch_node_id,
                        "target": sc_node_id,
                        "type": "smoothstep"
                    }));
                }
            }
        }
    }

    // 2. Knowledge Nodes attached to this project
    let k_nodes = db.list_knowledge_nodes(None, Some(project_id))?;
    for (k_idx, kn) in k_nodes.iter().enumerate() {
        let kn_node_id = format!("tree_kn_{}", kn.id);
        let parent_canvas_id = kn
            .parent_id
            .as_ref()
            .map(|pid| format!("tree_kn_{}", pid))
            .unwrap_or_else(|| root_node_id.clone());

        nodes.push(json!({
            "id": kn_node_id,
            "type": "sceneNode",
            "position": { "x": -320 - ((k_idx as i64 % 2) * 280), "y": 220 + (k_idx as i64) * 150 },
            "data": {
                "title": format!("{} {}", kn.icon.as_deref().unwrap_or("📄"), kn.title),
                "summary": format!("Knowledge ({})", kn.node_type),
                "status": "done",
                "targetDocId": project_id
            }
        }));
        edges.push(json!({
            "id": format!("e_{}_{}", parent_canvas_id, kn_node_id),
            "source": parent_canvas_id,
            "target": kn_node_id,
            "type": "smoothstep"
        }));
    }

    // Avoid unused import warning if knowledge module helper is checked
    let _ = knowledge::default_database_schema();

    let canvas_id = format!("canvas_tree_{}_{}", project_id, &Uuid::now_v7().to_string()[..8]);
    let canvas_payload = json!({
        "id": canvas_id,
        "name": format!("{} — Structure Map", project_title),
        "nodes": nodes,
        "edges": edges,
        "viewport": { "x": 0, "y": 0, "zoom": 0.85 },
        "meta": { "generatedFromProject": project_id }
    });

    db.save("canvases", &canvas_id, &canvas_payload)?;

    Ok(json!({
        "success": true,
        "canvasId": canvas_id,
        "nodeCount": nodes.len(),
        "edgeCount": edges.len()
    }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;
    use std::fs;

    #[test]
    fn test_export_project_tree_creates_canvas_with_nodes_and_edges() {
        let dir = env::temp_dir().join(format!("raven_canvas_exp_{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        let db = DatabaseService::init(&dir).unwrap();

        db.save(
            "documents",
            "proj_1",
            &json!({
                "id": "proj_1",
                "title": "Chronicles",
                "manuscript": [
                    { "id": "c1", "title": "Act I", "scenes": [{ "id": "s1", "title": "Opening" }] }
                ]
            }),
        )
        .unwrap();

        let res = export_project_tree_to_canvas(&db, "proj_1").unwrap();
        assert_eq!(res["success"], true);
        assert_eq!(res["nodeCount"], 3); // root + chapter + scene
        assert_eq!(res["edgeCount"], 2);

        let _ = fs::remove_dir_all(&dir);
    }
}
