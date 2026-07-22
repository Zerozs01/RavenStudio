/** @format */

/**
 * SQLite Database IPC Handlers (Phase 11)
 *
 * Extracted from main.cjs (Phase B1).
 * Covers: init, CRUD, search, stats, backup, preflight, maintenance, migrate.
 */

const fs = require("fs");
const path = require("path");
const vault = require("../services/vault.cjs");
const { getDatabase } = require("../services/database.cjs");

// ── Constants & Helpers ──

const normalizeDbCategory = (category) => {
  const key = String(category || "")
    .trim()
    .toLowerCase();
  if (key === "library") return "archive";
  return key;
};

const SQLITE_CATEGORIES = new Set([
  "documents",
  "characters",
  "atlas",
  "places",
  "archive",
  "ideas",
  "tags",
  "canvases",
  "research_files",
]);

const SQLITE_MIGRATION_PLAN = [
  { source: "documents", target: "documents" },
  { source: "characters", target: "characters" },
  { source: "atlas", target: "atlas" },
  { source: "places", target: "places" },
  { source: "archive", target: "archive" },
  { source: "ideas", target: "ideas" },
  { source: "tags", target: "tags" },
  { source: "canvases", target: "canvases" },
];

const SQLITE_PREFLIGHT_ID_SAMPLE_LIMIT = 20;
const MAINTENANCE_PURGE_ALLOWED = new Set(["characters", "places"]);

const getItemIds = (items) => [
  ...new Set((items || []).map((item) => item?.id).filter(Boolean)),
];

const isSoftDeletedItem = (item) => {
  if (!item || typeof item !== "object") return false;
  return (
    item.isTrashed === true ||
    item.parentId === "trash" ||
    Boolean(item.trashedAt) ||
    Boolean(item.deletedAt)
  );
};

const formatArtifactTimestamp = (date = new Date()) =>
  date.toISOString().replace(/[:.]/g, "-");

const writeMigrationArtifact = ({ backupDir, payload }) => {
  fs.mkdirSync(backupDir, { recursive: true });
  const filename = `sqlite-migration-report-${formatArtifactTimestamp()}.json`;
  const reportPath = path.join(backupDir, filename);
  fs.writeFileSync(reportPath, JSON.stringify(payload, null, 2), "utf8");
  return reportPath;
};

const buildCategoryIntegrity = ({
  db,
  source,
  target,
  includeIdSamples = false,
  includeSoftDeleted = false,
}) => {
  const vaultItems = vault.listItems(source) || [];
  const sqliteItems = db.list(target) || [];
  const vaultSoftDeletedIdSet = new Set(
    vaultItems
      .filter((item) => isSoftDeletedItem(item))
      .map((item) => item?.id)
      .filter(Boolean),
  );
  const sourceActiveItems = includeSoftDeleted
    ? vaultItems
    : vaultItems.filter((item) => !isSoftDeletedItem(item));
  const sqliteActiveItems = includeSoftDeleted
    ? sqliteItems
    : sqliteItems.filter(
        (item) =>
          !isSoftDeletedItem(item) && !vaultSoftDeletedIdSet.has(item?.id),
      );
  const sqliteInferredSoftDeletedCount = includeSoftDeleted
    ? 0
    : sqliteItems.filter((item) => vaultSoftDeletedIdSet.has(item?.id)).length;

  const sourceIds = getItemIds(sourceActiveItems);
  const sourceIdSet = new Set(sourceIds);
  const sqliteIds = getItemIds(sqliteActiveItems);
  const sqliteIdSet = new Set(sqliteIds);

  const missingIds = sourceIds.filter((id) => !sqliteIdSet.has(id));
  const extraIds = sqliteIds.filter((id) => !sourceIdSet.has(id));
  const missingCount = missingIds.length;
  const extraCount = extraIds.length;

  return {
    sourceCategory: source,
    targetCategory: target,
    sourceCount: sourceIds.length,
    sqliteCount: sqliteIds.length,
    sourceSoftDeletedCount: Math.max(
      0,
      vaultItems.length - sourceActiveItems.length,
    ),
    sqliteSoftDeletedCount: Math.max(
      0,
      sqliteItems.length - sqliteActiveItems.length,
    ),
    sqliteInferredSoftDeletedCount,
    missingCount,
    extraCount,
    isExactMatch: missingCount === 0 && extraCount === 0,
    scope: includeSoftDeleted ? "all" : "active",
    ...(includeIdSamples
      ? {
          missingIdsSample: missingIds.slice(
            0,
            SQLITE_PREFLIGHT_ID_SAMPLE_LIMIT,
          ),
          extraIdsSample: extraIds.slice(0, SQLITE_PREFLIGHT_ID_SAMPLE_LIMIT),
        }
      : {}),
  };
};

