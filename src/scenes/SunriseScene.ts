import Phaser from 'phaser';
import { bossName, foeOf, WEAPONS } from '../battle';
import { confetti, CRACK, DARK_DAWN, DARK_SUN_Y, DOOR, HERO_X, HERO_Y, hopForJoy, paintCrack, paintDawn, setDawn, SUN } from '../dawnArt';
import { clearStop, shake } from '../juice';
import { playMusic, stopMusic } from '../music';
import { deepWins, Run } from '../run';
import { openRunEnd } from '../runEnd';
import { play } from '../sound';
import { heroes, makeSpriteTextures, savedHero, starKey } from '../sprites';
import { tellStory } from '../story';
import { TITLE_PX } from '../titleArt';
import { READ_FONT, skipButton } from '../ui';
import { heroLook, wearStarlight } from '../unlock';

// The true ending of a deep run, second half: UnlockScene run backwards. The black sun slides away, the crack in the
// world closes, and this time the morning stays. Then HomeScene has the rest of the story, and it comes back here (`after`)
// for the shards. The first time, the heroes turn to starlight too.

const LINES = [
  'Far below, the gate stays shut. Nothing sleeps on it now, and nothing needs to.',
  'You think of the writing on the walls. He stole the morning, and never told a soul the reason. Nobody had time to ask.',
];

const CRACK_FRAME_MS = 80;

const DEPTH_DARK = 1; // under the hero and headings, which setDawn() makes
const DEPTH_TEXT = 5;
const DEPTH_MENU = 10;

export class SunriseScene extends Phaser.Scene {
  private run!: Run;
  private after = false;
  private leaving = false;

  constructor() {
    super('SunriseScene');
  }

  init({ run, after = false }: { run: Run; after?: boolean }) {
    this.run = run;
    this.after = after;
    this.leaving = false;
  }

  create() {
    makeSpriteTextures(this);
    clearStop(this);
    stopMusic();
    if (this.after) return this.celebrate();
    const doorX = DOOR.x * TITLE_PX;
    const { glow, glowing, hero, shadow, title, line } = setDawn(this, doorX);
    const at = (ms: number, then: () => void) => this.time.delayedCall(ms, then);
    title.setVisible(false);
    line.setVisible(false);
    hero.setAlpha(0);
    shadow.setAlpha(0);
    glowing.pause();
    glow.setAlpha(0);

    // As the unlock left it: a black sun over a split world.
    paintDawn(this, true);
    paintCrack(this, 1, 1);
    const dark = this.add.image(0, 0, DARK_DAWN).setOrigin(0).setScale(TITLE_PX).setDepth(DEPTH_DARK);
    const crack = this.add.image(0, 0, CRACK).setOrigin(0).setScale(TITLE_PX).setDepth(DEPTH_DARK + 0.1);
    this.cameras.main.fadeIn(500, 7, 5, 13);

    // The hero steps out of the dungeon, and it shuts behind them.
    at(500, () => {
      hero.setTint(0x9696dc);
      this.tweens.add({ targets: [hero, shadow], alpha: 1, duration: 250 });
      this.tweens.add({ targets: [hero, shadow], x: HERO_X, duration: 1700, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: hero, y: HERO_Y - 10, duration: 140, yoyo: true, repeat: 5, ease: 'Sine.easeOut' });
    });
    at(1500, () => {
      play('quake', 1.6);
      shake(this, 1500, 0.004);
      const size = { open: 1 };
      let painted = -Infinity;
      this.tweens.add({
        targets: size,
        open: 0,
        duration: 1600,
        ease: 'Sine.easeInOut',
        onUpdate: () => {
          if (this.time.now - painted < CRACK_FRAME_MS) return;
          painted = this.time.now;
          paintCrack(this, 1, size.open);
          crack.setTexture(CRACK); // painting replaces the texture
        },
        onComplete: () => this.tweens.add({ targets: crack, alpha: 0, duration: 500, onComplete: () => crack.destroy() }),
      });
    });

    // The black sun slides off the real one.
    at(2700, () => {
      const disc = this.add.circle(SUN.x * TITLE_PX, DARK_SUN_Y * TITLE_PX, (SUN.r + 0.5) * TITLE_PX, 0x05040c).setDepth(DEPTH_DARK + 0.2);
      this.tweens.add({ targets: disc, x: disc.x + 260, y: disc.y - 150, alpha: 0, duration: 1500, ease: 'Sine.easeIn', onComplete: () => disc.destroy() });
      this.tweens.add({ targets: dark, alpha: 0, duration: 1700, ease: 'Sine.easeInOut', onComplete: () => dark.destroy() });
      this.tweens.add({ targets: glow, alpha: 0.35, duration: 1700, onComplete: () => glowing.resume() });
      this.tweens.addCounter({ from: 150, to: 255, duration: 1500, onUpdate: (t) => hero.setTint(Phaser.Display.Color.GetColor(t.getValue() ?? 255, t.getValue() ?? 255, Math.min(255, (t.getValue() ?? 255) + 70))), onComplete: () => hero.clearTint() });
    });
    at(4000, () => playMusic('dawn'));
    at(4600, () => tellStory(this, { depth: DEPTH_TEXT, lines: LINES, onDone: () => this.leave('HomeScene') }));
    if (deepWins() > 1) skipButton(this, DEPTH_TEXT + 1, () => this.leave('SunriseScene'));
  }

