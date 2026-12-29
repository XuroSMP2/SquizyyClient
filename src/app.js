// Oberfläche des SquizyyClient. Einstellungen bleiben auf diesem PC gespeichert.
const $ = id => document.getElementById(id);
const load = () => { try { return JSON.parse(localStorage.getItem('squizyy')) ?? {}; } catch { return {}; } };
const state = { theme: 'Galaxy', ram: 4, name: '', off: {}, ...load() };
const save = () => { try { localStorage.setItem('squizyy', JSON.stringify(state)); } catch {} };

const MODS = [['SquizyyMod', 'Preise, Spawner und Alarme'], ['Sodium', 'Mehr FPS'], ['Lithium', 'Flüssigere Spielwelt'], ['LowShield', 'Schild tiefer halten'],
  ['LowFire', 'Weniger Feuer im Bild'], ['Anti-Break', 'Schützt dein Werkzeug'], ['FPS-Anzeige', 'Bilder pro Sekunde'], ['CPS-Anzeige', 'Klicks pro Sekunde'],
  ['Koordinaten', 'Deine Position'], ['Black PvP', 'Texturenpaket']];
const THEMES = { Galaxy: ['#a855f7', '#ff6fd8'], Ozean: ['#4f9bff', '#2fe6d0'], Lava: ['#ff6b5e', '#ffb13d'], Smaragd: ['#3fd98b', '#b6f35a'] };

function toggle([name, note]) {
  const label = document.createElement('label');
  label.className = 'mod';
  const text = document.createElement('span');
  text.textContent = name;
  text.append(Object.assign(document.createElement('small'), { textContent: note }));
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: !state.off[name] });
  box.onchange = () => { state.off[name] = !box.checked; save(); count(); };
  label.append(text, box);
  return label;
}

const count = () => { $('modCount').textContent = `${MODS.filter(([name]) => !state.off[name]).length}/${MODS.length}`; };
function mods() {
  const search = $('search').value.toLowerCase();
  const list = MODS.filter(([name]) => name.toLowerCase().includes(search));
  $('modList').replaceChildren(...list.map(toggle));
  if (!list.length) $('modList').textContent = 'Keine Mod gefunden.';
}

function theme(name) {
  state.theme = THEMES[name] ? name : 'Galaxy';
  document.documentElement.style.setProperty('--accent', THEMES[state.theme][0]);
  for (const button of $('themes').children) button.setAttribute('aria-pressed', button.dataset.theme === state.theme);
  save();
}

// Eigene Blocklandschaft als Hintergrund, unscharf gezeichnet wie ein Blick ins Spiel.
function land() {
  const canvas = $('land'), w = canvas.width = innerWidth, h = canvas.height = innerHeight;
  const g = canvas.getContext('2d');
  let seed = 41;
  const random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  const sky = g.createLinearGradient(0, 0, 0, h * .55);
  sky.addColorStop(0, '#5f74b8'); sky.addColorStop(1, '#b9b4e0');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 7; i++) {
    const x = random() * w, y = 60 + random() * h * .16, size = 40 + random() * 70;
    g.fillRect(x, y, size, 26); g.fillRect(x + 18, y - 14, size * .55, 14);
  }
  const hills = (base, height, block, color) => {
    for (let x = 0; x < w; x += block) {
      const top = Math.round((base + Math.sin(x / 190 + base) * height + random() * height * .4) / block) * block;
      g.fillStyle = color; g.fillRect(x, top, block, h - top);
    }
  };
  hills(h * .46, 26, 20, '#4d6a63'); hills(h * .52, 18, 16, '#476b3c');
  const ground = h * .58;
  for (let y = ground; y < h; y += 14) for (let x = 0; x < w; x += 14) {
    const shade = (y - ground) / (h - ground), v = random() * 16;
    g.fillStyle = `rgb(${58 + v - shade * 22},${108 + v - shade * 40},${44 + v * .6 - shade * 18})`;
    g.fillRect(x, y, 14, 14);
  }
  const tree = (x, y, block, trunk) => {
    const cube = (cx, cy, color) => { g.fillStyle = color; g.fillRect(x + cx * block, y - cy * block, block + 1, block + 1); };
    for (let i = 1; i <= 5; i++) cube(0, i, trunk);
    for (let cy = 4; cy <= 9; cy++) {
      const half = cy > 7 ? 1 : 3 - (cy === 4 ? 1 : 0);
      for (let cx = -half; cx <= half; cx++) cube(cx, cy, ['#2f5a25', '#376a2a', '#274c20'][Math.floor(random() * 3)]);
    }
  };
  tree(w * .1, h * .56, 13, '#d9d6c6'); tree(w * .34, h * .57, 17, '#d9d6c6'); tree(w * .72, h * .61, 26, '#5b4128');
  tree(w * .93, h * .55, 12, '#d9d6c6'); tree(w * .52, h * .53, 9, '#5b4128');
  for (let i = 0; i < 90; i++) {
    const y = ground + 20 + random() * (h - ground), x = random() * w, size = 4 + (y - ground) / 26;
    g.fillStyle = random() > .5 ? '#5b9a3f' : '#4a8434';
    for (let k = 0; k < 3; k++) g.fillRect(x + k * size * 1.3, y - random() * size * 2, size, size * 2);
  }
}

