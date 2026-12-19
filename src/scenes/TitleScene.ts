import Phaser from 'phaser';
import { BEST_KEY } from './MazeScene';
import { HERO_KEY, HEROES, Hero, makeSpriteTextures, savedHero, SPRITE_SIZE } from '../sprites';

const HERO_Y = 830;
const HERO_SCALE = 10;
const HERO_X: Record<Hero, number> = { wizard: 220, moonGirl: 500 };

export class TitleScene extends Phaser.Scene {
  private heroImgs = new Map<Hero, Phaser.GameObjects.Image>();
  private ring!: Phaser.GameObjects.Ellipse;
  private bounce?: Phaser.Tweens.Tween;

  constructor() {
    super('TitleScene');
  }

  create() {
    makeSpriteTextures(this);
    this.add.text(360, 380, 'Mazes', { fontFamily: 'Georgia, serif', fontSize: '110px', color: '#e9d8ff' }).setOrigin(0.5);
    this.add.text(360, 490, 'and Magic', { fontFamily: 'Georgia, serif', fontSize: '72px', color: '#b388ff' }).setOrigin(0.5);

    const best = Number(localStorage.getItem(BEST_KEY) ?? 0);
    if (best > 0) {
      this.add.text(360, 610, `Best: level ${best}`, { fontFamily: 'sans-serif', fontSize: '32px', color: '#ffd166' }).setOrigin(0.5);
    }

    // Hero picker: tap a hero to select it; tap anywhere else to start.
    const size = SPRITE_SIZE * HERO_SCALE;
    this.ring = this.add.ellipse(0, HERO_Y + size / 2 - 6, size * 0.9, 34, 0xb388ff, 0.35);
    this.heroImgs.clear();
    for (const h of HEROES) {
      const img = this.add.image(HERO_X[h], HERO_Y, h).setScale(HERO_SCALE).setData('hero', h);
      img.setInteractive(new Phaser.Geom.Rectangle(-2, -2, SPRITE_SIZE + 4, SPRITE_SIZE + 4), Phaser.Geom.Rectangle.Contains);
      this.heroImgs.set(h, img);
    }
    this.select(savedHero());

    const prompt = this.add.text(360, 1040, 'Tap to start', { fontFamily: 'sans-serif', fontSize: '40px', color: '#7bdff2' }).setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.3, duration: 800, yoyo: true, repeat: -1 });
    this.add.text(360, 1180, 'Swipe to glide through corridors', { fontFamily: 'sans-serif', fontSize: '26px', color: '#8f7cb3' }).setOrigin(0.5);

    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      this.scene.start('MazeScene', { level: 1 });
    };
    this.input.on('pointerup', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      const hit = over.find((o) => o.getData('hero'));
      if (hit) this.select(hit.getData('hero') as Hero);
      else start();
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') this.select(HEROES[0]);
      else if (e.key === 'ArrowRight') this.select(HEROES[1]);
      else start();
    });
  }

  private select(h: Hero) {
    localStorage.setItem(HERO_KEY, h);
    this.bounce?.stop();
    for (const [key, img] of this.heroImgs) {
      img.setY(HERO_Y).setAlpha(key === h ? 1 : 0.4);
    }
    const img = this.heroImgs.get(h)!;
    this.ring.setX(img.x);
    this.bounce = this.tweens.add({ targets: img, y: HERO_Y - 18, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}
