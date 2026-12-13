// LANTERN COVE — all art painted in code on canvas. Layered sky,
// hills and lighthouse, animated water with sun glitter, a wooden
// pier with lanterns, the angler and his bending rod, twelve
// hand-drawn fish, weather, and every panel (title, catch card,
// codex & shop, day summary). Everything animated runs off
// game.t and seeded scatter, so a staged screenshot frame is
// perfectly deterministic.

import { SPECIES, RARITY, TACKLE, WEATHERS, tackleTier, mulberry32 } from './species.js';
import { W, H, HORIZON, PIER_Y, PIER_END, ANGLER_X, ANGLER_Y, waterY, rodTip, clamp, lerp, paletteAt, mixColor, sunPos, moonPos } from './world.js';

const scatter = mulberry32(20261213);
const STARS = Array.from({ length: 130 }, () => ({ x: scatter() * W, y: scatter() * 360, r: 0.6 + scatter() * 1.5, p: scatter() * 6.28 }));
const CLOUDS = Array.from({ length: 9 }, (_, i) => ({ x: scatter() * (W + 300) - 150, y: 46 + scatter() * 170, s: 0.7 + scatter() * 1.15, v: 4 + scatter() * 7, dark: i % 3 === 0 }));
const SPARKLES = Array.from({ length: 150 }, () => ({ x: 430 + scatter() * 830, y: HORIZON + 8 + scatter() * 250, p: scatter() * 6.28, l: 4 + scatter() * 14 }));
const REEDS = Array.from({ length: 46 }, () => ({ x: scatter(), h: 46 + scatter() * 78, lean: (scatter() - 0.5) * 16, p: scatter() * 6.28, cat: scatter() < 0.3 }));
const RAIN = Array.from({ length: 150 }, () => ({ x: scatter() * (W + 120), y: scatter() * H, l: 13 + scatter() * 16, v: 640 + scatter() * 320 }));

export const SHOP_LAYOUT = {
  rows: [0, 1, 2].map((i) => ({ x: 742, y: 196 + i * 108, w: 452, h: 96 })),
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, { size = 16, color = '#fff', align = 'left', font = 'system-ui, sans-serif', weight = '600', alpha = 1, shadow = true } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1; }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

