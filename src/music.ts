// The music, also made in code. Scenes call playMusic() when they start; the same theme just carries on.
// A theme is a function called once per step (a short, fixed slice of time) that plays whatever falls on it.
import type { BossKey } from './battle';
import { context, noise, Out, tone, wake } from './audio';

const MUSIC_KEY = 'mm.music'; // 'off' when muted
const VOLUME = 0.5; // well under the effects
const AHEAD = 0.6; // seconds of music queued up, so a slow frame can't make it stutter
const FADE = 1.2;
const CUT = 0.05; // for cutMusic(): as good as instant, without a click

export type Theme = 'title' | 'waking' | 'climb' | 'dawn' | 'maze' | 'arena' | BossKey;
type Score = { step: number; echo: number; play: (o: Out, i: number) => void }; // step and echo in seconds

const hz = (note: number) => 440 * 2 ** ((note - 69) / 12); // MIDI note numbers: 69 is A4, 12 to an octave
const _ = null; // a rest

// A music-box note.
function bell(o: Out, note: number, vol: number, len = 1.8) {
  tone(o, { f: hz(note), type: 'triangle', len, vol });
  tone(o, { f: hz(note) * 3, type: 'sine', len: len * 0.3, vol: vol * 0.18 });
}

// A held note that swells and fades.
function pad({ ctx, dest, t }: Out, note: number, len: number, vol: number, type: OscillatorType = 'triangle') {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + len * 0.4);
  g.gain.linearRampToValueAtTime(0, t + len);
  g.connect(dest);
  // Two voices a touch out of tune with each other, for a slow shimmer.
  for (const cents of [-5, 5]) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = hz(note);
    osc.detune.value = cents;
    osc.connect(g);
    osc.start(t);
    osc.stop(t + len + 0.02);
  }
}

// ---- Title: a slow, uneasy music-box waltz in A minor ----

const WALTZ: { bass: number; chord: [number, number]; tune: (number | null)[] }[] = [
  { bass: 45, chord: [60, 64], tune: [69, _, 72, _, 76, _] },
  { bass: 41, chord: [57, 60], tune: [77, _, 76, _, 72, _] },
  { bass: 48, chord: [60, 64], tune: [79, _, 76, _, 72, _] },
  { bass: 43, chord: [59, 62], tune: [74, _, _, _, 71, _] },
  { bass: 45, chord: [60, 64], tune: [72, _, 76, _, 81, _] },
  { bass: 50, chord: [57, 65], tune: [77, _, 74, _, 77, _] },
  { bass: 40, chord: [56, 62], tune: [76, _, 71, _, 68, _] },
  { bass: 45, chord: [60, 64], tune: [69, _, _, _, _, _] },
  { bass: 41, chord: [57, 60], tune: [81, _, 77, _, 72, _] },
  { bass: 48, chord: [60, 64], tune: [79, _, 76, _, 72, _] },
  { bass: 50, chord: [57, 65], tune: [77, _, 74, _, 69, _] },
  { bass: 40, chord: [59, 62], tune: [71, _, 76, _, 80, _] },
  { bass: 45, chord: [60, 64], tune: [81, _, _, 79, 76, _] },
  { bass: 41, chord: [57, 60], tune: [77, _, 76, _, 72, _] },
  { bass: 40, chord: [56, 62], tune: [71, _, 74, _, 68, _] },
  { bass: 45, chord: [60, 64], tune: [69, _, _, _, _, _] },
];

function titleScore(): Score {
  return {
    step: 0.31,
    echo: 0.46,
    play: (o, i) => {
      const bar = WALTZ[Math.floor(i / 6) % WALTZ.length];
      const at = i % 6;
      if (at === 0) pad(o, bar.bass + 12, 2.6, 0.1);
      if (at === 2 || at === 4) for (const n of bar.chord) bell(o, n, 0.05, 0.9);
      const n = bar.tune[at];
      if (n !== null) bell(o, n, 0.2);
    },
  };
}

