import * as THREE from '../libs/three.module.min.js';
import { createRenderer, buildSky, makeEnvMap, addSun, Input, SpeedLines, Shake, followSun, addFog } from './core/engine.js';
import { carMaterials, buildSportCar, buildPoliceCar, buildMonsterTruck } from './core/cars.js';
import { ParticleField, NitroFlame } from './core/fx.js';
import { UI, CAR_INFO, PAINTS, loadRecords, saveRecords } from './ui.js';
import { Sound } from './core/audio.js';
import { glowSprite, addGlow, rand, clamp } from './core/util.js';
import { HighwayMode } from './modes/highway.js';
import { PoliceMode } from './modes/police.js';
import { OffroadMode } from './modes/offroad.js';

const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
if (isMobile) document.body.classList.add('touch-device');

/* ================================================================ LOBBY */

class LobbyScene {
  constructor(app) {
    this.app = app;
    this.kind = 'lobby';
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
    this.camera.position.set(0, 1.85, 7.6);
    this.camera.lookAt(0, 1.0, 0);

    this.sky = buildSky({
      top: '#02040a',
      mid: '#08101f',
      bottom: '#14203a',
      sunColor: '#6fa8ff',
      sunDir: [-0.4, 0.35, -0.9],
      sunSize: 0.4,
      clouds: 0.1,
      stars: 0.7,
      haze: 0.2,
    });
    this.scene.add(this.sky);
    addFog(this.scene, 0x060a12, 12, 60);
    this.env = makeEnvMap(app.renderer, this.sky);

    const { sun } = addSun(this.scene, {
      color: 0xfff1dc,
      intensity: 3.4,
      pos: [7, 11, 9],
      shadow: 9,
      map: isMobile ? 1024 : 2048,
      ambient: 0.85,
      sky: 0x9ec4ff,
      ground: 0x0d1420,
    });
    this.key = new THREE.DirectionalLight(0xffffff, 1.9);
    this.key.position.set(7, 8, 9);
    this.scene.add(this.key);
    this.rim = new THREE.DirectionalLight(0x5fb8ff, 2.2);
    this.rim.position.set(-7, 5, -8);
    this.scene.add(this.rim);
    sun.shadow.camera.far = 40;
    sun.position.set(5, 11, 7);
    sun.target.position.set(0, 0.6, 0);

    // rim lights
    const rimA = new THREE.SpotLight(0x53c8ff, 90, 22, 0.55, 0.5, 1.6);
    rimA.position.set(-6, 5.4, -3.2);
    rimA.target.position.set(0, 0.8, 0);
    this.scene.add(rimA, rimA.target);
    const rimB = new THREE.SpotLight(0xffa64d, 55, 22, 0.5, 0.55, 1.5);
    rimB.position.set(6.4, 4.6, 4.2);
    rimB.target.position.set(0, 0.8, 0);
    this.scene.add(rimB, rimB.target);

    // glossy turntable floor
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(14, 48),
      new THREE.MeshStandardMaterial({ color: 0x070b12, metalness: 0.95, roughness: 0.2, envMap: this.env, envMapIntensity: 1.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const platform = new THREE.Group();
    this.platform = platform;
    this.scene.add(platform);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.55, 3.7, 0.22, 64),
      new THREE.MeshStandardMaterial({ color: 0x1a2438, metalness: 0.95, roughness: 0.18, envMap: this.env, envMapIntensity: 1.25 })
    );
    disc.position.y = 0.11;
    disc.receiveShadow = true;
    disc.castShadow = true;
    platform.add(disc);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3.62, 0.035, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0x6fd8ff })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.23;
    platform.add(ring);
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.012, 6, 96),
      new THREE.MeshBasicMaterial({ color: 0x2f6bff, transparent: true, opacity: 0.65 })
    );
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.235;
    platform.add(ring2);
    this.ring = ring;
    this.ring2 = ring2;

    // floor glow under the car
    const glowTex = glowSprite(0x3f8cff, 1, 1).material.map || null;
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(6.2, 40),
      new THREE.MeshBasicMaterial({ color: 0x3f8cff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.045;
    this.scene.add(glow);

    // dust motes
    this.motes = new ParticleField(120, { additive: true });
    this.motes.setProj(600);
    this.scene.add(this.motes.points);
    for (let i = 0; i < 90; i++) {
      this.motes.spawn(rand(-9, 9), rand(0.2, 6), rand(-9, 9), {
        vx: rand(-0.06, 0.06),
        vy: rand(0.02, 0.16),
        vz: rand(-0.06, 0.06),
        size: rand(0.12, 0.4),
        color: 0x9fd6ff,
        life: rand(3, 8),
        gravity: 0.02,
        drag: 0.2,
        alpha: 0.5,
      });
    }

    // cars
    this.mats = carMaterials(this.env);
    this.cars = {};
    const sport = buildSportCar(this.mats, app.paintColor);
    const police = buildPoliceCar(this.mats);
    const truck = buildMonsterTruck(this.mats, app.paintColor);
    for (const [k, c] of Object.entries({ sport, police, truck })) {
      if (c.pool) c.pool.visible = false;
      c.group.rotation.y = -Math.PI * 0.72;
      c.group.position.y = 0.24;
      c.group.scale.setScalar(0.94);
      c.group.visible = false;
      this.platform.add(c.group);
      this.cars[k] = c;
    }
    this.order = ['sport', 'police', 'truck'];
    this.idx = 0;
    this.show('sport');
    this.t = 0;
    this.swapT = 0;
    this.rot = 0;
    this.targetRot = 0;

    // spotlight cones
    this.cone = new THREE.SpotLight(0xffffff, 60, 26, 0.42, 0.65, 1.4);
    this.cone.position.set(0, 9.5, 3.5);
    this.cone.target.position.set(0, 0.8, 0);
    this.scene.add(this.cone, this.cone.target);
    this.cone.castShadow = false;

    addGlow(this.scene, 0x2f7cff, 10, -8, 4.5, -8, 0.16);
    addGlow(this.scene, 0xff8a3d, 8, 8.5, 3.6, -6, 0.12);
  }

  show(key) {
    this.current = key;
    for (const [k, c] of Object.entries(this.cars)) c.group.visible = k === key;
    const info = CAR_INFO[key];
    this.app.ui.el.carName.textContent = info.name;
    this.app.ui.el.carSub.textContent = info.sub;
    document.getElementById('barSpeed').style.width = `${info.speed}%`;
    document.getElementById('barGrip').style.width = `${info.grip}%`;
    document.getElementById('barPower').style.width = `${info.power}%`;
  }

  setPaint(color) {
    this.cars.sport.mats.paint.color.setHex(color);
    this.cars.truck.mats.paint.color.setHex(color);
  }

  resize(w, h) {
    const aspect = w / h;
    this.camera.aspect = aspect;
    const narrow = aspect < 1.35;
    this.camera.fov = narrow ? 42 : 40;
    this.camera.position.set(0, narrow ? 2.0 : 1.8, narrow ? 12.2 : 9.2);
    this.camera.lookAt(0, 1.02, 0);
    this.camera.updateProjectionMatrix();
    this.camBaseY = this.camera.position.y;
  }

  update(dt) {
    this.t += dt;
    this.rot += dt * 0.34;
    this.platform.rotation.y = this.rot;
    const pulse = 0.75 + Math.sin(this.t * 1.8) * 0.25;
    this.ring.material.color.setHSL(0.55, 0.9, 0.55 + pulse * 0.12);
    this.ring2.material.opacity = 0.35 + pulse * 0.35;
    this.cars.sport.tailGlow.material.opacity = 0.3 + pulse * 0.2;
    this.cars.police.updateBar(this.t, true);
    this.camera.position.y = (this.camBaseY || 1.9) + Math.sin(this.t * 0.5) * 0.02;
    this.camera.lookAt(0, 1.0, 0);
    // swap car on the far side of the turntable
    this.swapT += dt;
    if (this.swapT > 6.2) {
      const phase = ((this.rot % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if (phase > Math.PI * 0.95 && phase < Math.PI * 1.35) {
        this.swapT = 0;
        this.idx = (this.idx + 1) % this.order.length;
        this.show(this.order[this.idx]);
      }
    }
    this.motes.update(dt);
  }

  dispose() {
    disposeScene(this.scene, [this.env]);
  }
}

/* ================================================================ APP */

class App {
  constructor() {
    this.canvas = document.getElementById('gl');
    this.renderer = createRenderer(this.canvas);
    this.sound = new Sound();
    this.ui = new UI(this);
    this.input = new Input();
    this.speedLines = new SpeedLines(document.getElementById('fx'));
    this.records = loadRecords();
    this.paintIdx = Number(localStorage.getItem('turbodrive.paint') || 0);
    this.paintColor = PAINTS[this.paintIdx % PAINTS.length].color;
    this.mode = null;
    this.sceneObj = null;
    this.fxIntensity = 0;
    this.last = performance.now();
    this.renderer.info.autoReset = true;

    this.buildSwatches();
    this.ui.updateLobbyRecords(this.records);

    this.hostStage();
    this.lobby = new LobbyScene(this);
    this.setScene(this.lobby);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(document.getElementById('app'));
    window.addEventListener('resize', () => this.resize());

    this.input.on('pause', () => this.onPauseKey());
    document.getElementById('soundBtn').addEventListener('click', () => this.toggleSound());
    this.refreshSoundLabel();
    document.getElementById('soundBtn').addEventListener('pointerdown', () => this.sound.ensure(), { once: true });

    document.querySelectorAll('.mode-card').forEach((card) => {
      card.addEventListener('click', () => this.startMode(card.dataset.mode));
      card.addEventListener('mouseenter', () => {
        const key = card.dataset.mode === 'highway' ? 'sport' : card.dataset.mode === 'police' ? 'police' : 'truck';
        this.lobby.show(key);
      });
    });

    document.getElementById('resumeBtn').addEventListener('click', () => this.mode?.resume());
    document.getElementById('restartBtn').addEventListener('click', () => this.restart());
    document.getElementById('quitBtn').addEventListener('click', () => this.toLobby());
    document.getElementById('againBtn').addEventListener('click', () => this.restart());
    document.getElementById('lobbyBtn').addEventListener('click', () => this.toLobby());
    document.getElementById('nextStageBtn').addEventListener('click', () => this.nextStage());

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.mode && this.mode.state === 'run') this.mode.pause(true);
    });

    this.resize();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  buildSwatches() {
    const box = document.getElementById('swatches');
    box.innerHTML = '';
    PAINTS.forEach((p, i) => {
      const b = document.createElement('button');
      b.className = 'sw' + (i === this.paintIdx % PAINTS.length ? ' on' : '');
      b.style.background = `radial-gradient(circle at 35% 28%, #ffffffbb, ${p.css} 52%, #00000066 100%)`;
      b.title = p.name;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        this.paintIdx = i;
        this.paintColor = p.color;
        localStorage.setItem('turbodrive.paint', String(i));
        box.querySelectorAll('.sw').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        this.lobby?.setPaint(this.paintColor);
        this.mode?.setPaint?.(this.paintColor);
      });
      box.appendChild(b);
    });
  }

  refreshSoundLabel() {
    const on = !this.sound.muted;
    document.getElementById('soundIcon').textContent = on ? '♪' : '✕';
    document.getElementById('soundLabel').textContent = on ? '사운드 켜짐' : '사운드 꺼짐';
  }
  toggleSound() {
    this.sound.ensure();
    this.sound.setMuted(!this.sound.muted);
    this.refreshSoundLabel();
  }

  hostStage() {
    const stage = document.getElementById('stage');
    stage.appendChild(this.canvas);
    this.canvas.style.position = 'absolute';
  }
  hostFull() {
    const app = document.getElementById('app');
    app.insertBefore(this.canvas, app.firstChild);
    this.canvas.style.position = 'absolute';
  }

  setScene(obj) {
    if (this.sceneObj && this.sceneObj !== obj) {
      try {
        this.sceneObj.dispose?.();
      } catch (e) {
        console.warn(e);
      }
    }
    this.sceneObj = obj;
    this.resize();
  }

  resize() {
    const host = this.canvas.parentElement;
    if (!host) return;
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    const aspect = w / h;
    this.aspect = aspect;
    this.sceneObj?.resize?.(w, h, aspect);
    this.speedLines.resize();
    // particle projection scale
    const fov = (this.sceneObj?.camera?.fov ?? 60) * (Math.PI / 180);
    const proj = h / (2 * Math.tan(fov / 2));
    this.projScale = proj;
    this.mode?.setProj?.(proj);
  }

  startMode(name, opts = {}) {
    if (this.starting) return;
    this.starting = true;
    this.ui.setLoading(true);
    this.sound.ensure();
    setTimeout(() => {
      try {
        this.ui.hideGame();
        this.hostFull();
        const Mode = name === 'highway' ? HighwayMode : name === 'police' ? PoliceMode : OffroadMode;
        const mode = new Mode(this, opts);
        this.mode = mode;
        this.setScene(mode);
        this.ui.showGame();
        mode.begin();
      } catch (e) {
        console.error(e);
        this.ui.toast('게임을 시작할 수 없습니다');
      } finally {
        this.ui.setLoading(false);
        this.starting = false;
      }
    }, 60);
  }

  restart() {
    if (!this.mode) return;
    const name = this.mode.name;
    const stage = this.mode.stage ?? 0;
    this.ui.hideResult();
    this.ui.hidePause();
    this.startMode(name, { stage });
  }

  nextStage() {
    if (!this.mode) return;
    const stage = (this.mode.stage ?? 0) + 1;
    this.ui.hideResult();
    this.startMode('offroad', { stage });
  }

  toLobby() {
    this.ui.hideGame();
    this.ui.hideResult();
    this.ui.hidePause();
    this.sound.stopEngine();
    this.sound.siren(false);
    if (this.mode) {
      this.mode = null;
    }
    this.hostStage();
    this.lobby = new LobbyScene(this);
    this.setScene(this.lobby);
    this.ui.showLobby();
    this.ui.updateLobbyRecords(this.records);
    document.getElementById('cinema').classList.remove('on');
    this.fxIntensity = 0;
    this.speedLines.clear();
  }

  onPauseKey() {
    if (!this.mode) return;
    if (this.mode.state === 'paused') this.mode.resume();
    else if (this.mode.state === 'run' || this.mode.state === 'countdown') this.mode.pause();
  }

  record(name, score, extra = {}) {
    const r = this.records[name] || { best: 0, plays: 0 };
    const wasBest = score > (r.best || 0);
    r.best = Math.max(r.best || 0, score);
    r.plays = (r.plays || 0) + 1;
    Object.assign(r, extra);
    this.records[name] = r;
    saveRecords(this.records);
    this.ui.updateLobbyRecords(this.records);
    return wasBest;
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
    this.last = now;
    const obj = this.sceneObj;
    if (obj) {
      obj.update?.(dt);
      this.renderer.render(obj.scene, obj.camera);
    }
    this.fxIntensity = this.mode ? this.mode.fxIntensity || 0 : 0;
    this.speedLines.update(dt, this.fxIntensity);
    requestAnimationFrame(this.loop);
  }
}

/* --------------------------------------------------------- housekeeping */

const KEEP_TEX = new Set();
export function disposeScene(scene, keepTextures = []) {
  const keep = new Set([...KEEP_TEX, ...keepTextures]);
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

function boot() {
  window.__game = new App();
}
if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
else boot();
