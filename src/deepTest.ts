// Claude's way into `deep` runs while Phase 10 is being built: `deep(28)` in the console of a dev build.
// main.ts only uses it there, so it isn't in the real game. Takes any floor from 25 on, the spells to hold, and a seed
// for one exact floor: deep(28, [], 1234567890). Add true for the new mazes (src/shapes.ts): deep(28, [], 0, true).
import Phaser from 'phaser';
import { DEEP_FIRST, DEEP_LAST, ZONE_FLOORS } from './battle';
import { DRAFT_SPELLS, draftRanks, loadRun, newDeepRun, Run, seatGuests } from './run';
import { dealRelics, floorScene, takeRelic } from './relics';
import { guestsIn } from './seed';
import { newMaze } from './shapes';
import { Known, MAX_RANK, Spell, SPELLS } from './spells';

function testRun(floor: number, keys: Spell[], seed: number): Run {
  const others = Phaser.Utils.Array.Shuffle(SPELLS.map((s) => s.key).filter((k) => !keys.includes(k)));
  const spells: Known[] = [...keys, ...others].slice(0, DRAFT_SPELLS).map((key) => ({ key, rank: 1 }));
  const run = newDeepRun(spells);
  for (let left = draftRanks(); left > 0; left--) {
    const open = spells.filter((s) => s.rank < MAX_RANK);
    if (!open.length) break;
    (Phaser.Utils.Array.GetRandom(open) as Known).rank++;
  }
  if (floor > DEEP_FIRST) takeRelic(run, dealRelics([])[0]); // on the first floor you pick it yourself
  run.level = Phaser.Math.Clamp(floor, DEEP_FIRST, DEEP_LAST);
  run.cleared = run.level - DEEP_FIRST;
  run.beaten = Math.floor(run.cleared / ZONE_FLOORS);
  if (seed) {
    run.mode = guestsIn(seed).mode;
    seatGuests(run, seed);
  }
  return run;
}

/** Starts a deep run on this floor, or carries on with the saved one if no floor is given. */
export function startDeepTest(game: Phaser.Game, floor?: number, keys: Spell[] = [], seed = 0, shaped = false) {
  newMaze.on = shaped;
  const run = (floor === undefined && loadRun(true)) || testRun(floor ?? DEEP_FIRST, keys, seed);
  for (const s of game.scene.getScenes(true)) game.scene.stop(s);
  game.scene.start(run.atBoss ? 'BattleScene' : floorScene(run), run);
  return run;
}
