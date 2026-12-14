import * as THREE from '../../libs/three.module.min.js';
import { clamp, rand, makeCanvas, canvasTex, noiseFill, mergeGeos, boxPart, meshOf } from './util.js';

/* =========================================================================
   Track — closed spline circuit with banking, ramps, boost pads, scenery.
   Everything the game needs to know about "the road" lives here.
   ========================================================================= */

const UP = new THREE.Vector3(0, 1, 0);

export function roadTexture(opts = {}) {
  const W = 256;
  const H = 512;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const base = opts.base || '#2a2d33';
  noiseFill(ctx, W, H, base, 26, 10000, 0.42);
  // coarse aggregate
  for (let i = 0; i < 1800; i++) {
    const v = Math.floor(rand(20, 70));
    ctx.fillStyle = `rgba(${v + 20},${v + 22},${v + 26},${rand(0.05, 0.2)})`;
    ctx.fillRect(rand(0, W), rand(0, H), rand(1, 2.4), rand(1, 2.4));
  }
  // long tyre polish bands per lane
  const lanes = opts.lanes ?? 4;
  for (let i = 0; i < lanes; i++) {
    const u = (i + 0.5) / lanes;
    for (const off of [-0.055, 0.055]) {
      const g = ctx.createLinearGradient((u + off - 0.04) * W, 0, (u + off + 0.04) * W, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(190,196,206,0.07)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect((u + off - 0.04) * W, 0, 0.08 * W, H);
    }
  }
  if (opts.dirt) {
    // rally: two packed-dirt ruts, no painted lines
    for (let i = 0; i < 2; i++) {
      const g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(120,96,64,0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(W * (0.28 + i * 0.34) - 22, 0, 44, H);
    }
  } else {
    // dashed lane dividers
    ctx.fillStyle = 'rgba(238,241,246,0.78)';
    for (let i = 1; i < lanes; i++) {
      const x = (i / lanes) * W;
      ctx.fillRect(x - 1.6, 0, 3.2, H * 0.42);
    }
    // solid edge lines
    ctx.fillStyle = 'rgba(244,246,250,0.9)';
    ctx.fillRect(W * 0.032, 0, 3, H);
    ctx.fillRect(W * 0.968 - 3, 0, 3, H);
  }
  const t = canvasTex(c, 1, 1);
  t.anisotropy = 8;
  return t;
}

export function curbTexture(colA = '#e23a3a', colB = '#f2f4f8') {
  const W = 128;
  const H = 64;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = colA;
  ctx.fillRect(0, 0, W / 2, H);
  ctx.fillStyle = colB;
  ctx.fillRect(W / 2, 0, W / 2, H);
  // grime
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(0,0,0,${rand(0.02, 0.12)})`;
    ctx.fillRect(rand(0, W), rand(0, H), rand(1, 6), rand(1, 4));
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
      const right = new THREE.Vector3().crossVectors(UP, tan).normalize();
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

    // 2D footprint for the minimap
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of this.points) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
    }
    this.bounds = { minX, maxX, minZ, maxZ };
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
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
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
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** partial strip between s0 and s0+len (for tunnels, bridges) */
function stripGeometry(track, s0, len, latA, latB, yA, yB, vScale = 6) {
  const n = Math.max(2, Math.ceil(len / track.step));
  const step = len / n;
  const pos = new Float32Array((n + 1) * 2 * 3);
  const uv = new Float32Array((n + 1) * 2 * 2);
  const idx = [];
  for (let i = 0; i <= n; i++) {
    const s = s0 + i * step;
    const f = track.frame(s);
    const o = i * 6;
    pos[o] = f.p.x + f.right.x * latA;
    pos[o + 1] = f.p.y + latA * Math.tan(f.bank) + yA;
    pos[o + 2] = f.p.z + f.right.z * latA;
    pos[o + 3] = f.p.x + f.right.x * latB;
    pos[o + 4] = f.p.y + latB * Math.tan(f.bank) + yB;
    pos[o + 5] = f.p.z + f.right.z * latB;
    const u = i * 4;
    uv[u] = 0; uv[u + 1] = (i * step) / vScale;
    uv[u + 2] = 1; uv[u + 3] = (i * step) / vScale;
    if (i < n) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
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
 * Build the visible circuit: asphalt, kerbs, gravel shoulders, guardrails,
 * embankment skirt, start/finish gantry, ramps, boost pads and tunnels.
 */
export function buildTrackWorld(track, opts = {}) {
  const group = new THREE.Group();
  const env = opts.env;
  const dirt = !!opts.dirt;
  const night = !!opts.night;
  const W = track.width;
  const half = W / 2;

  const road = new THREE.Mesh(
    ribbonGeometry(track, -half, half, 0, 0, 9),
    new THREE.MeshStandardMaterial({
      map: roadTexture({ base: dirt ? '#a9885f' : night ? '#282b32' : '#33363d', dirt, lanes: 4 }),
      roughness: dirt ? 0.95 : night ? 0.42 : 0.78,
      metalness: dirt ? 0.02 : night ? 0.28 : 0.08,
      envMap: env,
      envMapIntensity: night ? 0.75 : 0.22,
      color: 0xffffff,
    })
  );
  road.receiveShadow = true;
  group.add(road);

  // kerbs
  const kerbTex = curbTexture(dirt ? '#b8763a' : '#e23a3a', dirt ? '#e8d8bc' : '#f2f4f8');
  kerbTex.repeat.set(1, 1);
  const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.72, metalness: 0.05 });
  const kerbL = new THREE.Mesh(ribbonGeometry(track, -half - 1.05, -half, 0.055, 0.02, 4), kerbMat);
  const kerbR = new THREE.Mesh(ribbonGeometry(track, half, half + 1.05, 0.02, 0.055, 4), kerbMat);
  kerbL.receiveShadow = kerbR.receiveShadow = true;
  group.add(kerbL, kerbR);

  // gravel / dirt shoulder + wide embankment that meets the flat ground
  const shoulderMat = new THREE.MeshStandardMaterial({
    color: dirt ? 0xa58056 : night ? 0x2b2f38 : 0x4a5058,
    roughness: 0.98,
    metalness: 0.02,
  });
  const shL = new THREE.Mesh(ribbonGeometry(track, -half - 3.2, -half - 1.05, -0.02, 0.03, 10), shoulderMat);
  const shR = new THREE.Mesh(ribbonGeometry(track, half + 1.05, half + 3.2, 0.03, -0.02, 10), shoulderMat);
  shL.receiveShadow = shR.receiveShadow = true;
  group.add(shL, shR);

  const groundMat = new THREE.MeshStandardMaterial({
    color: opts.groundColor ?? (dirt ? 0x9c7a52 : night ? 0x161a20 : 0x53603f),
    roughness: 1,
    metalness: 0,
    map: opts.groundMap || null,
  });
  const skirtL = new THREE.Mesh(
    ribbonGeometry(track, (s) => -half - 3.2 - 34, () => -half - 3.2, -1.6, 0.0, 30),
    groundMat
  );
  const skirtR = new THREE.Mesh(
    ribbonGeometry(track, () => half + 3.2, (s) => half + 3.2 + 34, 0.0, -1.6, 30),
    groundMat
  );
  skirtL.receiveShadow = skirtR.receiveShadow = true;
  group.add(skirtL, skirtR);

  // guardrails
  if (opts.rails !== false) {
    const railMat = new THREE.MeshStandardMaterial({
      color: night ? 0xc7d2e2 : 0xb9c0ca,
      metalness: 0.92,
      roughness: 0.34,
      envMap: env,
      envMapIntensity: 1.1,
      side: THREE.DoubleSide,
    });
    for (const sd of [-1, 1]) {
      const beam = new THREE.Mesh(wallGeometry(track, sd * (half + 2.4), 0.55, 0.34), railMat);
      beam.castShadow = true;
      group.add(beam);
      const beam2 = new THREE.Mesh(wallGeometry(track, sd * (half + 2.4), 0.28, 0.1), railMat);
      group.add(beam2);
      // posts
      const posts = [];
      const count = Math.floor(track.length / 5);
      for (let i = 0; i < count; i++) {
        const f = track.frame((i / count) * track.length);
        const l = sd * (half + 2.4);
        posts.push({
          geo: new THREE.BoxGeometry(0.12, 1.0, 0.12),
          matrix: new THREE.Matrix4().makeTranslation(f.p.x + f.right.x * l, f.p.y + 0.5, f.p.z + f.right.z * l),
        });
      }
      if (posts.length) {
        const m = meshOf(posts, new THREE.MeshStandardMaterial({ color: 0x7b828d, metalness: 0.7, roughness: 0.5, envMap: env }));
        m.castShadow = true;
        group.add(m);
      }
    }
  }

  // ramps
  const rampMat = new THREE.MeshStandardMaterial({
    map: (() => {
      const c = makeCanvas(128, 128);
      const ctx = c.getContext('2d');
      ctx.fillStyle = dirt ? '#7a5a3a' : '#3b4048';
      ctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(255,214,80,0.85)' : 'rgba(20,20,24,0.85)';
        ctx.fillRect(0, i * 16, 128, 8);
      }
      return canvasTex(c, 1, 1);
    })(),
    roughness: 0.8,
    metalness: 0.1,
  });
  for (const r of track.ramps) {
    const steps = 10;
    const seg = r.len / steps;
    const geo = [];
    for (let i = 0; i < steps; i++) {
      const s0 = r.s + i * seg;
      const h0 = r.h * Math.pow(i / steps, 1.35);
      const h1 = r.h * Math.pow((i + 1) / steps, 1.35);
      const f = track.frame(s0 + seg / 2);
      const w = r.width;
      const deck = new THREE.BoxGeometry(w, 0.28, seg * 1.02);
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(
          f.p.x + f.right.x * r.lat,
          f.p.y + (h0 + h1) / 2 + 0.02,
          f.p.z + f.right.z * r.lat
        ),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.atan2(h1 - h0, seg), f.yaw, 0, 'YXZ')),
        new THREE.Vector3(1, 1, 1)
      );
      geo.push({ geo: deck, matrix: m });
    }
    const m = new THREE.Mesh(mergeGeos(geo), rampMat);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  // boost pads
  const padTex = (() => {
    const c = makeCanvas(128, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(8,20,40,0.85)';
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 3; i++) {
      const y = 40 + i * 70;
      ctx.fillStyle = i === 0 ? '#63f0ff' : '#3ab8ff';
      ctx.beginPath();
      ctx.moveTo(24, y + 46);
      ctx.lineTo(64, y);
      ctx.lineTo(104, y + 46);
      ctx.lineTo(104, y + 66);
      ctx.lineTo(64, y + 20);
      ctx.lineTo(24, y + 66);
      ctx.closePath();
      ctx.fill();
    }
    return canvasTex(c, 1, 1);
  })();
  for (const p of track.pads) {
    const f = track.frame(p.s);
    const g = new THREE.Mesh(
      new THREE.PlaneGeometry(p.w, p.len),
      new THREE.MeshBasicMaterial({ map: padTex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    g.rotation.set(-Math.PI / 2, 0, -f.yaw + Math.PI);
    g.rotation.order = 'YXZ';
    g.position.copy(f.p).addScaledVector(f.right, p.lat);
    g.position.y += 0.05 + p.lat * Math.tan(f.bank);
    group.add(g);
    p.mesh = g;
    // side glow strips
    for (const sd of [-1, 1]) {
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(0.28, p.len),
        new THREE.MeshBasicMaterial({ color: 0x49d8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      strip.rotation.order = 'YXZ';
      strip.rotation.set(-Math.PI / 2, 0, -f.yaw + Math.PI);
      strip.position.copy(f.p).addScaledVector(f.right, p.lat + sd * p.w * 0.5);
      strip.position.y += 0.06;
      group.add(strip);
    }
  }

  // tunnels — solid walls + continuous ceiling + ribs + lamps
  for (const t of track.tunnels) {
    const H = t.height || 6.6;
    const L = half + 2.6;
    const concrete = new THREE.MeshStandardMaterial({ color: 0x3a3f48, roughness: 0.9, metalness: 0.08, side: THREE.DoubleSide });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x2a2e36, roughness: 0.95, metalness: 0.05, side: THREE.DoubleSide });
    for (const sd of [-1, 1]) {
      const wall = new THREE.Mesh(stripGeometry(track, t.s, t.len, sd * L, sd * L, 0, H, 6), concrete);
      wall.receiveShadow = true;
      group.add(wall);
      // inner wainscot band
      const band = new THREE.Mesh(stripGeometry(track, t.s, t.len, sd * (L - 0.06), sd * (L - 0.06), 0.9, 1.1, 6), new THREE.MeshStandardMaterial({ color: 0xc9ccd4, roughness: 0.7 }));
      group.add(band);
    }
    const ceiling = new THREE.Mesh(stripGeometry(track, t.s, t.len, -L, L, H, H, 8), ceilMat);
    group.add(ceiling);
    // ribs
    const ribs = [];
    const nRib = Math.max(2, Math.floor(t.len / 6));
    for (let i = 0; i <= nRib; i++) {
      const s = t.s + (i / nRib) * t.len;
      const f = track.frame(s);
      for (const sd of [-1, 1]) {
        ribs.push({
          geo: new THREE.BoxGeometry(0.44, H, 0.44),
          matrix: new THREE.Matrix4().makeTranslation(f.p.x + f.right.x * sd * (L - 0.2), f.p.y + H / 2, f.p.z + f.right.z * sd * (L - 0.2)),
        });
      }
      ribs.push({
        geo: new THREE.BoxGeometry(track.width + 5.6, 0.42, 0.42),
        matrix: new THREE.Matrix4().compose(
          new THREE.Vector3(f.p.x, f.p.y + H - 0.2, f.p.z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, 0)),
          new THREE.Vector3(1, 1, 1)
        ),
      });
    }
    group.add(meshOf(ribs, concrete));
    // ceiling lamps
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc });
    const lampGeo = [];
    const nLamp = Math.max(2, Math.floor(t.len / 9));
    for (let i = 0; i < nLamp; i++) {
      const s = t.s + ((i + 0.5) / nLamp) * t.len;
      const f = track.frame(s);
      lampGeo.push({
        geo: new THREE.BoxGeometry(2.6, 0.12, 0.5),
        matrix: new THREE.Matrix4().compose(
          new THREE.Vector3(f.p.x, f.p.y + H - 0.42, f.p.z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, 0)),
          new THREE.Vector3(1, 1, 1)
        ),
      });
    }
    group.add(meshOf(lampGeo, lampMat, false, false));
    // portal frames
    const portalMat = new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: 0.8, metalness: 0.2 });
    for (const s of [t.s, t.s + t.len]) {
      const f = track.frame(s);
      const frame = new THREE.Group();
      for (const sd of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.9, H + 0.6, 1.2), portalMat);
        post.position.set(sd * (L + 0.3), (H + 0.6) / 2, 0);
        frame.add(post);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(track.width + 7.4, 0.9, 1.2), portalMat);
      top.position.y = H + 0.35;
      frame.add(top);
      frame.position.set(f.p.x, f.p.y, f.p.z);
      frame.rotation.y = f.yaw;
      group.add(frame);
    }
  }

  // start / finish gantry
  const startF = track.frame(0);
  const gantry = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x21252c, metalness: 0.7, roughness: 0.4 });
  for (const sd of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.4, 0.6), postMat);
    post.position.copy(startF.p).addScaledVector(startF.right, sd * (half + 2.6));
    post.position.y = startF.p.y + 3.7;
    gantry.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(W + 6, 1.5, 0.9), postMat);
  beam.position.copy(startF.p);
  beam.position.y = startF.p.y + 7.0;
  beam.rotation.y = startF.yaw;
  gantry.add(beam);
  const bannerTex = (() => {
    const c = makeCanvas(512, 96);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, '#0b1220');
    g.addColorStop(0.5, '#12203a');
    g.addColorStop(1, '#0b1220');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 96);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#111318';
      ctx.fillRect(i * 32, 0, 32, 12);
      ctx.fillStyle = i % 2 ? '#111318' : '#ffffff';
      ctx.fillRect(i * 32, 84, 32, 12);
    }
    ctx.fillStyle = '#eaf4ff';
    ctx.font = '900 46px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TURBO DRIVE', 256, 50);
    return canvasTex(c, 1, 1);
  })();
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(W + 2, 1.3),
    new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true, side: THREE.DoubleSide })
  );
  banner.position.copy(startF.p);
  banner.position.y = startF.p.y + 6.2;
  banner.rotation.y = startF.yaw + Math.PI;
  gantry.add(banner.clone());
  banner.rotation.y = startF.yaw;
  gantry.add(banner);
  group.add(gantry);

  return group;
}

/* --------------------------------------------------------------- scenery */

export function scatterTrees(track, group, opts = {}) {
  const count = opts.count ?? 90;
  const inner = (opts.inner ?? track.half + 9);
  const outer = (opts.outer ?? track.half + 48);
  const geos = [];
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.2, 6);
  const coneA = new THREE.ConeGeometry(1.9, 4.4, 7);
  const coneB = new THREE.ConeGeometry(1.45, 3.6, 7);
  const coneC = new THREE.ConeGeometry(0.95, 2.8, 7);
  for (let i = 0; i < count; i++) {
    const s = rand(0, track.length);
    const sd = Math.random() < 0.5 ? -1 : 1;
    const lat = sd * rand(inner, outer);
    const f = track.frame(s);
    const x = f.p.x + f.right.x * lat;
    const z = f.p.z + f.right.z * lat;
    const y = f.p.y - 0.4;
    const sc = rand(0.75, 1.7);
    geos.push({ geo: trunkGeo.clone(), matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y + 1.1 * sc, z), new THREE.Quaternion(), new THREE.Vector3(sc, sc, sc)) });
    const rot = new THREE.Quaternion().setFromAxisAngle(UP, rand(0, 6));
    geos.push({ geo: coneA.clone(), matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y + 3.4 * sc, z), rot, new THREE.Vector3(sc, sc, sc)) });
    geos.push({ geo: coneB.clone(), matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y + 5.1 * sc, z), rot, new THREE.Vector3(sc, sc, sc)) });
    geos.push({ geo: coneC.clone(), matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y + 6.4 * sc, z), rot, new THREE.Vector3(sc, sc, sc)) });
  }
  const foliage = new THREE.Mesh(
    mergeGeos(geos.filter((_, i) => i % 4 !== 0).map((g) => ({ geo: g.geo, matrix: g.matrix }))),
    new THREE.MeshStandardMaterial({ color: opts.color ?? 0x2c5233, roughness: 0.9, flatShading: true })
  );
  foliage.castShadow = true;
  group.add(foliage);
  const trunks = new THREE.Mesh(
    mergeGeos(geos.filter((_, i) => i % 4 === 0)),
    new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 0.95 })
  );
  group.add(trunks);
  return foliage;
}

export function scatterRocks(track, group, opts = {}) {
  const count = opts.count ?? 70;
  const inner = (opts.inner ?? track.half + 8);
  const outer = (opts.outer ?? track.half + 46);
  const items = [];
  const base = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < count; i++) {
    const s = rand(0, track.length);
    const sd = Math.random() < 0.5 ? -1 : 1;
    const lat = sd * rand(inner, outer);
    const f = track.frame(s);
    const sc = rand(0.6, 3.2);
    items.push({
      geo: base.clone(),
      matrix: new THREE.Matrix4().compose(
        new THREE.Vector3(f.p.x + f.right.x * lat, f.p.y + sc * 0.4, f.p.z + f.right.z * lat),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(0, 3), rand(0, 3), rand(0, 3))),
        new THREE.Vector3(sc, sc * 0.72, sc * rand(0.8, 1.3))
      ),
    });
  }
  const m = new THREE.Mesh(
    mergeGeos(items),
    new THREE.MeshStandardMaterial({ color: opts.color ?? 0x8a7f70, roughness: 0.97, flatShading: true })
  );
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

export function buildMountainRing(center, radius, opts = {}) {
  const g = new THREE.Group();
  const count = opts.count ?? 26;
  const items = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rand(-0.06, 0.06);
    const r = radius * rand(0.85, 1.25);
    const h = rand(opts.minH ?? 40, opts.maxH ?? 120);
    const w = rand(30, 80);
    items.push({
      geo: new THREE.ConeGeometry(w, h, 5),
      matrix: new THREE.Matrix4().compose(
        new THREE.Vector3(center.x + Math.cos(a) * r, h * 0.36 - 12, center.z + Math.sin(a) * r),
        new THREE.Quaternion().setFromAxisAngle(UP, rand(0, 3)),
        new THREE.Vector3(1, 1, 1)
      ),
    });
  }
  const m = new THREE.Mesh(
    mergeGeos(items),
    new THREE.MeshStandardMaterial({ color: opts.color ?? 0x6d6a72, roughness: 1, flatShading: true, fog: true })
  );
  g.add(m);
  return g;
}

export function buildCityRing(track, opts = {}) {
  const g = new THREE.Group();
  const center = opts.center ?? new THREE.Vector3(0, 0, 0);
  const count = opts.count ?? 80;
  const winTex = opts.windowTex;
  const items = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rand(-0.04, 0.04);
    const r = rand(opts.inner ?? 120, opts.outer ?? 320);
    const h = rand(18, 90);
    const w = rand(12, 30);
    const x = center.x + Math.cos(a) * r;
    const z = center.z + Math.sin(a) * r;
    const d = w * rand(0.7, 1.3);
    const geo = new THREE.BoxGeometry(w, h, d);
    // tile the window texture with the building size so windows stay window-sized
    const uvs = geo.attributes.uv;
    const su = Math.max(1, Math.round(w / 9));
    const sv = Math.max(1, Math.round(h / 11));
    for (let k = 0; k < uvs.count; k++) uvs.setXY(k, uvs.getX(k) * su, uvs.getY(k) * sv);
    items.push({
      geo,
      matrix: new THREE.Matrix4().compose(
        new THREE.Vector3(x, h / 2 - 8, z),
        new THREE.Quaternion().setFromAxisAngle(UP, rand(0, 3)),
        new THREE.Vector3(1, 1, 1)
      ),
    });
  }
  const useWin = !!opts.useWindows && !!winTex;
  const mat = new THREE.MeshStandardMaterial({
    color: opts.color ?? 0x55637a,
    roughness: useWin ? 0.62 : 0.9,
    metalness: useWin ? 0.38 : 0.1,
    emissive: new THREE.Color(useWin ? 0xffffff : 0x000000),
    emissiveIntensity: useWin ? 1.25 : 0,
    map: useWin ? winTex : null,
    emissiveMap: useWin ? winTex : null,
  });
  const m = new THREE.Mesh(mergeGeos(items), mat);
  g.add(m);
  return g;
}


/** Street lamps along the circuit — posts + emissive heads, merged for speed. */
export function buildLamps(track, group, opts = {}) {
  const every = opts.every ?? 46;
  const count = Math.floor(track.length / every);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c636e, metalness: 0.7, roughness: 0.45 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d6,
    emissive: 0xffdf9a,
    emissiveIntensity: opts.night ? 3.4 : 1.2,
    roughness: 0.3,
  });
  const posts = [];
  const heads = [];
  for (let i = 0; i < count; i++) {
    const s = (i / count) * track.length;
    const sd = i % 2 ? 1 : -1;
    const f = track.frame(s);
    const lat = sd * (track.half + 3.0);
    const x = f.p.x + f.right.x * lat;
    const z = f.p.z + f.right.z * lat;
    const y = f.p.y;
    posts.push({
      geo: new THREE.CylinderGeometry(0.11, 0.16, 8.4, 6),
      matrix: new THREE.Matrix4().makeTranslation(x, y + 4.2, z),
    });
    posts.push({
      geo: new THREE.CylinderGeometry(0.08, 0.08, 2.2, 5),
      matrix: new THREE.Matrix4().compose(
        new THREE.Vector3(x - f.right.x * sd * 1.0, y + 8.3, z - f.right.z * sd * 1.0),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, Math.PI / 2.4, 'YXZ')),
        new THREE.Vector3(1, 1, 1)
      ),
    });
    heads.push({
      geo: new THREE.BoxGeometry(1.0, 0.16, 0.36),
      matrix: new THREE.Matrix4().compose(
        new THREE.Vector3(x - f.right.x * sd * 2.0, y + 8.05, z - f.right.z * sd * 2.0),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, 0)),
        new THREE.Vector3(1, 1, 1)
      ),
    });
  }
  const pm = new THREE.Mesh(mergeGeos(posts), postMat);
  pm.castShadow = true;
  group.add(pm);
  group.add(new THREE.Mesh(mergeGeos(heads), headMat));
}
