/** @format */

/**
 * Vault IPC Handlers — vault CRUD, trash, versions, research meta, import, link
 *
 * Extracted from main.cjs (Phase B1) to reduce file size.
 * Each handler delegates to the vault/import/link service — this module
 * is purely a thin IPC registration layer.
 */

const vault = require("../services/vault.cjs");
const importService = require("../services/importService.cjs");
const linkService = require("../services/linkService.cjs");
const { shell } = require("electron");
const path = require("path");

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

/**
 * Register all vault-related IPC handlers.
 * @param {Electron.IpcMain} ipcMain
 */
function register(ipcMain) {
  // === VAULT CRUD ===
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

  // Get Full Item with Content (Phase 1.2)
  ipcMain.handle("vault:getFullItem", async (event, { category, id }) => {
    return vault.getFullItem(category, id);
  });

  ipcMain.handle("vault:export", async (event, { filename, content }) => {
    return vault.exportData(filename, content);
  });

  ipcMain.handle("vault:open-folder", async () => {
    const result = await shell.openPath(vault.vaultPath);
    return result;
  });

  // Research metadata
  ipcMain.handle(
    "vault:saveResearchMeta",
    async (event, { itemPath, meta }) => {
      return vault.saveResearchMeta(itemPath, meta);
    },
  );

  ipcMain.handle("vault:loadResearchMeta", async (event, { itemPath }) => {
    return vault.loadResearchMeta(itemPath);
  });

  ipcMain.handle("shell:open", async (event, filePath) => {
    let targetPath = filePath;
    if (filePath.startsWith("vault://")) {
      const relative = filePath.replace(/^vault:\/\//, "");
      targetPath = path.join(vault.vaultPath, decodeURI(relative));
    }
    return await shell.openPath(targetPath);
  });

  // === RESEARCH TRASH SYSTEM ===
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

  // === VERSION HISTORY ===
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

  // === FILE IMPORT ===
  ipcMain.handle(
    "vault:importFiles",
    async (_, { sourcePaths, targetFolder, options }) => {
      return await importService.importFiles(
        sourcePaths,
        targetFolder,
        options,
      );
    },
  );

  ipcMain.handle(
    "vault:importFile",
    async (_, { sourcePath, targetFolder, options }) => {
      return await importService.importFile(sourcePath, targetFolder, options);
    },
  );

  // Sync extracted tags with vault tag database
  ipcMain.handle("vault:syncTags", async (_, { extractedTags }) => {
    const results = [];

    for (const tagName of extractedTags) {
      const existingTags = vault.listItems("tags");
      let existingTag = existingTags.find(
        (t) => t.title?.toLowerCase() === tagName.toLowerCase(),
      );

      if (!existingTag) {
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

  // === LINK MANAGEMENT ===
  ipcMain.handle(
    "vault:saveLink",
    async (_, { url, targetFolder, options }) => {
      return await linkService.saveLink(url, targetFolder, options);
    },
  );

  ipcMain.handle("vault:loadLink", async (_, { linkPath }) => {
    return linkService.loadLink(linkPath);
  });

  ipcMain.handle("vault:updateLink", async (_, { linkPath, updates }) => {
    return linkService.updateLink(linkPath, updates);
  });

  ipcMain.handle("vault:openLink", async (_, { url }) => {
    return await shell.openExternal(url);
  });

  ipcMain.handle("vault:downloadImage", async (_, { url, targetFolder }) => {
    return await linkService.downloadImage(url, targetFolder);
  });
}

module.exports = { register };
