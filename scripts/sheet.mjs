// Pictures of a hero's show on the title screen, made without a window: node scripts/sheet.mjs <hero> <poses|sheet> <out.png> [from=0 to=2000 step=100 crop=x,y,w,h cols=5 size=0.5 star]
// Needs `npm run dev` running on port 5173 (or PORT=...). The page is shows.html, src/showsPage.ts.
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { readRows } from './rows.mjs';

const [hero, kind, out, ...rest] = process.argv.slice(2);
if (!hero || !kind || !out) throw new Error('node scripts/sheet.mjs <hero> <poses|sheet> <out.png> [options]');
readRows(hero);
const url = `http://localhost:${process.env.PORT ?? 5173}/shows.html?hero=${hero}&${[kind, ...rest].join('&')}`;
const opt = Object.fromEntries(rest.map((r) => r.split('=')));
const [, , w, h] = (opt.crop ?? '0,380,720,520').split(',').map(Number);
const size = Number(opt.size ?? 0.5);
const count = Math.ceil((Number(opt.to ?? 8000) - Number(opt.from ?? 0)) / Number(opt.step ?? 200)) + 1;
const cols = Number(opt.cols ?? 5);
const window = kind === 'poses' ? [1380, 1160] : [Math.ceil(cols * (w * size + 4)), Math.ceil(Math.ceil(count / cols) * (h * size + 4))];
const dir = mkdtempSync(join(tmpdir(), 'sheet-'));
const args = ['--headless=new', '--hide-scrollbars', '--mute-audio', '--no-first-run', `--user-data-dir=${dir}`, `--window-size=${window}`, '--virtual-time-budget=20000', `--screenshot=${resolve(out)}`, url];
execFile('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args, { timeout: 90000 }, (err, _o, stderr) => {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  if (err) console.error(stderr.slice(-800));
  else console.log(resolve(out), statSync(out).size, 'bytes');
});
