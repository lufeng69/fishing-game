// LANTERN COVE — a day of fishing from the old pier.
// Hold to charge the cast, release to throw; watch the shadow
// circle the bobber, strike on the "!", then work the tension bar
// to land the fish. Sell every catch, buy better tackle, fill the
// codex, and mind the clock: the cove closes at 22:00.
//
// Controls: SPACE / mouse hold-release cast & reel, ↑↓ aim,
// L log & shop, H help, P pause, M mute, R restart the day.

import { SPECIES, TACKLE, mulberry32, rollSpecies, rollWeight, fishValue, tackleTier } from './species.js';
import { W, H, waterY, depthAt, rodTip, clamp, lerp } from './world.js';
import { ensureAudio, setMuted, isMuted, sfx } from './audio.js';
import { render, SHOP_LAYOUT } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 2147483647);
const shotName = params.get('shot');

const DAY_START = 6;
const DAY_END = 22;
const DAY_SECONDS = 300; // five real minutes from dawn to close

export function newGame() {
  return {
    rng: mulberry32(seed),
    seed,
    screen: 'title', // title | play | shop | dayend
    phase: 'idle',   // idle|charging|casting|waiting|bite|fight|catchcard
    paused: false,
    help: false,
    t: 0,
    day: 1,
    clock: DAY_START + 0.6,
    weather: 'clear',
    weatherTimer: 55,
    coins: 30,
    catchesToday: 0,
    earningsToday: 0,
    totalCatches: 0,
    log: [],
    codex: {}, // speciesId -> {count, best}
    tackle: { rod: 0, line: 0, bait: 0 },
    shopIndex: 0,
    aim: 0, // -1 low .. 1 high
    power: 0,
    powerDir: 1,
    holding: false,
    rodPose: 0,
    rodBend: 0,
    castAnim: 0,
    bobber: null, // {x,y,vx,vy,landed,dip}
    wait: null,   // {species, timer, nibbles, nibbleTimer, shadowX, shadowDir}
    biteTimer: 0,
    fight: null,  // {species,kg,value,x,y,progress,tension,over,mood,moodTimer,dir,leapT,castX}
    lastCatch: null,
    message: null, // {text, until}
    particles: [],
    ripples: [],
    shadows: [],   // ambient fish shadows drifting in the cove
    jumpers: [],   // ambient leaping fish
    birds: [],
    stats: { casts: 0, hooked: 0, escaped: 0, snapped: 0, bestKg: 0, bestName: '' },
    reelClickTimer: 0,
    gullTimer: 9,
    jumperTimer: 4,
  };
}

const game = newGame();

function say(text, seconds = 2.6) {
  game.message = { text, until: game.t + seconds };
}

function splash(x, y, n = 16, spread = 1) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (game.rng() - 0.5) * 1.5;
    const sp = (60 + game.rng() * 190) * spread;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0, maxLife: 0.45 + game.rng() * 0.5,
      size: 1.6 + game.rng() * 2.8, color: 'rgba(235,248,255,', grav: 620,
    });
  }
  game.ripples.push({ x, y: y + 3, r: 6, maxR: 46 * spread, alpha: 0.55 });
  game.ripples.push({ x, y: y + 5, r: 3, maxR: 80 * spread, alpha: 0.32 });
}

function sparkle(x, y, n = 18) {
  for (let i = 0; i < n; i++) {
    const a = game.rng() * Math.PI * 2;
    const sp = 24 + game.rng() * 90;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 34,
      life: 0, maxLife: 0.6 + game.rng() * 0.7,
      size: 1.6 + game.rng() * 2.6, color: 'rgba(255,214,110,', grav: -30,
    });
  }
}

