// Lights Out: a small maze shows for three seconds, then goes dark. Swipe to the exit from memory; touch a wall and you lose.
import Phaser from 'phaser';
import { themeOf } from './dungeon';
import { shake } from './juice';
import { DELTA, Dir, generateMaze, OPPOSITE } from './maze';
import { Minigame } from './minigame';
import { play } from './sound';
import { SPRITE_SIZE } from './sprites';
import { blend, READ_FONT } from './ui';
import { heroLook } from './unlock';

// One row per part of the dungeon. `swipes` is how many the shortest way out takes.
export const LEVELS = [
  { cols: 5, rows: 7, swipes: 6 },
  { cols: 6, rows: 7, swipes: 7 },
  { cols: 7, rows: 8, swipes: 9 },
  { cols: 7, rows: 9, swipes: 10 },
];
const STUDY_MS = 3000;
const STEP_MS = 70; // per cell
const AREA = { x: 360, y: 690, w: 600, h: 800 }; // the board fits inside this

export type Cell = { x: number; y: number };
export type Open = Set<Dir>[][];
export const DIRS = Object.keys(DELTA) as Dir[];

// Where a swipe takes you, cell by cell: on to a wall, a side opening or the exit, as in the real maze.
export function glide(open: Open, from: Cell, d: Dir, exit: Cell) {
  const path: Cell[] = [];
  let { x, y } = from;
  while (open[y][x].has(d)) {
    x += DELTA[d][0];
    y += DELTA[d][1];
    path.push({ x, y });
    if ((x === exit.x && y === exit.y) || [...open[y][x]].some((e) => e !== d && e !== OPPOSITE[d])) break;
  }
  return path;
}

// The fewest swipes from one cell to another.
export function swipesTo(open: Open, from: Cell, exit: Cell) {
  const key = (c: Cell) => `${c.x},${c.y}`;
  const seen = new Map([[key(from), 0]]);
  const queue = [from];
  while (queue.length) {
    const at = queue.shift()!;
    const n = seen.get(key(at))!;
    if (at.x === exit.x && at.y === exit.y) return n;
    for (const d of DIRS) {
      const to = glide(open, at, d, exit).pop();
      if (!to || seen.has(key(to))) continue;
      seen.set(key(to), n + 1);
      queue.push(to);
    }
  }
  return Infinity;
}

/** You start in the bottom left corner, and the exit is a dead end exactly `swipes` away. */
export function makeBoard({ cols, rows, swipes }: (typeof LEVELS)[number]) {
  const start = { x: 0, y: rows - 1 };
  for (;;) {
    const open = generateMaze(cols, rows);
    const exits: Cell[] = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) if (open[y][x].size === 1 && swipesTo(open, start, { x, y }) === swipes) exits.push({ x, y });
    }
    if (exits.length) return { open, start, exit: Phaser.Utils.Array.GetRandom(exits) as Cell };
  }
}

