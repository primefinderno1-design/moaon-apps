import * as THREE from '../../libs/three.module.min.js';
import {
  TAU,
  clamp,
  rand,
  randInt,
  pick,
  makeCanvas,
  canvasTex,
  noiseFill,
  roundRect,
  mergeGeos,
  meshOf,
  boxPart,
  cylPart,
  addGlow,
  glowTexture,
} from './util.js';

/* ------------------------------------------------------------- textures */

export function laneTexture(lanes = 4, opts = {}) {
  const W = 512;
  const H = 1024;
  const roadW = opts.roadWidth ?? 16;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  noiseFill(ctx, W, H, opts.base ?? '#25282e', 24, 12000, 0.45);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(${randInt(18, 46)},${randInt(18, 46)},${randInt(20, 50)},0.22)`;
    ctx.beginPath();
    ctx.ellipse(rand(0, W), rand(0, H), rand(10, 60), rand(10, 40), rand(0, 3), 0, TAU);
    ctx.fill();
  }
  const px = (x) => ((x + roadW / 2) / roadW) * W;
  const py = (m) => (m / (opts.tileLength ?? 20)) * H;
  // edge lines
  ctx.fillStyle = 'rgba(238,240,244,0.9)';
  ctx.fillRect(px(-roadW / 2 + 0.5), 0, Math.max(2, px(0.15) - px(0)), H);
  ctx.fillRect(px(roadW / 2 - 0.62), 0, Math.max(2, px(0.15) - px(0)), H);
  // dashed dividers
  const laneW = roadW / lanes;
  for (let i = 1; i < lanes; i++) {
    const x = -roadW / 2 + i * laneW;
    const w = Math.max(2, px(0.15) - px(0));
    for (let m = 0; m < (opts.tileLength ?? 20); m += 9) {
      ctx.fillStyle = 'rgba(240,242,246,0.85)';
      ctx.fillRect(px(x) - w / 2, py(m), w, py(3));
    }
  }
  // subtle wet sheen
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(255,255,255,${rand(0.01, 0.035)})`;
    ctx.fillRect(rand(0, W), rand(0, H), rand(4, 40), rand(30, 160));
  }
  return canvasTex(c, 1, 1);
}

export function cityGroundTexture() {
  const S = 1024;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  noiseFill(ctx, S, S, '#22262c', 22, 16000, 0.5);
  // big slabs
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo((i * S) / 8, 0);
    ctx.lineTo((i * S) / 8, S);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, (i * S) / 8);
    ctx.lineTo(S, (i * S) / 8);
    ctx.stroke();
  }
  // painted lane dashes across the plaza
  ctx.fillStyle = 'rgba(230,232,238,0.32)';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(0, 90 + i * 170, S, 5);
  }
  ctx.fillStyle = 'rgba(232,196,80,0.35)';
  ctx.fillRect(0, S / 2 - 4, S, 8);
  // tyre marks
  for (let i = 0; i < 90; i++) {
    ctx.strokeStyle = `rgba(10,10,12,${rand(0.04, 0.14)})`;
    ctx.lineWidth = rand(6, 16);
    ctx.beginPath();
    const x0 = rand(0, S);
    const y0 = rand(0, S);
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(x0 + rand(-120, 120), y0 + rand(-120, 120), x0 + rand(-160, 160), y0 + rand(-160, 160), x0 + rand(-200, 200), y0 + rand(-200, 200));
    ctx.stroke();
  }
  return canvasTex(c, 5, 5);
}

export function dirtTexture() {
  const S = 512;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  noiseFill(ctx, S, S, '#c3a887', 30, 12000, 0.5);
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = `rgba(${randInt(150, 210)},${randInt(125, 175)},${randInt(95, 140)},0.3)`;
    ctx.beginPath();
    ctx.ellipse(rand(0, S), rand(0, S), rand(3, 22), rand(2, 14), rand(0, 3), 0, TAU);
    ctx.fill();
  }
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = `rgba(${randInt(110, 170)},${randInt(90, 140)},${randInt(70, 110)},0.5)`;
    ctx.fillRect(rand(0, S), rand(0, S), rand(1, 4), rand(1, 4));
  }
  return canvasTex(c, 26, 40);
}