function startDay(keepProgress) {
  game.clock = DAY_START + 0.15;
  game.weather = ['clear', 'clear', 'wind', 'fog', 'rain'][Math.floor(game.rng() * 5)];
  game.weatherTimer = 50 + game.rng() * 30;
  game.catchesToday = 0;
  game.earningsToday = 0;
  game.log = [];
  game.phase = 'idle';
  game.bobber = null;
  game.wait = null;
  game.fight = null;
  game.screen = 'play';
  if (!keepProgress) {
    game.coins = 30;
    game.tackle = { rod: 0, line: 0, bait: 0 };
    game.codex = {};
    game.totalCatches = 0;
    game.day = 1;
    game.stats = { casts: 0, hooked: 0, escaped: 0, snapped: 0, bestKg: 0, bestName: '' };
  }
  seedAmbient();
  say(`Day ${game.day} — the cove is ${game.weather}. Tight lines!`, 3.4);
}

function seedAmbient() {
  game.shadows = [];
  for (let i = 0; i < 6; i++) {
    game.shadows.push({
      x: 520 + game.rng() * 680,
      depth: 26 + game.rng() * 90,
      vx: (game.rng() < 0.5 ? -1 : 1) * (12 + game.rng() * 26),
      scale: 0.5 + game.rng() * 0.9,
      phase: game.rng() * Math.PI * 2,
    });
  }
  game.birds = [];
  for (let i = 0; i < 5; i++) {
    game.birds.push({
      x: game.rng() * W, y: 70 + game.rng() * 130,
      vx: 14 + game.rng() * 20, phase: game.rng() * Math.PI * 2,
    });
  }
}

// --- the cast -------------------------------------------------------

function beginCharge() {
  if (game.phase !== 'idle') return;
  game.phase = 'charging';
  game.power = 0;
  game.powerDir = 1;
  game.rodPose = -1;
}

function releaseCast() {
  if (game.phase !== 'charging') return;
  const rod = tackleTier(game, 'rod');
  const tip = rodTip(1);
  let targetX = 515 + game.power * 600 * rod.power * (1 + game.aim * 0.06);
  if (game.weather === 'wind') targetX += 26; // the cove wind pushes casts out
  targetX = clamp(targetX, 500, 1215);
  const targetY = waterY(targetX);
  const flight = 0.72 + game.power * 0.55 + Math.max(0, game.aim) * 0.18;
  const grav = 900;
  game.bobber = {
    x: tip.x, y: tip.y,
    vx: (targetX - tip.x) / flight,
    vy: (targetY - tip.y) / flight - 0.5 * grav * flight,
    landed: false, dip: 0, targetX,
  };
  game.phase = 'casting';
  game.rodPose = 1;
  game.castAnim = 0.45;
  game.stats.casts += 1;
  sfx.cast();
}

function bobberLands() {
  const b = game.bobber;
  b.landed = true;
  b.y = waterY(b.x);
  splash(b.x, b.y, 18, 1);
  sfx.splash(0.9);
  const species = rollSpecies(game, depthAt(b.x));
  const bait = tackleTier(game, 'bait');
  let wait = (2.4 + game.rng() * 3.4) / bait.bite;
  if (game.weather === 'rain') wait *= 0.8;
  if (game.weather === 'wind') wait *= 1.15;
  game.wait = {
    species,
    timer: wait,
    nibbles: 1 + Math.floor(game.rng() * 3),
    nibbleTimer: 0,
    shadowX: b.x + (game.rng() < 0.5 ? -1 : 1) * (150 + game.rng() * 120),
    shadowDepth: 20 + game.rng() * 26,
  };
  game.phase = 'waiting';
  game.rodPose = 0;
}

// --- bite and fight -------------------------------------------------

function startBite() {
  game.phase = 'bite';
  game.biteTimer = tackleTier(game, 'rod').window;
  if (game.bobber) game.bobber.dip = 1;
  splash(game.bobber.x, game.bobber.y, 10, 0.7);
  sfx.bite();
}

