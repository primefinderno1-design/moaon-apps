import * as THREE from '../../libs/three.module.min.js';
import { buildShell, buildWheelKit, wingGeometry, loftTube, mergeSimple, RING_N } from './carbody.js';
import {
  boxPart,
  meshOf,
  makeCanvas,
  canvasTex,
  glowTexture,
  addGlow,
  clamp,
} from './util.js';

/* ------------------------------------------------------------ materials */

export function carMaterials(envMap) {
  const paint = (color, opts = {}) =>
    new THREE.MeshPhysicalMaterial({
      color,
      metalness: opts.metalness ?? 0.55,
      roughness: opts.roughness ?? 0.22,
      clearcoat: opts.clearcoat ?? 1,
      clearcoatRoughness: opts.clearcoatRoughness ?? 0.055,
      envMap,
      envMapIntensity: opts.env ?? 1.15,
      side: THREE.FrontSide,
    });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x05080d,
    metalness: 0.55,
    roughness: 0.055,
    transparent: true,
    opacity: 0.8,
    envMap,
    envMapIntensity: 1.05,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    side: THREE.DoubleSide,
  });
  return {
    paint,
    glass,
    rubber: new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.88, metalness: 0.05, envMap, envMapIntensity: 0.55 }),
    tread: new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.92, metalness: 0.05, envMap, envMapIntensity: 0.5 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xcfd6e0, metalness: 0.95, roughness: 0.18, envMap, envMapIntensity: 2.2 }),
    rimDark: new THREE.MeshStandardMaterial({ color: 0x585e68, metalness: 0.92, roughness: 0.24, envMap, envMapIntensity: 1.9 }),
    rimGold: new THREE.MeshStandardMaterial({ color: 0xd6a144, metalness: 1, roughness: 0.18, envMap, envMapIntensity: 2.3 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe9eff8, metalness: 1, roughness: 0.05, envMap, envMapIntensity: 2.5 }),
    carbon: new THREE.MeshStandardMaterial({ color: 0x14161b, metalness: 0.6, roughness: 0.3, envMap, envMapIntensity: 1.3 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x101317, metalness: 0.3, roughness: 0.55, envMap, envMapIntensity: 0.8 }),
    trim: new THREE.MeshPhysicalMaterial({
      color: 0x07080b,
      metalness: 0.5,
      roughness: 0.14,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      envMap,
      envMapIntensity: 1.3,
      side: THREE.DoubleSide,
    }),
    well: new THREE.MeshStandardMaterial({ color: 0x101216, metalness: 0.25, roughness: 0.82, envMap, envMapIntensity: 0.45, side: THREE.DoubleSide }),
    accent: new THREE.MeshStandardMaterial({ color: 0x0d1015, metalness: 0.45, roughness: 0.38, envMap }),
    steel: new THREE.MeshStandardMaterial({ color: 0x848b96, metalness: 1, roughness: 0.32, envMap, envMapIntensity: 1.2 }),
    disc: new THREE.MeshStandardMaterial({ color: 0x71777f, metalness: 0.9, roughness: 0.5, envMap }),
    caliper: new THREE.MeshStandardMaterial({ color: 0xd42323, metalness: 0.5, roughness: 0.4, envMap }),
    headlight: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dc, emissiveIntensity: 3.2, metalness: 0.1, roughness: 0.08 }),
    taillight: new THREE.MeshStandardMaterial({ color: 0x3a0508, emissive: 0xff1726, emissiveIntensity: 1.3, metalness: 0.2, roughness: 0.25 }),
    amber: new THREE.MeshStandardMaterial({ color: 0x5c2c00, emissive: 0xff9a1a, emissiveIntensity: 1.4, roughness: 0.3 }),
    neon: (color) => new THREE.MeshBasicMaterial({ color }),
    lightBlue: new THREE.MeshStandardMaterial({ color: 0x08203a, emissive: 0x2f8cff, emissiveIntensity: 0, metalness: 0.2, roughness: 0.2 }),
    lightRed: new THREE.MeshStandardMaterial({ color: 0x3a0307, emissive: 0xff1f38, emissiveIntensity: 0, metalness: 0.2, roughness: 0.2 }),
    housing: new THREE.MeshStandardMaterial({ color: 0x0a0c10, metalness: 0.75, roughness: 0.26, envMap, envMapIntensity: 1.2 }),
    white: new THREE.MeshPhysicalMaterial({ color: 0xe8ecf2, metalness: 0.2, roughness: 0.3, clearcoat: 1, envMap, envMapIntensity: 1 }),
    cabin: new THREE.MeshStandardMaterial({ color: 0x1c1f25, metalness: 0.25, roughness: 0.78, envMap, envMapIntensity: 0.5 }),
    bedliner: new THREE.MeshStandardMaterial({ color: 0x33373d, metalness: 0.2, roughness: 0.85, envMap, envMapIntensity: 0.45 }),
  };
}

/* -------------------------------------------------------------- helpers */

let _shadowTex = null;
function shadowTexture() {
  if (_shadowTex) return _shadowTex;
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.85)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.42)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _shadowTex = new THREE.CanvasTexture(c);
  return _shadowTex;
}

export function makeContactShadow(w = 2.2, l = 4.6, opacity = 0.62) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, l),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, opacity, depthWrite: false, color: 0x000000 })
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  return m;
}

export function makeLightPool(color, w, len) {
  const mat = new THREE.MeshBasicMaterial({
    map: glowTexture(),
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat);
  m.rotation.x = -Math.PI / 2;
  return m;
}

function textTexture(text, fg, w = 512, h = 160, font = 'bold 96px system-ui') {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.font = font;
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 6);
  return canvasTex(c, 1, 1);
}

/** thin dark plate / duct / skirt, flush against the body */
function plate(items, mat, cast = true) {
  return meshOf(items, mat, cast, true);
}

/** trapezoid plate that reads like a real grille / intake opening */
function trapPlate(wTop, wBot, h, depth, x, y, z, mat) {
  const shape = new THREE.Shape();
  shape.moveTo(-wBot / 2, 0);
  shape.lineTo(wBot / 2, 0);
  shape.lineTo(wTop / 2, h);
  shape.lineTo(-wTop / 2, h);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

/** spec entries describe one side of an axle; both wheels are built from it */
function wheelsFor(shell, mats, list, rimOverride) {
  const wheels = [];
  for (const w of list) {
    for (const s of [1, -1]) {
      const kit = buildWheelKit(mats, {
        r: w.r,
        w: w.width,
        rimR: w.rimR ?? w.r * 0.64,
        monster: w.monster,
        spokes: w.spokes,
        rimMat: rimOverride,
      });
      const holder = new THREE.Group();
      holder.position.set(s * w.x, w.r, w.z);
      holder.rotation.y = s < 0 ? Math.PI : 0;
      holder.add(kit.pivot);
      kit.flip = s;
      kit.pivot.position.set(0, 0, 0);
      kit.front = !!w.front;
      shell.group.add(holder);
      wheels.push(kit);
    }
  }
  return wheels;
}

/** black arch moulding that runs along the wheel opening on the real skin */
function archTrim(shell, spec, mats, tubeR = 0.019) {
  const ra0 = spec.archGap ?? 0.045;
  for (const side of [1, -1]) {
    for (const a of spec.arches) {
      const ra = a.r + ra0;
      const pts = [];
      for (let k = 0; k <= 26; k++) {
        const ang = (k / 26) * Math.PI;
        const z = a.z + Math.cos(ang) * ra;
        const p = shell.surfacePoint(z, 8, side);
        pts.push(p.pos.clone().addScaledVector(p.nrm, 0.004));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 30, tubeR, 7, false);
      const m = new THREE.Mesh(geo, mats.plastic);
      m.castShadow = true;
      shell.group.add(m);
    }
  }
}

/** dark cabin volume so tinted glass reads as an interior, not a hollow shell */
function addInterior(shell, mats, z0, z1, y0, y1, hw) {
  const g = shell.group;
  const body = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, y1 - y0, z1 - z0), mats.cabin);
  body.position.set(0, (y0 + y1) / 2, (z0 + z1) / 2);
  g.add(body);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.9, 0.1, 0.34), mats.cabin);
  dash.position.set(0, y0 + 0.12, z1 - 0.16);
  dash.rotation.x = -0.24;
  g.add(dash);
  [1, -1].forEach((s) => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.16), mats.cabin);
    seat.position.set(s * 0.33, y0 + 0.2, (z0 + z1) / 2 - 0.1);
    seat.rotation.x = -0.14;
    g.add(seat);
  });
}

