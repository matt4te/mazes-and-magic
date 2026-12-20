import Phaser from 'phaser';
import { Action, Battle, battleText, BattleEvent, BossKey, bossMaxHp, bossName, BOSSES, bossOn, incoming, locked, moveShown, ready, staffDamage, startBattle, takeTurn } from '../battle';
import { openLevelUp } from '../levelUp';
import { addXp, applyCard, clearRun, MAX_HEARTS, nextCards, recordFloor, Run, saveRun } from '../run';
import { MAX_SPELLS, Spell, spellInfo, XP_BOSS } from '../spells';
import { clearStop, hitStop, shake, shakeLabel, toggleShake } from '../juice';
import { musicLabel, playMusic, stopMusic, toggleMusic } from '../music';
import { play, soundLabel, toggleSound } from '../sound';
import { makeSpriteTextures, savedHero, SPRITE_SIZE } from '../sprites';

// A turn-based boss fight, behind the exit door of a boss floor. The rules are in src/battle.ts; this draws them.
// The fight is saved as soon as a turn is decided, before it's animated, so closing the app can't undo one.

const FONT = 'sans-serif';
const BOSS_X = 515;
const BOSS_Y = 335;
const HERO_X = 185;
const HERO_Y = 575;
const BUTTONS_TOP = 828;
const BUTTONS_H = 440;
const BIG_STRIKE = 24; // damage to the boss that shakes the screen
const DEPTH_FX = 10;
const DEPTH_MENU = 100;
const STAFF_COLOR = 0xe9d8ff;

// Each boss's hall: wall, floor and pillar colours, the banners, and the tint of the flames.
const HALLS: Record<BossKey, { wall: number; wallLow: number; floor: number; floorLow: number; pillar: number; banner: number; trim: number; flame: number }> = {
  goblinKing: { wall: 0x3a1430, wallLow: 0x1c1024, floor: 0x3b2d4d, floorLow: 0x1a1426, pillar: 0x4a3860, banner: 0x8c1f35, trim: 0xc9a227, flame: 0xffffff },
  lurker: { wall: 0x0f2a2e, wallLow: 0x0a1418, floor: 0x23363a, floorLow: 0x0f181b, pillar: 0x2c474c, banner: 0x24443a, trim: 0x5c7a52, flame: 0xb8ff9c },
  skeletonWarrior: { wall: 0x262c42, wallLow: 0x12141f, floor: 0x41465a, floorLow: 0x191b26, pillar: 0x59607a, banner: 0x2f4a7a, trim: 0xe8e4d4, flame: 0x9cc4ff },
  wraith: { wall: 0x1c1440, wallLow: 0x0b0a1e, floor: 0x26305a, floorLow: 0x0f1226, pillar: 0x3a3a72, banner: 0x3b2170, trim: 0x7fd8c4, flame: 0x8cffe0 },
};
const UNSEEN_ALPHA = 0.3;

type Bar = { fill: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text; status: Phaser.GameObjects.Text; width: number; max: number; shown: number };
type ActionButton = { action: Action; box: Phaser.GameObjects.Container; wait: Phaser.GameObjects.Text };

export class BattleScene extends Phaser.Scene {
  private run!: Run;
  private b?: Battle;
  private busy = true; // a turn is playing out, or the fight is over
  private ended = false;
  private playing = false; // a turn is being animated
  private hero!: Phaser.GameObjects.Image;
  private boss!: Phaser.GameObjects.Image;
  private bossBar!: Bar;
  private heroBar!: Bar;
  private intentBox!: Phaser.GameObjects.Rectangle;
  private intentName!: Phaser.GameObjects.Text;
  private intentInfo!: Phaser.GameObjects.Text;
  private message!: Phaser.GameObjects.Text;
  private buttons: ActionButton[] = [];
  private wardRing!: Phaser.GameObjects.Arc;
  private pauseMenu!: Phaser.GameObjects.Container;

  constructor() {
    super('BattleScene');
  }

  init(run: Run) {
    this.run = run;
    this.busy = true;
    this.ended = false;
    this.playing = false; // quitting can cut a turn's animation short
    this.b = undefined;
    this.buttons = [];
  }

