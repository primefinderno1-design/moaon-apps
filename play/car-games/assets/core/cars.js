import * as THREE from '../../libs/three.module.min.js';
import {
  boxPart,
  cylPart,
  sphPart,
  mergeGeos,
  meshOf,
  loftSections,
  addGlow,
  makeCanvas,
  glowTexture,
  canvasTex,
  rand,
} from './util.js';

/* ------------------------------------------------------------ materials */

export function carMaterials(envMap) {
  const paint = (color, opts = {}) =>
    new THREE.MeshPhysicalMaterial({
      color,
      metalness: opts.metalness ?? 0.52,
      roughness: opts.roughness ?? 0.26,
      clearcoat: opts.clearcoat ?? 0.95,
      clearcoatRoughness: opts.clearcoatRoughness ?? 0.09,
      envMap,
      envMapIntensity: opts.env ?? 1.05,
      side: THREE.DoubleSide,
    });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x08121e,
    metalness: 0.35,
    roughness: 0.12,
    transparent: true,
    opacity: 0.88,
    envMap,
    envMapIntensity: 0.75,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    side: THREE.DoubleSide,
  });
  return {
    paint,
    glass,
    rubber: new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.95, metalness: 0.04, side: THREE.DoubleSide }),
    tread: new THREE.MeshStandardMaterial({ color: 0x191b1f, roughness: 0.96, metalness: 0.03 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xd6dbe4, metalness: 0.92, roughness: 0.22, envMap, envMapIntensity: 2.1 }),
    rimDark: new THREE.MeshStandardMaterial({ color: 0x6a7078, metalness: 0.9, roughness: 0.26, envMap, envMapIntensity: 1.8 }),
    rimGold: new THREE.MeshStandardMaterial({ color: 0xd9a544, metalness: 1, roughness: 0.2, envMap, envMapIntensity: 2.2 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xeaf0f8, metalness: 1, roughness: 0.07, envMap, envMapIntensity: 2.3 }),
    carbon: new THREE.MeshStandardMaterial({ color: 0x16181d, metalness: 0.62, roughness: 0.26, envMap, envMapIntensity: 1.25 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x111318, metalness: 0.32, roughness: 0.58, envMap }),
    steel: new THREE.MeshStandardMaterial({ color: 0x878d98, metalness: 1, roughness: 0.3, envMap, envMapIntensity: 1.1 }),
    disc: new THREE.MeshStandardMaterial({ color: 0x767c86, metalness: 0.9, roughness: 0.5, envMap }),
    caliper: new THREE.MeshStandardMaterial({ color: 0xe02424, metalness: 0.55, roughness: 0.35, envMap }),
    headlight: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d6, emissiveIntensity: 3.6, metalness: 0.1, roughness: 0.12 }),
    taillight: new THREE.MeshStandardMaterial({ color: 0x4a070a, emissive: 0xff1220, emissiveIntensity: 1.1, metalness: 0.2, roughness: 0.3 }),
    amber: new THREE.MeshStandardMaterial({ color: 0x6b3400, emissive: 0xff9a1a, emissiveIntensity: 1.5, roughness: 0.3 }),
    neon: (color) => new THREE.MeshBasicMaterial({ color }),
    lightBlue: new THREE.MeshStandardMaterial({ color: 0x08203a, emissive: 0x2f8cff, emissiveIntensity: 0, metalness: 0.2, roughness: 0.2 }),
    lightRed: new THREE.MeshStandardMaterial({ color: 0x3a0307, emissive: 0xff1f38, emissiveIntensity: 0, metalness: 0.2, roughness: 0.2 }),
    housing: new THREE.MeshStandardMaterial({ color: 0x0a0c10, metalness: 0.7, roughness: 0.3, envMap, envMapIntensity: 1.1 }),
  };
}

/* ----------------------------------------------------------- shared bits */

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

/** soft blob shadow that sits on the road under the car */
export function makeContactShadow(w = 2.2, l = 4.6, opacity = 0.62) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, l),
    new THREE.MeshBasicMaterial({
      map: shadowTexture(),
      transparent: true,
      opacity,
      depthWrite: false,
      color: 0x000000,
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  return m;
}

export function buildWheel(mats, o = {}) {
  const r = o.r ?? 0.36;
  const w = o.w ?? 0.28;
  const rimR = o.rimR ?? r * 0.62;
  const monster = !!o.monster;
  const pivot = new THREE.Group();
  const spin = new THREE.Group();
  pivot.add(spin);

  const prof = [
    [rimR * 1.01, -w * 0.5],
    [r * 0.72, -w * 0.5],
    [r * 0.94, -w * 0.34],
    [r, -w * 0.16],
    [r * 1.005, 0],
    [r, w * 0.16],
    [r * 0.94, w * 0.34],
    [r * 0.72, w * 0.5],
    [rimR * 1.01, w * 0.5],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const tg = new THREE.LatheGeometry(prof, 30);
  tg.rotateZ(Math.PI / 2);
  const tyre = new THREE.Mesh(tg, mats.rubber);
  tyre.castShadow = true;
  tyre.receiveShadow = true;
  spin.add(tyre);

  if (monster) {
    const lugs = [];
    const n = 20;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      lugs.push(boxPart(w * 0.99, 0.1, 0.26, 0, Math.cos(a) * (r - 0.015), Math.sin(a) * (r - 0.015), a, i % 2 ? 0.26 : -0.26, 0));
    }
    const lm = new THREE.Mesh(mergeGeos(lugs), mats.tread);
    lm.castShadow = true;
    spin.add(lm);
  }

  const rimItems = [];
  rimItems.push(cylPart(rimR * 0.99, rimR * 0.99, w * 0.58, 26, 0, 0, 0, 0, 0, Math.PI / 2));
  const lipM = new THREE.Matrix4().makeTranslation(w * 0.34, 0, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
  rimItems.push({ geo: new THREE.TorusGeometry(rimR * 0.93, monster ? 0.035 : 0.022, 8, 28), matrix: lipM });
  const spokes = o.spokes ?? (monster ? 8 : 5);
  const spokeW = monster ? 0.11 : 0.07;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const len = rimR * 0.9;
    rimItems.push(boxPart(0.1, spokeW, len, w * 0.35, Math.cos(a) * len * 0.48, Math.sin(a) * len * 0.48, a, 0, 0));
  }
  rimItems.push(cylPart(rimR * 0.26, rimR * 0.3, 0.06, 16, w * 0.37, 0, 0, 0, 0, Math.PI / 2));
  rimItems.push(cylPart(rimR * 0.1, rimR * 0.1, 0.02, 10, w * 0.4, 0, 0, 0, 0, Math.PI / 2));
  if (monster) rimItems.push(cylPart(rimR * 0.62, rimR * 0.62, 0.12, 18, w * 0.3, 0, 0, 0, 0, Math.PI / 2));
  const rim = new THREE.Mesh(mergeGeos(rimItems), o.rimMat || mats.rim);
  rim.castShadow = true;
  spin.add(rim);

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.8, rimR * 0.8, 0.035, 20), mats.disc);
  disc.rotation.z = Math.PI / 2;
  disc.position.x = -w * 0.02;
  spin.add(disc);
  const cal = new THREE.Mesh(new THREE.BoxGeometry(0.07, rimR * 0.52, rimR * 0.3), mats.caliper);
  cal.position.set(-w * 0.06, rimR * 0.46, 0);
  pivot.add(cal);

  return { pivot, spin, radius: r, width: w };
}

