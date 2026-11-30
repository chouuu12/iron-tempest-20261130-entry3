// IRON TEMPEST — sound: everything is synthesised with WebAudio, no audio
// files. Hits thud, blocks clink, parries chime, bolts crackle, supers boom,
// and a small two-track sequencer plays a different groove per stage.
let ctx = null;
let musicTimer = null;
let musicStep = 0;
let currentStage = 'foundry';
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { ctx = null; }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(vol || 0.2, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = lowpass || 1200;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol || 0.3, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  hit(dmg) { noise(0.09, 0.35, 900); tone(120, 0.12, 'sine', 0.4, 45); if (dmg >= 10) noise(0.16, 0.3, 500); },
  block() { tone(1900, 0.06, 'square', 0.08); tone(2600, 0.05, 'square', 0.06); },
  parry() { tone(880, 0.12, 'triangle', 0.25); tone(1320, 0.18, 'triangle', 0.22); tone(1760, 0.24, 'sine', 0.18); },
  whiff() { noise(0.06, 0.1, 2400); },
  bolt() { tone(1400, 0.16, 'sawtooth', 0.12, 220); noise(0.12, 0.16, 3200); },
  super() { noise(0.5, 0.5, 400); tone(60, 0.5, 'sine', 0.5, 28); tone(440, 0.3, 'sawtooth', 0.1, 110); },
  ko() { tone(220, 0.5, 'sawtooth', 0.25, 55); noise(0.4, 0.4, 700); },
  bell() { tone(660, 0.5, 'triangle', 0.25); tone(990, 0.7, 'triangle', 0.18); },
  select() { tone(520, 0.07, 'square', 0.12); tone(780, 0.09, 'square', 0.12); },
  jump() { tone(300, 0.1, 'sine', 0.08, 520); },
};

// Two small grooves, 16 steps each, one per stage. Foundry drives, gantry floats.
const GROOVES = {
  foundry: {
    bpm: 132,
    bass: [55, 0, 55, 0, 65, 0, 55, 0, 49, 0, 49, 0, 58, 0, 62, 0],
    lead: [220, 0, 262, 0, 330, 0, 262, 0, 196, 0, 220, 0, 294, 0, 262, 0],
  },
  gantry: {
    bpm: 104,
    bass: [41, 0, 0, 0, 49, 0, 0, 0, 44, 0, 0, 0, 52, 0, 49, 0],
    lead: [440, 0, 0, 523, 0, 0, 659, 0, 587, 0, 0, 523, 0, 0, 440, 0],
  },
};

export function startMusic(stageId) {
  ensureAudio();
  if (!ctx) return;
  currentStage = stageId;
  stopMusic();
  const groove = GROOVES[stageId] || GROOVES.foundry;
  const stepMs = 60000 / groove.bpm / 4;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    const i = musicStep % 16;
    const b = groove.bass[i];
    const l = groove.lead[i];
    if (b) tone(b, 0.22, 'triangle', 0.16);
    if (l) tone(l, 0.18, 'sine', 0.07);
    if (i % 4 === 0) noise(0.03, 0.05, 6000);
    musicStep += 1;
  }, stepMs);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  musicStep = 0;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }
