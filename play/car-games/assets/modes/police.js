import * as THREE from '../../libs/three.module.min.js';
import { BaseMode } from './base.js';
import { buildSky, makeEnvMap, addSun, addFog } from '../core/engine.js';
import { carMaterials, buildSportCar, buildPoliceCar, spinWheels, steerWheels } from '../core/cars.js';
import { makeStreetKit, buildCity, coinGeometry, coinMaterial, makeSkidTrail } from '../core/env.js';
import { WheelFX, NitroFlame } from '../core/fx.js';
import { clamp, rand, damp, angleDiff, addGlow } from '../core/util.js';

const BOUND = 88;

export class PoliceMode extends BaseMode {
  constructor(app) {
    super(app);
    this.name = 'police';
    this.build();
  }

  build() {
    const app = this.app;
    const scene = this.scene;

    this.sky = buildSky({
      top: '#040814',
      mid: '#101c34',
      bottom: '#26324e',
      sunColor: '#7fa8ff',
      sunDir: [0.4, 0.55, -0.7],
      sunSize: 0.5,
      clouds: 0.35,
      stars: 1.0,
      haze: 0.5,
    });
    scene.add(this.sky);
    addFog(scene, 0x0a1020, 34, 210);
    this.env = makeEnvMap(app.renderer, this.sky);
    scene.environment = this.env;

    const lights = addSun(scene, {
      color: 0xa8c8ff,
      intensity: 1.7,
      pos: [-40, 60, -30],
      shadow: 55,
      map: app.aspect && app.aspect < 0.9 ? 1024 : 2048,
      ambient: 0.95,
      sky: 0x5b7bb5,
      ground: 0x0a0f18,
    });
    this.sun = lights.sun;
    this.sun.shadow.camera.far = 180;
    // warm city bounce
    const warm = new THREE.DirectionalLight(0xffb066, 0.8);
    warm.position.set(30, 12, 30);
    scene.add(warm);

    const kit = makeStreetKit(this.env, { night: true });
    this.kit = kit;
    const city = buildCity(kit, { size: 200 });
    scene.add(city.group);
    this.colliders = city.colliders;
    this.city = city;

    // extra neon glow blobs around the plaza
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      const col = [0x24e0ff, 0xff2f8f, 0xffc24a, 0x7a5bff][i % 4];
      addGlow(scene, col, rand(5, 10), Math.cos(a) * 70, rand(3, 16), Math.sin(a) * 70, 0.18);
    }

    // hero light keeps the player readable at night
    this.hero = new THREE.SpotLight(0xdce8ff, 38, 22, 0.55, 0.85, 1.3);
    this.hero.position.set(0, 9, 0);
    scene.add(this.hero, this.hero.target);

    // player
    this.mats = carMaterials(this.env);
    this.car = buildSportCar(this.mats, app.paintColor);
    scene.add(this.car.group);
    this.car.pool.visible = true;
    this.car.pool.material.opacity = 0.16;
    this.flameL = new NitroFlame(this.mats, { scale: 0.8 });
    this.flameR = new NitroFlame(this.mats, { scale: 0.8 });
    this.flameL.group.position.set(0.28, 0.34, -2.26);
    this.flameR.group.position.set(-0.28, 0.34, -2.26);
    this.flameR.group.scale.x = -1;
    this.car.group.add(this.flameL.group, this.flameR.group);

    // cops
    this.cops = [];
    for (let i = 0; i < 5; i++) {
      const c = buildPoliceCar(this.mats);
      c.group.visible = false;
      c.speed = 0;
      c.yaw = 0;
      c.target = new THREE.Vector3();
      c.spawnT = 0;
      scene.add(c.group);
      this.cops.push(c);
    }

    // coins
    this.coinCount = 30;
    this.coinMesh = new THREE.InstancedMesh(coinGeometry(), coinMaterial(), this.coinCount);
    this.coinMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coinMesh.frustumCulled = false;
    scene.add(this.coinMesh);
    this.coins = [];
    for (let i = 0; i < this.coinCount; i++) this.coins.push(this.randomCoin());
    this.coinTemp = new THREE.Object3D();

    // skid marks
    this.skid = makeSkidTrail(1400);
    scene.add(this.skid.mesh);

    // fx
    this.fx = new WheelFX(scene, 420);
    this.particleFields = [this.fx.smoke, this.fx.sparks, this.fx.sparkle];

    // state
    this.pos = new THREE.Vector3(0, 0, 55);
    this.yaw = Math.PI;
    this.vx = 0;
    this.vz = 0;
    this.health = 100;
    this.coinScore = 0;
    this.driftScore = 0;
    this.driftCombo = 1;
    this.driftTime = 0;
    this.hurtT = 0;
    this.hitCool = 0;
    this.copTimer = 1.2;
    this.camera.position.set(0, 4, 64);
    this.camera.lookAt(0, 1, 48);
    this.topSpeed = 0;

