// Every sound effect is made here in code (Web Audio), so there are no audio files to download or license.
// Call play('kill') from a scene. Add a sound by adding a recipe to SOUNDS.
import { context, noise, Out, run, tone, wake, waking } from './audio';

const SOUND_KEY = 'mm.sound'; // 'off' when muted
const VOLUME = 1.3; // the limiter catches the peaks
const HEADROOM = 0.6; // after the limiter: leaves room for the music, so the two together don't distort

// A little random pitch, so sounds you hear constantly don't grate.
const vary = () => 0.94 + Math.random() * 0.12;

// `n` is only used by glide (how many cells it covers), coin and step.
export const SOUNDS = {
  tap: (o) => tone(o, { f: 660, to: 880, type: 'triangle', len: 0.06, vol: 0.15 }),
  glide: (o, n) => {
    const len = 0.1 + n * 0.05;
    noise(o, { f: 700 * vary(), to: 1700, type: 'bandpass', q: 1.2, len, vol: 0.22, attack: len * 0.25 });
  },
  // A step through sand: a soft crunch and a sift. You hear a lot of them, so it's quiet.
  wade: (o) => {
    noise(o, { f: 1500 * vary(), to: 500, type: 'bandpass', q: 0.8, len: 0.13, vol: 0.18, attack: 0.03 });
    noise(o, { f: 4200 * vary(), type: 'bandpass', q: 2, at: 0.05, len: 0.06, vol: 0.08 });
  },
  // A step through water: a plop and a spray. As quiet as sand, for the same reason.
  paddle: (o) => {
    tone(o, { f: 260 * vary(), to: 520, type: 'sine', len: 0.08, vol: 0.09 });
    noise(o, { f: 900 * vary(), to: 2600, type: 'bandpass', q: 0.9, len: 0.14, vol: 0.16, attack: 0.02 });
  },
  bump: (o) => {
    tone(o, { f: 240 * vary(), to: 90, type: 'triangle', len: 0.09, vol: 0.26 });
    noise(o, { f: 900, to: 300, len: 0.05, vol: 0.1 });
  },
  kill: (o) => {
    tone(o, { f: 520 * vary(), to: 110, len: 0.16, vol: 0.24 });
    noise(o, { f: 4000, to: 500, len: 0.18, vol: 0.42 });
  },
  gold: (o) => {
    tone(o, { f: 988, at: 0.1, len: 0.07, vol: 0.13 });
    tone(o, { f: 1319, at: 0.17, len: 0.24, vol: 0.13 });
  },
  // The Trader's bell: two rings, each with a bell's off-key overtone.
  bell: (o) => {
    for (const at of [0, 0.16]) {
      tone(o, { f: 1568, at, len: 0.5, vol: 0.15 });
      tone(o, { f: 4327, at, len: 0.18, vol: 0.05 });
    }
  },
  // The Runesmith's hammer, heard as you reach his floor: two taps, far off.
  hammer: (o) => {
    for (const at of [0, 0.34]) {
      tone(o, { f: 1245, at, type: 'triangle', len: 0.22, vol: 0.14 });
      tone(o, { f: 3310, at, len: 0.09, vol: 0.05 });
    }
  },
  // The Twins speak: the same few notes twice, almost together.
  twins: (o) => {
    run(o, [494, 587, 740], 0.11, { type: 'sine', len: 0.3, vol: 0.16 });
    run(o, [622, 740, 932], 0.11, { at: 0.05, type: 'triangle', len: 0.28, vol: 0.09 });
  },
  // The Tinker: two taps on a tin pot, and her torch catches.
  tinker: (o) => {
    for (const [at, f] of [[0, 1180], [0.13, 1480]]) {
      tone(o, { f, at, type: 'triangle', len: 0.16, vol: 0.13 });
      tone(o, { f: f * 2.7, at, len: 0.07, vol: 0.05 });
    }
    noise(o, { f: 1800, to: 4200, type: 'bandpass', q: 1.2, at: 0.3, len: 0.35, vol: 0.4, attack: 0.05 });
  },
  // Her torch eats along the crack, heard over and over.
  weld: (o) => noise(o, { f: 4200 * vary(), to: 2600, type: 'bandpass', q: 1.6, len: 0.12, vol: 0.26 }),
  // It burned through.
  hole: (o) => {
    noise(o, { f: 2200, to: 200, len: 0.26, vol: 0.6 });
    tone(o, { f: 300, to: 70, type: 'triangle', len: 0.24, vol: 0.26 });
  },
  // Two spells spin into one: two tones that rise until they're the same, then a burst.
  fuse: (o) => {
    tone(o, { f: 196, to: 880, type: 'triangle', len: 1.5, vol: 0.15 });
    tone(o, { f: 311, to: 880, type: 'sine', len: 1.5, vol: 0.15 });
    noise(o, { f: 400, to: 5200, type: 'bandpass', q: 1.5, len: 1.5, vol: 0.22, attack: 1.3 });
    noise(o, { f: 3000, to: 200, at: 1.5, len: 0.5, vol: 0.6 });
    run(o, [880, 1109, 1319, 1760], 0.07, { at: 1.52, type: 'triangle', len: 0.6, vol: 0.17 });
  },
  // Their thread snaps.
  snap: (o) => {
    noise(o, { f: 5000, type: 'bandpass', q: 3, len: 0.05, vol: 0.7 });
    tone(o, { f: 880, to: 110, at: 0.03, type: 'triangle', len: 0.4, vol: 0.22 });
  },
  // Petra's hammer lands: a deep thud, then falling rubble.
  smash: (o) => {
    tone(o, { f: 170 * vary(), to: 42, type: 'triangle', len: 0.24, vol: 0.34 });
    noise(o, { f: 1500, to: 180, len: 0.2, vol: 0.5 });
    for (const at of [0.12, 0.19, 0.28]) noise(o, { f: 2400 * vary(), type: 'bandpass', q: 3, at, len: 0.05, vol: 0.22 });
  },
  // The same, far away from you.
  farSmash: (o) => {
    for (const at of [0, 0.32, 0.64]) tone(o, { f: 120, to: 48, at, type: 'triangle', len: 0.22, vol: 0.2 - at * 0.18 });
  },
  // Moose, complaining: up, then a long way down.
  meow: (o) => {
    for (const [type, vol] of [['triangle', 0.2], ['sawtooth', 0.035]] as const) {
      tone(o, { f: 520, to: 880, type, len: 0.16, vol });
      tone(o, { f: 880, to: 430, at: 0.14, type, len: 0.42, vol });
    }
  },
  // And when something touches him.
  hiss: (o) => {
    noise(o, { f: 5200, to: 3400, type: 'bandpass', q: 0.8, len: 0.5, vol: 0.6, attack: 0.03 });
    tone(o, { f: 900, to: 1500, type: 'sawtooth', len: 0.14, vol: 0.07 });
  },
  purr: (o) => {
    for (let i = 0; i < 16; i++) noise(o, { f: 260, type: 'bandpass', q: 1.5, at: i * 0.05, len: 0.04, vol: 0.55 });
  },
  // Gibbz: four slow, heavy steps.
  plod: (o) => {
    for (const [i, at] of [0, 0.3, 0.6, 0.9].entries()) {
      tone(o, { f: i % 2 ? 150 : 180, to: 90, at, type: 'triangle', len: 0.12, vol: 0.26 });
      noise(o, { f: 700, to: 300, at, len: 0.06, vol: 0.14 });
    }
  },
  // Into his shell: a quick scrape, and a hollow knock.
  tuck: (o) => {
    noise(o, { f: 900, to: 2400, type: 'bandpass', q: 1.5, len: 0.09, vol: 0.3 });
    tone(o, { f: 420, to: 300, at: 0.08, type: 'triangle', len: 0.14, vol: 0.3 });
    tone(o, { f: 840, to: 640, at: 0.08, len: 0.05, vol: 0.12 });
  },
  huff: (o) => {
    noise(o, { f: 1400, to: 500, type: 'bandpass', q: 0.8, len: 0.32, vol: 0.55, attack: 0.05 });
    tone(o, { f: 260, to: 150, at: 0.05, type: 'triangle', len: 0.3, vol: 0.18 });
  },
  yawn: (o) => {
    tone(o, { f: 220, to: 400, type: 'triangle', len: 0.4, vol: 0.2 });
    tone(o, { f: 400, to: 150, at: 0.38, type: 'triangle', len: 0.7, vol: 0.2 });
  },
  // Wick hums, and misses the last note.
  hum: (o) => {
    [392, 440, 494, 440, 392, 466].forEach((f, i) => tone(o, { f, to: i === 5 ? f * 0.93 : f, at: i * 0.17, type: 'triangle', len: 0.2, vol: 0.17 }));
  },
  shriek: (o) => {
    tone(o, { f: 700, to: 1900, type: 'triangle', len: 0.16, vol: 0.2 });
    tone(o, { f: 1900, to: 900, at: 0.14, type: 'triangle', len: 0.34, vol: 0.2 });
  },
  giggle: (o) => run(o, [659, 784, 659, 880, 1047], 0.08, { type: 'triangle', len: 0.12, vol: 0.17 }),
  // The golden key: a bright clink as it drops, or as you pick it up.
  key: (o) => {
    run(o, [2093, 2637, 3136], 0.07, { type: 'triangle', len: 0.25, vol: 0.16 });
    noise(o, { f: 5200, type: 'bandpass', q: 4, len: 0.05, vol: 0.4 });
  },
  // The bars hold: a rattle.
  rattle: (o) => {
    for (const at of [0, 0.07, 0.16]) {
      tone(o, { f: 620 * vary(), at, type: 'triangle', len: 0.08, vol: 0.16 });
      noise(o, { f: 3000, type: 'bandpass', q: 3, at, len: 0.04, vol: 0.4 });
    }
  },
  // The lock turns, the bars grind up, and the gold shines.
  unlock: (o) => {
    noise(o, { f: 2200, type: 'bandpass', q: 5, len: 0.06, vol: 0.9 });
    noise(o, { f: 260, to: 520, type: 'bandpass', q: 2, at: 0.1, len: 0.4, vol: 0.7 });
    run(o, [784, 988, 1175, 1568], 0.08, { type: 'triangle', at: 0.4, len: 0.3, vol: 0.18 });
  },
  // A crowd, far off behind a wall: the one thing you can hear of the colosseum.
  cheer: (o) => {
    noise(o, { f: 700, to: 1000, type: 'bandpass', q: 1.4, len: 1.5, vol: 0.2, attack: 0.5 });
    noise(o, { f: 1500, to: 1200, type: 'bandpass', q: 3, at: 0.3, len: 1.1, vol: 0.12, attack: 0.4 });
  },
  // The same crowd, all around you.
  roar: (o) => {
    noise(o, { f: 600, to: 1300, type: 'bandpass', q: 0.8, len: 1.3, vol: 0.75, attack: 0.25 });
    noise(o, { f: 2400, to: 1700, type: 'bandpass', q: 2, at: 0.1, len: 1.1, vol: 0.3, attack: 0.3 });
    for (const f of [196, 247, 294]) tone(o, { f: f * 0.9, to: f * 1.1, type: 'sawtooth', at: 0.1, len: 0.8, vol: 0.05 });
  },
  // He carves a rune: three blows, then it lights up.
  carve: (o) => {
    for (const at of [0, 0.17, 0.34]) {
      tone(o, { f: 1245, at, type: 'triangle', len: 0.2, vol: 0.24 });
      noise(o, { f: 3400, type: 'bandpass', q: 2, at, len: 0.05, vol: 0.45 });
    }
    run(o, [523, 784, 1047, 1568], 0.07, { at: 0.5, type: 'triangle', len: 0.3, vol: 0.16 });
  },
  // Echo or Haste pays for a cast.
  runeGlow: (o) => run(o, [1047, 1568], 0.06, { at: 0.05, type: 'triangle', len: 0.2, vol: 0.13 }),
  // The battle potion: three gulps, then a warm glow.
  drink: (o) => {
    for (const at of [0, 0.13, 0.26]) tone(o, { f: 190, to: 340, at, type: 'triangle', len: 0.09, vol: 0.26 });
    run(o, [440, 659, 880], 0.07, { at: 0.42, type: 'triangle', len: 0.25, vol: 0.16 });
  },
  // The trap kit takes a trap apart: two clicks and a snip.
  disarm: (o) => {
    for (const at of [0, 0.08]) noise(o, { f: 3200, type: 'bandpass', q: 3, at, len: 0.04, vol: 0.5 });
    tone(o, { f: 1480, to: 1100, at: 0.16, type: 'triangle', len: 0.16, vol: 0.2 });
  },
  // A trap goes off and Fojo isn't there: a flick of cloth and a light, rising note. You hear a lot of them, so it's soft.
  sidestep: (o) => {
    noise(o, { f: 900, to: 3000, type: 'bandpass', q: 1, len: 0.12, vol: 0.32, attack: 0.03 });
    tone(o, { f: 740 * vary(), to: 1110, at: 0.05, type: 'triangle', len: 0.12, vol: 0.11 });
  },
  // Fojo's blindfold goes taut: a rubbery twang that wobbles back down.
  twang: (o) => {
    tone(o, { f: 150, to: 520, type: 'sawtooth', len: 0.1, vol: 0.22 });
    for (const [i, f] of [480, 390, 300].entries()) tone(o, { f, to: f * 0.7, at: 0.09 + i * 0.07, type: 'triangle', len: 0.09, vol: 0.2 });
  },
  // A rat takes a gold: a squeak, and the coin's chime falling instead of rising.
  snatch: (o) => {
    tone(o, { f: 1900, to: 2600, type: 'triangle', len: 0.07, vol: 0.2 });
    tone(o, { f: 1319, at: 0.1, len: 0.07, vol: 0.13 });
    tone(o, { f: 880, at: 0.17, len: 0.2, vol: 0.13 });
  },
  hurt: (o) => {
    tone(o, { f: 420, to: 95, type: 'sawtooth', len: 0.32, vol: 0.5 });
    tone(o, { f: 446, to: 100, type: 'square', len: 0.32, vol: 0.22 });
    noise(o, { f: 2500, to: 300, len: 0.14, vol: 0.55 });
  },
  // A ward or shield takes the hit: a clang instead of a thud.
  block: (o) => {
    for (const [f, vol] of [[830, 0.2], [1247, 0.15], [2093, 0.1]]) tone(o, { f, type: 'triangle', len: 0.4, vol });
    noise(o, { f: 5000, type: 'highpass', len: 0.05, vol: 0.25 });
  },
  heal: (o) => run(o, [523, 659, 784], 0.08, { type: 'triangle', len: 0.22, vol: 0.2 }),
  orb: (o) => run(o, [784, 988, 1175, 1568], 0.05, { type: 'triangle', len: 0.2, vol: 0.16 }),
  torch: (o) => {
    noise(o, { f: 350, to: 2600, type: 'bandpass', q: 0.8, len: 0.4, vol: 0.5, attack: 0.1 });
    tone(o, { f: 330, to: 494, type: 'triangle', len: 0.3, vol: 0.14 });
  },
  levelUp: (o) => run(o, [523, 659, 784, 1047, 1319], 0.08, { at: 0.5, len: 0.2, vol: 0.12 }),
  exit: (o) => {
    run(o, [392, 523, 659, 784], 0.09, { type: 'triangle', len: 0.35, vol: 0.19 });
    noise(o, { f: 500, to: 180, len: 0.3, vol: 0.2, attack: 0.05 }); // the door swinging open
  },
  // A footstep on the way down to the next floor. `n` is how far down you are, 0 to 1: each step sounds deeper.
  step: (o, n) => {
    tone(o, { f: 230 - n * 110, to: 80 - n * 25, type: 'triangle', len: 0.1, vol: 0.24 });
    noise(o, { f: 1100 - n * 600, to: 200, len: 0.05, vol: 0.12 });
  },
  // The exit of a boss floor.
  bossDoor: (o) => {
    for (const f of [110, 220, 311]) tone(o, { f, to: f * 0.9, type: 'sawtooth', len: 0.95, vol: 0.14 });
    noise(o, { f: 900, to: 120, len: 0.7, vol: 0.3, attack: 0.15 });
  },
  gameOver: (o) => run(o, [392, 370, 311, 233], 0.24, { type: 'triangle', at: 0.4, len: 0.55, vol: 0.21 }),

  // Spells: each is named after its spell, and spend() plays it when the cast goes off.
  deny: (o) => run(o, [196, 165], 0.08, { len: 0.1, vol: 0.12 }), // a cast that can't do anything
  blast: (o) => {
    tone(o, { f: 900, to: 200, type: 'sawtooth', len: 0.2, vol: 0.3 });
    noise(o, { f: 600, to: 3000, type: 'bandpass', len: 0.2, vol: 0.6 });
  },
  wallBreak: (o) => {
    tone(o, { f: 190, to: 60, type: 'triangle', len: 0.25, vol: 0.4 });
    noise(o, { f: 2800, to: 250, len: 0.35, vol: 0.65 });
    for (const at of [0.09, 0.16, 0.25]) noise(o, { f: 1400 * vary(), type: 'bandpass', q: 3, at, len: 0.06, vol: 0.5 }); // rubble
  },
  reveal: (o) => {
    for (const [i, vol] of [0.2, 0.12, 0.06].entries()) tone(o, { f: 1175, to: 1100, type: 'sine', at: i * 0.28, len: 0.4, vol });
  },
  blink: (o) => {
    tone(o, { f: 1400, to: 250, type: 'triangle', len: 0.13, vol: 0.22 });
    tone(o, { f: 300, to: 1800, type: 'triangle', at: 0.14, len: 0.16, vol: 0.22 });
  },
  freeze: (o) => {
    run(o, [2637, 2093, 2349, 1760], 0.05, { type: 'triangle', len: 0.3, vol: 0.1 });
    noise(o, { f: 6000, to: 2500, type: 'highpass', len: 0.4, vol: 0.2 });
  },
  ward: (o) => {
    for (const f of [294, 441]) tone(o, { f, to: f * 2, type: 'triangle', len: 0.4, vol: 0.17 });
  },
  banish: (o) => {
    tone(o, { f: 1600, to: 160, type: 'sawtooth', len: 0.35, vol: 0.28 });
    tone(o, { f: 1130, to: 113, len: 0.35, vol: 0.1 }); // a tritone under it, so it sounds wrong
  },
  lightning: (o) => {
    noise(o, { f: 7000, to: 1500, type: 'highpass', len: 0.09, vol: 0.45 });
    tone(o, { f: 1800 * vary(), to: 90, type: 'sawtooth', len: 0.16, vol: 0.26 });
    noise(o, { f: 1200, to: 150, at: 0.05, len: 0.4, vol: 0.45 }); // the thunder after it
  },
  ember: (o) => {
    noise(o, { f: 500, to: 2200, type: 'bandpass', q: 0.7, len: 0.35, vol: 0.5, attack: 0.04 });
    for (const at of [0.1, 0.17, 0.22, 0.31]) noise(o, { f: 3500, type: 'highpass', at, len: 0.025, vol: 0.18 }); // crackle
  },
  drain: (o) => {
    for (const at of [0, 0.17]) tone(o, { f: 330, to: 110, type: 'triangle', at, len: 0.15, vol: 0.26 }); // a heartbeat
    tone(o, { f: 466, to: 311, type: 'sawtooth', at: 0.1, len: 0.4, vol: 0.09 });
  },
  thorns: (o) => {
    for (let i = 0; i < 5; i++) noise(o, { f: 900 + i * 350, type: 'bandpass', q: 4, at: i * 0.05, len: 0.07, vol: 0.7 });
    tone(o, { f: 180, to: 420, type: 'sawtooth', len: 0.28, vol: 0.1 });
  },
  hex: (o) => run(o, [622, 587, 622, 554, 587, 523], 0.07, { type: 'sawtooth', len: 0.14, vol: 0.11 }),

  decoy: (o) => {
    noise(o, { f: 500, to: 1600, type: 'bandpass', len: 0.18, vol: 0.5, attack: 0.02 }); // a puff of straw
    run(o, [392, 523, 392], 0.09, { type: 'triangle', at: 0.06, len: 0.14, vol: 0.18 });
  },

  recall: (o) => run(o, [523, 784, 1047], 0.08, { type: 'sine', len: 0.3, vol: 0.2 }), // the mark goes down
  recallBack: (o) => {
    tone(o, { f: 260, to: 1500, type: 'triangle', len: 0.16, vol: 0.22 });
    run(o, [1047, 784, 523], 0.06, { type: 'sine', at: 0.14, len: 0.25, vol: 0.18 });
  },

  gust: (o) => {
    noise(o, { f: 350, to: 1900, type: 'bandpass', q: 1.2, len: 0.4, vol: 0.7, attack: 0.08 });
    noise(o, { f: 2400, to: 500, type: 'bandpass', q: 2, at: 0.2, len: 0.4, vol: 0.35, attack: 0.05 }); // it whistles off down the corridor
  },
  gustCrash: (o) => {
    tone(o, { f: 160, to: 55, type: 'triangle', len: 0.16, vol: 0.4 });
    noise(o, { f: 1200, to: 200, len: 0.12, vol: 0.4 });
  },

  tame: (o) => { // a whistle, and a purr
    run(o, [784, 1175, 988], 0.09, { type: 'sine', len: 0.18, vol: 0.2 });
    tone(o, { f: 95, to: 120, type: 'sawtooth', at: 0.26, len: 0.3, vol: 0.12 });
  },
  pounce: (o) => {
    tone(o, { f: 300, to: 130, type: 'sawtooth', len: 0.16, vol: 0.22 });
    noise(o, { f: 900, to: 2600, type: 'bandpass', len: 0.12, vol: 0.4 });
  },

  swap: (o) => { // two slides that cross
    tone(o, { f: 330, to: 990, type: 'triangle', len: 0.22, vol: 0.2 });
    tone(o, { f: 990, to: 330, type: 'triangle', len: 0.22, vol: 0.2 });
    noise(o, { f: 700, to: 2400, type: 'bandpass', q: 1.5, len: 0.2, vol: 0.35, attack: 0.05 });
    tone(o, { f: 660, type: 'sine', at: 0.2, len: 0.18, vol: 0.16 });
  },

  flare: (o) => { // it's struck, whooshes off and rings
    noise(o, { f: 3000, to: 900, type: 'bandpass', q: 1.2, len: 0.32, vol: 0.5, attack: 0.02 });
    tone(o, { f: 520, to: 1760, type: 'triangle', len: 0.2, vol: 0.2 });
    run(o, [1760, 2349], 0.07, { type: 'sine', at: 0.16, len: 0.45, vol: 0.12 });
  },

  // Warnings. Monsters only make these while you can see them.
  alert: (o) => run(o, [740, 1109], 0.07, { len: 0.12, vol: 0.14 }), // the "!"
  ghost: (o) => {
    for (const f of [587, 601]) tone(o, { f, to: f * 0.7, type: 'sine', len: 0.6, vol: 0.14 });
  },
  haunt: (o) => {
    tone(o, { f: 880, to: 220, type: 'sine', len: 0.7, vol: 0.25 });
    tone(o, { f: 932, to: 233, type: 'triangle', len: 0.7, vol: 0.12 });
    noise(o, { f: 5000, type: 'highpass', len: 0.3, vol: 0.15 });
  },
  windup: (o) => { // the ogre raises its club
    tone(o, { f: 130, to: 290, type: 'sawtooth', len: 0.5, vol: 0.26 });
    tone(o, { f: 137, to: 305, type: 'sawtooth', len: 0.5, vol: 0.18 });
  },
  slam: (o) => {
    tone(o, { f: 260, to: 50, type: 'triangle', len: 0.3, vol: 0.5 });
    noise(o, { f: 1800, to: 150, len: 0.3, vol: 0.7 });
  },
  aim: (o) => run(o, [1480, 1480], 0.08, { len: 0.045, vol: 0.1 }), // a rogue's arm or a slit glows red
  dagger: (o) => noise(o, { f: 1500, to: 5000, type: 'bandpass', q: 2, len: 0.16, vol: 1 }),
  arrow: (o) => {
    tone(o, { f: 392, to: 262, len: 0.1, vol: 0.16 });
    noise(o, { f: 2500, to: 1200, type: 'bandpass', q: 2, len: 0.2, vol: 0.6 });
  },
  spikes: (o) => {
    tone(o, { f: 1900, to: 2800, type: 'triangle', len: 0.22, vol: 0.13 });
    noise(o, { f: 3500, type: 'highpass', len: 0.1, vol: 0.35 });
  },
  smoke: (o) => {
    tone(o, { f: 300, to: 80, type: 'triangle', len: 0.12, vol: 0.4 });
    noise(o, { f: 2200, to: 500, type: 'bandpass', q: 0.6, at: 0.05, len: 0.8, vol: 0.45, attack: 0.06 });
  },

  // The wizard, coming or going: the air shivers.
  shimmer: (o) => run(o, [1397, 1661, 1319, 1865, 1480], 0.06, { type: 'triangle', len: 0.18, vol: 0.12 }),
  fireball: (o) => {
    noise(o, { f: 700, to: 2400, type: 'bandpass', q: 0.8, len: 0.4, vol: 0.6, attack: 0.03 });
    tone(o, { f: 240, to: 90, type: 'sawtooth', len: 0.3, vol: 0.16 });
  },
  // The treasure goblin spots you: a cackle, and the gold jingling in his sack.
  cackle: (o) => {
    run(o, [880, 1175, 932, 1245, 988], 0.055, { type: 'triangle', len: 0.07, vol: 0.2 });
    run(o, [2637, 3136, 2794, 3520], 0.07, { type: 'sine', at: 0.26, len: 0.14, vol: 0.09 });
  },
  // The rat king is hit: an outraged squeal.
  squeal: (o) => {
    tone(o, { f: 1500, to: 2500, type: 'square', len: 0.09, vol: 0.12 });
    tone(o, { f: 2500, to: 1100, type: 'sawtooth', at: 0.09, len: 0.26, vol: 0.16 });
    tone(o, { f: 180, to: 90, type: 'triangle', len: 0.16, vol: 0.35 });
  },
  // You caught him: a small fanfare over spilling coins.
  loot: (o) => {
    run(o, [587, 784, 988, 1175], 0.07, { type: 'triangle', len: 0.28, vol: 0.19 });
    run(o, [2349, 2794, 2637, 3136, 2960], 0.05, { type: 'sine', at: 0.28, len: 0.12, vol: 0.09 });
  },
  // A curse takes hold: a low chord sinks, and something whispers.
  curse: (o) => {
    for (const f of [220, 262, 311]) tone(o, { f, to: f * 0.5, type: 'triangle', len: 0.9, vol: 0.15 });
    noise(o, { f: 2600, to: 900, type: 'bandpass', q: 4, at: 0.1, len: 0.8, vol: 0.35, attack: 0.25 });
  },
  // And lets go: the same chord, rising.
  lifted: (o) => {
    for (const f of [220, 277, 330]) tone(o, { f, to: f * 2, type: 'triangle', len: 0.5, vol: 0.13 });
    run(o, [1319, 1661, 1976], 0.09, { type: 'sine', at: 0.35, len: 0.25, vol: 0.1 });
  },
  // A portal opens or shuts: a rising swirl, with gold ringing inside.
  portal: (o) => {
    noise(o, { f: 400, to: 2600, type: 'bandpass', q: 3, len: 0.7, vol: 0.5, attack: 0.3 });
    for (const f of [294, 440]) tone(o, { f, to: f * 2, type: 'triangle', len: 0.65, vol: 0.14 });
    run(o, [1568, 1976, 2349, 3136], 0.09, { type: 'sine', at: 0.35, len: 0.25, vol: 0.08 });
  },
  // One coin in the hoard. `n` is how many you've had on this glide: each rings higher.
  coin: (o, n) => {
    const f = 988 * 2 ** (Math.min(n, 9) / 6);
    tone(o, { f, len: 0.05, vol: 0.1 });
    tone(o, { f: f * 1.335, at: 0.05, len: 0.14, vol: 0.1 });
  },
  // A necromancer calls something back: a low, wrong chord swelling up.
  raise: (o) => {
    for (const f of [147, 208, 311]) tone(o, { f: f * 0.8, to: f, type: 'triangle', at: 0.12, len: 0.6, vol: 0.18 });
    noise(o, { f: 300, to: 1400, type: 'bandpass', q: 2, at: 0.1, len: 0.6, vol: 0.4, attack: 0.3 });
  },
  // A moth makes off with your light: a flutter, and a chime running down.
  lampOut: (o) => {
    for (let i = 0; i < 5; i++) noise(o, { f: 1800 + i * 200, type: 'bandpass', q: 2, at: i * 0.05, len: 0.035, vol: 0.5 });
    run(o, [1319, 988, 740, 494, 330], 0.08, { type: 'sine', at: 0.05, len: 0.3, vol: 0.18 });
  },
  lampBack: (o) => run(o, [494, 740, 988, 1319, 1976], 0.06, { type: 'triangle', len: 0.3, vol: 0.17 }),
  // A door that isn't one snaps shut on you.
  bite: (o) => {
    tone(o, { f: 170, to: 48, type: 'sawtooth', len: 0.26, vol: 0.42 });
    for (const at of [0, 0.09]) noise(o, { f: 3200, to: 700, at, len: 0.07, vol: 0.75 });
    noise(o, { f: 1500, to: 200, at: 0.22, len: 0.35, vol: 0.4 }); // and crumbles
  },
  // The Outcast's rat: a sniff on the way, and the cheese going down.
  sniff: (o) => {
    for (const at of [0, 0.13]) noise(o, { f: 2600, to: 3800, type: 'bandpass', q: 2, at, len: 0.07, vol: 0.22, attack: 0.03 });
  },
  munch: (o) => {
    for (const at of [0, 0.15, 0.3]) {
      noise(o, { f: 1900 * vary(), to: 600, at, len: 0.08, vol: 0.5 });
      tone(o, { f: 210, to: 120, at, type: 'triangle', len: 0.07, vol: 0.22 });
    }
  },
  // A firefly caught: `n` is how many you had, and each rings a little higher.
  firefly: (o, n) => run(o, [784, 1175].map((f) => f * 2 ** (Math.min(n, 12) / 12)), 0.05, { type: 'triangle', len: 0.18, vol: 0.18 }),
  sting: (o) => {
    tone(o, { f: 210, to: 260, type: 'sawtooth', len: 0.2, vol: 0.2 });
    tone(o, { f: 1700, to: 500, at: 0.12, type: 'square', len: 0.12, vol: 0.12 });
  },
  // A gargoyle drags itself a step closer.
  scrape: (o) => {
    noise(o, { f: 900 * vary(), to: 420, type: 'bandpass', q: 3, len: 0.24, vol: 0.6, attack: 0.05 });
    tone(o, { f: 95, to: 70, type: 'sawtooth', len: 0.2, vol: 0.08 });
  },
  crumble: (o) => {
    for (let i = 0; i < 7; i++) noise(o, { f: 1500 * vary() - i * 120, type: 'bandpass', q: 1.6, at: i * 0.045 * vary(), len: 0.08, vol: 0.75 });
    tone(o, { f: 150, to: 45, type: 'triangle', len: 0.3, vol: 0.3 });
  },
  // The walls move: stone grinding under three notes that slide out of tune.
  runeShift: (o) => {
    for (const f of [392, 494, 622]) tone(o, { f, to: f * 1.19, type: 'triangle', len: 0.7, vol: 0.12 });
    noise(o, { f: 240, to: 620, type: 'bandpass', q: 1.4, len: 0.75, vol: 1, attack: 0.15 });
    tone(o, { f: 70, to: 50, type: 'sawtooth', at: 0.1, len: 0.6, vol: 0.12 });
  },
  // A flame vent erupts: a whoosh over a low thump. It repeats on a beat, so it's kept soft.
  vent: (o) => {
    noise(o, { f: 400, to: 1500, type: 'bandpass', q: 0.7, len: 0.5, vol: 0.4, attack: 0.05 });
    tone(o, { f: 130 * vary(), to: 55, type: 'triangle', len: 0.25, vol: 0.22 });
  },
  // Caught in a web: a sticky pluck, then threads snapping.
  web: (o) => {
    tone(o, { f: 520, to: 180, type: 'triangle', len: 0.18, vol: 0.3 });
    for (const at of [0.04, 0.09, 0.15]) noise(o, { f: 2600 * vary(), type: 'bandpass', q: 5, at, len: 0.04, vol: 0.7 });
  },

  // Boss fights. Spells sound the same as in the maze, except that Banish has to charge first.
  staff: (o) => {
    noise(o, { f: 900, to: 2600, type: 'bandpass', q: 1.5, len: 0.16, vol: 0.9 });
    tone(o, { f: 440, to: 660, type: 'triangle', len: 0.14, vol: 0.2 });
  },
  charge: (o) => {
    for (const f of [220, 311]) tone(o, { f, to: f * 4, type: 'sawtooth', len: 0.6, vol: 0.12 });
  },
  strike: (o) => {
    tone(o, { f: 330 * vary(), to: 80, type: 'triangle', len: 0.18, vol: 0.4 });
    noise(o, { f: 3200, to: 400, len: 0.16, vol: 0.55 });
  },
  bigStrike: (o) => {
    tone(o, { f: 420, to: 60, len: 0.35, vol: 0.3 });
    noise(o, { f: 5000, to: 250, len: 0.4, vol: 0.7 });
    run(o, [1568, 2093], 0.06, { type: 'triangle', len: 0.25, vol: 0.12 });
  },
  burn: (o) => noise(o, { f: 2600, to: 900, type: 'bandpass', q: 0.8, len: 0.3, vol: 0.5 }),
  shatter: (o) => {
    run(o, [2349, 1865, 2637, 1568], 0.03, { type: 'triangle', len: 0.16, vol: 0.12 });
    noise(o, { f: 4000, type: 'highpass', len: 0.2, vol: 0.3 });
  },
  lunge: (o) => noise(o, { f: 300, to: 1600, type: 'bandpass', q: 1.2, len: 0.28, vol: 0.7, attack: 0.15 }),
  // Every boss's windup sounds the same, so you learn to dread it: three rising drums under a growl.
  bossWindup: (o) => {
    for (const [i, f] of [150, 180, 215].entries()) {
      tone(o, { f, to: f * 0.5, type: 'triangle', at: i * 0.22, len: 0.2, vol: 0.28 });
      noise(o, { f: 900, to: 300, at: i * 0.22, len: 0.08, vol: 0.3 });
    }
    tone(o, { f: 110, to: 330, type: 'sawtooth', len: 0.8, vol: 0.11 });
  },
  vanish: (o) => {
    tone(o, { f: 740, to: 185, type: 'sine', len: 0.7, vol: 0.16 });
    noise(o, { f: 2400, to: 400, type: 'bandpass', q: 1, len: 0.7, vol: 0.35, attack: 0.1 });
  },
  bigHurt: (o) => {
    tone(o, { f: 360, to: 50, type: 'sawtooth', len: 0.55, vol: 0.5 });
    noise(o, { f: 3000, to: 150, len: 0.45, vol: 0.75 });
  },
  lock: (o) => {
    run(o, [1245, 932, 622], 0.08, { type: 'triangle', len: 0.2, vol: 0.17 });
    noise(o, { f: 2200, type: 'bandpass', q: 5, at: 0.26, len: 0.06, vol: 0.9 }); // the click
  },
  bossFall: (o) => {
    tone(o, { f: 300, to: 45, type: 'sawtooth', len: 0.7, vol: 0.28 });
    noise(o, { f: 1600, to: 120, at: 0.4, len: 0.45, vol: 0.7 });
  },
  shards: (o) => run(o, [1175, 1397, 1760, 2093, 2637], 0.09, { type: 'triangle', len: 0.22, vol: 0.12 }),
  victory: (o) => {
    run(o, [523, 523, 523, 698], 0.13, { len: 0.16, vol: 0.12 });
    for (const f of [523, 698, 880, 1047]) tone(o, { f, type: 'triangle', at: 0.54, len: 0.8, vol: 0.1 });
  },
  glass: (o) => {
    run(o, [1760, 2217, 2637], 0.06, { type: 'sine', len: 0.35, vol: 0.12 });
    noise(o, { f: 7000, type: 'highpass', len: 0.12, vol: 0.2 });
  },
  // A gate swings open and falls shut behind you.
  gate: (o) => {
    tone(o, { f: 520 * vary(), to: 700, type: 'triangle', len: 0.05, vol: 0.1 });
    tone(o, { f: 300, to: 210, type: 'triangle', at: 0.1, len: 0.09, vol: 0.14 });
    noise(o, { f: 2600, to: 1200, at: 0.1, len: 0.05, vol: 0.08 });
  },
  // A blow that armor turned aside.
  clang: (o) => {
    for (const f of [890, 1330, 2110]) tone(o, { f, type: 'triangle', len: 0.2, vol: 0.13 });
    noise(o, { f: 4000, type: 'bandpass', q: 2, len: 0.05, vol: 0.5 });
  },
  venom: (o) => {
    tone(o, { f: 330, to: 140, type: 'sine', len: 0.18, vol: 0.3 });
    tone(o, { f: 520, to: 210, type: 'sine', at: 0.09, len: 0.16, vol: 0.2 });
    noise(o, { f: 2600, to: 900, type: 'bandpass', q: 3, len: 0.22, vol: 0.4 });
  },
  // Each boss's voice, named after it: heard as it strides in (and when the Skeleton Warrior gets back up).
  goblinKing: (o) => {
    tone(o, { f: 160, to: 290, type: 'sawtooth', len: 0.25, vol: 0.28 });
    tone(o, { f: 290, to: 95, type: 'sawtooth', at: 0.22, len: 0.5, vol: 0.3 });
    noise(o, { f: 900, to: 400, type: 'bandpass', q: 2, at: 0.1, len: 0.5, vol: 0.6 });
  },
  // Clicking legs, then a hiss.
  spiderQueen: (o) => {
    for (let i = 0; i < 8; i++) noise(o, { f: 3600 * vary(), type: 'bandpass', q: 9, at: i * 0.045, len: 0.03, vol: 1 });
    noise(o, { f: 4200, to: 7000, type: 'highpass', at: 0.32, len: 0.5, vol: 0.4, attack: 0.1 });
    tone(o, { f: 370, to: 185, type: 'sawtooth', at: 0.32, len: 0.5, vol: 0.12 });
  },
  lurker: (o) => {
    noise(o, { f: 5500, to: 2500, type: 'bandpass', q: 1.5, len: 0.7, vol: 0.5, attack: 0.25 });
    tone(o, { f: 311, to: 294, type: 'sine', len: 0.7, vol: 0.14 });
  },
  skeletonWarrior: (o) => {
    for (let i = 0; i < 7; i++) noise(o, { f: 1300 * vary(), type: 'bandpass', q: 7, at: i * 0.07, len: 0.05, vol: 1 }); // rattling bones
    tone(o, { f: 196, to: 98, type: 'sawtooth', at: 0.3, len: 0.5, vol: 0.2 });
  },
  // Two hammer blows and a furnace roar.
  forgeGolem: (o) => {
    for (const at of [0, 0.22]) {
      for (const f of [523, 787, 1210]) tone(o, { f, type: 'square', at, len: 0.16, vol: 0.07 });
      tone(o, { f: 120, to: 45, type: 'triangle', at, len: 0.22, vol: 0.4 });
    }
    noise(o, { f: 300, to: 1100, type: 'bandpass', q: 1, at: 0.4, len: 0.6, vol: 0.6, attack: 0.2 });
    tone(o, { f: 73, to: 55, type: 'sawtooth', at: 0.4, len: 0.6, vol: 0.2 });
  },
  wraith: (o) => {
    for (const f of [466, 494, 698]) {
      tone(o, { f, to: f * 1.5, type: 'sine', len: 0.45, vol: 0.11 });
      tone(o, { f: f * 1.5, to: f * 0.6, type: 'sine', at: 0.4, len: 0.6, vol: 0.11 });
    }
  },
  // A rising chime, and the same notes falling back.
  mirrorWitch: (o) => {
    [988, 1245, 1480, 1976].forEach((f, i) => {
      tone(o, { f, type: 'sine', at: i * 0.09, len: 0.4, vol: 0.13 });
      tone(o, { f: f / 2, type: 'triangle', at: 0.75 - i * 0.09, len: 0.4, vol: 0.13 });
    });
    noise(o, { f: 6500, type: 'highpass', at: 0.3, len: 0.35, vol: 0.2, attack: 0.1 });
  },
  // A slow, sinking laugh over a low chord.
  wizard: (o) => {
    [247, 220, 196, 165].forEach((f, i) => tone(o, { f, to: f * 0.75, type: 'sawtooth', at: i * 0.17, len: 0.15, vol: 0.26 }));
    for (const f of [82, 98, 117]) tone(o, { f, type: 'sawtooth', at: 0.1, len: 0.95, vol: 0.12 });
  },
  // A run of ticks, then a great bell.
  timekeeper: (o) => {
    for (let i = 0; i < 4; i++) noise(o, { f: i % 2 ? 2400 : 3400, type: 'bandpass', q: 8, at: i * 0.13, len: 0.04, vol: 0.9 });
    for (const [f, vol] of [[110, 0.3], [221, 0.16], [331, 0.1], [553, 0.06]]) tone(o, { f, type: 'sine', at: 0.52, len: 1.3, vol });
  },
  // A snore that could move a mountain.
  sleeper: (o) => {
    noise(o, { f: 130, to: 420, type: 'bandpass', q: 2, len: 0.9, vol: 1, attack: 0.6 });
    tone(o, { f: 52, to: 78, type: 'sawtooth', len: 0.8, vol: 0.2 });
    noise(o, { f: 700, to: 220, type: 'bandpass', q: 1.5, at: 0.95, len: 0.8, vol: 0.5, attack: 0.15 });
  },
  // It wakes: a rumble that opens into a roar.
  wakeRoar: (o) => {
    tone(o, { f: 45, to: 170, type: 'sawtooth', len: 0.45, vol: 0.34 });
    for (const f of [170, 180, 254]) tone(o, { f, to: f * 0.4, type: 'sawtooth', at: 0.4, len: 1, vol: 0.2 });
    noise(o, { f: 500, to: 1600, type: 'bandpass', q: 0.8, at: 0.35, len: 1, vol: 0.9, attack: 0.15 });
  },
  // A laugh from the bottom of a pit.
  satan: (o) => {
    for (const [i, f] of [118, 110, 98, 84].entries()) {
      tone(o, { f, to: f * 0.72, type: 'sawtooth', at: i * 0.2, len: 0.17, vol: 0.32 });
      noise(o, { f: 420 - i * 50, type: 'bandpass', q: 2, at: i * 0.2, len: 0.15, vol: 0.6 });
    }
    noise(o, { f: 200, to: 1400, type: 'bandpass', q: 0.8, at: 0.8, len: 0.7, vol: 0.5, attack: 0.3 });
  },
  // A low hum in fifths, and a candle catching.
  candleMonk: (o) => {
    for (const f of [98, 147, 196]) tone(o, { f, to: f * 0.97, type: 'sawtooth', len: 1, vol: 0.13 });
    noise(o, { f: 500, to: 3000, type: 'bandpass', q: 1, at: 0.65, len: 0.35, vol: 0.5, attack: 0.08 });
  },
  // A cold little laugh, and ice creaking after it.
  frostQueen: (o) => {
    [1175, 1047, 1175, 880].forEach((f, i) => tone(o, { f, to: f * 0.92, type: 'triangle', at: i * 0.12, len: 0.12, vol: 0.2 }));
    noise(o, { f: 5200, to: 1800, type: 'bandpass', q: 3, at: 0.45, len: 0.55, vol: 0.5, attack: 0.2 });
    tone(o, { f: 2349, to: 1760, type: 'sine', at: 0.5, len: 0.5, vol: 0.08 });
  },
  // Rock grinding, then a roar with bubbles in it.
  magmaWyrm: (o) => {
    tone(o, { f: 60, to: 150, type: 'sawtooth', len: 0.4, vol: 0.3 });
    for (const f of [150, 159]) tone(o, { f, to: f * 0.4, type: 'sawtooth', at: 0.35, len: 0.8, vol: 0.2 });
    noise(o, { f: 400, to: 1300, type: 'bandpass', q: 0.9, at: 0.3, len: 0.8, vol: 0.8, attack: 0.15 });
    for (let i = 0; i < 4; i++) tone(o, { f: 190 * vary(), to: 330, type: 'sine', at: 0.9 + i * 0.09, len: 0.08, vol: 0.2 });
  },
  candle: (o) => noise(o, { f: 700, to: 3400, type: 'bandpass', q: 1.2, len: 0.22, vol: 0.45, attack: 0.05 }),
  snuff: (o) => {
    noise(o, { f: 5000, to: 1500, type: 'highpass', len: 0.22, vol: 0.25 });
    tone(o, { f: 440, to: 220, type: 'sine', len: 0.1, vol: 0.12 });
  },
  // Into the lava, or something hitting it.
  splash: (o) => {
    noise(o, { f: 900, to: 200, type: 'bandpass', q: 0.8, len: 0.45, vol: 0.8 });
    for (let i = 0; i < 3; i++) tone(o, { f: 160 * vary(), to: 290, type: 'sine', at: 0.15 + i * 0.1, len: 0.09, vol: 0.2 });
  },
  // He holds out his hand: a sweet chord with one wrong note in it.
  bargain: (o) => run(o, [294, 370, 440, 622], 0.11, { type: 'triangle', len: 0.7, vol: 0.15 }),
  // The deal is struck: a stamp, and a chain pulled tight.
  dealt: (o) => {
    tone(o, { f: 130, to: 45, type: 'triangle', len: 0.35, vol: 0.4 });
    for (let i = 0; i < 6; i++) noise(o, { f: 2600 + i * 260, type: 'bandpass', q: 6, at: 0.14 + i * 0.05, len: 0.05, vol: 0.5 });
  },
  // And sinks back: three falling notes and a long breath out.
  slumber: (o) => {
    [523, 392, 311].forEach((f, i) => tone(o, { f, to: f * 0.94, type: 'triangle', at: i * 0.2, len: 0.55, vol: 0.16 }));
    noise(o, { f: 600, to: 160, type: 'bandpass', q: 1.2, at: 0.2, len: 1, vol: 0.5, attack: 0.3 });
  },
  tick: (o) => {
    noise(o, { f: 3400, type: 'bandpass', q: 8, len: 0.04, vol: 0.9 });
    noise(o, { f: 2400, type: 'bandpass', q: 8, at: 0.16, len: 0.04, vol: 0.9 });
  },
  // The clock strikes: everything on it comes at once.
  toll: (o) => {
    for (const at of [0, 0.22]) for (const [f, vol] of [[98, 0.28], [196, 0.18], [294, 0.1], [494, 0.06]]) tone(o, { f, type: 'sine', at, len: 1, vol });
  },
  shapeshift: (o) => {
    for (const f of [220, 277, 330]) tone(o, { f, to: f * 3, type: 'sine', len: 0.5, vol: 0.13 });
    noise(o, { f: 500, to: 5000, type: 'bandpass', q: 2, len: 0.5, vol: 0.5, attack: 0.3 });
  },
  formBreak: (o) => {
    run(o, [1568, 1245, 932, 622], 0.05, { type: 'triangle', len: 0.2, vol: 0.18 });
    noise(o, { f: 6000, to: 900, type: 'bandpass', q: 1, len: 0.4, vol: 0.7 });
  },
  // The ground shaking, for about as long as `n` seconds.
  quake: (o, n) => {
    noise(o, { f: 260, to: 120, len: n, vol: 1, attack: n * 0.3 });
    for (let at = 0; at < n; at += 0.11) noise(o, { f: 500 * vary(), type: 'bandpass', q: 3, at: at + Math.random() * 0.05, len: 0.09, vol: 0.5 });
    tone(o, { f: 82, to: 55, type: 'sawtooth', len: n, vol: 0.14 });
  },
  // A hellhound has your scent.
  howl: (o) => {
    for (const [f, vol] of [[290, 0.22], [297, 0.12]]) {
      tone(o, { f, to: f * 1.9, type: 'sawtooth', len: 0.26, vol });
      tone(o, { f: f * 1.9, to: f * 1.45, type: 'sawtooth', at: 0.25, len: 0.6, vol });
    }
    noise(o, { f: 900, to: 600, type: 'bandpass', q: 3, at: 0.1, len: 0.7, vol: 0.2, attack: 0.2 });
  },
  // It crouches to spring.
  growl: (o) => {
    for (let i = 0; i < 7; i++) tone(o, { f: 88 + (i % 2) * 14, type: 'sawtooth', at: i * 0.05, len: 0.05, vol: 0.3 });
  },
  yelp: (o) => {
    tone(o, { f: 620, to: 1150, type: 'sawtooth', len: 0.08, vol: 0.24 });
    tone(o, { f: 1100, to: 480, type: 'sawtooth', at: 0.09, len: 0.16, vol: 0.2 });
  },
  // Brimstone heating up under someone.
  sizzle: (o) => noise(o, { f: 1800, to: 5200, type: 'bandpass', q: 1.2, len: 1.1, vol: 0.3, attack: 0.6 }),
  // The light going out of the world.
  eclipse: (o) => {
    for (const f of [392, 415, 587]) tone(o, { f, to: f / 4, type: 'triangle', len: 1.6, vol: 0.13 });
    noise(o, { f: 3000, to: 200, type: 'bandpass', q: 1, len: 1.6, vol: 0.4, attack: 0.6 });
  },
  // The bell in the village, once.
  villageBell: (o) => {
    for (const [f, len, vol] of [[523, 2.2, 0.2], [1052, 1.6, 0.12], [1245, 1.2, 0.08], [2110, 0.6, 0.06]]) tone(o, { f, type: 'triangle', len, vol });
    noise(o, { f: 3000, type: 'bandpass', q: 2, len: 0.04, vol: 0.3 });
  },
  // Wind over the hills, in the opening. Called again and again, so it overlaps itself.
  wind: (o) => {
    noise(o, { f: 420, to: 760 * vary(), type: 'bandpass', q: 3, len: 4.4, vol: 0.9, attack: 1.8 });
    noise(o, { f: 1100 * vary(), to: 700, type: 'bandpass', q: 7, at: 0.7, len: 3.2, vol: 0.5, attack: 1.4 });
  },
  // Stone tearing open, and cold light behind it.
  rift: (o) => {
    for (let i = 0; i < 9; i++) noise(o, { f: 1700 * vary() - i * 90, type: 'bandpass', q: 2, at: i * 0.06 * vary(), len: 0.07, vol: 0.9 });
    tone(o, { f: 190, to: 48, type: 'sawtooth', len: 0.6, vol: 0.3 });
    for (const f of [831, 880, 1245]) tone(o, { f, to: f * 1.01, type: 'sine', at: 0.4, len: 1.8, vol: 0.08 });
  },
} satisfies Record<string, (o: Out, n: number) => void>;

export type Sound = keyof typeof SOUNDS;

let dest: AudioNode | undefined;
let on = localStorage.getItem(SOUND_KEY) !== 'off';

export function play(name: Sound, n = 1) {
  const ctx = context();
  if (!on || !ctx) return;
  // While audio is locked, sounds would pile up and all go off at once later. Only the tap that unlocks it may queue one.
  if (ctx.state !== 'running' && !waking()) return;
  if (dest?.context !== ctx) {
    const volume = ctx.createGain();
    volume.gain.value = VOLUME;
    const headroom = ctx.createGain();
    headroom.gain.value = HEADROOM;
    volume.connect(ctx.createDynamicsCompressor()).connect(headroom).connect(ctx.destination); // a limiter, so several sounds at once don't crackle
    dest = volume;
  }
  SOUNDS[name]({ ctx, dest: dest!, t: ctx.currentTime }, n);
}

export const soundOn = () => on;
export const soundLabel = () => `Sound: ${on ? 'on' : 'off'}`;

export function toggleSound() {
  on = !on;
  localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
  if (!on) return;
  wake();
  play('tap');
}