export function windowTextures(hueShift = 0) {
  const W = 256;
  const H = 512;
  const color = makeCanvas(W, H);
  const glow = makeCanvas(W, H);
  const c1 = color.getContext('2d');
  const c2 = glow.getContext('2d');
  c1.fillStyle = '#262b36';
  c1.fillRect(0, 0, W, H);
  c2.fillStyle = '#000';
  c2.fillRect(0, 0, W, H);
  const cols = 4;
  const rows = 11;
  const cw = W / cols;
  const ch = H / rows;
  // concrete floor bands
  for (let y = 0; y < rows; y++) {
    if (y % 4 === 3) {
      c1.fillStyle = 'rgba(26,30,38,0.85)';
      c1.fillRect(0, y * ch, W, ch);
      c2.fillStyle = '#000';
      c2.fillRect(0, y * ch, W, ch);
      continue;
    }
    for (let x = 0; x < cols; x++) {
      const px = x * cw + cw * 0.18;
      const py = y * ch + ch * 0.22;
      const w = cw * 0.64;
      const h = ch * 0.5;
      const lit = Math.random() < 0.42;
      const warm = Math.random() < 0.6;
      c1.fillStyle = lit ? (warm ? '#ffd9a0' : '#c7e2ff') : '#12161d';
      c1.fillRect(px, py, w, h);
      if (lit) {
        const level = 0.55 + Math.random() * 0.45;
        const g = c2.createLinearGradient(px, py, px, py + h);
        g.addColorStop(0, warm ? `rgba(255,206,130,${level})` : `rgba(170,215,255,${level})`);
        g.addColorStop(1, warm ? 'rgba(255,160,80,0.25)' : 'rgba(110,170,255,0.25)');
        c2.fillStyle = g;
        c2.fillRect(px, py, w, h);
      }
      c1.fillStyle = 'rgba(8,10,14,0.55)';
      c1.fillRect(px, py, w, 1.5);
      c2.fillStyle = '#000';
      c2.fillRect(px, py, w, 1.5);
    }
  }
  // vertical concrete piers
  for (let x = 0; x <= cols; x++) {
    c1.fillStyle = 'rgba(18,22,28,0.8)';
    c1.fillRect(x * cw - 3, 0, 6, H);
    c2.fillStyle = '#000';
    c2.fillRect(x * cw - 3, 0, 6, H);
  }
  return { map: canvasTex(color, 1, 1), emissive: canvasTex(glow, 1, 1) };
}

/* ------------------------------------------------------------ street kit */

export function makeStreetKit(envMap, opts = {}) {
  const night = !!opts.night;
  const lane = laneTexture(4);
  const kit = {
    night,
    road: new THREE.MeshStandardMaterial({
      map: lane,
      roughness: night ? 0.34 : 0.62,
      metalness: 0.18,
      envMap,
      envMapIntensity: night ? 0.9 : 0.35,
      color: 0xffffff,
    }),
    shoulder: new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.9, metalness: 0.05, map: lane }),
    concrete: new THREE.MeshStandardMaterial({ color: 0x9a9da4, roughness: 0.85, metalness: 0.05 }),
    groundMat: new THREE.MeshStandardMaterial({
      map: cityGroundTexture(),
      roughness: night ? 0.36 : 0.62,
      metalness: night ? 0.42 : 0.12,
      envMap,
      envMapIntensity: night ? 1.15 : 0.3,
      color: night ? 0xdae2f2 : 0xffffff,
    }),
    rail: new THREE.MeshStandardMaterial({ color: 0xb9bfc8, metalness: 0.9, roughness: 0.35, envMap, envMapIntensity: 0.8 }),
    post: new THREE.MeshStandardMaterial({ color: 0x6c7079, metalness: 0.7, roughness: 0.5, envMap }),
    lampLens: new THREE.MeshStandardMaterial({ color: 0xfff5da, emissive: 0xffdf9a, emissiveIntensity: night ? 3.4 : 1.2 }),
    reflector: new THREE.MeshStandardMaterial({ color: 0xffb020, emissive: 0xffa020, emissiveIntensity: 2.4 }),
    building: new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.8, metalness: 0.15 }),
    windowTex: windowTextures(),
    neon: (color) => new THREE.MeshBasicMaterial({ color }),
    billboard: new THREE.MeshStandardMaterial({ roughness: 0.8 }),
  };
  return kit;
}

