/* ═══════════════════════════════════════════════════════════════
   3D 캐릭터 꾸미기 공방 · studio.js
   파츠 고르기 · 살아 움직이는 포즈 · 고화질 카드 저장 · 보관함 · 광고
   ═══════════════════════════════════════════════════════════════ */
(function () {
'use strict';

var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var C = window.CHAR;
var NAT = window.CharacterStudio || null;
var Q = new URLSearchParams(location.search);
var ADTEST = /(^|[?&])adtip=1/.test(location.search);
var KEY = { st: 'cs1_state', col: 'cs1_col', vip: 'cs1_vip', snd: 'cs1_snd' };

/* ── 저장 ─────────────────────────────────────────────── */
function load(k, d) {
  try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; }
}
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

var S = C.normState(load(KEY.st, null));
var COL = load(KEY.col, []) || [];
var VIP = load(KEY.vip, []) || [];
var SND = load(KEY.snd, true) !== false;

/* ── 효과음 (WebAudio 합성) ────────────────────────────── */
var AC = null;
function ac() {
  if (!AC) {
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
  }
  if (AC && AC.state === 'suspended') { try { AC.resume(); } catch (e) {} }
  return AC;
}
function tone(f0, f1, dur, type, vol, delay) {
  var a = ac(); if (!a || !SND) return;
  var t = a.currentTime + (delay || 0);
  var o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, t);
  if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, hp) {
  var a = ac(); if (!a || !SND) return;
  var n = Math.floor(a.sampleRate * dur);
  var buf = a.createBuffer(1, n, a.sampleRate);
  var d = buf.getChannelData(0);
  for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  var src = a.createBufferSource(); src.buffer = buf;
  var f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 900;
  var g = a.createGain(); g.gain.value = vol || 0.16;
  src.connect(f); f.connect(g); g.connect(a.destination);
  src.start();
}
var SFX = {
  pop: function () { tone(660, 1040, 0.08, 'sine', 0.09); noise(0.03, 0.05, 2400); },
  tick: function () { tone(1500, 1500, 0.024, 'square', 0.03); },
  jump: function () { tone(300, 820, 0.18, 'sine', 0.09); },
  land: function () { tone(180, 90, 0.12, 'sine', 0.10); },
  heart: function () { tone(760, 980, 0.10, 'sine', 0.07); tone(980, 1240, 0.12, 'sine', 0.06, 0.09); },
  wink: function () { tone(1180, 1560, 0.06, 'triangle', 0.05); },
  shutter: function () { noise(0.05, 0.2, 1800); tone(1200, 700, 0.06, 'square', 0.06, 0.05); },
  unlock: function () { tone(660, 660, 0.10, 'sine', 0.08); tone(880, 880, 0.10, 'sine', 0.08, 0.10); tone(1320, 1320, 0.16, 'sine', 0.07, 0.20); },
  save: function () { tone(880, 880, 0.09, 'sine', 0.07); tone(1174, 1174, 0.12, 'sine', 0.06, 0.09); },
  nope: function () { tone(300, 220, 0.12, 'sawtooth', 0.05); }
};
function buzz(ms) {
  try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {}
  if (NAT && NAT.haptic) NAT.haptic();
}

/* ── 토스트 ───────────────────────────────────────────── */
var toastT = null;
function toast(msg) {
  var t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(function () { t.classList.remove('on'); }, 1900);
}

/* ── 무대 ─────────────────────────────────────────────── */
var stage = $('#stage'), fig = $('#fig');

function paint(anim) {
  /* cover: 무대 비율이 조금 달라져도(짧은 화면에서 높이가 줄 때) 장면이 빈칸 없이 꽉 차게 */
  fig.innerHTML = C.figure(S, { cover: true });
  if (anim) { fig.classList.remove('pop'); void fig.offsetWidth; fig.classList.add('pop'); }
}
var CSSP = document.createElement('style');
CSSP.textContent = '.fig.pop{animation:csPop .34s cubic-bezier(.2,1.5,.4,1)}@keyframes csPop{0%{transform:scale(.965)}60%{transform:scale(1.012)}100%{transform:scale(1)}}';
document.head.appendChild(CSSP);

