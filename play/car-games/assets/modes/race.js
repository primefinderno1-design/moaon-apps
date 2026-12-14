import * as THREE from '../../libs/three.module.min.js';
import { BaseMode } from './base.js';
import { buildSky, makeEnvMap, addSun, addFog } from '../core/engine.js';
import {
  carMaterials,
  buildSportCar,
  buildFormulaCar,
  buildDrifter,
  buildPoliceCar,
  buildMonsterTruck,
  buildTrafficCar,
  makeContactShadow,
  spinWheels,
  steerWheels,
} from '../core/cars.js';
import { Track, buildTrackWorld } from '../core/track.js';
import { addPanorama, addSunFlare, plantForest, plantRoadside, placeBoulders, buildLamps } from '../core/scenery.js';
import { coinGeometry, coinMaterial, makeSkidTrail, windowTextures } from '../core/env.js';
import { WheelFX, NitroFlame, ParticleField } from '../core/fx.js';
import { clamp, damp, rand, pick, smoothstep, addGlow } from '../core/util.js';
import { buildCockpit } from '../core/cockpit.js';
import { photoMat } from '../core/tex.js';

/* -------------------------------------------------------------- helpers */

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** star-shaped organic circuit: radius wobbles with the angle, height rolls */
export function makeLoop(cfg) {
  const rnd = mulberry32(cfg.seed ?? 7);
  const pts = [];
  const count = cfg.controlPoints ?? 26;
  const R = cfg.radius;
  const a1 = cfg.a1 ?? 0.22;
  const a2 = cfg.a2 ?? 0.09;
  const p1 = cfg.p1 ?? 0.7;
  const p2 = cfg.p2 ?? 2.1;
  const hills = cfg.hills ?? 4;
  for (let i = 0; i < count; i++) {
    const th = (i / count) * Math.PI * 2;
    const r = R * (1 + a1 * Math.sin(3 * th + p1) + a2 * Math.sin(5 * th + p2));
    const y = hills * Math.sin(2 * th + p1 * 0.5) + hills * 0.45 * Math.sin(3 * th + p2);
    pts.push(new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r));
  }
  return pts;
}