    this.onResize = (w, h) => {
      this.portrait = h > w * 1.05;
      this.baseFov = this.portrait ? 70 : 60;
      this.camera.fov = this.baseFov;
      this.camera.updateProjectionMatrix();
    };
  }

  randomCoin() {
    const a = rand(0, Math.PI * 2);
    const r = rand(12, BOUND - 12);
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, bob: rand(0, 6) };
  }

  setPaint(color) {
    this.car.mats.paint.color.setHex(color);
  }

  onBegin() {
    this.ui.setObjective('생존', '0.0초');
    this.ui.setCoins(0);
    this.ui.setMeter('HEALTH', 1, 'linear-gradient(90deg,#ff4d6a,#ff9a5c)');
    this.sound.startEngine();
    this.sound.siren(true);
    this.showDriftButton(true);
  }

  onRun() {
    this.ui.toast('도주 시작!', true, 900);
    this.sound.boost();
  }

  summary() {
    return [
      ['생존 시간', `${this.survive.toFixed(1)}초`],
      ['드리프트', Math.round(this.driftScore).toLocaleString()],
      ['코인', Math.round(this.coinScore / 40)],
      ['체력', `${Math.max(0, Math.round(this.health))}%`],
    ];
  }

  spawnCop(c) {
    const a = rand(0, Math.PI * 2);
    const r = 70;
    const x = clamp(Math.cos(a) * r, -BOUND + 5, BOUND - 5);
    const z = clamp(Math.sin(a) * r, -BOUND + 5, BOUND - 5);
    c.group.position.set(x, 0, z);
    c.yaw = Math.atan2(this.pos.x - x, this.pos.z - z);
    c.group.rotation.y = c.yaw;
    c.speed = 18;
    c.group.visible = true;
    c.spawnT = 0;
    this.fx.dustBurst(x, 0.3, z, 8, 0x8899bb);
  }

  collideWalls(x, z, r = 1.3) {
    let hit = false;
    for (const c of this.colliders) {
      if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) {
        hit = true;
        break;
      }
    }
    if (x < -BOUND || x > BOUND || z < -BOUND || z > BOUND) hit = true;
    return hit;
  }

  tick(dt) {
    const st = this.app.input.state;
    this.survive = this.time;

    // ---------------- player physics
    const f = { x: Math.sin(this.yaw), z: Math.cos(this.yaw) };
    const r = { x: Math.cos(this.yaw), z: -Math.sin(this.yaw) };
    let vf = this.vx * f.x + this.vz * f.z;
    let vl = this.vx * r.x + this.vz * r.z;

    const throttle = st.throttle ? 1 : 0.55;
    const maxSpeed = 47;
    this.drifting = (st.drift || Math.abs(vl) > 4.2) && vf > 6;
    const accel = 21 * (1 - vf / (maxSpeed + 6));
    vf += accel * throttle * dt;
    if (st.brake) vf -= 26 * dt;
    if (this.drifting) vf -= 5.5 * dt;
    vf -= vf * 0.16 * dt;
    vf = clamp(vf, 0, maxSpeed);

    const grip = this.drifting ? 1.15 : 8.5;
    vl *= Math.exp(-grip * dt);

    const turn = -st.steer;
    const yawRate = (1.15 + Math.min(1.05, Math.abs(vf) * 0.028)) * (this.drifting ? 1.35 : 1);
    this.yaw += turn * yawRate * dt * (vf > 1.2 ? 1 : 0.15);
    // opposite lock: drifting keeps momentum pointing outward
    if (this.drifting) vl += turn * -6.5 * dt;

    this.vx = f.x * vf + r.x * vl;
    this.vz = f.z * vf + r.z * vl;

    const nx = this.pos.x + this.vx * dt;
    const nz = this.pos.z + this.vz * dt;
    if (this.collideWalls(nx, nz, 1.5)) {
      // slide along the wall
      if (!this.collideWalls(nx, this.pos.z, 1.5)) {
        this.pos.x = nx;
        this.vz *= -0.15;
      } else if (!this.collideWalls(this.pos.x, nz, 1.5)) {
        this.pos.z = nz;
        this.vx *= -0.15;
      } else {
        this.vx *= -0.2;
        this.vz *= -0.2;
      }
      if (this.hitCool <= 0 && vf > 12) {
        this.hurt(6, '벽 충돌');
      }
      this.pos.x = clamp(this.pos.x, -BOUND, BOUND);
      this.pos.z = clamp(this.pos.z, -BOUND, BOUND);
      this.vx *= 0.75;
      this.vz *= 0.75;
    } else {
      this.pos.x = nx;
      this.pos.z = nz;
    }

    // car visuals
    const car = this.car.group;
    car.position.set(this.pos.x, 0.02, this.pos.z);
    car.rotation.y = this.yaw;
    const roll = clamp(-vl * 0.014, -0.12, 0.12);
    car.rotation.z = damp(car.rotation.z, roll, 7, dt);
    car.rotation.x = damp(car.rotation.x, clamp(-vf * 0.0015, -0.03, 0.03) + (this.drifting ? 0.015 : 0), 5, dt);
    spinWheels(this.car, vf * dt, dt);
    steerWheels(this.car, -st.steer * 0.4);
    this.car.setBrake(st.brake || this.drifting);

    // drift scoring + marks
    const slip = Math.abs(vl);
    if (this.drifting && vf > 10) {
      this.driftTime += dt;
      this.driftCombo = Math.min(5, 1 + this.driftTime * 0.45);
      this.driftScore += slip * dt * 9 * this.driftCombo;
      this.ui.setDrift(this.driftScore);
      this.app.fxIntensity = clamp(slip / 9, 0, 1) * 0.75 + clamp(vf / 60, 0, 1) * 0.35;
      // smoke + rubber at the rear wheels
      const rearX = this.pos.x - f.x * 1.3;
      const rearZ = this.pos.z - f.z * 1.3;
      for (const s of [-1, 1]) {
        const wx = rearX + r.x * s * 0.85;
        const wz = rearZ + r.z * s * 0.85;
        this.fx.smokeAt(wx, 0.25, wz, clamp(slip / 8, 0.25, 1));
        this.skid.set(wx, wz, this.yaw, 1);
      }
      this.sound.update(clamp(vf / 50, 0, 1), throttle, vf / 60, clamp(slip / 9, 0, 1), 0);
    } else {
      if (this.driftTime > 0.35) {
        this.ui.toast(`드리프트 +${Math.round(this.driftScore)}`, true, 800);
      }
      this.driftTime = 0;
      this.driftCombo = 1;
      this.ui.setDrift(null);
      this.app.fxIntensity = clamp(vf / 55, 0, 1) * 0.5;
      this.sound.update(clamp(vf / 50, 0, 1), throttle, vf / 60, 0, 0);
    }
    this.topSpeed = Math.max(this.topSpeed, vf * 3.6);

    // ---------------- camera
    const portrait = this.portrait;
    const back = portrait ? 10.8 : 8.8;
    const height = portrait ? 4.2 : 3.35;
    const camLagX = this.pos.x - f.x * back + r.x * vl * 0.08;
    const camLagZ = this.pos.z - f.z * back + r.z * vl * 0.08;
    this.camera.position.x = damp(this.camera.position.x, camLagX, 4.5, dt);
    this.camera.position.z = damp(this.camera.position.z, camLagZ, 4.5, dt);
    this.camera.position.y = damp(this.camera.position.y, height, 4, dt);
    this.camera.lookAt(this.pos.x + f.x * 6, 1.15, this.pos.z + f.z * 6);
    const wantFov = this.baseFov + clamp(vf / 60, 0, 1) * 8 + (this.drifting ? 4 : 0);
    this.camera.fov = damp(this.camera.fov, wantFov, 3, dt);
    this.camera.updateProjectionMatrix();

    this.hero.position.set(this.pos.x + Math.sin(this.yaw) * -3, 10, this.pos.z + Math.cos(this.yaw) * -3);
    this.hero.target.position.set(this.pos.x, 0.6, this.pos.z);
    this.hero.target.updateMatrixWorld();

    // sun follows
    this.sun.position.set(this.pos.x - 40, 60, this.pos.z - 30);
    this.sun.target.position.set(this.pos.x, 0, this.pos.z);
    this.sun.target.updateMatrixWorld();

    // ---------------- cops
    this.hitCool = Math.max(0, this.hitCool - dt);
    this.copTimer -= dt;
    if (this.copTimer <= 0) {
      const inactive = this.cops.find((c) => !c.group.visible);
      if (inactive) this.spawnCop(inactive);
      this.copTimer = Math.max(2.6, 8 - this.time * 0.06);
    }
    const copSpeedMax = 33 + Math.min(12, this.time * 0.12);
    for (const c of this.cops) {
      if (!c.group.visible) continue;
      const dx = this.pos.x + this.vx * 0.45 - c.group.position.x;
      const dz = this.pos.z + this.vz * 0.45 - c.group.position.z;
      const dist = Math.hypot(dx, dz);
      const want = Math.atan2(dx, dz);
      const diff = angleDiff(c.yaw, want);
      const rate = (1.4 + Math.min(0.9, c.speed * 0.02)) * (dist < 12 ? 1.35 : 1);
      c.yaw += clamp(diff, -rate * dt, rate * dt);
      c.speed = damp(c.speed, copSpeedMax * (dist > 30 ? 1 : 0.94), 1.2, dt);
      const nx2 = c.group.position.x + Math.sin(c.yaw) * c.speed * dt;
      const nz2 = c.group.position.z + Math.cos(c.yaw) * c.speed * dt;
      if (!this.collideWalls(nx2, nz2, 1.4)) {
        c.group.position.x = nx2;
        c.group.position.z = nz2;
      } else {
        c.yaw += 0.9 * dt;
        c.speed *= 0.86;
      }
      c.group.rotation.y = c.yaw;
      c.group.rotation.z = damp(c.group.rotation.z, clamp(diff, -0.12, 0.12), 5, dt);
      spinWheels(c, c.speed * dt, dt);
      c.updateBar(this.time + Math.random() * 0.1, true);
      c.setBrake(dist < 8);
      c.spawnT += dt;

      if (dist < 3.3 && this.hitCool <= 0) {
        this.hurt(13, null, c);
        c.speed *= 0.4;
        const push = Math.atan2(this.pos.x - c.group.position.x, this.pos.z - c.group.position.z);
        this.vx += Math.sin(push) * 9;
        this.vz += Math.cos(push) * 9;
      }
      if (dist > 95) {
        c.group.visible = false;
      }
    }

    // ---------------- coins
    let ci = 0;
    for (const c of this.coins) {
      const dx = c.x - this.pos.x;
      const dz = c.z - this.pos.z;
      if (dx * dx + dz * dz < 3.4 * 3.4) {
        Object.assign(c, this.randomCoin());
        this.coinScore += 40;
        this.health = Math.min(100, this.health + 2.5);
        this.fx.coinSparkle(c.x, 1, c.z);
        this.sound.coin();
        this.ui.setCoins(Math.round(this.coinScore / 40));
      }
      this.coinTemp.position.set(c.x, 1.0 + Math.sin(this.time * 2.6 + c.bob) * 0.14, c.z);
      this.coinTemp.rotation.set(0, this.time * 3.2 + c.bob, 0);
      this.coinTemp.updateMatrix();
      this.coinMesh.setMatrixAt(ci++, this.coinTemp.matrix);
    }
    this.coinMesh.instanceMatrix.needsUpdate = true;

    // ---------------- health / hud
    this.hurtT = Math.max(0, this.hurtT - dt);
    if (this.hurtT <= 0) this.health = Math.min(100, this.health + dt * 1.6);
    const hp = this.health / 100;
    this.ui.setMeter('HEALTH', hp, hp > 0.5 ? 'linear-gradient(90deg,#37e0a0,#9dffd0)' : hp > 0.25 ? 'linear-gradient(90deg,#ffb347,#ffd98a)' : 'linear-gradient(90deg,#ff3d5e,#ff8a9c)');
    this.ui.setObjective('생존', `${this.time.toFixed(1)}초`);
    this.ui.setSpeed(vf * 3.6, 190);

    // sky + fx updates
    this.sky.material.uniforms.uTime.value = this.time;
    this.fx.update(dt);

    // end
    if (this.health <= 0) this.endRun();
  }

  hurt(amount, label, cop) {
    this.health -= amount;
    this.hurtT = 3.2;
    this.hitCool = 0.9;
    this.shake.add(0.6);
    this.ui.hit();
    this.ui.flash('#ff5a66', 110);
    this.sound.crash(0.8);
    this.fx.sparkBurst(this.pos.x, 0.8, this.pos.z, 22, 0xffc46a);
    if (cop) this.fx.dustBurst(this.pos.x, 0.5, this.pos.z, 8, 0x9aa3b0);
    if (label) this.ui.toast(label, false, 700);
    if (this.health <= 0) this.endRun();
  }

  endRun() {
    if (this.state === 'over') return;
    const score = Math.round(this.survive * 8 + this.coinScore + this.driftScore);
    const stars = this.survive >= 75 ? 3 : this.survive >= 45 ? 2 : this.survive >= 20 ? 1 : 0;
    this.finish({
      kicker: 'BUSTED',
      title: '체포되었습니다',
      score,
      stars,
      stats: [
        ['생존 시간', `${this.survive.toFixed(1)}초`],
        ['드리프트 점수', Math.round(this.driftScore).toLocaleString()],
        ['코인', Math.round(this.coinScore / 40)],
        ['최고 속도', `${Math.round(this.topSpeed)} km/h`],
      ],
    });
  }

  recordExtra() {
    return { time: +this.survive?.toFixed(1) || 0 };
  }

  disposeScene() {
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
  }
}
