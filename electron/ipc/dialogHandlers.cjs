/** @format */

/**
 * Dialog IPC Handlers — confirm, alert, openDirectory, openFiles
 *
 * Extracted from main.cjs (Phase B1).
 * Requires `getMainWindow` callback so dialogs attach to the correct parent.
 */

const { dialog } = require("electron");

/**
 * Register all dialog-related IPC handlers.
 * @param {Electron.IpcMain} ipcMain
 * @param {() => Electron.BrowserWindow | null} getMainWindow
 */
function register(ipcMain, getMainWindow) {
  // Confirm dialog (native — prevents Electron focus loss)
  ipcMain.handle(
    "dialog:confirm",
    async (_, { message, title = "Confirm" }) => {
      const mainWindow = getMainWindow();
      if (!mainWindow) return false;

      const result = dialog.showMessageBoxSync(mainWindow, {
        type: "warning",
        buttons: ["Cancel", "OK"],
        defaultId: 1,
        cancelId: 0,
        title: title,
        message: message,
      });

      return result === 1;
    },
  );

  // Alert dialog (native)
  ipcMain.handle(
    "dialog:alert",
    async (_, { message, title = "Notice", type = "info" }) => {
      const mainWindow = getMainWindow();
      if (!mainWindow) return false;

      const normalizedType = [
        "none",
        "info",
        "error",
        "warning",
        "question",
      ].includes(type)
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
    },
  );

  // Open directory picker
  ipcMain.handle("dialog:openDirectory", async () => {
    const mainWindow = getMainWindow();
    if (!mainWindow) return null;

    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ["openDirectory", "createDirectory"],
      title: "Select Export Destination",
    });

    return result.canceled ? null : result.filePaths[0];
  });

  // Open file(s) picker for import
  ipcMain.handle("dialog:openFiles", async () => {
    const mainWindow = getMainWindow();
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
}

module.exports = { register };
