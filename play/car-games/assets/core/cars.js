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
} from './util.js';

/* ------------------------------------------------------------ materials */

export function carMaterials(envMap) {
  const paint = (color, opts = {}) =>
    new THREE.MeshPhysicalMaterial({
      color,
      metalness: opts.metalness ?? 0.5,
      roughness: opts.roughness ?? 0.3,
      clearcoat: opts.clearcoat ?? 0.85,
      clearcoatRoughness: opts.clearcoatRoughness ?? 0.12,
      envMap,
      envMapIntensity: opts.env ?? 1.1,
      side: THREE.DoubleSide,
    });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x060e18,
    metalness: 0.25,
    roughness: 0.12,
    transparent: true,
    opacity: 0.94,
    envMap,
    envMapIntensity: 0.75,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    side: THREE.DoubleSide,
  });
  return {
    paint,
    glass,
    rubber: new THREE.MeshStandardMaterial({ color: 0x0d0e11, roughness: 0.94, metalness: 0.05, side: THREE.DoubleSide }),
    tread: new THREE.MeshStandardMaterial({ color: 0x191b1f, roughness: 0.96, metalness: 0.03 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xcdd2da, metalness: 0.9, roughness: 0.26, envMap, envMapIntensity: 1.9 }),
    rimDark: new THREE.MeshStandardMaterial({ color: 0x6a7078, metalness: 0.9, roughness: 0.26, envMap, envMapIntensity: 1.8 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xeaf0f8, metalness: 1, roughness: 0.08, envMap, envMapIntensity: 2.1 }),
    carbon: new THREE.MeshStandardMaterial({ color: 0x14161b, metalness: 0.6, roughness: 0.28, envMap, envMapIntensity: 1.2 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x121419, metalness: 0.3, roughness: 0.6, envMap }),
    steel: new THREE.MeshStandardMaterial({ color: 0x878d98, metalness: 1, roughness: 0.3, envMap, envMapIntensity: 1.1 }),
    disc: new THREE.MeshStandardMaterial({ color: 0x767c86, metalness: 0.9, roughness: 0.5, envMap }),
    caliper: new THREE.MeshStandardMaterial({ color: 0xe02424, metalness: 0.55, roughness: 0.35, envMap }),
    headlight: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff3d6,
      emissiveIntensity: 3.4,
      metalness: 0.1,
      roughness: 0.15,
    }),
    taillight: new THREE.MeshStandardMaterial({ color: 0x4a070a, emissive: 0xff1220, emissiveIntensity: 1.7, metalness: 0.2, roughness: 0.3 }),
    amber: new THREE.MeshStandardMaterial({ color: 0x6b3400, emissive: 0xff9a1a, emissiveIntensity: 1.5, roughness: 0.3 }),
    lightBlue: new THREE.MeshStandardMaterial({ color: 0x08203a, emissive: 0x2f8cff, emissiveIntensity: 0, metalness: 0.2, roughness: 0.2 }),
    lightRed: new THREE.MeshStandardMaterial({ color: 0x3a0307, emissive: 0xff1f38, emissiveIntensity: 0, metalness: 0.2, roughness: 0.2 }),
    housing: new THREE.MeshStandardMaterial({ color: 0x0a0c10, metalness: 0.7, roughness: 0.3, envMap, envMapIntensity: 1.1 }),
  };
}

/* ---------------------------------------------------------------- wheel */