function hookFish() {
  const sp = game.wait.species;
  const kg = rollWeight(game, sp);
  const value = fishValue(sp, kg);
  game.fight = {
    species: sp, kg, value,
    x: game.bobber.x, y: waterY(game.bobber.x) + 16,
    castX: game.bobber.x,
    progress: 0.06,
    tension: 0.42,
    over: 0,
    mood: 'rest',
    moodTimer: 1.1 + game.rng() * 1.2,
    dir: game.rng() < 0.5 ? -1 : 1,
    leapT: 0,
    struggle: game.rng() * Math.PI * 2,
  };
  game.wait = null;
  game.phase = 'fight';
  game.rodPose = 2;
  game.stats.hooked += 1;
  splash(game.fight.x, waterY(game.fight.x), 22, 1.15);
  sfx.hook();
  say(`Hooked! Something ${sp.rarity >= 3 ? 'magnificent' : sp.rarity >= 2 ? 'strong' : 'lively'} is on!`, 2.2);
}

function loseFish(reason) {
  if (reason === 'snap') {
    game.stats.snapped += 1;
    sfx.snap();
    say('The line snapped! Ease off when it runs.', 3);
  } else if (reason === 'early') {
    game.stats.escaped += 1;
    sfx.escape();
    say('Too soon — you scared it off. Wait for the !', 3);
  } else {
    game.stats.escaped += 1;
    sfx.escape();
    say('It slipped the hook… strike the instant you see !', 3);
  }
  if (game.fight) splash(game.fight.x, waterY(game.fight.x), 14, 0.9);
  game.fight = null;
  game.wait = null;
  game.bobber = null;
  game.phase = 'idle';
  game.rodPose = 0;
  game.rodBend = 0;
}

function landFish() {
  const f = game.fight;
  const sp = f.species;
  game.coins += f.value;
  game.catchesToday += 1;
  game.totalCatches += 1;
  game.earningsToday += f.value;
  const entry = { id: sp.id, name: sp.name, kg: f.kg, value: f.value, clock: game.clock, rarity: sp.rarity };
  game.log.unshift(entry);
  const rec = game.codex[sp.id] || { count: 0, best: 0 };
  rec.count += 1;
  rec.best = Math.max(rec.best, f.kg);
  game.codex[sp.id] = rec;
  if (f.kg > game.stats.bestKg) {
    game.stats.bestKg = f.kg;
    game.stats.bestName = sp.name;
  }
  game.lastCatch = { ...entry, species: sp, isNew: rec.count === 1, isBest: rec.best === f.kg && rec.count > 1 };
  game.fight = null;
  game.bobber = null;
  game.phase = 'catchcard';
  game.rodPose = 0;
  game.rodBend = 0;
  sparkle(640, 300, 26);
  sfx.catchJingle(sp.rarity);
  setTimeout(() => sfx.coin(), 420);
}

// --- update ---------------------------------------------------------

