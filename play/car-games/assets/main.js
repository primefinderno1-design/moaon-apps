import * as THREE from '../libs/three.module.min.js';
import { createRenderer, buildSky, makeEnvMap, makeStudioEnv, addSun, Input, SpeedLines, Shake, addFog } from './core/engine.js';
import { carMaterials, buildFormulaCar, buildDrifter, buildSportCar, buildPoliceCar, buildMonsterTruck, makeContactShadow } from './core/cars.js';
import { ParticleField } from './core/fx.js';
import { UI, CARS, PAINTS, loadSave, saveSave, carById, powersFromStats } from './ui.js';
import { Sound } from './core/audio.js';
import { glowSprite, addGlow, rand, clamp, glowTexture } from './core/util.js';
import { HighwayMode, HIGHWAY_CFG } from './modes/highway.js';
import { PoliceMode } from './modes/police.js';
import { OffroadMode } from './modes/offroad.js';
import { CoastMode, AlpineMode, DesertMode, TRACK_CFGS } from './modes/tracks.js';

const TRACK_CFG = { highway: HIGHWAY_CFG, ...TRACK_CFGS };

const MODES = {
  highway: HighwayMode,
  coast: CoastMode,
  alpine: AlpineMode,
  desert: DesertMode,
  police: PoliceMode,
  offroad: OffroadMode,
};

const isTouchDevice =
  'ontouchstart' in window ||
  (navigator.maxTouchPoints || 0) > 0 ||
  /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  window.matchMedia?.('(pointer: coarse)').matches;
const isMobile = isTouchDevice;
if (isTouchDevice) {
  document.documentElement.classList.add('touch-device');
  document.body.classList.add('touch-device');
}
window.addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType === 'touch') {
      document.documentElement.classList.add('touch-device');
      document.body.classList.add('touch-device');
    }
  },
  { passive: true },
);

function buildGarageCar(id, mats, color) {
  switch (id) {
    case 'formula':
      return buildFormulaCar(mats, color);
    case 'drifter':
      return buildDrifter(mats, color);
    case 'police':
      return buildPoliceCar(mats, color);
    case 'monster':
      return buildMonsterTruck(mats, color);
    default:
      return buildSportCar(mats, color);
  }
}

/* ================================================================ GARAGE */

