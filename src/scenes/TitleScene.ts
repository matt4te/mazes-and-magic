import Phaser from 'phaser';
import { bossName, bossOn } from '../battle';
import { HELP } from '../help';
import { DELTA, Dir, generateMaze, OPPOSITE } from '../maze';
import { BEST_KEY, loadRun } from '../run';
import { irisOut } from '../juice';
import { musicLabel, playMusic, toggleMusic } from '../music';
import { play, soundLabel, toggleSound } from '../sound';
import { HERO_KEY, HEROES, Hero, makeSpriteTextures, savedHero, SPRITE_PAD, SPRITE_SIZE } from '../sprites';

const W = 720;
const H = 1280;
const HERO_Y = 830;
const HERO_SCALE = 8;
const HERO_GAP = 168; // heroes sit in one centred row, in HEROES order

// Background maze: a dim maze fills the screen, monsters wander across it now and then.
const BG_CELL = 80;
const BG_COLS = W / BG_CELL;
const BG_ROWS = H / BG_CELL;
const BG_WALL_ALPHA = 0.22;
const WALKER_EVERY_MS = 2600;
const WALKER_MAX = 2;
const WALKER_STEP_MS = 480;
const WALKER_ALPHA = 0.6;
const WALKER_KINDS = ['looter', 'goblin', 'skeleton', 'rat', 'ghost', 'ogre'];

const DEPTH_WALKER = 1;
const DEPTH_VIGNETTE = 2;
const DEPTH_SPARKLE = 3;
const DEPTH_UI = 5;
const DEPTH_HELP = 100;
const DEPTH_IRIS = 110;

type Walker = { img: Phaser.GameObjects.Image; x: number; y: number; dir: Dir | null; steps: number };

export class TitleScene extends Phaser.Scene {
  private heroImgs = new Map<Hero, Phaser.GameObjects.Image>();
  private ring!: Phaser.GameObjects.Ellipse;
  private bounce?: Phaser.Tweens.Tween;
  private open: Set<Dir>[][] = [];
  private walkers: Walker[] = [];
  private help?: Phaser.GameObjects.Container;

  constructor() {
    super('TitleScene');
  }

