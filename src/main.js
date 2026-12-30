const { app, BrowserWindow, ipcMain, shell, net } = require('electron');
const path = require('node:path');
const { install } = require('./install.js');
const launcher = require('./launcher.js');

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

// Spielen: alles einrichten und den offiziellen Launcher öffnen.
let busy = false;
ipcMain.handle('play', async (e, settings) => {
  if (busy) return { ok: false, text: 'Läuft schon.' };
  busy = true;
  try {
    if (await launcher.running()) return { ok: false, text: 'Bitte schließ zuerst den Minecraft Launcher und drück dann nochmal auf Spielen.' };
    const mods = Object.fromEntries(['squizyymod', 'sodium', 'lithium', 'iris', 'modmenu'].map(key => [key, settings?.mods?.[key] === true]));
    await install({
      mcDir: path.join(app.getPath('appData'), process.platform === 'darwin' ? 'minecraft' : '.minecraft'),
      bundledJar: app.isPackaged ? path.join(process.resourcesPath, 'SquizyyClient-Mod.jar') : path.join(__dirname, '..', 'SquizyyClient-Mod.jar'),
      iconFile: path.join(__dirname, 'profile-icon.png'),
      mods,
      ram: settings?.ram,
      fetchImpl: (url, options) => net.fetch(url, options),
      progress: text => e.sender.send('progress', text)
    });
    return launcher.open()
      ? { ok: true, text: 'Fertig. Im Minecraft Launcher ist „SquizyyClient“ ausgewählt: einfach auf Spielen drücken.' }
      : { ok: true, text: 'Fertig. Öffne den Minecraft Launcher, wähle „SquizyyClient“ und drück auf Spielen.' };
  } catch (error) {
    return { ok: false, text: error.message };
  } finally {
    busy = false;
  }
});

// Neueste veröffentlichte Version, falls sie neuer als diese ist.
ipcMain.handle('update', async () => {
  try {
    const response = await net.fetch('https://api.github.com/repos/XuroSMP2/SquizyyClient/releases/latest', { signal: AbortSignal.timeout(8000) });
    const latest = (await response.json()).tag_name?.replace(/^v/, '');
    const number = version => Number(version?.split('.').pop()) || 0;
    return number(latest) > number(app.getVersion()) ? latest : null;
  } catch { return null; }
});

app.whenReady().then(open);
app.on('window-all-closed', () => app.quit());
