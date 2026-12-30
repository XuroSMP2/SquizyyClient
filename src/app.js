// Oberfläche des SquizyyClient. Einstellungen bleiben auf diesem PC gespeichert.
import { createScene, defaultSkin } from './scene.js';
const $ = id => document.getElementById(id);
const load = () => { try { return JSON.parse(localStorage.getItem('squizyy')) ?? {}; } catch { return {}; } };
const state = { theme: 'Galaxy', ram: 4, name: '', profile: 'Standard', ...load() };
// Mod-Profile: je Profil eine Auswahl an Mods.
if (!state.profiles) state.profiles = { Standard: ['squizyymod', 'sodium', 'lithium', 'modmenu'], PvP: ['sodium', 'lithium'], Shader: ['squizyymod', 'sodium', 'lithium', 'iris', 'modmenu'] };
if (!state.profiles[state.profile]) state.profile = Object.keys(state.profiles)[0];
const save = () => { try { localStorage.setItem('squizyy', JSON.stringify(state)); } catch {} };

const MODS = [['squizyymod', 'SquizyyMod', 'Freunde, Preise, LowShield, LowFire, Anti-Break'], ['sodium', 'Sodium', 'Viel mehr FPS'], ['lithium', 'Lithium', 'Flüssigere Spielwelt'],
  ['iris', 'Iris', 'Shader (braucht Sodium)'], ['modmenu', 'Mod Menu', 'Alle Mods im Spiel verwalten']];
const enabled = () => state.profiles[state.profile];
const THEMES = { Galaxy: ['#a855f7', '#ff6fd8'], Ozean: ['#4f9bff', '#2fe6d0'], Lava: ['#ff6b5e', '#ffb13d'], Smaragd: ['#3fd98b', '#b6f35a'] };

function toggle([key, name, note]) {
  const label = document.createElement('label');
  label.className = 'mod';
  const text = document.createElement('span');
  text.textContent = name;
  text.append(Object.assign(document.createElement('small'), { textContent: note }));
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: enabled().includes(key) });
  box.onchange = () => {
    state.profiles[state.profile] = box.checked ? [...enabled(), key] : enabled().filter(k => k !== key);
    save();
    count();
  };
  label.append(text, box);
  return label;
}

const count = () => { $('modCount').textContent = `${state.profile}, ${enabled().length} Mods`; };
function mods() {
  const search = $('search').value.toLowerCase();
  const list = MODS.filter(([, name]) => name.toLowerCase().includes(search));
  $('modList').replaceChildren(...list.map(toggle));
  if (!list.length) $('modList').textContent = 'Keine Mod gefunden.';
}

function profiles() {
  $('profiles').replaceChildren(...Object.keys(state.profiles).map(name => {
    const button = Object.assign(document.createElement('button'), { textContent: name, type: 'button' });
    button.setAttribute('aria-pressed', name === state.profile);
    button.onclick = () => { state.profile = name; save(); profiles(); mods(); count(); };
    return button;
  }));
  $('removeProfile').disabled = Object.keys(state.profiles).length < 2;
}

function theme(name) {
  state.theme = THEMES[name] ? name : 'Galaxy';
  document.documentElement.style.setProperty('--accent', THEMES[state.theme][0]);
  for (const button of $('themes').children) button.setAttribute('aria-pressed', button.dataset.theme === state.theme);
  save();
}

// Lila Funken, die langsam aufsteigen.
const sparks = Array.from({ length: 45 }, () => ({ x: Math.random(), y: Math.random(), speed: .2 + Math.random() * .5, size: 1 + Math.random() * 2 }));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastFloat = 0;
function float(time = 0) {
  const frames = Math.min(6, lastFloat ? (time - lastFloat) / 16.7 : 1);
  lastFloat = time;
  const canvas = $('sparks');
  if (canvas.width !== innerWidth || canvas.height !== innerHeight) { canvas.width = innerWidth; canvas.height = innerHeight; }
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = THEMES[state.theme][0];
  for (const p of sparks) {
    if (!still) p.y = (p.y - p.speed * frames / canvas.height + 1) % 1;
    g.globalAlpha = .25 + p.speed;
    g.fillRect(p.x * canvas.width, p.y * canvas.height, p.size, p.size);
  }
  if (!still) requestAnimationFrame(float);
}

// Ohne WebGL bleibt der Client bedienbar, nur ohne 3D-Welt.
let scene = null;
try { scene = createScene($('land'), $('hero'), document.querySelector('.tag')); } catch (e) { console.warn('Keine 3D-Grafik:', e.message); }

function faces(skin) {
  for (const face of document.querySelectorAll('.face')) {
    face.width = face.height = 8;
    const g = face.getContext('2d');
    g.drawImage(skin, 8, 8, 8, 8, 0, 0, 8, 8);
    g.drawImage(skin, 40, 8, 8, 8, 0, 0, 8, 8);
  }
}
function show(image, slim) { faces(scene ? scene.setSkin(image, slim) : image); }