function updateFight(dt) {
  const f = game.fight;
  const sp = f.species;
  const line = tackleTier(game, 'line');
  f.struggle += dt * (4 + sp.speed * 3);
  f.moodTimer -= dt;
  if (f.moodTimer <= 0) {
    const roll = game.rng();
    if (f.mood === 'rest') {
      f.mood = roll < 0.55 ? 'run' : roll < 0.8 ? 'dive' : 'leap';
      f.dir = game.rng() < 0.72 ? 1 : -1; // mostly away from the pier
      if (f.mood === 'leap') { f.leapT = 0; splash(f.x, waterY(f.x), 16, 1); sfx.splash(1.1); }
    } else {
      f.mood = 'rest';
    }
    f.moodTimer = (f.mood === 'rest' ? 1.3 : 0.85) + game.rng() * 1.1 / (0.6 + sp.speed * 0.5);
  }

  const reeling = game.holding;
  const inGreen = f.tension >= 0.32 && f.tension <= 0.8;
  if (reeling) {
    const rate = 0.16 * (f.mood === 'rest' ? 1 : f.mood === 'leap' ? 0.7 : 0.38)
      * (inGreen ? 1.45 : 0.8) / (0.55 + sp.strength * 0.55);
    f.progress += dt * rate;
    const load = (0.34 + sp.strength * 0.34) * (f.mood === 'run' ? 1.85 : f.mood === 'dive' ? 1.35 : 0.75);
    f.tension += dt * load / line.tension;
    game.reelClickTimer -= dt;
    if (game.reelClickTimer <= 0) {
      sfx.reelClick(clamp(f.tension, 0, 1));
      game.reelClickTimer = 0.09;
    }
    if (f.tension > 0.86 && game.rng() < dt * 2.2) sfx.strain();
  } else {
    f.tension -= dt * 0.95;
    if (f.mood === 'run') f.progress -= dt * 0.028 * sp.strength;
    if (f.mood === 'dive') f.progress -= dt * 0.014 * sp.strength;
  }
  f.tension = clamp(f.tension, 0, 1.2);
  f.progress = clamp(f.progress, 0, 1);

  if (f.tension >= 1) {
    f.over += dt;
    if (f.over > 0.42) { loseFish('snap'); return; }
  } else {
    f.over = Math.max(0, f.over - dt * 2);
  }

  // Where the fish is: progress pulls it from the cast point toward
  // the pier; runs shove it sideways, dives take it deep, leaps arc.
  const homeX = lerp(f.castX, 478, f.progress);
  const swim = Math.sin(f.struggle * 0.7) * 26 + (f.mood === 'run' ? f.dir * 44 : 0);
  f.x = clamp(homeX + swim, 452, 1230);
  const surface = waterY(f.x);
  if (f.mood === 'leap') {
    f.leapT += dt * 1.7;
    const lt = clamp(f.leapT, 0, 1);
    f.y = surface - Math.sin(lt * Math.PI) * 118 + 8;
    if (lt >= 1) { f.mood = 'rest'; f.moodTimer = 0.9; splash(f.x, surface, 18, 1); sfx.splash(1); }
  } else if (f.mood === 'dive') {
    f.y = lerp(f.y, surface + 74, dt * 3);
  } else {
    f.y = lerp(f.y, surface + 15 + Math.sin(f.struggle) * 5, dt * 4);
  }
  game.rodBend = f.tension * 46;

  if (f.progress >= 1) landFish();
}

