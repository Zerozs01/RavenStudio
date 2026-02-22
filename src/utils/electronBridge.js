const getBridgeIpcRenderer = () => {
  if (typeof window === "undefined") return null;
  return (
    window.ravenElectron?.ipcRenderer ||
    window.electronAPI?.ipcRenderer ||
    null
  );
};

export const getIpcRenderer = () => {
  return getBridgeIpcRenderer();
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