function fenderArch(paintMat, darkMat, x, y, z, radius = 0.44, side = 1) {
  const g = new THREE.Group();
  const well = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.5, 20, 0, Math.PI), darkMat);
  well.rotation.y = (side * Math.PI) / 2;
  well.position.set(x + side * 0.004, y, z);
  g.add(well);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.022, 6, 26, Math.PI), paintMat);
  lip.rotation.set(0, Math.PI / 2, 0);
  lip.position.set(x + side * 0.02, y, z);
  lip.castShadow = true;
  g.add(lip);
  return g;
}

function sidePanelGeo(points, side) {
  const shape = new THREE.Shape();
  const pts = side > 0 ? points : points.map(([z, y]) => [-z, y]);
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateY((side * Math.PI) / 2);
  return geo;
}

function textTexture(text, fg, w = 512, h = 128, font = 'bold 90px system-ui') {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.font = font;
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 4);
  return canvasTex(c, 1, 1);
}

function helixGeometry(radius, turns, height, tube = 0.02, seg = 80) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const a = t * Math.PI * 2 * turns;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, t * height - height / 2, Math.sin(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, seg, tube, 6, false);
}

export function makeLightPool(color, w, len) {
  const tex = glowTexture();
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat);
  m.rotation.x = -Math.PI / 2;
  m.scale.set(1, 1.6, 1);
  return m;
}

/** shared tail-light rig so brake / nitro can drive every car the same way */
function tailRig(group, mats, opts) {
  const { w = 1.1, y = 0.66, z = -2.24, glowSize = 0.9 } = opts;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.075, 0.05), mats.taillight);
  tail.position.set(0, y, z);
  group.add(tail);
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.92, 0.035, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xff2233, transparent: true, opacity: 0.9 })
  );
  bar.position.set(0, y + 0.075, z + 0.01);
  group.add(bar);
  const glow = addGlow(group, 0xff2130, glowSize, 0, y, z - 0.08, 0.14);
  glow.scale.set(1.35, 0.45, 1);
  return {
    set(on, boost = 0) {
      mats.taillight.emissiveIntensity = on ? 3.2 : 1.0 + boost;
      glow.material.opacity = on ? 0.42 : 0.14 + boost * 0.1;
      glow.scale.set(on ? 1.55 : 1.35, on ? 0.6 : 0.45, 1);
      bar.material.opacity = on ? 1 : 0.85;
    },
  };
}

/* ------------------------------------------------------------- sports car */

export function buildSportCar(mats, color = 0xd21f2c) {
  const g = new THREE.Group();
  const paint = mats.paint(color);
  const carbon = mats.carbon;

  // wedge profile: long low nose, wide rear haunches, narrow waist at the doors
  const secs = [
    { z: -2.26, w: 0.62, y0: 0.3, y1: 0.66, p: 0.72 },
    { z: -2.12, w: 0.86, y0: 0.22, y1: 0.74, p: 0.6 },
    { z: -1.88, w: 0.95, y0: 0.18, y1: 0.79, p: 0.55 },
    { z: -1.5, w: 0.97, y0: 0.17, y1: 0.8, p: 0.52 },
    { z: -0.95, w: 0.9, y0: 0.17, y1: 0.78, p: 0.52 },
    { z: -0.3, w: 0.84, y0: 0.17, y1: 0.74, p: 0.52 },
    { z: 0.5, w: 0.85, y0: 0.17, y1: 0.7, p: 0.52 },
    { z: 1.2, w: 0.9, y0: 0.18, y1: 0.63, p: 0.52 },
    { z: 1.76, w: 0.88, y0: 0.19, y1: 0.56, p: 0.56 },
    { z: 2.06, w: 0.78, y0: 0.2, y1: 0.48, p: 0.66 },
    { z: 2.24, w: 0.58, y0: 0.22, y1: 0.4, p: 0.82 },
  ];
  const hull = new THREE.Mesh(loftSections(secs, 36), paint);
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  const cabSecs = [
    { z: -1.5, w: 0.42, y0: 0.6, y1: 0.66, p: 0.85 },
    { z: -1.2, w: 0.62, y0: 0.6, y1: 0.84, p: 0.56 },
    { z: -0.72, w: 0.7, y0: 0.6, y1: 0.93, p: 0.46 },
    { z: -0.12, w: 0.71, y0: 0.6, y1: 0.97, p: 0.44 },
    { z: 0.4, w: 0.7, y0: 0.6, y1: 0.9, p: 0.46 },
    { z: 0.78, w: 0.64, y0: 0.6, y1: 0.78, p: 0.58 },
    { z: 0.96, w: 0.48, y0: 0.6, y1: 0.68, p: 0.85 },
  ];
  // the greenhouse itself is glass, with a painted roof skin and pillars on top
  const cabin = new THREE.Mesh(loftSections(cabSecs, 26), mats.glass);
  cabin.castShadow = true;
  g.add(cabin);
  const roofSkin = [];
  roofSkin.push(boxPart(0.62, 0.035, 0.86, 0, 1.0, -0.28));
  roofSkin.push(boxPart(0.5, 0.035, 0.3, 0, 0.98, -0.9, -0.16, 0, 0));
  roofSkin.push(boxPart(0.06, 0.06, 1.16, 0.6, 0.9, -0.35));
  roofSkin.push(boxPart(0.06, 0.06, 1.16, -0.6, 0.9, -0.35));
  roofSkin.push(boxPart(0.055, 0.16, 0.06, 0.55, 0.85, 0.42, 0.5, 0, 0));
  roofSkin.push(boxPart(0.055, 0.16, 0.06, -0.55, 0.85, 0.42, -0.5, 0, 0));
  roofSkin.push(boxPart(0.06, 0.2, 0.08, 0.55, 0.78, -0.9));
  roofSkin.push(boxPart(0.06, 0.2, 0.08, -0.55, 0.78, -0.9));
  const roofMesh = meshOf(roofSkin, paint);
  roofMesh.castShadow = true;
  g.add(roofMesh);
  // roof scoop
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.26), carbon);
  roof.position.set(0, 1.03, -0.42);
  roof.rotation.x = -0.12;
  g.add(roof);

  const slats = [];
  for (let i = 0; i < 4; i++) slats.push(boxPart(0.66, 0.02, 0.14, 0, 0.81, -1.55 - i * 0.16, -0.12, 0, 0));
  g.add(meshOf(slats, mats.glass));

  const aero = [];
  aero.push(boxPart(1.76, 0.05, 0.44, 0, 0.14, 2.06));
  aero.push(boxPart(0.14, 0.1, 0.52, 0.87, 0.19, 2.02));
  aero.push(boxPart(0.14, 0.1, 0.52, -0.87, 0.19, 2.02));
  aero.push(boxPart(0.1, 0.1, 1.85, 0.9, 0.16, -0.1));
  aero.push(boxPart(0.1, 0.1, 1.85, -0.9, 0.16, -0.1));
  aero.push(boxPart(1.52, 0.2, 0.22, 0, 0.23, -2.18));
  for (let i = 0; i < 5; i++) aero.push(boxPart(0.05, 0.2, 0.3, -0.6 + i * 0.3, 0.23, -2.2));
  aero.push(boxPart(0.05, 0.14, 0.46, 0.875, 0.5, -1.18));
  aero.push(boxPart(0.05, 0.14, 0.46, -0.875, 0.5, -1.18));
  // canards
  aero.push(boxPart(0.3, 0.02, 0.16, 0.86, 0.42, 1.86, 0, -0.2, 0));
  aero.push(boxPart(0.3, 0.02, 0.16, -0.86, 0.42, 1.86, 0, 0.2, 0));
  g.add(meshOf(aero, carbon));

  // rear wing
  const wing = [];
  wing.push(boxPart(1.46, 0.045, 0.34, 0, 0.92, -2.02, -0.12, 0, 0));
  wing.push(boxPart(0.03, 0.1, 0.38, 0.73, 0.93, -2.02));
  wing.push(boxPart(0.03, 0.1, 0.38, -0.73, 0.93, -2.02));
  wing.push(boxPart(0.045, 0.15, 0.1, 0.44, 0.85, -2.0));
  wing.push(boxPart(0.045, 0.15, 0.1, -0.44, 0.85, -2.0));
  g.add(meshOf(wing, carbon));

  [1, -1].forEach((s) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.05), carbon);
    arm.position.set(s * 0.84, 0.87, 0.62);
    g.add(arm);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), paint);
    shell.scale.set(0.75, 0.55, 1.25);
    shell.position.set(s * 0.99, 0.9, 0.63);
    g.add(shell);
    const glassMirror = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.09), mats.glass);
    glassMirror.position.set(s * 1.0, 0.91, 0.7);
    glassMirror.rotation.y = s * Math.PI * 0.5;
    g.add(glassMirror);
  });

  [1, -1].forEach((s) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.14), mats.housing);
    housing.position.set(s * 0.53, 0.56, 2.13);
    housing.rotation.y = s * 0.26;
    housing.rotation.x = -0.2;
    g.add(housing);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.03), mats.headlight);
    led.position.set(s * 0.53, 0.565, 2.2);
    led.rotation.y = s * 0.26;
    led.rotation.x = -0.2;
    g.add(led);
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.03), mats.headlight);
    drl.position.set(s * 0.4, 0.55, 2.19);
    g.add(drl);
    addGlow(g, 0xfff2d0, 0.8, s * 0.54, 0.57, 2.26, 0.35);
  });

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.14, 0.06), mats.housing);
  grille.position.set(0, 0.3, 2.24);
  g.add(grille);

  const tail = tailRig(g, mats, { w: 1.12, y: 0.66, z: -2.24, glowSize: 1.0 });

  const exhaust = [];
  [1, -1].forEach((s) => {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.15, 14), mats.chrome);
    ex.rotation.x = Math.PI / 2;
    ex.position.set(s * 0.26, 0.31, -2.2);
    g.add(ex);
    exhaust.push(new THREE.Vector3(s * 0.26, 0.31, -2.34));
  });

  [1, -1].forEach((sd) => {
    [1.42, -1.42].forEach((z) => {
      g.add(fenderArch(paint, mats.plastic, sd * 0.9, 0.35, z, 0.4, sd));
    });
  });

  const wheels = [];
  [
    [0.87, 1.42, true],
    [-0.87, 1.42, true],
    [0.89, -1.42, false],
    [-0.89, -1.42, false],
  ].forEach(([x, z, front]) => {
    const w = buildWheel(mats, { r: 0.41, w: front ? 0.28 : 0.36, rimR: 0.315, spokes: 5, monster: false });
    w.pivot.position.set(x, 0.41, z);
    w.front = front;
    g.add(w.pivot);
    wheels.push(w);
  });

  const pool = makeLightPool(0xfff0c0, 3.6, 6);
  pool.position.set(0, 0.02, 4.0);
  pool.material.opacity = 0.07;
  g.add(pool);

  return {
    id: 'sport',
    group: g,
    wheels,
    mats: { paint, tail: mats.taillight },
    tailGlow: null,
    pool,
    exhaust,
    length: 4.5,
    width: 2.0,
    height: 1.05,
    wheelbase: 2.84,
    setBrake: (on) => tail.set(on),
    setLights: (on) => (mats.headlight.emissiveIntensity = on ? 3.6 : 0.4),
    update: (t, speed) => {},
  };
}

