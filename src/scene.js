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

// Weiches Rauschen für Wolken.
function noise(x, y) {
  const at = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}
const clouds = (x, y) => { let sum = 0, size = .5; for (let k = 0; k < 6; k++) { sum += noise(x, y) * size; x *= 2.1; y *= 2.1; size *= .5; } return sum; };

/** Abendhimmel mit Sonne und Wolken. */
function sky() {
  const W = 1024, H = 576;
  return canvas(W, H, g => {
    const base = g.createLinearGradient(0, 0, 0, H * .6);
    base.addColorStop(0, '#2f63b8'); base.addColorStop(.45, '#6c9bdc'); base.addColorStop(.8, '#c3d3ea'); base.addColorStop(1, '#f6dcc0');
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    const image = g.getImageData(0, 0, W, H), d = image.data;
    for (let y = 0; y < H * .58; y++) for (let x = 0; x < W; x++) {
      const n = clouds(x / 150, y / 62), cover = Math.min(1, Math.max(0, (n - .46) * 3.2));
      if (!cover) continue;
      // Von oben hell, an der Unterseite schattig.
      const under = Math.min(1, Math.max(0, (clouds(x / 150, (y - 9) / 62) - n) * 9 + .5));
      const near = Math.max(0, 1 - Math.hypot(x - W * .2, y - H * .13) / 420);
      const colour = [214 + 41 * under, 220 + 30 * under + near * 4, 236 + 14 * under - near * 22], i = (y * W + x) * 4;
      for (let k = 0; k < 3; k++) d[i + k] += (colour[k] - d[i + k]) * cover * .92;
    }
    g.putImageData(image, 0, 0);
    g.globalCompositeOperation = 'screen';
    for (const [r, colour] of [[360, 'rgba(255,190,110,.45)'], [110, 'rgba(255,224,160,.85)'], [30, 'rgba(255,255,240,1)']]) {
      const sun = g.createRadialGradient(W * .2, H * .13, 0, W * .2, H * .13, r);
      sun.addColorStop(0, colour); sun.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sun; g.fillRect(0, 0, W, H);
    }
  });
}

// Sichtbare Blockflächen mit weichen Schatten in den Ecken (wie "Smooth Lighting").
const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] }
];
function mesh(blocks, materials) {
  const parts = new Map(), tint = new THREE.Color();
  const solid = (x, y, z) => blocks.has(`${x},${y},${z}`);
  for (const [key, type] of blocks) {
    const [x, y, z] = key.split(',').map(Number);
    const vary = .9 + random() * .16;
    FACES.forEach(({ n, c }, f) => {
      if (solid(x + n[0], y + n[1], z + n[2])) return;
      const name = type === 'grass' ? (f === 2 ? 'grassTop' : 'grassSide') : type;
      if (!parts.has(name)) parts.set(name, { position: [], normal: [], uv: [], color: [], index: [] });
      const part = parts.get(name), start = part.position.length / 3, axis = n.findIndex(v => v);
      const light = c.map(corner => {
        const side = [0, 1, 2].filter(a => a !== axis).map(a => {
          const at = [x + n[0], y + n[1], z + n[2]];
          at[a] += corner[a] ? 1 : -1;
          return at;
        });
        const diagonal = [x + n[0], y + n[1], z + n[2]];
        for (const a of [0, 1, 2]) if (a !== axis) diagonal[a] += corner[a] ? 1 : -1;
        const s = solid(...side[0]), t = solid(...side[1]);
        return [.38, .58, .79, 1][s && t ? 0 : 3 - s - t - solid(...diagonal)];
      });
      c.forEach((corner, i) => {
        part.position.push(x - .5 + corner[0], y + corner[1], z - .5 + corner[2]);
        part.normal.push(...n);
        part.uv.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0);
        tint.setScalar(light[i] * vary);
        part.color.push(tint.r, tint.g, tint.b);
      });
      const order = light[0] + light[2] > light[1] + light[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0];
      part.index.push(...order.map(i => start + i));
    });
  }
  return [...parts].map(([name, part]) => {
    const geometry = new THREE.BufferGeometry();
    for (const [attribute, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) geometry.setAttribute(attribute, new THREE.Float32BufferAttribute(part[attribute], size));
    geometry.setIndex(part.index);
    const result = new THREE.Mesh(geometry, materials[name]);
    result.castShadow = result.receiveShadow = true;
    return result;
  });
}

