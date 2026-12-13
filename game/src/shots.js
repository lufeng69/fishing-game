// LANTERN COVE — staged scenes for the screenshots.
// ?shot=cast|fight|catch|shop (with &seed=1) paints one fixed
// moment of a fishing day instead of running the loop, so the four
// screenshots are real renders of the game's own code in a known
// state. Every position here is fixed: the same query always
// paints the same frame.

import { SPECIES, mulberry32 } from './species.js';
import { waterY } from './world.js';

function byId(id) { return SPECIES.find((s) => s.id === id); }

function dropletBurst(game, x, y, n, spread = 1) {
  const rng = mulberry32(4242 + n);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rng() - 0.5) * 1.7;
    const sp = (70 + rng() * 230) * spread;
    const life = rng() * 0.34;
    const vx = Math.cos(a) * sp;
    const vy = Math.sin(a) * sp;
    game.particles.push({
      x: x + (rng() - 0.5) * 60 + vx * life,
      y: y + vy * life + 310 * life * life,
      vx, vy: vy + 620 * life,
      life, maxLife: 0.7 + rng() * 0.4,
      size: 2.2 + rng() * 3.4, color: 'rgba(235,248,255,', grav: 620,
    });
  }
}

function baseState(game) {
  game.screen = 'play';
  game.phase = 'idle';
  game.paused = false;
  game.help = false;
  game.message = null;
  game.particles = [];
  game.ripples = [];
  game.jumpers = [];
  game.bobber = null;
  game.wait = null;
  game.fight = null;
  game.lastCatch = null;
  game.rodPose = 0;
  game.rodBend = 0;
  game.holding = false;
  game.day = 2;
  // Ambient shadows and birds at fixed spots.
  game.shadows = [
    { x: 610, depth: 52, vx: 18, scale: 0.8, phase: 1.2 },
    { x: 1020, depth: 84, vx: -14, scale: 1.1, phase: 3.4 },
    { x: 1160, depth: 40, vx: 12, scale: 0.6, phase: 5.1 },
  ];
  game.birds = [
    { x: 520, y: 118, vx: 20, phase: 1 },
    { x: 586, y: 142, vx: 20, phase: 2.6 },
    { x: 902, y: 92, vx: 16, phase: 4.2 },
  ];
}

