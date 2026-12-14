import * as THREE from '../../libs/three.module.min.js';
import { RaceMode, buildCarById, mulberry32 } from './race.js';
import { makeContactShadow } from '../core/cars.js';
import { clamp, damp, rand, pick } from '../core/util.js';
import { addGlow } from '../core/util.js';

/* ============================================================ 그랑프리 */
/* 구불구불한 서킷 · 라이벌 추월 · 부스트 패드 · 점프대 · 터널 */

export const HIGHWAY_CFG = {
  id: 'highway',
  title: '그랑프리 서킷',
  rules: 'laps',
  laps: 2,
  parTime: 95,
  seed: 11,
  theme: 'day',
  trackWidth: 18,
  speedScale: 1,
  shadowSize: 70,
  objectiveLabel: '랩',
  startToast: '그랑프리 출발!',
  clearTitle: '결승선 통과!',
  dustColor: 0xbfae94,
  loop: { radius: 168, a1: 0.24, a2: 0.1, p1: 0.7, p2: 2.2, hills: 5.5, seed: 11, controlPoints: 28 },
  ramps: [
    { f: 0.13, len: 9, h: 2.0, width: 10 },
    { f: 0.42, len: 8, h: 1.7, width: 9, lat: -3 },
    { f: 0.72, len: 10, h: 2.3, width: 11 },
  ],
  pads: [
    { f: 0.07, lat: -4 },
    { f: 0.3, lat: 3.5 },
    { f: 0.55, lat: 0 },
    { f: 0.83, lat: -2 },
  ],
  tunnels: [{ f: 0.6, len: 60 }],
  checkpoints: [0.25, 0.5, 0.75],
  world: {
    night: false,
    sky: {
      top: '#122a56',
      mid: '#8fb5e0',
      bottom: '#ffd2a0',
      sunColor: '#ffdfae',
      sunDir: [-0.35, 0.13, 1.0],
      sunSize: 1.2,
      clouds: 1.0,
      stars: 0,
      haze: 1.1,
    },
    fog: { color: 0xd9c4a8, near: 190, far: 640 },
    sun: { color: 0xffe8c8, intensity: 3.0, pos: [-40, 46, 62], ambient: 0.72, sky: 0xa8c8ff, ground: 0x5d5030 },
    ground2: 0x53603f,
    groundDisc: 0x4a5636,
    mountains: { radius: 520, count: 34, minH: 50, maxH: 120, color: 0x76828f },
    city: { inner: 285, outer: 500, count: 54, color: 0x8494a8, emissive: 0x0c1626 },
  },
  scenery: {
    trees: { count: 130, inner: 14, outer: 70, color: 0x2b5233 },
    rocks: { count: 40, inner: 16, outer: 60, color: 0x8a8272 },
  },
};

export class HighwayMode extends RaceMode {
  constructor(app) {
    super(app, HIGHWAY_CFG);
  }

  setup() {
    const rnd = mulberry32(5);
    this.rivals = [];
    const ids = ['drifter', 'formula', 'sport', 'police'];
    const colors = [0x2f6fe8, 0xe04a2f, 0x22c98c, 0xf2f4f8];
    ids.forEach((id, i) => {
      const car = buildCarById(id, this.mats, colors[i]);
      const s0 = 14 + i * 8;
      const lat = (i % 2 ? -1 : 1) * rand(3, 5.5);
      car.group.position.set(0, 0, 0);
      this.scene.add(car.group);
      const shadow = makeContactShadow(car.width * 1.15, car.length * 1.05, 0.5);
      this.scene.add(shadow);
      this.rivals.push({
        car,
        shadow,
        s: s0,
        lat,
        speed: 24,
        base: 34 + i * 2.5,
        targetLat: lat,
        rankP: s0,
        bump: 0,
      });
    });
    this.rank = 1;
    this.rankT = 0;
  }

