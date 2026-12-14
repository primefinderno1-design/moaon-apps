import * as THREE from '../../libs/three.module.min.js';
import { clamp, lerp } from './util.js';

/* =====================================================================
   carbody.js — smooth, continuous car body surfaces.

   A car body here is ONE continuous parametric skin: an underbody well
   that sweeps up into the wheel arch lip, the fender/door flank, the
   tumblehome, and over the roof/hood — all sampled from a smooth spline
   along the length. Glass, trim and paint come out of the SAME grid, so
   the windshield and side windows are flush with the body instead of
   being boxes stuck on top. Normals are computed analytically over the
   full grid, so the paint reflects like a real painted panel.
   ===================================================================== */

const CR = (p0, p1, p2, p3, t) => {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};

/** Catmull-Rom sampler over keyframes given as { z: [...], field: [...] }. */
export function makeProfile(keys) {
  const z = keys.z;
  const fields = Object.keys(keys).filter((k) => k !== 'z');
  const n = z.length;
  return (zz) => {
    let i = 0;
    if (zz >= z[n - 1]) i = n - 2;
    else if (zz > z[0]) {
      while (i < n - 2 && zz > z[i + 1]) i++;
    }
    const t = clamp((zz - z[i]) / Math.max(1e-6, z[i + 1] - z[i]), 0, 1);
    const out = { z: zz };
    for (const f of fields) {
      const v = keys[f];
      out[f] = CR(v[Math.max(0, i - 1)], v[i], v[i + 1], v[Math.min(n - 1, i + 2)], t);
    }
    return out;
  };
}

/* -------- section topology (intervals per band, per half section) ----- */
const BAND = { well: 8, lower: 12, upper: 9, top: 9 };
const P_LIP = BAND.well; // 8
const P_BELT = P_LIP + BAND.lower; // 20
const P_EDGE = P_BELT + BAND.upper; // 29
const P_MID = P_EDGE + BAND.top; // 38  (top centre)
export const RING_N = P_MID * 2; // 76 (index 0 = bottom centre, wraps)

function bez(out, ax, ay, bx, by, cx, cy, dx, dy, n, start, skipFirst) {
  for (let k = skipFirst ? 1 : 0; k <= n; k++) {
    const t = k / n;
    const it = 1 - t;
    const x = it * it * it * ax + 3 * it * it * t * bx + 3 * it * t * t * cx + t * t * t * dx;
    const y = it * it * it * ay + 3 * it * it * t * by + 3 * it * t * t * cy + t * t * t * dy;
    out[start + k] = [x, y];
  }
}

/** Half section (right side, bottom centre → top centre) as 39 points. */
function halfSection(sec, out) {
  const { w, wTop, yFloor, yBelt, yTop, crown } = sec;
  const yb = Math.max(sec.yBot, yFloor + 0.02);
  const wl = w * 0.994;
  // underbody → wheel-arch lip: the wall tucks inboard first, then rises to the
  // lip almost horizontally, so the wheel sits inside a real recessed arch
  const dyb = Math.max(0.02, yb - yFloor);
  bez(out, 0, yFloor, w * 0.19, yFloor + 0.012, w * 0.67, yb - dyb * 0.035, wl, yb, BAND.well, 0, false);
  // flank below the belt
  const hb = Math.max(0.02, yBelt - yb);
  bez(out, wl, yb, w * 1.013, yb + hb * 0.52, w * 1.005, yBelt - hb * 0.16, w, yBelt, BAND.lower, P_LIP, true);
  // tumblehome to the roof / hood edge
  const ht = Math.max(0.01, yTop - yBelt);
  bez(out, w, yBelt, w * 0.992, yBelt + ht * 0.26, wTop * 1.09, yTop - ht * 0.34, wTop, yTop, BAND.upper, P_BELT, true);
  // roof / hood crown to the centreline
  bez(out, wTop, yTop, wTop * 0.64, yTop + crown * 0.7, wTop * 0.24, yTop + crown, 0, yTop + crown, BAND.top, P_EDGE, true);
}

const sideIdx = (i) => {
  const n = RING_N;
  if (i <= P_MID) return i;
  return n - i;
};

