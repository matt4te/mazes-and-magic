// What every one of the Outcast's games provides. OutcastScene makes the offer, then hands the screen to play().
import Phaser from 'phaser';

export type Minigame = {
  name: string;
  peek?: boolean; // coming back to the app shows the board for a second before it moves again (src/scenes/CoverScene.ts)
  rules: string; // shown before you bet
  /** Draws below y = 200 and calls `done` once, with the result. `zone` (0 to 3) sets how hard it is. */
  play: (scene: Phaser.Scene, floor: number, zone: number, done: (won: boolean) => void) => void;
};