export const LIGHTS_OUT: Minigame = {
  name: 'Lights Out',
  rules: 'You get 3 seconds to study a small maze. Then it goes dark. Swipe to the exit from memory. Touch a wall and you lose.',
  play(scene, floor, zone, done) {
    const level = LEVELS[zone];
    const { open, start, exit } = makeBoard(level);
    const theme = themeOf(floor);
    const cell = Math.floor(Math.min(AREA.w / level.cols, AREA.h / level.rows));
    const w = level.cols * cell;
    const h = level.rows * cell;
    const left = AREA.x - w / 2;
    const top = AREA.y - h / 2;
    const at = (c: Cell) => ({ x: left + (c.x + 0.5) * cell, y: top + (c.y + 0.5) * cell });
    const wall = Math.max(10, Math.round(cell * 0.12));

    const title = scene.add.text(360, 220, 'Get ready...', { fontFamily: READ_FONT, fontSize: '36px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    const bar = scene.add.rectangle(360, 262, 400, 12, 0xffd166).setVisible(false);
    scene.add.rectangle(AREA.x, AREA.y, w, h, theme.tiles[0]);

    // The walls, which are all that goes dark: you always see the hero, the exit and where you've been.
    const walls = scene.add.graphics().setAlpha(0);
    walls.fillStyle(theme.cap, 1);
    for (let y = 0; y < level.rows; y++) {
      for (let x = 0; x < level.cols; x++) {
        const cx = left + x * cell;
        const cy = top + y * cell;
        if (x < level.cols - 1 && !open[y][x].has('E')) walls.fillRect(cx + cell - wall / 2, cy - wall / 2, wall, cell + wall);
        if (y < level.rows - 1 && !open[y][x].has('S')) walls.fillRect(cx - wall / 2, cy + cell - wall / 2, cell + wall, wall);
      }
    }
    scene.add.rectangle(AREA.x, AREA.y, w + wall, h + wall).setStrokeStyle(wall, theme.cap); // the outer wall always shows
    const trail = scene.add.graphics();
    const step = (c: Cell) => trail.fillStyle(blend(theme.tiles[0], 0xffc766, 0.35), 1).fillCircle(at(c).x, at(c).y, cell * 0.13);

    const scale = (cell * 0.7) / SPRITE_SIZE;
    scene.add.image(at(exit).x, at(exit).y, 'door').setScale(scale);
    const hero = scene.add.image(at(start).x, at(start).y, heroLook()).setScale(scale);

    let here = start;
    let busy = true; // until the lights go out, and during each glide
    const finish = (won: boolean) => {
      busy = true;
      scene.input.off('pointerup', onUp);
      scene.input.keyboard?.off('keydown', onKey);
      scene.tweens.add({ targets: walls, alpha: 1, duration: 200 }); // so you see where you went wrong
      title.setText(won ? 'You made it!' : 'You hit a wall!').setColor(won ? '#ffd166' : '#ff8a80');
      scene.time.delayedCall(1300, () => done(won));
    };
    const hitWall = (d: Dir) => {
      play('bump');
      shake(scene, 160, 0.008);
      const c = at(here);
      const [dx, dy] = DELTA[d];
      scene.add.rectangle(c.x + (dx * cell) / 2, c.y + (dy * cell) / 2, dx ? wall : cell, dx ? cell : wall, 0xff3b3b).setDepth(1);
      scene.tweens.add({ targets: hero, x: c.x + dx * cell * 0.15, y: c.y + dy * cell * 0.15, duration: 70, yoyo: true });
      finish(false);
    };
    const swipe = (d: Dir) => {
      if (busy) return;
      const path = glide(open, here, d, exit);
      if (!path.length) return hitWall(d);
      busy = true;
      play('glide', path.length);
      if (d === 'W') hero.setFlipX(true);
      if (d === 'E') hero.setFlipX(false);
      const walk = () => {
        const to = path.shift();
        if (!to) {
          if (here.x === exit.x && here.y === exit.y) finish(true);
          else busy = false;
          return;
        }
        step(here);
        scene.tweens.add({ targets: hero, ...at(to), duration: STEP_MS, onComplete: () => { here = to; walk(); } });
      };
      walk();
    };
    const onUp = (p: Phaser.Input.Pointer) => {
      const dx = p.upX - p.downX;
      const dy = p.upY - p.downY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
      swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N');
    };
    const onKey = (e: KeyboardEvent) => {
      const d = ({ ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E' } as Record<string, Dir>)[e.key];
      if (d) swipe(d);
    };
    scene.input.on('pointerup', onUp);
    scene.input.keyboard?.on('keydown', onKey);

    scene.time.delayedCall(900, () => {
      title.setText('Remember the way!');
      play('reveal');
      walls.setAlpha(1);
      bar.setVisible(true);
      scene.tweens.add({
        targets: bar,
        scaleX: 0,
        duration: STUDY_MS,
        onComplete: () => {
          walls.setAlpha(0);
          title.setText('Lights out. Swipe!').setColor('#ffd166');
          play('vanish');
          busy = false;
        },
      });
    });
  },
};
