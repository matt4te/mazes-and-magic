import Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene';
import { MazeScene } from './scenes/MazeScene';
import { TitleScene } from './scenes/TitleScene';
import { initSound } from './sound';

initSound();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#14101f',
  audio: { noAudio: true }, // src/sound.ts makes all the sound
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 720,
    height: 1280,
  },
  scene: [TitleScene, MazeScene, BattleScene],
});

// Dev-only handle for debugging from the console; stripped from production builds.
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
