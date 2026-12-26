// What the heroes' shows on the title screen are made with: drawn poses, things they hold and let go of, and things that turn up in the hall.
// Each hero's drawings and moves are in a file of their own beside this one; src/heroShow.ts plays them.
import Phaser from 'phaser';
import type { Act } from '../act';
import type { Hero } from '../heroes';
import { makeDrawing, SPRITE_PAD, SPRITE_SIZE, SpriteDef, SPRITES } from '../sprites';

export const UNDER = -1.5; // behind the hero, over the hall and whoever crosses it
export const BEHIND = -1.2; // just behind the hero
export const FIRE = [0xff6b35, 0xffb347, 0xffe27a];

/** 16 rows of 16 characters, or only the rows that differ from the hero's `base`: { 5: '....sdssds......' }. */
export type Drawing = string[] | Record<number, string>;

export type ShowDef<P extends string, H extends string, T extends string> = {
  base?: string[]; // what rows-only poses change. The hero's usual drawing if left out: give one without what's in their hands, if they let go of it
  extra?: Record<string, string>; // more colours, on top of the hero's own
  poses: Record<P, Drawing>;
  held?: Record<H, string[]>; // staff, broom, hammer: apart from the hero, in their colours. Any square size
  things?: Record<T, SpriteDef>; // not the hero's, so never in starlight: a mushroom, a rat
  play: (s: Stage<P, H, T>) => number; // returns how long it takes, in ms
};

type Spot = { col: number; row: number; turn: number };
export type Held = {
  image: Phaser.GameObjects.Image;
  /** Where in the hero's drawing it's held (16 x 16, fractions are fine) and its angle. Tween these while it's held. */
  hand: Spot;
  /** Lets go: it stays where it is in the hall, and `image` can be tweened by itself. */
  drop: () => void;
  /** Back in the hand, at that spot. */
  grab: (spot?: Partial<Spot>) => void;
};

export type Stage<P extends string = string, H extends string = string, T extends string = string> = {
  act: Act;
  hero: Phaser.GameObjects.Image;
  x: number; // where they stand: the middle of the drawing
  y: number;
  scale: number; // screen pixels to one of the drawing's
  foot: number; // y of the floor under them
  plain: boolean; // not in starlight
  torches: { x: number; y: number }[]; // one or two
  /** Changes to a pose at that moment. Without a name, back to the usual drawing. */
  pose: (ms: number, name?: P) => void;
  /** Puts something in their hand, now. `grip` is the spot in its own drawing they hold it by, which it turns around. */
  hold: (name: H, grip: [number, number], hand: Partial<Spot>, above?: number) => Held;
  /** Changes what a held thing looks like: a dull crystal, a cracked hammer. */
  swap: (held: Held, name: H) => void;
  /** Something of the world's, now. */
  thing: (name: T, x: number, y: number, scale?: number, above?: number) => Phaser.GameObjects.Image;
};

/** Only there so that the names of poses and things are checked. */
export const defineShow = <P extends string, H extends string = never, T extends string = never>(show: ShowDef<P, H, T>) => show;
export type AnyShow = ShowDef<any, any, any>;

const keyOf = (look: string, name: string) => `${look}-${name}`;

export function rowsOf(who: Hero, show: AnyShow, drawing: Drawing): string[] {
  return Array.isArray(drawing) ? drawing : (show.base ?? SPRITES[who].rows).map((row, i) => drawing[i] ?? row);
}

/** Draws all it needs, the first time. */
export function makeShowTextures(scene: Phaser.Scene, who: Hero, show: AnyShow, look: string) {
  const star = look !== who;
  const palette = { ...SPRITES[who].palette, ...show.extra };
  const draw = (name: string, rows: string[]) => makeDrawing(scene, keyOf(look, name), { ...SPRITES[who], palette, rows }, star);
  for (const [name, d] of Object.entries(show.poses)) draw(name, rowsOf(who, show, d as Drawing));
  for (const [name, rows] of Object.entries(show.held ?? {})) draw(name, rows as string[]);
  for (const [name, def] of Object.entries(show.things ?? {})) makeDrawing(scene, keyOf('show', `${who}-${name}`), def as SpriteDef);
}

type Setting = { act: Act; hero: Phaser.GameObjects.Image; who: Hero; look: string; x: number; y: number; scale: number; torches: { x: number; y: number }[] };

export function makeStage({ act, hero, who, look, x, y, scale, torches }: Setting): Stage {
  const { scene } = act;
  const half = SPRITE_SIZE / 2;
  return {
    act, hero, x, y, scale, torches,
    foot: y + half * scale,
    plain: look === who,
    pose: (ms, name) => {
      const go = () => hero.setTexture(name ? keyOf(look, name) : look);
      if (ms <= 0) go();
      else act.at(ms, go);
    },
    hold(name, [col, row], spot, above = 0) {
      const image = act.add(scene.add.image(0, 0, keyOf(look, name)), above);
      image.setOrigin((col + SPRITE_PAD) / image.width, (row + SPRITE_PAD) / image.height);
      const hand: Spot = { col: 12, row: 8, turn: 0, ...spot };
      let held = true;
      const follow = () => {
        if (!held) return;
        const side = hero.flipX ? -1 : 1;
        const at = new Phaser.Math.Vector2((hand.col - half) * hero.scaleX * side, (hand.row - half) * hero.scaleY).rotate(hero.rotation);
        image.setPosition(hero.x + at.x, hero.y + at.y).setScale(scale).setAngle(hero.angle + hand.turn * side);
      };
      follow();
      act.each(follow);
      return {
        image,
        hand,
        drop: () => {
          follow();
          held = false;
        },
        grab: (to = {}) => {
          Object.assign(hand, to);
          held = true;
          follow();
        },
      };
    },
    swap: (h, name) => h.image.setTexture(keyOf(look, name)),
    thing: (name, tx, ty, size = scale, above = 0) => act.add(scene.add.image(tx, ty, keyOf('show', `${who}-${name}`)).setScale(size), above),
  };
}
