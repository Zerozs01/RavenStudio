/** @format */

/**
 * Raven Studio — Electron Main Process
 *
 * v11.x Phase B1: Decomposed into focused IPC handler modules.
 * This file is now purely the app lifecycle orchestrator:
 *   - Window creation & protocol registration
 *   - Import IPC handler modules
 *   - App event lifecycle (ready, quit, activate)
 */

const { app, BrowserWindow, ipcMain, protocol } = require("electron");
const fs = require("fs");
const path = require("path");
const vault = require("./services/vault.cjs");
const importService = require("./services/importService.cjs");
const { closeDatabase } = require("./services/database.cjs");

// === IPC Handler Modules (Phase B1) ===
const vaultHandlers = require("./ipc/vaultHandlers.cjs");
const sqliteHandlers = require("./ipc/sqliteHandlers.cjs");
const dialogHandlers = require("./ipc/dialogHandlers.cjs");
const exportHandlers = require("./ipc/exportHandlers.cjs");
const systemHandlers = require("./ipc/systemHandlers.cjs");

// === CRITICAL: Register custom protocol BEFORE app is ready ===
protocol.registerSchemesAsPrivileged([
  {
    scheme: "vault",
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

// === Window State ===
let mainWindow = null;
let isQuitFinalizing = false;

const getMainWindow = () => mainWindow;

// === Register All IPC Handlers ===
vaultHandlers.register(ipcMain);
sqliteHandlers.register(ipcMain);
dialogHandlers.register(ipcMain, getMainWindow);
exportHandlers.register(ipcMain);
systemHandlers.register(ipcMain, getMainWindow);

// Flush-before-quit helper (needs mainWindow reference)
const requestRendererFlushBeforeQuit =
  systemHandlers.createFlushRequester(getMainWindow);

// === Window Creation ===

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
      webSecurity: false,
    },
  });

  mainWindow = win;

  // Content protection: ON in production, OFF in dev
  win.setContentProtection(!isDev);
  console.log(
    `🛡️ Initial content protection: ${!isDev ? "ON" : "OFF (dev mode)"}`,
  );

  // Remove default menu bar
  win.setMenuBarVisibility(false);

  // DevTools shortcut (since menu is removed)
  win.webContents.on("before-input-event", (event, input) => {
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
    win.loadURL("http://localhost:5174");
  } else {
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }
}

// === App Lifecycle ===

app.whenReady().then(() => {
  // Register vault:// protocol for secure file streaming
  protocol.handle("vault", async (request) => {
    try {
      const url = request.url.replace(/^vault:\/\//, "");
      const decodedUrl = decodeURI(url);
      const filePath = path.join(vault.vaultPath, decodedUrl);

      // Security: prevent path traversal
      if (!filePath.startsWith(vault.vaultPath)) {
        console.error("❌ [vault://] Access Denied - Path Traversal Attempt");
        return new Response("Access Denied", { status: 403 });
      }

      if (!fs.existsSync(filePath)) {
        console.error(`❌ [vault://] File NOT FOUND: ${filePath}`);
        return new Response("File not found", { status: 404 });
      }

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
      console.warn(
        "Renderer flush before quit did not fully complete:",
        flushResult,
      );
    }

    isQuitFinalizing = true;
    app.quit();
    return;
  }

  await importService.cleanup();
  closeDatabase();
});
