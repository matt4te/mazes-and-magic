// Every sound is made here in code (Web Audio), so there are no audio files to download or license.
// Call play('kill') from a scene. Add a sound by adding a recipe to SOUNDS.

const SOUND_KEY = 'mm.sound'; // 'off' when muted
const VOLUME = 1.3; // the limiter catches the peaks

// Where a recipe plays: kept separate from the live context so recipes can also be rendered offline for testing.
export type Out = { ctx: BaseAudioContext; dest: AudioNode; t: number };

type Tone = { f: number; to?: number; type?: OscillatorType; at?: number; len: number; vol: number };
type Noise = { f: number; to?: number; type?: BiquadFilterType; q?: number; at?: number; len: number; vol: number; attack?: number };

// Phone speakers lose most of what's below 300Hz, so low sounds also need something higher in them.
function envelope({ ctx, dest }: Out, start: number, len: number, vol: number, attack: number) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + attack);
  g.gain.exponentialRampToValueAtTime(vol * 0.03, start + len);
  g.gain.linearRampToValueAtTime(0, start + len + 0.015); // no click at the end
  g.connect(dest);
  return g;
}

function tone(o: Out, { f, to = f, type = 'square', at = 0, len, vol }: Tone) {
  const start = o.t + at;
  const osc = o.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f, start);
  if (to !== f) osc.frequency.exponentialRampToValueAtTime(to, start + len);
  osc.connect(envelope(o, start, len, vol, 0.005));
  osc.start(start);
  osc.stop(start + len + 0.02);
}

let hiss: AudioBuffer | undefined;
function noise(o: Out, { f, to = f, type = 'lowpass', q = 1, at = 0, len, vol, attack = 0.005 }: Noise) {
  if (!hiss) {
    hiss = new AudioBuffer({ length: 44100, sampleRate: 44100 });
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const start = o.t + at;
  const src = o.ctx.createBufferSource();
  src.buffer = hiss;
  src.loop = true;
  const filter = o.ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(f, start);
  if (to !== f) filter.frequency.exponentialRampToValueAtTime(to, start + len);
  src.connect(filter).connect(envelope(o, start, len, vol, attack));
  src.start(start, Math.random() * 0.9);
  src.stop(start + len + 0.02);
}

// Notes played one after another.
function run(o: Out, notes: number[], gap: number, rest: Omit<Tone, 'f'>) {
  notes.forEach((f, i) => tone(o, { ...rest, f, at: (rest.at ?? 0) + i * gap }));
}

// A little random pitch, so sounds you hear constantly don't grate.
const vary = () => 0.94 + Math.random() * 0.12;

// `n` is only used by glide: how many cells it covers.
export const SOUNDS = {
  tap: (o) => tone(o, { f: 660, to: 880, type: 'triangle', len: 0.06, vol: 0.25 }),
  glide: (o, n) => {
    const len = 0.1 + n * 0.05;
    noise(o, { f: 700 * vary(), to: 1700, type: 'bandpass', q: 1.2, len, vol: 0.22, attack: len * 0.25 });
  },
  bump: (o) => {
    tone(o, { f: 240 * vary(), to: 90, type: 'triangle', len: 0.09, vol: 0.4 });
    noise(o, { f: 900, to: 300, len: 0.05, vol: 0.16 });
  },
  kill: (o) => {
    tone(o, { f: 520 * vary(), to: 110, len: 0.16, vol: 0.32 });
    noise(o, { f: 4000, to: 500, len: 0.18, vol: 0.6 });
  },
  gold: (o) => {
    tone(o, { f: 988, at: 0.1, len: 0.07, vol: 0.13 });
    tone(o, { f: 1319, at: 0.17, len: 0.24, vol: 0.13 });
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
} satisfies Record<string, (o: Out, n: number) => void>;

export type Sound = keyof typeof SOUNDS;

let live: { ctx: AudioContext; dest: AudioNode } | undefined;
let wokeAt = -Infinity;
let on = localStorage.getItem(SOUND_KEY) !== 'off';

// Phones keep audio locked until a touch, and iOS locks it again after a call or a spell in the background.
// So every touch checks that it's running.
function wake() {
  if (!on) return;
  if (!live) {
    const ctx = new AudioContext();
    // Keeps a podcast playing, and obeys the iPhone's silent switch.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
    const volume = ctx.createGain();
    volume.gain.value = VOLUME;
    const limiter = ctx.createDynamicsCompressor(); // several sounds at once don't crackle
    volume.connect(limiter).connect(ctx.destination);
    live = { ctx, dest: volume };
  }
  if (live.ctx.state === 'running') return;
  wokeAt = performance.now();
  live.ctx.resume().catch(() => {});
}

// Called once at launch. Listens ahead of Phaser, so the very first tap can already make a sound.
export function initSound() {
  for (const ev of ['pointerup', 'touchend', 'keydown']) window.addEventListener(ev, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) live?.ctx.suspend().catch(() => {});
    else if (live) wake();
  });
}

export function play(name: Sound, n = 1) {
  if (!on || !live) return;
  // While audio is locked, sounds would pile up and all go off at once later. Only the tap that unlocks it may queue one.
  if (live.ctx.state !== 'running' && performance.now() - wokeAt > 400) return;
  SOUNDS[name]({ ...live, t: live.ctx.currentTime }, n);
}

export const soundLabel = () => `Sound: ${on ? 'on' : 'off'}`;

export function toggleSound() {
  on = !on;
  localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
  if (!on) return;
  wake();
  play('tap');
}
