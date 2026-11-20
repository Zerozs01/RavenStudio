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
const { shell, clipboard } = require("electron");
const path = require("path");
const fs = require("fs");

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

  ipcMain.handle("vault:bulkSave", async (event, { category, items }) => {
    try {
      const results = [];
      for (const item of items) {
        const res = vault.saveData(category, item.id, item.data);
        results.push(res);
      }
      const success = results.every((r) => r && r.success);
      return { success, results };
    } catch (error) {
      console.error("Vault Bulk Save Handler Error:", error);
      return { success: false, error: error.message };
    }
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

  // === SAVE PASTED IMAGE (CLIPBOARD / SNIPPING TOOL) ===
  ipcMain.handle(
    "vault:savePastedImage",
    async (_, { dataUrl, targetFolder = "", filename = null, originalName = null } = {}) => {
      try {
        let base64Data = "";
        let ext = "png";

        if (dataUrl && typeof dataUrl === "string" && dataUrl.startsWith("data:image/")) {
          const match = dataUrl.match(/^data:image\/(\w+);base64,(.+)$/);
          if (match) {
            ext = match[1] === "jpeg" ? "jpg" : match[1];
            base64Data = match[2];
          }
        } else if (clipboard) {
          const img = clipboard.readImage();
          if (!img.isEmpty()) {
            const pngBuffer = img.toPNG();
            base64Data = pngBuffer.toString("base64");
            ext = "png";
          }
        }

        if (!base64Data) {
          return { success: false, error: "No image data found in clipboard or request" };
        }

        const researchPath = path.join(vault.vaultPath, "research");
        const targetDir = targetFolder
          ? path.join(researchPath, targetFolder)
          : researchPath;

        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }

        const now = new Date();
        const pad = (n) => String(n).padStart(2, "0");
        const dateStr = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
        const timeStr = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
        const defaultName = `Screenshot_${dateStr}_${timeStr}.${ext}`;

        let finalFilename = filename || defaultName;
        let destPath = path.join(targetDir, finalFilename);

        let counter = 1;
        const nameWithoutExt = path.basename(finalFilename, `.${ext}`);
        while (fs.existsSync(destPath)) {
          finalFilename = `${nameWithoutExt}_${counter}.${ext}`;
          destPath = path.join(targetDir, finalFilename);
          counter++;
        }

        fs.writeFileSync(destPath, base64Data, "base64");

        const relativeId = path
          .relative(researchPath, destPath)
          .replace(/\\/g, "/");

        const metaPath = destPath + ".meta.json";
        const meta = {
          originalName: originalName || finalFilename,
          importedAt: now.toISOString(),
          birthtime: now.toISOString(),
          mtime: now.toISOString(),
          tags: [],
          rating: 0,
        };
        fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf-8");

        vault.invalidateCache("research");

        return {
          success: true,
          id: relativeId,
          filename: finalFilename,
          destPath,
          url: `vault://research/${relativeId}`,
        };
      } catch (err) {
        console.error("Failed to save pasted image:", err);
        return { success: false, error: err.message };
      }
    },
  );

  // === THE BIOLOGICAL VAULT PROTOCOL IPC HANDLERS ===

  // 1. Cache local file or download web image to isolated canvas assets folder
  ipcMain.handle("vault:cacheCanvasAsset", async (event, { canvasId, sourcePath, isWebImage, filename }) => {
    try {
      const destDir = path.join(vault.vaultPath, ".canvas_assets", canvasId);
      if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
      }

      let ext = filename ? path.extname(filename).toLowerCase() : "";
      if (!ext && sourcePath) {
        try {
          const parsedUrl = new URL(sourcePath);
          ext = path.extname(parsedUrl.pathname).toLowerCase();
        } catch (e) {
          ext = path.extname(sourcePath).toLowerCase();
        }
      }
      if (!ext || ![".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg"].includes(ext)) {
        ext = ".jpg";
      }

      const uuid = crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).substring(2, 10);
      const cleanBasename = filename 
        ? path.basename(filename, path.extname(filename)).replace(/[<>:"/\\|?*\s]/g, "_").slice(0, 30)
        : "asset";
      const destFilename = `${cleanBasename}_${uuid}${ext}`;
      const destFilePath = path.join(destDir, destFilename);

      if (isWebImage || sourcePath.startsWith("http://") || sourcePath.startsWith("https://")) {
        // Download web image helper
        await new Promise((resolve, reject) => {
          const https = require("https");
          const http = require("http");
          const parsedUrl = new URL(sourcePath);
          const protocol = parsedUrl.protocol === "https:" ? https : http;

          const download = (urlToGet) => {
            const req = protocol.get(urlToGet, {
              headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
              }
            }, (res) => {
              if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                // follow redirect
                download(res.headers.location);
                return;
              }

              if (res.statusCode !== 200) {
                reject(new Error(`HTTP status code ${res.statusCode}`));
                return;
              }

              const fileStream = fs.createWriteStream(destFilePath);
              res.pipe(fileStream);

              fileStream.on("finish", () => {
                fileStream.close();
                resolve();
              });

              fileStream.on("error", (err) => {
                fs.unlink(destFilePath, () => {});
                reject(err);
              });
            });

            req.on("error", (err) => {
              reject(err);
            });

            req.setTimeout(15000, () => {
              req.destroy();
              reject(new Error("Timeout"));
            });
          };

          download(sourcePath);
        });
      } else {
        // Copy local file
        if (!fs.existsSync(sourcePath)) {
          return { success: false, error: "Source file not found" };
        }
        fs.copyFileSync(sourcePath, destFilePath);
      }

      return {
        success: true,
        path: `raven-asset://canvas/${canvasId}/${destFilename}`,
        filename: destFilename
      };
    } catch (err) {
      console.error("❌ [vault:cacheCanvasAsset] Error:", err);
      return { success: false, error: err.message };
    }
  });

  // 2. Promote file from isolated cache to research pipeline
  ipcMain.handle("vault:promoteCanvasAsset", async (event, { canvasId, filename, targetFolder }) => {
    try {
      const sourceFilePath = path.join(vault.vaultPath, ".canvas_assets", canvasId, filename);
      if (!fs.existsSync(sourceFilePath)) {
        return { success: false, error: "Cache file not found" };
      }

      const destFolder = targetFolder || "";
      const destDir = path.join(vault.vaultPath, "research", destFolder);
      if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
      }

      const destFilePath = path.join(destDir, filename);
      fs.renameSync(sourceFilePath, destFilePath);

      // Save metadata sidecar
      const metaPath = destFilePath + ".meta.json";
      const meta = {
        originalUrl: `raven-asset://canvas/${canvasId}/${filename}`,
        importedAt: new Date().toISOString(),
        tags: [],
        rating: 0
      };
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf-8");

      // Save to SQLite research_files table
      const fileId = `res_file_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const relativePath = path.join("research", destFolder, filename).replace(/\\/g, "/");
      const stat = fs.statSync(destFilePath);
      
      const ext = path.extname(filename).toLowerCase();
      const mimeMap = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".gif": "image/gif",
        ".webp": "image/webp",
        ".svg": "image/svg+xml"
      };
      const mimeType = mimeMap[ext] || "application/octet-stream";

      const db = require("../services/database.cjs").getDatabase(vault.vaultPath);
      await db.save("research_files", fileId, {
        id: fileId,
        filename: filename,
        path: relativePath,
        mime_type: mimeType,
        size: stat.size
      });

      return {
        success: true,
        fileId,
        path: `raven-asset://research/${fileId}`
      };
    } catch (err) {
      console.error("❌ [vault:promoteCanvasAsset] Error:", err);
      return { success: false, error: err.message };
    }
  });

  // 3. Delete single cached file (Apoptosis)
  ipcMain.handle("vault:deleteCachedAsset", async (_, { canvasId, filename }) => {
    try {
      const filePath = path.join(vault.vaultPath, ".canvas_assets", canvasId, filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return { success: true };
      }
      return { success: false, error: "File not found" };
    } catch (err) {
      console.error("❌ [vault:deleteCachedAsset] Error:", err);
      return { success: false, error: err.message };
    }
  });

  // 4. Clear folder of canvas assets when Canvas deleted (Apoptosis)
  ipcMain.handle("vault:clearCanvasAssetsFolder", async (_, { canvasId }) => {
    try {
      const dirPath = path.join(vault.vaultPath, ".canvas_assets", canvasId);
      if (fs.existsSync(dirPath)) {
        fs.rmSync(dirPath, { recursive: true, force: true });
        return { success: true };
      }
      return { success: true, message: "Directory did not exist" };
    } catch (err) {
      console.error("❌ [vault:clearCanvasAssetsFolder] Error:", err);
      return { success: false, error: err.message };
    }
  });

  // 5. Start dragging asset out of Electron (Drag Out)
  ipcMain.handle("vault:startDragAsset", async (event, { src, label }) => {
    try {
      let absolutePath = "";
      if (src.startsWith("raven-asset://canvas/")) {
        const parts = src.replace("raven-asset://canvas/", "").split("/");
        const canvasId = parts[0];
        const filename = parts.slice(1).join("/");
        absolutePath = path.join(vault.vaultPath, ".canvas_assets", canvasId, filename);
      } else if (src.startsWith("raven-asset://research/")) {
        const fileId = src.replace("raven-asset://research/", "");
        const db = require("../services/database.cjs").getDatabase(vault.vaultPath);
        const fileRecord = db.get("research_files", fileId);
        if (fileRecord && fileRecord.path) {
          absolutePath = path.join(vault.vaultPath, fileRecord.path);
        }
      }

      if (absolutePath && fs.existsSync(absolutePath)) {
        const { nativeImage } = require("electron");
        // Create an empty nativeImage as drag icon placeholder (Electron requires it)
        const icon = nativeImage.createEmpty();
        
        event.sender.startDrag({
          file: absolutePath,
          icon: icon
        });
        return { success: true };
      }
      return { success: false, error: "File path could not be resolved or found" };
    } catch (err) {
      console.error("❌ [vault:startDragAsset] Error:", err);
      return { success: false, error: err.message };
    }
  });
}

module.exports = { register };