export function buildingMesh(kit, w, h, d, tint = 0xffffff, night = true) {
  const tex = kit.windowTex;
  const map = tex.map.clone();
  const em = tex.emissive.clone();
  map.needsUpdate = true;
  em.needsUpdate = true;
  const rx = Math.max(1, Math.round(w / 7));
  const ry = Math.max(1, Math.round(h / 9));
  map.repeat.set(rx, ry);
  em.repeat.set(rx, ry);
  const side = new THREE.MeshStandardMaterial({
    map,
    emissiveMap: em,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: night ? 1.15 : 0.25,
    color: tint,
    roughness: 0.62,
    metalness: 0.25,
    envMap: kit.road.envMap,
    envMapIntensity: 0.5,
  });
  const roof = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.9 });
  const g = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(g, [side, side, roof, roof, side, side]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function streetlight(kit, side = 1) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 8.2, 8), kit.post);
  pole.position.y = 4.1;
  pole.castShadow = true;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8), kit.post);
  arm.rotation.z = Math.PI / 2.3;
  arm.position.set(side * -1.0, 7.9, 0);
  g.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.34), kit.post);
  head.position.set(side * -2.0, 8.15, 0);
  g.add(head);
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.26), kit.lampLens);
  lens.position.set(side * -2.0, 8.03, 0);
  g.add(lens);
  const gl = addGlow(g, 0xffdca0, 2.6, side * -2.0, 8.0, 0, kit.night ? 0.5 : 0.22);
  if (kit.night) {
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(5.4, 20),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(side * -2.0, 0.03, 0);
    g.add(pool);
  }
  return g;
}

export function guardrailSegment(kit, len, side = 1) {
  const g = new THREE.Group();
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, len), kit.rail);
  rail.position.set(side * 8.2, 0.78, 0);
  rail.castShadow = true;
  g.add(rail);
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, len), kit.rail);
  rail2.position.set(side * 8.2, 0.46, 0);
  g.add(rail2);
  const posts = [];
  for (let z = -len / 2; z <= len / 2; z += 4) {
    posts.push(boxPart(0.1, 0.95, 0.12, side * 8.2, 0.48, z));
  }
  g.add(meshOf(posts, kit.post, true, false));
  return g;
}

export function pinetree(scale = 1, dark = false) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: dark ? 0x1d3a26 : 0x2c5d34, roughness: 0.9, flatShading: true });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 1.6 * scale, 6), trunkMat);
  trunk.position.y = 0.8 * scale;
  trunk.castShadow = true;
  g.add(trunk);
  const cones = [];
  for (let i = 0; i < 4; i++) {
    const r = (1.5 - i * 0.3) * scale;
    cones.push({
      geo: new THREE.ConeGeometry(r, 1.9 * scale, 7),
      matrix: new THREE.Matrix4().makeTranslation(0, (1.35 + i * 1.0) * scale, 0),
    });
  }
  const foliage = meshOf(cones, leafMat);
  g.add(foliage);
  return g;
}

export function bush(scale = 1, color = 0x2f5b34) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true });
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55 * scale, 0), mat);
    b.position.set(rand(-0.4, 0.4) * scale, rand(0.4, 0.7) * scale, rand(-0.4, 0.4) * scale);
    b.scale.set(1, 0.8, 1);
    b.castShadow = true;
    g.add(b);
  }
  return g;
}

