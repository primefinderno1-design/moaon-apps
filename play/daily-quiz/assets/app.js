/* ─────────────────────────────────────────────────────────────
   하루 5문제 상식 퀴즈 · 앱 로직
   ───────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var Q = (window.DQ_QUESTIONS || []).slice();
  var CATS = window.DQ_CATS || [];
  var Nat = window.DailyQuiz || null;
  var FORCE_GATE = /[?&]adtip=1(&|=|$)/.test(location.search);
  var FORCE_DATE = (location.search.match(/[?&]date=(\d{4}-\d{2}-\d{2})/) || [])[1] || null;
  var RESET = /[?&]reset=1(&|=|$)/.test(location.search);

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var PER_Q_SEC = 30;
  var TIERS = [
    { xp: 0, name: '두뇌 새싹', lv: 1 },
    { xp: 120, name: '상식 수집가', lv: 2 },
    { xp: 380, name: '지식 탐험가', lv: 3 },
    { xp: 800, name: '두뇌 박사', lv: 4 },
    { xp: 1500, name: '상식 마스터', lv: 5 },
    { xp: 2600, name: '두뇌 랩장', lv: 6 }
  ];
  var TOP_PCT = [95, 86, 68, 42, 18, 4];
  var TIPS = [
    '오늘도 5문제, 가볍게 시작해요!',
    '틀려도 괜찮아요. 해설이 진짜 상식이에요.',
    '연속으로 맞히면 콤보 보너스가 붙어요.',
    '매일 0시에 새 5문제가 열려요.',
    '분야별 레이더로 약한 곳을 찾아보세요.'
  ];

  /* ── 날짜 ─────────────────────────────────────────────── */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseKey(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function shiftKey(k, n) { var d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
  var REAL_TODAY = keyOf(new Date());
  var TODAY = FORCE_DATE || REAL_TODAY;
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function labelOf(k) {
    var d = parseKey(k);
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일';
  }
  function shortOf(k) {
    var d = parseKey(k);
    return (d.getMonth() + 1) + '.' + d.getDate();
  }

  /* ── 저장 ─────────────────────────────────────────────── */
  var KEY = 'dq-v1';
  var S = {
    days: {}, wrong: {}, stat: { asked: 0, ok: 0, cat: {} },
    pts: 0, bestCombo: 0, streak: { last: '', count: 0, best: 0 },
    sound: true, seen: {}, plays: 0
  };
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          Object.keys(S).forEach(function (k) { if (o[k] !== undefined) S[k] = o[k]; });
        }
      }
    } catch (e) {}
    if (!S.stat.cat) S.stat.cat = {};
    CATS.forEach(function (c) { if (!S.stat.cat[c.key]) S.stat.cat[c.key] = { a: 0, o: 0 }; });
    if (RESET) {
      try { localStorage.removeItem(KEY); } catch (e) {}
      try {
        var u = new URL(location.href);
        u.searchParams.delete('reset');
        location.replace(u.pathname + (u.search || '') + u.hash);
      } catch (e) { location.replace(location.pathname); }
      return;
    }
  }
  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    }, 120);
  }

  /* ── 시드 난수 ─────────────────────────────────────────── */
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffled(arr, seed) {
    var a = arr.slice(), r = rng(seed);
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function byId(id) {
    for (var i = 0; i < Q.length; i++) if (Q[i].id === id) return Q[i];
    return null;
  }
  function catMeta(k) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].key === k) return CATS[i];
    return { key: k, short: k, glyph: '·', color: '#F6C86B' };
  }
  function catColor(k) { return catMeta(k).color; }

  /* 오늘의 5문제 (분야별 1문제, 날짜 시드 고정) */
  function dailyIds(date) {
    return CATS.map(function (c) {
      var pool = Q.filter(function (q) { return q.cat === c.key; });
      var r = rng(hash('dq|' + date + '|' + c.key));
      return pool[Math.floor(r() * pool.length)].id;
    });
  }
  function optionOrder(q, seedKey) {
    return shuffled(q.o.map(function (_, i) { return i; }), hash('o|' + seedKey + '|' + q.id));
  }

  /* ── 효과음 ───────────────────────────────────────────── */
  var AC = null, soundOn = true;
  function ac() {
    if (!soundOn) return null;
    try {
      if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); }
      if (AC.state === 'suspended') AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function tone(freq, start, dur, type, vol) {
    var c = ac(); if (!c) return;
    try {
      var t0 = c.currentTime + (start || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.16, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) {}
  }
  function sfxTap() { tone(680, 0, 0.07, 'triangle', 0.07); }
  function sfxCorrect(combo) {
    var base = 1 + Math.min(combo - 1, 4) * 0.06;
    tone(880 * base, 0, 0.16, 'sine', 0.16);
    tone(1174 * base, 0.08, 0.2, 'sine', 0.15);
    tone(1568 * base, 0.17, 0.3, 'sine', 0.13);
    tone(2349 * base, 0.19, 0.22, 'triangle', 0.05);
  }
  function sfxWrong() {
    tone(196, 0, 0.2, 'sawtooth', 0.1);
    tone(146, 0.07, 0.28, 'sawtooth', 0.09);
    tone(110, 0.16, 0.3, 'triangle', 0.08);
  }
  function sfxTick() { tone(1180, 0, 0.06, 'square', 0.05); }
  function sfxFinish() {
    var notes = [523, 659, 784, 1046];
    notes.forEach(function (f, i) { tone(f, i * 0.11, 0.34, 'sine', 0.13); tone(f / 2, i * 0.11, 0.4, 'triangle', 0.05); });
    tone(1318, 0.5, 0.7, 'sine', 0.11);
    tone(1568, 0.56, 0.6, 'sine', 0.07);
  }
  function haptic(kind) {
    try { if (Nat && Nat.haptic) Nat.haptic(kind); } catch (e) {}
    try {
      if (navigator.vibrate) {
        if (kind === 'success') navigator.vibrate([12, 40, 18]);
        else if (kind === 'error') navigator.vibrate([28, 50, 28]);
        else navigator.vibrate(10);
      }
    } catch (e) {}
  }

  /* ── 화면 상태 ────────────────────────────────────────── */
  var UI = {
    sheet: null,           // 열린 시트 id
    pendingResult: false,  // 광고 게이트 대기
    hintFor: null,
    reviveCb: null,
    shareURL: '',
    shareText: ''
  };
  var SS = null;           // 진행 중 세션
  var ORDER = [];          // 현재 문제 보기 순서(원본 index)
  var locked = false;
  var timer = null;
  var startedAt = 0;
  var ticked = {};

  /* ── 공통 UI ──────────────────────────────────────────── */
  var toastEl = $('#toast'), toastTimer = null;
  function toast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, ms || 2100);
  }
  function show(id) {
    var el = $(id);
    if (!el) return;
    el.hidden = false;
    UI.sheet = id;
  }
  function hide(id) {
    var el = $(id);
    if (el) el.hidden = true;
    if (UI.sheet === id) UI.sheet = null;
  }
  function hideSheets() {
    ['#shareBack', '#hintBack', '#reviveBack', '#fbBack'].forEach(function (id) { hide(id); });
  }
  function openSheet(id) {
    if (id === '#fbBack') { show(id); return; }
    show(id);
  }

  /* ── 홈 렌더 ──────────────────────────────────────────── */
  function tierInfo(pts) {
    var t = TIERS[0], next = null;
    for (var i = 0; i < TIERS.length; i++) {
      if (pts >= TIERS[i].xp) { t = TIERS[i]; next = TIERS[i + 1] || null; }
    }
    var span = next ? next.xp - t.xp : 1;
    var pct = next ? Math.min(0.999, (pts - t.xp) / span) : 1;
    return { tier: t, next: next, pct: pct };
  }
  function ageOf() {
    if (S.stat.asked < 5) return 24;
    var acc = S.stat.ok / S.stat.asked;
    return Math.max(22, Math.min(57, Math.round(22 + acc * 30 + Math.min(5, Math.floor(S.stat.asked / 40)))));
  }
  function catAcc(k) {
    var c = S.stat.cat[k] || { a: 0, o: 0 };
    return c.a ? c.o / c.a : 0;
  }

  function renderHome() {
    $('#todayLabel').textContent = labelOf(TODAY);
    var streak = S.streak.count || 0;
    var hs = $('#heroStreak');
    hs.innerHTML = streak
      ? '<span class="flame">🔥</span><b>' + streak + '</b>일째'
      : '<span class="flame">🔥</span>오늘 시작';

    var day = S.days[TODAY];
    var done = day && day.done;
    var progress = day && day.picks ? Object.keys(day.picks).length : 0;
    var ids = (day && day.ids) || dailyIds(TODAY);

    /* 반지 */
    var ringLen = 116.2;
    var ring = $('#todayRingFill');
    ring.style.strokeDasharray = ringLen;
    ring.style.strokeDashoffset = ringLen * (1 - progress / 5);
    $('#todayRingTxt').textContent = progress + '/5';

    /* 카테고리 핍 */
    var pips = $('#catPips');
    pips.innerHTML = '';
    ids.forEach(function (id, i) {
      var q = byId(id); if (!q) return;
      var m = catMeta(q.cat);
      var li = document.createElement('li');
      var answered = day && day.picks && day.picks[i];
      li.style.setProperty('--c', m.color);
      if (answered) li.className = 'done';
      li.innerHTML = '<span class="cp-glyph">' + m.glyph + '</span><span class="cp-name">' + m.short + '</span>';
      pips.appendChild(li);
    });

    if (done) {
      $('#todayKicker').textContent = '오늘의 5문제 · 완료';
      $('#todayTitle').textContent = '오늘 두뇌 점검 끝!';
      $('#btnStartTxt').textContent = '오늘 결과 다시 보기';
      $('#todayFoot').textContent = '새 5문제는 내일 0시에 열려요';
    } else if (progress > 0) {
      $('#todayKicker').textContent = '오늘의 5문제 · 진행 중';
      $('#todayTitle').textContent = '이어서 풀면 ' + (5 - progress) + '문제 남았어요';
      $('#btnStartTxt').textContent = '이어서 풀기 (' + progress + '/5)';
      $('#todayFoot').textContent = '새 문제는 매일 0시에 열려요';
    } else {
      $('#todayKicker').textContent = '오늘의 5문제';
      $('#todayTitle').textContent = '5분이면 끝나는 두뇌 점검';
      $('#btnStartTxt').textContent = '오늘의 5문제 시작';
      $('#todayFoot').textContent = '새 문제는 매일 0시에 열려요';
    }

    /* 레벨 */
    var ti = tierInfo(S.pts);
    $('#lvBadge').textContent = 'Lv.' + ti.tier.lv;
    $('#lvName').textContent = ti.tier.name;
    $('#lvAge').innerHTML = '상식 나이 <b>' + ageOf() + '</b>';
    $('#lvFill').style.width = (S.pts ? Math.max(2, ti.pct * 100) : 0) + '%';
    $('#lvNext').textContent = ti.next
      ? ti.next.name + '까지 ' + Math.max(0, ti.next.xp - S.pts) + ' XP'
      : '최고 등급이에요. 계속 쌓아 보세요';

    /* 통계 */
    $('#stDays').textContent = streak;
    $('#stAcc').textContent = S.stat.asked ? Math.round(S.stat.ok / S.stat.asked * 100) + '%' : '-';
    $('#stSolved').textContent = S.stat.asked;

    var wn = Object.keys(S.wrong).length;
    $('#noteTileSub').textContent = wn ? wn + '개 복습 대기' : '틀린 문제 복습';
    $('#tabNoteTxt').textContent = wn ? '노트 ' + wn : '노트';

    /* 이번 주 */
    var strip = $('#weekStrip');
    strip.innerHTML = '';
    var cnt = 0;
    for (var i = 6; i >= 0; i--) {
      var k = shiftKey(TODAY, -i);
      var d = S.days[k];
      var isDone = d && d.done;
      var part = d && d.picks && Object.keys(d.picks).length > 0 && !isDone;
      if (isDone) cnt++;
      var li = document.createElement('li');
      if (isDone) li.className = 'done';
      else if (part) li.className = 'part';
      if (i === 0) li.className += ' today';
      li.innerHTML = '<span class="wd">' + WD[parseKey(k).getDay()] + '</span><span class="dot">' +
        (isDone ? '✓' : part ? '·' : parseKey(k).getDate()) + '</span>';
      strip.appendChild(li);
    }
    $('#weekCount').textContent = cnt + ' / 7';
  }

  /* ── 기록 렌더 ────────────────────────────────────────── */
  function radarValues(cumulativeOnly) {
    return CATS.map(function (c) {
      if (cumulativeOnly) {
        var acc = catAcc(c.key);
        return S.stat.cat[c.key].a ? Math.max(0.12, acc) : 0.12;
      }
      var todayOk = 0, day = S.days[TODAY];
      if (day && day.picks) {
        (day.ids || []).forEach(function (id, i) {
          var q = byId(id); var p = day.picks[i];
          if (q && p && q.cat === c.key && p.ok) todayOk = 1;
        });
      }
      var cum = catAcc(c.key);
      var v = 0.6 * cum + 0.4 * todayOk;
      return S.stat.cat[c.key].a || day ? Math.max(0.1, Math.min(1, v)) : 0.1;
    });
  }
  function radarLabels() {
    return CATS.map(function (c) {
      var st = S.stat.cat[c.key] || { a: 0, o: 0 };
      return st.a ? Math.round(st.o / st.a * 100) + '%' : '—';
    });
  }
  function radarHTML(vals, opt) {
    opt = opt || {};
    var size = 200, cx = size / 2, cy = size / 2, R = size * 0.34;
    var n = vals.length;
    var gid = 'rg' + Math.random().toString(36).slice(2, 7);
    var rings = [0.34, 0.67, 1].map(function (k) {
      var pts = [];
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + i * 2 * Math.PI / n;
        pts.push((cx + Math.cos(a) * R * k).toFixed(1) + ',' + (cy + Math.sin(a) * R * k).toFixed(1));
      }
      return '<polygon class="grid-ring" points="' + pts.join(' ') + '"/>';
    }).join('');
    var axes = '';
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      axes += '<line class="grid-axis" x1="' + cx + '" y1="' + cy + '" x2="' + (cx + Math.cos(a) * R).toFixed(1) + '" y2="' + (cy + Math.sin(a) * R).toFixed(1) + '"/>';
    }
    var poly = [], dots = '', labels = '';
    for (var j = 0; j < n; j++) {
      var ang = -Math.PI / 2 + j * 2 * Math.PI / n;
      var rv = R * Math.max(0.06, Math.min(1, vals[j]));
      var px = cx + Math.cos(ang) * rv, py = cy + Math.sin(ang) * rv;
      poly.push(px.toFixed(1) + ',' + py.toFixed(1));
      dots += '<circle class="poly-dot" cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="2.6"/>';
      var lx = cx + Math.cos(ang) * (R + 22), ly = cy + Math.sin(ang) * (R + 22);
      var anchor = Math.abs(Math.cos(ang)) < 0.3 ? 'middle' : (Math.cos(ang) > 0 ? 'start' : 'end');
      var m = catMeta(CATS[j].key);
      var cap = opt.labels && opt.labels[j] != null ? opt.labels[j] : Math.round(vals[j] * 100) + '%';
      labels += '<text class="lbl" x="' + lx.toFixed(1) + '" y="' + (ly + 3).toFixed(1) + '" text-anchor="' + anchor + '">' + m.short + '</text>' +
        '<text class="lbl-val" x="' + lx.toFixed(1) + '" y="' + (ly + 14).toFixed(1) + '" text-anchor="' + anchor + '">' + cap + '</text>';
    }
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="분야별 정답률 레이더">' +
      '<defs><radialGradient id="' + gid + '" cx="50%" cy="50%" r="60%">' +
      '<stop offset="0%" stop-color="#B98CFF" stop-opacity=".55"/><stop offset="100%" stop-color="#6C4BE0" stop-opacity=".16"/>' +
      '</radialGradient></defs>' + rings + axes +
      '<polygon class="poly-fill" points="' + poly.join(' ') + '" fill="url(#' + gid + ')"/>' + dots + labels + '</svg>';
  }

  function renderRank() {
    var ti = tierInfo(S.pts);
    $('#rkBadge').textContent = 'Lv.' + ti.tier.lv;
    $('#rkName').textContent = ti.tier.name;
    $('#rkXp').textContent = S.pts + ' XP';
    $('#rkAge').innerHTML = '상식 나이 <b>' + ageOf() + '</b>';
    $('#rkFill').style.width = (S.pts ? Math.max(2, ti.pct * 100) : 0) + '%';
    $('#rkNext').textContent = ti.next
      ? ti.next.name + '까지 ' + Math.max(0, ti.next.xp - S.pts) + ' XP'
      : '최고 등급이에요. 계속 쌓아 보세요';

    $('#radarRank').innerHTML = radarHTML(radarValues(true), { big: true, labels: radarLabels() });

    var lg = $('#rankLegend');
    lg.innerHTML = '';
    CATS.forEach(function (c) {
      var st = S.stat.cat[c.key] || { a: 0, o: 0 };
      var li = document.createElement('li');
      li.style.setProperty('--c', c.color);
      li.innerHTML = '<i></i>' + c.short + ' <span>' + (st.a ? Math.round(st.o / st.a * 100) + '%' : '—') + '</span>';
      lg.appendChild(li);
    });

    $('#rgSolved').textContent = S.stat.asked;
    $('#rgAcc').textContent = S.stat.asked ? Math.round(S.stat.ok / S.stat.asked * 100) + '%' : '-';
    $('#rgBest').textContent = S.bestCombo || 0;
    $('#rgStreak').textContent = S.streak.best || 0;

    var tl = $('#tierList');
    tl.innerHTML = '';
    TIERS.forEach(function (t) {
      var li = document.createElement('li');
      if (ti.tier.lv === t.lv) li.className = 'on';
      li.innerHTML = '<span class="tl-orb">' + t.lv + '</span><span class="tl-name">' + t.name + '</span>' +
        (ti.tier.lv === t.lv ? '<span class="tl-now">NOW</span>' : '') +
        '<span class="tl-xp">' + t.xp + ' XP</span>';
      tl.appendChild(li);
    });

    var rl = $('#recentList');
    rl.innerHTML = '';
    var sum = 0, n = 0;
    for (var i = 6; i >= 0; i--) {
      var k = shiftKey(TODAY, -i);
      var d = S.days[k];
      var li = document.createElement('li');
      var dots = '';
      if (d && d.picks) {
        for (var j = 0; j < 5; j++) {
          var p = d.picks[j];
          dots += '<i class="' + (p ? (p.ok ? 'ok' : 'no') : '') + '"></i>';
        }
      } else {
        for (var j2 = 0; j2 < 5; j2++) dots += '<i></i>';
      }
      var sc = d && d.done ? d.score : null;
      if (sc !== null) { sum += sc; n++; }
      li.innerHTML = '<span class="rc-d">' + shortOf(k) + '</span><span class="rc-dots">' + dots + '</span>' +
        '<span class="rc-x">' + (sc !== null ? sc + '/5' : '—') + '</span>';
      rl.appendChild(li);
    }
    $('#recentAvg').textContent = n ? '평균 ' + (sum / n).toFixed(1) + '/5' : '기록 없음';
  }

  /* ── 오답 노트 ────────────────────────────────────────── */
  function renderNote() {
    var ids = Object.keys(S.wrong);
    ids.sort(function (a, b) { return (S.wrong[b].d || '').localeCompare(S.wrong[a].d || ''); });
    $('#noteSub').textContent = ids.length ? ids.length + '개 문제가 복습을 기다려요' : '틀린 문제는 여기에 모여요';
    $('#noteTools').hidden = !ids.length;
    var list = $('#noteList');
    list.innerHTML = '';
    ids.forEach(function (id) {
      var q = byId(id); if (!q) return;
      var w = S.wrong[id];
      var m = catMeta(q.cat);
      var li = document.createElement('li');
      li.style.setProperty('--c', m.color);
      li.innerHTML =
        '<div class="nl-top"><span class="nl-cat">' + m.short + '</span><span class="nl-date">' + (w.d ? shortOf(w.d) : '') + '</span></div>' +
        '<p class="nl-q">' + q.q + '</p>' +
        '<div class="nl-ans"><span class="mine">내 답 · ' + (w.mine != null && q.o[w.mine] ? q.o[w.mine] : '—') + '</span>' +
        '<span class="right">정답 · ' + q.o[q.c] + '</span></div>' +
        '<p class="nl-why">' + q.why + '</p>';
      list.appendChild(li);
    });
    $('#noteEmpty').hidden = !!ids.length;
  }

  /* ── 탭 / 화면 이동 ───────────────────────────────────── */
  var tabs = $('#tabs');
  function activateTab(name) {
    $$('.tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }
  function showView(name) {
    hideSheets();
    ['#v-home', '#v-play', '#v-result', '#v-rank', '#v-note'].forEach(function (v) { hide(v); });
  }
  function goHome() {
    showView('v-home');
    $('#v-home').hidden = false;
    tabs.hidden = false;
    activateTab('home');
    renderHome();
    $('#v-home').scrollTop = 0;
    stopTimer();
  }
  function goRank() {
    showView('v-rank');
    $('#v-rank').hidden = false;
    tabs.hidden = false;
    activateTab('rank');
    renderRank();
    $('#v-rank').scrollTop = 0;
  }
  function goNote() {
    showView('v-note');
    $('#v-note').hidden = false;
    tabs.hidden = false;
    activateTab('note');
    renderNote();
    $('#v-note').scrollTop = 0;
  }

  /* ── 세션 시작 ────────────────────────────────────────── */
  function startDaily() {
    var day = S.days[TODAY];
    if (day && day.done) { showResultOfDay(day); return; }
    if (day && day.ids && day.picks && Object.keys(day.picks).length) {
      SS = {
        mode: 'daily', ids: day.ids.slice(), idx: 0, score: day.score || 0,
        combo: 0, maxCombo: 0, xp: 0, hearts: 3, practiceOk: 0, seed: TODAY
      };
      /* 첫 미응답 문제로 */
      for (var i = 0; i < SS.ids.length; i++) { if (!day.picks[i]) { SS.idx = i; break; } }
      SS.combo = 0;
    } else {
      SS = {
        mode: 'daily', ids: dailyIds(TODAY), idx: 0, score: 0, combo: 0, maxCombo: 0,
        xp: 0, hearts: 3, practiceOk: 0, seed: TODAY, res: []
      };
      S.days[TODAY] = { ids: SS.ids.slice(), picks: {}, done: false, score: 0, xp: 0, at: Date.now() };
      save();
    }
    showPlay();
  }
  function startPractice(reviewIds) {
    var ids;
    if (reviewIds && reviewIds.length) {
      ids = reviewIds.slice(0, 10);
    } else {
      /* 덜 본 문제 우선, 부족하면 무작위 */
      var pool = Q.slice().sort(function (a, b) { return (S.seen[a.id] || 0) - (S.seen[b.id] || 0); });
      var top = pool.slice(0, Math.min(40, pool.length));
      var r = rng(hash('p|' + Date.now() + '|' + Math.random()));
      ids = [];
      while (ids.length < Math.min(5, top.length)) {
        var pick = top[Math.floor(r() * top.length)];
        if (ids.indexOf(pick.id) < 0) ids.push(pick.id);
      }
    }
    SS = {
      mode: reviewIds ? 'review' : 'practice',
      ids: ids, idx: 0, score: 0, combo: 0, maxCombo: 0, xp: 0,
      hearts: 3, practiceOk: 0, seed: 'p' + Date.now(), res: []
    };
    showPlay();
  }

  function showPlay() {
    hideSheets();
    ['#v-home', '#v-result', '#v-rank', '#v-note'].forEach(function (v) { hide(v); });
    $('#v-play').hidden = false;
    tabs.hidden = true;
    $('#v-play').scrollTop = 0;
    $('#pbarWrap').hidden = SS.mode !== 'practice' && SS.mode !== 'review';
    renderQuestion();
  }

  function currentQ() { return byId(SS.ids[SS.idx]); }

  function renderQuestion() {
    var q = currentQ();
    if (!q) { finishSession(); return; }
    locked = false;
    ORDER = optionOrder(q, (SS.mode === 'daily' ? TODAY : SS.seed) + '|' + SS.idx);
    startedAt = Date.now();
    ticked = {};

    var m = catMeta(q.cat);
    document.documentElement.style.setProperty('--cat', m.color);
    document.documentElement.style.setProperty('--cat-soft', hexA(m.color, 0.16));
    document.documentElement.style.setProperty('--cat-line', hexA(m.color, 0.4));
    var chip = $('#qCat');
    chip.textContent = m.short;
    chip.style.background = m.color;
    $('#qCount').textContent = SS.mode === 'daily'
      ? (SS.idx + 1) + ' / ' + SS.ids.length
      : (SS.mode === 'review' ? '복습 ' : '연습 ') + (SS.idx + 1) + ' / ' + SS.ids.length;
    $('#scoreChip').innerHTML = '<b>' + SS.score + '</b><i>점</i>';

    /* 진행 세그먼트 */
    var segs = $('#segs');
    segs.innerHTML = '';
    var day = S.days[TODAY];
    for (var i = 0; i < SS.ids.length; i++) {
      var el = document.createElement('i');
      var p = (SS.mode === 'daily' && day && day.picks) ? day.picks[i] : null;
      if (p) el.className = p.ok ? 'ok' : 'no';
      else if (i === SS.idx) el.className = 'on';
      segs.appendChild(el);
    }

    /* 콤보 */
    var cc = $('#comboChip');
    if (SS.combo >= 2) { cc.hidden = false; cc.innerHTML = '<span class="flame">🔥</span><b>' + SS.combo + '</b>연속'; }
    else cc.hidden = true;

    /* 문제 */
    var text = $('#qText');
    text.textContent = q.q;
    if (q.ox) text.classList.add('ox'); else text.classList.remove('ox');

    var opts = $('#qOpts');
    opts.className = 'opts' + (q.ox ? ' ox' : '');
    opts.innerHTML = '';
    ORDER.forEach(function (orig, di) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';
      b.setAttribute('data-i', di);
      b.innerHTML = '<span class="k">' + (q.ox ? '' : String.fromCharCode(65 + di)) + '</span>' +
        '<span class="t">' + q.o[orig] + '</span>' +
        (q.ox ? '<span class="ox-cap">' + (orig === 0 ? '그렇다' : '아니다') + '</span>' : '') +
        '<span class="mk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg></span>';
      b.addEventListener('click', function () { onAnswer(di); });
      opts.appendChild(b);
    });

    /* 힌트 버튼 */
    var hb = $('#btnHint');
    hb.classList.remove('used');
    hb.hidden = q.ox || (!(Nat && (Nat.showRewardAd || Nat.rewardReady)) && !FORCE_GATE);
    /* 힌트가 없을 때는 빈 줄이 카드 아래에 남지 않도록 줄째로 숨긴다 */
    if (hb.parentElement && hb.parentElement.classList.contains('hint-row')) hb.parentElement.hidden = hb.hidden;
    hb.innerHTML = '💡 힌트로 보기 2개 줄이기 <span class="ad-tag">AD</span>';

    $('#playHint').innerHTML = '<span>' + (SS.mode === 'daily' ? '보기를 고르면 바로 채점돼요' : '틀리면 해설로 바로 확인해요') + '</span>';
    if (SS.mode === 'practice' || SS.mode === 'review') {
      $('#pbarWrap').hidden = false;
      var total = SS.ids.length;
      $('#pbarFill').style.width = (SS.idx / total * 100) + '%';
      $('#pbarScore').textContent = SS.practiceOk || 0;
    }

    if (SS.mode === 'daily') startTimer(); else stopTimer();
    $('#v-play').scrollTop = 0;
  }

  /* ── 타이머 ───────────────────────────────────────────── */
  function startTimer() {
    stopTimer();
    var total = PER_Q_SEC * 1000, t0 = Date.now();
    var wrap = $('#timerWrap'), fill = $('#timerFill');
    wrap.hidden = false;
    wrap.classList.remove('warn');
    fill.style.width = '100%';
    timer = setInterval(function () {
      var left = total - (Date.now() - t0);
      if (left <= 0) { stopTimer(); onAnswer(-1, true); return; }
      fill.style.width = (left / total * 100) + '%';
      var sec = Math.ceil(left / 1000);
      if (sec <= 5) wrap.classList.add('warn');
      if (sec <= 5 && !ticked[sec]) { ticked[sec] = 1; sfxTick(); }
    }, 160);
  }
  function stopTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  /* ── 채점 ─────────────────────────────────────────────── */
  function onAnswer(displayIdx, byTimeout) {
    if (locked) return;
    locked = true;
    stopTimer();
    var q = currentQ();
    if (!q) return;
    var orig = displayIdx >= 0 ? ORDER[displayIdx] : null;
    var ok = orig !== null && orig === q.c;
    var sec = Math.round((Date.now() - startedAt) / 1000);
    var gain = 0;

    /* 옵션 상태 */
    var btns = $$('#qOpts .opt');
    btns.forEach(function (b, di) {
      b.classList.add('locked');
      var o = ORDER[di];
      if (o === q.c) b.classList.add('correct');
      else if (di === displayIdx) b.classList.add('wrong');
      else b.classList.add('dim');
    });

    if (ok) {
      SS.combo++;
      SS.maxCombo = Math.max(SS.maxCombo, SS.combo);
      SS.practiceOk++;
      gain = pointsFor(true, sec);
      sfxCorrect(SS.combo);
      haptic('success');
      try {
        var or_ = $('#qOpts').getBoundingClientRect(), ar_ = $('#app').getBoundingClientRect();
        burst(or_.left - ar_.left + or_.width / 2, or_.top - ar_.top + or_.height / 2);
      } catch (e) {}
    } else {
      SS.combo = 0;
      sfxWrong();
      haptic('error');
      if (SS.mode === 'practice' || SS.mode === 'review') SS.hearts--;
    }

    /* 점수 반영 */
    SS.score += ok ? 1 : 0;
    SS.res[SS.idx] = ok;
    SS.xp += gain;
    S.pts += gain;
    S.stat.asked++;
    if (ok) S.stat.ok++;
    if (!S.stat.cat[q.cat]) S.stat.cat[q.cat] = { a: 0, o: 0 };
    S.stat.cat[q.cat].a++;
    if (ok) S.stat.cat[q.cat].o++;
    S.seen[q.id] = (S.seen[q.id] || 0) + 1;
    S.bestCombo = Math.max(S.bestCombo || 0, SS.maxCombo);

    if (!ok) {
      S.wrong[q.id] = { d: TODAY, mine: orig };
    } else if (S.wrong[q.id] && SS.mode === 'review') {
      delete S.wrong[q.id];
    }

    /* 데일리 진행 저장 */
    if (SS.mode === 'daily') {
      var day = S.days[TODAY];
      if (!day) { day = S.days[TODAY] = { ids: SS.ids.slice(), picks: {}, done: false, score: 0 }; }
      day.picks[SS.idx] = { o: orig, ok: ok, t: sec };
      day.score = SS.score;
      day.xp = (day.xp || 0) + gain;
      save();
    } else {
      save();
    }

    $('#scoreChip').innerHTML = '<b>' + SS.score + '</b><i>점</i>';
    if (SS.mode === 'practice' || SS.mode === 'review') {
      $('#pbarFill').style.width = ((SS.idx + 1) / SS.ids.length * 100) + '%';
      $('#pbarScore').textContent = SS.practiceOk;
    }

    setTimeout(function () { showFeedback(q, ok, gain, byTimeout); }, 480);
  }

  function pointsFor(ok, sec) {
    if (!ok) return 0;
    if (SS.mode === 'practice') return 10;
    if (SS.mode === 'review') return 15;
    var p = 20;
    if (sec <= 10) p += 5;
    if (SS.combo >= 2) p += Math.min(SS.combo - 1, 4) * 3;
    return p;
  }

  function showFeedback(q, ok, gain, byTimeout) {
    var badge = $('#fbBadge');
    badge.className = 'fb-badge ' + (ok ? 'ok' : 'no');
    badge.textContent = ok ? '정답' : (byTimeout ? '시간 초과' : '오답');
    $('#fbGain').textContent = gain ? '+' + gain + ' XP' : '+0 XP';
    var titles = ok
      ? (SS.combo >= 4 ? '완벽해요, ' + SS.combo + '연속!' : SS.combo === 3 ? '3연속! 감이 좋아요' : SS.combo === 2 ? '2연속, 좋아요' : '정확해요!')
      : (byTimeout ? '시간이 다 됐어요' : '아쉬워요, 정답을 확인해요');
    $('#fbTitle').textContent = titles;
    $('#fbWhy').textContent = q.why;
    $('#fbTip').textContent = q.tip || '';
    $('#fbTip').hidden = !q.tip;
    var last = SS.idx >= SS.ids.length - 1;
    paintNextBtn();
    show('#fbBack');
  }

  /* 결과 보기 / 다음 문제 버튼의 표시 — 마지막 문제(오늘의 5문제)에서 광고가 준비돼 있으면
     AD 배지와 한 줄 안내를 붙인다. 누르면 안내 시트 없이 곧바로 전면 광고가 재생된다. */
  var nextAdShown = null;
  function paintNextBtn() {
    var btn = $('#btnNext'), note = $('#nextAdNote');
    if (!btn) return;
    var last = !!SS && SS.idx >= SS.ids.length - 1;
    var adGate = last && SS.mode === 'daily' && resultAdDue();
    nextAdShown = adGate;
    btn.innerHTML = last
      ? (adGate ? '<span class="ad-tag dark">AD</span> 결과 보기' : '결과 보기') +
        ' <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6.5 18.5 12 13 17.5"/></svg>'
      : '다음 문제 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6.5 18.5 12 13 17.5"/></svg>';
    if (note) note.hidden = !adGate;
  }
  /* 광고가 늦게 준비돼도 해설 시트의 AD 배지가 실제 상태를 따르게 한다 */
  function refreshNextAd() {
    if (!SS || SS.mode !== 'daily' || SS.idx < SS.ids.length - 1) return;
    if ($('#fbBack').hidden) return;
    var on = resultAdDue();
    if (on === nextAdShown) return;
    paintNextBtn();
  }

  function burst(x, y) {
    var app = $('#app');
    var colors = ['#FFD88F', '#8A6BFF', '#3FE3D0', '#FFFFFF'];
    for (var i = 0; i < 14; i++) {
      var s = document.createElement('span');
      s.className = 'spark';
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.style.background = colors[i % colors.length];
      s.style.opacity = '1';
      var ang = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 90;
      s.style.transition = 'transform .72s cubic-bezier(.2,.8,.3,1), opacity .72s ease-out';
      app.appendChild(s);
      (function (el, dx, dy) {
        requestAnimationFrame(function () {
          el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + (0.4 + Math.random()) + ') rotate(' + (Math.random() * 260) + 'deg)';
          el.style.opacity = '0';
        });
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 800);
      })(s, Math.cos(ang) * dist, Math.sin(ang) * dist);
    }
  }

  $('#btnNext').addEventListener('click', function () {
    hide('#fbBack');
    if (SS.mode === 'practice' && SS.hearts <= 0) { askRevive(); return; }
    if (SS.idx >= SS.ids.length - 1) { finishSession(); return; }
    SS.idx++;
    renderQuestion();
  });

  /* ── 세션 종료 ────────────────────────────────────────── */
  function finishSession() {
    stopTimer();
    if (SS.mode === 'daily') {
      var day = S.days[TODAY];
      if (day) {
        day.done = true;
        day.score = SS.score;
        day.maxCombo = SS.maxCombo;
        day.doneAt = Date.now();
        /* 완주 보너스 */
        var bonus = 30;
        SS.xp += bonus;
        S.pts += bonus;
        day.xp = (day.xp || 0) + bonus;
        /* 스트릭 */
        var y = shiftKey(TODAY, -1);
        if (S.streak.last === TODAY) { /* 그대로 */ }
        else if (S.streak.last === y) S.streak.count = (S.streak.count || 0) + 1;
        else S.streak.count = 1;
        S.streak.last = TODAY;
        S.streak.best = Math.max(S.streak.best || 0, S.streak.count);
        save();
      }
      sfxFinish();
      haptic('success');
      /* 결과 보기 버튼이 곧 전면 광고 — 안내 시트 없이 바로 광고 후 결과 */
      if (resultAdDue()) {
        runResultAd();
      } else {
        showResult();
      }
    } else {
      if (SS.mode === 'practice' || SS.mode === 'review') {
        if (SS.hearts <= 0 && SS.mode === 'practice') { /* 이미 revive 시트 처리 */ }
      }
      sfxFinish();
      showResult();
    }
  }

  function forceGate() { return FORCE_GATE; }

  /* 결과 보기 직전 전면 광고 — 배지가 붙은 버튼을 누르면 곧바로 재생되고, 닫으면 결과가 열린다.
     (2026-12-12: '광고 없이 보기' 우회 시트 제거) */
  function resultAdDue() {
    if (FORCE_GATE) return true;
    return !!(Nat && Nat.resultAdReady && Nat.resultAdReady());
  }
  function runResultAd() {
    var go = function () { showResult(); };
    if (Nat && typeof Nat.showResultAd === 'function') {
      try { Nat.showResultAd(go); return; } catch (e) {}
    }
    setTimeout(go, 900);   // 미리보기(adtip=1): 광고 자리만 잠깐 보여 주고 결과로
  }

  /* ── 결과 ─────────────────────────────────────────────── */
  function showResultOfDay(day) {
    SS = {
      mode: 'daily', ids: day.ids.slice(), idx: 4, score: day.score || 0,
      combo: 0, maxCombo: day.maxCombo || 0, xp: day.xp || 0, hearts: 3, practiceOk: 0, seed: TODAY
    };
    renderResult();
  }
  function showResult() { renderResult(); }

  function renderResult() {
    showView('v-result');
    $('#v-result').hidden = false;
    tabs.hidden = true;
    $('#v-result').scrollTop = 0;

    var n = SS.ids.length;
    var score = SS.score;
    var isDaily = SS.mode === 'daily';
    var ti = tierInfo(S.pts);

    $('#resDate').textContent = (isDaily ? labelOf(TODAY) + ' · 오늘의 5문제' : (SS.mode === 'review' ? '오답 복습 결과' : '연습 결과'));
    $('#resScore').textContent = score;

    var ring = $('#ringProg');
    var C = 2 * Math.PI * 52;
    ring.style.strokeDasharray = C;
    ring.style.strokeDashoffset = C;
    setTimeout(function () { ring.style.strokeDashoffset = C * (1 - (n ? score / n : 0)); }, 60);

    var ratio = n ? score / n : 0;
    var pct = TOP_PCT[Math.min(5, Math.max(0, Math.round(ratio * 5)))];
    var ti = tierInfo(S.pts);
    var grade = SS.mode === 'review' ? '복습 완료'
      : SS.mode === 'practice' ? (score === n ? '전부 정답!' : score >= n * 0.6 ? '좋은 감각이에요' : '한 번 더!')
      : (score === 5 ? '완벽한 오늘' : score === 4 ? '아주 좋아요' : score === 3 ? '절반 넘겼어요' : score === 2 ? '조금만 더' : score === 1 ? '내일 다시' : '다음엔 될 거예요');
    $('#resTier').textContent = grade;
    $('#resSub').textContent = isDaily
      ? '상위 ' + pct + '% · 상식 나이 ' + ageOf() + '세 · ' + ti.tier.name + ' Lv.' + ti.tier.lv
      : score + ' / ' + n + ' 정답 · 상식 나이 ' + ageOf() + '세';

    $('#resStreak').innerHTML = '<span class="flame">🔥</span><b>' + (S.streak.count || 0) + '</b>일째';
    $('#resCombo').textContent = '최고 ' + (SS.maxCombo || 0) + '연속';
    $('#resXp').textContent = '+' + (SS.xp || 0) + ' XP';

    /* 레이더 */
    $('#radarMain').innerHTML = radarHTML(radarValues(!isDaily), { labels: radarLabels() });

    /* 분야별 행 */
    var rows = $('#resCatRows');
    rows.innerHTML = '';
    var day = S.days[TODAY];
    CATS.forEach(function (c, i) {
      var qid = SS.ids[i];
      var q = byId(qid);
      var p = isDaily && day && day.picks ? day.picks[i] : null;
      var todayText = isDaily ? (p ? (p.ok ? '정답' : '오답') : '—') : '';
      var li = document.createElement('li');
      li.style.setProperty('--c', c.color);
      var acc = S.stat.cat[c.key].a ? Math.round(S.stat.cat[c.key].o / S.stat.cat[c.key].a * 100) : 0;
      li.innerHTML = '<span class="cr-name">' + c.short + '</span>' +
        '<span class="cr-bar"><i style="width:' + Math.max(4, acc) + '%"></i></span>' +
        '<span class="cr-v ' + (p ? (p.ok ? 'ok' : 'no') : '') + '">' + (isDaily ? (todayText + ' · ') : '') + acc + '%</span>';
      rows.appendChild(li);
    });

    /* 리뷰 */
    var rv = $('#resReview');
    rv.innerHTML = '';
    SS.ids.forEach(function (id, i) {
      var q = byId(id); if (!q) return;
      var p = isDaily && day && day.picks ? day.picks[i] : null;
      var ok = SS.mode !== 'daily' ? !!SS.res[i] : (p ? p.ok : false);
      var li = document.createElement('li');
      li.innerHTML = '<span class="rv-mark ' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓' : '✕') + '</span>' +
        '<span class="rv-txt">' + q.q + '</span><span class="rv-cat">' + catMeta(q.cat).short + '</span>';
      rv.appendChild(li);
    });
    $('#rvMeta').textContent = n + '문제 · ' + score + '정답';

    UI.shareURL = location.href.split('?')[0];
    UI.shareText = '하루 5문제 상식 퀴즈\n' + labelOf(TODAY) + ' · ' + score + '/' + n +
      '\n' + ti.tier.name + (isDaily ? ' · 상위 ' + pct + '%' : '') +
      '\n🔥 ' + (S.streak.count || 0) + '일째 두뇌 깨우는 중\n' + UI.shareURL;

    if (isDaily) save();
    if (isDaily && score >= 4) {
      var ar2 = $('#app').getBoundingClientRect();
      setTimeout(function () { burst(ar2.width / 2, 320); }, 420);
    }
  }

  /* ── 광고 게이트 ──────────────────────────────────────── */
  /* (2026-12-12) 안내 시트·'광고 없이 보기' 삭제 — 배지가 붙은 '결과 보기'가 곧 광고 지점 */

  /* ── 힌트(보상형) ─────────────────────────────────────── */
  $('#btnHint').addEventListener('click', function () {
    sfxTap();
    if (!SS) return;
    openSheet('#hintBack');
  });
  $('#hintGo').addEventListener('click', function () {
    var b = this;
    hide('#hintBack');
    if (Nat && Nat.showRewardAd) {
      toast('광고를 불러오는 중…');
      try {
        Nat.showRewardAd(function (earned) {
          if (earned) applyHint();
          else toast('광고를 끝까지 봐야 힌트가 열려요');
        });
      } catch (e) { toast('지금은 힌트를 쓸 수 없어요'); }
    } else {
      toast('광고 자리를 확인하는 중…', 900);
      setTimeout(applyHint, 700);
    }
  });
  $('#hintSkip').addEventListener('click', function () { hide('#hintBack'); });

  function applyHint() {
    var q = currentQ(); if (!q || locked) return;
    var wrongs = $$('#qOpts .opt').filter(function (b, di) { return ORDER[di] !== q.c; });
    wrongs = shuffled(wrongs, hash('h' + q.id + Date.now()));
    wrongs.slice(0, Math.max(0, wrongs.length - 1)).forEach(function (b) { b.classList.add('ghosted'); });
    $('#btnHint').classList.add('used');
    $('#btnHint').innerHTML = '힌트 적용됨 · 보기 2개 숨김';
    toast('힌트 적용! 남은 보기에서 골라 보세요');
    haptic('light');
  }

  /* ── 연습 부활(보상형) ────────────────────────────────── */
  function askRevive() {
    openSheet('#reviveBack');
  }
  $('#reviveGo').addEventListener('click', function () {
    hide('#reviveBack');
    if (Nat && Nat.showRewardAd) {
      try {
        Nat.showRewardAd(function (earned) {
          if (earned) { SS.hearts = 1; toast('부활! 이어서 풀어요'); renderQuestion(); }
          else toast('광고를 끝까지 봐야 이어서 풀 수 있어요');
        });
      } catch (e) { toast('지금은 부활할 수 없어요'); }
    } else {
      SS.hearts = 1;
      toast('부활! 이어서 풀어요');
      renderQuestion();
    }
  });
  $('#reviveStop').addEventListener('click', function () { hide('#reviveBack'); finishSession(); });

  /* ── 공유 카드 ────────────────────────────────────────── */
  function buildCard() {
    var W = 1080, H = 1350;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    var score = SS ? SS.score : 0, n = SS ? SS.ids.length : 5;
    var ti = tierInfo(S.pts);
    var pct = TOP_PCT[Math.min(5, Math.max(0, Math.round(score / Math.max(1, n) * 5)))];

    /* ── 배경 ── */
    var bgGrad = g.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#0C1226');
    bgGrad.addColorStop(.55, '#0A0F1F');
    bgGrad.addColorStop(1, '#05070F');
    g.fillStyle = bgGrad; g.fillRect(0, 0, W, H);

    var rg = g.createRadialGradient(W * .82, H * .06, 0, W * .82, H * .06, W * .95);
    rg.addColorStop(0, 'rgba(124,92,255,.5)');
    rg.addColorStop(1, 'rgba(124,92,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    var rg2 = g.createRadialGradient(W * .1, H * .86, 0, W * .1, H * .86, W * .75);
    rg2.addColorStop(0, 'rgba(63,227,208,.13)');
    rg2.addColorStop(1, 'rgba(63,227,208,0)');
    g.fillStyle = rg2; g.fillRect(0, 0, W, H);

    /* 격자 */
    g.strokeStyle = 'rgba(255,255,255,.04)'; g.lineWidth = 2;
    for (var x = 45; x < W; x += 90) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (var y = 45; y < H; y += 90) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }

    /* ── 상단 ── */
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#C7A868';
    g.font = '700 26px system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
    g.fillText('DAILY BRAIN LAB', W / 2, 104);

    g.fillStyle = '#F4F7FF';
    g.font = '800 58px DQ, system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
    g.fillText('하루 5문제 상식 퀴즈', W / 2, 188);

    g.fillStyle = '#93A2C2';
    g.font = '600 28px system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
    g.fillText(labelOf(TODAY), W / 2, 238);

    /* ── 점수 링 ── */
    var cx = W / 2, cy = 512, R = 196;
    g.lineWidth = 20; g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,.085)';
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
    if (score > 0) {
      var arcGrad = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      arcGrad.addColorStop(0, '#FFE7B4'); arcGrad.addColorStop(.6, '#F7C96F'); arcGrad.addColorStop(1, '#E4A33F');
      g.strokeStyle = arcGrad;
      g.shadowColor = 'rgba(246,200,107,.45)'; g.shadowBlur = 26;
      g.beginPath();
      g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (score / Math.max(1, n)));
      g.stroke();
      g.shadowBlur = 0;
    }
    var sGrad = g.createLinearGradient(cx - 150, 0, cx + 150, 0);
    sGrad.addColorStop(0, '#FFF3D2'); sGrad.addColorStop(.55, '#FFD185'); sGrad.addColorStop(1, '#F0AE52');
    g.fillStyle = sGrad;
    g.textBaseline = 'middle';
    g.font = '800 214px system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
    g.fillText(String(score), cx - 44, cy + 6);
    g.fillStyle = 'rgba(255,255,255,.4)';
    g.font = '700 62px system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
    g.fillText('/' + n, cx + 84, cy + 42);
    g.textBaseline = 'alphabetic';

    /* ── 등급 · 지표 ── */
    g.fillStyle = '#F4F7FF';
    g.font = '800 64px DQ, system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
    g.fillText(ti.tier.name, cx, 800);

    g.fillStyle = '#A8B6D2';
    g.font = '600 31px system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
    g.fillText('상위 ' + pct + '% · 상식 나이 ' + ageOf() + '세', cx, 850);

    /* 스트릭 pill */
    var pw = 400, ph = 66, px2 = (W - pw) / 2, py2 = 884;
    rr(g, px2, py2, pw, ph, 33);
    g.fillStyle = 'rgba(255,140,80,.16)'; g.fill();
    g.strokeStyle = 'rgba(255,150,90,.42)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#FFDCB4';
    g.font = '800 30px system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
    g.fillText('\uD83D\uDD25  ' + (S.streak.count || 0) + '일째 두뇌 깨우는 중', cx, py2 + 44);

    /* ── 분야별 바 ── */
    var bx = 132, by = 1002, barX = 246, barW = 604, gap = 50;
    CATS.forEach(function (c, i) {
      var st = S.stat.cat[c.key] || { a: 0, o: 0 };
      var acc = st.a ? st.o / st.a : 0;
      var y2 = by + i * gap;
      g.textAlign = 'left';
      g.fillStyle = '#C7D2E8';
      g.font = '700 27px system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
      g.fillText(c.short, bx, y2 + 8);
      g.fillStyle = 'rgba(255,255,255,.09)';
      rr(g, barX, y2 - 6, barW, 12, 6); g.fill();
      if (acc > 0) {
        g.fillStyle = c.color;
        rr(g, barX, y2 - 6, Math.max(12, barW * Math.min(1, acc)), 12, 6); g.fill();
      }
      g.textAlign = 'right';
      g.fillStyle = '#8E9CB9';
      g.font = '700 23px system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
      g.fillText(st.a ? Math.round(acc * 100) + '%' : '—', W - 128, y2 + 8);
      g.textAlign = 'center';
    });

    /* ── 하단 ── */
    g.fillStyle = 'rgba(255,255,255,.45)';
    g.font = '700 25px system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
    g.fillText('매일 0시, 새로운 5문제', cx, H - 74);
    g.fillStyle = 'rgba(246,200,107,.8)';
    g.font = '800 23px system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
    g.fillText('moaon apps', cx, H - 36);

    return cv;
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function openShare() {
    var cv = buildCard();
    var url = cv.toDataURL('image/png');
    UI.shareURL = url;
    var prev = $('#sharePreview');
    prev.innerHTML = '<img src="' + url + '" alt="공유 카드 미리보기">';
    openSheet('#shareBack');
  }
  $('#btnShare').addEventListener('click', function () { sfxTap(); openShare(); });
  $('#btnCloseShare').addEventListener('click', function () { hide('#shareBack'); });
  $('#shareBack').addEventListener('click', function (e) { if (e.target === this) hide('#shareBack'); });

  $('#btnShareNow').addEventListener('click', function () {
    var cv = buildCard();
    if (navigator.canShare && cv.toBlob) {
      cv.toBlob(function (blob) {
        var file = new File([blob], 'daily-quiz.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], text: UI.shareText }).catch(function () {});
          return;
        }
        fallbackShare();
      }, 'image/png');
    } else { fallbackShare(); }
    function fallbackShare() {
      if (Nat && Nat.copy) { Nat.copy(UI.shareText).then(function (ok) { toast(ok ? '결과 문구를 복사했어요' : '공유를 지원하지 않아요'); }); return; }
      if (navigator.share) { navigator.share({ text: UI.shareText }).catch(function () {}); return; }
      copyText(UI.shareText);
    }
  });
  $('#btnSaveCard').addEventListener('click', function () {
    var cv = buildCard();
    try {
      var a = document.createElement('a');
      a.href = cv.toDataURL('image/png');
      a.download = '하루5문제_' + TODAY + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      toast('이미지를 저장했어요');
    } catch (e) { toast('저장을 지원하지 않는 환경이에요'); }
  });
  $('#btnCopyText').addEventListener('click', function () { copyText(UI.shareText); });

  function copyText(t) {
    if (Nat && Nat.copy) { Nat.copy(t).then(function (ok) { toast(ok ? '문구를 복사했어요' : '복사 실패'); }); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { toast('문구를 복사했어요'); }).catch(function () { toast('복사할 수 없어요'); });
      return;
    }
    try {
      var ta = document.createElement('textarea');
      ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      toast('문구를 복사했어요');
    } catch (e) { toast('복사할 수 없어요'); }
  }

  /* ── 버튼 연결 ────────────────────────────────────────── */
  $('#btnStart').addEventListener('click', function () {
    sfxTap();
    var day = S.days[TODAY];
    if (day && day.done) { showResultOfDay(day); }
    else startDaily();
  });
  $('#btnPractice').addEventListener('click', function () { sfxTap(); startPractice(null); });
  $('#btnGoNote').addEventListener('click', function () { sfxTap(); goNote(); });
  $('#btnGoRank').addEventListener('click', function () { sfxTap(); goRank(); });
  $('#btnQuit').addEventListener('click', function () {
    sfxTap();
    if (SS && SS.mode === 'daily') toast('진행 상황은 저장돼요. 언제든 이어서 풀 수 있어요');
    goHome();
  });
  $('#btnAgain').addEventListener('click', function () { sfxTap(); startPractice(null); });
  $('#btnResHome').addEventListener('click', function () { sfxTap(); goHome(); });

  $('#btnReviewAll').addEventListener('click', function () {
    sfxTap();
    var ids = Object.keys(S.wrong);
    if (!ids.length) { toast('복습할 문제가 없어요'); return; }
    startPractice(ids);
  });
  var clearArmed = 0;
  $('#btnClearNote').addEventListener('click', function () {
    var now = Date.now();
    if (now - clearArmed > 3000) {
      clearArmed = now;
      this.textContent = '한 번 더 누르면 비워져요';
      toast('한 번 더 누르면 오답 노트가 비워져요');
      var self = this;
      setTimeout(function () { self.textContent = '노트 비우기'; }, 3200);
      return;
    }
    clearArmed = 0;
    this.textContent = '노트 비우기';
    S.wrong = {};
    save();
    renderNote();
    renderHome();
    toast('오답 노트를 비웠어요');
  });

  $$('.tab').forEach(function (b) {
    b.addEventListener('click', function () {
      sfxTap();
      var t = b.getAttribute('data-tab');
      if (t === 'home') goHome();
      else if (t === 'rank') goRank();
      else if (t === 'note') goNote();
      else if (t === 'practice') startPractice(null);
    });
  });

  /* ── 히어로 마스코트 ──────────────────────────────────── */
  var bubbleTimer = null;
  $('#heroMascot').addEventListener('click', function () {
    sfxTap();
    var b = $('#heroBubble');
    b.textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
    b.hidden = false;
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { b.hidden = true; }, 2600);
  });

  /* ── 사운드 토글 ──────────────────────────────────────── */
  var sBtn = $('#btnSound');
  function paintSound() {
    sBtn.classList.toggle('muted', !soundOn);
    sBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    sBtn.setAttribute('aria-label', soundOn ? '효과음 끄기' : '효과음 켜기');
  }
  sBtn.addEventListener('click', function () {
    soundOn = !soundOn;
    S.sound = soundOn;
    save(); paintSound();
    if (soundOn) sfxTap();
  });

  /* ── 뒤로가기 ─────────────────────────────────────────── */
  function bindBack() {
    if (!Nat) return;
    Nat.onBack = function () {
      if (UI.sheet) { hide(UI.sheet); return true; }
      if (!$('#v-play').hidden || !$('#v-result').hidden) { goHome(); return true; }
      if (!$('#v-rank').hidden || !$('#v-note').hidden) { goHome(); return true; }
      return false;
    };
  }

  /* ── 초기화 ───────────────────────────────────────────── */
  function boot() {
    load();
    soundOn = S.sound !== false;
    paintSound();
    bindBack();
    renderHome();
    renderRank();
    renderNote();
    if (Nat && Nat.ready) bindBack();

    /* 광고 미리 불러오기 힌트 */
    if (Nat && Nat.preloadAd) { try { Nat.preloadAd(); } catch (e) {} }
    if (Nat && Nat.preloadReward) { try { Nat.preloadReward(); } catch (e) {} }

    var tab = (location.search.match(/[?&]tab=(\w+)/) || [])[1];
    if (tab === 'rank') goRank();
    else if (tab === 'note') goNote();
    else if (tab === 'practice') startPractice(null);

    if (FORCE_GATE) { /* 미리보기(adtip=1)에서는 결과 보기 버튼에 AD 배지를 강제 */ }
    setInterval(refreshNextAd, 1400);
  }

  /* hex + alpha */
  function hexA(hex, a) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16), gg = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + gg + ',' + b + ',' + a + ')';
  }

  /* 시트 바깥 탭 닫기 */
  $('#hintBack').addEventListener('click', function (e) { if (e.target === this) hide('#hintBack'); });
  $('#reviveBack').addEventListener('click', function (e) { if (e.target === this) hide('#reviveBack'); });

  boot();
})();
