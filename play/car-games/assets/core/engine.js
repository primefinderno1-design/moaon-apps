import * as THREE from '../../libs/three.module.min.js';
import { clamp, damp, makeCanvas, noiseFill, canvasTex, rand } from './util.js';

const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    stencil: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

/* ---------------------------------------------------------------- sky */

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_Position.z = gl_Position.w; // always at far plane
}`;

const SKY_FRAG = /* glsl */ `
uniform vec3 uTop, uMid, uBottom, uSunColor;
uniform vec3 uSunDir;
uniform float uSunSize, uClouds, uStars, uTime, uHaze;
varying vec3 vDir;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  float a = hash(i), b = hash(i+vec2(1.,0.)), c = hash(i+vec2(0.,1.)), d = hash(i+vec2(1.,1.));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -0.2, 1.0);
  vec3 col = mix(uBottom, uMid, smoothstep(-0.02, 0.28, h));
  col = mix(col, uTop, smoothstep(0.16, 0.85, h));
  col += uHaze * vec3(1.0, 0.72, 0.45) * pow(1.0 - max(h, 0.0), 8.0) * 0.35;

  // sun + glow
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  float disc = smoothstep(0.99955 - uSunSize * 0.0006, 0.99985, sd);
  float halo = pow(sd, 90.0) * 0.55 + pow(sd, 9.0) * 0.16;
  col += uSunColor * (disc * 2.4 + halo);

  // stars (round points, subtle)
  if (uStars > 0.0) {
    vec2 sp = d.xz / max(d.y, 0.1) * 90.0;
    vec2 cell = floor(sp);
    vec2 f = fract(sp) - 0.5;
    float h = hash(cell);
    float dot0 = smoothstep(0.16, 0.02, length(f));
    float pick = step(0.985, h);
    float tw = 0.65 + 0.35 * sin(uTime * 2.2 + h * 40.0);
    col += vec3(0.85, 0.92, 1.0) * dot0 * pick * tw * uStars * smoothstep(0.02, 0.3, d.y) * 0.9;
  }

  // clouds
  if (uClouds > 0.0 && d.y > 0.0) {
    vec2 uv = d.xz / (d.y + 0.14) * 0.55;
    float f = fbm(uv * 1.6 + vec2(uTime * 0.006, uTime * 0.002));
    float f2 = fbm(uv * 3.4 - vec2(uTime * 0.01, 0.0));
    float c = smoothstep(0.52, 0.92, f * 0.72 + f2 * 0.36) * smoothstep(0.0, 0.18, d.y);
    float lit = pow(max(dot(d, normalize(uSunDir)), 0.0), 5.0);
    vec3 cloudCol = mix(uMid * 1.15 + uSunColor * 0.22, uSunColor * 0.55 + uTop * 0.35, lit * 0.85);
    col = mix(col, cloudCol, c * uClouds * 0.9);
  }

  col = mix(col, uBottom * 0.92, smoothstep(0.0, -0.18, d.y));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export function buildSky(opts = {}) {
  const cfg = Object.assign(
    {
      top: '#1a3f7a',
      mid: '#8fb7e8',
      bottom: '#f4cfa0',
      sunColor: '#ffe3b0',
      sunDir: [-0.35, 0.16, -0.9],
      sunSize: 1.0,
      clouds: 0.85,
      stars: 0,
      haze: 1,
    },
    opts
  );
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(cfg.top) },
      uMid: { value: new THREE.Color(cfg.mid) },
      uBottom: { value: new THREE.Color(cfg.bottom) },
      uSunColor: { value: new THREE.Color(cfg.sunColor) },
      uSunDir: { value: new THREE.Vector3(...cfg.sunDir).normalize() },
      uSunSize: { value: cfg.sunSize },
      uClouds: { value: cfg.clouds },
      uStars: { value: cfg.stars },
      uHaze: { value: cfg.haze },
      uTime: { value: 0 },
    },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat);
  mesh.scale.setScalar(1600);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  mesh.userData.isSky = true;
  return mesh;
}

