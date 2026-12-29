const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('shell', { window: action => ipcRenderer.send('window', action), link: key => ipcRenderer.send('link', key), skin: name => ipcRenderer.invoke('skin', name) });