/* 말풍선 */
var bubT = null;
function say(text, ms) {
  var b = $('#bubble');
  b.textContent = text;
  b.classList.add('on');
  clearTimeout(bubT);
  bubT = setTimeout(function () { b.classList.remove('on'); }, ms || 1700);
}

/* 이펙트 — 캐릭터(얼굴·상의)를 절대 가리지 않도록 무대 좌우 바깥 띠에서만 떠오른다 */
function fx(emoji, n, opts) {
  opts = opts || {};
  var box = $('#fx');
  for (var i = 0; i < n; i++) {
    var s = document.createElement('span');
    s.textContent = emoji;
    var left = (i % 2 === 0);
    var x = opts.x != null ? opts.x : (left ? 2 + Math.random() * 17 : 81 + Math.random() * 17);
    var y = opts.y != null ? opts.y : (26 + Math.random() * 42);
    s.style.left = x + '%';
    s.style.top = y + '%';
    s.style.fontSize = (opts.size || 18) + (Math.random() * 8) + 'px';
    s.style.setProperty('--rot', (Math.random() * 40 - 20) + 'deg');
    s.style.setProperty('--dx', (left ? -1 : 1) * (10 + Math.random() * 18) + 'px');
    s.style.animationDelay = (i * 90) + 'ms';
    box.appendChild(s);
    (function (el) { setTimeout(function () { el.remove(); }, 1700 + i * 90); })(s);
  }
}

/* ── 파츠 탭·그리드 ───────────────────────────────────── */
var CATS = [
  { k: 'hair', t: '헤어', em: '💇', view: 'head' },
  { k: 'eyes', t: '눈', em: '👀', view: 'head' },
  { k: 'mouth', t: '입', em: '👄', view: 'head' },
  { k: 'top', t: '상의', em: '👕', view: 'torso' },
  { k: 'bottom', t: '하의', em: '👖', view: 'legs' },
  { k: 'acc', t: '액세서리', em: '🎀', view: 'head' },
  { k: 'prop', t: '소품', em: '☕', view: 'bust' },
  { k: 'bg', t: '배경', em: '🖼', view: 'full' },
  { k: 'skin', t: '피부', em: '🎨', view: 'head' }
];
var cur = 'hair';

function isLocked(item) { return item.free === false && VIP.indexOf(item.id) < 0; }

function buildTabs() {
  var box = $('#tabs');
  box.innerHTML = '';
  CATS.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tab' + (c.k === cur ? ' on' : '');
    b.dataset.k = c.k;
    b.setAttribute('role', 'tab');
    b.innerHTML = '<span class="em">' + c.em + '</span>' + c.t;
    b.addEventListener('click', function () { selectTab(c.k); });
    box.appendChild(b);
  });
}

function selectTab(k) {
  cur = k;
  $$('#tabs .tab').forEach(function (b) { b.classList.toggle('on', b.dataset.k === k); });
  drawGrid();
  SFX.tick();
}

function drawGrid() {
  var cat = CATS.filter(function (c) { return c.k === cur; })[0];
  var list = cur === 'skin'
    ? C.SKINS.map(function (s) { return { id: s.id, name: s.name, hex: s.hex, free: true }; })
    : C.CATALOG[cur];
  var grid = $('#grid');
  grid.innerHTML = '';
  list.forEach(function (item) {
    var b = document.createElement('button');
    b.type = 'button';
    var locked = isLocked(item);
    b.className = 'chip' + (S[valKey(cur)] === item.id ? ' on' : '') + (item.free === false ? ' vip' : '');
    b.dataset.id = item.id;
    var st = Object.assign({}, S);
    st[valKey(cur)] = item.id;
    var view = cat.view;
    if (cur === 'bg') view = 'full';
    b.innerHTML = '<span class="thumb">' + C.figure(st, { view: view, noBg: cur !== 'bg' }) + '</span>' +
      (locked ? '<span class="lock">🔒</span>' : '') +
      '<span class="nm">' + item.name + '</span>';
    b.addEventListener('click', function () { pick(item.id); });
    grid.appendChild(b);
  });
  drawColors();
}

