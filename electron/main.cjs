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
  // === REGISTER VAULT PROTOCOL ===
  protocol.registerFileProtocol("vault", (request, callback) => {
    try {
      const url = request.url.replace("vault://", "");
      const decodedUrl = decodeURI(url);
      const filePath = path.join(vault.vaultPath, decodedUrl);
      callback({ path: filePath });
    } catch (error) {
      console.error("Vault Protocol error:", error);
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
