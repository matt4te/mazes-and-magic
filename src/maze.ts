import Phaser from 'phaser';

export type Dir = 'N' | 'S' | 'E' | 'W';
export const DELTA: Record<Dir, [number, number]> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
export const OPPOSITE: Record<Dir, Dir> = { N: 'S', S: 'N', E: 'W', W: 'E' };

/** A perfect maze (one path between any two cells): open[y][x] holds the directions with no wall. */
export function generateMaze(cols: number, rows: number): Set<Dir>[][] {
  const open = Array.from({ length: rows }, () => Array.from({ length: cols }, () => new Set<Dir>()));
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
    open[y][x].add(d);
    open[ny][nx].add(OPPOSITE[d]);
    seen.add(`${nx},${ny}`);
    stack.push([nx, ny]);
  }
  return open;
}
