#!/usr/bin/env python3
"""내숨은복지찾기 토스 어댑터 생성.

daily-quiz의 번들(토스 SDK 포함)을 그대로 쓰고, 맨 앞 애플리케이션 모듈(0번)만
이 앱용으로 갈아 끼운다. SDK 자체는 건드리지 않는다.

- AD_INTERSTITIAL_ID : 앱인토스 콘솔에서 전면 광고 그룹을 발급받으면 채운다.
  비어 있거나 웹/미리보기 환경이면 콜백이 즉시 호출되어 결과 화면이 바로 열린다.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT.parent / 'daily-quiz' / 'toss-adapter.js'
OUT = ROOT / 'toss-adapter.js'

MARK = '},{"@apps-in-toss/web-framework":1}],1:[function(module,exports,require){'
HEAD = '(function(){"use strict";const process={env:{},browser:true};const modules={0:[function(module,exports,require){'

MODULE0 = r'''// ── 내숨은복지찾기 · 토스 네이티브 어댑터 ─────────────────────────
// 토스 호스트 안에서만 동작해요. 일반 브라우저·미리보기에서는 아무 일도 하지 않습니다.
// 광고 그룹 ID는 앱인토스 콘솔(서이유통) > 광고에서 발급한 뒤 아래 상수에 넣으면 켜져요.
(function () {
  if (typeof window === 'undefined' || !window.__appsInTossConstants) return;

  /* 광고 그룹 ID (미설정이면 광고 없이 결과가 바로 열립니다) */
  var AD_INTERSTITIAL_ID = 'ait.v2.live.92979343818b43be';

  var sdk = null;
  try { sdk = require('@apps-in-toss/web-framework'); } catch (e) { return; }
  if (!sdk) return;

  function live(fn) {
    try { return !!(fn && typeof fn.isSupported === 'function' && fn.isSupported()); } catch (e) { return false; }
  }

  try { document.body.classList.add('in-toss'); } catch (e) {}

  var api = {
    inToss: true,
    haptic: function () {},
    copy: null,
    share: null,
    showResultAd: null,
    preloadAd: function () {}
  };

  /* ── 안전 영역 ─────────────────────────── */
  try {
    var applyInsets = function (v) {
      if (!v || typeof v !== 'object') return;
      var map = { top: '--dk-safe-top', right: '--dk-safe-right', bottom: '--dk-safe-bottom', left: '--dk-safe-left' };
      Object.keys(map).forEach(function (side) {
        var n = v[side];
        if (typeof n === 'number' && isFinite(n) && n >= 0 && n <= 200) {
          document.documentElement.style.setProperty(map[side], n + 'px');
        }
      });
    };
    applyInsets(sdk.SafeArea.get());
    sdk.SafeArea.subscribe({ onEvent: applyInsets });
  } catch (e) {}

  /* ── 햅틱 ──────────────────────────────── */
  api.haptic = function (kind) {
    try {
      if (!sdk.Device || typeof sdk.Device.triggerHaptic !== 'function') return;
      sdk.Device.triggerHaptic({ type: kind === 'success' ? 'success' : (kind === 'error' ? 'error' : 'light') });
    } catch (e) {}
  };

  /* ── 클립보드 복사 ─────────────────────── */
  if (sdk.Clipboard && typeof sdk.Clipboard.setText === 'function') {
    api.copy = function (text) {
      return Promise.resolve()
        .then(function () { return sdk.Clipboard.setText(text); })
        .then(function () { return true; })
        .catch(function () { return false; });
    };
  }

  /* ── 전면 광고 (맞춤 결과 직전) ─────────── */
  (function () {
    var loaded = false, loading = false;
    function preload() {
      if (loaded || loading || !AD_INTERSTITIAL_ID || !live(sdk.loadFullScreenAd)) return;
      loading = true;
      try {
        sdk.loadFullScreenAd({
          options: { adGroupId: AD_INTERSTITIAL_ID },
          onEvent: function (e) { loading = false; if (e && e.type === 'loaded') loaded = true; },
          onError: function () { loading = false; loaded = false; }
        });
      } catch (e) { loading = false; loaded = false; }
    }
    api.preloadAd = preload;
    api.adReady = function () { return !!loaded; };

    api.showResultAd = function (cb) {
      var done = typeof cb === 'function' ? cb : function () {};
      if (!AD_INTERSTITIAL_ID || !loaded || !live(sdk.showFullScreenAd)) { done(); preload(); return; }
      var called = false;
      var once = function () {
        if (called) return;
        called = true; loaded = false;
        done();
        setTimeout(preload, 800);
      };
      try {
        sdk.showFullScreenAd({
          options: { adGroupId: AD_INTERSTITIAL_ID },
          onEvent: function (e) {
            var t = e && e.type;
            if (t === 'dismissed' || t === 'failedToShow' || t === 'userEarnedReward') once();
          },
          onError: once
        });
        /* 광고 콜백이 오지 않아도 결과 화면이 막히지 않게 한다 */
        setTimeout(once, 45000);
      } catch (e) { once(); }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preload);
    else preload();
  })();

  /* ── 공유 (친구에게 알려주기) ──────────── */
  if (sdk.Share && typeof sdk.Share.sendMessage === 'function') {
    api.share = function (text, cb) {
      var done = typeof cb === 'function' ? cb : function () {};
      try {
        sdk.Share.sendMessage({ message: text })
          .then(function () { done(true); })
          .catch(function () { done(false); });
      } catch (e) { done(false); }
    };
  }

  /* ── 토스 뒤로가기 ─────────────────────── */
  try {
    sdk.graniteEvent.addEventListener('backEvent', {
      onEvent: function () {
        var handled = false;
        try { handled = !!(window.WelfareApp && window.WelfareApp.back && window.WelfareApp.back() === true); } catch (e) { handled = false; }
        if (!handled) { try { sdk.Screen.close(); } catch (e) {} }
      }
    });
  } catch (e) {}

  window.WelfareFinder = api;
})();
'''

src = SRC.read_text(encoding='utf-8')
idx = src.index(MARK)
head_idx = src.index(HEAD) + len(HEAD)
tail = src[idx:]
out = src[:head_idx] + '\n' + MODULE0 + tail
OUT.write_text(out, encoding='utf-8')
print('wrote', OUT, OUT.stat().st_size, 'bytes')
print('ad id placeholder empty:', "AD_INTERSTITIAL_ID = ''" in out)
print('module0 replaced:', '내숨은복지찾기 · 토스 네이티브 어댑터' in out)
