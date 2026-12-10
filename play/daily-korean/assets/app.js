/* 오늘의 우리말 한 문제 · 앱 로직 */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var QS = window.QUESTIONS || [];
  var LINK = 'https://primefinderno1-design.github.io/moaon-apps/play/daily-korean/';
  var KEY = 'daily-korean-v1';
  var Nat = window.DailyKorean || null;

  /* ── 저장 ───────────────────────────── */
  function fresh() { return { v: 1, days: {}, wrong: {} }; }
  try {
    if (/[?&]reset=1(&|=|$)/.test(location.search)) localStorage.removeItem(KEY);
  } catch (e) {}

  var S = fresh();
  try {
    var raw = localStorage.getItem(KEY);
    var saved = raw ? JSON.parse(raw) : null;
    if (saved && typeof saved === 'object') {
      S = fresh();
      if (saved.days && typeof saved.days === 'object') S.days = saved.days;
      if (saved.wrong && typeof saved.wrong === 'object') S.wrong = saved.wrong;
    }
  } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ── 날짜 (한국 시간) ───────────────── */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dateOf(key) {
    var p = key.split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  }
  function keyOf(key, delta) {
    var d = dateOf(key);
    d.setUTCDate(d.getUTCDate() + delta);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];

  var now = new Date(Date.now() + 9 * 3600 * 1000);
  var kstKey = now.getUTCFullYear() + '-' + pad(now.getUTCMonth() + 1) + '-' + pad(now.getUTCDate());
  var preview = (location.search.match(/[?&]date=(\d{4}-\d{2}-\d{2})/) || [])[1];
  var TODAY = preview || kstKey;

  function setLabel() {
    var d = dateOf(TODAY);
    $('#today').textContent = (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일 ' + DOW[d.getUTCDay()];
  }
  setLabel();

  /* ── 오늘의 문제 ────────────────────── */
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function todayQuestion() {
    if (!QS.length) return null;
    return QS[hash('daily-korean-1:' + TODAY) % QS.length];
  }

  /* ── 통계 ───────────────────────────── */
  function records() {
    return Object.keys(S.days)
      .filter(function (k) { return k <= TODAY; })
      .map(function (k) { return S.days[k]; })
      .filter(function (v) { return v && typeof v.ok === 'boolean'; });
  }
  function accuracy() {
    var r = records();
    if (!r.length) return null;
    var ok = r.filter(function (v) { return v.ok; }).length;
    return Math.round(ok * 100 / r.length);
  }
  function streak() {
    var k = S.days[TODAY] ? TODAY : keyOf(TODAY, -1);
    var n = 0;
    while (S.days[k] && n < 4000) { n++; k = keyOf(k, -1); }
    return n;
  }
  function grid(days) {
    var out = '';
    for (var i = days - 1; i >= 0; i--) {
      var k = keyOf(TODAY, -i);
      var d = S.days[k];
      out += !d ? '⬜' : (d.ok ? '🟩' : '🟥');
    }
    return out;
  }

  /* ── 공통 렌더 ──────────────────────── */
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

  function renderOpts(host, q, picked, locked, onPick) {
    host.textContent = '';
    q.opts.forEach(function (label, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';
      b.textContent = label;
      if (locked) {
        b.disabled = true;
        b.classList.add('lock');
        if (i === q.a) {
          b.classList.add('correct');
          var m1 = document.createElement('span'); m1.className = 'mk'; m1.textContent = '✓';
          b.appendChild(m1);
        } else if (i === picked) {
          b.classList.add('wrong');
          var m2 = document.createElement('span'); m2.className = 'mk'; m2.textContent = '✕';
          b.appendChild(m2);
        }
      } else {
        b.addEventListener('click', function () { onPick(i); });
      }
      host.appendChild(b);
    });
  }

  function haptic(kind) { if (Nat && Nat.haptic) Nat.haptic(kind); }

  /* ── 오늘 화면 ──────────────────────── */
  var q = todayQuestion();
  var rec = S.days[TODAY];

  function renderHome() {
    var st = records();
    $('#statStreak').textContent = streak();
    var acc = accuracy();
    $('#statAcc').textContent = acc == null ? '–' : acc + '%';
    $('#statSolved').textContent = st.length;

    if (!q) return;
    $('#qCat').textContent = q.cat;
    $('#qNo').textContent = rec ? '오늘 완료' : '오늘의 문제';
    fillBlank($('#qText'), q.q, rec ? q.opts[q.a] : null);
    renderOpts($('#qOpts'), q, rec ? rec.pick : null, !!rec, choose);

    var res = $('#qResult');
    if (rec) {
      res.hidden = false;
      if (rec.ok) {
        res.className = 'result good';
        res.textContent = '정답이에요!';
      } else {
        res.className = 'result bad';
        res.textContent = '아쉬워요';
      }
      $('#qExplain').hidden = false;
      $('#qWhy').textContent = q.why;
      $('#qEx').textContent = q.ex;
      $('#qSaved').hidden = !!rec.ok;
      $('#qCta').hidden = false;
      $('#homeHint').hidden = true;
    } else {
      res.hidden = true;
      $('#qExplain').hidden = true;
      $('#qCta').hidden = true;
      $('#homeHint').hidden = false;
    }
  }

  function choose(i) {
    if (!q || S.days[TODAY]) return;
    var ok = i === q.a;
    S.days[TODAY] = { ok: ok, pick: i, id: q.id };
    if (!ok) S.wrong[q.id] = TODAY;
    rec = S.days[TODAY];
    save();
    haptic(ok ? 'success' : 'error');
    renderHome();
    setTimeout(function () {
      var ex = $('#qExplain');
      if (ex && !ex.hidden) ex.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  }

  /* ── 탭 ─────────────────────────────── */
  var tab = 'home';
  function setTab(t) {
    tab = t;
    ['home', 'practice', 'wrong'].forEach(function (n) {
      $('#view-' + n).hidden = n !== t;
    });
    $$('.tab').forEach(function (b) {
      var on = b.dataset.tab === t;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $('#main').scrollTop = 0;
    if (t === 'practice') renderPractice();
    if (t === 'wrong') renderWrong();
  }
  $$('.tab').forEach(function (b) {
    b.addEventListener('click', function () { setTab(b.dataset.tab); });
  });

  /* ── 연습 ───────────────────────────── */
  var P = null;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function startPractice() {
    var pool = QS.filter(function (x) { return !q || x.id !== q.id; });
    shuffle(pool);
    P = { qs: pool.slice(0, 3), i: 0, ok: 0, picked: null, res: [], done: false };
    renderPractice();
    $('#main').scrollTop = 0;
  }

  function renderPractice() {
    var start = $('#pStart'), card = $('#pCard'), ex = $('#pExplain'),
        cta = $('#pCta'), sum = $('#pSummary'), dots = $('#pDots');
    if (!P) {
      start.hidden = false; card.hidden = true; ex.hidden = true; cta.hidden = true; sum.hidden = true;
      dots.hidden = true; $('#pTitle').textContent = '연습 3문제';
      return;
    }
    dots.hidden = false;
    dots.textContent = '';
    P.qs.forEach(function (_, i) {
      var d = document.createElement('i');
      if (P.done || P.res[i] != null) d.className = P.res[i] ? 'ok' : 'no';
      else if (i === P.i) d.className = 'on';
      dots.appendChild(d);
    });

    if (P.done) {
      start.hidden = true; card.hidden = true; ex.hidden = true; cta.hidden = true; sum.hidden = false;
      $('#pTitle').textContent = '연습 결과';
      $('#pScore').textContent = P.ok;
      var emoji = ['🌱', '💪', '🎯', '🏆'][P.ok] || '🎯';
      var msg = ['오늘부터 차근차근', '거의 다 왔어요', '좋아요, 하나만 더!', '완벽해요!'][P.ok] || '';
      $('#pEm').textContent = emoji;
      $('#pMsg').textContent = msg;
      return;
    }

    start.hidden = true; sum.hidden = true;
    var cur = P.qs[P.i];
    $('#pTitle').textContent = '연습 중';
    card.hidden = false;
    $('#pCat').textContent = cur.cat;
    $('#pNo').textContent = (P.i + 1) + ' / ' + P.qs.length;
    fillBlank($('#pText'), cur.q, P.picked != null ? cur.opts[cur.a] : null);
    renderOpts($('#pOpts'), cur, P.picked, P.picked != null, pickPractice);

    if (P.picked != null) {
      ex.hidden = false;
      $('#pWhy').textContent = cur.why;
      $('#pEx').textContent = cur.ex;
      cta.hidden = false;
      $('#btnNext').textContent = P.i === P.qs.length - 1 ? '결과 보기' : '다음 문제';
      setTimeout(function () { ex.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 60);
    } else {
      ex.hidden = true;
      cta.hidden = true;
    }
  }

  function pickPractice(i) {
    if (!P || P.picked != null) return;
    var cur = P.qs[P.i];
    P.picked = i;
    var ok = i === cur.a;
    P.res[P.i] = ok;
    if (ok) P.ok++;
    else { S.wrong[cur.id] = TODAY; save(); }
    haptic(ok ? 'success' : 'error');
    renderPractice();
  }

  function nextPractice() {
    if (!P) return;
    if (P.i < P.qs.length - 1) {
      P.i++;
      P.picked = null;
      renderPractice();
      $('#main').scrollTop = 0;
    } else {
      P.done = true;
      renderPractice();
      if (Nat && Nat.showResultAd) Nat.showResultAd(function () {});
    }
  }

  $('#btnStart').addEventListener('click', startPractice);
  $('#btnNext').addEventListener('click', nextPractice);
  $('#btnAgain').addEventListener('click', startPractice);
  $('#btnHome').addEventListener('click', function () { setTab('home'); });
  $('#btnPractice').addEventListener('click', function () { setTab('practice'); if (!P) startPractice(); });

  /* ── 오답 노트 ──────────────────────── */
  function renderWrong() {
    var ids = Object.keys(S.wrong).map(Number);
    var items = ids.map(function (id) {
      return QS.filter(function (x) { return x.id === id; })[0];
    }).filter(Boolean);
    items.sort(function (a, b) {
      var ka = S.wrong[a.id] || '', kb = S.wrong[b.id] || '';
      return kb.localeCompare(ka) || b.id - a.id;
    });

    var list = $('#wList');
    list.textContent = '';
    $('#wCount').textContent = items.length ? items.length + '문제' : '';
    $('#wEmpty').hidden = items.length > 0;
    $('#btnClearWrong').hidden = items.length === 0;

    items.forEach(function (item) {
      var box = document.createElement('button');
      box.type = 'button';
      box.className = 'witem';

      var row = document.createElement('div');
      row.className = 'row';

      var ct = document.createElement('span');
      ct.className = 'ct';
      ct.textContent = item.cat;

      var t = document.createElement('span');
      t.className = 't';
      var parts = String(item.q).split('___');
      parts.forEach(function (part, i) {
        t.appendChild(document.createTextNode(part));
        if (i < parts.length - 1) {
          var b = document.createElement('b');
          b.textContent = item.opts[item.a];
          t.appendChild(b);
        }
      });

      var chev = document.createElement('span');
      chev.className = 'chev';
      chev.textContent = '▾';

      row.appendChild(ct); row.appendChild(t); row.appendChild(chev);
      box.appendChild(row);

      var body = document.createElement('div');
      body.className = 'body';
      body.hidden = true;
      var p = document.createElement('p');
      p.textContent = item.why;
      var ex = document.createElement('div');
      ex.className = 'ex';
      var lb = document.createElement('span');
      lb.className = 'lb2';
      lb.textContent = '예';
      var tx = document.createElement('span');
      tx.textContent = item.ex;
      ex.appendChild(lb); ex.appendChild(tx);
      body.appendChild(p); body.appendChild(ex);
      box.appendChild(body);

      box.addEventListener('click', function () {
        body.hidden = !body.hidden;
        box.classList.toggle('open', !body.hidden);
      });
      list.appendChild(box);
    });
  }

  $('#btnClearWrong').addEventListener('click', function () {
    if (!confirm('오답 노트를 비울까요?')) return;
    S.wrong = {};
    save();
    renderWrong();
    toast('오답 노트를 비웠어요');
  });

  /* ── 공유 ───────────────────────────── */
  function shareText() {
    var d = dateOf(TODAY);
    var acc = accuracy();
    var out = '오늘의 우리말 한 문제 · ' + (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + '\n';
    out += grid(7) + '\n';
    out += '연속 ' + streak() + '일';
    if (acc != null) out += ' · 정답률 ' + acc + '%';
    out += '\n' + LINK;
    return out;
  }

  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 1800);
  }

  function copyText(text) {
    if (Nat && Nat.copy) {
      return Promise.resolve(Nat.copy(text)).then(function (ok) {
        if (ok) return true;
        return legacyCopy(text);
      }).catch(function () { return legacyCopy(text); });
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function openShare() {
    var d = dateOf(TODAY);
    var acc = accuracy();
    $('#shDate').textContent = (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일 · 오늘의 우리말';
    $('#shGrid').textContent = '';
    for (var i = 6; i >= 0; i--) {
      var k = keyOf(TODAY, -i);
      var day = S.days[k];
      var cell = document.createElement('i');
      if (day) cell.className = day.ok ? 'ok' : 'no';
      $('#shGrid').appendChild(cell);
    }
    $('#shStreak').textContent = streak() + '일';
    $('#shAcc').textContent = acc == null ? '–' : acc + '%';
    $('#shareBack').hidden = false;
  }
  function closeShare() { $('#shareBack').hidden = true; }

  $('#btnShare').addEventListener('click', openShare);
  $('#btnCopy').addEventListener('click', function () {
    copyText(shareText()).then(function (ok) {
      toast(ok ? '복사했어요' : '복사하지 못했어요');
    });
  });
  $('#btnShareNow').addEventListener('click', function () {
    var text = shareText();
    if (navigator.share) {
      navigator.share({ text: text }).catch(function () {});
    } else {
      copyText(text).then(function (ok) { toast(ok ? '복사했어요' : '복사하지 못했어요'); });
    }
  });
  $('#btnCloseShare').addEventListener('click', closeShare);
  $('#shareBack').addEventListener('click', function (e) {
    if (e.target === $('#shareBack')) closeShare();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('#shareBack').hidden) closeShare();
  });

  /* ── 뒤로가기: 홈이 아니면 홈으로 ───── */
  if (Nat && Nat.onBack) {
    Nat.onBack(function () {
      if (!$('#shareBack').hidden) { closeShare(); return true; }
      if (tab !== 'home') { setTab('home'); return true; }
      return false;
    });
  }

  /* ── 자정이 지나면 새 문제로 ─────────── */
  function checkDay() {
    if (preview) return;
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    var k = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
    if (k === TODAY) return;
    TODAY = k;
    q = todayQuestion();
    rec = S.days[TODAY];
    P = null;
    setLabel();
    renderHome();
    if (tab === 'practice') renderPractice();
    if (tab === 'wrong') renderWrong();
  }
  setInterval(checkDay, 60000);

  /* ── 시작 ───────────────────────────── */
  renderHome();
  if (/[?&]tab=practice(&|=|$)/.test(location.search)) setTab('practice');
  window.DailyKoreanShare = { text: shareText, open: openShare };
})();
