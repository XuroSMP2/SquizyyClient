// Prüft die Einrichtung gegen die echten Server von Fabric, Modrinth und GitHub (läuft in der CI).
const assert = require('node:assert');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { install, VERSION_ID } = require('../src/install.js');

(async () => {
  const mcDir = await fs.mkdtemp(path.join(os.tmpdir(), 'mc-'));
  const options = { mcDir, bundledJar: process.argv[2], iconFile: path.join(__dirname, '../src/profile-icon.png'), ram: 6, progress: console.log };
  await assert.rejects(install(options), /Launcher/);
  await fs.writeFile(path.join(mcDir, 'launcher_profiles.json'), JSON.stringify({ profiles: { alt: { name: 'Alt' } } }));

  const all = await install({ ...options, mods: { sodium: true, lithium: true, iris: true, modmenu: true, squizyymod: true } });
  console.log(all.files);
  const mods = path.join(all.gameDir, 'mods');
  await fs.writeFile(path.join(mods, 'eigene.jar'), 'x');
  const profiles = JSON.parse(await fs.readFile(path.join(mcDir, 'launcher_profiles.json'), 'utf8')).profiles;
  assert.ok(profiles.alt);
  assert.strictEqual(profiles.squizyyclient.lastVersionId, VERSION_ID);
  assert.strictEqual(profiles.squizyyclient.javaArgs, '-Xmx6G -XX:+UseG1GC');

  const few = await install({ ...options, mods: {} });
  const left = await fs.readdir(mods);
  assert.deepStrictEqual(left.sort(), [...few.files, 'eigene.jar'].sort());
  console.log('Einrichtung in Ordnung:', left);
  await fs.rm(mcDir, { recursive: true, force: true });
})().catch(error => { console.error(error); process.exit(1); });