class GarageScene {
  constructor(app) {
    this.app = app;
    this.kind = 'garage';
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
    this.camera.position.set(0, 1.7, 9);

    this.sky = buildSky({
      top: '#04070e',
      mid: '#1a2740',
      bottom: '#38506f',
      sunColor: '#cfe4ff',
      sunDir: [-0.4, 0.42, -0.9],
      sunSize: 0.5,
      clouds: 0.05,
      stars: 0.5,
      haze: 0.1,
    });
    this.scene.add(this.sky);
    addFog(this.scene, 0x060a12, 22, 78);
    this.env = makeStudioEnv(app.renderer);

    const { sun } = addSun(this.scene, {
      color: 0xfff4e6,
      intensity: 4.6,
      pos: [6, 12, 8],
      shadow: 10,
      map: isMobile ? 1024 : 2048,
      ambient: 1.5,
      sky: 0xbcd8ff,
      ground: 0x101a26,
    });
    sun.shadow.camera.far = 44;
    sun.position.set(5, 12, 7);
    sun.target.position.set(0, 0.7, 0);
    this.sun = sun;

    this.rim = new THREE.DirectionalLight(0x74c4ff, 5.2);
    this.rim.position.set(-9, 6.5, -8);
    this.scene.add(this.rim);
    this.rim2 = new THREE.DirectionalLight(0xffb070, 3.4);
    this.rim2.position.set(9, 4.5, -6);
    this.scene.add(this.rim2);
    this.warm = new THREE.DirectionalLight(0xffd0a0, 2.6);
    this.warm.position.set(7, 3.5, 5);
    this.scene.add(this.warm);
    // camera-side soft key so the flank and wheels read like a studio photo
    this.fill = new THREE.DirectionalLight(0xeaf2ff, 3.6);
    this.fill.position.set(3.5, 4.2, 10);
    this.scene.add(this.fill);
    this.fill2 = new THREE.DirectionalLight(0xffffff, 2.2);
    this.fill2.position.set(-6, 2.4, 7);
    this.scene.add(this.fill2);
    this.topLight = new THREE.DirectionalLight(0xffffff, 2.6);
    this.topLight.position.set(0, 14, 1);
    this.scene.add(this.topLight);

    const cone = new THREE.SpotLight(0xffffff, 80, 26, 0.44, 0.7, 1.5);
    cone.position.set(0, 10.5, 3.2);
    cone.target.position.set(0, 0.6, 0);
    this.scene.add(cone, cone.target);

    // glossy studio floor
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(20, 64),
      new THREE.MeshStandardMaterial({
        color: 0x060a11,
        metalness: 0.95,
        roughness: 0.18,
        envMap: this.env,
        envMapIntensity: 1.15,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // turntable
    this.platform = new THREE.Group();
    this.scene.add(this.platform);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.5, 3.75, 0.24, 72),
      new THREE.MeshStandardMaterial({ color: 0x22304a, metalness: 0.94, roughness: 0.14, envMap: this.env, envMapIntensity: 1.6 })
    );
    disc.position.y = 0.12;
    disc.receiveShadow = true;
    disc.castShadow = true;
    this.platform.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.58, 0.03, 8, 110), new THREE.MeshBasicMaterial({ color: 0x6fd8ff }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.25;
    this.platform.add(ring);
    this.ring = ring;
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(3.15, 0.012, 6, 110),
      new THREE.MeshBasicMaterial({ color: 0x2f6bff, transparent: true, opacity: 0.6 })
    );
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.255;
    this.platform.add(ring2);
    this.ring2 = ring2;

    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(6.4, 44),
      new THREE.MeshBasicMaterial({ color: 0x3f8cff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.05;
    this.scene.add(glow);

    this.motes = new ParticleField(120, { additive: true });
    this.motes.setProj(620);
    this.scene.add(this.motes.points);
    for (let i = 0; i < 80; i++) {
      this.motes.spawn(rand(-9, 9), rand(0.2, 7), rand(-9, 9), {
        vx: rand(-0.05, 0.05),
        vy: rand(0.02, 0.14),
        vz: rand(-0.05, 0.05),
        size: rand(0.1, 0.34),
        color: 0x9fd6ff,
        life: rand(3, 8),
        gravity: 0.02,
        drag: 0.2,
        alpha: 0.45,
      });
    }

    addGlow(this.scene, 0x2f7cff, 11, -9, 4.4, -8, 0.15);
    addGlow(this.scene, 0xff8a3d, 9, 9, 3.4, -6, 0.11);

    // studio side light bars
    const barMat = new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.35 });
    const barMat2 = new THREE.MeshBasicMaterial({ color: 0xffc38a, transparent: true, opacity: 0.28 });
    for (const [x, z, mat] of [[-7.5, -6.5, barMat], [7.5, -5.5, barMat2]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 7.5, 0.16), mat);
      bar.position.set(x, 3.75, z);
      this.scene.add(bar);
      const halo = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 9),
        new THREE.MeshBasicMaterial({ map: glowTexture(), color: mat.color, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      halo.position.set(x, 4, z + 0.2);
      this.scene.add(halo);
    }

    // studio backdrop: a tall gradient cylinder keeps the void away
    const backTex = (() => {
      const c = document.createElement('canvas');
      c.width = 32; c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#070c16');
      g.addColorStop(0.55, '#0c1526');
      g.addColorStop(1, '#050910');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 256);
      return new THREE.CanvasTexture(c);
    })();
    const backdrop = new THREE.Mesh(
      new THREE.CylinderGeometry(19, 19, 16, 48, 1, true),
      new THREE.MeshBasicMaterial({ map: backTex, side: THREE.BackSide, fog: false })
    );
    backdrop.position.y = 6;
    this.scene.add(backdrop);

    // soft volumetric spots over the turntable
    const coneTex = glowTexture();
    for (const [x, z, col, op] of [[-4.4, -3.2, 0x5fbcff, 0.1], [4.4, -2.2, 0xffb070, 0.08], [0, 3.2, 0xdceaff, 0.07]]) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(3.1, 8.6, 24, 1, true),
        new THREE.MeshBasicMaterial({
          map: coneTex, color: col, transparent: true, opacity: op,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
        })
      );
      cone.position.set(x, 5.6, z);
      cone.rotation.z = x * 0.02;
      this.scene.add(cone);
    }

    this.mats = carMaterials(this.env);
    this.car = null;
    this.id = null;
    this.color = 0xd21f2c;
    this.t = 0;
    this.rot = 0.42;
    this.targetRot = 0.42;
    this.autoSpin = true;
    this.drag = null;
    this.pop = 0;
  }

  setCar(id, color) {
    if (this.car && this.id === id && this.color === color) return;
    if (this.car) {
      this.platform.remove(this.car.group);
      disposeObject(this.car.group);
    }
    this.id = id;
    this.color = color;
    const car = buildGarageCar(id, this.mats, color);
    car.group.rotation.y = 0;
    car.group.position.y = 0.24; // stand the tyres exactly on the turntable top
    if (car.pool) car.pool.visible = false;
    this.platform.add(car.group);
    this.car = car;
    this.pop = 1;
    // frame the camera on the actual model size (ignore helper planes in the group)
    this.carRadius = Math.max(car.width, car.length) * 0.5;
    this.carHeight = car.height || 1.2;
    this.carWidth = car.width;
    this.carLong = car.length;
    this.resize(1, 1);
  }

  setPaint(color) {
    this.color = color;
    if (this.car) this.car.mats.paint.color.setHex(color);
  }

  resize(w, h) {
    const host = this.app.canvas.parentElement;
    const pw = (host && host.clientWidth) || w || 1;
    const ph = (host && host.clientHeight) || h || 1;
    const aspect = pw / ph;
    this.camera.aspect = aspect;
    const CH = this.carHeight || 1.2;
    const CW = this.carWidth || 2.0;
    const CL = this.carLong || 4.5;
    this.camera.fov = 38;
    // fit the model inside the stage for both landscape and portrait
    const vFov = (this.camera.fov * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    const halfW = (Math.max(CW, CL) / 2) * 1.06;
    const halfH = CH / 2 + 0.12;
    const dist = Math.max(halfW / Math.tan(hFov / 2), halfH / Math.tan(vFov / 2)) * 1.16 + 0.35;
    this.camera.position.set(0, CH * 0.46 + 0.42, dist);
    this.lookY0 = CH * 0.3 + 0.1;
    this.camera.lookAt(0, this.lookY0, 0);
    this.camera.updateProjectionMatrix();
    this.camBaseY = this.camera.position.y;
    this.camBaseZ = this.camera.position.z;
    this.lookY = this.lookY0;
  }

  update(dt) {
    this.t += dt;
    if (this.autoSpin && !this.drag) this.targetRot += dt * 0.26;
    this.rot += (this.targetRot - this.rot) * Math.min(1, dt * 6);
    this.platform.rotation.y = this.rot;
    const pulse = 0.72 + Math.sin(this.t * 1.7) * 0.28;
    this.ring.material.color.setHSL(0.55, 0.9, 0.52 + pulse * 0.14);
    this.ring2.material.opacity = 0.3 + pulse * 0.35;
    if (this.car) {
      this.car.update?.(this.t, 0);
      if (this.car.updateBar) this.car.updateBar(this.t, this.id === 'police');
      if (this.pop > 0) {
        this.pop = Math.max(0, this.pop - dt * 2.4);
        const sc = 1 + Math.sin(this.pop * Math.PI) * 0.06;
        this.car.group.scale.setScalar(sc);
      } else {
        this.car.group.scale.setScalar(1);
      }
    }
    this.camera.position.y = (this.camBaseY || 1.8) + Math.sin(this.t * 0.5) * 0.02;
    this.camera.lookAt(0, this.lookY || 0.5, 0);
    this.motes.update(dt);
  }

  dispose() {
    if (this.car) disposeObject(this.car.group);
    disposeObject(this.scene, [this.env]);
  }
}

