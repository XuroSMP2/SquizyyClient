// Findet und öffnet den offiziellen Minecraft Launcher unter Windows.
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFile } = require('node:child_process');

const STORE = 'Microsoft.4297127D64EC6_8wekyb3d8bbwe';

// Ein offener Launcher überschreibt beim Schließen die Profile.
function running() {
  if (process.platform !== 'win32') return Promise.resolve(false);
  return new Promise(done => execFile('tasklist', ['/fo', 'csv', '/nh'], { windowsHide: true }, (error, out) =>
    done(!error && /^"(MinecraftLauncher|Minecraft)\.exe"/im.test(out))));
}

function open() {
  if (process.platform !== 'win32') return false;
  const env = process.env;
  const start = (file, args = []) => { spawn(file, args, { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); return true; };
  const found = [
    path.join(env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Minecraft Launcher', 'MinecraftLauncher.exe'),
    path.join(env.ProgramFiles ?? 'C:\\Program Files', 'Minecraft Launcher', 'MinecraftLauncher.exe'),
    'C:\\XboxGames\\Minecraft Launcher\\Content\\Minecraft.exe'
  ].find(fs.existsSync);
  if (found) return start(found);
  if (env.LOCALAPPDATA && fs.existsSync(path.join(env.LOCALAPPDATA, 'Packages', STORE))) return start('explorer.exe', [`shell:AppsFolder\\${STORE}!Minecraft`]);
  return false;
}

module.exports = { running, open };
