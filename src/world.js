import * as THREE from 'three';

// ---------------------------------------------------------------------------
// "INFINITE OFFICE" — beskrajni pod radionice, za sada samo saonice.
// Sve je low-poly; u sceni je samo jedno svjetlo (DirectionalLight u main.js).
// ---------------------------------------------------------------------------

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const CONE5 = new THREE.ConeGeometry(1, 1, 5);
const ICO_LO = new THREE.IcosahedronGeometry(1, 0);
const ICO_MD = new THREE.IcosahedronGeometry(1, 1);
const OCTA = new THREE.OctahedronGeometry(1, 0);
const TORUS_WREATH = new THREE.TorusGeometry(0.3, 0.085, 5, 11);

const _position = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _quaternion = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _matrix = new THREE.Matrix4();
const _hsl = { h: 0, s: 0, l: 0 };
const _dummy = new THREE.Object3D();

/** Granice kretanja i početna pozicija heroja. Pod se vizualno nastavlja daleko izvan njih. */
export const ROOM = {
  halfW: 12,
  halfD: 9,
  bounds: { minX: -400, maxX: 400, minZ: -400, maxZ: 400 },
  spawn: new THREE.Vector3(0, 0, 2.8),
  focus: new THREE.Vector3(0, 0.55, 0),
};

const SLEIGH_Z = -0.35;

// Paleta iz GAME_DESIGN.md (sekcija 13) + drveni tonovi poda.
const C = {
  snow: 0xf4f7fb,
  red: 0xc8102e,
  gold: 0xf2b705,
  green: 0x1e7a46,
  greenDark: 0x145a33,
  iceBlue: 0x4fa3e0,
  woodDark: 0x7a4c2c,
  charcoal: 0x262c38,
  carpet: 0x46586f,
};

// ---------------------------------------------------------------------------
// POMOĆNE FUNKCIJE
// ---------------------------------------------------------------------------

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toHex(color) {
  return color instanceof THREE.Color ? color.getHex() : color;
}

function jitterColor(base, rand, lightness = 0.03, hue = 0.008, saturation = 0.03) {
  const color = new THREE.Color(toHex(base));
  color.getHSL(_hsl, THREE.SRGBColorSpace);
  color.setHSL(
    (_hsl.h + (rand() - 0.5) * hue + 1) % 1,
    THREE.MathUtils.clamp(_hsl.s + (rand() - 0.5) * saturation, 0, 1),
    THREE.MathUtils.clamp(_hsl.l + (rand() - 0.5) * lightness, 0, 1),
    THREE.SRGBColorSpace,
  );
  return color;
}

// ---------------------------------------------------------------------------
// SVIJET
// ---------------------------------------------------------------------------