export function buildWheel(mats, o = {}) {
  const r = o.r ?? 0.36;
  const w = o.w ?? 0.28;
  const rimR = o.rimR ?? r * 0.62;
  const monster = !!o.monster;
  const pivot = new THREE.Group();
  const spin = new THREE.Group();
  pivot.add(spin);

  // tyre: lathe shell so the rim stays visible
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
  const tg = new THREE.LatheGeometry(prof, 32);
  tg.rotateZ(Math.PI / 2);
  const tyre = new THREE.Mesh(tg, mats.rubber);
  tyre.castShadow = true;
  tyre.receiveShadow = true;
  spin.add(tyre);

  // tread blocks for the off-roader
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

  // rim: barrel + bright lip + spokes that stand proud of the face
  const faceX = w * 0.31;
  const rimItems = [];
  rimItems.push(cylPart(rimR * 0.99, rimR * 0.99, w * 0.58, 28, 0, 0, 0, 0, 0, Math.PI / 2));
  // outer lip
  const lipM = new THREE.Matrix4().makeTranslation(w * 0.34, 0, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
  rimItems.push({ geo: new THREE.TorusGeometry(rimR * 0.93, monster ? 0.035 : 0.022, 8, 30), matrix: lipM });
  // spokes
  const spokes = o.spokes ?? (monster ? 8 : 5);
  const spokeW = monster ? 0.11 : 0.075;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const len = rimR * 0.9;
    rimItems.push(boxPart(0.12, spokeW, len, w * 0.35, Math.cos(a) * len * 0.48, Math.sin(a) * len * 0.48, a, 0, 0));
  }
  // hub + center cap
  rimItems.push(cylPart(rimR * 0.26, rimR * 0.3, 0.06, 18, w * 0.37, 0, 0, 0, 0, Math.PI / 2));
  rimItems.push(cylPart(rimR * 0.1, rimR * 0.1, 0.02, 12, w * 0.4, 0, 0, 0, 0, Math.PI / 2));
  // deep dish for the truck
  if (monster) rimItems.push(cylPart(rimR * 0.62, rimR * 0.62, 0.12, 20, w * 0.3, 0, 0, 0, 0, Math.PI / 2));
  const rim = new THREE.Mesh(mergeGeos(rimItems), o.rimMat || mats.rim);
  rim.castShadow = true;
  spin.add(rim);

  // brakes
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.8, rimR * 0.8, 0.03, 22), mats.disc);
  disc.rotation.z = Math.PI / 2;
  disc.position.x = -w * 0.02;
  spin.add(disc);
  const cal = new THREE.Mesh(new THREE.BoxGeometry(0.06, rimR * 0.5, rimR * 0.28), mats.caliper);
  cal.position.set(-w * 0.06, rimR * 0.46, 0);
  pivot.add(cal);

  return { pivot, spin, radius: r, width: w };
}


/** Flared wheel arch: a half-cylinder shell that bridges body side to wheel. */
function fenderArch(paintMat, darkMat, x, y, z, radius = 0.44, side = 1) {
  // dark wheel-well disc behind the wheel + a raised paint lip around the opening
  const g = new THREE.Group();
  const well = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.62, 22, 0, Math.PI), darkMat);
  well.rotation.y = (side * Math.PI) / 2;
  well.position.set(x + side * 0.004, y, z);
  g.add(well);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.03, 6, 26, Math.PI), paintMat);
  lip.rotation.set(0, Math.PI / 2, 0);
  lip.position.set(x + side * 0.02, y, z);
  lip.castShadow = true;
  g.add(lip);
  return g;
}

/* ------------------------------------------------------------- sports car */

