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