function lightRig(group, mats, o = {}) {
  const { w = 1.4, y = 0.8, z = -2.33, glow = 1.1, h = 0.055 } = o;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), mats.taillight);
  bar.position.set(0, y, z);
  group.add(bar);
  const g = addGlow(group, 0xff2233, glow, 0, y, z - 0.05, 0.16);
  g.scale.set(1.5, 0.42, 1);
  return {
    set(on, boost = 0) {
      mats.taillight.emissiveIntensity = on ? 3.4 : 1.25 + boost;
      g.material.opacity = on ? 0.5 : 0.16 + boost * 0.1;
      g.scale.set(on ? 1.75 : 1.5, on ? 0.58 : 0.42, 1);
    },
  };
}

/* ============================================================ SPORTS CAR */

const SPORT = {
  stations: 116,
  domeFront: 0.012,
  domeRear: 0.012,
  profile: {
    z: [-2.42, -2.3, -2.16, -2.02, -1.72, -1.4, -1.05, -0.6, -0.1, 0.4, 0.9, 1.3, 1.7, 2.05, 2.26, 2.38, 2.44],
    w: [0.78, 0.86, 0.9, 0.915, 0.925, 0.93, 0.93, 0.93, 0.93, 0.928, 0.92, 0.9, 0.87, 0.85, 0.82, 0.75, 0.66],
    yTop: [0.96, 1.0, 1.04, 1.07, 1.12, 1.22, 1.32, 1.36, 1.36, 1.33, 1.03, 0.96, 0.92, 0.88, 0.84, 0.8, 0.74],
    wTop: [0.64, 0.72, 0.78, 0.81, 0.8, 0.74, 0.66, 0.62, 0.62, 0.62, 0.7, 0.78, 0.8, 0.81, 0.79, 0.74, 0.6],
    yBelt: [0.84, 0.88, 0.92, 0.94, 0.95, 0.96, 0.96, 0.96, 0.955, 0.95, 0.93, 0.88, 0.84, 0.8, 0.77, 0.74, 0.7],
    yFloor: [0.24, 0.2, 0.18, 0.17, 0.15, 0.14, 0.13, 0.13, 0.13, 0.13, 0.14, 0.16, 0.17, 0.17, 0.17, 0.18, 0.2],
    yRocker: [0.3, 0.26, 0.24, 0.22, 0.21, 0.2, 0.19, 0.19, 0.19, 0.19, 0.2, 0.22, 0.23, 0.23, 0.23, 0.24, 0.26],
    crown: [0.004, 0.006, 0.008, 0.012, 0.018, 0.024, 0.028, 0.028, 0.028, 0.026, 0.014, 0.006, 0.0, 0.0, 0.0, 0.0, 0.0],
  },
  arches: [
    { z: 1.48, r: 0.355 },
    { z: -1.42, r: 0.36 },
  ],
  archGap: 0.045,
  flare: 0.026,
  flareWidth: 0.72,
  glass: { side: [-1.35, 0.45], front: [0.42, 0.94], rear: [-1.7, -1.08] },
  wheels: [
    { x: 0.8, z: 1.48, r: 0.355, width: 0.25, rimR: 0.238, front: true, spokes: 5 },
    { x: 0.805, z: -1.42, r: 0.365, width: 0.29, rimR: 0.248, front: false, spokes: 5 },
  ],
};

export function buildSportCar(mats, color = 0xd21f2c) {
  const paint = mats.paint(color, { metalness: 0.62, roughness: 0.2, env: 1.25 });
  const shell = buildShell(SPORT, paint, mats);
  const g = shell.group;

  const wheels = wheelsFor(shell, mats, SPORT.wheels, mats.rim);
  addInterior(shell, mats, -1.55, 0.62, 0.86, 1.28, 0.6);
  archTrim(shell, SPORT, mats);

  // ---- headlights: dark housing on the face + LED blade wrapping the corner
  [1, -1].forEach((side) => {
    g.add(plate([boxPart(0.36, 0.1, 0.014, side * 0.44, 0.62, 2.454, 0, side * 0.12, 0)], mats.housing));
    g.add(plate([boxPart(0.26, 0.034, 0.012, side * 0.44, 0.625, 2.462, 0, side * 0.12, 0)], mats.headlight));
    g.add(new THREE.Mesh(shell.patch(2.06, 2.42, 15, 19, side, 0.006), mats.housing));
    g.add(new THREE.Mesh(shell.patch(2.1, 2.4, 16, 18, side, 0.011), mats.headlight));
    const p = shell.surfacePoint(2.2, 17, side);
    addGlow(g, 0xfff2d4, 0.6, p.pos.x * 1.02, p.pos.y, p.pos.z + 0.02, 0.22);
    g.add(plate([boxPart(0.05, 0.055, 0.02, side * 0.6, 0.38, 2.45)], mats.amber));
  });
  // grille + lower intake sit on the fascia
  g.add(trapPlate(0.94, 1.08, 0.235, 0.02, 0, 0.3, 2.452, mats.housing));
  g.add(plate([boxPart(1.0, 0.014, 0.012, 0, 0.545, 2.458)], mats.chrome));
  for (let i = 0; i < 3; i++) g.add(plate([boxPart(0.9, 0.012, 0.012, 0, 0.36 + i * 0.055, 2.461)], mats.accent));
  g.add(plate([boxPart(1.32, 0.022, 0.16, 0, 0.205, 2.4)], mats.carbon));

  // ---- tail
  const tail = lightRig(g, mats, { w: 1.44, y: 0.86, z: -2.435, glow: 1.2 });
  [1, -1].forEach((side) => {
    g.add(new THREE.Mesh(shell.patch(-2.44, -2.26, 15, 21, side, 0.005), mats.taillight));
    const p = shell.surfacePoint(-2.32, 18, side);
    addGlow(g, 0xff2233, 0.55, p.pos.x * 1.01, p.pos.y, p.pos.z - 0.02, 0.22);
  });
  g.add(plate([boxPart(1.5, 0.018, 0.01, 0, 0.92, -2.44)], mats.chrome));
  g.add(plate([boxPart(0.42, 0.13, 0.012, 0, 0.6, -2.434)], mats.housing));
  g.add(plate([boxPart(1.28, 0.16, 0.014, 0, 0.36, -2.434)], mats.carbon));
  for (let i = 0; i < 4; i++) g.add(plate([boxPart(0.026, 0.13, 0.16, -0.42 + i * 0.28, 0.34, -2.45)], mats.carbon));
  const exhaust = [];
  [0.38, -0.38].forEach((x) => {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.12, 16), mats.chrome);
    ex.rotation.x = Math.PI / 2;
    ex.position.set(x, 0.27, -2.44);
    g.add(ex);
    exhaust.push(new THREE.Vector3(x, 0.27, -2.52));
  });
  g.add(plate([boxPart(1.36, 0.045, 0.14, 0, 0.99, -2.22, -0.1, 0, 0)], paint));

  // ---- mirrors on the A-pillar
  [1, -1].forEach((s) => {
    const a = shell.surfacePoint(0.52, 20, s);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.05), mats.trim);
    arm.position.set(a.pos.x * 0.99, a.pos.y + 0.05, a.pos.z - 0.01);
    g.add(arm);
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), paint);
    pod.scale.set(1.15, 0.6, 0.9);
    pod.position.set(a.pos.x + s * 0.055, a.pos.y + 0.085, a.pos.z - 0.03);
    g.add(pod);
  });

  // ---- side skirts + body-side chrome line
  [1, -1].forEach((s) => {
    g.add(plate([boxPart(0.045, 0.07, 1.9, s * 0.875, 0.185, -0.02)], mats.carbon));
    g.add(new THREE.Mesh(shell.patch(-1.3, 1.2, 19, 20, s, 0.004), mats.chrome));
  });

  // ---- roof lip
  g.add(plate([boxPart(0.94, 0.026, 0.12, 0, 1.395, -0.98, 0.1, 0, 0)], paint));

  const pool = makeLightPool(0xfff0c0, 3.6, 6);
  pool.position.set(0, 0.02, 4.0);
  pool.material.opacity = 0.07;
  g.add(pool);

  return {
    id: 'sport',
    group: g,
    wheels,
    mats: { paint, tail: mats.taillight },
    exhaust,
    pool,
    length: 4.84,
    width: 1.9,
    height: 1.4,
    wheelbase: 2.9,
    setBrake: (on) => tail.set(on),
    setLights: (on) => (mats.headlight.emissiveIntensity = on ? 3 : 0.5),
    update: () => {},
  };
}