  onBegin() {
    super.onBegin();
    this.ui.setRank(1, this.rivals.length + 1);
  }

  modeTick(dt) {
    const L = this.L;
    const tr = this.track;
    const playerP = this.lap * L + this.s;

    for (const r of this.rivals) {
      const f = tr.frame(r.s);
      // slow down for the curve, drift the racing line
      const curve = Math.min(1, Math.abs(f.k) * 90);
      const target = r.base * (1 - curve * 0.32) * (1 + Math.sin(this.time * 0.4 + r.s) * 0.04);
      r.speed = damp(r.speed, target, 1.1, dt);
      r.s += r.speed * dt;

      // racing line: hug the inside of the corner, dodge the player
      let want = clamp(-f.k * 210, -tr.half + 4, tr.half - 4);
      const dToPlayer = tr.delta(r.s, this.s);
      if (Math.abs(dToPlayer) < 18 && Math.abs(r.lat - this.lat) < 3.4) {
        want = this.lat + (r.lat > this.lat ? 3.6 : -3.6);
        want = clamp(want, -tr.half + 3, tr.half - 3);
      }
      r.lat = damp(r.lat, want, 1.6, dt);

      const p = tr.point(r.s, r.lat);
      r.car.group.position.set(p.x, p.y + 0.02, p.z);
      r.car.group.rotation.order = 'YXZ';
      r.car.group.rotation.y = f.yaw + clamp(-f.k * 26, -0.35, 0.35);
      r.car.group.rotation.z = clamp(f.bank * 0.8, -0.12, 0.12);
      r.car.group.rotation.x = tr.pitchAt(r.s, r.lat) * 0.8;
      this.carSpin(r.car, r.speed * dt);
      // never let a rival sit on top of the chase camera
      const dCam = r.car.group.position.distanceTo(this.camera.position);
      r.car.group.visible = dCam > 5.5;
      r.shadow.visible = dCam > 5.5;
      r.shadow.position.set(p.x, p.y + 0.04, p.z);
      r.shadow.rotation.x = -Math.PI / 2;
      r.shadow.rotation.z = -f.yaw;

      // collision with the player
      const ds = tr.delta(this.s, r.s);
      const dl = Math.abs(this.lat - r.lat);
      if (Math.abs(ds) < 4.4 && dl < 2.1 && r.bump <= 0) {
        r.bump = 0.6;
        this.latVel += (this.lat > r.lat ? 1 : -1) * 5.5;
        this.speed *= 0.86;
        r.speed *= 0.9;
        this.shake.add(0.4);
        this.sound.crash(0.5);
        this.fx.sparkBurst(this.yawPos.x, this.y + 0.6, this.yawPos.z, 16, 0xffc46a);
        this.ui.hit();
      }
      r.bump = Math.max(0, r.bump - dt);

      // update rank progress (handle wrap)
      if (r.s > L) r.s -= L;
    }

    // rank
    this.rankT -= dt;
    if (this.rankT <= 0) {
      this.rankT = 0.35;
      let ahead = 0;
      for (const r of this.rivals) {
        const rp = this.lap * L + r.s;
        // account for loop wrap of rivals around the player
        let d = rp - playerP;
        if (d > L / 2) d -= L;
        if (d < -L / 2) d += L;
        if (d > 0) ahead += 1;
      }
      this.rank = ahead + 1;
      this.ui.setRank(this.rank, this.rivals.length + 1);
    }
  }

  carSpin(car, dist) {
    for (const w of car.wheels) w.spin.rotation.x += dist / Math.max(0.1, w.radius);
  }

  statsList() {
    return [
      ['순위', `${this.rank}위 / ${this.rivals.length + 1}`],
      ['최고 속도', `${Math.round(this.topSpeed)} km/h`],
      ['드리프트', Math.round(this.driftScore).toLocaleString()],
      ['기록', `${this.time.toFixed(1)}초`],
    ];
  }
}