// The same waltz once the hall has split (Phase 10): lower and slower over a heartbeat, with bars where the music box
// runs down and something else answers.
function wakingScore(): Score {
  const DOWN = -5;
  return {
    step: 0.38,
    echo: 0.57,
    play: (o, i) => {
      const n = Math.floor(i / 6);
      const bar = WALTZ[n % WALTZ.length];
      const at = i % 6;
      const failing = n % 4 === 3;
      if (at === 0) {
        pad(o, bar.bass + 12 + DOWN, 3.2, 0.11);
        pad(o, bar.bass + DOWN, 3.2, 0.09, 'sawtooth');
        pad(o, bar.bass + 37 + DOWN, 3.4, failing ? 0.05 : 0.02, 'sine'); // a semitone off, hanging over it
        for (const beat of [0, 0.3]) tone(o, { f: 150, to: 62, type: 'triangle', at: beat, len: 0.17, vol: beat ? 0.18 : 0.26 });
      }
      if ((at === 2 || at === 4) && !failing) for (const c of bar.chord) bell(o, c + DOWN, 0.04, 1);
      if (failing && at === 3) for (const c of [0, 1, 6]) bell(o, bar.bass + 48 + DOWN + c, 0.05, 3);
      const note = bar.tune[at];
      if (note !== null && !(failing && at > 2)) bell(o, note + DOWN, 0.18, 2.4);
    },
  };
}

// The way out: footsteps, and a figure that keeps rising, from hell's crooked notes to a bright chord that waits to resolve.
// 'dawn' is what it resolves into.
const CLIMB: { root: number; notes: number[] }[] = [
  { root: 33, notes: [0, 1, 4, 6] },
  { root: 34, notes: [0, 1, 4, 6] },
  { root: 37, notes: [0, 4, 8, 11] },
  { root: 38, notes: [0, 4, 6, 9] },
  { root: 38, notes: [0, 4, 7, 11] },
  { root: 42, notes: [0, 3, 7, 10] },
  { root: 38, notes: [0, 4, 7, 11] },
  { root: 40, notes: [0, 4, 7, 10] }, // and it stays here until it's cut off
];

function climbScore(): Score {
  return {
    step: 0.22,
    echo: 0.33,
    play: (o, i) => {
      const n = Math.min(CLIMB.length - 1, Math.floor(i / 8));
      const { root, notes } = CLIMB[n];
      const at = i % 8;
      const grow = Math.min(1, 0.45 + i / 90);
      if (at === 0) for (const up of [0, 12, 19]) pad(o, root + up, 2.1, 0.09 * grow, up ? 'triangle' : 'sawtooth');
      if (at % 2 === 0) tone(o, { f: at % 4 ? 130 : 165, to: 55, type: 'triangle', len: 0.14, vol: 0.24 * grow });
      bell(o, root + 24 + notes[at % 4] + 12 * Math.floor(at / 4) + (n > 4 ? 12 : 0), 0.13 * grow, 1.2);
    },
  };
}

// The title's waltz once more, in the major: every C, F and G goes up a semitone, over long warm chords.
function dawnScore(): Score {
  const sunny = (note: number) => note + ([0, 5, 7].includes(note % 12) ? 1 : 0);
  return {
    step: 0.31,
    echo: 0.46,
    play: (o, i) => {
      const bar = WALTZ[Math.floor(i / 6) % WALTZ.length];
      const at = i % 6;
      if (at === 0) for (const n of [bar.bass + 12, ...bar.chord]) pad(o, sunny(n), 2.7, 0.06);
      if (at === 2 || at === 4) for (const n of bar.chord) bell(o, sunny(n), 0.05, 0.9);
      const n = bar.tune[at];
      if (n !== null) for (const [up, vol] of [[0, 0.18], [12, 0.05]]) bell(o, sunny(n) + up, vol, 2.2);
    },
  };
}

// ---- Maze: sparse and eerie, darker every six floors ----

// Lower, more crooked scales as you go down. `heart`: a slow heartbeat. `chill`: a sour note hanging over it all.
const DEPTHS: { root: number; scale: number[]; heart: number; chill: number; rest: number; stars?: boolean; dream?: boolean; hell?: boolean }[] = [
  { root: 57, scale: [0, 2, 3, 5, 7, 8, 10], heart: 0, chill: 0, rest: 0.25 }, // floors 1 to 6: A minor
  { root: 55, scale: [0, 1, 3, 5, 7, 8, 10], heart: 0, chill: 0.02, rest: 0.3 }, // 7 to 12
  { root: 54, scale: [0, 1, 3, 5, 6, 8, 10], heart: 0.22, chill: 0.03, rest: 0.35 }, // 13 to 18
  { root: 52, scale: [0, 1, 3, 4, 6, 8, 11], heart: 0.32, chill: 0.045, rest: 0.4 }, // 19 to 24
  // From here on there's one for each zone of three floors.
  { root: 50, scale: [0, 2, 4, 6, 7, 9, 11], heart: 0, chill: 0.03, rest: 0.3, stars: true }, // 25 to 27: wide open and far too bright, over a clock
  { root: 49, scale: [0, 2, 4, 6, 8, 9, 11], heart: 0, chill: 0.025, rest: 0.45, dream: true }, // 28 to 30: a lullaby that never settles, over slow breathing
  { root: 45, scale: [0, 1, 4, 5, 6, 8, 11], heart: 0.4, chill: 0.02, rest: 0.4, hell: true }, // 31 to 33: low and crooked, with hammers and a far-off choir
];
const UPPER = 4; // how many of them are six floors each
export const depthOf = (floor: number) => Math.min(DEPTHS.length - 1, floor <= UPPER * 6 ? Math.floor((floor - 1) / 6) : UPPER + Math.floor((floor - 1 - UPPER * 6) / 3));

