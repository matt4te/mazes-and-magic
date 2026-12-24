// Makes sure every package in the lockfile can be found, and installs them if not. Runs by itself before dev, build,
// typecheck and sim. A session's worktree sits inside the main folder, so it normally uses that folder's packages and
// installs nothing; it only gets its own when it needs something the main folder hasn't got.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));

/** The version of a package that Node would find from this folder, looking upwards. */
function found(folder, path) {
  for (let at = folder; ; at = dirname(at)) {
    const file = join(at, path, 'package.json');
    if (existsSync(file)) return read(file).version;
    if (dirname(at) === at) return null;
  }
}

/** What the lockfile asks for that isn't there, or is there in another version. */
function missing(folder) {
  const { packages } = read(join(folder, 'package-lock.json'));
  return Object.entries(packages)
    .filter(([path, p]) => path && !p.optional && !p.peer && found(folder, path) !== p.version)
    .map(([path]) => path.replace(/^node_modules\//, ''));
}

export function ensureDeps(folder) {
  const gone = missing(folder);
  if (!gone.length) return;
  console.log(`Installing packages (needed: ${gone.slice(0, 5).join(', ')}${gone.length > 5 ? '...' : ''})`);
  execFileSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: folder, stdio: 'inherit' });
  // The project is in an iCloud folder: this keeps iCloud from uploading the packages.
  if (process.platform === 'darwin') execFileSync('xattr', ['-w', 'com.apple.fileprovider.ignore#P', '1', join(folder, 'node_modules')]);
}

const here = fileURLToPath(import.meta.url);
if (process.argv[1] && realpathSync(process.argv[1]) === here) ensureDeps(dirname(dirname(here)));