/* --------------------------------------------------------------- formula */

export function buildFormulaCar(mats, color = 0xe8b53a) {
  const g = new THREE.Group();
  const paint = mats.paint(color, { metalness: 0.7, roughness: 0.2, env: 1.35 });
  const carbon = mats.carbon;
  const accent = mats.paint(0x101216, { metalness: 0.5, roughness: 0.3 });

  // monocoque
  const secs = [
    { z: -2.3, w: 0.2, y0: 0.24, y1: 0.44, p: 0.7 },
    { z: -1.9, w: 0.26, y0: 0.22, y1: 0.52, p: 0.66 },
    { z: -1.35, w: 0.3, y0: 0.2, y1: 0.58, p: 0.62 },
    { z: -0.7, w: 0.33, y0: 0.19, y1: 0.62, p: 0.6 },
    { z: 0.0, w: 0.35, y0: 0.19, y1: 0.64, p: 0.6 },
    { z: 0.65, w: 0.31, y0: 0.2, y1: 0.56, p: 0.62 },
    { z: 1.25, w: 0.24, y0: 0.21, y1: 0.46, p: 0.66 },
    { z: 1.85, w: 0.17, y0: 0.22, y1: 0.38, p: 0.7 },
    { z: 2.34, w: 0.1, y0: 0.23, y1: 0.33, p: 0.8 },
  ];
  const hull = new THREE.Mesh(loftSections(secs, 26), paint);
  hull.castShadow = true;
  g.add(hull);

  // sidepods
  const pods = [];
  [1, -1].forEach((s) => {
    pods.push(boxPart(0.34, 0.36, 1.5, s * 0.44, 0.4, -0.35, 0, 0, 0));
    pods.push(boxPart(0.3, 0.2, 0.6, s * 0.46, 0.44, 0.72, 0, 0, 0));
    pods.push(boxPart(0.05, 0.22, 1.2, s * 0.6, 0.44, -0.4, 0, 0, 0));
  });
  const podMesh = meshOf(pods, paint);
  podMesh.castShadow = true;
  g.add(podMesh);
  const podInner = [];
  [1, -1].forEach((s) => podInner.push(boxPart(0.03, 0.26, 1.35, s * 0.615, 0.42, -0.4)));
  g.add(meshOf(podInner, accent));

  // cockpit + engine cover
  const cockpit = new THREE.Mesh(
    loftSections(
      [
        { z: -0.4, w: 0.3, y0: 0.6, y1: 0.68, p: 0.8 },
        { z: -0.15, w: 0.33, y0: 0.6, y1: 0.86, p: 0.6 },
        { z: 0.15, w: 0.33, y0: 0.6, y1: 0.88, p: 0.6 },
        { z: 0.45, w: 0.3, y0: 0.6, y1: 0.72, p: 0.7 },
      ],
      20
    ),
    accent
  );
  g.add(cockpit);
  // driver helmet
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mats.paint(0xf2f4f8, { metalness: 0.2, roughness: 0.35 }));
  helmet.position.set(0, 0.83, -0.02);
  helmet.scale.set(1, 1.05, 1.1);
  g.add(helmet);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.152, 16, 10, 0, Math.PI, 0.7, 0.9), mats.glass);
  visor.position.copy(helmet.position);
  visor.scale.copy(helmet.scale);
  g.add(visor);
  // halo
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 8, 22, Math.PI * 1.1), carbon);
  halo.position.set(0, 0.86, 0.02);
  halo.rotation.set(Math.PI / 2, 0, Math.PI * 0.44);
  g.add(halo);
  const haloPost = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.34, 8), carbon);
  haloPost.position.set(0, 0.76, 0.34);
  g.add(haloPost);
  // airbox
  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.42), paint);
  airbox.position.set(0, 0.92, -0.42);
  g.add(airbox);
  const intake = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.05), mats.housing);
  intake.position.set(0, 0.98, -0.62);
  g.add(intake);

  // front wing
  const fw = [];
  fw.push(boxPart(1.86, 0.045, 0.4, 0, 0.16, 2.24));
  fw.push(boxPart(1.78, 0.035, 0.22, 0, 0.24, 2.34, -0.12, 0, 0));
  fw.push(boxPart(0.05, 0.22, 0.46, 0.92, 0.24, 2.26));
  fw.push(boxPart(0.05, 0.22, 0.46, -0.92, 0.24, 2.26));
  fw.push(boxPart(0.04, 0.1, 0.3, 0.6, 0.33, 2.2));
  fw.push(boxPart(0.04, 0.1, 0.3, -0.6, 0.33, 2.2));
  const fwm = meshOf(fw, carbon);
  fwm.castShadow = true;
  g.add(fwm);

  // nose tip + camera pod
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 12), paint);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.28, 2.5);
  g.add(nose);
  const cam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.2), accent);
  cam.position.set(0, 0.4, 1.95);
  g.add(cam);

  // rear wing
  const rw = [];
  rw.push(boxPart(1.02, 0.05, 0.34, 0, 1.0, -2.16, -0.1, 0, 0));
  rw.push(boxPart(1.0, 0.04, 0.18, 0, 1.1, -2.28, -0.2, 0, 0));
  rw.push(boxPart(0.045, 0.42, 0.5, 0.5, 0.86, -2.2));
  rw.push(boxPart(0.045, 0.42, 0.5, -0.5, 0.86, -2.2));
  rw.push(boxPart(0.035, 0.28, 0.16, 0, 0.82, -2.18));
  g.add(meshOf(rw, carbon));
  // beam wing + diffuser
  const diff = [];
  diff.push(boxPart(0.9, 0.05, 0.3, 0, 0.42, -2.1));
  diff.push(boxPart(1.5, 0.04, 0.42, 0, 0.14, -1.95));
  [1, -1].forEach((s) => {
    diff.push(boxPart(0.06, 0.28, 0.44, s * 0.36, 0.28, -2.0));
    diff.push(boxPart(0.05, 0.2, 0.4, s * 0.72, 0.26, -1.92));
  });
  g.add(meshOf(diff, carbon));

  // floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 2.6), accent);
  floor.position.set(0, 0.14, -0.3);
  g.add(floor);

  // suspension arms
  const arms = [];
  [
    [1.6, 0.42, true],
    [-1.6, 0.42, true],
    [-1.62, 0.5, false],
    [1.62, 0.5, false],
  ].forEach(([z, y]) => {
    [1, -1].forEach((s) => {
      arms.push(cylPart(0.026, 0.026, 0.72, 6, s * 0.42, y, z, 0, 0, Math.PI / 2 + s * 0.12));
      arms.push(cylPart(0.026, 0.026, 0.7, 6, s * 0.42, y + 0.2, z, 0, 0, Math.PI / 2 + s * 0.12));
    });
  });
  g.add(meshOf(arms, carbon));

  // lights (F1 uses small LEDs on the wing)
  [1, -1].forEach((s) => {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.03), mats.headlight);
    led.position.set(s * 0.1, 0.2, 2.42);
    g.add(led);
  });
  const tail = tailRig(g, mats, { w: 0.5, y: 1.02, z: -2.34, glowSize: 0.7 });
  // rain light
  const rain = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.05), mats.taillight);
  rain.position.set(0, 0.62, -2.34);
  g.add(rain);

  const exhaust = [new THREE.Vector3(0, 0.56, -2.3)];

  const wheels = [];
  [
    [0.82, 1.6, true, 0.34],
    [-0.82, 1.6, true, 0.34],
    [0.84, -1.6, false, 0.42],
    [-0.84, -1.6, false, 0.42],
  ].forEach(([x, z, front, ww]) => {
    const w = buildWheel(mats, { r: front ? 0.34 : 0.37, w: ww, rimR: front ? 0.22 : 0.24, spokes: 5, rimMat: mats.rimDark });
    w.pivot.position.set(x, front ? 0.34 : 0.37, z);
    w.front = front;
    g.add(w.pivot);
    wheels.push(w);
    // aero cover ring
    const cover = new THREE.Mesh(new THREE.TorusGeometry(front ? 0.25 : 0.27, 0.02, 6, 20), carbon);
    cover.rotation.y = Math.PI / 2;
    cover.position.set(x + Math.sign(x) * ww * 0.5, front ? 0.34 : 0.37, z);
    g.add(cover);
  });

  return {
    id: 'formula',
    group: g,
    wheels,
    mats: { paint, tail: mats.taillight },
    tailGlow: null,
    exhaust,
    length: 5.1,
    width: 1.9,
    height: 1.18,
    wheelbase: 3.2,
    setBrake: (on) => tail.set(on),
    setLights: (on) => (mats.headlight.emissiveIntensity = on ? 3.6 : 0.4),
    update: () => {},
  };
}

