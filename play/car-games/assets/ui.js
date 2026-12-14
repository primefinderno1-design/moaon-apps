const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const SAVE_KEY = 'turbodrive.save.v2';

/* ------------------------------------------------------------- car data */

export const CARS = [
  {
    id: 'sport',
    name: '레드 스팅어',
    sub: '밸런스 스포츠카 · 미드십 V8',
    price: 0,
    stats: { speed: 84, accel: 80, handling: 82, nitro: 76 },
    tag: 'BALANCED',
  },
  {
    id: 'formula',
    name: '골드 F1',
    sub: '초고속 레이서 · 오픈휠',
    price: 1400,
    stats: { speed: 98, accel: 96, handling: 70, nitro: 92 },
    tag: 'TOP SPEED',
  },
  {
    id: 'drifter',
    name: '네온 드리프터',
    sub: '드리프트 특화 쿠페 · 와이드바디',
    price: 900,
    stats: { speed: 76, accel: 82, handling: 98, nitro: 84 },
    tag: 'DRIFT',
  },
  {
    id: 'police',
    name: '인터셉터',
    sub: '경찰차 · 사이렌 · 푸시바',
    price: 0,
    stats: { speed: 80, accel: 78, handling: 88, nitro: 70 },
    tag: 'PURSUIT',
  },
  {
    id: 'monster',
    name: '빅풋 4×4',
    sub: '몬스터트럭 · 점프 · 충돌 강함',
    price: 1100,
    stats: { speed: 64, accel: 72, handling: 60, nitro: 64 },
    tag: 'OFFROAD',
  },
];

export const PAINTS = [
  { id: 0, color: 0xd21f2c, css: '#d21f2c', name: '크림슨' },
  { id: 1, color: 0xf0a92e, css: '#f0a92e', name: '골드' },
  { id: 2, color: 0x2b6bff, css: '#2b6bff', name: '코발트' },
  { id: 3, color: 0xeceff5, css: '#eceff5', name: '펄 화이트' },
  { id: 4, color: 0x19c37d, css: '#19c37d', name: '네온 그린' },
  { id: 5, color: 0x16181f, css: '#16181f', name: '미드나잇' },
  { id: 6, color: 0x8b2fd0, css: '#8b2fd0', name: '바이올렛' },
];

/* ---------------------------------------------------------------- save */

export function loadSave() {
  const base = {
    coins: 1500,
    unlocked: ['sport', 'formula', 'drifter', 'police', 'monster'],
    carId: 'sport',
    paints: {},
    records: {
      coast: { best: 0, plays: 0 },
      alpine: { best: 0, plays: 0 },
      desert: { best: 0, plays: 0 },
      highway: { best: 0, plays: 0 },
      police: { best: 0, plays: 0 },
      offroad: { best: 0, plays: 0 },
    },
    sound: undefined,
  };
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!raw) return base;
    return {
      ...base,
      ...raw,
      coins: Number.isFinite(raw.coins) ? raw.coins : base.coins,
      unlocked: Array.isArray(raw.unlocked) && raw.unlocked.length ? raw.unlocked : base.unlocked,
      records: { ...base.records, ...(raw.records || {}) },
      paints: raw.paints || {},
    };
  } catch (_) {
    return base;
  }
}

export function saveSave(s) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch (_) {}
}

export function carById(id) {
  return CARS.find((c) => c.id === id) || CARS[0];
}

export function powersFromStats(stats) {
  // stats (0..100) -> arcade physics numbers
  return {
    maxSpeed: 38 + (stats.speed / 100) * 27, // 38..65 m/s = 137..234 km/h
    accel: 9 + (stats.accel / 100) * 15,
    handling: stats.handling,
    nitro: stats.nitro,
  };
}

