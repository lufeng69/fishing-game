// LANTERN COVE — the fish of the cove, the tackle shop, and the
// seeded random generator every roll goes through. Twelve species
// from dockside minnows to the lanternfish that only rises after
// dark; each has its own painted silhouette, weight range, fight,
// and the hours and weather it prefers.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const RARITY = [
  { name: 'Common', stars: 1, color: '#b8c4c9' },
  { name: 'Uncommon', stars: 2, color: '#7fd08a' },
  { name: 'Rare', stars: 3, color: '#5fb6e8' },
  { name: 'Epic', stars: 4, color: '#c792ea' },
  { name: 'Legendary', stars: 5, color: '#ffc94d' },
];

// body: length/height ratio, tail: fork|fan|long|eel, pattern:
// stripes|spots|plain|glow|bands. hours: [from,to] in 24h clock the
// fish favours (wraps past midnight when from > to). weather lists
// the skies it bites best under; empty means any.
export const SPECIES = [
  { id: 'mudminnow', name: 'Mudminnow', rarity: 0, kg: [0.05, 0.3], value: 4,
    strength: 0.25, speed: 0.5, body: 3.4, tail: 'fan', pattern: 'plain',
    colors: ['#8a7a5c', '#c9b98f', '#5d5138'], hours: [6, 22], weather: [],
    blurb: 'Lives under the pier. Loves everything. Worth almost nothing.' },
  { id: 'sunperch', name: 'Sunperch', rarity: 0, kg: [0.2, 0.9], value: 9,
    strength: 0.4, speed: 0.7, body: 2.2, tail: 'fan', pattern: 'bands',
    colors: ['#e8a33d', '#ffd98a', '#b96a1e'], hours: [7, 18], weather: ['clear'],
    blurb: 'A coin of sunlight with fins. Bites best on bright mornings.' },
  { id: 'azuredace', name: 'Azure Dace', rarity: 0, kg: [0.15, 0.7], value: 11,
    strength: 0.45, speed: 1.0, body: 3.8, tail: 'fork', pattern: 'plain',
    colors: ['#3d7fb8', '#bfe3f5', '#1e4d73'], hours: [6, 20], weather: ['wind'],
    blurb: 'Fast as a thrown knife, gone just as quick.' },
  { id: 'coppercarp', name: 'Copper Carp', rarity: 1, kg: [0.8, 3.2], value: 22,
    strength: 0.8, speed: 0.45, body: 2.6, tail: 'fan', pattern: 'spots',
    colors: ['#b87333', '#e8b07d', '#7a4a1e'], hours: [6, 21], weather: ['rain'],
    blurb: 'Old, slow, and strong as a mooring rope when it runs.' },
  { id: 'reedpike', name: 'Reed Pike', rarity: 1, kg: [0.7, 2.8], value: 26,
    strength: 0.85, speed: 1.1, body: 4.6, tail: 'fork', pattern: 'spots',
    colors: ['#4d7a3d', '#cfe8a8', '#2d4d22'], hours: [6, 11], weather: ['fog'],
    blurb: 'Ambushes from the reeds at first light. Mind the teeth.' },
  { id: 'glasstrout', name: 'Glass Trout', rarity: 2, kg: [0.5, 1.9], value: 44,
    strength: 0.9, speed: 1.25, body: 3.6, tail: 'fork', pattern: 'spots',
    colors: ['#9fd4d9', '#eefcfd', '#4d8a94'], hours: [6, 10], weather: ['fog', 'rain'],
    blurb: 'So clear you can watch its heart beat. Spooks at a shadow.' },
  { id: 'mooncat', name: 'Moon Catfish', rarity: 2, kg: [1.2, 4.5], value: 52,
    strength: 1.1, speed: 0.55, body: 3.0, tail: 'fan', pattern: 'plain',
    colors: ['#4a4d73', '#a8abd9', '#26284a'], hours: [18, 22], weather: [],
    blurb: 'Whiskers like antennae, appetite like a harbour seal.' },
  { id: 'embersalmon', name: 'Ember Salmon', rarity: 2, kg: [1.0, 3.8], value: 58,
    strength: 1.15, speed: 1.3, body: 3.3, tail: 'fork', pattern: 'bands',
    colors: ['#d94f30', '#ffb08a', '#8a2614'], hours: [16, 21], weather: ['clear', 'wind'],
    blurb: 'Runs at sunset and leaps like it is trying to catch the sun.' },
  { id: 'stormeel', name: 'Storm Eel', rarity: 3, kg: [0.9, 3.0], value: 95,
    strength: 1.3, speed: 1.0, body: 6.5, tail: 'eel', pattern: 'bands',
    colors: ['#3d5a73', '#ffe98a', '#16242e'], hours: [12, 22], weather: ['rain', 'wind'],
    blurb: 'Crackles faintly in the net. Only feeds when the sky growls.' },
  { id: 'lanternkoi', name: 'Lantern Koi', rarity: 3, kg: [0.8, 2.6], value: 120,
    strength: 1.0, speed: 0.8, body: 2.8, tail: 'long', pattern: 'spots',
    colors: ['#f5f0e6', '#ffb03d', '#d94f30'], hours: [17, 22], weather: ['clear'],
    blurb: 'White and gold, slow as drifting paper. The cove keeps it lucky.' },
  { id: 'goldsturgeon', name: 'Golden Sturgeon', rarity: 4, kg: [4, 11], value: 260,
    strength: 1.7, speed: 0.7, body: 4.2, tail: 'fork', pattern: 'bands',
    colors: ['#c9962e', '#ffe9a8', '#7a5a14'], hours: [6, 9], weather: ['fog'],
    blurb: 'A living ingot from the deep channel. Dawn fog or nothing.' },
  { id: 'abysslantern', name: 'Abyss Lanternfish', rarity: 4, kg: [0.6, 2.2], value: 320,
    strength: 1.4, speed: 1.2, body: 2.4, tail: 'fan', pattern: 'glow',
    colors: ['#1e2a4a', '#7fe8ff', '#0a1024'], hours: [19, 22], weather: ['clear', 'fog'],
    blurb: 'Carries its own lamp up from the black water after dark.' },
];