/* ============================================================= DRIFTER */

const DRIFTER = {
  stations: 116,
  domeFront: 0.012,
  domeRear: 0.012,
  profile: {
    z: [-2.42, -2.3, -2.16, -2.02, -1.72, -1.4, -1.05, -0.6, -0.1, 0.4, 0.9, 1.3, 1.7, 2.05, 2.26, 2.38, 2.44],
    w: [0.82, 0.9, 0.945, 0.962, 0.972, 0.978, 0.978, 0.978, 0.976, 0.972, 0.96, 0.94, 0.91, 0.88, 0.84, 0.77, 0.68],
    yTop: [0.94, 0.98, 1.02, 1.05, 1.1, 1.2, 1.3, 1.34, 1.34, 1.31, 1.01, 0.94, 0.9, 0.86, 0.82, 0.78, 0.72],
    wTop: [0.66, 0.74, 0.8, 0.83, 0.82, 0.76, 0.68, 0.64, 0.64, 0.64, 0.72, 0.8, 0.82, 0.83, 0.81, 0.76, 0.62],
    yBelt: [0.82, 0.86, 0.9, 0.92, 0.93, 0.94, 0.94, 0.94, 0.935, 0.93, 0.91, 0.86, 0.82, 0.78, 0.75, 0.72, 0.68],
    yFloor: [0.24, 0.2, 0.18, 0.17, 0.15, 0.14, 0.13, 0.13, 0.125, 0.125, 0.135, 0.15, 0.16, 0.16, 0.16, 0.17, 0.19],
    yRocker: [0.29, 0.25, 0.23, 0.21, 0.2, 0.19, 0.18, 0.18, 0.175, 0.175, 0.185, 0.2, 0.21, 0.21, 0.21, 0.22, 0.24],
    crown: [0.004, 0.006, 0.008, 0.012, 0.018, 0.024, 0.028, 0.028, 0.028, 0.026, 0.014, 0.006, 0.0, 0.0, 0.0, 0.0, 0.0],
  },
  arches: [
    { z: 1.48, r: 0.355 },
    { z: -1.42, r: 0.365 },
  ],
  archGap: 0.038,
  flare: 0.05,
  flareWidth: 0.74,
  glass: { side: [-1.32, 0.44], front: [0.42, 0.92], rear: [-1.7, -1.08] },
  wheels: [
    { x: 0.815, z: 1.48, r: 0.355, width: 0.28, rimR: 0.24, front: true, spokes: 6 },
    { x: 0.82, z: -1.42, r: 0.37, width: 0.34, rimR: 0.252, front: false, spokes: 6 },
  ],
};

