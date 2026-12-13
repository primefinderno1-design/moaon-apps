const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const REC_KEY = 'turbodrive.records.v1';

export function loadRecords() {
  try {
    return Object.assign({ highway: { best: 0, plays: 0 }, police: { best: 0, plays: 0 }, offroad: { best: 0, plays: 0 } }, JSON.parse(localStorage.getItem(REC_KEY) || '{}'));
  } catch (_) {
    return { highway: { best: 0, plays: 0 }, police: { best: 0, plays: 0 }, offroad: { best: 0, plays: 0 } };
  }
}
export function saveRecords(r) {
  try {
    localStorage.setItem(REC_KEY, JSON.stringify(r));
  } catch (_) {}
}

export class UI {
  constructor(app) {
    this.app = app;
    this.el = {
      lobby: $('#lobby'),
      hud: $('#hud'),
      fx: $('#fx'),
      flash: $('#flash'),
      vignette: $('#vignette'),
      speedNum: $('#speedNum'),
      spNeedle: $('#spNeedle'),
      spFill: $('#spFill'),
      spTicks: $('#spTicks'),
      nitroFill: $('#nitroFill'),
      nbar: $('.nbar'),
      objLabel: $('#objLabel'),
      objValue: $('#objValue'),
      coinValue: $('#coinValue'),
      drift: $('#driftReadout'),
      driftVal: $('#driftReadout b'),
      toast: $('#toast'),
      countdown: $('#countdown'),
      pause: $('#pause'),
      result: $('#result'),
      loading: $('#loading'),
      carName: $('#carName'),
      carSub: $('#carSub'),
      touch: $('#touch'),
      driftBtn: $('#driftBtn'),
      bestTotal: $('#bestTotal'),
      playCount: $('#playCount'),
      soundLabel: $('#soundLabel'),
      soundIcon: $('#soundIcon'),
      resKicker: $('#resKicker'),
      resTitle: $('#resTitle'),
      resStars: $('#resStars'),
      resScore: $('#resScore'),
      resStats: $('#resStats'),
      resBest: $('#resBest'),
      resNext: $('#nextStageBtn'),
      pauseStats: $('#pauseStats'),
    };
    this.buildTicks();
    this.toastTimer = 0;
  }

  buildTicks() {
    const g = this.el.spTicks;
    const cx = 100;
    const cy = 100;
    const r0 = 72;
    const r1 = 83;
    let html = '';
    for (let i = 0; i <= 12; i++) {
      const a = (-130 + (i * 260) / 12) * (Math.PI / 180);
      const x0 = cx + Math.sin(a) * r0;
      const y0 = cy - Math.cos(a) * r0;
      const x1 = cx + Math.sin(a) * r1;
      const y1 = cy - Math.cos(a) * r1;
      html += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" opacity="${i % 3 === 0 ? 0.85 : 0.35}"/>`;
      if (i % 3 === 0) {
        const ty = cy - Math.cos(a) * 60;
        const tx = cx + Math.sin(a) * 60;
        html += `<text x="${tx.toFixed(1)}" y="${(ty + 3).toFixed(1)}">${(i / 12) * 3 | 0}</text>`;
      }
    }
    g.innerHTML = html;
  }

  showLobby() {
    this.el.lobby.style.display = '';
    this.el.lobby.classList.add('show');
    this.el.hud.classList.add('hidden');
    this.el.pause.classList.add('hidden');
    this.el.result.classList.add('hidden');
    this.el.countdown.classList.add('hidden');
    this.el.fx.style.opacity = '0';
    this.el.nbar.classList.remove('full');
    this.setSpeed(0, 100);
    this.setNitro(0);
    document.body.classList.remove('playing');
  }

  showGame() {
    this.el.lobby.classList.remove('show');
    setTimeout(() => {
      if (!this.el.lobby.classList.contains('show')) this.el.lobby.style.display = 'none';
    }, 380);
    this.el.hud.classList.remove('hidden');
    this.el.hud.classList.add('opaque');
    this.el.fx.style.opacity = '0.9';
    this.el.pause.classList.add('hidden');
    this.el.result.classList.add('hidden');
    this.el.drift.classList.add('hidden');
    this.el.nbar.classList.remove('full');
    document.body.classList.add('playing');
    this.setObjective('거리', '0 m');
  }

  hideGame() {
    this.el.hud.classList.add('hidden');
    this.el.hud.classList.remove('opaque');
    this.el.fx.style.opacity = '0';
    document.body.classList.remove('playing');
  }

