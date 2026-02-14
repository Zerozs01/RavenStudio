/** @format */

const { contextBridge, ipcRenderer } = require("electron");

const rendererBridge = {
  ipcRenderer: {
    invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
    send: (channel, ...args) => ipcRenderer.send(channel, ...args),
    on: (channel, listener) => {
      ipcRenderer.on(channel, listener);
      return () => ipcRenderer.removeListener(channel, listener);
    },
    removeListener: (channel, listener) =>
      ipcRenderer.removeListener(channel, listener),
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
