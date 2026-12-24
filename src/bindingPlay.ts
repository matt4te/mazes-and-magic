// The Binding on screen: one board of it. The rules and the boards are in src/binding.ts.
import Phaser from 'phaser';
import { after, Board, glide, LEVELS, makeBinding, Spot, Way } from './binding';
import { themeOf } from './dungeon';
import { shake } from './juice';
import { play } from './sound';
import { SPRITE_SIZE } from './sprites';
import { blend, READ_FONT } from './ui';

const STEP_MS = 75; // per cell
const AREA = { x: 360, y: 740, w: 640, h: 800 }; // the board fits inside this
const RULES = ['Bring the two spirits together', 'Bring them together, and mind the pits', 'Both must stop on the rune, at the end of the same swipe'];

type Soul = { icon: string; color: number };
type Binding = { floor: number; round: number; visit: number; souls: [Soul, Soul] };

/** Draws below y = 100 and calls `done` once. `where`: the spot they met, or null if it failed, and why. */
export function playBinding(scene: Phaser.Scene, { floor, round, visit, souls }: Binding, done: (where: Spot | null, why: string) => void) {
  const board: Board = makeBinding(round, visit);
  const theme = themeOf(floor);
  const cell = Math.floor(Math.min(AREA.w / board.cols, AREA.h / board.rows));
  const w = board.cols * cell;
  const h = board.rows * cell;
  const at = (c: Spot) => ({ x: AREA.x - w / 2 + (c.x + 0.5) * cell, y: AREA.y - h / 2 + (c.y + 0.5) * cell });
  const spot = (key: string) => {
    const [x, y] = key.split(',').map(Number);
    return at({ x, y });
  };
  const text = (y: number, msg: string, size: number, color: string) => scene.add.text(360, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, align: 'center', fontStyle: 'bold' }).setOrigin(0.5);

  text(120, `The Binding · ${round + 1} of ${LEVELS.length}`, 40, '#8ff0e0');
  text(176, RULES[round], 26, '#e9d8ff').setFontStyle('normal');
  const count = text(244, '', 32, '#ffd166');

  // The board: a dark floor, raised stones, pits you can see down.
  const g = scene.add.graphics();
  g.fillStyle(theme.capLight).fillRect(AREA.x - w / 2 - 12, AREA.y - h / 2 - 12, w + 24, h + 24);
  g.fillStyle(theme.tiles[0]).fillRect(AREA.x - w / 2, AREA.y - h / 2, w, h);
  g.fillStyle(blend(theme.tiles[0], 0xffffff, 0.05));
  for (let y = 0; y < board.rows; y++) for (let x = y % 2; x < board.cols; x += 2) g.fillRect(at({ x, y }).x - cell / 2, at({ x, y }).y - cell / 2, cell, cell);
  for (const key of board.stones) {
    const c = spot(key);
    g.fillStyle(theme.brick).fillRect(c.x - cell / 2, c.y - cell / 2, cell, cell);
    g.fillStyle(theme.cap).fillRect(c.x - cell / 2, c.y - cell / 2, cell, cell * 0.72);
    g.fillStyle(theme.capLight).fillRect(c.x - cell / 2, c.y - cell / 2, cell, cell * 0.12);
  }
  for (const key of board.pits) {
    const c = spot(key);
    g.fillStyle(0x000000).fillRoundedRect(c.x - cell * 0.42, c.y - cell * 0.42, cell * 0.84, cell * 0.84, cell * 0.16);
    g.lineStyle(4, 0x8f2f45).strokeRoundedRect(c.x - cell * 0.42, c.y - cell * 0.42, cell * 0.84, cell * 0.84, cell * 0.16);
  }
  if (board.rune) {
    const c = at(board.rune);
    const ring = scene.add.circle(c.x, c.y, cell * 0.36, 0x5fe0cc, 0.18).setStrokeStyle(5, 0x8ff0e0);
    scene.add.star(c.x, c.y, 4, cell * 0.1, cell * 0.26, 0x8ff0e0, 0.8);
    scene.tweens.add({ targets: ring, scale: 1.15, alpha: 0.6, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  const thread = scene.add.graphics();
  const scale = (cell * 0.62) / SPRITE_SIZE;
  const bodies = souls.map((s, i) => {
    const c = at(board.start[i]);
    const aura = scene.add.circle(0, 0, cell * 0.4, s.color, 0.3).setStrokeStyle(4, s.color);
    scene.tweens.add({ targets: aura, scale: 1.12, duration: 500 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return scene.add.container(c.x, c.y, [aura, scene.add.image(0, 0, s.icon).setScale(scale)]);
  });

  let now = board.start;
  let left = board.swipes;
  let busy = false;
  let over = false;

  // One strand to each swipe left. They sway, and fray red near the end.
  const drawThread = (time: number) => {
    thread.clear();
    const [a, b] = bodies;
    const far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / far;
    const ny = (b.x - a.x) / far;
    for (let s = 0; s < left; s++) {
      thread.lineStyle(3, left <= 2 ? 0xff6f8b : blend(souls[0].color, souls[1].color, left > 1 ? s / (left - 1) : 0.5), 0.75).beginPath().moveTo(a.x, a.y);
      for (let i = 1; i <= 16; i++) {
        const t = i / 16;
        const off = Math.sin(t * Math.PI) * ((s - (left - 1) / 2) * 7 + Math.sin(time / 260 + s * 1.7 + t * 5) * 5);
        thread.lineTo(a.x + (b.x - a.x) * t + nx * off, a.y + (b.y - a.y) * t + ny * off);
      }
      thread.strokePath();
    }
  };
  const showCount = () => count.setText(`${left} swipe${left === 1 ? '' : 's'} before the thread snaps`).setColor(left <= 2 ? '#ff8a9a' : '#ffd166');
  showCount();

  const finish = (where: Spot | null, why: string) => {
    over = true;
    scene.input.off('pointerup', onSwipe);
    scene.input.keyboard?.off('keydown', onKey);
    scene.time.delayedCall(where ? 420 : 900, () => {
      scene.events.off('update', drawThread);
      done(where, why);
    });
  };
  const sparks = (x: number, y: number, colors: number[]) => {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const dot = scene.add.rectangle(x, y, 10, 10, colors[i % colors.length]);
      scene.tweens.add({ targets: dot, x: x + Math.cos(a) * cell * 1.3, y: y + Math.sin(a) * cell * 1.3, alpha: 0, duration: 420, ease: 'Cubic.easeOut', onComplete: () => dot.destroy() });
    }
  };

  const go = (way: Way) => {
    if (busy || over) return;
    const g = glide(board, now, way);
    const long = Math.max(g.paths[0].length, g.paths[1].length);
    if (!long) {
      play('bump');
      return;
    }
    busy = true;
    play('glide', long);
    const ends = after(now, g);
    now = ends;
    const land = () => {
      left--;
      showCount();
      if (g.met) {
        play('key');
        sparks(bodies[0].x, bodies[0].y, [souls[0].color, souls[1].color, 0xffffff]);
        finish(ends[0], '');
        return;
      }
      if (g.fell[0] || g.fell[1]) {
        play('snap');
        g.fell.forEach((f, i) => f && scene.tweens.add({ targets: bodies[i], scale: 0, angle: 180, duration: 380, ease: 'Cubic.easeIn' }));
        count.setText('A spirit fell!').setColor('#ff8a9a');
        shake(scene, 180, 0.008);
        finish(null, 'A spirit fell into a pit');
        return;
      }
      if (left <= 0) {
        play('snap');
        count.setText('The thread snapped!').setColor('#ff8a9a');
        shake(scene, 180, 0.008);
        finish(null, 'The thread snapped');
        return;
      }
      if (board.rune) ends.forEach((e, i) => e.x === board.rune!.x && e.y === board.rune!.y && sparks(bodies[i].x, bodies[i].y, [0x8ff0e0]));
      busy = false;
    };
    let gliding = 0;
    g.paths.forEach((path, i) => {
      if (!path.length) return;
      gliding++;
      const to = at(path[path.length - 1]);
      // Swapping cells, they meet halfway.
      const crossed = g.met && (ends[0].x !== ends[1].x || ends[0].y !== ends[1].y);
      if (crossed) {
        const other = at(ends[1 - i]);
        to.x = (to.x + other.x) / 2;
        to.y = (to.y + other.y) / 2;
      }
      scene.tweens.add({ targets: bodies[i], x: to.x, y: to.y, duration: (path.length - (crossed ? 0.5 : 0)) * STEP_MS, onComplete: () => --gliding === 0 && land() });
    });
  };
  const onSwipe = (p: Phaser.Input.Pointer) => {
    const dx = p.upX - p.downX;
    const dy = p.upY - p.downY;
    if (Math.hypot(dx, dy) < 30) return;
    go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N');
  };
  const KEYS: Record<string, Way> = { ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E' };
  const onKey = (e: KeyboardEvent) => KEYS[e.key] && go(KEYS[e.key]);
  scene.input.on('pointerup', onSwipe);
  scene.input.keyboard?.on('keydown', onKey);
  scene.events.on('update', drawThread);
}
