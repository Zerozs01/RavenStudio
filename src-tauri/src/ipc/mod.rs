use crate::bridge::BridgeState;
use crate::db::DbState;
use crate::vault::VaultState;
use serde_json::{json, Value};
use std::collections::HashSet;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, State, Window};

#[tauri::command]
pub async fn raven_ipc_command(
    channel: String,
    payload: Option<Value>,
    app: AppHandle,
    window: Window,
    db_state: State<'_, DbState>,
    vault_state: State<'_, VaultState>,
    bridge_state: State<'_, BridgeState>,
) -> Result<Value, String> {
    let payload = payload.unwrap_or(Value::Null);

    match channel.as_str() {
        // === DATABASE COMMANDS ===
        "db:init" => {
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let stats = db.get_stats()?;
            Ok(json!({ "success": true, "stats": stats }))
        }
        "db:preflight" => {
            let stats = {
                let db = db_state.0.lock().map_err(|e| e.to_string())?;
                db.get_stats().unwrap_or(json!({}))
            };

            let categories = [
                "documents",
                "characters",
                "atlas",
                "places",
                "archive",
                "ideas",
                "tags",
                "canvases",
            ];

            let mut vault_by_cat: Vec<(&str, Vec<Value>)> = Vec::with_capacity(categories.len());
            {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                for cat in &categories {
                    vault_by_cat.push((*cat, vault.list_items(cat).unwrap_or_default()));
                }
            }

            let mut sqlite_by_cat: Vec<Vec<Value>> = Vec::with_capacity(categories.len());
            {
                let db = db_state.0.lock().map_err(|e| e.to_string())?;
                for cat in &categories {
                    sqlite_by_cat.push(db.list(cat).unwrap_or_default());
                }
            }

            let mut category_reports = Vec::new();

            for (idx, cat) in categories.iter().enumerate() {
                let vault_items = std::mem::take(&mut vault_by_cat[idx].1);
                let vault_soft_deleted_count = vault_items.iter().filter(|i| is_soft_deleted(i)).count();
                let active_vault_items: Vec<Value> = vault_items.into_iter().filter(|i| !is_soft_deleted(i)).collect();

                let sqlite_items = std::mem::take(&mut sqlite_by_cat[idx]);
                let active_sqlite_items: Vec<Value> = sqlite_items.into_iter().filter(|i| !is_soft_deleted(i)).collect();

                let active_vault_ids: HashSet<String> = active_vault_items
                    .iter()
                    .filter_map(get_item_id)
                    .collect();

                let active_sqlite_ids: HashSet<String> = active_sqlite_items
                    .iter()
                    .filter_map(get_item_id)
                    .collect();

                let missing_ids: Vec<String> = active_vault_ids
                    .iter()
                    .filter(|id| !active_sqlite_ids.contains(*id))
                    .cloned()
                    .collect();

                let extra_ids: Vec<String> = active_sqlite_ids
                    .iter()
                    .filter(|id| !active_vault_ids.contains(*id))
                    .cloned()
                    .collect();

                let is_exact_match = missing_ids.is_empty() && extra_ids.is_empty();

                category_reports.push(json!({
                    "sourceCategory": cat,
                    "targetCategory": cat,
                    "sqliteCount": active_sqlite_ids.len(),
                    "sourceCount": active_vault_ids.len(),
                    "sourceSoftDeletedCount": vault_soft_deleted_count,
                    "sqliteSoftDeletedCount": 0,
                    "sqliteInferredSoftDeletedCount": 0,
                    "missingCount": missing_ids.len(),
                    "extraCount": extra_ids.len(),
                    "missingIdsSample": missing_ids.iter().take(20).cloned().collect::<Vec<_>>(),
                    "extraIdsSample": extra_ids.iter().take(20).cloned().collect::<Vec<_>>(),
                    "isExactMatch": is_exact_match
                }));
            }

            let mismatch: Vec<Value> = category_reports
                .iter()
                .filter(|c| c.get("isExactMatch").and_then(|v| v.as_bool()) == Some(false))
                .cloned()
                .collect();

            let critical: Vec<Value> = category_reports
                .iter()
                .filter(|c| c.get("missingCount").and_then(|v| v.as_u64()).unwrap_or(0) > 0)
                .cloned()
                .collect();

            Ok(json!({
                "success": true,
                "stats": stats,
                "categories": category_reports,
                "mismatch": mismatch,
                "critical": critical
            }))
        }
        "db:list" => {
            let category = payload.get("category").and_then(|v| v.as_str()).unwrap_or("documents");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let items = db.list(category)?;
            Ok(json!(items))
        }
        "db:get" => {
            let category = payload.get("category").and_then(|v| v.as_str()).unwrap_or("documents");
            let id = payload.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let item = db.get(category, id)?;
            Ok(json!(item))
        }
        "db:save" => {
            let category = payload.get("category").and_then(|v| v.as_str()).unwrap_or("documents");
            let id = payload.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let data = payload.get("data").unwrap_or(&Value::Null);

            let ok = {
                let db = db_state.0.lock().map_err(|e| e.to_string())?;
                db.save(category, id, data)?
            };

            if let Ok(vault) = vault_state.0.lock() {
                let _ = vault.save_item(category, id, data);
            }

            Ok(json!({ "success": ok }))
        }
        "db:bulkSave" => {
            let category = payload.get("category").and_then(|v| v.as_str()).unwrap_or("documents");
            let items = payload.get("items").and_then(|v| v.as_array()).cloned().unwrap_or_default();

            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let mut count = 0;
            for item in &items {
                if let (Some(id), Some(data)) = (item.get("id").and_then(|v| v.as_str()), item.get("data")) {
                    if db.save(category, id, data).unwrap_or(false) {
                        count += 1;
                    }
                }
            }
            Ok(json!({ "success": count == items.len(), "count": count }))
        }
        "db:delete" => {
            let category = payload.get("category").and_then(|v| v.as_str()).unwrap_or("documents");
            let id = payload.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let ok = {
                let db = db_state.0.lock().map_err(|e| e.to_string())?;
                db.delete(category, id)?
            };

            if let Ok(vault) = vault_state.0.lock() {
                let _ = vault.delete_item(category, id);
            }

            Ok(json!(ok))
        }
        "db:search" => {
            let query = payload.get("query").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let results = db.search(query)?;
            Ok(json!(results))
        }
        "db:backup" => {
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let report = db.create_backup(None)?;
            Ok(json!({ "success": true, "path": report.db_backup_path, "report": report }))
        }
        "db:stats" => {
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let stats = db.get_stats()?;
            Ok(stats)
        }
        "db:migrate" => {
            let vault_path = {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                vault.vault_path.clone()
            };

            let categories = [
                "documents",
                "characters",
                "atlas",
                "places",
                "archive",
                "ideas",
                "tags",
                "canvases",
            ];

            let mut vault_by_cat: Vec<Vec<Value>> = Vec::with_capacity(categories.len());
            {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                for cat in &categories {
                    vault_by_cat.push(vault.list_items(cat).unwrap_or_default());
                }
            }

            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let backup_dir = vault_path.join(".backup");
            let backup_report = db.create_backup(None)?;
            let backup_path = Some(backup_report.db_backup_path);

            let mut results = serde_json::Map::new();
            let mut total_source = 0;
            let mut total_migrated = 0;
            let mut total_failed = 0;
            let mut all_valid = true;

            for (idx, cat) in categories.iter().enumerate() {
                let vault_items = std::mem::take(&mut vault_by_cat[idx]);
                let vault_soft_deleted_count = vault_items.iter().filter(|i| is_soft_deleted(i)).count();
                let active_vault_items: Vec<Value> = vault_items.into_iter().filter(|i| !is_soft_deleted(i)).collect();

                let mut migrated_count = 0;
                let mut failed_ids = Vec::new();
                let mut active_vault_ids = HashSet::new();

                for item in &active_vault_items {
                    if let Some(id) = get_item_id(item) {
                        active_vault_ids.insert(id.clone());
                        if db.save(cat, &id, item).unwrap_or(false) {
                            migrated_count += 1;
                        } else {
                            failed_ids.push(id);
                        }
                    }
                }

                // Prune extra/obsolete IDs from SQLite to guarantee database parity
                let sqlite_items = db.list(cat).unwrap_or_default();
                for sq_item in &sqlite_items {
                    if let Some(sq_id) = get_item_id(sq_item) {
                        if !active_vault_ids.contains(&sq_id) {
                            let _ = db.delete(cat, &sq_id);
                        }
                    }
                }

                // Verify target table
                let fresh_sqlite_items = db.list(cat).unwrap_or_default();
                let sqlite_id_set: HashSet<String> = fresh_sqlite_items
                    .iter()
                    .filter_map(get_item_id)
                    .collect();

                let missing_ids: Vec<String> = active_vault_ids
                    .iter()
                    .filter(|id| !sqlite_id_set.contains(*id))
                    .cloned()
                    .collect();

                let missing_count = missing_ids.len();
                let failed_count = failed_ids.len();
                let is_valid = failed_count == 0 && missing_count == 0;

                if !is_valid {
                    all_valid = false;
                }

                total_source += active_vault_ids.len();
                total_migrated += migrated_count;
                total_failed += failed_count + missing_count;

                results.insert(
                    cat.to_string(),
                    json!({
                        "sourceCategory": cat,
                        "targetCategory": cat,
                        "sourceTotalCount": active_vault_items.len() + vault_soft_deleted_count,
                        "sourceSoftDeletedCount": vault_soft_deleted_count,
                        "sourceCount": active_vault_ids.len(),
                        "migratedCount": migrated_count,
                        "targetCount": sqlite_id_set.len(),
                        "skippedItems": 0,
                        "failedIds": failed_ids,
                        "missingIds": missing_ids,
                        "missingCount": missing_count,
                        "extraCount": 0,
                        "isValid": is_valid
                    }),
                );
            }

            let summary = json!({
                "totalSource": total_source,
                "totalMigrated": total_migrated,
                "totalFailed": total_failed,
                "allValid": all_valid
            });

            let timestamp = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_secs())
                .unwrap_or(0);
            let report_filename = format!("sqlite-migration-report-{}.json", timestamp);
            let report_path = backup_dir.join(&report_filename);
            let report_payload = json!({
                "generatedAt": timestamp.to_string(),
                "scope": "active",
                "backupPath": backup_path,
                "summary": summary,
                "results": results,
                "success": all_valid
            });
            let _ = std::fs::create_dir_all(&backup_dir);
            let _ = std::fs::write(&report_path, serde_json::to_string_pretty(&report_payload).unwrap_or_default());

            let report_path_str = report_path.to_string_lossy().to_string();

            if !all_valid {
                return Ok(json!({
                    "success": false,
                    "error": "Migration completed with validation errors. Please review failed/missing IDs.",
                    "backupPath": backup_path,
                    "reportPath": report_path_str,
                    "summary": summary,
                    "results": results
                }));
            }

            Ok(json!({
                "success": true,
                "backupPath": backup_path,
                "reportPath": report_path_str,
                "summary": summary,
                "results": results
            }))
        }

        // === VAULT COMMANDS ===
        "vault:load" => {
            let category = payload.get("category").and_then(|v| v.as_str()).unwrap_or("documents");
            let id = payload.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let item = {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                vault.load_item(category, id)?
            };
            if item.is_some() {
                return Ok(json!(item));
            }
            // Fallback to SQLite
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let row = db.get(category, id)?;
            Ok(json!(row))
        }
        "vault:save" => {
            let category = payload.get("category").and_then(|v| v.as_str()).unwrap_or("documents");
            let id = payload.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let data = payload.get("data").unwrap_or(&Value::Null);

            let ok = {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                vault.save_item(category, id, data)?
            };

            // Also mirror save to SQLite
            if let Ok(db) = db_state.0.lock() {
                let _ = db.save(category, id, data);
            }

            Ok(json!({ "success": ok }))
        }
        "vault:list" => {
            let category = payload.get("category").and_then(|v| v.as_str()).unwrap_or("documents");
            let vault_items = {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                vault.list_items(category).unwrap_or_default()
            };
            if !vault_items.is_empty() {
                return Ok(json!(vault_items));
            }

            // High resilience fallback: If vault JSON directory is empty, read directly from SQLite table
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let db_items = db.list(category)?;
            Ok(json!(db_items))
        }
        "vault:delete" => {
            let category = payload.get("category").and_then(|v| v.as_str()).unwrap_or("documents");
            let id = payload.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let ok = {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                vault.delete_item(category, id)?
            };

            if let Ok(db) = db_state.0.lock() {
                let _ = db.delete(category, id);
            }

            Ok(json!(ok))
        }
        "vault:getFullItem" => {
            let category = payload.get("category").and_then(|v| v.as_str()).unwrap_or("documents");
            let id = payload.get("id").and_then(|v| v.as_str()).unwrap_or("");

            // Try DB first (contains the 12MB of data)
            if let Ok(db) = db_state.0.lock() {
                if let Ok(Some(item)) = db.get(category, id) {
                    return Ok(item);
                }
            }
            let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
            let item = vault.load_item(category, id)?;
            Ok(json!(item))
        }
        "vault:cacheCanvasAsset" => {
            let canvas_id = payload.get("canvasId").and_then(|v| v.as_str()).unwrap_or("default");
            let source_path = payload.get("sourcePath").and_then(|v| v.as_str()).unwrap_or("");
            let filename = payload.get("filename").and_then(|v| v.as_str());

            let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
            let res = vault.cache_canvas_asset(canvas_id, source_path, filename)?;
            Ok(res)
        }
        "vault:open-folder" => {
            let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
            let ok = vault.open_folder()?;
            Ok(json!({ "success": ok }))
        }
        "vault:importFile" => {
            let source_path = payload.get("sourcePath").and_then(|v| v.as_str()).unwrap_or("");
            let target_folder = payload.get("targetFolder").and_then(|v| v.as_str());
            let preserve_original = payload
                .get("options")
                .and_then(|o| o.get("preserveOriginal"))
                .and_then(|v| v.as_bool())
                .unwrap_or(true);
            let research_dir = {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                vault.research_dir()
            };
            crate::vault::research::import_file(&research_dir, source_path, target_folder, preserve_original)
        }
        "vault:importFiles" => {
            let source_paths: Vec<String> = payload
                .get("sourcePaths")
                .and_then(|v| v.as_array())
                .map(|arr| arr.iter().filter_map(|v| v.as_str().map(|s| s.to_string())).collect())
                .unwrap_or_default();
            let target_folder = payload.get("targetFolder").and_then(|v| v.as_str());
            let preserve_original = payload
                .get("options")
                .and_then(|o| o.get("preserveOriginal"))
                .and_then(|v| v.as_bool())
                .unwrap_or(true);
            let research_dir = {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                vault.research_dir()
            };
            let mut results = Vec::with_capacity(source_paths.len());
            let mut imported_count = 0usize;
            for sp in &source_paths {
                let res = crate::vault::research::import_file(&research_dir, sp, target_folder, preserve_original)?;
                if res.get("success").and_then(|v| v.as_bool()) == Some(true) {
                    imported_count += 1;
                }
                results.push(res);
            }
            Ok(json!({
                "success": imported_count > 0 || source_paths.is_empty(),
                "imported": imported_count,
                "results": results
            }))
        }
        "vault:savePastedImage" => {
            let data_url = payload.get("dataUrl").and_then(|v| v.as_str()).unwrap_or("");
            let target_folder = payload.get("targetFolder").and_then(|v| v.as_str());
            let filename = payload.get("filename").and_then(|v| v.as_str());
            let original_name = payload.get("originalName").and_then(|v| v.as_str());
            let research_dir = {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                vault.research_dir()
            };
            crate::vault::research::save_pasted_image(
                &research_dir,
                data_url,
                target_folder,
                filename,
                original_name,
            )
        }
        "vault:loadResearchMeta" => {
            let item_path = payload.get("itemPath").and_then(|v| v.as_str()).unwrap_or("");
            let research_dir = {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                vault.research_dir()
            };
            crate::vault::research::load_research_meta(&research_dir, item_path)
        }
        "vault:saveResearchMeta" => {
            let item_path = payload.get("itemPath").and_then(|v| v.as_str()).unwrap_or("");
            let meta = payload.get("meta").unwrap_or(&Value::Null);
            let research_dir = {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                vault.research_dir()
            };
            crate::vault::research::save_research_meta(&research_dir, item_path, meta)
        }
        "vault:move" => {
            let category = payload.get("category").and_then(|v| v.as_str()).unwrap_or("research");
            let old_id = payload.get("oldId").and_then(|v| v.as_str()).unwrap_or("");
            let new_id = payload.get("newId").and_then(|v| v.as_str()).unwrap_or("");
            if category == "research" {
                let research_dir = {
                    let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                    vault.research_dir()
                };
                let ok = crate::vault::research::move_research_item(&research_dir, old_id, new_id)?;
                return Ok(json!({ "success": ok }));
            }
            Ok(json!({ "success": false }))
        }
        "vault:saveLink" => {
            let url = payload.get("url").and_then(|v| v.as_str()).unwrap_or("");
            let target_folder = payload.get("targetFolder").and_then(|v| v.as_str());
            let options = payload.get("options").unwrap_or(&Value::Null);
            let research_dir = {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                vault.research_dir()
            };
            crate::vault::research::save_link(&research_dir, url, target_folder, options)
        }
        "vault:openLink" | "shell:open" => {
            let target = payload
                .get("url")
                .or_else(|| payload.get("filePath"))
                .and_then(|v| v.as_str())
                .or_else(|| payload.as_str())
                .unwrap_or("");
            if target.is_empty() {
                return Ok(json!({ "success": false, "error": "Empty path/url" }));
            }
            #[cfg(target_os = "windows")]
            {
                let _ = std::process::Command::new("cmd")
                    .args(["/C", "start", "", target])
                    .spawn();
            }
            #[cfg(target_os = "macos")]
            {
                let _ = std::process::Command::new("open").arg(target).spawn();
            }
            #[cfg(target_os = "linux")]
            {
                let _ = std::process::Command::new("xdg-open").arg(target).spawn();
            }
            Ok(json!({ "success": true }))
        }
        "vault:syncTags" => {
            let extracted: Vec<String> = payload
                .get("extractedTags")
                .and_then(|v| v.as_array())
                .map(|arr| arr.iter().filter_map(|v| v.as_str().map(|s| s.to_string())).collect())
                .unwrap_or_default();
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let existing = db.list("tags").unwrap_or_default();
            let mut results = Vec::new();
            for tag_name in extracted {
                let found = existing.iter().find(|t| {
                    t.get("title")
                        .or_else(|| t.get("name"))
                        .and_then(|v| v.as_str())
                        .map(|s| s.eq_ignore_ascii_case(&tag_name))
                        .unwrap_or(false)
                });
                if let Some(tag_obj) = found {
                    results.push(json!({ "name": tag_name, "id": tag_obj.get("id") }));
                }
            }
            Ok(json!(results))
        }
        "vault:bulkSave" => {
            let category = payload.get("category").and_then(|v| v.as_str()).unwrap_or("documents");
            let items = payload.get("items").and_then(|v| v.as_array()).cloned().unwrap_or_default();
            let mut saved = 0usize;
            let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            for item in &items {
                if let Some(id) = item.get("id").and_then(|v| v.as_str()) {
                    if vault.save_item(category, id, item).unwrap_or(false) {
                        let _ = db.save(category, id, item);
                        saved += 1;
                    }
                }
            }
            Ok(json!({ "success": true, "savedCount": saved }))
        }
        "vault:listTrash" => {
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            let items = crate::vault::trash_versions::list_trash(&vault_path)?;
            Ok(json!(items))
        }
        "vault:moveToTrash" => {
            let item_path = payload.get("itemPath").and_then(|v| v.as_str()).unwrap_or("");
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::move_to_trash(&vault_path, item_path)
        }
        "vault:restoreFromTrash" => {
            let trash_name = payload.get("trashName").and_then(|v| v.as_str()).unwrap_or("");
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::restore_from_trash(&vault_path, trash_name)
        }
        "vault:permanentDelete" => {
            let trash_name = payload.get("trashName").and_then(|v| v.as_str()).unwrap_or("");
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::permanent_delete(&vault_path, trash_name)
        }
        "vault:emptyTrash" => {
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::empty_trash(&vault_path)
        }
        "maintenance:purgeSoftDeleted" => {
            let dry_run = payload.get("dryRun").and_then(|v| v.as_bool()).unwrap_or(false);
            let cats: Vec<String> = payload
                .get("categories")
                .and_then(|v| v.as_array())
                .map(|arr| arr.iter().filter_map(|v| v.as_str().map(|s| s.to_string())).collect())
                .unwrap_or_else(|| vec!["characters".to_string(), "places".to_string()]);
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
            if !dry_run {
                let _ = db.create_backup(None)?;
            }
            let mut results = serde_json::Map::new();
            for cat in &cats {
                if cat != "characters" && cat != "places" {
                    continue;
                }
                let items = vault.list_items(cat).unwrap_or_default();
                let mut purged = 0usize;
                for item in &items {
                    if is_soft_deleted(item) {
                        if let Some(id) = get_item_id(item) {
                            if !dry_run {
                                let _ = vault.delete_item(cat, &id);
                                let _ = db.delete(cat, &id);
                            }
                            purged += 1;
                        }
                    }
                }
                results.insert(cat.clone(), json!({ "purged": purged, "dryRun": dry_run }));
            }
            Ok(json!({ "success": true, "results": results }))
        }
        "vault:createSnapshot" => {
            let doc_id = payload.get("docId").and_then(|v| v.as_str()).unwrap_or("");
            let data = payload.get("data").unwrap_or(&Value::Null);
            let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
            crate::vault::trash_versions::create_snapshot(&vault.vault_path, &vault.security, doc_id, data)
        }
        "vault:listVersions" => {
            let doc_id = payload.get("docId").and_then(|v| v.as_str()).unwrap_or("");
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            let list = crate::vault::trash_versions::list_versions(&vault_path, doc_id)?;
            Ok(json!(list))
        }
        "vault:getVersion" => {
            let doc_id = payload.get("docId").and_then(|v| v.as_str()).unwrap_or("");
            let snapshot_id = payload.get("snapshotId").and_then(|v| v.as_str()).unwrap_or("");
            let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
            crate::vault::trash_versions::get_version(&vault.vault_path, &vault.security, doc_id, snapshot_id)
        }
        "vault:deleteAllVersions" => {
            let doc_id = payload.get("docId").and_then(|v| v.as_str()).unwrap_or("");
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::delete_all_versions(&vault_path, doc_id)
        }
        "vault:loadLink" => {
            let link_path = payload.get("linkPath").and_then(|v| v.as_str()).unwrap_or("");
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::load_link(&vault_path, link_path)
        }
        "vault:updateLink" => {
            let link_path = payload.get("linkPath").and_then(|v| v.as_str()).unwrap_or("");
            let updates = payload.get("updates").unwrap_or(&Value::Null);
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::update_link(&vault_path, link_path, updates)
        }
        "vault:downloadImage" => {
            let url = payload.get("url").and_then(|v| v.as_str()).unwrap_or("");
            let target_folder = payload.get("targetFolder").and_then(|v| v.as_str());
            let research_dir = vault_state.0.lock().map_err(|e| e.to_string())?.research_dir();
            crate::vault::research::save_link(&research_dir, url, target_folder, &json!({ "title": url }))
        }
        "vault:export" => {
            let filename = payload.get("filename").and_then(|v| v.as_str()).unwrap_or("export.md");
            let content = payload.get("content").and_then(|v| v.as_str()).unwrap_or("");
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::export_text(&vault_path, filename, content)
        }
        "vault:exportFile" => {
            let item_path = payload.get("itemPath").and_then(|v| v.as_str()).unwrap_or("");
            let dest_dir = payload.get("destDir").and_then(|v| v.as_str()).unwrap_or("");
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::export_file(&vault_path, item_path, dest_dir)
        }
        "vault:exportFolder" => {
            let folder_path = payload.get("folderPath").and_then(|v| v.as_str()).unwrap_or("");
            let dest_dir = payload.get("destDir").and_then(|v| v.as_str()).unwrap_or("");
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::export_folder(&vault_path, folder_path, dest_dir)
        }
        "vault:promoteCanvasAsset" => {
            let canvas_id = payload.get("canvasId").and_then(|v| v.as_str()).unwrap_or("default");
            let filename = payload.get("filename").and_then(|v| v.as_str()).unwrap_or("");
            let target_folder = payload.get("targetFolder").and_then(|v| v.as_str());
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::promote_canvas_asset(&vault_path, canvas_id, filename, target_folder)
        }
        "vault:deleteCachedAsset" => {
            let canvas_id = payload.get("canvasId").and_then(|v| v.as_str()).unwrap_or("default");
            let filename = payload.get("filename").and_then(|v| v.as_str()).unwrap_or("");
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::delete_cached_asset(&vault_path, canvas_id, filename)
        }
        "vault:clearCanvasAssetsFolder" => {
            let canvas_id = payload.get("canvasId").and_then(|v| v.as_str()).unwrap_or("default");
            let vault_path = vault_state.0.lock().map_err(|e| e.to_string())?.vault_path.clone();
            crate::vault::trash_versions::clear_canvas_assets_folder(&vault_path, canvas_id)
        }
        "vault:startDragAsset" => Ok(json!({ "success": true })),
        "db:relTimeline:list" => {
            let character_id = payload.get("characterId").and_then(|v| v.as_str()).unwrap_or("");
            let project_id = payload.get("projectId").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            Ok(json!(db.list_rel_timeline(character_id, project_id)?))
        }
        "db:relTimeline:listByProject" => {
            let project_id = payload.get("projectId").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            Ok(json!(db.list_rel_timeline_by_project(project_id)?))
        }
        "db:relTimeline:save" => {
            let id = payload.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let data = payload.get("data").unwrap_or(&Value::Null);
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let ok = db.save_rel_timeline(id, data)?;
            Ok(json!({ "success": ok, "id": id }))
        }
        "db:relTimeline:delete" => {
            let id = payload.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let ok = db.delete_rel_timeline(id)?;
            Ok(json!({ "success": ok }))
        }
        "db:relTimeline:deleteByChar" => {
            let character_id = payload.get("characterId").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let count = db.delete_rel_timeline_by_char(character_id)?;
            Ok(json!({ "success": true, "deletedCount": count }))
        }
        "dialog:alert" => Ok(json!({ "success": true })),
        "dialog:confirm" => Ok(json!(true)),
        "snapshot:create" => {
            let target_type = payload.get("targetType").and_then(|v| v.as_str()).unwrap_or("scene");
            let target_id = payload.get("targetId").and_then(|v| v.as_str()).unwrap_or("");
            let label = payload.get("label").and_then(|v| v.as_str());
            let trigger_source = payload.get("triggerSource").and_then(|v| v.as_str()).unwrap_or("manual");
            let content_snapshot = payload.get("contentSnapshot").and_then(|v| v.as_str()).unwrap_or("");
            let word_count = payload.get("wordCount").and_then(|v| v.as_i64());
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let res = db.create_doc_snapshot(
                target_type,
                target_id,
                label,
                trigger_source,
                content_snapshot,
                word_count,
            )?;
            Ok(json!(res))
        }
        "snapshot:list" => {
            let target_type = payload.get("targetType").and_then(|v| v.as_str()).unwrap_or("scene");
            let target_id = payload.get("targetId").and_then(|v| v.as_str()).unwrap_or("");
            let limit = payload.get("limit").and_then(|v| v.as_u64()).unwrap_or(50) as usize;
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let list = db.list_doc_snapshots(target_type, target_id, limit)?;
            Ok(json!(list))
        }
        "snapshot:diff" => {
            let snapshot_id = payload.get("snapshotId").and_then(|v| v.as_str()).unwrap_or("");
            let current_content = payload.get("currentContent").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let diff = db.get_doc_snapshot_diff(snapshot_id, current_content)?;
            Ok(json!(diff))
        }
        "snapshot:restore" => {
            let snapshot_id = payload.get("snapshotId").and_then(|v| v.as_str()).unwrap_or("");
            let current_content = payload.get("currentContent").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let restored = db.restore_doc_snapshot(snapshot_id, current_content)?;
            Ok(json!(restored))
        }
        "knowledge:create" => {
            let project_id = payload.get("projectId").and_then(|v| v.as_str());
            let parent_id = payload.get("parentId").and_then(|v| v.as_str());
            let node_type = payload.get("nodeType").and_then(|v| v.as_str()).unwrap_or("page");
            let title = payload.get("title").and_then(|v| v.as_str()).unwrap_or("Untitled");
            let icon = payload.get("icon").and_then(|v| v.as_str());
            let cover_color = payload.get("coverColor").and_then(|v| v.as_str());
            let content_json = payload.get("contentJson").and_then(|v| v.as_str());
            let schema_json = payload.get("schemaJson");
            let properties_json = payload.get("propertiesJson");
            let updated_by = payload.get("updatedBy").and_then(|v| v.as_str()).unwrap_or("user");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let node = db.create_knowledge_node(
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
            )?;
            Ok(json!({ "success": true, "node": node }))
        }
        "knowledge:get" => {
            let id = payload.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            match db.get_knowledge_node_with_breadcrumbs(id)? {
                Some((node, breadcrumbs)) => Ok(json!({ "node": node, "breadcrumbs": breadcrumbs })),
                None => Ok(Value::Null),
            }
        }
        "knowledge:list" => {
            let parent_id = payload.get("parentId").and_then(|v| v.as_str());
            let project_id = payload.get("projectId").and_then(|v| v.as_str());
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let nodes = db.list_knowledge_nodes(parent_id, project_id)?;
            Ok(json!(nodes))
        }
        "knowledge:update" => {
            let id = payload.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let patch = payload.get("patch").unwrap_or(&payload);
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let updated = db.update_knowledge_node(id, patch)?;
            Ok(json!({ "success": updated.is_some(), "node": updated }))
        }
        "knowledge:delete" => {
            let id = payload.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let ok = db.delete_knowledge_node(id)?;
            Ok(json!({ "success": ok }))
        }
        "knowledge:search" => {
            let query = payload.get("query").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            Ok(json!(db.search_cross_link_targets(query)?))
        }
        "crosslink:upsert" => {
            let source_type = payload.get("sourceType").and_then(|v| v.as_str()).unwrap_or("scene");
            let source_id = payload.get("sourceId").and_then(|v| v.as_str()).unwrap_or("");
            let target_type = payload.get("targetType").and_then(|v| v.as_str()).unwrap_or("node");
            let target_id = payload.get("targetId").and_then(|v| v.as_str()).unwrap_or("");
            let link_label = payload.get("linkLabel").and_then(|v| v.as_str());
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            db.upsert_cross_link(source_type, source_id, target_type, target_id, link_label)
        }
        "crosslink:listBacklinks" => {
            let target_type = payload.get("targetType").and_then(|v| v.as_str()).unwrap_or("node");
            let target_id = payload.get("targetId").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            Ok(json!(db.list_cross_backlinks(target_type, target_id)?))
        }
        "canvas:exportProjectTree" => {
            let project_id = payload.get("projectId").and_then(|v| v.as_str()).unwrap_or("");
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            crate::db::canvas_export::export_project_tree_to_canvas(&db, project_id)
        }
        "bridge:status" => {
            let mgr = bridge_state.0.lock().map_err(|e| e.to_string())?;
            Ok(json!(mgr.status()))
        }
        "bridge:start" => {
            let port = payload.get("port").and_then(|v| v.as_u64()).map(|p| p as u16);
            let status = crate::bridge::start_bridge(app, bridge_state.0.clone(), port).await?;
            Ok(json!(status))
        }
        "bridge:stop" => {
            let status = crate::bridge::stop_bridge(&bridge_state.0)?;
            Ok(json!(status))
        }
        "bridge:rotateToken" => {
            let mut mgr = bridge_state.0.lock().map_err(|e| e.to_string())?;
            mgr.rotate_token();
            Ok(json!(mgr.status()))
        }

        // === SYSTEM & THEME COMMANDS ===
        "system:get-env" => {
            let vault_path = {
                let vault = vault_state.0.lock().map_err(|e| e.to_string())?;
                vault.vault_path.to_string_lossy().to_string()
            };
            Ok(json!({
                "isDev": crate::db::env_guard::EnvironmentGuard::is_dev(),
                "env": crate::db::env_guard::EnvironmentGuard::env_name(),
                "vaultPath": vault_path,
            }))
        }
        "backup:create" => {
            let dest_dir = payload
                .get("destDir")
                .and_then(|v| v.as_str())
                .map(|s| s.trim())
                .filter(|s| !s.is_empty())
                .map(std::path::PathBuf::from);
            let db = db_state.0.lock().map_err(|e| e.to_string())?;
            let report = db.create_backup(dest_dir.as_deref())?;
            Ok(json!({ "success": true, "report": report }))
        }
        "system:set-titlebar-theme" | "toggle-content-protection" => {
            Ok(json!({ "success": true }))
        }

        // === DIALOGS ===
        "dialog:openDirectory" => {
            #[cfg(target_os = "windows")]
            {
                let output = std::process::Command::new("powershell")
                    .args(&[
                        "-NoProfile",
                        "-Command",
                        "Add-Type -AssemblyName System.Windows.Forms; $f = New-Object System.Windows.Forms.FolderBrowserDialog; if ($f.ShowDialog() -eq 'OK') { $f.SelectedPath }",
                    ])
                    .output();
                if let Ok(out) = output {
                    let path = String::from_utf8_lossy(&out.stdout).trim().to_string();
                    if !path.is_empty() {
                        return Ok(json!(path));
                    }
                }
            }
            Ok(Value::Null)
        }
        "dialog:openFiles" => {
            #[cfg(target_os = "windows")]
            {
                let output = std::process::Command::new("powershell")
                    .args(&[
                        "-NoProfile",
                        "-Command",
                        "Add-Type -AssemblyName System.Windows.Forms; $f = New-Object System.Windows.Forms.OpenFileDialog; $f.Multiselect = $true; if ($f.ShowDialog() -eq 'OK') { $f.FileNames -join [char]10 }",
                    ])
                    .output();
                if let Ok(out) = output {
                    let raw = String::from_utf8_lossy(&out.stdout);
                    let files: Vec<String> = raw
                        .lines()
                        .map(|s| s.trim().to_string())
                        .filter(|s| !s.is_empty())
                        .collect();
                    return Ok(json!(files));
                }
            }
            Ok(json!([]))
        }

        // === WINDOW CONTROLS ===
        "window:minimize" => {
            let _ = window.minimize();
            Ok(json!({ "success": true }))
        }
        "window:toggle-maximize" => {
            if window.is_maximized().unwrap_or(false) {
                let _ = window.unmaximize();
            } else {
                let _ = window.maximize();
            }
            Ok(json!({ "success": true }))
        }
        "window:close" => {
            let _ = window.close();
            Ok(json!({ "success": true }))
        }
        "window:focus" => {
            let _ = window.set_focus();
            Ok(json!({ "success": true }))
        }

        other => {
            eprintln!("[Tauri IPC] Unhandled channel: {}", other);
            Ok(json!({ "status": "unhandled", "channel": other }))
        }
    }
}

