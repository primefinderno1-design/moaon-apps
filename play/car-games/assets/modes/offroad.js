import * as THREE from '../../libs/three.module.min.js';
import { BaseMode } from './base.js';
import { buildSky, makeEnvMap, addSun, addFog } from '../core/engine.js';
import { carMaterials, buildMonsterTruck, spinWheels, steerWheels } from '../core/cars.js';
import { buildTerrain, rockMesh, pinetree, bush, makeGate, terrainHeightAt } from '../core/env.js';
import { WheelFX } from '../core/fx.js';
import { clamp, rand, damp, smoothstep, addGlow, pick } from '../core/util.js';

const STAGES = [
  { name: '선셋 캐년', length: 420, hills: 2.6, ramps: 7, sky: 'sunset' },
  { name: '레드 메사', length: 520, hills: 3.6, ramps: 9, sky: 'dusk' },
  { name: '블루 리지', length: 620, hills: 4.6, ramps: 11, sky: 'dawn' },
];

const SKY = {
  sunset: { top: '#22366b', mid: '#c1a7c8', bottom: '#ffc182', sunColor: '#ffd39a', sunDir: [-0.5, 0.12, 1.0], sunSize: 1.3, clouds: 1.0, stars: 0.05, haze: 1.0 },
  dusk: { top: '#1a2050', mid: '#8d6f9e', bottom: '#f09a6a', sunColor: '#ffb37a', sunDir: [0.3, 0.08, 1.0], sunSize: 1.5, clouds: 0.8, stars: 0.2, haze: 1.1 },
  dawn: { top: '#1c3a6b', mid: '#a6c2dd', bottom: '#ffe0b0', sunColor: '#fff0c8', sunDir: [-0.2, 0.1, -1.0], sunSize: 1.0, clouds: 0.75, stars: 0, haze: 0.9 },
};

export class OffroadMode extends BaseMode {
  constructor(app, opts = {}) {
    super(app);
    this.name = 'offroad';
    this.stage = clamp(opts.stage || 0, 0, STAGES.length - 1);
    this.build();
  }

