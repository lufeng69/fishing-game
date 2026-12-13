// LANTERN COVE — every sound synthesized with WebAudio: the cast
// whoosh, splashes, the bite plip, reel clicks under strain, the
// catch jingle, and a soft bed of water and gulls underneath.
// No audio files, no network. M mutes; the first key or click
// wakes the context (browser autoplay rules).

let ctx = null;
let master = null;
let muted = false;
let ambientStarted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    startAmbient();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function setMuted(m) {
  muted = m;
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.55, ctx.currentTime, 0.03);
}
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', vol = 0.2, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { vol = 0.2, freq = 800, q = 0.8, delay = 0, sweep = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t0 + dur);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// The harbour bed: filtered noise breathing like small waves, plus
// an occasional gull cry in daylight. Started once, runs quietly.
function startAmbient() {
  if (!ctx || ambientStarted) return;
  ambientStarted = true;
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  cast() { noiseBurst(0.45, { vol: 0.16, freq: 500, sweep: 1600, q: 1.4 }); },
  splash(big = 1) {
    noiseBurst(0.35, { vol: 0.22 * big, freq: 900, sweep: -500, q: 0.7 });
    tone(320, 0.18, { type: 'sine', vol: 0.08 * big, slide: -180 });
  },
  nibble() { tone(880, 0.09, { type: 'sine', vol: 0.10, slide: 240 }); },
  bite() {
    tone(1175, 0.12, { type: 'triangle', vol: 0.22 });
    tone(1568, 0.16, { type: 'triangle', vol: 0.22, delay: 0.09 });
    noiseBurst(0.2, { vol: 0.14, freq: 1200, sweep: -600 });
  },
  hook() { noiseBurst(0.25, { vol: 0.2, freq: 700, sweep: 900, q: 1.2 }); },
  reelClick(strain = 0) {
    tone(1900 + strain * 900, 0.03, { type: 'square', vol: 0.035 + strain * 0.05 });
  },
  strain() { tone(140, 0.22, { type: 'sawtooth', vol: 0.05, slide: 60 }); },
  snap() {
    noiseBurst(0.12, { vol: 0.3, freq: 2400, q: 2 });
    tone(900, 0.3, { type: 'triangle', vol: 0.16, slide: -650 });
  },
  escape() { tone(520, 0.35, { type: 'sine', vol: 0.14, slide: -260 }); },
  catchJingle(rarity = 0) {
    const notes = [523, 659, 784, 1047, 1319];
    const n = 3 + Math.min(2, rarity);
    for (let i = 0; i < n; i++) {
      tone(notes[i], 0.34, { type: 'triangle', vol: 0.18, delay: i * 0.11 });
    }
    tone(2093, 0.5, { type: 'sine', vol: 0.08, delay: n * 0.11 });
  },
  coin() {
    tone(1568, 0.09, { type: 'square', vol: 0.06 });
    tone(2093, 0.16, { type: 'square', vol: 0.06, delay: 0.07 });
  },
  buy() { sfx.coin(); tone(784, 0.2, { type: 'triangle', vol: 0.14, delay: 0.12 }); },
  denied() { tone(220, 0.18, { type: 'square', vol: 0.08 }); },
  ui() { tone(740, 0.06, { type: 'triangle', vol: 0.08 }); },
  gull() {
    tone(1350, 0.28, { type: 'sine', vol: 0.045, slide: -420 });
    tone(1250, 0.24, { type: 'sine', vol: 0.04, slide: -380, delay: 0.32 });
  },
  bell() {
    tone(660, 1.1, { type: 'sine', vol: 0.16 });
    tone(990, 0.8, { type: 'sine', vol: 0.07 });
  },
};
