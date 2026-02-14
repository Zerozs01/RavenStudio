const getBridgeIpcRenderer = () => {
  if (typeof window === "undefined") return null;
  return (
    window.ravenElectron?.ipcRenderer ||
    window.electronAPI?.ipcRenderer ||
    null
  );
};

export const getIpcRenderer = () => {
  const bridgedIpcRenderer = getBridgeIpcRenderer();
  if (bridgedIpcRenderer) return bridgedIpcRenderer;

  try {
    if (typeof window !== "undefined" && typeof window.require === "function") {
      return window.require("electron")?.ipcRenderer ?? null;
    }
  } catch {
    // ignore
  }

  return null;
};

export const requireIpcRenderer = () => {
  const ipcRenderer = getIpcRenderer();
  if (!ipcRenderer) {
    throw new Error("ipcRenderer is unavailable in this environment");
  }
  return ipcRenderer;
};

export default {
  getIpcRenderer,
  requireIpcRenderer,
};