function valKey(k) {
  if (k === 'hair') return 'hair';
  if (k === 'skin') return 'skin';
  return k;
}

function drawColors() {
  var box = $('#colors');
  if (cur !== 'hair') { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = '';
  C.HAIRC.forEach(function (h) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sw' + (S.hairColor === h.id ? ' on' : '');
    b.style.background = h.hex;
    b.setAttribute('aria-label', h.name);
    b.addEventListener('click', function () {
      S.hairColor = h.id; persist(); paint(true); SFX.pop(); buzz(8);
      $$('#colors .sw').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
    });
    box.appendChild(b);
  });
}

function pick(id) {
  var cat = C.CATALOG[cur];
  var item = (cat || []).filter(function (p) { return p.id === id; })[0];
  if (!item) {
    if (cur === 'skin') { S.skin = id; persist(); paint(true); SFX.pop(); buzz(8); markChips(); }
    return;
  }
  if (isLocked(item)) {
    pendingLock = { cat: cur, id: id, name: item.name };
    openAd('unlock');
    return;
  }
  S[valKey(cur)] = id;
  persist();
  paint(true);
  markChips();
  SFX.pop(); buzz(8);
  if (cur === 'bg') say('배경을 바꿨어요', 1100);
}

function markChips() {
  $$('#grid .chip').forEach(function (b) { b.classList.toggle('on', b.dataset.id === S[valKey(cur)]); });
}

function persist() { save(KEY.st, S); }

/* ── 포즈 ─────────────────────────────────────────────── */
var poseT = null;
function pose(kind) {
  stage.classList.remove('play-wave', 'play-jump', 'play-heart', 'play-dance', 'play-wink');
  void stage.offsetWidth;
  stage.classList.add('play-' + kind);
  clearTimeout(poseT);
  var dur = kind === 'dance' ? 3200 : kind === 'wave' ? 1900 : kind === 'jump' ? 1000 : 1500;
  poseT = setTimeout(function () { stage.classList.remove('play-' + kind); }, dur);

  if (kind === 'wave') { say('안녕! 나랑 놀래?'); fx('✨', 4); tone(880, 1180, 0.12, 'sine', 0.06); buzz(10); }
  if (kind === 'jump') {
    say('폴짝!'); SFX.jump();
    setTimeout(function () { SFX.land(); }, 380);
    fx('💨', 3, { y: 62, size: 14 });
    buzz(14);
  }
  if (kind === 'heart') { say('오늘도 좋은 하루 💗'); fx('💗', 6, { size: 18 }); fx('💖', 3, { size: 14 }); SFX.heart(); buzz(12); }
  if (kind === 'dance') { say('신나게 한 판!'); fx('🎵', 4, { size: 16 }); fx('✨', 3); tone(520, 760, 0.2, 'triangle', 0.05); buzz(10); }
}

