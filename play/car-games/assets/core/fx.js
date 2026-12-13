import * as THREE from '../../libs/three.module.min.js';
import { softDotTexture, rand, clamp, glowTexture } from './util.js';

const VERT = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
attribute float aAlpha;
uniform float uProj;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vColor = aColor;
  vAlpha = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uProj / max(0.1, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform sampler2D uMap;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 t = texture2D(uMap, gl_PointCoord);
  if (t.a * vAlpha < 0.004) discard;
  gl_FragColor = vec4(vColor, t.a * vAlpha);
}`;

export class ParticleField {
  constructor(max = 400, opts = {}) {
    this.max = max;
    this.pos = new Float32Array(max * 3);
    this.size = new Float32Array(max);
    this.col = new Float32Array(max * 3);
    this.alpha = new Float32Array(max);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.grow = new Float32Array(max);
    this.baseSize = new Float32Array(max);
    this.baseAlpha = new Float32Array(max);
    this.cursor = 0;
    this.alive = 0;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    geo.setDrawRange(0, max);
    this.geo = geo;

    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: softDotTexture() },
        uProj: { value: 700 },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    for (let i = 0; i < max; i++) this.alpha[i] = 0;
  }

  setProj(v) {
    this.mat.uniforms.uProj.value = v;
  }

  spawn(x, y, z, o = {}) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.max;
    this.pos[i * 3] = x;
    this.pos[i * 3 + 1] = y;
    this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = o.vx ?? 0;
    this.vel[i * 3 + 1] = o.vy ?? 0;
    this.vel[i * 3 + 2] = o.vz ?? 0;
    this.baseSize[i] = o.size ?? 1;
    this.size[i] = this.baseSize[i];
    const c = o.color ?? 0xffffff;
    const col = new THREE.Color(c);
    this.col[i * 3] = col.r;
    this.col[i * 3 + 1] = col.g;
    this.col[i * 3 + 2] = col.b;
    this.maxLife[i] = o.life ?? 1;
    this.life[i] = this.maxLife[i];
    this.grav[i] = o.gravity ?? -2;
    this.drag[i] = o.drag ?? 1.6;
    this.grow[i] = o.grow ?? 1.4;
    this.baseAlpha[i] = o.alpha ?? 1;
    this.alpha[i] = this.baseAlpha[i];
  }

  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) {
        this.alpha[i] = 0;
        continue;
      }
      this.life[i] -= dt;
      const t = clamp(this.life[i] / this.maxLife[i], 0, 1);
      const k = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3] *= k;
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * k + this.grav[i] * dt;
      this.vel[i * 3 + 2] *= k;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.size[i] = this.baseSize[i] * (1 + (1 - t) * this.grow[i]);
      const fadeIn = Math.min(1, (1 - t) * 6);
      const fadeOut = t > 0.65 ? Math.max(0, (t - 0.65) / 0.35) : 1;
      this.alpha[i] = this.baseAlpha[i] * fadeIn * fadeOut;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.aSize.needsUpdate = true;
    this.geo.attributes.aAlpha.needsUpdate = true;
    this.geo.attributes.aColor.needsUpdate = true;
  }

  clear() {
    for (let i = 0; i < this.max; i++) {
      this.life[i] = 0;
      this.alpha[i] = 0;
    }
  }
}

/* ------------------------------------------------------------ nitro flame */

export class NitroFlame {
  constructor(mats, opts = {}) {
    this.group = new THREE.Group();
    const scale = opts.scale ?? 1;
    const make = (color, len, r) => {
      const geo = new THREE.ConeGeometry(r, len, 12, 1, true);
      geo.rotateX(Math.PI / 2);
      geo.translate(0, 0, -len / 2);
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(geo, mat);
      return m;
    };
    this.core = make(0xdff4ff, 0.4 * scale, 0.09 * scale);
    this.core.material.opacity = 0.75;
    this.outer = make(0x59aaff, 0.68 * scale, 0.18 * scale);
    this.outer.material.opacity = 0.32;
    this.outer.visible = false;
    this.core.visible = false;
    this.group.add(this.outer, this.core);
    this.glowTex = glowTexture();
    const glowMat = new THREE.SpriteMaterial({ map: this.glowTex, color: 0x4fa4ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
    this.glow = new THREE.Sprite(glowMat);
    this.glow.scale.set(1.0 * scale, 1.0 * scale, 1);
    this.glow.position.z = -0.4;
    this.group.add(this.glow);
    this.group.visible = false;
    this.t = 0;
    this.intensity = 0;
  }
  set(active, intensity = 1) {
    this.intensity = intensity;
    this.group.visible = active && intensity > 0.01;
  }
  update(dt) {
    this.t += dt;
    if (!this.group.visible) return;
    const f = 0.7 + Math.sin(this.t * 49) * 0.16 + Math.sin(this.t * 83) * 0.12;
    const k = f * (0.55 + this.intensity * 0.75);
    this.core.scale.set(0.8 + k * 0.3, 0.8 + k * 0.3, 0.5 + k * 0.9);
    this.outer.scale.set(0.9 + k * 0.4, 0.9 + k * 0.4, 0.7 + k * 0.7);
    this.glow.material.opacity = 0.18 + k * 0.3;
    this.glow.scale.setScalar(0.9 + k * 1.1);
  }
}

/* ------------------------------------------------------------- smoke trail */

export class WheelFX {
  constructor(scene, max = 320) {
    this.smoke = new ParticleField(max, { additive: false });
    scene.add(this.smoke.points);
    this.sparks = new ParticleField(180, { additive: true });
    scene.add(this.sparks.points);
    this.sparkle = new ParticleField(160, { additive: true });
    scene.add(this.sparkle.points);
    this.acc = 0;
  }
  resizeProj(v) {
    this.smoke.setProj(v);
    this.sparks.setProj(v);
    this.sparkle.setProj(v);
  }
  smokeAt(x, y, z, strength = 1) {
    this.smoke.spawn(x + rand(-0.2, 0.2), y, z + rand(-0.2, 0.2), {
      vx: rand(-0.7, 0.7),
      vy: rand(0.5, 1.6) * strength,
      vz: rand(-0.7, 0.7),
      size: rand(0.7, 1.5) * (0.6 + strength * 0.7),
      color: 0xdfe4ea,
      life: rand(0.7, 1.5),
      gravity: 0.5,
      drag: 1.3,
      grow: 2.6,
      alpha: 0.5 * strength,
    });
  }
  sparkBurst(x, y, z, n = 14, color = 0xffc46a) {
    for (let i = 0; i < n; i++) {
      this.sparks.spawn(x, y, z, {
        vx: rand(-7, 7),
        vy: rand(1, 8),
        vz: rand(-7, 7),
        size: rand(0.12, 0.3),
        color,
        life: rand(0.3, 0.8),
        gravity: -16,
        drag: 0.6,
        grow: -0.4,
      });
    }
  }
  dustBurst(x, y, z, n = 18, color = 0xa8835c) {
    for (let i = 0; i < n; i++) {
      this.smoke.spawn(x + rand(-1, 1), y + rand(0, 0.6), z + rand(-1, 1), {
        vx: rand(-4, 4),
        vy: rand(1, 5),
        vz: rand(-4, 4),
        size: rand(0.8, 2.2),
        color,
        life: rand(0.6, 1.4),
        gravity: -1.5,
        drag: 1.1,
        grow: 2.2,
        alpha: 0.55,
      });
    }
  }
  coinSparkle(x, y, z) {
    for (let i = 0; i < 12; i++) {
      this.sparkle.spawn(x, y, z, {
        vx: rand(-2.5, 2.5),
        vy: rand(0.5, 4),
        vz: rand(-2.5, 2.5),
        size: rand(0.16, 0.36),
        color: i % 2 ? 0xffd75e : 0xfff6c0,
        life: rand(0.3, 0.7),
        gravity: -3,
        drag: 1.4,
        grow: -0.2,
      });
    }
  }
  update(dt) {
    this.smoke.update(dt);
    this.sparks.update(dt);
    this.sparkle.update(dt);
  }
  clear() {
    this.smoke.clear();
    this.sparks.clear();
    this.sparkle.clear();
  }
}
