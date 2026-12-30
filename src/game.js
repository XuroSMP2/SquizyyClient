// Lädt Minecraft, Java und Fabric von den offiziellen Servern und startet das Spiel selbst.
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { installMods, createDownloader, writeSafe, exists, hash, GAME, LOADER } = require('./install.js');

const VERSIONS = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
const RUNTIMES = 'https://piston-meta.mojang.com/v1/products/java-runtime/2ec0cc96c44e5a76b9c8b7c39df7210883d12871/all.json';
const RESOURCES = 'https://resources.download.minecraft.net';
const OS = { win32: 'windows', darwin: 'osx', linux: 'linux' }[process.platform];

// Lädt eine Datei nur, wenn sie fehlt oder nicht zur Prüfsumme passt.
async function file(web, target, url, sha1, size) {
  if (!url.startsWith('https://')) throw new Error('Unsichere Adresse abgelehnt.');
  const stat = await fs.stat(target).catch(() => null);
  if (stat && (size === undefined || stat.size === size) && (!sha1 || hash(await fs.readFile(target), 'sha1') === sha1)) return;
  const data = await web.bytes(url);
  if (sha1 && hash(data, 'sha1') !== sha1) throw new Error(`${path.basename(target)} kam beschädigt an. Bitte erneut versuchen.`);
  await writeSafe(target, data);
}

// Viele kleine Dateien gleichzeitig laden.
async function all(items, work, step) {
  let next = 0, done = 0;
  await Promise.all(Array.from({ length: 16 }, async () => {
    while (next < items.length) {
      const item = items[next++];
      for (let attempt = 1; ; attempt++) {
        try { await work(item); break; }
        catch (error) { if (attempt === 3) throw error; }
      }
      step(++done, items.length);
    }
  }));
}

function inside(root, relative) {
  const target = path.resolve(root, relative);
  if (!target.startsWith(path.resolve(root) + path.sep)) throw new Error('Unerlaubter Dateipfad.');
  return target;
}

// Regeln aus der Versionsdatei. Sonderfunktionen (Demo, feste Fenstergröße) nutzen wir nicht.
function allowed(rules) {
  if (!rules) return true;
  let result = false;
  for (const rule of rules) {
    if (rule.features) continue;
    const os = rule.os;
    if (os && ((os.name && os.name !== OS) || (os.arch === 'x86' && process.arch !== 'ia32'))) continue;
    result = rule.action === 'allow';
  }
  return result;
}

function mavenPath(name) {
  const [group, artifact, version, classifier] = name.split(':');
  return `${group.replaceAll('.', '/')}/${artifact}/${version}/${artifact}-${version}${classifier ? '-' + classifier : ''}.jar`;
}
const libraryKey = name => { const [group, artifact, , classifier] = name.split(':'); return `${group}:${artifact}:${classifier ?? ''}`; };

async function javaRuntime(web, root, component, progress) {
  const platform = process.platform === 'win32' ? (process.arch === 'arm64' ? 'windows-arm64' : 'windows-x64')
    : process.platform === 'darwin' ? (process.arch === 'arm64' ? 'mac-os-arm64' : 'mac-os') : 'linux';
  const entry = (await web.json(RUNTIMES))[platform]?.[component]?.[0];
  if (!entry) throw new Error('Für diesen Computer gibt es kein passendes Java.');
  const folder = path.join(root, 'runtime', component);
  const { files } = await web.json(entry.manifest.url);
  const list = Object.entries(files);
  await all(list.filter(([, f]) => f.type === 'file'), async ([name, f]) => {
    const target = inside(folder, name);
    await file(web, target, f.downloads.raw.url, f.downloads.raw.sha1, f.downloads.raw.size);
    if (f.executable && process.platform !== 'win32') await fs.chmod(target, 0o755);
  }, (n, total) => progress(`Lade Java ${n}/${total}`));
  if (process.platform !== 'win32') {
    for (const [name, f] of list.filter(([, f]) => f.type === 'link')) {
      const target = inside(folder, name);
      await fs.mkdir(path.dirname(target), { recursive: true });
      if (!await exists(target)) await fs.symlink(f.target, target);
    }
  }
  if (process.platform === 'darwin') return path.join(folder, 'jre.bundle/Contents/Home/bin/java');
  return path.join(folder, 'bin', process.platform === 'win32' ? 'javaw.exe' : 'java');
}

