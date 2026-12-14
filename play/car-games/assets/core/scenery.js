import * as THREE from '../../libs/three.module.min.js';
import { clamp, rand } from './util.js';
import { photoMat, canvas, softParticle, glowSpriteTex, treeSprite, chevronTexture } from './tex.js';

/* =========================================================================
   Scenery — everything around the ribbon of road.

   The look is built on photographed textures (asphalt, ground, rock,
   concrete), a panoramic horizon band instead of triangle mountains, and
   alpha-sprite vegetation instead of solid cones.
   ========================================================================= */

const UP = new THREE.Vector3(0, 1, 0);

/* ------------------------------------------------------------ horizon pano */

export function addPanorama(scene, file, o = {}) {
  const radius = o.radius ?? 1100;
  const bottom = o.bottom ?? -46;
  const height = o.height ?? 300;
  const map = new THREE.TextureLoader().load('assets/art/' + file);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
  map.repeat.set(o.repeat ?? 2, 1);
  map.minFilter = THREE.LinearMipmapLinearFilter;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uTint: { value: new THREE.Color(o.tint ?? 0xffffff) },
      uOpacity: { value: o.opacity ?? 1 },
      uTop: { value: o.topFade ?? 0.5 },
      uBottom: { value: o.bottomFade ?? 0.1 },
      uVMin: { value: o.vMin ?? 0.4 },
      uVMax: { value: o.vMax ?? 1.0 },
      uFog: { value: new THREE.Color(o.fog ?? 0x9fb4cc) },
      uFogAmt: { value: o.fogAmt ?? 0.28 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uTint, uFog;
      uniform float uOpacity, uTop, uBottom, uVMin, uVMax, uFogAmt;
      varying vec2 vUv;
      void main() {
        vec2 uv = vec2(vUv.x, mix(uVMin, uVMax, vUv.y));
        vec3 c = texture2D(uMap, uv).rgb;
        c = pow(c, vec3(2.2));
        c = mix(c * uTint, uFog, uFogAmt);
        float a = uOpacity;
        a *= smoothstep(1.0, uTop, vUv.y);
        a *= smoothstep(0.0, uBottom, vUv.y);
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    fog: false,
  });
  const geo = new THREE.CylinderGeometry(radius, radius, height, 72, 1, true);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = bottom + height / 2;
  mesh.rotation.y = o.rotation ?? 0;
  mesh.renderOrder = -8;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}

/** sun disc + lens bloom placed far away along the light direction */
export function addSunFlare(scene, dir, o = {}) {
  const d = new THREE.Vector3(...dir).normalize();
  const at = d.clone().multiplyScalar(760);
  at.y = Math.max(at.y, 12);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowSpriteTex(),
      color: new THREE.Color(o.color ?? 0xfff0c8),
      transparent: true,
      opacity: o.opacity ?? 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      fog: false,
    })
  );
  sprite.position.copy(at);
  sprite.scale.setScalar(o.size ?? 260);
  sprite.renderOrder = -7;
  scene.add(sprite);
  const core = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowSpriteTex(),
      color: new THREE.Color(0xffffff),
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      fog: false,
    })
  );
  core.position.copy(at);
  core.scale.setScalar(o.core ?? 70);
  core.renderOrder = -7;
  scene.add(core);
  return sprite;
}

/* ------------------------------------------------------------- vegetation */