export function buildDrifter(mats, color = 0x22d3c5) {
  const paint = mats.paint(color, { metalness: 0.5, roughness: 0.26, env: 1.2 });
  const shell = buildShell(DRIFTER, paint, mats);
  const g = shell.group;
  const wheels = wheelsFor(shell, mats, DRIFTER.wheels, mats.rimDark);

  [1, -1].forEach((side) => {
    g.add(new THREE.Mesh(shell.patch(2.02, 2.42, 15, 20, side, 0.004), mats.housing));
    g.add(new THREE.Mesh(shell.patch(2.08, 2.38, 16, 19, side, 0.009), mats.headlight));
    g.add(new THREE.Mesh(shell.patch(2.08, 2.38, 19, 20, side, 0.014), mats.neon(0x66fbff)));
    const p = shell.surfacePoint(2.2, 18, side);
    addGlow(g, 0xe0f8ff, 0.6, p.pos.x * 1.03, p.pos.y, p.pos.z + 0.02, 0.3);
  });
  g.add(trapPlate(0.8, 0.98, 0.11, 0.02, 0, 0.4, 2.452, mats.housing));
  g.add(trapPlate(1.1, 1.16, 0.07, 0.02, 0, 0.26, 2.45, mats.housing));
  g.add(plate([boxPart(1.66, 0.028, 0.3, 0, 0.15, 2.2)], mats.carbon));
  [1, -1].forEach((s) => g.add(plate([boxPart(0.34, 0.026, 0.44, s * 0.86, 0.17, 2.07)], mats.carbon)));

  // huge GT wing on the deck, struts sunk into the body
  const wingGeo = wingGeometry({ span: 1.86, chord: 0.4, thickness: 0.13, taper: 0.86, camber: 0.05, spanSegs: 10 });
  const wing = new THREE.Mesh(wingGeo, mats.carbon);
  wing.position.set(0, 1.2, -2.02);
  wing.rotation.x = -0.16;
  wing.castShadow = true;
  g.add(wing);
  [1, -1].forEach((s) => {
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.28, 0.44), mats.carbon);
    end.position.set(s * 0.93, 1.2, -2.02);
    g.add(end);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.11), mats.carbon);
    strut.position.set(s * 0.44, 0.99, -2.0);
    strut.rotation.x = 0.16;
    g.add(strut);
  });
  const wingNeon = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.018, 0.02), mats.neon(0x33fff0));
  wingNeon.position.set(0, 1.215, -2.2);
  g.add(wingNeon);

  const tail = lightRig(g, mats, { w: 1.6, y: 0.79, z: -2.3, glow: 1.3 });
  g.add(plate([boxPart(1.5, 0.22, 0.24, 0, 0.3, -2.2)], mats.carbon));
  const exhaust = [];
  [0.34, -0.34].forEach((x) => {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 0.14, 16), mats.chrome);
    ex.rotation.x = Math.PI / 2;
    ex.position.set(x, 0.36, -2.26);
    g.add(ex);
    exhaust.push(new THREE.Vector3(x, 0.36, -2.36));
  });

  // wide arches, side skirts and mirrors
  [1, -1].forEach((s) => {
    g.add(plate([boxPart(0.05, 0.085, 1.9, s * 0.95, 0.165, -0.02)], mats.carbon));
    const a = shell.surfacePoint(0.34, 20, s);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.055), mats.trim);
    arm.position.set(a.pos.x * 0.99, a.pos.y + 0.07, a.pos.z);
    g.add(arm);
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), paint);
    pod.scale.set(1.2, 0.6, 0.85);
    pod.position.set(a.pos.x + s * 0.07, a.pos.y + 0.11, a.pos.z - 0.02);
    g.add(pod);
  });

  // underglow
  const glowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 4.5),
    new THREE.MeshBasicMaterial({
      map: glowTexture(),
      color: 0x2ff0ff,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glowPlane.rotation.x = -Math.PI / 2;
  glowPlane.position.y = 0.05;
  g.add(glowPlane);

  return {
    id: 'drifter',
    group: g,
    wheels,
    mats: { paint, tail: mats.taillight },
    exhaust,
    length: 4.64,
    width: 2.05,
    height: 1.25,
    wheelbase: 2.88,
    setBrake: (on) => tail.set(on),
    setLights: (on) => (mats.headlight.emissiveIntensity = on ? 3.2 : 0.5),
    update: (t, speed) => {
      glowPlane.material.opacity = 0.28 + Math.sin(t * 6) * 0.08 + Math.min(0.25, speed * 0.004);
    },
  };
}

/* ============================================================== POLICE */

const POLICE = {
  stations: 116,
  domeFront: 0.012,
  domeRear: 0.012,
  profile: {
    z: [-2.5, -2.38, -2.22, -2.04, -1.7, -1.36, -1.0, -0.5, 0.1, 0.62, 1.0, 1.34, 1.7, 2.0, 2.18, 2.3, 2.36],
    w: [0.8, 0.88, 0.92, 0.935, 0.945, 0.948, 0.948, 0.948, 0.945, 0.94, 0.93, 0.91, 0.88, 0.85, 0.82, 0.75, 0.66],
    yTop: [1.06, 1.1, 1.13, 1.16, 1.22, 1.32, 1.44, 1.46, 1.45, 1.36, 1.2, 1.05, 1.0, 0.97, 0.94, 0.9, 0.84],
    wTop: [0.64, 0.72, 0.78, 0.8, 0.79, 0.73, 0.68, 0.67, 0.67, 0.68, 0.72, 0.78, 0.8, 0.81, 0.79, 0.74, 0.6],
    yBelt: [0.9, 0.94, 0.97, 0.99, 1.0, 1.0, 1.0, 1.0, 0.99, 0.97, 0.94, 0.9, 0.88, 0.85, 0.82, 0.78, 0.72],
    yFloor: [0.28, 0.23, 0.2, 0.18, 0.16, 0.15, 0.14, 0.14, 0.14, 0.15, 0.16, 0.18, 0.2, 0.22, 0.23, 0.24, 0.26],
    yRocker: [0.33, 0.28, 0.25, 0.23, 0.21, 0.2, 0.19, 0.19, 0.19, 0.2, 0.21, 0.23, 0.25, 0.27, 0.28, 0.29, 0.31],
    crown: [0.004, 0.006, 0.01, 0.014, 0.02, 0.026, 0.03, 0.03, 0.03, 0.026, 0.016, 0.008, 0.0, 0.0, 0.0, 0.0, 0.0],
  },
  arches: [
    { z: 1.52, r: 0.36 },
    { z: -1.46, r: 0.36 },
  ],
  archGap: 0.045,
  flare: 0.02,
  flareWidth: 0.68,
  glass: { side: [-1.42, 0.66], front: [0.62, 1.06], rear: [-1.72, -1.44] },
  wheels: [
    { x: 0.805, z: 1.52, r: 0.36, width: 0.245, rimR: 0.245, front: true, spokes: 5 },
    { x: 0.805, z: -1.46, r: 0.36, width: 0.245, rimR: 0.245, spokes: 5 },
  ],
};

export function buildPoliceCar(mats, color = 0xf4f6fa) {
  const paint = mats.paint(color, { metalness: 0.35, roughness: 0.24 });
  const black = mats.paint(0x0d1014, { metalness: 0.4, roughness: 0.28 });
  const shell = buildShell(POLICE, paint, mats);
  const g = shell.group;
  const wheels = wheelsFor(shell, mats, POLICE.wheels, mats.rimDark);

  // black door panels + POLICE lettering, conforming to the flank
  const polTex = textTexture('POLICE', '#f2f6ff');
  const polMat = new THREE.MeshStandardMaterial({ map: polTex, transparent: true, roughness: 0.35, metalness: 0.1, depthWrite: false });
  [1, -1].forEach((side) => {
    g.add(new THREE.Mesh(shell.patch(-1.35, 0.55, 9, 20, side, 0.004), black));
    const a = shell.surfacePoint(-0.3, 13, side);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.2), polMat);
    sign.position.set(a.pos.x + side * 0.012, 0.6, -0.3);
    sign.rotation.y = side * Math.PI * 0.5;
    if (side > 0) sign.scale.x = -1;
    g.add(sign);
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.1), mats.white);
    stripe.position.set(a.pos.x + side * 0.012, 0.46, -0.3);
    stripe.rotation.y = side * Math.PI * 0.5;
    g.add(stripe);
    g.add(new THREE.Mesh(shell.patch(1.86, 2.3, 15, 20, side, 0.006), mats.headlight));
    const p = shell.surfacePoint(2.12, 18, side);
    addGlow(g, 0xfff2d4, 0.8, p.pos.x * 1.03, p.pos.y, p.pos.z + 0.02, 0.28);
  });

  // light bar
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.06, 0.2), mats.housing);
  barBase.position.set(0, 1.56, -0.42);
  g.add(barBase);
  const lightBlue = mats.lightBlue.clone();
  const lightRed = mats.lightRed.clone();
  lightBlue.emissiveIntensity = 1.4;
  lightRed.emissiveIntensity = 0.3;
  const blue = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.23), lightBlue);
  blue.position.set(-0.32, 1.63, -0.42);
  const red = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.23), lightRed);
  red.position.set(0.32, 1.63, -0.42);
  g.add(blue, red);
  const blueGlow = addGlow(g, 0x2f8cff, 1.6, -0.32, 1.66, -0.42, 0);
  const redGlow = addGlow(g, 0xff2233, 1.6, 0.32, 1.66, -0.42, 0);
  blueGlow.scale.set(1.5, 0.85, 1);
  redGlow.scale.set(1.5, 0.85, 1);

  // push bar, spotlights, antenna
  g.add(plate([boxPart(1.1, 0.05, 0.05, 0, 0.56, 2.35), boxPart(1.1, 0.05, 0.05, 0, 0.34, 2.33),
    boxPart(0.05, 0.3, 0.05, 0.45, 0.45, 2.36), boxPart(0.05, 0.3, 0.05, -0.45, 0.45, 2.36)], mats.plastic));
  const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 14), mats.housing);
  spot.rotation.x = Math.PI / 2;
  spot.position.set(0.62, 1.02, 0.9);
  g.add(spot);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.62, 6), mats.steel);
  ant.position.set(-0.56, 1.42, -1.5);
  g.add(ant);

  const tail = lightRig(g, mats, { w: 1.44, y: 0.92, z: -2.47, glow: 1.1 });
  g.add(plate([boxPart(1.3, 0.18, 0.2, 0, 0.34, -2.36)], mats.trim));
  const exhaust = [new THREE.Vector3(0.28, 0.33, -2.5), new THREE.Vector3(-0.28, 0.33, -2.5)];

  [1, -1].forEach((s) => {
    const a = shell.surfacePoint(0.72, 20, s);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 0.055), mats.trim);
    arm.position.set(a.pos.x * 0.99, a.pos.y + 0.05, a.pos.z);
    g.add(arm);
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), paint);
    pod.scale.set(1.1, 0.62, 0.95);
    pod.position.set(a.pos.x + s * 0.055, a.pos.y + 0.1, a.pos.z - 0.03);
    g.add(pod);
  });

  const pool = makeLightPool(0xfff0c0, 4, 7);
  pool.position.set(0, 0.02, 4.0);
  pool.material.opacity = 0.13;
  g.add(pool);

  return {
    id: 'police',
    group: g,
    wheels,
    blue,
    red,
    blueGlow,
    redGlow,
    mats: { paint, tail: mats.taillight },
    exhaust,
    pool,
    length: 4.88,
    width: 1.98,
    height: 1.62,
    wheelbase: 3.02,
    setBrake: (on) => tail.set(on),
    setLights: (on) => (mats.headlight.emissiveIntensity = on ? 3.2 : 0.5),
    updateBar: (t, active = true) => {
      const phase = Math.floor(t * 6) % 2 === 0;
      lightBlue.emissiveIntensity = active ? (phase ? 3.2 : 0.08) : 0;
      lightRed.emissiveIntensity = active ? (phase ? 0.08 : 3.2) : 0;
      blueGlow.material.opacity = active ? (phase ? 0.85 : 0.05) : 0;
      redGlow.material.opacity = active ? (phase ? 0.05 : 0.85) : 0;
    },
    update: () => {},
  };
}

