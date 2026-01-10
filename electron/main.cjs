/** @format */

const {
  app,
  BrowserWindow,
  ipcMain,
  shell,
  dialog,
  protocol,
} = require("electron");
const path = require("path");
const vault = require("./services/vault.cjs");

// --- IPC HANDLERS ---
ipcMain.handle("vault:save", async (event, { category, id, data }) => {
  return vault.saveData(category, id, data);
});

ipcMain.handle("vault:load", async (event, { category, id }) => {
  return vault.loadData(category, id);
});

ipcMain.handle("vault:list", async (event, { category }) => {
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

// === OPEN DIRECTORY DIALOG ===
ipcMain.handle("dialog:openDirectory", async () => {
  if (!mainWindow) return null;

  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openDirectory", "createDirectory"],
    title: "Select Export Destination",
  });

  return result.canceled ? null : result.filePaths[0];
});

// === EXPORT FOLDER ===
// Copies all files from a vault folder to a destination
ipcMain.handle(
  "vault:exportFolder",
  async (event, { category, folderPath, destination }) => {
    const fs = require("fs");
    const sourcePath = path.join(vault.vaultPath, category, folderPath);
    const destPath = path.join(destination, path.basename(folderPath));

    try {
      // fs.cpSync is available in Node 16.7+
      fs.cpSync(sourcePath, destPath, { recursive: true });
      return { success: true, count: -1 }; // Count not calculated for simplicity
    } catch (err) {
      console.error("Export Error:", err);
      return { success: false, error: err.message };
    }
  }
);

// === SCREENSHOT PROTECTION ===
// Toggle content protection from renderer
let mainWindow = null;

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
// --------------------

function createWindow() {
  const isDev = !app.isPackaged;

  const win = new BrowserWindow({
    width: 1600,
    height: 1000,
    backgroundColor: "#050505",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: true,
      contextIsolation: false, // For direct FS access in Sovereign mode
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
    `🛡️ Initial content protection: ${!isDev ? "ON" : "OFF (dev mode)"}`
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
    try {
      // Parse URL: vault://category/path/to/file
      // Note: request.url is the full URL
      const url = request.url.replace(/^vault:\/\//, "");
      const decodedUrl = decodeURI(url); // e.g., "research/myfolder/image.png"

      // Determine absolute path
      // Logic: If path starts with category name that maps to a folder, use it.
      // Current vault structure: RavenVault/{category}/{id}
      // But decodedUrl already contains "category/..." usually?
      // Let's check how frontend calls it.
      // Frontend: `vault://${item.path}` ???
      // Wait, item.path in vault.cjs scanDirectory returns: `vault://research/relative/path`
      // So decodedUrl is "research/relative/path"

      const filePath = path.join(vault.vaultPath, decodedUrl);

      // Security Check: Prevent Path Traversal
      if (!filePath.startsWith(vault.vaultPath)) {
        return new Response("Access Denied", { status: 403 });
      }

      // Check if file exists
      // We can use fs.promises.stat to check existence/type
      try {
        // Use Node's built-in fetch/Response if available, or construct Response manually.
        // Electron protocol.handle expects a standard Request/Response object (Fetch API)

        // However, for Range requests (Video), we need to handle headers manually.
        return await require("./services/protocolHandler.cjs").handleFileRequest(
          request,
          filePath
        );
      } catch (err) {
        console.error("Protocol File Error:", err);
        return new Response("File not found", { status: 404 });
      }
    } catch (error) {
      console.error("Vault Protocol Fatal Error:", error);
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