function crossQuads() {
  const geo = new THREE.BufferGeometry();
  const pos = [];
  const uv = [];
  const idx = [];
  const angles = [0, Math.PI / 3, (Math.PI * 2) / 3];
  angles.forEach((a, i) => {
    const c = Math.cos(a) * 0.5;
    const s = Math.sin(a) * 0.5;
    const b = i * 4;
    pos.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sprite-based forest. Each kind is one InstancedMesh, so hundreds of trees
 * cost a handful of draw calls and no triangle mountains of foliage.
 */
export function plantForest(track, scene, o = {}) {
  const count = o.count ?? 160;
  const inner = o.inner ?? track.half + 12;
  const outer = o.outer ?? track.half + 90;
  const kinds = o.kinds ?? ['pine', 'broadleaf'];
  const seedRand = mulberry(o.seed ?? 7);
  const perKind = new Map();
  for (const k of kinds) perKind.set(k, []);
  for (let i = 0; i < count; i++) {
    const s = seedRand() * track.length;
    const sd = seedRand() < 0.5 ? -1 : 1;
    const lat = sd * (inner + Math.pow(seedRand(), 0.8) * (outer - inner));
    const f = track.frame(s);
    const kind = kinds[Math.floor(seedRand() * kinds.length)];
    perKind.get(kind).push({
      x: f.p.x + f.right.x * lat,
      z: f.p.z + f.right.z * lat,
      y: f.p.y - 0.35,
      rot: seedRand() * Math.PI * 2,
      scale: (o.minScale ?? 0.75) + seedRand() * ((o.maxScale ?? 1.7) - (o.minScale ?? 0.75)),
    });
  }
  const geo = crossQuads();
  const made = [];
  for (const [kind, items] of perKind) {
    if (!items.length) continue;
    const mat = new THREE.MeshBasicMaterial({
      map: treeSprite(kind),
      alphaTest: 0.42,
      transparent: false,
      side: THREE.DoubleSide,
      color: new THREE.Color(o.tint ?? 0xffffff),
      fog: true,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    items.forEach((it, i) => {
      const h = it.scale * (o.height ?? 11);
      q.setFromAxisAngle(UP, it.rot);
      m.compose(
        new THREE.Vector3(it.x, it.y, it.z),
        q,
        new THREE.Vector3(h * 0.62, h, h * 0.62)
      );
      mesh.setMatrixAt(i, m);
      // per-instance tint keeps a forest from looking like one repeated sprite
      const v = (o.vary ?? 0.22) * (Math.random() - 0.5);
      c.setHSL(0, 0, 1 - Math.abs(v) * 0.6);
      c.r *= 1 + v * 0.4;
      c.g *= 1 + v * 0.5;
      c.b *= 1 + v * 0.4;
      mesh.setColorAt(i, c);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    made.push(mesh);
  }
  return made;
}

/** low grass tufts and roadside bushes right next to the road */
export function plantRoadside(track, scene, o = {}) {
  const count = o.count ?? 220;
  const rnd = mulberry(o.seed ?? 21);
  const geo = crossQuads();
  const mat = new THREE.MeshBasicMaterial({
    map: treeSprite(o.kind ?? 'broadleaf'),
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    color: new THREE.Color(o.tint ?? 0x9fbf8a),
    fog: true,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  for (let i = 0; i < count; i++) {
    const s = rnd() * track.length;
    const sd = rnd() < 0.5 ? -1 : 1;
    const lat = sd * (track.half + 3.4 + rnd() * (o.spread ?? 14));
    const f = track.frame(s);
    const sc = 0.9 + rnd() * 1.6;
    q.setFromAxisAngle(UP, rnd() * 6.28);
    m.compose(
      new THREE.Vector3(f.p.x + f.right.x * lat, f.p.y - 0.2, f.p.z + f.right.z * lat),
      q,
      new THREE.Vector3(sc * 0.9, sc, sc * 0.9)
    );
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}

/* ---------------------------------------------------------------- rocks */

export function placeBoulders(track, scene, o = {}) {
  const count = o.count ?? 60;
  const inner = o.inner ?? track.half + 16;
  const outer = o.outer ?? track.half + 80;
  const rnd = mulberry(o.seed ?? 5);
  const geos = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const p = g.attributes.position;
    const jitter = new Map();
    for (let k = 0; k < p.count; k++) {
      const key = `${p.getX(k).toFixed(3)},${p.getY(k).toFixed(3)},${p.getZ(k).toFixed(3)}`;
      if (!jitter.has(key)) jitter.set(key, 0.78 + rnd() * 0.42);
      const j = jitter.get(key);
      p.setXYZ(k, p.getX(k) * j, p.getY(k) * j * 0.72, p.getZ(k) * j);
    }
    g.computeVertexNormals();
    geos.push(g);
  }
  const mat = photoMat(o.tex ?? 'tex-rock.jpg', {
    color: o.tint ?? 0xffffff,
    roughness: 1,
    repeat: [2, 2],
    bumpScale: 0.7,
  });
  const batches = geos.map(() => []);
  for (let i = 0; i < count; i++) {
    const s = rnd() * track.length;
    const sd = rnd() < 0.5 ? -1 : 1;
    const lat = sd * (inner + Math.pow(rnd(), 0.7) * (outer - inner));
    const f = track.frame(s);
    const sc = (o.minScale ?? 1.1) + Math.pow(rnd(), 2) * ((o.maxScale ?? 5) - (o.minScale ?? 1.1));
    const g = Math.floor(rnd() * geos.length);
    batches[g].push({
      x: f.p.x + f.right.x * lat,
      y: f.p.y - sc * 0.45,
      z: f.p.z + f.right.z * lat,
      sc,
      rot: rnd() * 6.28,
    });
  }
  const meshes = [];
  batches.forEach((items, gi) => {
    if (!items.length) return;
    const mesh = new THREE.InstancedMesh(geos[gi], mat, items.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    items.forEach((it, i) => {
      q.setFromAxisAngle(UP, it.rot);
      m.compose(
        new THREE.Vector3(it.x, it.y, it.z),
        q,
        new THREE.Vector3(it.sc * (1 + Math.random() * 0.3), it.sc, it.sc * (1 + Math.random() * 0.3))
      );
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    meshes.push(mesh);
  });
  return meshes;
}

/* --------------------------------------------------------------- lamps */

export function buildLamps(track, scene, o = {}) {
  const every = o.every ?? 52;
  const count = Math.max(4, Math.floor(track.length / every));
  const postMat = photoMat('tex-concrete.jpg', { color: 0x7f8791, roughness: 0.75, metalness: 0.25, repeat: [1, 4] });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff4dc,
    emissive: 0xffe6b0,
    emissiveIntensity: o.night ? 4.2 : 1.1,
    roughness: 0.35,
  });
  const postGeo = new THREE.CylinderGeometry(0.13, 0.19, 9.4, 8);
  const armGeo = new THREE.BoxGeometry(0.12, 0.12, 2.2);
  const headGeo = new THREE.BoxGeometry(0.7, 0.16, 1.2);
  const posts = new THREE.InstancedMesh(postGeo, postMat, count);
  const arms = new THREE.InstancedMesh(armGeo, postMat, count);
  const heads = new THREE.InstancedMesh(headGeo, headMat, count);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const glowMat = new THREE.SpriteMaterial({
    map: glowSpriteTex(),
    color: 0xffe2ac,
    transparent: true,
    opacity: o.night ? 0.55 : 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glows = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const s = (i / count) * track.length;
    const sd = i % 2 ? 1 : -1;
    const f = track.frame(s);
    const lat = sd * (track.half + 2.9);
    const x = f.p.x + f.right.x * lat;
    const z = f.p.z + f.right.z * lat;
    const y = f.p.y;
    q.setFromAxisAngle(UP, f.yaw);
    m.compose(new THREE.Vector3(x, y + 4.7, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
    posts.setMatrixAt(i, m);
    m.compose(
      new THREE.Vector3(x - f.right.x * sd * 1.1, y + 9.2, z - f.right.z * sd * 1.1),
      q,
      new THREE.Vector3(1, 1, 1)
    );
    arms.setMatrixAt(i, m);
    m.compose(
      new THREE.Vector3(x - f.right.x * sd * 2.1, y + 9.05, z - f.right.z * sd * 2.1),
      q,
      new THREE.Vector3(1, 1, 1)
    );
    heads.setMatrixAt(i, m);
    const sp = new THREE.Sprite(glowMat);
    sp.position.set(x - f.right.x * sd * 2.1, y + 9.0, z - f.right.z * sd * 2.1);
    sp.scale.setScalar(5.5);
    glows.add(sp);
  }
  posts.instanceMatrix.needsUpdate = true;
  arms.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  scene.add(posts, arms, heads, glows);
  return { posts, heads };
}

/* ------------------------------------------------------------- tunnels */

/**
 * Rounded concrete shell: vertical walls up to a springline, then a smooth
 * arch. Nothing crosses the chase camera because the crown sits ~12 m above
 * the road and the camera is clamped underneath.
 */
export function buildTunnelShell(track, t, o = {}) {
  const group = new THREE.Group();
  const halfW = o.halfWidth ?? track.half + 4.6;
  const crown = o.crown ?? Math.max(10.5, t.height ?? 10.5);
  const springline = Math.min(4.2, crown * 0.42);
  const archH = crown - springline;

  // profile from left wall foot over the arch to the right wall foot
  const prof = [];
  const ARC = 14;
  prof.push([-halfW, 0]);
  prof.push([-halfW, springline]);
  for (let i = 1; i < ARC; i++) {
    const a = Math.PI * (1 - i / ARC);
    prof.push([Math.cos(a) * halfW, springline + Math.sin(a) * archH]);
  }
  prof.push([halfW, springline]);
  prof.push([halfW, 0]);

  const steps = Math.max(6, Math.ceil(t.len / 3));
  const pos = [];
  const uv = [];
  const idx = [];
  const P = prof.length;
  for (let i = 0; i <= steps; i++) {
    const s = t.s + (i / steps) * t.len;
    const f = track.frame(s);
    for (let j = 0; j < P; j++) {
      const [lat, y] = prof[j];
      pos.push(
        f.p.x + f.right.x * lat,
        f.p.y + lat * Math.tan(f.bank) + y,
        f.p.z + f.right.z * lat
      );
      uv.push((i / steps) * (t.len / 9), j / (P - 1));
    }
    if (i < steps) {
      for (let j = 0; j < P - 1; j++) {
        const a = i * P + j;
        const b = a + P;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = photoMat(o.tex ?? 'tex-concrete.jpg', {
    color: o.tint ?? 0xb9bcc4,
    roughness: 0.95,
    metalness: 0.05,
    repeat: [1, 1],
    side: THREE.DoubleSide,
    envIntensity: 0.1,
  });
  // interiors get no sunlight, so lift them with a warm self-glow
  mat.emissive = new THREE.Color(0x3a3f4a);
  mat.emissiveIntensity = 0.55;
  const shell = new THREE.Mesh(geo, mat);
  shell.receiveShadow = true;
  group.add(shell);

  // warm light strips along the crown + a bright band at the springline
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xffeccb, fog: true });
  const strips = [];
  const nStrip = Math.max(3, Math.floor(t.len / 5));
  for (let i = 0; i < nStrip; i++) {
    const s = t.s + ((i + 0.5) / nStrip) * t.len;
    const f = track.frame(s);
    strips.push({
      geo: new THREE.BoxGeometry(2.6, 0.12, 0.6),
      matrix: new THREE.Matrix4().compose(
        new THREE.Vector3(f.p.x, f.p.y + crown - 0.55, f.p.z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, 0)),
        new THREE.Vector3(1, 1, 1)
      ),
    });
  }
  for (const sd of [-1, 1]) {
    const s0 = t.s;
    const bandGeo = new THREE.BoxGeometry(0.06, 0.34, t.len * 0.98);
    const f = track.frame(s0 + t.len / 2);
    const band = new THREE.Mesh(bandGeo, new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.7 }));
    band.position.set(
      f.p.x + f.right.x * sd * (halfW - 0.35),
      f.p.y + 1.5,
      f.p.z + f.right.z * sd * (halfW - 0.35)
    );
    band.rotation.y = f.yaw;
    group.add(band);
  }
  if (strips.length) {
    const merged = mergeInstances(strips);
    group.add(new THREE.Mesh(merged, stripMat));
  }

  // portal: arch face + name plate
  for (const ss of [t.s, t.s + t.len]) {
    const f = track.frame(ss);
    const faceMat = photoMat('tex-concrete.jpg', { color: 0x6e737c, roughness: 0.9, repeat: [1, 1], side: THREE.DoubleSide });
    const shape = new THREE.Shape();
    shape.moveTo(-halfW - 1.4, -0.4);
    shape.lineTo(halfW + 1.4, -0.4);
    shape.lineTo(halfW + 1.4, springline);
    shape.absarc(0, springline, halfW + 1.4, 0, Math.PI, false);
    shape.lineTo(-halfW - 1.4, -0.4);
    const hole = new THREE.Path();
    hole.moveTo(-halfW, 0);
    hole.lineTo(halfW, 0);
    hole.lineTo(halfW, springline);
    hole.absarc(0, springline, halfW, 0, Math.PI, false);
    hole.lineTo(-halfW, 0);
    shape.holes.push(hole);
    const face = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), faceMat);
    face.position.set(f.p.x, f.p.y, f.p.z);
    face.rotation.y = f.yaw;
    group.add(face);
  }
  return group;
}

/* --------------------------------------------------------------- ramps */

/**
 * Smooth ramp deck that matches the physics surface exactly, with glowing
 * edge rails and a chevron face. No striped planks.
 */
export function buildRamp(track, r, o = {}) {
  const group = new THREE.Group();
  const n = Math.max(6, Math.ceil(r.len / 1.6));
  const halfW = r.width / 2;
  const pos = [];
  const uv = [];
  const idx = [];
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.9 });
  for (let i = 0; i <= n; i++) {
    const s = r.s + (i / n) * r.len;
    const f = track.frame(s);
    for (const [lat, v] of [[r.lat - halfW, 0], [r.lat + halfW, 1]]) {
      const y = track.rampHeight(s, lat) + 0.06;
      pos.push(f.p.x + f.right.x * lat, f.p.y + lat * Math.tan(f.bank) + y, f.p.z + f.right.z * lat);
      uv.push(v, (i / n) * (r.len / 6));
    }
    if (i < n) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const top = new THREE.Mesh(
    geo,
    photoMat(o.tex ?? 'tex-asphalt.jpg', {
      color: o.tint ?? 0xc9ccd2,
      roughness: 0.65,
      metalness: 0.15,
      repeat: [1, 1],
      side: THREE.DoubleSide,
      envIntensity: 0.4,
    })
  );
  top.receiveShadow = true;
  group.add(top);

  // glowing side rails + end lip
  for (const sd of [-1, 1]) {
    const railPts = [];
    for (let i = 0; i <= n; i++) {
      const s = r.s + (i / n) * r.len;
      const f = track.frame(s);
      const lat = r.lat + sd * halfW;
      railPts.push(new THREE.Vector3(f.p.x + f.right.x * lat, f.p.y + track.rampHeight(s, lat) + 0.16, f.p.z + f.right.z * lat));
    }
    const curve = new THREE.CatmullRomCurve3(railPts);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, n * 2, 0.075, 6, false), edgeMat);
    group.add(rail);
  }
  const lipF = track.frame(r.s + r.len);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(r.width + 0.3, 0.12, 0.26), edgeMat);
  lip.position.set(lipF.p.x + lipF.right.x * r.lat, lipF.p.y + track.rampHeight(r.s + r.len, r.lat) + 0.1, lipF.p.z + lipF.right.z * r.lat);
  lip.rotation.y = lipF.yaw;
  group.add(lip);

  // chevron face under the lip so the jump reads from far away
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(r.width + 0.4, Math.max(0.7, r.h * 0.85)),
    new THREE.MeshStandardMaterial({
      map: chevronTexture('#ffd24a', '#1a1d24'),
      roughness: 0.6,
      metalness: 0.2,
      side: THREE.DoubleSide,
    })
  );
  face.position.set(
    lipF.p.x + lipF.right.x * r.lat,
    lipF.p.y + track.rampHeight(r.s + r.len, r.lat) - Math.max(0.35, r.h * 0.4),
    lipF.p.z + lipF.right.z * r.lat
  );
  face.rotation.y = lipF.yaw;
  group.add(face);

  // support pillars
  const pillarMat = photoMat('tex-concrete.jpg', { color: 0x8b9099, roughness: 0.9, repeat: [1, 2] });
  const pillars = [];
  for (let i = 1; i < 4; i++) {
    const s = r.s + (i / 4) * r.len;
    const f = track.frame(s);
    const lat = r.lat;
    const h = track.rampHeight(s, lat) - 0.1;
    if (h < 0.25) continue;
    pillars.push({
      geo: new THREE.BoxGeometry(r.width * 0.72, h, 0.5),
      matrix: new THREE.Matrix4().compose(
        new THREE.Vector3(f.p.x + f.right.x * lat, f.p.y + h / 2, f.p.z + f.right.z * lat),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, 0)),
        new THREE.Vector3(1, 1, 1)
      ),
    });
  }
  if (pillars.length) group.add(new THREE.Mesh(mergeInstances(pillars), pillarMat));
  return group;
}

/* ------------------------------------------------------------ boost pads */

export function buildBoostPad(track, p) {
  const group = new THREE.Group();
  const f = track.frame(p.s);
  const tex = chevronTexture('#7ef0ff', '#0a1a26');
  tex.repeat.set(1, p.len / 5);
  const decal = new THREE.Mesh(
    new THREE.PlaneGeometry(p.w, p.len),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  decal.rotation.order = 'YXZ';
  decal.rotation.set(-Math.PI / 2, 0, -f.yaw + Math.PI);
  decal.position.copy(f.p).addScaledVector(f.right, p.lat);
  decal.position.y += 0.05 + p.lat * Math.tan(f.bank);
  group.add(decal);

  const pylons = [];
  for (const sd of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const s = p.s + (i ? p.len / 2 : -p.len / 2);
      const ff = track.frame(s);
      const lat = p.lat + sd * (p.w * 0.5 + 0.5);
      pylons.push({
        geo: new THREE.BoxGeometry(0.14, 1.1, 0.14),
        matrix: new THREE.Matrix4().makeTranslation(
          ff.p.x + ff.right.x * lat,
          ff.p.y + 0.55,
          ff.p.z + ff.right.z * lat
        ),
      });
    }
  }
  group.add(new THREE.Mesh(mergeInstances(pylons), new THREE.MeshBasicMaterial({ color: 0x7ef0ff })));
  return group;
}

/* --------------------------------------------------------------- helpers */

export function mergeInstances(list) {
  // tiny merge: bake matrices into one BufferGeometry (non-indexed is fine)
  const geos = [];
  for (const it of list) {
    const g = it.geo.clone();
    g.applyMatrix4(it.matrix);
    geos.push(g);
  }
  return mergeSimple(geos);
}

export function mergeSimple(geos) {
  let total = 0;
  for (const g of geos) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  let o = 0;
  let ou = 0;
  for (const g of geos) {
    const p = g.attributes.position;
    const u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      pos[o++] = p.getX(i);
      pos[o++] = p.getY(i);
      pos[o++] = p.getZ(i);
      if (u) {
        uv[ou++] = u.getX(i);
        uv[ou++] = u.getY(i);
      } else {
        uv[ou++] = 0;
        uv[ou++] = 0;
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

export function mulberry(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