export function skyTime(sky, t) {
  sky.material.uniforms.uTime.value = t;
}

/** Build a PMREM environment from the sky for glossy paint / glass reflections. */
export function makeEnvMap(renderer, sky) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileCubemapShader();
  const envScene = new THREE.Scene();
  const clone = sky.clone();
  clone.material = sky.material;
  envScene.add(clone);
  // a warm bounce card + a cool kicker give the paint something to reflect
  const card1 = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 260),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0, side: THREE.DoubleSide })
  );
  card1.position.set(-420, 120, -260);
  card1.lookAt(0, 0, 0);
  const card2 = new THREE.Mesh(
    new THREE.PlaneGeometry(500, 200),
    new THREE.MeshBasicMaterial({ color: 0x7fb0ff, side: THREE.DoubleSide })
  );
  card2.position.set(380, 160, 340);
  card2.lookAt(0, 0, 0);
  envScene.add(card1, card2);
  // studio softboxes so glossy paint has a bright, readable highlight
  const top = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  top.position.set(0, 260, 0);
  top.rotation.x = Math.PI / 2;
  envScene.add(top);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(500, 260), new THREE.MeshBasicMaterial({ color: 0xdcecff, side: THREE.DoubleSide }));
  left.position.set(-300, 110, 150);
  left.lookAt(0, 0, 0);
  envScene.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(460, 220), new THREE.MeshBasicMaterial({ color: 0xffe9cf, side: THREE.DoubleSide }));
  right.position.set(300, 90, -170);
  right.lookAt(0, 0, 0);
  envScene.add(right);
  const rt = pmrem.fromScene(envScene, 0.02);
  pmrem.dispose();
  return rt.texture;
}

/** bright photo-studio environment for the showroom (softboxes all around) */
export function makeStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileCubemapShader();
  const sc = new THREE.Scene();
  const bg = new THREE.Mesh(
    new THREE.SphereGeometry(600, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x24344d, side: THREE.BackSide })
  );
  sc.add(bg);
  const box = (w, h, color, x, y, z, ry = 0, rx = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    m.lookAt(0, 0, 0);
    sc.add(m);
  };
  // overhead strip lights
  box(700, 300, 0xffffff, 0, 300, 40);
  box(520, 180, 0xffffff, 0, 290, -260);
  // tall side softboxes — these become the long highlight running down the flanks
  box(360, 420, 0xf2f8ff, -420, 120, 20);
  box(360, 420, 0xfff3e2, 420, 120, -30);
  // front key + rear kicker
  box(320, 240, 0xffffff, 0, 90, 460);
  box(260, 200, 0xbfd8ff, 40, 80, -480);
  // warm floor bounce
  box(600, 600, 0x2b3444, 0, -160, 0, 0, Math.PI / 2);
  const rt = pmrem.fromScene(sc, 0.035);
  pmrem.dispose();
  return rt.texture;
}

/* ------------------------------------------------------------- lights */

export function addSun(scene, opts = {}) {
  const cfg = Object.assign(
    { color: 0xfff0d8, intensity: 2.4, pos: [-26, 38, -34], shadow: 42, map: isMobile ? 1024 : 2048, ambient: 0.55, sky: 0x9fc4ff, ground: 0x5a4632 },
    opts
  );
  const sun = new THREE.DirectionalLight(cfg.color, cfg.intensity);
  sun.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
  sun.castShadow = true;
  sun.shadow.mapSize.set(cfg.map, cfg.map);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 260;
  const s = cfg.shadow;
  sun.shadow.camera.left = -s;
  sun.shadow.camera.right = s;
  sun.shadow.camera.top = s;
  sun.shadow.camera.bottom = -s;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  scene.add(sun.target);

  const hemi = new THREE.HemisphereLight(cfg.sky, cfg.ground, cfg.ambient);
  scene.add(hemi);
  return { sun, hemi };
}

export function followSun(sun, target, offset = [-26, 38, -34]) {
  sun.position.set(target.x + offset[0], target.y + offset[1], target.z + offset[2]);
  sun.target.position.set(target.x, target.y, target.z);
  sun.target.updateMatrixWorld();
}

