import Phaser from 'phaser';

// Placeholder scene: a random maze you navigate by swiping.
// Proves rendering, touch input and the deploy pipeline work on a phone.

const COLS = 9;
const ROWS = 13;
const CELL = 72;
const WALL = 6;

type Dir = 'N' | 'S' | 'E' | 'W';
const DELTA: Record<Dir, [number, number]> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const OPPOSITE: Record<Dir, Dir> = { N: 'S', S: 'N', E: 'W', W: 'E' };

export class MazeScene extends Phaser.Scene {
  private open: Set<Dir>[][] = [];
  private px = 0;
  private py = 0;
  private player!: Phaser.GameObjects.Arc;
  private ox = 0;
  private oy = 0;

  constructor() {
    super('MazeScene');
  }

  create() {
    this.generate();
    this.ox = (720 - COLS * CELL) / 2;
    this.oy = 200;

    this.add.text(360, 90, 'Mazes and Magic', { fontFamily: 'Georgia, serif', fontSize: '56px', color: '#e9d8ff' }).setOrigin(0.5);
    this.add.text(360, 150, 'swipe to move', { fontFamily: 'sans-serif', fontSize: '26px', color: '#8f7cb3' }).setOrigin(0.5);

    this.drawMaze();
    const goal = this.cellCenter(COLS - 1, ROWS - 1);
    this.add.star(goal.x, goal.y, 5, 10, 24, 0xffd166);
    const start = this.cellCenter(0, 0);
    this.player = this.add.circle(start.x, start.y, 20, 0x7bdff2);

    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const dx = p.upX - p.downX;
      const dy = p.upY - p.downY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
      this.move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N');
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const map: Record<string, Dir> = { ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E' };
      if (map[e.key]) this.move(map[e.key]);
    });
  }

  private generate() {
    this.open = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => new Set<Dir>()));
    const seen = new Set<string>(['0,0']);
    const stack: [number, number][] = [[0, 0]];
    while (stack.length) {
      const [x, y] = stack[stack.length - 1];
      const options = (Object.keys(DELTA) as Dir[]).filter((d) => {
        const nx = x + DELTA[d][0];
        const ny = y + DELTA[d][1];
        return nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && !seen.has(`${nx},${ny}`);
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
    g.lineStyle(WALL, 0xb388ff, 1);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const left = this.ox + x * CELL;
        const top = this.oy + y * CELL;
        const o = this.open[y][x];
        if (!o.has('N')) g.lineBetween(left, top, left + CELL, top);
        if (!o.has('W')) g.lineBetween(left, top, left, top + CELL);
        if (x === COLS - 1 && !o.has('E')) g.lineBetween(left + CELL, top, left + CELL, top + CELL);
        if (y === ROWS - 1 && !o.has('S')) g.lineBetween(left, top + CELL, left + CELL, top + CELL);
      }
    }
  }

  private cellCenter(x: number, y: number) {
    return { x: this.ox + x * CELL + CELL / 2, y: this.oy + y * CELL + CELL / 2 };
  }

  private move(d: Dir) {
    if (!this.open[this.py][this.px].has(d) || this.tweens.isTweening(this.player)) return;
    this.px += DELTA[d][0];
    this.py += DELTA[d][1];
    const c = this.cellCenter(this.px, this.py);
    this.tweens.add({
      targets: this.player,
      x: c.x,
      y: c.y,
      duration: 90,
      onComplete: () => {
        if (this.px === COLS - 1 && this.py === ROWS - 1) this.win();
      },
    });
  }

  private win() {
    this.add.text(360, 1180, 'You escaped! Tap to play again', { fontFamily: 'sans-serif', fontSize: '32px', color: '#ffd166' }).setOrigin(0.5);
    this.input.once('pointerup', () => this.scene.restart());
  }
}
