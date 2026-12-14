import { HighwayMode, HIGHWAY_CFG } from './highway.js';

/* =========================================================================
   Extra circuits — each one has its own sky, horizon panorama, ground and
   vegetation, so they feel like different places, not recolours.
   ========================================================================= */

/* ----------------------------------------------------- 선셋 코스트 (해안) */

export const COAST_CFG = {
  id: 'coast',
  title: '선셋 코스트',
  rules: 'laps',
  laps: 2,
  parTime: 100,
  seed: 41,
  theme: 'coast',
  trackWidth: 20,
  speedScale: 1.03,
  bank: 0.085,
  shadowSize: 74,
  objectiveLabel: '랩',
  startToast: '선셋 코스트 출발!',
  clearTitle: '해안 완주!',
  dustColor: 0xd8c09a,
  rivals: ['drifter', 'police', 'formula'],
  loop: { radius: 212, a1: 0.19, a2: 0.1, p1: 1.15, p2: 3.05, hills: 4.6, seed: 41, controlPoints: 32 },
  ramps: [
    { f: 0.22, len: 10, h: 2.2, width: 12 },
    { f: 0.66, len: 9, h: 1.8, width: 11, lat: 2 },
  ],
  pads: [
    { f: 0.1, lat: -4 },
    { f: 0.34, lat: 3 },
    { f: 0.53, lat: 0 },
    { f: 0.78, lat: -3 },
    { f: 0.92, lat: 2 },
  ],
  tunnels: [],
  checkpoints: [0.25, 0.5, 0.75],
  world: {
    night: false,
    exposure: 1.05,
    sky: {
      top: '#1b3f78',
      mid: '#e59a6a',
      bottom: '#ffd9a6',
      sunColor: '#fff0c4',
      sunDir: [-0.62, 0.075, 0.95],
      sunSize: 1.9,
      clouds: 1.0,
      stars: 0,
      haze: 1.35,
    },
    fog: { color: 0xffd3a8, near: 240, far: 980 },
    sun: { color: 0xffd9a6, intensity: 3.5, pos: [-120, 34, 150], ambient: 0.85, sky: 0xc4d8ff, ground: 0x8a5f3a, flareColor: 0xffd9a0, flareSize: 320, flareOpacity: 0.9 },
    groundTex: 'tex-sand.jpg',
    groundTint: 0xe8d3ad,
    groundDisc: 0xc9a97c,
    asphalt: 'tex-asphalt.jpg',
    panorama: 'pano-coast-strip.jpg',
    panoTint: 0xfff2e2,
    panoramaRadius: 820,
    lamps: true,
    lampEvery: 72,
  },
  scenery: {
    trees: { count: 140, inner: 22, outer: 105, kinds: ['palm', 'broadleaf'], tint: 0xc9c3a6, height: 9, minScale: 0.85, maxScale: 1.45 },
    roadside: { count: 210, spread: 18, tint: 0xb8c194 },
    rocks: { count: 30, inner: 34, outer: 110, tint: 0xc9a98c, minScale: 2.2, maxScale: 7 },
  },
};

/* ------------------------------------------------------ 알파인 패스 (설산) */

export const ALPINE_CFG = {
  id: 'alpine',
  title: '알파인 패스',
  rules: 'laps',
  laps: 2,
  parTime: 112,
  seed: 57,
  theme: 'alpine',
  trackWidth: 15,
  speedScale: 0.94,
  gripScale: 0.9,
  bank: 0.09,
  shadowSize: 66,
  objectiveLabel: '랩',
  startToast: '알파인 패스 출발!',
  clearTitle: '정상 통과!',
  dustColor: 0xdfe7f2,
  rivals: ['formula', 'sport', 'drifter'],
  loop: { radius: 126, a1: 0.3, a2: 0.12, p1: 2.6, p2: 0.6, hills: 14, seed: 57, controlPoints: 32 },
  ramps: [
    { f: 0.18, len: 8, h: 1.6, width: 9 },
    { f: 0.71, len: 9, h: 2.0, width: 10 },
  ],
  pads: [
    { f: 0.12, lat: -3 },
    { f: 0.45, lat: 2 },
    { f: 0.88, lat: -2 },
  ],
  tunnels: [{ f: 0.47, len: 72, height: 12 }],
  checkpoints: [0.25, 0.5, 0.75],
  world: {
    night: false,
    exposure: 1.02,
    sky: {
      top: '#123f74',
      mid: '#a9d2ee',
      bottom: '#f2f8ff',
      sunColor: '#ffffff',
      sunDir: [0.5, 0.34, -0.8],
      sunSize: 1.0,
      clouds: 0.75,
      stars: 0,
      haze: 0.85,
    },
    fog: { color: 0xdce9f6, near: 170, far: 780 },
    sun: { color: 0xffffff, intensity: 3.0, pos: [80, 70, -110], ambient: 0.85, sky: 0xd0e4ff, ground: 0x8f9bab, flareSize: 180, flareColor: 0xffffff },
    groundTex: 'tex-snow.jpg',
    groundTint: 0xffffff,
    groundDisc: 0xdfe8f2,
    asphalt: 'tex-asphalt.jpg',
    panorama: 'pano-alpine-strip.jpg',
    panoTint: 0xf4f8ff,
    lamps: true,
    lampEvery: 64,
  },
  scenery: {
    trees: { count: 240, inner: 17, outer: 95, kinds: ['snowpine', 'snowpine', 'spruce'], tint: 0xd6e2ee, height: 9.5, minScale: 0.75, maxScale: 1.5 },
    roadside: { count: 150, spread: 12, tint: 0xe4eef8 },
    rocks: { count: 46, inner: 20, outer: 90, tint: 0xb9c2cc, tex: 'tex-rock.jpg', minScale: 1.4, maxScale: 5 },
  },
};

