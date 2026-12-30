const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('shell', { window: action => ipcRenderer.send('window', action), link: key => ipcRenderer.send('link', key), skin: name => ipcRenderer.invoke('skin', name),
  play: settings => ipcRenderer.invoke('play', settings),
  account: id => ipcRenderer.invoke('account', id),
  login: id => ipcRenderer.invoke('login', id),
  logout: () => ipcRenderer.invoke('logout'),
  onProgress: callback => ipcRenderer.on('progress', (e, text) => callback(text)),
  update: () => ipcRenderer.invoke('update'),
  rank: name => ipcRenderer.invoke('rank', name) });