export function rockMesh(scale = 1, color = 0x7b7368) {
  const geo = new THREE.IcosahedronGeometry(1 * scale, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const n = 0.82 + Math.random() * 0.36;
    p.setXYZ(i, p.getX(i) * n, p.getY(i) * n * 0.78, p.getZ(i) * n);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0.02, flatShading: true }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function makeSkyline(radius, color, count = 26, hMax = 40) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color, fog: true });
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + rand(-0.05, 0.05);
    const h = rand(hMax * 0.3, hMax);
    const w = rand(5, 16);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, rand(5, 14)), mat);
    m.position.set(Math.cos(a) * radius, h / 2 - 2, Math.sin(a) * radius);
    g.add(m);
  }
  return g;
}

/* ---------------------------------------------------------------- highway */

export function buildHighwayChunk(kit, opts = {}) {
  const len = opts.len ?? 60;
  const g = new THREE.Group();
  const roadW = 16;

  const road = new THREE.Mesh(new THREE.PlaneGeometry(roadW, len), kit.road);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  g.add(road);

  // shoulders
  [1, -1].forEach((s) => {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, len), kit.shoulder);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(s * (roadW / 2 + 1.8), -0.01, 0);
    sh.receiveShadow = true;
    g.add(sh);
  });
  // verge / dirt strips
  [1, -1].forEach((s) => {
    const verge = new THREE.Mesh(new THREE.PlaneGeometry(24, len), new THREE.MeshStandardMaterial({ color: opts.night ? 0x1e2a20 : 0x5d6b46, roughness: 0.95 }));
    verge.rotation.x = -Math.PI / 2;
    verge.position.set(s * (roadW / 2 + 15), -0.05, 0);
    verge.receiveShadow = true;
    g.add(verge);
  });

  g.add(guardrailSegment(kit, len, 1));
  g.add(guardrailSegment(kit, len, -1));

  // reflectors
  const refl = [];
  for (let z = -len / 2; z < len / 2; z += 6) {
    refl.push(boxPart(0.16, 0.06, 0.16, 8.15, 0.9, z));
    refl.push(boxPart(0.16, 0.06, 0.16, -8.15, 0.9, z));
  }
  g.add(meshOf(refl, kit.reflector, false, false));

  // streetlights
  for (let z = -len / 2 + 10; z < len / 2; z += 24) {
    const s = Math.random() < 0.5 ? 1 : -1;
    const l = streetlight(kit, s);
    l.position.set(s * 9.6, 0, z);
    g.add(l);
  }

  // roadside scenery
  if (opts.scenery !== false) {
    for (let i = 0; i < 7; i++) {
      const s = Math.random() < 0.5 ? 1 : -1;
      const z = rand(-len / 2, len / 2);
      if (Math.random() < (opts.buildings ? 0.55 : 0.25)) {
        const b = buildingMesh(kit, rand(8, 18), rand(9, 34), rand(8, 18), pick([0xffffff, 0xe8e2d8, 0xd8dfe9]), !!opts.night);
        b.position.set(s * rand(20, 40), 0, z);
        b.rotation.y = rand(0, 0.6);
        g.add(b);
      } else {
        const t = pinetree(rand(0.8, 1.5), !!opts.night);
        t.position.set(s * rand(12, 30), 0, z);
        g.add(t);
        if (Math.random() < 0.5) {
          const b = bush(rand(0.7, 1.4), opts.night ? 0x24402a : 0x3c6b3a);
          b.position.set(s * rand(10, 14), 0, z + rand(-4, 4));
          g.add(b);
        }
      }
    }
  }
  return g;
}

/* ------------------------------------------------------------------ city */

