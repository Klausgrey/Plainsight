// The soundtrack: an upbeat dance loop, synthesised live with the Web Audio API (no audio
// files, nothing to license). C - G - Am - F at 126 BPM, eight bars: a four-on-the-floor
// kick, claps on 2 and 4, open hats on the off-beats, a rolling bass and chords that pump
// with the kick. Bars 5 to 8 add a bright arpeggio, and the last bar builds back into the top.
// It only starts when someone asks for it: pressing Cook me or the sound button. Never on
// page load, so a screen reader's first key press stays quiet.

const BPM = 126;
const STEP = 60 / BPM / 4; // a sixteenth note, in seconds
const LOOP = 128; // eight bars of sixteenths
const KEY = 'coc-music'; // localStorage: 'off' when the user muted it

// Chord roots and voicings (MIDI), one bar each.
const BARS = [
  { root: 36, chord: [60, 64, 67] }, // C
  { root: 43, chord: [59, 62, 67] }, // G
  { root: 45, chord: [60, 64, 69] }, // Am
  { root: 41, chord: [60, 65, 69] }, // F
];
// The arpeggio walks the chord and its top note an octave up, one note per sixteenth.
const ARP = [0, 1, 2, 3, 2, 1, 3, 2];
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

// The user's choice. localStorage remembers it between visits. Some privacy settings make
// any storage access throw: then the choice is kept in memory for this visit only.
let mutedHere: boolean | null = null;

export const musicMuted = () => {
  if (mutedHere !== null) return mutedHere;
  try {
    return localStorage.getItem(KEY) === 'off';
  } catch {
    return false;
  }
};

function saveMuted(muted: boolean) {
  mutedHere = muted;
  try {
    localStorage.setItem(KEY, muted ? 'off' : 'on');
  } catch {
    /* storage blocked: memory only */
  }
}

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
  master.gain.setTargetAtTime(0.24, ctx.currentTime, 0.3); // fade in
  emit();
}

export function setMusic(on: boolean) {
  saveMuted(!on);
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

function setup() {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  ctx.onstatechange = emit; // suspended -> running when the browser lets us play
  master = ctx.createGain();
  master.gain.value = 0;
  // A compressor glues the layers together and keeps the peaks from clipping; a high
  // low-pass only takes the fizz off the top, so the loop stays bright.
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -16;
  glue.ratio.value = 4;
  glue.attack.value = 0.005;
  glue.release.value = 0.12;
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 11000;
  master.connect(glue).connect(tone).connect(ctx.destination);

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
  // After a long pause (a hidden tab, a busy main thread) jump to now instead of playing catch-up.
  if (nextAt < ctx.currentTime - 0.2) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.12) {
    play(step % LOOP, nextAt);
    step++;
    nextAt += STEP; // straight sixteenths: no swing, it drives forward
  }
}

function play(s: number, t: number) {
  const bar = BARS[Math.floor(s / 16) % BARS.length];
  const b = s % 16;
  const lastBar = s >= LOOP - 16;

  // Drums. The kick drops out for the last beat of the loop so the build lands on the one.
  if (b % 4 === 0 && !(lastBar && b === 12)) kick(t);
  if (b === 4 || b === 12) clap(t);
  if (lastBar && b >= 8 && b % 2 === 0 && b !== 12) clap(t, 0.12 + (b - 8) * 0.04); // the roll into the top
  if (b % 4 === 2) openHat(t);
  else hat(t, b % 2 ? 0.022 : 0.035);

  // Bass on every off-beat eighth, with an octave jump at the end of the bar.
  if (b % 4 === 2) bass(hz(bar.root + (b === 14 ? 12 : 0)), t, STEP * 1.7);
  if (b === 15) bass(hz(bar.root + 7), t, STEP * 0.9);

  if (b === 0) pad(bar.chord, t, STEP * 16);
  if (s >= 64) pluck(hz(arpNote(bar.chord, s)), t);
  if (s === LOOP - 16) riser(t, STEP * 16);
}

const arpNote = (chord: number[], s: number) => {
  const i = ARP[s % ARP.length];
  return i < chord.length ? chord[i] + 12 : chord[chord.length - 1] + 24;
};

function env(g: GainNode, t: number, peak: number, attack: number, decay: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function kick(t: number) {
  const o = ctx!.createOscillator();
  const g = ctx!.createGain();
  o.frequency.setValueAtTime(160, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.11);
  env(g, t, 1, 0.003, 0.26);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + 0.32);
  noiseHit(t, 'highpass', 3000, 0.1, 0.012); // the click that lets it cut through on phone speakers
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

// Two layered bursts a few milliseconds apart sound like hands, not a single click.
const clap = (t: number, peak = 0.34) => {
  noiseHit(t, 'bandpass', 1700, peak, 0.13);
  noiseHit(t + 0.012, 'bandpass', 1200, peak * 0.6, 0.1);
};
const hat = (t: number, peak: number) => noiseHit(t, 'highpass', 9000, peak, 0.03);
const openHat = (t: number) => noiseHit(t, 'highpass', 7500, 0.07, 0.14);

function bass(f: number, t: number, len: number) {
  const o = ctx!.createOscillator();
  o.type = 'sawtooth';
  o.frequency.value = f;
  // The filter snaps shut on each note: a round, punchy pluck rather than a buzz.
  const lp = ctx!.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 6;
  lp.frequency.setValueAtTime(1400, t);
  lp.frequency.exponentialRampToValueAtTime(260, t + len);
  const g = ctx!.createGain();
  env(g, t, 0.28, 0.005, len);
  o.connect(lp).connect(g).connect(master!);
  o.start(t);
  o.stop(t + len + 0.05);
}

function pad(notes: number[], t: number, len: number) {
  const f = ctx!.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 2600;
  const g = ctx!.createGain();
  // Pumping: the chord ducks on every kick and swells back before the next one.
  const beat = STEP * 4;
  for (let k = 0; k < 4; k++) {
    const at = t + k * beat;
    g.gain.setValueAtTime(0.008, at);
    g.gain.linearRampToValueAtTime(0.055, at + beat * 0.6);
  }
  g.gain.linearRampToValueAtTime(0.0001, t + len);
  f.connect(g).connect(master!);
  for (const m of notes) {
    for (const detune of [-8, 8]) {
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

function pluck(f: number, t: number) {
  const o = ctx!.createOscillator();
  o.type = 'square';
  o.frequency.value = f;
  const lp = ctx!.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(4200, t);
  lp.frequency.exponentialRampToValueAtTime(900, t + 0.12);
  const g = ctx!.createGain();
  env(g, t, 0.045, 0.003, 0.13);
  o.connect(lp).connect(g).connect(master!);
  o.start(t);
  o.stop(t + 0.18);
}

// A filtered noise sweep across the last bar: the "here it comes again" lift.
function riser(t: number, len: number) {
  const src = ctx!.createBufferSource();
  src.buffer = noise;
  src.loop = true; // the noise buffer is one second; the bar is longer
  const f = ctx!.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 2;
  f.frequency.setValueAtTime(500, t);
  f.frequency.exponentialRampToValueAtTime(7000, t + len);
  const g = ctx!.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09, t + len * 0.95);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(f).connect(g).connect(master!);
  src.start(t);
  src.stop(t + len + 0.02);
}
