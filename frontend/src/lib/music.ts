// The soundtrack: a laid-back kitchen-radio loop, synthesised live with the Web Audio
// API (no audio files, nothing to license). Am - F - C - G at 92 BPM: kick, clap, hats,
// a round bass and soft chords. Browsers only allow sound after a tap or key press, so
// the context starts suspended and wakes on the first interaction.

const BPM = 92;
const STEP = 60 / BPM / 4; // a sixteenth note, in seconds
const KEY = 'coc-music'; // localStorage: 'off' when the user muted it

// Chord roots and voicings (MIDI), one bar each.
const BARS = [
  { root: 45, chord: [57, 60, 64] }, // Am
  { root: 41, chord: [57, 60, 65] }, // F
  { root: 48, chord: [55, 60, 64] }, // C
  { root: 43, chord: [55, 59, 62] }, // G
];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let timer: number | null = null;
let step = 0;
let nextAt = 0;
let wanted = false;
/** off: user muted it. blocked: wants to play, browser is waiting for a tap. on: playing. */
export type MusicState = 'off' | 'blocked' | 'on';
const listeners = new Set<(s: MusicState) => void>();
const emit = () => { const s = musicState(); listeners.forEach((fn) => fn(s)); };

export function musicState(): MusicState {
  if (musicMuted()) return 'off';
  if (!ctx || ctx.state !== 'running') return 'blocked';
  return 'on';
}

export const musicMuted = () => localStorage.getItem(KEY) === 'off';

export function onMusicChange(fn: (s: MusicState) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Starts the loop unless the user muted it. Safe to call often. */
export function startMusic() {
  wanted = true;
  if (musicMuted()) return;
  if (!ctx) setup();
  if (!ctx || !master) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
    // Not allowed yet (no tap so far): wake on the first one.
    const wake = () => {
      ctx?.resume().catch(() => {});
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
  }
  if (timer === null) {
    nextAt = ctx.currentTime + 0.08;
    timer = window.setInterval(schedule, 25);
  }
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(0.22, ctx.currentTime, 0.4); // fade in
  emit();
}

export function setMusic(on: boolean) {
  localStorage.setItem(KEY, on ? 'on' : 'off');
  if (on) {
    wanted = true;
    startMusic();
    return;
  }
  if (ctx && master) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.15); // fade out, then stop scheduling
    window.setTimeout(() => {
      if (musicMuted() && timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    }, 600);
  }
  emit();
}

export const musicPlaying = () => wanted && !musicMuted() && timer !== null;

function setup() {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  ctx.onstatechange = emit; // suspended -> running when the browser lets us play
  master = ctx.createGain();
  master.gain.value = 0;
  // A gentle low-pass on everything: warm, radio-in-the-next-room, never harsh.
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 5200;
  master.connect(tone).connect(ctx.destination);

  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  // A hidden tab gets silence (and no CPU); coming back picks the loop up again.
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (wanted && !musicMuted()) ctx.resume().catch(() => {});
  });
}

function schedule() {
  if (!ctx) return;
  while (nextAt < ctx.currentTime + 0.12) {
    play(step % 64, nextAt);
    step++;
    // A little swing on the off-beat sixteenths.
    nextAt += STEP * (step % 2 ? 1.12 : 0.88);
  }
}

function play(s: number, t: number) {
  const bar = BARS[Math.floor(s / 16)];
  const b = s % 16;
  if (b === 0 || b === 7 || b === 10) kick(t);
  if (b === 4 || b === 12) clap(t);
  if (b % 2 === 0) hat(t, b % 4 === 2 ? 0.05 : 0.03);
  if (b === 0) pad(bar.chord, t, STEP * 15.5);
  if (b === 0 || b === 6 || b === 10) bass(hz(bar.root), t, STEP * (b === 0 ? 5 : 3));
  if (b === 14) bass(hz(bar.root + 7), t, STEP * 2);
}

function env(g: GainNode, t: number, peak: number, attack: number, decay: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function kick(t: number) {
  const o = ctx!.createOscillator();
  const g = ctx!.createGain();
  o.frequency.setValueAtTime(120, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  env(g, t, 0.9, 0.004, 0.32);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + 0.4);
}

function noiseHit(t: number, type: BiquadFilterType, freq: number, peak: number, decay: number) {
  const src = ctx!.createBufferSource();
  src.buffer = noise;
  const f = ctx!.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = ctx!.createGain();
  env(g, t, peak, 0.002, decay);
  src.connect(f).connect(g).connect(master!);
  src.start(t);
  src.stop(t + decay + 0.05);
}

const clap = (t: number) => noiseHit(t, 'bandpass', 1500, 0.35, 0.16);
const hat = (t: number, peak: number) => noiseHit(t, 'highpass', 8000, peak, 0.04);

function bass(f: number, t: number, len: number) {
  const o = ctx!.createOscillator();
  o.type = 'triangle';
  o.frequency.value = f;
  const g = ctx!.createGain();
  env(g, t, 0.32, 0.01, len);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + len + 0.05);
}

function pad(notes: number[], t: number, len: number) {
  const f = ctx!.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 1100;
  const g = ctx!.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.06, t + 0.25);
  g.gain.setValueAtTime(0.06, t + len - 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  f.connect(g).connect(master!);
  for (const m of notes) {
    for (const detune of [-6, 6]) {
      const o = ctx!.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(m);
      o.detune.value = detune;
      o.connect(f);
      o.start(t);
      o.stop(t + len + 0.05);
    }
  }
}