fn is_soft_deleted(item: &Value) -> bool {
    if let Value::Object(map) = item {
        if map.get("isTrashed").and_then(|v| v.as_bool()).unwrap_or(false) {
            return true;
        }
        if map.get("parentId").and_then(|v| v.as_str()) == Some("trash") {
            return true;
        }
        if map.get("trashedAt").map_or(false, |v| !v.is_null()) {
            return true;
        }
        if map.get("deletedAt").map_or(false, |v| !v.is_null()) {
            return true;
        }
    }
    false
}

fn get_item_id(item: &Value) -> Option<String> {
    item.get("id").and_then(|v| v.as_str()).map(|s| s.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn test_is_soft_deleted() {
        assert_eq!(is_soft_deleted(&json!({"id": "1", "title": "Normal"})), false);
        assert_eq!(is_soft_deleted(&json!({"id": "2", "isTrashed": true})), true);
        assert_eq!(is_soft_deleted(&json!({"id": "3", "parentId": "trash"})), true);
        assert_eq!(is_soft_deleted(&json!({"id": "4", "trashedAt": "2026-10-18T22:00:00Z"})), true);
        assert_eq!(is_soft_deleted(&json!({"id": "5", "deletedAt": "2026-10-18T22:00:00Z"})), true);
    }

    #[test]
    fn test_get_item_id() {
        assert_eq!(get_item_id(&json!({"id": "doc_123"})), Some("doc_123".to_string()));
        assert_eq!(get_item_id(&json!({"title": "No ID"})), None);
    }
}
