import * as THREE from '../../libs/three.module.min.js';
import { clamp, makeCanvas, canvasTex, rand } from './util.js';
import { photoMat, chevronTexture } from './tex.js';
import { buildRamp, buildBoostPad, buildTunnelShell, mergeInstances, mulberry } from './scenery.js';

/* =========================================================================
   Track — closed spline circuit with banking, ramps, boost pads, scenery.
   Everything the game needs to know about "the road" lives here.
   ========================================================================= */

const UP = new THREE.Vector3(0, 1, 0);

/* ------------------------------------------------------------- markings */

function dashTexture(color = 'rgba(246,248,252,0.95)', gap = 0.42) {
  const c = makeCanvas(32, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 32, 128);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 32, 128 * (1 - gap));
  // worn edges
  for (let i = 0; i < 40; i++) {
    ctx.clearRect(0, rand(0, 128), 32, rand(0.5, 2));
  }
  return canvasTex(c, 1, 1);
}

function solidTexture(color = 'rgba(248,250,254,0.92)') {
  const c = makeCanvas(32, 32);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 32, 32);
  for (let i = 0; i < 30; i++) {
    ctx.clearRect(0, rand(0, 32), 32, rand(0.4, 1.4));
  }
  return canvasTex(c, 1, 1);
}

export function curbTexture(colA = '#d92b32', colB = '#f4f6f8') {
  const W = 128;
  const H = 64;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = colA;
  ctx.fillRect(0, 0, W / 2, H);
  ctx.fillStyle = colB;
  ctx.fillRect(W / 2, 0, W / 2, H);
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = `rgba(0,0,0,${rand(0.02, 0.16)})`;
    ctx.fillRect(rand(0, W), rand(0, H), rand(1, 7), rand(1, 5));
  }
  return canvasTex(c, 1, 1);
}