/* ── 랜덤 뽑기 ────────────────────────────────────────── */
function pickRandom(list) { return list[Math.floor(Math.random() * list.length)]; }
var rolling = false;
function randomize() {
  if (rolling) return;
  rolling = true;
  var keys = ['hair', 'eyes', 'mouth', 'top', 'bottom', 'acc', 'prop', 'bg'];
  var i = 0;
  var timer = setInterval(function () {
    var k = keys[i % keys.length];
    var pool = C.CATALOG[k].filter(function (p) { return !isLocked(p) && p.id !== 'none' || (k !== 'acc' && k !== 'prop' && p.id !== 'none'); });
    var item = pickRandom(C.CATALOG[k].filter(function (p) { return p.free !== false || VIP.indexOf(p.id) >= 0; }));
    S[valKey(k)] = item.id;
    if (i % 3 === 0) { S.hairColor = pickRandom(C.HAIRC).id; S.skin = pickRandom(C.SKINS).id; }
    paint(false);
    SFX.tick();
    i++;
    if (i > 16) {
      clearInterval(timer);
      rolling = false;
      persist();
      drawGrid();
      paint(true);
      SFX.unlock(); buzz(24);
      fx('✨', 8); fx('🎉', 3, { size: 22 });
      say('짜잔! 새 코디 완성');
    }
  }, 62);
}

/* ── 광고 ─────────────────────────────────────────────── */
var pendingLock = null;
var adMode = null;
var adBusy = false;

function adAvail() {
  if (ADTEST) return true;
  return !!(NAT && NAT.inToss && !NAT.adBlocked);
}
function inToss() { return !!(NAT && NAT.inToss); }

function openAd(mode, extra) {
  adMode = mode;
  if (mode === 'unlock') {
    $('#adTitle').textContent = pendingLock.name + ' 열기';
    $('#adDesc').textContent = '잠시 후 광고 1편(약 15초)이 재생돼요. 끝까지 보면 ' + pendingLock.name + '이(가) 영구히 열려요.';
    $('#adGoLabel').textContent = '광고 보고 해금하기';
    $('#adGoSub').textContent = '약 15초 · 한 번 보면 계속 써요';
  } else {
    $('#adTitle').textContent = '고화질 프로필 카드';
    $('#adDesc').textContent = '잠시 후 광고 1편(약 15초)이 재생돼요. 끝까지 보면 2160×2700 카드가 열려요.';
    $('#adGoLabel').textContent = '광고 보고 카드 받기';
    $('#adGoSub').textContent = '약 15초 · 무료 저장은 언제든 가능해요';
  }
  var ok = adAvail();
  $('#adNote').textContent = ok
    ? '광고를 끝까지 봐야 열려요. 광고가 뜨지 않으면 잠시 뒤 다시 시도해 주세요.'
    : '지금은 웹 미리보기라 광고가 재생되지 않아요. 토스 앱에서 열면 광고로 열 수 있어요.';
  $('#adGo').style.opacity = ok ? '1' : '.5';
  openSheet('ad');
}

function runAd() {
  if (adBusy) return;
  if (!adAvail()) { closeSheet('ad'); toast('토스 앱에서 광고로 열 수 있어요'); return; }
  adBusy = true;
  var label = $('#adGoLabel');
  var before = label.textContent;
  label.textContent = '광고 준비 중…';

  var done = function (ok) {
    adBusy = false;
    label.textContent = before;
    if (!ok) { toast('광고를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'); return; }
    sheetFrom = null;
    closeSheet('ad');
    SFX.unlock(); buzz([20, 40, 20]);
    if (adMode === 'unlock' && pendingLock) {
      VIP.push(pendingLock.id); save(KEY.vip, VIP);
      S[valKey(pendingLock.cat)] = pendingLock.id;
      persist();
      paint(true); drawGrid();
      fx('👑', 6, { size: 20 }); fx('✨', 6);
      say(pendingLock.name + ' 해금!');
      pendingLock = null;
    } else if (adMode === 'hq') {
      toast('고화질 카드를 만들고 있어요…');
      saveCard(true);
    }
  };

  if (ADTEST && !(NAT && NAT.showRewardAd && NAT.inToss)) {
    setTimeout(function () { done(true); }, 900);
    return;
  }
  try {
    NAT.showRewardAd(function (ok) { done(!!ok); });
  } catch (e) {
    adBusy = false; label.textContent = before;
    toast('광고를 불러오지 못했어요.');
  }
}

