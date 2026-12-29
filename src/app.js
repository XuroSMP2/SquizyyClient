// Oberfläche des SquizyyClient. Einstellungen bleiben auf diesem PC gespeichert.
import { createScene, defaultSkin } from './scene.js';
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
$('name').oninput = () => { state.name = $('name').value; save(); profile(); clearTimeout(typing); typing = setTimeout(skin, 700); };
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
ram(); theme(state.theme); profile(); skin(); mods(); count(); float();
