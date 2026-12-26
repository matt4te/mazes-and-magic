// Everything you can meet: the card that stops the game the first time (src/meetCard.ts draws it), and the lasting record of
// what you've met and beaten. No Phaser here. A new monster, trap, terrain or person needs one row in MEETINGS.
import { BossKey, CRACK_HIT } from './battle';
import { loggedRuns } from './history';
import { askedCards, practising, store } from './store';
import type { Kind, Tally } from './tally';

type Trap = 'spikes' | 'arrows' | 'smoke' | 'vents' | 'mirrors' | 'falseDoor' | 'shiftRune' | 'brimstone';
type Ground = 'violetTorch' | 'ice' | 'belt' | 'fadeWall' | 'gate'; // src/terrain.ts
type Person = 'trader' | 'outcast' | 'smith' | 'tinker' | 'twins' | 'hawker';
export type MeetKey = Kind | BossKey | Trap | Ground | Person | 'champion' | 'vault' | 'arena' | 'chest';

/** Lines approved by Matt word for word. `line` is missing for what's kept secret: those cards show only a name. */
type Meeting = {
  key: MeetKey;
  name: string;
  sprite: string; // 'glass': the hero's own reflection
  text: string;
  line?: string;
  deep?: boolean; // only in Phase 10: hidden, and forgotten with your wins
  own?: boolean; // it stops the game with a page of its own, so it gets no card
};

const FOE = '#e9d8ff';
const TRAP = '#ffb3a8';
const BOSS = '#ff8a80';
const DEEP = '#ff9a7a';

