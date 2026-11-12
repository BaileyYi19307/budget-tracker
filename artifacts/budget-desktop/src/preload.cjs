const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("budgetDesktop", {
  isDesktop: true,
  getState: () => ipcRenderer.invoke("desktop:getState"),
  newDocument: () => ipcRenderer.invoke("desktop:new"),
  openDocument: () => ipcRenderer.invoke("desktop:open"),
  saveDocument: () => ipcRenderer.invoke("desktop:save"),
  saveDocumentAs: () => ipcRenderer.invoke("desktop:saveAs"),
  openSample: () => ipcRenderer.invoke("desktop:openSample"),
  onState: (handler) => {
    const listener = (_event, state) => handler(state);
    ipcRenderer.on("desktop:state", listener);
    return () => ipcRenderer.removeListener("desktop:state", listener);
  },
  onReload: (handler) => {
    const listener = () => handler();
    ipcRenderer.on("desktop:reload", listener);
    return () => ipcRenderer.removeListener("desktop:reload", listener);
  },
});