function bandOfQuad(i) {
  const s = sideIdx(i % RING_N);
  if (s < P_LIP) return 'well';
  if (s < P_BELT) return 'lower';
  if (s < P_EDGE) return 'upper';
  return 'top';
}

/* ---------------------------------------------------------------- grid */

export function buildShell(spec, paintMat, mats, opts = {}) {
  const profile = makeProfile(spec.profile);
  const nS = spec.stations || 100;
  const N = RING_N;
  const zA = spec.profile.z[0];
  const zB = spec.profile.z[spec.profile.z.length - 1];
  const arches = spec.arches || [];
  const gap = spec.archGap ?? 0.055;
  const flare = spec.flare ?? 0.028;
  const fw = spec.flareWidth ?? 0.6;

  const zs = [];
  for (let j = 0; j < nS; j++) {
    const u = j / (nS - 1);
    const e = opts.linearZ ? u : 0.5 - 0.5 * Math.cos(Math.PI * u);
    zs.push(zA + (zB - zA) * e);
  }

  const secs = [];
  for (let j = 0; j < nS; j++) {
    const z = zs[j];
    const s = profile(z);
    // wheel arches raise the outer skin's bottom edge
    let archY = -Infinity;
    let bump = 0;
    for (const a of arches) {
      const d = Math.abs(z - a.z);
      const ra = a.r + gap;
      if (d < ra) archY = Math.max(archY, a.r + Math.sqrt(Math.max(0, ra * ra - d * d)));
      const k = Math.max(0, 1 - d / fw);
      bump += 0.5 - 0.5 * Math.cos(Math.PI * k);
    }
    s.yBot = Math.max(s.yRocker, archY);
    s.w = s.w + flare * Math.min(1.35, bump);
    s.yBelt = Math.max(s.yBelt, s.yBot + 0.035);
    s.wTop = Math.min(s.wTop, s.w * 0.98);
    secs.push(s);
  }

  // points [j][i] = {x, y}
  const half = new Array(P_MID + 1);
  const P = [];
  for (let j = 0; j < nS; j++) {
    halfSection(secs[j], half);
    const ring = new Array(N);
    for (let i = 0; i <= P_MID; i++) ring[i] = [half[i][0], half[i][1]];
    for (let i = P_MID + 1; i < N; i++) {
      const src = N - i;
      ring[i] = [-half[src][0], half[src][1]];
    }
    P.push(ring);
  }

  // analytic smooth normals over the whole grid
  const NRM = [];
  const A = new THREE.Vector3();
  const B = new THREE.Vector3();
  const C = new THREE.Vector3();
  const T1 = new THREE.Vector3();
  const T2 = new THREE.Vector3();
  const nv = new THREE.Vector3();
  const cy = (s) => (s.yFloor + s.yTop + s.yBelt) / 3;
  for (let j = 0; j < nS; j++) {
    const row = new Array(N);
    const jm = Math.max(0, j - 1);
    const jp = Math.min(nS - 1, j + 1);
    for (let i = 0; i < N; i++) {
      const ip = (i + 1) % N;
      const im = (i - 1 + N) % N;
      A.set(P[jm][i][0], P[jm][i][1], zs[jm]);
      B.set(P[jp][i][0], P[jp][i][1], zs[jp]);
      T2.subVectors(B, A);
      C.set(P[j][ip][0], P[j][ip][1], zs[j]);
      A.set(P[j][im][0], P[j][im][1], zs[j]);
      T1.subVectors(C, A);
      nv.crossVectors(T1, T2).normalize();
      const cx = P[j][i][0];
      const ccy = cy(secs[j]);
      if (nv.x * cx + nv.y * (P[j][i][1] - ccy) < 0) nv.multiplyScalar(-1);
      if (!isFinite(nv.x) || nv.lengthSq() < 1e-8) nv.set(0, 1, 0);
      row[i] = [nv.x, nv.y, nv.z];
    }
    NRM.push(row);
  }

  /* ------------------------------------------------ material classify */
  const glass = spec.glass || {};
  const inR = (r, z) => !!r && z >= Math.min(r[0], r[1]) && z <= Math.max(r[0], r[1]);
  const sideG = glass.side;
  const windG = glass.front;
  const rearG = glass.rear;
  const trims = spec.trim !== false;
  const groups = { paint: [], glass: [], trim: [], well: [], accent: [] };
  const inset = opts.insetWidth ?? 1; // quads of black surround

  const cls = (j, i) => {
    const z = (zs[j] + zs[j + 1]) / 2;
    const band = bandOfQuad(i);
    if (band === 'well') return 'well';
    if (band === 'lower') return 'paint';
    if (band === 'upper') {
      if (!inR(sideG, z)) return 'paint';
      const s = sideIdx(i % RING_N);
      if (trims && s <= P_BELT + inset - 1) return 'trim';
      return 'glass';
    }
    // top band: windshield / rear screen / roof
    if (inR(windG, z) || inR(rearG, z)) {
      return 'glass';
    }
    return 'paint';
  };

  for (let j = 0; j < nS - 1; j++) {
    for (let i = 0; i < N; i++) {
      const i2 = (i + 1) % N;
      const g = cls(j, i);
      groups[g].push([j * N + i, j * N + i2, (j + 1) * N + i2, (j + 1) * N + i]);
    }
  }

  const geoFrom = (quads) => {
    const map = new Map();
    let vi = 0;
    const pos = [];
    const nor = [];
    for (const q of quads) {
      for (const id of q) {
        if (!map.has(id)) {
          map.set(id, vi++);
          const j = Math.floor(id / N);
          const i = id % N;
          pos.push(P[j][i][0], P[j][i][1], zs[j]);
          nor.push(NRM[j][i][0], NRM[j][i][1], NRM[j][i][2]);
        }
      }
    }
    const idx = [];
    for (const q of quads) {
      idx.push(map.get(q[0]), map.get(q[1]), map.get(q[2]));
      idx.push(map.get(q[0]), map.get(q[2]), map.get(q[3]));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  };

  const group = new THREE.Group();
  const matFor = {
    paint: paintMat,
    glass: mats.glass,
    trim: mats.trim || mats.plastic,
    well: mats.well || mats.plastic,
    accent: mats.accent || mats.plastic,
  };
  const meshes = {};
  for (const k of Object.keys(groups)) {
    if (!groups[k].length) continue;
    const mesh = new THREE.Mesh(geoFrom(groups[k]), matFor[k]);
    mesh.castShadow = k !== 'glass' && k !== 'well';
    mesh.receiveShadow = true;
    group.add(mesh);
    meshes[k] = mesh;
  }

  // end caps: a shallow dome so the nose/bumper reads as modelled sheet metal
  const capGeo = (j, dir, dome) => {
    const ring = P[j];
    const z0 = zs[j];
    let cx = 0;
    let cyy = 0;
    for (let i = 0; i < N; i++) {
      cx += ring[i][0];
      cyy += ring[i][1];
    }
    cx /= N;
    cyy /= N;
    const steps = dome > 0 ? 4 : 1;
    const pos = [];
    const idx = [];
    for (let k = 0; k <= steps; k++) {
      const u = k / (steps + 1);
      const scale = 1 - u * u * 0.98;
      const dz = dome * (1 - Math.sqrt(Math.max(0, 1 - u * u))) ;
      for (let i = 0; i < N; i++) {
        pos.push(cx + (ring[i][0] - cx) * scale, cyy + (ring[i][1] - cyy) * scale, z0 + dir * dz);
      }
    }
    const base = steps + 1;
    pos.push(cx, cyy, z0 + dir * dome);
    for (let k = 0; k < steps; k++) {
      for (let i = 0; i < N; i++) {
        const i2 = (i + 1) % N;
        const a = k * N + i;
        const b = k * N + i2;
        const c = (k + 1) * N + i2;
        const d = (k + 1) * N + i;
        if (dir > 0) idx.push(a, b, c, a, c, d);
        else idx.push(a, c, b, a, d, c);
      }
    }
    const last = (base - 1) * N;
    for (let i = 0; i < N; i++) {
      const i2 = (i + 1) % N;
      if (dir > 0) idx.push(last + i, last + i2, base * N);
      else idx.push(last + i2, last + i, base * N);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const capMeshes = [];
  if (opts.caps !== false) {
    const rear = new THREE.Mesh(capGeo(0, -1, spec.domeRear ?? 0), paintMat);
    const front = new THREE.Mesh(capGeo(nS - 1, 1, spec.domeFront ?? 0.05), paintMat);
    rear.receiveShadow = front.receiveShadow = true;
    rear.castShadow = front.castShadow = true;
    group.add(rear, front);
    capMeshes.push(rear, front);
  }

  /* ----------------------------------------------------------- helpers */
  const idxAt = (z) => {
    let best = 0;
    let bd = Infinity;
    for (let j = 0; j < nS; j++) {
      const d = Math.abs(zs[j] - z);
      if (d < bd) {
        bd = d;
        best = j;
      }
    }
    return best;
  };

  /** point on the skin at station z, side index s, side ±1 */
  const surfacePoint = (z, s, side = 1) => {
    const j = idxAt(z);
    const i = side > 0 ? s : (N - s) % N;
    return {
      pos: new THREE.Vector3(P[j][i][0], P[j][i][1], zs[j]),
      nrm: new THREE.Vector3(NRM[j][i][0], NRM[j][i][1], NRM[j][i][2]),
      sec: secs[j],
      j,
      i,
    };
  };

  /** a thin plate that hugs the skin — lights, grilles, vents, decals */
  const patch = (z0, z1, s0, s1, side = 1, offset = 0.008) => {
    const jA = idxAt(Math.min(z0, z1));
    const jB = idxAt(Math.max(z0, z1));
    const pos = [];
    const nor = [];
    const uvs = [];
    const map = new Map();
    const idx = [];
    const iFor = (s) => (side > 0 ? s : (N - s) % N);
    const rows = [];
    for (let j = jA; j <= jB; j++) {
      const row = [];
      for (let s = s0; s <= s1; s++) {
        const i = iFor(s);
        const p = [P[j][i][0], P[j][i][1], zs[j]];
        const n = NRM[j][i];
        const id = j * 10000 + s;
        row.push(id);
        if (!map.has(id)) {
          map.set(id, pos.length / 3);
          pos.push(p[0] + n[0] * offset, p[1] + n[1] * offset, p[2] + n[2] * offset);
          nor.push(n[0], n[1], n[2]);
          const u = (j - jA) / Math.max(1, jB - jA);
          const v = (s - s0) / Math.max(1, s1 - s0);
          uvs.push(side > 0 ? u : 1 - u, v);
        }
      }
      rows.push(row);
    }
    const cnt = s1 - s0 + 1;
    for (let r = 0; r < rows.length - 1; r++) {
      for (let c = 0; c < cnt - 1; c++) {
        const a = map.get(rows[r][c]);
        const b = map.get(rows[r][c + 1]);
        const cc = map.get(rows[r + 1][c + 1]);
        const d = map.get(rows[r + 1][c]);
        if (side > 0) idx.push(a, b, cc, a, cc, d);
        else idx.push(a, cc, b, a, d, cc);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  };

  return {
    group,
    meshes,
    capMeshes,
    P,
    NRM,
    zs,
    secs,
    N,
    nS,
    zA,
    zB,
    idxAt,
    surfacePoint,
    patch,
    spec,
  };
}

/* ------------------------------------------------------------- wheels */

export function buildWheelKit(mats, o = {}) {
  const r = o.r ?? 0.34;
  const w = o.w ?? 0.26;
  const rimR = o.rimR ?? r * 0.63;
  const monster = !!o.monster;
  const pivot = new THREE.Group();
  const spin = new THREE.Group();
  pivot.add(spin);

  const sidewall = monster ? 0.55 : 0.42;
  const prof = [
    [rimR * 0.99, -w * 0.5],
    [r * (1 - sidewall * 0.86), -w * 0.5 - 0.006],
    [r * (1 - sidewall * 0.55), -w * 0.5 + w * 0.10],
    [r * 0.995, -w * 0.30],
    [r, -w * 0.12],
    [r * 1.002, 0],
    [r, w * 0.12],
    [r * 0.995, w * 0.30],
    [r * (1 - sidewall * 0.55), w * 0.5 - w * 0.10],
    [r * (1 - sidewall * 0.86), w * 0.5 + 0.006],
    [rimR * 0.99, w * 0.5],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const tg = new THREE.LatheGeometry(prof, monster ? 34 : 30);
  tg.rotateZ(Math.PI / 2);
  const tyre = new THREE.Mesh(tg, mats.rubber);
  tyre.castShadow = true;
  tyre.receiveShadow = true;
  spin.add(tyre);

  // tread grooves
  const grooves = [];
  for (let k = -1; k <= 1; k++) {
    grooves.push({
      geo: new THREE.TorusGeometry(r * 0.999, monster ? 0.012 : 0.007, 4, 30),
      matrix: new THREE.Matrix4()
        .makeTranslation(k * w * (monster ? 0.22 : 0.16), 0, 0)
        .multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)),
    });
  }
  const gm = new THREE.Mesh(mergeSimple(grooves), mats.tread);
  spin.add(gm);

  // rim: dished face, tapered spokes, lip ring, hub
  const parts = [];
  const face = w * 0.5 - 0.02;
  parts.push({
    geo: new THREE.CylinderGeometry(rimR * 0.985, rimR * 0.985, w * 0.62, 30),
    matrix: new THREE.Matrix4().makeRotationZ(Math.PI / 2),
  });
  parts.push({
    geo: new THREE.TorusGeometry(rimR * 0.94, monster ? 0.033 : 0.021, 8, 30),
    matrix: new THREE.Matrix4().makeTranslation(face * 0.92, 0, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)),
  });
  const spokes = o.spokes ?? (monster ? 6 : 5);
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const len = rimR * 0.86;
    const wide = monster ? 0.115 : 0.085;
    const sp = new THREE.BoxGeometry(len, wide, 0.055);
    const m = new THREE.Matrix4()
      .makeTranslation(face * 0.55, Math.cos(a) * len * 0.45, Math.sin(a) * len * 0.45)
      .multiply(new THREE.Matrix4().makeRotationX(-a))
      .multiply(new THREE.Matrix4().makeRotationY(0.16));
    parts.push({ geo: sp, matrix: m });
  }
  parts.push({
    geo: new THREE.CylinderGeometry(rimR * 0.24, rimR * 0.28, 0.075, 20),
    matrix: new THREE.Matrix4().makeTranslation(face * 0.15, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)),
  });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    parts.push({
      geo: new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6),
      matrix: new THREE.Matrix4()
        .makeTranslation(face * 0.55, Math.cos(a) * rimR * 0.15, Math.sin(a) * rimR * 0.15)
        .multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)),
    });
  }
  const rim = new THREE.Mesh(mergeSimple(parts), o.rimMat || mats.rim);
  rim.castShadow = true;
  spin.add(rim);

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.82, rimR * 0.82, 0.028, 22), mats.disc);
  disc.rotation.z = Math.PI / 2;
  disc.position.x = -w * 0.06;
  spin.add(disc);
  const cal = new THREE.Mesh(new THREE.BoxGeometry(0.06, rimR * 0.5, rimR * 0.26), mats.caliper);
  cal.position.set(-w * 0.08, rimR * 0.5, 0);
  pivot.add(cal);

  return { pivot, spin, radius: r, width: w };
}