// Phrases, as places in the scale (7 is the first note again, an octave up). They're dealt at random, with silences
// between them, so the maze never quite repeats itself.
const PHRASES: (number | null)[][] = [
  [7, _, _, 4, _, _, 5, _, 4, _, _, _, _, _, _, _],
  [4, _, 5, _, 4, _, _, 2, _, _, 0, _, _, _, _, _],
  [9, _, _, _, 8, _, _, _, 7, _, _, _, 4, _, _, _],
  [2, _, _, 4, _, _, 8, _, _, _, 7, _, _, _, _, _],
  [0, _, 4, _, 7, _, _, _, _, _, 8, _, 7, _, _, _],
  [5, _, _, _, _, _, 4, _, _, _, _, _, _, _, 1, _],
  [11, _, _, _, _, 9, _, _, _, _, 8, _, _, _, _, _],
];

function mazeScore(depth: number): Score {
  const { root, scale, heart, chill, rest, stars, dream, hell } = DEPTHS[depth];
  const note = (at: number) => root + scale[at % 7] + 12 * Math.floor(at / 7);
  let last = -1;
  let phrase: (number | null)[] | null = null;
  let up = 0;
  return {
    step: dream ? 0.62 : 0.5,
    echo: dream ? 0.93 : 0.75,
    play: (o, i) => {
      const at = i % 16;
      if (at === 0) {
        // Never the same phrase twice running, and never two silences.
        const silent = i > 0 && phrase !== null && Math.random() < rest;
        if (silent) phrase = null;
        else {
          let pick = Math.floor(Math.random() * (PHRASES.length - 1));
          if (pick >= last && last >= 0) pick++;
          last = pick;
          phrase = PHRASES[pick];
          up = (depth < 2 || stars) && Math.random() < (stars ? 0.7 : 0.4) ? 12 : 0;
        }
      }
      if (at % 8 === 0) {
        pad(o, root, 5.5, 0.09);
        pad(o, root - 12, 5.5, 0.09);
        pad(o, note(Math.floor(i / 16) % 2 ? 5 : 4), 5.5, 0.05); // the top of the chord leans up and back
        if (chill) pad(o, note(8) + 12, 5.5, chill, 'sine');
      }
      if (at === 0 && Math.random() < 0.5) noise(o, { f: 500, to: 900, type: 'bandpass', q: 3, len: 6, vol: 0.12, attack: 2.5 }); // a draught
      if (heart && at % 4 === 0) for (const beat of [0, 0.28]) tone(o, { f: 150, to: 65, type: 'triangle', at: beat, len: 0.16, vol: beat ? heart * 0.7 : heart });
      if (stars) {
        // `stars`: a clock ticking somewhere below, and now and then a high glint.
        if (at % 2 === 0) noise(o, { f: at % 4 ? 2600 : 3400, type: 'bandpass', q: 9, len: 0.03, vol: at % 4 ? 0.22 : 0.3 });
        if (Math.random() < 0.12) bell(o, note(7 + Math.floor(Math.random() * 7)) + 24, 0.035, 2.8);
      }
      if (dream) {
        // `dream`: something huge breathes in and out, and a cradle rocks between two notes.
        if (at === 0) noise(o, { f: 160, to: 480, type: 'bandpass', q: 1.6, len: 4.2, vol: 0.34, attack: 2.4 });
        if (at === 8) noise(o, { f: 420, to: 130, type: 'bandpass', q: 1.6, len: 4.6, vol: 0.26, attack: 0.7 });
        if (at % 4 === 0) bell(o, note(at % 8 ? 4 : 2) + 12, 0.045, 2.2);
      }
      if (hell) {
        // `hell`: a hammer on iron, chains dragging, and voices sliding down out of tune.
        if (at === 4 || at === 12 || (at === 14 && Math.random() < 0.5)) for (const [f, vol] of [[311, 0.05], [467, 0.035], [833, 0.02]]) tone(o, { f, type: 'triangle', len: 0.5, vol });
        if (at === 6 && Math.random() < 0.6) for (let k = 0; k < 5; k++) noise(o, { f: 3200 + Math.random() * 1500, type: 'bandpass', q: 7, at: k * 0.09, len: 0.05, vol: 0.12 });
        if (at === 8) for (const voice of [4, 6]) tone(o, { f: hz(note(voice) + 12), to: hz(note(voice) + 10.6), type: 'triangle', len: 3.6, vol: 0.035 });
      }
      const n = phrase?.[at] ?? null;
      if (n !== null) bell(o, note(n) + up, 0.15 + Math.random() * 0.05, 2.4);
    },
  };
}

