// Procedural Web Audio engine: engine note, tyres, nitro, impacts, coins.
const KEY = 'turbodrive.sound';

export class Sound {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.muted = localStorage.getItem(KEY) === 'off';
    this.engineOn = false;
    this.target = { rpm: 0, load: 0.2, speed: 0 };
    this.nodes = {};
  }

  ensure() {
    if (this.ready) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.85;
    this.master.connect(ctx.destination);

    // --- engine: warm saw + triangle body under a soft lowpass, plus sub sine
    const eg = ctx.createGain();
    eg.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 520;
    lp.Q.value = 1.2;
    const dist = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = (i / 1023) * 2 - 1;
      curve[i] = Math.tanh(x * 1.15) * 0.72;
    }
    dist.curve = curve;
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    const g1 = ctx.createGain();
    g1.gain.value = 0.34;
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    const g2 = ctx.createGain();
    g2.gain.value = 0.2;
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    const gs = ctx.createGain();
    gs.gain.value = 0.66;

    osc1.connect(g1).connect(dist);
    osc2.connect(g2).connect(dist);
    sub.connect(gs).connect(dist);
    dist.connect(lp).connect(eg).connect(this.master);
    osc1.start();
    osc2.start();
    sub.start();

    // --- tyre screech: band-passed noise
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2100;
    bp.Q.value = 1.6;
    const ng = ctx.createGain();
    ng.gain.value = 0;
    src.connect(bp).connect(ng).connect(this.master);
    src.start();

    // --- wind / road roar
    const src2 = ctx.createBufferSource();
    src2.buffer = buf;
    src2.loop = true;
    const lp2 = ctx.createBiquadFilter();
    lp2.type = 'lowpass';
    lp2.frequency.value = 420;
    const wg = ctx.createGain();
    wg.gain.value = 0;
    src2.connect(lp2).connect(wg).connect(this.master);
    src2.start();

    // --- nitro hiss
    const src3 = ctx.createBufferSource();
    src3.buffer = buf;
    src3.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1400;
    const bg = ctx.createGain();
    bg.gain.value = 0;
    src3.connect(hp).connect(bg).connect(this.master);
    src3.start();

    this.nodes = { eg, lp, osc1, osc2, sub, ng, bp, wg, bg, src3 };
    this.ready = true;
    if (this.engineOn) eg.gain.setTargetAtTime(0.075, ctx.currentTime, 0.2);
  }

  setMuted(m) {
    this.muted = m;
    localStorage.setItem(KEY, m ? 'off' : 'on');
    if (this.ready) this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.05);
  }

  startEngine() {
    this.ensure();
    if (!this.ready) return;
    this.engineOn = true;
    this.nodes.eg.gain.setTargetAtTime(0.07, this.ctx.currentTime, 0.3);
  }

  stopEngine() {
    this.engineOn = false;
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.nodes.eg.gain.setTargetAtTime(0, t, 0.12);
    this.nodes.ng.gain.setTargetAtTime(0, t, 0.1);
    this.nodes.wg.gain.setTargetAtTime(0, t, 0.12);
    this.nodes.bg.gain.setTargetAtTime(0, t, 0.08);
  }

  /** rpm 0..1, throttle 0..1, speed 0..1, screech 0..1, nitro 0..1 */
  update(rpm, throttle, speed, screech = 0, nitro = 0) {
    if (!this.ready || !this.engineOn) return;
    const t = this.ctx.currentTime;
    const n = this.nodes;
    const base = 40 + rpm * 118;
    n.osc1.frequency.setTargetAtTime(base, t, 0.06);
    n.osc2.frequency.setTargetAtTime(base * 1.005, t, 0.06);
    n.sub.frequency.setTargetAtTime(base * 0.5, t, 0.07);
    n.lp.frequency.setTargetAtTime(300 + rpm * 1150 + throttle * 260, t, 0.07);
    n.eg.gain.setTargetAtTime(0.052 + throttle * 0.028 + speed * 0.016, t, 0.09);
    n.ng.gain.setTargetAtTime(screech * 0.1, t, 0.05);
    n.wg.gain.setTargetAtTime(speed * 0.05, t, 0.15);
    n.bg.gain.setTargetAtTime(nitro * 0.09, t, 0.08);
  }

  /** gentle, rounded tone (no square-wave beeps) */
  tone(freq, dur = 0.2, vol = 0.085, type = 'sine', attack = 0.035) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    lp.Q.value = 0.6;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(lp).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  blip(freq = 440, dur = 0.09, type = 'sine', vol = 0.1) {
    this.tone(freq, dur, vol, type, 0.012);
  }

  coin() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    [1180, 1760].forEach((f, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t + i * 0.055);
      g.gain.setValueAtTime(0, t + i * 0.055);
      g.gain.linearRampToValueAtTime(0.1, t + i * 0.055 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.055 + 0.22);
      o.connect(g).connect(this.master);
      o.start(t + i * 0.055);
      o.stop(t + i * 0.055 + 0.24);
    });
  }

  boost() {
    if (!this.ready) return;
    this.noiseBurst(0.55, 700, 2600, 0.1);
    this.tone(210, 0.32, 0.05, 'triangle', 0.05);
  }

  crash(strength = 1) {
    if (!this.ready) return;
    this.noiseBurst(0.28 + strength * 0.2, 2400, 260, 0.3 * strength);
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.4);
    g.gain.setValueAtTime(0.34 * strength, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.5);
  }

  thud(strength = 1) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(96, t);
    o.frequency.exponentialRampToValueAtTime(30, t + 0.28);
    g.gain.setValueAtTime(0.3 * strength, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.32);
    this.noiseBurst(0.2, 700, 200, 0.12 * strength);
  }

  noiseBurst(dur = 0.3, f0 = 1200, f1 = 300, vol = 0.2) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(f0, t);
    bp.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);
    bp.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp).connect(g).connect(this.master);
    s.start(t);
    s.stop(t + dur + 0.05);
  }

  /** police two-tone siren, continuous */
  siren(on) {
    this.ensure();
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    if (on && !this.sirenNodes) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = 760;
      g.gain.value = 0;
      const lfo = this.ctx.createOscillator();
      const lg = this.ctx.createGain();
      lfo.type = 'square';
      lfo.frequency.value = 1.9;
      lg.gain.value = 180;
      lfo.connect(lg).connect(o.frequency);
      o.connect(g).connect(this.master);
      o.start();
      lfo.start();
      g.gain.setTargetAtTime(0.035, t, 0.3);
      this.sirenNodes = { o, g, lfo };
    } else if (!on && this.sirenNodes) {
      this.sirenNodes.g.gain.setTargetAtTime(0, t, 0.2);
      const n = this.sirenNodes;
      setTimeout(() => {
        try {
          n.o.stop();
          n.lfo.stop();
        } catch (_) {}
      }, 600);
      this.sirenNodes = null;
    }
  }

  countdown(n) {
    // soft marimba-like cues: low warm tones, a gently swelled chord on GO
    if (n > 0) {
      const f = n === 3 ? 349.2 : n === 2 ? 392 : 440;
      this.tone(f, 0.34, 0.07, 'sine', 0.02);
      this.tone(f * 2, 0.22, 0.026, 'triangle', 0.02);
    } else {
      [523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, 0.62, 0.052, 'sine', 0.06 + i * 0.01));
      this.tone(261.63, 0.7, 0.05, 'triangle', 0.05);
    }
  }

  fanfare() {
    if (!this.ready) return;
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.5, 0.062, 'sine', 0.03), i * 130));
  }
}
