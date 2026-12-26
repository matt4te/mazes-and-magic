// A short scene played by sprites, which can be cut off at any moment: what it added is cleared away, and nothing of it goes on.
import Phaser from 'phaser';
import { LIGHT, lightScale } from './dungeon';

type Thing = Phaser.GameObjects.GameObject & { setDepth(depth: number): unknown };

export class Act {
  private things: Phaser.GameObjects.GameObject[] = [];
  private tweens: Phaser.Tweens.Tween[] = [];
  private timers: Phaser.Time.TimerEvent[] = [];
  private frames: (() => void)[] = [];

  constructor(readonly scene: Phaser.Scene, private depth: number) {}

  add<T extends Thing>(thing: T, above = 0): T {
    thing.setDepth(this.depth + above);
    this.things.push(thing);
    return thing;
  }

  at(ms: number, go: () => void) {
    this.timers.push(this.scene.time.delayedCall(ms, go));
  }

  tween(config: Phaser.Types.Tweens.TweenBuilderConfig) {
    const t = this.scene.tweens.add(config);
    this.tweens.push(t);
    return t;
  }

  /** On every frame, after everything has moved. */
  each(go: () => void) {
    this.frames.push(go);
    this.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, go);
  }

  /** A pool of light. The scene must have called makeLightTexture(). */
  light(x: number, y: number, radius: number, color: number, alpha: number, above = 0) {
    return this.add(this.scene.add.image(x, y, LIGHT).setScale(lightScale(radius)).setTint(color).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD), above);
  }

  /** Square sparks that fly out and fade. */
  burst(x: number, y: number, colors: number[], count: number, far = 150, above = 3) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const reach = far * (0.5 + Math.random() * 0.5);
      const spark = this.add(this.scene.add.rectangle(x, y, 12, 12, colors[i % colors.length]), above);
      this.tween({ targets: spark, x: x + Math.cos(a) * reach, y: y + Math.sin(a) * reach, alpha: 0, angle: 180, duration: 600, ease: 'Cubic.easeOut' });
    }
  }

  /** Stops the movement, and leaves everything where it is. */
  halt() {
    for (const t of this.timers) t.remove();
    for (const t of this.tweens) t.remove();
    for (const go of this.frames) this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, go);
    this.timers = [];
    this.tweens = [];
    this.frames = [];
  }

  clear() {
    this.halt();
    for (const o of this.things) o.destroy();
    this.things = [];
  }
}