  create() {
    makeSpriteTextures(this);
    this.drawHall();
    clearStop(this);
    this.cameras.main.fadeIn(500, 60, 0, 10);
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape') this.setPaused(!this.pauseMenu?.visible);
      else if (e.key === '0') this.act('staff');
      else if (this.run.spells[Number(e.key) - 1]) this.act(this.run.spells[Number(e.key) - 1].key);
    });
    this.chooseCards();
  }

  // Level-ups earned on the way here are picked before the fight, so they count in it.
  private chooseCards() {
    const { run } = this;
    if (run.picks + run.slotPicks === 0) {
      this.begin();
      return;
    }
    if (!run.cards.length) nextCards(run);
    openLevelUp(this, {
      cards: run.cards,
      held: run.spells,
      picks: run.picks,
      depth: DEPTH_MENU,
      onPick: (card, replace) => {
        applyCard(run, card, replace);
        saveRun(run);
        this.chooseCards();
      },
    });
  }

  private begin() {
    const fresh = !this.run.battle;
    this.run.battle ??= startBattle(this.run.level, this.run.hearts, this.run.playerLevel);
    const b = (this.b = this.run.battle);
    saveRun(this.run);
    const info = BOSSES[this.b!.boss];
    playMusic(b.boss);

    this.add.ellipse(BOSS_X, BOSS_Y + 140, 330, 64, 0x000000, 0.4);
    this.add.ellipse(HERO_X, HERO_Y + 108, 270, 54, 0x000000, 0.4);
    this.boss = this.add.image(BOSS_X, BOSS_Y, info.sprite).setScale(12);
    this.hero = this.add.image(HERO_X, HERO_Y, savedHero()).setScale(224 / SPRITE_SIZE);
    this.wardRing = this.add.circle(HERO_X, HERO_Y, 135, 0x4fd69c, 0.16).setStrokeStyle(6, 0x7ff0bf).setVisible(false);

    this.bossBar = this.makeBar(24, 128, 320, bossName(this.run.level), 0xe8384f, bossMaxHp(b), b.bossHp);
    this.heroBar = this.makeBar(376, 590, 320, `You · Lv ${this.run.playerLevel}`, 0x4fd69c, b.maxHp, b.hp);

    this.intentBox = this.add.rectangle(BOSS_X, 112, 340, 88, 0x1d1630, 0.95).setStrokeStyle(4, 0xb388ff);
    this.intentName = this.label(BOSS_X, 94, '', 28, '#ffffff', true);
    this.intentInfo = this.label(BOSS_X, 130, '', 24, '#cbbbe8');
    this.add.rectangle(360, 774, 690, 68, 0x1d1630, 0.95).setStrokeStyle(3, 0x5a4a8a);
    this.message = this.label(360, 774, fresh ? info.intro : 'The fight goes on. Your move!', 27, '#e9d8ff').setWordWrapWidth(660);
    this.buildButtons();
    this.buildPause();
    this.refresh();

    // Boss strides in, hero steps up.
    this.boss.setX(BOSS_X + 420);
    this.hero.setX(HERO_X - 400);
    this.tweens.add({ targets: this.hero, x: HERO_X, duration: 500, ease: 'Cubic.easeOut' });
    this.tweens.add({
      targets: this.boss,
      x: BOSS_X,
      duration: 800,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        play(b.boss);
        shake(this, 180, 0.008);
        this.tweens.add({ targets: this.boss, scaleY: 11.6, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        if (b.charging > 0) this.act('staff'); // saved mid-Banish: let it go
        else this.yourTurn(false);
      },
    });
    this.busy = true;
  }

  // ---- Drawing ----

  private label(x: number, y: number, msg: string, size: number, color: string, bold = false) {
    return this.add.text(x, y, msg, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal', align: 'center' }).setOrigin(0.5);
  }

  // The boss's hall: pillars, banners and torches over a stone floor.
  private drawHall() {
    const c = HALLS[bossOn(this.run.level) ?? 'goblinKing'];
    const shade = (color: number, by: number) => Phaser.Display.Color.ValueToColor(color).lighten(by).color;
    const g = this.add.graphics();
    g.fillGradientStyle(c.wall, c.wall, c.wallLow, c.wallLow, 1).fillRect(0, 0, 720, 440);
    g.fillGradientStyle(c.floor, c.floor, c.floorLow, c.floorLow, 1).fillRect(0, 440, 720, 400);
    g.fillStyle(0x14101f, 1).fillRect(0, 735, 720, 545);
    g.lineStyle(3, c.floorLow, 0.7);
    for (const y of [475, 530, 615]) g.lineBetween(0, y, 720, y);
    for (let i = -6; i <= 6; i++) g.lineBetween(360 + i * 70, 440, 360 + i * 190, 735);
    for (const x of [0, 340, 660]) {
      g.fillStyle(c.pillar, 1).fillRect(x, 0, 60, 440);
      g.fillStyle(shade(c.pillar, 12), 1).fillRect(x, 0, 14, 440);
      g.fillStyle(shade(c.pillar, 5), 1).fillRect(x - 10, 415, 80, 28);
    }
    for (const x of [130, 480]) {
      g.fillStyle(c.banner, 1).fillRect(x, 0, 120, 250);
      g.fillStyle(c.banner, 1).fillTriangle(x, 250, x + 120, 250, x + 60, 300);
      g.lineStyle(5, c.trim, 1).strokeRect(x + 8, -10, 104, 250);
    }
    for (const x of [370, 690]) {
      const flame = this.add.image(x, 285, 'fire').setScale(5).setTint(c.flame);
      this.add.circle(x, 285, 80, c.flame === 0xffffff ? 0xffb347 : c.flame, 0.1);
      this.tweens.add({ targets: flame, scaleX: 4.4, scaleY: 5.5, duration: 190, yoyo: true, repeat: -1, delay: x });
    }
  }

  private makeBar(x: number, y: number, width: number, name: string, color: number, max: number, value: number): Bar {
    this.add.rectangle(x, y, width, 122, 0x1d1630, 0.95).setOrigin(0).setStrokeStyle(3, 0x5a4a8a);
    this.label(x + 14, y + 24, name, name.length > 12 ? 21 : 27, '#ffffff', true).setOrigin(0, 0.5);
    this.add.rectangle(x + 14, y + 56, width - 28, 20, 0x0b0814).setOrigin(0, 0.5);
    const bar: Bar = {
      fill: this.add.rectangle(x + 14, y + 56, width - 28, 20, color).setOrigin(0, 0.5),
      text: this.label(x + width - 14, y + 24, '', 23, '#e9d8ff').setOrigin(1, 0.5),
      status: this.label(x + 14, y + 94, '', 20, '#ffd166').setOrigin(0, 0.5),
      width: width - 28,
      max,
      shown: value,
    };
    this.setBar(bar, value, false);
    return bar;
  }

  private setBar(bar: Bar, value: number, animate = true) {
    bar.shown = Phaser.Math.Clamp(value, 0, bar.max);
    bar.text.setText(`${bar.shown}/${bar.max}`);
    const scaleX = bar.shown / bar.max;
    if (animate) this.tweens.add({ targets: bar.fill, scaleX, duration: 260, ease: 'Cubic.easeOut' });
    else bar.fill.setScale(scaleX, 1);
  }

  private buildButtons() {
    const { spells, playerLevel } = this.run;
    const rows = Math.ceil(spells.length / 2) + 1; // the staff has the last row to itself
    const gap = BUTTONS_H / rows;
    const h = Math.min(gap - 10, 118);
    const make = (action: Action, x: number, y: number, w: number, name: string, info: string, color: number, textColor: string) => {
      const bg = this.add.rectangle(0, 0, w, h, 0x2a2140).setStrokeStyle(4, color).setInteractive({ useHandCursor: true });
      bg.on('pointerdown', () => bg.setFillStyle(0x45366b));
      bg.on('pointerout', () => bg.setFillStyle(0x2a2140));
      bg.on('pointerup', () => {
        bg.setFillStyle(0x2a2140);
        this.act(action);
      });
      const title = this.label(-w / 2 + 18, -20, name, 31, textColor, true).setOrigin(0, 0.5);
      const desc = this.label(-w / 2 + 18, 21, info, 21, '#e9d8ff').setOrigin(0, 0.5);
      const wait = this.label(w / 2 - 16, -20, '', 22, '#ffd166', true).setOrigin(1, 0.5);
      this.buttons.push({ action, box: this.add.container(x, y, [bg, title, desc, wait]), wait });
    };
    spells.forEach(({ key, rank }, i) => {
      const sp = spellInfo(key);
      const alone = i === spells.length - 1 && i % 2 === 0;
      make(key, alone ? 360 : i % 2 ? 538 : 182, BUTTONS_TOP + gap * (Math.floor(i / 2) + 0.5), alone ? 698 : 342, sp.name, battleText(key, rank), sp.color, sp.text);
    });
    make('staff', 360, BUTTONS_TOP + gap * (rows - 0.5), 698, 'Staff', `${staffDamage(playerLevel)} damage, always ready`, STAFF_COLOR, '#e9d8ff');
  }

  private menuButton(x: number, y: number, w: number, h: number, msg: string, size: number, onTap: () => void) {
    const bg = this.add.rectangle(0, 0, w, h, 0x2a2140).setStrokeStyle(3, 0xb388ff).setInteractive({ useHandCursor: true });
    bg.on('pointerup', () => {
      play('tap');
      onTap();
    });
    return this.add.container(x, y, [bg, this.label(0, 0, msg, size, '#e9d8ff', true)]);
  }

  private buildPause() {
    this.menuButton(60, 66, 76, 76, 'II', 34, () => this.setPaused(true));
    const shade = this.add.rectangle(360, 640, 720, 1280, 0x000000, 0.8).setInteractive(); // swallows taps
    const title = this.add.text(360, 400, 'Paused', { fontFamily: 'Georgia, serif', fontSize: '72px', color: '#e9d8ff' }).setOrigin(0.5);
    const toggle = (x: number, label: () => string, flip: () => void) => {
      const button = this.menuButton(x, 860, 202, 100, label(), 32, () => {
        flip();
        (button.getAt(1) as Phaser.GameObjects.Text).setText(label());
      });
      return button;
    };
    const shaking = this.menuButton(360, 980, 420, 100, shakeLabel(), 32, () => {
      toggleShake(this);
      (shaking.getAt(1) as Phaser.GameObjects.Text).setText(shakeLabel());
    });
    this.pauseMenu = this.add
      .container(0, 0, [
        shade,
        title,
        this.menuButton(360, 600, 420, 100, 'Resume', 38, () => this.setPaused(false)),
        this.menuButton(360, 730, 420, 100, 'Quit to title', 38, () => this.scene.start('TitleScene')),
        toggle(251, musicLabel, toggleMusic),
        toggle(469, soundLabel, toggleSound),
        shaking,
        this.label(360, 1090, 'The fight is saved after every turn.', 28, '#cbbbe8'),
      ])
      .setDepth(DEPTH_MENU)
      .setVisible(false);
  }

  private setPaused(on: boolean) {
    if (!this.b || this.ended) return;
    this.pauseMenu.setVisible(on);
    if (!on && this.b.charging > 0 && !this.playing) this.act('banish'); // it was waiting to strike
  }

  // Everything that only changes between turns: the boss's next move, cooldowns and lasting effects.
  private refresh() {
    const b = this.b!;
    const move = BOSSES[b.boss].moves[b.move];
    const n = incoming(b);
    const shown = moveShown(b);
    const big = shown && this.heavy(n);
    const hint = this.run.spells.some((k) => k.key === 'reveal') ? 'Reveal would expose it' : 'Watch for the moment he vanishes';
    this.intentName.setText(shown ? `Next: ${move.name}` : 'Next: ???');
    this.intentInfo
      .setText(!shown ? hint : n > 0 ? `${n} damage${move.locks ? ', locks a spell' : ' to you'}` : (move.info ?? ''))
      .setColor(!shown ? '#cbbbe8' : n > 0 ? '#ff8a80' : '#ffd166')
      .setFontSize(shown && n > 0 ? 24 : 21);
    this.intentBox.setStrokeStyle(big ? 7 : 4, big ? 0xff3b4e : !shown || n > 0 ? 0xb388ff : 0xffd166);
    this.tweens.add({ targets: this.boss, alpha: this.bossAlpha(), duration: 200 });
    const list = (items: (string | false)[]) => items.filter(Boolean).join(' · ');
    this.bossBar.status.setText(list([b.burn.turns > 0 && `Burn ${b.burn.turns}`, b.hex.turns > 0 && `Hex ${b.hex.turns}`, b.faded > 0 && `Faded ${b.faded}`, b.exposed > 0 && `Seen ${b.exposed}`, b.boost > 0 && `Weak +${b.boost}%`]));
    this.heroBar.status.setText(list([b.dodge > 0 && 'Dodging', b.thorns.turns > 0 && `Thorns ${b.thorns.turns}`, b.charging > 0 && 'Charging Banish']));
    this.setBar(this.bossBar, b.bossHp);
    this.setBar(this.heroBar, b.hp);
    for (const { action, box, wait } of this.buttons) {
      const left = action === 'staff' ? 0 : (b.cooldowns[action] ?? 0);
      const shut = locked(b, action);
      wait.setText(shut ? `Locked ${b.lock.turns}` : left > 0 ? `${left} turn${left === 1 ? '' : 's'}` : '').setColor(shut ? '#7fd8c4' : '#ffd166');
      box.setAlpha(this.busy ? 0.5 : shut || left > 0 ? 0.4 : 1);
    }
  }

  // A blow worth saving a defence for.
  private heavy(n: number) {
    return n >= this.b!.maxHp * 0.2;
  }

  // See-through while faded, and while out of sight before a backstab.
  private bossAlpha() {
    const b = this.b!;
    return b.bossHp > 0 && (b.faded > 0 || BOSSES[b.boss].moves[b.move].unseen) ? UNSEEN_ALPHA : 1;
  }

  // ---- Turns ----

  private yourTurn(prompt = true) {
    this.busy = false;
    if (prompt) this.message.setText('Your move!');
    this.refresh();
  }

  private act(action: Action) {
    if (!this.b || this.ended || this.pauseMenu.visible) return;
    const releasing = this.b.charging > 0;
    if (this.busy && !releasing) return;
    if (!releasing && !ready(this.b, action)) {
      play('deny');
      const shut = locked(this.b, action);
      const n = shut ? this.b.lock.turns : this.b.cooldowns[action as Spell]!;
      this.message.setText(`${spellInfo(action as Spell).name} is ${shut ? 'locked for' : 'ready in'} ${n} turn${n === 1 ? '' : 's'}`);
      return;
    }
    if (this.playing) return;
    this.busy = true;
    const events = takeTurn(this.b, action, this.run.spells, this.run.playerLevel);
    const last = events[events.length - 1].type;
    let next: Run | undefined;
    if (last === 'lost') {
      this.ended = true;
      clearRun();
    } else if (last === 'won') {
      this.ended = true;
      next = this.reward();
    } else saveRun(this.run);
    for (const { box } of this.buttons) box.setAlpha(0.5);
    void this.play(events, next);
  }

  // The next floor, with the spoils; saved at once so the win can't be lost.
  private reward(): Run {
    const { atBoss: _a, battle: _b, ...rest } = this.run;
    recordFloor(rest.level);
    const next: Run = { ...rest, level: rest.level + 1, hearts: Math.min(MAX_HEARTS, rest.hearts + 1) };
    addXp(next, XP_BOSS);
    if (next.spells.length < MAX_SPELLS) next.slotPicks++;
    nextCards(next);
    saveRun(next);
    return next;
  }

  private async play(events: BattleEvent[], next?: Run) {
    this.playing = true;
    for (const e of events) await this.show(e);
    this.playing = false;
    if (this.ended) {
      if (next) this.showWin(next);
      else this.showLoss();
    } else if (this.b!.charging > 0) {
      this.refresh();
      this.message.setText('Banish is ready to strike!');
      await this.wait(650);
      this.act('banish');
    } else this.yourTurn();
  }

  private wait(ms: number) {
    return new Promise<void>((done) => this.time.delayedCall(ms, done));
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig) {
    return new Promise<void>((done) => this.tweens.add({ ...config, onComplete: () => done() }));
  }

  private async show(e: BattleEvent) {
    const boss = bossName(this.run.level);
    switch (e.type) {
      case 'cast':
        await this.showCast(e.spell);
        break;
      case 'release':
        this.message.setText('Banish strikes!');
        play('banish');
        await this.bolt(0xff5fa2, 34);
        break;
      case 'hitBoss': {
        const label = e.from === 'ember' ? 'Burn ' : e.from === 'thorns' ? 'Thorns ' : e.from === 'blink' ? 'Counter ' : '';
        play(e.boosted ? 'bigStrike' : e.from === 'ember' ? 'burn' : 'strike');
        this.setBar(this.bossBar, this.bossBar.shown - e.n);
        this.float(BOSS_X, BOSS_Y - 60, `${label}${e.n}${e.boosted ? '!' : ''}`, e.boosted ? '#ffd166' : '#ffffff', e.boosted ? 78 : 58);
        this.burst(BOSS_X, BOSS_Y, e.from === 'staff' ? STAFF_COLOR : spellInfo(e.from).color, e.boosted ? 22 : 12);
        this.boss.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        if (e.boosted || e.n >= BIG_STRIKE) {
          shake(this, 200, 0.011);
          this.ring(BOSS_X, BOSS_Y, e.boosted ? 0xffd166 : 0xffffff);
          hitStop(this, 80);
        } else hitStop(this, 35);
        await this.tween({ targets: this.boss, x: BOSS_X + 14, duration: 45, yoyo: true, repeat: 2 });
        this.boss.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        await this.wait(220);
        break;
      }
      case 'heal':
        if (e.n > 0) play('heal');
        this.setBar(this.heroBar, this.heroBar.shown + e.n);
        this.float(HERO_X, HERO_Y - 70, `+${e.n}`, '#7ff0bf', 54);
        await this.wait(350);
        break;
      case 'cancelled':
        this.message.setText(`${boss} is frozen and loses its move!`);
        await this.showIce();
        break;
      case 'bossMove':
        this.message.setText(e.attack ? `${boss}: ${e.name}!` : `${boss} ${e.say ?? ''}`);
        // bossAlpha() is below 1 when it has just slipped out of sight.
        play(e.attack ? 'lunge' : this.bossAlpha() < 1 ? 'vanish' : 'bossWindup');
        if (e.attack) {
          await this.tween({ targets: this.boss, x: HERO_X + 130, y: HERO_Y - 110, alpha: 1, duration: 260, ease: 'Back.easeIn' });
        } else if (this.bossAlpha() < 1) {
          await this.tween({ targets: this.boss, alpha: UNSEEN_ALPHA, duration: 500 });
          await this.wait(350);
        } else {
          this.boss.setTint(0xff8a80);
          await this.tween({ targets: this.boss, x: BOSS_X + 40, duration: 300, yoyo: true, hold: 250, ease: 'Sine.easeInOut' });
          this.boss.clearTint();
        }
        break;
      case 'locked':
        play('lock');
        this.message.setText(`${boss} locks your ${spellInfo(e.spell).name}!`);
        this.float(HERO_X, HERO_Y - 60, `${spellInfo(e.spell).name} locked`, '#7fd8c4', 40);
        this.burst(HERO_X, HERO_Y, 0x7fd8c4, 14);
        await this.wait(750);
        break;
      case 'rose':
        this.message.setText(`${boss} falls...`);
        play('bossFall');
        await this.tween({ targets: this.boss, x: BOSS_X, angle: 85, y: BOSS_Y + 110, alpha: 0.5, duration: 450, ease: 'Cubic.easeIn' });
        await this.wait(650);
        this.message.setText(`...and rises again!`);
        play(this.b!.boss);
        this.burst(BOSS_X, BOSS_Y, 0xe8e4d4, 24);
        shake(this, 260, 0.01);
        this.setBar(this.bossBar, e.hp);
        await this.tween({ targets: this.boss, angle: 0, y: BOSS_Y, alpha: 1, duration: 450, ease: 'Back.easeOut' });
        await this.wait(450);
        break;
      case 'dodged':
        this.message.setText('You blink out of the way!');
        play('blink');
        this.burst(HERO_X, HERO_Y, 0xc77dff, 14);
        await this.tween({ targets: this.hero, x: HERO_X - 120, alpha: 0.2, duration: 160, yoyo: true, hold: 120 });
        await this.bossReturns();
        break;
      case 'hitYou':
        this.setBar(this.heroBar, this.heroBar.shown - e.n);
        if (e.absorbed > 0) play('block');
        if (e.n > 0) play(this.heavy(e.n) ? 'bigHurt' : 'hurt');
        if (e.absorbed > 0) this.float(HERO_X, HERO_Y - 120, `Blocked ${e.absorbed}`, '#7ff0bf', 40);
        if (e.n > 0) {
          this.float(HERO_X, HERO_Y - 50, `-${e.n}`, '#ff8a80', this.heavy(e.n) ? 78 : 58);
          shake(this, this.heavy(e.n) ? 260 : 140, this.heavy(e.n) ? 0.016 : 0.007);
          this.cameras.main.flash(150, 160, 20, 40);
          this.burst(HERO_X, HERO_Y, 0xff5a5a, this.heavy(e.n) ? 22 : 10);
          if (this.heavy(e.n)) this.ring(HERO_X, HERO_Y, 0xff5a5a);
          hitStop(this, this.heavy(e.n) ? 110 : 45);
        }
        this.wardRing.setVisible(false);
        await this.bossReturns();
        break;
      case 'won':
        this.message.setText(`${boss} falls!`);
        stopMusic();
        this.tweens.killTweensOf(this.boss);
        // The last blow hangs for a beat, then the boss comes apart.
        this.boss.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        hitStop(this, 220);
        await this.wait(220);
        this.boss.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        for (let i = 0; i < 4; i++) {
          this.burst(BOSS_X + Phaser.Math.Between(-90, 90), BOSS_Y + Phaser.Math.Between(-90, 90), i % 2 ? 0xffd166 : 0xff6b35, 16);
          play('kill');
          shake(this, 120, 0.008);
          await this.wait(200);
        }
        this.cameras.main.flash(350, 255, 240, 200);
        shake(this, 420, 0.018);
        this.ring(BOSS_X, BOSS_Y, 0xffd166);
        this.ring(BOSS_X, BOSS_Y, 0xffffff, 130);
        this.burst(BOSS_X, BOSS_Y, 0xffd166, 40);
        play('bossFall');
        await this.tween({ targets: this.boss, angle: 85, y: BOSS_Y + 110, alpha: 0, duration: 600, ease: 'Cubic.easeIn' });
        break;
      case 'lost':
        this.message.setText('You fall...');
        stopMusic();
        play('gameOver');
        await this.tween({ targets: this.hero, angle: -85, y: HERO_Y + 70, alpha: 0.3, duration: 600, ease: 'Cubic.easeIn' });
        break;
    }
  }

  private async bossReturns() {
    await this.tween({ targets: this.boss, x: BOSS_X, y: BOSS_Y, duration: 300, ease: 'Cubic.easeOut' });
  }

  private async showCast(action: Action) {
    const color = action === 'staff' ? STAFF_COLOR : spellInfo(action).color;
    const name = action === 'staff' ? 'You swing your staff!' : action === 'banish' ? 'You gather power to Banish...' : `You cast ${spellInfo(action).name}!`;
    this.message.setText(name);
    play(action === 'banish' ? 'charge' : action);
    await this.tween({ targets: this.hero, y: HERO_Y - 26, duration: 110, yoyo: true, ease: 'Sine.easeOut' });
    if (action === 'ward' || action === 'blink' || action === 'thorns' || action === 'banish') {
      if (action === 'ward') this.wardRing.setVisible(true);
      const ring = this.add.circle(HERO_X, HERO_Y, 130).setStrokeStyle(9, color).setDepth(DEPTH_FX);
      this.burst(HERO_X, HERO_Y, color, 14);
      await this.tween({ targets: ring, scale: { from: action === 'banish' ? 1.6 : 0.4, to: action === 'banish' ? 0.2 : 1.4 }, alpha: { from: 1, to: 0.1 }, duration: 380 });
      ring.destroy();
    } else await this.bolt(color, action === 'blast' ? 26 : 18);
    // These two have no hit to show right away.
    if (action === 'ember' || action === 'hex') {
      this.burst(BOSS_X, BOSS_Y, color, 18);
      this.float(BOSS_X, BOSS_Y - 60, action === 'ember' ? 'On fire!' : 'Hexed!', spellInfo(action).text, 50);
      await this.wait(380);
    }
  }

  private async bolt(color: number, size: number) {
    const ball = this.add.circle(HERO_X + 70, HERO_Y - 50, size, color).setStrokeStyle(5, 0xffffff, 0.8).setDepth(DEPTH_FX);
    await this.tween({ targets: ball, x: BOSS_X, y: BOSS_Y, duration: 230, ease: 'Quad.easeIn' });
    ball.destroy();
  }

  private async showIce() {
    const ice = this.add.rectangle(BOSS_X, BOSS_Y, 300, 300, 0x8ab4ff, 0.4).setStrokeStyle(7, 0xe3f0ff).setDepth(DEPTH_FX);
    this.boss.setTint(0x9cc4ff);
    await this.wait(700);
    play('shatter');
    this.burst(BOSS_X, BOSS_Y, 0xe3f0ff, 20);
    this.boss.clearTint();
    ice.destroy();
  }

  private float(x: number, y: number, msg: string, color: string, size: number) {
    const t = this.label(x, y, msg, size, color, true).setStroke('#14101f', 9).setDepth(DEPTH_FX + 1);
    this.tweens.add({ targets: t, y: y - 110, duration: 950, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, delay: 550, duration: 400, onComplete: () => t.destroy() });
  }

  // A shockwave.
  private ring(x: number, y: number, color: number, delay = 0) {
    const r = this.add.circle(x, y, 120).setStrokeStyle(12, color).setDepth(DEPTH_FX).setScale(0.3).setAlpha(0);
    this.tweens.add({ targets: r, scale: 2.2, alpha: { from: 0.9, to: 0 }, delay, duration: 420, ease: 'Cubic.easeOut', onComplete: () => r.destroy() });
  }

  private burst(x: number, y: number, color: number, count: number) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const far = 90 + Math.random() * 110;
      const p = this.add.rectangle(x, y, 14, 14, i % 3 ? color : 0xffffff).setDepth(DEPTH_FX);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * far, y: y + Math.sin(a) * far, alpha: 0, angle: 200, duration: 480, ease: 'Cubic.easeOut', onComplete: () => p.destroy() });
    }
  }

  // ---- The end ----

  private showEnd(title: string, color: string, lines: string, buttons: [string, () => void][]) {
    this.pauseMenu.setVisible(false);
    const shade = this.add.rectangle(360, 640, 720, 1280, 0x000000, 0.82).setInteractive();
    const head = this.add.text(360, 400, title, { fontFamily: 'Georgia, serif', fontSize: '62px', color, align: 'center', wordWrap: { width: 660 } }).setOrigin(0.5);
    const menu = this.add
      .container(0, 0, [shade, head, this.label(360, 540, lines, 32, '#e9d8ff').setLineSpacing(10), ...buttons.map(([msg, go], i) => this.menuButton(360, 710 + i * 130, 460, 100, msg, 38, go))])
      .setDepth(DEPTH_MENU)
      .setAlpha(0);
    this.tweens.add({ targets: menu, alpha: 1, duration: 300 });
  }

  private showWin(next: Run) {
    play('victory');
    const lines = [`+${XP_BOSS} XP`];
    if (next.slotPicks > 0) lines.push('You earned a new spell slot!');
    this.showEnd(`${bossName(this.run.level)} defeated!`, '#ffd166', lines.join('\n'), [[`On to floor ${next.level}`, () => this.scene.start('MazeScene', next)]]);
  }

  private showLoss() {
    this.showEnd('Your run is over', '#ff8a80', `The ${bossName(this.run.level)} beat you on floor ${this.run.level}`, [
      ['New run', () => this.scene.start('MazeScene', { level: 1 })],
      ['Quit to title', () => this.scene.start('TitleScene')],
    ]);
  }
}
