/* 우리말 나드리 · 앱 로직 */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var QS = window.QUESTIONS || [];
  var LINK = 'https://primefinderno1-design.github.io/moaon-apps/play/daily-korean/';
  var KEY = 'woorimal-nadri-v1';
  var Nat = window.DailyKorean || null;
  var FORCE_GATE = /[?&]adtip=1(&|=|$)/.test(location.search);   // 미리보기에서 광고 안내 시트 확인용

  var TIERS = [
    { e: '서', n: '서당 입학', at: 0,   d: '첫 걸음을 뗀 사람' },
    { e: '붓', n: '붓잡이',   at: 50,  d: '붓을 바르게 쥔 사람' },
    { e: '훈', n: '훈민 선비', at: 160, d: '우리말을 곁에 둔 사람' },
    { e: '집', n: '집현전 학사', at: 360, d: '글을 깊이 읽는 사람' },
    { e: '세', n: '세종 장원', at: 720, d: '우리말의 장원' }
  ];

  /* ── 저장 ─────────────────────────────── */
  function fresh() { return { v: 2, days: {}, wrong: {}, pts: 0, sound: true }; }
  var S = fresh();
  try { if (/[?&]reset=1(&|=|$)/.test(location.search)) localStorage.removeItem(KEY); } catch (e) {}
  try {
    var raw = localStorage.getItem(KEY);
    var saved = raw ? JSON.parse(raw) : null;
    if (saved && typeof saved === 'object') {
      S = fresh();
      if (saved.days && typeof saved.days === 'object') S.days = saved.days;
      if (saved.wrong && typeof saved.wrong === 'object') S.wrong = saved.wrong;
      if (typeof saved.pts === 'number' && isFinite(saved.pts)) S.pts = Math.max(0, saved.pts);
      if (saved.sound === false) S.sound = false;
    }
  } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ── 날짜 (한국 시간) ──────────────────── */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dateOf(k) { var p = k.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }
  function shift(k, d) {
    var x = dateOf(k); x.setUTCDate(x.getUTCDate() + d);
    return x.getUTCFullYear() + '-' + pad(x.getUTCMonth() + 1) + '-' + pad(x.getUTCDate());
  }
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function kstToday() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  var preview = (location.search.match(/[?&]date=(\d{4}-\d{2}-\d{2})/) || [])[1];
  var TODAY = preview || kstToday();
  function dateLong(k) {
    var d = dateOf(k);
    return (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일 ' + DOW[d.getUTCDay()] + '요일';
  }
  function dateShort(k) {
    var d = dateOf(k);
    return (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일';
  }

  /* ── 점수·등급 ────────────────────────── */
  function tierIndex(p) {
    var i = 0;
    for (var k = 0; k < TIERS.length; k++) if (p >= TIERS[k].at) i = k;
    return i;
  }
  function tierOf(p) { return TIERS[tierIndex(p)]; }
  function nextTier(p) { var i = tierIndex(p); return TIERS[i + 1] || null; }

  /* ── 문제 고르기 ──────────────────────── */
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
  function shuffled(q, seed) {
    var idx = q.opts.map(function (_, i) { return i; });
    var r = rng(seed);
    for (var i = idx.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = idx[i]; idx[i] = idx[j]; idx[j] = t;
    }
    return {
      id: q.id, cat: q.cat, b: q.b, q: q.q, why: q.why, ex: q.ex,
      opts: idx.map(function (i) { return q.opts[i]; }),
      a: idx.indexOf(q.a)
    };
  }
  function pool(b) { return QS.filter(function (q) { return q.b === b; }); }

  function daySet(key) {
    var s = hash('nadri-v2:' + key);
    var b1 = pool(1), b2 = pool(2), b3 = pool(3).filter(function (q) { return q.opts.length === 4; });
    var qs = [b1[s % b1.length], b2[(s >>> 5) % b2.length], b3[(s >>> 11) % b3.length]];
    return qs.map(function (q, i) { return shuffled(q, s + i * 131); });
  }
  function practiceSet() {
    var done = S.days[TODAY] ? (S.days[TODAY].ids || []) : [];
    var used = {}, out = [];
    [1, 2, 3].forEach(function (b) {
      var list = pool(b).filter(function (q) {
        return !used[q.id] && done.indexOf(q.id) < 0;
      });
      if (!list.length) list = pool(b);
      var q = list[Math.floor(Math.random() * list.length)];
      used[q.id] = 1;
      out.push(shuffled(q, (Math.random() * 4294967296) >>> 0));
    });
    return out;
  }

  /* ── 소리 ─────────────────────────────── */
  var AC = null;
  function actx() {
    if (!S.sound) return null;
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function tone(o) {
    var c = actx(); if (!c) return;
    var t = c.currentTime + (o.at || 0);
    var d = o.d || 0.24;
    var osc, gain;
    try {
      osc = c.createOscillator(); gain = c.createGain();
    } catch (e) { return; }
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
    var g = o.g == null ? 0.12 : o.g;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(g, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(gain); gain.connect(c.destination);
    osc.start(t); osc.stop(t + d + 0.05);
  }
  function pluck(f, at, vol) {
    tone({ f: f, d: 0.55, type: 'triangle', g: vol || 0.09, at: at });
    tone({ f: f * 2.01, d: 0.28, type: 'sine', g: (vol || 0.09) * 0.32, at: at });
  }
  var Snd = {
    tap: function () { tone({ f: 880, to: 1240, d: 0.06, type: 'triangle', g: 0.035 }); },
    hello: function () {
      tone({ f: 392, to: 300, d: 0.07, type: 'triangle', g: 0.05 });
      pluck(783.99, 0.05, 0.055);
      pluck(1046.5, 0.13, 0.038);
    },
    correct: function () {
      tone({ f: 150, to: 68, d: 0.2, type: 'sine', g: 0.14 });
      pluck(523.25, 0.015, 0.09);
      pluck(659.25, 0.1, 0.08);
      pluck(783.99, 0.19, 0.07);
      tone({ f: 1568, d: 0.7, type: 'sine', g: 0.032, at: 0.06 });
    },
    wrong: function () {
      tone({ f: 220, to: 148, d: 0.26, type: 'sine', g: 0.1 });
      tone({ f: 148, to: 110, d: 0.32, type: 'triangle', g: 0.045, at: 0.03 });
    },
    finish: function () {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { pluck(f, i * 0.09, 0.075); });
      tone({ f: 1568, d: 1.0, type: 'sine', g: 0.036, at: 0.1 });
      tone({ f: 130, to: 60, d: 0.26, type: 'sine', g: 0.12, at: 0.36 });
    }
  };
  function buzz(kind) { if (Nat && Nat.haptic) { try { Nat.haptic(kind); } catch (e) {} } }

  function applySound() {
    var b = $('#btnSound');
    b.classList.toggle('off', !S.sound);
    b.setAttribute('aria-pressed', S.sound ? 'true' : 'false');
    b.setAttribute('aria-label', S.sound ? '효과음 끄기' : '효과음 켜기');
  }
  $('#btnSound').addEventListener('click', function () {
    S.sound = !S.sound; save(); applySound();
    if (S.sound) Snd.tap();
    toast(S.sound ? '효과음을 켰어요' : '효과음을 껐어요');
  });

  /* ── 효과 ─────────────────────────────── */
  function stamp(txt) {
    var el = $('#stamp');
    $('#stampTxt').textContent = txt;
    el.hidden = false;
    el.classList.remove('on', 'out');
    void el.offsetWidth;
    el.classList.add('on');
    clearTimeout(stamp._a); clearTimeout(stamp._b);
    stamp._a = setTimeout(function () { el.classList.add('out'); }, 1050);
    stamp._b = setTimeout(function () { el.hidden = true; el.classList.remove('on', 'out'); }, 1700);
  }
  function petals() {
    var fx = $('#fx'); fx.innerHTML = '';
    var colors = ['#C8402F', '#E2BE6E', '#8FBF9F', '#E7D9B4', '#B8753F'];
    for (var i = 0; i < 16; i++) {
      var s = document.createElement('i');
      var ang = Math.random() * Math.PI * 2;
      var dist = 55 + Math.random() * 125;
      s.style.setProperty('--x', Math.round(Math.cos(ang) * dist) + 'px');
      s.style.setProperty('--y', Math.round(Math.sin(ang) * dist * 0.65 + 78) + 'px');
      s.style.setProperty('--r', Math.round(Math.random() * 700 - 350) + 'deg');
      s.style.setProperty('--s', (0.65 + Math.random() * 0.9).toFixed(2));
      s.style.background = colors[i % colors.length];
      s.style.left = (44 + Math.random() * 12) + '%';
      s.style.top = (34 + Math.random() * 12) + '%';
      s.style.animationDelay = (Math.random() * 0.09).toFixed(2) + 's';
      fx.appendChild(s);
    }
    setTimeout(function () { if (fx) fx.innerHTML = ''; }, 1400);
  }
  function flash() {
    var f = document.createElement('div');
    f.className = 'flash';
    $('#app').appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 700);
  }
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg; el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 1900);
  }

  /* ── 마스코트 반응 ─────────────────────── */
  var HELLO = ['오늘도 함께 걸어요!', '장원급제 가보자구!', '한 걸음씩 천천히!', '우리말이 참 곱구먼.', '숨 고르고, 한 걸음!'];
  var CHEER = ['한 걸음씩 가면 되네.', '천천히 봐도 늦지 않네.', '우리말은 늘 곁에 있네.', '오늘도 반갑구먼.'];
  var helloAt = -1;
  function helloLine() {
    var i = Math.floor(Math.random() * HELLO.length);
    if (HELLO.length > 1 && i === helloAt) i = (i + 1) % HELLO.length;
    helloAt = i;
    return HELLO[i];
  }
  function heroHello() {
    var btn = $('#heroMascot'), bub = $('#heroBubble');
    if (!btn || !bub) return;
    btn.classList.remove('tap', 'cheer');
    void btn.offsetWidth;
    btn.classList.add('tap', 'cheer');
    clearTimeout(heroHello._pose); clearTimeout(heroHello._bub); clearTimeout(heroHello._tap);
    heroHello._pose = setTimeout(function () { btn.classList.remove('cheer'); }, 1000);
    heroHello._bub = setTimeout(function () { bub.hidden = true; }, 2800);
    heroHello._tap = setTimeout(function () { btn.classList.remove('tap'); }, 740);
    bub.textContent = helloLine();
    bub.hidden = false;
    bub.style.animation = 'none';
    void bub.offsetWidth;
    bub.style.animation = '';
    Snd.hello();
    buzz('light');
  }
  function coachHello() {
    var box = $('.coach');
    if (!box) return;
    box.classList.remove('tap');
    void box.offsetWidth;
    box.classList.add('tap');
    clearTimeout(coachHello._t);
    coachHello._t = setTimeout(function () { box.classList.remove('tap'); }, 720);
    $('#coachSay').textContent = pick(CHEER);
    Snd.hello();
    buzz('light');
  }
  $('#heroMascot').addEventListener('click', heroHello);
  $('#coachMascot').addEventListener('click', coachHello);

  /* ── 공통 렌더 ────────────────────────── */
  function fillBlank(el, text, answer) {
    el.textContent = '';
    var parts = String(text).split('___');
    parts.forEach(function (part, i) {
      el.appendChild(document.createTextNode(part));
      if (i < parts.length - 1) {
        var b = document.createElement('span');
        b.className = 'blank' + (answer ? ' on' : '');
        if (answer) b.textContent = answer;
        else b.setAttribute('aria-label', '빈칸');
        el.appendChild(b);
      }
    });
  }
  var MK = ['가', '나', '다', '라'];
  function renderOpts(host, q, picked, locked) {
    host.textContent = '';
    q.opts.forEach(function (label, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';
      var mk = document.createElement('span'); mk.className = 'mk'; mk.setAttribute('aria-hidden', 'true'); mk.textContent = MK[i] || '·';
      var tx = document.createElement('span'); tx.className = 'tx'; tx.textContent = label;
      b.appendChild(mk); b.appendChild(tx);
      if (locked) {
        var chk = document.createElement('span'); chk.className = 'chk'; chk.setAttribute('aria-hidden', 'true');
        chk.textContent = i === q.a ? '✓' : (i === picked ? '✕' : '');
        b.appendChild(chk);
        b.classList.add('lock');
        if (i === q.a) b.classList.add('ok');
        else if (i === picked) { b.classList.add('no'); b.classList.add('shake'); }
        else b.classList.add('dim');
      } else {
        b.addEventListener('click', function () { answer(i); });
      }
      host.appendChild(b);
    });
  }

  /* ── 홈 ───────────────────────────────── */
  function streak() {
    var k = S.days[TODAY] ? TODAY : shift(TODAY, -1);
    var n = 0;
    while (S.days[k] && n < 4000) { n++; k = shift(k, -1); }
    return n;
  }
  function okCount(rec) { return (rec && rec.ok) ? rec.ok.filter(Boolean).length : 0; }

  var BAND = {
    1: { t: '가벼운 맞춤법', s: '워밍업' },
    2: { t: '헷갈리는 말', s: '바른 문장 찾기' },
    3: { t: '속담과 우리말', s: '뜻을 짚어 보기' }
  };

  var todayQs = daySet(TODAY);
  var recToday = S.days[TODAY] || null;

  function renderHome() {
    $('#todayLabel').textContent = dateLong(TODAY);

    var t = tierOf(S.pts), i = tierIndex(S.pts), nt = nextTier(S.pts);
    $('#rankSeal').textContent = t.e;
    $('#rankName').textContent = t.n;
    var st = streak();
    $('#rankStreak').textContent = st > 1 ? st + '일 연속' : (recToday ? '오늘 걸음 완료' : '오늘 첫 걸음');
    $('#rankPt').textContent = S.pts;
    if (nt) {
      var span = nt.at - t.at;
      var got = Math.min(1, Math.max(0, (S.pts - t.at) / span));
      $('#rankBar').style.width = Math.round(got * 100) + '%';
      $('#rankNext').textContent = nt.n + '까지 ' + (nt.at - S.pts) + '점';
    } else {
      $('#rankBar').style.width = '100%';
      $('#rankNext').textContent = '가장 높은 등급이에요';
    }

    var list = $('#steps');
    list.textContent = '';
    todayQs.forEach(function (q, idx) {
      var li = document.createElement('li');
      var ok = recToday && recToday.ok ? recToday.ok[idx] : null;
      if (ok === true) li.className = 'ok';
      else if (ok === false) li.className = 'no';
      var num = document.createElement('span'); num.className = 'st-num';
      num.textContent = ok === true ? '✓' : (ok === false ? '✕' : String(idx + 1));
      var body = document.createElement('span'); body.className = 'st-body';
      var b = document.createElement('b'); b.textContent = BAND[q.b].t;
      var s = document.createElement('i'); s.textContent = q.cat + ' · ' + (q.opts.length === 2 ? '2지선다' : '4지선다');
      body.appendChild(b); body.appendChild(s);
      var state = document.createElement('span'); state.className = 'st-state';
      state.textContent = ok === true ? '정답' : (ok === false ? '오답' : (idx === 0 ? '시작' : '대기'));
      li.appendChild(num); li.appendChild(body); li.appendChild(state);
      list.appendChild(li);
    });

    var done = !!recToday;
    $('#dailyChip').textContent = done ? '완료' : '3문제';
    $('#dailyChip').classList.toggle('done', done);
    $('#btnStartTxt').textContent = done ? '오늘의 결과 보기' : '오늘의 나드리 시작하기';
    $('#homeHint').hidden = !done;
    $('#homeHint').textContent = '새 나드리는 매일 0시에 열려요';
  }

  /* ── 플레이 ───────────────────────────── */
  var P = null;
  var COACH = {
    0: ['첫 걸음, 가볍게 떼 보게.', '자, 첫 걸음일세.'],
    1: ['두 번째 걸음, 헷갈리는 말이지.', '이번엔 조금 까다롭네.'],
    2: ['마지막 걸음, 우리말 속으로.', '끝 걸음일세. 차분히 보게.']
  };
  var SAY_OK = ['정답일세!', '바로 그거야.', '우리말이 반갑다네.', '훌륭하구먼.'];
  var SAY_NO = ['아깝구먼, 해설을 보게.', '괜찮네, 한 걸음 배웠네.', '다음 걸음에서 만회하지.'];
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function startPlay(mode) {
    P = {
      mode: mode,
      qs: mode === 'daily' ? daySet(TODAY) : practiceSet(),
      i: 0, picks: [null, null, null], okArr: [null, null, null],
      combo: 0, score: 0, locked: false
    };
    showView('play');
    renderPlay();
    $('#main').scrollTop = 0;
  }

  function coachSay(text, mood) {
    var box = $('.coach');
    $('#coachSay').textContent = text;
    $('#coachImg').src = mood === 'happy' ? 'assets/mascot-cheer.webp?v=22' : 'assets/mascot-scholar.webp?v=22';
    box.classList.remove('happy', 'sad');
    if (mood) { void box.offsetWidth; box.classList.add(mood); }
  }

  function renderPlay() {
    var cur = P.qs[P.i];
    $('.coach').classList.toggle('think', !P.locked);
    $('#progFill').style.width = Math.round(((P.i + 1) / P.qs.length) * 100) + '%';
    $('#progText').textContent = P.mode === 'practice'
      ? '연습 ' + (P.i + 1) + ' / ' + P.qs.length
      : (P.i + 1) + ' / ' + P.qs.length + ' 걸음';
    var combo = $('#comboChip');
    if (P.combo >= 2) { combo.hidden = false; combo.textContent = P.combo + '연속'; }
    else combo.hidden = true;

    $('#qCat').textContent = cur.cat;
    $('#qStep').textContent = P.mode === 'practice' ? '연습 나드리' : ['첫 번째 걸음', '두 번째 걸음', '세 번째 걸음'][P.i];
    fillBlank($('#qText'), cur.q, P.locked ? cur.opts[cur.a] : null);
    renderOpts($('#qOpts'), cur, P.picks[P.i], P.locked);

    var next = $('#btnNext');
    var hint = $('#playHint');
    var marks = $('#stepMarks');
    marks.textContent = '';
    for (var k = 0; k < P.qs.length; k++) {
      var it = document.createElement('i');
      if (P.okArr[k] === true) { it.className = 'done'; it.textContent = '✓'; }
      else if (P.okArr[k] === false) { it.className = 'miss'; it.textContent = '✕'; }
      else { if (k === P.i) it.className = 'on'; it.textContent = String(k + 1); }
      marks.appendChild(it);
    }
    if (P.locked) {
      $('#qExplain').hidden = false;
      $('#qWhy').textContent = cur.why;
      $('#qEx').textContent = cur.ex;
      $('#qEx').parentNode.hidden = (cur.ex === cur.opts[cur.a]);
      next.hidden = false;
      hint.querySelector('span').textContent = P.i === P.qs.length - 1
        ? (P.mode === 'practice' ? '해설을 읽고 연습을 마칠까요' : '해설을 읽고 오늘의 결과를 볼까요')
        : '해설을 읽고 다음 걸음으로';
      next.querySelector('#nextTxt').textContent =
        P.i === P.qs.length - 1 ? (P.mode === 'practice' ? '연습 마치기' : '결과 보기') : '다음 걸음';
      /* 결과 보기 버튼 자체에 AD 배지 + 아래 한 줄 안내 — 누르면 곧바로 전면 광고가 나온다는 것을
         미리 알린다(우회 버튼은 없다). 광고가 준비되지 않았으면 배지도 띄우지 않는다. */
      var adGate = P.i === P.qs.length - 1 && P.mode !== 'practice' && adReady();
      $('#nextAdTag').hidden = !adGate;
      if (adGate) hint.querySelector('span').textContent = '광고 1편을 본 뒤 오늘의 결과가 열려요';
    } else {
      $('#qExplain').hidden = true;
      next.hidden = true;
      hint.querySelector('span').textContent = '정답을 고르면 해설이 열려요';
      var msg = P.mode === 'practice' ? '연습도 나드리처럼.' : COACH[P.i][Math.floor(Math.random() * COACH[P.i].length)];
      coachSay(msg, null);
    }
    $('#pSumm').hidden = true;
    $('#playHint').hidden = false;
    $('#stepMarks').hidden = false;
    $('#qcard').hidden = false;
  }

  function answer(i) {
    if (!P || P.locked) return;
    var cur = P.qs[P.i];
    var ok = i === cur.a;
    P.locked = true;
    P.picks[P.i] = i;
    P.okArr[P.i] = ok;
    var gain = 0;
    if (ok) {
      P.combo++;
      gain = P.mode === 'practice' ? 6 : 10 + 5 * (P.combo - 1);
      P.score += gain;
      Snd.correct();
      stamp('정답');
      petals();
      flash();
    } else {
      P.combo = 0;
      S.wrong[cur.id] = TODAY;
      save();
      Snd.wrong();
      buzz('error');
    }
    if (ok) buzz('success');

    renderPlay();
    if (ok) {
      var g = $('#gainChip');
      g.textContent = '+' + gain;
      g.classList.remove('on'); void g.offsetWidth; g.classList.add('on');
      coachSay(pick(SAY_OK), 'happy');
    } else {
      coachSay(pick(SAY_NO), 'sad');
    }
    setTimeout(function () {
      var ex = $('#qExplain');
      if (ex && !ex.hidden) ex.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 90);
  }

  function nextStep() {
    if (!P) return;
    if (P.i < P.qs.length - 1) {
      P.i++;
      P.locked = false;
      renderPlay();
      $('#main').scrollTop = 0;
      Snd.tap();
      return;
    }
    if (P.mode === 'practice') finishPractice();
    else finishDaily();
  }

  function finishDaily() {
    var ok = P.okArr.map(function (v) { return !!v; });
    var score = P.score;
    var before = tierIndex(S.pts);
    S.days[TODAY] = { ids: P.qs.map(function (q) { return q.id; }), picks: P.picks.slice(), ok: ok, score: score, at: Date.now() };
    var bonus = 5;
    S.pts += score + bonus;
    save();
    recToday = S.days[TODAY];
    var after = tierIndex(S.pts);
    Snd.finish();
    var data = { ok: ok, ids: S.days[TODAY].ids, score: score, bonus: bonus };
    var promo = after > before ? TIERS[after] : null;
    revealOrAd(data, promo);
  }

  function revealResult(data, promo) {
    renderResult(data, promo);
    showView('result');
  }

  /* ── 전면 광고 ───────────────────────────
     결과 보기 버튼에 AD 배지와 "광고 1편을 본 뒤…" 안내가 붙어 있고, 누르면 안내 시트 없이
     곧바로 전면 광고가 재생된 뒤 결과가 열린다. (2026-12-12: '광고 없이 결과 보기' 우회 시트 제거)
     광고가 없거나 일반 브라우저면 바로 결과로 넘어간다. */
  var pendingReveal = null;
  function adReady() {
    if (FORCE_GATE) return true;
    if (!Nat || !Nat.showResultAd || !Nat.resultAdReady) return false;
    try { return !!Nat.resultAdReady(); } catch (e) { return false; }
  }
  function revealOrAd(data, promo) {
    if (!adReady()) { revealResult(data, promo); return; }
    var go = function () { revealResult(data, promo); };
    pendingReveal = null;
    if (Nat && typeof Nat.showResultAd === 'function') {
      try { Nat.showResultAd(go); return; } catch (e) {}
    }
    setTimeout(go, 900);   // 미리보기(adtip=1): 광고 자리만 잠깐 보여 주고 결과로
  }

  /* 광고가 늦게 준비돼도 결과 보기 버튼의 AD 배지가 실제 상태를 따르게 한다 */
  function refreshNextAd() {
    var tag = $('#nextAdTag');
    if (!tag) return;
    if (!P || P.mode === 'practice' || P.i !== P.qs.length - 1 || $('#btnNext').hidden) {
      tag.hidden = true;
      return;
    }
    tag.hidden = !adReady();
  }
  setInterval(refreshNextAd, 1400);

  function finishPractice() {
    var got = P.okArr.filter(Boolean).length;
    var before = tierIndex(S.pts);
    S.pts += P.score;
    save();
    var after = tierIndex(S.pts);
    $('#qcard').hidden = true;
    $('#qExplain').hidden = true;
    $('#btnNext').hidden = true;
    $('#playHint').hidden = true;
    $('#stepMarks').hidden = true;
    $('#pSumm').hidden = false;
    $('#pSummScore').textContent = got;
    $('#pSummMsg').textContent = ['한 걸음씩 다시 가 보게.', '거의 다 왔네.', '좋아, 하나만 더!', '세 걸음 모두 짚었네!'][got] || '';
    $('#progFill').style.width = '100%';
    coachSay('연습도 여기까지일세.', 'happy');
    Snd.finish();
    if (after > before) toast('등급 승급 · ' + TIERS[after].n);
    $('#main').scrollTop = 0;
  }

  $('#btnStart').addEventListener('click', function () {
    Snd.tap();
    if (recToday) { renderSavedResult(); showView('result'); return; }
    startPlay('daily');
  });
  $('#btnPractice').addEventListener('click', function () { Snd.tap(); startPlay('practice'); });
  $('#btnNext').addEventListener('click', nextStep);
  $('#btnQuit').addEventListener('click', function () {
    if (!P) { showView('home'); return; }
    var answered = P.okArr.filter(function (v) { return v !== null; }).length;
    if (P.mode === 'daily' && answered > 0 && !S.days[TODAY]) {
      if (!confirm('오늘의 나드리를 그만둘까요? 지금까지의 걸음은 저장되지 않아요.')) return;
    }
    P = null;
    showView('home');
  });
  $('#btnPracticeAgain').addEventListener('click', function () { Snd.tap(); startPlay('practice'); });
  $('#btnPracticeHome').addEventListener('click', function () { P = null; showView('home'); });

  /* ── 결과 ─────────────────────────────── */
  var TITLES = {
    3: { t: '장원급제', c: '세 걸음 모두 짚었네', s: '장원' },
    2: { t: '합격', c: '두 걸음, 잘 걸었네', s: '합격' },
    1: { t: '한 걸음', c: '한 걸음 남짓, 내일 또 오게', s: '수고' },
    0: { t: '첫걸음', c: '첫 걸음부터 다시', s: '다시' }
  };
  function shortQ(q) {
    var s = String(q.q).replace(/___/, q.opts[q.a]).replace(/\s+/g, ' ').trim();
    return s.length > 22 ? s.slice(0, 22) + '…' : s;
  }
  function renderResult(data, promo) {
    var got = data.ok.filter(Boolean).length;
    var T = TITLES[got];
    $('#certDate').textContent = dateLong(TODAY) + ' · 오늘의 나드리';
    $('#certTitle').textContent = T.t;
    $('#certCaption').textContent = T.c;
    $('#certScore').textContent = got;

    var rows = $('#certRows');
    rows.textContent = '';
    data.ids.forEach(function (id, i) {
      var q = QS.filter(function (x) { return x.id === id; })[0];
      if (!q) return;
      var li = document.createElement('li');
      var c = document.createElement('span'); c.className = 'cr-cat'; c.textContent = q.cat;
      var t = document.createElement('span'); t.className = 'cr-q'; t.textContent = shortQ(q);
      var m = document.createElement('span'); m.className = 'cr-m ' + (data.ok[i] ? 'ok' : 'no'); m.textContent = data.ok[i] ? '✓' : '✕';
      li.appendChild(c); li.appendChild(t); li.appendChild(m);
      rows.appendChild(li);
    });

    var p = $('#certPromo');
    if (promo) { p.hidden = false; $('#certPromoTier').textContent = promo.n; }
    else p.hidden = true;

    $('#certFoot').textContent = tierOf(S.pts).n + ' · ' + S.pts + '점';
    var seal = $('#certSeal');
    seal.textContent = T.s;
    seal.classList.remove('on');
    void seal.offsetWidth;
    seal.classList.add('on');
  }
  function renderSavedResult() {
    var r = recToday;
    renderResult({ ok: r.ok.slice(), ids: r.ids.slice(), score: r.score }, null);
  }
  $('#btnAgain').addEventListener('click', function () { Snd.tap(); startPlay('practice'); });
  $('#btnGoRank').addEventListener('click', function () { setTab('rank'); });

  /* ── 공유 ─────────────────────────────── */
  function resultText() {
    var r = recToday;
    if (!r) return LINK;
    var got = r.ok.filter(Boolean).length;
    var T = TITLES[got];
    var marks = r.ok.map(function (v) { return v ? '✓' : '✕'; }).join(' ');
    return '우리말 나드리 · ' + dateShort(TODAY) + '\n' +
      T.t + ' — 세 걸음 중 ' + got + '걸음 (' + marks + ')\n' +
      tierOf(S.pts).n + ' · ' + S.pts + '점\n' + LINK;
  }
  function openShare() {
    var r = recToday;
    if (!r) { toast('오늘의 나드리를 먼저 풀어 주세요'); return; }
    var got = r.ok.filter(Boolean).length;
    var T = TITLES[got];
    $('#shDate').textContent = dateShort(TODAY) + ' · 우리말 나드리';
    $('#shTitle').textContent = T.t;
    var seals = $('#shSeals');
    seals.textContent = '';
    r.ok.forEach(function (v) {
      var i = document.createElement('i');
      i.className = v ? 'ok' : 'no';
      i.textContent = v ? '✓' : '✕';
      seals.appendChild(i);
    });
    $('#shMeta').textContent = tierOf(S.pts).n + ' · ' + S.pts + '점';
    $('#shareBack').hidden = false;
  }
  function closeShare() { $('#shareBack').hidden = true; }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    if (Nat && Nat.copy) {
      return Promise.resolve(Nat.copy(text)).then(function (ok) { return ok || legacyCopy(text); }).catch(function () { return legacyCopy(text); });
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  $('#btnShare').addEventListener('click', function () { Snd.tap(); openShare(); });

  /* ── 전면 광고 = 결과 보기 버튼 (별도 안내 시트 없음) ── */
  $('#btnCloseShare').addEventListener('click', closeShare);
  $('#shareBack').addEventListener('click', function (e) { if (e.target === $('#shareBack')) closeShare(); });
  $('#btnCopy').addEventListener('click', function () {
    copyText(resultText()).then(function (ok) { toast(ok ? '문구를 복사했어요' : '복사하지 못했어요'); });
  });
  $('#btnShareNow').addEventListener('click', function () {
    var text = resultText();
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else copyText(text).then(function (ok) { toast(ok ? '문구를 복사했어요' : '복사하지 못했어요'); });
  });

  /* ── 등급 ─────────────────────────────── */
  function renderRank() {
    var cur = tierIndex(S.pts);
    var list = $('#tierList');
    list.textContent = '';
    TIERS.forEach(function (t, i) {
      var el = document.createElement('div');
      el.className = 'tier' + (i === cur ? ' now' : '') + (i > cur ? ' lock' : '');
      var seal = document.createElement('span'); seal.className = 't-seal'; seal.textContent = t.e;
      var main = document.createElement('div'); main.className = 't-main';
      var nm = document.createElement('p'); nm.className = 't-name';
      nm.appendChild(document.createTextNode(t.n));
      if (i === cur) {
        var bd = document.createElement('span'); bd.className = 't-badge'; bd.textContent = '현재';
        nm.appendChild(bd);
      }
      var ds = document.createElement('p'); ds.className = 't-desc'; ds.textContent = t.d;
      main.appendChild(nm); main.appendChild(ds);

      var pg = document.createElement('p'); pg.className = 't-prog';
      if (i < cur) pg.textContent = '획득 · ' + t.at + '점';
      else if (i === cur) {
        var nt = TIERS[i + 1];
        if (nt) {
          pg.textContent = nt.n + '까지 ' + (nt.at - S.pts) + '점';
          var bar = document.createElement('div'); bar.className = 't-bar';
          var fill = document.createElement('i');
          var ratio = (S.pts - t.at) / (nt.at - t.at);
          fill.style.width = Math.round(Math.min(1, Math.max(0, ratio)) * 100) + '%';
          bar.appendChild(fill); main.appendChild(pg); main.appendChild(bar); el.appendChild(seal); el.appendChild(main); list.appendChild(el); return;
        }
        pg.textContent = '가장 높은 등급이에요';
      } else pg.textContent = t.at + '점에 열려요';
      main.appendChild(pg);
      el.appendChild(seal); el.appendChild(main);
      list.appendChild(el);
    });
  }

  /* ── 배움 노트 ────────────────────────── */
  function renderLearn() {
    var ids = Object.keys(S.wrong).map(Number);
    var items = ids.map(function (id) { return QS.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
    items.sort(function (a, b) { return (S.wrong[b.id] || '').localeCompare(S.wrong[a.id] || '') || b.id - a.id; });

    var list = $('#wList');
    list.textContent = '';
    $('#learnCount').textContent = items.length ? items.length + '문제' : '';
    $('#wEmpty').hidden = items.length > 0;
    $('#btnClearWrong').hidden = items.length === 0;

    items.forEach(function (item) {
      var box = document.createElement('button');
      box.type = 'button'; box.className = 'witem';
      var row = document.createElement('div'); row.className = 'row';
      var ct = document.createElement('span'); ct.className = 'ct'; ct.textContent = item.cat;
      var t = document.createElement('span'); t.className = 't';
      var parts = String(item.q).split('___');
      parts.forEach(function (part, i) {
        t.appendChild(document.createTextNode(part));
        if (i < parts.length - 1) {
          var b = document.createElement('b');
          b.textContent = item.opts[item.a];
          t.appendChild(b);
        }
      });
      if (parts.length === 1) t.appendChild(document.createTextNode('  → ' + item.opts[item.a]));
      var chev = document.createElement('span'); chev.className = 'chev'; chev.textContent = '▾';
      row.appendChild(ct); row.appendChild(t); row.appendChild(chev);
      box.appendChild(row);

      var body = document.createElement('div'); body.className = 'body'; body.hidden = true;
      var p = document.createElement('p'); p.textContent = item.why;
      var ex = document.createElement('div'); ex.className = 'ex';
      var lb = document.createElement('span'); lb.className = 'lb2'; lb.textContent = '예';
      var tx = document.createElement('span'); tx.textContent = item.ex;
      ex.appendChild(lb); ex.appendChild(tx);
      body.appendChild(p); body.appendChild(ex);
      box.appendChild(body);

      box.addEventListener('click', function () {
        body.hidden = !body.hidden;
        box.classList.toggle('open', !body.hidden);
        Snd.tap();
      });
      list.appendChild(box);
    });
  }
  $('#btnClearWrong').addEventListener('click', function () {
    if (!confirm('배움 노트를 비울까요?')) return;
    S.wrong = {}; save(); renderLearn(); toast('배움 노트를 비웠어요');
  });

  /* ── 화면 전환 ────────────────────────── */
  var tab = 'home';
  function showView(name) {
    ['home', 'play', 'result', 'rank', 'learn'].forEach(function (n) {
      var el = $('#view-' + n);
      if (el) el.hidden = n !== name;
    });
    var tabsHidden = (name === 'play' || name === 'result');
    $('#tabs').hidden = tabsHidden;
    if (name === 'home') { tab = 'home'; renderHome(); }
    $('#main').scrollTop = 0;
  }

  function setTab(t) {
    if (t === 'rank') { renderRank(); showView('rank'); }
    else if (t === 'learn') { renderLearn(); showView('learn'); }
    else { renderHome(); showView('home'); }
    tab = t;
    $$('.tab').forEach(function (b) {
      var on = b.dataset.tab === t;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }
  $$('.tab').forEach(function (b) {
    b.addEventListener('click', function () { Snd.tap(); setTab(b.dataset.tab); });
  });

  /* ── 뒤로가기 ─────────────────────────── */
  if (Nat && Nat.onBack) {
    Nat.onBack(function () {
      if (!$('#shareBack').hidden) { closeShare(); return true; }
      if (!$('#view-play').hidden || !$('#view-result').hidden) { P = null; renderHome(); showView('home'); return true; }
      if (tab !== 'home') { setTab('home'); return true; }
      return false;
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('#shareBack').hidden) closeShare();
  });

  /* ── 자정 지나면 새 나드리 ────────────── */
  function checkDay() {
    if (preview) return;
    var k = kstToday();
    if (k === TODAY) return;
    TODAY = k;
    todayQs = daySet(TODAY);
    recToday = S.days[TODAY] || null;
    P = null;
    renderHome();
    if (tab === 'rank') renderRank();
    if (tab === 'learn') renderLearn();
    showView('home');
  }
  setInterval(checkDay, 60000);

  /* ── 시작 ─────────────────────────────── */
  applySound();
  renderHome();
  var qtab = (location.search.match(/[?&]tab=(home|rank|learn|practice)/) || [])[1];
  if (qtab === 'rank' || qtab === 'learn') setTab(qtab);
  else if (qtab === 'practice') { setTab('home'); startPlay('practice'); }
  else showView('home');

  window.Nadri = {
    text: resultText,
    open: openShare,
    start: startPlay,
    cur: function () { return P ? { i: P.i, a: P.qs[P.i].a, n: P.qs[P.i].opts.length, locked: P.locked } : null; },
    state: function () { return { pts: S.pts, tier: tierOf(S.pts).n, today: recToday }; }
  };
})();