export class Track {
  /**
   * @param {object} o
   *   points  Vector3[] control points (closed loop)
   *   width   road width in metres
   *   step    sample spacing (default 2.4)
   *   bank    max banking slope (default 0.09)
   */
  constructor(o) {
    this.width = o.width ?? 17;
    this.half = this.width / 2;
    this.curve = new THREE.CatmullRomCurve3(o.points, true, 'catmullrom', 0.5);
    const len = this.curve.getLength();
    this.step = o.step ?? 2.4;
    const n = Math.max(64, Math.round(len / this.step));
    this.n = n;
    this.step = len / n;
    this.length = this.step * n;
    this.bankMax = o.bank ?? 0.085;

    const pts = this.curve.getSpacedPoints(n); // n+1, last == first
    this.points = pts.slice(0, n);
    this.frames = [];
    for (let i = 0; i < n; i++) {
      const p = pts[i].clone();
      const pa = pts[(i - 1 + n) % n];
      const pb = pts[(i + 1) % n];
      const tan = new THREE.Vector3().subVectors(pb, pa).normalize();
      // right-handed Y-up: the driver's right hand side is tan × UP
      const right = new THREE.Vector3().crossVectors(tan, UP).normalize();
      this.frames.push({ p, tan, right, k: 0, slope: 0 });
    }
    // signed curvature (positive = turning right) and banking slope
    for (let i = 0; i < n; i++) {
      const a = this.frames[(i - 1 + n) % n].tan;
      const b = this.frames[(i + 1) % n].tan;
      const k = b.clone().sub(a).dot(this.frames[i].right) / (2 * this.step);
      this.frames[i].k = k;
      this.frames[i].bank = clamp(k * 26, -this.bankMax, this.bankMax) * -1;
    }
    // smooth banking so joints don't pop
    const banks = this.frames.map((f) => f.bank);
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < n; i++) {
        const a = banks[(i - 1 + n) % n];
        const b = banks[(i + 1) % n];
        banks[i] = (a + b + banks[i] * 2) / 4;
      }
    }
    for (let i = 0; i < n; i++) this.frames[i].bank = banks[i];

    this.ramps = [];
    this.pads = [];
    this.tunnels = [];
    this._tmp = new THREE.Vector3();

    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    for (const p of this.points) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
    this.bounds = { minX, maxX, minZ, maxZ };
    this.minY = minY;
    this.maxY = maxY;
  }

  wrap(s) {
    const L = this.length;
    let v = s % L;
    if (v < 0) v += L;
    return v;
  }

  /** signed shortest delta from a to b along the loop, in (-L/2, L/2] */
  delta(a, b) {
    let d = this.wrap(b) - this.wrap(a);
    const L = this.length;
    if (d > L / 2) d -= L;
    if (d < -L / 2) d += L;
    return d;
  }

  frame(s) {
    const t = this.wrap(s) / this.step;
    const i0 = Math.floor(t) % this.n;
    const i1 = (i0 + 1) % this.n;
    const f = t - Math.floor(t);
    const A = this.frames[i0];
    const B = this.frames[i1];
    if (!this._f) this._f = { p: new THREE.Vector3(), tan: new THREE.Vector3(), right: new THREE.Vector3(), k: 0, bank: 0, yaw: 0 };
    const out = this._f;
    out.p.copy(A.p).lerp(B.p, f);
    out.tan.copy(A.tan).lerp(B.tan, f).normalize();
    out.right.copy(A.right).lerp(B.right, f).normalize();
    out.k = A.k + (B.k - A.k) * f;
    out.bank = A.bank + (B.bank - A.bank) * f;
    out.yaw = Math.atan2(out.tan.x, out.tan.z);
    return out;
  }

  /** world position of a point (s along, lat across) */
  point(s, lat, out = new THREE.Vector3()) {
    const f = this.frame(s);
    out.copy(f.p).addScaledVector(f.right, lat);
    out.y += lat * Math.tan(f.bank);
    return out;
  }

  addRamp(s, len, h, lat = 0, width = 9) {
    this.ramps.push({ s: this.wrap(s), len, h, lat, width });
  }

  addPad(s, lat = 0, w = 3.4, len = 7) {
    this.pads.push({ s: this.wrap(s), lat, w, len });
  }

  addTunnel(s0, len, height = 6.4) {
    this.tunnels.push({ s: this.wrap(s0), len, height });
  }

  /** tunnel covering s, or null */
  tunnelAt(s, pad = 0) {
    for (const t of this.tunnels) {
      const d = this.delta(t.s, s);
      if (d >= -pad && d <= t.len + pad) return t;
    }
    return null;
  }

  rampHeight(s, lat) {
    let h = 0;
    for (const r of this.ramps) {
      const d = this.delta(r.s, s);
      if (d < 0 || d > r.len) continue;
      const side = 1 - clamp((Math.abs(lat - r.lat) - r.width * 0.5) / 2.2, 0, 1);
      if (side <= 0) continue;
      const t = d / r.len;
      h = Math.max(h, r.h * Math.pow(t, 1.35) * side);
    }
    return h;
  }

  /** ground height at (s, lat), including banking and ramps */
  groundY(s, lat) {
    const f = this.frame(s);
    return f.p.y + lat * Math.tan(f.bank) + this.rampHeight(s, lat);
  }

  /** pitch of the surface ahead (radians, + = uphill) */
  pitchAt(s, lat) {
    const d = 3.2;
    const a = this.groundY(s - d, lat);
    const b = this.groundY(s + d, lat);
    return Math.atan2(b - a, d * 2);
  }

  minimapPoints(count = 96) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const f = this.frame((i / count) * this.length);
      out.push([f.p.x, f.p.z]);
    }
    return out;
  }
}

/* ------------------------------------------------------------ geometry */