// Alles herunterladen, was zum Starten nötig ist.
async function prepare({ root, gameDir, bundledJar, mods = {}, fetchImpl = fetch, progress = () => {} }) {
  const web = createDownloader(fetchImpl);

  progress('Hole Minecraft-Informationen');
  const entry = (await web.json(VERSIONS)).versions.find(v => v.id === GAME);
  const versionFile = path.join(root, 'versions', GAME, `${GAME}.json`);
  await file(web, versionFile, entry.url, entry.sha1);
  const version = JSON.parse(await fs.readFile(versionFile, 'utf8'));
  const fabric = await web.json(`https://meta.fabricmc.net/v2/versions/loader/${GAME}/${LOADER}/profile/json`);

  const java = await javaRuntime(web, root, version.javaVersion.component, progress);

  const libraries = new Map();
  for (const library of version.libraries) {
    const artifact = library.downloads?.artifact;
    if (artifact && allowed(library.rules)) libraries.set(libraryKey(library.name), { path: artifact.path, url: artifact.url, sha1: artifact.sha1, size: artifact.size });
  }
  for (const library of fabric.libraries) {
    const relative = mavenPath(library.name);
    libraries.set(libraryKey(library.name), { path: relative, url: library.url.replace(/\/?$/, '/') + relative, sha1: library.sha1, size: library.size });
  }
  const libraryRoot = path.join(root, 'libraries');
  const classpath = [];
  await all([...libraries.values()], async library => {
    const target = inside(libraryRoot, library.path);
    await file(web, target, library.url, library.sha1, library.size);
    classpath.push(target);
  }, (n, total) => progress(`Lade Bibliotheken ${n}/${total}`));

  const client = path.join(root, 'versions', GAME, `${GAME}.jar`);
  progress('Lade Minecraft');
  await file(web, client, version.downloads.client.url, version.downloads.client.sha1, version.downloads.client.size);
  classpath.push(client);

  const assets = path.join(root, 'assets');
  const indexFile = path.join(assets, 'indexes', `${version.assetIndex.id}.json`);
  await file(web, indexFile, version.assetIndex.url, version.assetIndex.sha1);
  const { objects } = JSON.parse(await fs.readFile(indexFile, 'utf8'));
  const unique = [...new Map(Object.values(objects).map(o => [o.hash, o])).values()];
  await all(unique, async object => {
    if (!/^[0-9a-f]{40}$/.test(object.hash)) throw new Error('Unerwartete Spieldatei.');
    const short = `${object.hash.slice(0, 2)}/${object.hash}`;
    const target = path.join(assets, 'objects', short);
    // Der Dateiname ist die Prüfsumme, deshalb reicht beim zweiten Start die Größe.
    if ((await fs.stat(target).catch(() => null))?.size === object.size) return;
    await file(web, target, `${RESOURCES}/${short}`, object.hash);
  }, (n, total) => { if (n % 100 === 0 || n === total) progress(`Lade Sounds und Texturen ${n}/${total}`); });

  let logging = null;
  const log = version.logging?.client;
  if (log) {
    const target = path.join(assets, 'log_configs', path.basename(log.file.id));
    await file(web, target, log.file.url, log.file.sha1);
    logging = log.argument.replace('${path}', target);
  }

  await installMods({ web, gameDir, bundledJar, mods, progress });
  const natives = path.join(root, 'natives', GAME);
  await fs.mkdir(natives, { recursive: true });
  return { java, version, fabric, classpath, assets, natives, logging, gameDir };
}

function buildArguments(game, session, ram) {
  const values = {
    auth_player_name: session.name, auth_uuid: session.uuid, auth_access_token: session.accessToken,
    auth_xuid: '', clientid: '', user_type: 'msa', version_name: GAME, version_type: game.version.type,
    game_directory: game.gameDir, assets_root: game.assets, assets_index_name: game.version.assetIndex.id,
    natives_directory: game.natives, launcher_name: 'SquizyyClient', launcher_version: '1',
    classpath: game.classpath.join(path.delimiter)
  };
  const fill = text => text.replace(/\$\{(\w+)\}/g, (all, key) => values[key] ?? '');
  const expand = list => (list ?? []).flatMap(item => typeof item === 'string' ? [item] : allowed(item.rules) && !item.rules?.some(r => r.features) ? [item.value].flat() : []).map(fill);
  return [
    `-Xmx${ram}G`, '-XX:+UseG1GC',
    ...expand(game.version.arguments.jvm), ...expand(game.fabric.arguments?.jvm),
    ...(game.logging ? [game.logging] : []),
    game.fabric.mainClass,
    ...expand(game.version.arguments.game), ...expand(game.fabric.arguments?.game)
  ];
}

// Startet das Spiel. Meldet einen Fehler, wenn es sofort wieder abstürzt.
async function launch(game, session, ram = 4) {
  const memory = Math.min(16, Math.max(2, Math.round(Number(ram)) || 4));
  const logFile = path.join(game.gameDir, 'squizyy-start.log');
  const out = fsSync.openSync(logFile, 'w');
  const child = spawn(game.java, buildArguments(game, session, memory), { cwd: game.gameDir, detached: true, stdio: ['ignore', out, out] });
  fsSync.closeSync(out);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, 8000);
    child.once('error', error => { clearTimeout(timer); reject(new Error(`Java ließ sich nicht starten: ${error.message}`)); });
    child.once('exit', code => { clearTimeout(timer); code ? reject(new Error(`Minecraft ist beim Start abgestürzt. Details: ${logFile}`)) : resolve(); });
  });
  child.unref();
  return child;
}

module.exports = { prepare, launch, buildArguments };