/* --------------------------------------------------------------- drifter */

export function buildDrifter(mats, color = 0x22d3c5) {
  const g = new THREE.Group();
  const paint = mats.paint(color, { metalness: 0.45, roughness: 0.3 });
  const carbon = mats.carbon;

  const secs = [
    { z: -2.2, w: 0.72, y0: 0.3, y1: 0.66, p: 0.8 },
    { z: -2.02, w: 0.95, y0: 0.22, y1: 0.72, p: 0.66 },
    { z: -1.7, w: 1.0, y0: 0.2, y1: 0.74, p: 0.6 },
    { z: -1.1, w: 0.98, y0: 0.19, y1: 0.74, p: 0.58 },
    { z: -0.2, w: 0.95, y0: 0.18, y1: 0.72, p: 0.58 },
    { z: 0.7, w: 0.96, y0: 0.18, y1: 0.7, p: 0.58 },
    { z: 1.4, w: 0.98, y0: 0.19, y1: 0.66, p: 0.6 },
    { z: 1.95, w: 0.94, y0: 0.21, y1: 0.6, p: 0.66 },
    { z: 2.2, w: 0.78, y0: 0.25, y1: 0.48, p: 0.78 },
  ];
  const hull = new THREE.Mesh(loftSections(secs, 32), paint);
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  const cab = [
    { z: -1.5, w: 0.56, y0: 0.68, y1: 0.75, p: 0.8 },
    { z: -1.2, w: 0.72, y0: 0.68, y1: 0.92, p: 0.6 },
    { z: -0.5, w: 0.78, y0: 0.68, y1: 0.98, p: 0.55 },
    { z: 0.12, w: 0.78, y0: 0.68, y1: 0.96, p: 0.55 },
    { z: 0.62, w: 0.7, y0: 0.68, y1: 0.82, p: 0.62 },
    { z: 0.82, w: 0.52, y0: 0.68, y1: 0.72, p: 0.8 },
  ];
  // glass greenhouse + painted roof skin & pillars
  const cabin = new THREE.Mesh(loftSections(cab, 24), mats.glass);
  cabin.castShadow = true;
  g.add(cabin);
  const roofSkin = [];
  roofSkin.push(boxPart(0.72, 0.035, 0.95, 0, 0.99, -0.45));
  roofSkin.push(boxPart(0.58, 0.035, 0.36, 0, 0.96, -1.15, 0.18, 0, 0));
  roofSkin.push(boxPart(0.07, 0.07, 1.3, 0.7, 0.88, -0.45));
  roofSkin.push(boxPart(0.07, 0.07, 1.3, -0.7, 0.88, -0.45));
  roofSkin.push(boxPart(0.06, 0.2, 0.07, 0.66, 0.8, 0.44, 0.55, 0, 0));
  roofSkin.push(boxPart(0.06, 0.2, 0.07, -0.66, 0.8, 0.44, -0.55, 0, 0));
  roofSkin.push(boxPart(0.07, 0.24, 0.09, 0.66, 0.76, -1.15));
  roofSkin.push(boxPart(0.07, 0.24, 0.09, -0.66, 0.76, -1.15));
  const roofMesh = meshOf(roofSkin, paint);
  roofMesh.castShadow = true;
  g.add(roofMesh);

  // wide arches + skirts
  [1, -1].forEach((sd) => {
    [1.42, -1.4].forEach((z) => {
      g.add(fenderArch(paint, mats.plastic, sd * 1.0, 0.36, z, 0.45, sd));
    });
  });
  const skirts = [];
  [1, -1].forEach((s) => {
    skirts.push(boxPart(0.14, 0.14, 2.3, s * 1.0, 0.2, -0.05));
    skirts.push(boxPart(0.05, 0.26, 0.6, s * 1.02, 0.3, 0.95));
  });
  skirts.push(boxPart(1.9, 0.07, 0.5, 0, 0.15, 2.1));
  skirts.push(boxPart(1.7, 0.05, 0.4, 0, 0.13, -2.1));
  g.add(meshOf(skirts, carbon));

  // big rear wing on tall struts
  const wing = [];
  wing.push(boxPart(1.8, 0.055, 0.42, 0, 1.18, -1.98, -0.14, 0, 0));
  wing.push(boxPart(0.045, 0.34, 0.44, 0.89, 1.06, -1.98));
  wing.push(boxPart(0.045, 0.34, 0.44, -0.89, 1.06, -1.98));
  wing.push(boxPart(0.06, 0.5, 0.09, 0.42, 0.92, -1.96));
  wing.push(boxPart(0.06, 0.5, 0.09, -0.42, 0.92, -1.96));
  const wingMesh = meshOf(wing, carbon);
  wingMesh.castShadow = true;
  g.add(wingMesh);
  // neon edge on the wing
  const wingNeon = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.02, 0.03), mats.neon(0x33fff0));
  wingNeon.position.set(0, 1.22, -2.18);
  g.add(wingNeon);

  // headlight strips (modern LED signature)
  [1, -1].forEach((s) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.055, 0.05), mats.headlight);
    strip.position.set(s * 0.55, 0.55, 2.16);
    strip.rotation.y = s * 0.16;
    g.add(strip);
    addGlow(g, 0xe8f4ff, 0.85, s * 0.55, 0.56, 2.24, 0.32);
  });
  const tail = tailRig(g, mats, { w: 1.64, y: 0.62, z: -2.2, glowSize: 1.1 });

  const exhaust = [];
  [0.34, -0.34].forEach((x) => {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.16, 14), mats.chrome);
    ex.rotation.x = Math.PI / 2;
    ex.position.set(x, 0.32, -2.18);
    g.add(ex);
    exhaust.push(new THREE.Vector3(x, 0.32, -2.32));
  });

  // underglow
  const glowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 4.4),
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
  glowPlane.position.y = 0.06;
  g.add(glowPlane);

  const wheels = [];
  [
    [0.98, 1.42, true],
    [-0.98, 1.42, true],
    [1.0, -1.4, false],
    [-1.0, -1.4, false],
  ].forEach(([x, z, front]) => {
    const w = buildWheel(mats, { r: 0.39, w: front ? 0.32 : 0.4, rimR: 0.27, spokes: 6, rimMat: mats.rimDark });
    w.pivot.position.set(x, 0.39, z);
    w.front = front;
    g.add(w.pivot);
    wheels.push(w);
  });

  return {
    id: 'drifter',
    group: g,
    wheels,
    mats: { paint, tail: mats.taillight },
    tailGlow: null,
    exhaust,
    length: 4.6,
    width: 2.15,
    height: 1.24,
    wheelbase: 2.82,
    setBrake: (on) => tail.set(on),
    setLights: (on) => (mats.headlight.emissiveIntensity = on ? 3.6 : 0.4),
    update: (t, speed) => {
      glowPlane.material.opacity = 0.3 + Math.sin(t * 6) * 0.08 + Math.min(0.25, speed * 0.004);
    },
  };
}