// Lila Funken, die langsam aufsteigen.
const sparks = Array.from({ length: 45 }, () => ({ x: Math.random(), y: Math.random(), speed: .2 + Math.random() * .5, size: 1 + Math.random() * 2 }));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function float() {
  const canvas = $('sparks');
  if (canvas.width !== innerWidth || canvas.height !== innerHeight) { canvas.width = innerWidth; canvas.height = innerHeight; }
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = THEMES[state.theme][0];
  for (const p of sparks) {
    if (!still) p.y = (p.y - p.speed / canvas.height + 1) % 1;
    g.globalAlpha = .25 + p.speed;
    g.fillRect(p.x * canvas.width, p.y * canvas.height, p.size, p.size);
  }
  if (!still) requestAnimationFrame(float);
}

// Spielfigur aus Blöcken von hinten, mit Umhang in der Akzentfarbe.
function figure() {
  const g = $('figure').getContext('2d'), [accent] = THEMES[state.theme];
  const box = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  g.clearRect(0, 0, 16, 32);
  box(4, 0, 8, 8, '#15131b'); box(5, 6, 6, 2, '#c99a7c');
  box(0, 8, 4, 12, '#1b1924'); box(12, 8, 4, 12, '#1b1924'); box(0, 18, 4, 2, '#c99a7c'); box(12, 18, 4, 2, '#c99a7c');
  box(4, 8, 8, 12, '#211e2c');
  box(4, 20, 4, 10, '#2b2838'); box(8, 20, 4, 10, '#262333'); box(4, 30, 4, 2, '#cfcbdc'); box(8, 30, 4, 2, '#cfcbdc');
  box(4, 9, 8, 14, accent); box(4, 9, 1, 14, 'rgba(0,0,0,.35)'); box(11, 9, 1, 14, 'rgba(0,0,0,.35)'); box(5, 14, 6, 1, 'rgba(255,255,255,.35)'); box(5, 21, 6, 2, 'rgba(0,0,0,.25)');
}

function profile() {
  const name = state.name.trim() || 'Spieler';
  for (const el of document.querySelectorAll('.who')) if (el.tagName === 'SPAN') el.textContent = name;
  for (const face of document.querySelectorAll('.face')) {
    const g = face.getContext('2d');
    g.fillStyle = '#c99a7c'; g.fillRect(0, 0, 8, 8);
    g.fillStyle = '#15131b'; g.fillRect(0, 0, 8, 3); g.fillRect(0, 3, 1, 3); g.fillRect(7, 3, 1, 3); g.fillRect(2, 2, 3, 2);
    g.fillStyle = THEMES[state.theme][0]; g.fillRect(2, 5, 1, 1); g.fillRect(5, 5, 1, 1);
  }
}

function go(page) {
  for (const button of document.querySelectorAll('[data-page]')) button.classList.toggle('active', button.dataset.page === page);
  for (const section of document.querySelectorAll('section')) section.classList.toggle('active', section.id === page);
}
for (const button of document.querySelectorAll('[data-page]')) button.onclick = () => go(button.dataset.page);
for (const button of document.querySelectorAll('[data-go]')) button.onclick = () => go(button.dataset.go);
for (const button of document.querySelectorAll('[data-link]')) button.onclick = () => window.shell?.link(button.dataset.link);
for (const button of document.querySelectorAll('[data-window]')) button.onclick = () => window.shell?.window(button.dataset.window);
$('themes').replaceChildren(...Object.entries(THEMES).map(([name, [a, b]]) => {
  const button = document.createElement('button');
  button.dataset.theme = name;
  const preview = document.createElement('i');
  preview.style.background = `linear-gradient(135deg,${a},${b})`;
  button.append(preview, name);
  button.onclick = () => { theme(name); profile(); figure(); if (still) float(); };
  return button;
}));
$('search').oninput = mods;
$('name').value = state.name;
$('name').oninput = () => { state.name = $('name').value; save(); profile(); };
$('ram').value = state.ram;
const ram = () => { state.ram = Number($('ram').value); $('ramText').textContent = $('ramShort').textContent = `${state.ram} GB`; save(); };
$('ram').oninput = ram;
let hiding;
$('start').onclick = () => {
  $('hint').textContent = 'Das Starten von Minecraft ist noch nicht eingebaut.';
  $('hint').hidden = false;
  clearTimeout(hiding);
  hiding = setTimeout(() => { $('hint').hidden = true; }, 4000);
};
addEventListener('resize', land);
ram(); theme(state.theme); profile(); figure(); mods(); count(); land(); float();
