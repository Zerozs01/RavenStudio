/** @format */

/**
 * Universal Dual-Engine Bridge (Electron + Tauri v2)
 *
 * Automatically detects whether the application is running under:
 * 1) Electron (window.ravenElectron or window.electronAPI)
 * 2) Tauri v2 (window.__TAURI__ or window.__TAURI_INTERNALS__)
 * 3) Web browser fallback
 */

export const isTauri = () => {
  if (typeof window === "undefined") return false;
  return Boolean(window.__TAURI_INTERNALS__ || window.__TAURI__);
};

export const isElectron = () => {
  if (typeof window === "undefined") return false;
  return Boolean(window.ravenElectron?.ipcRenderer || window.electronAPI?.ipcRenderer);
};

export const getAppPlatform = () => {
  if (isTauri()) return "tauri";
  if (isElectron()) return "electron";
  return "web";
};

const createTauriIpcAdapter = () => {
  return {
    isTauri: true,
    invoke: async (channel, payload, ...rest) => {
      // In Tauri v2 with withGlobalTauri: true, invoke is exposed at window.__TAURI__.core.invoke
      const invokeFn =
        window.__TAURI__?.core?.invoke ||
        window.__TAURI_INTERNALS__?.invoke;

      if (typeof invokeFn === "function") {
        return invokeFn("raven_ipc_command", { channel, payload, args: rest });
      }

      console.warn(`[TauriBridge] window.__TAURI__.core.invoke not found for ${channel}`);
      return null;
    },
    on: (channel, callback) => {
      // Stub or Tauri event listener
      if (window.__TAURI__?.event?.listen) {
        let unlistenFn = null;
        window.__TAURI__.event.listen(channel, (event) => callback(null, event.payload)).then((fn) => {
          unlistenFn = fn;
        });
        return () => {
          if (unlistenFn) unlistenFn();
        };
      }
      return () => {};
    },
    send: (channel, payload) => {
      const invokeFn = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
      if (typeof invokeFn === "function") {
        invokeFn("raven_ipc_command", { channel, payload }).catch((err) => {
          console.error(`[TauriBridge] send failed for ${channel}:`, err);
        });
      }
    },
    removeListener: () => {},
  };
};

const getBridgeIpcRenderer = () => {
  if (typeof window === "undefined") return null;

  // 1. Electron bridge
  const electronIpc =
    window.ravenElectron?.ipcRenderer ||
    window.electronAPI?.ipcRenderer;

  if (electronIpc) return electronIpc;

  // 2. Tauri v2 bridge
  if (isTauri()) {
    return createTauriIpcAdapter();
  }

  return null;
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

export const resolveVaultUrl = (url) => {
  if (!url || typeof url !== "string") return url;
  if (!isTauri()) return url;
  if (url.startsWith("vault://")) {
    return `http://vault.localhost/${url.slice("vault://".length).replace(/^\/+/, "")}`;
  }
  if (url.startsWith("raven-asset://")) {
    return `http://raven-asset.localhost/${url.slice("raven-asset://".length).replace(/^\/+/, "")}`;
  }
  return url;
};

export default {
  isTauri,
  isElectron,
  getAppPlatform,
  getIpcRenderer,
  requireIpcRenderer,
  resolveVaultUrl,
};
