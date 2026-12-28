// Helpers for Claude's tests in the preview pane. Only dev builds load this file (src/main.ts).
import { changed, STAMP_KEY } from './keep';
import type Phaser from 'phaser';
import { newRun, Run } from './run';

// The pane draws one frame a second when nobody is looking at it, but its timers still run at full speed. So a frame that
// doesn't come in time is made by a timer instead. On a screen that draws normally, this changes nothing.
const LATE_MS = 50; // how long to wait for a real frame before giving up on it
const FRAME_MS = 16; // and between frames, once they come from the timer
let late = LATE_MS;
let last = 0;
const waiting = new Map<number, () => void>(); // how to cancel each frame asked for
const realFrame = window.requestAnimationFrame.bind(window);
const cancelReal = window.cancelAnimationFrame.bind(window);

window.requestAnimationFrame = (callback) => {
  const id = ++last;
  const come = (wait: number) => {
    waiting.get(id)?.();
    late = wait;
    callback(performance.now());
  };
  const frame = realFrame(() => come(LATE_MS));
  const timer = setTimeout(() => come(FRAME_MS), late);
  waiting.set(id, () => {
    waiting.delete(id);
    cancelReal(frame);
    clearTimeout(timer);
  });
  return id;
};
window.cancelAnimationFrame = (id) => waiting.get(id)?.();

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tests reach into private fields
type Any = any;
type Dir = 'N' | 'S' | 'E' | 'W';
const SWIPE_PX = 90;
const MOST_MS = 30_000; // the pane gives up on a script after 45 s

/** `t` in the console. */
export function testTools(game: Phaser.Game) {
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const scene = (key: string): Any => game.scene.getScene(key);
  const maze = () => scene('MazeScene');
  const active = () => game.scene.getScenes(true).map((s) => s.sys.settings.key);

  /** Waits until this is true, and throws if it takes too long, so a test never hangs. */
  async function until(done: () => unknown, ms = 5000) {
    const end = performance.now() + Math.min(ms, MOST_MS);
    while (!done()) {
      if (performance.now() > end) throw new Error(`Waited too long for ${done}. Running: ${active()}`);
      await wait(16);
    }
  }

  /** Starts a scene with nothing else running, and waits until it's up. */
  async function start(key: string, data: object = {}) {
    for (const s of game.scene.getScenes(true)) s.scene.stop();
    await wait(50);
    game.scene.start(key, data);
    await until(() => game.scene.isActive(key));
    await wait(100);
    return scene(key);
  }

  /** Closes the first-meeting cards that are open. */
  const dismiss = () => until(() => (maze().meeting?.tap(), !maze().meeting));

  function touch(type: string, x: number, y: number) {
    const box = game.canvas.getBoundingClientRect();
    const at = { clientX: box.left + (x * box.width) / 720, clientY: box.top + (y * box.height) / 1280 };
    game.canvas.dispatchEvent(new MouseEvent(type, { bubbles: true, ...at, button: 0, buttons: type === 'mouseup' ? 0 : 1 }));
  }

  return {
    wait,
    until,
    scene,
    maze,
    active,
    start,
    dismiss,
    /** Starts a floor, closes its first cards, and holds every monster still unless told not to. */
    async floor(level: number, data: object = {}, still = true) {
      const m = await start('MazeScene', { level, spirit: 'wolf', ...data });
      await dismiss();
      if (still) for (const e of m.enemies) e.wait = 1e9;
      return m;
    },
    /** Starts the boss fight that ends this floor (3, 6, 9...), with a new run's build unless told otherwise. */
    boss: (level: number, data: Partial<Run> = {}) => start('BattleScene', { ...newRun(), spirit: 'wolf', level, atBoss: true, ...data }),
    /** Puts the hero on a cell. */
    async put(x: number, y: number) {
      const m = maze();
      await until(() => !m.moving);
      const at = m.cellCenter(x, y);
      m.px = x;
      m.py = y;
      m.player.setPosition(at.x, at.y);
      m.updateFog(x, y);
      await wait(50);
      await dismiss();
    },
    /** Makes one swipe and waits for the glide to end. */
    async swipe(d: Dir) {
      const m = maze();
      m.swipe(d);
      await until(() => !m.moving || !game.scene.isActive('MazeScene'));
      return { x: m.px, y: m.py, hearts: m.hearts };
    },
    /** A finger that taps here, in game pixels (720 x 1280). */
    async tap(x: number, y: number) {
      touch('mousedown', x, y);
      await wait(40);
      touch('mouseup', x, y);
      await wait(40);
    },
    /** A finger that swipes, held down for `hold` ms at the end. */
    async drag(d: Dir, hold = 0) {
      const [dx, dy] = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }[d];
      touch('mousedown', 360, 640);
      for (let i = 1; i <= 5; i++) {
        await wait(8);
        touch('mousemove', 360 + (dx * SWIPE_PX * i) / 5, 640 + (dy * SWIPE_PX * i) / 5);
      }
      await wait(hold);
      touch('mouseup', 360 + dx * SWIPE_PX, 640 + dy * SWIPE_PX);
    },
    /** Every text on screen. */
    texts() {
      const all: string[] = [];
      const look = (o: Any) => {
        if (o.visible === false || o.alpha === 0) return;
        if (o.type === 'Text' && o.text) all.push(o.text);
        o.list?.forEach(look);
      };
      for (const s of game.scene.getScenes(true)) s.children.list.forEach(look);
      return all;
    },
    /** Keeps your progress before a test; `restore()` puts it back. It survives a reload, and a second call keeps the first. */
    backup() {
      if (!sessionStorage.getItem('t.backup')) sessionStorage.setItem('t.backup', JSON.stringify({ ...localStorage }));
    },
    async restore() {
      const kept = sessionStorage.getItem('t.backup');
      if (!kept) return false;
      for (const s of game.scene.getScenes(true)) s.scene.stop(); // a floor still running would save itself again
      await wait(50);
      const stamp = localStorage.getItem(STAMP_KEY) ?? '0'; // or the copy (src/keep.ts) would count as newer, and undo this
      localStorage.clear();
      for (const [k, v] of Object.entries(JSON.parse(kept) as Record<string, string>)) localStorage.setItem(k, v);
      localStorage.setItem(STAMP_KEY, stamp);
      changed();
      sessionStorage.removeItem('t.backup');
      game.scene.start('TitleScene');
      return true;
    },
  };
}
