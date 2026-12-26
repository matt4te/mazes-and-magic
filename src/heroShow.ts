// What each hero does on the title screen when you pick them: a little story in the archway, with something that goes wrong and something they're good at.
import Phaser from 'phaser';
import { Act } from './act';
import type { Hero } from './heroes';
import broomRider from './shows/broomRider';
import emberRogue from './shows/emberRogue';
import foggy from './shows/foggy';
import gibbz from './shows/gibbz';
import latch from './shows/latch';
import moonGirl from './shows/moonGirl';
import moose from './shows/moose';
import nib from './shows/nib';
import petra from './shows/petra';
import sasha from './shows/sasha';
import { AnyShow, makeShowTextures, makeStage } from './shows/stage';
import wick from './shows/wick';
import wizard from './shows/wizard';

export const SHOWS: Record<Hero, AnyShow> = { wizard, broomRider, emberRogue, moonGirl, foggy, sasha, nib, latch, petra, moose, gibbz, wick };

type Show = { hero: Phaser.GameObjects.Image; who: Hero; x: number; y: number; scale: number; look: string; torches: { x: number; y: number }[]; depth: number; onDone: () => void };

/** Plays it, with the title screen's own hero as the actor. Returns how to cut it short, which leaves the hero standing there and doesn't call `onDone`. */
export function showHero(scene: Phaser.Scene, { hero, who, x, y, scale, look, torches, depth, onDone }: Show) {
  const act = new Act(scene, depth);
  const reset = () => {
    act.clear();
    hero.clearTint().setTexture(look).setCrop().setPosition(x, y).setScale(scale).setAngle(0).setFlipX(false).setAlpha(1).setVisible(true);
  };
  reset();
  makeShowTextures(scene, who, SHOWS[who], look);
  act.at(SHOWS[who].play(makeStage({ act, hero, who, look, x, y, scale, torches })), () => {
    reset();
    onDone();
  });
  return reset;
}