/* ---------------------------------------------------------------- police */

export function buildPoliceCar(mats, color = 0xf4f6fa) {
  const g = new THREE.Group();
  const paint = mats.paint(color, { metalness: 0.4, roughness: 0.25 });
  const black = mats.paint(0x101318, { metalness: 0.45, roughness: 0.32 });

  const secs = [
    { z: -2.42, w: 0.62, y0: 0.44, y1: 0.72, p: 0.8 },
    { z: -2.3, w: 0.84, y0: 0.3, y1: 0.8, p: 0.68 },
    { z: -2.0, w: 0.9, y0: 0.24, y1: 0.87, p: 0.6 },
    { z: -1.5, w: 0.92, y0: 0.22, y1: 0.9, p: 0.58 },
    { z: -0.6, w: 0.92, y0: 0.22, y1: 0.88, p: 0.58 },
    { z: 0.5, w: 0.91, y0: 0.22, y1: 0.86, p: 0.58 },
    { z: 1.5, w: 0.9, y0: 0.24, y1: 0.82, p: 0.6 },
    { z: 2.12, w: 0.84, y0: 0.28, y1: 0.7, p: 0.68 },
    { z: 2.4, w: 0.64, y0: 0.34, y1: 0.56, p: 0.8 },
  ];
  const hull = new THREE.Mesh(loftSections(secs, 32), paint);
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  const cab = [
    { z: -1.52, w: 0.56, y0: 0.84, y1: 0.94, p: 0.75 },
    { z: -1.28, w: 0.68, y0: 0.84, y1: 1.3, p: 0.6 },
    { z: -0.9, w: 0.72, y0: 0.84, y1: 1.42, p: 0.55 },
    { z: -0.1, w: 0.73, y0: 0.84, y1: 1.45, p: 0.55 },
    { z: 0.45, w: 0.7, y0: 0.84, y1: 1.4, p: 0.58 },
    { z: 0.8, w: 0.62, y0: 0.84, y1: 1.16, p: 0.65 },
    { z: 0.97, w: 0.5, y0: 0.84, y1: 0.95, p: 0.8 },
  ];
  const cabin = new THREE.Mesh(loftSections(cab, 24), paint);
  cabin.castShadow = true;
  g.add(cabin);

  const sideWin = [[-1.2, 0.98], [-0.95, 1.3], [-0.15, 1.34], [0.62, 1.0]];
  [1, -1].forEach((s) => {
    const m = new THREE.Mesh(sidePanelGeo(sideWin, s), mats.glass);
    m.position.x = s * 0.745;
    g.add(m);
  });
  const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.54), mats.glass);
  wind.position.set(0, 1.15, 0.78);
  wind.rotation.x = -0.92;
  g.add(wind);
  const rear = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.5), mats.glass);
  rear.position.set(0, 1.13, -1.42);
  rear.rotation.set(0.9, Math.PI, 0);
  g.add(rear);

  const doorPts = [[-1.02, 0.32], [0.92, 0.32], [0.92, 0.76], [-1.02, 0.76]];
  const polTex = textTexture('POLICE', '#f4f6fa');
  [1, -1].forEach((s) => {
    const panel = new THREE.Mesh(sidePanelGeo(doorPts, s), black);
    panel.position.x = s * 0.945;
    g.add(panel);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.2),
      new THREE.MeshBasicMaterial({ map: polTex, transparent: true, depthWrite: false })
    );
    sign.position.set(s * 0.96, 0.56, -0.05);
    sign.rotation.y = s * (Math.PI / 2);
    g.add(sign);
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 0.07),
      new THREE.MeshBasicMaterial({ color: 0x0a0d12, transparent: true, opacity: 0.9 })
    );
    stripe.position.set(s * 0.94, 0.42, -0.1);
    stripe.rotation.y = s * (Math.PI / 2);
    g.add(stripe);
  });

  const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.3), mats.housing);
  barBase.position.set(0, 1.48, -0.1);
  g.add(barBase);
  const blue = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.26), mats.lightBlue);
  blue.position.set(-0.34, 1.55, -0.1);
  const red = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.26), mats.lightRed);
  red.position.set(0.34, 1.55, -0.1);
  g.add(blue, red);
  const blueGlow = addGlow(g, 0x2f8cff, 1.3, -0.34, 1.58, -0.1, 0);
  const redGlow = addGlow(g, 0xff2233, 1.3, 0.34, 1.58, -0.1, 0);
  blueGlow.scale.set(1.4, 0.8, 1);
  redGlow.scale.set(1.4, 0.8, 1);

  const bars = [];
  bars.push(boxPart(1.24, 0.075, 0.075, 0, 0.66, 2.34));
  bars.push(boxPart(1.24, 0.075, 0.075, 0, 0.38, 2.32));
  bars.push(boxPart(0.075, 0.42, 0.075, 0.48, 0.5, 2.36));
  bars.push(boxPart(0.075, 0.42, 0.075, -0.48, 0.5, 2.36));
  g.add(meshOf(bars, mats.chrome));
  const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 14), mats.housing);
  spot.rotation.x = Math.PI / 2;
  spot.position.set(0.66, 0.95, 0.8);
  g.add(spot);
  const spotLamp = new THREE.Mesh(new THREE.CircleGeometry(0.075, 14), mats.headlight);
  spotLamp.position.set(0.66, 0.95, 0.89);
  g.add(spotLamp);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.7, 6), mats.steel);
  ant.position.set(-0.58, 1.4, -1.15);
  g.add(ant);
  [1, -1].forEach((s) => {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), paint);
    shell.scale.set(0.8, 0.6, 1.2);
    shell.position.set(s * 0.98, 1.0, 0.62);
    g.add(shell);
  });

  [-1, 1].forEach((s) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.13, 0.12), mats.housing);
    housing.position.set(s * 0.6, 0.68, 2.3);
    housing.rotation.y = s * 0.1;
    g.add(housing);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.03), mats.headlight);
    lamp.position.set(s * 0.6, 0.68, 2.37);
    g.add(lamp);
    addGlow(g, 0xfff0cc, 0.6, s * 0.6, 0.68, 2.42, 0.35);
  });
  const tail = tailRig(g, mats, { w: 1.5, y: 0.76, z: -2.42, glowSize: 1.0 });

  const wheels = [];
  [
    [0.94, 1.5, true],
    [-0.94, 1.5, true],
    [0.96, -1.48, false],
    [-0.96, -1.48, false],
  ].forEach(([x, z, front]) => {
    const w = buildWheel(mats, { r: 0.36, w: 0.25, rimR: 0.265, spokes: 5, rimMat: mats.rimDark });
    w.pivot.position.set(x, 0.36, z);
    w.front = front;
    g.add(fenderArch(paint, mats.plastic, x > 0 ? 0.895 : -0.895, 0.34, z, 0.4, x > 0 ? 1 : -1));
    g.add(w.pivot);
    wheels.push(w);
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
    tailGlow: null,
    exhaust: [new THREE.Vector3(0.3, 0.34, -2.46), new THREE.Vector3(-0.3, 0.34, -2.46)],
    pool,
    length: 4.9,
    width: 2.0,
    height: 1.62,
    wheelbase: 2.98,
    setBrake: (on) => tail.set(on),
    setLights: (on) => (mats.headlight.emissiveIntensity = on ? 3.6 : 0.4),
    updateBar: (t, active = true) => {
      const phase = Math.floor(t * 6) % 2 === 0;
      mats.lightBlue.emissiveIntensity = active ? (phase ? 3 : 0.1) : 0;
      mats.lightRed.emissiveIntensity = active ? (phase ? 0.1 : 3) : 0;
      blueGlow.material.opacity = active ? (phase ? 0.8 : 0.06) : 0;
      redGlow.material.opacity = active ? (phase ? 0.06 : 0.8) : 0;
    },
    update: (t, speed, active = true) => {},
  };
}