/* ---------------------------------------------------- 사막 캐니언 (협곡) */

export const DESERT_CFG = {
  id: 'desert',
  title: '사막 캐니언',
  rules: 'laps',
  laps: 2,
  parTime: 98,
  seed: 73,
  theme: 'desert',
  trackWidth: 19,
  speedScale: 1.02,
  bank: 0.08,
  shadowSize: 76,
  objectiveLabel: '랩',
  startToast: '캐니언 출발!',
  clearTitle: '협곡 완주!',
  dustColor: 0xd1a273,
  rivals: ['sport', 'drifter', 'formula'],
  loop: { radius: 208, a1: 0.22, a2: 0.12, p1: 0.4, p2: 2.5, hills: 7.5, seed: 73, controlPoints: 30 },
  ramps: [
    { f: 0.09, len: 11, h: 2.8, width: 12 },
    { f: 0.3, len: 9, h: 2.2, width: 10, lat: -2 },
    { f: 0.52, len: 12, h: 3.2, width: 13 },
    { f: 0.79, len: 10, h: 2.4, width: 11, lat: 2 },
  ],
  pads: [
    { f: 0.16, lat: -4 },
    { f: 0.4, lat: 3 },
    { f: 0.6, lat: 0 },
    { f: 0.9, lat: -2 },
  ],
  tunnels: [],
  checkpoints: [0.25, 0.5, 0.75],
  world: {
    night: false,
    exposure: 1.04,
    sky: {
      top: '#1f4a86',
      mid: '#e6a86a',
      bottom: '#ffdcb0',
      sunColor: '#fff2cc',
      sunDir: [0.4, 0.16, 0.92],
      sunSize: 1.5,
      clouds: 0.55,
      stars: 0,
      haze: 1.15,
    },
    fog: { color: 0xe8b98d, near: 220, far: 900 },
    sun: { color: 0xffe0b0, intensity: 3.4, pos: [100, 54, 120], ambient: 0.8, sky: 0xc8d8ff, ground: 0x8a5a34, flareSize: 260, flareColor: 0xffd090 },
    groundTex: 'tex-sand.jpg',
    groundTint: 0xffffff,
    groundDisc: 0xd0a273,
    asphalt: 'tex-asphalt.jpg',
    panorama: 'pano-desert-strip.jpg',
    panoTint: 0xfff0dc,
    lamps: true,
    lampEvery: 78,
  },
  scenery: {
    trees: { count: 130, inner: 24, outer: 115, kinds: ['cactus', 'cactus', 'broadleaf'], tint: 0xcdbd98, height: 7.5, minScale: 0.9, maxScale: 1.6 },
    roadside: { count: 190, spread: 20, tint: 0xd9c08a },
    rocks: { count: 54, inner: 22, outer: 120, tint: 0xd9a67e, tex: 'tex-rock.jpg', minScale: 2, maxScale: 8 },
  },
};

export class CoastMode extends HighwayMode {
  constructor(app) {
    super(app, COAST_CFG);
  }
}

export class AlpineMode extends HighwayMode {
  constructor(app) {
    super(app, ALPINE_CFG);
  }
}

export class DesertMode extends HighwayMode {
  constructor(app) {
    super(app, DESERT_CFG);
  }
}

export const TRACK_CLASSES = {
  highway: HighwayMode,
  coast: CoastMode,
  alpine: AlpineMode,
  desert: DesertMode,
};

export const TRACK_CFGS = {
  highway: HIGHWAY_CFG,
  coast: COAST_CFG,
  alpine: ALPINE_CFG,
  desert: DESERT_CFG,
};