  build() {
    const app = this.app;
    const scene = this.scene;
    const cfg = STAGES[this.stage];

    this.sky = buildSky(SKY[cfg.sky]);
    scene.add(this.sky);
    addFog(scene, 0xe0b98f, 120, 520);
    this.env = makeEnvMap(app.renderer, this.sky);
    scene.environment = this.env;

    const lights = addSun(scene, {
      color: 0xffd9b0,
      intensity: 2.9,
      pos: [-40, 46, 70],
      shadow: 70,
      map: app.aspect && app.aspect < 0.9 ? 1024 : 2048,
      ambient: 0.75,
      sky: 0xa9c8ff,
      ground: 0x6b4a2c,
    });
    this.sun = lights.sun;
    this.sun.shadow.camera.far = 260;

    // course layout: ramps placed along the track centreline
    this.courseLen = cfg.length;
    this.ramps = [];
    for (let i = 0; i < cfg.ramps; i++) {
      const z = 40 + (i / cfg.ramps) * (cfg.length - 90) + rand(-6, 6);
      this.ramps.push({ z, len: rand(7, 11), h: rand(1.1, 2.1) + this.stage * 0.25, x: this.cx(z) });
    }
    this.heightAt = (x, z) => {
      const cx = this.cx(z);
      const d = Math.abs(x - cx);
      const corridor = 1 - 0.62 * (1 - smoothstep(0, 15, d));
      let h = (Math.sin(x * 0.028 + z * 0.019) * cfg.hills + Math.sin(x * 0.061 - z * 0.047) * cfg.hills * 0.55 + Math.sin(z * 0.085) * 0.45) * corridor;
      for (const r of this.ramps) {
        if (z > r.z && z < r.z + r.len && Math.abs(x - r.x) < 8) {
          h += r.h * smoothstep(0, 1, (z - r.z) / r.len) * (1 - smoothstep(6, 8, Math.abs(x - r.x)));
        }
      }
      return h;
    };

    const shift = (cfg.length - 40) / 2;
    const terrain = buildTerrain({ width: 220, length: cfg.length + 300, segX: 110, segZ: 300, heightAt: this.heightAt, zOffset: shift });
    this.terrain = terrain.mesh;
    this.terrain.position.z = shift;
    scene.add(this.terrain);
    this.worldZOffset = shift;

    // scenery
    this.scenery = new THREE.Group();
    scene.add(this.scenery);
    const rocks = [];
    for (let i = 0; i < 90; i++) {
      const z = rand(-30, cfg.length + 60);
      const side = Math.random() < 0.5 ? 1 : -1;
      const x = this.cx(z) + side * rand(14, 62);
      const h = this.heightAt(x, z);
      const r = rockMesh(rand(0.6, 3.4), pick([0x7b7368, 0x8c8073, 0x6a6259]));
      r.position.set(x, h + 0.2, z);
      r.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
      this.scenery.add(r);
      rocks.push(r);
    }
    for (let i = 0; i < 70; i++) {
      const z = rand(-20, cfg.length + 40);
      const side = Math.random() < 0.5 ? 1 : -1;
      const x = this.cx(z) + side * rand(16, 70);
      const h = this.heightAt(x, z);
      const t = pinetree(rand(0.9, 2.1), false);
      t.position.set(x, h, z);
      this.scenery.add(t);
      if (Math.random() < 0.4) {
        const b = bush(rand(0.8, 1.6), 0x3f5f34);
        b.position.set(x + rand(-3, 3), h, z + rand(-3, 3));
        this.scenery.add(b);
      }
    }

    // gates: checkpoint every ~1/3 of the course + finish
    this.gates = [];
    const gateZs = [cfg.length * 0.33, cfg.length * 0.66, cfg.length - 12];
    gateZs.forEach((z, i) => {
      const g = makeGate(13, i === gateZs.length - 1 ? 0xffd34d : 0x59e0ff);
      g.position.set(this.cx(z), this.heightAt(this.cx(z), z) - 0.2, z);
      scene.add(g);
      this.gates.push({ mesh: g, z, passed: false });
      this.scenery.add(g);
      for (let k = 0; k < 7; k++) {
        const cx = this.cx(z) + (k - 3) * 4.2;
        addGlow(scene, i === gateZs.length - 1 ? 0xffd34d : 0x59e0ff, 2.2, cx, this.heightAt(cx, z) + 5, z, 0.25);
      }
    });

    // course marker flags
    const flagMat = new THREE.MeshBasicMaterial({ color: 0xff7a2f, side: THREE.DoubleSide });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xcfd4dc, metalness: 0.8, roughness: 0.4 });
    for (let z = 10; z < cfg.length; z += 26) {
      for (const side of [-1, 1]) {
        const x = this.cx(z) + side * 9.5;
        const y = this.heightAt(x, z);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), poleMat);
        pole.position.set(x, y + 1.3, z);
        scene.add(pole);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), flagMat);
        flag.position.set(x + side * 0.45, y + 2.3, z);
        scene.add(flag);
      }
    }

    // distant ridges
    for (let i = 0; i < 18; i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(180, 290);
      const h = rand(22, 70);
      const gx = Math.cos(a) * r;
      const gz = cfg.length * 0.45 + Math.sin(a) * r;
      const gy = this.heightAt(gx, gz);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(rand(30, 64), h, 5),
        new THREE.MeshStandardMaterial({ color: pick([0x6d5a4a, 0x7a6350, 0x5d4f44]), roughness: 1, flatShading: true })
      );
      cone.position.set(gx, gy + h * 0.48 - 3, gz);
      cone.rotation.y = rand(0, 3);
      scene.add(cone);
    }

    // player truck
    this.mats = carMaterials(this.env);
    this.truck = buildMonsterTruck(this.mats, app.paintColor);
    this.truck.group.position.set(this.cx(0), this.heightAt(this.cx(0), 0) + 1.2, 0);
    scene.add(this.truck.group);
    if (this.truck.pool) {
      this.truck.pool.visible = true;
      this.truck.pool.material.opacity = 0.18;
    }

    this.fx = new WheelFX(scene, 420);
    this.particleFields = [this.fx.smoke, this.fx.sparks, this.fx.sparkle];

    // state
    this.x = this.cx(0);
    this.z = 0;
    this.y = this.heightAt(this.x, 0) + 1.1;
    this.yaw = 0;
    this.speed = 6;
    this.vy = 0;
    this.airborne = false;
    this.airTime = 0;
    this.totalAir = 0;
    this.flips = 0;
    this.pitch = 0;
    this.roll = 0;
    this.pitchVel = 0;
    this.susp = 0;
    this.suspVel = 0;
    this.gateIdx = 0;
    this.topSpeed = 0;
    this.dustAcc = 0;
    this.finished = false;
    this.camera.position.set(this.x, this.y + 7, -12);
    this.camera.lookAt(this.x, this.y + 1, 8);
    this.bump = 0;

    this.onResize = (w, h) => {
      this.portrait = h > w * 1.05;
      this.baseFov = this.portrait ? 72 : 62;
      this.camera.fov = this.baseFov;
      this.camera.updateProjectionMatrix();
    };
  }

  cx(z) {
    return Math.sin(z * 0.014) * 13 + Math.sin(z * 0.037) * 4.5;
  }

  setPaint(color) {
    this.truck.mats.paint.color.setHex(color);
  }

  onBegin() {
    this.ui.setObjective(`스테이지 ${this.stage + 1}`, '0%');
    this.ui.setCoins(0);
    this.ui.setMeter('STAGE', 1, 'linear-gradient(90deg,#ffd166,#fff0b8)');
    this.sound.startEngine();
    this.camera.position.set(this.x, this.y + 7, -12);
    this.camera.lookAt(this.x, this.y + 1, 8);
  }

  onRun() {
    this.ui.toast(`${STAGES[this.stage].name} 출발!`, true, 1100);
  }

  summary() {
    return [
      ['진행', `${Math.round(this.progress * 100)}%`],
      ['체크포인트', `${this.gateIdx} / 3`],
      ['공중 시간', `${this.totalAir.toFixed(1)}초`],
      ['최고 속도', `${Math.round(this.topSpeed)} km/h`],
    ];
  }

  wheelsWorld() {
    const s = Math.sin(this.yaw);
    const c = Math.cos(this.yaw);
    const out = [];
    for (const [dx, dz] of [[0.95, 1.5], [-0.95, 1.5], [0.95, -1.5], [-0.95, -1.5]]) {
      out.push({ x: this.x + dx * c + dz * s, z: this.z - dx * s + dz * c, front: dz > 0 });
    }
    return out;
  }

  tick(dt) {
    const st = this.app.input.state;
    const wheels = this.wheelsWorld();
    const hs = wheels.map((w) => this.heightAt(w.x, w.z));
    const groundY = (hs[0] + hs[1] + hs[2] + hs[3]) / 4;
    const frontY = (hs[0] + hs[1]) / 2;
    const rearY = (hs[2] + hs[3]) / 2;
    const leftY = (hs[0] + hs[2]) / 2;
    const rightY = (hs[1] + hs[3]) / 2;

    // throttle / speed
    const maxSpeed = 34;
    const throttle = st.throttle ? 1 : 0.5;
    this.speed += 13 * throttle * Math.max(0, 1 - this.speed / maxSpeed) * dt;
    if (st.brake) this.speed -= 22 * dt;
    if (this.airborne) this.speed -= this.speed * 0.06 * dt;
    this.speed -= this.speed * 0.12 * dt;
    this.speed = clamp(this.speed, 0, maxSpeed);
    this.topSpeed = Math.max(this.topSpeed, this.speed * 3.6);

    // steering
    const turn = -st.steer;
    const grip = this.airborne ? 0.25 : 1;
    this.yaw += turn * (0.95 + Math.min(0.55, this.speed * 0.018)) * grip * dt;

    // vertical motion
    const onGround = this.y <= groundY + 0.32;
    if (!this.airborne) {
      if (this.y > groundY + 0.45) {
        this.airborne = true;
        this.vy = Math.max(0, (this.y - groundY) * 1.2);
      }
    }
    if (this.airborne) {
      this.vy -= 19 * dt;
      this.y += this.vy * dt;
      this.airTime += dt;
      this.totalAir += dt;
      // air rotation
      if (st.steer) this.pitchVel += turn * 3.2 * dt;
      if (st.throttle) this.pitchVel -= 2.4 * dt;
      if (st.brake) this.pitchVel += 2.4 * dt;
      this.pitchVel *= Math.exp(-0.6 * dt);
      this.pitch += this.pitchVel * dt;
      if (Math.abs(this.pitch) > Math.PI * 1.9) {
        this.flips += 1;
        this.pitch -= Math.sign(this.pitch) * Math.PI * 2;
        this.ui.toast('공중 회전! +500', true, 900);
        this.sound.blip(720, 0.2, 'triangle', 0.1);
      }
      this.yaw += turn * 0.5 * dt;
      if (this.y + 0.2 <= groundY + 0.05) {
        // landing
        const impact = Math.min(24, Math.abs(this.vy));
        this.y = groundY;
        this.airborne = false;
        this.vy = 0;
        this.suspVel = -impact * 0.5;
        this.bump = Math.min(1, impact / 14);
        this.shake.add(this.bump * 0.7);
        this.sound.thud(this.bump);
        this.fx.dustBurst(this.x, groundY + 0.2, this.z, 12 + Math.round(impact), 0xb08a5e);
        if (this.bump > 0.5) this.ui.flash('#c89a6a', 90);
        if (this.airTime > 0.8) this.ui.toast(`착지! ${this.airTime.toFixed(1)}초`, true, 800);
        this.airTime = 0;
        this.pitchVel = 0;
      }
    } else {
      // follow the ground with suspension
      this.y = damp(this.y, groundY + 0.05, 12, dt);
      const targetPitch = clamp(-(frontY - rearY) / 3.0, -0.6, 0.6);
      const targetRoll = clamp((leftY - rightY) / 2.6, -0.5, 0.5);
      this.pitch = damp(this.pitch, targetPitch, 7, dt);
      this.roll = damp(this.roll, targetRoll, 7, dt);
    }
    // suspension spring for the body
    this.suspVel += (-this.susp * 62 - this.suspVel * 9.5) * dt;
    this.susp += this.suspVel * dt;
    this.susp = clamp(this.susp, -0.45, 0.35);

    // move
    const nx = this.x + Math.sin(this.yaw) * this.speed * dt;
    const nz = this.z + Math.cos(this.yaw) * this.speed * dt;
    if (Math.abs(nx - this.cx(nz)) < 95 && nz > -20) {
      this.x = nx;
      this.z = nz;
    } else {
      this.speed *= 0.6;
    }
    this.z = clamp(this.z, -10, this.courseLen + 30);
    const groundNow = this.heightAt(this.x, this.z);
    if (!this.airborne) this.y = Math.max(this.y, groundNow - 0.2);

    // truck transform
    const g = this.truck.group;
    g.position.set(this.x, this.y + 0.05 + this.susp, this.z);
    g.rotation.y = this.yaw;
    g.rotation.x = this.pitch;
    g.rotation.z = this.roll;
    spinWheels(this.truck, this.speed * dt, dt);
    steerWheels(this.truck, -st.steer * 0.35);
    this.truck.setBrake(st.brake > 0 || this.speed < 1);

    // per-wheel suspension travel
    this.truck.wheels.forEach((w, i) => {
      const target = clamp(this.heightAt(wheels[i].x, wheels[i].z) - groundNow, -0.35, 0.4);
      w.pivot.position.y = 0.86 + damp(w.pivot.position.y - 0.86, target, 13, dt);
    });

    // dust
    this.dustAcc += dt;
    if (!this.airborne && this.speed > 3 && this.dustAcc > 0.05) {
      this.dustAcc = 0;
      for (const side of [-1, 1]) {
        const s = Math.sin(this.yaw);
        const c = Math.cos(this.yaw);
        const bx = this.x - s * 1.7 + c * side * 1.1;
        const bz = this.z - c * 1.7 - s * side * 1.1;
        this.fx.smoke.spawn(bx, this.y + 0.2, bz, {
          vx: rand(-0.8, 0.8) - s * 1.8,
          vy: rand(0.4, 1.6),
          vz: rand(-0.8, 0.8) - c * 1.8,
          size: rand(0.5, 1.2),
          color: 0xb99a72,
          life: rand(0.6, 1.3),
          gravity: 0.4,
          drag: 1.4,
          grow: 2.4,
          alpha: 0.32,
        });
      }
    }

    // camera
    const portrait = this.portrait;
    const dist = portrait ? 13.5 : 11.5;
    const high = portrait ? 6.4 : 5.4;
    const s = Math.sin(this.yaw);
    const c = Math.cos(this.yaw);
    this.camera.position.x = damp(this.camera.position.x, this.x - s * dist, 4.2, dt);
    this.camera.position.z = damp(this.camera.position.z, this.z - c * dist, 4.2, dt);
    this.camera.position.y = damp(this.camera.position.y, this.y + high, 3.4, dt);
    this.camera.lookAt(this.x + s * 7, this.y + 1.7, this.z + c * 7);
    const wantFov = this.baseFov + clamp(this.speed / maxSpeed, 0, 1) * 5;
    this.camera.fov = damp(this.camera.fov, wantFov, 3, dt);
    this.camera.updateProjectionMatrix();
    this.sun.position.set(this.x - 40, this.y + 46, this.z + 70);
    this.sun.target.position.set(this.x, this.y, this.z);
    this.sun.target.updateMatrixWorld();

    // gates
    const cur = this.gates[this.gateIdx];
    if (cur && this.z > cur.z) {
      cur.passed = true;
      const isFinish = this.gateIdx === this.gates.length - 1;
      this.gateIdx += 1;
      if (isFinish) {
        this.finishRun();
      } else {
        this.ui.toast(`체크포인트 ${this.gateIdx} / 3`, true, 900);
        this.sound.blip(880, 0.16, 'triangle', 0.12);
        this.fx.sparkBurst(this.x, this.y + 1.5, this.z, 22, 0x9fe8ff);
      }
    }

    // hud
    this.progress = clamp(this.z / this.courseLen, 0, 1);
    this.ui.setObjective(`스테이지 ${this.stage + 1}`, `${Math.round(this.progress * 100)}%`);
    this.ui.setMeter('STAGE', this.progress, 'linear-gradient(90deg,#ffd166,#fff0b8)');
    this.ui.setSpeed(this.speed * 3.6, 130);
    this.ui.setDrift(this.airborne && this.airTime > 0.4 ? Math.round(this.airTime * 100) : null);
    this.app.fxIntensity = clamp(this.speed / 40, 0, 1) * 0.35 + (this.airborne ? 0.2 : 0);
    this.sound.update(clamp(this.speed / 40, 0, 1), st.throttle ? 1 : 0.5, this.speed / 40, this.airborne ? 0 : clamp(this.speed / 45, 0, 0.35), 0);
    this.sky.material.uniforms.uTime.value = this.time;
    this.fx.update(dt);
    this.ui.setCoins(0);
  }

  finishRun() {
    if (this.finished) return;
    this.finished = true;
    const t = this.time;
    const airBonus = Math.round(this.totalAir * 300);
    const flipBonus = this.flips * 500;
    const score = Math.max(100, Math.round(6000 - t * 60) + airBonus + flipBonus);
    const par = 46 + this.stage * 12;
    const stars = t <= par ? 3 : t <= par * 1.3 ? 2 : 1;
    this.sound.fanfare();
    this.finish({
      kicker: 'STAGE CLEAR',
      title: `${STAGES[this.stage].name} 완주!`,
      score,
      stars,
      stats: [
        ['기록', `${t.toFixed(1)}초`],
        ['공중 시간', `${this.totalAir.toFixed(1)}초`],
        ['공중 회전', `${this.flips}회`],
        ['최고 속도', `${Math.round(this.topSpeed)} km/h`],
      ],
      next: this.stage < STAGES.length - 1,
    });
  }

  recordExtra() {
    return { stage: this.stage, time: this.finished ? +this.time.toFixed(1) : 0 };
  }

  disposeScene() {
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
  }
}

