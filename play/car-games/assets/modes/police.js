import * as THREE from '../../libs/three.module.min.js';
import { RaceMode, buildCarById } from './race.js';
import { clamp, damp, rand, addGlow } from '../core/util.js';

/* ====================================================== 경찰 추격 탈출 */
/* 네온 야간 시내 · 경찰차 추격 · 드리프트로 따돌리기 · 체력 */

export const POLICE_CFG = {
  id: 'police',
  title: '경찰 추격 탈출',
  rules: 'survive',
  laps: 999,
  parTime: 60,
  seed: 23,
  theme: 'night',
  trackWidth: 17,
  speedScale: 1.02,
  shadowSize: 60,
  objectiveLabel: '생존',
  startToast: '도주 시작!',
  clearTitle: '탈출 성공!',
  failTitle: '체포되었습니다',
  dustColor: 0x8899bb,
  hud: { health: true },
  loop: { radius: 138, a1: 0.26, a2: 0.12, p1: 1.9, p2: 0.5, hills: 4.2, seed: 23, controlPoints: 30 },
  ramps: [
    { f: 0.2, len: 8, h: 1.5, width: 9 },
    { f: 0.63, len: 9, h: 1.8, width: 10 },
  ],
  pads: [
    { f: 0.12, lat: -3 },
    { f: 0.38, lat: 2.5 },
    { f: 0.66, lat: -1 },
    { f: 0.88, lat: 3 },
  ],
  checkpoints: [],
  world: {
    night: true,
    sky: {
      top: '#03060f',
      mid: '#0b1428',
      bottom: '#1d2742',
      sunColor: '#7fa8ff',
      sunDir: [0.4, 0.5, -0.7],
      sunSize: 0.45,
      clouds: 0.4,
      stars: 0.5,
      haze: 0.45,
    },
    fog: { color: 0x121a2c, near: 120, far: 760 },
    sun: { color: 0xa8c8ff, intensity: 2.1, pos: [-40, 60, -30], ambient: 1.05, sky: 0x5b7bb5, ground: 0x141a24, flareSize: 120, flareOpacity: 0.35, flareColor: 0x9dc4ff },
    extraLights: [{ color: 0xffa060, intensity: 0.9, pos: [30, 14, 30] }],
    groundTex: 'tex-asphalt.jpg',
    groundTint: 0x8d97a8,
    groundDisc: 0x39424f,
    panorama: 'pano-city-strip.jpg',
    panoTint: 0xe8f0ff,
    panoOpacity: 0.95,
    exposure: 1.18,
    lamps: true,
    lampEvery: 42,
  },
  scenery: {
    trees: { count: 70, inner: 16, outer: 70, kinds: ['broadleaf', 'broadleaf'], tint: 0x3c485c, height: 10, minScale: 0.9, maxScale: 1.7 },
    roadside: { count: 120, spread: 14, tint: 0x3f4a5e },
    rocks: { count: 16, inner: 30, outer: 80, tint: 0x6a7284, minScale: 1.2, maxScale: 3.2 },
  },
};

export class PoliceMode extends RaceMode {
  constructor(app) {
    super(app, POLICE_CFG);
  }

  setup() {
    this.health = 100;
    this.cops = [];
    this.parked = [];
    this.copTimer = 2.5;
    this.busted = false;
    this.copMat = this.mats;

    // neon glow blobs around the circuit for night atmosphere
    const tr = this.track;
    for (let i = 0; i < 14; i++) {
      const f = tr.frame((i / 14) * tr.length);
      const col = [0x24e0ff, 0xff2f8f, 0xffc24a, 0x7a5bff][i % 4];
      const lat = (i % 2 ? -1 : 1) * (tr.half + rand(6, 16));
      addGlow(this.scene, col, rand(6, 12), f.p.x + f.right.x * lat, f.p.y + rand(4, 14), f.p.z + f.right.z * lat, 0.2);
    }

    // parked roadblocks further down the road
    for (let i = 0; i < 4; i++) {
      const s = ((i + 0.5) / 4) * tr.length;
      const car = buildCarById('police', this.mats, 0xf6f8ff);
      const f = tr.frame(s);
      const lat = (i % 2 ? 1 : -1) * (tr.half * 0.42);
      const p = tr.point(s, lat);
      car.group.position.set(p.x, p.y + 0.02, p.z);
      car.group.rotation.y = f.yaw + Math.PI * 0.5;
      this.scene.add(car.group);
      this.parked.push({ car, s, lat, hit: false });
    }

    for (let i = 0; i < 4; i++) {
      const car = buildCarById('police', this.mats, 0xf6f8ff);
      car.group.visible = false;
      this.scene.add(car.group);
      this.cops.push({ car, s: 0, lat: 0, speed: 0, active: false, cool: 0, shadow: null });
    }
  }

  onBegin() {
    super.onBegin();
    this.ui.showHealth(true);
    this.ui.setHealth(1);
  }

  spawnCop(c) {
    const tr = this.track;
    const ahead = Math.random() < 0.45;
    c.ahead = ahead;
    c.s = tr.wrap(ahead ? this.s + 34 + rand(0, 20) : this.s - 26 - rand(0, 14));
    c.lat = clamp(this.lat + rand(-6, 6), -tr.half + 3, tr.half - 3);
    c.speed = this.speed * 0.8 + 8;
    c.active = true;
    c.cool = 1.2;
    c.car.group.visible = true;
  }

