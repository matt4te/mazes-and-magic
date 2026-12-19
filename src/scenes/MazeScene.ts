import Phaser from 'phaser';
import { makeSpriteTextures, SPRITE_SIZE } from '../sprites';

// A random maze you navigate by swiping. Reaching the star advances to a bigger maze.

type Dir = 'N' | 'S' | 'E' | 'W';
const DELTA: Record<Dir, [number, number]> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const OPPOSITE: Record<Dir, Dir> = { N: 'S', S: 'N', E: 'W', W: 'E' };

const TOP = 210; // space for the HUD
const BOTTOM = 60;
const SIDE = 24;
const STEP_MS = 55; // tween time per cell while sliding

export const BEST_KEY = 'mm.bestLevel';

export class MazeScene extends Phaser.Scene {
  private level = 1;
  private cols = 7;
  private rows = 10;
  private cell = 72;
  private open: Set<Dir>[][] = [];
  private px = 0;
  private py = 0;
  private player!: Phaser.GameObjects.Image;
  private enemies = new Map<string, Phaser.GameObjects.Image>();
  private kills = 0;
  private killText!: Phaser.GameObjects.Text;
  private ox = 0;
  private oy = 0;
  private moving = false;
  private done = false;

  constructor() {
    super('MazeScene');
  }

  init(data: { level?: number; kills?: number }) {
    this.level = data.level ?? 1;
    this.kills = data.kills ?? 0;
    this.enemies = new Map();
    // Grow by one column per level, keep a portrait aspect, cap so cells stay swipeable.
    this.cols = Math.min(6 + this.level, 15);
    this.rows = Math.min(Math.round(this.cols * 1.45), 22);
    this.cell = Math.floor(Math.min((720 - SIDE * 2) / this.cols, (1280 - TOP - BOTTOM) / this.rows));
    this.px = 0;
    this.py = 0;
    this.moving = false;
    this.done = false;
  }

  create() {
    makeSpriteTextures(this);
    this.generate();
    this.ox = (720 - this.cols * this.cell) / 2;
    this.oy = TOP + (1280 - TOP - BOTTOM - this.rows * this.cell) / 2;

    this.add.text(360, 80, 'Mazes and Magic', { fontFamily: 'Georgia, serif', fontSize: '48px', color: '#e9d8ff' }).setOrigin(0.5);
    this.add.text(200, 145, `Level ${this.level}`, { fontFamily: 'sans-serif', fontSize: '32px', color: '#ffd166' }).setOrigin(0.5);
    this.killText = this.add.text(520, 145, '', { fontFamily: 'sans-serif', fontSize: '32px', color: '#ff8a80' }).setOrigin(0.5);
    this.updateKills();

    this.drawMaze();
    const goal = this.cellCenter(this.cols - 1, this.rows - 1);
    this.add.star(goal.x, goal.y, 5, this.cell * 0.14, this.cell * 0.34, 0xffd166);
    this.spawnEnemies();
    const start = this.cellCenter(0, 0);
    this.player = this.add.image(start.x, start.y, 'explorer').setScale(this.spriteScale());

    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const dx = p.upX - p.downX;
      const dy = p.upY - p.downY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
      this.slide(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N');
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const map: Record<string, Dir> = { ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E' };
      if (map[e.key]) this.slide(map[e.key]);
    });
  }

  private generate() {
    const { cols, rows } = this;
    this.open = Array.from({ length: rows }, () => Array.from({ length: cols }, () => new Set<Dir>()));
    const seen = new Set<string>(['0,0']);
    const stack: [number, number][] = [[0, 0]];
    while (stack.length) {
      const [x, y] = stack[stack.length - 1];
      const options = (Object.keys(DELTA) as Dir[]).filter((d) => {
        const nx = x + DELTA[d][0];
        const ny = y + DELTA[d][1];
        return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(`${nx},${ny}`);
      });
      if (!options.length) {
        stack.pop();
        continue;
      }
      const d = Phaser.Utils.Array.GetRandom(options) as Dir;
      const nx = x + DELTA[d][0];
      const ny = y + DELTA[d][1];
      this.open[y][x].add(d);
      this.open[ny][nx].add(OPPOSITE[d]);
      seen.add(`${nx},${ny}`);
      stack.push([nx, ny]);
    }
  }