/* ============================================================= FORMULA */

export function buildFormulaCar(mats, color = 0xe8b53a) {
  const g = new THREE.Group();
  const paint = mats.paint(color, { metalness: 0.72, roughness: 0.18, env: 1.4 });
  const accent = mats.paint(0x0b0d12, { metalness: 0.5, roughness: 0.34 });

  // monocoque / nose
  const mono = buildShell(
    {
      stations: 90,
      profile: {
        z: [-2.1, -1.8, -1.4, -0.9, -0.3, 0.3, 0.9, 1.5, 2.0, 2.45, 2.62],
        w: [0.2, 0.26, 0.3, 0.32, 0.33, 0.31, 0.26, 0.2, 0.155, 0.11, 0.05],
        yTop: [0.52, 0.62, 0.66, 0.68, 0.68, 0.6, 0.52, 0.44, 0.38, 0.33, 0.3],
        wTop: [0.13, 0.19, 0.24, 0.27, 0.28, 0.26, 0.21, 0.16, 0.12, 0.08, 0.03],
        yBelt: [0.36, 0.4, 0.44, 0.46, 0.47, 0.44, 0.4, 0.36, 0.32, 0.29, 0.27],
        yFloor: [0.14, 0.13, 0.12, 0.11, 0.11, 0.12, 0.14, 0.16, 0.18, 0.2, 0.22],
        yRocker: [0.16, 0.15, 0.14, 0.13, 0.13, 0.14, 0.16, 0.18, 0.2, 0.22, 0.24],
        crown: [0.0, 0.01, 0.014, 0.016, 0.016, 0.012, 0.008, 0.004, 0.0, 0.0, 0.0],
      },
      arches: [],
      glass: {},
      trim: false,
    },
    paint,
    mats
  );
  g.add(mono.group);

  // cockpit opening
  const cockpit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.24, 0.1, 20, 1, false, 0, Math.PI * 2),
    mats.trim
  );
  cockpit.scale.set(1, 1, 1.5);
  cockpit.position.set(0, 0.6, 0.06);
  g.add(cockpit);

  // sidepods
  [1, -1].forEach((s) => {
    const pods = [
      { z: -1.5, w: 0.12, y0: 0.28, y1: 0.5, p: 0.6, x: s * 0.33 },
      { z: -1.1, w: 0.19, y0: 0.25, y1: 0.6, p: 0.55, x: s * 0.34 },
      { z: -0.5, w: 0.21, y0: 0.24, y1: 0.64, p: 0.5, x: s * 0.35 },
      { z: 0.1, w: 0.2, y0: 0.24, y1: 0.62, p: 0.5, x: s * 0.35 },
      { z: 0.6, w: 0.15, y0: 0.26, y1: 0.5, p: 0.6, x: s * 0.34 },
      { z: 0.85, w: 0.08, y0: 0.28, y1: 0.42, p: 0.7, x: s * 0.32 },
    ];
    const pod = new THREE.Mesh(loftTube(pods, 18), paint);
    pod.castShadow = true;
    g.add(pod);
    // inlet mouth
    const inlet = new THREE.Mesh(new THREE.CircleGeometry(0.14, 18), mats.housing);
    inlet.scale.set(1, 1.35, 1);
    inlet.rotation.y = s * Math.PI * 0.5;
    inlet.position.set(s * 0.45, 0.44, 0.83);
    g.add(inlet);
  });

  // engine cover / airbox
  const cover = new THREE.Mesh(
    loftTube(
      [
        { z: -1.9, w: 0.06, y0: 0.42, y1: 0.56, p: 0.7 },
        { z: -1.4, w: 0.15, y0: 0.4, y1: 0.78, p: 0.55 },
        { z: -0.8, w: 0.19, y0: 0.4, y1: 0.92, p: 0.5 },
        { z: -0.2, w: 0.16, y0: 0.42, y1: 0.9, p: 0.55 },
        { z: 0.2, w: 0.12, y0: 0.44, y1: 0.72, p: 0.6 },
      ],
      18
    ),
    paint
  );
  cover.castShadow = true;
  g.add(cover);
  const airbox = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.16, 16), mats.housing);
  airbox.rotation.x = Math.PI / 2;
  airbox.position.set(0, 0.86, -0.16);
  g.add(airbox);

  // halo
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 10, 26, Math.PI * 0.92), mats.carbon);
  halo.position.set(0, 0.86, 0.1);
  halo.rotation.set(Math.PI / 2, 0, Math.PI * 0.54);
  halo.scale.set(1, 1.25, 1);
  g.add(halo);
  const haloPost = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.32, 8), mats.carbon);
  haloPost.position.set(0, 0.74, 0.46);
  g.add(haloPost);

  // driver
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.135, 18, 14), mats.paint(0xf2f4f8, { metalness: 0.25, roughness: 0.3 }));
  helmet.position.set(0, 0.74, 0.16);
  helmet.scale.set(1, 1.06, 1.12);
  g.add(helmet);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.138, 18, 12, 0, Math.PI, 0.75, 1.1), mats.trim);
  visor.position.copy(helmet.position);
  visor.scale.copy(helmet.scale);
  g.add(visor);

  // front wing: two elements plus endplates
  const fw1 = new THREE.Mesh(wingGeometry({ span: 1.9, chord: 0.42, thickness: 0.1, taper: 0.92, camber: 0.05, spanSegs: 12 }), mats.carbon);
  fw1.position.set(0, 0.13, 2.28);
  fw1.rotation.x = -0.1;
  fw1.castShadow = true;
  g.add(fw1);
  const fw2 = new THREE.Mesh(wingGeometry({ span: 1.86, chord: 0.26, thickness: 0.1, taper: 0.92, camber: 0.06, spanSegs: 12 }), mats.carbon);
  fw2.position.set(0, 0.25, 2.36);
  fw2.rotation.x = -0.16;
  g.add(fw2);
  [1, -1].forEach((s) => {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.5), mats.carbon);
    ep.position.set(s * 0.95, 0.24, 2.3);
    g.add(ep);
  });

  // rear wing
  const rw = new THREE.Mesh(wingGeometry({ span: 1.02, chord: 0.34, thickness: 0.12, taper: 0.9, camber: 0.07, spanSegs: 10 }), mats.carbon);
  rw.position.set(0, 0.98, -2.02);
  rw.rotation.x = -0.2;
  rw.castShadow = true;
  g.add(rw);
  [1, -1].forEach((s) => {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.42, 0.46), mats.carbon);
    ep.position.set(s * 0.52, 0.86, -2.0);
    g.add(ep);
  });
  const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.22), mats.carbon);
  pylon.position.set(0, 0.75, -2.02);
  g.add(pylon);
  // beam wing + diffuser
  g.add(plate([boxPart(0.8, 0.03, 0.2, 0, 0.5, -2.06), boxPart(1.5, 0.04, 0.46, 0, 0.16, -1.95)], mats.carbon));
  [1, -1].forEach((s) => g.add(plate([boxPart(0.05, 0.26, 0.42, s * 0.4, 0.28, -2.0)], mats.carbon)));

  // floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 2.9), accent);
  floor.position.set(0, 0.12, -0.25);
  g.add(floor);

  // suspension
  const arms = [];
  [1.5, -1.5].forEach((z) => {
    [1, -1].forEach((s) => {
      arms.push(boxPart(0.55, 0.035, 0.05, s * 0.42, 0.38, z, 0, 0, s * 0.1));
      arms.push(boxPart(0.55, 0.035, 0.05, s * 0.42, 0.62, z, 0, 0, s * 0.1));
      arms.push(boxPart(0.55, 0.035, 0.05, s * 0.42, 0.5, z + 0.24, 0.5, 0, 0));
    });
  });
  g.add(plate(arms, mats.carbon));

  // lights
  [1, -1].forEach((s) => {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.02), mats.headlight);
    led.position.set(s * 0.12, 0.31, 2.52);
    g.add(led);
  });
  const tail = lightRig(g, mats, { w: 0.4, y: 1.0, z: -2.2, glow: 0.7 });
  const rain = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.04), mats.taillight);
  rain.position.set(0, 0.62, -2.08);
  g.add(rain);

  const wheels = [];
  const wl = [
    [0.79, 1.5, true, 0.33],
    [-0.79, 1.5, true, 0.33],
    [0.8, -1.5, false, 0.36],
    [-0.8, -1.5, false, 0.36],
  ];
  for (const [x, z, front, r] of wl) {
    const kit = buildWheelKit(mats, { r, w: front ? 0.3 : 0.36, rimR: front ? 0.2 : 0.22, spokes: 5, rimMat: mats.rimDark });
    const holder = new THREE.Group();
    holder.position.set(x, r, z);
    holder.rotation.y = x < 0 ? Math.PI : 0;
    holder.add(kit.pivot);
    kit.pivot.position.set(0, 0, 0);
    kit.flip = Math.sign(x) || 1;
    kit.front = front;
    g.add(holder);
    wheels.push(kit);
    const cover = new THREE.Mesh(new THREE.TorusGeometry(r * 0.68, 0.02, 6, 22), mats.carbon);
    cover.rotation.y = Math.PI / 2;
    cover.position.set(x + Math.sign(x) * (front ? 0.15 : 0.18), r, z);
    g.add(cover);
  }

  return {
    id: 'formula',
    group: g,
    wheels,
    mats: { paint, tail: mats.taillight },
    exhaust: [new THREE.Vector3(0, 0.62, -2.1)],
    length: 5.1,
    width: 1.9,
    height: 1.15,
    wheelbase: 3.0,
    setBrake: (on) => tail.set(on),
    setLights: (on) => (mats.headlight.emissiveIntensity = on ? 3.2 : 0.5),
    update: () => {},
  };
}