/* ── 시트 열고 닫기 ───────────────────────────────────── */
var openName = null;
var sheetFrom = null;
function openSheet(name) {
  var prev = openName;
  closeAll(true);
  sheetFrom = (name === 'ad' && prev && prev !== 'ad') ? prev : null;
  openName = name;
  $('#back' + cap(name)).classList.add('on');
  $('#sheet' + cap(name)).classList.add('on');
}
function closeSheet(name) {
  $('#back' + cap(name)).classList.remove('on');
  $('#sheet' + cap(name)).classList.remove('on');
  if (openName === name) openName = null;
  if (name === 'ad' && sheetFrom) {
    var back = sheetFrom;
    sheetFrom = null;
    openSheet(back);
  }
}
function closeAll(silent) {
  ['save', 'ad', 'col'].forEach(function (n) {
    $('#back' + cap(n)).classList.remove('on');
    $('#sheet' + cap(n)).classList.remove('on');
  });
  openName = null;
  if (!silent) sheetFrom = null;
}
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

/* ── 이름 ─────────────────────────────────────────────── */
var NAMES = ['몽글이', '코코', '솜사탕', '말랑이', '포근이', '단비', '보늬', '하늬', '노을이', '루루',
  '밤톨이', '복슬이', '달콤이', '도담이', '보라', '아롱이', '초코', '그루', '모모', '피오',
  '뽀득이', '반달이', '여울이', '새솔', '감자', '밤비', '호두', '찹쌀이', '솔잎', '구름이'];
function newName() { return NAMES[Math.floor(Math.random() * NAMES.length)]; }

/* ── 카드 만들기 ──────────────────────────────────────── */
function svgURL(svg) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function fmtDate(d) {
  d = d || new Date();
  return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate();
}

function buildCard(scale, fancy, name) {
  scale = scale || 1;
  var W = 1080 * scale, H = 1350 * scale, S1 = scale;
  var cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  var g = cv.getContext('2d');

  var bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, fancy ? '#FFF6E3' : '#FFF9EF');
  bg.addColorStop(0.55, fancy ? '#FBEBD3' : '#FAEFE0');
  bg.addColorStop(1, fancy ? '#F3DCC0' : '#F5E5D2');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  var rg = g.createRadialGradient(W * 0.5, H * 0.16, 0, W * 0.5, H * 0.16, W * 0.8);
  rg.addColorStop(0, 'rgba(255,255,255,.9)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);

  /* 장식 점 */
  g.fillStyle = fancy ? 'rgba(232,178,80,.28)' : 'rgba(232,150,120,.16)';
  for (var i = 0; i < 26; i++) {
    var px = (i * 137.5) % W, py = (i * 219.3) % H;
    g.beginPath(); g.arc(px, py, (i % 3 + 1) * 1.6 * S1, 0, 6.2832); g.fill();
  }

  var x = 60 * S1, y = 44 * S1, w = W - 120 * S1, h = w * (448 / 396), r = 40 * S1;

  /* 그림자 + 흰 프레임 */
  g.save();
  g.shadowColor = 'rgba(120,78,48,.28)'; g.shadowBlur = 34 * S1; g.shadowOffsetY = 14 * S1;
  g.fillStyle = '#FFFDF8';
  roundRect(g, x, y, w, h, r); g.fill();
  g.restore();

  var svg = C.figure(S, { view: 'card' });
  var img = new Image();
  img.onload = function () {
    g.save();
    roundRect(g, x + 7 * S1, y + 7 * S1, w - 14 * S1, h - 14 * S1, r - 5 * S1);
    g.clip();
    g.drawImage(img, x + 7 * S1, y + 7 * S1, w - 14 * S1, h - 14 * S1);
    g.restore();

    if (fancy) {
      g.save();
      g.lineWidth = 5 * S1;
      g.strokeStyle = 'rgba(226,176,80,.9)';
      roundRect(g, x + 2 * S1, y + 2 * S1, w - 4 * S1, h - 4 * S1, r);
      g.stroke();
      g.restore();
    }

    /* 하단 이름판 */
    var baseY = y + h;
    g.textAlign = 'center';
    g.fillStyle = '#4A3226';
    g.font = '800 ' + Math.round(56 * S1) + 'px "CS", system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
    g.fillText(name || '내 피규어', W / 2, baseY + 74 * S1);

    g.fillStyle = 'rgba(122,97,82,.8)';
    g.font = '600 ' + Math.round(26 * S1) + 'px "CS", system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
    g.fillText('CLAY FIGURE ATELIER  ·  ' + fmtDate(), W / 2, baseY + 118 * S1);

    cv.toBlob(function (blob) {
      if (blob) { cv._blob = blob; }
      cv._url = URL.createObjectURL(blob);
      if (cbDone) cbDone(cv);
    }, 'image/png');
  };
  img.onerror = function () { if (cbDone) cbDone(null); };
  var cbDone = null;
  var p = new Promise(function (res) { cbDone = res; });
  img.src = svgURL(svg);
  return p;
}