/* --------------------------------------------------------- monster truck */

export function buildMonsterTruck(mats, color = 0x1f63d6) {
  const g = new THREE.Group();
  const paint = mats.paint(color, { roughness: 0.32, metalness: 0.44 });
  const chrome = mats.chrome;

  const secs = [
    { z: -0.95, w: 0.84, y0: 1.24, y1: 2.02, p: 0.62 },
    { z: -0.7, w: 0.9, y0: 1.24, y1: 2.36, p: 0.55 },
    { z: -0.25, w: 0.92, y0: 1.24, y1: 2.52, p: 0.5 },
    { z: 0.35, w: 0.91, y0: 1.24, y1: 2.52, p: 0.5 },
    { z: 0.62, w: 0.9, y0: 1.24, y1: 2.16, p: 0.55 },
    { z: 1.2, w: 0.91, y0: 1.24, y1: 2.06, p: 0.55 },
    { z: 1.95, w: 0.9, y0: 1.24, y1: 1.98, p: 0.6 },
    { z: 2.26, w: 0.8, y0: 1.32, y1: 1.88, p: 0.7 },
  ];
  const body = new THREE.Mesh(loftSections(secs, 28), paint);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const bed = [];
  bed.push(boxPart(1.72, 0.1, 1.5, 0, 1.46, -1.72));
  bed.push(boxPart(0.12, 0.62, 1.5, 0.85, 1.78, -1.72));
  bed.push(boxPart(0.12, 0.62, 1.5, -0.85, 1.78, -1.72));
  bed.push(boxPart(1.72, 0.62, 0.12, 0, 1.78, -2.44));
  bed.push(boxPart(0.06, 0.08, 1.5, 0.9, 2.1, -1.72));
  bed.push(boxPart(0.06, 0.08, 1.5, -0.9, 2.1, -1.72));
  g.add(meshOf(bed, paint));

  [1, -1].forEach((sd) => {
    [1.62, -1.62].forEach((z) => {
      g.add(fenderArch(mats.plastic, mats.plastic, sd * 1.04, 0.84, z, 0.99, sd));
    });
  });

  const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.56), mats.glass);
  wind.position.set(0, 2.28, 0.66);
  wind.rotation.x = -0.5;
  g.add(wind);
  [1, -1].forEach((s) => {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.5), mats.glass);
    side.rotation.y = s * (Math.PI / 2);
    side.position.set(s * 0.925, 2.2, -0.1);
    g.add(side);
  });
  const rear = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.46), mats.glass);
  rear.position.set(0, 2.22, -0.92);
  rear.rotation.set(0.22, Math.PI, 0);
  g.add(rear);

  const grill = meshOf(
    [boxPart(1.5, 0.46, 0.06, 0, 1.72, 2.29), boxPart(1.42, 0.06, 0.08, 0, 1.5, 2.31), boxPart(1.42, 0.06, 0.08, 0, 1.94, 2.31)],
    mats.housing
  );
  g.add(grill);
  g.add(meshOf([boxPart(2.0, 0.18, 0.22, 0, 1.42, 2.34), boxPart(1.3, 0.3, 0.14, 0, 1.58, 2.32)], mats.steel));

  const frame = [
    boxPart(0.16, 0.22, 5.0, 0.62, 1.16, 0),
    boxPart(0.16, 0.22, 5.0, -0.62, 1.16, 0),
    boxPart(1.44, 0.16, 0.18, 0, 1.16, 1.45),
    boxPart(1.44, 0.16, 0.18, 0, 1.16, -1.45),
    boxPart(1.44, 0.16, 0.18, 0, 1.16, 0),
  ];
  g.add(meshOf(frame, mats.steel));

  [1.62, -1.62].forEach((z) => {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.55, 12), mats.steel);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 0.86, z);
    g.add(axle);
    const diff = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), mats.steel);
    diff.position.set(0, 0.86, z);
    g.add(diff);
    const link1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.6, 8), mats.steel);
    link1.rotation.x = Math.PI / 2;
    link1.position.set(0.55, 1.0, z * 0.55);
    g.add(link1);
    const link2 = link1.clone();
    link2.position.x = -0.55;
    g.add(link2);
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 3.2, 10), mats.steel);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.set(0, 0.9, 0);
  g.add(shaft);

  [1, -1].forEach((sx) => {
    [1.6, -1.6].forEach((z) => {
      const shock = new THREE.Group();
      const bodyC = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.66, 12), mats.steel);
      bodyC.position.y = 0.36;
      shock.add(bodyC);
      const spring = new THREE.Mesh(helixGeometry(0.14, 7, 0.98, 0.021, 80), chrome);
      spring.position.y = 0.5;
      shock.add(spring);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.9, 8), chrome);
      rod.position.y = -0.06;
      shock.add(rod);
      shock.position.set(sx * 0.95, 0.86, z);
      shock.rotation.z = sx * -0.1;
      g.add(shock);
    });
  });

  const cage = [
    cylPart(0.042, 0.042, 1.78, 10, 0, 2.24, -2.32, 0, 0, Math.PI / 2),
    cylPart(0.042, 0.042, 1.78, 10, 0, 2.56, -1.5, 0, 0, Math.PI / 2),
    cylPart(0.042, 0.042, 0.86, 10, 0.86, 2.4, -1.91, Math.PI / 2, 0, 0),
    cylPart(0.042, 0.042, 0.86, 10, -0.86, 2.4, -1.91, Math.PI / 2, 0, 0),
    cylPart(0.042, 0.042, 0.34, 10, 0.86, 2.4, -2.32),
    cylPart(0.042, 0.042, 0.34, 10, -0.86, 2.4, -2.32),
    cylPart(0.042, 0.042, 0.34, 10, 0.86, 2.4, -1.5),
    cylPart(0.042, 0.042, 0.34, 10, -0.86, 2.4, -1.5),
  ];
  g.add(meshOf(cage, mats.steel));

  [-1, 1].forEach((s) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.08), mats.housing);
    housing.position.set(s * 0.6, 1.9, 2.28);
    g.add(housing);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.03), mats.headlight);
    lamp.position.set(s * 0.6, 1.9, 2.33);
    g.add(lamp);
    addGlow(g, 0xfff0cc, 1.15, s * 0.6, 1.9, 2.4, 0.4);
  });
  for (let i = 0; i < 4; i++) {
    const x = -0.52 + i * 0.35;
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 12), mats.headlight);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(x, 2.6, 0.96);
    g.add(pod);
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12), mats.housing);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(x, 2.6, 0.9);
    g.add(shroud);
    addGlow(g, 0xfff6dd, 0.7, x, 2.6, 1.02, 0.3);
  }
  const tail = tailRig(g, mats, { w: 1.42, y: 1.9, z: -2.5, glowSize: 1.0 });

  [0.52, -0.52].forEach((x) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 12), chrome);
    st.position.set(x, 2.36, -0.72);
    g.add(st);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 12), mats.housing);
    tip.position.set(x, 3.16, -0.72);
    g.add(tip);
  });

  const wheels = [];
  [
    [1.24, 1.62, true],
    [-1.24, 1.62, true],
    [1.24, -1.62, false],
    [-1.24, -1.62, false],
  ].forEach(([x, z, front]) => {
    const w = buildWheel(mats, { r: 0.86, w: 0.72, rimR: 0.42, monster: true, spokes: 8, rimMat: mats.rimDark });
    w.pivot.position.set(x, 0.86, z);
    w.front = front;
    g.add(w.pivot);
    wheels.push(w);
  });
  [1, -1].forEach((s) => {
    [1, -1].forEach((z) => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.03), mats.rubber);
      flap.position.set(s * 1.24, 0.46, z * 1.0 - z * 0.14);
      g.add(flap);
    });
  });

  return {
    id: 'monster',
    group: g,
    wheels,
    mats: { paint, tail: mats.taillight },
    tailGlow: null,
    exhaust: [new THREE.Vector3(0.52, 3.2, -0.72), new THREE.Vector3(-0.52, 3.2, -0.72)],
    length: 5.1,
    width: 3.0,
    height: 3.2,
    wheelbase: 3.24,
    setBrake: (on) => tail.set(on),
    setLights: (on) => (mats.headlight.emissiveIntensity = on ? 3.6 : 0.4),
    update: () => {},
  };
}

