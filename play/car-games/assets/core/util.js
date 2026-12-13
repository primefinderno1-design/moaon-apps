import * as THREE from '../../libs/three.module.min.js';

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
export const angleDiff = (a, b) => {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};

/* ---------- geometry helpers ---------- */

function toNonIndexed(g) {
  return g.index ? g.toNonIndexed() : g.clone();
}

/** Merge a list of {geo, matrix} into one BufferGeometry (position/normal/uv). */
export function mergeGeos(items) {
  const parts = [];
  let total = 0;
  for (const it of items) {
    const g = toNonIndexed(it.geo);
    if (it.matrix) g.applyMatrix4(it.matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    parts.push(g);
    total += g.attributes.position.count;
  }
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  let o = 0;
  for (const g of parts) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array.subarray(0, n * 3), o * 3);
    nor.set(g.attributes.normal.array.subarray(0, n * 3), o * 3);
    uv.set(g.attributes.uv.array.subarray(0, n * 2), o * 2);
    o += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  return out;
}

export function boxPart(w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(1, 1, 1)
  );
  return { geo, matrix: m };
}

export function cylPart(rt, rb, h, seg, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const geo = new THREE.CylinderGeometry(rt, rb, h, seg);
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(1, 1, 1)
  );
  return { geo, matrix: m };
}

export function sphPart(r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 14) {
  const geo = new THREE.SphereGeometry(r, seg, Math.max(6, seg >> 1));
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion(),
    new THREE.Vector3(sx, sy, sz)
  );
  return { geo, matrix: m };
}

export function meshOf(items, mat, cast = true, receive = true) {
  const m = new THREE.Mesh(mergeGeos(items), mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/** Extrude a side profile (x = length, y = height) along the car's width. */
export function extrudeProfile(points, depth, bevel = 0.06, bevelSeg = 3) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: bevelSeg,
    curveSegments: 8,
    steps: 1,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Taper a car body's width towards the roof for a sleeker silhouette. */
export function taperBody(geo, y0, y1, amount, zFront = 0) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const z = p.getZ(i);
    const t = clamp((y - y0) / Math.max(0.001, y1 - y0), 0, 1);
    const k = 1 - amount * (t * t);
    p.setX(i, p.getX(i) * k);
    if (zFront) {
      const fz = clamp((Math.abs(z) - 1.0) / 1.4, 0, 1);
      p.setX(i, p.getX(i) * (1 - 0.05 * fz * t));
    }
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/* ---------- canvas textures ---------- */

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
export function canvasTex(c, repX = 1, repY = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function noiseFill(ctx, w, h, base, amp, count, alpha = 0.5) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < count; i++) {
    const v = Math.floor(rand(-amp, amp));
    ctx.fillStyle = `rgba(${128 + v},${128 + v},${128 + v},${alpha * Math.random()})`;
    const s = rand(1, 3);
    ctx.fillRect(rand(0, w), rand(0, h), s, s);
  }
}

export function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.55)'));
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function softDotTexture() {
  const c = makeCanvas(64, 64);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function glowSprite(color, size, opacity = 0.85) {
  const t = glowTexture();
  const mat = new THREE.SpriteMaterial({
    map: t,
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(size, size, 1);
  return s;
}

/** Merge duplicate vertices so computeVertexNormals gives smooth shading. */
export function weldGeometry(geo, tol = 0.0002) {
  const pos = geo.attributes.position;
  const map = new Map();
  const out = [];
  const idx = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = `${Math.round(x / tol)}|${Math.round(y / tol)}|${Math.round(z / tol)}`;
    let id = map.get(k);
    if (id === undefined) {
      id = out.length / 3;
      map.set(k, id);
      out.push(x, y, z);
    }
    idx.push(id);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((out.length / 3) * 2), 2));
  return g;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function addGlow(parent, color, size, x, y, z, opacity) {
  const s = glowSprite(color, size, opacity);
  s.position.set(x, y, z);
  parent.add(s);
  return s;
}

/** Loft a smooth car body through cross-sections.
 *  sections: [{z, w, y0, y1, p}] — p is the superellipse exponent (lower = boxier). */
export function loftSections(sections, ringSeg = 30, caps = true) {
  const rings = [];
  for (const s of sections) {
    const p = s.p ?? 0.62;
    const hh = (s.y1 - s.y0) / 2;
    const cy = (s.y0 + s.y1) / 2;
    const ring = [];
    for (let i = 0; i < ringSeg; i++) {
      const th = (i / ringSeg) * TAU;
      const c = Math.cos(th);
      const sn = Math.sin(th);
      const x = Math.sign(c) * Math.pow(Math.abs(c), p) * s.w;
      const y = cy + Math.sign(sn) * Math.pow(Math.abs(sn), p) * hh;
      ring.push([x, y, s.z]);
    }
    rings.push(ring);
  }
  const pos = [];
  const push = (a, b, c) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i];
    const b = rings[i + 1];
    for (let j = 0; j < ringSeg; j++) {
      const j2 = (j + 1) % ringSeg;
      push(a[j], b[j], b[j2]);
      push(a[j], b[j2], a[j2]);
    }
  }
  if (caps) {
    const first = rings[0];
    const last = rings[rings.length - 1];
    const c0 = [0, (sections[0].y0 + sections[0].y1) / 2, sections[0].z];
    const c1 = [0, (sections[sections.length - 1].y0 + sections[sections.length - 1].y1) / 2, sections[sections.length - 1].z];
    for (let j = 0; j < ringSeg; j++) {
      const j2 = (j + 1) % ringSeg;
      push(c0, first[j2], first[j]);
      push(c1, last[j], last[j2]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return weldGeometry(geo, 0.0004);
}


/** Dispose every geometry/material/texture in a scene (env maps can be kept). */
export function disposeScene(scene, keepTextures = []) {
  const keep = new Set(keepTextures);
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      for (const k in m) {
        const v = m[k];
        if (v && v.isTexture && !keep.has(v)) v.dispose();
      }
      m.dispose();
    }
  });
  scene.clear();
}
