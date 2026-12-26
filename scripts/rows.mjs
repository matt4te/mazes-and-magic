// Checks that every drawing in a hero's show is square, and says which row isn't: node scripts/rows.mjs <hero>
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function readRows(hero) {
  const lines = readFileSync(new URL(`../src/shows/${hero}.ts`, import.meta.url), 'utf8').split('\n');
  const bad = [];
  let run = [];
  const end = () => {
    const size = run.length >= 4 ? run.length : 16; // a whole drawing is as wide as it's tall
    for (const { at, row } of run) if (row.length !== size) bad.push(`${hero}.ts:${at} is ${row.length} wide, not ${size}: ${row}`);
    run = [];
  };
  lines.forEach((line, i) => {
    const whole = line.match(/^\s*'([^' ]+)',$/);
    if (whole) return run.push({ at: i + 1, row: whole[1] });
    end();
    for (const [, row] of line.matchAll(/\b\d+: '([^' ]+)'/g)) if (row.length !== 16) bad.push(`${hero}.ts:${i + 1} is ${row.length} wide, not 16: ${row}`);
  });
  if (bad.length) throw new Error(`\n${bad.join('\n')}`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) readRows(process.argv[2]);