// ---- Bosses: one driving theme in E minor, pitched differently for each ----

const BOSS_SHIFT: Record<BossKey | 'arena', number> = { arena: 4, goblinKing: 0, spiderQueen: 2, lurker: -2, skeletonWarrior: 3, forgeGolem: -3, wraith: 1, mirrorWitch: 5, wizard: -4, timekeeper: -1, sleeper: -6, satan: -5, candleMonk: -1, frostQueen: 4, magmaWyrm: -2 };
const BASS = [0, 0, 12, 0, 0, 12, 0, 1];
const MARCH: { root: number; tune: (number | null)[] }[] = [
  { root: 40, tune: [76, _, _, 79, _, _, 78, _] },
  { root: 40, tune: [76, _, 71, _, _, _, _, _] },
  { root: 36, tune: [72, _, _, 76, _, _, 79, _] },
  { root: 38, tune: [78, _, 74, _, _, _, 75, _] },
  { root: 40, tune: [76, _, _, 79, _, _, 78, _] },
  { root: 40, tune: [76, _, 83, _, _, _, 82, _] },
  { root: 36, tune: [84, _, 83, _, 79, _, 76, _] },
  { root: 47, tune: [78, _, _, _, 75, _, _, _] },
  { root: 45, tune: [81, _, 76, _, 72, _, 76, _] },
  { root: 36, tune: [79, _, 76, _, 72, _, 76, _] },
  { root: 41, tune: [77, _, 72, _, 69, _, 72, _] },
  { root: 47, tune: [75, _, 78, _, 83, _, _, _] },
  { root: 45, tune: [_, _, _, _, _, _, _, _] },
  { root: 36, tune: [_, _, _, _, 72, _, 76, _] },
  { root: 41, tune: [77, _, _, _, 76, _, 72, _] },
  { root: 47, tune: [75, _, 71, _, 75, _, 78, _] },
];

function bossScore(boss: BossKey | 'arena'): Score {
  const shift = BOSS_SHIFT[boss];
  return {
    step: boss === 'wizard' ? 0.185 : boss === 'satan' ? 0.178 : boss === 'sleeper' ? 0.25 : 0.21, // the wizard's is faster, Satan's faster still, the Sleeper's heavier
    echo: 0.315,
    play: (o, i) => {
      const bar = MARCH[Math.floor(i / 8) % MARCH.length];
      const at = i % 8;
      tone(o, { f: hz(bar.root + BASS[at] + shift), type: 'sawtooth', len: 0.19, vol: at % 4 ? 0.1 : 0.14 });
      if (boss === 'arena' && (at === 4 || at === 6 || at === 7)) noise(o, { f: 1500, type: 'bandpass', q: 1.2, len: 0.07, vol: 0.5 }); // the crowd claps along
      if (boss === 'timekeeper' && at % 2 === 0) noise(o, { f: at % 4 ? 2600 : 3600, type: 'bandpass', q: 9, len: 0.03, vol: 0.45 }); // tick, tock
      if (boss === 'sleeper' && i % 16 === 0) noise(o, { f: 180, to: 520, type: 'bandpass', q: 1.5, len: 3.4, vol: 0.4, attack: 1.7 }); // one long breath
      if (boss === 'candleMonk' && i % 32 === 0) for (const f of [bar.root + shift, bar.root + shift + 7, bar.root + shift + 12]) tone(o, { f: hz(f + 12), type: 'triangle', len: 3.2, vol: 0.05 }); // monks, humming
      if (boss === 'frostQueen' && at % 2 === 1) tone(o, { f: hz(bar.root + BASS[at] + shift + 48), type: 'sine', len: 0.25, vol: 0.03 }); // icicles
      if (boss === 'magmaWyrm' && i % 16 === 8) noise(o, { f: 90, to: 320, type: 'bandpass', q: 1, len: 1.4, vol: 0.4, attack: 0.7 }); // the lava heaves
      if (boss === 'satan' && at % 4 === 2) for (const f of [233, 349, 622]) tone(o, { f, type: 'triangle', len: 0.3, vol: 0.05 }); // a hammer on iron
      if (at === 0) pad(o, bar.root + 19 + shift, 1.9, 0.04);
      if (at % 4 === 0) tone(o, { f: 170, to: 50, type: 'triangle', len: 0.15, vol: 0.22 });
      if (at % 4 === 2) noise(o, { f: 2200, to: 900, type: 'bandpass', q: 0.8, len: 0.12, vol: 0.2 });
      if (at % 2) noise(o, { f: 7000, type: 'highpass', len: 0.03, vol: 0.06 });
      const n = bar.tune[at];
      if (n !== null) tone(o, { f: hz(n + shift), len: 0.34, vol: 0.07 });
    },
  };
}