/* ------------------------------------------------------------------ UI */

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
      spRpm: $('#spRpm'),
      spTrack: $('#spTrack'),
      spRed: $('#spRed'),
      viewBtn: $('#viewBtn'),
      spTicks: $('#spTicks'),
      gearNum: $('#gearNum'),
      nitroFill: $('#nitroFill'),
      nbar: $('.nbar'),
      healthWrap: $('#healthWrap'),
      healthFill: $('#healthFill'),
      objLabel: $('#objLabel'),
      objValue: $('#objValue'),
      coinValue: $('#coinValue'),
      drift: $('#driftReadout'),
      driftVal: $('#driftReadout b'),
      comboVal: $('#comboVal'),
      rankBadge: $('#rankBadge'),
      rankNum: $('#rankNum'),
      lapTag: $('#lapTag'),
      minimap: $('#minimap'),
      toast: $('#toast'),
      countdown: $('#countdown'),
      pause: $('#pause'),
      result: $('#result'),
      loading: $('#loading'),
      carName: $('#carName'),
      carSub: $('#carSub'),
      carStrip: $('#carStrip'),
      paints: $('#paints'),
      touch: $('#touch'),
      driftBtn: $('#driftBtn'),
      bestTotal: $('#bestTotal'),
      playCount: $('#playCount'),
      coinBank: $('#coinBank'),
      soundLabel: $('#soundLabel'),
      soundIcon: $('#soundIcon'),
      resKicker: $('#resKicker'),
      resTitle: $('#resTitle'),
      resStars: $('#resStars'),
      resScore: $('#resScore'),
      resStats: $('#resStats'),
      resBest: $('#resBest'),
      resCoins: $('#resCoins'),
      resNext: $('#nextStageBtn'),
      pauseStats: $('#pauseStats'),
      stageHint: $('#stageHint'),
    };
    this.ctx = this.el.minimap.getContext('2d');
    this.buildCluster();
    this.toastTimer = 0;
    this.mapKey = null;
  }

  buildCluster() {
    const cx = 110;
    const cy = 110;
    const A0 = (-135 * Math.PI) / 180;
    const A1 = (135 * Math.PI) / 180;
    const arc = (r, a0, a1) => {
      const p0 = [cx + r * Math.sin(a0), cy - r * Math.cos(a0)];
      const p1 = [cx + r * Math.sin(a1), cy - r * Math.cos(a1)];
      const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
      return `M${p0[0].toFixed(2)} ${p0[1].toFixed(2)} A${r} ${r} 0 ${large} 1 ${p1[0].toFixed(2)} ${p1[1].toFixed(2)}`;
    };
    const R_SPEED = 97;
    const R_RPM = 80;
    this.cluster = {
      R_SPEED,
      R_RPM,
      lenSpeed: R_SPEED * (A1 - A0),
      lenRpm: R_RPM * (A1 - A0),
    };
    if (this.el.spTrack) this.el.spTrack.setAttribute('d', arc(R_SPEED, A0, A1));
    if (this.el.spRed) {
      const a = A0 + (A1 - A0) * 0.8;
      this.el.spRed.setAttribute('d', arc(R_SPEED, a, A1));
    }
    if (this.el.spFill) this.el.spFill.setAttribute('d', arc(R_SPEED, A0, A1));
    if (this.el.spRpm) this.el.spRpm.setAttribute('d', arc(R_RPM, A0, A1));

    const g = this.el.spTicks;
    let html = '';
    const N = 12;
    for (let i = 0; i <= N; i++) {
      const a = A0 + ((A1 - A0) * i) / N;
      const major = i % 3 === 0;
      const r0 = R_RPM - (major ? 10 : 5);
      const r1 = R_RPM + 2;
      const x0 = cx + Math.sin(a) * r0;
      const y0 = cy - Math.cos(a) * r0;
      const x1 = cx + Math.sin(a) * r1;
      const y1 = cy - Math.cos(a) * r1;
      html += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke-width="${major ? 2.4 : 1.4}" opacity="${major ? 0.8 : 0.3}"/>`;
      if (major) {
        const rx = cx + Math.sin(a) * (R_RPM - 24);
        const ry = cy - Math.cos(a) * (R_RPM - 24);
        html += `<text x="${rx.toFixed(1)}" y="${(ry + 4).toFixed(1)}">${Math.round((i * 300) / N)}</text>`;
      }
    }
    g.innerHTML = html;
  }

  /** @deprecated kept for older callers */
  buildTicks() {
    this.buildCluster();
  }

  /* -------------------------------------------------------- lobby bits */

  buildCarStrip(onPick) {
    const box = this.el.carStrip;
    box.innerHTML = '';
    for (const car of CARS) {
      const b = document.createElement('button');
      b.className = 'car-chip';
      b.dataset.car = car.id;
      b.innerHTML = `<span class="cc-name">${car.name}</span><span class="cc-tag">${car.tag}</span><span class="cc-lock"></span>`;
      b.addEventListener('click', () => onPick(car.id));
      box.appendChild(b);
    }
    this.chips = $$('.car-chip', box);
  }

  setGarage(save, car) {
    this.el.carName.textContent = car.name;
    this.el.carSub.textContent = car.sub;
    $('#barSpeed').style.width = `${car.stats.speed}%`;
    $('#barAccel').style.width = `${car.stats.accel}%`;
    $('#barHandling').style.width = `${car.stats.handling}%`;
    $('#barNitro').style.width = `${car.stats.nitro}%`;
    this.chips?.forEach((c) => {
      const id = c.dataset.car;
      c.classList.toggle('on', id === car.id);
      c.classList.remove('locked');
      const lock = $('.cc-lock', c);
      if (lock) lock.textContent = '';
    });
    this.el.coinBank.textContent = save.coins.toLocaleString();
  }

  buildPaints(activeIdx, onPick) {
    const box = this.el.paints;
    box.innerHTML = '';
    PAINTS.forEach((p, i) => {
      const b = document.createElement('button');
      b.className = 'sw' + (i === activeIdx ? ' on' : '');
      b.style.background = `radial-gradient(circle at 35% 28%, #ffffffcc, ${p.css} 52%, #00000088 100%)`;
      b.title = p.name;
      b.setAttribute('aria-label', p.name);
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        onPick(i);
      });
      box.appendChild(b);
    });
  }

  markPaint(idx) {
    $$('.sw', this.el.paints).forEach((b, i) => b.classList.toggle('on', i === idx));
  }

  showLobby() {
    this.el.lobby.style.display = '';
    this.el.lobby.classList.add('show');
    this.el.hud.classList.add('hidden');
    this.el.pause.classList.add('hidden');
    this.el.result.classList.add('hidden');
    this.el.countdown.classList.add('hidden');
    this.el.healthWrap.classList.add('hidden');
    this.el.fx.style.opacity = '0';
    this.el.nbar.classList.remove('full');
    this.setSpeed(0, 300);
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
    this.el.fx.style.opacity = '0.95';
    this.el.pause.classList.add('hidden');
    this.el.result.classList.add('hidden');
    this.el.drift.classList.add('hidden');
    this.el.nbar.classList.remove('full');
    this.el.rankBadge.classList.remove('hidden');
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
  showHealth(on) {
    this.el.healthWrap.classList.toggle('hidden', !on);
  }
  setHealth(f) {
    const v = Math.max(0, Math.min(1, f));
    this.el.healthFill.style.width = `${Math.round(v * 100)}%`;
    this.el.healthFill.style.background =
      v > 0.5
        ? 'linear-gradient(90deg,#37e0a0,#9dffd0)'
        : v > 0.25
        ? 'linear-gradient(90deg,#ffb347,#ffd98a)'
        : 'linear-gradient(90deg,#ff3d5e,#ff8a9c)';
  }
  setGear(gear, rpm) {
    this.el.gearNum.textContent = gear;
    const total = this.cluster.lenRpm;
    const p = Math.max(0, Math.min(1, rpm));
    this.el.spRpm.style.strokeDasharray = `${(p * total).toFixed(1)} 1000`;
  }
  setSpeed(kmh, max) {
    this.el.speedNum.textContent = Math.round(kmh);
    const p = Math.max(0, Math.min(1, kmh / max));
    this.el.spNeedle.style.transform = `rotate(${-135 + p * 270}deg)`;
    const total = this.cluster.lenSpeed;
    this.el.spFill.style.strokeDasharray = `${(p * total).toFixed(1)} 1000`;
  }
  setView(mode) {
    const b = this.el.viewBtn?.querySelector('b');
    if (b) b.textContent = mode === 'cockpit' ? '차 안' : '차 밖';
  }
  setDrift(score, combo) {
    if (score == null) {
      this.el.drift.classList.add('hidden');
    } else {
      this.el.drift.classList.remove('hidden');
      this.el.driftVal.textContent = Math.round(score).toLocaleString();
      if (this.el.comboVal) this.el.comboVal.textContent = `x${(combo || 1).toFixed(1)}`;
    }
  }
  setRank(pos, total) {
    if (!total) {
      this.el.rankBadge.classList.add('hidden');
      return;
    }
    this.el.rankBadge.classList.remove('hidden');
    this.el.rankNum.textContent = pos;
  }
  setLap(cur, total) {
    this.el.lapTag.textContent = `LAP ${cur}/${total}`;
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
    this.el.resCoins.textContent = `◎ +${o.coins || 0} 코인 적립`;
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
    let total = 0;
    let plays = 0;
    for (const k of Object.keys(rec)) {
      total += rec[k]?.best || 0;
      plays += rec[k]?.plays || 0;
    }
    this.el.bestTotal.textContent = total.toLocaleString();
    this.el.playCount.textContent = plays;
    $$('.tc-best').forEach((el) => {
      const m = el.dataset.best;
      const b = rec[m]?.best || 0;
      el.textContent = b ? `최고 ${b.toLocaleString()}` : '';
    });
  }

  /* ------------------------------------------------------------ minimap */

  updateMinimap(track, s, lat) {
    const c = this.el.minimap;
    const ctx = this.ctx;
    const W = c.width;
    const H = c.height;
    const key = track;
    if (this.mapKey !== key) {
      this.mapKey = key;
      const pts = track.minimapPoints(110);
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const [x, z] of pts) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
      }
      const pad = 16;
      const sw = W - pad * 2;
      const sh = H - pad * 2;
      const sc = Math.min(sw / (maxX - minX || 1), sh / (maxZ - minZ || 1));
      const ox = pad + (sw - (maxX - minX) * sc) / 2;
      const oy = pad + (sh - (maxZ - minZ) * sc) / 2;
      this.mapPts = pts.map(([x, z]) => [ox + (x - minX) * sc, oy + (z - minZ) * sc]);
    }
    ctx.clearRect(0, 0, W, H);
    const pts = this.mapPts;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(6,10,18,0.72)';
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140,196,255,0.75)';
    ctx.lineWidth = 4;
    ctx.stroke();
    // start line
    const s0 = pts[0];
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(s0[0], s0[1], 3.4, 0, Math.PI * 2);
    ctx.fill();
    // car dot
    const i = Math.floor((track.wrap(s) / track.length) * pts.length) % pts.length;
    const p = pts[i];
    ctx.beginPath();
    ctx.arc(p[0], p[1], 5.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(80,220,255,0.35)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p[0], p[1], 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#7ff0ff';
    ctx.fill();
  }
}