  create() {
    makeSpriteTextures(this);
    this.makeFxTextures();
    this.walkers = [];
    this.help = undefined;
    playMusic('title');
    this.cameras.main.fadeIn(300, 7, 5, 13);

    this.buildBackground();
    this.buildSparkles();

    const title = this.add.text(360, 380, 'Mazes', { fontFamily: 'Georgia, serif', fontSize: '110px', color: '#e9d8ff' }).setOrigin(0.5).setDepth(DEPTH_UI);
    const sub = this.add.text(360, 490, 'and Magic', { fontFamily: 'Georgia, serif', fontSize: '72px', color: '#b388ff' }).setOrigin(0.5).setDepth(DEPTH_UI);
    this.pulseGlow([title, sub]);

    const best = Number(localStorage.getItem(BEST_KEY) ?? 0);
    if (best > 0) {
      this.add.text(360, 610, `Best: floor ${best}`, { fontFamily: 'sans-serif', fontSize: '32px', color: '#ffd166' }).setOrigin(0.5).setDepth(DEPTH_UI);
    }

    // Hero picker: tap a hero to select it; tap any empty spot to start, or to continue a saved run.
    const size = SPRITE_SIZE * HERO_SCALE;
    this.ring = this.add.ellipse(0, HERO_Y + size / 2 - 6, size * 0.9, 34, 0xb388ff, 0.35).setDepth(DEPTH_UI);
    this.heroImgs.clear();
    for (const [i, h] of HEROES.entries()) {
      const x = W / 2 + (i - (HEROES.length - 1) / 2) * HERO_GAP;
      const img = this.add.image(x, HERO_Y, h).setScale(HERO_SCALE).setData('hero', h).setDepth(DEPTH_UI);
      img.setInteractive(new Phaser.Geom.Rectangle(SPRITE_PAD - 2, SPRITE_PAD - 2, SPRITE_SIZE + 4, SPRITE_SIZE + 4), Phaser.Geom.Rectangle.Contains);
      this.heroImgs.set(h, img);
    }
    this.select(savedHero());

    const run = loadRun();
    const boss = run?.atBoss && bossOn(run.level) ? bossName(run.level) : null;
    const prompt = this.add.text(360, 1030, boss ? `Tap to face the ${boss}` : run ? `Tap to continue: floor ${run.level}` : 'Tap to start', { fontFamily: 'sans-serif', fontSize: '40px', color: '#7bdff2' }).setOrigin(0.5).setDepth(DEPTH_UI);
    this.tweens.add({ targets: prompt, alpha: 0.3, duration: 800, yoyo: true, repeat: -1 });
    let started = false;
    const start = (from: object, scene = 'MazeScene') => {
      if (started) return;
      started = true;
      play('tap');
      const hero = this.heroImgs.get(savedHero())!;
      irisOut(this, hero.x, HERO_Y, 380, DEPTH_IRIS, () => this.scene.start(scene, from));
    };
    const go = () => start(run ?? { level: 1 }, boss ? 'BattleScene' : 'MazeScene');
    this.makeButton(run ? 525 : 360, 1150, 300, 76, 'How to play', () => this.openHelp());
    const toggle = (x: number, label: () => string, flip: () => void) => {
      const button = this.makeButton(x, 80, 210, 70, label(), () => {
        flip();
        (button.getAt(1) as Phaser.GameObjects.Text).setText(label());
      });
    };
    toggle(130, musicLabel, toggleMusic);
    toggle(590, soundLabel, toggleSound);
    if (run) {
      // Starting over deletes the saved run, so it takes a second tap.
      let sure = false;
      const fresh = this.makeButton(195, 1150, 300, 76, 'New run', () => {
        if (sure) return start({ level: 1 });
        sure = true;
        label.setText('End saved run?').setColor('#ff8a80');
        this.time.delayedCall(3000, () => {
          sure = false;
          label.setText('New run').setColor('#e9d8ff');
        });
      });
      const label = fresh.getAt(1) as Phaser.GameObjects.Text;
    }
    // Scene-level pointerup runs after the objects' own handlers; `over` lists what was under the finger.
    this.input.on('pointerup', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (this.help) return;
      const hero = over.find((o) => o.getData('hero'));
      if (hero) this.select(hero.getData('hero') as Hero);
      else if (!over.length) go();
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (this.help) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') this.closeHelp();
        return;
      }
      if (e.key === 'ArrowLeft') this.cycleHero(-1);
      else if (e.key === 'ArrowRight') this.cycleHero(1);
      else if (e.key === 'h' || e.key === '?') this.openHelp();
      else go();
    });

    this.time.addEvent({ delay: WALKER_EVERY_MS, loop: true, callback: () => this.spawnWalker() });
    this.time.delayedCall(400, () => this.spawnWalker());
  }

  private cycleHero(by: number) {
    const i = HEROES.indexOf(savedHero()) + by;
    this.select(HEROES[(i + HEROES.length) % HEROES.length]);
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

  // --- Flare -------------------------------------------------------------

  private makeFxTextures() {
    if (!this.textures.exists('spark')) {
      const g = this.make.graphics({}, false);
      g.fillStyle(0xffffff, 0.35).fillCircle(8, 8, 8);
      g.fillStyle(0xffffff, 1).fillCircle(8, 8, 3.5);
      g.generateTexture('spark', 16, 16);
      g.destroy();
    }
    if (!this.textures.exists('vignette')) {
      const tex = this.textures.createCanvas('vignette', W, H);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(W / 2, H * 0.5, 160, W / 2, H * 0.5, H * 0.62);
        const rgb = '20, 16, 31'; // the game's background colour (0x14101f)
        grad.addColorStop(0, `rgba(${rgb}, 0.15)`);
        grad.addColorStop(0.55, `rgba(${rgb}, 0.6)`);
        grad.addColorStop(1, `rgba(${rgb}, 1)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
        tex.refresh();
      }
    }
  }

  private buildBackground() {
    this.open = generateMaze(BG_COLS, BG_ROWS);
    const g = this.add.graphics();
    g.lineStyle(5, 0xb388ff, BG_WALL_ALPHA);
    for (let y = 0; y < BG_ROWS; y++) {
      for (let x = 0; x < BG_COLS; x++) {
        const left = x * BG_CELL;
        const top = y * BG_CELL;
        const o = this.open[y][x];
        if (!o.has('N')) g.lineBetween(left, top, left + BG_CELL, top);
        if (!o.has('W')) g.lineBetween(left, top, left, top + BG_CELL);
        if (x === BG_COLS - 1 && !o.has('E')) g.lineBetween(left + BG_CELL, top, left + BG_CELL, top + BG_CELL);
        if (y === BG_ROWS - 1 && !o.has('S')) g.lineBetween(left, top + BG_CELL, left + BG_CELL, top + BG_CELL);
      }
    }
    this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(DEPTH_VIGNETTE);
  }

  private buildSparkles() {
    // Rising motes.
    this.add
      .particles(0, 0, 'spark', {
        x: { min: 0, max: W },
        y: H + 10,
        speedY: { min: -75, max: -30 },
        speedX: { min: -12, max: 12 },
        lifespan: { min: 9000, max: 15000 },
        scale: { min: 0.35, max: 1 },
        alpha: { start: 0.9, end: 0 },
        tint: [0xc77dff, 0xffd166, 0x7bdff2, 0xe9d8ff],
        frequency: 220,
        blendMode: 'ADD',
        advance: 12000,
      })
      .setDepth(DEPTH_SPARKLE);

    // Twinkling stars, mostly near the top.
    for (let i = 0; i < 26; i++) {
      const star = this.add
        .image(Phaser.Math.Between(10, W - 10), Phaser.Math.Between(10, 700), 'spark')
        .setScale(Phaser.Math.FloatBetween(0.25, 0.6))
        .setTint(Phaser.Utils.Array.GetRandom([0xffffff, 0xffd166, 0xc77dff]))
        .setAlpha(0.15)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH_SPARKLE);
      this.tweens.add({
        targets: star,
        alpha: Phaser.Math.FloatBetween(0.6, 1),
        duration: Phaser.Math.Between(700, 1600),
        delay: Phaser.Math.Between(0, 3000),
        yoyo: true,
        repeat: -1,
        repeatDelay: Phaser.Math.Between(400, 2500),
        ease: 'Sine.easeInOut',
      });
    }
  }

  private pulseGlow(texts: Phaser.GameObjects.Text[]) {
    const glow = { blur: 6 };
    const apply = () => texts.forEach((t) => t.setShadow(0, 0, '#c77dff', glow.blur, false, true));
    apply();
    this.tweens.add({ targets: glow, blur: 26, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: apply });
  }

  private cellCenter(x: number, y: number) {
    return { x: x * BG_CELL + BG_CELL / 2, y: y * BG_CELL + BG_CELL / 2 };
  }

  private spawnWalker() {
    if (this.walkers.length >= WALKER_MAX) return;
    // Keep them below the title, around the hero row and lower, where the fog is thinnest... but not on the heroes.
    const x = Phaser.Math.Between(0, BG_COLS - 1);
    const y = Phaser.Math.Between(2, BG_ROWS - 3);
    const p = this.cellCenter(x, y);
    const img = this.add
      .image(p.x, p.y, Phaser.Utils.Array.GetRandom(WALKER_KINDS))
      .setScale(4)
      .setAlpha(0)
      .setDepth(DEPTH_WALKER);
    const w: Walker = { img, x, y, dir: null, steps: Phaser.Math.Between(8, 16) };
    this.walkers.push(w);
    this.tweens.add({ targets: img, alpha: WALKER_ALPHA, duration: 500, onComplete: () => this.stepWalker(w) });
  }

  private stepWalker(w: Walker) {
    if (w.steps-- <= 0) {
      this.tweens.add({
        targets: w.img,
        alpha: 0,
        duration: 600,
        onComplete: () => {
          w.img.destroy();
          this.walkers = this.walkers.filter((o) => o !== w);
        },
      });
      return;
    }
    const exits = [...this.open[w.y][w.x]];
    const forward = exits.filter((d) => !w.dir || d !== OPPOSITE[w.dir]);
    const d = Phaser.Utils.Array.GetRandom(forward.length ? forward : exits) as Dir;
    w.dir = d;
    w.x += DELTA[d][0];
    w.y += DELTA[d][1];
    if (d === 'W') w.img.setFlipX(true);
    else if (d === 'E') w.img.setFlipX(false);
    const p = this.cellCenter(w.x, w.y);
    this.tweens.add({ targets: w.img, x: p.x, y: p.y, duration: WALKER_STEP_MS, onComplete: () => this.stepWalker(w) });
  }

  // --- Buttons and help ----------------------------------------------------

  private makeButton(x: number, y: number, w: number, h: number, label: string, onTap: () => void) {
    const bg = this.add.rectangle(0, 0, w, h, 0x2a2140).setStrokeStyle(3, 0xb388ff);
    const text = this.add.text(0, 0, label, { fontFamily: 'sans-serif', fontSize: '32px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerdown', () => bg.setFillStyle(0x45366b));
    bg.on('pointerout', () => bg.setFillStyle(0x2a2140));
    bg.on('pointerup', () => {
      bg.setFillStyle(0x2a2140);
      if (!this.help) onTap();
    });
    return this.add.container(x, y, [bg, text]).setDepth(DEPTH_UI);
  }

  private openHelp(page = 0) {
    if (this.help) return;
    const parts: Phaser.GameObjects.GameObject[] = [];
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.7).setInteractive();
    dim.on('pointerup', () => this.closeHelp());
    parts.push(dim);

    const panelW = 660;
    const panel = this.add.rectangle(W / 2, H / 2, panelW, 100, 0x1d1630).setStrokeStyle(3, 0xb388ff);
    panel.setInteractive(); // taps on the panel itself don't close it
    parts.push(panel);

    const left = (W - panelW) / 2;
    let y = 0; // laid out from the panel's top, then shifted to centre it
    const items: Phaser.GameObjects.GameObject[] = [];
    const heading = this.add.text(W / 2, y + 40, 'How to play', { fontFamily: 'Georgia, serif', fontSize: '48px', color: '#e9d8ff' }).setOrigin(0.5, 0);
    items.push(heading);
    y += 40 + heading.height + 24;

    for (const line of HELP[page]) {
      const iconX = left + (line.indent ? 90 : 52);
      const textX = iconX + 40;
      const label = this.add.text(textX, y, `${line.label}  `, {
        fontFamily: 'sans-serif',
        fontSize: line.indent ? '24px' : '27px',
        color: line.color,
        fontStyle: 'bold',
      });
      const body = this.add.text(textX, y + label.height, line.text, {
        fontFamily: 'sans-serif',
        fontSize: line.indent ? '22px' : '24px',
        color: '#cbbbe8',
        wordWrap: { width: left + panelW - 30 - textX },
      });
      const rowH = label.height + body.height;
      const cy = y + rowH / 2;
      const icon =
        'sprite' in line.icon
          ? this.add.image(iconX, cy, line.icon.sprite === 'hero' ? savedHero() : line.icon.sprite).setDisplaySize(48, 48)
          : this.add.circle(iconX, cy, 11, line.icon.dot).setStrokeStyle(2, 0xffffff, 0.6);
      items.push(icon, label, body);
      y += rowH + (line.indent ? 12 : 18);
    }
    y += 10;
    const turn = this.add.text(W / 2, y, page < HELP.length - 1 ? 'Next ›' : '‹ First page', { fontFamily: 'sans-serif', fontSize: '34px', color: '#ffd166', fontStyle: 'bold' }).setOrigin(0.5, 0);
    turn.setInteractive(new Phaser.Geom.Rectangle(-120, -20, turn.width + 240, turn.height + 40), Phaser.Geom.Rectangle.Contains);
    turn.on('pointerup', () => {
      this.help?.destroy();
      this.help = undefined;
      this.openHelp((page + 1) % HELP.length);
    });
    items.push(turn);
    y += turn.height + 14;

    const panelH = y + 20;
    const top = (H - panelH) / 2;
    panel.setSize(panelW, panelH).setPosition(W / 2, H / 2);
    panel.input?.hitArea.setTo(0, 0, panelW, panelH);
    for (const it of items) (it as unknown as Phaser.GameObjects.Components.Transform).y += top;

    const close = this.add.text(left + panelW - 24, top + 18, '✕', { fontFamily: 'sans-serif', fontSize: '44px', color: '#e9d8ff' }).setOrigin(1, 0);
    close.setInteractive(new Phaser.Geom.Rectangle(-30, -30, close.width + 60, close.height + 60), Phaser.Geom.Rectangle.Contains);
    close.on('pointerup', () => this.closeHelp());

    this.help = this.add.container(0, 0, [...parts, ...items, close]).setDepth(DEPTH_HELP).setAlpha(0);
    this.tweens.add({ targets: this.help, alpha: 1, duration: 150 });
  }

  private closeHelp() {
    const help = this.help;
    if (!help) return;
    // Clear the flag a beat later, so the tap that closes the panel doesn't also start the game.
    help.destroy();
    this.time.delayedCall(0, () => {
      if (this.help === help) this.help = undefined;
    });
  }
}
