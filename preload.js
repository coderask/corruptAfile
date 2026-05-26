const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('api', {
  corruptFile: (filePath, severity) =>
    ipcRenderer.invoke('corrupt-file', { filePath, severity }),
  pickFile: () => ipcRenderer.invoke('pick-file'),
  revealFile: (filePath) => ipcRenderer.invoke('reveal-file', filePath),
  pathForFile: (file) => {
    try {
      return webUtils.getPathForFile(file);
    } catch {
      return file.path || null;
    }
  }
});
