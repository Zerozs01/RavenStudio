/** @format */

const { contextBridge, ipcRenderer } = require("electron");

ipcRenderer.setMaxListeners(30);

const ALLOWED_INVOKE_CHANNELS = new Set([
  "db:backup",
  "db:bulkSave",
  "db:delete",
  "db:get",
  "db:init",
  "db:list",
  "db:migrate",
  "db:preflight",
  "db:relTimeline:delete",
  "db:relTimeline:deleteByChar",
  "db:relTimeline:list",
  "db:relTimeline:listByProject",
  "db:relTimeline:save",
  "db:save",
  "db:search",
  "db:stats",
  "dialog:alert",
  "dialog:confirm",
  "dialog:openDirectory",
  "dialog:openFiles",
  "maintenance:purgeSoftDeleted",
  "shell:open",
  "toggle-content-protection",
  "vault:bulkSave",
  "vault:createSnapshot",
  "vault:delete",
  "vault:deleteAllVersions",
  "vault:downloadImage",
  "vault:emptyTrash",
  "vault:export",
  "vault:exportFile",
  "vault:exportFolder",
  "vault:getFullItem",
  "vault:getVersion",
  "vault:importFile",
  "vault:importFiles",
  "vault:list",
  "vault:listTrash",
  "vault:listVersions",
  "vault:load",
  "vault:loadLink",
  "vault:loadResearchMeta",
  "vault:move",
  "vault:moveToTrash",
  "vault:open-folder",
  "vault:openLink",
  "vault:permanentDelete",
  "vault:restoreFromTrash",
  "vault:save",
  "vault:saveLink",
  "vault:savePastedImage",
  "vault:saveResearchMeta",
  "vault:syncTags",
  "vault:updateLink",
  "vault:cacheCanvasAsset",
  "vault:promoteCanvasAsset",
  "vault:deleteCachedAsset",
  "vault:clearCanvasAssetsFolder",
  "vault:startDragAsset",
  "window:focus",
  "window:minimize",
  "window:toggle-maximize",
  "window:close",
  "system:set-titlebar-theme",
]);

const ALLOWED_SEND_CHANNELS = new Set(["app:flush-pending-saves:done"]);
const ALLOWED_ON_CHANNELS = new Set(["app:flush-pending-saves"]);

const requireAllowedChannel = (channelSet, channel, method) => {
  if (!channelSet.has(channel)) {
    throw new Error(`Blocked ipcRenderer.${method} channel: ${channel}`);
  }
};

const rendererBridge = {
  ipcRenderer: {
    invoke: (channel, ...args) => {
      requireAllowedChannel(ALLOWED_INVOKE_CHANNELS, channel, "invoke");
      return ipcRenderer.invoke(channel, ...args);
    },
    send: (channel, ...args) => {
      requireAllowedChannel(ALLOWED_SEND_CHANNELS, channel, "send");
      ipcRenderer.send(channel, ...args);
    },
    on: (channel, listener) => {
      requireAllowedChannel(ALLOWED_ON_CHANNELS, channel, "on");
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },
    removeListener: (channel, listener) => {
      requireAllowedChannel(ALLOWED_ON_CHANNELS, channel, "removeListener");
      ipcRenderer.removeListener(channel, listener);
    },
  },
};

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld("ravenElectron", rendererBridge);
} else {
  window.ravenElectron = rendererBridge;
}

window.addEventListener("DOMContentLoaded", () => {
  const replaceText = (selector, text) => {
    const element = document.getElementById(selector);
    if (element) element.innerText = text;
  };

  for (const type of ["chrome", "node", "electron"]) {
    replaceText(`${type}-version`, process.versions[type]);
  }
});
