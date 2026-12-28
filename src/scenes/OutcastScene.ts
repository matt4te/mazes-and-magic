import Phaser from 'phaser';
import { GameKey, GAMES } from '../games';
import { play } from '../sound';
import { SHARDS_BET, outcastZone } from '../run';
import { frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from '../ui';
import { coverWhenAway } from './CoverScene';
import { noteSeen } from '../seen';

// The Outcast's bet: his offer, the game, and the result. It runs on top of MazeScene, which is paused underneath,
// so it has its own clock and tweens. MazeScene owns the stakes: it's told when the bet is made and how it ended.

export type BetData = {
  game: GameKey;
  floor: number;
  hearts: number;
  onBet: () => void; // you took the bet: from here on, quitting counts as a loss
  onResult: (won: boolean) => void; // the game is over: settle it, before the result shows
  onDone: (won: boolean | null) => void; // null: you walked away
};

export class OutcastScene extends Phaser.Scene {
  private bet!: BetData;

  constructor() {
    super('OutcastScene');
  }

  init(data: BetData) {
    this.bet = data;
  }

  create() {
    this.scene.bringToTop(); // a practice link adds MazeScene last
    this.offer();
  }

  // Starts a fresh screen over the maze.
  private clear(shade: number) {
    this.children.removeAll(true);
    this.add.rectangle(360, 640, 720, 1280, 0x07050d, shade).setInteractive();
  }

  private offer() {
    const game = GAMES[this.bet.game];
    const broke = this.bet.hearts <= 1;
    this.clear(0.8);
    this.card(broke ? '"One heart left? Keep it.\nCome back with more to lose."' : '"Nobody plays with me any more.\nCare for a little bet?"');
    if (broke) {
      this.button(800, 'Leave', () => this.leave(null));
      return;
    }
    noteSeen(`game:${this.bet.game}`);
    this.text(360, 540, game.name, 42, '#ffd166').setFontStyle('bold');
    this.text(360, 635, game.rules, 27, '#e9d8ff');
    this.stakes(740);
    this.button(850, 'Take the bet', () => {
      this.bet.onBet();
      this.clear(0.96);
      this.text(360, 130, game.name, 48, '#ffd166').setFontStyle('bold');
      const uncover = coverWhenAway(this, game.peek);
      game.play(this, this.bet.floor, outcastZone(this.bet.floor), (won) => {
        uncover();
        this.bet.onResult(won);
        this.result(won);
      });
    }, GOLD);
    this.button(965, 'Not now', () => this.leave(null));
  }

  private result(won: boolean) {
    this.clear(0.8);
    this.card(won ? '"Hmph. Beginner\'s luck."' : '"Ha! A pleasure doing business."');
    const icon = this.add.image(360, 585, won ? 'shard' : 'heartEmpty').setScale(7);
    this.tweens.add({ targets: icon, scale: 8.5, duration: 140, yoyo: true });
    this.text(360, 690, won ? `You won ${SHARDS_BET} shards!` : 'You lose a heart', 38, won ? '#9be8ff' : '#ff8a9a').setFontStyle('bold');
    if (won) this.text(360, 740, 'They are paid when your run ends', 26, '#cbbbe8');
    play(won ? 'shards' : 'deny');
    this.button(850, 'Continue', () => this.leave(won));
  }

  // The panel, with him and what he says.
  private card(quote: string) {
    frame(this, 360, 640, 660, 820, VIOLET, PANEL);
    this.add.image(140, 345, 'outcast').setScale(8);
    this.add.text(230, 300, 'The Outcast', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '48px', color: '#d9a6ff' }).setOrigin(0, 0.5);
    this.add.text(230, 375, quote, { fontFamily: READ_FONT, fontSize: '26px', color: '#e9d8ff' }).setOrigin(0, 0.5);
  }

  private stakes(y: number) {
    this.add.image(110, y, 'shard').setScale(2.8);
    this.text(140, y, `Win: ${SHARDS_BET} shards`, 30, '#9be8ff').setOrigin(0, 0.5).setFontStyle('bold');
    this.add.image(415, y, 'heart').setScale(2.8);
    this.text(445, y, 'Lose: 1 heart', 30, '#ff8a9a').setOrigin(0, 0.5).setFontStyle('bold');
  }

  private text(x: number, y: number, msg: string, size: number, color: string) {
    return this.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, align: 'center', wordWrap: { width: 580 } }).setOrigin(0.5);
  }

  private button(y: number, label: string, onTap: () => void, trim = VIOLET) {
    const bg = frame(this, 360, y, 420, 100, trim, STONE).press();
    this.add.text(360, y, label, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '44px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() > 30) return; // the end of a swipe, not a tap
      play('tap');
      onTap();
    });
  }

  private leave(won: boolean | null) {
    this.scene.resume('MazeScene');
    this.scene.stop();
    this.bet.onDone(won);
  }
}