export function buildCarById(id, mats, color) {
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

/* ============================================================= RACE MODE */

export class RaceMode extends BaseMode {
  constructor(app, cfg) {
    super(app);
    this.cfg = cfg;
    this.name = cfg.id;
    this.viewMode = cfg.startView ?? 'chase';
    this.build();
  }

  /* ------------------------------------------------------------ build */
  build() {
    const app = this.app;
    const cfg = this.cfg;
    const scene = this.scene;
    const W = cfg.world;

    this.sky = buildSky(W.sky);
    scene.add(this.sky);
    addFog(scene, W.fog.color, W.fog.near, W.fog.far);
    this.env = makeEnvMap(app.renderer, this.sky);
    scene.environment = this.env;
    app.renderer.toneMappingExposure = W.exposure ?? 1.0;

    const portrait = (app.aspect || 1.6) < 0.95;
    const light = addSun(scene, {
      color: W.sun.color,
      intensity: W.sun.intensity,
      pos: W.sun.pos,
      shadow: cfg.shadowSize ?? 62,
      map: portrait ? 1024 : 2048,
      ambient: W.sun.ambient ?? 0.55,
      sky: W.sun.sky,
      ground: W.sun.ground,
    });
    this.sun = light.sun;
    this.hemi = light.hemi;
    this.sun.shadow.camera.far = 190;
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.bias = -0.0003;
    this.sun.shadow.normalBias = 0.02;
    if (W.ambientBoost) light.hemi.intensity = W.sun.ambient;

    if (W.extraLights) {
      for (const l of W.extraLights) {
        const dl = new THREE.DirectionalLight(l.color, l.intensity);
        dl.position.set(l.pos[0], l.pos[1], l.pos[2]);
        scene.add(dl);
      }
    }

    // ---- circuit
    this.track = new Track({
      points: makeLoop({ ...cfg.loop, seed: cfg.loop.seed }),
      width: cfg.trackWidth,
      step: 2.4,
      bank: cfg.bank ?? 0.075,
    });
    const L = this.track.length;
    this.L = L;

    for (const r of cfg.ramps ?? []) this.track.addRamp(r.f * L, r.len, r.h, r.lat ?? 0, r.width ?? 9);
    for (const p of cfg.pads ?? []) this.track.addPad(p.f * L, p.lat ?? 0);
    for (const t of cfg.tunnels ?? []) this.track.addTunnel(t.f * L, t.len, t.height ?? 11);

    this.world = buildTrackWorld(this.track, {
      env: this.env,
      dirt: cfg.theme === 'offroad',
      night: !!W.night,
      rails: cfg.rails !== false,
      groundTex: W.groundTex,
      groundColor: W.groundTint,
      asphalt: W.asphalt,
    });
    scene.add(this.world);

    // ---- horizon: photographed panorama + sun bloom
    if (W.panorama) {
      this.panorama = addPanorama(scene, W.panorama, {
        radius: W.panoRadius ?? 1100,
        bottom: (this.track.minY ?? 0) - 16,
        height: W.panoHeight ?? 210,
        opacity: W.panoOpacity ?? 1,
        tint: W.panoTint ?? 0xffffff,
        fog: W.fog.color,
        fogAmt: W.panoFog ?? 0.12,
        topFade: W.panoTopFade ?? 0.96,
        vMin: W.panoVMin ?? 0.02,
      });
    }
    if (W.sunFlare !== false) {
      addSunFlare(scene, W.sun.pos, {
        color: W.sun.flareColor ?? 0xfff0c8,
        size: W.sun.flareSize ?? 250,
        opacity: W.sun.flareOpacity ?? 0.7,
      });
    }

    // ---- vegetation & props
    const sc = cfg.scenery ?? {};
    if (sc.trees) plantForest(this.track, scene, { ...sc.trees, seed: cfg.seed });
    if (sc.roadside) plantRoadside(this.track, scene, { ...sc.roadside, seed: (cfg.seed ?? 3) + 11 });
    if (sc.rocks) placeBoulders(this.track, scene, { ...sc.rocks, seed: (cfg.seed ?? 3) + 5 });
    if (W.lamps !== false) buildLamps(this.track, scene, { night: !!W.night, every: W.lampEvery ?? 58 });

    // big ground field, tinted and fogged so the horizon never shows a void
    const groundMat = this.world.userData.groundMat?.clone?.() || photoMat(W.groundTex ?? 'tex-grass.jpg', { color: W.groundDisc ?? 0xffffff, roughness: 1 });
    if (groundMat.color) groundMat.color.setHex(W.groundDisc ?? 0xffffff);
    if (groundMat.bumpMap) groundMat.bumpScale = 0;
    const ground = new THREE.Mesh(new THREE.CircleGeometry(2600, 64), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = (this.track.minY ?? 0) - 30;
    scene.add(ground);

    // static scenery stays out of the shadow map (merged meshes make it blotchy and
    // the moving cars are what actually need a shadow); the car and props below opt back in
    scene.traverse((o) => {
      if (o.isMesh) o.castShadow = false;
    });

    // ---- player car
    this.mats = carMaterials(this.env);
    const carId = app.car?.id || 'sport';
    this.carId = carId;
    this.car = buildCarById(carId, this.mats, app.carColor);
    this.car.group.position.set(0, 0, 0);
    scene.add(this.car.group);
    if (this.car.pool) {
      this.car.pool.visible = !!W.night;
      this.car.pool.material.opacity = 0.14;
    }
    // a soft key light riding above the car keeps it readable in tunnels and under trees
    this.heroLight = new THREE.PointLight(0xfff4e2, W.night ? 14 : 6, 26, 1.6);
    scene.add(this.heroLight);
    if (W.night) {
      this.hero = new THREE.SpotLight(0xdce8ff, 46, 26, 0.62, 0.85, 1.4);
      this.hero.position.set(0, 9, 0);
      scene.add(this.hero, this.hero.target);
    }
    this.contact = makeContactShadow(this.car.width * 1.15, this.car.length * 1.05, 0.6);
    scene.add(this.contact);

    // nitro flames on every exhaust
    this.flames = [];
    for (const e of this.car.exhaust || []) {
      const f = new NitroFlame(this.mats, { scale: 0.8 });
      f.group.position.copy(e);
      if (e.x < 0) f.group.scale.x = -1;
      this.car.group.add(f.group);
      this.flames.push(f);
    }
    this.car.setLights?.(true);

    // ---- cockpit (rides the camera, shown in the "in car" view)
    this.cockpit = buildCockpit(app.carColor);
    this.camera.add(this.cockpit.group);
    scene.add(this.camera);

    // ---- fx
    this.fx = new WheelFX(scene, 420);
    this.skid = makeSkidTrail(1200);
    scene.add(this.skid.mesh);
    this.particleFields = [this.fx.smoke, this.fx.sparks, this.fx.sparkle];

    // ---- coins
    this.buildCoins();

    // ---- state
    const stats = this.app.carStats;
    this.stats = stats;
    this.s = 16;
    this.lat = 0;
    this.speed = 0;
    this.latVel = 0;
    // heading of the car relative to the road centreline, + = pointing to the right.
    // nothing but the player's steering changes it: no following the curve for you.
    this.theta = 0;
    this.steerIn = 0;
    this.latRate = 0;
    this.slip = 0;
    this.nitro = 0.45;
    this.boosting = false;
    this.air = false;
    this.vy = 0;
    this.y = 0;
    this.prevGy = 0;
    this.climb = 0;
    this.airTime = 0;
    this.totalAir = 0;
    this.tricks = 0;
    this.coinScore = 0;
    this.driftScore = 0;
    this.driftTime = 0;
    this.driftCombo = 0;
    this.comboShow = 0;
    this.topSpeed = 0;
    this.lap = 0;
    this.laps = cfg.laps ?? 2;
    this.checkpoints = (cfg.checkpoints ?? []).map((f) => ({ s: f * L, done: false }));
    this.damage = 0;
    this.invuln = 0;
    this.offroadT = 0;
    this.padCool = new Map();
    this.finishedRun = false;
    this.camVec = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.wallT = 0;
    this.lastLapT = 0;

    // sit the car on the actual surface before the first frame
    this.y = this.track.groundY(this.s, this.lat);
    this.prevGy = this.y;

    this.setup(cfg);

    this.onResize = (w, h) => {
      this.portrait = h > w * 1.02;
      this.baseFov = this.portrait ? 74 : 60;
      this.camera.fov = this.baseFov;
      this.camera.updateProjectionMatrix();
    };
    this.portrait = (app.aspect || 1.6) < 0.95;
    this.baseFov = this.portrait ? 74 : 60;
    this.camera.fov = this.baseFov;

    this.placeCar(0);
    this.snapCamera();
    this.applyView(this.viewMode, true);
  }

  buildCoins() {
    const n = 90;
    this.coinMesh = new THREE.InstancedMesh(coinGeometry(), coinMaterial(), n);
    this.coinMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coinMesh.frustumCulled = false;
    this.scene.add(this.coinMesh);
    this.coins = [];
    const L = this.track.length;
    const rnd = mulberry32(99);
    for (let i = 0; i < n; i++) {
      const s = (i / n) * L + 14 + rnd() * 6;
      const lat = Math.sin(i * 1.7) * (this.track.half - 3.5);
      this.coins.push({ s, lat, taken: false });
    }
    this.coinTemp = new THREE.Object3D();
  }

  setup(cfg) {}

  /* ---------------------------------------------------------- lifecycle */

  onBegin() {
    this.ui.setObjective(this.cfg.objectiveLabel || '거리', '0 m');
    this.ui.setCoins(0);
    if (this.cfg.hud?.health) this.ui.showHealth(true);
    if (this.cfg.rules === 'laps') this.ui.setLap(1, this.laps);
    else {
      this.ui.el.lapTag.textContent = '';
      this.ui.el.rankBadge.classList.add('hidden');
    }
    this.sound.startEngine();
    this.theta = 0;
    this.steerIn = 0;
    this.latVel = 0;
    this.slip = 0;
    this.placeCar(0);
    this.snapCamera();
    this.ui.setView?.(this.viewMode);
    this.applyView(this.viewMode, true);
  }

  onRun() {
    this.ui.toast(this.cfg.startToast || '출발!', true, 900);
    this.sound.boost();
  }

  /* -------------------------------------------------------------- views */

  setView(mode) {
    this.viewMode = mode === 'cockpit' ? 'cockpit' : 'chase';
    this.applyView(this.viewMode);
    this.snapCamera();
    this.ui.setView?.(this.viewMode);
  }

  toggleView() {
    this.setView(this.viewMode === 'cockpit' ? 'chase' : 'cockpit');
    this.ui.toast(this.viewMode === 'cockpit' ? '차 안 시점' : '차 밖 시점', false, 700);
  }

  applyView(mode, silent = false) {
    const inCar = mode === 'cockpit';
    this.cockpit.group.visible = inCar;
    this.cockpit.setFov(this.camera.fov, this.camera.aspect);
    this.car.group.visible = !inCar;
    if (this.contact) this.contact.visible = !inCar;
    document.body.classList.toggle('cockpit-view', inCar);
    if (!silent) this.ui.setView?.(mode);
  }

  seatHeight() {
    const h = this.car.height || 1.05;
    return Math.max(0.85, h * 0.92);
  }

  snapCamera() {
    const f = this.track.frame(this.s);
    const hy = f.yaw - (this.theta || 0);
    const dirX = Math.sin(hy);
    const dirZ = Math.cos(hy);
    if (this.viewMode === 'cockpit') {
      const eye = this.seatHeight();
      this.camVec.set(this.yawPos.x - dirX * 0.15, this.y + eye, this.yawPos.z - dirZ * 0.15);
      this.camera.position.copy(this.camVec);
      this.camLook.set(this.yawPos.x + dirX * 16, this.y + eye - 1.1, this.yawPos.z + dirZ * 16);
      this.camera.lookAt(this.camLook);
      this.camera.rotateZ(-Math.tan(f.bank) * 0.6);
      return;
    }
    const back = this.portrait ? 8.9 : 7.4;
    const h = this.portrait ? 3.35 : 2.85;
    this.camVec.set(this.yawPos.x - dirX * back, this.y + h, this.yawPos.z - dirZ * back);
    this.camera.position.copy(this.camVec);
    this.camLook.set(this.yawPos.x + dirX * 11, this.y + 1.2, this.yawPos.z + dirZ * 11);
    this.camera.lookAt(this.camLook);
  }

  placeCar(dt) {
    const f = this.track.frame(this.s);
    const gy = this.track.groundY(this.s, this.lat);
    if (!this.yawPos) this.yawPos = new THREE.Vector3();
    this.yawPos.copy(f.p).addScaledVector(f.right, this.lat);
    this.yawPos.y = this.y + 0.02;
    const g = this.car.group;
    g.position.copy(this.yawPos);
    // the body points where the car is actually heading, not where the road goes
    const yaw = f.yaw - (this.theta || 0) + this.slip;
    g.rotation.set(0, 0, 0);
    g.rotation.order = 'YXZ';
    g.rotation.y = yaw;
    const pitch = this.air ? clamp(-this.vy * 0.02, -0.25, 0.25) : this.track.pitchAt(this.s, this.lat) * 0.9;
    g.rotation.x = pitch;
    g.rotation.z = this.bankRoll || 0;
    this.contact.position.set(this.yawPos.x, gy + 0.035, this.yawPos.z);
    this.contact.rotation.z = -yaw;
    this.contact.rotation.x = -Math.PI / 2;
    this.contact.material.opacity = this.air ? clamp(0.6 - (this.y - gy) * 0.08, 0.08, 0.6) : 0.6;
  }

  /* ------------------------------------------------------------- physics */

  tick(dt) {
    const st = this.app.input.state;
    const tr = this.track;
    const stats = this.stats;
    const L = this.L;

    const steer = st.steer;
    const throttle = st.throttle ? 1 : 0;
    const brake = st.brake;
    const wantBoost = st.boost;

    // ---- nitro
    this.boosting = wantBoost && this.nitro > 0.02 && this.speed > 6;
    if (this.boosting) {
      this.nitro = Math.max(0, this.nitro - dt * 0.34);
      if (this.nitro <= 0) this.boosting = false;
    } else {
      this.nitro = Math.min(1, this.nitro + dt * 0.012);
    }

    // ---- longitudinal
    const onRoad = Math.abs(this.lat) < tr.half - 0.2;
    const grip = (this.cfg.gripScale ?? 1);
    const maxSpeed =
      stats.maxSpeed * (this.boosting ? 1.34 : 1) * (onRoad ? 1 : 0.62) * (this.cfg.speedScale ?? 1);
    if (this.speed < maxSpeed) {
      const a = stats.accel * throttle * (1 - this.speed / maxSpeed) * (this.boosting ? 1.8 : 1);
      this.speed += Math.max(0, a) * dt;
    }
    if (brake) this.speed -= 24 * dt;
    // no input means no motion: engine braking + rolling resistance take it to a stop
    if (!throttle && !brake && !this.boosting) {
      this.speed -= (4.2 + this.speed * 0.55) * dt;
    }
    this.speed -= this.speed * 0.04 * dt;
    if (!onRoad) this.speed -= this.speed * 0.4 * dt;
    // gravity along the slope only matters once you are actually rolling
    if (this.speed > 2) this.speed -= Math.sin(this.track.pitchAt(this.s, this.lat)) * 6.0 * dt;
    if (this.boosting) this.speed = Math.max(this.speed, Math.min(maxSpeed, this.speed + 26 * dt));
    this.speed = clamp(this.speed, 0, maxSpeed + 1);
    if (this.speed < 0.35 && !throttle && !this.boosting) this.speed = 0;
    this.topSpeed = Math.max(this.topSpeed, this.speed * 3.6);

    // ---- steering & lateral: the wheel is the only thing that turns the car
    const drifting = st.drift && this.speed > 12;
    this.drifting = drifting;
    const v = this.speed;
    const vAbs = Math.max(v, 0.6);
    const k = tr.frame(this.s).k;

    // lock available at this speed (full lock parked, a slice of it flat out)
    const lock = 0.62 / (1 + v * 0.038);
    const kinematic = (v * Math.tan(lock)) / 2.6;
    // ... capped by what the tyres can hold
    const aLat = (20 + stats.handling * 0.09) * (drifting ? 1.22 : 1) * grip;
    let yawRate = Math.min(kinematic, aLat / vAbs);
    if (this.air) yawRate *= 0.3;

    this.steerIn = damp(this.steerIn, steer, 16, dt);
    this.theta += this.steerIn * yawRate * dt;
    // a car holding its line keeps going straight while the road bends away under it
    this.theta -= k * v * Math.cos(this.theta) * dt;
    const thetaMax = this.thetaMax ?? 1.15;
    this.theta = clamp(this.theta, -thetaMax, thetaMax);

    // travel across the road comes only from the heading angle
    this.latRate = v * Math.sin(this.theta);
    this.lat += (this.latRate + this.latVel) * dt;
    this.latVel = damp(this.latVel, 0, 7, dt);

    // walls (guardrail)
    const limit = tr.half + 1.45;
    this.wallT = Math.max(0, this.wallT - dt);
    if (Math.abs(this.lat) > limit) {
      const sd = Math.sign(this.lat);
      const hit = this.wallT <= 0 && Math.abs(this.latRate + this.latVel) > 2.5;
      this.lat = sd * limit;
      if (hit) {
        this.wallT = 0.45;
        this.shake.add(0.4);
        this.sound.crash(0.5);
        const fw = tr.frame(this.s);
        this.fx.sparkBurst(this.yawPos.x + fw.right.x * sd * tr.half, this.y + 0.6, this.yawPos.z + fw.right.z * sd * tr.half, 14, 0xffc46a);
        this.ui.hit();
      }
      this.latVel = -this.latVel * 0.35;
      // the barrier slaps the nose back along the road instead of holding it stuck
      if (Math.sign(this.theta) === sd) this.theta = -this.theta * 0.28;
      else this.theta *= 0.9;
      this.latRate = 0;
      this.speed -= this.speed * clamp(Math.abs(Math.sin(this.theta)) * 1.6, 0.25, 0.9) * dt;
      this.speed *= 0.995;
    }

    // offroad drag
    this.offroadT = onRoad ? 0 : this.offroadT + dt;
    if (!onRoad && this.offroadT > 0.15 && Math.random() < 0.4) {
      this.fx.dustBurst(this.yawPos.x, this.y + 0.2, this.yawPos.z, 2, this.cfg.dustColor ?? 0xa8835c);
    }

    // ---- advance along the road: only the forward part of the heading
    this.s += v * Math.cos(this.theta) * dt;
    if (this.s >= L) {
      this.s -= L;
      this.onLap?.();
    } else if (this.s < 0) {
      this.s += L;
    }

    // ---- vertical / air
    const gy = this.track.groundY(this.s, this.lat);
    if (this.air) {
      this.vy -= 25 * dt;
      this.y += this.vy * dt;
      this.airTime += dt;
      this.totalAir += dt;
      if (this.y <= gy) {
        this.y = gy;
        this.land();
      }
    } else {
      const climb = (gy - this.prevGy) / Math.max(dt, 0.001);
      if (climb < -7 && this.speed > 15) {
        this.air = true;
        this.vy = clamp(this.climb, 0.5, 16);
        this.airTime = 0;
      } else {
        this.y = gy;
        this.climb = damp(this.climb, climb, 10, dt);
      }
    }
    this.prevGy = gy;

    // ---- visual slip & roll (nose points into the corner, rear steps out)
    const targetSlip = this.air
      ? this.slip
      : drifting
      ? clamp(-this.steerIn * 0.3, -0.3, 0.3)
      : clamp(-this.steerIn * 0.05, -0.05, 0.05);
    this.slip = damp(this.slip, targetSlip, drifting ? 6 : 9, dt);
    const bankRoll = -Math.tan(tr.frame(this.s).bank) * 0.9;
    this.bankRoll = damp(this.bankRoll || 0, bankRoll - clamp(this.latRate * 0.012, -0.09, 0.09), 6, dt);

    this.placeCar(dt);
    spinWheels(this.car, this.speed * dt);
    steerWheels(this.car, -this.steerIn * 0.42 * (1 - clamp(this.speed / 90, 0, 0.5)));
    this.car.setBrake(brake > 0 || this.speed < 1.5);
    this.car.update?.(this.time, this.speed);

    // ---- drift scoring + nitro charge
    if (drifting && Math.abs(this.latRate) > 2.2 && this.speed > 16) {
      this.driftTime += dt;
      this.driftCombo = clamp(1 + this.driftTime * 0.55, 1, 6);
      const gain = Math.abs(this.latRate) * this.speed * 0.16 * this.driftCombo * dt;
      this.driftScore += gain;
      this.nitro = Math.min(1, this.nitro + dt * 0.16 * clamp(Math.abs(this.latRate) / 7, 0.3, 1));
      this.comboShow = 1.2;
      const f = tr.frame(this.s);
      for (const sd of [-1, 1]) {
        const wx = this.yawPos.x - f.tan.x * 1.4 + f.right.x * sd * 0.85;
        const wz = this.yawPos.z - f.tan.z * 1.4 + f.right.z * sd * 0.85;
        this.fx.smokeAt(wx, this.y + 0.25, wz, clamp(Math.abs(this.latRate) / 8, 0.3, 1));
        this.skid.set(wx, wz, f.yaw - this.theta + this.slip, 1);
      }
    } else {
      this.driftTime = 0;
      this.driftCombo = 0;
    }
    this.comboShow = Math.max(0, this.comboShow - dt);

    // ---- nitro flames
    for (const f of this.flames) {
      f.set(this.boosting, 0.7 + this.nitro * 0.6);
      f.update(dt);
    }

    // ---- pads, coins, traffic
    this.checkPads();
    this.updateCoins(dt);

    // ---- camera
    this.updateCamera(dt);

    // ---- fx intensity
    this.app.fxIntensity =
      clamp((this.speed - 20) / 50, 0, 1) * 0.7 + (this.boosting ? 0.5 : 0) + (drifting ? 0.12 : 0);

    // ---- sun follows
    this.sun.position.set(this.yawPos.x + this.cfg.world.sun.pos[0] * 0.5, this.y + 40, this.yawPos.z + this.cfg.world.sun.pos[2] * 0.5);
    this.sun.target.position.set(this.yawPos.x, this.y, this.yawPos.z);
    this.sun.target.updateMatrixWorld();
    this.heroLight.position.set(this.yawPos.x, this.y + 5.2, this.yawPos.z);
    this.heroLight.intensity = this.boosting ? 9 : 6;
    if (this.hero) {
      this.hero.position.set(this.yawPos.x - Math.sin(this.track.frame(this.s).yaw) * 2.5, this.y + 8.5, this.yawPos.z - Math.cos(this.track.frame(this.s).yaw) * 2.5);
      this.hero.target.position.set(this.yawPos.x, this.y + 0.4, this.yawPos.z);
      this.hero.target.updateMatrixWorld();
    }

    // ---- audio
    const gearSpan = this.stats.maxSpeed / 6;
    const gear = clamp(Math.floor(this.speed / gearSpan) + 1, 1, 6);
    const rpm = clamp(0.18 + ((this.speed % gearSpan) / gearSpan) * 0.82, 0, 1);
    this.gear = gear;
    this.sound.update(clamp(this.speed / this.stats.maxSpeed, 0, 1), throttle, this.speed / 60, drifting ? clamp(Math.abs(this.latRate) / 9, 0, 1) : 0, this.boosting ? 1 : 0);

    // ---- cockpit
    if (this.viewMode === 'cockpit') {
      this.cockpit.update(dt, { speed: this.speed * 3.6, rpm, steer: this.steerIn, nitro: this.nitro, boosting: this.boosting });
    }

    // ---- hud
    const kmh = this.speed * 3.6;
    this.ui.setSpeed(kmh, this.stats.maxSpeed * 3.6 * 1.18);
    this.ui.setGear(gear, rpm);
    this.ui.setNitro(this.viewMode === 'cockpit' ? this.nitro : this.nitro);
    this.ui.setDrift(this.comboShow > 0 ? this.driftScore : null, this.driftCombo);
    this.ui.setCoins(Math.floor(this.coinScore / 50));
    this.ui.updateMinimap(this.track, this.s, this.lat);

    this.hudObjectives();
    this.modeTick(dt);
    this.sky.material.uniforms.uTime.value = this.time;
    this.fx.update(dt);

    if (this.cfg.rules === 'survive' && this.health !== undefined) {
      this.ui.setHealth(this.health / 100);
    }
  }

  hudObjectives() {
    const L = this.L;
    if (this.cfg.rules === 'laps') {
      this.ui.setObjective(`랩 ${clamp(this.lap + 1, 1, this.laps)}/${this.laps}`, `${Math.round((this.s / L) * 100)}%`);
    } else if (this.cfg.rules === 'survive') {
      this.ui.setObjective('생존', `${this.time.toFixed(1)}초`);
    } else {
      this.ui.setObjective('전진', `${Math.round((this.s / L) * 100)}%`);
    }
  }

  modeTick(dt) {}

  onLap() {
    this.lap += 1;
    if (this.cfg.rules === 'laps') {
      if (this.lap >= this.laps) {
        this.finishRun(true);
      } else {
        const lapTime = this.time - this.lastLapT;
        this.lastLapT = this.time;
        this.ui.toast(`LAP ${this.lap + 1} · ${lapTime.toFixed(1)}s`, true, 1100);
        this.sound.blip(660, 0.3, 'sine', 0.08);
        this.nitro = Math.min(1, this.nitro + 0.2);
      }
    }
  }

  land() {
    const impact = clamp(Math.abs(this.vy), 0, 22);
    this.air = false;
    this.vy = 0;
    this.shake.add(clamp(impact / 26, 0.1, 0.7));
    this.sound.thud(clamp(impact / 16, 0.2, 1));
    this.fx.dustBurst(this.yawPos.x, this.y + 0.2, this.yawPos.z, 8 + Math.round(impact), this.cfg.dustColor ?? 0xa8835c);
    if (this.airTime > 0.7) {
      const bonus = Math.round(this.airTime * 260);
      this.tricks += bonus;
      this.ui.toast(`점프! +${bonus}`, true, 900);
      this.fx.sparkBurst(this.yawPos.x, this.y + 0.5, this.yawPos.z, 16, 0xffd166);
      this.sound.blip(880, 0.2, 'triangle', 0.08);
    }
    this.airTime = 0;
  }

  checkPads() {
    for (const p of this.track.pads) {
      const key = p.s;
      const cool = this.padCool.get(key) || 0;
      if (cool > this.time) continue;
      const d = this.track.delta(p.s, this.s);
      if (d > -p.len / 2 && d < p.len / 2 && Math.abs(this.lat - p.lat) < p.w / 2 + 0.6) {
        this.padCool.set(key, this.time + 1.2);
        this.speed = Math.min(this.stats.maxSpeed * 1.42, this.speed + 9);
        this.nitro = Math.min(1, this.nitro + 0.3);
        this.ui.flash('#49d8ff', 90);
        this.fx.sparkBurst(this.yawPos.x, this.y + 0.4, this.yawPos.z, 18, 0x6fe3ff);
        this.sound.boost();
        this.ui.toast('부스트!', true, 650);
      }
    }
  }

  updateCoins(dt) {
    const o = this.coinTemp;
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      let visible = !c.taken;
      if (visible) {
        const d = this.track.delta(c.s, this.s);
        if (Math.abs(d) < 2.6 && Math.abs(c.lat - this.lat) < 2.2) {
          c.taken = true;
          visible = false;
          this.coinScore += 50;
          this.nitro = Math.min(1, this.nitro + 0.06);
          this.fx.coinSparkle(this.yawPos.x, this.y + 0.8, this.yawPos.z);
          this.sound.coin();
        }
      }
      const p = visible ? this.track.point(c.s, c.lat) : null;
      if (visible) {
        o.position.set(p.x, p.y + 1.0 + Math.sin(this.time * 2.6 + i) * 0.12, p.z);
        o.rotation.set(0, this.time * 3 + i, 0);
        o.scale.setScalar(0.62);
      } else {
        o.position.set(0, -300, 0);
        o.scale.setScalar(0.001);
      }
      o.updateMatrix();
      this.coinMesh.setMatrixAt(i, o.matrix);
    }
    this.coinMesh.instanceMatrix.needsUpdate = true;
  }

  updateCamera(dt) {
    const f = this.track.frame(this.s);
    const sp = clamp(this.speed / this.stats.maxSpeed, 0, 1.3);
    // the camera rides the car's real heading, so a slide reads as a slide
    const carYaw = f.yaw - this.theta;

    if (this.viewMode === 'cockpit') {
      const eye = this.seatHeight();
      const tx = this.yawPos.x - Math.sin(carYaw) * 0.15;
      const tz = this.yawPos.z - Math.cos(carYaw) * 0.15;
      const ty = this.y + eye;
      this.camera.position.x = damp(this.camera.position.x, tx, 22, dt);
      this.camera.position.y = damp(this.camera.position.y, ty, 16, dt);
      this.camera.position.z = damp(this.camera.position.z, tz, 22, dt);
      const lookYaw = carYaw + this.slip * 0.85;
      this.camLook.set(
        this.yawPos.x + Math.sin(lookYaw) * 18,
        this.y + eye - 1.35,
        this.yawPos.z + Math.cos(lookYaw) * 18
      );
      this.camera.lookAt(this.camLook);
      this.camera.rotateZ(-Math.tan(f.bank) * 0.55 + clamp(this.latRate * 0.006, -0.05, 0.05));
      const fovTarget = this.baseFov + 4 + sp * 8 + (this.boosting ? 6 : 0);
      this.camera.fov = damp(this.camera.fov, fovTarget, 3.4, dt);
      this.camera.updateProjectionMatrix();
      this.cockpit.setFov(this.camera.fov, this.camera.aspect);
      return;
    }

    const back = (this.portrait ? 8.9 : 7.4) + sp * 1.5;
    const height = (this.portrait ? 3.35 : 2.85) + sp * 0.3;
    // the chase camera trails the body a touch, so slides swing the car on screen
    const yaw = carYaw + this.slip * 0.55;
    const dirX = Math.sin(yaw);
    const dirZ = Math.cos(yaw);
    const tx = this.yawPos.x - dirX * back + f.right.x * this.latRate * 0.02;
    const tz = this.yawPos.z - dirZ * back + f.right.z * this.latRate * 0.02;
    let ty = this.y + height;
    // never let the chase camera poke through a tunnel roof
    const tun = this.track.tunnelAt(this.s, 12);
    if (tun) {
      const crown = Math.max(11, tun.height ?? 11);
      ty = Math.min(ty, this.track.groundY(this.s, 0) + crown - 2.2);
    }
    this.camera.position.x = damp(this.camera.position.x, tx, 5.5, dt);
    this.camera.position.y = damp(this.camera.position.y, ty, 4.2, dt);
    this.camera.position.z = damp(this.camera.position.z, tz, 5.5, dt);
    this.camLook.set(this.yawPos.x + dirX * 9, this.y + 1.25, this.yawPos.z + dirZ * 9);
    this.camera.lookAt(this.camLook);
    const fovTarget = this.baseFov + sp * 7 + (this.boosting ? 7 : 0);
    this.camera.fov = damp(this.camera.fov, fovTarget, 3.4, dt);
    this.camera.updateProjectionMatrix();
    this.cockpit.setFov(this.camera.fov, this.camera.aspect);
  }

  /* -------------------------------------------------------------- finish */

  finishRun(clear) {
    if (this.finishedRun) return;
    this.finishedRun = true;
    const bonus = this.tricks;
    const score = Math.round(this.s + this.coinScore + this.driftScore + bonus);
    const stars = clear ? (this.time < this.cfg.parTime ? 3 : this.time < this.cfg.parTime * 1.35 ? 2 : 1) : 0;
    this.finish({
      kicker: clear ? 'FINISH' : 'CRASH',
      title: clear ? this.cfg.clearTitle || '주행 완료' : this.cfg.failTitle || '주행 종료',
      score,
      stars,
      stats: this.statsList(),
    });
  }

  statsList() {
    return [
      ['최고 속도', `${Math.round(this.topSpeed)} km/h`],
      ['드리프트', Math.round(this.driftScore).toLocaleString()],
      ['코인', Math.floor(this.coinScore / 50)],
      ['기록', `${this.time.toFixed(1)}초`],
    ];
  }

  summary() {
    return this.statsList();
  }

  recordExtra() {
    return { topSpeed: Math.round(this.topSpeed), distance: Math.round(this.s) };
  }

  dispose() {
    document.body.classList.remove('cockpit-view');
    this.camera.remove(this.cockpit.group);
    super.dispose();
  }

  disposeScene() {}
}