export function buildSportCar(mats, color = 0xd21f2c) {
  const g = new THREE.Group();
  const paint = mats.paint(color);
  const carbon = mats.carbon;

  // body — low, wide wedge
  const secs = [
    { z: -2.26, w: 0.56, y0: 0.42, y1: 0.62, p: 0.9 },
    { z: -2.12, w: 0.8, y0: 0.3, y1: 0.72, p: 0.72 },
    { z: -1.88, w: 0.89, y0: 0.22, y1: 0.79, p: 0.62 },
    { z: -1.5, w: 0.91, y0: 0.19, y1: 0.82, p: 0.58 },
    { z: -0.95, w: 0.86, y0: 0.18, y1: 0.8, p: 0.58 },
    { z: -0.3, w: 0.84, y0: 0.18, y1: 0.76, p: 0.58 },
    { z: 0.5, w: 0.85, y0: 0.18, y1: 0.74, p: 0.58 },
    { z: 1.2, w: 0.9, y0: 0.19, y1: 0.72, p: 0.58 },
    { z: 1.76, w: 0.87, y0: 0.22, y1: 0.64, p: 0.62 },
    { z: 2.06, w: 0.78, y0: 0.24, y1: 0.56, p: 0.72 },
    { z: 2.24, w: 0.6, y0: 0.28, y1: 0.46, p: 0.9 },
  ];
  const hull = new THREE.Mesh(loftSections(secs, 38), paint);
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  // painted greenhouse
  const cabSecs = [
    { z: -1.44, w: 0.4, y0: 0.72, y1: 0.77, p: 0.9 },
    { z: -1.16, w: 0.57, y0: 0.72, y1: 0.86, p: 0.62 },
    { z: -0.72, w: 0.64, y0: 0.72, y1: 0.95, p: 0.5 },
    { z: -0.12, w: 0.65, y0: 0.72, y1: 0.99, p: 0.48 },
    { z: 0.38, w: 0.64, y0: 0.72, y1: 0.93, p: 0.5 },
    { z: 0.7, w: 0.6, y0: 0.72, y1: 0.82, p: 0.62 },
    { z: 0.86, w: 0.44, y0: 0.72, y1: 0.75, p: 0.9 },
  ];
  const cabin = new THREE.Mesh(loftSections(cabSecs, 28), paint);
  cabin.castShadow = true;
  g.add(cabin);

  // glass: side windows, windshield, rear screen
  const makeGlassPanel = (w, h, pos, tilt) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.glass);
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.x = tilt;
    return m;
  };
  const sideWin = [[-1.04, 0.8], [-0.9, 0.89], [-0.05, 0.935], [0.42, 0.89], [0.6, 0.8]];
  [1, -1].forEach((sd) => {
    const m = new THREE.Mesh(sidePanelGeo(sideWin, sd), mats.glass);
    m.position.x = sd * 0.645;
    g.add(m);
  });
  const wsh = makeGlassPanel(1.0, 0.5, [0, 0.855, 0.62], -1.02);
  g.add(wsh);
  const rwin = makeGlassPanel(0.92, 0.42, [0, 0.86, -1.28], 1.05);
  rwin.rotation.y = Math.PI;
  g.add(rwin);

  // engine cover slats behind the cabin
  const slats = [];
  for (let i = 0; i < 4; i++) slats.push(boxPart(0.66, 0.02, 0.14, 0, 0.8, -1.55 - i * 0.16, -0.12, 0, 0));
  g.add(meshOf(slats, mats.glass));
  // carbon aero
  const aero = [];
  aero.push(boxPart(1.74, 0.05, 0.42, 0, 0.15, 2.06));
  aero.push(boxPart(0.14, 0.1, 0.5, 0.86, 0.2, 2.02));
  aero.push(boxPart(0.14, 0.1, 0.5, -0.86, 0.2, 2.02));
  aero.push(boxPart(0.16, 0.12, 1.95, 0.87, 0.19, -0.1));
  aero.push(boxPart(0.16, 0.12, 1.95, -0.87, 0.19, -0.1));
  aero.push(boxPart(1.5, 0.2, 0.22, 0, 0.24, -2.18));
  for (let i = 0; i < 5; i++) aero.push(boxPart(0.05, 0.2, 0.3, -0.6 + i * 0.3, 0.24, -2.2));
  // side intakes
  aero.push(boxPart(0.04, 0.13, 0.44, 0.87, 0.47, -1.18));
  aero.push(boxPart(0.04, 0.13, 0.44, -0.87, 0.47, -1.18));
  g.add(meshOf(aero, carbon));

  // rear wing
  const wing = [];
  wing.push(boxPart(1.44, 0.04, 0.32, 0, 0.9, -2.02, -0.1, 0, 0));
  wing.push(boxPart(0.03, 0.09, 0.36, 0.72, 0.91, -2.02));
  wing.push(boxPart(0.03, 0.09, 0.36, -0.72, 0.91, -2.02));
  wing.push(boxPart(0.04, 0.13, 0.09, 0.44, 0.84, -2.0));
  wing.push(boxPart(0.04, 0.13, 0.09, -0.44, 0.84, -2.0));
  g.add(meshOf(wing, paint));

  // mirrors
  [1, -1].forEach((s) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.05), carbon);
    arm.position.set(s * 0.84, 0.86, 0.62);
    g.add(arm);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), paint);
    shell.scale.set(0.75, 0.55, 1.25);
    shell.position.set(s * 0.99, 0.89, 0.63);
    g.add(shell);
    const glassMirror = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.09), mats.glass);
    glassMirror.position.set(s * 1.0, 0.9, 0.7);
    glassMirror.rotation.y = s * Math.PI * 0.5;
    g.add(glassMirror);
  });

  // headlights: dark housing + LED
  [1, -1].forEach((s) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.12), mats.housing);
    housing.position.set(s * 0.52, 0.56, 2.14);
    housing.rotation.y = s * 0.26;
    housing.rotation.x = -0.2;
    g.add(housing);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.026, 0.03), mats.headlight);
    led.position.set(s * 0.52, 0.565, 2.2);
    led.rotation.y = s * 0.26;
    led.rotation.x = -0.2;
    g.add(led);
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.075, 0.03), mats.headlight);
    drl.position.set(s * 0.4, 0.55, 2.19);
    g.add(drl);
    addGlow(g, 0xfff2d0, 0.7, s * 0.54, 0.57, 2.24, 0.4);
  });

  // grille + tail
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.13, 0.06), mats.housing);
  grille.position.set(0, 0.3, 2.24);
  g.add(grille);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.065, 0.05), mats.taillight);
  tail.position.set(0, 0.66, -2.24);
  g.add(tail);
  const tailGlow = addGlow(g, 0xff2130, 0.9, 0, 0.66, -2.32, 0.2);
  tailGlow.scale.set(1.3, 0.45, 1);

  // exhausts
  [1, -1].forEach((s) => {
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.14, 14), mats.chrome);
    ex.rotation.x = Math.PI / 2;
    ex.position.set(s * 0.26, 0.32, -2.2);
    g.add(ex);
  });

  // flared arches
  [1, -1].forEach((sd) => {
    [1.42, -1.42].forEach((z) => {
      g.add(fenderArch(paint, mats.plastic, sd * 0.885, 0.35, z, 0.42, sd));
    });
  });

  // wheels
  const wheels = [];
  [[0.86, 1.42, true], [-0.86, 1.42, true], [0.88, -1.42, false], [-0.88, -1.42, false]].forEach(([x, z, front]) => {
    const w = buildWheel(mats, { r: 0.38, w: front ? 0.26 : 0.32, rimR: 0.285, spokes: 5 });
    w.pivot.position.set(x, 0.38, z);
    w.front = front;
    g.add(w.pivot);
    wheels.push(w);
  });

  const pool = makeLightPool(0xfff0c0, 3.6, 6);
  pool.position.set(0, 0.02, 4.0);
  pool.material.opacity = 0.07;
  g.add(pool);

  return {
    group: g,
    wheels,
    mats: { paint, tail: mats.taillight },
    tailGlow,
    pool,
    length: 4.5,
    width: 2.0,
    setBrake: (on) => {
      mats.taillight.emissiveIntensity = on ? 1.7 : 0.9;
      tailGlow.material.opacity = on ? 0.28 : 0.12;
      tailGlow.scale.set(on ? 1.4 : 1.1, on ? 0.55 : 0.4, 1);
    },
  };
}