export function compose(theme: Theme, floor = 1): Score {
  return theme === 'title' ? titleScore() : theme === 'waking' ? wakingScore() : theme === 'climb' ? climbScore() : theme === 'dawn' ? dawnScore() : theme === 'maze' ? mazeScore(depthOf(floor)) : bossScore(theme);
}

// The theme's way out: its own volume (for fading) and an echo.
export function stage(ctx: BaseAudioContext, dest: AudioNode, echo: number) {
  const input = ctx.createGain();
  const volume = ctx.createGain();
  volume.gain.value = VOLUME;
  const delay = ctx.createDelay(1);
  delay.delayTime.value = echo;
  const back = ctx.createGain();
  back.gain.value = 0.35;
  const dull = ctx.createBiquadFilter(); // each echo is darker than the last
  dull.frequency.value = 1800;
  input.connect(volume);
  input.connect(delay).connect(dull).connect(back);
  back.connect(delay);
  back.connect(volume);
  volume.connect(dest);
  return { input, volume };
}

// ---- Playing it ----

type Playing = { key: string; score: Score; i: number; next: number } & ReturnType<typeof stage>;
let on = localStorage.getItem(MUSIC_KEY) !== 'off';
let want: { key: string; theme: Theme; floor: number } | null = null;
let now: Playing | null = null;
let fade = FADE;

// Runs several times a second: switches theme if needed, then queues the next few notes.
function pump() {
  const ctx = context();
  if (!ctx || ctx.state !== 'running') return;
  if (now && now.input.context !== ctx) now = null; // it went with the old connection
  const t = ctx.currentTime;
  const next = on ? want : null;
  let start = t + 0.1;
  if (now && now.key !== next?.key) {
    const { volume } = now;
    volume.gain.setValueAtTime(VOLUME, t);
    volume.gain.linearRampToValueAtTime(0, t + fade);
    setTimeout(() => volume.disconnect(), fade * 1000 + 500);
    now = null;
    start = t + fade * 0.6;
    fade = FADE;
  }
  if (!next) return;
  if (!now) {
    const score = compose(next.theme, next.floor);
    now = { key: next.key, score, i: 0, next: start, ...stage(ctx, ctx.destination, score.echo) };
  }
  if (now.next < t) now.next = t + 0.05; // the timer was held up: carry on from here rather than rushing to catch up
  while (now.next < t + AHEAD) {
    now.score.play({ ctx, dest: now.input, t: now.next }, now.i++);
    now.next += now.score.step;
  }
}

export function initMusic() {
  setInterval(pump, 150);
}

// `floor` sets how dark the maze theme is.
export function playMusic(theme: Theme, floor = 1) {
  want = { key: theme === 'maze' ? `maze${depthOf(floor)}` : theme, theme, floor };
}

// Fades out, and stays quiet until the next playMusic().
export function stopMusic() {
  want = null;
}

// Stops dead, mid-note.
export function cutMusic() {
  want = null;
  if (!now) return;
  fade = CUT;
  pump();
}

export const musicOn = () => on;
export const musicLabel = () => `Music: ${on ? 'on' : 'off'}`;

export function toggleMusic() {
  on = !on;
  localStorage.setItem(MUSIC_KEY, on ? 'on' : 'off');
  if (on) wake();
}
