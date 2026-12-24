// npm run ship: puts this branch's commits on main and waits for the deploy. Only run it once Matt has approved.
// It takes in anything new on main first, builds, pushes, watches the deploy, then brings the main folder up to date,
// since that's where new sessions find their packages.
import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path';
import { ensureDeps } from './deps.mjs';

const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: 'inherit' });
const ask = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim();
const works = (cmd, ...args) => {
  try {
    execFileSync(cmd, args, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};
const stop = (why) => {
  console.error(`\nNot shipped: ${why}`);
  process.exit(1);
};

if (ask('git', 'status', '--porcelain')) stop('there are uncommitted changes.');
run('git', 'fetch', '-q', 'origin', 'main');
if (!works('git', 'merge-base', '--is-ancestor', 'origin/main', 'HEAD')) {
  console.log('main has newer commits: putting yours on top of them.');
  if (!works('git', 'rebase', 'origin/main')) {
    works('git', 'rebase', '--abort');
    stop('your commits clash with newer ones on main. Rebase by hand, test, and run this again.');
  }
}
const commits = ask('git', 'log', '--oneline', 'origin/main..HEAD');
if (!commits) stop('there is nothing new to ship.');
if (!works('npm', 'run', 'build')) stop('the build fails. Run npm run build to see why.');
console.log(`Build passes. Pushing:\n${commits}`);
run('git', 'push', '-q', 'origin', 'HEAD:main');

const sha = ask('git', 'rev-parse', 'HEAD');
let deploy = '';
for (let i = 0; i < 20 && !deploy; i++) {
  await new Promise((r) => setTimeout(r, 3000));
  deploy = ask('gh', 'run', 'list', '--workflow', 'deploy.yml', '--commit', sha, '--json', 'databaseId', '--jq', '.[0].databaseId // ""');
}
const live = !!deploy && works('gh', 'run', 'watch', deploy, '--exit-status');

const main = dirname(ask('git', 'rev-parse', '--path-format=absolute', '--git-common-dir'));
const inMain = (...args) => ['-C', main, ...args];
if (ask('git', ...inMain('branch', '--show-current')) === 'main' && !ask('git', ...inMain('status', '--porcelain')) && works('git', ...inMain('merge', '--ff-only', 'origin/main'))) ensureDeps(main);
else console.log(`The main folder wasn't updated (it has changes, or isn't on main): ${main}`);

if (!live) {
  console.error(`\nPushed, but the deploy ${deploy ? `failed: gh run view ${deploy} --log-failed` : "didn't start. Check gh run list"}`);
  process.exit(1);
}
console.log('\nLive: https://matt4te.github.io/mazes-and-magic/');