function world(renderer) {
  seed = 7;
  const scene = new THREE.Scene();
  const heaven = sky();
  scene.background = texture(heaven, false);
  scene.background.magFilter = THREE.LinearFilter;
  scene.background.minFilter = THREE.LinearFilter;
  scene.fog = new THREE.FogExp2('#c9d8ee', .0115);

  const grassTop = noisy([96, 142, 52], 40, speckle('rgba(48,92,28,.6)', .18));
  const dirt = noisy([122, 86, 58], 40, speckle('rgba(70,48,32,.65)', .14));
  const side = noisy([122, 86, 58], 40, g => {
    for (let x = 0; x < 16; x++) { const h = 3 + Math.floor(random() * 3); for (let y = 0; y < h; y++) { g.fillStyle = `rgb(${80 + random() * 24},${128 + random() * 28},${44 + random() * 16})`; g.fillRect(x, y, 1, 1); } }
  });
  const block = (map, more) => material(map, { vertexColors: true, ...more });
  const leaf = colour => block(noisy(colour, 62, g => { for (let i = 0; i < 52; i++) g.clearRect(Math.floor(random() * 16), Math.floor(random() * 16), 1, 1); }), { alphaTest: .5, side: THREE.DoubleSide });
  const materials = {
    grassTop: block(grassTop), grassSide: block(side), dirt: block(dirt),
    oakBark: block(noisy([96, 72, 44], 36, speckle('rgba(40,28,14,.75)', .12, 1, 4))),
    birchBark: block(noisy([216, 212, 198], 18, speckle('rgba(36,36,32,.9)', .04, 3, 1))),
    oak: leaf([58, 104, 34]), birch: leaf([108, 142, 52])
  };

  const pond = (x, z) => Math.hypot((x - 9) / 1.5, z + 13) < 4.6 + Math.sin(x * .9) * .7;
  // Flach um den Spieler, dahinter Hügel und ganz hinten Berge.
  const height = (x, z) => {
    if (pond(x, z)) return -1;
    const d = Math.hypot(x, z), far = Math.max(0, Math.min(1, (d - 17) / 22)), peak = Math.max(0, Math.min(1, (d - 42) / 30));
    return Math.round(far * (Math.sin(x * .17) * 1.6 + Math.cos(z * .13 + x * .05) * 1.9 + Math.sin((x + z) * .09) * 1.2 + 1.1)
      + peak * peak * (8 + clouds(x / 17, z / 17) * 16 - 6));
  };
  const blocks = new Map();
  const put = (x, y, z, type) => blocks.set(`${x},${y},${z}`, type);
  for (let x = -70; x <= 70; x++) for (let z = -84; z <= 9; z++) {
    const h = height(x, z);
    put(x, h - 1, z, pond(x, z) ? 'dirt' : 'grass');
    const low = Math.min(height(x - 1, z), height(x + 1, z), height(x, z + 1), height(x, z - 1));
    for (let y = h - 2; y >= low - 1; y--) put(x, y, z, 'dirt');
  }
  const tree = (x, z, bark, crown, tall) => {
    const h = height(x, z);
    if (pond(x, z)) return;
    for (let dy = -3; dy <= 2; dy++) {
      const r = dy < -2 ? 1 : dy < 1 ? 2 : 1;
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
        if (Math.abs(dx) === r && Math.abs(dz) === r && (dy > 0 || random() < .5)) continue;
        if (random() < .08) continue;
        put(x + dx, h + tall + dy, z + dz, crown);
      }
    }
    for (let y = 0; y < tall; y++) put(x, h + y, z, bark);
  };
  tree(-12, -19, 'oakBark', 'oak', 6); tree(15, -24, 'oakBark', 'oak', 6); tree(-17, -36, 'birchBark', 'birch', 7); tree(-22, -27, 'oakBark', 'oak', 5);
  tree(25, -34, 'birchBark', 'birch', 6); tree(-30, -44, 'oakBark', 'oak', 6);
  for (let i = 0; i < 150; i++) {
    const x = Math.round((random() - .5) * 120), z = Math.round(-32 - random() * 36);
    if (Math.abs(x) < -z * .34) continue; // Schneise mit Blick auf die Berge
    tree(x, z, random() < .3 ? 'birchBark' : 'oakBark', random() < .3 ? 'birch' : 'oak', 4 + Math.floor(random() * 3));
  }
  scene.add(...mesh(blocks, materials));

  // Spiegelnder Teich.
  const mirror = texture(heaven);
  mirror.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(18, 13), new THREE.MeshStandardMaterial({
    color: '#4d8f9e', metalness: .75, roughness: .06, envMap: pmrem.fromEquirectangular(mirror).texture, envMapIntensity: .8,
    normalMap: ripples(), normalScale: new THREE.Vector2(.25, .25)
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(9, -.22, -13);
  water.receiveShadow = true;
  scene.add(water);
  pmrem.dispose();

  // Dichtes Gras und Blumen, jedes Büschel etwas anders gefärbt.
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  const plant = (count, size, map, spread, clump) => {
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size), material(map, { alphaTest: .45, side: THREE.DoubleSide }), count * 2);
    let used = 0, cx = 0, cz = 0;
    for (let i = 0; i < count; i++) {
      if (i % clump === 0) { cx = (random() - .5) * spread; cz = 6 - random() * spread * .75; }
      const x = cx + (random() - .5) * 1.8, z = cz + (random() - .5) * 1.8, turn = random() * 1.5, grow = .65 + random() * .7;
      if (pond(Math.round(x), Math.round(z)) || Math.hypot(x, z) < 2.4 || (z > 0 && Math.abs(x) < 3)) continue;
      tint.setHSL(.22 + random() * .07, .25, .72 + random() * .28);
      for (let k = 0; k < 2; k++) {
        dummy.position.set(x, height(Math.round(x), Math.round(z)) + size * grow / 2, z);
        dummy.rotation.set(0, turn + k * Math.PI / 2, 0);
        dummy.scale.setScalar(grow);
        dummy.updateMatrix();
        mesh.setMatrixAt(used, dummy.matrix);
        mesh.setColorAt(used++, tint);
      }
    }
    mesh.count = used;
    mesh.receiveShadow = true;
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    scene.add(mesh);
  };
  const blades = texture(canvas(32, 32, g => {
    for (let i = 0; i < 26; i++) {
      const x = 3 + random() * 26, h = 10 + random() * 21, lean = (random() - .5) * 9;
      g.strokeStyle = `rgb(${84 + random() * 50},${132 + random() * 50},${36 + random() * 26})`;
      g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, 32); g.quadraticCurveTo(x, 32 - h * .6, x + lean, 32 - h); g.stroke();
    }
  }));
  plant(2400, .34, blades, 46, 9);
  for (const color of ['#ffd93b', '#ffffff', '#d9503f', '#b98cff']) plant(45, .34, texture(canvas(16, 16, g => {
    g.fillStyle = '#4c8a34'; g.fillRect(7, 8, 2, 8);
    g.fillStyle = color; g.fillRect(5, 4, 6, 4); g.fillRect(6, 3, 4, 6);
    g.fillStyle = '#7a5a10'; g.fillRect(7, 5, 2, 2);
  })), 30, 6);

  // Tiefe Nachmittagssonne von links: lange, weiche Schatten.
  scene.add(new THREE.HemisphereLight('#c2d8ff', '#7d7a48', 2.3));
  const sun = new THREE.DirectionalLight('#ffd8a6', 4.2);
  sun.position.set(-26, 26, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, far: 130 });
  sun.shadow.bias = -.0005;
  sun.shadow.normalBias = .03;
  sun.shadow.radius = 3;
  scene.add(sun);
  return scene;
}