  modeTick(dt) {
    const tr = this.track;
    const L = L0(this);

    // ---- spawn
    this.copTimer -= dt;
    const active = this.cops.filter((c) => c.active).length;
    if (this.copTimer <= 0 && active < Math.min(4, 2 + Math.floor(this.time / 25))) {
      const free = this.cops.find((c) => !c.active);
      if (free) this.spawnCop(free);
      this.copTimer = Math.max(2.2, 6 - this.time * 0.045);
    }

    // ---- cops
    const chaseSpeed = this.speed + 6 + Math.min(10, this.time * 0.12);
    for (const c of this.cops) {
      if (!c.active) continue;
      c.cool = Math.max(0, c.cool - dt);
      const back = tr.delta(this.s, c.s); // how far behind (negative = behind)
      const targetSpeed = c.ahead ? chaseSpeed * 0.82 : back < -40 ? chaseSpeed + 14 : chaseSpeed;
      c.speed = damp(c.speed, clamp(targetSpeed, 0, 92), 1.4, dt);
      c.s += c.speed * dt;
      // aim at the player's line
      c.lat = damp(c.lat, this.lat + Math.sin(this.time * 0.7 + c.s) * 1.2, 2.2, dt);
      c.lat = clamp(c.lat, -tr.half + 2, tr.half - 2);

      const f = tr.frame(c.s);
      const p = tr.point(c.s, c.lat);
      c.car.group.position.set(p.x, p.y + 0.02, p.z);
      c.car.group.rotation.order = 'YXZ';
      c.car.group.rotation.y = f.yaw;
      c.car.group.rotation.z = clamp(f.bank * 0.7, -0.1, 0.1);
      c.car.updateBar(this.time + c.s * 0.05, true);
      // keep cars from clipping into the chase camera
      const dCam = c.car.group.position.distanceTo(this.camera.position);
      c.car.group.visible = dCam > 12;
      for (const w of c.car.wheels) w.spin.rotation.x += (c.speed * dt) / Math.max(0.1, w.radius);

      // ram
      const ds = tr.delta(this.s, c.s);
      const dl = Math.abs(this.lat - c.lat);
      if (Math.abs(ds) < 4.6 && dl < 2.3 && c.cool <= 0) {
        c.cool = 1.5;
        this.hurt(11, '경찰차 접촉!');
        this.latVel += (this.lat > c.lat ? 1 : -1) * 7;
        c.speed *= 0.7;
      }
      // give up once left far behind
      if (back < -95) c.active = c.car.group.visible = false;
    }

    // ---- parked roadblocks
    for (const b of this.parked) {
      const ds = tr.delta(this.s, b.s);
      if (Math.abs(ds) < 4.2 && Math.abs(this.lat - b.lat) < 3.2 && !b.hit) {
        b.hit = true;
        this.hurt(16, '로드블록!');
        this.speed *= 0.45;
        this.latVel += (this.lat > b.lat ? 1 : -1) * 9;
        this.fx.sparkBurst(this.yawPos.x, this.y + 0.6, this.yawPos.z, 26, 0xffb35c);
        setTimeout(() => (b.hit = false), 2500);
      }
    }

    // ---- health regen
    this.hurtT = Math.max(0, (this.hurtT || 0) - dt);
    if (this.hurtT <= 0) this.health = Math.min(100, this.health + dt * 1.3);
    this.ui.setHealth(this.health / 100);

    if (this.health <= 0 && !this.busted) {
      this.busted = true;
      this.sound.siren(false);
      this.finishRun(false);
    }
  }

  hurt(amount, label) {
    this.health -= amount;
    this.hurtT = 2.6;
    this.shake.add(0.55);
    this.ui.hit();
    this.ui.flash('#ff5a66', 110);
    this.sound.crash(0.85);
    this.fx.sparkBurst(this.yawPos.x, this.y + 0.7, this.yawPos.z, 22, 0xffc46a);
    if (label) this.ui.toast(label, false, 800);
  }

  onRun() {
    super.onRun();
    this.sound.siren(true);
  }

  finishRun(clear) {
    this.sound.siren(false);
    const score = Math.round(this.time * 12 + this.driftScore + this.coinScore);
    this.finish({
      kicker: 'BUSTED',
      title: '체포되었습니다',
      score,
      stars: this.time >= 90 ? 3 : this.time >= 55 ? 2 : this.time >= 25 ? 1 : 0,
      stats: [
        ['생존 시간', `${this.time.toFixed(1)}초`],
        ['드리프트', Math.round(this.driftScore).toLocaleString()],
        ['코인', Math.floor(this.coinScore / 50)],
        ['최고 속도', `${Math.round(this.topSpeed)} km/h`],
      ],
    });
  }

  statsList() {
    return [
      ['생존 시간', `${this.time.toFixed(1)}초`],
      ['드리프트', Math.round(this.driftScore).toLocaleString()],
      ['코인', Math.floor(this.coinScore / 50)],
      ['최고 속도', `${Math.round(this.topSpeed)} km/h`],
    ];
  }

  dispose() {
    super.dispose();
    this.sound.siren(false);
  }
}

function L0(m) {
  return m.L;
}
