const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('shell', { window: action => ipcRenderer.send('window', action) });
