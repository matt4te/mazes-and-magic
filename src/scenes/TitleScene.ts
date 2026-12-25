import Phaser from 'phaser';
import { bossName, bossOn } from '../battle';
import { readNote, unreadNote, welcome } from '../friend';
import { openFriend } from '../friendMenu';
import { helpPages } from '../help';
import { Found, heroInfo, nearSound, newcomers, settleHero } from '../heroes';
import { showHero } from '../heroShow';
import { CRYPT, LIGHT, lightScale, makeLightTexture, Theme, themeOf } from '../dungeon';
import { modeInfo } from '../difficulty';
import { openSettings } from '../settings';
import { floorScene } from '../relics';
import { bestFloor, chosenMode, endRun, heldShortcut, loadRun, Run, shardsEarned, winsOn } from '../run';
import { chooseDeep, chooseStart } from '../startRun';
import { hallState, healed, heroLook, met, starlit, titleMusic, unlocked, unlockWaiting, wearStarlight } from '../unlock';
import { bankedShards, canBuyAny } from '../upgrades';
import { irisOut } from '../juice';
import { playMusic } from '../music';
import { play } from '../sound';
import { glassKey, HERO_KEY, Hero, heroes, makeSpriteTextures, savedHero, SPRITE_SIZE } from '../sprites';
import { ARCH, HALL, LOGO, makeHall, makeLogo, RIFT, TITLE_PX, TORCH_SPOTS } from '../titleArt';
import { DULL, Frame, frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from '../ui';

const W = 720;
const H = 1280;
const FLOOR_Y = ARCH.floor * TITLE_PX; // where the hall's wall meets its floor
const HERO_SCALE = 10; // the chosen hero, standing in the archway
const HERO_Y = FLOOR_Y + 6 - (SPRITE_SIZE / 2) * HERO_SCALE;
const RIFT_SPOT = { x: RIFT.x * TITLE_PX, y: ((RIFT.top + RIFT.bottom) / 2) * TITLE_PX };
const PICK_Y = 924; // the row of portraits, in heroes() order
const PICK_BIG = 0.8; // however few there are, so what the hero does fits below
const PICK_GAP = 156;
const PICK_ROW = 690; // the most room they take: with more than four, they shrink to fit
const PICK_SIZE = 136;

// Where everyone stands in a row of so many, and how big, next to a row of four.
type PickRow = { x: (i: number) => number; size: number };
const pickRow = (n: number): PickRow => {
  const gap = Math.min(PICK_GAP, PICK_ROW / n);
  return { x: (i) => W / 2 + (i - (n - 1) / 2) * gap, size: Math.min(PICK_BIG, gap / PICK_GAP) };
};
const ROOM_AT_MS = 900; // when the others make room for someone new
const ROOM_MS = 700;

// Monsters cross the hall now and then, behind the hero.
const WALKER_EVERY_MS = 4200;
const WALKER_SCALE = 5;
const WALKER_MS = 5200; // to cross the screen
const WALKER_KINDS = ['looter', 'goblin', 'skeleton', 'spider', 'rat', 'ghost', 'ogre', 'necromancer', 'mage'];

const DEPTH_WALKER = 1;
const DEPTH_HERO = 2;
const DEPTH_SPARKLE = 3;
const DEPTH_UI = 5;
const DEPTH_HELP = 100;
const DEPTH_IRIS = 110;

export class TitleScene extends Phaser.Scene {
  private hero!: Phaser.GameObjects.Image;
  private picks = new Map<Hero, { box: Frame; face: Phaser.GameObjects.Image }>();
  private perkText!: Phaser.GameObjects.Text;
  private bounce?: Phaser.Tweens.Tween;
  private help?: Phaser.GameObjects.Container;
  private noting = false; // a hero's note is open
  private showing?: () => void; // cuts short what a hero does when you pick them
  private onPick = () => {};
  private star?: Phaser.GameObjects.Star; // on the chosen hero, once they have a second look

  constructor() {
    super('TitleScene');
  }

  create() {
    // A win from before there was anything to unlock, or one whose victory screen was never left.
    if (unlockWaiting()) {
      this.scene.start('UnlockScene', { recall: true });
      return;
    }
    makeSpriteTextures(this);
    this.makeFxTextures();
    this.help = undefined;
    this.star = undefined;
    this.noting = false;
    this.showing = undefined;
    this.onPick = () => {};
    settleHero();
    playMusic(titleMusic());
    this.cameras.main.fadeIn(300, 7, 5, 13);

    const run = loadRun();
    this.buildHall(run ? themeOf(run.level) : CRYPT);
    this.buildSparkles();

    const outline = unlocked() ? 8 : 0; // keeps text clear of the cracks behind it
    // Your records on the difficulty level you've picked.
    // The difficulty level your next run gets, and how you've done on it.
    const records = () => {
      const [mode, shortcut] = [chosenMode(), heldShortcut()];
      const [won, best] = [winsOn(mode), bestFloor(mode)];
      return [`${run ? 'Next run: ' : ''}${modeInfo(mode).name}`, won ? `Wins: ${won}` : best ? `Best: floor ${best}` : '', shortcut ? `Shortcut to floor ${shortcut.floor} ready` : ''].filter(Boolean).join('  ·  ');
    };
    const record = this.add.text(360, 1095, '', { fontFamily: READ_FONT, fontSize: '24px', color: '#ffd166' }).setOrigin(0.5).setDepth(DEPTH_UI).setStroke('#0b0813', outline);
    const showRecords = () => {
      record.setText(records()).setScale(1);
      record.setScale(Math.min(1, 690 / record.width));
    };
    showRecords();

    // Hero picker: tap a portrait to select it; tap any empty spot to start, or to continue a saved run.
    this.picks.clear();
    const arriving = newcomers();
    const all = heroes();
    const here = all.filter((h) => !arriving.some((a) => a === h));
    const [row, before] = [pickRow(all.length), pickRow(here.length)];
    for (const [i, h] of all.entries()) {
      const box = frame(this, row.x(i), PICK_Y, PICK_SIZE * row.size, PICK_SIZE * row.size, DULL, PANEL).setInteractive({ useHandCursor: true }).setData('hero', h).setDepth(DEPTH_UI);
      this.picks.set(h, { box, face: this.add.image(row.x(i), PICK_Y, heroLook(h)).setScale(6 * row.size).setDepth(DEPTH_UI) });
    }
    // What the chosen hero does.
    this.perkText = this.add
      .text(360, PICK_Y + 84, '', { fontFamily: READ_FONT, fontSize: '22px', align: 'center', wordWrap: { width: 690 } })
      .setOrigin(0.5)
      .setDepth(DEPTH_UI)
      .setStroke('#0b0813', 7);
    this.select(savedHero());
    if (arriving.length) this.arrive(arriving, here, row, before);
    if (healed()) {
      // A star on the chosen hero: tapping them again changes their look.
      this.star = this.add.star(0, PICK_Y - 58 * row.size, 4, 7, 21, 0xffffff).setStrokeStyle(4, 0x0b0813).setDepth(DEPTH_UI + 1);
      this.tweens.add({ targets: this.star, scale: 0.6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.markStar();
    }

    const boss = run?.atBoss && bossOn(run.level) ? bossName(run.level) : null;
    const prompt = this.add.text(360, 1060, '', { fontFamily: run ? READ_FONT : PIXEL_FONT, letterSpacing: run ? 0 : 1, fontSize: run ? '36px' : '40px', color: '#7bdff2' }).setOrigin(0.5).setDepth(DEPTH_UI).setStroke('#0b0813', outline);
    this.tweens.add({ targets: prompt, alpha: 0.3, duration: 800, yoyo: true, repeat: -1 });
    // A saved run keeps its own level, so say so when you've picked another since.
    const showPrompt = () => {
      const other = run && run.mode !== chosenMode() ? `  ·  ${modeInfo(run.mode).name}` : '';
      // It keeps its hero too, since each has a perk.
      const who = !run || run.hero === savedHero() ? '' : `  ·  ${heroInfo(run.hero).name}`;
      prompt.setText(`${boss ? `Tap to face the ${boss}` : run ? `Tap to continue: floor ${run.level}` : 'Tap to start'}${other}${who}`).setScale(1);
      prompt.setScale(Math.min(1, 690 / prompt.width));
    };
    showPrompt();
    this.onPick = showPrompt;
    const rejoin = (saved: Run) => this.select(saved.hero);
    let started = false;
    const start = (from: object, scene = 'MazeScene', into = { x: W / 2, y: HERO_Y - 10 }) => {
      if (started) return;
      started = true;
      play('tap');
      // The hero walks off into the light.
      this.bounce?.stop();
      this.tweens.add({ targets: this.hero, scale: HERO_SCALE * 0.6, x: into.x, y: into.y, duration: 340, ease: 'Sine.easeIn' });
      irisOut(this, into.x, into.y + 10, 380, DEPTH_IRIS, () => this.scene.start(scene, from));
    };
    // A new run. With a shortcut in hand it asks where to begin. Any saved run ends only once that's settled.
    let choosing = false;
    const fresh = () => {
      if (started || choosing) return;
      choosing = true;
      chooseStart(this, {
        depth: DEPTH_HELP,
        incoming: run ? shardsEarned(run) : 0,
        before: () => run && endRun(run, { how: 'left' }), // it still pays its shards
        go: (next) => start({ run: next }, 'OpeningScene'),
        onCancel: () => (choosing = false),
      });
    };
    const go = () => {
      if (choosing) return;
      if (run) rejoin(run);
      if (run) start(run, boss ? 'BattleScene' : floorScene(run));
      else fresh();
    };
    // Picking a hero mustn't hold you up, unless there's a note to read first.
    const begin = () => {
      if (!this.showing || !this.endShow()) go();
    };
    const enterRift = () => {
      if (started || choosing || this.help) return;
      this.cutShow();
      const deep = loadRun(true);
      if (!deep) return start({}, 'DraftScene', RIFT_SPOT);
      choosing = true;
      play('tap');
      chooseDeep(this, {
        run: deep,
        depth: DEPTH_HELP,
        onContinue: () => (rejoin(deep), start(deep, deep.atBoss ? 'BattleScene' : floorScene(deep), RIFT_SPOT)),
        onNew: () => {
          endRun(deep, { how: 'left' }); // it still pays its shards
          start({}, 'DraftScene', RIFT_SPOT);
        },
        onCancel: () => (choosing = false),
      });
    };
    if (unlocked()) this.openRift(enterRift);
    this.makeButton(run ? 525 : 360, 1230, 310, 72, 'How to play', () => this.openHelp());
    // The upgrade board, with your shards on its button. Gold when you can afford something.
    const board = this.makeButton(195, 1148, 310, 72, 'Upgrades', () => this.scene.start('BoardScene'));
    if (canBuyAny()) (board.getAt(0) as Frame).look({ trim: GOLD });
    const count = this.add.text(0, 0, String(bankedShards()), { fontFamily: READ_FONT, fontSize: '32px', color: '#9be8ff', fontStyle: 'bold' }).setOrigin(0, 0.5);
    const word = board.getAt(1) as Phaser.GameObjects.Text;
    word.setFontSize(32);
    const left = -(word.width + 54 + count.width) / 2;
    word.setX(left + word.width / 2);
    board.add([this.add.image(left + word.width + 32, 0, 'shard').setScale(2.4), count.setX(left + word.width + 54)]);
    this.makeButton(525, 1148, 310, 72, 'Settings', () => {
      if (started || choosing) return;
      choosing = true;
      play('tap');
      openSettings(this, {
        depth: DEPTH_HELP,
        saved: run ?? undefined,
        onMode: () => {
          showRecords();
          showPrompt();
        },
        onRestored: () => this.scene.restart(),
        onClose: () => (choosing = false),
      });
    });
    if (run) {
      // Starting over deletes the saved run, so it takes a second tap.
      let sure = false;
      const button = this.makeButton(195, 1230, 310, 72, 'New run', () => {
        if (sure) return fresh();
        sure = true;
        label.setText('End saved run?').setColor('#ff8a80');
        this.time.delayedCall(3000, () => {
          sure = false;
          label.setText('New run').setColor('#e9d8ff');
        });
      });
      const label = button.getAt(1) as Phaser.GameObjects.Text;
    }
    // Scene-level pointerup runs after the objects' own handlers; `over` lists what was under the finger.
    this.input.on('pointerup', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (this.help || this.noting) return;
      const hero = over.find((o) => o.getData('hero'));
      if (hero) this.tapHero(hero.getData('hero') as Hero);
      else if (!over.length) begin();
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (this.noting) return;
      if (this.help) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') this.closeHelp();
        return;
      }
      if (e.key === 'ArrowLeft') this.cycleHero(-1);
      else if (e.key === 'ArrowRight') this.cycleHero(1);
      else if (e.key === 'ArrowDown' && unlocked()) enterRift();
      else if (e.key === 'ArrowUp') this.tapHero(savedHero());
      else if (e.key === 'h' || e.key === '?') this.openHelp();
      else begin();
    });

    this.time.addEvent({ delay: WALKER_EVERY_MS, loop: true, callback: () => this.spawnWalker() });
    this.time.delayedCall(400, () => this.spawnWalker());
  }

  private cycleHero(by: number) {
    const all = [...this.picks].filter(([, { box }]) => box.input?.enabled).map(([h]) => h); // not one who's still walking in
    const i = all.indexOf(savedHero()) + by;
    this.pick(all[(i + all.length) % all.length]);
  }

  // Heroes who have joined, or been rescued, since you were last here: the others make room, and each walks in and takes a place. Nothing announces it.
  private arrive(who: Found[], here: Hero[], row: PickRow, before: PickRow) {
    for (const [i, h] of here.entries()) {
      const { box, face } = this.picks.get(h)!;
      for (const o of [box, face]) {
        const [x, scaleX, scaleY] = [o.x, o.scaleX, o.scaleY];
        const grown = before.size / row.size;
        o.setX(before.x(i)).setScale(scaleX * grown, scaleY * grown);
        this.tweens.add({ targets: o, x, scaleX, scaleY, delay: ROOM_AT_MS, duration: ROOM_MS, ease: 'Sine.easeInOut', onUpdate: () => this.markStar() });
      }
    }
    who.forEach((h, n) => {
      const { box, face } = this.picks.get(h)!;
      const [x, scale] = [box.x, face.scale];
      box.disableInteractive().setAlpha(0);
      face.setX(W + 90).setAlpha(1).setFlipX(true).setDepth(DEPTH_UI + 1);
      const delay = ROOM_AT_MS + ROOM_MS * 0.6 + n * 1700;
      const steps = this.tweens.add({ targets: face, y: PICK_Y - 12, duration: 150, delay, yoyo: true, repeat: -1, ease: 'Quad.easeOut' });
      this.tweens.add({
        targets: face,
        x,
        delay,
        duration: 1500,
        ease: 'Sine.easeOut',
        onStart: () => play(nearSound(h)),
        onComplete: () => {
          steps.stop();
          welcome(h);
          face.setY(PICK_Y).setFlipX(false).setDepth(DEPTH_UI);
          box.setInteractive({ useHandCursor: true });
          this.tweens.add({ targets: box, alpha: 1, duration: 350 });
          if (h !== savedHero()) this.tweens.add({ targets: face, alpha: 0.55, delay: 900, duration: 500 });
          this.tweens.add({ targets: face, y: PICK_Y - 26, scaleX: scale * 0.92, scaleY: scale * 1.08, duration: 170, yoyo: true, ease: 'Quad.easeOut' });
        },
      });
    });
  }

  // Tapping the hero you've already chosen puts starlight on, or takes it off, once you've earned it.
  private tapHero(h: Hero) {
    if (h === savedHero() && healed()) {
      wearStarlight(!starlit());
      play(starlit() ? 'lampBack' : 'tap');
      for (const [key, { face }] of this.picks) face.setTexture(heroLook(key));
    }
    this.pick(h);
  }

  // They show what they're like, and then the note says how they play, if you haven't read it.
  private pick(h: Hero) {
    this.cutShow();
    this.select(h);
    this.bounce?.stop();
    const torches = unlocked() && !healed() ? TORCH_SPOTS.slice(0, 1) : TORCH_SPOTS;
    this.showing = showHero(this, { hero: this.hero, who: h, x: W / 2, y: HERO_Y, scale: HERO_SCALE, look: heroLook(h), torches, depth: DEPTH_SPARKLE, onDone: () => this.endShow() });
  }

  // Stops it where it is, for something else you tapped.
  private cutShow() {
    if (!this.showing) return;
    this.showing();
    this.showing = undefined;
    this.breathe();
  }

  // Whether a note opened.
  private endShow() {
    this.cutShow();
    this.tellNote(savedHero());
    return this.noting;
  }

  private breathe() {
    this.bounce = this.tweens.add({ targets: this.hero, y: HERO_Y - 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // How they play, the first time you pick someone who plays differently.
  private tellNote(h: Hero) {
    const unread = unreadNote(h);
    if (!unread) return;
    this.noting = true;
    openFriend(this, {
      who: unread.who,
      say: unread.note,
      small: true,
      depth: DEPTH_HELP,
      choices: [{ label: 'Got it', act: () => {
        readNote(unread.who);
        this.time.delayedCall(50, () => (this.noting = false)); // not for the tap that closed it
      } }],
    });
  }

  private markStar() {
    const box = this.picks.get(savedHero())?.box;
    if (box) this.star?.setX(box.x + box.displayWidth * 0.41);
    this.star?.setFillStyle(starlit() ? 0xffffff : 0xffd166);
  }

  private select(h: Hero) {
    localStorage.setItem(HERO_KEY, h);
    const { name, text, perk } = heroInfo(h);
    this.perkText.setText(`${name}: ${perk}`).setColor(text);
    this.onPick();
    for (const [key, { box, face }] of this.picks) {
      const on = key === h;
      box.look({ trim: on ? GOLD : DULL, fill: on ? STONE : PANEL, heavy: on });
      face.setAlpha(on ? 1 : 0.55);
    }
    this.markStar();
    // Hops into the archway, then breathes.
    this.bounce?.stop();
    this.hero.setTexture(heroLook(h)).setScale(HERO_SCALE).setY(HERO_Y - 26);
    this.bounce = this.tweens.add({
      targets: this.hero,
      y: HERO_Y,
      duration: 260,
      ease: 'Bounce.easeOut',
      onComplete: () => this.breathe(),
    });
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
  }

  // The stone is that of the floor you left off on, so coming back feels like coming back.
  private buildHall(theme: Theme) {
    const split = unlocked();
    makeHall(this, theme, hallState());
    makeLogo(this);
    makeLightTexture(this);
    this.add.image(0, 0, HALL).setOrigin(0).setScale(TITLE_PX);
    const light = (x: number, y: number, radius: number, color: number, alpha: number, depth: number) =>
      this.add.image(x, y, LIGHT).setScale(lightScale(radius)).setTint(color).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth);

    const glow = light(W / 2, FLOOR_Y - 110, 330, healed() ? 0xffd9a0 : 0xffa53a, 0.3, 0);
    this.tweens.add({ targets: glow, alpha: 0.42, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    for (const { x, y } of split ? TORCH_SPOTS.slice(0, 1) : TORCH_SPOTS) {
      const flame = light(x, y - 24, 170, 0xff9a3c, 0.5, 0);
      this.tweens.add({ targets: flame, alpha: 0.36, scale: flame.scale * 0.94, duration: 150 + x / 8, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const torch = this.add.image(x, y, 'torch').setScale(6);
      this.tweens.add({ targets: torch, scaleX: 6.3, duration: 190 + x / 8, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    const halo = light(W / 2, 290, 330, 0x9a6bff, 0.2, DEPTH_SPARKLE);
    this.tweens.add({ targets: halo, alpha: 0.4, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.image(W / 2, 290, LOGO).setScale(TITLE_PX).setDepth(DEPTH_UI);

    this.add.ellipse(W / 2, FLOOR_Y + 6, 150, 26, 0x000000, 0.45).setDepth(DEPTH_HERO);
    this.hero = this.add.image(W / 2, HERO_Y, heroLook()).setScale(HERO_SCALE).setDepth(DEPTH_HERO);
  }

  // The second way in: a tear in the wall, beside the hero.
  private openRift(onTap: () => void) {
    const { x, y } = RIFT_SPOT;
    const tall = (RIFT.bottom - RIFT.top) * TITLE_PX;
    const glow = this.add.image(x, y, LIGHT).setScale(lightScale(230)).setTint(0x7f97ff).setAlpha(0.3).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.6, scale: glow.scale * 1.1, duration: 2100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // Stars drift out of it.
    this.add
      .particles(0, 0, 'spark', {
        x: { min: x - 24, max: x + 24 },
        y: { min: y - tall * 0.3, max: y + tall * 0.4 },
        speedX: { min: -46, max: 6 },
        speedY: { min: -30, max: 10 },
        lifespan: { min: 1800, max: 3600 },
        scale: { min: 0.25, max: 0.7 },
        alpha: { start: 1, end: 0 },
        tint: [0xffffff, 0x9fb4ff, 0xb79aff],
        frequency: 190,
        blendMode: 'ADD',
        advance: 3000,
      })
      .setDepth(DEPTH_SPARKLE);
    const deep = loadRun(true);
    this.add
      .text(x, RIFT.top * TITLE_PX - 8, deep ? `The Waking Dark\nFloor ${deep.level}` : 'The Waking Dark', { fontFamily: READ_FONT, fontSize: '23px', color: '#cfdcff', fontStyle: 'bold', align: 'center' })
      .setOrigin(0.5, 1)
      .setStroke('#0b0813', 7)
      .setDepth(DEPTH_UI);
    this.add.zone(x, y, 170, tall + 20).setInteractive({ useHandCursor: true }).on('pointerup', onTap);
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

    // Sparks of magic round the logo.
    for (let i = 0; i < 18; i++) {
      const star = this.add
        .image(Phaser.Math.Between(10, W - 10), Phaser.Math.Between(120, 470), 'spark')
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

  // A monster wanders from one side of the hall to the other.
  private spawnWalker() {
    const kind = Phaser.Utils.Array.GetRandom([...WALKER_KINDS, ...met()]) as string;
    const flies = kind === 'ghost' || kind === 'moth';
    const east = Math.random() < 0.5;
    const y = FLOOR_Y + 4 - (SPRITE_SIZE / 2) * WALKER_SCALE - (kind === 'moth' ? 70 : flies ? 24 : 0);
    const img = this.add.image(east ? -60 : W + 60, y, kind).setScale(WALKER_SCALE).setFlipX(!east).setTint(0xb0a4c8).setDepth(DEPTH_WALKER);
    const ms = kind === 'rat' ? WALKER_MS * 0.55 : WALKER_MS;
    const hop = this.tweens.add({ targets: img, y: y - (flies ? 14 : 6), duration: flies ? 700 : 170, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({
      targets: img,
      x: east ? W + 60 : -60,
      duration: ms,
      onComplete: () => {
        hop.stop();
        img.destroy();
      },
    });
  }

  // --- Buttons and help ----------------------------------------------------

  private makeButton(x: number, y: number, w: number, h: number, label: string, onTap: () => void) {
    const bg = frame(this, 0, 0, w, h, VIOLET, STONE).press();
    const text = this.add.text(0, 0, label, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '36px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    bg.on('pointerup', () => {
      if (this.help) return;
      this.cutShow();
      onTap();
    });
    return this.add.container(x, y, [bg, text]).setDepth(DEPTH_UI);
  }

  private openHelp(page = 0) {
    if (this.help) return;
    this.cutShow();
    const parts: Phaser.GameObjects.GameObject[] = [];
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.7).setInteractive();
    dim.on('pointerup', () => this.closeHelp());
    parts.push(dim);

    const panelW = 660;

    const left = (W - panelW) / 2;
    let y = 0; // laid out from the panel's top, then shifted to centre it
    const items: Phaser.GameObjects.GameObject[] = [];
    const heading = this.add.text(W / 2, y + 40, 'How to play', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '48px', color: '#e9d8ff' }).setOrigin(0.5, 0);
    items.push(heading);
    y += 40 + heading.height + 24;

    for (const line of helpPages()[page]) {
      const iconX = left + (line.indent ? 90 : 52);
      const textX = iconX + 40;
      const label = this.add.text(textX, y, `${line.label}  `, {
        fontFamily: READ_FONT,
        fontSize: line.indent ? '25px' : '28px',
        color: line.color,
        fontStyle: 'bold',
      });
      const body = this.add.text(textX, y + label.height, line.text, {
        fontFamily: READ_FONT,
        fontSize: line.indent ? '22px' : '24px',
        color: '#cbbbe8',
        wordWrap: { width: left + panelW - 30 - textX },
      });
      const rowH = label.height + body.height;
      const cy = y + rowH / 2;
      const icon =
        'sprite' in line.icon
          ? this.add.image(iconX, cy, line.icon.sprite === 'hero' ? heroLook() : line.icon.sprite === 'glass' ? glassKey(savedHero()) : line.icon.sprite).setDisplaySize(48, 48)
          : this.add.circle(iconX, cy, 11, line.icon.dot).setStrokeStyle(2, 0xffffff, 0.6);
      items.push(icon, label, body);
      y += rowH + (line.indent ? 12 : 18);
    }
    y += 10;
    // Back on the left, onward on the right, each with half the panel's width to tap.
    const turnTo = (x: number, label: string, to: number) => {
      const turn = this.add.text(x, y, label, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '38px', color: '#ffd166', fontStyle: 'bold' }).setOrigin(0.5, 0);
      const tapW = panelW / 2 - 10;
      turn.setInteractive(new Phaser.Geom.Rectangle((turn.width - tapW) / 2, -20, tapW, turn.height + 40), Phaser.Geom.Rectangle.Contains);
      turn.on('pointerup', () => {
        this.help?.destroy();
        this.help = undefined;
        this.openHelp(to);
      });
      items.push(turn);
      return turn;
    };
    if (page > 0) turnTo(W / 2 - panelW / 4, '‹ Back', page - 1);
    const last = page === helpPages().length - 1;
    const turn = turnTo(W / 2 + panelW / 4, last ? 'First page' : 'Next ›', last ? 0 : page + 1);
    y += turn.height + 14;

    const panelH = y + 20;
    const top = (H - panelH) / 2;
    parts.push(frame(this, W / 2, H / 2, panelW, panelH, GOLD, PANEL).setInteractive()); // taps on the panel itself don't close it
    for (const it of items) (it as unknown as Phaser.GameObjects.Components.Transform).y += top;

    const close = this.add.text(left + panelW - 24, top + 18, '✕', { fontFamily: READ_FONT, fontSize: '44px', color: '#e9d8ff' }).setOrigin(1, 0);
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
