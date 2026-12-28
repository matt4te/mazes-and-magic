import Phaser from 'phaser';
import { Act } from '../act';
import { makeLightTexture } from '../dungeon';
import { paintRoom } from '../homeArt';
import { dragHome, sickbed, village } from '../homecoming';
import { dragger, draggedLine, goesHome } from '../homeLines';
import { clearStop } from '../juice';
import { playMusic } from '../music';
import type { Carry } from '../run';
import { openRunEnd } from '../runEnd';
import { makeSpriteTextures } from '../sprites';
import { tellStory } from '../story';
import { paintLantern, paintVale } from '../storyArt';
import { heroLook } from '../unlock';

// After a death: another of your heroes drags you home, where you lie in bed until the next run. A tap at any moment brings the screen that ends the run.
// The run is paid and over before this starts, so closing the game here loses nothing.

export type Dragged = { run: Carry; line: string }; // line: who got you, and where

const DEPTH_ART = 1;
const DEPTH_WORDS = 4;
const DEPTH_MENU = 10;
const TURN_MS = 260; // each half of the dip into the room

export class DraggedScene extends Phaser.Scene {
  private lost!: Dragged;

  constructor() {
    super('DraggedScene');
  }

  init(data: Dragged) {
    this.lost = data;
  }

  create() {
    const { run } = this.lost;
    clearStop(this);
    makeSpriteTextures(this);
    makeLightTexture(this);
    paintVale(this, 'night');
    paintLantern(this);
    paintRoom(this);
    this.cameras.main.setBackgroundColor(0x14101f).fadeIn(250, 7, 5, 13);

    const by = dragger(run.hero);
    const [you, them] = [heroLook(run.hero), heroLook(by)];
    const way = new Act(this, DEPTH_ART);
    village(way);
    const home = dragHome(way, you, them);
    way.at(1400, () => playMusic('title'));
    const dip = this.add.rectangle(360, 640, 720, 1280, 0x14101f).setDepth(DEPTH_WORDS - 0.1).setAlpha(0);
    way.tween({
      targets: dip,
      alpha: 1,
      delay: home,
      duration: TURN_MS,
      onComplete: () => {
        way.clear();
        sickbed(new Act(this, DEPTH_ART), run.hero, you, them);
        this.tweens.add({ targets: dip, alpha: 0, duration: TURN_MS });
      },
    });

    tellStory(this, {
      depth: DEPTH_WORDS,
      lines: [draggedLine(by)],
      onDone: () => {
        way.halt(); // wherever they'd got to
        showDeath(this, this.lost, DEPTH_MENU);
      },
    });
  }
}

const showDeath = (scene: Phaser.Scene, { run, line }: Dragged, depth: number) => openRunEnd(scene, { title: 'Your run is over', color: '#ff8a80', line, run, depth });

const FADE_MS = 400;
/** Every death ends here: the way home first, if there is one, and then the screen that ends the run. */
export function afterDeath(scene: Phaser.Scene, lost: Dragged, depth: number) {
  if (!goesHome(lost.run)) return void showDeath(scene, lost, depth);
  scene.cameras.main.fadeOut(FADE_MS, 7, 5, 13);
  scene.time.delayedCall(FADE_MS + 30, () => scene.scene.start('DraggedScene', lost));
}