export const MEETINGS: Meeting[] = [
  // Monsters
  { key: 'looter', name: 'Looter', sprite: 'looter', text: FOE, line: 'Glide into it to take it out, before it walks into you.' },
  { key: 'goblin', name: 'Goblin', sprite: 'goblin', text: FOE, line: 'Charges when it sees you in a straight line. Touching it costs a heart.' },
  { key: 'skeleton', name: 'Skeleton', sprite: 'skeleton', text: FOE, line: 'Hunts you down. Glide into it to knock it down, but it will rise again.' },
  { key: 'spider', name: 'Spider', sprite: 'spider', text: FOE, line: 'Its webs stop your glide and bring it running. Glide into it first.' },
  { key: 'rat', name: 'Rat', sprite: 'rat', text: FOE, line: 'Hit it from behind or the side. Head-on, it takes 1 of your gold.' },
  { key: 'ogre', name: 'Ogre', sprite: 'ogre', text: FOE, line: 'Its slam hits hard. Dodge the red floor, then strike while it\'s stunned.' },
  { key: 'ghost', name: 'Ghost', sprite: 'ghost', text: FOE, line: 'Drifts through walls. Its touch freezes you and steals a spell charge.' },
  { key: 'rogue', name: 'Rogue', sprite: 'rogue', text: FOE, line: 'Throws daggers down corridors. Step out of line, and strike between throws.' },
  { key: 'necromancer', name: 'Necromancer', sprite: 'necromancer', text: FOE, line: 'Runs from you and raises the dead. Corner it in a dead end.' },
  { key: 'double', name: 'Your double', sprite: 'glass', text: '#c9d2ff', line: 'Glides when you do, with left and right swapped. Don\'t meet it head-on.' },
  { key: 'mage', name: 'Wizard', sprite: 'mageCast', text: '#ff9a5c', line: 'Appears, throws a fireball and vanishes. Step out of line, or glide into it.' },
  { key: 'champion', name: 'Champion', sprite: 'goblin', text: '#ffb066', line: 'A bigger monster with a trick of its own. Beat it for a prize.' },
  { key: 'ratKing', name: 'Rat king', sprite: 'ratKing', text: '#e3b7a0', line: 'Hit him three times. He hoards the gold his rats take from you.' },
  { key: 'treasure', name: 'Treasure goblin', sprite: 'treasure', text: '#ffd166', line: 'He never hurts you, but he runs. Catch him for a prize.' },
  { key: 'moth', name: 'Lamp moth', sprite: 'moth', text: DEEP, deep: true },
  { key: 'gargoyle', name: 'Gargoyle', sprite: 'gargoyle', text: DEEP, deep: true },
  { key: 'hellhound', name: 'Hellhound', sprite: 'hellhound', text: DEEP, deep: true },
  // Traps and places
  { key: 'spikes', name: 'Floor spikes', sprite: 'spikesUp', text: '#cfd6dd', line: 'They shoot up behind you and block the way back for a while.' },
  { key: 'arrows', name: 'Wall arrows', sprite: 'arrow', text: TRAP, line: 'The slit glows red, then shoots when you step in line with it.' },
  { key: 'smoke', name: 'Smoke bomb', sprite: 'smokeBomb', text: '#c9c3d6', line: 'The smoke stays all floor. Only a torch sees through it.' },
  { key: 'vents', name: 'Flame vent', sprite: 'ventFire', text: '#ff9a5c', line: 'It glows, then spits fire. Cross right after the fire dies down.' },
  { key: 'mirrors', name: 'Linked mirrors', sprite: 'mirror', text: '#c9d2ff', line: 'Glide into one and you step out of the other.' },
  { key: 'violetTorch', name: 'Violet torch', sprite: 'violetTorch', text: '#d9a6ff', line: 'It never burns out. Watch its light to see what\'s waiting there.' },
  { key: 'ice', name: 'Ice', sprite: 'iceFloor', text: '#a9ecf7', line: 'You slide past openings. Swipe before one to turn into it.' },
  { key: 'belt', name: 'Conveyor belt', sprite: 'beltFloor', text: '#ffc46b', line: 'Stop on one and it carries you along. Swipe to get off.' },
  { key: 'fadeWall', name: 'Fading wall', sprite: 'fadeWall', text: '#d5c8ff', line: 'It fades away, then comes back. It shimmers just before it changes.' },
  { key: 'gate', name: 'One-way gate', sprite: 'gate', text: '#8ff0c8', line: 'It only opens the way its arrow points. Monsters can\'t come back through either.' },
  { key: 'vault', name: 'Locked vault', sprite: 'vaultShut', text: '#ffd166', line: 'A glowing monster on this floor has the key.' }, // a fake one shows this too, and gives nothing away
  { key: 'chest', name: 'Cursed chest', sprite: 'chestShut', text: '#c4a8ff', line: 'A prize and a curse. You see both before you choose.' },
  { key: 'arena', name: 'The colosseum', sprite: 'bones', text: '#ff8a80', own: true },
  { key: 'falseDoor', name: 'False door', sprite: 'falseDoorBite', text: DEEP, deep: true },
  { key: 'shiftRune', name: 'Shifting rune', sprite: 'shiftRune', text: DEEP, deep: true },
  { key: 'brimstone', name: 'Brimstone', sprite: 'brimstone', text: DEEP, deep: true },
  // People. The lost heroes have none: even their names are theirs to tell.
  { key: 'trader', name: 'Trader', sprite: 'trader', text: '#ffd166', line: 'Glide into him to buy things with your gold.' },
  { key: 'outcast', name: 'The Outcast', sprite: 'outcast', text: '#d9a6ff', line: 'Glide into him to bet a heart on a game. Win, and he pays in shards.' },
  { key: 'smith', name: 'The Runesmith', sprite: 'smith', text: '#ffb066', line: 'Glide into him to buy a rune for one of your spells.' },
  { key: 'tinker', name: 'The Tinker', sprite: 'tinker', text: '#ffc27a', line: 'She welds two spells into one, if they make a pair.' },
  { key: 'twins', name: 'The Twins', sprite: 'twins', text: '#8ff0e0', line: 'Bring them both spells of a pair at rank 5, and they fuse them into one.' },
  { key: 'hawker', name: 'Goblin stall', sprite: 'hawker', text: '#a5f58c', line: 'Half-price goods, and one special at each stall. Every special has a catch.' },
  // Bosses
  { key: 'goblinKing', name: 'Goblin King', sprite: 'goblinKing', text: BOSS, line: 'When he winds up, save a spell for the big blow that follows.' },
  { key: 'spiderQueen', name: 'Spider Queen', sprite: 'spiderQueen', text: BOSS, line: 'Her bites leave venom that hurts every turn. Block the whole bite to stop it.' },
  { key: 'lurker', name: 'Lurker', sprite: 'lurker', text: BOSS, line: 'He hides his next move. Reveal shows it.' },
  { key: 'skeletonWarrior', name: 'Skeleton Warrior', sprite: 'skeletonWarrior', text: BOSS, line: 'He gets up once after you beat him, unless Banish lands the last blow.' },
  { key: 'forgeGolem', name: 'Forge Golem', sprite: 'forgeGolem', text: BOSS, line: `Small hits do half damage. One hit of ${CRACK_HIT} or more cracks his armor.` },
  { key: 'wraith', name: 'Wraith', sprite: 'wraith', text: BOSS, line: 'It fades to halve your hits, and its wail locks one of your spells.' },
  { key: 'mirrorWitch', name: 'Mirror Witch', sprite: 'mirrorWitch', text: BOSS, line: 'She copies what you do and turns it on you. Your buttons show how.' },
  { key: 'wizard', name: 'Evil Wizard', sprite: 'evilWizard', text: BOSS, line: 'He takes the shapes of the bosses before him. Hit a shape hard to shatter it.' },
  { key: 'candleMonk', name: 'Candle Monk', sprite: 'candleMonk', text: BOSS, line: 'Four lit candles bring a huge blow. Every hit you land snuffs one.' },
  { key: 'frostQueen', name: 'Frost Queen', sprite: 'frostQueen', text: BOSS, line: 'Use the same thing again too soon and she freezes it. Mix your moves.' },
  { key: 'magmaWyrm', name: 'Magma Wyrm', sprite: 'magmaWyrm', text: BOSS, line: 'Only burning reaches him under the lava. He comes up weak, so strike then.' },
  { key: 'timekeeper', name: 'The Timekeeper', sprite: 'timekeeper', text: DEEP, deep: true },
  { key: 'sleeper', name: 'The Sleeper', sprite: 'sleeper', text: DEEP, deep: true },
  { key: 'satan', name: 'Satan', sprite: 'satan', text: DEEP, deep: true },
];
const ROWS = new Map(MEETINGS.map((m) => [m.key, m]));
export const meetingInfo = (key: MeetKey) => ROWS.get(key)!;

