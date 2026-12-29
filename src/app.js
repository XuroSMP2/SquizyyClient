// Oberfläche des SquizyyClient. Einstellungen bleiben auf diesem PC gespeichert.
const $ = id => document.getElementById(id);
const load = () => { try { return JSON.parse(localStorage.getItem('squizyy')) ?? {}; } catch { return {}; } };
const state = { theme: 'Galaxy', ram: 4, name: '', off: {}, ...load() };
const save = () => { try { localStorage.setItem('squizyy', JSON.stringify(state)); } catch {} };

const MODS = [['SquizyyMod', 'Preise, Spawner und Alarme'], ['Sodium', 'Mehr FPS'], ['Lithium', 'Flüssigere Spielwelt'], ['LowShield', 'Schild tiefer halten'],
  ['LowFire', 'Weniger Feuer im Bild'], ['Anti-Break', 'Schützt dein Werkzeug'], ['FPS-Anzeige', 'Bilder pro Sekunde'], ['CPS-Anzeige', 'Klicks pro Sekunde'],
  ['Koordinaten', 'Deine Position'], ['Black PvP', 'Texturenpaket']];
const THEMES = { Galaxy: ['#b07cff', '#ff6fd8'], Ozean: ['#4f9bff', '#2fe6d0'], Lava: ['#ff6b5e', '#ffb13d'], Smaragd: ['#3fd98b', '#b6f35a'] };

function toggle(key, title, note, className) {
  const label = document.createElement('label');
  label.className = className;
  const text = document.createElement('span');
  text.textContent = title;
  if (note) text.append(Object.assign(document.createElement('small'), { textContent: note }));
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: !state.off[key] });
  box.onchange = () => { state.off[key] = !box.checked; save(); mods(); };
  label.append(text, box);
  return label;
}

function mods() {
  const search = $('search').value.toLowerCase();
  for (const grid of document.querySelectorAll('[data-mods]')) {
    const all = grid.dataset.mods === 'all';
    const list = all ? MODS.filter(([name]) => name.toLowerCase().includes(search)) : MODS.slice(0, Number(grid.dataset.mods));
    grid.replaceChildren(...list.map(([name, note]) => toggle(name, name, note, 'mod')));
    if (!list.length) grid.textContent = 'Keine Mod gefunden.';
  }
}

function theme(name) {
  state.theme = THEMES[name] ? name : 'Galaxy';
  const [a, b] = THEMES[state.theme];
  document.documentElement.style.setProperty('--accent', a);
  document.documentElement.style.setProperty('--accent2', b);
  for (const button of $('themes').children) button.setAttribute('aria-pressed', button.dataset.theme === state.theme);
  save();
  sky();
}

// Nachthimmel mit einem Planeten aus Blöcken, in der gewählten Farbe.
function sky() {
  const canvas = $('sky'), w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w) return;
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d'), [a, b] = THEMES[state.theme];
  const back = g.createLinearGradient(0, 0, w, h);
  back.addColorStop(0, '#140d2b'); back.addColorStop(1, '#0c0819');
  g.fillStyle = back; g.fillRect(0, 0, w, h);
  let seed = 7;
  const random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  for (let i = 0; i < 130; i++) {
    g.fillStyle = `rgba(255,255,255,${.15 + random() * .7})`;
    const size = random() > .93 ? 3 : 1.5;
    g.fillRect(random() * w, random() * h, size, size);
  }
  const block = 14, cx = w - 170, cy = h / 2, r = 108;
  for (let x = -r; x < r; x += block) for (let y = -r; y < r; y += block) {
    const dx = x + block / 2, dy = y + block / 2;
    if (dx * dx + dy * dy > r * r) continue;
    const light = Math.max(0, 1 - Math.hypot(dx + r * .45, dy + r * .45) / (r * 1.7));
    g.fillStyle = random() > .72 ? b : a;
    g.globalAlpha = .22 + light * .78;
    g.fillRect(cx + x, cy + y, block - 1, block - 1);
  }
  g.globalAlpha = 1;
}

function profile() {
  const name = state.name.trim() || 'Spieler';
  $('who').textContent = name;
  const g = $('face').getContext('2d');
  let seed = [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 2147483647, 11);
  for (let x = 0; x < 4; x++) for (let y = 0; y < 8; y++) {
    seed = seed * 48271 % 2147483647;
    g.fillStyle = seed % 3 ? '#2e2654' : THEMES[state.theme][0];
    g.fillRect(x, y, 1, 1); g.fillRect(7 - x, y, 1, 1);
  }
}

for (const button of document.querySelectorAll('[data-page]')) button.onclick = () => {
  for (const other of document.querySelectorAll('[data-page]')) other.classList.toggle('active', other === button);
  for (const section of document.querySelectorAll('section')) section.classList.toggle('active', section.id === button.dataset.page);
  mods(); sky();
};
for (const button of document.querySelectorAll('[data-window]')) button.onclick = () => window.shell?.window(button.dataset.window);
$('themes').replaceChildren(...Object.entries(THEMES).map(([name, [a, b]]) => {
  const button = document.createElement('button');
  button.dataset.theme = name;
  const preview = document.createElement('i');
  preview.style.background = `linear-gradient(135deg,${a},${b})`;
  button.append(preview, name);
  button.onclick = () => { theme(name); profile(); };
  return button;
}));
$('search').oninput = mods;
$('name').value = state.name;
$('name').oninput = () => { state.name = $('name').value; save(); profile(); };
$('ram').value = state.ram;
const ram = () => { state.ram = Number($('ram').value); $('ramText').textContent = `${state.ram} GB`; save(); };
$('ram').oninput = ram;
$('play').onclick = () => { $('hint').textContent = 'Das Starten von Minecraft ist noch nicht eingebaut.'; };
addEventListener('resize', sky);
ram(); theme(state.theme); profile(); mods();