/* ------------------------------------------------------------ traffic cars */

export function buildTrafficCar(mats, kind = 'sedan', color = 0x8a8f99) {
  const g = new THREE.Group();
  const paint = mats.paint(color, { roughness: 0.3, metalness: 0.42, clearcoat: 0.9 });
  const glass = mats.glass;

  const addWheels = (list, r = 0.36) => {
    const ws = [];
    list.forEach(([x, z]) => {
      const w = buildWheel(mats, { r, w: 0.24, rimR: 0.2, spokes: 5, rimMat: mats.rimDark });
      w.pivot.position.set(x, r, z);
      g.add(w.pivot);
      ws.push(w);
    });
    return ws;
  };

  if (kind === 'truck') {
    const cab = new THREE.Mesh(
      loftSections(
        [
          { z: 0.9, w: 0.92, y0: 0.44, y1: 2.1, p: 0.55 },
          { z: 1.6, w: 0.94, y0: 0.44, y1: 2.12, p: 0.55 },
          { z: 2.05, w: 0.9, y0: 0.44, y1: 1.9, p: 0.6 },
          { z: 2.2, w: 0.8, y0: 0.5, y1: 1.2, p: 0.7 },
        ],
        20
      ),
      paint
    );
    cab.castShadow = true;
    g.add(cab);
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.8, 2.7), mats.paint(0xdfe3e8, { metalness: 0.15, roughness: 0.55 }));
    box.position.set(0, 1.32, -0.95);
    box.castShadow = true;
    g.add(box);
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.66), glass);
    wind.position.set(0, 1.74, 2.13);
    g.add(wind);
    [1, -1].forEach((s) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.58), glass);
      side.rotation.y = s * (Math.PI / 2);
      side.position.set(s * 0.945, 1.72, 1.55);
      g.add(side);
    });
    g.add(meshOf([boxPart(0.38, 0.18, 0.06, 0.68, 0.9, 2.19), boxPart(0.38, 0.18, 0.06, -0.68, 0.9, 2.19)], mats.headlight));
    g.add(meshOf([boxPart(0.28, 0.16, 0.05, 0.8, 0.9, -2.32), boxPart(0.28, 0.16, 0.05, -0.8, 0.9, -2.32)], mats.taillight));
    const ws = addWheels(
      [
        [0.98, 1.35],
        [-0.98, 1.35],
        [0.98, -1.4],
        [-0.98, -1.4],
      ],
      0.42
    );
    return { group: g, wheels: ws, length: 5.6, width: 2.1, setBrake: () => {} };
  }

  if (kind === 'van') {
    const hull = new THREE.Mesh(
      loftSections(
        [
          { z: -2.15, w: 0.9, y0: 0.36, y1: 1.98, p: 0.5 },
          { z: -1.4, w: 0.94, y0: 0.36, y1: 2.06, p: 0.48 },
          { z: 0.6, w: 0.94, y0: 0.36, y1: 2.06, p: 0.48 },
          { z: 1.5, w: 0.92, y0: 0.36, y1: 1.86, p: 0.52 },
          { z: 2.02, w: 0.86, y0: 0.4, y1: 1.4, p: 0.65 },
          { z: 2.12, w: 0.78, y0: 0.46, y1: 1.0, p: 0.75 },
        ],
        24
      ),
      paint
    );
    hull.castShadow = true;
    g.add(hull);
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.7), glass);
    wind.position.set(0, 1.66, 1.86);
    wind.rotation.x = -0.45;
    g.add(wind);
    [1, -1].forEach((s) => {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.6), glass);
      side.rotation.y = s * (Math.PI / 2);
      side.position.set(s * 0.94, 1.68, -0.1);
      g.add(side);
    });
    g.add(meshOf([boxPart(0.42, 0.2, 0.06, 0.66, 0.86, 2.1), boxPart(0.42, 0.2, 0.06, -0.66, 0.86, 2.1)], mats.headlight));
    g.add(meshOf([boxPart(0.3, 0.32, 0.05, 0.78, 1.1, -2.16), boxPart(0.3, 0.32, 0.05, -0.78, 1.1, -2.16)], mats.taillight));
    const ws = addWheels(
      [
        [0.95, 1.3],
        [-0.95, 1.3],
        [0.95, -1.4],
        [-0.95, -1.4],
      ],
      0.4
    );
    return { group: g, wheels: ws, length: 4.9, width: 2.0, setBrake: () => {} };
  }

  const isSuv = kind === 'suv';
  const isHatch = kind === 'hatch';
  const roofY = isSuv ? 1.82 : isHatch ? 1.48 : 1.44;
  const secs = isSuv
    ? [
        { z: -2.05, w: 0.86, y0: 0.4, y1: 1.3, p: 0.55 },
        { z: -1.6, w: 0.92, y0: 0.36, y1: 1.34, p: 0.55 },
        { z: -0.4, w: 0.93, y0: 0.4, y1: 1.32, p: 0.55 },
        { z: 0.9, w: 0.92, y0: 0.42, y1: 1.3, p: 0.55 },
        { z: 1.7, w: 0.9, y0: 0.44, y1: 1.22, p: 0.6 },
        { z: 2.05, w: 0.8, y0: 0.5, y1: 0.9, p: 0.72 },
      ]
    : [
        { z: -2.02, w: 0.8, y0: 0.36, y1: 0.94, p: 0.62 },
        { z: -1.7, w: 0.88, y0: 0.32, y1: 0.98, p: 0.58 },
        { z: -0.8, w: 0.9, y0: 0.32, y1: 1.0, p: 0.58 },
        { z: 0.5, w: 0.89, y0: 0.32, y1: 0.98, p: 0.58 },
        { z: 1.5, w: 0.88, y0: 0.34, y1: 0.94, p: 0.6 },
        { z: 2.0, w: 0.82, y0: 0.38, y1: 0.82, p: 0.68 },
        { z: 2.15, w: 0.68, y0: 0.44, y1: 0.66, p: 0.8 },
      ];
  const hull = new THREE.Mesh(loftSections(secs, 26), paint);
  hull.castShadow = true;
  g.add(hull);

  const cabZ0 = isSuv ? -1.85 : isHatch ? -1.7 : -1.6;
  const cabZ1 = isSuv ? 1.1 : 0.95;
  const cab = new THREE.Mesh(
    loftSections(
      [
        { z: cabZ0, w: 0.5, y0: 0.92, y1: 0.99, p: 0.8 },
        { z: cabZ0 + 0.3, w: 0.66, y0: 0.92, y1: roofY, p: 0.55 },
        { z: cabZ1 - 0.35, w: 0.7, y0: 0.92, y1: roofY + 0.03, p: 0.55 },
        { z: cabZ1, w: 0.58, y0: 0.92, y1: 1.0, p: 0.8 },
      ],
      20
    ),
    paint
  );
  g.add(cab);
  const sideWin = [[cabZ0 + 0.28, 1.0], [cabZ0 + 0.5, roofY - 0.1], [cabZ1 - 0.4, roofY - 0.1], [cabZ1 - 0.1, 1.0]];
  [1, -1].forEach((s) => {
    const m = new THREE.Mesh(sidePanelGeo(sideWin, s), glass);
    m.position.x = s * 0.712;
    g.add(m);
  });
  const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.5), glass);
  wind.position.set(0, 1.22, cabZ1 + 0.02);
  wind.rotation.x = -0.78;
  g.add(wind);
  const rear = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.46), glass);
  rear.position.set(0, 1.2, cabZ0 - 0.02);
  rear.rotation.set(0.8, Math.PI, 0);
  g.add(rear);

  g.add(
    meshOf(
      [boxPart(0.38, 0.14, 0.06, 0.62, isSuv ? 1.0 : 0.8, 2.1), boxPart(0.38, 0.14, 0.06, -0.62, isSuv ? 1.0 : 0.8, 2.1)],
      mats.headlight
    )
  );
  g.add(
    meshOf(
      [boxPart(0.3, 0.18, 0.05, 0.66, isSuv ? 1.12 : 0.92, -2.06), boxPart(0.3, 0.18, 0.05, -0.66, isSuv ? 1.12 : 0.92, -2.06)],
      mats.taillight
    )
  );
  const ws = addWheels(
    [
      [0.88, 1.3],
      [-0.88, 1.3],
      [0.9, -1.32],
      [-0.9, -1.32],
    ],
    isSuv ? 0.44 : 0.36
  );
  return { group: g, wheels: ws, length: 4.3, width: 1.9, setBrake: () => {} };
}

/* ------------------------------------------------------- shared helpers */

export function spinWheels(car, distance) {
  for (const w of car.wheels) {
    w.spin.rotation.x += distance / Math.max(0.1, w.radius);
  }
}

export function steerWheels(car, angle) {
  for (const w of car.wheels) {
    if (w.front) w.pivot.rotation.y = angle;
  }
}