// Holt den Skin zum eingetragenen Namen, sonst die Standardfigur.
let request = 0;
async function skin() {
  const name = state.name.trim(), mine = ++request;
  show(defaultSkin(THEMES[state.theme][0]));
  $('skinState').textContent = name ? 'Lade Skin...' : 'Name unter Settings eintragen';
  if (!name) return;
  const found = await window.shell?.skin(name).catch(() => null);
  if (mine !== request) return;
  if (!found) { $('skinState').textContent = 'Skin nicht gefunden'; return; }
  const image = new Image();
  image.onload = () => { if (mine === request) { show(image, found.slim); $('skinState').textContent = 'You'; } };
  image.src = found.data;
}

const RANKS = { OWNER: '#ffc533', ADMIN: '#ff4040', DEV: '#4ade80', MOD: '#22b8ff', CREATOR: '#d6d9e2', STREAMER: '#9d6bff', VIP: '#facc15', 'SQUIZYY+': '#c084fc', SPIELER: '#a29eb4' };
let ranked = 0;
async function rank() {
  const mine = ++ranked, name = state.name.trim();
  const found = name ? await window.shell?.rank(name).catch(() => null) : null;
  if (mine !== ranked) return;
  const label = Object.hasOwn(RANKS, found) ? found : 'SPIELER';
  $('rank').textContent = label;
  $('rank').style.color = RANKS[label];
  $('rankIcon').src = `ranks/${label.toLowerCase().replace('+', '_plus')}.png`;
}

function profile() {
  const name = state.name.trim() || 'Spieler';
  for (const el of document.querySelectorAll('span.who')) el.textContent = name;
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
  button.onclick = () => { theme(name); skin(); if (still) float(); };
  return button;
}));
$('search').oninput = mods;
$('name').value = state.name;
let typing;
$('name').oninput = () => { state.name = $('name').value; save(); profile(); clearTimeout(typing); typing = setTimeout(() => { skin(); rank(); }, 700); };
$('ram').value = state.ram;
const ram = () => { state.ram = Number($('ram').value); $('ramText').textContent = $('ramShort').textContent = `${state.ram} GB`; save(); };
$('ram').oninput = ram;
let hiding;
function hint(text, stay) {
  $('hint').textContent = text;
  $('hint').hidden = false;
  clearTimeout(hiding);
  if (!stay) hiding = setTimeout(() => { $('hint').hidden = true; }, 12000);
}
window.shell?.onProgress(text => hint(`${text} ...`, true));
$('start').onclick = async () => {
  $('start').disabled = true;
  hint('Richte alles ein ...', true);
  const chosen = Object.fromEntries(MODS.map(([key]) => [key, enabled().includes(key)]));
  const result = await window.shell.play({ ram: state.ram, mods: chosen, clientId: state.clientId }).catch(() => ({ text: 'Das hat nicht geklappt. Bitte erneut versuchen.' }));
  hint(result.text);
  $('start').disabled = false;
};
$('newProfile').onsubmit = event => {
  event.preventDefault();
  const name = $('profileName').value.trim();
  if (!name || Object.hasOwn(state.profiles, name) || name === '__proto__') return;
  state.profiles[name] = [...enabled()];
  state.profile = name;
  $('profileName').value = '';
  save(); profiles(); mods(); count();
};
$('removeProfile').onclick = () => {
  if (Object.keys(state.profiles).length < 2) return;
  delete state.profiles[state.profile];
  state.profile = Object.keys(state.profiles)[0];
  save(); profiles(); mods(); count();
};
async function accountView() {
  const info = await window.shell?.account(state.clientId);
  if (!info) return;
  $('login').hidden = !info.clientId;
  $('login').textContent = info.name ? `${info.name} abmelden` : 'Mit Microsoft anmelden';
  $('login').dataset.signedIn = info.name ? '1' : '';
  $('clientRow').hidden = info.builtIn;
  if (info.name && state.name !== info.name) { state.name = $('name').value = info.name; save(); profile(); skin(); rank(); }
}
$('login').onclick = async () => {
  $('login').disabled = true;
  if ($('login').dataset.signedIn) await window.shell.logout();
  else { go('play'); hint('Verbinde mit Microsoft ...', true); hint((await window.shell.login(state.clientId)).text); }
  $('login').disabled = false;
  accountView();
};
$('clientId').value = state.clientId ?? '';
$('clientId').onchange = () => { state.clientId = $('clientId').value.trim(); save(); accountView(); };
accountView();
window.shell?.update().then(version => {
  if (!version) return;
  $('update').textContent = `Update ${version} laden`;
  $('update').hidden = false;
});
profiles(); ram(); theme(state.theme); profile(); rank(); skin(); mods(); count(); float();