/* -------------------------------------------------------------- input */

export class Input {
  constructor() {
    this.keys = new Set();
    this.buttons = new Set();
    this.state = { steer: 0, throttle: 0, brake: 0, boost: false, drift: false };
    this.handlers = {};
    this.enabled = true;

    const block = (e) => {
      const t = e.target;
      if (t && t.closest && t.closest('button, a, input, .ui-block')) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    };
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      block(e);
      this.keys.add(e.code);
      if (e.code === 'Escape') this.emit('pause');
      if (e.code === 'Enter') this.emit('enter');
      if (e.code === 'KeyC') this.emit('view');
      this.refresh();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      this.refresh();
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.buttons.clear();
      this.refresh();
    });

    this.bindTouch();
  }

  on(name, fn) {
    (this.handlers[name] ||= []).push(fn);
  }
  emit(name, data) {
    (this.handlers[name] || []).forEach((f) => f(data));
  }

  bindTouch() {
    const releaseAll = () => {
      this.buttons.clear();
      document.querySelectorAll('[data-act].down').forEach((el) => el.classList.remove('down'));
      this.refresh();
    };
    document.querySelectorAll('[data-act]').forEach((el) => {
      const act = el.dataset.act;
      const down = (e) => {
        e.preventDefault();
        this.buttons.add(act);
        el.classList.add('down');
        if (el.setPointerCapture && e.pointerId != null) {
          try {
            el.setPointerCapture(e.pointerId);
          } catch (_) {}
        }
        if (act === 'pause') this.emit('pause');
        if (act === 'start') this.emit('enter');
        this.refresh();
      };
      const up = (e) => {
        this.buttons.delete(act);
        el.classList.remove('down');
        if (el.hasPointerCapture && e && e.pointerId != null) {
          try {
            el.releasePointerCapture(e.pointerId);
          } catch (_) {}
        }
        this.refresh();
      };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerout', (e) => {
        // finger slid off the button – never keep the key latched
        if (e.pointerType === 'mouse' || e.buttons === 0) up(e);
      });
      el.addEventListener('lostpointercapture', up);
      el.addEventListener('mouseleave', up);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    // glove catches: releases that happen outside the button itself
    window.addEventListener('pointerup', (e) => {
      const t = e.target;
      if (!(t && t.closest && t.closest('[data-act]'))) releaseAll();
    }, true);
    window.addEventListener('pointercancel', releaseAll, true);
    window.addEventListener('touchend', (e) => {
      if (!e.touches || e.touches.length === 0) releaseAll();
    }, true);
    window.addEventListener('touchcancel', releaseAll, true);
    window.addEventListener('blur', releaseAll);
    window.addEventListener('pagehide', releaseAll);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) releaseAll();
    });
  }

  down(...codes) {
    return codes.some((c) => this.keys.has(c));
  }

  refresh() {
    const k = this.keys;
    const b = this.buttons;
    const left = this.down('ArrowLeft', 'KeyA') || b.has('left');
    const right = this.down('ArrowRight', 'KeyD') || b.has('right');
    const accel = this.down('ArrowUp', 'KeyW') || b.has('accel');
    const brake = this.down('ArrowDown', 'KeyS') || b.has('brake');
    const boost = this.down('KeyN', 'ControlLeft', 'ControlRight', 'KeyK') || b.has('boost');
    const drift = this.down('ShiftLeft', 'ShiftRight', 'Space', 'KeyJ') || b.has('drift');
    this.state.steer = (right ? 1 : 0) - (left ? 1 : 0);
    this.state.throttle = accel ? 1 : 0;
    this.state.brake = brake ? 1 : 0;
    this.state.boost = boost;
    this.state.drift = drift;
    // analog fallback for pointer-steer pads
    if (this.analog) this.state.steer = clamp(this.analog, -1, 1);
  }

  setAnalog(v) {
    this.analog = v;
  }
}

/* -------------------------------------------------------- speed lines */