/* ------------------------------------------------------------- police car */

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

export function buildPoliceCar(mats, color = 0xf4f6fa) {
  const g = new THREE.Group();
  const paint = mats.paint(color, { metalness: 0.35, roughness: 0.3 });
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
  const hull = new THREE.Mesh(loftSections(secs, 34), paint);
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
  const cabin = new THREE.Mesh(loftSections(cab, 26), paint);
  cabin.castShadow = true;
  g.add(cabin);

  // windows
  const sideWin = [[-1.2, 0.98], [-0.95, 1.3], [-0.15, 1.34], [0.62, 1.0]];
  [1, -1].forEach((s) => {
    const m = new THREE.Mesh(sidePanelGeo(sideWin, s), mats.glass);
    m.position.x = s * 0.735;
    g.add(m);
  });
  const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.52), mats.glass);
  wind.position.set(0, 1.14, 0.78);
  wind.rotation.x = -0.92;
  g.add(wind);
  const rear = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.48), mats.glass);
  rear.position.set(0, 1.12, -1.42);
  rear.rotation.set(0.9, Math.PI, 0);
  g.add(rear);

  // livery: black doors + POLICE
  const doorPts = [[-1.02, 0.32], [0.92, 0.32], [0.92, 0.76], [-1.02, 0.76]];
  const polTex = textTexture('POLICE', '#f4f6fa');
  [1, -1].forEach((s) => {
    const panel = new THREE.Mesh(sidePanelGeo(doorPts, s), black);
    panel.position.x = s * 0.935;
    g.add(panel);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.2),
      new THREE.MeshBasicMaterial({ map: polTex, transparent: true, depthWrite: false })
    );
    sign.position.set(s * 0.95, 0.56, -0.05);
    sign.rotation.y = s * (Math.PI / 2);
    g.add(sign);
    // stripe
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.07), new THREE.MeshBasicMaterial({ color: 0x0a0d12, transparent: true, opacity: 0.9 }));
    stripe.position.set(s * 0.93, 0.42, -0.1);
    stripe.rotation.y = s * (Math.PI / 2);
    g.add(stripe);
  });

  // light bar
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.3), mats.housing);
  barBase.position.set(0, 1.48, -0.1);
  g.add(barBase);
  const blue = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.26), mats.lightBlue);
  blue.position.set(-0.34, 1.55, -0.1);
  const red = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.26), mats.lightRed);
  red.position.set(0.34, 1.55, -0.1);
  g.add(blue, red);
  const blueGlow = addGlow(g, 0x2f8cff, 1.2, -0.34, 1.58, -0.1, 0);
  const redGlow = addGlow(g, 0xff2233, 1.2, 0.34, 1.58, -0.1, 0);
  blueGlow.scale.set(1.4, 0.8, 1);
  redGlow.scale.set(1.4, 0.8, 1);

  // push bar, spotlight, antenna, mirrors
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

  // lights
  [-1, 1].forEach((s) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.13, 0.12), mats.housing);
    housing.position.set(s * 0.6, 0.68, 2.3);
    housing.rotation.y = s * 0.1;
    g.add(housing);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.03), mats.headlight);
    lamp.position.set(s * 0.6, 0.68, 2.37);
    g.add(lamp);
    addGlow(g, 0xfff0cc, 0.6, s * 0.6, 0.68, 2.42, 0.4);
  });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.11, 0.06), mats.taillight);
  tail.position.set(0, 0.76, -2.42);
  g.add(tail);
  const tailGlow = addGlow(g, 0xff2030, 0.9, 0, 0.76, -2.48, 0.3);
  tailGlow.scale.set(1.3, 0.5, 1);

  // wheels
  const wheels = [];
  [[0.94, 1.5, true], [-0.94, 1.5, true], [0.96, -1.48, false], [-0.96, -1.48, false]].forEach(([x, z, front]) => {
    const w = buildWheel(mats, { r: 0.36, w: 0.25, rimR: 0.265, spokes: 5, rimMat: mats.rimDark });
    w.pivot.position.set(x, 0.36, z);
    w.front = front;
    g.add(fenderArch(paint, mats.plastic, x > 0 ? 0.885 : -0.885, 0.34, z, 0.4, x > 0 ? 1 : -1));
    g.add(w.pivot);
    wheels.push(w);
  });

  const pool = makeLightPool(0xfff0c0, 4, 7);
  pool.position.set(0, 0.02, 4.0);
  pool.material.opacity = 0.13;
  g.add(pool);

  return {
    group: g,
    wheels,
    blue,
    red,
    blueGlow,
    redGlow,
    tailGlow,
    pool,
    mats: { paint, tail: mats.taillight },
    length: 4.9,
    width: 2.0,
    setBrake: (on) => {
      mats.taillight.emissiveIntensity = on ? 1.7 : 0.9;
      tailGlow.material.opacity = on ? 0.26 : 0.12;
    },
    updateBar: (t, active = true) => {
      const phase = Math.floor(t * 6) % 2 === 0;
      mats.lightBlue.emissiveIntensity = active ? (phase ? 2.3 : 0.1) : 0;
      mats.lightRed.emissiveIntensity = active ? (phase ? 0.1 : 2.3) : 0;
      blueGlow.material.opacity = active ? (phase ? 0.7 : 0.08) : 0;
      redGlow.material.opacity = active ? (phase ? 0.08 : 0.7) : 0;
    },
  };
}

