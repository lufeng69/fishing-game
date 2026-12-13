// LANTERN COVE — shared scene geometry. The cove is a side view:
// a wooden pier reaches in from the left, the fisherman stands near
// its end, and casts land in open water to the right. Farther casts
// land higher on screen (closer to the horizon), which is also
// deeper water and better fish.

export const W = 1280;
export const H = 720;
export const HORIZON = 428;          // where sea meets sky
export const PIER_Y = 512;           // deck height
export const PIER_END = 430;         // pier reaches this far right
export const ANGLER_X = 332;         // where the fisherman stands
export const ANGLER_Y = PIER_Y;      // feet on the deck

// Water surface height at a given x in the fishing area. The near
// water (left, by the pier) sits lower on screen than the far
// water up by the horizon.
export function waterY(x) {
  const t = Math.max(0, Math.min(1, (x - 460) / 760));
  return 548 - t * 92;
}

// Depth 0..1 for a landing x: drives species odds and fish size.
export function depthAt(x) {
  return Math.max(0, Math.min(1, (x - 500) / 680));
}

// The rod is drawn from the angler's hands; its tip is where the
// line begins. pose: -1 wound back (charging), 0 idle, 1 cast
// follow-through, 2 fighting (bent toward the fish).
export function rodTip(pose, bend = 0) {
  const handX = ANGLER_X + 26;
  const handY = ANGLER_Y - 92;
  const angles = { '-1': -2.25, 0: -0.72, 1: -0.28, 2: -0.55 };
  const a = angles[pose] ?? -0.72;
  const len = 196;
  return {
    handX, handY,
    x: handX + Math.cos(a) * len,
    y: handY + Math.sin(a) * len + bend,
    angle: a,
  };
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }

// Palette keyframes across the fishing day (clock in hours).
// Each stop: sky top, sky low, sea top, sea deep, sun tint, and
// how dark the scene dressing (hills, pier) should be.
export const DAY_STOPS = [
  { h: 6.0,  skyTop: '#2e3a5c', skyLow: '#f2a56b', seaTop: '#3d5a73', seaDeep: '#1c2f42', sun: '#ffb37a', shade: 0.55, stars: 0.25 },
  { h: 7.5,  skyTop: '#5f8fc4', skyLow: '#ffd9a0', seaTop: '#4d84a8', seaDeep: '#24506e', sun: '#ffd98a', shade: 0.25, stars: 0 },
  { h: 11.0, skyTop: '#3d7fc4', skyLow: '#bfe3f5', seaTop: '#2e7fa8', seaDeep: '#155a7d', sun: '#fff3c4', shade: 0.08, stars: 0 },
  { h: 15.5, skyTop: '#4a86c2', skyLow: '#cfe8dd', seaTop: '#35809e', seaDeep: '#1a5a73', sun: '#ffedb8', shade: 0.12, stars: 0 },
  { h: 18.2, skyTop: '#5c4a7d', skyLow: '#ff9a5c', seaTop: '#4a5a8a', seaDeep: '#232c52', sun: '#ff8a4d', shade: 0.4, stars: 0.08 },
  { h: 19.6, skyTop: '#2a2a52', skyLow: '#c95c6b', seaTop: '#333d6b', seaDeep: '#171e3d', sun: '#ff7a5c', shade: 0.62, stars: 0.55 },
  { h: 21.0, skyTop: '#10142e', skyLow: '#2e3a5c', seaTop: '#1c2a47', seaDeep: '#0a1226', sun: '#e8ecf5', shade: 0.8, stars: 1 },
  { h: 22.0, skyTop: '#0c1026', skyLow: '#232c47', seaTop: '#16233d', seaDeep: '#080f1f', sun: '#e8ecf5', shade: 0.85, stars: 1 },
];

function hexRgb(hex) {
  if (hex.startsWith('rgb')) return hex.match(/\d+/g).slice(0, 3).map(Number);
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
export function mixColor(a, b, t) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(lerp(v, cb[i], t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function paletteAt(hour, weather) {
  const stops = DAY_STOPS;
  let i = 0;
  while (i < stops.length - 2 && hour > stops[i + 1].h) i++;
  const a = stops[i]; const b = stops[i + 1];
  const t = clamp((hour - a.h) / Math.max(0.001, b.h - a.h), 0, 1);
  const pal = {
    skyTop: mixColor(a.skyTop, b.skyTop, t),
    skyLow: mixColor(a.skyLow, b.skyLow, t),
    seaTop: mixColor(a.seaTop, b.seaTop, t),
    seaDeep: mixColor(a.seaDeep, b.seaDeep, t),
    sun: mixColor(a.sun, b.sun, t),
    shade: lerp(a.shade, b.shade, t),
    stars: lerp(a.stars, b.stars, t),
  };
  if (weather === 'rain') {
    pal.skyTop = mixColor(pal.skyTop.startsWith('#') ? pal.skyTop : '#5a6b7d', '#46545f', 0.55);
    pal.skyLow = '#8a99a3';
    pal.seaTop = mixColor('#3d5a6b', pal.seaTop.startsWith('#') ? pal.seaTop : '#3d5a6b', 0.4);
    pal.shade = Math.min(0.9, pal.shade + 0.22);
    pal.stars = 0;
  }
  if (weather === 'fog') {
    pal.skyLow = '#c9d4d4';
    pal.shade = Math.min(0.85, pal.shade + 0.1);
    pal.stars = 0;
  }
  return pal;
}

// Sun (and later moon) position for a clock hour.
export function sunPos(hour) {
  const t = clamp((hour - 6) / 13.5, 0, 1); // 6:00 → 19:30 arc
  return {
    x: lerp(180, 1100, t),
    y: HORIZON - Math.sin(t * Math.PI) * 300 - 18,
    t,
    up: hour < 19.7,
  };
}
export function moonPos(hour) {
  const t = clamp((hour - 18.5) / 5, 0, 1);
  return { x: lerp(1020, 620, t), y: 300 - Math.sin(t * Math.PI) * 170, up: hour > 18.6 };
}