// --- fish -----------------------------------------------------------
// Drawn facing right, centred on (x, y), `len` nose to tail tip.
export function drawFish(ctx, sp, x, y, len, angle = 0, { alpha = 1, silhouette = false, wiggle = 0, flip = false } = {}) {
  const hgt = len / sp.body;
  const [main, light, dark] = silhouette ? ['#2e3d4d', '#2e3d4d', '#2e3d4d'] : sp.colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(1, -1);
  ctx.globalAlpha = alpha;
  const wag = Math.sin(wiggle) * len * 0.045;

  // Tail.
  ctx.fillStyle = dark;
  ctx.beginPath();
  if (sp.tail === 'fork') {
    ctx.moveTo(-len * 0.36, 0);
    ctx.quadraticCurveTo(-len * 0.52, -hgt * 0.72 + wag, -len * 0.56, -hgt * 0.78 + wag);
    ctx.quadraticCurveTo(-len * 0.46, 0, -len * 0.56, hgt * 0.78 + wag);
    ctx.quadraticCurveTo(-len * 0.52, hgt * 0.72 + wag, -len * 0.36, 0);
  } else if (sp.tail === 'long') {
    ctx.moveTo(-len * 0.34, -hgt * 0.16);
    ctx.quadraticCurveTo(-len * 0.56, -hgt * 0.72 + wag, -len * 0.6, -hgt * 0.18 + wag);
    ctx.quadraticCurveTo(-len * 0.48, hgt * 0.08, -len * 0.6, hgt * 0.52 + wag);
    ctx.quadraticCurveTo(-len * 0.53, hgt * 0.8 + wag, -len * 0.34, hgt * 0.16);
  } else if (sp.tail === 'eel') {
    ctx.moveTo(-len * 0.3, -hgt * 0.3);
    ctx.quadraticCurveTo(-len * 0.58, wag - hgt * 0.2, -len * 0.56, wag);
    ctx.quadraticCurveTo(-len * 0.58, wag + hgt * 0.2, -len * 0.3, hgt * 0.3);
  } else { // fan
    ctx.moveTo(-len * 0.34, 0);
    ctx.quadraticCurveTo(-len * 0.54, -hgt * 0.62 + wag, -len * 0.52, wag);
    ctx.quadraticCurveTo(-len * 0.54, hgt * 0.62 + wag, -len * 0.34, 0);
  }
  ctx.closePath();
  ctx.fill();

  // Body.
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.3, -hgt * 0.52, -len * 0.05, -hgt * 0.5);
    ctx.quadraticCurveTo(-len * 0.34, -hgt * 0.42, -len * 0.4, 0);
    ctx.quadraticCurveTo(-len * 0.34, hgt * 0.42, -len * 0.05, hgt * 0.5);
    ctx.quadraticCurveTo(len * 0.3, hgt * 0.52, len * 0.5, 0);
    ctx.closePath();
  };
  const grad = ctx.createLinearGradient(0, -hgt * 0.55, 0, hgt * 0.55);
  grad.addColorStop(0, dark);
  grad.addColorStop(0.42, main);
  grad.addColorStop(0.78, light);
  grad.addColorStop(1, light);
  bodyPath();
  ctx.fillStyle = grad;
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    bodyPath();
    ctx.clip();
    if (sp.pattern === 'bands') {
      ctx.fillStyle = dark;
      ctx.globalAlpha = alpha * 0.55;
      for (let i = 0; i < 4; i++) {
        const bx = len * (0.22 - i * 0.17);
        ctx.beginPath();
        ctx.ellipse(bx, 0, len * 0.045, hgt * 0.56, 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = alpha;
    } else if (sp.pattern === 'spots') {
      ctx.fillStyle = sp.id === 'lanternkoi' ? light : dark;
      ctx.globalAlpha = alpha * (sp.id === 'lanternkoi' ? 0.95 : 0.5);
      const spots = [[0.28, -0.18, 0.11], [0.05, 0.16, 0.14], [-0.16, -0.2, 0.1], [-0.3, 0.12, 0.08], [0.16, 0.28, 0.07]];
      for (const [sx, sy, sr] of spots) {
        ctx.beginPath();
        ctx.ellipse(len * sx, hgt * sy, len * sr * 0.62, hgt * sr, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (sp.id === 'lanternkoi') {
        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.ellipse(len * 0.3, -hgt * 0.22, len * 0.07, hgt * 0.17, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = alpha;
    } else if (sp.pattern === 'glow') {
      ctx.fillStyle = light;
      for (let i = 0; i < 6; i++) {
        const gx = len * (0.3 - i * 0.13);
        const glow = ctx.createRadialGradient(gx, hgt * 0.08, 0, gx, hgt * 0.08, hgt * 0.24);
        glow.addColorStop(0, 'rgba(160,240,255,0.95)');
        glow.addColorStop(1, 'rgba(160,240,255,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(gx, hgt * 0.08, hgt * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Scale sheen along the flank.
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    ctx.beginPath();
    ctx.moveTo(len * 0.42, -hgt * 0.14);
    ctx.quadraticCurveTo(0, -hgt * 0.3, -len * 0.36, -hgt * 0.1);
    ctx.stroke();
    ctx.restore();
  }

  // Dorsal + pectoral fins.
  ctx.fillStyle = dark;
  ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -hgt * 0.44);
  ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.86, -len * 0.24, -hgt * 0.4);
  ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.34, len * 0.12, -hgt * 0.44);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.18, hgt * 0.18);
  ctx.quadraticCurveTo(len * 0.02, hgt * 0.62 + wag * 0.4, -len * 0.06, hgt * 0.6 + wag * 0.4);
  ctx.quadraticCurveTo(len * 0.02, hgt * 0.3, len * 0.18, hgt * 0.18);
  ctx.fill();
  ctx.globalAlpha = alpha;

  if (!silhouette) {
    // Gill curve, mouth, eye.
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(1.2, len * 0.014);
    ctx.beginPath();
    ctx.arc(len * 0.26, 0, hgt * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(len * 0.5, hgt * 0.03);
    ctx.quadraticCurveTo(len * 0.44, hgt * 0.1, len * 0.4, hgt * 0.08);
    ctx.stroke();
    const eyeR = Math.max(1.6, hgt * 0.085);
    ctx.fillStyle = '#10141c';
    ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.14, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(len * 0.36 + eyeR * 0.35, -hgt * 0.14 - eyeR * 0.35, eyeR * 0.38, 0, Math.PI * 2); ctx.fill();
    if (sp.id === 'mooncat') {
      ctx.strokeStyle = light;
      ctx.lineWidth = Math.max(1, len * 0.01);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, hgt * 0.08 * s);
        ctx.quadraticCurveTo(len * 0.62, hgt * 0.3 * s, len * 0.68, hgt * 0.52 * s);
        ctx.stroke();
      }
    }
    if (sp.id === 'abysslantern') {
      // The lamp: a stalk from the head with a glowing bulb.
      ctx.strokeStyle = dark;
      ctx.lineWidth = Math.max(1.4, len * 0.016);
      ctx.beginPath();
      ctx.moveTo(len * 0.3, -hgt * 0.42);
      ctx.quadraticCurveTo(len * 0.52, -hgt * 0.95, len * 0.66, -hgt * 0.72);
      ctx.stroke();
      const bulb = ctx.createRadialGradient(len * 0.66, -hgt * 0.7, 0, len * 0.66, -hgt * 0.7, hgt * 0.55);
      bulb.addColorStop(0, 'rgba(190,250,255,1)');
      bulb.addColorStop(0.35, 'rgba(110,220,255,0.75)');
      bulb.addColorStop(1, 'rgba(110,220,255,0)');
      ctx.fillStyle = bulb;
      ctx.beginPath(); ctx.arc(len * 0.66, -hgt * 0.7, hgt * 0.55, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// --- scene ----------------------------------------------------------

function drawSky(ctx, game, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.72, pal.skyLow);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 30);

  if (pal.stars > 0.02) {
    for (const s of STARS) {
      const tw = 0.55 + 0.45 * Math.sin(game.t * 1.7 + s.p);
      ctx.fillStyle = `rgba(235,242,255,${(pal.stars * tw * 0.9).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  const sun = sunPos(game.clock);
  const moon = moonPos(game.clock);
  if (sun.up && game.weather !== 'rain') {
    const glow = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, 190);
    glow.addColorStop(0, 'rgba(255,205,130,0.55)');
    glow.addColorStop(1, 'rgba(255,205,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 190, sun.y - 190, 380, 380);
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 26, 0, Math.PI * 2); ctx.fill();
  }
  if (moon.up) {
    const glow = ctx.createRadialGradient(moon.x, moon.y, 0, moon.x, moon.y, 120);
    glow.addColorStop(0, 'rgba(200,215,255,0.35)');
    glow.addColorStop(1, 'rgba(200,215,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(moon.x - 120, moon.y - 120, 240, 240);
    ctx.fillStyle = '#e9edf6';
    ctx.beginPath(); ctx.arc(moon.x, moon.y, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(160,170,195,0.55)';
    for (const [cx, cy, cr] of [[-7, -4, 5], [6, 7, 4], [9, -9, 3]]) {
      ctx.beginPath(); ctx.arc(moon.x + cx, moon.y + cy, cr, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Clouds.
  const windBoost = game.weather === 'wind' ? 3.2 : 1;
  for (const c of CLOUDS) {
    const cx = ((c.x + game.t * c.v * windBoost) % (W + 340)) - 170;
    const base = game.weather === 'rain'
      ? 'rgba(70,82,94,0.88)'
      : mixColor('#ffffff', '#3a4260', pal.shade * 0.85);
    ctx.fillStyle = base;
    ctx.globalAlpha = c.dark ? 0.55 : 0.8;
    const s = c.s;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 24], [-14, -10, 20]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, c.y + oy * s, r * s * 1.5, r * s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Birds.
  if (game.clock < 19.4 && game.weather !== 'rain') {
    ctx.strokeStyle = `rgba(30,38,52,${0.75 - pal.shade * 0.4})`;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const b of game.birds) {
      const flap = Math.sin(b.phase) * 5;
      ctx.beginPath();
      ctx.moveTo(b.x - 9, b.y + flap);
      ctx.quadraticCurveTo(b.x - 3, b.y - 3, b.x, b.y);
      ctx.quadraticCurveTo(b.x + 3, b.y - 3, b.x + 9, b.y + flap);
      ctx.stroke();
    }
  }
}

function hillPath(ctx, points, baseY) {
  ctx.beginPath();
  ctx.moveTo(-20, baseY);
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.lineTo(W + 20, baseY);
  ctx.closePath();
}

function drawLand(ctx, game, pal) {
  // Far headland.
  ctx.fillStyle = mixColor(pal.skyLow, '#2c4258', 0.45 + pal.shade * 0.3);
  hillPath(ctx, [[-20, 420], [140, 352], [330, 322], [540, 366], [760, 338], [980, 372], [1150, 344], [1300, 392]], HORIZON + 6);
  ctx.fill();
  // Near hill, left, with pines.
  const near = mixColor('#2e5a44', '#0d1a26', pal.shade);
  ctx.fillStyle = near;
  ctx.beginPath();
  ctx.moveTo(-20, HORIZON + 10);
  ctx.quadraticCurveTo(60, 300, 210, 318);
  ctx.quadraticCurveTo(330, 332, 400, HORIZON + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mixColor('#1e4634', '#08131e', pal.shade);
  const pines = [[28, 348, 62], [66, 330, 78], [108, 322, 88], [150, 320, 74], [192, 326, 82], [232, 336, 64], [272, 348, 54], [88, 356, 52], [170, 352, 58]];
  for (const [x, y, h] of pines) {
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x - h * 0.24, y);
    ctx.lineTo(x + h * 0.24, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 2.5, y - 4, 5, 10);
  }

  // Lighthouse on the right rocks.
  const lx = 1152;
  const rock = mixColor('#4a4a55', '#10141f', pal.shade);
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(1064, HORIZON + 16);
  ctx.lineTo(1108, HORIZON - 26);
  ctx.lineTo(1160, HORIZON - 34);
  ctx.lineTo(1216, HORIZON - 12);
  ctx.lineTo(1252, HORIZON + 16);
  ctx.closePath();
  ctx.fill();
  const towerTop = HORIZON - 168;
  const white = mixColor('#f2ede2', '#5a6070', pal.shade);
  const red = mixColor('#c9452e', '#4a1e22', pal.shade);
  for (let i = 0; i < 4; i++) {
    const y0 = towerTop + 26 + i * 30;
    const wTop = 17 - i * 1.6;
    const wBot = 17 - (i + 1) * 1.6;
    ctx.fillStyle = i % 2 ? white : red;
    ctx.beginPath();
    ctx.moveTo(lx - wBot, y0 + 30);
    ctx.lineTo(lx - wTop, y0);
    ctx.lineTo(lx + wTop, y0);
    ctx.lineTo(lx + wBot, y0 + 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = mixColor('#2c3038', '#0c0f16', pal.shade);
  ctx.fillRect(lx - 15, towerTop + 8, 30, 20);
  ctx.beginPath();
  ctx.moveTo(lx - 19, towerTop + 10);
  ctx.lineTo(lx, towerTop - 14);
  ctx.lineTo(lx + 19, towerTop + 10);
  ctx.closePath();
  ctx.fill();
  const lampOn = pal.shade > 0.32;
  ctx.fillStyle = lampOn ? '#ffe9a8' : '#8a94a3';
  ctx.fillRect(lx - 9, towerTop + 11, 18, 14);
  if (lampOn) {
    const glow = ctx.createRadialGradient(lx, towerTop + 18, 0, lx, towerTop + 18, 90);
    glow.addColorStop(0, 'rgba(255,225,150,0.65)');
    glow.addColorStop(1, 'rgba(255,225,150,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 90, towerTop - 72, 180, 180);
    // Rotating beam sweeping the cove.
    const beamA = Math.sin(game.t * 0.35) * 0.5 + 2.85;
    ctx.save();
    ctx.translate(lx, towerTop + 18);
    ctx.rotate(beamA);
    const beam = ctx.createLinearGradient(0, 0, 520, 0);
    beam.addColorStop(0, 'rgba(255,232,170,0.17)');
    beam.addColorStop(1, 'rgba(255,232,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(520, -52);
    ctx.lineTo(520, 52);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawWater(ctx, game, pal) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, pal.seaTop);
  grad.addColorStop(0.35, mixColor(pal.seaTop, pal.seaDeep, 0.55));
  grad.addColorStop(1, pal.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun / moon glitter path.
  const sun = sunPos(game.clock);
  const moon = moonPos(game.clock);
  const glitterX = sun.up ? sun.x : moon.x;
  const glitterCol = sun.up ? '255,205,130' : '190,210,255';
  if (game.weather !== 'rain') {
    for (let i = 0; i < 46; i++) {
      const yy = HORIZON + 10 + i * 6.2;
      const spread = 26 + i * 3.4;
      const wob = Math.sin(game.t * 2.1 + i * 1.7) * spread * 0.4;
      const len = spread * (0.5 + 0.5 * Math.abs(Math.sin(game.t * 1.3 + i * 2.3)));
      ctx.strokeStyle = `rgba(${glitterCol},${(0.34 - i * 0.005).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(glitterX + wob - len / 2, yy);
      ctx.lineTo(glitterX + wob + len / 2, yy);
      ctx.stroke();
    }
  }

  // Wave strokes.
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 9; row++) {
    const yy = HORIZON + 26 + row * 30;
    ctx.strokeStyle = `rgba(235,248,255,${0.10 + row * 0.012})`;
    ctx.beginPath();
    for (let x = 400; x <= W; x += 26) {
      const y = yy + Math.sin(x * 0.02 + game.t * (1.1 + row * 0.12) + row * 2) * 2.6;
      if (x === 400) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Sparkles.
  for (const s of SPARKLES) {
    const a = Math.max(0, Math.sin(game.t * 2.4 + s.p)) * 0.5;
    if (a < 0.04) continue;
    ctx.strokeStyle = `rgba(240,250,255,${a.toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(s.x - s.l / 2, s.y);
    ctx.lineTo(s.x + s.l / 2, s.y);
    ctx.stroke();
  }

  // Ambient fish shadows under the surface.
  for (const s of game.shadows) {
    const y = waterY(s.x) + s.depth;
    if (y > H - 26) continue;
    const sp = SPECIES[1];
    drawFish(ctx, sp, s.x, y, 74 * s.scale, s.vx > 0 ? 0 : Math.PI, {
      alpha: 0.20, silhouette: true, wiggle: s.phase,
    });
  }
  // Ambient jumpers.
  for (const j of game.jumpers) {
    const y = waterY(j.x) - Math.sin(j.t * Math.PI) * 64 + 6;
    const ang = j.dir * (0.7 - j.t * 1.4);
    drawFish(ctx, j.species, j.x + j.dir * j.t * 46, y, 56, j.dir > 0 ? ang : Math.PI - ang, {
      alpha: 0.92, wiggle: game.t * 14,
    });
  }

  // Ripples.
  for (const r of game.ripples) {
    const a = r.alpha * (1 - r.r / r.maxR);
    ctx.strokeStyle = `rgba(235,248,255,${a.toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPier(ctx, game, pal) {
  const wood = mixColor('#7a5a3d', '#241a12', pal.shade);
  const woodDark = mixColor('#5d422a', '#180f08', pal.shade);
  const woodLight = mixColor('#96754e', '#32241a', pal.shade);
  // Posts into the water.
  ctx.fillStyle = woodDark;
  for (const px of [36, 150, 264, 378, 418]) {
    ctx.fillRect(px, PIER_Y, 15, 128);
    ctx.fillStyle = 'rgba(235,248,255,0.20)';
    ctx.fillRect(px - 3, PIER_Y + 44 + Math.sin(game.t * 1.6 + px) * 2, 21, 3);
    ctx.fillStyle = woodDark;
  }
  // Cross braces.
  ctx.strokeStyle = woodDark;
  ctx.lineWidth = 7;
  for (const [x0, x1] of [[44, 150], [158, 264], [272, 378]]) {
    ctx.beginPath(); ctx.moveTo(x0, PIER_Y + 96); ctx.lineTo(x1, PIER_Y + 14); ctx.stroke();
  }
  // Deck planks.
  ctx.fillStyle = wood;
  ctx.fillRect(0, PIER_Y - 12, PIER_END, 14);
  ctx.fillStyle = woodLight;
  ctx.fillRect(0, PIER_Y - 12, PIER_END, 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  for (let x = 26; x < PIER_END; x += 44) {
    ctx.beginPath(); ctx.moveTo(x, PIER_Y - 12); ctx.lineTo(x, PIER_Y + 2); ctx.stroke();
  }
  ctx.fillStyle = woodDark;
  ctx.fillRect(0, PIER_Y + 2, PIER_END, 7);

  // Crates, bucket, coiled rope.
  ctx.fillStyle = woodLight;
  ctx.fillRect(52, PIER_Y - 52, 44, 40);
  ctx.strokeStyle = woodDark;
  ctx.lineWidth = 3;
  ctx.strokeRect(52, PIER_Y - 52, 44, 40);
  ctx.beginPath(); ctx.moveTo(52, PIER_Y - 52); ctx.lineTo(96, PIER_Y - 12); ctx.stroke();
  ctx.fillStyle = wood;
  ctx.fillRect(66, PIER_Y - 84, 36, 32);
  ctx.strokeRect(66, PIER_Y - 84, 36, 32);
  // Bucket with a caught fish tail sticking out.
  ctx.fillStyle = mixColor('#8a94a3', '#2c323c', pal.shade);
  ctx.beginPath();
  ctx.moveTo(238, PIER_Y - 38); ctx.lineTo(274, PIER_Y - 38);
  ctx.lineTo(268, PIER_Y - 12); ctx.lineTo(244, PIER_Y - 12);
  ctx.closePath(); ctx.fill();
  if (game.catchesToday > 0) {
    drawFish(ctx, SPECIES[1], 256, PIER_Y - 46, 34, -1.9, { wiggle: game.t * 6 });
  }
  ctx.strokeStyle = mixColor('#c9b98f', '#4a3f2a', pal.shade);
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(150, PIER_Y - 14 - i * 3, 24 - i * 4, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Lantern posts.
  for (const px of [112, 404]) {
    ctx.fillStyle = woodDark;
    ctx.fillRect(px, PIER_Y - 128, 8, 116);
    ctx.fillRect(px - 2, PIER_Y - 134, 30, 7);
    const lx = px + 22;
    const ly = PIER_Y - 108;
    ctx.strokeStyle = woodDark;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(lx, PIER_Y - 128); ctx.lineTo(lx, ly - 12); ctx.stroke();
    const lit = pal.shade > 0.26;
    if (lit) {
      const flicker = 0.9 + Math.sin(game.t * 9 + px) * 0.08;
      const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, 86 * flicker);
      glow.addColorStop(0, 'rgba(255,196,96,0.55)');
      glow.addColorStop(1, 'rgba(255,196,96,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 90, ly - 90, 180, 180);
      // Lantern light streak on the water below.
      ctx.fillStyle = 'rgba(255,196,96,0.08)';
      ctx.beginPath();
      ctx.ellipse(lx + 16, PIER_Y + 66, 30, 52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#2c2620';
    rr(ctx, lx - 10, ly - 13, 20, 26, 4); ctx.fill();
    ctx.fillStyle = lit ? '#ffd98a' : '#9aa4ae';
    rr(ctx, lx - 6.5, ly - 9, 13, 18, 3); ctx.fill();
  }
}

function drawAngler(ctx, game, pal) {
  const x = ANGLER_X;
  const y = ANGLER_Y - 12; // feet on deck top
  const pose = game.rodPose;
  const lean = pose === -1 ? -7 : pose === 1 ? 6 : pose === 2 ? 4 + game.rodBend * 0.05 : Math.sin(game.t * 1.1) * 1.2;
  const jacket = mixColor('#d9a03d', '#6b4a1a', pal.shade * 0.8);
  const jacketDark = mixColor('#b57f26', '#4d3410', pal.shade * 0.8);
  const trousers = mixColor('#3d5a73', '#16222e', pal.shade * 0.8);
  const skin = mixColor('#e8b08a', '#8a6248', pal.shade * 0.7);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x + 4, y + 3, 34, 6, 0, 0, Math.PI * 2); ctx.fill();

  // Legs + boots.
  ctx.strokeStyle = trousers;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 2, y - 52); ctx.lineTo(x - 14, y - 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, y - 52); ctx.lineTo(x + 18, y - 8); ctx.stroke();
  ctx.fillStyle = '#2c2620';
  rr(ctx, x - 26, y - 11, 24, 10, 4); ctx.fill();
  rr(ctx, x + 8, y - 11, 26, 10, 4); ctx.fill();

  // Torso.
  ctx.save();
  ctx.translate(x, y - 50);
  ctx.rotate(lean * Math.PI / 180);
  ctx.fillStyle = jacket;
  ctx.beginPath();
  ctx.moveTo(-15, 4);
  ctx.quadraticCurveTo(-18, -34, -9, -50);
  ctx.lineTo(13, -50);
  ctx.quadraticCurveTo(20, -30, 16, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = jacketDark;
  ctx.fillRect(-15, -6, 31, 9); // belt line
  ctx.fillStyle = mixColor('#c9452e', '#5c2118', pal.shade * 0.7);
  ctx.fillRect(-8, -54, 22, 9); // scarf
  // Head + hat.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(3, -66, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = mixColor('#5d422a', '#241a12', pal.shade * 0.7);
  ctx.beginPath(); ctx.ellipse(3, -76, 22, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9, -76);
  ctx.quadraticCurveTo(3, -94, 15, -76);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9452e';
  ctx.fillRect(-9, -79, 24, 4.5);
  // Eye + smile, looking out to sea.
  ctx.fillStyle = '#26221c';
  ctx.beginPath(); ctx.arc(11, -66, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3d';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(9, -59, 4.5, 0.3, 1.7); ctx.stroke();
  ctx.restore();

  // Arms to the rod handle; the lower hand cranks the reel.
  const tip = rodTip(pose, game.rodBend);
  const shoulderX = x + 8 + lean * 0.5;
  const shoulderY = y - 92;
  ctx.strokeStyle = jacket;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.quadraticCurveTo(shoulderX + 22, shoulderY + 16, tip.handX + 6, tip.handY + 4);
  ctx.stroke();
  const cranking = game.phase === 'fight' && game.holding;
  const crankA = game.t * (cranking ? 11 : 0);
  const crankX = tip.handX - 4 + Math.cos(crankA) * (cranking ? 9 : 3);
  const crankY = tip.handY + 20 + Math.sin(crankA) * (cranking ? 9 : 3);
  ctx.strokeStyle = jacketDark;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4, shoulderY + 6);
  ctx.quadraticCurveTo(shoulderX + 12, shoulderY + 30, crankX, crankY);
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(tip.handX + 6, tip.handY + 4, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(crankX, crankY, 5.5, 0, Math.PI * 2); ctx.fill();
  // Reel.
  ctx.fillStyle = '#3a3f47';
  ctx.beginPath(); ctx.arc(tip.handX - 2, tip.handY + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9d2da';
  ctx.beginPath(); ctx.arc(tip.handX - 2, tip.handY + 13, 4.5, 0, Math.PI * 2); ctx.fill();

  // The rod itself, bending under load.
  const bend = game.phase === 'fight' ? game.rodBend : pose === -1 ? -14 : 0;
  const midX = (tip.handX + tip.x) / 2;
  const midY = (tip.handY + tip.y) / 2 + bend * 0.32;
  const endX = tip.x;
  const endY = tip.y + bend * 0.55;
  ctx.strokeStyle = mixColor('#4a3220', '#1a120a', pal.shade * 0.6);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(tip.handX - 16, tip.handY + 12);
  ctx.lineTo(tip.handX, tip.handY);
  ctx.stroke();
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(tip.handX, tip.handY);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();
  // Guides.
  ctx.fillStyle = '#d8dee4';
  for (const t of [0.34, 0.58, 0.8, 1]) {
    const gx = (1 - t) * (1 - t) * tip.handX + 2 * (1 - t) * t * midX + t * t * endX;
    const gy = (1 - t) * (1 - t) * tip.handY + 2 * (1 - t) * t * midY + t * t * endY;
    ctx.beginPath(); ctx.arc(gx, gy + 3, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  if (game.tackle.rod >= 3) {
    const glow = ctx.createRadialGradient(endX, endY, 0, endX, endY, 26);
    glow.addColorStop(0, 'rgba(255,214,110,0.85)');
    glow.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(endX - 26, endY - 26, 52, 52);
  }
  return { x: endX, y: endY };
}

function drawLineAndBobber(ctx, game, tip) {
  const phase = game.phase;
  ctx.strokeStyle = 'rgba(240,248,255,0.85)';
  ctx.lineWidth = 1.7;
  if (phase === 'idle' || phase === 'charging' || phase === 'catchcard') {
    // Bobber dangling from the tip, swaying.
    const sway = Math.sin(game.t * 1.8) * 7;
    const bx = tip.x + sway;
    const by = tip.y + 64;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + sway * 0.4, tip.y + 34, bx, by);
    ctx.stroke();
    drawBobber(ctx, bx, by, 0);
    return;
  }
  if (phase === 'fight' && game.fight) {
    const f = game.fight;
    const sp = f.species;
    const len = 96 + clamp((f.kg - sp.kg[0]) / (sp.kg[1] - sp.kg[0]), 0, 1) * 78 + sp.rarity * 9;
    const leaping = f.mood === 'leap' && f.y < waterY(f.x) - 12;
    const ang = leaping
      ? (f.dir > 0 ? -0.85 + clamp(f.leapT, 0, 1) * 1.7 : Math.PI - (-0.85 + clamp(f.leapT, 0, 1) * 1.7))
      : (f.dir > 0 ? 0 : Math.PI);
    const mouthX = f.x + Math.cos(ang) * len * 0.48;
    const mouthY = f.y + Math.sin(ang) * len * 0.48;
    const sag = lerp(46, 2, clamp(f.tension, 0, 1));
    ctx.strokeStyle = f.tension > 0.92 ? 'rgba(255,120,110,0.95)' : 'rgba(240,248,255,0.92)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + mouthX) / 2, Math.max(tip.y, mouthY) + sag, mouthX, mouthY);
    ctx.stroke();
    return;
  }
  const b = game.bobber;
  if (!b) return;
  const sag = phase === 'casting' ? 30 : 52;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag, b.x, b.y - 6);
  ctx.stroke();
  if (phase === 'waiting' && game.wait) {
    // The approaching shadow, circling the bobber.
    const w = game.wait;
    const sy = waterY(w.shadowX) + w.shadowDepth;
    const facing = w.shadowX < b.x ? 0 : Math.PI;
    drawFish(ctx, w.species, w.shadowX, sy, 88, facing, {
      alpha: 0.34, silhouette: true, wiggle: game.t * 7,
    });
  }
  const bobY = b.landed ? b.y + Math.sin(game.t * 2.6 + b.x) * 2.2 + (b.dip || 0) * 9 : b.y;
  drawBobber(ctx, b.x, bobY, b.dip || 0);
  if (phase === 'bite') {
    const pulse = 1 + Math.sin(game.t * 16) * 0.16;
    ctx.save();
    ctx.translate(b.x, bobY - 58);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd23d';
    ctx.strokeStyle = '#7a4a00';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, '!', 0, 1, { size: 30, color: '#5c3600', align: 'center', weight: '900', shadow: false });
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,210,61,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 4, 30 + Math.sin(game.t * 10) * 6, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(x * 0.1) * 0.12 + dip * 0.5);
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d94f30';
  ctx.beginPath(); ctx.arc(0, 0, 9.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-1.6, -19, 3.2, 12);
  ctx.fillStyle = '#ffd23d';
  ctx.beginPath(); ctx.arc(0, -20, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFightFish(ctx, game) {
  const f = game.fight;
  if (!f) return;
  const sp = f.species;
  const len = 96 + clamp((f.kg - sp.kg[0]) / (sp.kg[1] - sp.kg[0]), 0, 1) * 78 + sp.rarity * 9;
  const surface = waterY(f.x);
  const leaping = f.mood === 'leap' && f.y < surface - 12;
  if (!leaping) {
    // Shadow + back breaking the surface with a wake.
    drawFish(ctx, sp, f.x, f.y + 12, len, f.dir > 0 ? 0 : Math.PI, {
      alpha: 0.4, silhouette: true, wiggle: f.struggle * 2,
    });
    ctx.strokeStyle = 'rgba(235,248,255,0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(f.x, surface + 3, len * 0.42, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    const finY = surface - 4 + Math.sin(f.struggle * 2) * 3;
    drawFish(ctx, sp, f.x, Math.min(f.y, surface + 8), len, (f.dir > 0 ? 0 : Math.PI) + Math.sin(f.struggle) * 0.08, {
      alpha: 0.96, wiggle: f.struggle * 2.4,
    });
    void finY;
  } else {
    const ang = -0.85 + clamp(f.leapT, 0, 1) * 1.7;
    drawFish(ctx, sp, f.x, f.y, len, f.dir > 0 ? ang : Math.PI - ang, {
      alpha: 1, wiggle: f.struggle * 3,
    });
  }
}

function drawReeds(ctx, game, pal) {
  const col = mixColor('#2e5a44', '#0a1611', pal.shade);
  const windBend = game.weather === 'wind' ? 14 : 0;
  for (const side of [0, 1]) {
    for (const r of REEDS) {
      const baseX = side === 0 ? r.x * 120 - 14 : W - r.x * 150 + 14;
      const sway = Math.sin(game.t * 1.4 + r.p) * 5 + windBend;
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseX, H + 4);
      ctx.quadraticCurveTo(baseX + r.lean * 0.4, H - r.h * 0.6, baseX + r.lean + sway, H - r.h);
      ctx.stroke();
      if (r.cat) {
        ctx.fillStyle = mixColor('#6b4a2a', '#241708', pal.shade);
        rr(ctx, baseX + r.lean + sway - 3.5, H - r.h - 20, 7, 24, 3.5);
        ctx.fill();
      }
    }
  }
  // Lily pads near the pier.
  ctx.fillStyle = mixColor('#2e7a52', '#0f2a1e', pal.shade);
  for (const [x, y, r] of [[452, 618, 26], [502, 646, 20], [1188, 640, 24], [1130, 664, 17]]) {
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(game.t + x) * 2, y, r, r * 0.36, 0, 0.4, Math.PI * 2 - 0.4);
    ctx.fill();
  }
  ctx.fillStyle = '#f2a8c4';
  ctx.beginPath(); ctx.arc(458, 610, 6, 0, Math.PI * 2); ctx.fill();
}

function drawWeather(ctx, game, pal) {
  if (game.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200,220,240,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const d of RAIN) {
      const y = (d.y + game.t * d.v) % (H + 30);
      const x = d.x - y * 0.14;
      ctx.moveTo(x, y);
      ctx.lineTo(x - d.l * 0.16, y + d.l);
    }
    ctx.stroke();
    // Rain rings on the water.
    ctx.strokeStyle = 'rgba(220,238,250,0.35)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 26; i++) {
      const seed = i * 137.5;
      const x = 440 + ((seed * 7.3) % 820);
      const y = HORIZON + 20 + ((seed * 3.1) % 240);
      const r = 3 + ((game.t * 22 + seed) % 13);
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (game.weather === 'fog') {
    for (let i = 0; i < 5; i++) {
      const y = 330 + i * 62;
      const x = ((game.t * (9 + i * 4) + i * 340) % (W + 560)) - 280;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, 300);
      grad.addColorStop(0, 'rgba(215,226,228,0.34)');
      grad.addColorStop(1, 'rgba(215,226,228,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - 300, y - 90, 600, 180);
    }
    ctx.fillStyle = 'rgba(205,218,220,0.20)';
    ctx.fillRect(0, HORIZON - 70, W, 120);
  }
  if (game.weather === 'wind') {
    ctx.strokeStyle = 'rgba(240,248,255,0.4)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const y = 120 + i * 52 + Math.sin(game.t * 2 + i) * 8;
      const x = ((game.t * 330 + i * 260) % (W + 320)) - 160;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 60, y - 9, x + 128, y);
      ctx.stroke();
    }
  }
  void pal;
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    const a = 1 - p.life / p.maxLife;
    ctx.fillStyle = `${p.color}${(a * 0.95).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.6 + a * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- HUD ------------------------------------------------------------

function clockLabel(clock) {
  const h = Math.floor(clock);
  const m = Math.floor((clock - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function drawWeatherIcon(ctx, weather, x, y, night = false) {
  ctx.save();
  ctx.translate(x, y);
  if (weather === 'clear' && night) {
    ctx.fillStyle = '#e9edf6';
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(10,18,28,0.92)';
    ctx.beginPath(); ctx.arc(6, -4, 9.5, 0, Math.PI * 2); ctx.fill();
  } else if (weather === 'clear') {
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd23d';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
      ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
      ctx.stroke();
    }
  } else if (weather === 'rain') {
    ctx.fillStyle = '#aebac4';
    ctx.beginPath(); ctx.ellipse(0, -4, 15, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7fc4e8';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (const ox of [-9, 0, 9]) {
      ctx.beginPath(); ctx.moveTo(ox, 6); ctx.lineTo(ox - 3, 15); ctx.stroke();
    }
  } else if (weather === 'fog') {
    ctx.strokeStyle = '#d5dee2';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    for (const [oy, len] of [[-8, 26], [0, 34], [8, 24]]) {
      ctx.beginPath(); ctx.moveTo(-len / 2, oy); ctx.lineTo(len / 2, oy); ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#cfe8f5';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const [oy, len] of [[-8, 30], [1, 38], [10, 24]]) {
      ctx.beginPath();
      ctx.moveTo(-len / 2, oy);
      ctx.quadraticCurveTo(0, oy - 6, len / 2, oy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHud(ctx, game) {
  ctx.fillStyle = 'rgba(10,18,28,0.62)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = 'rgba(255,214,110,0.75)';
  ctx.fillRect(0, 56, W, 2);

  text(ctx, 'LANTERN COVE', 22, 20, { size: 17, color: '#ffd98a', font: 'Georgia, serif', weight: '700' });
  text(ctx, `Day ${game.day}`, 22, 42, { size: 13, color: '#bcd2e0', weight: '600' });

  // Catch counter — the number the whole day is about.
  drawFish(ctx, SPECIES[1], 212, 28, 52, 0, { wiggle: game.t * 5 });
  text(ctx, `× ${game.catchesToday}`, 248, 28, { size: 26, color: '#ffffff', weight: '800' });
  text(ctx, 'caught today', 248, 47, { size: 11, color: '#9fb8c8', weight: '600' });

  // Coins.
  ctx.fillStyle = '#ffc94d';
  ctx.beginPath(); ctx.arc(392, 28, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b57f1e';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(392, 28, 9.5, 0, Math.PI * 2); ctx.stroke();
  text(ctx, '¢', 392, 29, { size: 15, color: '#7a5410', align: 'center', weight: '900', shadow: false });
  text(ctx, `${game.coins}`, 414, 28, { size: 26, color: '#ffe9a8', weight: '800' });
  text(ctx, 'coins', 414, 47, { size: 11, color: '#9fb8c8', weight: '600' });

  // Clock with a little day arc.
  const arcCx = 640;
  text(ctx, clockLabel(game.clock), arcCx, 22, { size: 25, color: '#ffffff', align: 'center', weight: '800' });
  const dayT = clamp((game.clock - 6) / 16, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, arcCx - 74, 40, 148, 7, 3.5); ctx.fill();
  const dayGrad = ctx.createLinearGradient(arcCx - 74, 0, arcCx + 74, 0);
  dayGrad.addColorStop(0, '#ffb37a');
  dayGrad.addColorStop(0.5, '#ffd23d');
  dayGrad.addColorStop(1, '#8a7fd0');
  ctx.fillStyle = dayGrad;
  if (dayT > 0.01) { rr(ctx, arcCx - 74, 40, 148 * dayT, 7, 3.5); ctx.fill(); }
  ctx.fillStyle = game.clock > 19.4 ? '#e9edf6' : '#ffd23d';
  ctx.beginPath();
  ctx.arc(arcCx - 74 + 148 * dayT, 43.5, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'closes 22:00', arcCx + 86, 43.5, { size: 11, color: '#9fb8c8', weight: '600' });

  // Weather + tackle.
  drawWeatherIcon(ctx, game.weather, 838, 28, game.clock > 19.4);
  text(ctx, WEATHERS[game.weather].label, 866, 28, { size: 19, color: '#ffffff', weight: '700' });
  const rod = tackleTier(game, 'rod');
  const bait = tackleTier(game, 'bait');
  text(ctx, `${rod.name}  ·  ${bait.name}`, 1256, 21, { size: 15.5, color: '#ffe9a8', align: 'right', weight: '700' });
  const codexCount = Object.keys(game.codex).length;
  text(ctx, `codex ${codexCount}/12 species`, 1256, 42, { size: 12.5, color: '#9fb8c8', align: 'right', weight: '600' });

  // Message toast.
  if (game.message && game.t < game.message.until) {
    ctx.font = '700 17px system-ui, sans-serif';
    const w = ctx.measureText(game.message.text).width + 44;
    ctx.fillStyle = 'rgba(10,18,28,0.78)';
    rr(ctx, W / 2 - w / 2, 68, w, 38, 19);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,110,0.7)';
    ctx.lineWidth = 1.6;
    rr(ctx, W / 2 - w / 2, 68, w, 38, 19);
    ctx.stroke();
    text(ctx, game.message.text, W / 2, 88, { size: 17, color: '#fff3d6', align: 'center', weight: '700' });
  }
}

function hintFor(game) {
  if (game.screen === 'title') return 'ENTER or click — start the day';
  if (game.screen === 'shop') return '↑↓ choose tackle · ENTER buy · L / ESC back to the pier';
  if (game.screen === 'dayend') return 'ENTER — start the next day';
  switch (game.phase) {
    case 'idle': return 'Hold SPACE / mouse to charge the cast · ↑↓ aim · L log & shop';
    case 'charging': return 'Release to cast — farther is deeper, deeper is rarer';
    case 'casting': return '…';
    case 'waiting': return 'Watch the shadow. Do not strike at nibbles…';
    case 'bite': return 'NOW! SPACE / click to strike!';
    case 'fight': return 'Hold to reel · ease off when it runs · keep tension in the green';
    case 'catchcard': return 'SPACE — back to the pier';
    default: return '';
  }
}

function drawHintBar(ctx, game) {
  ctx.fillStyle = 'rgba(10,18,28,0.58)';
  ctx.fillRect(0, H - 36, W, 36);
  text(ctx, hintFor(game), 22, H - 18, { size: 15.5, color: '#e8f2f8', weight: '650' });
  text(ctx, 'H help · P pause · M mute · R restart', W - 22, H - 18, {
    size: 13, color: '#9fb8c8', align: 'right', weight: '600',
  });
}

function drawPowerMeter(ctx, game) {
  if (game.phase !== 'charging') return;
  const x = 416;
  const y0 = 268;
  const h = 220;
  ctx.fillStyle = 'rgba(10,18,28,0.66)';
  rr(ctx, x - 10, y0 - 34, 46, h + 62, 12);
  ctx.fill();
  text(ctx, 'POWER', x + 13, y0 - 18, { size: 11.5, color: '#ffd98a', align: 'center', weight: '800' });
  const grad = ctx.createLinearGradient(0, y0 + h, 0, y0);
  grad.addColorStop(0, '#5fb6e8');
  grad.addColorStop(0.55, '#7fd08a');
  grad.addColorStop(0.85, '#ffd23d');
  grad.addColorStop(1, '#ff7a5c');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, x, y0, 26, h, 8); ctx.fill();
  ctx.save();
  rr(ctx, x, y0, 26, h, 8);
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(x, y0 + h * (1 - game.power), 26, h * game.power);
  ctx.restore();
  // Predicted landing ring.
  const rod = tackleTier(game, 'rod');
  let targetX = 515 + game.power * 600 * rod.power * (1 + game.aim * 0.06);
  if (game.weather === 'wind') targetX += 26;
  targetX = clamp(targetX, 500, 1215);
  const ty = waterY(targetX);
  ctx.strokeStyle = 'rgba(255,210,61,0.9)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.ellipse(targetX, ty + 4, 30, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const depthLabel = game.power < 0.33 ? 'shallows' : game.power < 0.7 ? 'open water' : 'deep channel';
  text(ctx, depthLabel, targetX, ty - 24, { size: 14, color: '#ffd98a', align: 'center', weight: '750' });
}

function drawFightHud(ctx, game) {
  if (game.phase !== 'fight' || !game.fight) return;
  const f = game.fight;
  const x = 440;
  const w = 400;
  const y = 596;
  ctx.fillStyle = 'rgba(10,18,28,0.68)';
  rr(ctx, x - 18, y - 52, w + 36, 96, 14);
  ctx.fill();
  // Distance meter.
  text(ctx, 'DISTANCE', x, y - 36, { size: 11.5, color: '#9fb8c8', weight: '800' });
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, x + 92, y - 42, w - 92, 12, 6); ctx.fill();
  ctx.fillStyle = '#5fb6e8';
  rr(ctx, x + 92, y - 42, (w - 92) * f.progress, 12, 6); ctx.fill();
  drawFish(ctx, f.species, x + 92 + (w - 92) * f.progress, y - 36, 34, Math.PI, { wiggle: game.t * 9 });
  text(ctx, 'pier', x + w, y - 36, { size: 11, color: '#9fb8c8', align: 'right', weight: '700' });
  // Tension bar with the green zone.
  text(ctx, 'TENSION', x, y - 8, { size: 11.5, color: '#9fb8c8', weight: '800' });
  const bx = x + 92;
  const bw = w - 92;
  const zones = [[0, 0.32, '#5a6b7d'], [0.32, 0.8, '#43b581'], [0.8, 0.92, '#e8a33d'], [0.92, 1, '#d94f30']];
  for (const [a, b, col] of zones) {
    ctx.fillStyle = col;
    ctx.fillRect(bx + bw * a, y - 15, bw * (b - a), 15);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(bx, y - 15, bw, 15);
  const needleX = bx + bw * clamp(f.tension, 0, 1);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(needleX, y + 4);
  ctx.lineTo(needleX - 7, y + 15);
  ctx.lineTo(needleX + 7, y + 15);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(needleX - 1.6, y - 17, 3.2, 21);
  const moodText = f.mood === 'run' ? "It's running — ease off!"
    : f.mood === 'dive' ? 'It dives deep — steady…'
    : f.mood === 'leap' ? 'It leaps! Keep the line tight!'
    : game.holding ? 'Reeling… stay in the green' : 'It rests — reel now!';
  text(ctx, moodText, x + w / 2, y + 30, {
    size: 16.5, align: 'center', weight: '750',
    color: f.tension > 0.92 ? '#ff9a8a' : '#fff3d6',
  });
  if (f.tension > 0.92) {
    text(ctx, 'LINE ABOUT TO SNAP!', x + w / 2, y - 66, {
      size: 19, align: 'center', weight: '900', color: '#ff6b57',
    });
  }
}

// --- panels ---------------------------------------------------------

function panel(ctx, x, y, w, h, alpha = 0.92) {
  ctx.fillStyle = `rgba(12,22,34,${alpha})`;
  rr(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,110,0.65)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 20);
  ctx.stroke();
}

function stars(ctx, n, x, y, size = 17, align = 'center') {
  const total = 5;
  const w = total * (size + 3);
  let sx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = i < n ? '#ffc94d' : 'rgba(255,255,255,0.22)';
    ctx.save();
    ctx.translate(sx + size / 2, y);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5;
      const r = k % 2 ? size * 0.42 : size * 0.62;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    sx += size + 3;
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(8,14,24,0.34)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'LANTERN COVE', W / 2, 148, {
    size: 84, align: 'center', color: '#fff3d6', font: 'Georgia, serif', weight: '700',
  });
  text(ctx, 'a day of fishing from the old pier', W / 2, 200, {
    size: 24, align: 'center', color: '#ffd98a', font: 'Georgia, serif', weight: '400',
  });
  panel(ctx, W / 2 - 374, 238, 748, 252, 0.88);
  const lines = [
    ['Hold SPACE / mouse', 'charge the cast — farther is deeper and rarer'],
    ['Watch the bobber', 'nibbles lie; strike the instant the ! appears'],
    ['Work the tension', 'hold to reel, ease off when it runs'],
    ['Sell & upgrade', 'every catch pays coins; better tackle, rarer fish'],
    ['Mind the day', 'dawn to 22:00 — legends keep their hours'],
  ];
  lines.forEach(([a, b], i) => {
    const y = 282 + i * 40;
    text(ctx, a, W / 2 - 336, y, { size: 17.5, color: '#ffd98a', weight: '800' });
    text(ctx, b, W / 2 - 112, y, { size: 16.5, color: '#e8f2f8', weight: '600' });
  });
  const pulse = 0.72 + Math.sin(game.t * 3.2) * 0.28;
  text(ctx, 'Press ENTER or click to cast off', W / 2, 548, {
    size: 26, align: 'center', color: '#ffffff', weight: '800', alpha: pulse,
  });
  text(ctx, '12 species · 5 rarity tiers · one very patient lantern', W / 2, 588, {
    size: 15, align: 'center', color: '#bcd2e0', weight: '600',
  });
}

function drawCatchCard(ctx, game) {
  const c = game.lastCatch;
  if (!c) return;
  const sp = c.species;
  ctx.fillStyle = 'rgba(8,14,24,0.42)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 320;
  const y = 118;
  panel(ctx, x, y, 640, 452);
  text(ctx, c.isNew ? 'NEW SPECIES!' : 'CAUGHT!', W / 2, y + 40, {
    size: 21, align: 'center', color: c.isNew ? '#7fe8ff' : '#ffd98a', weight: '900',
  });
  // Halo behind the fish.
  const halo = ctx.createRadialGradient(W / 2, y + 158, 10, W / 2, y + 158, 210);
  halo.addColorStop(0, 'rgba(255,214,110,0.34)');
  halo.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(W / 2 - 220, y + 30, 440, 260);
  const bob = Math.sin(game.t * 2.4) * 6;
  drawFish(ctx, sp, W / 2, y + 150 + bob, 356, Math.sin(game.t * 1.7) * 0.05, { wiggle: game.t * 6 });
  text(ctx, sp.name, W / 2, y + 262, {
    size: 40, align: 'center', color: '#ffffff', font: 'Georgia, serif', weight: '700',
  });
  stars(ctx, RARITY[sp.rarity].stars, W / 2 - 42, y + 300, 19);
  text(ctx, RARITY[sp.rarity].name, W / 2 + 28, y + 300, {
    size: 18, color: RARITY[sp.rarity].color, weight: '800',
  });
  text(ctx, `${c.kg.toFixed(2)} kg`, W / 2 - 118, y + 342, {
    size: 26, align: 'center', color: '#e8f2f8', weight: '800',
  });
  ctx.fillStyle = '#ffc94d';
  ctx.beginPath(); ctx.arc(W / 2 + 44, y + 342, 13, 0, Math.PI * 2); ctx.fill();
  text(ctx, `+${c.value} coins`, W / 2 + 66, y + 342, { size: 26, color: '#ffe9a8', weight: '800' });
  if (c.isBest) {
    text(ctx, 'personal best!', W / 2, y + 374, { size: 16, align: 'center', color: '#7fd08a', weight: '800' });
  }
  text(ctx, sp.blurb, W / 2, y + 402, {
    size: 15.5, align: 'center', color: '#bcd2e0', weight: '550',
  });
  // Recent log strip.
  const recent = game.log.slice(0, 4);
  text(ctx, 'log:', x + 34, y + 432, { size: 13.5, color: '#9fb8c8', weight: '700' });
  recent.forEach((e, i) => {
    text(ctx, `${e.name} ${e.kg.toFixed(1)}kg`, x + 78 + i * 142, y + 432, {
      size: 13.5, color: i === 0 ? '#ffe9a8' : '#c8d8e4', weight: '650',
    });
  });
}

function drawShop(ctx, game) {
  ctx.fillStyle = 'rgba(8,14,24,0.52)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 52, 72, 1176, 556, 0.94);
  text(ctx, 'Cove Log & Tackle Shop', 84, 108, {
    size: 30, color: '#fff3d6', font: 'Georgia, serif', weight: '700',
  });
  text(ctx, `Day ${game.day} · ${game.catchesToday} caught · ${game.earningsToday} coins earned today`, 84, 140, {
    size: 16, color: '#bcd2e0', weight: '650',
  });
  ctx.fillStyle = '#ffc94d';
  ctx.beginPath(); ctx.arc(1032, 110, 14, 0, Math.PI * 2); ctx.fill();
  text(ctx, `${game.coins} coins`, 1056, 110, { size: 24, color: '#ffe9a8', weight: '800' });

  // Codex grid, left.
  text(ctx, 'SPECIES CODEX', 84, 176, { size: 14, color: '#ffd98a', weight: '900' });
  SPECIES.forEach((sp, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = 84 + col * 212;
    const cy = 192 + row * 106;
    const rec = game.codex[sp.id];
    ctx.fillStyle = rec ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.035)';
    rr(ctx, cx, cy, 200, 96, 12);
    ctx.fill();
    ctx.strokeStyle = rec ? RARITY[sp.rarity].color : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.6;
    rr(ctx, cx, cy, 200, 96, 12);
    ctx.stroke();
    drawFish(ctx, sp, cx + 100, cy + 30, clamp(46 * sp.body, 82, 124), 0, {
      silhouette: !rec, alpha: rec ? 1 : 0.55, wiggle: game.t * 4 + i,
    });
    if (rec) {
      text(ctx, sp.name, cx + 12, cy + 68, { size: 14.5, color: '#ffffff', weight: '750' });
      text(ctx, `×${rec.count} · best ${rec.best.toFixed(2)}kg`, cx + 12, cy + 86, {
        size: 12.5, color: '#9fb8c8', weight: '650',
      });
      stars(ctx, RARITY[sp.rarity].stars, cx + 188, cy + 68, 10, 'right');
    } else {
      text(ctx, '???', cx + 12, cy + 68, { size: 14.5, color: '#7d93a5', weight: '750' });
      text(ctx, `${RARITY[sp.rarity].name} · undiscovered`, cx + 12, cy + 86, {
        size: 12.5, color: '#64798a', weight: '650',
      });
    }
  });

  // Tackle rows, right.
  text(ctx, 'TACKLE', 742, 176, { size: 14, color: '#ffd98a', weight: '900' });
  TACKLE.forEach((track, i) => {
    const r = SHOP_LAYOUT.rows[i];
    const tier = game.tackle[track.id];
    const current = track.tiers[tier];
    const next = track.tiers[tier + 1];
    const selected = game.shopIndex === i;
    ctx.fillStyle = selected ? 'rgba(255,214,110,0.16)' : 'rgba(255,255,255,0.06)';
    rr(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23d' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = selected ? 2.6 : 1.6;
    rr(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.stroke();
    text(ctx, track.label.toUpperCase(), r.x + 20, r.y + 24, { size: 13, color: '#9fb8c8', weight: '900' });
    // Tier pips.
    for (let p = 0; p < 4; p++) {
      ctx.fillStyle = p <= tier ? '#ffc94d' : 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.arc(r.x + 96 + p * 20, r.y + 24, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, current.name, r.x + 20, r.y + 52, { size: 20, color: '#ffffff', weight: '800' });
    if (next) {
      text(ctx, `→ ${next.name}: ${next.blurb}`, r.x + 20, r.y + 78, {
        size: 14.5, color: '#bcd2e0', weight: '600',
      });
      const afford = game.coins >= next.price;
      ctx.fillStyle = afford ? '#ffc94d' : 'rgba(255,255,255,0.25)';
      rr(ctx, r.x + r.w - 118, r.y + 30, 98, 40, 10);
      ctx.fill();
      text(ctx, `${next.price} ¢`, r.x + r.w - 69, r.y + 51, {
        size: 19, align: 'center', color: afford ? '#5c3d00' : '#d5dee2', weight: '900', shadow: false,
      });
    } else {
      text(ctx, 'Finest in the cove. Nothing better to buy.', r.x + 20, r.y + 78, {
        size: 14.5, color: '#7fd08a', weight: '650',
      });
    }
  });

  // Today's log, bottom right.
  const ly = 540;
  text(ctx, "TODAY'S LOG", 742, ly, { size: 14, color: '#ffd98a', weight: '900' });
  if (!game.log.length) {
    text(ctx, 'Nothing yet — the first cast is waiting.', 742, ly + 28, {
      size: 15, color: '#9fb8c8', weight: '600',
    });
  } else {
    game.log.slice(0, 3).forEach((e, i) => {
      text(ctx, `${clockLabel(e.clock)}  ${e.name}  ${e.kg.toFixed(2)}kg  +${e.value}¢`, 742, ly + 28 + i * 24, {
        size: 15, color: '#e8f2f8', weight: '650',
      });
    });
  }
}

function drawDayEnd(ctx, game) {
  ctx.fillStyle = 'rgba(8,14,24,0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 330, 108, 660, 470);
  text(ctx, `Day ${game.day} at Lantern Cove`, W / 2, 158, {
    size: 36, align: 'center', color: '#fff3d6', font: 'Georgia, serif', weight: '700',
  });
  text(ctx, 'The lanterns are lit and the cove is closed.', W / 2, 194, {
    size: 16.5, align: 'center', color: '#bcd2e0', weight: '600',
  });
  const codexCount = Object.keys(game.codex).length;
  const rows = [
    ['Fish caught today', `${game.catchesToday}`],
    ['Coins earned today', `${game.earningsToday} ¢`],
    ['Coins in pocket', `${game.coins} ¢`],
    ['Best fish ever', game.stats.bestName ? `${game.stats.bestName} · ${game.stats.bestKg.toFixed(2)} kg` : '—'],
    ['Species discovered', `${codexCount} / 12`],
    ['Escaped / snapped', `${game.stats.escaped} / ${game.stats.snapped}`],
  ];
  rows.forEach(([a, b], i) => {
    const y = 246 + i * 44;
    text(ctx, a, W / 2 - 250, y, { size: 18, color: '#bcd2e0', weight: '650' });
    text(ctx, b, W / 2 + 250, y, { size: 20, align: 'right', color: '#ffffff', weight: '800' });
    if (i < rows.length - 1) {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(W / 2 - 250, y + 22); ctx.lineTo(W / 2 + 250, y + 22); ctx.stroke();
    }
  });
  const pulse = 0.72 + Math.sin(game.t * 3.2) * 0.28;
  text(ctx, `ENTER — begin day ${game.day + 1}`, W / 2, 540, {
    size: 23, align: 'center', color: '#ffd98a', weight: '800', alpha: pulse,
  });
}

function drawHelp(ctx, game) {
  ctx.fillStyle = 'rgba(8,14,24,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 350, 92, 700, 500);
  text(ctx, 'How to fish Lantern Cove', W / 2, 140, {
    size: 32, align: 'center', color: '#fff3d6', font: 'Georgia, serif', weight: '700',
  });
  const lines = [
    ['Cast', 'Hold SPACE or mouse to charge, release to throw. ↑↓ aim.'],
    ['Depth', 'Long casts reach the deep channel: rarer, stronger fish.'],
    ['Bite', 'Shadows circle, nibbles tease — strike only on the !'],
    ['Fight', 'Hold to reel. Runs spike tension: ease off or snap.'],
    ['Green zone', 'Reeling with tension in the green lands fish fastest.'],
    ['Shop (L)', 'Rod = cast + hook window, line = tension, bait = luck.'],
    ['Hours', 'Dawn fog, sunset runs, night lanterns — species keep time.'],
    ['Weather', 'Rain, fog and wind each bring different fish to bite.'],
    ['Keys', 'H help · P pause · M mute · R restart day · L log & shop'],
  ];
  lines.forEach(([a, b], i) => {
    const y = 196 + i * 42;
    text(ctx, a, W / 2 - 306, y, { size: 17, color: '#ffd98a', weight: '800' });
    text(ctx, b, W / 2 - 176, y, { size: 16.5, color: '#e8f2f8', weight: '600' });
  });
  text(ctx, 'H or click to return to the pier', W / 2, 556, {
    size: 16, align: 'center', color: '#9fb8c8', weight: '650',
  });
  void game;
}

// --- frame ----------------------------------------------------------

export function render(ctx, game) {
  const pal = paletteAt(game.clock, game.weather);
  drawSky(ctx, game, pal);
  drawLand(ctx, game, pal);
  drawWater(ctx, game, pal);
  drawPier(ctx, game, pal);
  const tip = drawAngler(ctx, game, pal);
  if (game.screen !== 'shop') drawLineAndBobber(ctx, game, tip);
  drawFightFish(ctx, game);
  drawReeds(ctx, game, pal);
  drawWeather(ctx, game, pal);
  drawParticles(ctx, game);

  // Vignette.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.52, W / 2, H / 2, H * 0.98);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.30)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  drawHud(ctx, game);
  drawPowerMeter(ctx, game);
  drawFightHud(ctx, game);
  if (game.screen === 'title') drawTitle(ctx, game);
  if (game.phase === 'catchcard' && game.screen === 'play') drawCatchCard(ctx, game);
  if (game.screen === 'shop') drawShop(ctx, game);
  if (game.screen === 'dayend') drawDayEnd(ctx, game);
  if (game.help) drawHelp(ctx, game);
  if (game.paused && !game.help) {
    ctx.fillStyle = 'rgba(8,14,24,0.45)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED', W / 2, H / 2 - 16, {
      size: 54, align: 'center', color: '#fff3d6', font: 'Georgia, serif', weight: '700',
    });
    text(ctx, 'P or click to keep fishing', W / 2, H / 2 + 34, {
      size: 18, align: 'center', color: '#bcd2e0', weight: '650',
    });
  }
  drawHintBar(ctx, game);
}