export class SpeedLines {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.lines = [];
    this.intensity = 0;
    this.resize();
    for (let i = 0; i < 46; i++) this.lines.push(this.newLine(true));
  }
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = this.canvas.clientWidth || window.innerWidth;
    this.h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  newLine(anywhere) {
    const a = rand(0, Math.PI * 2);
    return {
      a,
      r: anywhere ? rand(0.15, 1.0) : rand(0.05, 0.25),
      len: rand(0.05, 0.18),
      sp: rand(0.5, 1.6),
      w: rand(0.8, 2.4),
      alpha: rand(0.25, 0.8),
    };
  }
  update(dt, intensity) {
    this.intensity = intensity;
    const ctx = this.ctx;
    const cx = this.w / 2;
    const cy = this.h * 0.52;
    const maxR = Math.hypot(cx, cy);
    ctx.clearRect(0, 0, this.w, this.h);
    if (intensity < 0.02) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const L of this.lines) {
      L.r += dt * L.sp * (0.35 + intensity * 1.5);
      if (L.r > 1.05) Object.assign(L, this.newLine(false));
      const r0 = L.r * maxR;
      const r1 = (L.r + L.len * (0.5 + intensity)) * maxR;
      const a = L.a;
      const x0 = cx + Math.cos(a) * r0;
      const y0 = cy + Math.sin(a) * r0 * 0.75;
      const x1 = cx + Math.cos(a) * r1;
      const y1 = cy + Math.sin(a) * r1 * 0.75;
      const edge = Math.min(1, L.r * 1.35);
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      const al = L.alpha * intensity * edge;
      g.addColorStop(0, `rgba(190,225,255,0)`);
      g.addColorStop(0.5, `rgba(215,240,255,${al * 0.55})`);
      g.addColorStop(1, `rgba(255,255,255,${al})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = L.w;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.restore();
  }
  clear() {
    this.ctx.clearRect(0, 0, this.w, this.h);
  }
}

/* ----------------------------------------------------------- shake */

export class Shake {
  constructor() {
    this.amp = 0;
    this.t = 0;
  }
  add(a) {
    this.amp = Math.max(this.amp, a);
  }
  update(dt) {
    this.t += dt;
    this.amp = Math.max(0, this.amp - dt * this.amp * 4.2 - dt * 0.15);
    const a = this.amp;
    return {
      x: Math.sin(this.t * 61) * a + Math.sin(this.t * 37.3) * a * 0.5,
      y: Math.cos(this.t * 54) * a * 0.8 + Math.sin(this.t * 23.1) * a * 0.4,
      roll: Math.sin(this.t * 41) * a * 0.02,
    };
  }
}

/* ---------------------------------------------------------------- fog */

export function addFog(scene,	color, near, far, density) {
  if (density) scene.fog = new THREE.FogExp2(color, density);
  else scene.fog = new THREE.Fog(color, near, far);
}

/* ------------------------------------------------------ asphalt texture */

export function asphaltTexture(base = '#23262c', repX = 1, repY = 1, rough = 1) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  noiseFill(ctx, 512, 512, base, 26, 9000 * rough, 0.5);
  // subtle patches
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = `rgba(${randInt(20, 50)},${randInt(20, 50)},${randInt(24, 56)},0.25)`;
    ctx.beginPath();
    ctx.ellipse(rand(0, 512), rand(0, 512), rand(12, 70), rand(8, 40), rand(0, 3), 0, TAU2);
    ctx.fill();
  }
  // tyre polish streaks
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = `rgba(120,124,132,${rand(0.02, 0.06)})`;
    ctx.lineWidth = rand(4, 16);
    ctx.beginPath();
    ctx.moveTo(rand(-40, 512), rand(0, 512));
    ctx.bezierCurveTo(rand(0, 512), rand(0, 512), rand(0, 512), rand(0, 512), rand(460, 552), rand(0, 512));
    ctx.stroke();
  }
  return canvasTex(c, repX, repY);
}
const TAU2 = Math.PI * 2;

function randInt(a, b) {
  return Math.floor(rand(a, b + 1));
}
