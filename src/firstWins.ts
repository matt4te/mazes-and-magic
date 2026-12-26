// The first time you beat each boss, the run ends there as a victory, so there's a story to go home to and heroes come at a slower pace. No Phaser here.
// The words are Matt's, approved one by one; docs/LORE.md has them too. AftermathScene shows them.
import { BossKey, bossOn, lastFloor } from './battle';
import { record } from './bestiary';
import type { Run } from './run';
import { askedFirst, practising } from './store';

/** What it changed in the village. The Evil Wizard has an ending of his own, and alternate bosses don't count. */
const AFTER: Partial<Record<BossKey, string>> = {
  goblinKing: 'The goblins have no king tonight. In the village, someone dares to open a shutter.',
  spiderQueen: "They burned her webs off the old well. It's still frozen, but at least you can see the ice.",
  lurker: 'For the first time in years, nobody checks under the bed.',
  skeletonWarrior: 'The village buried him with honors, and a very heavy stone. Just in case.',
  forgeGolem: 'The forge has gone cold. The smith says the last of the iron glowed like a sunrise.',
  wraith: "The wailing has stopped. The whole village slept through the night. It's a long one.",
  mirrorWitch: 'Your reflection only does what you do again. You check twice. One door left.',
};
export const aftermath = (boss: BossKey) => AFTER[boss] ?? '';

/** The boss of this floor, if beating it now ends the run. Ask before endRun(), which counts it. A practice link needs &first. */
export function firstWinOn(run: Pick<Run, 'level' | 'deep' | 'foes'>): BossKey | null {
  const boss = bossOn(run.level);
  if (!boss || !AFTER[boss] || run.deep || run.foes?.[run.level] || run.level >= lastFloor(run.deep)) return null;
  return (practising ? askedFirst : !record().felled[boss]) ? boss : null;
}