/* --------------------------------------------------------- monster truck */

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

export function buildMonsterTruck(mats, color = 0x1f63d6) {
  const g = new THREE.Group();
  const paint = mats.paint(color, { roughness: 0.3, metalness: 0.46 });
  const chrome = mats.chrome;

  // cab + hood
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
  const body = new THREE.Mesh(loftSections(secs, 30), paint);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // bed (side walls + floor + tailgate)
  const bed = [];
  bed.push(boxPart(1.72, 0.1, 1.5, 0, 1.46, -1.72));
  bed.push(boxPart(0.12, 0.62, 1.5, 0.85, 1.78, -1.72));
  bed.push(boxPart(0.12, 0.62, 1.5, -0.85, 1.78, -1.72));
  bed.push(boxPart(1.72, 0.62, 0.12, 0, 1.78, -2.44));
  bed.push(boxPart(0.06, 0.08, 1.5, 0.9, 2.1, -1.72));
  bed.push(boxPart(0.06, 0.08, 1.5, -0.9, 2.1, -1.72));
  g.add(meshOf(bed, paint));

  // wheel arches / flares
  [1, -1].forEach((sd) => {
    [1.62, -1.62].forEach((z) => {
      g.add(fenderArch(mats.plastic, mats.plastic, sd * 1.04, 0.84, z, 0.99, sd));
    });
  });

  // glass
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
  rear.rotation.y = Math.PI;
  rear.rotation.x = 0.22;
  g.add(rear);

  // grille + bumpers
  const grill = meshOf([boxPart(1.5, 0.46, 0.06, 0, 1.72, 2.29), boxPart(1.42, 0.06, 0.08, 0, 1.5, 2.31), boxPart(1.42, 0.06, 0.08, 0, 1.94, 2.31)], mats.housing);
  g.add(grill);
  g.add(meshOf([boxPart(2.0, 0.18, 0.22, 0, 1.42, 2.34), boxPart(1.3, 0.3, 0.14, 0, 1.58, 2.32)], mats.steel));

  // chassis
  const frame = [
    boxPart(0.16, 0.22, 5.0, 0.62, 1.16, 0),
    boxPart(0.16, 0.22, 5.0, -0.62, 1.16, 0),
    boxPart(1.44, 0.16, 0.18, 0, 1.16, 1.45),
    boxPart(1.44, 0.16, 0.18, 0, 1.16, -1.45),
    boxPart(1.44, 0.16, 0.18, 0, 1.16, 0),
  ];
  g.add(meshOf(frame, mats.steel));

  // axles, differentials, driveshaft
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

  // coilovers
  [1, -1].forEach((sx) => {
    [1.6, -1.6].forEach((z) => {
      const shock = new THREE.Group();
      const bodyC = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.66, 12), mats.steel);
      bodyC.position.y = 0.36;
      shock.add(bodyC);
      const spring = new THREE.Mesh(helixGeometry(0.14, 7, 0.98, 0.021, 100), chrome);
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

  // roll cage over the bed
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

  // lights
  [-1, 1].forEach((s) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.08), mats.housing);
    housing.position.set(s * 0.6, 1.9, 2.28);
    g.add(housing);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.03), mats.headlight);
    lamp.position.set(s * 0.6, 1.9, 2.33);
    g.add(lamp);
    addGlow(g, 0xfff0cc, 1.15, s * 0.6, 1.9, 2.4, 0.45);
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
    addGlow(g, 0xfff6dd, 0.7, x, 2.6, 1.02, 0.35);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.13, 0.06), mats.taillight);
  tail.position.set(0, 1.9, -2.5);
  g.add(tail);
  const tailGlow = addGlow(g, 0xff2030, 1.0, 0, 1.9, -2.56, 0.22);

  // exhaust stacks
  [0.52, -0.52].forEach((x) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 12), chrome);
    st.position.set(x, 2.36, -0.72);
    g.add(st);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 12), mats.housing);
    tip.position.set(x, 3.16, -0.72);
    g.add(tip);
  });

  // wheels + mud flaps
  const wheels = [];
  [[1.24, 1.62, true], [-1.24, 1.62, true], [1.24, -1.62, false], [-1.24, -1.62, false]].forEach(([x, z, front]) => {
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
    group: g,
    wheels,
    tailGlow,
    mats: { paint, tail: mats.taillight },
    length: 5.1,
    width: 3.0,
    setBrake: (on) => {
      mats.taillight.emissiveIntensity = on ? 1.8 : 1.0;
      tailGlow.material.opacity = on ? 0.26 : 0.12;
    },
  };
}