export function buildCity(kit, opts = {}) {
  const size = opts.size ?? 210;
  const g = new THREE.Group();
  const colliders = [];

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), kit.groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  g.add(ground);

  // kerbs / sidewalk ring
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x3b3f47, roughness: 0.85, metalness: 0.1 });
  [[size / 2 - 10, 0, 10, size], [-(size / 2 - 10), 0, 10, size], [0, size / 2 - 10, size, 10], [0, -(size / 2 - 10), size, 10]].forEach(([x, z, w, d]) => {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), walkMat);
    walk.position.set(x, 0.1, z);
    walk.receiveShadow = true;
    g.add(walk);
  });

  const half = size / 2;
  const addBox = (x, z, w, d, h, tint) => {
    const b = buildingMesh(kit, w, h, d, tint, true);
    b.position.set(x, h / 2, z);
    g.add(b);
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
    return b;
  };

  // perimeter blocks with gaps for avenues
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const r = half - 18;
    const w = rand(20, 30);
    const d = rand(20, 30);
    const h = rand(12, 46);
    addBox(Math.cos(a) * r, Math.sin(a) * r, w, d, h, pick([0xffffff, 0xe6e0d4, 0xd4dce8, 0xf0e7da, 0xc9d2de]));
  }

  // inner island blocks
  const inner = [
    [-52, -48, 26, 30, 24],
    [54, -52, 24, 30, 34],
    [-58, 50, 24, 26, 18],
    [56, 52, 26, 28, 28],
    [-30, -6, 16, 16, 34],
    [34, -14, 18, 18, 28],
  ];
  inner.forEach(([x, z, w, d, h]) => addBox(x, z, w, d, h, pick([0xffffff, 0xe6e0d4, 0xd4dce8, 0xf0e7da])));

  // neon signs on facades
  const neonColors = [0x24e0ff, 0xff2f8f, 0xffc24a, 0x7a5bff, 0x49ffb0];
  const signTex = neonSignTexture('TURBO', '#24e0ff');
  const signTex2 = neonSignTexture('DRIVE', '#ff2f8f');
  const signTex3 = neonSignTexture('NITRO', '#ffc24a');
  const texes = [signTex, signTex2, signTex3];
  for (let i = 0; i < 10; i++) {
    const tex = pick(texes);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const w = rand(6, 12);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.32), mat);
    const a = rand(0, TAU);
    const r = half - 34;
    sign.position.set(Math.cos(a) * r, rand(6, 26), Math.sin(a) * r);
    sign.lookAt(0, sign.position.y, 0);
    g.add(sign);
  }

  // streetlights along the ring
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    const l = streetlight(kit, 1);
    l.position.set(Math.cos(a) * (half - 12), 0, Math.sin(a) * (half - 12));
    l.rotation.y = -a + Math.PI / 2;
    g.add(l);
  }

  // planters
  for (let i = 0; i < 8; i++) {
    const a = rand(0, TAU);
    const r = rand(18, half - 26);
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.6, 12), kit.concrete);
    planter.position.set(Math.cos(a) * r, 0.3, Math.sin(a) * r);
    planter.receiveShadow = true;
    g.add(planter);
    const t = bush(1.5, 0x2c5236);
    t.position.set(planter.position.x, 0.6, planter.position.z);
    g.add(t);
  }

  return { group: g, colliders, size, half };
}

export function neonSignTexture(text, color) {
  const c = makeCanvas(512, 160);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 160);
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 34;
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 80);
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.85;
  ctx.fillText(text, 256, 80);
  return canvasTex(c, 1, 1);
}

/* --------------------------------------------------------------- terrain */

export function terrainHeightAt(x, z) {
  const fx = x * 0.018;
  const fz = z * 0.018;
  const big = Math.sin(fx * 1.3 + 0.4) * 3.3 + Math.cos(fz * 0.8 - 0.7) * 2.7;
  const mid = Math.sin(x * 0.06 + z * 0.035) * 1.35 + Math.cos(z * 0.055 - x * 0.02) * 1.1;
  const small = Math.sin(x * 0.16 + z * 0.22) * 0.28 + Math.cos(x * 0.27 - z * 0.18) * 0.22;
  // smooth track corridor: track follows x = curve(z)
  const cx = Math.sin(z * 0.012) * 14 + Math.sin(z * 0.033) * 5;
  const d = Math.abs(x - cx);
  const corridor = 1 - 0.7 * (1 - smooth01(d / 14));
  return (big + mid + small) * corridor;
}

function smooth01(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}

