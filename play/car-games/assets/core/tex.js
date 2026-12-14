import * as THREE from '../../libs/three.module.min.js';

/* =========================================================================
   Photo-based textures + procedural alpha sprites.

   All images live in assets/art. They load asynchronously; materials pick
   them up the moment the bitmap arrives, so the first frames may show a
   flat colour and then snap to the photographed surface.
   ========================================================================= */

const ART = 'assets/art/';
const loader = new THREE.TextureLoader();
const cache = new Map();

function baseTex(file, { repeat = [1, 1], mirror = false, srgb = true, aniso = 8 } = {}) {
  const key = `${file}|${repeat[0]}x${repeat[1]}|${mirror}|${srgb}`;
  if (cache.has(key)) return cache.get(key);
  const t = loader.load(ART + file);
  t.wrapS = t.wrapT = mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  cache.set(key, t);
  return t;
}

/** grayscale copy of a photo, used as a bump map so surfaces catch the light */
function bumpTex(file, strength = 1) {
  const key = `bump|${file}|${strength}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  const src = baseTex(file, { repeat: [1, 1] });
  const paint = () => {
    const img = src.image;
    if (!img || !img.width) return false;
    ctx.drawImage(img, 0, 0, 512, 512);
    // contrast-stretch into bump range
    try {
      const d = ctx.getImageData(0, 0, 512, 512);
      const a = d.data;
      for (let i = 0; i < a.length; i += 4) {
        const g = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11;
        const v = 128 + (g - 128) * strength;
        a[i] = a[i + 1] = a[i + 2] = v;
      }
      ctx.putImageData(d, 0, 0);
      t.needsUpdate = true;
    } catch (_) {}
    return true;
  };
  if (!paint()) {
    if (src.image && src.image.addEventListener) src.image.addEventListener('load', paint, { once: true });
    const iv = setInterval(() => {
      if (paint()) clearInterval(iv);
    }, 120);
    setTimeout(() => clearInterval(iv), 8000);
  }
  cache.set(key, t);
  return t;
}

/* ------------------------------------------------------------- materials */

export function photoMat(file, o = {}) {
  const map = baseTex(file, {
    repeat: o.repeat ?? [1, 1],
    mirror: o.mirror ?? false,
  });
  const mat = new THREE.MeshStandardMaterial({
    map,
    color: o.color ?? 0xffffff,
    roughness: o.roughness ?? 0.92,
    metalness: o.metalness ?? 0.03,
    envMap: o.env ?? null,
    envMapIntensity: o.envIntensity ?? 0.18,
    side: o.side ?? THREE.FrontSide,
    transparent: !!o.transparent,
    opacity: o.opacity ?? 1,
    depthWrite: o.depthWrite ?? true,
  });
  if (o.bump !== false) {
    mat.bumpMap = bumpTex(file, o.bumpStrength ?? 1.1);
    mat.bumpScale = o.bumpScale ?? 0.5;
  }
  return mat;
}

/** keeps a photo surface anchored to the road width / length instead of stretching */
export function roadMat(file, { width = 18, tileLen = 14, color = 0xffffff, env = null, roughness = 0.72, metalness = 0.06 } = {}) {
  return photoMat(file, {
    repeat: [width / tileLen, 1],
    color,
    env,
    roughness,
    metalness,
    envIntensity: 0.35,
    bumpScale: 0.55,
    bumpStrength: 1.25,
  });
}

/* ------------------------------------------------------- procedural bits */

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

let _dot = null;
/** soft round particle, high enough resolution to stay smooth up close */
export function softParticle() {
  if (_dot) return _dot;
  const S = 256;
  const c = canvas(S, S);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.26)');
  g.addColorStop(0.85, 'rgba(255,255,255,0.06)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _dot = t;
  return t;
}

export function glowSpriteTex() {
  if (_dot2) return _dot2;
  const S = 256;
  const c = canvas(S, S);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.16, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  _dot2 = new THREE.CanvasTexture(c);
  _dot2.colorSpace = THREE.SRGBColorSpace;
  return _dot2;
}
let _dot2 = null;

/* ------------------------------------------------------------- tree art */

function frond(ctx, x, y, len, ang, wid, colA, colB) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, colA);
  g.addColorStop(1, colB);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.55, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.55, wid, 0, 0);
  ctx.fill();
  ctx.restore();
}

function foliageBlob(ctx, x, y, r, light, dark, alpha = 1) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
  g.addColorStop(0, light);
  g.addColorStop(0.55, dark);
  g.addColorStop(1, 'rgba(10,26,14,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export const TREE_KINDS = ['pine', 'spruce', 'broadleaf', 'palm', 'cactus', 'snowpine'];

function needleStroke(ctx, x, y, len, ang, w, col) {
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
  ctx.stroke();
}

/** alpha sprite for a single tree / bush; 320 x 480 */
export function treeSprite(kind = 'pine') {
  const key = `tree|${kind}`;
  if (cache.has(key)) return cache.get(key);
  const W = 320;
  const H = 480;
  const c = canvas(W, H);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  const cx = W / 2;
  const snow = kind === 'snowpine';

  const trunk = (top, bottom, w0, w1) => {
    const g = ctx.createLinearGradient(cx - w0 * 2, 0, cx + w0 * 2, 0);
    g.addColorStop(0, '#241811');
    g.addColorStop(0.45, '#4c3623');
    g.addColorStop(1, '#1d130c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - w1, bottom);
    ctx.quadraticCurveTo(cx - w0 * 1.1, (top + bottom) / 2, cx - w0, top);
    ctx.lineTo(cx + w0, top);
    ctx.quadraticCurveTo(cx + w0 * 1.1, (top + bottom) / 2, cx + w1, bottom);
    ctx.closePath();
    ctx.fill();
  };

  if (kind === 'pine' || snow || kind === 'spruce') {
    trunk(H * 0.26, H, 4, 11);
    const yTop = H * 0.06;
    const yBot = H * 0.9;
    const maxW = W * (kind === 'spruce' ? 0.36 : 0.42);
    const col = (t, lit) => {
      if (snow) return `rgba(${210 + lit * 40},${224 + lit * 26},${240 + lit * 14},${0.55 + lit * 0.4})`;
      const r = 22 + t * 26 + lit * 40;
      const g = 62 + t * 46 + lit * 60;
      const b = 30 + t * 22 + lit * 34;
      return `rgba(${r.toFixed(0)},${g.toFixed(0)},${b.toFixed(0)},${0.5 + lit * 0.45})`;
    };
    // canopy built from thousands of needle strokes – organic, no hard silhouette
    for (let i = 0; i < 5200; i++) {
      const v = Math.pow(Math.random(), 0.85);           // 0 top .. 1 bottom
      const y = yTop + (yBot - yTop) * v;
      const w = maxW * Math.pow(v, 0.92) * (0.75 + Math.random() * 0.4);
      const side = Math.random() < 0.5 ? -1 : 1;
      const x = cx + side * Math.pow(Math.random(), 0.55) * w;
      const out = Math.abs(x - cx) / Math.max(1, w);
      const lit = Math.max(0, 1 - out * 0.9) * (0.35 + 0.65 * (1 - v)) * (0.6 + Math.random() * 0.6);
      const ang = side * (0.35 + Math.random() * 1.15) + Math.PI * 0.5 * (Math.random() < 0.25 ? -0.6 : 0.15);
      const len = (6 + Math.random() * 14) * (0.6 + v * 0.7);
      needleStroke(ctx, x, y, len, ang, 0.9 + Math.random() * 1.3, col(v, lit));
    }
    // a soft dark core so gaps never show the background through the canopy
    const core = ctx.createLinearGradient(cx, yTop, cx, yBot);
    core.addColorStop(0, snow ? 'rgba(200,216,232,0.0)' : 'rgba(18,44,26,0.0)');
    core.addColorStop(0.6, snow ? 'rgba(190,208,226,0.34)' : 'rgba(16,42,24,0.36)');
    core.addColorStop(1, snow ? 'rgba(170,190,210,0.22)' : 'rgba(12,32,18,0.24)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.moveTo(cx - maxW * 0.14, yTop);
    ctx.lineTo(cx + maxW * 0.14, yTop);
    ctx.lineTo(cx + maxW * 0.96, yBot);
    ctx.lineTo(cx - maxW * 0.96, yBot);
    ctx.closePath();
    ctx.fill();
    // snow caps on the upper faces
    if (snow) {
      for (let i = 0; i < 900; i++) {
        const v = Math.pow(Math.random(), 0.9);
        const y = yTop + (yBot - yTop) * v;
        const w = maxW * Math.pow(v, 0.92);
        const x = cx + (Math.random() * 2 - 1) * w;
        ctx.fillStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.45})`;
        ctx.beginPath();
        ctx.ellipse(x, y, 2 + Math.random() * 6, 1 + Math.random() * 2.4, Math.random() * 0.7, 0, 6.3);
        ctx.fill();
      }
    }
  } else if (kind === 'palm') {  } else if (kind === 'palm') {
    // curved trunk
    const trunkPts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      trunkPts.push([cx + Math.sin(t * 1.1) * -22 + 14 * t, H * (1 - t * 0.78)]);
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < trunkPts.length - 1; i++) {
      const [x0, y0] = trunkPts[i];
      const [x1, y1] = trunkPts[i + 1];
      ctx.strokeStyle = i % 4 === 0 ? '#3f2c19' : '#6b4f31';
      ctx.lineWidth = 16 - i * 0.5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    const top = trunkPts[trunkPts.length - 1];
    const nF = 11;
    for (let i = 0; i < nF; i++) {
      const a = -Math.PI - 0.35 + (i / (nF - 1)) * (Math.PI + 0.7);
      const len = 110 + Math.random() * 45;
      const ex = top[0] + Math.cos(a) * len;
      const ey = top[1] + Math.sin(a) * len + len * 0.32;
      // rachis
      ctx.strokeStyle = '#2c5c2b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(top[0], top[1]);
      ctx.quadraticCurveTo(top[0] + Math.cos(a) * len * 0.6, top[1] + Math.sin(a) * len * 0.5 - 12, ex, ey);
      ctx.stroke();
      // leaflets
      for (let k = 6; k <= 16; k++) {
        const u = k / 16;
        const px = top[0] + Math.cos(a) * len * u;
        const py = top[1] + Math.sin(a) * len * u - Math.sin(u * Math.PI) * 10;
        const ll = 16 * (1 - u * 0.55) + 5;
        const spread = 0.85;
        ctx.strokeStyle = `rgba(${40 + Math.random() * 40},${110 + Math.random() * 50},${55 + Math.random() * 40},0.95)`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a - spread) * ll, py + Math.sin(a - spread) * ll + ll * 0.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a + spread) * ll, py + Math.sin(a + spread) * ll + ll * 0.5);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#4a3418';
      ctx.beginPath();
      ctx.arc(top[0] - 8 + i * 6, top[1] + 7, 5, 0, 6.3);
      ctx.fill();
    }
  } else if (kind === 'cactus') {
    const grd = ctx.createLinearGradient(cx - 40, 0, cx + 40, 0);
    grd.addColorStop(0, '#24512e');
    grd.addColorStop(0.42, '#4f8d55');
    grd.addColorStop(1, '#1d4426');
    ctx.fillStyle = grd;
    const body = (x, y0, y1, w) => {
      const r = w / 2;
      ctx.beginPath();
      ctx.moveTo(x - r, y1);
      ctx.lineTo(x - r, y0 + r);
      ctx.quadraticCurveTo(x - r, y0, x, y0);
      ctx.quadraticCurveTo(x + r, y0, x + r, y0 + r);
      ctx.lineTo(x + r, y1);
      ctx.closePath();
      ctx.fill();
    };
    body(cx, H * 0.16, H * 0.99, 58);
    body(cx - 54, H * 0.42, H * 0.72, 34);
    body(cx - 60, H * 0.5, H * 0.54, 46);
    body(cx + 52, H * 0.34, H * 0.66, 30);
    body(cx + 58, H * 0.42, H * 0.46, 44);
    ctx.fillStyle = 'rgba(16,36,22,0.35)';
    for (let i = 0; i < 7; i++) ctx.fillRect(cx - 27 + i * 8, H * 0.18, 2, H * 0.8);
    for (let i = 0; i < 90; i++) {
      const x = cx + (Math.random() * 2 - 1) * 30;
      const y = H * (0.18 + Math.random() * 0.8);
      ctx.strokeStyle = 'rgba(230,240,210,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2, y - 3);
      ctx.stroke();
    }
  } else {
    // broadleaf: many small leaf clumps make an organic canopy
    trunk(H * 0.42, H, 6, 16);
    // a couple of limbs
    ctx.strokeStyle = '#4a3322';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx, H * 0.62);
      ctx.quadraticCurveTo(cx + sd * 40, H * 0.5, cx + sd * 62, H * 0.42);
      ctx.stroke();
    }
    const cy = H * 0.33;
    const clumps = 130;
    for (let i = 0; i < clumps; i++) {
      const a = Math.random() * 6.283;
      const rr = Math.pow(Math.random(), 0.62);
      const x = cx + Math.cos(a) * rr * 128;
      const y = cy + Math.sin(a) * rr * 104;
      const r = 16 + Math.random() * 24;
      const lit = y < cy ? 1 : 0.72;
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
      g.addColorStop(0, `rgba(${Math.round(78 * lit)},${Math.round(112 * lit)},${Math.round(72 * lit)},0.97)`);
      g.addColorStop(0.55, `rgba(${Math.round(36 * lit)},${Math.round(64 * lit)},${Math.round(40 * lit)},0.96)`);
      g.addColorStop(1, `rgba(12,28,16,0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.3);
      ctx.fill();
    }
    // leaf speckle
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * 6.283;
      const rr = Math.pow(Math.random(), 0.6);
      const x = cx + Math.cos(a) * rr * 120;
      const y = cy + Math.sin(a) * rr * 96;
      ctx.fillStyle = `rgba(${70 + Math.random() * 60},${105 + Math.random() * 60},${64 + Math.random() * 40},${0.22 + Math.random() * 0.36})`;
      ctx.beginPath();
      ctx.ellipse(x, y, 2 + Math.random() * 5, 1.4 + Math.random() * 3, Math.random() * 3, 0, 6.3);
      ctx.fill();
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set(key, t);
  return t;
}

/* ------------------------------------------------------------ road props */

/** chevron / hazard strip used on ramp faces and barriers */
export function chevronTexture(a = '#ffd24a', b = '#15181f') {
  const key = `chev|${a}|${b}`;
  if (cache.has(key)) return cache.get(key);
  const c = canvas(128, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = b;
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.moveTo(4, 40 + i * 62);
    ctx.lineTo(64, 4 + i * 62);
    ctx.lineTo(124, 40 + i * 62);
    ctx.lineTo(124, 64 + i * 62);
    ctx.lineTo(64, 28 + i * 62);
    ctx.lineTo(4, 64 + i * 62);
    ctx.closePath();
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  cache.set(key, t);
  return t;
}

export function disposal() {
  cache.clear();
  _dot = _dot2 = null;
}