/* ------------------------------------------------------------ traffic cars */

export function buildTrafficCar(mats, kind = 'sedan', color = 0x8a8f99) {
  const g = new THREE.Group();
  const paint = mats.paint(color, { roughness: 0.32, metalness: 0.4, clearcoat: 0.8 });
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
        24
      ),
      paint
    );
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
    const ws = addWheels([[0.98, 1.35], [-0.98, 1.35], [0.98, -1.4], [-0.98, -1.4]], 0.42);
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
        28
      ),
      paint
    );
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
    const ws = addWheels([[0.95, 1.3], [-0.95, 1.3], [0.95, -1.4], [-0.95, -1.4]], 0.4);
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
  const hull = new THREE.Mesh(loftSections(secs, 30), paint);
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
      24
    ),
    paint
  );
  g.add(cab);
  const sideWin = [[cabZ0 + 0.28, 1.0], [cabZ0 + 0.5, roofY - 0.1], [cabZ1 - 0.4, roofY - 0.1], [cabZ1 - 0.1, 1.0]];
  [1, -1].forEach((s) => {
    const m = new THREE.Mesh(sidePanelGeo(sideWin, s), glass);
    m.position.x = s * 0.705;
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

  g.add(meshOf([boxPart(0.38, 0.14, 0.06, 0.62, isSuv ? 1.0 : 0.8, 2.1), boxPart(0.38, 0.14, 0.06, -0.62, isSuv ? 1.0 : 0.8, 2.1)], mats.headlight));
  g.add(meshOf([boxPart(0.3, 0.18, 0.05, 0.66, isSuv ? 1.12 : 0.92, -2.06), boxPart(0.3, 0.18, 0.05, -0.66, isSuv ? 1.12 : 0.92, -2.06)], mats.taillight));
  const ws = addWheels([[0.88, 1.3], [-0.88, 1.3], [0.9, -1.32], [-0.9, -1.32]], isSuv ? 0.44 : 0.36);
  return { group: g, wheels: ws, length: 4.3, width: 1.9, setBrake: () => {} };
}

/* ------------------------------------------------------- shared helpers */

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

export function spinWheels(car, distance, dt) {
  for (const w of car.wheels) {
    w.spin.rotation.x -= distance / Math.max(0.1, w.radius);
  }
}

export function steerWheels(car, angle) {
  for (const w of car.wheels) {
    if (w.front) w.pivot.rotation.y = angle;
  }
}
