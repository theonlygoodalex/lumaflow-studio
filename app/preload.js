const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("sharpAeApp", {
  getStatus: () => ipcRenderer.invoke("setup:status"),
  installExtension: () => ipcRenderer.invoke("setup:install-extension"),
  startBridge: () => ipcRenderer.invoke("setup:start-bridge"),
  stopBridge: () => ipcRenderer.invoke("setup:stop-bridge"),
  openExtensionFolder: () => ipcRenderer.invoke("setup:open-extension-folder"),
  openAdobeHelp: () => ipcRenderer.invoke("setup:open-adobe-debug-help"),
  rememberSharpPath: (sharpPath) => ipcRenderer.invoke("setup:remember-sharp-path", sharpPath),
  onBridgeLog: (callback) => ipcRenderer.on("bridge-log", (_event, payload) => callback(payload)),
  onBridgeStatus: (callback) => ipcRenderer.on("bridge-status", (_event, payload) => callback(payload))
});