/* ======================================================= MONSTER TRUCK */

export function buildMonsterTruck(mats, color = 0x1f63d6) {
  const g = new THREE.Group();
  const paint = mats.paint(color, { metalness: 0.55, roughness: 0.26 });
  const chrome = mats.chrome;

  // ---- pickup body: hood, cab and bed deck as one smooth shell
  const cab = buildShell(
    {
      stations: 96,
      domeFront: 0.02,
      domeRear: 0.02,
      profile: {
        z: [-2.3, -2.16, -1.95, -1.6, -1.2, -0.78, -0.55, -0.28, 0.04, 0.36, 0.66, 0.9, 1.28, 1.72, 2.04, 2.18, 2.28],
        w: [0.8, 0.9, 0.93, 0.94, 0.94, 0.93, 0.93, 0.94, 0.95, 0.95, 0.94, 0.93, 0.91, 0.87, 0.8, 0.7, 0.6],
        yTop: [1.8, 1.83, 1.85, 1.86, 1.88, 1.9, 1.98, 2.18, 2.34, 2.38, 2.3, 2.08, 2.0, 1.96, 1.92, 1.86, 1.78],
        wTop: [0.66, 0.76, 0.8, 0.82, 0.82, 0.82, 0.8, 0.78, 0.77, 0.77, 0.79, 0.82, 0.84, 0.84, 0.8, 0.72, 0.6],
        yBelt: [1.58, 1.6, 1.61, 1.62, 1.63, 1.65, 1.7, 1.8, 1.88, 1.9, 1.86, 1.8, 1.74, 1.7, 1.65, 1.58, 1.5],
        yFloor: [1.3, 1.29, 1.28, 1.27, 1.26, 1.26, 1.26, 1.26, 1.26, 1.27, 1.28, 1.3, 1.33, 1.38, 1.44, 1.5, 1.56],
        yRocker: [1.34, 1.33, 1.32, 1.31, 1.3, 1.3, 1.3, 1.3, 1.3, 1.31, 1.32, 1.34, 1.37, 1.42, 1.48, 1.54, 1.6],
        crown: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.006, 0.012, 0.016, 0.016, 0.012, 0.006, 0.004, 0.0, 0.0, 0.0, 0.0],
      },
      arches: [],
      glass: { side: [0.1, 0.72], front: [0.76, 1.0], rear: [-0.62, -0.3] },
      trim: true,
    },
    paint,
    mats
  );
  g.add(cab.group);

  // ---- bed walls + tailgate on the painted deck
  g.add(plate([
    boxPart(0.1, 0.3, 1.72, 0.87, 1.96, -1.42),
    boxPart(0.1, 0.3, 1.72, -0.87, 1.96, -1.42),
    boxPart(1.84, 0.3, 0.1, 0, 1.96, -2.26),
  ], paint));
  g.add(plate([
    boxPart(0.04, 0.16, 1.6, 0.79, 1.94, -1.42),
    boxPart(0.04, 0.16, 1.6, -0.79, 1.94, -1.42),
  ], mats.bedliner));

  // ---- chassis rails + links (tucked under the body)
  g.add(plate([
    boxPart(0.12, 0.14, 4.3, 0.5, 1.14, -0.05),
    boxPart(0.12, 0.14, 4.3, -0.5, 1.14, -0.05),
    boxPart(1.06, 0.1, 0.12, 0, 1.14, 1.5),
    boxPart(1.06, 0.1, 0.12, 0, 1.14, -1.6),
  ], mats.steel));
  [1.5, -1.6].forEach((z) => {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.95, 12), mats.steel);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 0.8, z);
    g.add(axle);
    const diff = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), mats.steel);
    diff.position.set(0, 0.8, z);
    g.add(diff);
  });
  [1, -1].forEach((sx) => {
    [1.5, -1.6].forEach((z) => {
      const shock = new THREE.Group();
      const bodyC = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 10), mats.steel);
      bodyC.position.y = 0.22;
      shock.add(bodyC);
      const spring = new THREE.Mesh(helixGeometry(0.105, 6, 0.66, 0.016, 60), chrome);
      spring.position.y = 0.34;
      shock.add(spring);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.6, 8), chrome);
      rod.position.y = -0.02;
      shock.add(rod);
      shock.position.set(sx * 0.72, 0.92, z);
      shock.rotation.z = sx * -0.12;
      g.add(shock);
    });
  });

  // ---- roll bar over the bed
  const cage = [
    { g: new THREE.CylinderGeometry(0.032, 0.032, 1.7, 10), m: 'x', x: 0, y: 2.36, z: -0.9 },
    { g: new THREE.CylinderGeometry(0.032, 0.032, 1.7, 10), m: 'x', x: 0, y: 2.3, z: -1.95 },
    { g: new THREE.CylinderGeometry(0.032, 0.032, 1.05, 10), m: 'z', x: 0.83, y: 2.33, z: -1.42 },
    { g: new THREE.CylinderGeometry(0.032, 0.032, 1.05, 10), m: 'z', x: -0.83, y: 2.33, z: -1.42 },
  ].map((c) => ({
    geo: c.g,
    matrix: new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(
      c.m === 'x' ? new THREE.Matrix4().makeRotationZ(Math.PI / 2) : new THREE.Matrix4().makeRotationX(Math.PI / 2)
    ),
  }));
  g.add(new THREE.Mesh(mergeSimple(cage), mats.steel));

  // ---- face: grille, lights, bumper
  g.add(plate([boxPart(1.18, 0.26, 0.05, 0, 1.7, 2.19)], mats.housing));
  g.add(plate([boxPart(1.34, 0.1, 0.09, 0, 1.5, 2.18), boxPart(1.1, 0.12, 0.09, 0, 1.9, 2.18)], mats.plastic));
  [1, -1].forEach((s) => {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.03), mats.headlight);
    lamp.position.set(s * 0.5, 1.94, 2.2);
    g.add(lamp);
    addGlow(g, 0xfff0cc, 1.0, s * 0.5, 1.94, 2.26, 0.34);
  });
  for (let i = 0; i < 4; i++) {
    const x = -0.45 + i * 0.3;
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.09, 12), mats.headlight);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(x, 2.42, 0.62);
    g.add(pod);
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.1, 12), mats.housing);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(x, 2.42, 0.56);
    g.add(shroud);
    addGlow(g, 0xfff6dd, 0.6, x, 2.42, 0.68, 0.3);
  }
  const tail = lightRig(g, mats, { w: 1.5, y: 1.82, z: -2.24, glow: 1.0 });
  [0.42, -0.42].forEach((x) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.1, 12), chrome);
    st.position.set(x, 2.4, -0.62);
    g.add(st);
  });

  // ---- wheels
  const wheels = [];
  [
    [1.16, 1.5, true],
    [-1.16, 1.5, true],
    [1.16, -1.6, false],
    [-1.16, -1.6, false],
  ].forEach(([x, z, front]) => {
    const kit = buildWheelKit(mats, { r: 0.8, w: 0.62, rimR: 0.38, monster: true, spokes: 8, rimMat: mats.rimDark });
    const holder = new THREE.Group();
    holder.position.set(x, 0.8, z);
    holder.rotation.y = x < 0 ? Math.PI : 0;
    holder.add(kit.pivot);
    kit.pivot.position.set(0, 0, 0);
    kit.flip = Math.sign(x) || 1;
    kit.front = front;
    g.add(holder);
    wheels.push(kit);
    // rub strip along the rocker above each corner
    const rub = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 1.5), mats.plastic);
    rub.position.set(x * 0.72, 1.42, z);
    g.add(rub);
  });

  return {
    id: 'monster',
    group: g,
    wheels,
    mats: { paint, tail: mats.taillight },
    exhaust: [new THREE.Vector3(0.42, 2.95, -0.62), new THREE.Vector3(-0.42, 2.95, -0.62)],
    length: 4.9,
    width: 2.6,
    height: 2.7,
    wheelbase: 3.1,
    setBrake: (on) => tail.set(on),
    setLights: (on) => (mats.headlight.emissiveIntensity = on ? 3.2 : 0.5),
    update: () => {},
  };
}