function disposeObject(root, keep = []) {
  const keepSet = new Set(keep);
  root.traverse?.((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      for (const k in m) {
        const v = m[k];
        if (v && v.isTexture && !keepSet.has(v)) v.dispose();
      }
      m.dispose();
    }
  });
  if (root !== undefined && root.parent) root.parent.remove(root);
}

/* =================================================================== APP */

class App {
  constructor() {
    this.canvas = document.getElementById('gl');
    this.renderer = createRenderer(this.canvas);
    this.sound = new Sound();
    this.ui = new UI(this);
    this.input = new Input();
    this.speedLines = new SpeedLines(document.getElementById('fx'));
    this.save = loadSave();
    this.mode = null;
    this.sceneObj = null;
    this.fxIntensity = 0;
    this.last = performance.now();
    this.renderer.info.autoReset = true;
    this.lastCoins = 0;

    this.applyCarSelection(this.save.carId || 'sport');

    this.ui.buildCarStrip((id) => this.pickCar(id));
    this.ui.updateLobbyRecords(this.save.records);
    this.refreshGarageUI();

    this.hostStage();
    this.garage = new GarageScene(this);
    this.setScene(this.garage);
    this.garage.setCar(this.car.id, this.carColor);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(document.getElementById('app'));
    window.addEventListener('resize', () => this.resize());

    this.input.on('pause', () => this.onPauseKey());
    this.input.on('view', () => this.mode?.toggleView?.());
    document.getElementById('viewBtn')?.addEventListener('click', () => this.mode?.toggleView?.());
    document.querySelectorAll('[data-track]').forEach((el) => {
      el.addEventListener('click', () => this.selectTrack(el.dataset.track));
    });
    document.getElementById('startBtn')?.addEventListener('click', () => this.startSelected());
    document.getElementById('soundBtn').addEventListener('click', () => this.toggleSound());
    document.getElementById('soundBtn').addEventListener('pointerdown', () => this.sound.ensure(), { once: true });
    this.refreshSoundLabel();

    document.getElementById('carPrev').addEventListener('click', (e) => {
      e.stopPropagation();
      this.cycleCar(-1);
    });
    document.getElementById('carNext').addEventListener('click', (e) => {
      e.stopPropagation();
      this.cycleCar(1);
    });

    document.querySelectorAll('.mode-card').forEach((card) => {
      card.addEventListener('click', () => this.startMode(card.dataset.mode));
    });

    this.bindStageDrag();

    document.getElementById('resumeBtn').addEventListener('click', () => this.mode?.resume());
    document.getElementById('restartBtn').addEventListener('click', () => this.restart());
    document.getElementById('quitBtn').addEventListener('click', () => this.toLobby());
    document.getElementById('againBtn').addEventListener('click', () => this.restart());
    document.getElementById('lobbyBtn').addEventListener('click', () => this.toLobby());
    document.getElementById('nextStageBtn').addEventListener('click', () => this.nextStage());

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.mode && this.mode.state === 'run') this.mode.pause(true);
    });

    this.selectTrack(this.save.trackId || 'coast');
    this.resize();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  /* ------------------------------------------------------ track select */

  selectTrack(name) {
    const cfg = TRACK_CFG[name];
    if (!cfg) return;
    this.selectedTrack = name;
    document.querySelectorAll('.track-card').forEach((el) => {
      el.classList.toggle('on', el.dataset.track === name);
    });
    const label = document.getElementById('startTrack');
    if (label) label.textContent = cfg.title;
    const meta = document.getElementById('startMeta');
    if (meta) {
      meta.textContent =
        cfg.rules === 'survive'
          ? 'SURVIVE · 생존'
          : cfg.id === 'offroad'
          ? `STAGE 1 · ${cfg.laps} LAP`
          : `${cfg.laps} LAPS · ${cfg.rules === 'laps' ? '랩' : '주행'}`;
    }
  }

  startSelected() {
    this.startMode(this.selectedTrack || 'coast');
  }

  /* --------------------------------------------------------- car choice */

  applyCarSelection(id) {
    const car = carById(id);
    this.car = car;
    this.paintIdx = this.save.paints?.[car.id] ?? (car.id === 'formula' ? 1 : 0);
    this.carColor = PAINTS[this.paintIdx % PAINTS.length].color;
    this.carStats = powersFromStats(car.stats);
  }

  pickCar(id) {
    const car = carById(id);
    if (!this.save.unlocked.includes(id)) this.save.unlocked.push(id);
    this.save.carId = id;
    saveSave(this.save);
    this.applyCarSelection(id);
    this.refreshGarageUI();
    this.garage?.setCar(this.car.id, this.carColor);
  }

  cycleCar(dir) {
    const idx = CARS.findIndex((c) => c.id === this.car.id);
    const next = CARS[(idx + dir + CARS.length) % CARS.length];
    this.pickCar(next.id);
  }

  refreshGarageUI() {
    this.ui.buildPaints(this.paintIdx, (i) => this.pickPaint(i));
    this.ui.setGarage(this.save, this.car);
    this.ui.setGarage(this.save, this.car);
  }

  pickPaint(i) {
    this.paintIdx = i;
    this.save.paints = this.save.paints || {};
    this.save.paints[this.car.id] = i;
    saveSave(this.save);
    this.carColor = PAINTS[i % PAINTS.length].color;
    this.garage?.setPaint(this.carColor);
    this.ui.markPaint(i);
    this.mode?.setPaint?.(this.carColor);
  }

  bindStageDrag() {
    const stage = document.getElementById('stage');
    if (!stage) return;
    let last = 0;
    const down = (e) => {
      if (!this.garage) return;
      this.garage.drag = true;
      last = e.clientX;
      stage.setPointerCapture?.(e.pointerId);
    };
    const move = (e) => {
      if (!this.garage || !this.garage.drag) return;
      const dx = e.clientX - last;
      last = e.clientX;
      this.garage.targetRot += dx * 0.012;
    };
    const up = () => {
      if (!this.garage) return;
      this.garage.drag = false;
    };
    stage.addEventListener('pointerdown', down);
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('pointerleave', up);
  }

  /* ------------------------------------------------------------ chrome */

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
    const fov = (this.sceneObj?.camera?.fov ?? 60) * (Math.PI / 180);
    this.projScale = h / (2 * Math.tan(fov / 2));
    this.mode?.setProj?.(this.projScale);
  }

  startMode(name, opts = {}) {
    if (this.starting) return;
    this.save.trackId = name;
    saveSave(this.save);
    this.starting = true;
    this.ui.setLoading(true);
    this.sound.ensure();
    setTimeout(() => {
      try {
        this.ui.hideGame();
        this.hostFull();
        const Mode = MODES[name] || HighwayMode;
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
    const stage = Math.min(2, (this.mode.stage ?? 0) + 1);
    this.ui.hideResult();
    if (this.mode.name !== 'offroad') {
      this.startMode(this.mode.name, {});
      return;
    }
    this.startMode('offroad', { stage });
  }

  toLobby() {
    this.ui.hideGame();
    this.ui.hideResult();
    this.ui.hidePause();
    this.sound.stopEngine();
    this.sound.siren(false);
    this.mode = null;
    this.hostStage();
    this.garage = new GarageScene(this);
    this.setScene(this.garage);
    this.garage.setCar(this.car.id, this.carColor);
    this.ui.showLobby();
    this.ui.updateLobbyRecords(this.save.records);
    this.refreshGarageUI();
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
    const r = this.save.records[name] || { best: 0, plays: 0 };
    const wasBest = score > (r.best || 0);
    r.best = Math.max(r.best || 0, score);
    r.plays = (r.plays || 0) + 1;
    Object.assign(r, extra);
    this.save.records[name] = r;
    const coins = Math.max(8, Math.round(score / 90));
    this.save.coins += coins;
    this.lastCoins = coins;
    saveSave(this.save);
    this.ui.updateLobbyRecords(this.save.records);
    this.ui.el.coinBank.textContent = this.save.coins.toLocaleString();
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
    this.watchPerf(dt);
    requestAnimationFrame(this.loop);
  }

  /** drop resolution (and then shadows) once if the device can't keep up */
  watchPerf(dt) {
    if (this.perfDone) return;
    this.perfT = (this.perfT || 0) + dt;
    this.perfN = (this.perfN || 0) + 1;
    if (this.perfT < 3.5) return;
    const fps = this.perfN / this.perfT;
    this.perfDone = true;
    if (fps < 26) {
      this.renderer.shadowMap.enabled = false;
      this.renderer.setPixelRatio(1);
      this.sceneObj?.scene?.traverse?.((o) => { if (o.material) o.material.needsUpdate = true; });
    } else if (fps < 46) {
      this.renderer.setPixelRatio(Math.max(1, Math.min(window.devicePixelRatio || 1, 2) * 0.8));
    }
    this.resize();
  }
}

function boot() {
  window.__game = new App();
}
if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
else boot();
