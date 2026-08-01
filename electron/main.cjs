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

// Append switches to bypass GPU Sandbox and driver issues on Windows
app.commandLine.appendSwitch('disable-gpu-sandbox');
app.commandLine.appendSwitch('no-sandbox');

// Disable security warnings in dev mode to clean up the console (since Vite requires unsafe-eval for HMR)
if (!app.isPackaged) {
  process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = "true";
}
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
  {
    scheme: "raven-asset",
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

  // Resolve app icon: use src/image/ in dev, bundled path in production
  const iconPath = isDev
    ? path.join(__dirname, "../src/image/Raven_Studio.png")
    : path.join(app.getAppPath(), "src/image/Raven_Studio.png");

  const win = new BrowserWindow({
    width: 1920,
    height: 1080,
    backgroundColor: "#050505",
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: "#050505",
      symbolColor: "#a1a1aa",
      height: 36,
    },
    icon: iconPath,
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

  // DevTools is available on-demand via F12 or Ctrl+Shift+I shortcut below to avoid launch delay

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
    win.loadURL("http://127.0.0.1:5190");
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
      const relativePath = path.relative(vault.vaultPath, filePath);
      if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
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

  // Register raven-asset:// protocol for moodboard and research assets
  protocol.handle("raven-asset", async (request) => {
    try {
      const url = request.url.replace(/^raven-asset:\/\//, "");
      const decodedUrl = decodeURI(url);
      
      let filePath = "";
      if (decodedUrl.startsWith("canvas/")) {
        const relativePath = decodedUrl.replace(/^canvas\//, "");
        filePath = path.join(vault.vaultPath, ".canvas_assets", relativePath);
      } else if (decodedUrl.startsWith("research/")) {
        const fileId = decodedUrl.replace(/^research\//, "");
        const db = require("./services/database.cjs").getDatabase(vault.vaultPath);
        const fileRecord = db.get("research_files", fileId);
        if (fileRecord && fileRecord.path) {
          filePath = path.join(vault.vaultPath, fileRecord.path);
        } else {
          console.error(`❌ [raven-asset://] File record NOT FOUND in SQLite for ID: ${fileId}`);
          return new Response("File record not found in DB", { status: 404 });
        }
      } else {
        console.error(`❌ [raven-asset://] Invalid path format: ${decodedUrl}`);
        return new Response("Invalid URL format", { status: 400 });
      }

      // Security check (prevent path traversal)
      const relativeAssetPath = path.relative(vault.vaultPath, filePath);
      if (relativeAssetPath.startsWith("..") || path.isAbsolute(relativeAssetPath)) {
        console.error("❌ [raven-asset://] Access Denied - Path Traversal Attempt");
        return new Response("Access Denied", { status: 403 });
      }

      if (!fs.existsSync(filePath)) {
        console.error(`❌ [raven-asset://] File NOT FOUND on disk: ${filePath}`);
        return new Response("File not found on disk", { status: 404 });
      }

      try {
        return await require("./services/protocolHandler.cjs").handleFileRequest(
          request,
          filePath,
        );
      } catch (err) {
        console.error("❌ [raven-asset://] Protocol Handler Error:", err);
        return new Response("File read error", { status: 500 });
      }
    } catch (error) {
      console.error("❌ [raven-asset://] Fatal Error:", error);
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