  private drawMaze() {
    const g = this.add.graphics();
    g.lineStyle(Math.max(3, Math.round(this.cell / 12)), 0xb388ff, 1);
    const c = this.cell;
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const left = this.ox + x * c;
        const top = this.oy + y * c;
        const o = this.open[y][x];
        if (!o.has('N')) g.lineBetween(left, top, left + c, top);
        if (!o.has('W')) g.lineBetween(left, top, left, top + c);
        if (x === this.cols - 1 && !o.has('E')) g.lineBetween(left + c, top, left + c, top + c);
        if (y === this.rows - 1 && !o.has('S')) g.lineBetween(left, top + c, left + c, top + c);
      }
    }
  }

  private cellCenter(x: number, y: number) {
    return { x: this.ox + x * this.cell + this.cell / 2, y: this.oy + y * this.cell + this.cell / 2 };
  }

  private spriteScale() {
    return (this.cell * 0.8) / SPRITE_SIZE;
  }

  private updateKills() {
    this.killText.setText(`Defeated: ${this.kills}`);
  }

  // Level 1 has 2 enemies, +1 per level, capped at 8. Never on the goal or within 2 steps of the start.
  private spawnEnemies() {
    const count = Math.min(this.level + 1, 8);
    const cells: [number, number][] = [];
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        if (x + y <= 2 || this.isGoal(x, y)) continue;
        cells.push([x, y]);
      }
    }
    Phaser.Utils.Array.Shuffle(cells);
    const s = this.spriteScale();
    cells.slice(0, count).forEach(([x, y], i) => {
      const c = this.cellCenter(x, y);
      const kind = i % 2 === 0 ? 'goblin' : 'looter';
      const e = this.add.image(c.x, c.y, kind).setScale(s);
      this.tweens.add({ targets: e, y: c.y - this.cell * 0.05, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Math.random() * 600 });
      this.enemies.set(`${x},${y}`, e);
    });
  }

  private killEnemy(key: string) {
    const e = this.enemies.get(key);
    if (!e) return;
    this.enemies.delete(key);
    this.tweens.killTweensOf(e);
    this.kills++;
    this.updateKills();
    e.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.tweens.add({ targets: e, alpha: 0, scale: e.scale * 1.4, duration: 220, onComplete: () => e.destroy() });
    // Particle puff: small squares flung outward.
    const colors = e.texture.key === 'goblin' ? [0x6abf4b, 0x4c9a35, 0xffe14d] : [0x8c3b3b, 0x4a4458, 0xc9a227];
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
      const dist = this.cell * (0.4 + Math.random() * 0.4);
      const size = Math.max(4, this.cell * 0.08);
      const p = this.add.rectangle(e.x, e.y, size, size, colors[i % colors.length]);
      this.tweens.add({ targets: p, x: e.x + Math.cos(a) * dist, y: e.y + Math.sin(a) * dist, alpha: 0, angle: 180, duration: 350, ease: 'Cubic.easeOut', onComplete: () => p.destroy() });
    }
    this.cameras.main.shake(80, 0.004);
  }

  private isGoal(x: number, y: number) {
    return x === this.cols - 1 && y === this.rows - 1;
  }

  // Glide straight in direction d until a wall, a side opening (junction), an enemy (killed on arrival), or the goal.
  private slide(d: Dir) {
    if (this.moving || this.done || !this.open[this.py][this.px].has(d)) return;
    let x = this.px;
    let y = this.py;
    const path: { x: number; y: number }[] = [];
    while (this.open[y][x].has(d)) {
      x += DELTA[d][0];
      y += DELTA[d][1];
      path.push(this.cellCenter(x, y));
      if (this.isGoal(x, y) || this.enemies.has(`${x},${y}`)) break;
      const exits = this.open[y][x];
      const sideExit = [...exits].some((e) => e !== d && e !== OPPOSITE[d]);
      if (sideExit) break;
    }
    this.px = x;
    this.py = y;
    this.moving = true;
    if (d === 'W') this.player.setFlipX(true);
    if (d === 'E') this.player.setFlipX(false);
    this.tweens.chain({
      targets: this.player,
      tweens: path.map((p) => ({ x: p.x, y: p.y, duration: STEP_MS })),
      onComplete: () => {
        this.moving = false;
        this.killEnemy(`${this.px},${this.py}`);
        if (this.isGoal(this.px, this.py)) this.win();
      },
    });
  }

  private win() {
    this.done = true;
    const best = Number(localStorage.getItem(BEST_KEY) ?? 0);
    if (this.level > best) localStorage.setItem(BEST_KEY, String(this.level));
    this.add.text(360, 1230, `Level ${this.level} cleared!`, { fontFamily: 'sans-serif', fontSize: '34px', color: '#ffd166' }).setOrigin(0.5);
    this.time.delayedCall(900, () => this.scene.restart({ level: this.level + 1, kills: this.kills }));
  }
}
