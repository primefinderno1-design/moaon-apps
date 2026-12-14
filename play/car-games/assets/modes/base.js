import * as THREE from '../../libs/three.module.min.js';
import { Shake } from '../core/engine.js';
import { disposeScene } from '../core/util.js';
import { disposal } from '../core/tex.js';

export class BaseMode {
  constructor(app) {
    this.app = app;
    this.ui = app.ui;
    this.sound = app.sound;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 3200);
    this.state = 'idle';
    this.time = 0;
    this.shake = new Shake();
    this.fxIntensity = 0;
    this.cd = 0;
    this.cdLast = 99;
    this.stage = 0;
  }

  begin() {
    this.state = 'countdown';
    this.cd = 3.05;
    this.cdLast = 99;
    this.ui.hideCountdown();
    this.sound.startEngine();
    this.onBegin?.();
  }

  update(dt) {
    if (this.state === 'paused' || this.state === 'over') {
      this.onPausedTick?.(dt);
      return;
    }
    if (this.state === 'countdown') {
      this.cd -= dt;
      const n = Math.ceil(this.cd);
      if (n !== this.cdLast) {
        this.cdLast = n;
        if (n > 0) {
          this.ui.countdown(String(n));
          this.sound.countdown(n);
        } else if (n > -1) {
          this.ui.countdown('GO', true);
          this.sound.countdown(0);
        }
      }
      this.onCountdown?.(dt);
      if (this.cd <= -0.35) {
        this.state = 'run';
        this.ui.hideCountdown();
        this.time = 0;
        this.onRun?.();
      }
      return;
    }
    this.time += dt;
    this.tick(dt);
    const s = this.shake.update(dt);
    if (s.x || s.y) {
      this.camera.position.x += s.x * 0.5;
      this.camera.position.y += s.y * 0.5;
      this.camera.rotation.z += s.roll;
    }
  }

  tick(dt) {}

  pause(auto = false) {
    if (this.state !== 'run' && this.state !== 'countdown') return;
    this.prevState = this.state;
    this.state = 'paused';
    this.ui.showPause(this.summary());
    this.sound.stopEngine();
    this.app.speedLines.clear();
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = this.prevState === 'countdown' ? 'countdown' : 'run';
    this.ui.hidePause();
    this.sound.startEngine();
  }

  summary() {
    return [];
  }

  finish(o) {
    if (this.state === 'over') return;
    this.state = 'over';
    const score = Math.round(o.score || 0);
    const newBest = this.app.record(this.name, score, this.recordExtra ? this.recordExtra() : {});
    this.ui.showResult({
      kicker: o.kicker || 'RESULT',
      title: o.title || '주행 완료',
      score,
      stars: o.stars,
      stats: o.stats || [],
      coins: this.app.lastCoins || 0,
      newBest: newBest && score > 0,
      next: !!o.next,
    });
    this.sound.stopEngine();
    this.sound.siren(false);
    this.fxIntensity = 0;
    if (newBest && score > 0) this.sound.fanfare();
    this.ui.setDrift(null);
  }

  showDriftButton(on) {
    const el = document.getElementById('driftBtn');
    if (el) el.classList.toggle('hidden', !on);
  }

  setProj(proj) {
    this.particleFields?.forEach((f) => f.setProj(proj));
  }

  resize(w, h) {
    this.camera.aspect = w / h;
    this.portrait = h > w;
    this.camera.updateProjectionMatrix();
    this.onResize?.(w, h);
  }

  dispose() {
    this.sound.stopEngine();
    this.sound.siren(false);
    this.app.ui.setDrift(null);
    this.showDriftButton(false);
    this.app.fxIntensity = 0;
    this.particleFields?.forEach((f) => {
      f.points.geometry.dispose();
      f.mat.dispose();
    });
    try {
      disposeScene(this.scene);
    } catch (e) {
      console.warn(e);
    }
    try {
      this.env?.dispose?.();
    } catch (_) {}
    this.env = null;
    // cached photos were part of this scene; drop them so the next scene
    // re-uploads fresh bitmaps instead of growing GPU memory per mode
    try {
      disposal();
    } catch (_) {}
  }
}

export const lerpAngle = (a, b, t) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

export const fmt = {
  m: (v) => `${Math.round(v).toLocaleString()} m`,
  s: (v) => `${v.toFixed(1)}초`,
  kmh: (v) => `${Math.round(v)}`,
};