// Kleine Wellen für das Wasser.
function ripples() {
  const map = new THREE.CanvasTexture(canvas(128, 128, g => {
    const image = g.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const i = (y * 128 + x) * 4;
      image.data[i] = 128 + (noise(x / 9, y / 4) - .5) * 120;
      image.data[i + 1] = 128 + (noise(x / 9 + 31, y / 4 + 17) - .5) * 120;
      image.data[i + 2] = 255; image.data[i + 3] = 255;
    }
    g.putImageData(image, 0, 0);
  }));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  return map;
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
  for (const r of [back, front]) {
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.22;
  }
  const terrain = world(back), stage = new THREE.Scene();
  // Gleiches Licht wie in der Welt, damit die Figur dazugehört.
  stage.add(new THREE.HemisphereLight('#d6e2ff', '#938a66', 3));
  const key = new THREE.DirectionalLight('#ffd6a0', 3.4);
  key.position.set(-4, 4, 2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, far: 16 });
  key.shadow.radius = 4;
  key.shadow.normalBias = .02;
  stage.add(key);
  const rim = new THREE.DirectionalLight('#a855f7', 1.6); rim.position.set(3, 2, -2); stage.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: .42 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; stage.add(floor);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .8), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: texture(canvas(64, 64, g => {
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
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
    camera.setViewOffset(w, h, Math.min(150, w * .11), -h * .1, w, h);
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
    player.traverse(o => { o.castShadow = o.receiveShadow = true; });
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
