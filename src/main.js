const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('node:path');

function open() {
  const win = new BrowserWindow({
    width: 1080, height: 680, minWidth: 860, minHeight: 560,
    frame: false, backgroundColor: '#101014', title: 'SquizyyClient',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  // Die App zeigt nur ihre eigenen Seiten.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile(path.join(__dirname, 'index.html'));
}

ipcMain.on('window', (e, action) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (action === 'min') win.minimize();
  else if (action === 'max') win.isMaximized() ? win.unmaximize() : win.maximize();
  else if (action === 'close') win.close();
});

// Nur diese festen Adressen öffnet die App im Browser.
const LINKS = { discord: 'https://discord.gg/EewHrmQJQ9', news: 'https://github.com/XuroSMP2/SquizyyClient/releases' };
ipcMain.on('link', (e, key) => { if (Object.hasOwn(LINKS, key)) shell.openExternal(LINKS[key]); });

app.whenReady().then(open);
app.on('window-all-closed', () => app.quit());
