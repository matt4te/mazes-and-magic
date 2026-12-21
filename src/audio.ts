// The one audio connection that sound effects (sound.ts) and music (music.ts) share, and the helpers both build notes from.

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

export function tone(o: Out, { f, to = f, type = 'square', at = 0, len, vol }: Tone) {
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
export function noise(o: Out, { f, to = f, type = 'lowpass', q = 1, at = 0, len, vol, attack = 0.005 }: Noise) {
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
export function run(o: Out, notes: number[], gap: number, rest: Omit<Tone, 'f'>) {
  notes.forEach((f, i) => tone(o, { ...rest, f, at: (rest.at ?? 0) + i * gap }));
}

let ctx: AudioContext | undefined;
let wokeAt = -Infinity;
let wanted: () => boolean = () => true;
let stale = false; // the game has been in the background since this connection was made
let clock: { at: number; t: number } | null = null; // when the last touch came, and what the audio clock said then

// The connection says it's running, but its clock has stood still since the last touch.
function stuck() {
  if (ctx?.state !== 'running') {
    clock = null;
    return false;
  }
  const was = clock;
  clock = { at: performance.now(), t: ctx.currentTime };
  return !!was && clock.at - was.at > 500 && clock.t - was.t < 0.05;
}

// Phones keep audio locked until a touch, and iOS locks it again after a call or a spell in the background.
// So every touch checks that it's running, unless everything is muted. After the background, iOS can also say it's
// running while nothing comes out, so the first touch back starts a new connection. sound.ts and music.ts then
// notice that `context()` has changed and rebuild what they had on the old one.
export function wake() {
  if (!wanted()) return;
  if (ctx && (stale || stuck())) {
    ctx.close().catch(() => {});
    ctx = undefined;
  }
  if (!ctx) {
    stale = false;
    clock = null;
    ctx = new AudioContext();
    // Keeps a podcast playing, and obeys the iPhone's silent switch.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
  }
  if (ctx.state === 'running') return;
  wokeAt = performance.now();
  ctx.resume().catch(() => {});
}

// Called once at launch. Listens ahead of Phaser, so the very first tap can already make a sound.
export function initAudio(isWanted: () => boolean) {
  wanted = isWanted;
  for (const ev of ['pointerup', 'touchend', 'keydown']) window.addEventListener(ev, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !ctx) return;
    stale = true; // silent until the next touch, which is when a phone lets a new connection start
    ctx.suspend().catch(() => {});
  });
}

// Undefined until the first touch, and a new one after the game has been in the background: never keep hold of it.
export const context = () => ctx;

// True for a moment after the tap that unlocks audio, while it's still starting up.
export const waking = () => performance.now() - wokeAt < 400;
