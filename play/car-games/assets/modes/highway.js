import * as THREE from '../../libs/three.module.min.js';
import { BaseMode } from './base.js';
import { buildSky, makeEnvMap, addSun, followSun, addFog } from '../core/engine.js';
import { carMaterials, buildSportCar, buildTrafficCar, spinWheels, steerWheels } from '../core/cars.js';
import { makeStreetKit, buildHighwayChunk, makeSkyline, coinGeometry, coinMaterial, makeNitroPickup } from '../core/env.js';
import { WheelFX, NitroFlame } from '../core/fx.js';
import { clamp, rand, pick, damp } from '../core/util.js';

const LANES = [-5.7, -1.9, 1.9, 5.7];
const MAX_SPEED = 74;
const NITRO_SPEED = 96;

export class HighwayMode extends BaseMode {
  constructor(app) {
    super(app);
    this.name = 'highway';
    this.build();
  }

  build() {
    const app = this.app;
    const scene = this.scene;

    this.sky = buildSky({
      top: '#1b3260',
      mid: '#a9c4e8',
      bottom: '#ffd3a0',
      sunColor: '#ffd9a0',
      sunDir: [-0.18, 0.075, 1.0],
      sunSize: 1.1,
      clouds: 1.0,
      stars: 0,
      haze: 1.2,
    });
    scene.add(this.sky);
    addFog(scene, 0xe6c69e, 130, 430);
    this.env = makeEnvMap(app.renderer, this.sky);
    scene.environment = this.env;

    const lights = addSun(scene, {
      color: 0xffe6c4,
      intensity: 2.7,
      pos: [-22, 22, 58],
      shadow: 48,
      map: app.aspect && app.aspect < 0.9 ? 1024 : 2048,
      ambient: 0.6,
      sky: 0x9fc4ff,
      ground: 0x6a4a2c,
    });
    this.sun = lights.sun;
    this.sun.shadow.camera.far = 220;

    scene.add(makeSkyline(400, 0x4a4f63, 30, 55).translateY(0));
    const far = makeSkyline(340, 0x5b5f73, 22, 34);
    scene.add(far);

    // road
    const kit = makeStreetKit(this.env, { night: false });
    kit.road.map.repeat.set(1, 3);
    this.kit = kit;
    this.chunks = [];
    for (let i = 0; i < 7; i++) {
      const c = buildHighwayChunk(kit, { len: 60, night: false, buildings: true });
      c.position.z = i * 60 - 60;
      scene.add(c);
      this.chunks.push(c);
    }

    // player
    this.mats = carMaterials(this.env);
    this.car = buildSportCar(this.mats, app.paintColor);
    this.carGroup = this.car.group;
    scene.add(this.carGroup);

    this.flameL = new NitroFlame(this.mats, { scale: 0.85 });
    this.flameR = new NitroFlame(this.mats, { scale: 0.85 });
    this.flameL.group.position.set(0.3, 0.34, -2.26);
    this.flameR.group.position.set(-0.3, 0.34, -2.26);
    this.flameR.group.scale.x = -1;
    this.carGroup.add(this.flameL.group, this.flameR.group);

    // fx
    this.fx = new WheelFX(scene, 360);
    this.particleFields = [this.fx.smoke, this.fx.sparks, this.fx.sparkle];

    // traffic
    this.traffic = [];
    const kinds = ['sedan', 'suv', 'hatch', 'van', 'truck'];
    const colors = [0xcfd6e2, 0x2f3a4a, 0x8e2a2a, 0x254a7a, 0xd8dde4, 0x3a3f47, 0x7a6a4a, 0xa03a3a, 0x2a5a44];
    for (let i = 0; i < 11; i++) {
      const kind = pick(kinds);
      const t = buildTrafficCar(this.mats, kind, pick(colors));
      t.kind = kind;
      t.speed = rand(17, 29);
      t.lane = i % 4;
      t.x = LANES[t.lane];
      t.z = 90 + i * 34;
      t.passed = false;
      t.mesh = t.group;
      t.group.position.set(t.x, 0, t.z);
      t.group.rotation.y = 0;
      scene.add(t.group);
      this.traffic.push(t);
    }

    // coins (instanced)
    this.coinCount = 72;
    this.coinMesh = new THREE.InstancedMesh(coinGeometry(), coinMaterial(), this.coinCount);
    this.coinMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coinMesh.frustumCulled = false;
    this.coinMesh.castShadow = false;
    scene.add(this.coinMesh);
    this.coins = [];
    for (let i = 0; i < this.coinCount; i++) this.coins.push({ x: 0, z: -50, taken: true, bob: rand(0, 6) });
    this.coinT = 0;
    this.coinTemp = new THREE.Object3D();

    // nitro pickups
    this.nitros = [];
    for (let i = 0; i < 3; i++) {
      const n = makeNitroPickup();
      n.position.set(LANES[i % 4], 0.9, 160 + i * 120);
      scene.add(n);
      this.nitros.push(n);
    }

    // state
    this.x = -1.9;
    this.vx = 0;
    this.speed = 26;
    this.nitro = 0.55;
    this.boosting = false;
    this.distance = 0;
    this.coinScore = 0;
    this.nearMiss = 0;
    this.damage = 0;
    this.invuln = 0;
    this.camPos = new THREE.Vector3(-1.9, 3.4, -9.4);
    this.camLook = new THREE.Vector3(0, 1.2, 12);
    this.frameK = 0;
    this.setPaint(this.app.paintColor);

    this.onResize = (w, h) => {
      this.portrait = h > w * 1.05;
      this.baseFov = this.portrait ? 70 : 58;
      this.camera.fov = this.baseFov;
      this.camera.updateProjectionMatrix();
    };
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  setPaint(color) {
    this.car.mats.paint.color.setHex(color);
  }

  onBegin() {
    this.ui.setObjective('거리', '0 m');
    this.ui.setCoins(0);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.carGroup.position.set(this.x, 0, 0);
    this.sound.startEngine();
  }

  onRun() {
    this.ui.toast('출발!', true, 900);
    this.sound.boost();
  }

  summary() {
    return [
      ['거리', `${Math.round(this.distance).toLocaleString()} m`],
      ['코인', this.coins.filter((c) => c.taken && c.z > -20).length * 0 + Math.round(this.coinScore / 60)],
      ['최고 속도', `${Math.round(this.topSpeed || 0)} km/h`],
      ['충돌', `${this.damage} / 3`],
    ];
  }

  respawnTraffic(t) {
    t.z = this.maxTrafficZ() + rand(40, 110);
    t.lane = Math.floor(rand(0, 4));
    t.x = LANES[t.lane];
    t.speed = rand(16, 30);
    t.passed = false;
    t.targetLane = t.lane;
    t.laneT = rand(1, 4);
    t.kind = t.kind;
  }
  maxTrafficZ() {
    let m = 0;
    for (const t of this.traffic) m = Math.max(m, t.z);
    return m;
  }

  spawnCoins(zBase) {
    const lane = Math.floor(rand(0, 4));
    const count = Math.floor(rand(4, 8));
    const z0 = zBase;
    let n = 0;
    for (const c of this.coins) {
      if (n >= count) break;
      if (!c.taken && c.z > -30) continue;
      if (c.taken && c.z > -30) continue;
      c.x = LANES[lane];
      c.z = z0 + n * 4.2;
      c.taken = false;
      n++;
    }
  }

  updateCoins(dt) {
    const speed = this.speed;
    this.coinT += dt;
    let needSpawn = true;
    let front = -40;
    for (const c of this.coins) {
      if (c.taken) continue;
      front = Math.max(front, c.z);
    }
    // recycle coins that passed
    for (const c of this.coins) {
      if (c.taken) continue;
      c.z -= speed * dt;
      if (c.z < -22) {
        c.taken = true;
      }
      const d = Math.hypot(c.x - this.x, c.z);
      if (d < 2.5) {
        c.taken = true;
        this.coinScore += 60;
        this.fx.coinSparkle(c.x, 0.9, c.z);
        this.sound.coin();
        this.ui.setCoins(this.coinScore / 60);
      }
    }
    // spawn a new line when the road ahead gets empty
    if (front < 210) {
      const lane = Math.floor(rand(0, 4));
      let idx = 0;
      for (let i = 0; i < 6; i++) {
        const c = this.coins.find((k) => k.taken);
        if (!c) break;
        c.taken = false;
        c.x = LANES[lane];
        c.z = Math.max(front, 120) + 26 + i * 4.4;
        c.bob = rand(0, 6);
      }
    }
    // write instance matrices
    const o = this.coinTemp;
    for (let i = 0; i < this.coinCount; i++) {
      const c = this.coins[i];
      const visible = !c.taken;
      o.position.set(c.x, visible ? 1.05 + Math.sin(this.coinT * 2.4 + c.bob) * 0.12 : -100, c.z);
      o.rotation.set(0, this.coinT * 3.4 + c.bob, 0);
      o.scale.setScalar(visible ? 1 : 0.001);
      o.updateMatrix();
      this.coinMesh.setMatrixAt(i, o.matrix);
    }
    this.coinMesh.instanceMatrix.needsUpdate = true;

    // nitro pickups
    for (const n of this.nitros) {
      n.position.z -= speed * dt;
      n.rotation.y += dt * 2;
      if (n.position.z < -20) {
        n.position.z = 260 + rand(0, 200);
        n.position.x = LANES[Math.floor(rand(0, 4))];
      }
      const d = Math.hypot(n.position.x - this.x, n.position.z);
      if (d < 3) {
        this.nitro = Math.min(1, this.nitro + 0.45);
        this.fx.coinSparkle(n.position.x, 1, n.position.z);
        this.sound.coin();
        this.ui.toast('니트로 +45%', false, 700);
        n.position.z = 300 + rand(0, 160);
        n.position.x = LANES[Math.floor(rand(0, 4))];
      }
    }
  }

  tick(dt) {
    const st = this.app.input.state;
    const steer = st.steer;
    const dir = -steer;

    this.boosting = st.boost && this.nitro > 0.01 && this.speed > 3;
    const maxSpeed = this.boosting ? NITRO_SPEED : MAX_SPEED;

    if (st.throttle || this.state === 'run') {
      // gentle auto-throttle so the run keeps flowing; brake overrides
      const th = st.throttle ? 1 : 0.42;
      this.speed += (this.boosting ? 40 : 22) * th * Math.max(0.05, 1 - this.speed / (maxSpeed + 8)) * dt;
    }
    if (st.brake) this.speed -= 30 * dt;
    this.speed -= this.speed * 0.035 * dt;
    if (this.speed > maxSpeed) this.speed -= 16 * dt;
    this.speed = clamp(this.speed, 0, NITRO_SPEED + 2);
    this.topSpeed = Math.max(this.topSpeed || 0, this.speed * 3.6);

    if (this.boosting) {
      this.nitro = Math.max(0, this.nitro - dt * 0.36);
      if (this.nitro <= 0) this.sound.blip(220, 0.2, 'sine', 0.08);
    } else {
      this.nitro = Math.min(1, this.nitro + dt * 0.026);
    }

    // lateral
    const targetVx = dir * (5.4 + 2.6 * Math.min(1, this.speed / 55));
    this.vx = damp(this.vx, targetVx, steer ? 7.2 : 5.4, dt);
    this.x += this.vx * dt;
    if (this.x > 7.1) {
      this.x = 7.1;
      this.vx = Math.min(0, this.vx) * 0.4;
    }
    if (this.x < -7.1) {
      this.x = -7.1;
      this.vx = Math.max(0, this.vx) * 0.4;
    }

    this.distance += this.speed * dt;

    // car transform
    const car = this.carGroup;
    car.position.x = damp(car.position.x, this.x, 24, dt);
    car.position.z = 0;
    car.position.y = Math.sin(this.time * 16) * 0.006 * (this.speed / 60) + 0.005;
    const roll = clamp(-this.vx * 0.017, -0.09, 0.09);
    car.rotation.z = damp(car.rotation.z, roll, 8, dt);
    car.rotation.y = damp(car.rotation.y, clamp(-this.vx * 0.016, -0.14, 0.14), 8, dt);
    car.rotation.x = damp(car.rotation.x, this.boosting ? -0.018 : 0, 4, dt);
    spinWheels(this.car, this.speed * dt, dt);
    steerWheels(this.car, -steer * 0.32);
    this.car.setBrake(st.brake > 0 || this.speed < 2);

    // flames
    const flameOn = this.boosting;
    this.flameL.set(flameOn, 0.6 + this.nitro * 0.7);
    this.flameR.set(flameOn, 0.6 + this.nitro * 0.7);
    this.flameL.update(dt);
    this.flameR.update(dt);

    // speed camera
    const portrait = this.portrait;
    const back = portrait ? 11.6 : 9.0;
    const height = portrait ? 4.35 : 3.25;
    const sp = this.speed / MAX_SPEED;
    const targetCamX = this.x * 0.62 + this.vx * 0.12;
    this.camPos.set(targetCamX, height + sp * 0.15, -back + sp * 0.5);
    this.camera.position.x = damp(this.camera.position.x, this.camPos.x, 6, dt);
    this.camera.position.y = damp(this.camera.position.y, this.camPos.y, 4, dt);
    this.camera.position.z = damp(this.camera.position.z, this.camPos.z, 6, dt);
    this.camera.lookAt(this.x * 0.75, 1.15, 15 + sp * 4);
    const wantFov = this.baseFov + sp * 6 + (this.boosting ? 7 : 0);
    this.camera.fov = damp(this.camera.fov, wantFov, 3, dt);
    this.camera.updateProjectionMatrix();

    // scenery scroll
    for (const c of this.chunks) {
      c.position.z -= this.speed * dt;
      if (c.position.z < -90) c.position.z += 420;
    }
    this.sun.position.set(this.x - 28, 24, 58);
    this.sun.target.position.set(this.x, 0, 0);
    this.sun.target.updateMatrixWorld();

    // traffic
    this.invuln = Math.max(0, this.invuln - dt);
    for (const t of this.traffic) {
      t.z -= (this.speed - t.speed) * dt;
      t.laneT -= dt;
      if (t.laneT < 0 && t.z > 20) {
        t.laneT = rand(2.5, 7);
        const nl = clamp(t.lane + pick([-1, 1]), 0, 3);
        t.lane = nl;
        t.x = LANES[nl];
      }
      t.group.position.x = damp(t.group.position.x, t.x, 3.2, dt);
      t.group.position.z = t.z;
      spinWheels(t, t.speed * dt, dt);
      const dz = Math.abs(t.z);
      const dx = Math.abs(t.group.position.x - this.x);
      if (!t.passed && t.z < -4 && dx < 3.6) {
        t.passed = true;
        this.nearMiss += 1;
      }
      if (dz < 3.9 && dx < 1.95 && this.invuln <= 0) {
        this.crash(t);
      }
      if (t.z < -45) {
        this.respawnTraffic(t);
      }
    }

    // coins + pickups
    this.updateCoins(dt);

    // smoke on hard steering
    if (Math.abs(this.vx) > 3.4 && this.speed > 30 && Math.random() < 0.5) {
      const side = this.vx > 0 ? -1 : 1;
      this.fx.smokeAt(this.x + side * 0.9, 0.3, -1.4, 0.4);
    }

    // hud
    const score = Math.round(this.distance + this.coinScore + this.nearMiss * 30);
    this.score = score;
    this.ui.setObjective('거리', `${Math.round(this.distance).toLocaleString()} m`);
    this.ui.setSpeed(this.speed * 3.6, 350);
    this.ui.setNitro(this.nitro);
    this.ui.setCoins(this.coinScore / 60);

    this.app.fxIntensity = clamp((this.speed - 32) / 55, 0, 1) * 0.8 + (this.boosting ? 0.45 : 0);

    // engine audio
    this.sound.update(clamp(this.speed / NITRO_SPEED, 0, 1), st.throttle || 0.4, this.speed / NITRO_SPEED, clamp(Math.abs(this.vx) / 8, 0, 1) * 0.5, this.boosting ? 1 : 0);

    // sky time
    this.sky.material.uniforms.uTime.value = this.time;
  }

  crash(t) {
    this.damage += 1;
    this.invuln = 1.4;
    this.speed *= 0.42;
    this.vx += (this.x > t.group.position.x ? 1 : -1) * 7;
    this.shake.add(0.75);
    this.fx.sparkBurst(this.x, 0.7, 1.6, 26, 0xffb35c);
    this.fx.dustBurst(this.x, 0.6, 1.4, 10, 0x8a8f96);
    this.sound.crash(1);
    this.ui.hit();
    this.ui.flash('#ff6a6a', 130);
    t.speed *= 0.6;
    if (this.damage >= 3) {
      this.endRun(false);
    } else {
      this.ui.toast(`충돌! ${this.damage} / 3`, false, 950);
    }
  }

  endRun(success) {
    const score = Math.round(this.distance + this.coinScore + this.nearMiss * 30);
    const stars = this.distance >= 4200 ? 3 : this.distance >= 2400 ? 2 : this.distance >= 1000 ? 1 : 0;
    this.finish({
      kicker: success ? 'FINISH' : 'CRASH',
      title: success ? '주행 완료' : '충돌 3회 · 주행 종료',
      score,
      stars,
      stats: [
        ['주행 거리', `${Math.round(this.distance).toLocaleString()} m`],
        ['최고 속도', `${Math.round(this.topSpeed || 0)} km/h`],
        ['코인', Math.round(this.coinScore / 60)],
        ['니어미스', this.nearMiss],
      ],
      next: false,
    });
  }

  onPausedTick(dt) {
    this.flameL.update(dt);
    this.flameR.update(dt);
  }

  recordExtra() {
    return { distance: Math.round(this.distance), topSpeed: Math.round(this.topSpeed || 0) };
  }

  disposeScene() {
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
  }
}
