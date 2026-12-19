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
const VISION = 3; // walking steps you can see
const TORCH_BONUS = 2; // extra vision while a torch burns
const TORCH_SWIPES = 8; // swipes a torch lasts
const BG = 0x14101f;
const FOG_EDGE = 0.35; // alpha on cells at the very edge of vision
const FOG_EXPLORED = 0.72; // alpha on cells seen before but out of sight now
const DEPTH_FOG = 5;
const DEPTH_PLAYER = 6;
const DEPTH_MENU = 100;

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
  private paused = false;
  private killsAtStart = 0;
  private explored: boolean[][] = [];
  private fog!: Phaser.GameObjects.Graphics;
  private star!: Phaser.GameObjects.Star;
  private pauseMenu!: Phaser.GameObjects.Container;
  private torches = new Map<string, Phaser.GameObjects.Image>();
  private torchLeft = 0;
  private torchText!: Phaser.GameObjects.Text;
  private glow!: Phaser.GameObjects.Arc;

  constructor() {
    super('MazeScene');
  }

  init(data: { level?: number; kills?: number }) {
    this.level = data.level ?? 1;
    this.kills = data.kills ?? 0;
    this.killsAtStart = this.kills;
    this.paused = false;
    this.enemies = new Map();
    this.torches = new Map();
    this.torchLeft = 0;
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
    // Whole pixels so the fog rectangles line up without seams.
    this.ox = Math.floor((720 - this.cols * this.cell) / 2);
    this.oy = Math.floor(TOP + (1280 - TOP - BOTTOM - this.rows * this.cell) / 2);
    this.explored = Array.from({ length: this.rows }, () => Array(this.cols).fill(false));
    // A restart can carry over a paused clock; make sure this level runs.
    this.time.paused = false;
    this.tweens.resumeAll();

    this.add.text(360, 80, 'Mazes and Magic', { fontFamily: 'Georgia, serif', fontSize: '48px', color: '#e9d8ff' }).setOrigin(0.5);
    this.add.text(200, 145, `Level ${this.level}`, { fontFamily: 'sans-serif', fontSize: '32px', color: '#ffd166' }).setOrigin(0.5);
    this.killText = this.add.text(520, 145, '', { fontFamily: 'sans-serif', fontSize: '32px', color: '#ff8a80' }).setOrigin(0.5);
    this.updateKills();
    this.torchText = this.add.text(360, 188, '', { fontFamily: 'sans-serif', fontSize: '26px', color: '#ffb347' }).setOrigin(0.5);

    this.drawMaze();
    const goal = this.cellCenter(this.cols - 1, this.rows - 1);
    this.star = this.add.star(goal.x, goal.y, 5, this.cell * 0.14, this.cell * 0.34, 0xffd166);
    this.spawnEnemies();
    this.spawnTorches();
    const start = this.cellCenter(0, 0);
    // Warm light around the explorer while a torch burns.
    this.glow = this.add.circle(start.x, start.y, this.cell * 1.3, 0xffb347, 0.1).setDepth(DEPTH_FOG - 1).setVisible(false);
    this.player = this.add.image(start.x, start.y, 'explorer').setScale(this.spriteScale()).setDepth(DEPTH_PLAYER);
    this.fog = this.add.graphics().setDepth(DEPTH_FOG);
    this.updateFog(0, 0);
    this.buildPauseUi();

    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.paused) return;
      const dx = p.upX - p.downX;
      const dy = p.upY - p.downY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
      this.slide(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N');
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const map: Record<string, Dir> = { ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E' };
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (this.paused) this.resume();
        else this.pause();
        return;
      }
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

  update() {
    this.glow.setPosition(this.player.x, this.player.y);
  }

  private vision() {
    return VISION + (this.torchLeft > 0 ? TORCH_BONUS : 0);
  }

  // 1 torch on levels 1-2, 2 on 3-5, 3 from level 6. Never within 5 steps of the start, on the goal or on an enemy.
  private spawnTorches() {
    const count = Math.min(1 + Math.floor(this.level / 3), 3);
    const fromStart = this.walkDistances(0, 0, Infinity);
    const cells: [number, number][] = [];
    for (const [key, d] of fromStart) {
      const [x, y] = key.split(',').map(Number);
      if (d < 5 || this.isGoal(x, y) || this.enemies.has(key)) continue;
      cells.push([x, y]);
    }
    Phaser.Utils.Array.Shuffle(cells);
    const s = this.spriteScale();
    for (const [x, y] of cells.slice(0, count)) {
      const c = this.cellCenter(x, y);
      const t = this.add.image(c.x, c.y, 'torch').setScale(s);
      this.tweens.add({ targets: t, scaleX: s * 1.08, scaleY: s * 0.94, duration: 180, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Math.random() * 180 });
      this.torches.set(`${x},${y}`, t);
    }
  }

  // Grabbing a torch (even mid-slide) relights it to full.
  private takeTorch(key: string) {
    const t = this.torches.get(key);
    if (!t) return false;
    this.torches.delete(key);
    this.tweens.killTweensOf(t);
    this.tweens.add({ targets: t, y: t.y - this.cell * 0.5, alpha: 0, duration: 260, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
    this.torchLeft = TORCH_SWIPES;
    this.updateTorchHud();
    return true;
  }

  private updateTorchHud() {
    const lit = this.torchLeft > 0;
    this.glow.setVisible(lit);
    this.torchText.setText(lit ? `Torch: ${this.torchLeft} swipe${this.torchLeft === 1 ? '' : 's'}` : '');
    this.torchText.setColor(this.torchLeft <= 2 ? '#ff6b35' : '#ffb347');
  }

  // Walking distance (through openings, never through walls) from (sx, sy), up to `max` steps.
  private walkDistances(sx: number, sy: number, max: number) {
    const dist = new Map<string, number>([[`${sx},${sy}`, 0]]);
    const queue: [number, number][] = [[sx, sy]];
    while (queue.length) {
      const [x, y] = queue.shift()!;
      const d = dist.get(`${x},${y}`)!;
      if (d === max) continue;
      for (const dir of this.open[y][x]) {
        const nx = x + DELTA[dir][0];
        const ny = y + DELTA[dir][1];
        const key = `${nx},${ny}`;
        if (dist.has(key)) continue;
        dist.set(key, d + 1);
        queue.push([nx, ny]);
      }
    }
    return dist;
  }

  // Redraw the fog around (cx, cy): clear nearby, dim the edge, dark grey over remembered cells, black elsewhere.
  // Enemies and the star only show while in sight.
  private updateFog(cx: number, cy: number) {
    const vision = this.vision();
    const dist = this.walkDistances(cx, cy, vision);
    const c = this.cell;
    const g = this.fog.clear();
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const d = dist.get(`${x},${y}`);
        if (d !== undefined) this.explored[y][x] = true;
        const alpha = d === undefined ? (this.explored[y][x] ? FOG_EXPLORED : 1) : d === vision ? FOG_EDGE : 0;
        if (alpha === 0) continue;
        // Unknown cells bleed 1px so no seams show; on the maze border, pad over the outer wall too.
        const pad = alpha === 1 ? 1 : 0;
        const edge = Math.ceil(c / 24) + 1;
        const l = this.ox + x * c - (x === 0 ? edge : pad);
        const t = this.oy + y * c - (y === 0 ? edge : pad);
        const r = this.ox + (x + 1) * c + (x === this.cols - 1 ? edge : pad);
        const b = this.oy + (y + 1) * c + (y === this.rows - 1 ? edge : pad);
        g.fillStyle(BG, alpha).fillRect(l, t, r - l, b - t);
      }
    }
    for (const [key, e] of this.enemies) e.setVisible(dist.has(key));
    for (const [key, t] of this.torches) t.setVisible(dist.has(key));
    this.star.setVisible(dist.has(`${this.cols - 1},${this.rows - 1}`));
  }

  private makeButton(x: number, y: number, w: number, h: number, label: string, size: number, onTap: () => void) {
    const bg = this.add.rectangle(0, 0, w, h, 0x2a2140).setStrokeStyle(3, 0xb388ff);
    const text = this.add.text(0, 0, label, { fontFamily: 'sans-serif', fontSize: `${size}px`, color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerdown', () => bg.setFillStyle(0x45366b));
    bg.on('pointerout', () => bg.setFillStyle(0x2a2140));
    // Fire on release, so the lifting finger doesn't land on the next scene.
    bg.on('pointerup', () => {
      bg.setFillStyle(0x2a2140);
      onTap();
    });
    return this.add.container(x, y, [bg, text]);
  }

  private buildPauseUi() {
    this.makeButton(60, 80, 76, 76, 'II', 34, () => this.pause());

    const shade = this.add.rectangle(360, 640, 720, 1280, 0x000000, 0.75).setInteractive(); // swallows taps
    const title = this.add.text(360, 440, 'Paused', { fontFamily: 'Georgia, serif', fontSize: '72px', color: '#e9d8ff' }).setOrigin(0.5);
    const resume = this.makeButton(360, 600, 420, 100, 'Resume', 38, () => this.resume());
    const restart = this.makeButton(360, 730, 420, 100, 'Restart level', 38, () => this.scene.restart({ level: this.level, kills: this.killsAtStart }));
    const quit = this.makeButton(360, 860, 420, 100, 'Quit to title', 38, () => this.scene.start('TitleScene'));
    this.pauseMenu = this.add.container(0, 0, [shade, title, resume, restart, quit]).setDepth(DEPTH_MENU).setVisible(false);
  }

  private pause() {
    if (this.paused) return;
    this.paused = true;
    this.tweens.pauseAll();
    this.time.paused = true;
    this.pauseMenu.setVisible(true);
  }

  private resume() {
    if (!this.paused) return;
    this.paused = false;
    this.tweens.resumeAll();
    this.time.paused = false;
    this.pauseMenu.setVisible(false);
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
    if (this.paused || this.moving || this.done || !this.open[this.py][this.px].has(d)) return;
    let x = this.px;
    let y = this.py;
    const path: { x: number; y: number; cx: number; cy: number }[] = [];
    while (this.open[y][x].has(d)) {
      x += DELTA[d][0];
      y += DELTA[d][1];
      path.push({ ...this.cellCenter(x, y), cx: x, cy: y });
      if (this.isGoal(x, y) || this.enemies.has(`${x},${y}`)) break;
      const exits = this.open[y][x];
      const sideExit = [...exits].some((e) => e !== d && e !== OPPOSITE[d]);
      if (sideExit) break;
    }
    this.px = x;
    this.py = y;
    this.moving = true;
    let grabbed = false;
    if (d === 'W') this.player.setFlipX(true);
    if (d === 'E') this.player.setFlipX(false);
    this.tweens.chain({
      targets: this.player,
      // Vision follows you cell by cell as you glide.
      tweens: path.map((p) => ({
        x: p.x,
        y: p.y,
        duration: STEP_MS,
        onComplete: () => {
          if (this.takeTorch(`${p.cx},${p.cy}`)) grabbed = true;
          this.updateFog(p.cx, p.cy);
        },
      })),
      onComplete: () => {
        this.moving = false;
        // Each swipe burns the torch down; the swipe that grabbed one is free.
        if (!grabbed && this.torchLeft > 0) {
          this.torchLeft--;
          this.updateTorchHud();
          this.updateFog(this.px, this.py);
        }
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
