import * as THREE from '../../libs/three.module.min.js';
import { RaceMode, mulberry32 } from './race.js';
import { clamp, damp, rand, pick } from '../core/util.js';
import { rockMesh } from '../core/env.js';

/* ========================================================= 오프로드 랠리 */
/* 거친 사막/협곡 · 점프대 · 통나무·바위 장애물 · 공중 트릭 */

const STAGES = [
  { name: '선셋 캐년', radius: 148, hills: 7, seed: 31, sky: 'sunset', par: 78 },
  { name: '레드 메사', radius: 160, hills: 9, seed: 47, sky: 'dusk', par: 88 },
  { name: '블루 리지', radius: 176, hills: 11, seed: 63, sky: 'dawn', par: 100 },
];

const SKIES = {
  sunset: {
    top: '#1d2b5e',
    mid: '#b98fa8',
    bottom: '#ffbe7e',
    sunColor: '#ffd39a',
    sunDir: [-0.45, 0.12, 1.0],
    sunSize: 1.4,
    clouds: 1.0,
    stars: 0.05,
    haze: 1.1,
  },
  dusk: {
    top: '#161a46',
    mid: '#7d5f8e',
    bottom: '#e8804f',
    sunColor: '#ffa86a',
    sunDir: [0.3, 0.08, 1.0],
    sunSize: 1.6,
    clouds: 0.8,
    stars: 0.25,
    haze: 1.2,
  },
  dawn: {
    top: '#16305e',
    mid: '#9fbcd8',
    bottom: '#ffdfb4',
    sunColor: '#fff0c8',
    sunDir: [-0.2, 0.1, -1.0],
    sunSize: 1.0,
    clouds: 0.7,
    stars: 0,
    haze: 0.9,
  },
};

export function makeOffroadCfg(stage = 0) {
  const st = STAGES[clamp(stage, 0, STAGES.length - 1)];
  return {
    id: 'offroad',
    title: '오프로드 랠리',
    rules: 'laps',
    laps: 1,
    parTime: st.par,
    seed: st.seed,
    theme: 'offroad',
    stage,
    stageName: st.name,
    trackWidth: 16,
    speedScale: 0.92,
    shadowSize: 66,
    objectiveLabel: '스테이지',
    startToast: `${st.name} 출발!`,
    clearTitle: `${st.name} 완주!`,
    dustColor: 0xc09a6a,
    loop: { radius: st.radius, a1: 0.28, a2: 0.13, p1: 2.4, p2: 1.1, hills: st.hills, seed: st.seed, controlPoints: 30 },
    ramps: [
      { f: 0.1, len: 10, h: 2.6, width: 11 },
      { f: 0.28, len: 9, h: 2.2, width: 9, lat: 3 },
      { f: 0.45, len: 11, h: 3.0, width: 12 },
      { f: 0.62, len: 9, h: 2.4, width: 9, lat: -3 },
      { f: 0.78, len: 10, h: 2.8, width: 11 },
    ],
    pads: [
      { f: 0.2, lat: -3 },
      { f: 0.55, lat: 2.5 },
      { f: 0.85, lat: 0 },
    ],
    checkpoints: [0.33, 0.66],
    world: {
      night: false,
      sky: SKIES[st.sky],
      fog: { color: 0xe0b48c, near: 190, far: 820 },
      sun: { color: 0xffd9b0, intensity: 3.3, pos: [-46, 40, 66], ambient: 1.0, sky: 0xa9c8ff, ground: 0x6b4a2c, flareSize: 280, flareColor: 0xffcf9a },
      groundTex: 'tex-sand.jpg',
      groundTint: 0xffffff,
      groundDisc: 0xc39a6e,
      panorama: st.sky === 'dawn' ? 'pano-hills-strip.jpg' : 'pano-desert-strip.jpg',
      panoTint: st.sky === 'dawn' ? 0xeaf2ff : 0xffe8cc,
      exposure: 1.05,
      lamps: false,
    },
    scenery: {
      trees: { count: 110, inner: 18, outer: 80, kinds: ['cactus', 'broadleaf', 'broadleaf'], tint: 0xd6c5a0, height: 9, minScale: 0.9, maxScale: 1.9 },
      roadside: { count: 150, spread: 18, tint: 0xd8bf8e },
      rocks: { count: 70, inner: 20, outer: 90, tint: 0xd0a67f, tex: 'tex-rock.jpg', minScale: 1.4, maxScale: 4.5 },
    },
  };
}

export class OffroadMode extends RaceMode {
  constructor(app, opts = {}) {
    super(app, makeOffroadCfg(opts.stage || 0));
    this.stage = this.cfg.stage;
  }

