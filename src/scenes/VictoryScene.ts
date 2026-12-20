import Phaser from 'phaser';
import { WEAPONS } from '../battle';
import { LIGHT, lightScale, makeLightTexture } from '../dungeon';
import { playMusic } from '../music';
import { Run, wins } from '../run';
import { openRunEnd } from '../runEnd';
import { play } from '../sound';
import { makeSpriteTextures, savedHero, SPRITE_SIZE } from '../sprites';
import { noise, paint, TITLE_PX } from '../titleArt';
import { blend, PIXEL_FONT, READ_FONT } from '../ui';

// You beat the Evil Wizard: out of the dungeon and into the dawn. The run was already paid and deleted when he fell.

const DAWN = 'victory-dawn';
const SUN = { x: 90, y: 78 }; // in art pixels
const GROUND = 108;
const DOOR = { x: 26, top: 84, r: 9 };
const HERO_X = 360;
const HERO_Y = 404;

export class VictoryScene extends Phaser.Scene {
  private run!: Run;

  constructor() {
    super('VictoryScene');
  }

  init(run: Run) {
    this.run = run;
  }

  create() {
    makeSpriteTextures(this);
    makeLightTexture(this);
    this.drawDawn();
    this.add.image(0, 0, DAWN).setOrigin(0).setScale(TITLE_PX);
    this.cameras.main.fadeIn(900, 255, 236, 190);
    play('victory');
    this.time.delayedCall(1800, () => playMusic('title'));

    const glow = this.add.image(SUN.x * TITLE_PX, SUN.y * TITLE_PX, LIGHT).setScale(lightScale(330)).setTint(0xffc46b).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.55, scale: glow.scale * 1.06, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // The hero walks out of the dungeon door, then jumps for joy.
    const shadow = this.add.ellipse(DOOR.x * TITLE_PX, HERO_Y + 50, 92, 20, 0x000000, 0.35);
    const hero = this.add.image(DOOR.x * TITLE_PX, HERO_Y, savedHero()).setScale(112 / SPRITE_SIZE);
    this.tweens.add({ targets: [hero, shadow], x: HERO_X, duration: 1500, delay: 500, ease: 'Sine.easeInOut' });
    const step = this.tweens.add({ targets: hero, y: HERO_Y - 10, duration: 125, delay: 500, yoyo: true, repeat: 5, ease: 'Sine.easeOut' });
    step.once('complete', () => this.tweens.add({ targets: hero, y: HERO_Y - 34, duration: 260, yoyo: true, repeat: -1, repeatDelay: 420, ease: 'Quad.easeOut' }));

    const title = this.add.text(360, 96, 'Victory!', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '104px', color: '#ffe9a8', fontStyle: 'bold' }).setOrigin(0.5).setStroke('#3a1436', 14).setScale(0);
    this.tweens.add({ targets: title, scale: 1, duration: 520, delay: 350, ease: 'Back.easeOut' });
    this.add.text(360, 178, 'The Evil Wizard is defeated', { fontFamily: READ_FONT, fontSize: '34px', color: '#fff4d6', fontStyle: 'bold' }).setOrigin(0.5).setStroke('#3a1436', 8);

    this.confetti();
    const n = wins();
    this.time.delayedCall(2300, () =>
      openRunEnd(this, {
        title: '',
        color: '#ffd166',
        line: `${n === 1 ? 'Your first win!' : `Win number ${n}`}  ·  Level ${this.run.playerLevel}  ·  ${WEAPONS[this.run.perks.weapon ?? 0].name}`,
        run: this.run,
        depth: 10,
        low: true,
      }),
    );
  }

  private confetti() {
    const colors = [0xffd166, 0xff8a9a, 0x7bdff2, 0xc77dff, 0x7ff0bf];
    for (let i = 0; i < 26; i++) {
      const bit = this.add.rectangle(0, -20, 8, 12, colors[i % colors.length]);
      const fall = () => {
        bit.setPosition(Phaser.Math.Between(0, 720), -20).setAlpha(1);
        this.tweens.add({ targets: bit, y: Phaser.Math.Between(380, 500), x: bit.x + Phaser.Math.Between(-70, 70), angle: 360, alpha: { from: 1, to: 0.2 }, delay: Phaser.Math.Between(0, 2600), duration: Phaser.Math.Between(2600, 4400), onComplete: fall });
      };
      fall();
    }
  }

  // Sunrise over the hills, with the dungeon's mouth on the left. The lower half falls dark, behind the shard count.
  private drawDawn() {
    if (this.textures.exists(DAWN)) return;
    const ridge = (x: number, seed: number, wide: number) => {
      const at = (i: number) => noise(i, seed);
      const i = Math.floor(x / wide);
      const t = x / wide - i;
      return at(i) + (at(i + 1) - at(i)) * t * t * (3 - 2 * t);
    };
    paint(this, DAWN, 180, 320, (x, y) => {
      const step = (v: number) => Math.min(1, Math.max(0, Math.floor(v * 9 + noise(x, y) * 0.7) / 9));
      const toSun = Math.hypot(x + 0.5 - SUN.x, y + 0.5 - SUN.y);
      // The dungeon's mouth: a stone arch in a rocky mound.
      const dx = Math.abs(x + 0.5 - DOOR.x);
      if (y < GROUND) {
        const arch = (y < DOOR.top + DOOR.r ? Math.hypot(dx, y + 0.5 - DOOR.top - DOOR.r) : dx) - DOOR.r;
        if (arch < 0) return blend(0x0b0813, 0x3a1f5a, step((y - DOOR.top) / 40));
        if (arch < 4) return arch < 1 || arch > 3.3 ? 0x1d1428 : (Math.floor(y / 4) + Math.floor(x / 5)) % 3 ? 0x8a78a8 : 0x6f5f8c;
        const mound = DOOR.top - 12 + (dx / 30) ** 2 * 22 + ridge(x, 7, 6) * 4;
        if (y > mound) return noise(x, y + 50) < 0.12 ? 0x4a3560 : y < mound + 2 ? 0x8a6a7c : 0x3a284c;
      }
      if (y >= GROUND) {
        // Grass catching the light, then the dark.
        const d = y - GROUND;
        const tuft = noise(x, y + 11) < 0.1;
        const grass = blend(tuft ? 0x8fae52 : d < 2 ? 0xd8c868 : 0x4f7a44, 0x1c2438, step(d / 26));
        return blend(grass, 0x14101f, step((d - 8) / 26));
      }
      if (y > 96 - ridge(x, 3, 22) * 16) return blend(0x5a4a6e, 0xd07a5c, step(0.7 - toSun / 110)); // near hills
      if (y > 84 - ridge(x, 4, 30) * 26) return blend(0x8a5f86, 0xffa86a, step(0.9 - toSun / 100)); // far hills
      if (toSun < 17) return toSun < 14 ? 0xfff6cf : 0xffe08a;
      const angle = Math.atan2(y - SUN.y, x - SUN.x);
      const ray = Math.sin(angle * 14) > 0.35 ? 0.1 : 0;
      const sky = blend(blend(0x3a2a6e, 0xc8588a, step(y / 60)), 0xffb765, step(1 - toSun / 85 + ray));
      const cloud = ridge(x + y * 2, 20 + Math.floor(y / 7), 16) > 0.78 && y % 7 < 3 && y > 34;
      return cloud ? blend(sky, 0xffe9d0, 0.45) : sky;
    });
  }
}
