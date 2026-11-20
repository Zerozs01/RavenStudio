/** @format */

/**
 * Export IPC Handlers — exportFile, exportFolder + tag embed + timestamp restore
 *
 * Extracted from main.cjs (Phase B1).
 * Contains helpers: embedTagsToFile, stripTagsFromFile, restoreFileTimestamps.
 */

const fs = require("fs");
const path = require("path");
const vault = require("../services/vault.cjs");

// ── Helpers ──

/**
 * Embed tags to file using exiftool.
 * @param {string} filePath
 * @param {string[]} tagIds
 */
async function embedTagsToFile(filePath, tagIds) {
  try {
    const allTags = vault.listItems("tags");
    const tagNames = tagIds
      .map((id) => allTags.find((t) => t.id === id)?.title)
      .filter(Boolean);

    if (tagNames.length === 0) return;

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
  }
}

/**
 * Strip all keyword tags from file using exiftool.
 * @param {string} filePath
 */
async function stripTagsFromFile(filePath) {
  try {
    const { exiftool } = require("exiftool-vendored");

    await exiftool.write(
      filePath,
      {
        Keywords: null,
        Subject: null,
        XPKeywords: null,
        HierarchicalSubject: null,
        TagsList: null,
        Categories: null,
      },
      ["-overwrite_original"],
    );

    console.log(`🧹 Stripped tags from ${path.basename(filePath)}`);
  } catch (err) {
    console.error("Strip tags error:", err);
  }
}

/**
 * Restore original file timestamps (Created/Modified dates).
 * On Windows, uses PowerShell to set CreationTime (birthtime).
 * @param {string} filePath
 * @param {Date} birthtime
 * @param {Date} mtime
 */
async function restoreFileTimestamps(filePath, birthtime, mtime) {
  const { exec } = require("child_process");
  const util = require("util");
  const execPromise = util.promisify(exec);

  try {
    const atime = mtime;
    await fs.promises.utimes(filePath, atime, mtime);

    if (process.platform === "win32" && birthtime) {
      const isoDate = birthtime.toISOString();
      const psCommand = `(Get-Item -LiteralPath '${filePath.replace(
        /'/g,
        "''",
      )}').CreationTime = [DateTime]::Parse('${isoDate}')`;

      try {
        await execPromise(`powershell -Command "${psCommand}"`, {
          windowsHide: true,
        });
      } catch (psErr) {
        console.warn("PowerShell birthtime restore warning:", psErr.message);
      }
    }

    console.log(`📅 Restored timestamps for ${path.basename(filePath)}`);
  } catch (err) {
    console.error("Restore timestamps error:", err);
  }
}

/**
 * Recursively export a folder.
 */
async function exportFolderRecursive(
  sourcePath,
  destPath,
  relativeBase,
  withTags,
) {
  let count = 0;

  const items = await fs.promises.readdir(sourcePath, { withFileTypes: true });

  for (const item of items) {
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
      const meta = vault.loadResearchMeta(relPath);
      const sourceStat = await fs.promises.stat(srcItem);
      const exportName = meta?.originalName || item.name;
      const finalDest = path.join(destPath, exportName);

      await fs.promises.copyFile(srcItem, finalDest);
      count++;

      if (withTags && meta?.tags?.length > 0) {
        await embedTagsToFile(finalDest, meta.tags);
      } else {
        await stripTagsFromFile(finalDest);
      }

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

// ── IPC Registration ──

/**
 * Register all export-related IPC handlers.
 * @param {Electron.IpcMain} ipcMain
 */
function register(ipcMain) {
  // Export single file
  ipcMain.handle(
    "vault:exportFile",
    async (event, { category, filePath, destination, withTags }) => {
      const sourcePath = path.join(vault.vaultPath, category, filePath);
      const fileName = path.basename(filePath);

      const meta = vault.loadResearchMeta(filePath);
      const exportName = meta?.originalName || fileName;
      const destPath = path.join(destination, exportName);

      try {
        const sourceStat = await fs.promises.stat(sourcePath);

        await fs.promises.copyFile(sourcePath, destPath);

        if (withTags && meta?.tags?.length > 0) {
          await embedTagsToFile(destPath, meta.tags);
        } else {
          await stripTagsFromFile(destPath);
        }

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

  // Export folder
  ipcMain.handle(
    "vault:exportFolder",
    async (event, { category, folderPath, destination, withTags }) => {
      const sourcePath = path.join(vault.vaultPath, category, folderPath);
      const folderName = path.basename(folderPath);
      const destPath = path.join(destination, folderName);

      try {
        await fs.promises.mkdir(destPath, { recursive: true });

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

  // Export batch .txt files per scene/page into user-selected directory
  ipcMain.handle(
    "vault:exportBatchFiles",
    async (event, { defaultFolderName = "Exported_Manuscript_Pages", files = [] }) => {
      try {
        const { dialog, BrowserWindow } = require("electron");
        const focusedWindow = BrowserWindow.getFocusedWindow();
        const dialogResult = await dialog.showOpenDialog(focusedWindow || undefined, {
          properties: ["openDirectory", "createDirectory"],
          title: "Select Directory to Save .txt Pages / Scenes",
        });

        if (dialogResult.canceled || !dialogResult.filePaths[0]) {
          return { success: false, canceled: true };
        }

        const targetBaseDir = dialogResult.filePaths[0];
        const targetDir = path.join(targetBaseDir, defaultFolderName);
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }

        let count = 0;
        for (const file of files) {
          const filePath = path.join(targetDir, file.relativePath);
          const fileDir = path.dirname(filePath);
          if (!fs.existsSync(fileDir)) {
            fs.mkdirSync(fileDir, { recursive: true });
          }
          fs.writeFileSync(filePath, file.content || "", "utf-8");
          count++;
        }

        return { success: true, count, path: targetDir };
      } catch (err) {
        console.error("Batch Export Error:", err);
        return { success: false, error: err.message };
      }
    },
  );
}

module.exports = { register };
