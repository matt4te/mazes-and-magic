import Phaser from 'phaser';
import { BEST_KEY } from './MazeScene';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    this.add.text(360, 420, 'Mazes', { fontFamily: 'Georgia, serif', fontSize: '110px', color: '#e9d8ff' }).setOrigin(0.5);
    this.add.text(360, 530, 'and Magic', { fontFamily: 'Georgia, serif', fontSize: '72px', color: '#b388ff' }).setOrigin(0.5);

    const best = Number(localStorage.getItem(BEST_KEY) ?? 0);
    if (best > 0) {
      this.add.text(360, 680, `Best: level ${best}`, { fontFamily: 'sans-serif', fontSize: '32px', color: '#ffd166' }).setOrigin(0.5);
    }

    const prompt = this.add.text(360, 900, 'Tap to start', { fontFamily: 'sans-serif', fontSize: '40px', color: '#7bdff2' }).setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.3, duration: 800, yoyo: true, repeat: -1 });
    this.add.text(360, 1180, 'Swipe to glide through corridors', { fontFamily: 'sans-serif', fontSize: '26px', color: '#8f7cb3' }).setOrigin(0.5);

    this.input.once('pointerup', () => this.scene.start('MazeScene', { level: 1 }));
    this.input.keyboard?.once('keydown', () => this.scene.start('MazeScene', { level: 1 }));
  }
}
