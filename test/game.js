// CI: lädt das komplette Spiel von den echten Servern und prüft, dass es startet.
// Der Platzhalter-Spieler dient nur diesem Test; die App selbst startet nur mit Microsoft-Anmeldung.
const assert = require('node:assert');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { prepare, launch } = require('../src/game.js');

(async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'spiel-'));
  const gameDir = path.join(root, 'game');
  let last = '';
  const progress = text => { const kind = text.replace(/ \d+\/\d+$/, ''); if (kind !== last) console.log(last = kind); };
  const options = { root, gameDir, bundledJar: process.argv[2], mods: { sodium: true, lithium: true, squizyymod: true, modmenu: true }, progress };
  const game = await prepare(options);
  console.log(execFileSync(game.java.replace(/javaw\.exe$/, 'java.exe'), ['--version']).toString());
  await prepare(options); // zweiter Start: alles schon da

  if (process.argv[3] === 'start') {
    const child = await launch(game, { name: 'CiTest', uuid: '0'.repeat(32), accessToken: '0' }, 2);
    const log = path.join(gameDir, 'squizyy-start.log');
    let text = '';
    for (let i = 0; i < 90 && !/Sound engine started|OpenAL initialized|blocks\.png-atlas/.test(text); i++) {
      await new Promise(done => setTimeout(done, 2000));
      text = await fs.readFile(log, 'utf8');
      if (child.exitCode !== null) break;
    }
    console.log(text.split('\n').slice(-60).join('\n'));
    assert.strictEqual(child.exitCode, null, 'Spiel ist abgestürzt');
    assert.match(text, /blocks\.png-atlas/);
    assert.match(text, /squizyyclient/);
    process.kill(child.pid);
    console.log('Spiel startet.');
  }
  process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