function ribbonGeometry(track, latA, latB, dyA = 0, dyB = 0, vScale = 8) {
  const N = track.n;
  const pos = new Float32Array((N + 1) * 2 * 3);
  const uv = new Float32Array((N + 1) * 2 * 2);
  const idx = [];
  for (let i = 0; i <= N; i++) {
    const j = i % N;
    const f = track.frames[j];
    const s = i * track.step;
    const a = typeof latA === 'function' ? latA(s, j) : latA;
    const b = typeof latB === 'function' ? latB(s, j) : latB;
    const ya = f.p.y + a * Math.tan(f.bank) + dyA;
    const yb = f.p.y + b * Math.tan(f.bank) + dyB;
    const o = i * 6;
    pos[o] = f.p.x + f.right.x * a;
    pos[o + 1] = ya;
    pos[o + 2] = f.p.z + f.right.z * a;
    pos[o + 3] = f.p.x + f.right.x * b;
    pos[o + 4] = yb;
    pos[o + 5] = f.p.z + f.right.z * b;
    const u = i * 4;
    uv[u] = 0;
    uv[u + 1] = s / vScale;
    uv[u + 2] = 1;
    uv[u + 3] = s / vScale;
    if (i < N) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** vertical wall following the road, e.g. a guardrail or tunnel side */
function wallGeometry(track, lat, y0, height) {
  const N = track.n;
  const pos = new Float32Array((N + 1) * 2 * 3);
  const uv = new Float32Array((N + 1) * 2 * 2);
  const idx = [];
  for (let i = 0; i <= N; i++) {
    const j = i % N;
    const f = track.frames[j];
    const s = i * track.step;
    const l = typeof lat === 'function' ? lat(s, j) : lat;
    const base = f.p.y + l * Math.tan(f.bank);
    const o = i * 6;
    pos[o] = f.p.x + f.right.x * l;
    pos[o + 1] = base + y0;
    pos[o + 2] = f.p.z + f.right.z * l;
    pos[o + 3] = pos[o];
    pos[o + 4] = base + y0 + height;
    pos[o + 5] = pos[o + 2];
    const u = i * 4;
    uv[u] = s / 4;
    uv[u + 1] = 0;
    uv[u + 2] = s / 4;
    uv[u + 3] = 1;
    if (i < N) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Build the visible circuit: photographed asphalt, painted markings, kerbs,
 * shoulders, embankment, guardrails, start gantry, jumps, boost gates and
 * concrete tunnels.
 */
export function buildTrackWorld(track, opts = {}) {
  const group = new THREE.Group();
  const env = opts.env;
  const dirt = !!opts.dirt;
  const night = !!opts.night;
  const W = track.width;
  const half = W / 2;
  const asphaltFile = opts.asphalt ?? 'tex-asphalt.jpg';

  const road = new THREE.Mesh(
    ribbonGeometry(track, -half, half, 0, 0, 9),
    photoMat(asphaltFile, {
      repeat: [W / 9, 1],
      color: dirt ? 0xd8b98d : night ? 0x9aa3b4 : 0xffffff,
      roughness: dirt ? 0.97 : night ? 0.5 : 0.78,
      metalness: dirt ? 0.02 : night ? 0.24 : 0.04,
      env,
      envIntensity: night ? 0.7 : 0.28,
      bumpScale: 0.55,
      bumpStrength: 1.3,
    })
  );
  // stretch the baked photo along the ribbon length (clone so the cached
  // texture keeps its own repeat for other meshes)
  road.material.map = road.material.map.clone();
  road.material.map.needsUpdate = true;
  road.material.map.wrapS = road.material.map.wrapT = THREE.RepeatWrapping;
  road.material.map.repeat.set(W / 9, 9 / 11);
  if (road.material.bumpMap) {
    road.material.bumpMap = road.material.bumpMap.clone();
    road.material.bumpMap.needsUpdate = true;
    road.material.bumpMap.repeat.copy(road.material.map.repeat);
  }
  road.receiveShadow = true;
  group.add(road);

  // painted markings, slightly above the asphalt so they stay razor sharp
  if (!dirt) {
    const mk = new THREE.Group();
    const dash = dashTexture(night ? 'rgba(236,240,248,0.85)' : 'rgba(248,250,254,0.92)');
    const solid = solidTexture(night ? 'rgba(236,240,248,0.8)' : 'rgba(248,250,254,0.9)');
    const lanes = 4;
    for (let i = 1; i < lanes; i++) {
      const lat = -half + (i / lanes) * W;
      const tex = dash.clone();
      tex.needsUpdate = true;
      tex.repeat.set(1, 1 / 13);
      const m = new THREE.Mesh(
        ribbonGeometry(track, lat - 0.09, lat + 0.09, 0.012, 0.012, 1),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.9 })
      );
      m.renderOrder = 2;
      mk.add(m);
    }
    for (const sd of [-1, 1]) {
      const tex = solid.clone();
      tex.needsUpdate = true;
      tex.repeat.set(1, 1 / 4);
      const lat = sd * (half - 0.42);
      const m = new THREE.Mesh(
        ribbonGeometry(track, lat - 0.11, lat + 0.11, 0.012, 0.012, 1),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.92 })
      );
      m.renderOrder = 2;
      mk.add(m);
    }
    group.add(mk);
  }

  // kerbs
  const kerbTex = curbTexture(dirt ? '#b8763a' : '#d92b32', dirt ? '#e8d8bc' : '#f4f6f8');
  kerbTex.repeat.set(1, 1);
  const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.68, metalness: 0.05, envMap: env, envMapIntensity: 0.25 });
  const kerbL = new THREE.Mesh(ribbonGeometry(track, -half - 1.05, -half, 0.055, 0.012, 4), kerbMat);
  const kerbR = new THREE.Mesh(ribbonGeometry(track, half, half + 1.05, 0.012, 0.055, 4), kerbMat);
  kerbL.receiveShadow = kerbR.receiveShadow = true;
  group.add(kerbL, kerbR);

  // gravel shoulder
  const shoulderMat = photoMat(dirt ? 'tex-sand.jpg' : 'tex-rock.jpg', {
    repeat: [1, 2.6],
    color: dirt ? 0xffffff : night ? 0x5c6472 : 0x9aa0a8,
    roughness: 1,
    metalness: 0.02,
    bumpScale: 0.4,
  });
  const shL = new THREE.Mesh(ribbonGeometry(track, -half - 3.2, -half - 1.05, -0.02, 0.03, 10), shoulderMat);
  const shR = new THREE.Mesh(ribbonGeometry(track, half + 1.05, half + 3.2, 0.03, -0.02, 10), shoulderMat);
  shL.receiveShadow = shR.receiveShadow = true;
  group.add(shL, shR);

  // embankment down to the plain
  const groundMat = photoMat(opts.groundTex ?? 'tex-grass.jpg', {
    repeat: [5, 3.75],
    color: opts.groundColor ?? 0xffffff,
    roughness: 1,
    metalness: 0,
    bumpScale: 0.3,
  });
  const skirtL = new THREE.Mesh(
    ribbonGeometry(track, () => -half - 3.2 - 40, () => -half - 3.2, -2.2, 0.0, 30),
    groundMat
  );
  const skirtR = new THREE.Mesh(
    ribbonGeometry(track, () => half + 3.2, () => half + 3.2 + 40, 0.0, -2.2, 30),
    groundMat
  );
  skirtL.receiveShadow = skirtR.receiveShadow = true;
  group.add(skirtL, skirtR);
  group.userData.groundMat = groundMat;

  // guardrails: metal beam + posts + reflector dots
  if (opts.rails !== false) {
    const railMat = new THREE.MeshStandardMaterial({
      color: night ? 0xb9c6da : 0xc3c9d2,
      metalness: 0.94,
      roughness: 0.28,
      envMap: env,
      envMapIntensity: 1.3,
      side: THREE.DoubleSide,
    });
    for (const sd of [-1, 1]) {
      const beam = new THREE.Mesh(wallGeometry(track, sd * (half + 2.4), 0.62, 0.32), railMat);
      beam.receiveShadow = true;
      group.add(beam);
      const beam2 = new THREE.Mesh(wallGeometry(track, sd * (half + 2.4), 0.26, 0.1), railMat);
      group.add(beam2);
      const posts = [];
      const count = Math.floor(track.length / 5);
      for (let i = 0; i < count; i++) {
        const f = track.frame((i / count) * track.length);
        const l = sd * (half + 2.4);
        posts.push({
          geo: new THREE.BoxGeometry(0.14, 1.06, 0.14),
          matrix: new THREE.Matrix4().makeTranslation(f.p.x + f.right.x * l, f.p.y + 0.53, f.p.z + f.right.z * l),
        });
      }
      if (posts.length) group.add(new THREE.Mesh(mergeInstances(posts), railMat));
    }
  }

  // ramps
  for (const r of track.ramps) group.add(buildRamp(track, r, { tint: dirt ? 0xd9b98e : 0xc9ccd2 }));

  // boost gates
  for (const p of track.pads) group.add(buildBoostPad(track, p));

  // tunnels
  for (const t of track.tunnels) group.add(buildTunnelShell(track, t, { crown: Math.max(11, t.height ?? 11) }));

  // start / finish gantry
  const startF = track.frame(0);
  const gantry = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1c2028, metalness: 0.8, roughness: 0.32, envMap: env, envMapIntensity: 1.2 });
  for (const sd of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.2, 0.55), postMat);
    post.position.copy(startF.p).addScaledVector(startF.right, sd * (half + 2.8));
    post.position.y = startF.p.y + 4.1;
    gantry.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(W + 6.4, 1.3, 0.8), postMat);
  beam.position.copy(startF.p);
  beam.position.y = startF.p.y + 7.9;
  beam.rotation.y = startF.yaw;
  gantry.add(beam);
  const bannerTex = (() => {
    const c = makeCanvas(1024, 160);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 1024, 0);
    g.addColorStop(0, '#070b14');
    g.addColorStop(0.5, '#16233c');
    g.addColorStop(1, '#070b14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 160);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#111318';
      ctx.fillRect(i * 42.6, 138, 42.6, 22);
    }
    ctx.fillStyle = '#eaf4ff';
    ctx.font = '900 74px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TURBO DRIVE', 512, 70);
    ctx.fillStyle = '#63d8ff';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('MOAON RACING', 512, 116);
    return canvasTex(c, 1, 1);
  })();
  for (const [rot, op] of [[startF.yaw, 1], [startF.yaw + Math.PI, 1]]) {
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(W + 2, 1.5),
      new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true, side: THREE.DoubleSide, opacity: op })
    );
    banner.position.copy(startF.p);
    banner.position.y = startF.p.y + 7.0;
    banner.rotation.y = rot;
    gantry.add(banner);
  }
  // start line chequer across the road
  const chequer = (() => {
    const c = makeCanvas(256, 64);
    const ctx = c.getContext('2d');
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#f4f6fa' : '#12151b';
        ctx.fillRect(x * 16, y * 16, 16, 16);
      }
    }
    return canvasTex(c, 1, 1);
  })();
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(W, 1.6),
    new THREE.MeshBasicMaterial({ map: chequer, transparent: true, opacity: 0.95, depthWrite: false })
  );
  line.rotation.order = 'YXZ';
  line.rotation.set(-Math.PI / 2, 0, -startF.yaw);
  line.position.copy(startF.p);
  line.position.y += 0.03;
  line.renderOrder = 3;
  group.add(line);
  group.add(gantry);

  return group;
}

export { chevronTexture, mulberry };
