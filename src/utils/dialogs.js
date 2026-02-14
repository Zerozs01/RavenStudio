const getIpcRenderer = () => {
  try {
    if (typeof window === "undefined" || typeof window.require !== "function") {
      return null;
    }
    return window.require("electron")?.ipcRenderer ?? null;
  } catch {
    return null;
  }
};

export const showAlert = async ({
  message,
  title = "Notice",
  type = "info",
} = {}) => {
  if (!message) return false;

  const ipcRenderer = getIpcRenderer();
  if (ipcRenderer) {
    try {
      await ipcRenderer.invoke("dialog:alert", { message, title, type });
      return true;
    } catch (err) {
      console.error("dialog:alert failed, falling back to window.alert()", err);
    }
  }

  if (typeof window !== "undefined" && typeof window.alert === "function") {
    window.alert(message);
    return true;
  }

  return false;
};

export default showAlert;