function update(dt) {
  game.t += dt;

  // Particles and ripples always drift.
  for (const p of game.particles) {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.grav * dt;
  }
  game.particles = game.particles.filter((p) => p.life < p.maxLife);
  for (const r of game.ripples) r.r += dt * 34;
  game.ripples = game.ripples.filter((r) => r.r < r.maxR);

  // Ambient life.
  for (const s of game.shadows) {
    s.x += s.vx * dt;
    s.phase += dt * 2.2;
    if (s.x < 470) s.vx = Math.abs(s.vx);
    if (s.x > 1240) s.vx = -Math.abs(s.vx);
  }
  for (const b of game.birds) {
    b.x += b.vx * dt;
    b.phase += dt * 6;
    if (b.x > W + 40) { b.x = -40; b.y = 60 + game.rng() * 140; }
  }
  game.jumperTimer -= dt;
  if (game.jumperTimer <= 0 && game.screen === 'play') {
    game.jumperTimer = 3.5 + game.rng() * 6;
    const x = 560 + game.rng() * 620;
    game.jumpers.push({ x, t: 0, dir: game.rng() < 0.5 ? -1 : 1, species: SPECIES[Math.floor(game.rng() * 6)] });
    splash(x, waterY(x), 8, 0.6);
  }
  for (const j of game.jumpers) j.t += dt * 1.5;
  game.jumpers = game.jumpers.filter((j) => j.t < 1);

  if (game.screen !== 'play' || game.paused || game.help) return;

  // The day rolls on.
  game.clock += dt * ((DAY_END - DAY_START) / DAY_SECONDS);
  if (game.clock >= DAY_END) {
    game.clock = DAY_END;
    game.screen = 'dayend';
    game.phase = 'idle';
    game.bobber = null; game.wait = null; game.fight = null;
    sfx.bell();
    return;
  }
  game.weatherTimer -= dt;
  if (game.weatherTimer <= 0) {
    game.weatherTimer = 48 + game.rng() * 36;
    const options = ['clear', 'clear', 'rain', 'fog', 'wind'].filter((w) => w !== game.weather);
    game.weather = options[Math.floor(game.rng() * options.length)];
    say(`The weather turns: ${game.weather}. Different fish will bite.`, 3);
  }
  game.gullTimer -= dt;
  if (game.gullTimer <= 0) {
    game.gullTimer = 8 + game.rng() * 14;
    if (game.clock < 19 && game.weather === 'clear') sfx.gull();
  }
  if (game.castAnim > 0) {
    game.castAnim -= dt;
    if (game.castAnim <= 0 && game.phase !== 'fight') game.rodPose = 0;
  }

  switch (game.phase) {
    case 'charging': {
      game.power += game.powerDir * dt * 0.8;
      if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
      if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
      break;
    }
    case 'casting': {
      const b = game.bobber;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 900 * dt;
      if (b.vy > 0 && b.y >= waterY(b.x)) bobberLands();
      break;
    }
    case 'waiting': {
      const w = game.wait;
      const b = game.bobber;
      // The shadow circles in toward the bobber.
      const target = b.x + Math.sin(game.t * 0.9) * 34;
      w.shadowX += clamp(target - w.shadowX, -dt * 46, dt * 46);
      b.dip = Math.max(0, b.dip - dt * 3);
      w.timer -= dt;
      if (w.timer <= 0) {
        if (w.nibbles > 0) {
          w.nibbles -= 1;
          w.timer = 0.55 + game.rng() * 0.9;
          b.dip = 0.55;
          game.ripples.push({ x: b.x, y: b.y + 4, r: 4, maxR: 34, alpha: 0.5 });
          sfx.nibble();
        } else {
          startBite();
        }
      }
      break;
    }
    case 'bite': {
      game.biteTimer -= dt;
      if (game.bobber) game.bobber.dip = 1;
      if (game.biteTimer <= 0) loseFish('late');
      break;
    }
    case 'fight': updateFight(dt); break;
    default: break;
  }
}

// --- shop -----------------------------------------------------------

function buySelected() {
  const track = TACKLE[game.shopIndex];
  const tier = game.tackle[track.id];
  if (tier >= track.tiers.length - 1) { sfx.denied(); say('Already the finest the cove sells.', 2); return; }
  const next = track.tiers[tier + 1];
  if (game.coins < next.price) { sfx.denied(); say(`Not enough coins — ${next.name} costs ${next.price}.`, 2.4); return; }
  game.coins -= next.price;
  game.tackle[track.id] += 1;
  sfx.buy();
  say(`${next.name} equipped! ${next.blurb}`, 3);
}

function openShop() {
  if (game.screen !== 'play') return;
  if (game.phase === 'fight' || game.phase === 'charging' || game.phase === 'casting' || game.phase === 'catchcard') {
    say('Land this one first — then the shop.', 2);
    return;
  }
  game.bobber = null;
  game.wait = null;
  game.phase = 'idle';
  game.screen = 'shop';
  sfx.ui();
}

// --- input ----------------------------------------------------------

function pressAction() {
  ensureAudio();
  if (game.help) { game.help = false; return; }
  if (game.paused) { game.paused = false; return; }
  if (game.screen === 'title') { startDay(false); return; }
  if (game.screen === 'dayend') { game.day += 1; startDay(true); return; }
  if (game.screen === 'shop') { buySelected(); return; }
  switch (game.phase) {
    case 'idle': beginCharge(); break;
    case 'waiting':
      // Striking at a nibble usually scares the fish away.
      if (game.rng() < 0.68) loseFish('early');
      else { say('Easy… that was only a nibble.', 1.6); sfx.nibble(); }
      break;
    case 'bite': hookFish(); break;
    case 'catchcard': game.phase = 'idle'; game.lastCatch = null; break;
    default: break;
  }
}

