// Rat race: you and the Outcast's rat start in opposite corners of one maze, with a cheese between you. First there wins.
import Phaser from 'phaser';
import { themeOf } from './dungeon';
import { shake } from './juice';
import { Cell, DIRS, glide, Open, swipesTo } from './lightsOut';
import { DELTA, Dir, generateMaze } from './maze';
import { Minigame } from './minigame';
import { play } from './sound';
import { SPRITE_SIZE } from './sprites';
import { SwipeReader } from './swipe';
import { blend, READ_FONT } from './ui';
import { heroLook } from './unlock';

// One row per part of the dungeon. `swipes`: how many the way to the cheese takes, for you and for the rat. `ms`: when the rat gets there.
export const RACES = [
  { cols: 6, rows: 8, swipes: 8, ms: 13000 },
  { cols: 7, rows: 9, swipes: 10, ms: 14000 },
  { cols: 8, rows: 10, swipes: 12, ms: 15000 },
  { cols: 8, rows: 11, swipes: 14, ms: 16000 },
];
const SNIFFS = 3; // times the rat stops on the way
const SNIFF_MS = 600;
const READY_MS = 1200;
const STEP_MS = 70; // per cell, for you
const AREA = { x: 360, y: 710, w: 640, h: 880 }; // the board fits inside this

const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

/** The only way between two cells of a maze without loops, both ends included. */
export function wayTo(open: Open, from: Cell, to: Cell): Cell[] {
  const walk = (at: Cell, came: Cell | null): Cell[] | null => {
    if (same(at, to)) return [at];
    for (const d of open[at.y][at.x]) {
      const next = { x: at.x + DELTA[d][0], y: at.y + DELTA[d][1] };
      if (came && same(next, came)) continue;
      const rest = walk(next, at);
      if (rest) return [at, ...rest];
    }
    return null;
  };
  return walk(from, null)!;
}

/** The cheese lies on the way from your corner to the rat's, as many swipes from both. So you come from two sides, and following the rat is no help. */
export function makeRace({ cols, rows, swipes }: (typeof RACES)[number]) {
  const start = { x: 0, y: rows - 1 };
  const hole = { x: cols - 1, y: 0 };
  for (;;) {
    const open = generateMaze(cols, rows);
    const spots = wayTo(open, start, hole).filter((c) => swipesTo(open, start, c) === swipes && swipesTo(open, hole, c) === swipes);
    if (spots.length) return { open, start, hole, cheese: Phaser.Utils.Array.GetRandom(spots) as Cell };
  }
}

/** When the rat reaches each cell of its way, and how long it sniffs there first. The last one is always at `ms`. */
export function ratTimes(cells: number, ms: number) {
  const inner = Array.from({ length: Math.max(0, cells - 2) }, (_, i) => i + 1);
  const stops = new Set(Phaser.Utils.Array.Shuffle(inner).slice(0, SNIFFS));
  const pace = (ms - stops.size * SNIFF_MS) / (cells - 1);
  let time = 0;
  return Array.from({ length: cells }, (_, i) => {
    if (i) time += pace;
    const reach = time;
    if (stops.has(i)) time += SNIFF_MS;
    return { reach, leave: time };
  });
}

