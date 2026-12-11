/* ═══════════════════════════════════════════════════════════
   아침 기상 인증 일력 · app.js
   일어나면 꾹, 오늘의 도장. 기록은 이 기기에만 저장됩니다.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var Q = window.MORNING_QUOTES || [];
  var MISSIONS = window.MORNING_MISSIONS || [];
  var SKINS = window.MORNING_SKINS || [];
  var MS = window.MorningStamp || null;
  var ADTEST = /[?&]adtest=1(&|=|$)/.test(location.search);
  var KEY = 'moaon.morningStamp.v1';
  var DAY = 86400000;

  /* ── 작은 도구들 ─────────────────────────── */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dkey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseKey(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function nowHM() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function toMin(hm) { var p = String(hm).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function fromMin(v) { v = ((v % 1440) + 1440) % 1440; return pad(Math.floor(v / 60)) + ':' + pad(Math.round(v % 60)); }
  function fmtGap(m) {
    m = Math.abs(Math.round(m));
    if (m < 60) return m + '분';
    var h = Math.floor(m / 60), r = m % 60;
    return r ? h + '시간 ' + r + '분' : h + '시간';
  }
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  function dayOfYear(d) {
    var s = new Date(d.getFullYear(), 0, 1);
    return Math.floor((startOfDay(d) - s) / DAY);
  }
  function quoteIndex(d) {
    if (!Q.length) return 0;
    return ((dayOfYear(d) % Q.length) + Q.length) % Q.length;
  }
  function quoteOf(d) { return Q[quoteIndex(d)] || { t: '', a: '', k: '마음' }; }
  function lunarText(d) {
    try {
      var parts = new Intl.DateTimeFormat('ko-KR-u-ca-chinese', { month: 'long', day: 'numeric' }).formatToParts(d);
      var m = '', day = '';
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'month') m = parts[i].value;
        if (parts[i].type === 'day') day = parts[i].value;
      }
      if (!m || !day) return '';
      if (!/일$/.test(day)) day += '일';
      return '음력 ' + m + ' ' + day;
    } catch (e) { return ''; }
  }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  /* ── 상태 ───────────────────────────────── */
  var DEFAULT = {
    target: '07:00',
    skin: 'ink',
    unlocked: ['ink'],
    sound: true,
    haptic: true,
    records: {},
    missions: {},
    stampSeq: 0
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return clone(DEFAULT);
      var s = JSON.parse(raw);
      var out = clone(DEFAULT);
      if (s && typeof s === 'object') {
        if (typeof s.target === 'string') out.target = s.target;
        if (typeof s.skin === 'string') out.skin = s.skin;
        if (Array.isArray(s.unlocked)) out.unlocked = s.unlocked.slice();
        out.sound = s.sound !== false;
        out.haptic = s.haptic !== false;
        out.records = s.records && typeof s.records === 'object' ? s.records : {};
        out.missions = s.missions && typeof s.missions === 'object' ? s.missions : {};
        if (typeof s.stampSeq === 'number') out.stampSeq = s.stampSeq;
      }
      if (out.unlocked.indexOf('ink') < 0) out.unlocked.unshift('ink');
      return out;
    } catch (e) { return clone(DEFAULT); }
  }
  var state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function skinById(id) {
    for (var i = 0; i < SKINS.length; i++) if (SKINS[i].id === id) return SKINS[i];
    return SKINS[0] || { id: 'ink', name: '기본', color: '#BC3F2C', soft: 'rgba(188,63,44,.14)' };
  }

  /* ── 효과음 (Web Audio) ─────────────────── */
  var Sfx = (function () {
    var ctx = null;
    function ensure() {
      if (!state.sound) return null;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!ctx) ctx = new AC();
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
      } catch (e) { return null; }
    }
    function noise(c, dur) {
      var len = Math.floor(c.sampleRate * dur);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var fade = 1 - i / len;
        data[i] = (Math.random() * 2 - 1) * (0.35 + fade * 0.65);
      }
      var src = c.createBufferSource();
      src.buffer = buf;
      return src;
    }
    function tear() {
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      var src = noise(c, 0.42);
      var bp = c.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = 0.9;
      bp.frequency.setValueAtTime(2400, t);
      bp.frequency.exponentialRampToValueAtTime(700, t + 0.4);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.30, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.16);
      g.gain.exponentialRampToValueAtTime(0.24, t + 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      src.connect(bp).connect(g).connect(c.destination);
      src.start(t); src.stop(t + 0.44);
    }
    function thud() {
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      var o = c.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(180, t);
      o.frequency.exponentialRampToValueAtTime(46, t + 0.24);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.55, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + 0.36);

      var src = noise(c, 0.14);
      var lp = c.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 900;
      var ng = c.createGain();
      ng.gain.setValueAtTime(0.34, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      src.connect(lp).connect(ng).connect(c.destination);
      src.start(t); src.stop(t + 0.15);
    }
    function chime() {
      var c = ensure(); if (!c) return;
      var t0 = c.currentTime;
      var notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach(function (f, i) {
        var t = t0 + i * 0.085;
        var o = c.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        var g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(i === 3 ? 0.055 : 0.10, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 1.05);
        o.connect(g).connect(c.destination);
        o.start(t); o.stop(t + 1.1);
      });
    }
    function tick() {
      var c = ensure(); if (!c) return;
      var t = c.currentTime;
      var o = c.createOscillator();
      o.type = 'triangle'; o.frequency.value = 880;
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0004, t + 0.11);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + 0.12);
    }
    return { tear: tear, thud: thud, chime: chime, tick: tick };
  })();

  function vibrate(pattern, haptic) {
    if (state.haptic) {
      try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
    }
    if (MS && MS.haptic) { try { MS.haptic(haptic || 'light'); } catch (e) {} }
  }

  /* ── 화면 요소 ──────────────────────────── */
  var el = {};
  [
    'dateMonth','dateDay','dateWeek','dateYear','lunarTop','quoteKind','quoteNo','quoteText','quoteBy',
    'missionList','missionCount','goalTime','nowTime','stampStage','stampBtn','stampCta','stampCtaTxt',
    'stampCtaTime','stampTitle','stampSub','resultCard','rcVerdict','rcBadge','rcTime','rcStreak','rcLine',
    'pageCard','photoStamp','pathTitle','pathCount','pathTrack','pathNote','todayFoot',
    'statStreak','statMonth','statAvg','calTitle','calGrid','calPrev','calNext','weekGoal','weekChart',
    'recHeroSub','reportBtn','skinGrid','skinCurrent','bookList','bookCount','miniGoal',
    'sharePreview','goalInput','quickTimes','adTitle','adBody','adNote','adGoTxt','adPlay','adCount',
    'dayKicker','dayTitle','dayStamp','dayLine','setGoal','setSound','setHaptic','repGrid','repDays',
    'repHighlight','reportKicker','reportTitle','reportLead','toast','stampZone',
    'btnOpenGoal2','btnOpenSettings2','btnGoRecord','btnSettings','btnSound','btnShare','btnShareDay',
    'btnShareNow','btnDownload','btnShareFromReport','setGoalRow','setReStamp','setReset','adGo','adSkip',
    'btnBookFilter','btnReport','btnGoal','goalSave','stampVerdict',
    'confirmTitle','confirmBody','confirmYes','confirmNo','confirmKicker'
  ].forEach(function (id) { el[id] = $(id); });

  var today = startOfDay(new Date());
  var todayKey = dkey(today);
  var view = 'today';
  var calY = today.getFullYear(), calM = today.getMonth();
  var adCtx = null;

  /* ── 목표 시간 ──────────────────────────── */
  function targetMin() { return toMin(state.target); }

  /* ── 오늘의 미션 ────────────────────────── */
  function missionIndices(d) {
    var n = MISSIONS.length || 1;
    var base = dayOfYear(d);
    var out = [];
    for (var i = 0; i < 3; i++) {
      var idx = (base * 3 + i * 5 + i * i) % n;
      var guard = 0;
      while (out.indexOf(idx) >= 0 && guard++ < n) idx = (idx + 1) % n;
      out.push(idx);
    }
    return out;
  }
  function missionState(d) {
    var k = dkey(d);
    if (!Array.isArray(state.missions[k])) state.missions[k] = [false, false, false];
    return state.missions[k];
  }

  /* ── 판정 ───────────────────────────────── */
  function judge(actual, target) {
    var diff = actual - target;
    if (diff <= -1) {
      return {
        v: 'perfect', label: '완벽 기상!',
        badge: '목표보다 ' + fmtGap(diff) + ' 빨라요',
        line: '오늘도 스스로 하루를 열었어요.'
      };
    }
    if (diff <= 5) {
      return {
        v: 'ontime', label: '딱 맞췄어요!',
        badge: diff === 0 ? '목표 시각에 정확히 맞췄어요' : '목표에서 ' + fmtGap(diff) + ', 충분히 잘했어요',
        line: '목표한 시간에 정확히 도착했어요.'
      };
    }
    return {
      v: 'late', label: '조금 늦잠',
      badge: '목표보다 ' + fmtGap(diff) + ' 늦었어요',
      line: '늦었지만 일어났어요. 그게 오늘의 첫 성공이에요.'
    };
  }

  /* ── 연속/통계 ──────────────────────────── */
  function streakFrom(records, fromDate) {
    var d = startOfDay(fromDate);
    if (!records[dkey(d)]) d = addDays(d, -1);
    var n = 0;
    while (records[dkey(d)] && n < 4000) { n++; d = addDays(d, -1); }
    return n;
  }
  function monthRecords(y, m) {
    var out = [];
    Object.keys(state.records).forEach(function (k) {
      var p = k.split('-');
      if (+p[0] === y && (+p[1] - 1) === m) out.push({ key: k, rec: state.records[k], date: parseKey(k) });
    });
    out.sort(function (a, b) { return a.date - b.date; });
    return out;
  }
  function avgMinutes(list) {
    if (!list.length) return null;
    var sum = 0;
    list.forEach(function (x) { sum += toMin(x.rec.t); });
    return sum / list.length;
  }
  function longestStreakIn(list) {
    if (!list.length) return 0;
    var best = 1, cur = 1;
    for (var i = 1; i < list.length; i++) {
      if ((list[i].date - list[i - 1].date) === DAY) { cur++; } else { cur = 1; }
      if (cur > best) best = cur;
    }
    return best;
  }

  /* ── 스킨 적용 ──────────────────────────── */
  function applySkin() {
    var sk = skinById(state.skin);
    document.documentElement.style.setProperty('--stamp', sk.color);
    document.documentElement.style.setProperty('--stamp-soft', sk.soft);
    if (el.skinCurrent) el.skinCurrent.textContent = sk.name;
    if (el.photoStamp) el.photoStamp.style.color = sk.color;
    if (el.dayStamp) el.dayStamp.style.color = sk.color;
  }

  /* ── 오늘 화면 ──────────────────────────── */
  function renderToday() {
    var q = quoteOf(today);
    el.dateMonth.textContent = (today.getMonth() + 1) + '월';
    el.dateDay.textContent = today.getDate();
    el.dateWeek.textContent = WEEK[today.getDay()] + '요일';
    var lunar = lunarText(today);
    el.lunarTop.textContent = lunar || (today.getFullYear() + '년');
    el.quoteKind.textContent = '오늘의 ' + (q.k === '건강' ? '건강 팁' : q.k === '속담' ? '속담' : q.k === '명언' ? '아침 문장' : '아침 문장');
    el.quoteNo.textContent = 'No. ' + pad(quoteIndex(today) + 1);
    el.quoteText.textContent = q.t;
    el.quoteBy.textContent = '— ' + q.a;

    el.goalTime.textContent = state.target;
    el.setGoal.textContent = state.target;
    el.miniGoal.textContent = state.target;
    el.weekGoal.textContent = state.target;
    el.goalInput.value = state.target;

    renderMissions();
    renderStampState();
    renderPath();
    applySkin();
    el.nowTime.textContent = nowHM();
    if (!state.records[todayKey]) el.stampCtaTime.textContent = nowHM();
  }

  function renderMissions() {
    var idx = missionIndices(today);
    var st = missionState(today);
    var done = st.filter(Boolean).length;
    el.missionCount.textContent = done + '/3';
    el.missionList.innerHTML = '';
    idx.forEach(function (mi, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mission-item' + (st[i] ? ' on' : '');
      b.setAttribute('aria-pressed', st[i] ? 'true' : 'false');
      b.innerHTML = '<span class="ck" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.8l4.4 4.4L19.5 6.6"/></svg></span>' +
        '<span class="mission-label">' + esc(MISSIONS[mi]) + '</span>';
      b.addEventListener('click', function () {
        var s = missionState(today);
        s[i] = !s[i];
        save();
        if (state.sound) Sfx.tick();
        vibrate(8);
        renderMissions();
      });
      el.missionList.appendChild(b);
    });
  }

  function verdictOf(rec) {
    var v = rec.verdict;
    if (v === 'perfect' || v === 'ontime' || v === 'late') return v;
    return judge(toMin(rec.t), toMin(rec.target || state.target)).v;
  }

  function renderStampState() {
    var rec = state.records[todayKey];
    var has = !!rec;
    el.stampBtn.classList.remove('slam');
    el.stampBtn.classList.toggle('ghost', !has);
    el.stampStage.classList.toggle('stamped', has);
    el.stampBtn.disabled = has;
    el.stampBtn.setAttribute('aria-label', has ? '오늘 기상 도장을 찍었어요' : '지금 일어났어요, 기상 도장 찍기');
    if (has) {
      var sk = skinById(rec.skin || state.skin);
      el.stampBtn.style.color = sk.color;
      el.stampCta.disabled = false;
      el.stampCta.classList.add('gold');
      el.stampCta.classList.remove('red');
      el.stampCta.querySelector('.cta-sun').textContent = '↗';
      el.stampCtaTxt.textContent = '인증 카드 저장';
      el.stampCtaTime.textContent = rec.t;
      el.photoStamp.hidden = false;
      el.photoStamp.style.color = sk.color;
      el.photoStamp.innerHTML = '<svg viewBox="0 0 240 240"><use href="#stamp-symbol"></use></svg>';
      var sv = verdictOf(rec);
      var svLabel = sv === 'perfect' ? '완벽 기상!' : sv === 'ontime' ? '딱 맞췄어요!' : '조금 늦잠';
      if (el.stampVerdict) {
        el.stampVerdict.hidden = false;
        el.stampVerdict.innerHTML = '<b>' + svLabel + '</b> ' + rec.t + '<span> · ' + streakFrom(state.records, today) + '일 연속</span>';      }
      renderResult(rec);
      el.todayFoot.textContent = '내일 아침 ' + state.target + '에 또 만나요';
    } else {
      el.stampBtn.style.color = '';
      el.stampCta.disabled = false;
      el.stampCta.classList.add('red');
      el.stampCta.classList.remove('gold');
      el.stampCta.querySelector('.cta-sun').textContent = '☀';
      el.stampCtaTxt.textContent = '기상 도장 찍기';
      el.stampCtaTime.textContent = nowHM();
      el.photoStamp.hidden = true;
      if (el.stampVerdict) el.stampVerdict.hidden = true;
      el.resultCard.hidden = true;
      el.todayFoot.textContent = '지금 도장을 찍으면 오늘의 기록이 시작돼요';
    }
  }

  function renderResult(rec) {
    var v = verdictOf(rec);
    var label = v === 'perfect' ? '완벽 기상!' : v === 'ontime' ? '딱 맞췄어요!' : '조금 늦잠';
    var diff = toMin(rec.t) - toMin(rec.target || state.target);
    var badge = v === 'perfect' ? '목표보다 ' + fmtGap(diff) + ' 빨라요'
      : v === 'ontime' ? (diff === 0 ? '목표 시각에 정확히 맞췄어요' : '목표에서 ' + fmtGap(diff) + ', 충분히 잘했어요')
        : '목표보다 ' + fmtGap(diff) + ' 늦었어요';
    var line = v === 'perfect' ? '오늘도 스스로 하루를 열었어요.'
      : v === 'ontime' ? '목표한 시간에 정확히 도착했어요.'
        : '늦었지만 일어났어요. 그게 오늘의 첫 성공이에요.';
    el.rcVerdict.textContent = label;
    el.rcBadge.textContent = badge;
    el.rcTime.textContent = rec.t;
    el.rcStreak.textContent = streakFrom(state.records, today) + '일';
    el.rcLine.textContent = line;
    el.resultCard.hidden = false;
  }

  function renderPath() {
    var streak = streakFrom(state.records, today);
    var N = 21;
    el.pathTitle.textContent = streak > 0 ? streak + '일 이어가는 중' : '첫 도장을 기다려요';
    el.pathCount.textContent = Math.min(streak, N) + ' / ' + N;
    el.pathTrack.innerHTML = '';
    for (var i = N - 1; i >= 0; i--) {
      var d = addDays(today, -i);
      var on = !!state.records[dkey(d)];
      var dot = document.createElement('span');
      dot.className = 'path-dot' + (on ? ' on' : '') + (i === 0 ? ' today' : '') + ((N - i) % 7 === 0 ? ' milestone' : '');
      el.pathTrack.appendChild(dot);
    }
    if (!streak) el.pathNote.textContent = '오늘 도장을 찍으면 21일 아침 길이 시작돼요.';
    else if (streak < 21) el.pathNote.textContent = (streak + 1) + '일째를 향해 가고 있어요. 하루 더 찍으면 길이 조금 더 밝아져요.';
    else el.pathNote.textContent = '21일을 채웠어요. 이제 새 길이 열려요.';
  }

  /* ── 도장 찍기 ──────────────────────────── */
  function spawnSparks() {
    var box = $('sparks');
    box.innerHTML = '';
    for (var i = 0; i < 16; i++) {
      var s = document.createElement('span');
      s.className = 'spark';
      var ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.4;
      var dist = 74 + Math.random() * 64;
      s.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      s.style.setProperty('--dy', Math.sin(ang) * dist * 0.9 + 'px');
      s.style.animationDelay = (Math.random() * 0.06) + 's';
      s.style.width = s.style.height = (4 + Math.random() * 5) + 'px';
      box.appendChild(s);
    }
    setTimeout(function () { box.innerHTML = ''; }, 950);
  }

  function stampNow() {
    if (state.records[todayKey]) return;
    var t = nowHM();
    var target = state.target;
    var diff = toMin(t) - toMin(target);
    var v = judge(toMin(t), toMin(target));
    state.records[todayKey] = {
      t: t, ts: Date.now(), target: target,
      verdict: v.v, diff: diff, skin: state.skin
    };
    state.stampSeq++;
    save();

    el.stampBtn.classList.remove('slam');
    void el.stampBtn.offsetWidth;
    el.stampBtn.classList.add('slam');
    el.pageCard.classList.remove('thump');
    void el.pageCard.offsetWidth;
    el.pageCard.classList.add('thump');
    spawnSparks();

    if (state.sound) Sfx.tear();
    vibrate([12, 32, 18]);
    setTimeout(function () {
      if (state.sound) Sfx.thud();
      vibrate([36]);
    }, 105);
    setTimeout(function () {
      if (state.sound) Sfx.chime();
      renderStampState();
      renderPath();
      renderRecord();
      renderBook();
    }, 400);
  }

  /* ── 캘린더 ─────────────────────────────── */
  function renderCalendar() {
    var first = new Date(calY, calM, 1);
    var days = new Date(calY, calM + 1, 0).getDate();
    var lead = first.getDay();
    el.calTitle.textContent = calY + '년 ' + (calM + 1) + '월';
    el.calGrid.innerHTML = '';
    for (var i = 0; i < lead; i++) {
      var blank = document.createElement('span');
      blank.className = 'cal-cell empty';
      el.calGrid.appendChild(blank);
    }
    for (var d = 1; d <= days; d++) {
      var date = new Date(calY, calM, d);
      var k = dkey(date);
      var rec = state.records[k];
      var cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cal-cell' + (rec ? ' stamped ' + verdictOf(rec) : '') + (k === todayKey ? ' today' : '');
      if (rec) {
        cell.setAttribute('aria-label', (calM + 1) + '월 ' + d + '일, ' + rec.t + ' 기상');
        cell.innerHTML = '<span class="seal">' + d + '</span><span class="tm">' + esc(rec.t) + '</span>';
      } else {
        cell.setAttribute('aria-label', (calM + 1) + '월 ' + d + '일, 기록 없음');
        cell.innerHTML = '<span class="d">' + d + '</span>';
      }
      cell.addEventListener('click', (function (dd, rr) {
        return function () {
          if (rr) openDay(dd, rr);
          else if (dd <= today) toast('이 날은 도장이 없어요');
        };
      })(date, rec));
      el.calGrid.appendChild(cell);
    }
    var isCurrent = (calY === today.getFullYear() && calM === today.getMonth());
    el.calNext.disabled = isCurrent;
    el.calNext.style.opacity = isCurrent ? '.35' : '';
  }
  function renderRecord() {
    var streak = streakFrom(state.records, today);
    var list = monthRecords(today.getFullYear(), today.getMonth());
    var success = list.filter(function (x) { var v = verdictOf(x.rec); return v === 'perfect' || v === 'ontime'; }).length;
    var avg = avgMinutes(list);
    el.statStreak.textContent = streak;
    el.statMonth.textContent = list.length;
    el.statAvg.textContent = avg == null ? '--:--' : fromMin(avg);
    el.recHeroSub.textContent = list.length
      ? '이번 달 ' + list.length + '일 기록 · 목표 달성 ' + success + '일'
      : '첫 도장을 찍으면 기록이 쌓여요';
    renderCalendar();
    renderChart();
  }

  function renderChart() {
    var days = [];
    for (var i = 6; i >= 0; i--) days.push(addDays(today, -i));
    var recs = days.map(function (d) { return state.records[dkey(d)] || null; });
    var scaleMin = 240, scaleMax = 720;
    el.weekChart.innerHTML = '';
    var targetY = 0;

    function yFor(m) {
      var v = Math.max(scaleMin, Math.min(scaleMax, m));
      return ((scaleMax - v) / (scaleMax - scaleMin)) * 104;
    }
    targetY = yFor(targetMin());

    var line = document.createElement('span');
    line.className = 'target';
    line.style.top = (12 + (104 - targetY)) + 'px';
    line.innerHTML = '<span>' + state.target + '</span>';
    el.weekChart.appendChild(line);

    days.forEach(function (d, i) {
      var rec = recs[i];
      var col = document.createElement('div');
      col.className = 'chart-col';
      var h = 6, cls = 'empty', val = '';
      if (rec) {
        var v = verdictOf(rec);
        cls = v;
        h = Math.max(8, Math.min(104, yFor(toMin(rec.t))));
        val = rec.t;
      }
      col.innerHTML = '<div class="bar-wrap">' + (val ? '<span class="val" style="bottom:' + (h + 5) + 'px">' + val + '</span>' : '') +
        '<i class="chart-bar ' + cls + '" style="height:' + h + 'px"></i></div>' +
        '<div class="chart-x' + (dkey(d) === todayKey ? ' today' : '') + '"><b>' + WEEK[d.getDay()] + '</b><span>' + (d.getMonth() + 1) + '/' + d.getDate() + '</span></div>';
      el.weekChart.appendChild(col);
    });
  }

  /* ── 하루 기록 시트 ─────────────────────── */
  function openDay(date, rec) {
    var v = verdictOf(rec);
    el.dayKicker.textContent = (date.getMonth() + 1) + '월 ' + date.getDate() + '일 ' + WEEK[date.getDay()] + '요일';
    el.dayTitle.textContent = v === 'perfect' ? '완벽 기상!' : v === 'ontime' ? '딱 맞췄어요!' : '조금 늦잠';
    el.dayStamp.style.color = skinById(rec.skin || 'ink').color;
    el.dayStamp.innerHTML = '<svg viewBox="0 0 240 240"><use href="#stamp-symbol"></use></svg>';
    var diff = toMin(rec.t) - toMin(rec.target || state.target);
    el.dayLine.textContent = rec.t + ' 기상 · ' + (diff <= -1 ? '목표보다 ' + fmtGap(diff) + ' 빨라요' : diff <= 5 ? '목표에 딱 맞췄어요' : '목표보다 ' + fmtGap(diff) + ' 늦었어요');
    el.btnShareDay.onclick = function () { closeSheet('dayBack'); openShare(date, rec); };
    openSheet('dayBack');
  }

  /* ── 월간 리포트 ────────────────────────── */
  function openReport() {
    var list = monthRecords(today.getFullYear(), today.getMonth());
    var m = today.getMonth() + 1;
    el.reportKicker.textContent = m + '월 리포트';
    el.reportTitle.textContent = '이번 달 아침';
    var success = list.filter(function (x) { var v = verdictOf(x.rec); return v === 'perfect' || v === 'ontime'; }).length;
    var rate = list.length ? Math.round(success / list.length * 100) : 0;
    var avg = avgMinutes(list);
    var best = null;
    list.forEach(function (x) {
      if (!best || toMin(x.rec.t) < toMin(best.rec.t)) best = x;
    });

    el.reportLead.textContent = !list.length
      ? '아직 도장이 없어요. 오늘 한 번 찍으면 리포트가 열려요.'
      : rate >= 80 ? '이번 달 아침은 아주 단단했어요.' : rate >= 50 ? '목표를 지킨 날이 절반을 넘었어요.' : '천천히 쌓이고 있어요. 내일 한 번 더.';

    el.repGrid.innerHTML =
      cell('도장 찍은 날', list.length + '<i>일</i>') +
      cell('목표 달성률', rate + '<i>%</i>') +
      cell('평균 기상', avg == null ? '--:--' : fromMin(avg)) +
      cell('최장 연속', longestStreakIn(list) + '<i>일</i>');

    var byDow = [[], [], [], [], [], [], []];
    list.forEach(function (x) { byDow[x.date.getDay()].push(toMin(x.rec.t)); });
    el.repDays.innerHTML = '';
    byDow.forEach(function (arr, i) {
      var av = arr.length ? arr.reduce(function (a, b) { return a + b; }, 0) / arr.length : null;
      var w = av == null ? 0 : Math.max(6, Math.min(100, (660 - av) / (660 - 300) * 100));
      var d = document.createElement('div');
      d.className = 'rep-day';
      d.innerHTML = '<span class="rl">' + WEEK[i] + '</span><div class="rb"><i style="width:' + w + '%"></i></div><span class="rt">' + (av == null ? '-' : fromMin(av)) + '</span>';
      el.repDays.appendChild(d);
    });

    if (best) {
      var diff = toMin(best.rec.t) - toMin(best.rec.target || state.target);
      var when = diff <= -1 ? '목표보다 ' + fmtGap(diff) + ' 빨랐어요.'
        : diff <= 5 ? '목표 시각에 딱 맞췄어요.'
          : '목표보다 ' + fmtGap(diff) + ' 늦었지만 도장은 찍었어요.';
      el.repHighlight.textContent = (best.date.getMonth() + 1) + '월 ' + best.date.getDate() + '일 ' +
        WEEK[best.date.getDay()] + '요일 · ' + best.rec.t + ' 기상, ' + when;
    } else {
      el.repHighlight.textContent = '아직 하이라이트가 없어요.';
    }
    el.btnShareFromReport.onclick = function () {
      var d = list.length ? list[list.length - 1] : { date: today, rec: state.records[todayKey] };
      if (!d.rec) { toast('먼저 오늘 도장을 찍어 주세요'); return; }
      closeSheet('reportBack');
      openShare(d.date, d.rec);
    };
    openSheet('reportBack');
  }
  function cell(cap, val) { return '<div class="rep-cell"><span>' + cap + '</span><b>' + val + '</b></div>'; }

  /* ── 일력 · 스킨 · 문장 ─────────────────── */
  function renderBook() {
    var collected = {};
    var count = 0;
    Object.keys(state.records).forEach(function (k) {
      var qi = quoteIndex(parseKey(k));
      if (!collected[qi]) { collected[qi] = true; count++; }
    });
    el.bookCount.textContent = count;
    el.skinGrid.innerHTML = '';
    SKINS.forEach(function (sk) {
      var owned = state.unlocked.indexOf(sk.id) >= 0;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'skin' + (state.skin === sk.id ? ' on' : '') + (owned ? '' : ' locked');
      b.style.color = sk.color;
      b.setAttribute('aria-label', sk.name + (owned ? '' : ' · 광고로 열기'));
      b.innerHTML = '<span class="sis"><svg viewBox="0 0 240 240"><use href="#stamp-symbol"></use></svg></span>' +
        '<span class="sn">' + esc(sk.name.split(' · ')[0]) + '</span>' +
        (owned ? (state.skin === sk.id ? '<span class="sl">사용 중</span>' : '') :
          '<span class="lock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.4 10.5V8a3.6 3.6 0 0 1 7.2 0v2.5"/></svg>AD</span>');
      b.addEventListener('click', function () { chooseSkin(sk); });
      el.skinGrid.appendChild(b);
    });

    el.bookList.innerHTML = '';
    Q.forEach(function (q, i) {
      if (bookFilter === 'health' && q.k !== '건강') return;
      var row = document.createElement('div');
      row.className = 'book-row' + (i === quoteIndex(today) ? ' today' : '') + (collected[i] ? '' : ' unseen');
      row.innerHTML = '<span class="bk">' + pad(i + 1) + '</span><span class="bt">' + esc(q.t) +
        '<span class="ba">' + esc(q.a) + '</span></span>';
      el.bookList.appendChild(row);
    });
  }
  var bookFilter = 'all';
  function chooseSkin(sk) {
    if (state.unlocked.indexOf(sk.id) >= 0) {
      state.skin = sk.id;
      save();
      applySkin();
      renderStampState();
      renderBook();
      if (state.sound) Sfx.tick();
      vibrate(10);
      toast(sk.name.split(' · ')[0] + ' 도장으로 바꿨어요');
      return;
    }
    adCtx = {
      onWatch: function (ok) {
        if (!ok) { toast('광고를 끝까지 봐야 도장이 열려요'); return; }
        if (state.unlocked.indexOf(sk.id) < 0) state.unlocked.push(sk.id);
        state.skin = sk.id;
        save();
        applySkin();
        renderStampState();
        renderBook();
        if (state.sound) Sfx.chime();
        toast(sk.name.split(' · ')[0] + ' 도장이 열렸어요');
      },
      onSkip: function () { toast('광고를 보면 이 도장을 열 수 있어요'); }
    };
    el.adTitle.innerHTML = '도장을 열기 전에<br>짧은 광고가 한 편 나와요';
    el.adBody.textContent = '광고를 끝까지 보면 이 도장이 내 것이 돼요. 중간에 닫으면 열리지 않아요.';
    el.adNote.textContent = '보상형 광고 1편 · 끝까지 봐야 열려요';
    el.adGoTxt.textContent = '광고 보고 도장 열기';
    $('adSkip').textContent = '다음에';
    openSheet('adBack');
  }

  /* ── 광고 ───────────────────────────────── */
  function requestAd(allowNoAd) {
    if (MS && MS.inToss) {
      if (MS.adReady && MS.adReady()) {
        MS.showRewardAd(function (ok) { adCtx && adCtx.onWatch(ok); });
        return;
      }
      if (ADTEST) { fakeAd(function (ok) { adCtx && adCtx.onWatch(ok); }); return; }
      toast(allowNoAd ? '지금은 광고 없이 바로 열게요' : '광고를 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요');
      adCtx && adCtx.onWatch(!!allowNoAd);
      return;
    }
    if (ADTEST) { fakeAd(function (ok) { adCtx && adCtx.onWatch(ok); }); return; }
    toast(allowNoAd ? '광고는 토스 앱에서 나와요. 지금은 바로 열게요' : '토스 앱에서 광고를 보면 이 도장을 열 수 있어요');
    adCtx && adCtx.onWatch(!!allowNoAd);
  }
  function fakeAd(done) {
    var left = 5;
    el.adCount.textContent = left;
    el.adPlay.hidden = false;
    var timer = setInterval(function () {
      left--;
      el.adCount.textContent = Math.max(left, 0);
      if (left <= 0) {
        clearInterval(timer);
        setTimeout(function () { el.adPlay.hidden = true; done(true); }, 320);
      }
    }, 1000);
  }

  /* ── 인증 카드 (Canvas) ─────────────────── */
  var heroImg = null, dawnImg = null;
  function loadImages() {
    heroImg = new Image(); heroImg.src = 'assets/hero.webp?v=1';
    dawnImg = new Image(); dawnImg.src = 'assets/dawn-full.webp?v=1';
  }
  function cover(ctx, img, x, y, w, h) {
    if (!img || !img.width) return;
    var r = Math.max(w / img.width, h / img.height);
    var iw = img.width * r, ih = img.height * r;
    ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function drawStampOn(ctx, cx, cy, r, color, sub) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-7 * Math.PI / 180);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.94;
    ctx.lineWidth = r * 0.085;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = r * 0.018;
    ctx.globalAlpha = 0.72;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.80, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.93;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 ' + Math.round(r * 0.40) + 'px MorningSerif, serif';
    ctx.fillText('기상', 0, -r * 0.17);
    ctx.fillText('인증', 0, r * 0.25);
    ctx.globalAlpha = 0.8;
    ctx.font = '700 ' + Math.round(r * 0.115) + 'px MorningSerif, serif';
    ctx.fillText(sub || 'MORNING', 0, r * 0.60);
    // ink specks
    for (var i = 0; i < 40; i++) {
      var a = Math.random() * Math.PI * 2, rr = Math.random() * r * 0.92;
      ctx.globalAlpha = 0.05 + Math.random() * 0.18;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, Math.random() * r * 0.016 + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  function wrapText(ctx, text, x, y, maxW, lh) {
    var words = String(text).split(' ');
    var line = '', lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    return lines.length;
  }

  function buildCard(date, rec) {
    var W = 1080, H = 1350;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var sk = skinById(rec.skin || state.skin);
    var v = verdictOf(rec);
    var label = v === 'perfect' ? '완벽 기상!' : v === 'ontime' ? '딱 맞췄어요!' : '조금 늦잠';
    var diff = toMin(rec.t) - toMin(rec.target || state.target);
    var q = quoteOf(date);
    var streak = streakFrom(state.records, date);

    ctx.fillStyle = '#FBF3E3';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    cover(ctx, heroImg, 0, 0, W, 620);
    var g = ctx.createLinearGradient(0, 0, 0, 620);
    g.addColorStop(0, 'rgba(40,24,10,.48)');
    g.addColorStop(.38, 'rgba(40,24,10,.06)');
    g.addColorStop(.62, 'rgba(40,24,10,.10)');
    g.addColorStop(1, 'rgba(40,24,10,.62)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 620);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,244,226,.9)';
    ctx.font = '700 30px MorningSerif, serif';
    ctx.fillText('오늘의 일력', 70, 92);
    ctx.font = '500 28px sans-serif';
    ctx.fillText(date.getFullYear() + '년 ' + (date.getMonth() + 1) + '월', 70, 140);
    ctx.textAlign = 'right';
    ctx.font = '500 26px sans-serif';
    var lunar = lunarText(date);
    if (lunar) ctx.fillText(lunar, W - 70, 92);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFF8EA';
    ctx.font = '700 158px MorningSerif, serif';
    ctx.fillText(String(date.getDate()), 62, 592);
    var dayW = ctx.measureText(String(date.getDate())).width;
    ctx.font = '500 34px MorningSerif, serif';
    ctx.fillText('일', 62 + dayW + 12, 588);
    ctx.font = '700 38px sans-serif';
    ctx.fillText(WEEK[date.getDay()] + '요일', 62 + dayW + 62, 548);

    ctx.fillStyle = '#FBF3E3';
    ctx.fillRect(0, 620, W, H - 620);
    ctx.fillStyle = 'rgba(188,63,44,.9)';
    ctx.fillRect(70, 664, 54, 4);

    ctx.fillStyle = '#3A2A18';
    ctx.font = '700 78px MorningSerif, serif';
    ctx.fillText(label, 70, 772);

    ctx.font = '600 30px sans-serif';
    ctx.fillStyle = '#8A6A46';
    var badge = v === 'perfect' ? '목표보다 ' + fmtGap(diff) + ' 빨라요'
      : v === 'ontime' ? '목표 시각에 딱 맞췄어요'
        : '목표보다 ' + fmtGap(diff) + ' 늦었어요';
    ctx.fillText(badge, 72, 820);

    ctx.fillStyle = '#2F2417';
    ctx.font = '700 92px MorningSerif, serif';
    ctx.fillText(rec.t, 68, 940);
    ctx.font = '600 26px sans-serif';
    ctx.fillStyle = '#9A8669';
    ctx.fillText('기상 도장', 72, 978);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#718C6A';
    ctx.font = '800 48px sans-serif';
    ctx.fillText(streak + '일', W - 74, 928);
    ctx.fillStyle = '#9A8669';
    ctx.font = '600 26px sans-serif';
    ctx.fillText('연속 기상', W - 74, 966);
    ctx.textAlign = 'left';

    drawStampOn(ctx, W - 218, 748, 146, sk.color, (date.getMonth() + 1) + '.' + date.getDate());

    ctx.fillStyle = 'rgba(120,90,50,.14)';
    ctx.fillRect(70, 1010, W - 140, 1);

    ctx.fillStyle = 'rgba(188,63,44,.82)';
    ctx.font = '700 22px sans-serif';
    ctx.fillText('오늘의 문장', 70, 1062);

    ctx.fillStyle = '#4A3926';
    ctx.font = '400 34px MorningSerif, serif';
    wrapText(ctx, '“' + q.t + '”', 70, 1110, W - 140, 48);
    ctx.fillStyle = '#9A8669';
    ctx.font = '500 24px sans-serif';
    ctx.fillText('— ' + q.a, 70, 1166);

    ctx.save();
    ctx.globalAlpha = 0.035;
    ctx.fillStyle = '#8A4A2C';
    ctx.font = '700 320px MorningSerif, serif';
    ctx.textAlign = 'center';
    ctx.fillText('朝', W - 210, 1290);
    ctx.restore();

    ctx.fillStyle = '#B79A6C';
    ctx.font = '600 24px sans-serif';
    ctx.fillText('아침 기상 인증 일력', 70, 1294);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#C5A87A';
    ctx.font = '700 24px sans-serif';
    ctx.fillText('MOAON', W - 70, 1294);
    return cv;
  }

  var shareState = null;
  function openShare(date, rec) {
    shareState = { date: date, rec: rec };
    var draw = function () {
      var cv = buildCard(date, rec);
      el.sharePreview.src = cv.toDataURL('image/png');
      el.btnShareNow.onclick = function () { doShare(cv, date); };
      el.btnDownload.onclick = function () { doDownload(cv, date); };
      openSheet('shareBack');
    };
    try {
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
      else draw();
    } catch (e) { draw(); }
  }
  function fileName(date) {
    return '아침기상인증_' + date.getFullYear() + pad(date.getMonth() + 1) + pad(date.getDate()) + '.png';
  }
  function doDownload(cv, date) {
    try {
      var a = document.createElement('a');
      a.href = cv.toDataURL('image/png');
      a.download = fileName(date);
      document.body.appendChild(a); a.click(); a.remove();
      toast('이미지로 저장했어요');
    } catch (e) { toast('저장하지 못했어요'); }
  }
  function doShare(cv, date) {
    var dataUrl = cv.toDataURL('image/png');
    function fallback() { doDownload(cv, date); }
    try {
      cv.toBlob(function (blob) {
        if (!blob) return fallback();
        var file = null;
        try { file = new File([blob], fileName(date), { type: 'image/png' }); } catch (e) {}
        if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          navigator.share({
            files: [file],
            title: '아침 기상 인증',
            text: date.getMonth() + 1 + '월 ' + date.getDate() + '일, ' + rec.t + ' 기상 도장을 찍었어요.'
          }).catch(function () {});
        } else { fallback(); }
      }, 'image/png');
    } catch (e) { fallback(); }
  }

  /* ── 확인 시트 ─────────────────────────── */
  var confirmCb = null;
  function askConfirm(opts) {
    closeAllSheets();
    el.confirmKicker.textContent = opts.kicker || '확인';
    el.confirmTitle.innerHTML = String(opts.title || '').replace(/\n/g, '<br>');
    el.confirmBody.textContent = opts.body || '';
    el.confirmYes.textContent = opts.yes || '확인';
    el.confirmYes.className = 'btn3d ' + (opts.danger === false ? 'gold' : 'red');
    confirmCb = opts.onYes || null;
    openSheet('confirmBack');
  }

  /* ── 시트 ───────────────────────────────── */
  function openSheet(id) {
    var s = $(id);
    if (!s) return;
    s.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeSheet(id) {
    var s = $(id);
    if (!s) return;
    s.hidden = true;
    if (!document.querySelector('.sheet-back:not([hidden])')) document.body.style.overflow = '';
  }
  function closeAllSheets() {
    document.querySelectorAll('.sheet-back').forEach(function (s) { s.hidden = true; });
    document.body.style.overflow = '';
  }

  var toastTimer = null;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    requestAnimationFrame(function () { el.toast.classList.add('show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('show');
      setTimeout(function () { el.toast.hidden = true; }, 220);
    }, 2200);
  }

  /* ── 화면 전환 ──────────────────────────── */
  function switchView(name) {
    view = name;
    ['today', 'record', 'book'].forEach(function (v) {
      $('view-' + v).hidden = v !== name;
    });
    document.querySelectorAll('.tab').forEach(function (t) {
      var on = t.getAttribute('data-tab') === name;
      t.classList.toggle('on', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    if (name === 'record') { renderRecord(); }
    if (name === 'book') { renderBook(); }
    window.scrollTo(0, 0);
  }

  /* ── 목표 시간 시트 ─────────────────────── */
  function openGoal() {
    el.goalInput.value = state.target;
    renderQuickTimes(state.target);
    openSheet('goalBack');
  }
  function renderQuickTimes(cur) {
    var opts = ['05:30', '06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00'];
    el.quickTimes.innerHTML = '';
    opts.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'quick-time' + (t === cur ? ' on' : '');
      b.textContent = t;
      b.addEventListener('click', function () {
        el.goalInput.value = t;
        renderQuickTimes(t);
        if (state.sound) Sfx.tick();
      });
      el.quickTimes.appendChild(b);
    });
  }
  function saveGoal() {
    var v = el.goalInput.value;
    if (!/^\d{2}:\d{2}$/.test(v)) { toast('시간을 골라 주세요'); return; }
    state.target = v; save();
    closeSheet('goalBack');
    renderToday();
    renderRecord();
    toast('목표 기상 시간을 ' + v + '로 정했어요');
    if (state.sound) Sfx.tick();
  }

  /* ── 설정 ───────────────────────────────── */
  function openSettings() {
    el.setGoal.textContent = state.target;
    el.setSound.setAttribute('aria-checked', state.sound ? 'true' : 'false');
    el.setHaptic.setAttribute('aria-checked', state.haptic ? 'true' : 'false');
    var canRestamp = !!state.records[todayKey];
    $('setReStamp').hidden = !canRestamp;
    openSheet('settingsBack');
  }

  /* ── 이벤트 연결 ────────────────────────── */
  function bind() {
    document.querySelectorAll('.tab').forEach(function (t) {
      t.addEventListener('click', function () { switchView(t.getAttribute('data-tab')); });
    });
    document.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () { closeSheet(b.getAttribute('data-close')); });
    });
    document.querySelectorAll('.sheet-back').forEach(function (s) {
      s.addEventListener('click', function (e) { if (e.target === s) closeSheet(s.id); });
    });
    el.confirmYes.addEventListener('click', function () {
      var cb = confirmCb;
      confirmCb = null;
      closeSheet('confirmBack');
      if (cb) setTimeout(cb, 120);
    });
    el.confirmNo.addEventListener('click', function () { confirmCb = null; closeSheet('confirmBack'); });

    el.stampBtn.addEventListener('click', stampNow);
    el.stampCta.addEventListener('click', function () {
      var rec = state.records[todayKey];
      if (rec) openShare(today, rec);
      else stampNow();
    });
    el.btnGoal.addEventListener('click', openGoal);
    el.btnOpenGoal2.addEventListener('click', openGoal);
    el.btnOpenSettings2.addEventListener('click', openSettings);
    $('btnSettings').addEventListener('click', openSettings);
    $('btnSound').addEventListener('click', function () {
      state.sound = !state.sound; save();
      this.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
      if (state.sound) Sfx.tick();
      toast(state.sound ? '효과음을 켰어요' : '효과음을 껐어요');
    });
    el.btnGoRecord.addEventListener('click', function () { switchView('record'); });

    el.goalSave.addEventListener('click', saveGoal);
    el.setGoalRow.addEventListener('click', function () { closeSheet('settingsBack'); openGoal(); });
    el.setSound.addEventListener('click', function () {
      state.sound = !state.sound; save();
      el.setSound.setAttribute('aria-checked', state.sound ? 'true' : 'false');
      if (state.sound) Sfx.tick();
    });
    el.setHaptic.addEventListener('click', function () {
      state.haptic = !state.haptic; save();
      el.setHaptic.setAttribute('aria-checked', state.haptic ? 'true' : 'false');
      if (state.haptic) vibrate(20);
    });
    $('setReStamp').addEventListener('click', function () {
      if (!state.records[todayKey]) return;
      askConfirm({
        kicker: '오늘 기록',
        title: '오늘 도장을 지우고\n다시 찍을까요?',
        body: '지금 찍힌 시각(' + state.records[todayKey].t + ')이 사라지고, 다시 찍은 시각으로 바뀝니다.',
        yes: '지우고 다시 찍기',
        onYes: function () {
          delete state.records[todayKey];
          save();
          closeSheet('settingsBack');
          renderToday(); renderRecord(); renderBook();
          toast('오늘 도장을 지웠어요. 다시 찍을 수 있어요');
        }
      });
    });
    el.setReset.addEventListener('click', function () {
      askConfirm({
        kicker: '기록 초기화',
        title: '모든 기록을\n지울까요?',
        body: '도장 기록과 해금한 스킨이 모두 사라져요. 한 번 지우면 되돌릴 수 없어요.',
        yes: '모두 지우기',
        onYes: function () {
          state = clone(DEFAULT);
          save();
          closeSheet('settingsBack');
          renderToday(); renderRecord(); renderBook();
          toast('모든 기록을 지웠어요');
        }
      });
    });

    el.calPrev.addEventListener('click', function () {
      calM--; if (calM < 0) { calM = 11; calY--; }
      renderCalendar();
      if (state.sound) Sfx.tick();
    });
    el.calNext.addEventListener('click', function () {
      if (calY === today.getFullYear() && calM === today.getMonth()) return;
      calM++; if (calM > 11) { calM = 0; calY++; }
      renderCalendar();
      if (state.sound) Sfx.tick();
    });

    el.btnReport.addEventListener('click', function () {
    adCtx = {
      allowNoAd: true,
      onWatch: function () { openReport(); }, onSkip: function () { openReport(); }
    };
      el.adTitle.innerHTML = '리포트를 펼치기 전에<br>짧은 광고가 한 편 나와요';
      el.adBody.textContent = '전면 광고 1편(약 5초)이 나온 뒤 리포트가 열려요. 광고를 보지 않고 바로 봐도 괜찮아요.';
      el.adNote.textContent = '전면 광고 1편 · 약 5초';
      el.adGoTxt.textContent = '광고 보고 리포트 보기';
      $('adSkip').textContent = '광고 없이 보기';
      openSheet('adBack');
    });
    el.adGo.addEventListener('click', function () {
      closeSheet('adBack');
      requestAd(adCtx && adCtx.allowNoAd);
    });
    $('adSkip').addEventListener('click', function () {
      closeSheet('adBack');
      if (adCtx && adCtx.onSkip) adCtx.onSkip();
    });

    el.btnBookFilter.addEventListener('click', function () {
      bookFilter = bookFilter === 'all' ? 'health' : 'all';
      el.btnBookFilter.classList.toggle('on', bookFilter === 'health');
      el.btnBookFilter.textContent = bookFilter === 'health' ? '전체 보기' : '건강 팁만';
      renderBook();
    });

    el.btnShare.addEventListener('click', function () {
      var rec = state.records[todayKey];
      if (!rec) { toast('먼저 기상 도장을 찍어 주세요'); return; }
      openShare(today, rec);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAllSheets();
    });
  }

  /* ── 초기화 ─────────────────────────────── */
  function refreshDates() {
    var now = startOfDay(new Date());
    if (dkey(now) !== todayKey) {
      today = now; todayKey = dkey(today);
      calY = today.getFullYear(); calM = today.getMonth();
      renderToday(); renderRecord(); renderBook();
      if (view === 'record') renderCalendar();
    }
    el.nowTime.textContent = nowHM();
    if (!state.records[todayKey]) el.stampCtaTime.textContent = nowHM();
  }

  function init() {
    loadImages();
    applySkin();
    bind();
    renderToday();
    renderRecord();
    renderBook();
    el.btnSound.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
    setInterval(refreshDates, 20000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refreshDates(); });
    if (MS && document.body) {
      document.body.classList.add('in-toss');
      MS.onBack = function () {
        var open = document.querySelector('.sheet-back:not([hidden])');
        if (open) { closeAllSheets(); return true; }
        return false;
      };
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