export function buildTerrain(opts = {}) {
  const width = opts.width ?? 220;
  const length = opts.length ?? 520;
  const segX = opts.segX ?? 110;
  const segZ = opts.segZ ?? 320;
  const hAt = opts.heightAt ?? terrainHeightAt;
  const geo = new THREE.PlaneGeometry(width, length, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const zOff = opts.zOffset || 0;
  const colors = new Float32Array(p.count * 3);
  const dirt = new THREE.Color(0x8a6a48);
  const dry = new THREE.Color(0xa8865c);
  const grass = new THREE.Color(0x6a7340);
  const rock = new THREE.Color(0x8b8377);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i) + zOff;
    const h = hAt(x, z);
    p.setY(i, h);
    const n = Math.sin(x * 0.4 + z * 0.31) * 0.5 + Math.sin(z * 0.7 - x * 0.2) * 0.5;
    c.copy(dirt).lerp(dry, 0.5 + n * 0.35).lerp(grass, clamp(0.18 + n * 0.12, 0, 0.45));
    if (h > 3.4) c.lerp(rock, clamp((h - 3.4) / 4, 0, 0.7));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const texture = dirtTexture();
  texture.repeat.set(14, 40);
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: texture,
    roughness: 0.95,
    metalness: 0.02,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return { mesh, width, length };
}

/* --------------------------------------------------------------- pickups */

export function coinGeometry() {
  const disc = new THREE.CylinderGeometry(0.34, 0.34, 0.07, 22);
  disc.rotateX(Math.PI / 2);
  const ring = new THREE.TorusGeometry(0.34, 0.055, 8, 24);
  const inner = new THREE.CylinderGeometry(0.19, 0.19, 0.1, 16);
  inner.rotateX(Math.PI / 2);
  return mergeGeos([{ geo: disc }, { geo: ring }, { geo: inner }]);
}

export function coinMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0xffc72e,
    emissive: 0xff9a00,
    emissiveIntensity: 0.85,
    metalness: 1,
    roughness: 0.22,
  });
}

export function makeNitroPickup() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1a6dff, emissive: 0x2f8cff, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.25 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xd7e6ff, metalness: 1, roughness: 0.2 });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.1, 16), bodyMat);
  g.add(b);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.22, 12), capMat);
  cap.position.y = 0.62;
  g.add(cap);
  addGlow(g, 0x4fa4ff, 2.2, 0, 0, 0, 0.6);
  g.userData.spin = true;
  return g;
}

export function makeGate(width = 12, color = 0xffc24a) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6, metalness: 0.4, roughness: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.6, roughness: 0.4 });
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.2, 0.35), dark);
  postL.position.set(-width / 2, 2.1, 0);
  const postR = postL.clone();
  postR.position.x = width / 2;
  g.add(postL, postR);
  const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.3, 0.4), mat);
  top.position.y = 4.1;
  g.add(top);
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.86, 1.5),
    new THREE.MeshBasicMaterial({ map: gateBannerTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false })
  );
  banner.position.y = 4.7;
  g.add(banner);
  return g;
}

function gateBannerTexture() {
  const c = makeCanvas(512, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, 'rgba(255,180,40,0.12)');
  g.addColorStop(0.5, 'rgba(255,200,70,0.6)');
  g.addColorStop(1, 'rgba(255,180,40,0.12)');
  ctx.fillStyle = g;
  roundRect(ctx, 0, 14, 512, 100, 16);
  ctx.fill();
  ctx.font = '900 62px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff4d0';
  ctx.fillText('CHECK POINT', 256, 66);
  return canvasTex(c, 1, 1);
}

/* ---------------------------------------------------------- skid marks */

export function makeSkidTrail(max = 900) {
  const geo = new THREE.PlaneGeometry(0.52, 1.5);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x05060a,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  const pos = new THREE.Vector3();
  let idx = 0;
  const set = (x, z, yaw, scale = 1) => {
    pos.set(x, 0.012 + (idx % 7) * 0.0012, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    s.set(scale, scale, scale);
    m.compose(pos, q, s);
    mesh.setMatrixAt(idx % max, m);
    idx++;
    mesh.count = Math.min(idx, max);
    mesh.instanceMatrix.needsUpdate = true;
  };
  return { mesh, set, reset: () => { idx = 0; mesh.count = 0; } };
}
