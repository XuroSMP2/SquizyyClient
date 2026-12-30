// 3D-Szene: eine Blockwelt (unscharf im Hintergrund) und davor die Spielfigur mit deinem Skin.
import * as THREE from '../node_modules/three/build/three.module.js';

let seed = 7;
const random = () => (seed = seed * 48271 % 2147483647) / 2147483647;

function canvas(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'));
  return c;
}
function texture(source, mipmaps = true) {
  const t = new THREE.CanvasTexture(source);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = mipmaps ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter;
  t.generateMipmaps = mipmaps;
  return t;
}
// Eigene 16x16-Texturen: eine Grundfarbe mit Körnung.
const noisy = (base, spread, extra) => texture(canvas(16, 16, g => {
  for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
    const v = (random() - .5) * spread;
    g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v * .7})`;
    g.fillRect(x, y, 1, 1);
  }
  extra?.(g);
}));
const speckle = (color, chance, w = 1, h = 1) => g => {
  g.fillStyle = color;
  for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) if (random() < chance) g.fillRect(x, y, w, h);
};
const material = (map, more) => new THREE.MeshLambertMaterial({ map, ...more });

function world() {
  seed = 7;
  const scene = new THREE.Scene();
  scene.background = texture(canvas(4, 256, g => {
    const sky = g.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#5d7fd6'); sky.addColorStop(.45, '#9db6ee'); sky.addColorStop(.62, '#d8ddf4'); sky.addColorStop(1, '#d8ddf4');
    g.fillStyle = sky; g.fillRect(0, 0, 4, 256);
  }), false);
  scene.fog = new THREE.Fog('#b9c6e8', 22, 75);

  const grassTop = noisy([104, 158, 62], 34, speckle('rgba(60,110,35,.55)', .12));
  const dirt = noisy([128, 90, 62], 34, speckle('rgba(80,55,38,.6)', .1));
  const side = noisy([128, 90, 62], 34, g => {
    for (let x = 0; x < 16; x++) { const h = 3 + Math.floor(random() * 3); for (let y = 0; y < h; y++) { g.fillStyle = `rgb(${96 + random() * 20},${146 + random() * 24},${56 + random() * 14})`; g.fillRect(x, y, 1, 1); } }
  });
  const grassBlock = [material(side), material(side), material(grassTop), material(dirt), material(side), material(side)];
  const oakBark = noisy([104, 80, 48], 30, speckle('rgba(50,36,20,.7)', .09, 1, 4));
  const birchBark = noisy([214, 212, 200], 16, speckle('rgba(40,40,36,.85)', .035, 3, 1));
  const leaves = color => material(noisy(color, 46, g => { for (let i = 0; i < 46; i++) g.clearRect(Math.floor(random() * 16), Math.floor(random() * 16), 1, 1); }), { alphaTest: .5 });
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const lists = new Map();
  const place = (mat, x, y, z) => { if (!lists.has(mat)) lists.set(mat, []); lists.get(mat).push([x, y, z]); };

  // Flach um den Spieler, dahinter sanfte Hügel.
  const height = (x, z) => {
    const far = Math.max(0, Math.min(1, (Math.hypot(x, z) - 17) / 22));
    return Math.round(far * (Math.sin(x * .17) * 1.6 + Math.cos(z * .13 + x * .05) * 1.9 + Math.sin((x + z) * .09) * 1.2 + 1.1));
  };
  for (let x = -48; x <= 48; x++) for (let z = -62; z <= 8; z++) {
    const h = height(x, z);
    place(grassBlock, x, h - .5, z);
    const low = Math.min(height(x - 1, z), height(x + 1, z), height(x, z + 1), height(x, z - 1));
    for (let y = h - 1; y > low; y--) place(grassBlock, x, y - .5, z);
  }
  const oak = leaves([62, 112, 40]), birch = leaves([98, 142, 62]);
  const tree = (x, z, bark, crown, tall) => {
    const h = height(x, z), trunk = material(bark);
    for (let y = 0; y < tall; y++) place(trunk, x, h + y + .5, z);
    for (let dy = -2; dy <= 2; dy++) {
      const r = dy < 1 ? 2 : 1;
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
        if (Math.abs(dx) === r && Math.abs(dz) === r && (dy > 0 || random() < .5)) continue;
        place(crown, x + dx, h + tall + dy + .5, z + dz);
      }
    }
  };
  tree(10, -21, oakBark, oak, 5); tree(-5, -31, birchBark, birch, 6); tree(-20, -25, oakBark, oak, 4);
  tree(24, -36, birchBark, birch, 5); tree(-30, -44, oakBark, oak, 5);
  for (let i = 0; i < 46; i++) {
    const x = Math.round((random() - .5) * 90), z = Math.round(-42 - random() * 20);
    tree(x, z, random() < .4 ? birchBark : oakBark, random() < .4 ? birch : oak, 4 + Math.floor(random() * 2));
  }
  const dummy = new THREE.Object3D();
  for (const [mat, spots] of lists) {
    const mesh = new THREE.InstancedMesh(cube, mat, spots.length);
    spots.forEach((p, i) => { dummy.position.set(...p); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // Grasbüschel und Blumen als gekreuzte Flächen.
  const plant = (count, size, map, spread) => {
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size), material(map, { alphaTest: .5, side: THREE.DoubleSide }), count * 2);
    for (let i = 0; i < count; i++) {
      const x = (random() - .5) * spread, z = 6 - random() * spread * .8, turn = random() * 1.5;
      for (let k = 0; k < 2; k++) {
        dummy.position.set(x, height(Math.round(x), Math.round(z)) + size / 2, z);
        dummy.rotation.set(0, turn + k * Math.PI / 2, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i * 2 + k, dummy.matrix);
      }
    }
    dummy.rotation.set(0, 0, 0);
    scene.add(mesh);
  };
  const blades = texture(canvas(16, 16, g => {
    for (let x = 1; x < 15; x += 2) { const h = 6 + random() * 9; g.fillStyle = `rgb(${82 + random() * 30},${138 + random() * 34},${48 + random() * 18})`; g.fillRect(x, 16 - h, 1, h); g.fillRect(x + (random() < .5 ? 1 : -1), 16 - h, 1, h / 2); }
  }));
  plant(330, .5, blades, 40);
  for (const color of ['#f4d03f', '#f2f2f2', '#c0563f']) plant(26, .5, texture(canvas(16, 16, g => {
    g.fillStyle = '#4c8a34'; g.fillRect(7, 8, 2, 8);
    g.fillStyle = color; g.fillRect(5, 4, 6, 4); g.fillRect(6, 3, 4, 6);
    g.fillStyle = '#7a5a10'; g.fillRect(7, 5, 2, 2);
  })), 30);

  const cloud = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .82, fog: false });
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(5 + random() * 9, 1, 3 + random() * 5), cloud);
    c.position.set((random() - .5) * 110, 17 + random() * 9, -50 - random() * 25);
    scene.add(c);
  }

  scene.add(new THREE.HemisphereLight('#cfe0ff', '#56653a', 1.5));
  const sun = new THREE.DirectionalLight('#ffe9c4', 2.3);
  sun.position.set(-16, 24, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 100 });
  sun.shadow.bias = -.0006;
  scene.add(sun);
  return scene;
}

// ---- Spielfigur ----
const PX = .06;
function box(map, w, h, d, u, v, grow = 0) {
  const geometry = new THREE.BoxGeometry((w + grow) * PX, (h + grow) * PX, (d + grow) * PX);
  const faces = [[u + d + w, v + d, d, h], [u, v + d, d, h], [u + d, v, w, d], [u + d + w, v, w, d], [u + d, v + d, w, h], [u + 2 * d + w, v + d, w, h]];
  const uv = geometry.attributes.uv;
  faces.forEach(([x, y, fw, fh], f) => {
    const l = x / 64, r = (x + fw) / 64, t = 1 - y / 64, b = 1 - (y + fh) / 64;
    [[l, t], [r, t], [l, b], [r, b]].forEach(([a, c], i) => uv.setXY(f * 4 + i, a, c));
  });
  return new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ map, transparent: grow > 0, alphaTest: .1 }));
}

/** Arme und Beine drehen sich um ihr oberes Ende. */
function limb(map, w, x, y, base, over) {
  const group = new THREE.Group();
  group.position.set(x * PX, y * PX, 0);
  for (const [[u, v], grow] of [[base, 0], [over, .5]]) {
    const mesh = box(map, w, 12, 4, u, v, grow);
    mesh.position.y = -6 * PX;
    group.add(mesh);
  }
  return group;
}

function figure(skin, slim) {
  const map = texture(skin, false), body = new THREE.Group(), arm = slim ? 3 : 4;
  const head = new THREE.Group();
  head.position.y = 24 * PX;
  for (const [u, grow] of [[0, 0], [32, 1]]) { const m = box(map, 8, 8, 8, u, 0, grow); m.position.y = 4 * PX; head.add(m); }
  const torso = new THREE.Group();
  for (const [v, grow] of [[16, 0], [32, .5]]) { const m = box(map, 8, 12, 4, 16, v, grow); m.position.y = 18 * PX; torso.add(m); }
  const arms = [limb(map, arm, -4 - arm / 2, 24, [40, 16], [40, 32]), limb(map, arm, 4 + arm / 2, 24, [32, 48], [48, 48])];
  body.add(head, torso, ...arms, limb(map, 4, -2, 12, [0, 16], [0, 32]), limb(map, 4, 2, 12, [16, 48], [0, 48]));
  body.userData = { head, arms };
  return body;
}

/** Ohne eigenen Skin: Figur im schwarzen Hoodie mit lila Streifen. */
export function defaultSkin(accent) {
  return canvas(64, 64, g => {
    const fill = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    fill('#c99a7c', 0, 0, 32, 16); fill('#17151d', 0, 0, 32, 11); fill('#17151d', 24, 8, 8, 8); fill('#c99a7c', 9, 11, 6, 1);
    fill('#fff', 9, 12, 2, 1); fill(accent, 10, 12, 1, 1); fill('#fff', 13, 12, 2, 1); fill(accent, 13, 12, 1, 1);
    for (const [x, y] of [[16, 16], [40, 16], [32, 48]]) fill('#201d2a', x, y, x === 16 ? 24 : 16, 16);
    fill(accent, 20, 24, 8, 2); fill('#2c2838', 22, 20, 1, 4); fill('#2c2838', 25, 20, 1, 4);
    for (const [x, y] of [[40, 28], [32, 60]]) fill('#c99a7c', x, y, 16, 4);
    for (const [x, y] of [[0, 16], [16, 48]]) { fill('#33303f', x, y, 16, 16); fill('#e8e6f0', x, y + 13, 16, 3); }
  });
}

export function createScene(land, hero, tag) {
  const back = new THREE.WebGLRenderer({ canvas: land, antialias: true });
  const front = new THREE.WebGLRenderer({ canvas: hero, antialias: true, alpha: true });
  back.shadowMap.enabled = true;
  const terrain = world(), stage = new THREE.Scene();
  stage.add(new THREE.HemisphereLight('#eef1ff', '#6b6e5c', 2.8));
  const key = new THREE.DirectionalLight('#fff0d8', 1.9); key.position.set(-3, 4, 4); stage.add(key);
  const rim = new THREE.DirectionalLight('#a855f7', 2.2); rim.position.set(3, 2, -2); stage.add(rim);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: texture(canvas(64, 64, g => {
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }), false) }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = .01; stage.add(shade);

  const camera = new THREE.PerspectiveCamera(42, 1, .1, 200);
  camera.position.set(0, 2.25, 6.4);
  camera.lookAt(0, 1.45, 0);
  let player = null, look = 0, turn = 0, wanted = 0, drag = null, last = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function draw(time = 0) {
    // Gleich weich bei 60 und bei 144 Bildern pro Sekunde.
    const step = Math.min(.1, Math.max(0, (time - last) / 1000));
    if (time) last = time;
    const ease = speed => still ? 1 : 1 - Math.exp(-speed * step);
    turn += (wanted - turn) * ease(12);
    if (player) {
      const t = still ? 0 : time / 1000;
      player.rotation.y = .28 + turn;
      player.userData.arms[0].rotation.z = -.05 - Math.sin(t * 1.6) * .025;
      player.userData.arms[1].rotation.z = .05 + Math.sin(t * 1.6) * .025;
      player.userData.head.rotation.y += (look - .2 - player.userData.head.rotation.y) * ease(6);
      player.userData.head.rotation.x = Math.sin(t * .8) * .025;
    }
    front.render(stage, camera);
  }
  function resize() {
    const w = innerWidth, h = innerHeight, ratio = Math.min(devicePixelRatio, 2);
    for (const r of [back, front]) { r.setPixelRatio(ratio); r.setSize(w, h, false); }
    camera.aspect = w / h;
    // Die Figur steht etwas links von der Mitte, rechts ist Platz für das Menü.
    camera.setViewOffset(w, h, Math.min(150, w * .11), 0, w, h);
    camera.updateProjectionMatrix();
    back.render(terrain, camera);
    draw();
    // Das Namensschild sitzt genau über dem Kopf.
    const head = new THREE.Vector3(0, 2.12, 0).project(camera);
    tag.style.left = `${(head.x + 1) / 2 * w}px`;
    tag.style.top = `${(1 - head.y) / 2 * h}px`;
  }
  function setSkin(image, slim = false) {
    const skin = canvas(64, 64, g => {
      g.drawImage(image, 0, 0);
      // Alte 64x32-Skins haben nur ein Bein und einen Arm.
      if (image.height === 32) { g.drawImage(image, 0, 16, 16, 16, 16, 48, 16, 16); g.drawImage(image, 40, 16, 16, 16, 32, 48, 16, 16); }
    });
    if (player) {
      stage.remove(player);
      player.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    }
    player = figure(skin, slim);
    stage.add(player);
    draw();
    return skin;
  }

  addEventListener('pointermove', e => {
    look = (e.clientX / innerWidth - .4) * .7;
    if (drag !== null) wanted = (e.clientX - drag) / 110;
  });
  hero.parentElement.addEventListener('pointerdown', e => { if (e.target.id === 'grab') drag = e.clientX - wanted * 110; });
  addEventListener('pointerup', () => { drag = null; });
  addEventListener('resize', resize);
  resize();
  const loop = time => {
    if (!document.hidden && hero.checkVisibility()) draw(time);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return { setSkin };
}