function helixGeometry(radius, turns, height, tube = 0.02, seg = 70) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const a = t * Math.PI * 2 * turns;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, t * height - height / 2, Math.sin(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, seg, tube, 6, false);
}

/* ========================================================= TRAFFIC CARS */

const TRAFFIC = {
  sedan: {
    stations: 70,
    profile: {
      z: [-2.1, -1.9, -1.6, -1.2, -0.6, 0.1, 0.8, 1.4, 1.85, 2.05],
      w: [0.7, 0.86, 0.9, 0.915, 0.92, 0.92, 0.91, 0.885, 0.83, 0.66],
      yTop: [0.92, 1.0, 1.16, 1.4, 1.44, 1.42, 1.2, 1.0, 0.94, 0.82],
      wTop: [0.6, 0.72, 0.72, 0.66, 0.65, 0.65, 0.68, 0.72, 0.68, 0.5],
      yBelt: [0.84, 0.88, 0.9, 0.92, 0.92, 0.9, 0.88, 0.84, 0.78, 0.68],
      yFloor: [0.26, 0.2, 0.16, 0.14, 0.14, 0.14, 0.14, 0.16, 0.22, 0.3],
      yRocker: [0.3, 0.24, 0.2, 0.19, 0.19, 0.19, 0.19, 0.21, 0.27, 0.35],
      crown: [0.0, 0.004, 0.01, 0.016, 0.016, 0.014, 0.008, 0.0, 0.0, 0.0],
    },
    arches: [{ z: 1.32, r: 0.32 }, { z: -1.36, r: 0.32 }],
    glass: { side: [-1.25, 0.72], front: [0.76, 1.22], rear: [-1.85, -1.28] },
    wheels: [{ x: 0.76, z: 1.32, r: 0.32, width: 0.22, rimR: 0.21, front: true }, { x: 0.76, z: -1.36, r: 0.32, width: 0.22, rimR: 0.21 }],
    size: { length: 4.2, width: 1.85, height: 1.46 },
  },
  suv: {
    stations: 70,
    profile: {
      z: [-2.15, -1.95, -1.6, -1.1, -0.4, 0.4, 1.1, 1.6, 1.95, 2.12],
      w: [0.72, 0.9, 0.95, 0.965, 0.965, 0.96, 0.94, 0.9, 0.84, 0.68],
      yTop: [1.24, 1.34, 1.6, 1.74, 1.76, 1.72, 1.5, 1.3, 1.2, 1.0],
      wTop: [0.64, 0.78, 0.8, 0.76, 0.75, 0.75, 0.78, 0.8, 0.74, 0.54],
      yBelt: [1.0, 1.06, 1.1, 1.12, 1.12, 1.1, 1.06, 1.0, 0.92, 0.8],
      yFloor: [0.32, 0.26, 0.2, 0.18, 0.18, 0.18, 0.18, 0.2, 0.26, 0.34],
      yRocker: [0.36, 0.3, 0.24, 0.22, 0.22, 0.22, 0.22, 0.24, 0.3, 0.38],
      crown: [0.0, 0.004, 0.01, 0.014, 0.014, 0.012, 0.006, 0.0, 0.0, 0.0],
    },
    arches: [{ z: 1.4, r: 0.38 }, { z: -1.44, r: 0.38 }],
    glass: { side: [-1.6, 1.02], front: [1.06, 1.62], rear: [-1.95, -1.62] },
    wheels: [{ x: 0.82, z: 1.4, r: 0.38, width: 0.24, rimR: 0.25, front: true }, { x: 0.82, z: -1.44, r: 0.38, width: 0.24, rimR: 0.25 }],
    size: { length: 4.3, width: 1.92, height: 1.78 },
  },
  hatch: {
    stations: 66,
    profile: {
      z: [-1.85, -1.7, -1.4, -1.0, -0.4, 0.3, 0.9, 1.4, 1.72, 1.9],
      w: [0.66, 0.82, 0.87, 0.885, 0.89, 0.885, 0.87, 0.83, 0.76, 0.6],
      yTop: [1.1, 1.24, 1.4, 1.44, 1.44, 1.4, 1.18, 1.0, 0.92, 0.8],
      wTop: [0.56, 0.68, 0.7, 0.68, 0.67, 0.67, 0.7, 0.7, 0.62, 0.44],
      yBelt: [0.84, 0.88, 0.9, 0.92, 0.92, 0.9, 0.86, 0.82, 0.76, 0.66],
      yFloor: [0.26, 0.2, 0.16, 0.14, 0.14, 0.14, 0.14, 0.16, 0.22, 0.3],
      yRocker: [0.3, 0.24, 0.2, 0.19, 0.19, 0.19, 0.19, 0.21, 0.27, 0.35],
      crown: [0.0, 0.004, 0.01, 0.014, 0.014, 0.012, 0.006, 0.0, 0.0, 0.0],
    },
    arches: [{ z: 1.18, r: 0.3 }, { z: -1.2, r: 0.3 }],
    glass: { side: [-1.5, 0.62], front: [0.66, 1.1], rear: [-1.72, -1.5] },
    wheels: [{ x: 0.72, z: 1.18, r: 0.3, width: 0.2, rimR: 0.2, front: true }, { x: 0.72, z: -1.2, r: 0.3, width: 0.2, rimR: 0.2 }],
    size: { length: 3.8, width: 1.8, height: 1.46 },
  },
  van: {
    stations: 62,
    profile: {
      z: [-2.4, -2.2, -1.7, -1.0, -0.2, 0.6, 1.3, 1.9, 2.15, 2.3],
      w: [0.8, 0.95, 0.98, 0.99, 0.99, 0.98, 0.96, 0.9, 0.8, 0.62],
      yTop: [1.9, 2.06, 2.14, 2.16, 2.14, 2.06, 1.86, 1.5, 1.2, 0.92],
      wTop: [0.7, 0.84, 0.88, 0.88, 0.88, 0.86, 0.84, 0.8, 0.7, 0.5],
      yBelt: [1.0, 1.06, 1.1, 1.12, 1.12, 1.1, 1.06, 0.98, 0.86, 0.72],
      yFloor: [0.32, 0.26, 0.22, 0.2, 0.2, 0.2, 0.2, 0.22, 0.28, 0.36],
      yRocker: [0.36, 0.3, 0.26, 0.24, 0.24, 0.24, 0.24, 0.26, 0.32, 0.4],
      crown: [0.0, 0.006, 0.01, 0.012, 0.012, 0.01, 0.006, 0.0, 0.0, 0.0],
    },
    arches: [{ z: 1.5, r: 0.36 }, { z: -1.5, r: 0.36 }],
    glass: { side: [-1.0, 1.5], front: [1.6, 2.05], rear: [-2.2, -1.95] },
    wheels: [{ x: 0.84, z: 1.5, r: 0.36, width: 0.24, rimR: 0.23, front: true }, { x: 0.84, z: -1.5, r: 0.36, width: 0.24, rimR: 0.23 }],
    size: { length: 4.7, width: 2.0, height: 2.16 },
  },
};

