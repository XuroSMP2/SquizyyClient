// Richtet den SquizyyClient im offiziellen Minecraft Launcher ein: Fabric, Mods und ein eigenes Profil.
// Angemeldet wird nur im offiziellen Launcher; der Client sieht nie dein Konto.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const GAME = '1.21.11', LOADER = '0.19.5';
const VERSION_ID = `fabric-loader-${LOADER}-${GAME}`;
const MODRINTH = 'https://api.modrinth.com/v2';
const SQUIZYYMOD = 'https://github.com/XuroSMP2/SquizyyMod/releases/latest/download';
// Zusatzmods, die sich im Client an- und ausschalten lassen (Name bei Modrinth).
const OPTIONAL = { sodium: 'sodium', lithium: 'lithium', iris: 'iris', modmenu: 'modmenu' };

const exists = file => fs.access(file).then(() => true, () => false);
const hash = (data, type) => crypto.createHash(type).update(data).digest('hex');

async function writeSafe(file, data) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file + '.neu', data);
  await fs.rename(file + '.neu', file);
}

function createDownloader(fetchImpl) {
  async function get(url) {
    const response = await fetchImpl(url, { headers: { 'User-Agent': 'XuroSMP2/SquizyyClient' }, signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error(`Download fehlgeschlagen (${response.status}): ${new URL(url).host}`);
    return response;
  }
  return {
    json: async url => (await get(url)).json(),
    text: async url => (await get(url)).text(),
    bytes: async url => Buffer.from(await (await get(url)).arrayBuffer())
  };
}

// Neueste passende Version eines Modrinth-Projekts, samt Pflicht-Abhängigkeiten.
async function resolve(web, project, found = new Map()) {
  const query = `?game_versions=${encodeURIComponent(`["${GAME}"]`)}&loaders=${encodeURIComponent('["fabric"]')}`;
  const versions = await web.json(`${MODRINTH}/project/${encodeURIComponent(project)}/version${query}`);
  const version = versions.find(v => v.version_type === 'release') ?? versions[0];
  if (!version) throw new Error(`Für ${project} gibt es noch keine Version für Minecraft ${GAME}.`);
  if (found.has(version.project_id)) return found;
  const file = version.files.find(f => f.primary) ?? version.files[0];
  if (!/^[\w.+ -]+\.jar$/.test(file.filename) || !file.url.startsWith('https://cdn.modrinth.com/')) throw new Error(`Unerwartete Datei bei ${project}.`);
  found.set(version.project_id, { name: file.filename, url: file.url, sha512: file.hashes.sha512 });
  for (const dependency of version.dependencies ?? []) {
    if (dependency.dependency_type === 'required' && dependency.project_id && !found.has(dependency.project_id)) await resolve(web, dependency.project_id, found);
  }
  return found;
}

async function fetchMod(web, folder, mod) {
  const file = path.join(folder, mod.name);
  if (await exists(file) && hash(await fs.readFile(file), mod.algorithm ?? 'sha512') === (mod.sha ?? mod.sha512)) return;
  const data = await web.bytes(mod.url);
  if (hash(data, mod.algorithm ?? 'sha512') !== (mod.sha ?? mod.sha512)) throw new Error(`${mod.name} kam beschädigt an. Bitte erneut versuchen.`);
  await writeSafe(file, data);
}

async function installMods({ web, gameDir, bundledJar, mods, progress }) {
  const folder = path.join(gameDir, 'mods');
  const list = path.join(gameDir, 'squizyyclient-mods.json');
  await fs.mkdir(folder, { recursive: true });

  progress('Suche Mods');
  const wanted = await resolve(web, 'fabric-api');
  for (const [key, project] of Object.entries(OPTIONAL)) {
    if (!mods[key] || (key === 'iris' && !mods.sodium)) continue;
    await resolve(web, project, wanted);
  }
  const files = [];
  for (const mod of wanted.values()) {
    progress(`Lade ${mod.name}`);
    await fetchMod(web, folder, mod);
    files.push(mod.name);
  }
  if (mods.squizyymod) {
    progress('Lade SquizyyMod');
    const sha = (await web.text(`${SQUIZYYMOD}/sha256.txt`)).trim().split(/\s+/)[0].toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(sha)) throw new Error('Die Prüfsumme der SquizyyMod fehlt.');
    await fetchMod(web, folder, { name: 'SquizyyMod.jar', url: `${SQUIZYYMOD}/SquizyyMod.jar`, sha, algorithm: 'sha256' });
    files.push('SquizyyMod.jar');
  }
  await fs.copyFile(bundledJar, path.join(folder, 'SquizyyClient.jar'));
  files.push('SquizyyClient.jar');

  // Nur entfernen, was der Client selbst installiert hat. Eigene Mods bleiben.
  const before = await fs.readFile(list, 'utf8').then(JSON.parse, () => []);
  for (const name of before) {
    if (!files.includes(name) && /^[\w.+ -]+\.jar$/.test(name)) await fs.rm(path.join(folder, name), { force: true });
  }
  await writeSafe(list, JSON.stringify(files, null, 2));
  return files;
}

async function addProfile({ mcDir, gameDir, ram, icon }) {
  let written = 0;
  for (const name of ['launcher_profiles.json', 'launcher_profiles_microsoft_store.json']) {
    const file = path.join(mcDir, name);
    if (!await exists(file)) continue;
    const raw = await fs.readFile(file, 'utf8');
    const data = JSON.parse(raw);
    await writeSafe(file + '.vor-squizyy', raw);
    data.profiles ??= {};
    const now = new Date().toISOString();
    data.profiles.squizyyclient = {
      created: data.profiles.squizyyclient?.created ?? now,
      lastUsed: now,
      name: 'SquizyyClient',
      type: 'custom',
      lastVersionId: VERSION_ID,
      gameDir,
      javaArgs: `-Xmx${ram}G -XX:+UseG1GC`,
      icon
    };
    await writeSafe(file, JSON.stringify(data, null, 2));
    written++;
  }
  if (!written) throw new Error('Starte zuerst einmal den offiziellen Minecraft Launcher und melde dich an.');
}

async function install({ mcDir, bundledJar, iconFile, mods = {}, ram = 4, fetchImpl = fetch, progress = () => {} }) {
  if (!await exists(path.join(mcDir, 'launcher_profiles.json')) && !await exists(path.join(mcDir, 'launcher_profiles_microsoft_store.json'))) {
    throw new Error('Starte zuerst einmal den offiziellen Minecraft Launcher und melde dich an.');
  }
  const web = createDownloader(fetchImpl);
  const gameDir = path.join(mcDir, 'squizyyclient');
  const memory = Math.min(16, Math.max(2, Math.round(Number(ram)) || 4));

  progress('Richte Fabric ein');
  const versionFile = path.join(mcDir, 'versions', VERSION_ID, `${VERSION_ID}.json`);
  if (!await exists(versionFile)) {
    const profile = await web.json(`https://meta.fabricmc.net/v2/versions/loader/${GAME}/${LOADER}/profile/json`);
    if (profile.id !== VERSION_ID) throw new Error('Fabric hat ein unerwartetes Profil geliefert.');
    await writeSafe(versionFile, JSON.stringify(profile, null, 2));
  }

  const files = await installMods({ web, gameDir, bundledJar, mods, progress });

  // Beim ersten Mal Einstellungen und Serverliste übernehmen.
  for (const name of ['options.txt', 'servers.dat']) {
    if (await exists(path.join(mcDir, name)) && !await exists(path.join(gameDir, name))) await fs.copyFile(path.join(mcDir, name), path.join(gameDir, name));
  }

  progress('Lege das Profil an');
  const icon = 'data:image/png;base64,' + (await fs.readFile(iconFile)).toString('base64');
  await addProfile({ mcDir, gameDir, ram: memory, icon });
  return { gameDir, version: VERSION_ID, files };
}

module.exports = { install, installMods, createDownloader, writeSafe, exists, hash, GAME, LOADER, VERSION_ID };
