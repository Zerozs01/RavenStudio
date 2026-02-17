/** @format */

const {
  app,
  BrowserWindow,
  ipcMain,
  shell,
  dialog,
  protocol,
  net,
  session,
} = require("electron");
const fs = require("fs");
const path = require("path");
const vault = require("./services/vault.cjs");
const importService = require("./services/importService.cjs");
const linkService = require("./services/linkService.cjs");
const { getDatabase, closeDatabase } = require("./services/database.cjs");

// === CRITICAL: Register custom protocol BEFORE app is ready ===
// This is required for vault:// protocol to work in production builds
// Must be called before app.whenReady() according to Electron docs
protocol.registerSchemesAsPrivileged([
  {
    scheme: "vault",
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true, // Required for video streaming
    },
  },
]);

// --- IPC HANDLERS ---
ipcMain.handle("vault:save", async (event, { category, id, data }) => {
  return vault.saveData(category, id, data);
});

ipcMain.handle("vault:load", async (event, { category, id }) => {
  return vault.loadData(category, id);
});

ipcMain.handle("vault:list", async (event, { category, force }) => {
  if (force) {
    vault.invalidateCache(category);
  }
  return vault.listItems(category);
});

ipcMain.handle("vault:delete", async (event, { category, id }) => {
  return vault.deleteItem(category, id);
});

ipcMain.handle("vault:move", async (event, { category, oldId, newId }) => {
  return vault.moveItem(category, oldId, newId);
});

// === NEW: Get Full Item with Content (Phase 1.2) ===
// Use this when opening a document for editing
ipcMain.handle("vault:getFullItem", async (event, { category, id }) => {
  return vault.getFullItem(category, id);
});

ipcMain.handle("vault:export", async (event, { filename, content }) => {
  return vault.exportData(filename, content);
});

// =============================================================
// === SQLite Database IPC Handlers (Phase 11) ===
// =============================================================

