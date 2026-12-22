// Shared screen effects: shake (with its on/off setting) and small helpers that any scene can use.
import Phaser from 'phaser';

const SHAKE_KEY = 'mm.shake'; // 'off' when the player turned it off

let shakeOn = localStorage.getItem(SHAKE_KEY) !== 'off';
export const shakeLabel = () => `Screen shake: ${shakeOn ? 'on' : 'off'}`;

// Turning it on gives a sample.
export function toggleShake(scene: Phaser.Scene) {
  shakeOn = !shakeOn;
  localStorage.setItem(SHAKE_KEY, shakeOn ? 'on' : 'off');
  if (shakeOn) shake(scene, 160, 0.008);
}

// Use this rather than the camera's own shake, so the setting is obeyed. A stronger shake takes over from a weaker one.
export function shake(scene: Phaser.Scene, ms: number, strength: number) {
  if (!shakeOn) return;
  const cam = scene.cameras.main;
  cam.shake(ms, strength, strength > cam.shakeEffect.intensity.x);
}

const IRIS_COLOR = 0x07050d;
const IRIS_REACH = 1500; // farther than any corner of the 720x1280 screen
const IRIS_SIDES = 48;

// A black screen with a round hole at (x, y), whose size goes from one radius to the other.
function iris(scene: Phaser.Scene, x: number, y: number, from: number, to: number, ms: number, depth: number, ease: string, onDone: () => void) {
  const g = scene.add.graphics().setDepth(depth);
  const hole = { r: from };
  const draw = () => {
    g.clear().fillStyle(IRIS_COLOR, 1);
    for (let i = 0; i < IRIS_SIDES; i++) {
      const a = (Math.PI * 2 * i) / IRIS_SIDES;
      const b = (Math.PI * 2 * (i + 1)) / IRIS_SIDES;
      const at = (angle: number, r: number) => [x + Math.cos(angle) * r, y + Math.sin(angle) * r] as const;
      const far = hole.r + IRIS_REACH;
      g.fillTriangle(...at(a, hole.r), ...at(a, far), ...at(b, far));
      g.fillTriangle(...at(a, hole.r), ...at(b, far), ...at(b, hole.r));
    }
  };
  draw();
  scene.tweens.add({
    targets: hole,
    r: to,
    duration: ms,
    ease,
    onUpdate: draw,
    onComplete: () => {
      draw();
      onDone();
    },
  });
  return g;
}

// Closes to black around (x, y) and stays shut, ready for the next scene.
export function irisOut(scene: Phaser.Scene, x: number, y: number, ms: number, depth: number, onDone = () => {}) {
  return iris(scene, x, y, 1100, 0, ms, depth, 'Cubic.easeOut', onDone);
}

// Opens from black around (x, y).
export function irisIn(scene: Phaser.Scene, x: number, y: number, ms: number, depth: number) {
  const g = iris(scene, x, y, 0, IRIS_REACH, ms, depth, 'Cubic.easeIn', () => g.destroy());
  return g;
}

const stops = new WeakMap<Phaser.Scene, Phaser.Time.TimerEvent>();

// Freezes every tween for a blink, to give a blow weight. The longest of overlapping stops wins.
// It runs on the scene clock, so pausing holds it. `create()` must clear it, in case the scene was left mid-stop.
export function hitStop(scene: Phaser.Scene, ms: number) {
  const old = stops.get(scene);
  if (old && old.getRemaining() >= ms) return;
  old?.remove();
  scene.tweens.timeScale = 0;
  stops.set(scene, scene.time.delayedCall(ms, () => clearStop(scene)));
}

export function clearStop(scene: Phaser.Scene) {
  stops.get(scene)?.remove();
  stops.delete(scene);
  scene.tweens.timeScale = 1;
}

export const stopped = (scene: Phaser.Scene) => stops.has(scene);

type Scalable = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform;

// A quick swell. It always settles back to the object's own size, even when pops overlap.
export function pop(scene: Phaser.Scene, obj: Scalable, by = 1.3) {
  if (!obj.active) return;
  const base: number = obj.getData('popBase') ?? obj.scaleX;
  (obj.getData('pop') as Phaser.Tweens.Tween | undefined)?.stop();
  obj.setScale(base).setData('popBase', base);
  obj.setData('pop', scene.tweens.add({ targets: obj, scale: base * by, duration: 80, yoyo: true, ease: 'Sine.easeOut' }));
}

// Sends something to (x, y) along a curve, then destroys it.
export function flyTo(scene: Phaser.Scene, obj: Scalable, x: number, y: number, delay: number, onLand?: () => void) {
  const from = { x: obj.x, y: obj.y };
  const side = (Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * 60);
  const bend = { x: (from.x + x) / 2 + side, y: (from.y + y) / 2 + 40 };
  const path = { t: 0 };
  scene.tweens.add({
    targets: path,
    t: 1,
    delay,
    duration: 420,
    ease: 'Sine.easeIn',
    onUpdate: () => {
      const { t } = path;
      const u = 1 - t;
      obj.setPosition(u * u * from.x + 2 * u * t * bend.x + t * t * x, u * u * from.y + 2 * u * t * bend.y + t * t * y);
    },
    onComplete: () => {
      obj.destroy();
      onLand?.();
    },
  });
}

/** A jagged bolt of lightning through these points, gone in a moment. */
export function zap(scene: Phaser.Scene, points: { x: number; y: number }[], width: number, depth: number) {
  const g = scene.add.graphics().setDepth(depth);
  const path = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const far = Math.hypot(b.x - a.x, b.y - a.y);
    const kinks = Math.max(2, Math.round(far / (width * 5)));
    for (let k = 1; k <= kinks; k++) {
      const off = k === kinks ? 0 : (Math.random() - 0.5) * width * 5;
      path.push({ x: a.x + ((b.x - a.x) * k) / kinks - ((b.y - a.y) / far) * off, y: a.y + ((b.y - a.y) * k) / kinks + ((b.x - a.x) / far) * off });
    }
  }
  for (const [w, color, alpha] of [[3, 0xfff04d, 0.3], [1.4, 0xfff04d, 1], [0.6, 0xffffff, 1]]) {
    g.lineStyle(width * w, color, alpha).beginPath().moveTo(path[0].x, path[0].y);
    for (const p of path.slice(1)) g.lineTo(p.x, p.y);
    g.strokePath();
  }
  scene.tweens.add({ targets: g, alpha: 0, delay: 90, duration: 230, onComplete: () => g.destroy() });
}