function releaseAction() {
  if (game.screen === 'play' && game.phase === 'charging') releaseCast();
}

window.addEventListener('keydown', (e) => {
  const k = e.key;
  if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
  if (e.repeat) return;
  ensureAudio();
  if (k === 'm' || k === 'M') { setMuted(!isMuted()); say(isMuted() ? 'Sound off.' : 'Sound on.', 1.4); return; }
  if (k === 'h' || k === 'H') { game.help = !game.help; return; }
  if (k === 'p' || k === 'P' || k === 'Escape') {
    if (game.screen === 'shop') { game.screen = 'play'; sfx.ui(); return; }
    if (game.help) { game.help = false; return; }
    if (game.screen === 'play') game.paused = !game.paused;
    return;
  }
  if (k === 'l' || k === 'L' || k === 'b' || k === 'B' || k === 'Tab') {
    e.preventDefault();
    if (game.screen === 'shop') { game.screen = 'play'; sfx.ui(); }
    else openShop();
    return;
  }
  if (k === 'r' || k === 'R') {
    if (game.screen === 'play' || game.screen === 'shop' || game.screen === 'dayend') {
      game.paused = false;
      startDay(false);
    }
    return;
  }
  if (game.screen === 'shop') {
    if (k === 'ArrowUp' || k === 'w' || k === 'W') { game.shopIndex = (game.shopIndex + TACKLE.length - 1) % TACKLE.length; sfx.ui(); }
    if (k === 'ArrowDown' || k === 's' || k === 'S') { game.shopIndex = (game.shopIndex + 1) % TACKLE.length; sfx.ui(); }
    if (k === 'Enter' || k === ' ') buySelected();
    return;
  }
  if (k === 'ArrowUp' || k === 'w' || k === 'W') game.aim = clamp(game.aim + 0.25, -1, 1);
  if (k === 'ArrowDown' || k === 's' || k === 'S') game.aim = clamp(game.aim - 0.25, -1, 1);
  if (k === 'Enter') {
    if (game.screen === 'title') startDay(false);
    else if (game.screen === 'dayend') { game.day += 1; startDay(true); }
    else if (game.phase === 'catchcard') { game.phase = 'idle'; game.lastCatch = null; }
    return;
  }
  if (k === ' ') {
    game.holding = true;
    pressAction();
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ') {
    game.holding = false;
    releaseAction();
  }
});

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (W / rect.width),
    y: (e.clientY - rect.top) * (H / rect.height),
  };
}
canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  if (game.screen === 'play' && game.phase === 'idle') {
    game.aim = clamp((430 - p.y) / 260, -1, 1);
  }
});
canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  const p = canvasPos(e);
  if (game.screen === 'shop') {
    const row = SHOP_LAYOUT.rows.findIndex(
      (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h,
    );
    if (row >= 0) { game.shopIndex = row; buySelected(); }
    return;
  }
  game.holding = true;
  pressAction();
});
window.addEventListener('mouseup', () => {
  if (game.holding) {
    game.holding = false;
    releaseAction();
  }
});

// --- boot -----------------------------------------------------------

seedAmbient();
window.LANTERN = { game, startDay, SPECIES };

if (shotName) {
  // Screenshot staging: one fixed, deterministic frame.
  stageShot(game, shotName);
  render(ctx, game);
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!game.paused && !game.help) update(dt);
    else game.t += dt * 0.0; // frozen while paused; render still draws overlay
    render(ctx, game);
    if (!window.__shotReady) window.__shotReady = true;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
