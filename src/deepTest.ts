// Claude's way into `deep` runs while Phase 10 is being built: `deep(28)` in the console of a dev build.
// main.ts only uses it there, so it isn't in the real game. Takes any floor from 25 on, and the spells to hold.
import Phaser from 'phaser';
import { DEEP_FIRST, DEEP_LAST, ZONE_FLOORS } from './battle';
import { DRAFT_SPELLS, draftRanks, loadRun, newDeepRun, Run } from './run';
import { Known, MAX_RANK, Spell, SPELLS } from './spells';

function testRun(floor: number, keys: Spell[]): Run {
  const others = Phaser.Utils.Array.Shuffle(SPELLS.map((s) => s.key).filter((k) => !keys.includes(k)));
  const spells: Known[] = [...keys, ...others].slice(0, DRAFT_SPELLS).map((key) => ({ key, rank: 1 }));
  const run = newDeepRun(spells);
  for (let left = draftRanks(); left > 0; left--) {
    const open = spells.filter((s) => s.rank < MAX_RANK);
    if (!open.length) break;
    (Phaser.Utils.Array.GetRandom(open) as Known).rank++;
  }
  run.level = Phaser.Math.Clamp(floor, DEEP_FIRST, DEEP_LAST);
  run.cleared = run.level - DEEP_FIRST;
  run.beaten = Math.floor(run.cleared / ZONE_FLOORS);
  return run;
}

/** Starts a deep run on this floor, or carries on with the saved one if no floor is given. */
export function startDeepTest(game: Phaser.Game, floor?: number, keys: Spell[] = []) {
  const run = (floor === undefined && loadRun(true)) || testRun(floor ?? DEEP_FIRST, keys);
  for (const s of game.scene.getScenes(true)) game.scene.stop(s);
  game.scene.start(run.atBoss ? 'BattleScene' : 'MazeScene', run);
  return run;
}