export const RAT_RACE: Minigame = {
  name: 'Rat Race',
  rules: 'You and his rat race through a maze to the same cheese. Swipe to run. Walls only slow you down. If the rat gets there first, you lose.',
  play(scene, floor, zone, done) {
    const level = RACES[zone];
    const { open, start, hole, cheese } = makeRace(level);
    const theme = themeOf(floor);
    const cell = Math.floor(Math.min(AREA.w / level.cols, AREA.h / level.rows));
    const w = level.cols * cell;
    const h = level.rows * cell;
    const left = AREA.x - w / 2;
    const top = AREA.y - h / 2;
    const at = (c: Cell) => ({ x: left + (c.x + 0.5) * cell, y: top + (c.y + 0.5) * cell });
    const wall = Math.max(8, Math.round(cell * 0.12));

    const title = scene.add.text(360, 220, 'Get ready...', { fontFamily: READ_FONT, fontSize: '36px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    scene.add.rectangle(AREA.x, AREA.y, w, h, theme.tiles[0]);
    const walls = scene.add.graphics().setAlpha(0); // they show on "Go!", so there's nothing to study before
    walls.fillStyle(theme.cap, 1);
    for (let y = 0; y < level.rows; y++) {
      for (let x = 0; x < level.cols; x++) {
        const cx = left + x * cell;
        const cy = top + y * cell;
        if (x < level.cols - 1 && !open[y][x].has('E')) walls.fillRect(cx + cell - wall / 2, cy - wall / 2, wall, cell + wall);
        if (y < level.rows - 1 && !open[y][x].has('S')) walls.fillRect(cx - wall / 2, cy + cell - wall / 2, cell + wall, wall);
      }
    }
    scene.add.rectangle(AREA.x, AREA.y, w + wall, h + wall).setStrokeStyle(wall, theme.cap);
    const trail = scene.add.graphics();
    const dot = (c: Cell, color: number) => trail.fillStyle(color, 1).fillCircle(at(c).x, at(c).y, cell * 0.12);

    const scale = (cell * 0.72) / SPRITE_SIZE;
    const prize = scene.add.image(at(cheese).x, at(cheese).y, 'cheese').setScale(scale);
    scene.tweens.add({ targets: prize, scale: scale * 1.15, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const rat = scene.add.image(at(hole).x, at(hole).y, 'rat').setScale(scale).setFlipX(true);
    const hero = scene.add.image(at(start).x, at(start).y, heroLook()).setScale(scale);

    const way = wayTo(open, hole, cheese);
    const times = ratTimes(way.length, level.ms);
    let time = -READY_MS; // the race starts at 0
    let leg = 0; // the last cell of its way that the rat has reached
    let here = start;
    let moving = false;
    let over = false;
    let next: Dir | null = null; // a swipe made mid-glide
    const swipes = new SwipeReader();

    const stop = () => {
      scene.events.off('update', tick);
      scene.input.off('pointermove', onMove);
      scene.input.off('pointerup', onUp);
      scene.input.keyboard?.off('keydown', onKey);
    };
    const finish = (won: boolean) => {
      over = true;
      stop();
      title.setText(won ? 'The cheese is yours!' : 'The rat got it!').setColor(won ? '#ffd166' : '#ff8a80');
      scene.tweens.killTweensOf(prize);
      scene.tweens.add({ targets: prize, scale: 0, duration: 260, ease: 'Back.easeIn' });
      play(won ? 'loot' : 'munch');
      if (won) play('squeal');
      else {
        shake(scene, 160, 0.008);
        for (const c of wayTo(open, start, cheese).slice(1, -1)) dot(c, 0xffd166); // so you see the way you missed
      }
      scene.time.delayedCall(1500, () => done(won));
    };

    const swipe = (d: Dir) => {
      if (over || time < 0) return;
      if (moving) {
        next = d;
        return;
      }
      if (d === 'W') hero.setFlipX(true);
      if (d === 'E') hero.setFlipX(false);
      const path = glide(open, here, d, cheese);
      moving = true;
      if (!path.length) {
        play('bump');
        const c = at(here);
        scene.tweens.add({ targets: hero, x: c.x + DELTA[d][0] * cell * 0.15, y: c.y + DELTA[d][1] * cell * 0.15, duration: 60, yoyo: true, onComplete: rest });
        return;
      }
      play('glide', path.length);
      const walk = () => {
        if (over) return; // the rat got there while you ran
        const to = path.shift();
        if (!to) return rest();
        dot(here, blend(theme.tiles[0], 0xffc766, 0.35));
        scene.tweens.add({ targets: hero, ...at(to), duration: STEP_MS, onComplete: () => { here = to; walk(); } });
      };
      walk();
    };
    const rest = () => {
      moving = false;
      if (over) return;
      if (same(here, cheese)) return finish(true);
      const d = next;
      next = null;
      if (d) swipe(d);
    };

    const onMove = (p: Phaser.Input.Pointer) => {
      const d = p.isDown && swipes.read(p);
      if (d) swipe(d);
    };
    const onUp = (p: Phaser.Input.Pointer) => {
      const d = swipes.read(p, true); // a flick too quick to have been seen moving
      if (d) swipe(d);
    };
    const onKey = (e: KeyboardEvent) => {
      const i = ['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].indexOf(e.key);
      if (i >= 0 && !e.repeat) swipe(DIRS[i]);
    };

    const tick = (_: number, delta: number) => {
      const before = time;
      time += Math.min(delta, 50);
      if (time < 0) return;
      if (before < 0) {
        title.setText('Go!').setColor('#ffd166');
        walls.setAlpha(1);
        play('reveal');
      }
      while (leg < way.length - 1 && time >= times[leg + 1].reach) {
        leg++;
        if (times[leg].leave > times[leg].reach) play('sniff');
      }
      const from = at(way[leg]);
      if (leg === way.length - 1) {
        rat.setPosition(from.x, from.y);
        return finish(false);
      }
      const to = at(way[leg + 1]);
      const { leave } = times[leg];
      const part = Phaser.Math.Clamp((time - leave) / (times[leg + 1].reach - leave), 0, 1);
      const sniffing = time < leave;
      if (!sniffing && to.x !== from.x) rat.setFlipX(to.x < from.x);
      const hop = sniffing ? Math.abs(Math.sin(time / 60)) * cell * 0.04 : Math.abs(Math.sin(time / 90)) * cell * 0.06;
      rat.setPosition(from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part - hop);
    };

    scene.events.on('update', tick);
    scene.events.once('shutdown', stop);
    scene.input.on('pointermove', onMove);
    scene.input.on('pointerup', onUp);
    scene.input.keyboard?.on('keydown', onKey);
  },
};