  setObjective(label, value) {
    this.el.objLabel.textContent = label;
    this.el.objValue.textContent = value;
  }
  setCoins(n) {
    this.el.coinValue.textContent = n;
  }
  setNitro(f) {
    this.el.nitroFill.style.width = `${Math.round(Math.max(0, Math.min(1, f)) * 100)}%`;
    this.el.nbar.classList.toggle('full', f >= 0.999);
  }
  setMeter(label, value, color) {
    const lab = document.querySelector('.nlabel');
    if (lab) lab.textContent = label;
    const f = this.el.nitroFill;
    f.style.width = `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;
    f.style.background = color || 'linear-gradient(90deg,#2a8bff,#4fd2ff 60%,#b6f0ff)';
    this.el.nbar.classList.remove('full');
  }
  setSpeed(kmh, max) {
    this.el.speedNum.textContent = Math.round(kmh);
    const p = Math.max(0, Math.min(1, kmh / max));
    this.el.spNeedle.style.transform = `rotate(${-130 + p * 260}deg)`;
    const total = (260 * Math.PI * 88) / 180;
    this.el.spFill.style.strokeDasharray = `${(p * total).toFixed(1)} 1000`;
  }
  setDrift(score) {
    if (score == null) {
      this.el.drift.classList.add('hidden');
    } else {
      this.el.drift.classList.remove('hidden');
      this.el.driftVal.textContent = Math.round(score);
    }
  }
  toast(text, gold = false, ms = 1200) {
    const t = this.el.toast;
    t.textContent = text;
    t.classList.toggle('gold', gold);
    t.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }
  countdown(text, go = false) {
    const c = this.el.countdown;
    c.classList.remove('hidden');
    const span = c.querySelector('span');
    span.textContent = text;
    span.classList.toggle('go', go);
    span.style.animation = 'none';
    void span.offsetWidth;
    span.style.animation = '';
  }
  hideCountdown() {
    this.el.countdown.classList.add('hidden');
  }
  showPause(stats) {
    this.el.pauseStats.innerHTML = stats.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
    this.el.pause.classList.remove('hidden');
    this.el.hud.classList.remove('opaque');
  }
  hidePause() {
    this.el.pause.classList.add('hidden');
    this.el.hud.classList.add('opaque');
  }
  showResult(o) {
    this.el.resKicker.textContent = o.kicker || 'RESULT';
    this.el.resTitle.textContent = o.title || '주행 완료';
    this.el.resStars.textContent = o.stars != null ? '★'.repeat(o.stars) + '☆'.repeat(Math.max(0, 3 - o.stars)) : '';
    this.el.resScore.textContent = Number(o.score || 0).toLocaleString();
    this.el.resStats.innerHTML = o.stats.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
    this.el.resBest.classList.toggle('hidden', !o.newBest);
    this.el.resNext.classList.toggle('hidden', !o.next);
    this.el.result.classList.remove('hidden');
    this.el.hud.classList.remove('opaque');
  }
  hideResult() {
    this.el.result.classList.add('hidden');
  }
  flash(color = '#fff', ms = 140) {
    const f = this.el.flash;
    f.style.background = color;
    f.style.opacity = '0.9';
    setTimeout(() => (f.style.opacity = '0'), ms);
  }
  hit() {
    const v = this.el.vignette;
    v.classList.add('hit');
    setTimeout(() => v.classList.remove('hit'), 220);
  }
  setLoading(on) {
    this.el.loading.classList.toggle('hidden', !on);
  }
  updateLobbyRecords(rec) {
    const total = (rec.highway.best || 0) + (rec.police.best || 0) + (rec.offroad.best || 0);
    this.el.bestTotal.textContent = total.toLocaleString();
    const plays = (rec.highway.plays || 0) + (rec.police.plays || 0) + (rec.offroad.plays || 0);
    this.el.playCount.textContent = plays;
    $$('.mc-best').forEach((el) => {
      const m = el.dataset.best;
      el.textContent = `최고 ${(rec[m]?.best || 0).toLocaleString()}`;
    });
  }
}

export const CAR_INFO = {
  sport: { name: '볼트 GT', sub: '하이퍼카 · 최고 320 km/h', speed: 92, grip: 80, power: 86 },
  police: { name: '인터셉터', sub: '경찰 세단 · 드리프트 특화', speed: 78, grip: 92, power: 74 },
  truck: { name: '타이탄 4×4', sub: '몬스터트럭 · 1.6m 타이어', speed: 66, grip: 62, power: 98 },
};

export const PAINTS = [
  { id: 0, color: 0xd21f2c, css: '#d21f2c', name: '크림슨' },
  { id: 1, color: 0x2b6bff, css: '#2b6bff', name: '코발트' },
  { id: 2, color: 0xe8ecf4, css: '#e8ecf4', name: '펄 화이트' },
  { id: 3, color: 0x19c37d, css: '#19c37d', name: '네온 그린' },
  { id: 4, color: 0x1a1d24, css: '#1a1d24', name: '미드나잇' },
];