export const WEATHERS = {
  clear: { label: 'Clear', icon: 'sun' },
  rain: { label: 'Rain', icon: 'rain' },
  fog: { label: 'Fog', icon: 'fog' },
  wind: { label: 'Wind', icon: 'wind' },
};

// Tackle: three tracks, four tiers each (tier 0 is what you start
// with). Prices are in coins; every tier visibly changes the game.
export const TACKLE = [
  { id: 'rod', label: 'Rod', tiers: [
    { name: 'Bamboo Rod', price: 0, power: 1.0, window: 0.70, blurb: 'Grandad’s bamboo. Honest.' },
    { name: 'Fibreglass Rod', price: 60, power: 1.12, window: 0.82, blurb: 'Casts farther, hooks surer.' },
    { name: 'Carbon Rod', price: 160, power: 1.24, window: 0.95, blurb: 'Feather-light, lightning tip.' },
    { name: 'Lantern Rod', price: 380, power: 1.38, window: 1.10, blurb: 'Glows at the tip. Fish approve.' },
  ] },
  { id: 'line', label: 'Line', tiers: [
    { name: 'Twine Line', price: 0, tension: 1.0, blurb: 'Snaps if you bully it.' },
    { name: 'Nylon Line', price: 50, tension: 1.25, blurb: 'Forgives a heavy hand.' },
    { name: 'Braided Line', price: 140, tension: 1.55, blurb: 'Nearly unbreakable. Nearly.' },
    { name: 'Harbour Cable', price: 320, tension: 1.9, blurb: 'Rated for small boats.' },
  ] },
  { id: 'bait', label: 'Bait', tiers: [
    { name: 'Bread Crust', price: 0, bite: 1.0, luck: 1.0, blurb: 'The minnows send thanks.' },
    { name: 'Worms', price: 40, bite: 1.35, luck: 1.3, blurb: 'Bites come sooner.' },
    { name: 'Shrimp', price: 120, bite: 1.7, luck: 1.8, blurb: 'Rare fish take notice.' },
    { name: 'Glow Lure', price: 300, bite: 2.1, luck: 2.6, blurb: 'Legends investigate the light.' },
  ] },
];

export function tackleTier(game, id) {
  const track = TACKLE.find((t) => t.id === id);
  return track.tiers[game.tackle[id]];
}

function hourFavours(sp, hour) {
  const [a, b] = sp.hours;
  return a <= b ? hour >= a && hour <= b : hour >= a || hour <= b;
}

// Pick the fish that will come to the bobber. Distance matters:
// a long cast into deep water meets bigger fish. Time, weather and
// bait bend the odds; nothing is ever impossible, only unlikely.
export function rollSpecies(game, depth01) {
  const hour = game.clock;
  const luck = tackleTier(game, 'bait').luck;
  const weights = SPECIES.map((sp) => {
    let w = Math.pow(0.42, sp.rarity * 1.6);
    if (hourFavours(sp, hour)) w *= 3.2; else w *= 0.35;
    if (sp.weather.length) w *= sp.weather.includes(game.weather) ? 2.6 : 0.3;
    w *= 0.35 + depth01 * (0.4 + sp.rarity * 0.55);
    if (sp.rarity >= 2) w *= luck;
    return w;
  });
  let total = weights.reduce((s, w) => s + w, 0);
  let r = game.rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    r -= weights[i];
    if (r <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(game, sp) {
  const [lo, hi] = sp.kg;
  // Skew small: trophy weights should feel earned.
  const t = Math.pow(game.rng(), 1.6);
  return lo + (hi - lo) * t;
}

export function fishValue(sp, kg) {
  const [lo, hi] = sp.kg;
  const t = (kg - lo) / Math.max(0.001, hi - lo);
  return Math.max(1, Math.round(sp.value * (0.55 + t * 1.1)));
}
