// Who drags you home after a death, and what's said of a night at home. No Phaser here.
// The words are Matt's, approved one by one; docs/LORE.md has them too. src/homecoming.ts plays the scenes.
import { Hero, heroes, heroInfo, newcomers } from './heroes';
import type { Carry } from './run';
import { askedHome, practising, store } from './store';

/** Whether this death is followed by the way home. A deep run has endings of its own, and practice is for trying again at once, unless the link has &home. */
export const goesHome = (run: Pick<Carry, 'deep'>) => !run.deep && (!practising || askedHome);

/** Someone else you can play. Never anyone who has yet to walk in on the title screen: it'd give them away. The two you start with are always there. */
export function dragger(hurt: Hero): Hero {
  const fresh: Hero[] = newcomers();
  const able = heroes().filter((h) => h !== hurt && !fresh.includes(h));
  return able[Math.floor(Math.random() * able.length)] ?? (hurt === 'wizard' ? 'broomRider' : 'wizard');
}

const TITLED: Hero[] = ['wizard', 'emberRogue']; // "the Ember Rogue", but "Sitka"
const called = (h: Hero, the: 'The' | 'the') => (TITLED.includes(h) ? `${the} ` : '') + heroInfo(h).name;

const DRAGGED: ((h: Hero) => string)[] = [
  (h) => `Your lantern goes out. But nobody gets left down there. ${called(h, 'The')} finds you, and drags you home by the boots.`,
  () => "The dungeon keeps your gold. It doesn't get to keep you.",
  (h) => `${called(h, 'The')} says you're heavier than you look.`,
  () => 'You wake up in your own bed, with soup on the table and a new scar.',
  (h) => `"Same time tomorrow?" asks ${called(h, 'the')}. If only there were one.`,
];
const STUDIED = [
  "You could go deeper. But you're tired, and your bag is full of things nobody has seen in years. So you go home, light the fire, and read.",
  'Soup first. Then the books. Then, finally, your own bed.',
  'You meant to read one page. That was four candles ago.',
];

// The first line the first time, then the others in turn. How often is kept on this device only, not in the backup code.
function inTurn<T>(key: string, all: T[]): T {
  const n = Number(store.get(key)) || 0;
  store.set(key, String(n + 1));
  return n === 0 ? all[0] : all[1 + ((n - 1) % (all.length - 1))];
}
/** Each call moves on to the next line. */
export const draggedLine = (by: Hero) => inTurn('mm.dragged', DRAGGED)(by);
export const studiedLine = () => inTurn('mm.studied', STUDIED);