/** minimal merge that keeps smooth vertex normals from each part */
export function mergeSimple(items) {
  const parts = [];
  let total = 0;
  for (const it of items) {
    let g = it.geo.index ? it.geo.toNonIndexed() : it.geo.clone();
    if (it.matrix) g.applyMatrix4(it.matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    parts.push(g);
    total += g.attributes.position.count;
  }
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  let o = 0;
  for (const g of parts) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array.subarray(0, n * 3), o * 3);
    nor.set(g.attributes.normal.array.subarray(0, n * 3), o * 3);
    o += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.computeBoundingSphere();
  return out;
}

/* --------------------------------------------------------- airfoils */

/** NACA-ish cambered airfoil stretched into a wing span along X. */
export function wingGeometry(o = {}) {
  const span = o.span ?? 1.6;
  const chord = o.chord ?? 0.34;
  const thick = o.thickness ?? 0.12;
  const taper = o.taper ?? 0.78;
  const camber = o.camber ?? 0.06;
  const sweep = o.sweep ?? 0;
  const cN = o.chordSegs ?? 22;
  const sN = o.spanSegs ?? 8;
  const pos = [];
  const idx = [];
  const ringPts = [];
  for (let k = 0; k <= cN; k++) {
    const xc = k / cN;
    const yt = 5 * thick * (0.2969 * Math.sqrt(xc) - 0.126 * xc - 0.3516 * xc * xc + 0.2843 * xc ** 3 - 0.1015 * xc ** 4);
    const yc = camber * (1 - (2 * xc - 1) ** 2);
    ringPts.push([xc, yc + yt]);
  }
  for (let k = cN; k >= 0; k--) {
    const xc = k / cN;
    const yt = 5 * thick * (0.2969 * Math.sqrt(xc) - 0.126 * xc - 0.3516 * xc * xc + 0.2843 * xc ** 3 - 0.1015 * xc ** 4);
    const yc = camber * (1 - (2 * xc - 1) ** 2);
    ringPts.push([xc, yc - yt]);
  }
  const M = ringPts.length;
  for (let s = 0; s <= sN; s++) {
    const u = s / sN;
    const x = (u - 0.5) * span;
    const c = chord * lerp(1, taper, Math.abs(u - 0.5) * 2);
    const zoff = sweep * (1 - Math.abs(u - 0.5) * 2);
    for (let k = 0; k < M; k++) {
      pos.push(x, ringPts[k][1] * c, (ringPts[k][0] - 0.5) * c + zoff);
    }
  }
  for (let s = 0; s < sN; s++) {
    for (let k = 0; k < M; k++) {
      const k2 = (k + 1) % M;
      const a = s * M + k;
      const b = s * M + k2;
      const c = (s + 1) * M + k2;
      const d = (s + 1) * M + k;
      idx.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** lofted tube through rounded-rectangle sections — sidepods, airboxes, etc. */
export function loftTube(sections, ringSeg = 20, cap = true) {
  const rings = [];
  for (const s of sections) {
    const p = s.p ?? 0.62;
    const hh = (s.y1 - s.y0) / 2;
    const cy = (s.y0 + s.y1) / 2;
    const xoff = s.x ?? 0;
    const ring = [];
    for (let i = 0; i < ringSeg; i++) {
      const th = (i / ringSeg) * Math.PI * 2;
      const c = Math.cos(th);
      const sn = Math.sin(th);
      ring.push([
        xoff + Math.sign(c) * Math.abs(c) ** p * s.w,
        cy + Math.sign(sn) * Math.abs(sn) ** p * hh,
        s.z,
      ]);
    }
    rings.push(ring);
  }
  const pos = [];
  const index = [];
  let v = 0;
  for (const r of rings) for (const p of r) pos.push(p[0], p[1], p[2]);
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < ringSeg; j++) {
      const j2 = (j + 1) % ringSeg;
      const a = i * ringSeg + j;
      const b = i * ringSeg + j2;
      const c = (i + 1) * ringSeg + j2;
      const d = (i + 1) * ringSeg + j;
      index.push(a, b, c, a, c, d);
    }
  }
  if (cap) {
    const c0 = pos.length / 3;
    pos.push(sections[0].x ?? 0, (sections[0].y0 + sections[0].y1) / 2, sections[0].z);
    const c1 = pos.length / 3;
    const L = sections[sections.length - 1];
    pos.push(L.x ?? 0, (L.y0 + L.y1) / 2, L.z);
    for (let j = 0; j < ringSeg; j++) {
      const j2 = (j + 1) % ringSeg;
      index.push(c0, j2, j);
      const base = (rings.length - 1) * ringSeg;
      index.push(c1, base + j, base + j2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