const runSQLitePreflight = ({
  db,
  includeIdSamples = false,
  includeSoftDeleted = false,
} = {}) => {
  const stats = db.getStats();
  const categories = SQLITE_MIGRATION_PLAN.map(({ source, target }) =>
    buildCategoryIntegrity({
      db,
      source,
      target,
      includeIdSamples,
      includeSoftDeleted,
    }),
  );

  const mismatch = categories.filter((item) => !item.isExactMatch);
  const critical = categories.filter((item) => item.missingCount > 0);

  return { stats, categories, mismatch, critical };
};

// ── IPC Registration ──

/**
 * Register all SQLite-related IPC handlers.
 * @param {Electron.IpcMain} ipcMain
 */
function register(ipcMain) {
  // Initialize database
  ipcMain.handle("db:init", async () => {
    try {
      const db = getDatabase(vault.vaultPath);
      return { success: true, stats: db.getStats() };
    } catch (error) {
      console.error("DB Init Error:", error);
      return { success: false, error: error.message };
    }
  });

  // List items
  ipcMain.handle("db:list", async (event, { category }) => {
    const normalizedCategory = normalizeDbCategory(category);
    if (!SQLITE_CATEGORIES.has(normalizedCategory)) return [];
    const db = getDatabase(vault.vaultPath);
    return db.list(normalizedCategory);
  });

  // Get single item
  ipcMain.handle("db:get", async (event, { category, id }) => {
    const normalizedCategory = normalizeDbCategory(category);
    if (!SQLITE_CATEGORIES.has(normalizedCategory)) return null;
    const db = getDatabase(vault.vaultPath);
    return db.get(normalizedCategory, id);
  });

  // Save item
  ipcMain.handle("db:save", async (event, { category, id, data }) => {
    const normalizedCategory = normalizeDbCategory(category);
    if (!SQLITE_CATEGORIES.has(normalizedCategory)) {
      return {
        success: false,
        error: `Unsupported SQLite category: ${category}`,
      };
    }
    const db = getDatabase(vault.vaultPath);
    const processedData = vault.processBase64Images(normalizedCategory, id, data);
    return db.save(normalizedCategory, id, processedData);
  });

  // Bulk save items (runs in a single transaction)
  ipcMain.handle("db:bulkSave", async (event, { category, items }) => {
    const normalizedCategory = normalizeDbCategory(category);
    if (!SQLITE_CATEGORIES.has(normalizedCategory)) {
      return {
        success: false,
        error: `Unsupported SQLite category: ${category}`,
      };
    }
    const db = getDatabase(vault.vaultPath);
    try {
      const count = db.transaction(() => {
        let savedCount = 0;
        for (const item of items) {
          const processedData = vault.processBase64Images(normalizedCategory, item.id, item.data);
          const res = db.save(normalizedCategory, item.id, processedData);
          if (res?.success) savedCount++;
        }
        return savedCount;
      });
      return { success: count === items.length, count };
    } catch (error) {
      console.error("DB Bulk Save Handler Error:", error);
      return { success: false, error: error.message };
    }
  });

  // Delete item
  ipcMain.handle("db:delete", async (event, { category, id }) => {
    const normalizedCategory = normalizeDbCategory(category);
    if (!SQLITE_CATEGORIES.has(normalizedCategory)) return false;
    const db = getDatabase(vault.vaultPath);
    return db.delete(normalizedCategory, id);
  });

  // Search (FTS5)
  ipcMain.handle("db:search", async (event, { query }) => {
    const db = getDatabase(vault.vaultPath);
    return db.search(query);
  });

  // Stats
  ipcMain.handle("db:stats", async () => {
    const db = getDatabase(vault.vaultPath);
    return db.getStats();
  });

  // Backup
  ipcMain.handle("db:backup", async () => {
    const db = getDatabase(vault.vaultPath);
    const backupDir = path.join(vault.vaultPath, ".backup");
    return db.backup(backupDir);
  });

  // Preflight integrity check
  ipcMain.handle(
    "db:preflight",
    async (
      event,
      { includeIdSamples = false, includeSoftDeleted = false } = {},
    ) => {
      try {
        const db = getDatabase(vault.vaultPath);
        const result = runSQLitePreflight({
          db,
          includeIdSamples,
          includeSoftDeleted,
        });
        return { success: true, ...result };
      } catch (error) {
        console.error("DB Preflight Error:", error);
        return { success: false, error: error.message };
      }
    },
  );

  // Maintenance: purge soft-deleted items
  ipcMain.handle(
    "maintenance:purgeSoftDeleted",
    async (
      _,
      { categories = ["characters", "places"], dryRun = false } = {},
    ) => {
      try {
        const normalizedCategories = [
          ...new Set((categories || []).map(normalizeDbCategory)),
        ].filter((category) => MAINTENANCE_PURGE_ALLOWED.has(category));

        if (normalizedCategories.length === 0) {
          return {
            success: false,
            error: "No supported categories. Allowed: characters, places",
          };
        }

        const db = getDatabase(vault.vaultPath);
        let backupPath = null;
        if (!dryRun) {
          const backupDir = path.join(vault.vaultPath, ".backup");
          backupPath = db.backup(backupDir);
        }

        const results = {};
        for (const category of normalizedCategories) {
          const vaultItems = vault.listItems(category) || [];
          const targetItems = vaultItems.filter(isSoftDeletedItem);
          const targetIds = getItemIds(targetItems);
          const failedIds = [];
          let purgedVault = 0;
          let purgedSQLite = 0;

          for (const id of targetIds) {
            if (!dryRun) {
              const deletedVault = vault.deleteItem(category, id);
              if (!deletedVault) {
                failedIds.push(id);
                continue;
              }
              purgedVault += 1;
              if (SQLITE_CATEGORIES.has(category)) {
                if (db.delete(category, id)) {
                  purgedSQLite += 1;
                }
              }
            }
          }

          const remainingSoftDeleted = (vault.listItems(category) || []).filter(
            isSoftDeletedItem,
          ).length;
          results[category] = {
            scannedCount: vaultItems.length,
            softDeletedCount: targetIds.length,
            purgedVault,
            purgedSQLite,
            remainingSoftDeleted,
            failedIds,
            dryRun: Boolean(dryRun),
          };
        }

        return { success: true, dryRun: Boolean(dryRun), backupPath, results };
      } catch (error) {
        console.error("Maintenance purge soft-deleted error:", error);
        return { success: false, error: error.message };
      }
    },
  );

  // === CHARACTER RELATIONSHIP TIMELINE ===

  // List timeline entries for a character in a project
  ipcMain.handle(
    "db:relTimeline:list",
    async (event, { characterId, projectId }) => {
      try {
        const db = getDatabase(vault.vaultPath);
        const rows = db.statements.listRelTimeline.all(characterId, projectId);
        return rows.map((row) => {
          if (row.snapshot && typeof row.snapshot === "string") {
            try {
              row.snapshot = JSON.parse(row.snapshot);
            } catch (e) {}
          }
          return row;
        });
      } catch (error) {
        console.error("RelTimeline List Error:", error);
        return [];
      }
    },
  );

  // List all timeline entries for a project (for export)
  ipcMain.handle(
    "db:relTimeline:listByProject",
    async (event, { projectId }) => {
      try {
        const db = getDatabase(vault.vaultPath);
        const rows = db.statements.listRelTimelineByProject.all(projectId);
        return rows.map((row) => {
          if (row.snapshot && typeof row.snapshot === "string") {
            try {
              row.snapshot = JSON.parse(row.snapshot);
            } catch (e) {}
          }
          return row;
        });
      } catch (error) {
        console.error("RelTimeline ListByProject Error:", error);
        return [];
      }
    },
  );

  // Save a timeline snapshot
  ipcMain.handle("db:relTimeline:save", async (event, { id, data }) => {
    try {
      const db = getDatabase(vault.vaultPath);
      const snapshot =
        data.snapshot && typeof data.snapshot === "object"
          ? JSON.stringify(data.snapshot)
          : data.snapshot || "[]";

      db.statements.saveRelTimeline.run(
        id,
        data.characterId || data.character_id,
        data.projectId || data.project_id,
        data.chapterKey || data.chapter_key,
        data.chapterTitle || data.chapter_title || null,
        snapshot,
        data.diffNote || data.diff_note || null,
        data.createdAt || data.created_at || null,
      );
      return { success: true, id };
    } catch (error) {
      console.error("RelTimeline Save Error:", error);
      return { success: false, error: error.message };
    }
  });

  // Delete a single timeline entry
  ipcMain.handle("db:relTimeline:delete", async (event, { id }) => {
    try {
      const db = getDatabase(vault.vaultPath);
      const result = db.statements.deleteRelTimeline.run(id);
      return { success: result.changes > 0 };
    } catch (error) {
      console.error("RelTimeline Delete Error:", error);
      return { success: false, error: error.message };
    }
  });

  // Delete all timeline entries for a character (when character is deleted)
  ipcMain.handle(
    "db:relTimeline:deleteByChar",
    async (event, { characterId }) => {
      try {
        const db = getDatabase(vault.vaultPath);
        const result = db.statements.deleteRelTimelineByChar.run(characterId);
        return { success: true, deletedCount: result.changes };
      } catch (error) {
        console.error("RelTimeline DeleteByChar Error:", error);
        return { success: false, error: error.message };
      }
    },
  );

  // Migrate JSON → SQLite
  ipcMain.handle("db:migrate", async () => {
    try {
      const db = getDatabase(vault.vaultPath);

      const backupDir = path.join(vault.vaultPath, ".backup");
      let backupPath = null;
      try {
        backupPath = db.backup(backupDir);
      } catch (backupError) {
        console.warn("SQLite migration backup warning:", backupError.message);
      }

      const results = {};
      for (const { source, target } of SQLITE_MIGRATION_PLAN) {
        const sourceItems = vault.listItems(source) || [];
        const sourceActiveItems = sourceItems.filter(
          (item) => !isSoftDeletedItem(item),
        );
        const sourceIds = sourceActiveItems
          .map((item) => item?.id)
          .filter(Boolean);
        const failedIds = [];
        const skippedItems = sourceActiveItems.length - sourceIds.length;
        const sourceSoftDeletedCount = Math.max(
          0,
          sourceItems.length - sourceActiveItems.length,
        );
        let migratedCount = 0;

        for (const id of sourceIds) {
          const fullItem =
            vault.getFullItem(source, id) ||
            sourceActiveItems.find((item) => item?.id === id);
          if (!fullItem) {
            failedIds.push(id);
            continue;
          }

          const saveResult = db.save(target, id, { ...fullItem, id });
          if (saveResult?.success) {
            migratedCount += 1;
          } else {
            failedIds.push(id);
          }
        }

        const sourceIdSet = new Set(sourceIds);
        const targetIdsBeforePrune = getItemIds(db.list(target) || []);
        const extraIds = targetIdsBeforePrune.filter((id) => !sourceIdSet.has(id));

        // Prune extra/obsolete IDs from SQLite to guarantee database parity
        for (const extraId of extraIds) {
          try {
            db.delete(target, extraId);
          } catch (deleteError) {
            console.warn(`Failed to prune extra ID ${extraId} from SQLite table ${target}:`, deleteError.message);
          }
        }

        const targetIds = new Set(getItemIds(db.list(target) || []));
        const missingIds = sourceIds.filter((id) => !targetIds.has(id));
        const missingCount = missingIds.length;
        const extraCount = 0;
        const isValid = failedIds.length === 0 && missingCount === 0;

        results[source] = {
          sourceCategory: source,
          targetCategory: target,
          sourceTotalCount: sourceItems.length,
          sourceSoftDeletedCount,
          sourceCount: sourceIds.length,
          migratedCount,
          targetCount: targetIds.size,
          skippedItems,
          failedIds,
          missingIds,
          missingCount,
          extraCount,
          extraIdsSample: extraIds.slice(0, SQLITE_PREFLIGHT_ID_SAMPLE_LIMIT),
          isValid,
        };

        console.log(
          `📦 Migrated ${migratedCount}/${sourceIds.length} ${source} -> ${target} (valid=${isValid}, missing=${missingCount}, extra=${extraCount})`,
        );
      }

      db.rebuildFTSIndex();

      const totalSource = Object.values(results).reduce(
        (sum, item) => sum + item.sourceCount,
        0,
      );
      const totalMigrated = Object.values(results).reduce(
        (sum, item) => sum + item.migratedCount,
        0,
      );
      const totalMissing = Object.values(results).reduce(
        (sum, item) => sum + (item.missingCount || 0),
        0,
      );
      const totalFailedIds = Object.values(results).reduce(
        (sum, item) => sum + (item.failedIds?.length || 0),
        0,
      );
      const allValid = Object.values(results).every((item) => item.isValid);
      const summary = {
        totalSource,
        totalMigrated,
        totalFailed: totalFailedIds + totalMissing,
        totalFailedIds,
        totalMissing,
        allValid,
      };

      let reportPath = null;
      try {
        reportPath = writeMigrationArtifact({
          backupDir,
          payload: {
            generatedAt: new Date().toISOString(),
            scope: "active",
            backupPath,
            summary,
            results,
            success: allValid,
          },
        });
      } catch (reportError) {
        console.warn(
          "SQLite migration report write warning:",
          reportError.message,
        );
      }

      if (!allValid) {
        return {
          success: false,
          error:
            "Migration completed with validation errors. Please review failed/missing IDs.",
          backupPath,
          reportPath,
          summary,
          results,
        };
      }

      return { success: true, backupPath, reportPath, summary, results };
    } catch (error) {
      console.error("Migration Error:", error);
      return { success: false, error: error.message };
    }
  });
}

module.exports = { register };