export function stageShot(game, name) {
  baseState(game);

  if (name === 'cast') {
    // Dawn: the bobber is out in open water, a shadow circles it,
    // three fish already in the bucket.
    game.t = 12.4;
    game.clock = 6.72;
    game.weather = 'clear';
    game.catchesToday = 3;
    game.coins = 145;
    game.earningsToday = 61;
    game.tackle = { rod: 0, line: 0, bait: 1 };
    game.codex = {
      mudminnow: { count: 2, best: 0.24 },
      sunperch: { count: 3, best: 0.71 },
      azuredace: { count: 1, best: 0.44 },
    };
    game.log = [
      { id: 'sunperch', name: 'Sunperch', kg: 0.71, value: 13, clock: 6.55, rarity: 0 },
      { id: 'mudminnow', name: 'Mudminnow', kg: 0.24, value: 5, clock: 6.4, rarity: 0 },
      { id: 'azuredace', name: 'Azure Dace', kg: 0.44, value: 12, clock: 6.3, rarity: 0 },
    ];
    const bx = 846;
    game.bobber = { x: bx, y: waterY(bx), vx: 0, vy: 0, landed: true, dip: 0.35, targetX: bx };
    game.wait = {
      species: byId('coppercarp'), timer: 1.2, nibbles: 1, nibbleTimer: 0,
      shadowX: bx - 96, shadowDepth: 30,
    };
    game.phase = 'waiting';
    game.ripples = [
      { x: bx, y: waterY(bx) + 4, r: 16, maxR: 52, alpha: 0.55 },
      { x: bx, y: waterY(bx) + 6, r: 34, maxR: 86, alpha: 0.34 },
      { x: bx - 96, y: waterY(bx - 96) + 8, r: 22, maxR: 60, alpha: 0.3 },
    ];
    return true;
  }

  if (name === 'fight') {
    // The cover: sunset, an Ember Salmon leaping at the end of a
    // taut line, tension in the green, seven already caught.
    game.t = 31.7;
    game.clock = 17.95;
    game.weather = 'clear';
    game.catchesToday = 7;
    game.coins = 263;
    game.earningsToday = 218;
    game.tackle = { rod: 1, line: 1, bait: 1 };
    game.codex = {
      mudminnow: { count: 2, best: 0.24 },
      sunperch: { count: 4, best: 0.82 },
      azuredace: { count: 2, best: 0.55 },
      coppercarp: { count: 2, best: 2.4 },
      reedpike: { count: 1, best: 1.7 },
      embersalmon: { count: 1, best: 2.2 },
    };
    const fx = 852;
    const surface = waterY(fx);
    game.fight = {
      species: byId('embersalmon'), kg: 3.12, value: 84,
      x: fx, y: surface - 112,
      castX: 1040, progress: 0.46, tension: 0.62, over: 0,
      mood: 'leap', moodTimer: 0.8, dir: 1, leapT: 0.3, struggle: 2.1,
    };
    game.phase = 'fight';
    game.rodPose = 2;
    game.rodBend = 29;
    game.holding = true;
    dropletBurst(game, fx - 46, surface + 2, 64, 1.45);
    dropletBurst(game, fx + 34, surface - 34, 26, 0.85);
    game.ripples = [
      { x: fx - 24, y: surface + 5, r: 30, maxR: 96, alpha: 0.6 },
      { x: fx - 24, y: surface + 8, r: 58, maxR: 140, alpha: 0.36 },
      { x: fx + 70, y: surface + 4, r: 18, maxR: 64, alpha: 0.4 },
    ];
    return true;
  }

  if (name === 'catch') {
    // Mid-morning: a Lantern Koi on the catch card, new species,
    // coins counted, the log filling up underneath.
    game.t = 47.9;
    game.clock = 9.25;
    game.weather = 'clear';
    game.catchesToday = 8;
    game.coins = 411;
    game.earningsToday = 366;
    game.tackle = { rod: 1, line: 1, bait: 2 };
    game.codex = {
      mudminnow: { count: 2, best: 0.24 },
      sunperch: { count: 4, best: 0.82 },
      azuredace: { count: 2, best: 0.55 },
      coppercarp: { count: 2, best: 2.4 },
      reedpike: { count: 1, best: 1.7 },
      glasstrout: { count: 1, best: 1.2 },
      lanternkoi: { count: 1, best: 2.31 },
    };
    game.log = [
      { id: 'lanternkoi', name: 'Lantern Koi', kg: 2.31, value: 168, clock: 9.25, rarity: 3 },
      { id: 'glasstrout', name: 'Glass Trout', kg: 1.2, value: 58, clock: 8.8, rarity: 2 },
      { id: 'coppercarp', name: 'Copper Carp', kg: 2.4, value: 31, clock: 8.2, rarity: 1 },
      { id: 'sunperch', name: 'Sunperch', kg: 0.82, value: 14, clock: 7.6, rarity: 0 },
    ];
    game.lastCatch = {
      id: 'lanternkoi', name: 'Lantern Koi', kg: 2.31, value: 168,
      clock: 9.25, rarity: 3, species: byId('lanternkoi'), isNew: true, isBest: false,
    };
    game.phase = 'catchcard';
    return true;
  }

  if (name === 'shop') {
    // Nightfall: the codex filling in, tackle to buy, the day's
    // earnings counted, lanterns lit behind the panel.
    game.t = 63.3;
    game.clock = 19.85;
    game.weather = 'clear';
    game.catchesToday = 11;
    game.coins = 342;
    game.earningsToday = 486;
    game.tackle = { rod: 1, line: 1, bait: 2 };
    game.shopIndex = 0;
    game.codex = {
      mudminnow: { count: 3, best: 0.27 },
      sunperch: { count: 5, best: 0.86 },
      azuredace: { count: 3, best: 0.61 },
      coppercarp: { count: 3, best: 2.9 },
      reedpike: { count: 2, best: 2.1 },
      glasstrout: { count: 1, best: 1.2 },
      mooncat: { count: 1, best: 3.4 },
      embersalmon: { count: 2, best: 3.12 },
      lanternkoi: { count: 1, best: 2.31 },
    };
    game.log = [
      { id: 'mooncat', name: 'Moon Catfish', kg: 3.4, value: 71, clock: 19.4, rarity: 2 },
      { id: 'embersalmon', name: 'Ember Salmon', kg: 3.12, value: 84, clock: 18.3, rarity: 2 },
      { id: 'lanternkoi', name: 'Lantern Koi', kg: 2.31, value: 168, clock: 17.9, rarity: 3 },
    ];
    game.screen = 'shop';
    game.phase = 'idle';
    return true;
  }

  return false;
}

export const SHOT_NAMES = ['cast', 'fight', 'catch', 'shop'];
