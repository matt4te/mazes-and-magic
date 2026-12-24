import Phaser from 'phaser';
import { play } from '../sound';
import { READ_FONT } from '../ui';

// What stops a timed game when you leave the app. The game is paused at once, behind a cover that hides the board,
// and the cover counts down when you come back. The maze has its pause menu instead, and boss fights wait for you anyway.

const COUNT_MS = 3000;
const PEEK_MS = 1000;
const PEEK_ALPHA = 0.25;

type Cover = { over: Phaser.Scene; peek: boolean };

export class CoverScene extends Phaser.Scene {
  private cover!: Cover;
  private left = 0;
  private shade!: Phaser.GameObjects.Rectangle;
  private title!: Phaser.GameObjects.Text;
  private count!: Phaser.GameObjects.Text;

  constructor() {
    super('CoverScene');
  }

  init(data: Cover) {
    this.cover = data;
    this.left = COUNT_MS;
  }

  create() {
    this.scene.bringToTop();
    this.shade = this.add.rectangle(360, 640, 720, 1280, 0x07050d);
    this.title = this.add.text(360, 480, 'Get ready...', { fontFamily: READ_FONT, fontSize: '40px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    this.count = this.add.text(360, 640, '', { fontFamily: READ_FONT, fontSize: '160px', color: '#ffd166', fontStyle: 'bold' }).setOrigin(0.5);
    const again = () => (this.left = COUNT_MS); // left once more, mid-count
    this.game.events.on(Phaser.Core.Events.HIDDEN, again);
    this.events.once('shutdown', () => this.game.events.off(Phaser.Core.Events.HIDDEN, again));
  }

  update(_: number, delta: number) {
    const before = this.left;
    this.left -= Math.min(delta, 100); // the first frame back can be a long one
    if (this.left <= 0) {
      this.cover.over.sys.resume();
      this.scene.stop();
      return;
    }
    const n = Math.ceil(this.left / 1000);
    if (n !== Math.ceil(before / 1000)) play('tap');
    const peeking = this.cover.peek && this.left <= PEEK_MS;
    this.shade.setAlpha(peeking ? PEEK_ALPHA : 1);
    this.title.setVisible(!peeking);
    this.count.setText(`${n}`).setAlpha(peeking ? 0.5 : 1);
  }
}

/**
 * From now until the function it returns is called (or the scene ends), leaving the app stops `scene` behind the cover.
 * `peek` shows the board, still frozen, for the last second: only for games where that gives nothing away.
 */
export function coverWhenAway(scene: Phaser.Scene, peek = false) {
  const hide = () => {
    if (!scene.sys.isActive()) return; // covered already
    scene.sys.pause(); // at once: scene.scene.pause() would wait for the next frame, and let a last swipe in
    scene.scene.launch('CoverScene', { over: scene, peek } satisfies Cover);
  };
  const off = () => {
    scene.game.events.off(Phaser.Core.Events.HIDDEN, hide);
    scene.events.off('shutdown', off);
  };
  scene.game.events.on(Phaser.Core.Events.HIDDEN, hide);
  scene.events.once('shutdown', off);
  return off;
}