export function buildTrafficCar(mats, kind = 'sedan', color = 0x8a8f99) {
  if (kind === 'truck') {
    const g = new THREE.Group();
    const paint = mats.paint(color, { roughness: 0.3, metalness: 0.4 });
    const boxC = buildShell(
      {
        stations: 40,
        profile: {
          z: [0.8, 1.2, 1.8, 2.2, 2.4],
          w: [0.92, 0.94, 0.93, 0.88, 0.8],
          yTop: [2.1, 2.14, 2.1, 1.9, 1.2],
          wTop: [0.82, 0.86, 0.84, 0.78, 0.66],
          yBelt: [1.1, 1.12, 1.1, 1.0, 0.86],
          yFloor: [0.5, 0.48, 0.48, 0.52, 0.6],
          yRocker: [0.54, 0.52, 0.52, 0.56, 0.64],
          crown: [0.0, 0.01, 0.008, 0.0, 0.0],
        },
        arches: [],
        glass: { side: [1.3, 2.05], front: [2.1, 2.35] },
        trim: true,
      },
      paint,
      mats
    );
    g.add(boxC.group);
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.9, 3.0), mats.white);
    cargo.position.set(0, 1.55, -1.05);
    cargo.castShadow = true;
    g.add(cargo);
    const wheels = [];
    [[0.9, 1.45], [-0.9, 1.45], [0.9, -1.5], [-0.9, -1.5]].forEach(([x, z]) => {
      const kit = buildWheelKit(mats, { r: 0.42, w: 0.26, rimR: 0.28, spokes: 5, rimMat: mats.rimDark });
      const holder = new THREE.Group();
      holder.position.set(x, 0.42, z);
      holder.rotation.y = x < 0 ? Math.PI : 0;
      holder.add(kit.pivot);
      kit.pivot.position.set(0, 0, 0);
      kit.flip = Math.sign(x) || 1;
      g.add(holder);
      wheels.push(kit);
    });
    return { group: g, wheels, length: 5.6, width: 2.1, setBrake: () => {} };
  }

  const spec = TRAFFIC[kind] || TRAFFIC.sedan;
  const paint = mats.paint(color, { roughness: 0.26, metalness: 0.5 });
  const shell = buildShell(spec, paint, mats);
  const wheels = wheelsFor(shell, mats, spec.wheels, mats.rimDark);
  [1, -1].forEach((s) => {
    const hl = new THREE.Mesh(shell.patch(spec.profile.z[spec.profile.z.length - 3], spec.profile.z[spec.profile.z.length - 1] - 0.02, 14, 24, s, 0.006), mats.headlight);
    shell.group.add(hl);
    const tl = new THREE.Mesh(shell.patch(spec.profile.z[1] + 0.02, spec.profile.z[0] + 0.06, 14, 24, s, 0.006), mats.taillight);
    shell.group.add(tl);
  });
  return {
    group: shell.group,
    wheels,
    length: spec.size.length,
    width: spec.size.width,
    setBrake: () => {},
  };
}

/* --------------------------------------------------------------- shared */

export function spinWheels(car, distance) {
  for (const w of car.wheels) w.spin.rotation.x += distance / Math.max(0.1, w.radius);
}

export function steerWheels(car, angle) {
  for (const w of car.wheels) if (w.front) w.pivot.rotation.y = (w.flip ?? 1) * angle;
}