/* ── 저장 시트 ────────────────────────────────────────── */
var saveName = newName();
var previewURL = null;

function openSave() {
  saveName = newName();
  openSheet('save');
  $('#saveSub').textContent = saveName + ' · 내 피규어를 사진으로 남겨요.';
  $('#savePrev').innerHTML = '<div style="padding:26px;text-align:center;color:#A38D7C;font-size:12px">카드를 만드는 중…</div>';
  buildCard(0.52, false, saveName).then(function (cv) {
    if (!cv) { $('#savePrev').innerHTML = '<div style="padding:26px;text-align:center;color:#A38D7C;font-size:12px">미리보기를 만들지 못했어요</div>'; return; }
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = cv._url;
    $('#savePrev').innerHTML = '<img src="' + previewURL + '" alt="저장 미리보기">';
  });
  $('#optHq').querySelector('span.tx > span:last-child').textContent = adAvail()
    ? '2160×2700 · 광고 1편을 보면 열려요'
    : '2160×2700 · 토스 앱에서 광고로 열 수 있어요';
}

function fileName() {
  return 'character_' + fmtDate().replace(/\./g, '') + '_' + Math.random().toString(36).slice(2, 6) + '.png';
}
function download(cv) {
  if (!cv || !cv._blob) { toast('카드를 만들지 못했어요'); return; }
  var a = document.createElement('a');
  a.href = cv._url;
  a.download = fileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  SFX.save(); buzz(16);
  toast(inToss() ? '이미지를 길게 눌러 저장해 주세요' : '이미지를 저장했어요');
}
function share(cv) {
  if (!cv || !cv._blob) { toast('카드를 만들지 못했어요'); return; }
  var text = '내 클레이 피규어 ' + saveName + ' · 3D 캐릭터 꾸미기 공방\n' + location.href.split('?')[0];
  try {
    var file = new File([cv._blob], fileName(), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], text: text }).catch(function () {});
      SFX.save();
      return;
    }
  } catch (e) {}
  if (navigator.share) { navigator.share({ text: text }).catch(function () {}); return; }
  if (NAT && NAT.copy) { NAT.copy(text).then(function (ok) { toast(ok ? '링크를 복사했어요' : '공유를 지원하지 않아요'); }); return; }
  try {
    navigator.clipboard.writeText(text).then(function () { toast('링크를 복사했어요'); }, function () { toast('공유를 지원하지 않아요'); });
  } catch (e) { toast('공유를 지원하지 않아요'); }
}

function saveCard(hi) {
  buildCard(hi ? 2 : 1, !!hi, saveName).then(function (cv) {
    if (!cv) { toast('카드를 만들지 못했어요'); return; }
    download(cv);
  });
}

/* ── 보관함 ───────────────────────────────────────────── */
function addToCollection() {
  COL.unshift({ id: 'c' + Date.now().toString(36), s: Object.assign({}, S), name: saveName, ts: Date.now() });
  if (COL.length > 30) COL = COL.slice(0, 30);
  save(KEY.col, COL);
  drawCol();
  SFX.save(); buzz(14);
  toast('보관함에 담았어요');
}

