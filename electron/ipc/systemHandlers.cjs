/** @format */

/**
 * System IPC Handlers — content protection, window focus, flush-before-quit
 *
 * Extracted from main.cjs (Phase B1).
 * Requires `getMainWindow` callback for window reference access.
 */

const { ipcMain: globalIpcMain } = require("electron");

/**
 * Create the flush-before-quit request helper.
 * @param {() => Electron.BrowserWindow | null} getMainWindow
 * @returns {(timeoutMs?: number) => Promise<{ok: boolean, reason?: string, error?: string}>}
 */
function createFlushRequester(getMainWindow) {
  return (timeoutMs = 4000) =>
    new Promise((resolve) => {
      const mainWindow = getMainWindow();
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
        globalIpcMain.removeListener(
          "app:flush-pending-saves:done",
          handleFlushDone,
        );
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

      globalIpcMain.on("app:flush-pending-saves:done", handleFlushDone);
      mainWindow.webContents.send("app:flush-pending-saves", { requestId });
    });
}

/**
 * Register all system-related IPC handlers.
 * @param {Electron.IpcMain} ipcMain
 * @param {() => Electron.BrowserWindow | null} getMainWindow
 */
function register(ipcMain, getMainWindow) {
  // Content protection toggle
  ipcMain.handle("toggle-content-protection", async (_, enabled) => {
    const mainWindow = getMainWindow();
    if (mainWindow) {
      mainWindow.setContentProtection(enabled);
      console.log(`🛡️ Content protection: ${enabled ? "ON" : "OFF"}`);
      return true;
    }
    return false;
  });

  // Window focus restore (after native dialogs)
  ipcMain.handle("window:focus", async () => {
    const mainWindow = getMainWindow();
    if (mainWindow) {
      mainWindow.focus();
      mainWindow.webContents.focus();
      return true;
    }
    return false;
  });
}

module.exports = { register, createFlushRequester };