export function buildRoom(scene) {
  const rand = mulberry32(0x51e16);
  const colliders = [];

  // Keš materijala: boja + hrapavost + količina vlastitog "ambijentalnog" fill-a.
  const materialCache = new Map();
  function getMat(color, opts = {}) {
    const { roughness = 0.94, metalness = 0.0, fill = 0.18, flat = true } = opts;
    const hex = toHex(color);
    const key = `${hex}-${roughness}-${metalness}-${fill}-${flat}`;
    if (materialCache.has(key)) return materialCache.get(key);
    const material = new THREE.MeshStandardMaterial({
      color: hex,
      roughness,
      metalness,
      emissive: hex,
      emissiveIntensity: fill,
      flatShading: flat,
    });
    materialCache.set(key, material);
    return material;
  }

  const WOOD_OPTS = { roughness: 0.95, fill: 0.18 };
  const SHINE_OPTS = { roughness: 0.34, fill: 0.2 };
  const GREEN_OPTS = { roughness: 0.9, fill: 0.18 };
  const RED_OPTS = { roughness: 0.82, fill: 0.18 };
  const DARK_OPTS = { roughness: 0.8, fill: 0.15 };
  const SNOW_OPTS = { roughness: 0.96, fill: 0.18 };

  function addShape(parent, geometry, color, { x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, opts = {} } = {}) {
    const mesh = new THREE.Mesh(geometry, getMat(color, opts));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addCollider(minX, maxX, minZ, maxZ, maxY, blocksAlways = true) {
    const box = { minX, maxX, minZ, maxZ, minY: 0, maxY, blocksAlways };
    colliders.push(box);
    return box;
  }

  // =========================================================================
  // 1. POD — beskrajni korporativni tepih (jednobojni, bez pločica)
  // =========================================================================
  const carpetColor = C.carpet;
  const carpet = addShape(scene, UNIT_BOX, carpetColor, {
    x: 0,
    y: -0.15,
    z: 0,
    sx: 1000,
    sy: 0.3,
    sz: 1000,
    opts: { roughness: 0.98, metalness: 0.0, fill: 0.16, flat: true },
  });
  carpet.castShadow = false;
  carpet.receiveShadow = true;
  carpet.name = 'office-carpet';

  // =========================================================================
  // 2. SAONICE — središnji motiv (glavna atrakcija)
  // =========================================================================
  const sleigh = new THREE.Group();
  sleigh.position.set(0, 0.04, SLEIGH_Z);
  sleigh.rotation.y = 0.05;
  sleigh.scale.setScalar(1.12);
  scene.add(sleigh);

  function sleighBox(color, w, h, d, x, y, z, opts = {}) {
    return addShape(sleigh, UNIT_BOX, color, { x, y, z, sx: w, sy: h, sz: d, opts });
  }

  // zlatne sanjke
  for (const side of [-1, 1]) {
    const sz = side * 0.67;
    sleighBox(C.gold, 3.6, 0.13, 0.16, -0.05, 0.075, sz, SHINE_OPTS);
    // prednji zavoj
    sleighBox(C.gold, 0.13, 0.46, 0.16, 1.9, 0.34, sz, { ...SHINE_OPTS, rz: -0.82 });
    sleighBox(C.gold, 0.24, 0.13, 0.16, 2.09, 0.57, sz, SHINE_OPTS);
    sleighBox(C.gold, 0.2, 0.13, 0.16, 2.19, 0.66, sz, { ...SHINE_OPTS, rz: 0.5 });
    // stražnji zavoj
    sleighBox(C.gold, 0.13, 0.28, 0.16, -1.92, 0.28, sz, { ...SHINE_OPTS, rz: 0.55 });
    sleighBox(C.gold, 0.2, 0.13, 0.16, -1.99, 0.43, sz, SHINE_OPTS);

    // nosači tijela
    for (const sx of [1.22, 0.2, -1.02]) {
      sleighBox(C.charcoal, 0.13, 0.5, 0.11, sx, 0.39, sz, DARK_OPTS);
    }
  }

  // donji okvir
  sleighBox(C.woodDark, 3.15, 0.14, 1.06, -0.12, 0.63, 0, WOOD_OPTS);
  // trup
  sleighBox(C.red, 2.95, 0.42, 1.12, -0.12, 0.91, 0, RED_OPTS);
  // stražnji naslon
  sleighBox(C.red, 0.28, 0.92, 1.14, -1.45, 1.24, 0, RED_OPTS);
  sleighBox(C.gold, 0.34, 0.09, 1.2, -1.45, 1.75, 0, SHINE_OPTS);
  sleighBox(C.snow, 0.3, 0.08, 1.16, -1.45, 1.835, 0, SNOW_OPTS);
  // prednja ploha
  sleighBox(C.red, 0.24, 0.62, 1.1, 1.28, 1.04, 0, RED_OPTS);
  sleighBox(C.gold, 0.3, 0.09, 1.18, 1.28, 1.39, 0, SHINE_OPTS);
  sleighBox(C.gold, 0.15, 0.24, 0.36, 1.4, 1.52, 0, { ...SHINE_OPTS, rz: -0.35 });
  // bočne strane
  for (const side of [-1, 1]) {
    sleighBox(C.red, 2.62, 0.42, 0.13, -0.08, 1.27, side * 0.5, RED_OPTS);
    sleighBox(C.gold, 2.7, 0.075, 0.16, -0.08, 1.5, side * 0.5, SHINE_OPTS);
    // snijeg na ogradi
    for (const [sx, ss] of [[-1.02, 0.26], [-0.15, 0.22], [0.72, 0.24]]) {
      addShape(sleigh, ICO_MD, C.snow, {
        x: sx,
        y: 1.565,
        z: side * 0.5,
        sx: ss,
        sy: 0.055,
        sz: 0.085,
        opts: SNOW_OPTS,
      });
    }
  }

  // sjedalo (prazno — pokloni za sada nisu u igri)
  sleighBox(C.greenDark, 1.02, 0.14, 0.82, -0.58, 1.19, 0, GREEN_OPTS);
  sleighBox(C.greenDark, 0.12, 0.42, 0.82, -1.24, 1.4, 0, GREEN_OPTS);
  sleighBox(C.greenDark, 0.9, 0.05, 0.74, 0.55, 1.16, 0, GREEN_OPTS);

  // vijenac na bočnoj strani prema kameri
  addShape(sleigh, TORUS_WREATH, C.green, {
    x: -0.42,
    y: 0.98,
    z: 0.61,
    opts: GREEN_OPTS,
  });
  for (const [ang, color, r] of [[0.5, C.red, 0.15], [2.5, C.gold, 0.13], [4.1, C.iceBlue, 0.13], [5.4, C.gold, 0.14]]) {
    addShape(sleigh, ICO_LO, color, {
      x: -0.42 + Math.cos(ang) * 0.3,
      y: 0.98 + Math.sin(ang) * 0.3,
      z: 0.655,
      sx: r,
      sy: r,
      sz: r * 0.7,
      opts: SHINE_OPTS,
    });
  }
  // mašna na vrhu vijenca
  addShape(sleigh, CONE5, C.red, { x: -0.55, y: 1.33, z: 0.655, sx: 0.085, sy: 0.22, sz: 0.09, rz: Math.PI / 2, opts: SHINE_OPTS });
  addShape(sleigh, CONE5, C.red, { x: -0.29, y: 1.33, z: 0.655, sx: 0.085, sy: 0.22, sz: 0.09, rz: -Math.PI / 2, opts: SHINE_OPTS });
  addShape(sleigh, ICO_LO, C.gold, { x: -0.42, y: 1.33, z: 0.665, sx: 0.07, sy: 0.07, sz: 0.06, opts: SHINE_OPTS });

  // snježni nanos ispod i oko saonica
  const snowBed = new THREE.Group();
  snowBed.name = 'sleigh-snow';
  const snowMounds = [
    [0.1, 0.04, -0.35, 3.0, 0.075, 1.3, 0xf4f7fb],
    [-1.75, 0.04, -0.45, 1.25, 0.065, 0.95, 0xe9f0f8],
    [1.85, 0.04, -0.2, 1.1, 0.06, 0.85, 0xf4f7fb],
    [-2.35, 0.03, 0.15, 0.7, 0.05, 0.6, 0xe4edf7],
    [2.45, 0.03, 0.35, 0.8, 0.055, 0.65, 0xedf3fa],
    [-0.9, 0.035, 0.62, 0.75, 0.05, 0.55, 0xf4f7fb],
    [0.85, 0.035, 0.58, 0.85, 0.055, 0.55, 0xe9f0f8],
    [0.2, 0.03, -1.25, 1.5, 0.05, 0.55, 0xeef4fb],
  ];
  for (const [sx, sy, sz, xScale, yScale, zScale, color] of snowMounds) {
    const mound = addShape(snowBed, ICO_MD, color, {
      x: sx,
      y: sy,
      z: sz,
      sx: xScale,
      sy: yScale,
      sz: zScale,
      opts: { roughness: 0.96, metalness: 0.0, fill: 0.2, flat: true },
    });
    mound.castShadow = false;
    mound.receiveShadow = true;
  }
  scene.add(snowBed);

  // sudar saonica (ne može se preskočiti)
  addCollider(-2.56, 2.62, -1.42, 0.7, 2.3, true);

  // Svjetlucanje saonica kad je predviđeno sletanje poklona u njih.
  const sleighGlowMats = [];
  {
    const cloned = new Map();
    sleigh.traverse((obj) => {
      if (!obj.isMesh || !obj.material || !obj.material.emissive) return;
      let mat = cloned.get(obj.material);
      if (!mat) {
        mat = obj.material.clone();
        cloned.set(obj.material, mat);
        sleighGlowMats.push({ mat, base: mat.emissiveIntensity });
      }
      obj.material = mat;
    });
  }
  let sleighGlow = 0;
  let sleighGlowTarget = false;
  let sleighBounceT = -1;
  const SLEIGH_BASE_Y = sleigh.position.y;

  // Brojke koje iskaču iz saonica pri isporuci (64000–111111).
  const popups = [];
  function spawnScorePopup(type) {
    if (typeof document === 'undefined') return;
    const value = 64000 + Math.floor(rand() * (111111 - 64000 + 1));
    const isBug = type === 'bug';
    const prefix = isBug ? 'bug' : 'user story';
    const accent = isBug ? '#c8102e' : '#4fa3e0';
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');

    // Korporativna kartica: bijeli rounded rect, tanki border, obojena lijeva traka.
    const x0 = 40;
    const y0 = 30;
    const w = 944;
    const h = 140;
    const r = 22;
    const cardPath = () => {
      ctx.beginPath();
      ctx.moveTo(x0 + r, y0);
      ctx.lineTo(x0 + w - r, y0);
      ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
      ctx.lineTo(x0 + w, y0 + h - r);
      ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
      ctx.lineTo(x0 + r, y0 + h);
      ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
      ctx.lineTo(x0, y0 + r);
      ctx.quadraticCurveTo(x0, y0, x0 + r, y0);
      ctx.closePath();
    };

    cardPath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.stroke();

    // Lijeva akcentna traka (unutar kartice).
    ctx.save();
    cardPath();
    ctx.clip();
    ctx.fillStyle = accent;
    ctx.fillRect(x0, y0, 26, h);
    ctx.restore();

    // Obični tekst.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '600 56px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#242424';
    const label = `${prefix} #${value}`;
    ctx.fillText(label, x0 + 52, y0 + h / 2 + 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(material);
    const offsetX = (rand() - 0.5) * 2.2;
    sprite.position.set(offsetX, 2.05, 0.6);
    sprite.scale.set(5.0, 0.98, 1);
    sprite.renderOrder = 10;
    scene.add(sprite);
    popups.push({ sprite, material, texture, t: 0, x0: offsetX, drift: (rand() - 0.5) * 0.9 });
  }

  function applySleighGlow() {
    for (const { mat, base } of sleighGlowMats) {
      mat.emissiveIntensity = base + sleighGlow * 1.15;
    }
  }

  // =========================================================================
  // 2b. PREPREKE — uredski kompjuteri i slot aparati (blokiraju igrača i bacanje)
  // =========================================================================
  const OBSTACLES = [];
  const destructibles = [];

  function addObstacleFootprint(minX, maxX, minZ, maxZ, maxY) {
    OBSTACLES.push({ minX, maxX, minZ, maxZ });
    addCollider(minX, maxX, minZ, maxZ, maxY, true);
  }

  function buildDesk(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    const deskOpts = { roughness: 0.72, metalness: 0.04, fill: 0.16 };
    const darkOpts = { roughness: 0.6, metalness: 0.1, fill: 0.14 };
    const fabricOpts = { roughness: 0.9, metalness: 0.0, fill: 0.14 };
    // pregrade kubikla (isprane plavo-sive boje)
    addShape(g, UNIT_BOX, 0xa4acb8, { y: 0.71, z: -0.68, sx: 1.98, sy: 1.42, sz: 0.1, opts: fabricOpts });
    addShape(g, UNIT_BOX, 0x8a9099, { y: 1.45, z: -0.68, sx: 2.02, sy: 0.06, sz: 0.12, opts: darkOpts });
    addShape(g, UNIT_BOX, 0xa4acb8, { x: -0.97, y: 0.63, z: -0.3, sx: 0.09, sy: 1.26, sz: 0.86, opts: fabricOpts });
    addShape(g, UNIT_BOX, 0xa4acb8, { x: 0.97, y: 0.63, z: -0.3, sx: 0.09, sy: 1.26, sz: 0.86, opts: fabricOpts });
    // jastučići s bilješkama na pregradi
    const notes = [
      [-0.6, 1.05, 0xd9cf9a],
      [-0.34, 0.92, 0xcfa9a8],
      [0.52, 1.08, 0x9db4c7],
      [0.6, 0.86, 0xc9c2a0],
    ];
    for (const [nx, ny, nc] of notes) {
      addShape(g, UNIT_BOX, nc, { x: nx, y: ny, z: -0.62, sx: 0.17, sy: 0.17, sz: 0.015, opts: fabricOpts });
    }
    // uredska stolica
    addShape(g, UNIT_BOX, 0x6f747c, { y: 0.06, z: 0.82, sx: 0.44, sy: 0.06, sz: 0.44, opts: darkOpts });
    addShape(g, UNIT_BOX, 0x6f747c, { y: 0.25, z: 0.82, sx: 0.09, sy: 0.32, sz: 0.09, opts: darkOpts });
    addShape(g, UNIT_BOX, 0x93a6b0, { y: 0.47, z: 0.82, sx: 0.46, sy: 0.09, sz: 0.44, opts: fabricOpts });
    addShape(g, UNIT_BOX, 0x93a6b0, { y: 0.76, z: 1.04, sx: 0.44, sy: 0.44, sz: 0.09, opts: fabricOpts });
    // koš za smeće
    addShape(g, UNIT_BOX, 0x8b8f96, { x: 1.18, y: 0.17, z: 0.18, sx: 0.26, sy: 0.34, sz: 0.26, opts: darkOpts });
    // ploča stola i noge
    addShape(g, UNIT_BOX, 0xd7dde6, { y: 0.78, sx: 1.8, sy: 0.12, sz: 0.9, opts: deskOpts });
    addShape(g, UNIT_BOX, 0x4a4f5c, { x: -0.78, y: 0.38, sx: 0.12, sy: 0.76, sz: 0.8, opts: darkOpts });
    addShape(g, UNIT_BOX, 0x4a4f5c, { x: 0.78, y: 0.38, sx: 0.12, sy: 0.76, sz: 0.8, opts: darkOpts });
    addShape(g, UNIT_BOX, 0x3c4049, { y: 0.42, sx: 1.5, sy: 0.08, sz: 0.72, opts: darkOpts });
    // monitor
    addShape(g, UNIT_BOX, 0x242a33, { y: 0.9, sx: 0.18, sy: 0.12, sz: 0.16, opts: darkOpts });
    addShape(g, UNIT_BOX, 0x1b2028, { y: 1.24, z: -0.1, sx: 0.86, sy: 0.58, sz: 0.08, opts: darkOpts });
    const screen = addShape(g, UNIT_BOX, 0x5fb3ff, {
      y: 1.24,
      z: -0.055,
      sx: 0.76,
      sy: 0.48,
      sz: 0.02,
      opts: { roughness: 0.3, metalness: 0.0, fill: 0.95 },
    });
    screen.castShadow = false;
    // tipkovnica, miš i šalica
    addShape(g, UNIT_BOX, 0x2b3038, { y: 0.86, z: 0.24, sx: 0.64, sy: 0.04, sz: 0.2, opts: darkOpts });
    addShape(g, UNIT_BOX, 0x2b3038, { x: 0.48, y: 0.86, z: 0.26, sx: 0.12, sy: 0.04, sz: 0.16, opts: darkOpts });
    addShape(g, UNIT_BOX, 0xf2b705, { x: -0.6, y: 0.92, z: 0.18, sx: 0.11, sy: 0.16, sz: 0.11, opts: { roughness: 0.5, metalness: 0.1, fill: 0.3 } });
    scene.add(g);
    destructibles.push(g);
    addObstacleFootprint(cx - 1.0, cx + 1.0, cz - 0.74, cz + 0.55, 1.55);
  }

  function buildSlot(cx, cz, color) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    const bodyOpts = { roughness: 0.55, metalness: 0.12, fill: 0.22 };
    const darkOpts = { roughness: 0.6, metalness: 0.12, fill: 0.14 };
    const goldOpts = { roughness: 0.34, metalness: 0.35, fill: 0.3 };
    // baza i ormar
    addShape(g, UNIT_BOX, 0x232833, { y: 0.08, sx: 0.98, sy: 0.16, sz: 0.72, opts: darkOpts });
    addShape(g, UNIT_BOX, color, { y: 0.86, sx: 0.9, sy: 1.48, sz: 0.64, opts: bodyOpts });
    // zlatni ukrasi
    addShape(g, UNIT_BOX, 0xf2b705, { y: 1.64, sx: 0.96, sy: 0.1, sz: 0.7, opts: goldOpts });
    addShape(g, UNIT_BOX, 0xf2b705, { y: 0.2, sx: 1.0, sy: 0.08, sz: 0.74, opts: goldOpts });
    // ekran
    const screen = addShape(g, UNIT_BOX, 0x9be7ff, {
      y: 1.24,
      z: 0.33,
      sx: 0.68,
      sy: 0.46,
      sz: 0.04,
      opts: { roughness: 0.25, metalness: 0.0, fill: 1.0 },
    });
    screen.castShadow = false;
    // gumbi
    addShape(g, UNIT_BOX, 0xf2b705, { x: -0.24, y: 0.9, z: 0.34, sx: 0.14, sy: 0.08, sz: 0.05, opts: goldOpts });
    addShape(g, UNIT_BOX, 0xc8102e, { x: 0, y: 0.9, z: 0.34, sx: 0.14, sy: 0.08, sz: 0.05, opts: goldOpts });
    addShape(g, UNIT_BOX, 0x1e7a46, { x: 0.24, y: 0.9, z: 0.34, sx: 0.14, sy: 0.08, sz: 0.05, opts: goldOpts });
    // ručica
    addShape(g, UNIT_BOX, 0xd8dee8, { x: 0.52, y: 1.02, z: 0, sx: 0.07, sy: 0.36, sz: 0.07, opts: goldOpts });
    addShape(g, UNIT_BOX, 0xc8102e, { x: 0.56, y: 1.22, z: 0, sx: 0.12, sy: 0.12, sz: 0.12, opts: goldOpts });
    // lampica na vrhu
    addShape(g, UNIT_BOX, 0xffe28a, { y: 1.84, sx: 0.24, sy: 0.24, sz: 0.24, opts: { roughness: 0.3, metalness: 0.0, fill: 1.0 } });
    scene.add(g);
    destructibles.push(g);
    addObstacleFootprint(cx - 0.52, cx + 0.52, cz - 0.4, cz + 0.4, 1.98);
  }

  // uredi s računalima po rubovima
  buildDesk(-10.4, -5.7);
  buildDesk(10.4, -5.6);
  buildDesk(-10.4, 5.8);
  buildDesk(10.4, 5.7);
  // red slot aparata straga desno, uz rub
  buildSlot(7.9, -7.4, 0xc8102e);
  buildSlot(9.05, -7.4, 0x2f6fd6);
  buildSlot(10.2, -7.4, 0x6b3fa0);

  // -------------------------------------------------------------------------
  // Dodatni uredski props (isprane, desaturirane boje)
  // -------------------------------------------------------------------------
  const PROP_OPTS = { roughness: 0.85, metalness: 0.02, fill: 0.15 };
  const PROP_DARK = { roughness: 0.65, metalness: 0.08, fill: 0.13 };

  function buildPartition(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    addShape(g, UNIT_BOX, 0x9aa7b8, { y: 0.74, sx: 1.6, sy: 1.4, sz: 0.12, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0x8a9099, { y: 0.04, sx: 1.64, sy: 0.08, sz: 0.22, opts: PROP_DARK });
    addShape(g, UNIT_BOX, 0x8a9099, { y: 1.45, sx: 1.64, sy: 0.06, sz: 0.16, opts: PROP_DARK });
    const notes = [
      [-0.5, 1.08, 0xd9cf9a],
      [-0.22, 0.98, 0x9db4c7],
      [0.25, 1.12, 0xcfa9a8],
      [0.52, 0.94, 0xc9c2a0],
    ];
    for (const [nx, ny, nc] of notes) {
      addShape(g, UNIT_BOX, nc, { x: nx, y: ny, z: 0.07, sx: 0.18, sy: 0.18, sz: 0.015, opts: PROP_OPTS });
    }
    scene.add(g);
    destructibles.push(g);
    addObstacleFootprint(cx - 0.82, cx + 0.82, cz - 0.09, cz + 0.09, 1.5);
  }

  function buildWaterCooler(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    addShape(g, UNIT_BOX, 0xd5d8dc, { y: 0.55, sx: 0.5, sy: 1.0, sz: 0.5, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0x9fb7c9, { y: 1.32, sx: 0.4, sy: 0.52, sz: 0.4, opts: { roughness: 0.35, metalness: 0.0, fill: 0.25 } });
    addShape(g, UNIT_BOX, 0x7f8791, { y: 1.06, sx: 0.14, sy: 0.1, sz: 0.06, z: 0.26, opts: PROP_DARK });
    addShape(g, UNIT_BOX, 0xa4acb8, { y: 0.86, z: 0.26, sx: 0.32, sy: 0.05, sz: 0.04, opts: PROP_DARK });
    scene.add(g);
    destructibles.push(g);
    addObstacleFootprint(cx - 0.32, cx + 0.32, cz - 0.32, cz + 0.32, 1.6);
  }

  function buildCabinet(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    addShape(g, UNIT_BOX, 0x9aa3ad, { y: 0.68, sx: 1.1, sy: 1.36, sz: 0.55, opts: PROP_OPTS });
    for (const dy of [0.28, 0.68, 1.08]) {
      addShape(g, UNIT_BOX, 0xa8b0b9, { y: dy, z: 0.285, sx: 0.95, sy: 0.32, sz: 0.03, opts: PROP_OPTS });
      addShape(g, UNIT_BOX, 0x7c848d, { y: dy + 0.08, z: 0.31, sx: 0.26, sy: 0.05, sz: 0.03, opts: PROP_DARK });
    }
    // papiri na vrhu
    addShape(g, UNIT_BOX, 0xd8d2c4, { x: -0.18, y: 1.4, sx: 0.42, sy: 0.08, sz: 0.34, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0xcfc8b8, { x: 0.22, y: 1.39, sx: 0.36, sy: 0.06, sz: 0.3, opts: PROP_OPTS });
    scene.add(g);
    destructibles.push(g);
    addObstacleFootprint(cx - 0.58, cx + 0.58, cz - 0.32, cz + 0.32, 1.45);
  }

  function buildBookshelf(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    addShape(g, UNIT_BOX, 0xb0a695, { y: 0.75, sx: 0.45, sy: 1.5, sz: 1.8, opts: PROP_OPTS });
    const shelfYs = [0.28, 0.68, 1.08, 1.46];
    const bookColors = [0x9aa7b8, 0xa89bb5, 0xb98f7f, 0x8fa8a6, 0xc2b280, 0x9ba88f, 0xb8a2a2];
    let bc = 0;
    for (const sy of shelfYs) {
      addShape(g, UNIT_BOX, 0x9c927f, { y: sy - 0.14, x: 0.02, sx: 0.42, sy: 0.04, sz: 1.68, opts: PROP_OPTS });
      if (sy > 1.4) continue;
      let bz = -0.72;
      while (bz < 0.68) {
        const w = 0.1 + ((bc * 7) % 5) * 0.02;
        const h = 0.26 + ((bc * 3) % 4) * 0.035;
        addShape(g, UNIT_BOX, bookColors[bc % bookColors.length], {
          x: 0.24,
          y: sy - 0.08 + h / 2,
          z: bz + w / 2,
          sx: 0.16,
          sy: h,
          sz: w,
          opts: PROP_OPTS,
        });
        bz += w + 0.015;
        bc += 1;
      }
    }
    // dodatna kutija na vrhu
    addShape(g, UNIT_BOX, 0xc7b9a2, { y: 1.59, z: 0.3, sx: 0.36, sy: 0.24, sz: 0.5, opts: PROP_OPTS });
    scene.add(g);
    destructibles.push(g);
    addObstacleFootprint(cx - 0.26, cx + 0.26, cz - 0.92, cz + 0.92, 1.72);
  }

  function buildPrinter(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    addShape(g, UNIT_BOX, 0x9aa3ad, { y: 0.35, sx: 0.9, sy: 0.7, sz: 0.8, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0xd5d8dc, { y: 0.86, sx: 0.76, sy: 0.32, sz: 0.6, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0xcfc8b8, { y: 1.04, sx: 0.5, sy: 0.04, sz: 0.4, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0x8a9a8f, { x: 0.28, y: 0.9, z: 0.31, sx: 0.08, sy: 0.06, sz: 0.02, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0xb8a2a2, { x: -0.24, y: 0.9, z: 0.31, sx: 0.12, sy: 0.06, sz: 0.02, opts: PROP_OPTS });
    scene.add(g);
    destructibles.push(g);
    addObstacleFootprint(cx - 0.48, cx + 0.48, cz - 0.43, cz + 0.43, 1.1);
  }

  function buildPlant(cx, cz, scale = 1) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    g.scale.setScalar(scale);
    addShape(g, UNIT_BOX, 0xb08d7c, { y: 0.18, sx: 0.36, sy: 0.36, sz: 0.36, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0x8f7365, { y: 0.37, sx: 0.4, sy: 0.05, sz: 0.4, opts: PROP_OPTS });
    addShape(g, ICO_MD, 0x8fa38e, { y: 0.66, sx: 0.34, sy: 0.42, sz: 0.34, opts: PROP_OPTS });
    addShape(g, ICO_MD, 0x7d948a, { x: 0.16, y: 0.82, z: 0.06, sx: 0.24, sy: 0.34, sz: 0.24, opts: PROP_OPTS });
    addShape(g, ICO_LO, 0x9baa96, { x: -0.15, y: 0.88, z: -0.08, sx: 0.2, sy: 0.3, sz: 0.2, opts: PROP_OPTS });
    scene.add(g);
    destructibles.push(g);
  }

  function buildBoxes(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    addShape(g, UNIT_BOX, 0xc7b9a2, { y: 0.22, sx: 0.62, sy: 0.44, sz: 0.56, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0xd8cfc0, { y: 0.49, x: 0.05, sx: 0.34, sy: 0.04, sz: 0.56, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0xb9a98e, { x: 0.1, y: 0.66, z: 0.05, sx: 0.46, sy: 0.32, sz: 0.44, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0xc2b59f, { x: -0.2, y: 0.98, z: -0.02, sx: 0.34, sy: 0.3, sz: 0.36, opts: PROP_OPTS });
    scene.add(g);
    destructibles.push(g);
  }

  function buildWhiteboard(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    addShape(g, UNIT_BOX, 0x8a9099, { x: -1.1, y: 0.08, z: 0, sx: 0.12, sy: 0.16, sz: 0.6, opts: PROP_DARK });
    addShape(g, UNIT_BOX, 0x8a9099, { x: 1.1, y: 0.08, z: 0, sx: 0.12, sy: 0.16, sz: 0.6, opts: PROP_DARK });
    addShape(g, UNIT_BOX, 0x8a9099, { x: -1.1, y: 0.9, z: 0, sx: 0.09, sy: 1.6, sz: 0.09, opts: PROP_DARK });
    addShape(g, UNIT_BOX, 0x8a9099, { x: 1.1, y: 0.9, z: 0, sx: 0.09, sy: 1.6, sz: 0.09, opts: PROP_DARK });
    addShape(g, UNIT_BOX, 0xd9d9d3, { y: 1.15, sx: 2.2, sy: 1.35, sz: 0.06, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0x9aa3ad, { y: 1.84, sx: 2.3, sy: 0.08, sz: 0.09, opts: PROP_DARK });
    // "crteži" na ploči
    addShape(g, UNIT_BOX, 0x9db4c7, { x: -0.55, y: 1.45, z: 0.035, sx: 0.5, sy: 0.07, sz: 0.01, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0xcfa9a8, { x: -0.45, y: 1.28, z: 0.035, sx: 0.35, sy: 0.06, sz: 0.01, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0xc9c2a0, { x: 0.4, y: 1.2, z: 0.035, sx: 0.6, sy: 0.06, sz: 0.01, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0x9ba88f, { x: 0.5, y: 1.0, z: 0.035, sx: 0.4, sy: 0.06, sz: 0.01, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0xd9cf9a, { x: -0.5, y: 0.95, z: 0.035, sx: 0.28, sy: 0.28, sz: 0.015, opts: PROP_OPTS });
    addShape(g, UNIT_BOX, 0xcfa9a8, { x: -0.18, y: 0.95, z: 0.035, sx: 0.28, sy: 0.28, sz: 0.015, opts: PROP_OPTS });
    scene.add(g);
    destructibles.push(g);
    addCollider(cx - 1.2, cx + 1.2, cz - 0.2, cz + 0.2, 1.9, true);
    OBSTACLES.push({ minX: cx - 1.2, maxX: cx + 1.2, minZ: cz - 0.2, maxZ: cz + 0.2 });
  }

  // raspored propsa — statične stvari su gurnute na rubove
  buildWaterCooler(-11.5, 0.2);
  buildCabinet(-11.2, -3.6);
  buildCabinet(11.2, 1.8);
  buildBookshelf(-11.3, 2.85);
  buildPrinter(11.2, -2.2);
  buildPartition(-10.7, 0.9);
  buildPartition(10.7, 0.9);
  buildWhiteboard(0, -9.3);

  const plantSpots = [
    [-12.3, -5.6, 1.15],
    [12.3, -4.8, 1.1],
    [-12.3, 4.6, 1],
    [12.4, 4.4, 1.05],
    [-12.1, -6.9, 1.05],
    [12.1, -6.9, 1.05],
    [12.4, 6.5, 1.1],
    [-12.3, 6.4, 1],
  ];
  for (const [px, pz, sc] of plantSpots) buildPlant(px, pz, sc);

  buildBoxes(-12.4, -2.0);
  buildBoxes(12.3, 0.0);
  buildBoxes(9.9, 7.2);

  // =========================================================================
  // 2c. POKRETNE PREPREKE — kolica koja se voze kroz ured
  // =========================================================================
  const movers = [];

  function buildItCart(g) {
    const dark = { roughness: 0.6, metalness: 0.1, fill: 0.14 };
    const steel = { roughness: 0.55, metalness: 0.15, fill: 0.16 };
    for (const wx of [-0.46, 0.46]) {
      for (const wz of [-0.24, 0.24]) {
        addShape(g, UNIT_BOX, 0x5e646d, { x: wx, y: 0.09, z: wz, sx: 0.16, sy: 0.16, sz: 0.16, opts: dark });
      }
    }
    addShape(g, UNIT_BOX, 0x9aa3ad, { y: 0.25, sx: 1.15, sy: 0.14, sz: 0.68, opts: steel });
    addShape(g, UNIT_BOX, 0x8a9099, { x: -0.55, y: 0.62, z: -0.28, sx: 0.06, sy: 0.75, sz: 0.06, opts: steel });
    addShape(g, UNIT_BOX, 0x8a9099, { x: -0.55, y: 0.62, z: 0.28, sx: 0.06, sy: 0.75, sz: 0.06, opts: steel });
    addShape(g, UNIT_BOX, 0x8a9099, { x: -0.55, y: 1.0, sx: 0.06, sy: 0.06, sz: 0.62, opts: steel });
    addShape(g, UNIT_BOX, 0x1b2028, { x: -0.12, y: 0.6, z: -0.02, sx: 0.62, sy: 0.44, sz: 0.08, opts: dark });
    addShape(g, UNIT_BOX, 0x9fb7c9, { x: -0.12, y: 0.6, z: 0.03, sx: 0.52, sy: 0.34, sz: 0.02, opts: { roughness: 0.4, metalness: 0, fill: 0.6 } });
    addShape(g, UNIT_BOX, 0xd5d8dc, { x: 0.34, y: 0.55, z: 0.02, sx: 0.34, sy: 0.46, sz: 0.42, opts: steel });
    addShape(g, UNIT_BOX, 0x8fa8a6, { x: 0.34, y: 0.68, z: 0.235, sx: 0.06, sy: 0.05, sz: 0.02, opts: steel });
    addShape(g, UNIT_BOX, 0xcfa9a8, { x: 0.34, y: 0.58, z: 0.235, sx: 0.06, sy: 0.05, sz: 0.02, opts: steel });
    addShape(g, UNIT_BOX, 0xc7b9a2, { x: -0.1, y: 0.36, z: 0.25, sx: 0.5, sy: 0.1, sz: 0.16, opts: steel });
  }

  function buildCleaningCart(g) {
    const dark = { roughness: 0.6, metalness: 0.1, fill: 0.14 };
    const steel = { roughness: 0.55, metalness: 0.15, fill: 0.16 };
    for (const wx of [-0.36, 0.36]) {
      for (const wz of [-0.2, 0.2]) {
        addShape(g, UNIT_BOX, 0x5e646d, { x: wx, y: 0.07, z: wz, sx: 0.14, sy: 0.14, sz: 0.14, opts: dark });
      }
    }
    addShape(g, UNIT_BOX, 0xd9cf9a, { y: 0.22, sx: 0.92, sy: 0.14, sz: 0.58, opts: steel });
    addShape(g, UNIT_BOX, 0x9aa7b8, { x: 0.2, y: 0.5, sx: 0.42, sy: 0.42, sz: 0.4, opts: steel });
    addShape(g, UNIT_BOX, 0xa8b0b9, { x: -0.2, y: 0.42, sx: 0.3, sy: 0.26, sz: 0.28, opts: steel });
    addShape(g, UNIT_BOX, 0x8a9099, { x: -0.4, y: 0.7, sx: 0.06, sy: 0.95, sz: 0.06, opts: steel });
    addShape(g, UNIT_BOX, 0x8a9099, { x: -0.4, y: 1.18, sx: 0.06, sy: 0.06, sz: 0.46, opts: steel });
    addShape(g, UNIT_BOX, 0x9ba88f, { x: 0.18, y: 0.83, z: 0.12, sx: 0.26, sy: 0.2, sz: 0.04, rz: 0.14, opts: steel });
    addShape(g, UNIT_BOX, 0xe6d890, { x: 0.14, y: 0.96, z: -0.14, sx: 0.3, sy: 0.3, sz: 0.04, opts: steel });
    addShape(g, UNIT_BOX, 0x6f747c, { x: 0.14, y: 0.96, z: -0.12, sx: 0.08, sy: 0.06, sz: 0.02, opts: dark });
  }

  function buildMailCart(g) {
    const dark = { roughness: 0.6, metalness: 0.1, fill: 0.14 };
    const steel = { roughness: 0.55, metalness: 0.15, fill: 0.16 };
    for (const wx of [-0.38, 0.38]) {
      for (const wz of [-0.22, 0.22]) {
        addShape(g, UNIT_BOX, 0x5e646d, { x: wx, y: 0.08, z: wz, sx: 0.15, sy: 0.15, sz: 0.15, opts: dark });
      }
    }
    addShape(g, UNIT_BOX, 0x9aa3ad, { y: 0.24, sx: 0.95, sy: 0.14, sz: 0.62, opts: steel });
    addShape(g, UNIT_BOX, 0x8a9099, { x: 0.5, y: 0.62, sx: 0.06, sy: 0.72, sz: 0.52, opts: steel });
    addShape(g, UNIT_BOX, 0xc7b9a2, { x: -0.08, y: 0.5, sx: 0.62, sy: 0.38, sz: 0.46, opts: steel });
    addShape(g, UNIT_BOX, 0xd8cfc0, { x: 0.03, y: 0.82, sx: 0.44, sy: 0.3, sz: 0.4, opts: steel });
    addShape(g, UNIT_BOX, 0xb9a98e, { x: -0.03, y: 1.08, sx: 0.3, sy: 0.24, sz: 0.32, opts: steel });
    addShape(g, UNIT_BOX, 0x9aa7b8, { x: -0.08, y: 0.7, z: 0.235, sx: 0.4, sy: 0.06, sz: 0.02, opts: steel });
  }

  function addMover(build, { z, halfW, halfD, maxY, amp, speed, phase }) {
    const group = new THREE.Group();
    build(group);
    scene.add(group);
    destructibles.push(group);
    const collider = addCollider(-halfW, halfW, z - halfD, z + halfD, maxY, true);
    const obstacle = { minX: -halfW, maxX: halfW, minZ: z - halfD, maxZ: z + halfD };
    OBSTACLES.push(obstacle);
    movers.push({ group, collider, obstacle, z, halfW, halfD, amp, speed, phase });
  }

  addMover(buildItCart, { z: -2.9, halfW: 0.62, halfD: 0.4, maxY: 1.2, amp: 6.2, speed: 0.55, phase: 0 });
  addMover(buildCleaningCart, { z: -5.2, halfW: 0.53, halfD: 0.37, maxY: 1.38, amp: 5.4, speed: 0.72, phase: Math.PI });
  addMover(buildMailCart, { z: 4.7, halfW: 0.55, halfD: 0.38, maxY: 1.3, amp: 5.6, speed: 0.62, phase: 1.2 });

  function updateMovers(time) {
    for (const m of movers) {
      const x = Math.sin(time * m.speed + m.phase) * m.amp;
      m.group.position.set(x, 0, m.z);
      m.group.rotation.z = Math.sin(time * m.speed * 4 + m.phase) * 0.012;
      m.collider.minX = x - m.halfW;
      m.collider.maxX = x + m.halfW;
      m.collider.minZ = m.z - m.halfD;
      m.collider.maxZ = m.z + m.halfD;
      m.obstacle.minX = m.collider.minX;
      m.obstacle.maxX = m.collider.maxX;
      m.obstacle.minZ = m.collider.minZ;
      m.obstacle.maxZ = m.collider.maxZ;
    }
  }
  updateMovers(0);

  function pointInObstacle(x, z) {
    for (const o of OBSTACLES) {
      if (x >= o.minX && x <= o.maxX && z >= o.minZ && z <= o.maxZ) return true;
    }
    return false;
  }

  // =========================================================================
  // 3. PADANJE SNIJEGA (ambijent)
  // =========================================================================
  const reduceMotion =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;
  const snowCount = reduceMotion ? 44 : 104;
  const snowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    toneMapped: false,
  });
  const snowMesh = new THREE.InstancedMesh(OCTA, snowMaterial, snowCount);
  snowMesh.frustumCulled = false;
  snowMesh.renderOrder = 4;
  snowMesh.name = 'snowfall';
  scene.add(snowMesh);

  const flakes = [];
  for (let i = 0; i < snowCount; i += 1) {
    flakes.push({
      x: -17 + rand() * 34,
      y: rand() * 9,
      z: -15 + rand() * 30,
      size: 0.032 + rand() * 0.042,
      speed: (reduceMotion ? 0.32 : 0.62) + rand() * (reduceMotion ? 0.2 : 0.52),
      sway: 0.14 + rand() * 0.34,
      phase: rand() * Math.PI * 2,
      spin: 0.6 + rand() * 1.8,
    });
  }

  // =========================================================================
  // 4. POKLONI — povremeno se spawnaju na podu (plavi = user story, crveni = bug)
  // =========================================================================
  const GIFT_COLORS = [0x4fa3e0, 0xc8102e]; // plava (user story), crvena (bug)
  const RIBBON = 0xf2b705;
  const DELIVERERS = [
    {
      name: 'Nikola M.',
      types: ['bug'],
      lines: ['ko je na ovome', 'daj vidi ovo', 'dodi pls', 'ajmo na kavu'],
    },
    {
      name: 'Valentin S.',
      types: ['bug', 'us'],
      lines: ['ovo moramo za diskusiju', 'fe', 'break krs lom', 'ovo je radilo prije', 'final changes', 'daj ajmo jos ovo samo'],
    },
    {
      name: 'Kruno Z.',
      types: ['bug'],
      lines: ['Pozdrav, imati ću pitanje u vezi ovoga', 'Hej, pozdrav pitanje jedno', 'Jutro, Irena me je zamolila'],
    },
    {
      name: 'Irena R.',
      types: ['us'],
      lines: ['heeeeeeej kako siiiiii', 'u velikoj smo', 'ej jel kreksy mozda na ovome?', 'ej, pitaju estonci koje je stanje'],
    },
    {
      name: 'Macak Mjau',
      types: ['bug'],
      lines: ['donio sam puslice', 'ujutro sam spavao u autu', 'mazio sam se s mackom', 'ovaj backend problem bi ja da rijesite na frontendu'],
    },
    {
      name: 'Igor F.',
      types: ['bug', 'us'],
      lines: ['ulozio sam u cryptovalute', 'radim lutriju s bosancima', 'nest mi ne valja s cash registerom', 'ma ide to do 10', 'znas kakvu cetkicu za zube radim'],
    },
  ];
  const BOSSES = {
    dean: {
      name: 'Dean B.',
      kind: 'dean',
      lines: [
        'ocemo prioretizirati ovaj feature?',
        'jel bi mogli pozatvarati ovo?',
        'jel mozemo pls samo kratko proc nest?',
      ],
    },
    ljiljana: {
      name: 'Ljiljana',
      kind: 'ljiljana',
      lines: ['team building u vodicama', 'bozicni domjenak u wespa', 'izvlacenje pobjednika, bacurin + 500'],
    },
    bagaric: {
      name: 'Bagaric',
      kind: 'bagaric',
      lines: ['sta ste sjebali?', 'jel spremno za prod?'],
    },
  };
  const bossLineBags = new Map();
  let bossBag = [];
  let bossTimer = 10;
  let partyRemaining = 0;
  let bossListener = null;
  let partyListener = null;
  let expireListener = null;

  function nextBoss() {
    if (bossBag.length === 0) bossBag = shuffled(Object.values(BOSSES));
    return bossBag.pop();
  }
  function nextBossLine(boss) {
    let bag = bossLineBags.get(boss);
    if (!bag || bag.length === 0) {
      bag = shuffled(boss.lines);
      bossLineBags.set(boss, bag);
    }
    return bag.pop();
  }

  let spawnListener = null;
  let pickupListener = null;

  // Nasumični redoslijed bez ponavljanja: izmiješani "bag" pa redom.
  function shuffled(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  const lineBags = new Map();
  let personBag = [];
  function nextPerson() {
    if (personBag.length === 0) personBag = shuffled(DELIVERERS);
    return personBag.pop();
  }
  function nextLine(person) {
    let bag = lineBags.get(person);
    if (!bag || bag.length === 0) {
      bag = shuffled(person.lines);
      lineBags.set(person, bag);
    }
    return bag.pop();
  }
  const GIFT_INTERVAL = 2.5;
  const GIFT_MAX = 8;
  const GIFT_TTL = 15;
  // Zona "kolica" (saonice): poklon koji tu sleti se isporučuje.
  const CART = { minX: -3.2, maxX: 3.2, minZ: -2.3, maxZ: 1.4 };
  let deliverListener = null;
  const GIFT_HALF = 0.3;
  const gifts = [];
  const carried = [];
  const MAX_CARRIED = 3;
  const PICKUP_RADIUS = 0.95;
  const CARRY_SCALE = 0.8;
  let giftTimer = 0.6;

  function giftSpotFree(x, z) {
    // Ne na saonicama.
    if (x > -3.4 && x < 3.4 && z > -2.3 && z < 1.6) return false;
    // Ne na preprekama (s malom marginom).
    for (const o of OBSTACLES) {
      if (x > o.minX - 0.55 && x < o.maxX + 0.55 && z > o.minZ - 0.55 && z < o.maxZ + 0.55) return false;
    }
    for (const g of gifts) {
      const gx = g.group.position.x;
      const gz = g.group.position.z;
      if ((gx - x) ** 2 + (gz - z) ** 2 < 1.4 * 1.4) return false;
    }
    return true;
  }

  function attachTimerBar(g) {
    const bg = new THREE.Sprite(
      new THREE.SpriteMaterial({ color: 0x081226, transparent: true, opacity: 0.88, depthTest: false, depthWrite: false }),
    );
    bg.scale.set(0.68, 0.12, 1);
    bg.renderOrder = 30;
    const fill = new THREE.Sprite(
      new THREE.SpriteMaterial({ color: 0x4fe07a, transparent: true, depthTest: false, depthWrite: false }),
    );
    fill.scale.set(0.6, 0.07, 1);
    fill.center.set(0, 0.5);
    fill.position.x = -0.3;
    fill.renderOrder = 31;
    const bar = new THREE.Group();
    bar.add(bg, fill);
    bar.position.set(g.x, 0.05, g.z + 0.38);
    scene.add(bar);
    g.bar = bar;
    g.barBg = bg;
    g.barFill = fill;
  }

  function disposeTimerBar(g) {
    if (!g.bar) return;
    scene.remove(g.bar);
    g.barBg.material.dispose();
    g.barFill.material.dispose();
    g.bar = null;
    g.barBg = null;
    g.barFill = null;
  }

  function updateTimerBar(g) {
    if (!g.bar) return;
    const ratio = Math.max(0, Math.min(1, g.ttl / GIFT_TTL));
    g.bar.position.set(g.group.position.x, 0.05, g.group.position.z + 0.38);
    g.bar.visible = !g.flying && !g.delivered && !g.expired;
    g.barFill.scale.x = Math.max(0.001, 0.6 * ratio);
    g.barFill.material.color.setHex(ratio > 0.5 ? 0x4fe07a : ratio > 0.25 ? 0xf2b705 : 0xff3b4e);
  }

  function spawnGift({ forcedType = null, notify = true, allowCrowded = false } = {}) {
    let x = 0;
    let z = 0;
    let found = false;
    for (let i = 0; i < 32; i += 1) {
      x = (rand() * 2 - 1) * 11;
      z = (rand() * 2 - 1) * 7.6;
      if (giftSpotFree(x, z)) {
        found = true;
        break;
      }
    }
    if (!found) {
      if (!allowCrowded) return false;
      x = (rand() * 2 - 1) * 11;
      z = (rand() * 2 - 1) * 7.6;
    }

    // Dostavljač i njegova poruka (Teams notifikacija).
    let type = forcedType;
    if (!type) {
      const person = nextPerson();
      type = person.types[Math.floor(rand() * person.types.length)];
      if (notify) {
        const line = nextLine(person);
        if (spawnListener) spawnListener({ name: person.name, text: line, type });
      }
    }
    const color = GIFT_COLORS[type === 'us' ? 0 : 1];
    const gift = new THREE.Group();
    const opts = { roughness: 0.6, metalness: 0.05, fill: 0.3 };
    const box = addShape(gift, UNIT_BOX, color, { y: GIFT_HALF, sx: GIFT_HALF * 2, sy: GIFT_HALF * 2, sz: GIFT_HALF * 2, opts });
    box.castShadow = true;
    // vrpca preko kutije
    addShape(gift, UNIT_BOX, RIBBON, { y: GIFT_HALF, sx: 0.1, sy: GIFT_HALF * 2 + 0.02, sz: GIFT_HALF * 2 + 0.02, opts: SHINE_OPTS });
    addShape(gift, UNIT_BOX, RIBBON, { y: GIFT_HALF, sx: GIFT_HALF * 2 + 0.02, sy: GIFT_HALF * 2 + 0.02, sz: 0.1, opts: SHINE_OPTS });
    // mašna na vrhu
    const bowY = GIFT_HALF * 2 + 0.08;
    addShape(gift, ICO_LO, RIBBON, { x: -0.12, y: bowY, z: 0, sx: 0.14, sy: 0.1, sz: 0.09, opts: SHINE_OPTS });
    addShape(gift, ICO_LO, RIBBON, { x: 0.12, y: bowY, z: 0, sx: 0.14, sy: 0.1, sz: 0.09, opts: SHINE_OPTS });

    gift.position.set(x, 0, z);
    gift.rotation.y = rand() * Math.PI * 2;
    gift.scale.setScalar(0.001);
    scene.add(gift);
    const record = {
      group: gift,
      x,
      z,
      baseY: 0,
      phase: rand() * Math.PI * 2,
      spin: 0.45 + rand() * 0.35,
      born: 0,
      ttl: GIFT_TTL,
      bar: null,
      barBg: null,
      barFill: null,
    };
    gifts.push(record);
    attachTimerBar(record);
    return true;
  }

  // Svi taskovi nestaju (Ljiljana) — pod, u letu i nošeni.
  function clearAllTasks() {
    for (const g of gifts) {
      scene.remove(g.group);
      disposeTimerBar(g);
    }
    gifts.length = 0;
    for (const g of carried) scene.remove(g.group);
    carried.length = 0;
    pendingThrow = null;
  }

  function startPartyMode() {
    // Party mode je samo vizualni/zvučni bonus — pokloni na terenu ostaju.
    partyRemaining = 5;
    if (partyListener) partyListener();
  }

  function triggerBoss() {
    const boss = nextBoss();
    const line = nextBossLine(boss);
    if (bossListener) bossListener({ name: boss.name, text: line, kind: boss.kind });
    if (boss.kind === 'dean') {
      for (let i = 0; i < 10; i += 1) spawnGift({ forcedType: 'us', notify: false, allowCrowded: true });
    } else if (boss.kind === 'ljiljana') {
      startPartyMode();
    }
  }

  const SNOW_HEIGHT = 9.2;

  function update(dt, time, hero) {
    updateMovers(time);
    updateEndSequence(dt);
    if (partyRemaining > 0) partyRemaining = Math.max(0, partyRemaining - dt);

    // Boss eventi (Dean B., Ljiljana, Bagaric).
    bossTimer -= dt;
    if (bossTimer <= 0) {
      triggerBoss();
      bossTimer = 18 + rand() * 8;
    }

    // Ispucaj preostale poklone iz reda jedan za drugim.
    if (pendingThrow) {
      pendingThrow.timer -= dt;
      while (pendingThrow && pendingThrow.timer <= 0 && pendingThrow.remaining > 0 && carried.length > 0) {
        throwGift(pendingThrow.hero, pendingThrow.dx, pendingThrow.dz, pendingThrow.power, pendingThrow.batchSize);
        pendingThrow.remaining -= 1;
        pendingThrow.timer += THROW_STAGGER;
        if (pendingThrow.remaining <= 0) pendingThrow = null;
      }
      if (pendingThrow && carried.length === 0) pendingThrow = null;
    }

    // Animacija iskačućih brojki.
    for (let i = popups.length - 1; i >= 0; i -= 1) {
      const p = popups[i];
      p.t += dt;
      const progress = p.t / 1.25;
      if (progress >= 1) {
        scene.remove(p.sprite);
        p.texture.dispose();
        p.material.dispose();
        popups.splice(i, 1);
        continue;
      }
      const smooth = 1 - (1 - progress) * (1 - progress);
      p.sprite.position.y = 2.05 + smooth * 1.9;
      p.sprite.position.x = p.x0 + p.drift * smooth;
      const popIn = Math.min(1, p.t / 0.12);
      const scale = 0.35 + 0.65 * (1 - (1 - popIn) * (1 - popIn));
      p.sprite.scale.set(5.0 * scale, 0.98 * scale, 1);
      p.material.opacity = progress < 0.65 ? 1 : 1 - (progress - 0.65) / 0.35;
    }

    // Poskočivanje saonica kad poklon upadne u njih.
    if (sleighBounceT >= 0) {
      sleighBounceT += dt;
      const decay = Math.exp(-sleighBounceT * 5.5);
      if (decay < 0.01) {
        sleighBounceT = -1;
        sleigh.position.y = SLEIGH_BASE_Y;
        sleigh.rotation.z = 0;
        sleigh.rotation.x = 0;
      } else {
        const wave = Math.sin(sleighBounceT * 11);
        sleigh.position.y = SLEIGH_BASE_Y + Math.abs(wave) * 0.62 * decay;
        sleigh.rotation.z = wave * 0.095 * decay;
        sleigh.rotation.x = Math.cos(sleighBounceT * 11) * 0.045 * decay;
      }
    }

    // Glow saonica prema cilju previewa.
    const glowTarget = sleighGlowTarget ? 1 : 0;
    if (Math.abs(glowTarget - sleighGlow) > 0.001) {
      sleighGlow += (glowTarget - sleighGlow) * (1 - Math.exp(-dt * 14));
      applySleighGlow();
    }

    // Spawnanje i animacija poklona.
    giftTimer -= dt;
    if (giftTimer <= 0) {
      if (gifts.length < GIFT_MAX) spawnGift();
      giftTimer = GIFT_INTERVAL;
    }
    for (let i = 0; i < gifts.length; i += 1) {
      const g = gifts[i];
      if (g.flying) {
        // Bacanje: balistika s gravitacijom.
        if (g.bar) g.bar.visible = false;
        g.vy -= 20 * dt;
        const p = g.group.position;
        const prevX = p.x;
        const prevZ = p.z;
        p.x += g.vx * dt;
        p.y += g.vy * dt;
        p.z += g.vz * dt;
        // Poklon se zaustavlja na prepreci (ne može se baciti preko nje).
        if (pointInObstacle(p.x, p.z)) {
          p.x = prevX;
          p.z = prevZ;
          g.vx = 0;
          g.vz = 0;
        }
        g.group.rotation.x += dt * 5;
        g.group.rotation.z += dt * 3;
        if (p.y <= 0 && g.vy < 0) {
          p.y = 0;
          g.flying = false;
          if (p.x > CART.minX && p.x < CART.maxX && p.z > CART.minZ && p.z < CART.maxZ) {
            g.delivered = true;
          } else {
            g.x = p.x;
            g.z = p.z;
            g.baseY = 0;
            g.born = 1;
            g.group.scale.setScalar(1);
            g.group.rotation.set(0, g.group.rotation.y, 0);
          }
        }
        continue;
      }
      g.born = Math.min(1, g.born + dt * 3);
      const pop = 1 - (1 - g.born) ** 3;
      g.group.scale.setScalar(Math.max(0.001, pop));
      // Skakutanje na mjestu (apsolutni sinus = odskok od poda).
      const hop = Math.abs(Math.sin(time * 2.7 + g.phase)) * 0.16;
      g.group.position.y = g.baseY + hop;
      g.group.rotation.y += dt * g.spin;
      g.group.rotation.z = Math.sin(time * 2.7 + g.phase) * 0.06;

      // Timer ispod poklona: 15 s pa nestaje.
      g.ttl -= dt;
      if (g.ttl <= 0) g.expired = true;
      updateTimerBar(g);
    }

    // Isporuka/istek: ukloni istekle poklone.
    for (let i = gifts.length - 1; i >= 0; i -= 1) {
      if (!gifts[i].expired) continue;
      const g = gifts.splice(i, 1)[0];
      scene.remove(g.group);
      disposeTimerBar(g);
      if (expireListener) expireListener();
    }

    // Isporučeni pokloni (sletjeli blizu kolica) nestaju uz notifikaciju.
    for (let i = gifts.length - 1; i >= 0; i -= 1) {
      if (!gifts[i].delivered) continue;
      const g = gifts.splice(i, 1)[0];
      scene.remove(g.group);
      disposeTimerBar(g);
      sleighBounceT = 0;
      spawnScorePopup(g.type);
      if (deliverListener) deliverListener(g);
    }

    // Automatsko podizanje poklona kad je hero blizu (najviše 3).
    if (hero) {
      for (let i = gifts.length - 1; i >= 0 && carried.length < MAX_CARRIED; i -= 1) {
        const g = gifts[i];
        if (g.flying || g.born < 0.5) continue;
        const dx = hero.position.x - g.x;
        const dz = hero.position.z - g.z;
        if (dx * dx + dz * dz > PICKUP_RADIUS * PICKUP_RADIUS) continue;
        gifts.splice(i, 1);
        disposeTimerBar(g);
        if (pickupListener) pickupListener();
        g.carryIndex = carried.length;
        g.group.scale.setScalar(CARRY_SCALE);
        carried.push(g);
      }

      // Nošeni pokloni stoje složeni ispred heroja i prate ga.
      const ca = Math.cos(hero.angle);
      const sa = Math.sin(hero.angle);
      for (let i = 0; i < carried.length; i += 1) {
        const g = carried[i];
        const localZ = 0.86;
        const tx = hero.position.x + sa * localZ;
        const tz = hero.position.z + ca * localZ;
        // Slaganje jedan na drugi: visina kutije je GIFT_HALF*2 * CARRY_SCALE.
        // Poskakivanje: jače u hodu, blago u mjestu.
        const speed = Math.hypot(hero.velocity.x, hero.velocity.z);
        const walk = Math.min(1, speed / 5.7);
        const hop = (0.025 + walk * 0.07) * Math.abs(Math.sin(time * (5 + walk * 4) + i * 0.9));
        const ty = 0.54 + i * (GIFT_HALF * 2 * CARRY_SCALE) + hop;
        const k = 1 - Math.exp(-dt * 20);
        g.group.position.x += (tx - g.group.position.x) * k;
        g.group.position.z += (tz - g.group.position.z) * k;
        g.group.position.y += (ty - g.group.position.y) * k;
        g.group.rotation.set(-0.12, hero.angle, Math.sin(time * 2.6 + i * 0.7) * 0.03);
      }
    }

    for (let i = 0; i < snowCount; i += 1) {
      const f = flakes[i];
      const fall = (f.y - time * f.speed) % SNOW_HEIGHT;
      const y = (fall < 0 ? fall + SNOW_HEIGHT : fall) + 0.12;
      const x = f.x + Math.sin(time * 0.55 + f.phase) * f.sway;
      const z = f.z + Math.cos(time * 0.42 + f.phase * 1.3) * f.sway * 0.7;
      _dummy.position.set(x, y, z);
      _dummy.rotation.set(time * f.spin + f.phase, time * f.spin * 0.7, f.phase);
      _dummy.scale.setScalar(f.size);
      _dummy.updateMatrix();
      snowMesh.setMatrixAt(i, _dummy.matrix);
    }
    snowMesh.instanceMatrix.needsUpdate = true;
  }

  // =========================================================================
  // PREVIEW PUTANJE BACANJA
  // =========================================================================
  const PREVIEW_DOTS = 22;
  const previewMat = new THREE.MeshBasicMaterial({
    color: 0xffe28a,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const previewDots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), previewMat, PREVIEW_DOTS);
  previewDots.frustumCulled = false;
  previewDots.visible = false;
  previewDots.renderOrder = 5;
  scene.add(previewDots);

  const previewRing = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.32, 28),
    new THREE.MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
  );
  previewRing.rotation.x = -Math.PI / 2;
  previewRing.visible = false;
  previewRing.renderOrder = 5;
  scene.add(previewRing);

  /** Prikaži predviđeni luk i točku sletanja za trenutnu snagu. */
  function previewThrow(hero, dx, dz, power) {
    if (carried.length === 0) {
      hideThrowPreview();
      return;
    }
    const len = Math.hypot(dx, dz) || 1;
    const nx = dx / len;
    const nz = dz / len;
    const speed = 5 + 11 * power;
    const vx = nx * speed;
    const vz = nz * speed;
    const vy = 4 + 4 * power;
    const gravity = 20;
    const start = carried[carried.length - 1].group.position;
    const sx = start.x;
    const sy = Math.max(0.6, start.y + 0.12);
    const sz = start.z;
    let tLand = (vy + Math.sqrt(vy * vy + 2 * gravity * sy)) / gravity;

    // Ako putanja udari u prepreku, luk se zaustavlja tamo.
    for (let i = 1; i <= 120; i += 1) {
      const t = (i / 120) * tLand;
      const px = sx + vx * t;
      const pz = sz + vz * t;
      if (pointInObstacle(px, pz)) {
        tLand = t;
        break;
      }
    }

    for (let i = 0; i < PREVIEW_DOTS; i += 1) {
      const t = ((i + 1) / PREVIEW_DOTS) * tLand;
      const px = sx + vx * t;
      const py = Math.max(0.06, sy + vy * t - 0.5 * gravity * t * t);
      const pz = sz + vz * t;
      const s = 0.75 + 0.55 * (i / PREVIEW_DOTS);
      _dummy.position.set(px, py, pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      previewDots.setMatrixAt(i, _dummy.matrix);
    }
    previewDots.instanceMatrix.needsUpdate = true;
    previewDots.visible = true;

    const landX = sx + vx * tLand;
    const landZ = sz + vz * tLand;
    previewRing.position.set(landX, 0.04, landZ);
    previewRing.visible = true;
    sleighGlowTarget = landX > CART.minX && landX < CART.maxX && landZ > CART.minZ && landZ < CART.maxZ;
  }

  function hideThrowPreview() {
    previewDots.visible = false;
    previewRing.visible = false;
    sleighGlowTarget = false;
  }

  /** Baci zadnji nošeni poklon u smjeru (dx, dz), snaga 0..1. */
  function throwGift(hero, dx, dz, power, batchSize = 1) {
    if (carried.length === 0) return false;
    const g = carried.pop();
    g.batchSize = batchSize;
    const len = Math.hypot(dx, dz) || 1;
    const nx = dx / len;
    const nz = dz / len;
    const speed = 5 + 11 * power;
    g.flying = true;
    g.vx = nx * speed;
    g.vz = nz * speed;
    g.vy = 4 + 4 * power;
    g.born = 1;
    g.group.scale.setScalar(1);
    g.group.rotation.set(0, Math.atan2(nx, nz), 0);
    gifts.push(g);
    return true;
  }

  // Red čekanja: svi nošeni pokloni izlijeću jedan za drugim.
  let pendingThrow = null;
  const THROW_STAGGER = 0.13;

  function throwAll(hero, dx, dz, power) {
    if (carried.length === 0) return false;
    const total = carried.length;
    throwGift(hero, dx, dz, power, total);
    if (total > 1) {
      pendingThrow = { hero, dx, dz, power, batchSize: total, remaining: total - 1, timer: THROW_STAGGER };
    }
    return true;
  }

  // =========================================================================
  // KRAJ IGRE — saonice izlijeću i ruše ured
  // =========================================================================
  const DEBRIS_COLORS = [0xa4acb8, 0x9aa3ad, 0xd5d8dc, 0xc7b9a2, 0xd9cf9a, 0x9fb7c9, 0xb08d7c, 0x9ba88f, 0xcfa9a8, 0xd8d2c4];
  const debris = [];
  const brokenProps = new Set();
  let endSeq = false;
  let endT = 0;

  function spawnDebris(cx, cz, count, palette = DEBRIS_COLORS) {
    for (let i = 0; i < count; i += 1) {
      const color = palette[Math.floor(rand() * palette.length)];
      const size = 0.14 + rand() * 0.24;
      const mesh = addShape(scene, UNIT_BOX, color, {
        x: cx + (rand() - 0.5) * 1.1,
        y: 0.22 + rand() * 0.9,
        z: cz + (rand() - 0.5) * 0.8,
        sx: size,
        sy: size * (0.55 + rand() * 0.9),
        sz: size,
        opts: PROP_OPTS,
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      debris.push({
        mesh,
        vx: (rand() - 0.5) * 8,
        vy: 3 + rand() * 7,
        vz: (rand() - 0.5) * 8,
        rx: (rand() - 0.5) * 12,
        ry: (rand() - 0.5) * 12,
        rz: (rand() - 0.5) * 12,
        life: 0,
      });
    }
  }

  function startEndSequence() {
    if (endSeq) return;
    endSeq = true;
    endT = 0;
    pendingThrow = null;
    hideThrowPreview();
  }

  // 5 poklona u 10 s — svi pokloni eksplodiraju u konfete.
  const BURST_COLORS = [0x4fa3e0, 0xc8102e, 0xf2b705, 0xffe28a, 0xffffff];
  function explodeAllGifts() {
    for (const g of gifts) {
      const p = g.group.position;
      spawnDebris(p.x, p.z, 12, BURST_COLORS);
      scene.remove(g.group);
      disposeTimerBar(g);
    }
    gifts.length = 0;
    for (const g of carried) {
      const p = g.group.position;
      spawnDebris(p.x, p.z, 10, BURST_COLORS);
      scene.remove(g.group);
    }
    carried.length = 0;
    pendingThrow = null;
    hideThrowPreview();
  }

  function updateEndSequence(dt) {
    if (!endSeq) return;
    endT += dt;
    const t = endT;
    if (t < 0.22) {
      // priprema: saonice se spuste i zatresu
      const k = t / 0.22;
      sleigh.position.y = SLEIGH_BASE_Y - Math.sin(k * Math.PI) * 0.14;
      sleigh.rotation.z = Math.sin(k * Math.PI * 5) * 0.09;
      sleigh.rotation.x = 0;
      sleigh.rotation.y = 0.05;
    } else {
      const u = t - 0.22;
      sleigh.position.x = 2.2 * u + 10 * u * u;
      sleigh.position.z = -0.35 + 2.6 * u + 2.4 * u * u;
      sleigh.position.y = SLEIGH_BASE_Y + 6.8 * u + 9.5 * u * u;
      sleigh.rotation.z = -0.5 * u;
      sleigh.rotation.x = 0.22 * u;
      sleigh.rotation.y = 0.05 + u * u * 3.2;

      // udarni val ruši sve prepreke oko saonica
      const shockR = u * 16;
      for (const prop of destructibles) {
        if (brokenProps.has(prop)) continue;
        const px = prop.position.x;
        const pz = prop.position.z;
        if (Math.hypot(px, pz + 0.35) <= shockR) {
          brokenProps.add(prop);
          prop.visible = false;
          spawnDebris(px, pz, 13);
        }
      }
    }

    // leteći dijelovi namještaja
    for (let i = debris.length - 1; i >= 0; i -= 1) {
      const d = debris[i];
      d.life += dt;
      d.vy -= 18 * dt;
      const m = d.mesh;
      m.position.x += d.vx * dt;
      m.position.y += d.vy * dt;
      m.position.z += d.vz * dt;
      m.rotation.x += d.rx * dt;
      m.rotation.y += d.ry * dt;
      m.rotation.z += d.rz * dt;
      if (m.position.y < 0.09) {
        m.position.y = 0.09;
        d.vy = -d.vy * 0.32;
        d.vx *= 0.68;
        d.vz *= 0.68;
        d.rx *= 0.5;
        d.ry *= 0.5;
        d.rz *= 0.5;
        if (Math.abs(d.vy) < 0.6) d.vy = 0;
      }
      if (d.life > 4) {
        scene.remove(m);
        debris.splice(i, 1);
      }
    }
  }

  return {
    colliders,
    bounds: ROOM.bounds,
    spawn: ROOM.spawn,
    focus: ROOM.focus,
    gifts,
    carried,
    throwGift,
    throwAll,
    previewThrow,
    hideThrowPreview,
    onDeliver(fn) {
      deliverListener = fn;
    },
    onSpawn(fn) {
      spawnListener = fn;
    },
    onBoss(fn) {
      bossListener = fn;
    },
    onParty(fn) {
      partyListener = fn;
    },
    onExpire(fn) {
      expireListener = fn;
    },
    testParty() {
      startPartyMode();
    },
    startEndSequence,
    explodeAllGifts,
    onPickup(fn) {
      pickupListener = fn;
    },
    update,
  };
}
