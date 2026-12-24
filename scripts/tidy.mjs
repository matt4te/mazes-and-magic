// npm run tidy: lists every session's copy of the project (worktree): what it holds and whether anything in it isn't on main.
// npm run tidy -- --clear deletes the packages and builds (node_modules, dist) of the copies nobody is using.
// Both come back by themselves (scripts/deps.mjs), so no work is lost and every session can still be opened.
// It never removes a copy, a branch or a session.
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

const ask = (cmd, ...args) => {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch (e) {
    return (e.stdout ?? '').toString().trim(); // lsof and du complain about what they can't read, and still answer
  }
};
const clear = process.argv.includes('--clear');
const main = dirname(ask('git', 'rev-parse', '--path-format=absolute', '--git-common-dir'));
const here = ask('git', 'rev-parse', '--show-toplevel');
ask('git', 'fetch', '-q', 'origin', 'main');

// The folders that running programs work in: an open session or a dev server keeps its copy's packages.
const busy = ask('lsof', '-a', '-d', 'cwd', '-Fn').split('\n').filter((l) => l.startsWith('n')).map((l) => l.slice(1));
if (!busy.length) throw new Error("Can't tell which copies are in use, so nothing was done.");
const inUse = (folder) => folder === here || busy.some((b) => b === folder || b.startsWith(`${folder}/`));

const sizeMb = (path) => (existsSync(path) ? Number(ask('du', '-sk', path).split('\t')[0]) / 1024 : 0);
const copies = ask('git', 'worktree', 'list', '--porcelain')
  .split('\n')
  .filter((l) => l.startsWith('worktree '))
  .map((l) => l.slice(9))
  .filter((folder) => folder.startsWith(`${main}/.claude/worktrees/`) && existsSync(folder));

let freed = 0;
let kept = 0;
const warn = [];
for (const folder of copies) {
  const extra = ['node_modules', 'dist'].map((d) => join(folder, d));
  const mb = extra.reduce((sum, d) => sum + sizeMb(d), 0);
  const used = inUse(folder);
  const changes = ask('git', '-C', folder, 'status', '--porcelain').split('\n').filter(Boolean).length;
  const ahead = ask('git', '-C', folder, 'cherry', 'origin/main', 'HEAD').split('\n').filter((l) => l.startsWith('+')).length;
  if (changes || ahead) warn.push(`${basename(folder)}: ${changes} uncommitted files, ${ahead} commits that aren't on main`);
  if (used) kept += mb;
  else {
    freed += mb;
    if (clear) for (const d of extra) rmSync(d, { recursive: true, force: true });
  }
  const what = used ? 'in use, left alone' : !mb ? 'nothing to clear' : clear ? 'cleared' : 'can be cleared';
  console.log(`${basename(folder).padEnd(32)} ${ask('git', '-C', folder, 'log', '-1', '--format=%cs').padEnd(12)} ${`${Math.round(mb)} MB`.padStart(7)}  ${what}`);
}
console.log(`\n${copies.length} copies. ${clear ? 'Freed' : 'Can free'} ${(freed / 1024).toFixed(1)} GB; ${(kept / 1024).toFixed(1)} GB is in use.`);
console.log(warn.length ? `Not on main yet:\n  ${warn.join('\n  ')}` : 'Everything in them is on main.');
