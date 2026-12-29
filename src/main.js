const { app, BrowserWindow, ipcMain, shell, net } = require('electron');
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

// Skin zum Namen, direkt von Mojang.
async function skin(name) {
  if (!/^\w{3,16}$/.test(name)) return null;
  const json = async url => { const r = await net.fetch(url, { signal: AbortSignal.timeout(8000) }); return r.status === 200 ? r.json() : null; };
  const user = await json(`https://api.mojang.com/users/profiles/minecraft/${name}`);
  if (!user || !/^[0-9a-f]{32}$/.test(user.id)) return null;
  const profile = await json(`https://sessionserver.mojang.com/session/minecraft/profile/${user.id}`);
  const textures = profile && JSON.parse(Buffer.from(profile.properties[0].value, 'base64').toString()).textures;
  const url = textures?.SKIN?.url?.replace(/^http:/, 'https:');
  if (!url?.startsWith('https://textures.minecraft.net/')) return null;
  const png = await net.fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!png.ok) return null;
  return { data: 'data:image/png;base64,' + Buffer.from(await png.arrayBuffer()).toString('base64'), slim: textures.SKIN.metadata?.model === 'slim' };
}
ipcMain.handle('skin', (e, name) => skin(String(name)).catch(() => null));

app.whenReady().then(open);
app.on('window-all-closed', () => app.quit());
