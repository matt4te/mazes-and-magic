import Phaser from 'phaser';
import { ambush, charged, keen, raging, rich, scouted, Action, armorUp, Battle, battleText, BattleEvent, bossMaxHp, bossName, BOSSES, BossKey, foeOf, Fighter, comboIn, comboTimes, copying, CRACK_HIT, echoing, fusedText, incoming, lastFloor, locked, mirrored, moveInfo, moveShown, named, pairText, ready, rushing, shape, takeTurn, WEAPONS, clocked, clockFace, sleeps, AWAKE_HURT, AWAKE_TURNS, WAKE_FULL, answerDeal, FALSE_END, GRUDGE, hitBonus, POTION_HIT, weaponHit, CANDLES, submerged, wouldFreeze, WORN_HURT } from '../battle';
import { BossHero, joinsAfter, noteIntroduced } from '../heroes';
import { introduce } from '../introduce';
import { isNew } from '../bestiary';
import { MeetCard, openMeetings } from '../meetCard';
import { LIGHT, lightScale, makeLightTexture } from '../dungeon';
import { HALL_TORCHES, HallKey, hallLight, makeBossHall } from '../hallArt';
import { openBuild } from '../build';
import { helpDot, openHelp } from '../helpPage';
import { openLevelUp } from '../levelUp';
import { callingInfo } from '../calling';
import { needsSpirit, spiritFrame, spiritInfo, TRIP } from '../spirit';
import { openSpirits } from '../spiritMenu';
import type { Descent } from './DescentScene';
import { curseAfter } from '../chest';
import { countDeed } from '../deeds';
import { addXp, applyCard, arrive, battleFor, bossSpoils, earnShortcut, endRun, heartsAfter, nextCards, openSlots, recordDeepWin, recordFloor, recordWin, rerollCards, Run, saveRun, Shortcut } from '../run';
import { runeInfo, runeOn } from '../runes';
import { quitToTitle } from '../practice';
import { practising } from '../store';
import { modeInfo } from '../difficulty';
import { firstWinOn } from '../firstWins';
import { heroLesson } from '../lessons';
import { openRemembered } from '../rememberCard';
import type { Aftermath } from './AftermathScene';
import { fusionInfo, lookOf } from '../fusion';
import { comboInfo, knownOf, PairKey, pairInfo, Spell, spellInfo, XP_BOSS } from '../spells';
import { clearStop, hitStop, shake, shakeLabel, toggleShake, zap } from '../juice';
import { musicLabel, playMusic, stopMusic, toggleMusic } from '../music';
import { play, soundLabel, toggleSound } from '../sound';
import { makeSpriteTextures, possessedKey, SPRITE_SIZE, torchKey } from '../sprites';
import { countCastIn, fightOn, newTally } from '../tally';
import { TITLE_PX } from '../titleArt';
import { heroLook, starlit } from '../unlock';
import { bossCharges, bossGold, maxHearts } from '../upgrades';
import { DULL, frame, Frame, GOLD, headingFont, iconKey, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from '../ui';
import { noteRun } from '../seen';
import { afterDeath } from './DraggedScene';

// A turn-based boss fight, behind the exit door of a boss floor. The rules are in src/battle.ts; this draws them.
// The fight is saved as soon as a turn is decided, before it's animated, so closing the app can't undo one.

const BOSS_X = 515;
const BOSS_Y = 335;
const HERO_X = 185;
const HERO_Y = 575;
const PET_X = 62; // your spirit pet, behind you
const PET_Y = 645;
const PACK_AT = [[0, 0], [66, 62], [-14, -92]]; // with Blood Bond fused it's three of them
const SERVANT_AT = [56, 500]; // the Gravecaller's servant, behind you too
const PET_RESTS = 0.45; // how faint it is until you send it in
const BUTTONS_TOP = 828;
const BUTTONS_H = 440;
const BIG_STRIKE = 24; // damage to the boss that shakes the screen
const DEPTH_FX = 10;
const DEPTH_MENU = 100;

const BOSS_SCALE = 9;
const MONSTER_SCALE = 15; // for the colosseum's, which are drawn smaller
const UNSEEN_ALPHA = 0.3;
const VENOM = 0xa8f05a;
const FROST = 0xa9ecf7;
const FROST_TEXT = '#a9ecf7';
const DEEP = 170; // how far down the Magma Wyrm goes
const FORM_TINT = 0xe6b8ff; // the Evil Wizard's magic shows through every shape he takes

type Bar = { title: Phaser.GameObjects.Text; fill: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text; status: Phaser.GameObjects.Text; width: number; max: number; shown: number };
type ActionButton = { action: Action; box: Phaser.GameObjects.Container; wait: Phaser.GameObjects.Text; desc: Phaser.GameObjects.Text; bg: Frame; color: number };

export class BattleScene extends Phaser.Scene {
  protected run!: Run;
  protected b?: Battle;
  private foe = ''; // the name of who's on screen
  private shortcut: Shortcut | null = null; // earned by winning this fight
  private greed = 0; // gold from the Greed rune, for the final blow
  private rested = false; // the Breather upgrade gave hearts back for this boss
  private firstWin: BossKey | null = null; // beaten for the first time, so the run is over
  private joining?: BossHero; // they join now that this boss has fallen
  private busy = true; // a turn is playing out, or the fight is over
  protected ended = false;
  private playing = false; // a turn is being animated
  private hero!: Phaser.GameObjects.Image;
  private boss!: Phaser.GameObjects.Image;
  private looks: Fighter = 'goblinKing'; // whose shape is on screen, which the rules can be a step ahead of
  private formBar!: Phaser.GameObjects.Rectangle; // what's left of the Evil Wizard's form
  private formLeft = 0;
  private awake = false; // whether the Sleeper on screen has its eyes open, which the rules can be a step ahead of
  private candles: Phaser.GameObjects.Image[] = []; // the Candle Monk's
  private lava!: Phaser.GameObjects.Container; // what shows of the Magma Wyrm while he's under
  private sunk = false; // he is, on screen, which the rules can be a step ahead of
  private bossBar!: Bar;
  private heroBar!: Bar;
  private intentBox!: Frame;
  private intentName!: Phaser.GameObjects.Text;
  private intentInfo!: Phaser.GameObjects.Text;
  private message!: Phaser.GameObjects.Text;
  private buttons: ActionButton[] = [];
  private clock: { when: Phaser.GameObjects.Text; hit: Phaser.GameObjects.Text; what: Phaser.GameObjects.Text }[] = []; // the Timekeeper's
  private wardRing!: Phaser.GameObjects.Arc;
  private decoy!: Phaser.GameObjects.Image; // stands in front of you while it lasts
  private servant?: Phaser.GameObjects.Image;
  private pack: Phaser.GameObjects.Image[] = []; // your spirit pet at your heels, or the three it splits into. Empty without the spell
  private petMove: 'stand' | 'run' | 'leap' = 'stand';
  private pauseMenu!: Phaser.GameObjects.Container;
  private dealing?: Phaser.GameObjects.Container; // Satan's offer, over the buttons until you answer it
  private meeting?: MeetCard; // a first-meeting card is open
  private closePage?: () => void; // set while "Your build" or "How to play" is open over the pause menu

  constructor(key = 'BattleScene') {
    super(key);
  }

  // ---- What ArenaScene does its own way ----

  protected makeBattle() {
    return battleFor(this.run);
  }

  // As soon as a turn is decided.
  protected save() {
    saveRun(this.run);
  }

  protected place(): HallKey {
    return foeOf(this.run) ?? 'goblinKing';
  }

  protected opening(fresh: boolean) {
    return fresh ? BOSSES[this.b!.boss].intro : 'The fight goes on. Your move!';
  }

  // The sound of whoever strides in.
  protected voice(): Parameters<typeof play>[0] {
    return this.awake ? 'wakeRoar' : (this.b!.boss as BossKey);
  }

  protected quit() {
    quitToTitle(this);
  }

  protected pauseNote() {
    return 'The fight is saved after every turn.';
  }

  protected lose() {
    endRun(this.run, { how: 'died', by: this.b!.boss as BossKey });
  }

  // For the run log. Call it before the turn is saved.
  protected count(action: Action | null, won: boolean) {
    const { log, level } = this.run;
    const b = this.b!;
    const fight = fightOn(log, b.boss as BossKey, level);
    fight.turns++;
    Object.assign(fight, { hp: Math.max(0, Math.round(b.hp)), of: b.maxHp, won });
    if (action && action !== 'staff') countCastIn(log, action, true);
    if (this.run.wind && !b.wind) log.wind ||= level;
  }

  protected finish(next?: Run) {
    if (next?.deep && this.run.level === FALSE_END) this.falseEnd(next);
    else if (next) this.meetHero(() => this.showWin(next));
    else if (this.firstWin) this.meetHero(() => this.goHome(this.firstWin!));
    else this.showRunEnd(this.b!.hp > 0);
  }

  init(run: Run) {
    this.run = { ...run, perks: run.perks ?? {}, boons: run.boons ?? {}, well: run.well ?? null, runes: run.runes ?? {}, casts: run.casts ?? {}, log: run.log ?? newTally() }; // jumping straight here in testing can leave them out
    this.busy = true;
    this.ended = false;
    this.playing = false; // quitting can cut a turn's animation short
    this.b = undefined;
    this.shortcut = null;
    this.joining = undefined;
    this.firstWin = null;
    this.rested = false;
    this.greed = 0;
    this.closePage = undefined;
    this.dealing = undefined;
    this.meeting = undefined;
    this.clock = [];
    this.candles = [];
    this.pack = [];
    this.petMove = 'stand';
    this.sunk = false;
    this.buttons = [];
  }

  create() {
    makeSpriteTextures(this);
    noteRun(this.run);
    this.drawHall();
    clearStop(this);
    this.cameras.main.fadeIn(500, 60, 0, 10);
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (this.meeting) {
        if (['Escape', 'Enter', ' '].includes(e.key)) this.meeting.tap();
      } else if (e.key === 'Escape' && this.closePage) this.closePage();
      else if (e.key === 'Escape') this.setPaused(!this.pauseMenu?.visible);
      else if (this.dealing) return;
      else if (e.key === '0') this.act('staff');
      else if (this.run.spells[Number(e.key) - 1]) this.act(this.run.spells[Number(e.key) - 1].key);
    });
    this.chooseCards();
  }

  // Level-ups earned on the way here are picked before the fight, so they count in it.
  protected chooseCards() {
    const { run } = this;
    if (run.picks + run.slotPicks === 0) {
      if (needsSpirit(run)) {
        openSpirits(this, DEPTH_MENU, (key) => {
          run.spirit = key;
          if (run.battle) run.battle.spirit = key;
          saveRun(run);
          this.begin();
        });
        return;
      }
      this.begin();
      return;
    }
    if (!run.cards.length) nextCards(run);
    openLevelUp(this, {
      cards: run.cards,
      held: run.spells,
      hero: run.hero,
      magic: run,
      runes: run.runes,
      picks: run.picks,
      depth: DEPTH_MENU,
      onPick: (card, replace) => {
        applyCard(run, card, replace);
        saveRun(run);
        this.chooseCards();
      },
      rerolls: run.rerolls,
      onReroll: () => {
        rerollCards(run);
        saveRun(run);
        this.chooseCards();
      },
    });
  }

  protected begin() {
    const fresh = !this.run.battle;
    this.run.battle ??= this.makeBattle();
    this.run.potion = false; // it's in the fight now
    const b = (this.b = this.run.battle);
    this.save();
    this.foe = BOSSES[b.boss].name;
    playMusic(this.place());

    this.add.ellipse(BOSS_X, BOSS_Y + 140, 330, 64, 0x000000, 0.4);
    this.add.ellipse(HERO_X, HERO_Y + 108, 270, 54, 0x000000, 0.4);
    this.looks = shape(b);
    this.boss = this.add.image(BOSS_X, BOSS_Y, BOSSES[this.looks].sprite).setScale(this.foeScale());
    this.plainBoss();
    this.candles = Array.from({ length: CANDLES }, (_, i) => this.add.image(BOSS_X + (i - (CANDLES - 1) / 2) * 100, BOSS_Y + 152, 'candleOut').setScale(4));
    this.showCandles(b.candles);
    const pool = this.add.ellipse(0, 0, 340, 74, 0xff7a2a).setStrokeStyle(7, 0xffe27a);
    const fin = this.add.image(-60, -38, 'wyrmFin').setScale(6);
    this.lava = this.add.container(BOSS_X, BOSS_Y + 130, [pool, fin]).setVisible(false);
    this.tweens.add({ targets: fin, x: 60, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: pool, scaleX: 1.05, scaleY: 0.92, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    if (submerged(b)) this.setSunk(true);
    this.hero = this.add.image(HERO_X, HERO_Y, heroLook()).setScale(224 / SPRITE_SIZE);
    this.decoy = this.add.image(HERO_X + 118, HERO_Y + 36, heroLook()).setScale(150 / SPRITE_SIZE).setTint(0xf0d79a).setAlpha(0.9).setVisible(b.decoy > 0);
    const held = b.spirit && knownOf(this.run.spells, 'tame');
    this.pack = held ? PACK_AT.slice(0, held.key === 'tame' && held.with ? 3 : 1).map(([x, y]) => this.add.image(PET_X + x, PET_Y + y, b.spirit!).setScale(118 / SPRITE_SIZE)) : [];
    this.showPack();
    this.servant = b.calling?.key === 'grave' ? this.add.image(SERVANT_AT[0], SERVANT_AT[1], possessedKey(this, 'skeleton', 'grave', callingInfo('grave').color)).setScale(112 / SPRITE_SIZE) : undefined;
    this.wardRing = this.add.circle(HERO_X, HERO_Y, 135, 0x4fd69c, 0.16).setStrokeStyle(6, 0x7ff0bf).setVisible(false);

    this.bossBar = this.makeBar(24, 128, 320, this.foe, 0xe8384f, bossMaxHp(b), b.bossHp);
    this.formBar = this.add.rectangle(38, 206, 292, 8, 0xc77dff).setOrigin(0, 0.5);
    this.setForm(b.form?.hp ?? 0, false);
    if (sleeps(b)) this.dream();
    this.heroBar = this.makeBar(376, 590, 320, `You · Lv ${this.run.playerLevel}`, 0x4fd69c, b.maxHp, b.hp);

    this.intentBox = frame(this, BOSS_X, 112, 356, 96, VIOLET, PANEL);
    this.intentName = this.label(BOSS_X, 94, '', 30, '#ffffff').setFontStyle('bold');
    this.intentInfo = this.label(BOSS_X, 130, '', 24, '#cbbbe8');
    frame(this, 360, 774, 700, 76, DULL, PANEL);
    this.message = this.label(360, 774, this.opening(fresh), 27, '#e9d8ff').setWordWrapWidth(660);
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
        play(this.voice());
        shake(this, 180, 0.008);
        this.breathe();
        this.greet(() => {
          if (b.deal) this.offer();
          else if (b.charging > 0) this.act('staff'); // saved mid-Banish: let it go
          else this.yourTurn(false);
          if (fresh && b.potion > 0) this.drink();
          if (fresh && scouted(b) > 0) this.float(BOSS_X, BOSS_Y - 90, `Scouted: -${Math.round(scouted(b) * 100)}%`, callingInfo('path').text, 46);
        });
      },
    });
    this.busy = true;
  }

  // The first time you face a boss, a card about him comes before your first turn. The colosseum's fighters have none.
  private greet(go: () => void) {
    const b = this.b!;
    const key = b.boss as BossKey;
    if (b.arena || !isNew(key)) {
      go();
      return;
    }
    this.meeting = openMeetings(this, [{ key }], DEPTH_MENU, () => {
      this.meeting = undefined;
      go();
    });
  }

  // Boss sprites are drawn at twice the size of a maze monster's.
  private foeScale() {
    return this.textures.get(BOSSES[this.looks].sprite).getSourceImage().width > SPRITE_SIZE * 1.5 ? BOSS_SCALE : MONSTER_SCALE;
  }

  private breathe() {
    this.tweens.add({ targets: this.boss, scaleY: this.foeScale() * 0.967, duration: sleeps(this.b!) ? 1700 : 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // The row of candles at the Candle Monk's feet, for him or the Evil Wizard in his shape.
  private showCandles(lit: number) {
    const shown = !!BOSSES[this.looks].candles;
    this.candles.forEach((c, i) => {
      const key = i < lit ? 'candleLit' : 'candleOut';
      if (shown && c.visible && c.texture.key !== key) this.burst(c.x, c.y - 20, key === 'candleLit' ? 0xffb347 : 0x8a8490, 7);
      c.setVisible(shown).setTexture(key);
    });
  }

  private setSunk(on: boolean) {
    this.sunk = on;
    this.lava.setVisible(on);
    this.boss.setAlpha(on ? 0 : 1);
  }

  // The Magma Wyrm bursts out of the lava.
  private async surface() {
    if (!this.sunk) return;
    this.setSunk(false);
    play('splash');
    play('magmaWyrm');
    this.burst(BOSS_X, BOSS_Y + 110, 0xff8a2a, 34);
    this.ring(BOSS_X, BOSS_Y + 60, 0xffe27a);
    shake(this, 320, 0.013);
    this.boss.setPosition(BOSS_X, BOSS_Y + DEEP);
    await this.tween({ targets: this.boss, y: BOSS_Y, duration: 300, ease: 'Back.easeOut' });
  }

  // The Evil Wizard, in a shape that isn't his own.
  private formed() {
    return this.b!.boss === 'wizard' && this.looks !== 'wizard';
  }

  // The trader's battle potion goes down as the fight starts. It isn't a turn, so it doesn't hold you up.
  private drink() {
    play('drink');
    const flask = this.add.image(HERO_X + 60, HERO_Y - 40, 'brew').setScale(5).setDepth(DEPTH_FX);
    this.tweens.add({ targets: flask, angle: -110, y: HERO_Y - 70, duration: 420, ease: 'Sine.easeInOut', onComplete: () => flask.destroy() });
    this.burst(HERO_X, HERO_Y, 0xff9a3c, 18);
    this.float(HERO_X, HERO_Y - 90, `Hits +${Math.round(POTION_HIT * 100)}%`, '#ffb066', 48);
  }

  // ---- Drawing ----

  protected label(x: number, y: number, msg: string, size: number, color: string, bold = false) {
    return this.add.text(x, y, msg, { ...(bold ? headingFont(msg) : { fontFamily: READ_FONT }), fontSize: `${bold ? Math.round(size * 1.12) : size}px`, color, fontStyle: bold ? 'bold' : 'normal', align: 'center' }).setOrigin(0.5);
  }

  // The boss's hall, with its torches flickering and sparks drifting up from the floor.
  private drawHall() {
    const boss = this.place();
    const color = hallLight(boss);
    makeLightTexture(this);
    this.add.image(0, 0, makeBossHall(this, boss)).setOrigin(0).setScale(TITLE_PX);
    const light = (x: number, y: number, radius: number, alpha: number) =>
      this.add.image(x, y, LIGHT).setScale(lightScale(radius)).setTint(color).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD);
    const back = light(BOSS_X, BOSS_Y + 20, 230, 0.16);
    this.tweens.add({ targets: back, alpha: 0.3, duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    for (const { x, y } of HALL_TORCHES) {
      const glow = light(x, y - 24, 160, 0.42);
      this.tweens.add({ targets: glow, alpha: 0.3, scale: glow.scale * 0.94, duration: 150 + x / 8, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const torch = this.add.image(x, y, torchKey(boss)).setScale(5);
      this.tweens.add({ targets: torch, scaleX: 5.3, duration: 190 + x / 8, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    for (let i = 0; i < 14; i++) {
      const spark = this.add.rectangle(0, 0, TITLE_PX, TITLE_PX, color).setAlpha(0);
      const rise = () => {
        spark.setPosition(Phaser.Math.Between(10, 710), Phaser.Math.Between(460, 720));
        this.tweens.add({ targets: spark, x: spark.x + Phaser.Math.Between(-40, 40), y: spark.y - Phaser.Math.Between(120, 260), alpha: { from: 0.8, to: 0 }, delay: Phaser.Math.Between(0, 2500), duration: Phaser.Math.Between(2500, 4500), onComplete: rise });
      };
      rise();
    }
  }

  private makeBar(x: number, y: number, width: number, name: string, color: number, max: number, value: number): Bar {
    frame(this, x, y, width, 124, DULL, PANEL).setOrigin(0);
    const title = this.label(x + 14, y + 24, name, 28, '#ffffff').setFontStyle('bold').setOrigin(0, 0.5);
    title.setScale(Math.min(1, (width - 126) / title.width)); // clear of the numbers
    this.add.rectangle(x + 10, y + 56, width - 20, 28, 0x0b0814).setOrigin(0, 0.5);
    const bar: Bar = {
      title,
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

  private setForm(left: number, animate = true) {
    this.formLeft = Math.max(0, left);
    const scaleX = this.formLeft / (this.b!.form?.max ?? Math.max(1, this.formLeft));
    if (animate) this.tweens.add({ targets: this.formBar, scaleX, duration: 260, ease: 'Cubic.easeOut' });
    else this.formBar.setScale(scaleX, 1);
  }

  // The Sleeper as the fight finds it. While it's asleep, z's drift up from it.
  private dream() {
    this.awake = this.b!.awake > 0;
    this.boss.setTexture(this.awake ? 'sleeperAwake' : 'sleeper');
    this.time.addEvent({
      delay: 1300,
      loop: true,
      callback: () => {
        if (this.awake || this.ended) return;
        const z = this.label(BOSS_X + 80, BOSS_Y - 100, 'z', 44, '#ffd3dc', true).setStroke('#14101f', 7).setAlpha(0.9);
        this.tweens.add({ targets: z, x: z.x + 60, y: z.y - 60, scale: 1.4, alpha: 0, duration: 2100, onComplete: () => z.destroy() });
      },
    });
    this.setWaking(this.b!.waking, false);
  }

  // The bar under the Sleeper's health: how near it is to waking, or how long it has left awake.
  private setWaking(waking: number, animate = true) {
    const scaleX = this.awake ? this.b!.awake / AWAKE_TURNS : waking / WAKE_FULL;
    this.formBar.setFillStyle(this.awake ? 0xff8a4a : waking >= WAKE_FULL * 0.6 ? 0xffe27a : 0x8fd6c8);
    if (animate) this.tweens.add({ targets: this.formBar, scaleX, duration: 260, ease: 'Cubic.easeOut' });
    else this.formBar.setScale(scaleX, 1);
  }

  // The boss's normal colours, after a flash or a tint.
  private plainBoss() {
    this.boss.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    if (this.formed()) this.boss.setTint(FORM_TINT);
  }

  // Spins the Evil Wizard into another shape, or back into his own.
  private async changeShape(to: Fighter) {
    this.burst(BOSS_X, BOSS_Y, 0xc77dff, 26);
    this.ring(BOSS_X, BOSS_Y, 0xff6ad8);
    await this.tween({ targets: this.boss, scaleX: 0, x: BOSS_X, y: BOSS_Y, alpha: 1, duration: 220, ease: 'Cubic.easeIn' });
    this.setSunk(false);
    this.looks = to;
    this.showCandles(this.b!.candles);
    this.boss.setTexture(BOSSES[to].sprite);
    this.plainBoss();
    await this.tween({ targets: this.boss, scaleX: BOSS_SCALE, duration: 320, ease: 'Back.easeOut' });
  }

  // The Timekeeper's clock takes the place of the "next move" box: three columns, for now, next turn and the turn after.
  private showClock() {
    const b = this.b!;
    this.intentName.setText('');
    this.intentInfo.setText('');
    if (!this.clock.length) {
      this.clock = [0, 1, 2].map((i) => {
        const x = BOSS_X + (i - 1) * 112;
        return { when: this.label(x, 87, '', 19, '#cbbbe8').setFontStyle('bold'), hit: this.label(x, 112, '', 32, '#ffffff').setFontStyle('bold'), what: this.label(x, 136, '', 17, '#cbbbe8') };
      });
      for (const x of [-56, 56]) this.add.rectangle(BOSS_X + x, 112, 3, 74, VIOLET, 0.5);
    }
    const face = clockFace(b);
    face.forEach(({ n, name, tolls }, i) => {
      const { when, hit, what } = this.clock[i];
      when.setText(['This turn', 'Next turn', 'Then'][i]);
      hit.setText(n ? String(n) : '-').setColor(tolls ? '#ff4d5e' : !n ? '#7a6d99' : i === 0 ? '#ff8a80' : '#ffd166');
      what.setText(name).setColor(tolls ? '#ff8a80' : '#cbbbe8');
    });
    this.intentBox.look({ trim: face[0].tolls || this.heavy(face[0].n) ? 0xff3b4e : face[1].tolls ? GOLD : VIOLET, heavy: face[0].tolls || face[1].tolls });
  }

  private buildButtons() {
    const { spells } = this.run;
    const rows = Math.ceil(spells.length / 2) + 1; // the staff has the last row to itself
    const gap = BUTTONS_H / rows;
    const h = Math.min(gap - 10, 118);
    const weapon = WEAPONS[this.b!.weapon];
    const make = (action: Action, x: number, y: number, w: number, name: string, info: string, color: number, textColor: string, sprite = iconKey(action)) => {
      const bg = frame(this, 0, 0, w, h, color, STONE).press();
      bg.on('pointerup', () => this.act(action));
      const icon = this.add.image(-w / 2 + 40, -18, sprite).setScale(2.5);
      const title = this.label(-w / 2 + 70, -20, name, 31, textColor).setFontStyle('bold').setOrigin(0, 0.5);
      const desc = this.label(-w / 2 + 18, 21, info, 21, '#e9d8ff').setOrigin(0, 0.5);
      const wait = this.label(w / 2 - 16, -20, '', 22, '#ffd166').setOrigin(1, 0.5);
      const mark = action === 'staff' ? [] : [action, this.known(action)?.with].flatMap((s) => (s && this.b!.runes[s]) ?? []).map((rune, i) => this.add.image(-w / 2 + 14 + i * 24, -h / 2 + 12, runeInfo(rune).icon).setScale(1.7));
      this.buttons.push({ action, box: this.add.container(x, y, [bg, icon, title, desc, wait, ...mark]), wait, desc, bg, color });
    };
    spells.forEach((k, i) => {
      const { key } = k;
      const sp = lookOf(k);
      const alone = i === spells.length - 1 && i % 2 === 0;
      make(key, alone ? 360 : i % 2 ? 538 : 182, BUTTONS_TOP + gap * (Math.floor(i / 2) + 0.5), alone ? 698 : 342, sp.name, this.describe(key), sp.color, sp.text, sp.icon);
    });
    make('staff', 360, BUTTONS_TOP + gap * (rows - 0.5), 698, weapon.name, this.describe('staff'), weapon.color, '#e9d8ff', weapon.icon);
  }

  protected menuButton(x: number, y: number, w: number, h: number, msg: string, size: number, onTap: () => void) {
    const bg = frame(this, 0, 0, w, h, VIOLET, STONE).press();
    bg.on('pointerup', () => {
      play('tap');
      onTap();
    });
    return this.add.container(x, y, [bg, this.label(0, 0, msg, size, '#e9d8ff', true)]);
  }

  private buildPause() {
    this.menuButton(60, 66, 76, 76, 'II', 34, () => this.setPaused(true));
    const shade = this.add.rectangle(360, 640, 720, 1280, 0x000000, 0.8).setInteractive(); // swallows taps
    const title = this.add.text(360, 330, 'Paused', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '72px', color: '#e9d8ff' }).setOrigin(0.5);
    const { name, text } = modeInfo(this.run.mode);
    const mode = this.label(360, 390, name, 28, text); // the difficulty level
    const toggle = (x: number, label: () => string, flip: () => void) => {
      const button = this.menuButton(x, 890, 202, 92, label(), 32, () => {
        flip();
        (button.getAt(1) as Phaser.GameObjects.Text).setText(label());
      });
      return button;
    };
    const shaking = this.menuButton(360, 996, 420, 92, shakeLabel(), 32, () => {
      toggleShake(this);
      (shaking.getAt(1) as Phaser.GameObjects.Text).setText(shakeLabel());
    });
    const help = this.menuButton(360, 672, 420, 92, 'How to play', 38, () => this.showHelp());
    this.markHelp = helpDot(this, help, 420, 92);
    this.pauseMenu = this.add
      .container(0, 0, [
        shade,
        title,
        mode,
        this.menuButton(360, 460, 420, 92, 'Resume', 38, () => this.setPaused(false)),
        this.menuButton(360, 566, 420, 92, 'Your build', 38, () => this.showBuild()),
        help,
        this.menuButton(360, 778, 420, 92, practising ? 'Leave practice' : 'Quit to title', 38, () => this.quit()),
        toggle(251, musicLabel, toggleMusic),
        toggle(469, soundLabel, toggleSound),
        shaking,
        this.label(360, 1090, practising ? 'Practice: nothing is saved.' : this.pauseNote(), 28, '#cbbbe8'),
      ])
      .setDepth(DEPTH_MENU)
      .setVisible(false);
  }

  private markHelp?: () => void; // the dot on its button

  private showHelp() {
    this.closePage = openHelp(this, { depth: DEPTH_MENU + 1, onClose: () => (this.markHelp?.(), (this.closePage = undefined)) });
  }

  private showBuild() {
    this.closePage = openBuild(this, { run: this.run, wind: this.b!.wind, depth: DEPTH_MENU + 1, onClose: () => (this.closePage = undefined) });
  }

  private setPaused(on: boolean) {
    if (!this.b || this.ended) return;
    if (on) this.markHelp?.();
    this.pauseMenu.setVisible(on);
    if (!on && this.b.charging > 0 && !this.playing && !this.b.deal) this.act('banish'); // it was waiting to strike
  }

  // Everything that only changes between turns: the boss's next move, cooldowns and lasting effects.
  private refresh() {
    const b = this.b!;
    const move = BOSSES[shape(b)].moves[b.move];
    const n = incoming(b);
    const shown = moveShown(b);
    const big = shown && this.heavy(n);
    const hint = knownOf(this.run.spells, 'reveal') ? 'Reveal would expose it' : 'Watch for the moment he vanishes';
    this.intentName.setText(shown ? `Next: ${move.name}` : 'Next: ???');
    this.intentInfo
      .setText(!shown ? hint : n > 0 ? `${n} damage${move.locks ? ', locks a spell' : move.venom ? ', then venom' : move.stirs ? ', and it stirs' : move.lights ? ', lights one' : move.snuffs ? ". You can't snuff it" : ' to you'}` : moveInfo(b))
      .setColor(!shown ? '#cbbbe8' : n > 0 ? '#ff8a80' : '#ffd166')
      .setFontSize(shown && n > 0 ? 24 : 21);
    this.intentBox.look({ trim: big ? 0xff3b4e : !shown || n > 0 ? VIOLET : GOLD, heavy: big });
    if (clocked(b)) this.showClock();
    this.tweens.add({ targets: this.boss, alpha: this.bossAlpha(), duration: 200 });
    const list = (items: (string | false | null)[]) => items.filter(Boolean).join(' · ');
    this.bossBar.status.setText(list([!!b.arena && `${b.arena.size - b.arena.left.length} of ${b.arena.size}`, sleeps(b) && (b.awake > 0 ? `Awake ${b.awake} · Takes x${AWAKE_HURT}` : `Asleep, ${Math.floor((b.waking / WAKE_FULL) * 100)}% awake`), b.form && `Form ${b.form.plan.length + 1}`, b.braced > 0 && `Braced ${b.braced}`, b.burn.turns > 0 && `Burn ${b.burn.turns}`, b.hex.turns > 0 && `Hex ${b.hex.turns}`, armorUp(b) && `Armored (${CRACK_HIT}+ cracks it)`, b.cracked > 0 && `Cracked ${b.cracked}`, b.glass > 0 && `Glass ${b.glass}`, !!BOSSES[shape(b)].candles && `Candles ${b.candles}/${CANDLES}`, submerged(b) && 'Under the lava', b.worn > 0 && `Worn out ${b.worn} · Takes x${WORN_HURT}`, b.faded > 0 && `Faded ${b.faded}`, b.exposed > 0 && `Seen ${b.exposed}`, b.boost > 0 && `Weak +${b.boost}%`, b.deals > 0 && (b.wroth ? `Collecting: hits +${Math.round(GRUDGE * b.deals * 100)}%` : `Deals ${b.deals}`)]));
    this.heroBar.status.setText(list([(b.plate ?? 0) > 0 && `Shield ${b.plate}`, charged(b, 'blast') > 0 && `Charged +${Math.round(charged(b, 'blast') * 100)}%`, ambush(b) > 0 && `First hit x${ambush(b) + 1}`, rich(b) > 0 && `Gold +${Math.round(rich(b) * 100)}%`, raging(b) >= 0.01 && `Rage +${Math.round(raging(b) * 100)}%`, keen(b) > 0 && `Keen +${Math.round(keen(b) * 100)}%`, b.potion > 0 && `Potion ${b.potion}`, b.quick && 'Quick cast', b.wind && 'Second wind', !!b.shell && 'Shell', b.venom.turns > 0 && `Venom ${b.venom.power}, ${b.venom.turns} turn${b.venom.turns === 1 ? '' : 's'}`, b.cursed.turns > 0 && `Hits -${b.cursed.power}%, ${b.cursed.turns}`, b.decoy > 0 && `Decoy ${b.decoy}`, !!b.turning && `Swap ${b.turning}%`, !!b.pet && `${b.spirit ? spiritInfo(b.spirit).name : 'Pet'} ${b.pet}`, b.dodge > 0 && 'Dodging', b.thorns.turns > 0 && `Thorns ${b.thorns.turns}`, b.charging > 0 && 'Charging Banish', !!b.poised && 'Banish +50%']));
    for (const bar of [this.bossBar, this.heroBar]) bar.status.setScale(1).setScale(Math.min(1, bar.width / Math.max(1, bar.status.width)));
    this.decoy.setVisible(b.decoy > 0);
    this.showPack();
    if (this.hero.texture.key !== this.heroPose()) {
      this.hero.setTexture(this.heroPose());
      if (this.heroPose() === 'petraLit') this.burst(this.hero.x + 62, this.hero.y - 76, 0xff2f7a, 14);
    }
    if (sleeps(b)) this.setWaking(b.waking);
    else this.setForm(b.form?.hp ?? 0);
    this.setBar(this.bossBar, b.bossHp);
    this.setBar(this.heroBar, b.hp);
    for (const { action, box, wait, desc, bg, color } of this.buttons) {
      desc.setText(this.describe(action));
      const left = action === 'staff' ? 0 : (b.cooldowns[action] ?? 0);
      const sealed = b.sealed.includes(action as Spell);
      const shut = locked(b, action);
      wait.setText(sealed ? 'Sealed' : shut ? `Locked ${b.lock.turns}` : left > 0 ? `${left} turn${left === 1 ? '' : 's'}` : '').setColor(sealed ? '#ff8a80' : shut ? '#7fd8c4' : '#ffd166');
      const echo = action === 'staff' ? undefined : [action, this.known(action)?.with].find((s) => s && runeOn(b.runes, s, 'echo'));
      if (echo && !wait.text) wait.setText(echoing(b, echo) ? 'Echo next!' : `Echo ${b.casts[echo] ?? 0}/${runeOn(b.runes, echo, 'echo')!.echo - 1}`).setColor(runeInfo('echo').text);
      if (action !== 'staff' && !left && !shut && !sealed && rushing(b, action, this.known(action)?.with)) wait.setText('Haste next!').setColor(runeInfo('haste').text);
      if (action === 'staff' && comboIn(b)) wait.setText(comboIn(b) === 1 ? `Next hit x${comboTimes(b.weapon)}!` : `x${comboTimes(b.weapon)} in ${comboIn(b)} hits`);
      // Frost: what the Frost Queen has frozen, and what she would freeze if you did it now.
      const iced = b.iced[action] ?? 0;
      const soon = !iced && ready(b, action) && wouldFreeze(b, action);
      if (iced) wait.setText(action === 'staff' ? `Half damage, ${iced}` : `Frozen ${iced}`).setColor(FROST_TEXT);
      else if (soon) wait.setText('Too soon').setColor(FROST_TEXT);
      bg.look({ trim: iced || soon ? FROST : color });
      box.setAlpha(this.busy ? 0.5 : ready(b, action) ? 1 : 0.4);
    }
  }

  // Petra's stone heart cracks open and glows while her next hit is the strong one.
  private heroPose() {
    const b = this.b!;
    return b.brawn && comboIn(b) === 1 && heroLook() === 'petra' ? 'petraLit' : heroLook();
  }

  private known(action: Action) {
    return this.run.spells.find((k) => k.key === action);
  }

  /** A spell's name here, or that of the fused spell it's part of. */
  private nameOf(spell: Spell) {
    const k = this.known(spell);
    return k ? lookOf(k).name : spellInfo(spell).name;
  }

  // What a button says it does, or what comes back at you if the Mirror Witch is about to copy it.
  private describe(action: Action) {
    const b = this.b!;
    const { spells, playerLevel } = this.run;
    const fused = this.known(action)?.with ? this.known(action) : undefined;
    const stops = action === 'freeze' || action === 'gust' || fused?.with === 'freeze' || fused?.with === 'gust'; // it cancels, or puts off, the move before it can copy anything
    if (copying(b) && (!stops || b.braced > 0)) {
      const { kind, n } = mirrored(b, action, spells, playerLevel);
      const halved = stops ? Math.round(n / 2) : n;
      return kind === 'hit' ? `If copied: hits you for ${halved}` : kind === 'guard' ? `If copied: boss absorbs ${n}` : `If copied: you deal ${n}% less`;
    }
    if (submerged(b)) {
      const reach = "Can't reach him down there";
      if (fused && fused.with !== 'ember' && fused.key !== 'ward' && fused.with !== 'decoy') return "Its hits can't reach him";
      if (!fused && (action === 'staff' || action === 'blast' || action === 'drain' || action === 'quake' || action === 'flare')) return reach;
      if (action === 'lightning' && !fused) return b.burn.turns > 0 && knownOf(spells, 'ember') ? 'Only the burn reaches him' : reach;
    }
    if (action === 'banish' && !fused && (b.move === 'dive' || b.move === 'spit')) return "Would strike while he's under";
    if (action === 'staff') return `${weaponHit(b, playerLevel)} damage, always ready`;
    if (fused) return fused.with === 'freeze' && clocked(b) ? fusedText(b, fused, spells).replace('Stops its move', 'Stops the clock') : fusedText(b, fused, spells);
    if (action === 'freeze' && clocked(b) && b.braced === 0) return battleText(action, spells.find((k) => k.key === action)!.rank, false, hitBonus(b, action)).replace('cancels its move', 'stops the clock');
    const text = pairText(b, action, spells) ?? battleText(action, spells.find((k) => k.key === action)!.rank, b.braced > 0, hitBonus(b, action));
    return clocked(b) ? text.replace('delays its move', 'stops the clock') : text;
  }

  // A blow worth saving a defence for.
  private heavy(n: number) {
    return n >= this.b!.maxHp * 0.2;
  }

  // See-through while faded, and while out of sight before a backstab.
  private bossAlpha() {
    const b = this.b!;
    if (this.sunk) return 0;
    return b.bossHp > 0 && (b.faded > 0 || BOSSES[shape(b)].moves[b.move].unseen) ? UNSEEN_ALPHA : 1;
  }

  // ---- Turns ----

  private yourTurn(prompt = true) {
    this.busy = false;
    const b = this.b!;
    const [now, soon] = clocked(b) ? clockFace(b) : [];
    if (now?.tolls) this.message.setText('Midnight! It all lands this turn. Your move!');
    else if (soon?.tolls) this.message.setText('He winds the clock. Next turn, everything on it lands at once!');
    else if (prompt && b.awake > 0) this.message.setText(b.awake === 1 ? 'One more blow, then it sleeps. Your move!' : `It's awake for ${b.awake} more blows, and your hits do double!`);
    else if (prompt && b.waking >= WAKE_FULL * 0.6) this.message.setText('It stirs. A big hit will wake it! Your move!');
    else if (prompt && b.move === 'vigil') this.message.setText('All the candles burn. Block the blow, or dodge it!');
    else if (prompt && b.move === 'erupt') this.message.setText('He comes up this turn, with a great blow. Your move!');
    else if (prompt && b.worn > 0) this.message.setText('He is worn out. Hit him hard!');
    else if (prompt) this.message.setText('Your move!');
    this.refresh();
  }

  update(time: number, delta: number) {
    this.stirPack(time);
    this.meeting?.tick(time);
    if (this.b && !this.meeting && !this.ended && !this.pauseMenu.visible) this.run.log.ms += Math.min(delta, 100);
  }

  private act(action: Action) {
    if (!this.b || this.ended || this.pauseMenu.visible || this.b.deal) return;
    const releasing = this.b.charging > 0;
    if (this.busy && !releasing) return;
    if (!releasing && !ready(this.b, action)) {
      play('deny');
      if (this.b.sealed.includes(action as Spell)) {
        this.message.setText(`You bargained ${this.nameOf(action as Spell)} away for this fight`);
        return;
      }
      const iced = this.b.iced[action] ?? 0;
      if (iced) {
        this.message.setText(`${this.nameOf(action as Spell)} is frozen for ${iced} turn${iced === 1 ? '' : 's'}`);
        return;
      }
      const shut = locked(this.b, action);
      const n = shut ? this.b.lock.turns : (this.b.cooldowns[action as Spell] ?? 0);
      if (!n) {
        this.message.setText('Recall needs a hit to heal back');
        return;
      }
      this.message.setText(`${this.nameOf(action as Spell)} is ${shut ? 'locked for' : 'ready in'} ${n} turn${n === 1 ? '' : 's'}`);
      return;
    }
    if (this.playing) return;
    this.busy = true;
    const events = takeTurn(this.b, action, this.run.spells, this.run.playerLevel);
    const end = events[events.length - 1];
    const last = end.type;
    this.count(releasing ? null : action, last === 'won');
    let next: Run | undefined;
    if (last === 'lost') {
      this.ended = true;
      this.lose();
    } else if (last === 'won') {
      this.ended = true;
      const by = end.type === 'won' && end.by !== 'staff' ? end.by : null;
      const slayer = by && this.run.spells.find((k) => k.key === by || k.with === by);
      if (slayer) this.greed = Math.max(...[slayer.key, slayer.with].map((s) => (s && runeOn(this.b!.runes, s, 'greed')?.greedBoss) || 0)); // either half of a fused spell
      next = this.reward();
    } else this.save();
    for (const { box } of this.buttons) box.setAlpha(0.5);
    void this.play(events, next);
  }

  // The next floor, with the spoils; saved at once so the win can't be lost. Nothing comes after the last floor, or after your first win over a boss: the run is over, and paid here.
  protected reward(): Run | undefined {
    const { atBoss: _a, battle: _b, ...rest } = this.run;
    this.joining = rest.foes?.[rest.level] ? undefined : joinsAfter(rest.level, rest.heroesMet); // introductions show the usual boss (src/introduce.ts)
    if (this.joining) rest.heroesMet = [...rest.heroesMet, this.joining];
    recordFloor(rest);
    this.shortcut = earnShortcut(this.run);
    this.run.cleared++;
    this.run.beaten++;
    this.firstWin = firstWinOn(this.run);
    if (this.firstWin || rest.level >= lastFloor(rest.deep)) {
      if (rest.curse?.left === 1) countDeed(rest.deeds, {}, 'curses'); // on any other floor, the next one says it's lifted
      if (this.firstWin) endRun(this.run, { how: 'first', boss: this.firstWin });
      else {
        if (rest.deep) recordDeepWin();
        else recordWin(this.run);
        endRun(this.run, { how: 'won' });
      }
      return undefined;
    }
    const next: Run = { ...rest, level: rest.level + 1, hearts: heartsAfter(rest, rest.level), wind: this.b!.wind, cleared: this.run.cleared, beaten: this.run.beaten, curse: curseAfter(rest.curse) };
    this.rested = next.hearts > heartsAfter({ ...rest, perks: { ...rest.perks, breather: 0 } }, rest.level);
    next.gold += this.greed;
    bossSpoils(next);
    next.log.gold += next.gold - rest.gold;
    addXp(next, XP_BOSS);
    arrive(next);
    openSlots(next, rest.level);
    nextCards(next);
    saveRun(next);
    return next;
  }

  private async play(events: BattleEvent[], next?: Run) {
    this.playing = true;
    for (const e of events) await this.show(e);
    this.playing = false;
    if (this.ended) this.finish(next);
    else if (this.b!.deal) this.offer();
    else await this.carryOn();
  }

  private async carryOn() {
    if (!this.b!.charging) {
      this.yourTurn();
      return;
    }
    this.refresh();
    this.message.setText('Banish is ready to strike!');
    await this.wait(650);
    this.act('banish');
  }

  // Satan's deal, over the buttons. Nothing goes on until you answer, and answering isn't a turn.
  private offer() {
    const b = this.b!;
    const deal = b.deal!;
    this.refresh();
    this.message.setText('"Let me make you an offer..."');
    play('bargain');
    const cost = deal.kind === 'seal' ? `Your ${this.nameOf(deal.spell)}` : `${deal.n} of your full health`;
    const text = (y: number, msg: string, size: number, color: string) => this.label(360, y, msg, size, color).setWordWrapWidth(630);
    const button = (x: number, title: string, info: string, trim: number, take: boolean) => {
      const bg = frame(this, x, 1150, 338, 190, trim, STONE).press();
      bg.on('pointerup', () => void this.answer(take));
      return [bg, this.label(x, 1100, title, 40, '#ffffff', true), this.label(x, 1176, info, 24, '#e9d8ff').setWordWrapWidth(310)];
    };
    this.dealing = this.add
      .container(0, 0, [
        this.add.rectangle(360, 1046, 720, 468, 0x0b0508, 0.94).setInteractive(), // swallows taps
        frame(this, 360, 938, 698, 208, 0xff5a2a, PANEL),
        text(872, 'For the rest of this fight, he wants', 26, '#cbbbe8'),
        text(928, cost, 44, '#ffd166').setFontStyle('bold'),
        text(990, `Each deal adds ${Math.round(GRUDGE * 100)}% to his blows once he's badly hurt`, 25, '#ff8a80'),
        ...button(182, 'Accept', 'Damnation won\'t come', GOLD, true),
        ...button(538, 'Refuse', `Damnation comes next. Block it, or take ${incoming(b)}`, 0xff3b4e, false),
      ])
      .setDepth(DEPTH_FX + 5)
      .setAlpha(0);
    this.tweens.add({ targets: this.dealing, alpha: 1, duration: 220 });
  }

  private async answer(take: boolean) {
    const b = this.b!;
    const { deal } = b;
    if (!deal || this.pauseMenu.visible) return;
    answerDeal(b, take);
    saveRun(this.run);
    this.dealing?.destroy();
    this.dealing = undefined;
    this.playing = true; // unpausing mustn't let a waiting Banish go early
    if (take) {
      play('dealt');
      this.message.setText(deal.kind === 'seal' ? `He takes your ${this.nameOf(deal.spell)}. "A pleasure."` : `He takes ${deal.n} of your health. "A pleasure."`);
      this.float(HERO_X, HERO_Y - 60, deal.kind === 'seal' ? `${this.nameOf(deal.spell)} sealed` : `-${deal.n} full health`, '#ff8a80', 42);
      this.burst(HERO_X, HERO_Y, 0xff5a2a, 18);
      this.heroBar.max = b.maxHp;
      this.setBar(this.heroBar, b.hp);
    } else {
      play('satan');
      this.message.setText('"Then be damned." Damnation is coming!');
      shake(this, 200, 0.008);
    }
    this.refresh();
    await this.wait(900);
    this.playing = false;
    if (b.charging > 0) await this.carryOn();
    else this.yourTurn(take);
  }

  private wait(ms: number) {
    return new Promise<void>((done) => this.time.delayedCall(ms, done));
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig) {
    return new Promise<void>((done) => this.tweens.add({ ...config, onComplete: () => done() }));
  }

  private async show(e: BattleEvent) {
    const boss = this.foe;
    switch (e.type) {
      case 'cast':
        await this.showCast(e.spell, e.fused);
        break;
      case 'pair': {
        const { name, text } = comboInfo(e.key);
        this.message.setText(`${name}!`);
        this.float(360, 660, `${name}!`, text, 54);
        if (e.key === 'shatter' || e.key === 'avalanche') play('shatter');
        if (e.key === 'bristle' || e.key === 'ensnare') play('thorns');
        if (e.key === 'landslide' || e.key === 'tempest') play('gustCrash');
        if (e.key === 'puppeteer') play('swap');
        if (e.key === 'lightningRod' || e.key === 'baitSwitch') play('lightning');
        if (e.key === 'homeward') play('ward');
        if (e.key === 'witchlight') play('hex');
        if (e.key === 'shadowstep') play('blink');
        if (e.key === 'permafrost') play('freeze');
        if (e.key === 'mothFlame') play('burn');
        if (e.key === 'wildHunt') play('pounce');
        if (e.key === 'wildfire') play('burn');
        if (e.key === 'phantom') play('recallBack');
        if (e.key === 'reaper') play('drain');
        if (e.key === 'vanish') this.showDecoy();
        await this.wait(260);
        break;
      }
      case 'rune': {
        const { name, text } = runeInfo(e.key);
        play('runeGlow');
        this.message.setText(e.key !== 'shelter' ? `${name}! ${this.nameOf(e.spell)} needs no time to recover` : 'Shelter softens the blow');
        this.float(HERO_X, HERO_Y - 110, `${name}!`, text, 46);
        await this.wait(240);
        break;
      }
      case 'release':
        this.message.setText('Banish strikes!');
        play('banish');
        await this.bolt(0xff5fa2, 34);
        break;
      case 'hitBoss': {
        const label = e.from === 'ember' ? 'Burn ' : e.from === 'thorns' ? 'Thorns ' : e.from === 'blink' ? 'Counter ' : e.from === 'ward' ? 'Bristle ' : e.from === 'tame' ? 'Bite ' : e.from === 'swap' ? 'Swapped ' : '';
        if (e.from === 'tame') await this.showBite();
        if (e.from === 'swap') this.showSwap();
        if (e.from === 'lightning') zap(this, [{ x: HERO_X + 70, y: HERO_Y - 50 }, { x: BOSS_X, y: BOSS_Y }], 9, DEPTH_FX);
        play(e.dulled ? 'clang' : e.boosted ? 'bigStrike' : e.from === 'ember' ? 'burn' : 'strike');
        this.setBar(this.bossBar, this.bossBar.shown - e.n);
        if (this.formed()) this.setForm(this.formLeft - e.n);
        if (sleeps(this.b!) && !this.awake) this.setWaking(e.waking);
        this.float(BOSS_X, BOSS_Y - 60, `${label}${e.n}${e.boosted ? '!' : ''}`, e.dulled ? '#b3adbf' : e.boosted ? '#ffd166' : '#ffffff', e.dulled ? 46 : e.boosted ? 78 : 58);
        this.burst(BOSS_X, BOSS_Y, e.from === 'staff' ? WEAPONS[this.b!.weapon].color : spellInfo(e.from).color, e.boosted ? 22 : 12);
        this.boss.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        if (e.boosted || e.n >= BIG_STRIKE) {
          shake(this, 200, 0.011);
          this.ring(BOSS_X, BOSS_Y, e.boosted ? 0xffd166 : 0xffffff);
          hitStop(this, 80);
        } else hitStop(this, 35);
        await this.tween({ targets: this.boss, x: BOSS_X + 14, duration: 45, yoyo: true, repeat: 2 });
        this.plainBoss();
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
        this.message.setText(clocked(this.b!) ? 'The clock stops. Nothing lands this turn!' : `${boss} is frozen and loses its move!`);
        await this.showIce();
        break;
      case 'delayed':
        this.message.setText(clocked(this.b!) ? 'The clock stops. Nothing lands this turn!' : `${boss} is blown back! Its move has to wait`);
        await this.showGust();
        break;
      case 'bossMove':
        this.message.setText(e.attack ? `${boss}: ${e.name}!` : `${boss} ${e.say ?? ''}`);
        // bossAlpha() is below 1 when it has just slipped out of sight.
        if (e.tolls) {
          this.message.setText('Midnight strikes! Everything lands at once!');
          play('toll');
          for (let i = 0; i < 3; i++) this.ring(BOSS_X, BOSS_Y, 0xffd98a, i * 130);
          await this.wait(550);
        }
        if (e.attack && sleeps(this.b!) && !this.awake) {
          // It never stirs from its place: the dream drifts over to you.
          play('vanish');
          await this.bolt(0xb98ad6, e.stirs ? 40 : 26, true);
          break;
        }
        if (e.dives) {
          play('splash');
          this.burst(BOSS_X, BOSS_Y + 120, 0xff8a2a, 22);
          await this.tween({ targets: this.boss, y: BOSS_Y + DEEP, alpha: 0, duration: 420, ease: 'Cubic.easeIn' });
          this.setSunk(true);
          await this.wait(450);
          break;
        }
        if (e.surfaces) await this.surface();
        else if (e.under) {
          play('splash');
          await this.bolt(0xff7a2a, 30, true);
          break;
        }
        play(e.attack ? 'lunge' : clocked(this.b!) ? 'tick' : this.bossAlpha() < 1 ? 'vanish' : 'bossWindup');
        if (e.attack) {
          await this.tween({ targets: this.boss, x: HERO_X + 130, y: HERO_Y - 110, alpha: 1, duration: 260, ease: 'Back.easeIn' });
        } else if (this.bossAlpha() < 1) {
          await this.tween({ targets: this.boss, alpha: UNSEEN_ALPHA, duration: 500 });
          await this.wait(350);
        } else {
          this.boss.setTint(0xff8a80);
          await this.tween({ targets: this.boss, x: BOSS_X + 40, duration: 300, yoyo: true, hold: 250, ease: 'Sine.easeInOut' });
          this.plainBoss();
        }
        break;
      case 'locked':
        play('lock');
        this.message.setText(`${boss} locks your ${this.nameOf(e.spell)}!`);
        this.float(HERO_X, HERO_Y - 60, `${this.nameOf(e.spell)} locked`, '#7fd8c4', 40);
        this.burst(HERO_X, HERO_Y, 0x7fd8c4, 14);
        await this.wait(750);
        break;
      case 'copied':
        play('glass');
        this.ring(BOSS_X, BOSS_Y, 0xdfe6ff);
        this.float(BOSS_X, BOSS_Y - 60, e.kind === 'guard' ? `Glass ${e.n}` : 'Hexed you!', '#dfe6ff', 50);
        this.message.setText(e.kind === 'guard' ? `The glass will absorb ${e.n} damage` : `Your hits do ${e.n}% less for 2 turns`);
        await this.wait(900);
        break;
      case 'bossHeal':
        play('heal');
        this.setBar(this.bossBar, this.bossBar.shown + e.n);
        if (this.formed()) this.setForm(this.formLeft + e.n);
        this.float(BOSS_X, BOSS_Y - 60, `+${e.n}`, '#7ff0bf', 54);
        await this.wait(450);
        break;
      case 'cracked':
        this.message.setText('You crack the armor wide open!');
        play('shatter');
        this.ring(BOSS_X, BOSS_Y, 0xff8a2a, 60);
        this.burst(BOSS_X, BOSS_Y, 0xff8a2a, 26);
        this.float(BOSS_X, BOSS_Y - 130, 'Cracked!', '#ffb36b', 52);
        await this.wait(700);
        break;
      case 'candles':
        play(e.lit ? 'candle' : 'snuff');
        this.showCandles(e.n);
        await this.wait(e.lit ? 320 : 140);
        break;
      case 'vigil':
        this.message.setText('Every candle burns! His great blow is next.');
        play('bossWindup');
        this.cameras.main.flash(220, 255, 190, 90);
        for (const c of this.candles) this.ring(c.x, c.y - 20, 0xffb347);
        await this.wait(1000);
        break;
      case 'froze': {
        const name = e.action === 'staff' ? WEAPONS[this.b!.weapon].name : this.nameOf(e.action);
        play('freeze');
        this.message.setText(e.action === 'staff' ? `Too soon! Your ${name} freezes, and hits half as hard` : `Too soon! ${boss} freezes your ${name}`);
        this.float(HERO_X, HERO_Y - 60, `${name} frozen`, FROST_TEXT, 40);
        this.burst(HERO_X, HERO_Y, FROST, 16);
        await this.wait(900);
        break;
      }
      case 'missed':
        play('splash');
        this.burst(BOSS_X, BOSS_Y + 120, 0xff8a2a, 10);
        this.float(BOSS_X, BOSS_Y + 40, "Can't reach him", '#ffb36b', 38);
        await this.wait(420);
        break;
      case 'worn':
        await this.surface(); // if he was frozen as he came up
        this.message.setText(`${boss} is worn out. Hit him now!`);
        this.float(BOSS_X, BOSS_Y - 60, `Hits x${WORN_HURT}`, '#ffd166', 50);
        await this.wait(850);
        break;
      case 'bitten':
        play('venom');
        this.message.setText(`Venom! You lose ${e.n} health a turn`);
        this.burst(HERO_X, HERO_Y, VENOM, 14);
        this.hero.setTint(VENOM);
        await this.wait(650);
        this.hero.clearTint();
        break;
      case 'venom':
        play('venom');
        this.setBar(this.heroBar, this.heroBar.shown - e.n);
        this.float(HERO_X, HERO_Y - 50, `Venom -${e.n}`, '#a8f05a', 46);
        this.burst(HERO_X, HERO_Y, VENOM, 8);
        await this.wait(450);
        break;
      case 'rose':
        this.message.setText(`${boss} falls...`);
        play('bossFall');
        await this.tween({ targets: this.boss, x: BOSS_X, angle: 85, y: BOSS_Y + 110, alpha: 0.5, duration: 450, ease: 'Cubic.easeIn' });
        await this.wait(650);
        this.message.setText(`...and rises again!`);
        play('skeletonWarrior');
        this.burst(BOSS_X, BOSS_Y, 0xe8e4d4, 24);
        shake(this, 260, 0.01);
        this.setBar(this.bossBar, e.hp);
        await this.tween({ targets: this.boss, angle: 0, y: BOSS_Y, alpha: 1, duration: 450, ease: 'Back.easeOut' });
        await this.wait(450);
        break;
      case 'form':
        play('shapeshift');
        await this.changeShape(e.key);
        this.setForm(this.b!.form?.max ?? 0, false);
        play(e.key);
        shake(this, 180, 0.008);
        this.message.setText(`${boss} becomes the ${BOSSES[e.key].name}!`);
        await this.wait(900);
        break;
      case 'unform':
        this.setForm(0);
        play(e.broken ? 'formBreak' : 'shapeshift');
        this.message.setText(e.broken ? `You shatter the ${BOSSES[this.looks].name} form!` : `${boss} takes his own shape again.`);
        if (e.broken) {
          shake(this, 260, 0.014);
          this.ring(BOSS_X, BOSS_Y, 0xffffff, 80);
          this.float(BOSS_X, BOSS_Y - 60, 'Shattered!', '#ffd166', 52);
        }
        await this.changeShape('wizard');
        await this.wait(e.broken ? 800 : 450);
        break;
      case 'woke':
        this.message.setText(`${boss} wakes!`);
        this.awake = true;
        play('wakeRoar');
        this.boss.setTexture('sleeperAwake');
        this.cameras.main.flash(250, 255, 200, 120);
        shake(this, 500, 0.016);
        for (let i = 0; i < 3; i++) this.ring(BOSS_X, BOSS_Y, 0xffe27a, i * 140);
        this.float(BOSS_X, BOSS_Y - 60, 'Awake!', '#ffe27a', 64);
        this.setWaking(WAKE_FULL);
        await this.wait(1000);
        break;
      case 'slept':
        this.message.setText(`${boss} sinks back. Its dreams grow darker...`);
        this.awake = false;
        play('slumber');
        this.boss.setTexture('sleeper');
        this.burst(BOSS_X, BOSS_Y, 0xb98ad6, 14);
        this.setWaking(0);
        await this.wait(1000);
        break;
      case 'wroth':
        this.message.setText(e.deals ? `No more bargains. ${boss} collects on your ${e.deals === 1 ? 'deal' : `${e.deals} deals`}!` : `"No more bargains!" ${boss} is done talking.`);
        play('satan');
        this.cameras.main.flash(250, 255, 90, 30);
        shake(this, 420, 0.014);
        for (let i = 0; i < 3; i++) this.ring(BOSS_X, BOSS_Y, 0xff5a2a, i * 140);
        if (e.deals) this.float(BOSS_X, BOSS_Y - 60, `Hits +${Math.round(GRUDGE * e.deals * 100)}%`, '#ff8a80', 54);
        await this.wait(1300);
        break;
      case 'braced':
        this.message.setText(e.attack ? `${boss} is braced! You only halve the blow.` : `${boss} is braced and shrugs it off!`);
        play('block');
        await this.wait(e.attack ? 450 : 800);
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
        if (e.shelled > 0) {
          play('tuck');
          this.float(HERO_X, HERO_Y - 50, `Shell took ${e.shelled}`, '#b6e08c', 44);
          this.burst(HERO_X, HERO_Y, 0x6fa050, 14);
          this.hero.setTexture(starlit() ? this.heroPose() : 'gibbzShell');
          this.time.delayedCall(700, () => this.hero.setTexture(this.heroPose()));
        }
        if (e.plated > 0) {
          play('block');
          this.float(HERO_X, HERO_Y - 50, `Shield took ${e.plated}`, callingInfo('ward').text, 44);
          this.burst(HERO_X, HERO_Y, callingInfo('ward').color, 14);
        }
        if (e.n > 0) play(this.heavy(e.n) ? 'bigHurt' : 'hurt');
        if (e.absorbed > 0) this.float(HERO_X, HERO_Y - 120, `Blocked ${e.absorbed}`, '#7ff0bf', 40);
        if (e.decoyed > 0) {
          play('block');
          this.float(this.decoy.x + 30, HERO_Y - 40, `Decoy took ${e.decoyed}`, spellInfo('decoy').text, 40);
          this.burst(this.decoy.x, this.decoy.y, 0xd8b27a, 14);
          if (this.b!.decoy === 0) this.decoy.setVisible(false);
        }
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
      case 'ambush':
        play('vanish');
        this.float(HERO_X, HERO_Y - 110, 'Out of the shadows!', callingInfo('shade').text, 42);
        await this.wait(260);
        break;
      case 'servant':
        await this.showServant();
        break;
      case 'petGone':
        this.message.setText(`Your ${this.petName()} runs off! Cast ${lookOf(knownOf(this.run.spells, 'tame') ?? { key: 'tame', rank: 1 }).name} to call it back`);
        if (!this.pack.length) break;
        this.burst(PET_X, PET_Y, this.petColor(), 10);
        this.petMove = 'run';
        for (const img of this.pack) img.setFlipX(true);
        await this.tween({ targets: this.pack, x: -90, duration: 340, ease: 'Quad.easeIn' });
        this.petMove = 'stand';
        this.pack.forEach((img, i) => img.setFlipX(false).setPosition(PET_X + PACK_AT[i][0], PET_Y + PACK_AT[i][1]).setAlpha(0));
        this.tweens.add({ targets: this.pack, alpha: PET_RESTS, delay: 500, duration: 400 });
        break;
      case 'petStays':
        this.message.setText(`Your ${this.petName()} holds on! One more blow scares it off`);
        this.burst(PET_X, PET_Y, this.petColor(), 8);
        await this.wait(450);
        break;
      case 'tripped':
        this.message.setText(`Your ${this.petName()} trips it! Its next blow is ${Math.round(TRIP * 100)}% weaker`);
        play('bump');
        this.float(BOSS_X, BOSS_Y + 40, 'Tripped!', '#ffbe85', 50);
        this.tweens.add({ targets: this.boss, angle: 9, duration: 110, yoyo: true, ease: 'Quad.easeOut' });
        await this.wait(420);
        break;
      case 'next':
        this.message.setText(`The ${boss} is down!`);
        this.tweens.killTweensOf(this.boss);
        hitStop(this, 120);
        await this.wait(120);
        play('kill');
        play('roar');
        this.burst(BOSS_X, BOSS_Y, 0xffd166, 26);
        shake(this, 200, 0.01);
        await this.tween({ targets: this.boss, angle: 85, y: BOSS_Y + 110, alpha: 0, duration: 420, ease: 'Cubic.easeIn' });
        this.looks = e.key;
        this.foe = BOSSES[e.key].name;
        this.bossBar.title.setScale(1).setText(this.foe);
        this.bossBar.max = bossMaxHp(this.b!);
        this.setBar(this.bossBar, this.bossBar.max);
        this.bossBar.status.setText('');
        this.message.setText(`Out comes the next one: ${/^[aeiou]/i.test(this.foe) ? 'an' : 'a'} ${this.foe}!`);
        this.boss.setTexture(BOSSES[e.key].sprite).setAngle(0).setAlpha(1).setScale(this.foeScale()).setPosition(BOSS_X + 420, BOSS_Y);
        this.plainBoss();
        await this.tween({ targets: this.boss, x: BOSS_X, duration: 520, ease: 'Cubic.easeOut' });
        this.breathe();
        await this.wait(350);
        break;
      case 'wind':
        this.message.setText('Second wind! You get back up.');
        play('levelUp');
        this.ring(HERO_X, HERO_Y, 0xffd166);
        this.burst(HERO_X, HERO_Y, 0xffd166, 24);
        this.setBar(this.heroBar, e.hp);
        this.float(HERO_X, HERO_Y - 70, 'Second wind!', '#ffd166', 46);
        await this.wait(800);
        break;
      case 'won':
        this.message.setText(`${boss} falls!`);
        await this.surface(); // a burn can end him under the lava
        stopMusic();
        this.tweens.killTweensOf(this.boss);
        // The last blow hangs for a beat, then the boss comes apart.
        this.boss.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        hitStop(this, 220);
        await this.wait(220);
        this.plainBoss();
        if (this.formed()) await this.changeShape(this.b!.boss); // he dies as himself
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

  private async showCast(action: Action, fused?: PairKey) {
    if (fused) {
      await this.showFused(action as Spell, fused);
      return;
    }
    const weapon = WEAPONS[this.b!.weapon];
    const color = action === 'staff' ? weapon.color : spellInfo(action).color;
    const name = action === 'staff' ? `You strike with your ${weapon.name}!` : action === 'banish' ? 'You gather power to Banish...' : `You cast ${spellInfo(action).name}!`;
    this.message.setText(name);
    play(action === 'banish' ? 'charge' : action);
    await this.tween({ targets: this.hero, y: HERO_Y - 26, duration: 110, yoyo: true, ease: 'Sine.easeOut' });
    if (action === 'decoy') {
      this.showDecoy();
      await this.wait(380);
    } else if (action === 'ward' || action === 'blink' || action === 'thorns' || action === 'banish' || action === 'recall' || action === 'swap') {
      if (action === 'ward') this.wardRing.setVisible(true);
      const ring = this.add.circle(HERO_X, HERO_Y, 130).setStrokeStyle(9, color).setDepth(DEPTH_FX);
      this.burst(HERO_X, HERO_Y, color, 14);
      await this.tween({ targets: ring, scale: { from: action === 'banish' ? 1.6 : 0.4, to: action === 'banish' ? 0.2 : 1.4 }, alpha: { from: 1, to: 0.1 }, duration: 380 });
      ring.destroy();
    } else if (action === 'quake') await this.showQuake(color);
    else if (action === 'flare') await this.showFlare(color);
    else if (action !== 'lightning' && action !== 'tame') await this.bolt(color, action === 'blast' ? 26 : 18); // its hits bring their own
    // These two have no hit to show right away.
    if (action === 'ember' || action === 'hex') {
      this.burst(BOSS_X, BOSS_Y, color, 18);
      this.float(BOSS_X, BOSS_Y - 60, action === 'ember' ? 'On fire!' : 'Hexed!', spellInfo(action).text, 50);
      await this.wait(380);
    }
  }

  // Both halves at once: two rings that close into one, then a bolt in the new spell's colour.
  private async showFused(action: Spell, pair: PairKey) {
    const f = fusionInfo(pair);
    this.message.setText(`You cast ${pairInfo(pair).name}!`);
    play(action === 'banish' ? 'charge' : action);
    play(f.with);
    await this.tween({ targets: this.hero, y: HERO_Y - 26, duration: 110, yoyo: true, ease: 'Sine.easeOut' });
    if (action === 'ward') this.wardRing.setVisible(true);
    if (f.with === 'decoy') this.showDecoy();
    const rings = [f.key, f.with].map((s, i) => this.add.circle(HERO_X + (i ? 90 : -90), HERO_Y, 90).setStrokeStyle(9, spellInfo(s).color).setDepth(DEPTH_FX));
    await this.tween({ targets: rings, x: HERO_X, scale: { from: 1.5, to: 0.5 }, duration: 260, ease: 'Cubic.easeIn' });
    for (const ring of rings) ring.destroy();
    this.burst(HERO_X, HERO_Y, f.color, 22);
    if (action === 'quake') await this.showQuake(f.color);
    else if (action === 'flare') await this.showFlare(f.color);
    else if (action !== 'ward' && action !== 'blink' && action !== 'swap') await this.bolt(f.color, 30);
    if (f.with === 'ember' || f.with === 'hex') this.float(BOSS_X, BOSS_Y - 60, f.with === 'ember' ? 'On fire!' : 'Hexed!', spellInfo(f.with).text, 50);
  }

  private showDecoy() {
    this.decoy.setVisible(true);
    this.burst(this.decoy.x, this.decoy.y, 0xd8b27a, 14);
  }

  // From you to the boss, or `back` the other way.
  private async bolt(color: number, size: number, back = false) {
    const from = { x: HERO_X + 70, y: HERO_Y - 50 };
    const ball = this.add.circle(back ? BOSS_X - 40 : from.x, back ? BOSS_Y + 40 : from.y, size, color).setStrokeStyle(5, 0xffffff, 0.8).setDepth(DEPTH_FX);
    await this.tween({ targets: ball, x: back ? HERO_X : BOSS_X, y: back ? HERO_Y : BOSS_Y, duration: back ? 420 : 230, ease: 'Quad.easeIn' });
    ball.destroy();
  }

  private petName() {
    return this.b?.spirit ? spiritInfo(this.b.spirit).name : 'pet';
  }

  private petColor() {
    return this.b?.spirit ? spiritInfo(this.b.spirit).color : spellInfo('tame').color;
  }

  // Bright while it's in the fight, and faint while it waits to be sent in.
  private showPack() {
    for (const img of this.pack) if (!this.tweens.isTweening(img)) img.setAlpha((this.b?.pet ?? 0) > 0 ? 1 : PET_RESTS);
  }

  private stirPack(time: number) {
    const { spirit } = this.b ?? {};
    if (!spirit) return;
    this.pack.forEach((img, i) => {
      img.setTexture(spiritFrame(spirit, time + i * 430, this.petMove));
      // It breathes through its origin, so the tweens on x and y stay free.
      img.setOrigin(0.5, 0.5 + (spirit === 'owl' ? Math.sin(time / 280 + i) * 0.06 : 0));
    });
  }

  // Your pet goes for the boss, each in its own way, and runs back while the hit shows.
  private async showBite() {
    const { pack } = this;
    if (!pack.length) return;
    const home = () => pack.forEach((img, i) => img.setPosition(PET_X + PACK_AT[i][0], PET_Y + PACK_AT[i][1]).setFlipX(false));
    this.tweens.killTweensOf(pack);
    home();
    for (const img of pack) img.setAlpha(1).setDepth(DEPTH_FX);
    const go = (x: number, y: number, duration: number, ease: string) => this.tween({ targets: pack, x: (_t: unknown, _k: string, _v: number, i: number) => x + PACK_AT[i][0] * 0.8, y: (_t: unknown, _k: string, _v: number, i: number) => y + PACK_AT[i][1] * 0.6, duration, ease });
    this.petMove = 'run';
    if (this.b?.spirit === 'fox') {
      // Low and quick, from side to side.
      await go(230, 690, 110, 'Linear');
      await go(330, 520, 90, 'Linear');
    } else if (this.b?.spirit === 'owl') await go(250, 215, 210, 'Sine.easeOut'); // up, and then down on it
    else await go(300, 560, 130, 'Quad.easeIn');
    this.petMove = 'leap';
    play('pounce');
    await go(BOSS_X - 90, BOSS_Y + 40, 130, 'Quad.easeIn');
    this.burst(BOSS_X - 40, BOSS_Y + 20, this.petColor(), 10);
    this.petMove = 'run';
    for (const img of pack) img.setFlipX(true);
    pack.forEach((img, i) =>
      this.tweens.add({
        targets: img,
        x: PET_X + PACK_AT[i][0],
        y: PET_Y + PACK_AT[i][1],
        duration: 330,
        ease: 'Sine.easeOut',
        onComplete: () => {
          img.setFlipX(false).setDepth(0);
          if (i === pack.length - 1) this.petMove = 'stand';
        },
      }),
    );
  }

  // It runs in, strikes, and is back in its place by the time the hit has shown.
  private async showServant() {
    const { servant } = this;
    if (!servant) return;
    this.tweens.killTweensOf(servant);
    servant.setPosition(SERVANT_AT[0], SERVANT_AT[1]).setDepth(DEPTH_FX).setFlipX(false);
    await this.tween({ targets: servant, x: BOSS_X - 110, y: BOSS_Y + 60, duration: 260, ease: 'Quad.easeIn' });
    servant.setFlipX(true);
    this.tweens.add({ targets: servant, x: SERVANT_AT[0], y: SERVANT_AT[1], duration: 360, ease: 'Sine.easeOut', onComplete: () => servant.setFlipX(false).setDepth(0) });
  }

  // Its own blow goes round you and back at it.
  private showSwap() {
    const { color } = spellInfo('swap');
    play('swap');
    this.burst(HERO_X, HERO_Y, color, 14);
    this.ring(BOSS_X, BOSS_Y, color);
  }

  // The floor heaves from you to the boss, and rocks jump up along the way.
  private async showQuake(color: number) {
    shake(this, 420, 0.01);
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const x = HERO_X + (BOSS_X - HERO_X) * t;
      const y = HERO_Y + 80 + (BOSS_Y + 130 - HERO_Y - 80) * t;
      const size = 16 + ((i * 7) % 4) * 6;
      const rock = this.add.rectangle(x, y, size, size, i % 3 ? color : 0x8d8794).setAngle(i * 37).setDepth(DEPTH_FX).setAlpha(0);
      this.tweens.add({ targets: rock, y: y - 60 - ((i * 5) % 3) * 22, angle: i * 37 + 120, alpha: { from: 1, to: 0.6 }, duration: 170, delay: i * 24, yoyo: true, ease: 'Quad.easeOut', onComplete: () => rock.destroy() });
    }
    await this.wait(480);
  }

  // A beam of light from you to the boss, which bursts over it.
  private async showFlare(color: number) {
    const from = { x: HERO_X + 70, y: HERO_Y - 50 };
    const far = Phaser.Math.Distance.Between(from.x, from.y, BOSS_X, BOSS_Y);
    const beams = [[46, color, 0.45], [16, 0xffffff, 0.9]].map(([h, c, alpha]) =>
      this.add.rectangle(from.x, from.y, far, h, c, alpha).setOrigin(0, 0.5).setRotation(Phaser.Math.Angle.Between(from.x, from.y, BOSS_X, BOSS_Y)).setDepth(DEPTH_FX));
    await this.tween({ targets: beams, scaleX: { from: 0, to: 1 }, duration: 150, ease: 'Quad.easeIn' });
    const glare = this.add.circle(BOSS_X, BOSS_Y, 150, color, 0.75).setDepth(DEPTH_FX);
    this.tweens.add({ targets: glare, scale: { from: 0.3, to: 1.5 }, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => glare.destroy() });
    await this.tween({ targets: beams, scaleY: 0, alpha: 0, duration: 200 });
    for (const beam of beams) beam.destroy();
  }

  // Streaks of wind, and the boss leans away from them.
  private async showGust() {
    const { color } = spellInfo('gust');
    for (let i = 0; i < 9; i++) {
      const y = BOSS_Y - 130 + i * 32;
      const streak = this.add.rectangle(HERO_X + 40, y, 150, 7, i % 3 ? color : 0xffffff, 0.8).setDepth(DEPTH_FX);
      this.tweens.add({ targets: streak, x: BOSS_X + 170, alpha: 0, duration: 340, delay: (i * 5 % 9) * 28, ease: 'Quad.easeIn', onComplete: () => streak.destroy() });
    }
    await this.wait(700);
  }

  private async showIce() {
    const ice = this.add.rectangle(BOSS_X, BOSS_Y, 300, 300, 0x8ab4ff, 0.4).setStrokeStyle(7, 0xe3f0ff).setDepth(DEPTH_FX);
    this.boss.setTint(0x9cc4ff);
    await this.wait(700);
    play('shatter');
    this.burst(BOSS_X, BOSS_Y, 0xe3f0ff, 20);
    this.plainBoss();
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

  protected showEnd(title: string, color: string, lines: string, buttons: [string, () => void][]) {
    this.closePage?.();
    this.pauseMenu.setVisible(false);
    const shade = this.add.rectangle(360, 640, 720, 1280, 0x000000, 0.82).setInteractive();
    const head = this.add.text(360, 400, title, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '62px', color, align: 'center', wordWrap: { width: 660 } }).setOrigin(0.5);
    const menu = this.add
      .container(0, 0, [shade, head, this.label(360, 540, lines, 32, '#e9d8ff').setLineSpacing(10), ...buttons.map(([msg, go], i) => this.menuButton(360, 710 + i * 130, 460, 100, msg, 38, go))])
      .setDepth(DEPTH_MENU)
      .setAlpha(0);
    this.tweens.add({ targets: menu, alpha: 1, duration: 300 });
  }

  // Someone who was waiting for this boss to fall. Everything is saved already.
  private meetHero(go: () => void) {
    const who = this.joining;
    if (!who) return go();
    this.closePage?.();
    this.pauseMenu.setVisible(false);
    introduce(this, who, DEPTH_MENU, () => {
      noteIntroduced(who);
      openRemembered(this, heroLesson(who), DEPTH_MENU, go);
    });
  }

  private showWin(next: Run) {
    play('victory');
    const gold = bossGold(next.perks) + this.greed;
    const lines = [`+${XP_BOSS} XP${gold ? `, +${gold} gold` : ''}`];
    if (bossCharges(next.perks)) lines.push('Every spell gained a charge');
    if (next.boons.spoils) lines.push('Spoils: a shield');
    if (this.rested) lines.push('Breather: ' + (next.hearts === maxHearts(next.perks, next.mode, next.relics) ? 'all your hearts are back' : 'an extra heart back'));
    if (next.slotPicks > 0) lines.push('You earned a new spell slot!');
    if (this.shortcut) lines.push(`You found a shortcut to floor ${this.shortcut.floor}!`);
    this.showEnd(`${bossName(this.b!.boss as BossKey)} defeated!`, '#ffd166', lines.join('\n'), [[`Down to floor ${next.level}`, () => this.scene.start('DescentScene', { run: next, by: 'boss' } satisfies Descent)]]);
  }

  // Your first win over this boss. The run is over and paid already.
  private goHome(boss: BossKey) {
    this.closePage?.();
    this.pauseMenu.setVisible(false);
    this.cameras.main.fadeOut(500, 7, 5, 13);
    this.time.delayedCall(550, () => this.scene.start('AftermathScene', { run: this.run, boss, shortcut: this.shortcut } satisfies Aftermath));
  }

  // It looks like the end of the run. The next floor is saved already, so closing the game here loses nothing.
  private falseEnd(next: Run) {
    this.closePage?.();
    this.pauseMenu.setVisible(false);
    this.cameras.main.fadeOut(700, 255, 236, 190);
    this.time.delayedCall(750, () => this.scene.start('InterludeScene', { next, won: { ...this.run } }));
  }

  private showRunEnd(won: boolean) {
    this.closePage?.();
    this.pauseMenu.setVisible(false);
    if (won) {
      // Into the dawn, or for a deep run into the dark, with a long way to climb.
      const { deep } = this.run;
      if (deep) this.cameras.main.fadeOut(700, 7, 5, 13);
      else this.cameras.main.fadeOut(700, 255, 236, 190);
      this.time.delayedCall(750, () => this.scene.start(deep ? 'ClimbScene' : 'VictoryScene', this.run));
      return;
    }
    afterDeath(this, { run: this.run, line: `${named(this.b!.boss as BossKey)} beat you on floor ${this.run.level}` }, DEPTH_MENU);
  }
}