  setup() {
    const tr = this.track;
    const rnd = mulberry32(this.cfg.seed + 7);
    this.obstacles = [];
    const kinds = ['cone', 'barrel', 'log', 'rock'];

    const coneGeo = new THREE.ConeGeometry(0.34, 0.9, 10);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xff6a1f, roughness: 0.7 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.6 });
    const barrelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.95, 12);
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0xf2c33d, roughness: 0.55, metalness: 0.3 });

    for (let i = 0; i < 46; i++) {
      const kind = kinds[i % kinds.length];
      const s = ((i + 0.5) / 46) * tr.length + rnd() * 12;
      const lat = (rnd() - 0.5) * (tr.half * 1.5);
      const p = tr.point(s, lat);
      let mesh;
      if (kind === 'cone') {
        mesh = new THREE.Group();
        const c = new THREE.Mesh(coneGeo, coneMat);
        c.position.y = 0.45;
        c.castShadow = true;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.16, 10), bandMat);
        band.position.y = 0.55;
        mesh.add(c, band);
      } else if (kind === 'barrel') {
        mesh = new THREE.Group();
        const b = new THREE.Mesh(barrelGeo, barrelMat);
        b.position.y = 0.48;
        b.castShadow = true;
        mesh.add(b);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.04, 6, 14), bandMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.66;
        mesh.add(ring);
      } else if (kind === 'log') {
        mesh = new THREE.Group();
        const log = new THREE.Mesh(
          new THREE.CylinderGeometry(0.34, 0.34, 2.6, 10),
          new THREE.MeshStandardMaterial({ color: 0x5b4229, roughness: 0.95 })
        );
        log.rotation.z = Math.PI / 2;
        log.position.y = 0.34;
        log.castShadow = true;
        mesh.add(log);
      } else {
        mesh = rockMesh(0.85, 0x8a7b68);
        mesh.position.y = 0.3;
      }
      mesh.position.set(p.x, p.y + 0.02, p.z);
      mesh.rotation.y = rnd() * 6;
      this.scene.add(mesh);
      this.obstacles.push({ mesh, s, lat, kind, hit: false, spin: 0, vy: 0, y0: p.y });
    }

    // checkpoint gates
    this.gates = (this.cfg.checkpoints || []).map((f, i) => {
      const s = f * tr.length;
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb020, emissiveIntensity: 1.4, roughness: 0.4 });
      for (const sd of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6, 0.4), mat);
        post.position.set(sd * (tr.half + 1.6), 3, 0);
        g.add(post);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(tr.width + 4, 0.6, 0.4), mat);
      beam.position.y = 6;
      g.add(beam);
      const f0 = tr.frame(s);
      g.position.set(f0.p.x, f0.p.y, f0.p.z);
      g.rotation.y = f0.yaw;
      this.scene.add(g);
      return { mesh: g, s, done: false };
    });
    this.gateIdx = 0;
  }

  onBegin() {
    super.onBegin();
    this.ui.setObjective(`스테이지 ${this.stage + 1}`, '0%');
  }

  hudObjectives() {
    const pct = Math.round((this.s / this.L) * 100);
    this.ui.setObjective(`스테이지 ${this.stage + 1}`, `${clamp(pct, 0, 100)}%`);
  }

  modeTick(dt) {
    const tr = this.track;
    for (const o of this.obstacles) {
      const d = tr.delta(o.s, this.s);
      if (!o.hit && Math.abs(d) < 2.4 && Math.abs(o.lat - this.lat) < 1.9 && this.speed > 8) {
        o.hit = true;
        if (o.kind === 'cone' || o.kind === 'barrel') {
          o.spin = rand(-12, 12);
          o.vy = rand(6, 10);
          this.tricks += 150;
          this.ui.toast(`+150`, false, 500);
          this.fx.dustBurst(o.mesh.position.x, o.y0 + 0.4, o.mesh.position.z, 8, 0xb99a72);
          this.sound.thud(0.5);
          this.speed *= 0.94;
        } else {
          this.speed *= o.kind === 'rock' ? 0.62 : 0.72;
          this.shake.add(0.5);
          this.sound.thud(1);
          this.fx.sparkBurst(o.mesh.position.x, o.y0 + 0.5, o.mesh.position.z, 14, 0xffc46a);
          this.ui.hit();
        }
      }
      if (o.hit && o.vy !== 0) {
        o.vy -= 24 * dt;
        o.mesh.position.y += o.vy * dt;
        o.mesh.rotation.z += o.spin * dt;
        o.mesh.rotation.x += o.spin * 0.5 * dt;
        if (o.mesh.position.y < o.y0 - 1) {
          o.mesh.visible = false;
          o.vy = 0;
        }
      }
    }

    // checkpoints
    for (const g of this.gates) {
      if (g.done) continue;
      if (this.s > g.s && this.s < g.s + 30) {
        g.done = true;
        this.tricks += 300;
        this.ui.toast('체크포인트 +300', true, 900);
        this.sound.blip(880, 0.18, 'triangle', 0.12);
        this.fx.sparkBurst(this.yawPos.x, this.y + 1.5, this.yawPos.z, 24, 0x9fe8ff);
      }
    }
  }

  statsList() {
    return [
      ['기록', `${this.time.toFixed(1)}초`],
      ['공중 시간', `${this.totalAir.toFixed(1)}초`],
      ['트릭 보너스', this.tricks.toLocaleString()],
      ['최고 속도', `${Math.round(this.topSpeed)} km/h`],
    ];
  }

  recordExtra() {
    return { stage: this.stage, time: this.finishedRun ? +this.time.toFixed(1) : 0, topSpeed: Math.round(this.topSpeed) };
  }
}
