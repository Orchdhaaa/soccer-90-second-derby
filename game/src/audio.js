// audio.js — every sound is synthesized with WebAudio. No audio files, no network.
export function makeAudio() {
  return { ctx: null, muted: false };
}

function ac(a) {
  if (!a.ctx) {
    try { a.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (a.ctx.state === 'suspended') a.ctx.resume();
  return a.ctx;
}

function blip(a, freq, dur, type, vol, slideTo) {
  if (a.muted) return;
  const ctx = ac(a);
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + dur);
}

function noise(a, dur, vol, low) {
  if (a.muted) return;
  const ctx = ac(a);
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = low || 1200;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start();
}

export const sfx = {
  kick(a) { blip(a, 160, 0.09, 'sine', 0.5, 60); noise(a, 0.05, 0.25, 900); },
  pass(a) { blip(a, 420, 0.07, 'triangle', 0.3, 300); },
  tackle(a) { noise(a, 0.12, 0.35, 700); },
  whistle(a, long = false) {
    blip(a, 2200, long ? 0.7 : 0.28, 'square', 0.12);
    if (long) setTimeout(() => blip(a, 2200, 0.5, 'square', 0.12), 250);
  },
  cheer(a) { noise(a, 1.6, 0.4, 2600); blip(a, 660, 0.5, 'sine', 0.08, 990); },
  goal(a) { sfx.cheer(a); blip(a, 523, 0.18, 'triangle', 0.25); setTimeout(() => blip(a, 784, 0.25, 'triangle', 0.25), 160); },
  save(a) { blip(a, 300, 0.15, 'sawtooth', 0.15, 180); },
};
