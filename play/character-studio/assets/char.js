/* ═══════════════════════════════════════════════════════════════
   3D 캐릭터 꾸미기 공방 · char.js
   클레이 피규어 렌더러 + 파츠 카탈로그
   - 모든 색은 radial/linear 그라디언트로 자동 음영 (입체 클레이)
   - 파츠는 SVG 문자열 함수. CSS는 모션만 담당(내보내기 시 정지 자세)
   ═══════════════════════════════════════════════════════════════ */
(function (global) {
'use strict';

/* ── 색 유틸 ─────────────────────────────────────────────── */
function hx(h) {
  h = String(h).replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
}
function rh(r, g, b) {
  return '#' + [r, g, b].map(function (v) {
    v = Math.max(0, Math.min(255, Math.round(v)));
    return (v < 16 ? '0' : '') + v.toString(16);
  }).join('');
}
function mix(a, b, t) { var x = hx(a), y = hx(b); return rh(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); }
function L(h, t) { return mix(h, '#ffffff', t); }
function D(h, t) { return mix(h, '#2b1b18', t); }

/* ── 렌더 컨텍스트 ───────────────────────────────────────── */
var SID = 0;
function ctx() {
  var defs = [], cache = {}, n = 0, pre = 'k' + (SID++) + '_';
  return {
    pre: pre,
    defs: defs,
    g: function (hex, o) {
      o = o || {};
      var key = 'g' + hex + (o.cx || '') + (o.cy || '') + (o.r || '') + (o.l0 || '') + (o.d0 || '');
      if (cache[key]) return cache[key];
      var id = pre + 'g' + (n++);
      var cx = o.cx == null ? 36 : o.cx, cy = o.cy == null ? 25 : o.cy, r = o.r == null ? 86 : o.r;
      var l0 = o.l0 == null ? 0.34 : o.l0, d0 = o.d0 == null ? 0.34 : o.d0, mid = o.mid == null ? 46 : o.mid;
      defs.push('<radialGradient id="' + id + '" cx="' + cx + '%" cy="' + cy + '%" r="' + r + '%">' +
        '<stop offset="0" stop-color="' + L(hex, l0) + '"/>' +
        '<stop offset="' + mid + '%" stop-color="' + hex + '"/>' +
        '<stop offset="1" stop-color="' + D(hex, d0) + '"/></radialGradient>');
      cache[key] = 'url(#' + id + ')';
      return cache[key];
    },
    lin: function (a, b, x1, y1, x2, y2) {
      var key = 'l' + a + b + x1 + y1 + x2 + y2;
      if (cache[key]) return cache[key];
      var id = pre + 'l' + (n++);
      defs.push('<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' +
        '<stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>');
      cache[key] = 'url(#' + id + ')';
      return cache[key];
    },
    blur: function (px) {
      var key = 'b' + px;
      if (cache[key]) return cache[key];
      var id = pre + 'b' + px;
      defs.push('<filter id="' + id + '" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="' + px + '"/></filter>');
      cache[key] = 'url(#' + id + ')';
      return cache[key];
    },
    shadow: function (dy, blur, op) {
      var key = 's' + dy + blur + op;
      if (cache[key]) return cache[key];
      var id = pre + 's' + (n++);
      defs.push('<filter id="' + id + '" x="-40%" y="-40%" width="180%" height="180%">' +
        '<feDropShadow dx="0" dy="' + dy + '" stdDeviation="' + blur + '" flood-color="#4A2C1C" flood-opacity="' + op + '"/></filter>');
      cache[key] = 'url(#' + id + ')';
      return cache[key];
    },
    soft: function (col, op, o) {
      o = o || {};
      var key = 'sf' + col + op + (o.cx || '') + (o.cy || '');
      if (cache[key]) return cache[key];
      var id = pre + 'f' + (n++);
      defs.push('<radialGradient id="' + id + '" cx="' + (o.cx == null ? 50 : o.cx) + '%" cy="' + (o.cy == null ? 50 : o.cy) + '%" r="' + (o.r == null ? 50 : o.r) + '%">' +
        '<stop offset="0" stop-color="' + col + '" stop-opacity="' + op + '"/>' +
        '<stop offset="62%" stop-color="' + col + '" stop-opacity="' + (op * 0.5) + '"/>' +
        '<stop offset="100%" stop-color="' + col + '" stop-opacity="0"/></radialGradient>');
      cache[key] = 'url(#' + id + ')';
      return cache[key];
    },
    id: function (k) { return pre + (k || 'i') + (n++); }
  };
}

/* ── 기본 도형 헬퍼 ──────────────────────────────────────── */
function el(tag, attrs) {
  var s = '';
  for (var k in attrs) if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== '') s += ' ' + k + '="' + attrs[k] + '"';
  return '<' + tag + s + '/>';
}
function pa(d, fill, more) { return '<path d="' + d + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
function st(d, col, w, more) {
  return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (more ? ' ' + more : '') + '/>';
}
/* 클레이 광택: 위쪽 하이라이트 타원 */
function gloss(cx, cy, rx, ry, C, op, rot) {
  return el('ellipse', { cx: cx, cy: cy, rx: rx, ry: ry, fill: C.soft('#ffffff', op == null ? 0.42 : op), transform: rot ? 'rotate(' + rot + ' ' + cx + ' ' + cy + ')' : '' });
}
/* 접촉 음영: 아래쪽 어두운 타원 */
function ao(cx, cy, rx, ry, C, col, op) {
  return el('ellipse', { cx: cx, cy: cy, rx: rx, ry: ry, fill: C.soft(col, op == null ? 0.3 : op) });
}

/* ── 좌표 ────────────────────────────────────────────────── */
var G = {
  head: { cx: 200, cy: 158, rx: 84, ry: 80 },
  eye: [{ x: 167, y: 179 }, { x: 233, y: 179 }],
  mouth: { x: 200, y: 213 },
  shoulderY: 252, hemY: 332, hipY: 330, footY: 402, groundY: 413
};

/* ── 피부색 ──────────────────────────────────────────────── */
var SKINS = [
  { id: 'ivory', name: '아이보리', hex: '#FCE3D2' },
  { id: 'peach', name: '복숭아', hex: '#F8CDB2' },
  { id: 'honey', name: '허니', hex: '#EBB184' },
  { id: 'caramel', name: '카라멜', hex: '#CE8F62' },
  { id: 'cocoa', name: '코코아', hex: '#A06446' },
  { id: 'rose', name: '로즈', hex: '#F7C9C4' }
];

/* ── 머리색 ──────────────────────────────────────────────── */
var HAIRC = [
  { id: 'choco', name: '초코', hex: '#4A3226' },
  { id: 'mocha', name: '모카', hex: '#6E4A34' },
  { id: 'milk', name: '밀크티', hex: '#C8A183' },
  { id: 'blond', name: '블론드', hex: '#E4C173' },
  { id: 'rose', name: '로즈핑크', hex: '#E79AA8' },
  { id: 'mint', name: '민트', hex: '#9ED6BC' },
  { id: 'lav', name: '라벤더', hex: '#B2A2DA' },
  { id: 'sky', name: '하늘', hex: '#9BC4E4' },
  { id: 'black', name: '흑발', hex: '#312C33' }
];

/* ═══════════════════════════════════════════════════════════
   배경 테마 8종
   ═══════════════════════════════════════════════════════════ */
var BGS = [
  {
    id: 'workshop', name: '공방',
    draw: function (C) {
      var s = '';
      s += el('rect', { x: 0, y: 0, width: 400, height: 480, fill: C.lin('#FFF6E8', '#F2DCC2', 0, 0, 0, 1) });
      /* 창문 */
      s += el('rect', { x: 246, y: 44, width: 116, height: 132, rx: 10, fill: '#FDFBF1', opacity: 0.9 });
      s += el('rect', { x: 250, y: 48, width: 108, height: 60, rx: 7, fill: C.lin('#EAF4FF', '#CFE6FA', 0, 0, 0, 1) });
      s += el('rect', { x: 303, y: 48, width: 3, height: 124, fill: '#E6D3B8' });
      s += el('rect', { x: 250, y: 108, width: 108, height: 3, fill: '#E6D3B8' });
      s += el('rect', { x: 246, y: 44, width: 116, height: 132, rx: 10, fill: 'none', stroke: '#E3CDAE', 'stroke-width': 5 });
      /* 빛줄기 */
      s += el('path', { d: 'M250,50 L200,300 L120,480 L40,480 Z', fill: '#FFF8E6', opacity: 0.28, filter: C.blur(12) });
      /* 선반 */
      s += el('rect', { x: 6, y: 96, width: 132, height: 9, rx: 4, fill: C.lin('#E9C89E', '#D3AA79', 0, 0, 0, 1) });
      s += el('rect', { x: 10, y: 200, width: 120, height: 9, rx: 4, fill: C.lin('#E9C89E', '#D3AA79', 0, 0, 0, 1) });
      /* 단지들 */
      var jar = [['#F7C9C9', 20, 60], ['#C9E7DA', 46, 52], ['#D8D2F2', 70, 56], ['#FBE3B2', 94, 48]];
      for (var i = 0; i < jar.length; i++) {
        var j = jar[i];
        s += el('rect', { x: j[1], y: 96 - j[2], width: 20, height: j[2], rx: 7, fill: j[0], opacity: 0.95 });
        s += el('rect', { x: j[1] + 5, y: 96 - j[2] - 4, width: 10, height: 5, rx: 2, fill: '#D8B98F' });
        s += el('rect', { x: j[1] + 3, y: 96 - j[2] + 6, width: 4, height: j[2] - 14, rx: 2, fill: '#fff', opacity: 0.45 });
      }
      /* 액자 */
      s += el('rect', { x: 62, y: 140, width: 58, height: 46, rx: 5, fill: '#FFFDF6', stroke: '#E0C6A4', 'stroke-width': 4 });
      s += el('circle', { cx: 91, cy: 158, r: 9, fill: '#F5CFA6' });
      s += el('path', { d: 'M66,182 Q82,160 92,176 Q102,158 116,182 Z', fill: '#BFD9B8' });
      /* 화분 */
      s += el('path', { d: 'M22,196 L50,196 L46,232 L26,232 Z', fill: C.lin('#F0C8A8', '#D9A17B', 0, 0, 0, 1) });
      s += el('ellipse', { cx: 30, cy: 186, rx: 13, ry: 9, fill: '#9FCB9B', transform: 'rotate(-24 30 186)' });
      s += el('ellipse', { cx: 44, cy: 180, rx: 12, ry: 8, fill: '#8FC08C', transform: 'rotate(24 44 180)' });
      /* 작업대 */
      s += el('rect', { x: 0, y: 372, width: 400, height: 108, fill: C.lin('#F6E0C3', '#E4C39C', 0, 0, 0, 1) });
      s += el('rect', { x: 0, y: 372, width: 400, height: 7, fill: '#FBEFDA' });
      s += el('rect', { x: 0, y: 404, width: 400, height: 2, fill: '#D9B58E', opacity: 0.5 });
      /* 진열된 미니 피규어 */
      s += el('ellipse', { cx: 340, cy: 366, rx: 30, ry: 7, fill: '#D9B58E', opacity: 0.45 });
      s += el('circle', { cx: 340, cy: 344, r: 13, fill: '#F8D3C0' });
      s += el('path', { d: 'M328,340 Q340,326 352,340 Z', fill: '#C9A6E0' });
      s += el('path', { d: 'M331,352 Q340,364 349,352 Z', fill: '#F6B7C4' });
      return s;
    }
  },
  {
    id: 'sakura', name: '벚꽃',
    draw: function (C) {
      var s = '';
      s += el('rect', { x: 0, y: 0, width: 400, height: 480, fill: C.lin('#FFE7F0', '#FFF6E6', 0, 0, 0, 1) });
      s += el('circle', { cx: 314, cy: 78, r: 46, fill: '#FFF3D0', opacity: 0.75, filter: C.blur(8) });
      /* 언덕 */
      s += el('path', { d: 'M0,330 Q110,286 210,318 Q300,346 400,308 L400,480 L0,480 Z', fill: C.lin('#F3D7E4', '#E7BFD3', 0, 0, 0, 1) });
      s += el('path', { d: 'M0,372 Q120,340 240,368 Q330,388 400,366 L400,480 L0,480 Z', fill: C.lin('#D9EBC8', '#B9D8A6', 0, 0, 0, 1) });
      /* 나뭇가지 */
      s += '<g stroke="#8A6446" stroke-linecap="round" fill="none">' +
        '<path d="M-10,96 Q60,74 118,60" stroke-width="9"/><path d="M40,84 Q54,58 76,44" stroke-width="6"/><path d="M84,66 Q104,44 132,36" stroke-width="5"/></g>';
      var bl = [[30, 62, 15], [64, 48, 13], [96, 36, 12], [126, 26, 11], [16, 92, 12], [72, 78, 10], [110, 58, 9], [142, 46, 8]];
      for (var i = 0; i < bl.length; i++) s += blossom(bl[i][0], bl[i][1], bl[i][2], C);
      /* 떨어지는 꽃잎 */
      var pt = [[58, 150], [130, 208], [330, 168], [292, 250], [96, 292], [356, 316], [190, 128], [24, 220]];
      for (var k = 0; k < pt.length; k++) s += el('ellipse', { cx: pt[k][0], cy: pt[k][1], rx: 6, ry: 3.4, fill: '#FFC3D6', opacity: 0.85, transform: 'rotate(' + (k * 37) + ' ' + pt[k][0] + ' ' + pt[k][1] + ')' });
      return s;
    }
  },
  {
    id: 'night', name: '밤하늘',
    draw: function (C) {
      var s = '';
      s += el('rect', { x: 0, y: 0, width: 400, height: 480, fill: C.lin('#2B2F5E', '#141733', 0, 0, 0, 1) });
      s += el('circle', { cx: 300, cy: 92, r: 62, fill: '#F4E7C0', opacity: 0.14, filter: C.blur(16) });
      s += el('circle', { cx: 300, cy: 92, r: 34, fill: C.lin('#FFF6DA', '#F2DFA9', 0, 0, 0, 1) });
      s += el('circle', { cx: 288, cy: 84, r: 7, fill: '#EEDBA0', opacity: 0.6 });
      s += el('circle', { cx: 310, cy: 104, r: 5, fill: '#EEDBA0', opacity: 0.5 });
      var sts = [[40, 40, 2.4], [80, 96, 1.7], [130, 52, 2], [176, 96, 1.4], [220, 44, 2.2], [256, 120, 1.5], [352, 176, 1.8], [26, 160, 1.6], [96, 210, 1.4], [340, 40, 1.5], [148, 24, 1.6], [372, 118, 2]];
      for (var i = 0; i < sts.length; i++) {
        s += el('circle', { cx: sts[i][0], cy: sts[i][1], r: sts[i][2], fill: '#FFF8E2', opacity: 0.9 });
        s += el('circle', { cx: sts[i][0], cy: sts[i][1], r: sts[i][2] * 3, fill: '#FFF2C0', opacity: 0.16 });
      }
      /* 언덕 */
      s += el('path', { d: 'M0,342 Q90,300 190,330 Q300,362 400,322 L400,480 L0,480 Z', fill: C.lin('#28315A', '#1A2040', 0, 0, 0, 1) });
      s += el('path', { d: 'M0,384 Q120,354 240,382 Q330,402 400,380 L400,480 L0,480 Z', fill: '#161B33' });
      /* 반딧불 */
      s += showSparks([[70, 300], [150, 340], [300, 300], [352, 344], [230, 320]], '#FFEB9E', C);
      return s;
    }
  },
  {
    id: 'cafe', name: '카페',
    draw: function (C) {
      var s = '';
      s += el('rect', { x: 0, y: 0, width: 400, height: 480, fill: C.lin('#F6E4D2', '#E9CDB4', 0, 0, 0, 1) });
      /* 벽砖 */
      for (var r = 0; r < 6; r++) for (var c = 0; c < 5; c++) {
        s += el('rect', { x: c * 84 - (r % 2 ? 42 : 0), y: 20 + r * 34, width: 80, height: 30, rx: 4, fill: '#F0DDC6', opacity: 0.55 });
      }
      /* 창 */
      s += el('rect', { x: 20, y: 40, width: 120, height: 128, rx: 8, fill: C.lin('#DCEBF6', '#BFD8EC', 0, 0, 0, 1), stroke: '#E7D2B8', 'stroke-width': 6 });
      s += el('rect', { x: 78, y: 40, width: 4, height: 128, fill: '#E7D2B8' });
      /* 메뉴 보드 */
      s += el('rect', { x: 220, y: 44, width: 150, height: 104, rx: 8, fill: '#4E3B33' });
      s += el('rect', { x: 226, y: 50, width: 138, height: 92, rx: 5, fill: '#3F2F29' });
      for (var i = 0; i < 4; i++) s += el('rect', { x: 238, y: 62 + i * 20, width: 60 + (i % 2) * 24, height: 6, rx: 3, fill: '#F3E5D2', opacity: 0.55 });
      /* 램프 */
      s += el('path', { d: 'M280,0 L280,40', stroke: '#8A6A52', 'stroke-width': 3 });
      s += el('path', { d: 'M256,40 L304,40 L296,68 L264,68 Z', fill: C.lin('#F7D9A8', '#E7B87C', 0, 0, 0, 1) });
      s += el('ellipse', { cx: 280, cy: 74, rx: 22, ry: 10, fill: '#FFE9B8', opacity: 0.7, filter: C.blur(7) });
      /* 테이블 */
      s += el('rect', { x: 0, y: 374, width: 400, height: 106, fill: C.lin('#C99A6E', '#A87850', 0, 0, 0, 1) });
      s += el('rect', { x: 0, y: 374, width: 400, height: 9, fill: '#E3BB90' });
      /* 컵 */
      s += el('path', { d: 'M330,346 L378,346 L372,374 L336,374 Z', fill: '#FFF9F0' });
      s += el('ellipse', { cx: 354, cy: 346, rx: 24, ry: 7, fill: '#8B5E42' });
      s += el('path', { d: 'M338,338 q6,-14 16,-8 q10,-12 16,2', stroke: '#FFFFFF', 'stroke-width': 4, fill: 'none', opacity: 0.65, 'stroke-linecap': 'round', filter: C.blur(1) });
      /* 화분 */
      s += el('path', { d: 'M18,330 L54,330 L48,374 L24,374 Z', fill: C.lin('#E7A98A', '#CE8768', 0, 0, 0, 1) });
      s += el('ellipse', { cx: 30, cy: 316, rx: 16, ry: 11, fill: '#8CBB8B', transform: 'rotate(-28 30 316)' });
      s += el('ellipse', { cx: 44, cy: 306, rx: 15, ry: 10, fill: '#75AB76', transform: 'rotate(22 44 306)' });
      return s;
    }
  },
  {
    id: 'beach', name: '바닷가',
    draw: function (C) {
      var s = '';
      s += el('rect', { x: 0, y: 0, width: 400, height: 480, fill: C.lin('#BFE6F6', '#EAF7F3', 0, 0, 0, 1) });
      s += el('circle', { cx: 318, cy: 78, r: 40, fill: '#FFF4C8' });
      s += el('circle', { cx: 318, cy: 78, r: 70, fill: '#FFF0B0', opacity: 0.35, filter: C.blur(12) });
      /* 구름 */
      s += cloud(70, 74, 1, C) + cloud(212, 46, 0.72, C) + cloud(140, 118, 0.5, C);
      /* 바다 */
      s += el('rect', { x: 0, y: 236, width: 400, height: 100, fill: C.lin('#4FA8CC', '#6FC5DA', 0, 0, 0, 1) });
      for (var i = 0; i < 6; i++) s += st('M' + (i * 78 - 20) + ',' + (254 + i * 14) + ' q22,-9 44,0 q22,9 44,0', '#FFFFFF', 3, 'opacity="0.55"');
      /* 모래 */
      s += el('path', { d: 'M0,330 Q110,306 220,330 Q320,352 400,330 L400,480 L0,480 Z', fill: C.lin('#F7E4BE', '#E9CE9C', 0, 0, 0, 1) });
      /* 파라솔 */
      s += el('path', { d: 'M330,318 L330,372', stroke: '#B98E63', 'stroke-width': 5 });
      s += el('path', { d: 'M282,318 Q330,270 378,318 Z', fill: C.lin('#FF9F86', '#EC7C63', 0, 0, 0, 1) });
      s += el('path', { d: 'M330,270 Q330,292 330,318 M306,288 Q318,300 330,318 M354,288 Q342,300 330,318', stroke: '#FFF1E6', 'stroke-width': 3, fill: 'none', opacity: 0.75 });
      /* 조개 */
      s += el('ellipse', { cx: 62, cy: 366, rx: 13, ry: 8, fill: '#FFE4E0', transform: 'rotate(-14 62 366)' });
      s += el('ellipse', { cx: 96, cy: 388, rx: 9, ry: 6, fill: '#FFF0E4' });
      return s;
    }
  },
  {
    id: 'space', name: '우주',
    draw: function (C) {
      var s = '';
      s += el('rect', { x: 0, y: 0, width: 400, height: 480, fill: C.lin('#2A2050', '#100C24', 0, 0, 0, 1) });
      s += el('ellipse', { cx: 110, cy: 120, rx: 130, ry: 90, fill: '#7C5CD6', opacity: 0.4, filter: C.blur(30) });
      s += el('ellipse', { cx: 320, cy: 300, rx: 120, ry: 100, fill: '#3E74C8', opacity: 0.35, filter: C.blur(30) });
      var sts = [[36, 52], [96, 36], [150, 74], [214, 40], [268, 92], [338, 44], [372, 120], [24, 132], [78, 176], [188, 148], [300, 190], [356, 244], [46, 250], [130, 226]];
      for (var i = 0; i < sts.length; i++) {
        var r = 1.3 + (i % 3) * 0.7;
        s += el('circle', { cx: sts[i][0], cy: sts[i][1], r: r, fill: '#FFFFFF', opacity: 0.9 });
        s += el('circle', { cx: sts[i][0], cy: sts[i][1], r: r * 4, fill: '#C3B6FF', opacity: 0.14 });
      }
      /* 행성 */
      s += el('ellipse', { cx: 326, cy: 148, rx: 52, ry: 14, fill: '#E7C87A', opacity: 0.85, transform: 'rotate(-18 326 148)' });
      s += el('circle', { cx: 326, cy: 148, r: 40, fill: C.lin('#F7D9A0', '#D9A45F', 0, 0, 0, 1) });
      s += el('ellipse', { cx: 326, cy: 148, rx: 52, ry: 14, fill: 'none', stroke: '#F3DDB0', 'stroke-width': 7, opacity: 0.9, transform: 'rotate(-18 326 148)' });
      /* 별가루 */
      s += showSparks([[70, 320], [150, 360], [250, 340], [340, 380]], '#B7D8FF', C);
      return s;
    }
  },
  {
    id: 'snow', name: '눈밭',
    draw: function (C) {
      var s = '';
      s += el('rect', { x: 0, y: 0, width: 400, height: 480, fill: C.lin('#D8E7F5', '#F4FAFF', 0, 0, 0, 1) });
      s += el('circle', { cx: 318, cy: 68, r: 34, fill: '#FFFDF2', opacity: 0.85 });
      s += el('circle', { cx: 318, cy: 68, r: 60, fill: '#FFFFFF', opacity: 0.3, filter: C.blur(14) });
      /* 언덕 */
      s += el('path', { d: 'M0,300 Q100,262 200,292 Q300,322 400,286 L400,480 L0,480 Z', fill: C.lin('#EAF3FB', '#D2E4F2', 0, 0, 0, 1) });
      s += el('path', { d: 'M0,352 Q120,320 250,350 Q330,368 400,344 L400,480 L0,480 Z', fill: C.lin('#FBFDFF', '#E0EDF7', 0, 0, 0, 1) });
      /* 소나무 */
      s += pine(46, 300, 0.9, C) + pine(354, 322, 0.7, C) + pine(96, 322, 0.5, C);
      /* 눈송이 */
      var sn = [[60, 120], [130, 80], [190, 140], [250, 90], [320, 160], [30, 210], [170, 200], [380, 90], [270, 230]];
      for (var i = 0; i < sn.length; i++) s += el('circle', { cx: sn[i][0], cy: sn[i][1], r: 3 + (i % 3), fill: '#FFFFFF', opacity: 0.9 });
      return s;
    }
  },
  {
    id: 'garden', name: '정원',
    draw: function (C) {
      var s = '';
      s += el('rect', { x: 0, y: 0, width: 400, height: 480, fill: C.lin('#E7F4D8', '#FBF7E4', 0, 0, 0, 1) });
      s += el('circle', { cx: 320, cy: 62, r: 34, fill: '#FFF6C8', opacity: 0.9 });
      for (var i = 0; i < 7; i++) s += el('path', { d: 'M320,62 L' + (i * 60 - 40) + ',' + (300 + i * 12) + ' L' + (i * 60 - 10) + ',' + (320 + i * 12) + ' Z', fill: '#FFF9D8', opacity: 0.32 });
      /* 나무 울타리 */
      for (var f = 0; f < 8; f++) s += el('rect', { x: 6 + f * 50, y: 268, width: 9, height: 54, rx: 4, fill: '#F5EEDC' });
      s += el('rect', { x: 0, y: 286, width: 400, height: 6, rx: 3, fill: '#EFE4CC' });
      /* 수풀 */
      s += el('path', { d: 'M0,320 Q60,286 130,314 Q200,344 280,312 Q340,290 400,318 L400,480 L0,480 Z', fill: C.lin('#B6DC9A', '#93C77C', 0, 0, 0, 1) });
      s += el('path', { d: 'M0,372 Q120,346 240,372 Q330,390 400,368 L400,480 L0,480 Z', fill: C.lin('#CBE7B0', '#A6D189', 0, 0, 0, 1) });
      /* 꽃 */
      var fl = [[40, 356, '#FFB3C6'], [82, 384, '#FFD9A0'], [330, 348, '#F7A8C4'], [366, 392, '#C6B6F0'], [120, 402, '#FFE08A'], [288, 404, '#FFC2A8']];
      for (var k = 0; k < fl.length; k++) s += flowerDot(fl[k][0], fl[k][1], fl[k][2], C);
      return s;
    }
  }
];
function blossom(x, y, r, C) {
  var s = '';
  for (var i = 0; i < 5; i++) {
    var a = i * 72 * Math.PI / 180;
    s += el('ellipse', { cx: x + Math.cos(a) * r * 0.62, cy: y + Math.sin(a) * r * 0.62, rx: r * 0.56, ry: r * 0.42, fill: '#FFD3E1', opacity: 0.95, transform: 'rotate(' + (i * 72) + ' ' + x + ' ' + y + ')' });
  }
  s += el('circle', { cx: x, cy: y, r: r * 0.28, fill: '#F9A8C0' });
  return s;
}
function cloud(x, y, k, C) {
  return '<g opacity="0.92">' + el('ellipse', { cx: x, cy: y, rx: 42 * k, ry: 20 * k, fill: '#FFFFFF' }) +
    el('ellipse', { cx: x - 22 * k, cy: y + 6 * k, rx: 24 * k, ry: 14 * k, fill: '#FFFFFF' }) +
    el('ellipse', { cx: x + 26 * k, cy: y + 4 * k, rx: 22 * k, ry: 13 * k, fill: '#FFFFFF' }) + '</g>';
}
function pine(x, y, k, C) {
  return '<g>' +
    el('rect', { x: x - 4 * k, y: y, width: 8 * k, height: 26 * k, rx: 3 * k, fill: '#8C6B4E' }) +
    pa('M' + x + ',' + (y - 58 * k) + ' L' + (x + 24 * k) + ',' + (y + 4 * k) + ' L' + (x - 24 * k) + ',' + (y + 4 * k) + ' Z', C.g('#7FAE86')) +
    pa('M' + x + ',' + (y - 34 * k) + ' L' + (x + 30 * k) + ',' + (y + 22 * k) + ' L' + (x - 30 * k) + ',' + (y + 22 * k) + ' Z', C.g('#6E9C77')) +
    '</g>';
}
function flowerDot(x, y, col, C) {
  var s = '';
  for (var i = 0; i < 5; i++) {
    var a = i * 72 * Math.PI / 180;
    s += el('circle', { cx: x + Math.cos(a) * 5, cy: y + Math.sin(a) * 5, r: 4, fill: col });
  }
  s += el('circle', { cx: x, cy: y, r: 2.6, fill: '#FFF3C4' });
  return s;
}
function showSparks(list, col, C) {
  var s = '';
  for (var i = 0; i < list.length; i++) {
    s += el('circle', { cx: list[i][0], cy: list[i][1], r: 4, fill: col, opacity: 0.9 });
    s += el('circle', { cx: list[i][0], cy: list[i][1], r: 13, fill: col, opacity: 0.22, filter: C.blur(4) });
  }
  return s;
}

/* ═══════════════════════════════════════════════════════════
   얼굴 · 눈 · 입
   ═══════════════════════════════════════════════════════════ */
function faceBase(C, skin) {
  var s = '';
  /* 볼터치 */
  var bg = C.soft('#F4807F', 0.5);
  s += el('ellipse', { cx: 142, cy: 196, rx: 19, ry: 12, fill: bg });
  s += el('ellipse', { cx: 258, cy: 196, rx: 19, ry: 12, fill: bg });
  /* 코 */
  s += el('ellipse', { cx: 200, cy: 196, rx: 4.4, ry: 3.4, fill: D(skin, .16), opacity: 0.5 });
  return s;
}

var EYES = [
  {
    id: 'round', name: '동글눈', free: true,
    draw: function (C, skin) {
      var s = '';
      [[167, 1.06], [233, 1.06]].forEach(function (p) {
        var x = p[0], y = 179;
        s += el('ellipse', { cx: x, cy: y, rx: 18, ry: 21, fill: '#2A1D22' });
        s += el('ellipse', { cx: x, cy: y + 3, rx: 15, ry: 17, fill: C.g('#6B4331', { cx: 40, cy: 34, r: 70, l0: .3, d0: .45 }) });
        s += el('ellipse', { cx: x, cy: y + 9, rx: 13, ry: 11, fill: '#8E5B3E', opacity: 0.55, filter: C.blur(2) });
        s += el('circle', { cx: x - 5.5, cy: y - 7, r: 5.6, fill: '#FFFFFF' });
        s += el('circle', { cx: x + 6, cy: y + 6, r: 2.6, fill: '#FFFFFF', opacity: 0.9 });
      });
      return s;
    }
  },
  {
    id: 'smile', name: '웃음눈', free: true,
    draw: function (C, skin) {
      return st('M150,184 Q167,164 184,184', '#2A1D22', 5.4) + st('M216,184 Q233,164 250,184', '#2A1D22', 5.4);
    }
  },
  {
    id: 'star', name: '별눈', free: true,
    draw: function (C, skin) {
      return star4(167, 179, 21, C) + star4(233, 179, 21, C);
    }
  },
  {
    id: 'sparkle', name: '반짝눈', free: true,
    draw: function (C, skin) {
      var s = '';
      [[167], [233]].forEach(function (p) {
        var x = p[0], y = 179;
        s += el('ellipse', { cx: x, cy: y, rx: 19, ry: 22, fill: '#331F2A' });
        s += el('ellipse', { cx: x, cy: y + 2, rx: 16, ry: 18, fill: C.g('#7E4A8C', { cx: 42, cy: 30, r: 72, l0: .4, d0: .5 }) });
        s += el('circle', { cx: x - 6, cy: y - 8, r: 6.4, fill: '#FFFFFF' });
        s += star4(x + 6, y + 7, 5.4, C, '#FFFFFF');
        s += st('M' + (x - 20) + ',' + (y - 16) + ' q-6,6 -5,14', '#2A1D22', 3, 'opacity="0.9"');
      });
      return s;
    }
  },
  {
    id: 'wink', name: '윙크', free: true,
    draw: function (C, skin) {
      var s = '';
      s += el('ellipse', { cx: 167, cy: 179, rx: 18, ry: 21, fill: '#2A1D22' });
      s += el('ellipse', { cx: 167, cy: 182, rx: 15, ry: 17, fill: C.g('#6B4331', { cx: 40, cy: 34, r: 70 }) });
      s += el('circle', { cx: 161, cy: 172, r: 5.6, fill: '#FFFFFF' });
      s += st('M216,182 Q233,162 250,182', '#2A1D22', 5.4);
      s += st('M250,168 q6,4 8,10', '#2A1D22', 3);
      return s;
    }
  },
  {
    id: 'sleepy', name: '순둥눈', free: true,
    draw: function (C, skin) {
      var s = '';
      [[167], [233]].forEach(function (p) {
        var x = p[0], y = 179;
        s += el('ellipse', { cx: x, cy: y + 2, rx: 17, ry: 15, fill: '#2A1D22' });
        s += el('ellipse', { cx: x, cy: y + 4, rx: 14, ry: 12, fill: C.g('#6B4331', { cx: 40, cy: 34, r: 70 }) });
        s += el('circle', { cx: x - 5, cy: y - 2, r: 4.4, fill: '#FFFFFF' });
        s += el('path', { d: 'M' + (x - 19) + ',' + (y - 6) + ' q19,-13 38,0 l0,-14 l-38,0 Z', fill: C.g(skin) });
      });
      return s;
    }
  },
  {
    id: 'dot', name: '콕콕눈', free: true,
    draw: function (C, skin) {
      return el('ellipse', { cx: 167, cy: 180, rx: 9, ry: 11, fill: '#2A1D22' }) +
        el('ellipse', { cx: 233, cy: 180, rx: 9, ry: 11, fill: '#2A1D22' }) +
        el('circle', { cx: 164, cy: 176, r: 3, fill: '#FFFFFF' }) + el('circle', { cx: 230, cy: 176, r: 3, fill: '#FFFFFF' });
    }
  }
];
function star4(x, y, r, C, col) {
  col = col || '#FFD86B';
  var k = r * 0.34;
  return pa('M' + x + ',' + (y - r) + ' Q' + (x + k) + ',' + (y - k) + ' ' + (x + r) + ',' + y + ' Q' + (x + k) + ',' + (y + k) + ' ' + x + ',' + (y + r) + ' Q' + (x - k) + ',' + (y + k) + ' ' + (x - r) + ',' + y + ' Q' + (x - k) + ',' + (y - k) + ' ' + x + ',' + (y - r) + ' Z', col);
}

var MOUTHS = [
  { id: 'smile', name: '미소', free: true, draw: function () { return st('M188,208 Q200,219 212,208', '#B9525E', 4.6); } },
  {
    id: 'open', name: '하하', free: true, draw: function (C) {
      return pa('M188,206 Q200,199 212,206 Q213,222 200,223 Q187,222 188,206 Z', '#B44A58') +
        pa('M193,217 Q200,212 207,217 Q207,222 200,222 Q193,222 193,217 Z', '#F2868F');
    }
  },
  {
    id: 'heart', name: '하트입', free: true, draw: function () {
      return pa('M200,219 C196,213 187,210 187,204 C187,199 193,197 197,201 L200,205 L203,201 C207,197 213,199 213,204 C213,210 204,213 200,219 Z', '#E4697C');
    }
  },
  { id: 'cat', grip: [240, 328], name: '고양이', free: true, draw: function () { return st('M189,209 q5.5,6 11,0 M200,209 q5.5,6 11,0', '#B9525E', 4.2); } },
  { id: 'pout', name: '새초롬', free: true, draw: function () { return el('ellipse', { cx: 200, cy: 212, rx: 7, ry: 5, fill: '#B9525E' }) + el('ellipse', { cx: 200, cy: 210, rx: 3, ry: 2, fill: '#DF8690', opacity: 0.8 }); } },
  { id: 'oh', name: '놀람', free: true, draw: function () { return el('ellipse', { cx: 200, cy: 212, rx: 6.5, ry: 8, fill: '#A9424F' }) + el('ellipse', { cx: 200, cy: 216, rx: 4, ry: 3.4, fill: '#E07B85' }); } }
];

/* ═══════════════════════════════════════════════════════════
   헤어 9종  (head: cx200 cy158 rx84 ry80 / top y=78)
   ═══════════════════════════════════════════════════════════ */
function hairShine(C, hex, d) {
  return st(d, L(hex, .5), 7, 'opacity="0.3"') + st(d, '#FFFFFF', 2.6, 'opacity="0.35"');
}

var HAIRS = [
  {
    id: 'bob', name: '단발', free: true,
    back: function (C, hex) {
      var s = '';
      s += pa('M200,62 C266,62 298,104 298,166 C298,198 292,224 284,242 C276,224 274,206 272,192 L128,192 C126,206 124,224 116,242 C108,224 102,198 102,166 C102,104 134,62 200,62 Z', C.g(hex));
      s += gloss(160, 100, 30, 18, C, 0.18, -18);
      return s;
    },
    front: function (C, hex) {
      var s = '';
      s += pa('M114,168 C114,100 150,66 200,66 C250,66 286,100 286,168 C276,152 264,161 254,148 C244,135 232,155 220,144 C208,133 196,153 184,144 C172,135 160,157 150,150 C140,143 128,154 114,168 Z', C.g(hex));
      s += pa('M116,152 C104,174 100,200 108,224 C118,220 128,206 134,190 C124,178 118,164 116,152 Z', C.g(hex));
      s += pa('M284,152 C296,174 300,200 292,224 C282,220 272,206 266,190 C276,178 282,164 284,152 Z', C.g(hex));
      s += hairShine(C, hex, 'M146,104 C166,84 196,76 226,80');
      s += st('M196,120 C186,138 180,150 176,166', D(hex, .14), 2.2, 'opacity="0.32"');
      return s;
    }
  },
  {
    id: 'long', name: '긴생머리', free: true,
    back: function (C, hex) {
      var s = '';
      s += pa('M200,60 C268,60 300,104 300,172 C300,246 292,302 280,340 C262,330 254,302 252,270 L148,270 C146,302 138,330 120,340 C108,302 100,246 100,172 C100,104 132,60 200,60 Z', C.g(hex));
      s += gloss(158, 96, 32, 20, C, 0.16, -18);
      return s;
    },
    front: function (C, hex) {
      var s = '';
      s += pa('M112,166 C112,100 150,64 200,64 C252,64 288,100 288,166 C280,142 262,122 240,130 C218,138 196,148 176,142 C154,136 128,146 112,166 Z', C.g(hex));
      s += pa('M114,158 C102,200 100,252 112,292 C124,284 134,262 138,240 C126,214 116,186 114,158 Z', C.g(hex));
      s += pa('M286,158 C298,200 300,252 288,292 C276,284 266,262 262,240 C274,214 284,186 286,158 Z', C.g(hex));
      s += hairShine(C, hex, 'M142,102 C164,80 196,72 228,78');
      s += st('M236,124 C250,150 256,186 254,224', D(hex, .16), 2.4, 'opacity="0.3"');
      s += st('M150,140 C146,180 146,224 150,262', D(hex, .16), 2.2, 'opacity="0.22"');
      return s;
    }
  },
  {
    id: 'pony', name: '포니테일', free: true,
    back: function (C, hex) {
      var s = '';
      s += pa('M282,136 C314,148 334,182 328,216 C323,244 304,262 282,258 C298,238 304,210 296,188 C292,170 285,152 282,136 Z', C.g(hex));
      s += pa('M200,64 C262,64 292,104 292,164 C292,196 288,220 282,238 C274,220 272,200 270,186 L130,186 C128,200 126,220 118,238 C112,220 108,196 108,164 C108,104 138,64 200,64 Z', C.g(hex));
      s += el('ellipse', { cx: 288, cy: 142, rx: 13, ry: 9, fill: '#F27E96', transform: 'rotate(-18 288 142)' });
      s += gloss(160, 100, 30, 18, C, 0.18, -18);
      return s;
    },
    front: function (C, hex) {
      var s = '';
      s += pa('M114,166 C114,100 150,66 200,66 C250,66 286,100 286,166 C274,140 252,124 230,132 C208,140 186,150 166,142 C146,134 128,146 114,166 Z', C.g(hex));
      s += pa('M284,152 C296,176 300,204 292,226 C282,222 272,208 266,192 C276,180 282,164 284,152 Z', C.g(hex));
      s += hairShine(C, hex, 'M148,104 C168,84 198,76 228,80');
      s += st('M214,132 C204,150 196,158 186,168', D(hex, .14), 2.2, 'opacity="0.3"');
      return s;
    }
  },
  {
    id: 'twin', name: '양갈래', free: true,
    back: function (C, hex) {
      var s = '';
      s += pa('M124,150 C96,160 78,196 86,232 C92,258 112,274 132,266 C116,246 112,216 120,194 Z', C.g(hex));
      s += pa('M276,150 C304,160 322,196 314,232 C308,258 288,274 268,266 C284,246 288,216 280,194 Z', C.g(hex));
      s += pa('M200,64 C258,64 288,104 288,164 C288,192 284,214 278,230 L122,230 C116,214 112,192 112,164 C112,104 142,64 200,64 Z', C.g(hex));
      s += el('ellipse', { cx: 116, cy: 160, rx: 12, ry: 9, fill: '#F27E96', transform: 'rotate(-26 116 160)' });
      s += el('ellipse', { cx: 284, cy: 160, rx: 12, ry: 9, fill: '#F27E96', transform: 'rotate(26 284 160)' });
      s += gloss(160, 100, 30, 18, C, 0.18, -18);
      return s;
    },
    front: function (C, hex) {
      var s = '';
      s += pa('M116,166 C116,100 152,66 200,66 C248,66 284,100 284,166 C274,152 262,158 250,146 C238,134 226,152 214,142 C202,132 190,150 178,142 C166,134 154,154 144,148 C134,142 126,152 116,166 Z', C.g(hex));
      s += pa('M116,150 C106,170 104,194 112,216 C122,212 130,200 136,186 C126,174 118,162 116,150 Z', C.g(hex));
      s += pa('M284,150 C294,170 296,194 288,216 C278,212 270,200 264,186 C274,174 282,162 284,150 Z', C.g(hex));
      s += hairShine(C, hex, 'M148,106 C168,86 198,78 228,82');
      return s;
    }
  },
  {
    id: 'curly', name: '곱슬', free: true,
    back: function (C, hex) {
      var s = '', g = C.g(hex);
      var pts = [[126, 118, 34], [160, 86, 36], [200, 76, 36], [240, 86, 36], [274, 118, 34], [110, 168, 30], [290, 168, 30], [116, 214, 26], [284, 214, 26], [126, 244, 22], [274, 244, 22]];
      for (var i = 0; i < pts.length; i++) s += el('circle', { cx: pts[i][0], cy: pts[i][1], r: pts[i][2], fill: g });
      s += gloss(158, 96, 26, 16, C, 0.16, -18);
      return s;
    },
    front: function (C, hex) {
      var s = '', g = C.g(hex);
      var pts = [[138, 126, 27], [170, 104, 28], [204, 102, 27], [236, 110, 25], [260, 134, 22]];
      for (var i = 0; i < pts.length; i++) s += el('circle', { cx: pts[i][0], cy: pts[i][1], r: pts[i][2], fill: g });
      s += el('circle', { cx: 124, cy: 166, r: 21, fill: g }) + el('circle', { cx: 276, cy: 166, r: 21, fill: g });
      s += el('circle', { cx: 130, cy: 206, r: 17, fill: g }) + el('circle', { cx: 270, cy: 206, r: 17, fill: g });
      s += st('M148,100 q12,-9 24,-12 M196,92 q12,-4 24,0', '#FFFFFF', 2.6, 'opacity="0.22"');
      return s;
    }
  },
  {
    id: 'bun', name: '똥머리', free: true,
    back: function (C, hex) {
      var s = '';
      s += el('circle', { cx: 200, cy: 58, r: 32, fill: C.g(hex) });
      s += el('ellipse', { cx: 200, cy: 88, rx: 24, ry: 9, fill: C.g(hex) });
      s += pa('M200,68 C258,68 288,108 288,166 C288,190 284,208 280,222 L120,222 C116,208 112,190 112,166 C112,108 142,68 200,68 Z', C.g(hex));
      s += el('ellipse', { cx: 200, cy: 94, rx: 28, ry: 7, fill: '#F27E96', opacity: 0.92 });
      s += gloss(200, 40, 16, 10, C, 0.3, 0);
      return s;
    },
    front: function (C, hex) {
      var s = '';
      s += pa('M116,166 C116,100 150,66 200,66 C250,66 284,100 284,166 C274,150 260,156 248,144 C236,132 224,150 212,140 C200,130 186,148 174,140 C162,132 150,152 140,146 C130,140 124,152 116,166 Z', C.g(hex));
      s += pa('M114,150 C104,172 102,196 110,218 C120,214 128,202 134,188 C124,176 116,162 114,150 Z', C.g(hex));
      s += pa('M286,150 C296,172 298,196 290,218 C280,214 272,202 266,188 C276,176 284,162 286,150 Z', C.g(hex));
      s += hairShine(C, hex, 'M150,106 C170,86 198,80 226,84');
      return s;
    }
  },
  {
    id: 'short', name: '숏컷', free: true,
    back: function (C, hex) {
      return pa('M200,66 C258,66 290,106 290,162 C290,184 286,200 282,212 L118,212 C114,200 110,184 110,162 C110,106 142,66 200,66 Z', C.g(hex)) +
        gloss(158, 100, 26, 16, C, 0.16, -18);
    },
    front: function (C, hex) {
      var g = C.g(hex);
      return pa('M112,160 C112,100 148,68 200,68 C252,68 288,100 288,160 C276,142 262,130 242,134 C220,140 198,150 178,142 C158,134 130,140 112,160 Z', g) +
        pa('M114,152 C104,172 102,196 110,216 C120,212 130,200 136,186 C126,174 118,162 114,152 Z', g) +
        pa('M286,152 C296,172 298,196 290,216 C280,212 270,200 264,186 C274,174 282,162 286,152 Z', g) +
        hairShine(C, hex, 'M150,108 C170,88 198,82 226,86') +
        st('M232,132 C218,142 206,148 192,152', D(hex, .12), 2.2, 'opacity="0.28"');
    }
  },
  {
    id: 'braid', name: '땋은머리', free: true,
    back: function (C, hex) {
      var s = '';
      s += pa('M200,64 C260,64 292,104 292,164 C292,196 288,220 282,238 C274,220 272,200 270,186 L130,186 C128,200 126,220 118,238 C112,220 108,196 108,164 C108,104 140,64 200,64 Z', C.g(hex));
      s += el('ellipse', { cx: 292, cy: 152, rx: 12, ry: 9, fill: '#F27E96', transform: 'rotate(-16 292 152)' });
      for (var i = 0; i < 5; i++) {
        s += el('ellipse', { cx: 293 + i * 3, cy: 182 + i * 30, rx: 17 - i * 1.4, ry: 13 - i, fill: C.g(hex) });
        s += el('circle', { cx: 293 + i * 3, cy: 182 + i * 30, r: 3.4, fill: '#FFFFFF', opacity: 0.16 });
      }
      s += el('ellipse', { cx: 307, cy: 336, rx: 10, ry: 6, fill: '#F27E96' });
      s += gloss(160, 100, 30, 18, C, 0.18, -18);
      return s;
    },
    front: function (C, hex) {
      var s = '';
      s += pa('M114,166 C114,100 150,66 200,66 C250,66 286,100 286,166 C272,138 250,124 228,134 C208,142 188,150 168,142 C148,134 128,146 114,166 Z', C.g(hex));
      s += pa('M284,152 C296,176 300,204 292,226 C282,222 272,208 266,192 C276,180 282,164 284,152 Z', C.g(hex));
      s += hairShine(C, hex, 'M146,104 C168,84 198,76 228,82');
      return s;
    }
  },
  {
    id: 'wolf', name: '리프컷', free: true,
    back: function (C, hex) {
      return pa('M200,62 C258,62 294,102 296,162 L302,204 L278,194 L288,238 L262,218 L264,254 L242,228 L236,258 L216,230 L200,260 L184,230 L164,258 L158,228 L136,254 L138,218 L112,238 L122,194 L98,204 L104,162 C106,102 142,62 200,62 Z', C.g(hex)) +
        gloss(158, 96, 28, 17, C, 0.16, -18);
    },
    front: function (C, hex) {
      var g = C.g(hex);
      return pa('M114,166 C114,102 150,66 200,66 C250,66 286,102 286,166 C278,152 268,160 260,148 C250,170 240,152 232,164 C222,146 214,162 204,148 C196,168 188,152 180,164 C170,148 160,162 152,150 C144,164 132,154 124,168 C118,158 116,162 114,166 Z', g) +
        pa('M116,150 C104,172 100,198 108,220 C118,216 128,204 134,188 C124,176 118,162 116,150 Z', g) +
        pa('M284,150 C296,172 300,198 292,220 C282,216 272,204 266,188 C276,176 282,162 284,150 Z', g) +
        hairShine(C, hex, 'M150,106 C170,86 198,80 226,84');
    }
  }
];

/* ═══════════════════════════════════════════════════════════
   상의 9종
   ═══════════════════════════════════════════════════════════ */
var TORSO = 'M200,238 C176,238 162,248 158,264 C152,290 154,312 160,330 L240,330 C246,312 248,290 242,264 C238,248 224,238 200,238 Z';

var TOPS = [
  {
    id: 'hoodie', sl: 'long', name: '후드티', free: true,
    draw: function (C, st_, hex) {
      var s = '';
      s += pa('M168,244 C168,222 232,222 232,244 C246,250 254,268 250,290 L150,290 C146,268 154,250 168,244 Z', C.g(D(hex, .12)));
      s += pa(TORSO, C.g(hex));
      s += pa('M196,268 L204,268 L206,306 L194,306 Z', D(hex, .12), 'opacity="0.55"');
      s += st('M186,252 C186,270 186,286 184,300', '#FFF8F0', 4, 'opacity="0.9"') + st('M214,252 C214,270 214,286 216,300', '#FFF8F0', 4, 'opacity="0.9"');
      s += el('circle', { cx: 184, cy: 302, r: 3.4, fill: '#F2C38C' }) + el('circle', { cx: 216, cy: 302, r: 3.4, fill: '#F2C38C' });
      s += pa('M172,314 C180,306 220,306 228,314 L228,326 L172,326 Z', D(hex, .16), 'opacity="0.5"');
      s += el('rect', { x: 158, y: 326, width: 84, height: 8, rx: 4, fill: D(hex, .2) });
      return s;
    }
  },
  {
    id: 'knit', sl: 'long', name: '니트', free: true,
    draw: function (C, st_, hex) {
      var s = '';
      s += pa(TORSO, C.g(hex));
      for (var i = 0; i < 7; i++) s += st('M' + (166 + i * 12) + ',252 L' + (164 + i * 12) + ',326', '#FFFFFF', 2, 'opacity="0.18"');
      s += pa('M182,240 C182,232 218,232 218,240 C222,246 218,254 200,254 C182,254 178,246 182,240 Z', C.g(L(hex, .1)));
      s += st('M168,326 L232,326', D(hex, .2), 5);
      return s;
    }
  },
  {
    id: 'shirt', sl: 'long', name: '셔츠', free: true,
    draw: function (C, st_, hex) {
      var s = '';
      s += pa(TORSO, C.g(hex));
      s += pa('M186,240 L200,258 L214,240 L224,246 L210,268 L190,268 L176,246 Z', L(hex, .18));
      s += el('rect', { x: 194, y: 262, width: 12, height: 68, rx: 3, fill: L(hex, .12), opacity: 0.9 });
      for (var i = 0; i < 4; i++) s += el('circle', { cx: 200, cy: 274 + i * 16, r: 2.6, fill: D(hex, .22) });
      s += st('M160,300 L172,302 M160,314 L172,316', D(hex, .1), 3, 'opacity="0.5"');
      return s;
    }
  },
  {
    id: 'off', name: '오프숄더', free: true,
    sl: 'none',
    draw: function (C, st_, hex) {
      var s = '';
      s += pa('M200,264 C184,264 174,272 170,286 C164,306 164,322 166,332 L234,332 C236,322 236,306 230,286 C226,272 214,264 200,264 Z', C.g(hex));
      s += pa('M168,280 C176,270 186,264 200,264 C214,264 224,270 232,280 C222,286 178,286 168,280 Z', C.g(L(hex, .22)));
      s += pa('M196,282 C190,286 184,288 182,284 C180,280 186,276 196,278 Z', L(hex, .3), 'opacity="0.9"');
      s += pa('M204,282 C210,286 216,288 218,284 C220,280 214,276 204,278 Z', L(hex, .3), 'opacity="0.9"');
      s += el('circle', { cx: 200, cy: 280, r: 4, fill: L(hex, .34) });
      s += st('M172,300 C168,312 168,322 169,330', '#FFFFFF', 2.4, 'opacity="0.3"');
      return s;
    }
  },
  {
    id: 'sailor', sl: 'short', name: '세일러복', free: true,
    draw: function (C, st_, hex) {
      var s = '';
      s += pa(TORSO, C.g('#FFFDF7'));
      s += pa('M200,240 C176,240 164,250 160,266 L172,270 L200,260 L228,270 L240,266 C236,250 224,240 200,240 Z', C.g(hex));
      s += pa('M200,258 L178,272 L188,300 L200,288 L212,300 L222,272 Z', L(hex, .1), 'opacity="0.95"');
      s += pa('M200,270 L192,286 L200,292 L208,286 Z', '#E05A6B');
      s += st('M160,266 C180,276 220,276 240,266', C.g(hex), 8);
      return s;
    }
  },
  {
    id: 'dress', name: '원피스', free: true,
    sl: 'short',
    draw: function (C, st_, hex) {
      var s = '';
      s += pa('M200,238 C186,238 174,248 170,264 C166,282 170,294 168,308 L154,368 C178,378 222,378 246,368 L232,308 C230,294 234,282 230,264 C226,248 214,238 200,238 Z', C.g(hex));
      s += pa('M170,298 C186,306 214,306 230,298 L232,312 C214,320 186,320 168,312 Z', C.g(D(hex, .12)));
      s += st('M186,244 C182,258 190,268 200,268 C210,268 218,258 214,244', L(hex, .24), 3.2, 'opacity="0.85"');
      s += pa('M196,254 C190,258 184,260 184,256 C184,252 190,250 196,252 Z', L(hex, .32));
      s += pa('M204,254 C210,258 216,260 216,256 C216,252 210,250 204,252 Z', L(hex, .32));
      s += el('ellipse', { cx: 200, cy: 306, rx: 6, ry: 4.4, fill: '#F5CE86' });
      for (var i = 0; i < 4; i++) s += st('M' + (176 + i * 16) + ',320 L' + (162 + i * 24) + ',370', D(hex, .12), 2, 'opacity="0.22"');
      return s;
    }
  },
  {
    id: 'padding', sl: 'long', name: '패딩', free: true,
    draw: function (C, st_, hex) {
      var s = '';
      s += pa('M200,232 C170,232 154,246 150,268 C146,296 148,318 152,334 L248,334 C252,318 254,296 250,268 C246,246 230,232 200,232 Z', C.g(hex));
      for (var i = 0; i < 4; i++) s += st('M152,' + (256 + i * 20) + ' C176,' + (250 + i * 20) + ' 224,' + (250 + i * 20) + ' 248,' + (256 + i * 20), D(hex, .18), 3, 'opacity="0.55"');
      s += pa('M200,232 C178,232 166,240 162,252 L200,262 L238,252 C234,240 222,232 200,232 Z', C.g(L(hex, .12)));
      s += el('rect', { x: 194, y: 240, width: 12, height: 78, rx: 5, fill: D(hex, .1), opacity: 0.5 });
      return s;
    }
  },
  {
    id: 'hanbok', sl: 'long', name: '한복 저고리', free: true,
    draw: function (C, st_, hex) {
      var s = '';
      s += pa('M200,236 C178,236 164,246 160,264 C154,292 156,316 162,332 L238,332 C244,316 246,292 240,264 C236,246 222,236 200,236 Z', C.g(hex));
      s += pa('M200,240 L186,252 L200,266 L214,252 Z', '#FFFCF2');
      s += pa('M186,252 C176,258 172,270 174,282 L188,280 C188,268 190,258 196,254 Z', L(hex, .24));
      s += pa('M200,268 C206,276 216,282 222,284 C216,292 204,290 198,282 Z', '#E0656F');
      s += st('M162,326 L238,326', D(hex, .2), 4);
      return s;
    }
  },
  {
    id: 'stripe', sl: 'short', name: '줄무늬 티', free: true,
    draw: function (C, st_, hex) {
      var cid = C.id('cl');
      var s = '<clipPath id="' + cid + '"><path d="' + TORSO + '"/></clipPath>';
      s += pa(TORSO, C.g('#FFFDF6'));
      for (var i = 0; i < 7; i++) s += el('rect', { x: 150, y: 244 + i * 14, width: 100, height: 7, fill: hex, 'clip-path': 'url(#' + cid + ')' });
      s += el('path', { d: 'M186,238 C190,246 210,246 214,238', fill: 'none', stroke: D(hex, .1), 'stroke-width': 6 });
      return s;
    }
  }
];
function arms(C, skin) {
  var g = C.g(skin);
  return '<g class="arm arm-l" style="transform-box:view-box;transform-origin:166px 260px">' +
    st('M166,260 C152,272 148,294 149,310', g, 19) +
    el('circle', { cx: 149, cy: 314, r: 10.5, fill: g }) + '</g>' +
    '<g class="arm arm-r" style="transform-box:view-box;transform-origin:234px 260px">' +
    st('M234,260 C248,272 252,294 251,310', g, 19) +
    el('circle', { cx: 251, cy: 314, r: 10.5, fill: g }) + '</g>';
}
function sleeves(C, hex, long) {
  var g = C.g(hex);
  return '<g class="arm arm-l" style="transform-box:view-box;transform-origin:166px 260px">' +
    st(long ? 'M166,258 C152,270 148,292 149,308' : 'M166,258 C156,268 152,280 153,290', g, long ? 20 : 19) + '</g>' +
    '<g class="arm arm-r" style="transform-box:view-box;transform-origin:234px 260px">' +
    st(long ? 'M234,258 C248,270 252,292 251,308' : 'M234,258 C244,268 248,280 247,290', g, long ? 20 : 19) + '</g>';
}

/* ═══════════════════════════════════════════════════════════
   하의 6종
   ═══════════════════════════════════════════════════════════ */
/* 소품을 든 포즈: 오른팔을 앞으로 굽혀 손을 허리 앞에 */
function armsHold(C, skin) {
  var g = C.g(skin);
  return '<g class="arm arm-l" style="transform-box:view-box;transform-origin:166px 260px">' +
    st('M166,260 C152,272 148,294 149,310', g, 19) +
    el('circle', { cx: 149, cy: 314, r: 10.5, fill: g }) + '</g>' +
    '<g class="arm arm-r" style="transform-box:view-box;transform-origin:234px 260px">' +
    st('M234,260 C250,272 254,292 250,306', g, 19) + '</g>';
}

function legs(C, skin) {
  var g = C.g(skin);
  return '<g class="leg leg-l" style="transform-box:view-box;transform-origin:184px 330px">' +
    st('M184,330 C182,356 181,378 181,392', g, 23) + '</g>' +
    '<g class="leg leg-r" style="transform-box:view-box;transform-origin:216px 330px">' +
    st('M216,330 C218,356 219,378 219,392', g, 23) + '</g>';
}
function feet(C) {
  var g = C.g('#F8F2E7');
  function shoe(x) {
    return el('ellipse', { cx: x, cy: 403, rx: 17.5, ry: 9, fill: '#D9CBB2' }) +
      el('ellipse', { cx: x, cy: 398, rx: 18, ry: 11, fill: g }) +
      el('ellipse', { cx: x - 5, cy: 394, rx: 7.5, ry: 4, fill: '#FFFFFF', opacity: 0.5 });
  }
  return shoe(181) + shoe(219);
}

var BOTTOMS = [
  {
    id: 'jeans', name: '청바지', free: true,
    draw: function (C, st_, hex) {
      var s = '';
      var g = C.g(hex);
      s += st('M184,340 C182,362 181,380 181,392', g, 25) + st('M216,340 C218,362 219,380 219,392', g, 25);
      s += pa('M160,326 L240,326 L238,346 L162,346 Z', C.g(D(hex, .08)));
      s += el('rect', { x: 160, y: 326, width: 80, height: 8, rx: 3, fill: D(hex, .22) });
      s += st('M183,336 C181,360 181,378 181,390', '#FFF9E8', 1.6, 'opacity="0.5" stroke-dasharray="3 4"');
      s += st('M217,336 C219,360 219,378 219,390', '#FFF9E8', 1.6, 'opacity="0.5" stroke-dasharray="3 4"');
      return s;
    }
  },
  {
    id: 'skirt', name: '주름치마', free: true,
    draw: function (C, st_, hex) {
      var s = '';
      s += pa('M162,318 L238,318 L254,372 C232,382 168,382 146,372 Z', C.g(hex));
      for (var i = 0; i < 6; i++) s += st('M' + (166 + i * 14) + ',322 L' + (152 + i * 20) + ',374', D(hex, .14), 2.4, 'opacity="0.4"');
      s += el('rect', { x: 160, y: 314, width: 80, height: 9, rx: 4, fill: D(hex, .16) });
      return s;
    }
  },
  {
    id: 'shorts', name: '반바지', free: true,
    draw: function (C, st_, hex) {
      var g = C.g(hex), gd = C.g(D(hex, .14));
      return el('rect', { x: 160, y: 318, width: 80, height: 15, rx: 6, fill: gd }) +
        el('rect', { x: 162, y: 328, width: 35, height: 26, rx: 9, fill: g }) +
        el('rect', { x: 203, y: 328, width: 35, height: 26, rx: 9, fill: g }) +
        st('M180,332 L179,350 M220,332 L221,350', D(hex, .18), 1.8, 'opacity="0.45"');
    }
  },
  {
    id: 'training', name: '트레이닝', free: true,
    draw: function (C, st_, hex) {
      var s = '';
      var g = C.g(hex);
      s += st('M184,340 C182,362 181,380 181,394', g, 26) + st('M216,340 C218,362 219,380 219,394', g, 26);
      s += pa('M158,324 L242,324 L240,346 L160,346 Z', C.g(D(hex, .06)));
      s += st('M172,330 C170,352 169,372 169,390', '#FFFFFF', 3, 'opacity="0.75"');
      s += st('M228,330 C230,352 231,372 231,390', '#FFFFFF', 3, 'opacity="0.75"');
      s += el('rect', { x: 158, y: 324, width: 84, height: 9, rx: 4, fill: D(hex, .18) });
      return s;
    }
  },
  {
    id: 'hanskirt', name: '한복 치마', free: true,
    draw: function (C, st_, hex) {
      var s = '';
      s += pa('M176,300 L224,300 L262,398 C230,412 170,412 138,398 Z', C.g(hex));
      s += el('rect', { x: 174, y: 294, width: 52, height: 12, rx: 5, fill: D(hex, .14) });
      for (var i = 0; i < 5; i++) s += st('M' + (182 + i * 9) + ',304 L' + (156 + i * 22) + ',398', '#FFFFFF', 1.8, 'opacity="0.18"');
      s += st('M150,394 C190,404 220,404 250,394', L(hex, .35), 3, 'opacity="0.6"');
      return s;
    }
  },
  {
    id: 'overall', name: '멜빵바지', free: true,
    draw: function (C, st_, hex) {
      var s = '';
      var g = C.g(hex);
      s += st('M184,338 C182,362 181,380 181,394', g, 26) + st('M216,338 C218,362 219,380 219,394', g, 26);
      s += pa('M160,318 L240,318 L240,348 L160,348 Z', C.g(hex));
      s += el('rect', { x: 178, y: 300, width: 44, height: 24, rx: 5, fill: C.g(hex) });
      s += st('M182,304 C180,290 180,278 182,270', D(hex, .1), 6) + st('M218,304 C220,290 220,278 218,270', D(hex, .1), 6);
      s += el('circle', { cx: 183, cy: 306, r: 3.6, fill: '#E8C079' }) + el('circle', { cx: 217, cy: 306, r: 3.6, fill: '#E8C079' });
      return s;
    },
    over: function (C, st_, hex) {
      return st('M182,270 C180,258 182,250 186,244', D(hex, .1), 6) + st('M218,270 C220,258 218,250 214,244', D(hex, .1), 6);
    }
  }
];

/* ═══════════════════════════════════════════════════════════
   액세서리 10종 (crown·wings·halo = VIP)
   ═══════════════════════════════════════════════════════════ */
var ACCS = [
  { id: 'none', name: '없음', free: true, draw: function () { return ''; } },
  {
    id: 'beret', name: '베레모', free: true,
    draw: function (C) {
      return pa('M126,112 C130,72 168,54 204,58 C244,62 274,84 272,112 C252,126 148,126 126,112 Z', C.g('#E07A6E')) +
        el('ellipse', { cx: 200, cy: 62, rx: 7, ry: 5, fill: '#C25E55' }) +
        el('ellipse', { cx: 162, cy: 84, rx: 22, ry: 9, fill: '#FFFFFF', opacity: 0.25, filter: C.blur(4) });
    }
  },
  {
    id: 'beanie', name: '비니', free: true,
    draw: function (C) {
      return pa('M124,132 C124,88 158,62 200,62 C242,62 276,88 276,132 C258,142 142,142 124,132 Z', C.g('#8FA9D6')) +
        el('rect', { x: 120, y: 124, width: 160, height: 21, rx: 9, fill: C.g('#7C97C6') }) +
        el('circle', { cx: 200, cy: 56, r: 14, fill: '#E8EEF8' }) +
        st('M138,126 L262,126', '#FFFFFF', 2, 'opacity="0.25"');
    }
  },
  {
    id: 'straw', name: '밀짚모자', free: true,
    draw: function (C) {
      return el('ellipse', { cx: 200, cy: 118, rx: 116, ry: 34, fill: C.g('#F0D28A') }) +
        pa('M144,116 C144,72 172,56 200,56 C228,56 256,72 256,116 C232,124 168,124 144,116 Z', C.g('#EFCE7E')) +
        el('rect', { x: 144, y: 100, width: 112, height: 13, rx: 6, fill: '#E4697C' }) +
        el('ellipse', { cx: 200, cy: 118, rx: 116, ry: 34, fill: 'none', stroke: '#D9B45F', 'stroke-width': 3, opacity: 0.5 });
    }
  },
  {
    id: 'goggles', name: '고글', free: true,
    draw: function (C) {
      return st('M120,110 C160,96 240,96 280,110', '#5A4A44', 12) +
        el('circle', { cx: 172, cy: 108, r: 20, fill: C.g('#8FD3E8') }) + el('circle', { cx: 228, cy: 108, r: 20, fill: C.g('#8FD3E8') }) +
        el('circle', { cx: 166, cy: 102, r: 6.5, fill: '#FFFFFF', opacity: 0.8 }) + el('circle', { cx: 222, cy: 102, r: 6.5, fill: '#FFFFFF', opacity: 0.7 }) +
        el('circle', { cx: 172, cy: 108, r: 20, fill: 'none', stroke: '#7C6A62', 'stroke-width': 4 }) + el('circle', { cx: 228, cy: 108, r: 20, fill: 'none', stroke: '#7C6A62', 'stroke-width': 4 });
    }
  },
  {
    id: 'glasses', name: '동글안경', free: true,
    draw: function (C) {
      return el('circle', { cx: 167, cy: 180, r: 24, fill: '#EAF6FF', opacity: 0.34 }) + el('circle', { cx: 233, cy: 180, r: 24, fill: '#EAF6FF', opacity: 0.34 }) +
        el('circle', { cx: 167, cy: 180, r: 24, fill: 'none', stroke: '#6B5A50', 'stroke-width': 4 }) + el('circle', { cx: 233, cy: 180, r: 24, fill: 'none', stroke: '#6B5A50', 'stroke-width': 4 }) +
        st('M191,178 L209,178', '#6B5A50', 4) + st('M143,176 L120,170', '#6B5A50', 4) + st('M257,176 L280,170', '#6B5A50', 4);
    }
  },
  {
    id: 'ribbon', name: '리본', free: true,
    draw: function (C) {
      return pa('M126,96 C104,80 92,96 96,112 C100,128 118,130 130,116 Z', C.g('#F27E96')) +
        pa('M130,96 C152,80 164,96 160,112 C156,128 138,130 126,116 Z', C.g('#F27E96')) +
        el('circle', { cx: 128, cy: 108, r: 9, fill: '#E4667F' });
    }
  },
  {
    id: 'flower', name: '꽃핀', free: true,
    draw: function (C) {
      var s = '';
      for (var i = 0; i < 5; i++) {
        var a = i * 72 * Math.PI / 180;
        s += el('ellipse', { cx: 268 + Math.cos(a) * 11, cy: 108 + Math.sin(a) * 11, rx: 9, ry: 7, fill: '#FFF0F3', transform: 'rotate(' + (i * 72) + ' 268 108)' });
      }
      s += el('circle', { cx: 268, cy: 108, r: 6, fill: '#FFD36E' });
      return s;
    }
  },
  {
    id: 'crown', name: '황금 왕관', free: false,
    draw: function (C) {
      var gold = C.g('#F5C86A');
      return pa('M138,104 L152,54 L178,86 L200,44 L222,86 L248,54 L262,104 Z', gold) +
        el('rect', { x: 136, y: 100, width: 128, height: 16, rx: 7, fill: C.g('#E9B451') }) +
        el('circle', { cx: 200, cy: 44, r: 7, fill: '#FF7E9D' }) + el('circle', { cx: 152, cy: 54, r: 5, fill: '#8FD3E8' }) + el('circle', { cx: 248, cy: 54, r: 5, fill: '#8FD3E8' }) +
        el('circle', { cx: 200, cy: 108, r: 5, fill: '#FFE9A8' }) + el('circle', { cx: 168, cy: 108, r: 4, fill: '#FFE9A8' }) + el('circle', { cx: 232, cy: 108, r: 4, fill: '#FFE9A8' }) +
        star4(200, 30, 10, C, '#FFF2C4');
    }
  },
  {
    id: 'halo', name: '천사 고리', free: false,
    draw: function (C) {
      return el('ellipse', { cx: 200, cy: 34, rx: 44, ry: 13, fill: 'none', stroke: '#FFE9A0', 'stroke-width': 9 }) +
        el('ellipse', { cx: 200, cy: 34, rx: 44, ry: 13, fill: 'none', stroke: '#FFFBDF', 'stroke-width': 3 }) +
        el('ellipse', { cx: 200, cy: 34, rx: 58, ry: 22, fill: '#FFF0B8', opacity: 0.35, filter: C.blur(9) });
    }
  },
  {
    id: 'wings', name: '천사 날개', free: false, back: true,
    drawBack: function (C) {
      var w = C.g('#FFFDF6');
      return '<g class="wings">' +
        pa('M166,268 C126,240 84,244 60,272 C44,292 46,330 66,350 C86,370 112,360 130,334 C142,316 156,292 166,268 Z', w) +
        pa('M234,268 C274,240 316,244 340,272 C356,292 354,330 334,350 C314,370 288,360 270,334 C258,316 244,292 234,268 Z', w) +
        st('M166,272 C128,256 96,262 76,286 M166,288 C132,280 106,292 92,314', '#E8DCC8', 3, 'opacity="0.7"') +
        st('M234,272 C272,256 304,262 324,286 M234,288 C268,280 294,292 308,314', '#E8DCC8', 3, 'opacity="0.7"') +
        '</g>';
    }
  }
];

/* ═══════════════════════════════════════════════════════════
   소품 9종 (오른손 근처)
   ═══════════════════════════════════════════════════════════ */
var PROPS = [
  { id: 'none', name: '없음', free: true, draw: function () { return ''; } },
  {
    id: 'coffee', grip: [242, 320], name: '커피', free: true,
    draw: function (C) {
      return pa('M232,300 L284,300 L276,352 C262,358 254,358 240,352 Z', C.g('#FFF8EE')) +
        el('rect', { x: 230, y: 292, width: 56, height: 14, rx: 7, fill: C.g('#C98A5C') }) +
        el('rect', { x: 238, y: 308, width: 40, height: 22, rx: 4, fill: '#C98A5C', opacity: 0.9 }) +
        st('M256,292 C250,278 262,274 256,260', '#FFFFFF', 4, 'opacity="0.7"') +
        st('M270,292 C264,276 276,270 270,256', '#FFFFFF', 3, 'opacity="0.45"');
    }
  },
  {
    id: 'cat', name: '고양이', free: true,
    draw: function (C) {
      var s = '';
      s += el('ellipse', { cx: 258, cy: 330, rx: 30, ry: 24, fill: C.g('#F3D9B8') });
      s += el('circle', { cx: 258, cy: 306, r: 22, fill: C.g('#F7E3C6') });
      s += pa('M242,292 L240,272 L256,284 Z', C.g('#F7E3C6')) + pa('M274,292 L276,272 L260,284 Z', C.g('#F7E3C6'));
      s += el('circle', { cx: 250, cy: 304, r: 3.4, fill: '#3A2A28' }) + el('circle', { cx: 266, cy: 304, r: 3.4, fill: '#3A2A28' });
      s += pa('M255,312 L261,312 L258,316 Z', '#E98C9E');
      s += st('M244,314 L232,310 M244,318 L232,320 M272,314 L284,310 M272,318 L284,320', '#C9A98A', 1.6);
      s += st('M290,336 C304,330 306,316 296,308', C.g('#F3D9B8'), 9);
      return s;
    }
  },
  {
    id: 'mic', grip: [254, 332], name: '마이크', free: true,
    draw: function (C) {
      return el('rect', { x: 250, y: 286, width: 9, height: 66, rx: 4, fill: C.g('#8B8FA0') }) +
        el('ellipse', { cx: 254, cy: 352, rx: 22, ry: 7, fill: '#6E7285' }) +
        el('circle', { cx: 254, cy: 276, r: 17, fill: C.g('#B9BECC') }) +
        el('circle', { cx: 248, cy: 270, r: 5, fill: '#FFFFFF', opacity: 0.5 }) +
        st('M236,270 C236,252 272,252 272,270', '#6E7285', 4);
    }
  },
  {
    id: 'book', grip: [250, 322], name: '책', free: true,
    draw: function (C) {
      return pa('M222,300 C240,292 260,292 276,300 L276,342 C260,334 240,334 222,342 Z', C.g('#FFFDF6')) +
        pa('M276,300 C292,292 312,292 328,300 L328,342 C312,334 292,334 276,342 Z', C.g('#FFF7E8')) +
        st('M276,302 L276,342', '#D9C3A8', 3) +
        st('M232,312 L268,308 M232,322 L268,318', '#C9B49C', 2, 'opacity="0.7"') +
        st('M284,308 L320,312 M284,318 L320,322', '#C9B49C', 2, 'opacity="0.7"');
    }
  },
  {
    id: 'balloon', grip: [260, 310], name: '풍선', free: true,
    draw: function (C) {
      return st('M262,300 C258,270 270,250 282,236', '#C9A98A', 2.4) +
        el('ellipse', { cx: 286, cy: 208, rx: 28, ry: 33, fill: C.g('#FF9AAE') }) +
        el('ellipse', { cx: 276, cy: 194, rx: 9, ry: 12, fill: '#FFFFFF', opacity: 0.5, filter: C.blur(3) }) +
        pa('M286,240 L281,246 L291,246 Z', '#E4697C');
    }
  },
  {
    id: 'icecream', grip: [252, 334], name: '아이스크림', free: true,
    draw: function (C) {
      return pa('M240,308 L272,308 L258,352 Z', C.g('#E2B579')) +
        st('M245,318 L268,318 M248,328 L264,328 M251,338 L261,338', '#C99A5E', 2) +
        el('circle', { cx: 248, cy: 300, r: 15, fill: C.g('#FFD9E0') }) +
        el('circle', { cx: 264, cy: 298, r: 14, fill: C.g('#FFF3C9') }) +
        el('circle', { cx: 256, cy: 286, r: 13, fill: C.g('#C8E8D4') }) +
        el('circle', { cx: 250, cy: 278, r: 4, fill: '#E4697C' });
    }
  },
  {
    id: 'gift', name: '선물상자', free: true, grip: [250, 322],
    draw: function (C) {
      return el('rect', { x: 232, y: 304, width: 52, height: 44, rx: 6, fill: C.g('#F2A6AE') }) +
        el('rect', { x: 252, y: 304, width: 12, height: 44, fill: '#FBE3B2', opacity: 0.95 }) +
        el('rect', { x: 228, y: 294, width: 60, height: 14, rx: 6, fill: C.g('#EE8E9A') }) +
        pa('M252,294 C244,280 232,282 234,292 C236,300 246,298 252,294 Z', '#FBE3B2') +
        pa('M264,294 C272,280 284,282 282,292 C280,300 270,298 264,294 Z', '#FBE3B2') +
        el('circle', { cx: 258, cy: 292, r: 5, fill: '#F5CE86' });
    }
  },
  {
    id: 'bouquet', name: '꽃다발', free: true, grip: [258, 336],
    draw: function (C) {
      var s = '';
      s += st('M250,320 C256,340 260,350 262,358', '#7FAE86', 4) + st('M266,320 C268,340 268,352 268,358', '#7FAE86', 4);
      for (var i = 0; i < 5; i++) {
        var x = 240 + i * 14, y = 300 + (i % 2) * 8;
        s += el('circle', { cx: x, cy: y, r: 11, fill: ['#FFB3C6', '#FFE08A', '#C6B6F0', '#FFD9A0', '#F7A8C4'][i] });
        s += el('circle', { cx: x, cy: y, r: 4, fill: '#FFF6D8' });
      }
      s += pa('M238,320 L282,320 L274,348 L246,348 Z', '#F0DFC8');
      return s;
    }
  },
  {
    id: 'camera', grip: [240, 326], name: '카메라', free: true,
    draw: function (C) {
      return el('rect', { x: 226, y: 300, width: 68, height: 44, rx: 9, fill: C.g('#6E5D54') }) +
        el('rect', { x: 240, y: 292, width: 22, height: 12, rx: 4, fill: '#5A4A44' }) +
        el('circle', { cx: 260, cy: 322, r: 16, fill: C.g('#C9D6E0') }) +
        el('circle', { cx: 260, cy: 322, r: 9, fill: '#3B4A55' }) +
        el('circle', { cx: 255, cy: 317, r: 3.4, fill: '#FFFFFF', opacity: 0.7 }) +
        el('circle', { cx: 286, cy: 308, r: 3.4, fill: '#F5C86A' });
    }
  }
];

/* ═══════════════════════════════════════════════════════════
   카탈로그 & 렌더
   ═══════════════════════════════════════════════════════════ */
var CATALOG = {
  hair: HAIRS, eyes: EYES, mouth: MOUTHS, top: TOPS, bottom: BOTTOMS, acc: ACCS, prop: PROPS, bg: BGS
};

function byId(cat, id) {
  var list = CATALOG[cat] || [];
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return list[0];
}
function skinById(id) {
  for (var i = 0; i < SKINS.length; i++) if (SKINS[i].id === id) return SKINS[i];
  return SKINS[1];
}
function hairColor(id) {
  for (var i = 0; i < HAIRC.length; i++) if (HAIRC[i].id === id) return HAIRC[i];
  return HAIRC[1];
}
var DEFAULT_STATE = {
  skin: 'peach', hair: 'bob', hairColor: 'choco', eyes: 'round', mouth: 'smile',
  top: 'hoodie', bottom: 'jeans', acc: 'none', prop: 'none', bg: 'workshop'
};
function normState(s) {
  s = s || {};
  var out = {};
  for (var k in DEFAULT_STATE) out[k] = s[k] || DEFAULT_STATE[k];
  if (!byId('hair', out.hair)) out.hair = 'bob';
  return out;
}

/* figure(st, opts) → svg 문자열 */
function figure(st, opt) {
  opt = opt || {};
  st = normState(st);
  var C = ctx();
  var skin = skinById(st.skin).hex;
  var hcol = hairColor(st.hairColor).hex;
  var hair = byId('hair', st.hair), eyes = byId('eyes', st.eyes), mouth = byId('mouth', st.mouth),
    top = byId('top', st.top), bottom = byId('bottom', st.bottom), acc = byId('acc', st.acc),
    prop = byId('prop', st.prop), bg = byId('bg', st.bg);

  var body = [];
  body.push('<g class="scene">' + (opt.noBg ? '' : bg.draw(C)) + '</g>');
  /* 바닥 그림자 */
  body.push(el('ellipse', { cx: 200, cy: 408, rx: 84, ry: 15, fill: '#6B4B33', opacity: 0.22, filter: C.blur(7) }));
  body.push(el('ellipse', { cx: 200, cy: 406, rx: 54, ry: 9, fill: '#4E3323', opacity: 0.22, filter: C.blur(5) }));
  /* 뒤판 */
  if (acc.back && acc.drawBack) body.push(acc.drawBack(C));
  body.push('<g class="hair-back">' + hair.back(C, hcol) + '</g>');
  body.push('<g class="legs">' + legs(C, skin) + feet(C) + '</g>');
  body.push('<g class="bottom">' + bottom.draw(C, st, bottomColor(bottom.id)) + '</g>');
  if (bottom.over) body.push(bottom.over(C, st, bottomColor(bottom.id)));
  /* 몸통·팔 */
  body.push('<g class="torso">' + pa(TORSO, C.g(skin)) + '</g>');
  body.push('<g class="neck">' + pa('M187,208 L213,208 L213,246 L187,246 Z', C.g(D(skin, .05))) + '</g>');
  body.push('<g class="arms">' + (prop.id !== 'none' ? armsHold(C, skin) : arms(C, skin)) + '</g>');
  body.push('<g class="top">' + top.draw(C, st, topColor(top.id)) + '</g>');
  var slv = top.sl || 'short';
  if (slv !== 'none') body.push('<g class="top-sleeves">' + sleeves(C, topColor(top.id), slv === 'long') + '</g>');
  /* 머리 */
  var hd = G.head;
  body.push('<g class="head">' +
    el('ellipse', { cx: 119, cy: 174, rx: 14, ry: 16, fill: C.g(skin) }) +
    el('ellipse', { cx: 281, cy: 174, rx: 14, ry: 16, fill: C.g(skin) }) +
    pa('M200,78 C248,78 282,104 282,150 C282,186 270,214 244,229 C226,240 212,242 200,242 C188,242 174,240 156,229 C130,214 118,186 118,150 C118,104 152,78 200,78 Z', C.g(skin)) +
    ao(200, 224, 52, 16, C, D(skin, .3), 0.22) +
    gloss(158, 120, 24, 15, C, 0.34, -20) +
    '</g>');
  /* 얼굴 */
  body.push('<g class="face">' + faceBase(C, skin) + '<g class="eyes">' + eyes.draw(C, skin) + '</g>' +
    '<g class="blink">' +
    el('ellipse', { cx: 167, cy: 179, rx: 19.5, ry: 23, fill: C.g(skin), class: 'lid', style: 'transform-box:fill-box;transform-origin:50% 0%;transform:scaleY(0)' }) +
    el('ellipse', { cx: 233, cy: 179, rx: 19.5, ry: 23, fill: C.g(skin), class: 'lid', style: 'transform-box:fill-box;transform-origin:50% 0%;transform:scaleY(0)' }) + '</g>' +
    '<g class="mouth">' + mouth.draw(C, skin) + '</g></g>');
  /* 앞머리 */
  body.push('<g class="hair-front">' + hair.front(C, hcol) + '</g>');
  /* 액세서리 */
  if (acc.id !== 'none' && acc.draw) body.push('<g class="acc">' + acc.draw(C) + '</g>');
  /* 소품 */
  if (prop.id !== 'none') {
    body.push('<g class="prop">' + prop.draw(C) + '</g>');
    var gp = prop.grip || [250, 312];
    body.push('<g class="hand">' + el('circle', { cx: gp[0], cy: gp[1], r: 11.5, fill: C.g(skin) }) +
      el('circle', { cx: gp[0] - 3, cy: gp[1] - 4, r: 3.6, fill: '#FFFFFF', opacity: 0.4 }) + '</g>');
  }

  var vb = opt.view === 'bust' ? '58 40 284 300'
    : opt.view === 'head' ? '96 18 208 238'
    : opt.view === 'torso' ? '136 240 128 112'
    : opt.view === 'legs' ? '145 302 110 120'
    : opt.view === 'card' ? '2 6 396 448'
    : '0 0 400 480';
  return '<svg class="fig-svg" viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="' + (opt.cover ? 'xMidYMid slice' : 'xMidYMid meet') + '" aria-hidden="true">' +
    '<defs>' + C.defs.join('') + '</defs>' + body.join('') + '</svg>';
}

function topColor(id) {
  var m = {
    hoodie: '#F2A6AE', knit: '#EBD3A6', shirt: '#DCEBF7', off: '#C8B6E6', sailor: '#6E84B8',
    dress: '#EB9FB2', padding: '#B7C8D8', hanbok: '#F3B7C4', stripe: '#E9A08E'
  };
  return m[id] || '#F2A6AE';
}
function bottomColor(id) {
  var m = {
    jeans: '#7C9BC4', skirt: '#E9A3B4', shorts: '#C7B49A', training: '#A8B6C4',
    hanskirt: '#E07D8E', overall: '#9DB5C9'
  };
  return m[id] || '#7C9BC4';
}

/* 공개 API */
global.CHAR = {
  SKINS: SKINS, HAIRC: HAIRC, CATALOG: CATALOG, DEFAULT_STATE: DEFAULT_STATE,
  normState: normState, figure: figure, skinById: skinById, hairColor: hairColor, byId: byId,
  topColor: topColor, bottomColor: bottomColor
};
})(window);