const normalizeDbCategory = (category) => {
  const key = String(category || "").trim().toLowerCase();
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

const getItemIds = (items) =>
  [...new Set((items || []).map((item) => item?.id).filter(Boolean))];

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
      .filter(Boolean)
  );
  const sourceActiveItems = includeSoftDeleted
    ? vaultItems
    : vaultItems.filter((item) => !isSoftDeletedItem(item));
  const sqliteActiveItems = includeSoftDeleted
    ? sqliteItems
    : sqliteItems.filter(
        (item) => !isSoftDeletedItem(item) && !vaultSoftDeletedIdSet.has(item?.id)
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
    sourceSoftDeletedCount: Math.max(0, vaultItems.length - sourceActiveItems.length),
    sqliteSoftDeletedCount: Math.max(0, sqliteItems.length - sqliteActiveItems.length),
    sqliteInferredSoftDeletedCount,
    missingCount,
    extraCount,
    isExactMatch: missingCount === 0 && extraCount === 0,
    scope: includeSoftDeleted ? "all" : "active",
    ...(includeIdSamples
      ? {
          missingIdsSample: missingIds.slice(0, SQLITE_PREFLIGHT_ID_SAMPLE_LIMIT),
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
    buildCategoryIntegrity({ db, source, target, includeIdSamples, includeSoftDeleted })
  );

  const mismatch = categories.filter((item) => !item.isExactMatch);
  const critical = categories.filter((item) => item.missingCount > 0);

  return {
    stats,
    categories,
    mismatch,
    critical,
  };
};

// Initialize database (call this early in app lifecycle)
ipcMain.handle("db:init", async () => {
  try {
    const db = getDatabase(vault.vaultPath);
    return { success: true, stats: db.getStats() };
  } catch (error) {
    console.error("DB Init Error:", error);
    return { success: false, error: error.message };
  }
});

// List items from database
ipcMain.handle("db:list", async (event, { category }) => {
  const normalizedCategory = normalizeDbCategory(category);
  if (!SQLITE_CATEGORIES.has(normalizedCategory)) {
    return [];
  }
  const db = getDatabase(vault.vaultPath);
  return db.list(normalizedCategory);
});

// Get single item from database
ipcMain.handle("db:get", async (event, { category, id }) => {
  const normalizedCategory = normalizeDbCategory(category);
  if (!SQLITE_CATEGORIES.has(normalizedCategory)) {
    return null;
  }
  const db = getDatabase(vault.vaultPath);
  return db.get(normalizedCategory, id);
});

// Save item to database
ipcMain.handle("db:save", async (event, { category, id, data }) => {
  const normalizedCategory = normalizeDbCategory(category);
  if (!SQLITE_CATEGORIES.has(normalizedCategory)) {
    return { success: false, error: `Unsupported SQLite category: ${category}` };
  }
  const db = getDatabase(vault.vaultPath);
  return db.save(normalizedCategory, id, data);
});

// Delete item from database
ipcMain.handle("db:delete", async (event, { category, id }) => {
  const normalizedCategory = normalizeDbCategory(category);
  if (!SQLITE_CATEGORIES.has(normalizedCategory)) {
    return false;
  }
  const db = getDatabase(vault.vaultPath);
  return db.delete(normalizedCategory, id);
});

// Search documents (FTS5)
ipcMain.handle("db:search", async (event, { query }) => {
  const db = getDatabase(vault.vaultPath);
  return db.search(query);
});

// Get database stats
ipcMain.handle("db:stats", async () => {
  const db = getDatabase(vault.vaultPath);
  return db.getStats();
});

// Backup database
ipcMain.handle("db:backup", async () => {
  const db = getDatabase(vault.vaultPath);
  const backupDir = path.join(vault.vaultPath, ".backup");
  return db.backup(backupDir);
});

// Validate SQLite coverage against JSON vault source of truth
ipcMain.handle(
  "db:preflight",
  async (event, { includeIdSamples = false, includeSoftDeleted = false } = {}) => {
  try {
    const db = getDatabase(vault.vaultPath);
    const result = runSQLitePreflight({ db, includeIdSamples, includeSoftDeleted });
    return { success: true, ...result };
  } catch (error) {
    console.error("DB Preflight Error:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle(
  "maintenance:purgeSoftDeleted",
  async (
    _,
    { categories = ["characters", "places"], dryRun = false } = {}
  ) => {
    try {
      const normalizedCategories = [...new Set((categories || []).map(normalizeDbCategory))]
        .filter((category) => MAINTENANCE_PURGE_ALLOWED.has(category));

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

        const remainingSoftDeleted = (vault.listItems(category) || []).filter(isSoftDeletedItem).length;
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
  }
);

// Migrate data from JSON files to SQLite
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
      const sourceActiveItems = sourceItems.filter((item) => !isSoftDeletedItem(item));
      const sourceIds = sourceActiveItems.map((item) => item?.id).filter(Boolean);
      const failedIds = [];
      const skippedItems = sourceActiveItems.length - sourceIds.length;
      const sourceSoftDeletedCount = Math.max(0, sourceItems.length - sourceActiveItems.length);
      let migratedCount = 0;

      for (const id of sourceIds) {
        const fullItem =
          vault.getFullItem(source, id) || sourceActiveItems.find((item) => item?.id === id);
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
      const targetIds = new Set(getItemIds(db.list(target) || []));
      const missingIds = sourceIds.filter((id) => !targetIds.has(id));
      const extraIds = [...targetIds].filter((id) => !sourceIdSet.has(id));
      const missingCount = missingIds.length;
      const extraCount = extraIds.length;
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
        `📦 Migrated ${migratedCount}/${sourceIds.length} ${source} -> ${target} (valid=${isValid}, missing=${missingCount}, extra=${extraCount})`
      );
    }

    db.rebuildFTSIndex();

    const totalSource = Object.values(results).reduce((sum, item) => sum + item.sourceCount, 0);
    const totalMigrated = Object.values(results).reduce((sum, item) => sum + item.migratedCount, 0);
    const totalMissing = Object.values(results).reduce((sum, item) => sum + (item.missingCount || 0), 0);
    const totalFailedIds = Object.values(results).reduce(
      (sum, item) => sum + (item.failedIds?.length || 0),
      0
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
      console.warn("SQLite migration report write warning:", reportError.message);
    }

    if (!allValid) {
      return {
        success: false,
        error: "Migration completed with validation errors. Please review failed/missing IDs.",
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

// =============================================================

ipcMain.handle("vault:open-folder", async () => {
  const result = await shell.openPath(vault.vaultPath);
  return result; // returns empty string if success, error message if failure
});

// Save metadata for research items (tags, color)
ipcMain.handle("vault:saveResearchMeta", async (event, { itemPath, meta }) => {
  return vault.saveResearchMeta(itemPath, meta);
});

// Load metadata for research items
ipcMain.handle("vault:loadResearchMeta", async (event, { itemPath }) => {
  return vault.loadResearchMeta(itemPath);
});

ipcMain.handle("shell:open", async (event, filePath) => {
  let targetPath = filePath;
  // If protocol path, resolve to absolute path
  if (filePath.startsWith("vault://")) {
    const relative = filePath.replace(/^vault:\/\//, "");
    targetPath = path.join(vault.vaultPath, decodeURI(relative));
  }
  return await shell.openPath(targetPath);
});

// === CONFIRM DIALOG ===
// Use Electron's native dialog instead of browser confirm() to maintain focus
ipcMain.handle("dialog:confirm", async (_, { message, title = "Confirm" }) => {
  if (!mainWindow) return false;

  const result = dialog.showMessageBoxSync(mainWindow, {
    type: "warning",
    buttons: ["Cancel", "OK"],
    defaultId: 1,
    cancelId: 0,
    title: title,
    message: message,
  });

  // result === 1 means "OK" was clicked
  return result === 1;
});

// === ALERT DIALOG ===
// Use native dialog for informational/error messages instead of browser alert()
ipcMain.handle(
  "dialog:alert",
  async (_, { message, title = "Notice", type = "info" }) => {
    if (!mainWindow) return false;

    const normalizedType = ["none", "info", "error", "warning", "question"].includes(type)
      ? type
      : "info";

    await dialog.showMessageBox(mainWindow, {
      type: normalizedType,
      buttons: ["OK"],
      defaultId: 0,
      cancelId: 0,
      title,
      message,
    });

    return true;
  }
);

// === OPEN DIRECTORY DIALOG ===
ipcMain.handle("dialog:openDirectory", async () => {
  if (!mainWindow) return null;

  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openDirectory", "createDirectory"],
    title: "Select Export Destination",
  });

  return result.canceled ? null : result.filePaths[0];
});

// === OPEN FILE(S) DIALOG FOR IMPORT ===
ipcMain.handle("dialog:openFiles", async () => {
  if (!mainWindow) return null;

  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openFile", "multiSelections"],
    title: "Select Files to Import",
    filters: [
      {
        name: "Images",
        extensions: ["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg"],
      },
      { name: "Documents", extensions: ["pdf", "txt", "md", "doc", "docx"] },
      { name: "Videos", extensions: ["mp4", "webm", "mov", "avi", "mkv"] },
      { name: "All Files", extensions: ["*"] },
    ],
  });

  return result.canceled ? null : result.filePaths;
});
// === EXPORT FOLDER/FILE ===
// Copies files with optional tag embedding + timestamp preservation

// Export single file
ipcMain.handle(
  "vault:exportFile",
  async (event, { category, filePath, destination, withTags }) => {
    const fs = require("fs");
    const sourcePath = path.join(vault.vaultPath, category, filePath);
    const fileName = path.basename(filePath);

    // Try to get original name and timestamps from metadata
    const meta = vault.loadResearchMeta(filePath);
    const exportName = meta?.originalName || fileName;
    const destPath = path.join(destination, exportName);

    try {
      // Get original timestamps from source file (in vault)
      const sourceStat = await fs.promises.stat(sourcePath);

      // Copy file
      await fs.promises.copyFile(sourcePath, destPath);

      // Handle tags
      if (withTags && meta?.tags?.length > 0) {
        await embedTagsToFile(destPath, meta.tags);
      } else {
        await stripTagsFromFile(destPath);
      }

      // === RESTORE ORIGINAL TIMESTAMPS ===
      // Use stored birthtime from meta (original file) or source file timestamps
      const originalBirthtime = meta?.birthtime
        ? new Date(meta.birthtime)
        : sourceStat.birthtime;
      const originalMtime = meta?.mtime
        ? new Date(meta.mtime)
        : sourceStat.mtime;

      await restoreFileTimestamps(destPath, originalBirthtime, originalMtime);

      return { success: true, exportedPath: destPath };
    } catch (err) {
      console.error("Export File Error:", err);
      return { success: false, error: err.message };
    }
  },
);

// Export folder with optional tag embedding
ipcMain.handle(
  "vault:exportFolder",
  async (event, { category, folderPath, destination, withTags }) => {
    const fs = require("fs");
    const sourcePath = path.join(vault.vaultPath, category, folderPath);
    const folderName = path.basename(folderPath);
    const destPath = path.join(destination, folderName);

    try {
      // Create destination folder
      await fs.promises.mkdir(destPath, { recursive: true });

      // Get all files recursively
      const exportedFiles = await exportFolderRecursive(
        sourcePath,
        destPath,
        folderPath,
        withTags,
      );

      return { success: true, count: exportedFiles, destPath };
    } catch (err) {
      console.error("Export Folder Error:", err);
      return { success: false, error: err.message };
    }
  },
);

// Helper: Recursively export folder
async function exportFolderRecursive(
  sourcePath,
  destPath,
  relativeBase,
  withTags,
) {
  const fs = require("fs");
  let count = 0;

  const items = await fs.promises.readdir(sourcePath, { withFileTypes: true });

  for (const item of items) {
    // Skip meta files
    if (item.name.endsWith(".meta.json")) continue;

    const srcItem = path.join(sourcePath, item.name);
    const destItem = path.join(destPath, item.name);
    const relPath = path.join(relativeBase, item.name).replace(/\\/g, "/");

    if (item.isDirectory()) {
      await fs.promises.mkdir(destItem, { recursive: true });
      count += await exportFolderRecursive(
        srcItem,
        destItem,
        relPath,
        withTags,
      );
    } else {
      // Get metadata and source timestamps
      const meta = vault.loadResearchMeta(relPath);
      const sourceStat = await fs.promises.stat(srcItem);
      const exportName = meta?.originalName || item.name;
      const finalDest = path.join(destPath, exportName);

      await fs.promises.copyFile(srcItem, finalDest);
      count++;

      // Handle tags
      if (withTags && meta?.tags?.length > 0) {
        await embedTagsToFile(finalDest, meta.tags);
      } else {
        await stripTagsFromFile(finalDest);
      }

      // Restore original timestamps
      const originalBirthtime = meta?.birthtime
        ? new Date(meta.birthtime)
        : sourceStat.birthtime;
      const originalMtime = meta?.mtime
        ? new Date(meta.mtime)
        : sourceStat.mtime;
      await restoreFileTimestamps(finalDest, originalBirthtime, originalMtime);
    }
  }

  return count;
}

// Helper: Embed tags to file using exiftool
async function embedTagsToFile(filePath, tagIds) {
  try {
    // Get tag titles from IDs
    const allTags = vault.listItems("tags");
    const tagNames = tagIds
      .map((id) => allTags.find((t) => t.id === id)?.title)
      .filter(Boolean);

    if (tagNames.length === 0) return;

    // Use exiftool to embed tags
    const { exiftool } = require("exiftool-vendored");

    await exiftool.write(
      filePath,
      {
        Keywords: tagNames,
        Subject: tagNames,
        XPKeywords: tagNames.join("; "),
      },
      ["-overwrite_original"],
    );

    console.log(
      `📋 Embedded ${tagNames.length} tags to ${path.basename(filePath)}`,
    );
  } catch (err) {
    console.error("Embed tags error:", err);
    // Don't fail export just because tag embedding failed
  }
}

// Helper: Strip all keyword tags from file using exiftool (for "No Tags" export)
async function stripTagsFromFile(filePath) {
  try {
    const { exiftool } = require("exiftool-vendored");

    // Remove all keyword-related metadata
    await exiftool.write(
      filePath,
      {
        Keywords: null, // IPTC
        Subject: null, // XMP
        XPKeywords: null, // Windows
        HierarchicalSubject: null, // Lightroom hierarchy
        TagsList: null, // Other apps
        Categories: null, // Categories
      },
      ["-overwrite_original"],
    );

    console.log(`🧹 Stripped tags from ${path.basename(filePath)}`);
  } catch (err) {
    console.error("Strip tags error:", err);
    // Don't fail export - file may not support metadata
  }
}

// Helper: Restore original file timestamps (Created/Modified dates)
// On Windows, uses PowerShell to set CreationTime (birthtime)
// Uses fs.utimes for mtime/atime (works on all platforms)
async function restoreFileTimestamps(filePath, birthtime, mtime) {
  const fs = require("fs");
  const { exec } = require("child_process");
  const util = require("util");
  const execPromise = util.promisify(exec);

  try {
    // 1. Restore mtime/atime using fs.utimes (cross-platform)
    const atime = mtime; // Use mtime for atime as well
    await fs.promises.utimes(filePath, atime, mtime);

    // 2. Restore birthtime (CreationTime) - Windows only via PowerShell
    if (process.platform === "win32" && birthtime) {
      const isoDate = birthtime.toISOString();
      // PowerShell command to set CreationTime
      const psCommand = `(Get-Item -LiteralPath '${filePath.replace(
        /'/g,
        "''",
      )}').CreationTime = [DateTime]::Parse('${isoDate}')`;

      try {
        await execPromise(`powershell -Command "${psCommand}"`, {
          windowsHide: true,
        });
      } catch (psErr) {
        // If PowerShell fails, try alternative method
        console.warn("PowerShell birthtime restore warning:", psErr.message);
      }
    }

    console.log(`📅 Restored timestamps for ${path.basename(filePath)}`);
  } catch (err) {
    console.error("Restore timestamps error:", err);
    // Don't fail export just because timestamp restoration failed
  }
}

// === SCREENSHOT PROTECTION ===
// Toggle content protection from renderer
let mainWindow = null;
let isQuitFinalizing = false;

const requestRendererFlushBeforeQuit = (timeoutMs = 4000) =>
  new Promise((resolve) => {
    if (
      !mainWindow ||
      mainWindow.isDestroyed() ||
      !mainWindow.webContents ||
      mainWindow.webContents.isDestroyed()
    ) {
      resolve({ ok: false, reason: "no-main-window" });
      return;
    }

    const requestId = `flush_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    let settled = false;
    let timer = null;

    const cleanup = () => {
      ipcMain.removeListener("app:flush-pending-saves:done", handleFlushDone);
      clearTimeout(timer);
    };

    const finish = (result) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const handleFlushDone = (_, payload = {}) => {
      if (payload.requestId !== requestId) return;
      finish({
        ok: payload.success !== false,
        error: payload.error || null,
      });
    };

    timer = setTimeout(() => {
      finish({ ok: false, reason: "timeout" });
    }, timeoutMs);

    ipcMain.on("app:flush-pending-saves:done", handleFlushDone);
    mainWindow.webContents.send("app:flush-pending-saves", { requestId });
  });

ipcMain.handle("toggle-content-protection", async (_, enabled) => {
  if (mainWindow) {
    mainWindow.setContentProtection(enabled);
    console.log(`🛡️ Content protection: ${enabled ? "ON" : "OFF"}`);
    return true;
  }
  return false;
});

// === WINDOW FOCUS ===
// Fix: Restore focus to BrowserWindow after native confirm() dialog
ipcMain.handle("window:focus", async () => {
  if (mainWindow) {
    mainWindow.focus();
    mainWindow.webContents.focus();
    return true;
  }
  return false;
});

// === 🗑️ RESEARCH TRASH SYSTEM ===
ipcMain.handle("vault:moveToTrash", async (_, { itemPath }) => {
  return vault.moveToTrash(itemPath);
});

ipcMain.handle("vault:restoreFromTrash", async (_, { trashName }) => {
  return vault.restoreFromTrash(trashName);
});

ipcMain.handle("vault:listTrash", async () => {
  return vault.listTrash();
});

ipcMain.handle("vault:permanentDelete", async (_, { trashName }) => {
  return vault.permanentDelete(trashName);
});

ipcMain.handle("vault:emptyTrash", async () => {
  return vault.emptyTrash();
});

// === PHASE 3: VERSION HISTORY ===
ipcMain.handle("vault:createSnapshot", async (_, { docId, data }) => {
  return vault.createSnapshot(docId, data);
});

ipcMain.handle("vault:listVersions", async (_, { docId }) => {
  return vault.listVersions(docId);
});

ipcMain.handle("vault:getVersion", async (_, { docId, snapshotId }) => {
  return vault.getVersion(docId, snapshotId);
});

ipcMain.handle("vault:deleteAllVersions", async (_, { docId }) => {
  vault.deleteAllVersions(docId);
  return true;
});

// === 🌑 SHADOW RELOCATION: Intelligent File Import ===
// Imports files with partition-aware move/copy and auto-tag extraction
ipcMain.handle(
  "vault:importFiles",
  async (_, { sourcePaths, targetFolder, options }) => {
    return await importService.importFiles(sourcePaths, targetFolder, options);
  },
);

// Import single file
ipcMain.handle(
  "vault:importFile",
  async (_, { sourcePath, targetFolder, options }) => {
    return await importService.importFile(sourcePath, targetFolder, options);
  },
);

// Sync extracted tags with vault tag database
// This creates new tags if they don't exist and returns tag ID mappings
ipcMain.handle("vault:syncTags", async (_, { extractedTags }) => {
  const results = [];

  for (const tagName of extractedTags) {
    // Load existing tags
    const existingTags = vault.listItems("tags");
    let existingTag = existingTags.find(
      (t) => t.title?.toLowerCase() === tagName.toLowerCase(),
    );

    if (!existingTag) {
      // Create new tag
      const newTagId = `tag_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 7)}`;
      const newTag = {
        id: newTagId,
        title: tagName,
        color: getRandomTagColor(),
        createdAt: new Date().toISOString(),
      };
      vault.saveData("tags", newTagId, newTag);
      existingTag = newTag;
    }

    results.push({ name: tagName, id: existingTag.id });
  }

  return results;
});

// Helper: Random tag color
function getRandomTagColor() {
  const colors = [
    "#ef4444",
    "#f97316",
    "#f59e0b",
    "#84cc16",
    "#22c55e",
    "#10b981",
    "#06b6d4",
    "#3b82f6",
    "#6366f1",
    "#8b5cf6",
    "#a855f7",
    "#ec4899",
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

// === 🌐 WEB ALCHEMIST: Link Management IPC Handlers ===

// Save a web link with auto-fetched Open Graph metadata
ipcMain.handle("vault:saveLink", async (_, { url, targetFolder, options }) => {
  return await linkService.saveLink(url, targetFolder, options);
});

// Load link data from .link.json file
ipcMain.handle("vault:loadLink", async (_, { linkPath }) => {
  return linkService.loadLink(linkPath);
});

// Update link metadata (title, description, tags, rating)
ipcMain.handle("vault:updateLink", async (_, { linkPath, updates }) => {
  return linkService.updateLink(linkPath, updates);
});

// Open link in system browser
ipcMain.handle("vault:openLink", async (_, { url }) => {
  return await shell.openExternal(url);
});

// Download image from URL and save to vault
// Pinterest has strict hotlink protection - may not work for all URLs
ipcMain.handle("vault:downloadImage", async (_, { url, targetFolder }) => {
  return await linkService.downloadImage(url, targetFolder);
});

// --------------------

function createWindow() {
  const isDev = !app.isPackaged;

  const win = new BrowserWindow({
    width: 1600,
    height: 1000,
    backgroundColor: "#050505",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false, // Often needed for local file loading in dev
    },
  });

  // Store reference for IPC
  mainWindow = win;

  // === CONTENT PROTECTION ===
  // ON in production, OFF in dev for debugging
  // Can be toggled via Settings UI
  win.setContentProtection(!isDev);
  console.log(
    `🛡️ Initial content protection: ${!isDev ? "ON" : "OFF (dev mode)"}`,
  );

  // === UI CLEANUP ===
  // Remove default menu bar (File, Edit, View, etc.)
  win.setMenuBarVisibility(false);

  // === CUSTOM SHORTCUTS ===
  // Handle DevTools toggle since menu is removed
  win.webContents.on("before-input-event", (event, input) => {
    // Toggle DevTools: Ctrl+Shift+I or F12
    if (
      (input.control && input.shift && input.key.toLowerCase() === "i") ||
      input.key === "F12"
    ) {
      if (win.webContents.isDevToolsOpened()) {
        win.webContents.closeDevTools();
      } else {
        win.webContents.openDevTools();
      }
      event.preventDefault();
    }
  });

  if (isDev) {
    win.loadURL("http://localhost:5173");
    // win.webContents.openDevTools()
  } else {
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }
}

app.whenReady().then(() => {
  // === REGISTER VAULT PROTOCOL (SECURE STREAMING) ===
  // Implements Crow Explorer Architecture:
  // 1. Internal Protocol Serving (No direct file access)
  // 2. HTTP Range Headers (Video seeking / lazy loading)
  // 3. Security Headers
  protocol.handle("vault", async (request) => {
    const fs = require("fs");

    try {
      // Parse URL: vault://category/path/to/file
      // Note: request.url is the full URL
      const url = request.url.replace(/^vault:\/\//, "");
      const decodedUrl = decodeURI(url); // e.g., "research/myfolder/image.png"

      // DEBUG: Log what's being requested
      console.log(`🔍 [vault://] Request: ${request.url}`);
      console.log(`🔍 [vault://] Decoded URL: ${decodedUrl}`);
      console.log(`🔍 [vault://] Vault Path: ${vault.vaultPath}`);

      const filePath = path.join(vault.vaultPath, decodedUrl);
      console.log(`🔍 [vault://] Resolved Path: ${filePath}`);

      // Security Check: Prevent Path Traversal
      if (!filePath.startsWith(vault.vaultPath)) {
        console.error("❌ [vault://] Access Denied - Path Traversal Attempt");
        return new Response("Access Denied", { status: 403 });
      }

      // Check if file exists BEFORE trying to serve
      if (!fs.existsSync(filePath)) {
        console.error(`❌ [vault://] File NOT FOUND: ${filePath}`);
        return new Response("File not found", { status: 404 });
      }

      console.log(`✅ [vault://] File EXISTS, serving: ${filePath}`);

      // Serve the file
      try {
        return await require("./services/protocolHandler.cjs").handleFileRequest(
          request,
          filePath,
        );
      } catch (err) {
        console.error("❌ [vault://] Protocol Handler Error:", err);
        return new Response("File read error", { status: 500 });
      }
    } catch (error) {
      console.error("❌ [vault://] Fatal Error:", error);
      return new Response("Internal Server Error", { status: 500 });
    }
  });

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// Flush renderer saves + cleanup on app exit
app.on("before-quit", async (event) => {
  if (!isQuitFinalizing) {
    event.preventDefault();
    const flushResult = await requestRendererFlushBeforeQuit(4000);
    if (!flushResult.ok) {
      console.warn("Renderer flush before quit did not fully complete:", flushResult);
    }

    isQuitFinalizing = true;
    app.quit();
    return;
  }

  await importService.cleanup();
  closeDatabase(); // Close SQLite connection
});