function drawCol() {
  var box = $('#colGrid');
  box.innerHTML = '';
  $('#colEmpty').style.display = COL.length ? 'none' : 'block';
  COL.forEach(function (it) {
    var d = document.createElement('div');
    d.className = 'colitem';
    d.innerHTML = C.figure(C.normState(it.s), { view: 'bust' }) +
      '<div class="lb">' + (it.name || '내 피규어') + '</div>' +
      '<button class="del" type="button" aria-label="삭제">✕</button>';
    d.addEventListener('click', function (e) {
      if (e.target.classList.contains('del')) return;
      S = C.normState(it.s);
      persist(); paint(true); drawGrid();
      closeSheet('col');
      SFX.pop(); buzz(10);
      toast(it.name + ' 코디를 불러왔어요');
    });
    var del = d.querySelector('.del');
    del.addEventListener('click', function (e) {
      e.stopPropagation();
      if (del.dataset.armed !== '1') {
        del.dataset.armed = '1'; del.textContent = '?';
        setTimeout(function () { del.dataset.armed = ''; del.textContent = '✕'; }, 1800);
        return;
      }
      COL = COL.filter(function (x) { return x.id !== it.id; });
      save(KEY.col, COL); drawCol(); SFX.nope(); toast('보관함에서 지웠어요');
    });
    box.appendChild(d);
  });
}

/* ── 초기화 ───────────────────────────────────────────── */
function init() {
  buildTabs();
  drawGrid();
  paint(false);
  drawCol();

  $('#btnSound').classList.toggle('on', !SND);
  $('#btnSound').textContent = SND ? '🔊' : '🔇';
  $('#btnSound').addEventListener('click', function () {
    SND = !SND; save(KEY.snd, SND);
    this.textContent = SND ? '🔊' : '🔇';
    this.classList.toggle('on', !SND);
    if (SND) SFX.pop();
  });

  $$('.pose').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.id === 'btnRandom') { randomize(); return; }
      pose(b.dataset.pose);
    });
  });
  fig.addEventListener('click', function () { pose('wink'); say('간지럽다~', 900); SFX.wink(); });
  fig.style.cursor = 'pointer';

  $('#btnSave').addEventListener('click', openSave);
  $('#btnCol').addEventListener('click', function () { drawCol(); openSheet('col'); });
  $('#btnOpenCol').addEventListener('click', function () { drawCol(); openSheet('col'); });

  $('#optDown').addEventListener('click', function () { saveCard(false); });
  $('#optHq').addEventListener('click', function () { openAd('hq'); });
  $('#optKeep').addEventListener('click', addToCollection);
  $('#optShare').addEventListener('click', function () {
    buildCard(1, false, saveName).then(function (cv) { share(cv); });
  });

  $('#adGo').addEventListener('click', runAd);
  $('#adNo').addEventListener('click', function () { closeSheet('ad'); });

  $$('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () { closeSheet(b.dataset.close); });
  });
  ['save', 'ad', 'col'].forEach(function (n) {
    $('#back' + cap(n)).addEventListener('click', function () { closeSheet(n); });
  });

  /* 뒤로가기(토스) */
  if (NAT) {
    NAT.onBack = function () {
      if (openName) { closeAll(); return true; }
      if (stage.classList.contains('play-dance')) { stage.classList.remove('play-dance'); return true; }
      return false;
    };
  }

  /* 첫 인사 */
  setTimeout(function () { say('톡 눌러 봐! 나 인사할게', 2600); }, 700);

  if (NAT && NAT.preloadAd) try { NAT.preloadAd(); } catch (e) {}
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

/* 테스트/확인용 */
window.__CS = { S: function () { return S; }, pick: pick, pose: pose, build: buildCard, tab: selectTab };
})();