// ---- The record ----

const KNOWN_KEY = 'mm.known';
/** `felled`: monsters killed and bosses beaten, in every run that has ended. The run you're in keeps its own count, in its log. */
export type Known = { met: MeetKey[]; felled: Partial<Record<MeetKey, number>> };

const none = (): Known => ({ met: [], felled: {} });

/** What's readable of it, so an old or damaged one can't break anything. `secrets`: whether Phase 10 may be in it. */
export function cleanKnown(raw: unknown, secrets: boolean): Known {
  const { met, felled } = (raw && typeof raw === 'object' ? raw : {}) as { met?: unknown; felled?: Record<string, unknown> };
  const rows = MEETINGS.filter((m) => secrets || !m.deep);
  const counts = rows.map(({ key }) => [key, Math.max(0, Math.floor(Number(felled?.[key])) || 0)] as const);
  return { met: rows.map((m) => m.key).filter((key) => Array.isArray(met) && met.includes(key)), felled: Object.fromEntries(counts.filter(([, n]) => n > 0)) };
}

function count(known: Known, { kills, fights }: Tally) {
  const add = (key: MeetKey, n: number) => (known.felled[key] = (known.felled[key] ?? 0) + n);
  for (const [kind, n] of Object.entries(kills ?? {})) add(kind as Kind, n);
  for (const f of fights ?? []) if (f.won) add(f.boss, 1);
}

let known: Known | undefined; // read once: the maze asks every frame

/** The first time, it counts what's in the run log. */
export function record(): Known {
  if (known) return known;
  const saved = askedCards ? '{}' : store.get(KNOWN_KEY); // &cards: nothing is known yet
  try {
    if (saved) known = cleanKnown(JSON.parse(saved), true);
  } catch {
    // Unreadable: start over from the log.
  }
  if (!known) {
    known = none();
    for (const e of loggedRuns()) count(known, e.log);
    write(known);
  }
  return known;
}

/** Never throws, since runs end through here: a full phone may cost you a count, but not your shards. */
function write(next: Known) {
  known = next;
  try {
    store.set(KNOWN_KEY, JSON.stringify(next));
  } catch {
    // No room.
  }
}

export const hasMet = (key: MeetKey) => record().met.includes(key);
export function noteMet(key: MeetKey) {
  if (!hasMet(key)) write({ ...record(), met: [...record().met, key] });
}

/** Whether its card is still to come. Until then, leave out hints that would say the same. Practice has cards only with &cards. */
export const isNew = (key: MeetKey) => (!practising || askedCards) && !ROWS.get(key)?.own && !hasMet(key);

/** Call as a run ends, before it goes into the log, or its kills could count twice. */
export function countRun(log: Tally) {
  const next = { ...record(), felled: { ...record().felled } };
  count(next, log);
  write(next);
}

/** From a backup code. It only ever adds, so an older code can't make you meet anyone twice, and nothing is counted twice. */
export function mergeKnown(from: Known, secrets: boolean) {
  const mine = record();
  const felled = { ...mine.felled };
  for (const [key, n] of Object.entries(from.felled) as [MeetKey, number][]) felled[key] = Math.max(felled[key] ?? 0, n);
  write(cleanKnown({ met: [...mine.met, ...from.met], felled }, secrets));
}

/** Everything a win opened, and the wins themselves. You've still met the Evil Wizard. */
export function forgetDeep() {
  const { met, felled } = cleanKnown(record(), false);
  delete felled.wizard;
  write({ met, felled });
}
