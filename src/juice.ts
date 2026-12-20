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
  iris(scene, x, y, 1100, 0, ms, depth, 'Cubic.easeOut', onDone);
}

// Opens from black around (x, y).
export function irisIn(scene: Phaser.Scene, x: number, y: number, ms: number, depth: number) {
  const g = iris(scene, x, y, 0, IRIS_REACH, ms, depth, 'Cubic.easeIn', () => g.destroy());
}