  private leave(to: 'HomeScene' | 'SunriseScene') {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(400, 255, 236, 190);
    this.time.delayedCall(420, () => this.scene.start(to, { run: this.run, after: true }));
  }

  // The second half, once the story is told.
  private celebrate() {
    const first = deepWins() <= 1;
    const at = (ms: number, then: () => void) => this.time.delayedCall(ms, then);
    const { hero, title, line } = setDawn(this, HERO_X, 'This time the sun stays');
    this.cameras.main.fadeIn(500, 255, 236, 190);
    title.setText('Daybreak!').setScale(0);
    line.setAlpha(0);
    play('victory');
    this.tweens.add({ targets: title, scale: 1, duration: 520, delay: 200, ease: 'Back.easeOut' });
    this.tweens.add({ targets: line, alpha: 1, delay: 500, duration: 400 });
    confetti(this);
    hopForJoy(this, hero);
    at(1500, () => playMusic('dawn'));
    if (first) at(1800, () => this.turnToStars(hero));
    at(first ? 3100 : 1700, () => this.showEnd(first));
  }

  // The reward: your hero in starlight, from now on or until you change back on the title screen.
  private turnToStars(hero: Phaser.GameObjects.Image) {
    play('lampBack');
    wearStarlight(true);
    hero.setTexture(heroLook());
    const flash = this.add.circle(HERO_X, HERO_Y, 70, 0xffffff).setDepth(2.5).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: flash, scale: 2.4, alpha: 0, duration: 600, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const bit = this.add.star(HERO_X, HERO_Y, 4, 4, 13, i % 2 ? 0xffffff : 0x9fb4ff).setDepth(3);
      this.tweens.add({ targets: bit, x: HERO_X + Math.cos(a) * 170, y: HERO_Y + Math.sin(a) * 120, angle: 180, alpha: 0, duration: 900, ease: 'Quad.easeOut', onComplete: () => bit.destroy() });
    }
  }

  private showEnd(first: boolean) {
    const { run } = this;
    const n = deepWins();
    openRunEnd(this, {
      title: '',
      color: '#ffd166',
      line: `${n <= 1 ? `${bossName(foeOf(run)!)} is beaten` : `Beaten ${n} times`}  ·  Level ${run.playerLevel}  ·  ${WEAPONS[run.perks.weapon ?? 0].name}`,
      run,
      depth: DEPTH_MENU,
      low: true,
    });
    if (!first) return;
    const row = heroes();
    const gap = Math.min(90, 330 / row.length);
    const prize = this.add.container(0, 0, [
      ...row.map((h, i) => this.add.image(33 + gap * (i + 0.5), 912, starKey(h)).setScale(Math.min(4.4, gap / 17)).setAlpha(h === savedHero() ? 1 : 0.85)),
      this.add.text(412, 884, 'Starlit heroes!', { fontFamily: READ_FONT, fontSize: '30px', color: '#cfdcff', fontStyle: 'bold' }).setOrigin(0, 0.5),
      this.add.text(412, 930, 'On the title screen, tap your\nhero again to change', { fontFamily: READ_FONT, fontSize: '22px', color: '#cbbbe8' }).setOrigin(0, 0.5),
    ]).setDepth(DEPTH_MENU + 1).setAlpha(0);
    this.tweens.add({ targets: prize, alpha: 1, delay: 500, duration: 500 });
  }
}
