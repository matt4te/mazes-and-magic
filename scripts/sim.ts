// Simulates boss fights to help balance them: `npm run sim -- [fights] [floor]`. Not part of the game.
// The player tries out every action in its head a few times and takes the best, so it plays better than most people.
// Compare its numbers with each other rather than trusting any one of them. Set SET=Avalanche to run one row, and SLIP=0.25 to make a quarter of its turns careless, which is closer to a person.
// Each row is a set of spells, with no upgrades and then with about 200 shards of them. "Random" is a new random set every fight.
import { Action, answerDeal, Battle, battleHp, bossMaxHp, bossOn, DEEP_FIRST, DEEP_LAST, LAST_FLOOR, moveShown, ready, startBattle, takeTurn } from '../src/battle';
import { Known, Spell, SPELLS } from '../src/spells';

const FIGHTS = Number(process.argv[2] ?? 100);
const ONLY = Number(process.argv[3] ?? 0);
const SET = process.env.SET; // only this row
const LOOKS = 16; // tries per action
const AHEAD = 14; // turns each try looks ahead
const SLIP = Number(process.env.SLIP ?? 0); // chance of a turn spent on any spell that's ready
const GUARDS: Action[] = ['ward', 'freeze', 'blink', 'decoy'];
const UPGRADED = { hp: 30, wind: true, quick: true, weapon: 1 }; // 195 shards

// Added in this order as spell slots open.
const SETS: Record<string, Spell[]> = {
  'Blink+Freeze': ['blast', 'ward', 'freeze', 'blink', 'hex', 'drain'],
  'Blink only': ['blast', 'ward', 'reveal', 'blink', 'ember', 'drain'],
  'Freeze only': ['blast', 'ward', 'freeze', 'reveal', 'ember', 'drain'],
  Neither: ['blast', 'ward', 'reveal', 'ember', 'hex', 'drain'],
  'No defence': ['blast', 'reveal', 'ember', 'banish', 'drain', 'thorns'],
  // Built around a pair, with the rest as alike as they can be.
  Siphon: ['blast', 'ward', 'drain', 'hex', 'reveal', 'ember'],
  'True Sight': ['blast', 'ward', 'reveal', 'banish', 'ember', 'drain'],
  Avalanche: ['blast', 'ward', 'freeze', 'lightning', 'reveal', 'drain'], // the set Freeze only, with Lightning for Ember. Holds Shatter too
  Firestorm: ['blast', 'ward', 'lightning', 'ember', 'reveal', 'drain'],
  Decoy: ['blast', 'ward', 'decoy', 'reveal', 'ember', 'drain'],
  Vanish: ['blast', 'ward', 'decoy', 'blink', 'ember', 'drain'],
  Recall: ['freeze', 'ward', 'recall', 'reveal', 'ember', 'drain'], // no Blast, which would be the pair
  Aftershock: ['blast', 'ward', 'recall', 'reveal', 'ember', 'drain'],
  'Blink+Recall': ['blast', 'ward', 'recall', 'blink', 'ember', 'drain'],
  Wildfire: ['blast', 'ward', 'thorns', 'reveal', 'ember', 'drain'], // Bristle alone until the fifth slot
  Phantom: ['blink', 'ward', 'decoy', 'recall', 'ember', 'drain'], // holds Vanish too
  'Reaper+Sight': ['hex', 'ward', 'banish', 'drain', 'reveal', 'blast'], // and True Sight
  Reaper: ['hex', 'ward', 'banish', 'drain', 'blast', 'ember'], // holds Siphon too
};

// A typical player by this floor: level-ups so far, and spell slots opened by bosses.
// A deep run starts with those of the win that opened it, and gains them more slowly, since each costs more.
export const levelUps = (floor: number) => (floor >= DEEP_FIRST ? Math.round(16 + 0.4 * (floor - DEEP_FIRST)) : Math.round(0.7 * floor + 0.1));
const slots = (floor: number) => (floor > SLOTS[1] ? 6 : floor > SLOTS[0] ? 5 : 4);
const SLOTS = [3, 9];

function loadout(set: Spell[], floor: number): Known[] {
  const held = set.slice(0, slots(floor)).map((key) => ({ key, rank: 1 }));
  // Two thirds of the cards are upgrades, in favour of the first few spells; the rest went on swaps to get this set.
  for (let i = Math.round(levelUps(floor) * (floor >= DEEP_FIRST ? 1 : 0.8)); i > 0; i--) {
    const low = held.filter((k) => k.rank < 5).sort((a, b) => a.rank - b.rank || held.indexOf(a) - held.indexOf(b));
    if (low.length) low[0].rank++;
  }
  return held;
}

const randomSet = () => SPELLS.map((s) => [Math.random(), s.key] as const).sort((a, b) => a[0] - b[0]).map(([, key]) => key);

const copy = (b: Battle): Battle => ({ ...b, cooldowns: { ...b.cooldowns }, burn: { ...b.burn }, thorns: { ...b.thorns }, hex: { ...b.hex }, lock: { ...b.lock }, venom: { ...b.venom }, cursed: { ...b.cursed }, form: b.form && { ...b.form, plan: [...b.form.plan] }, forms: [...b.forms], clock: [...b.clock], sealed: [...b.sealed] });
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const choices = (b: Battle, held: Known[]): Action[] => ['staff', ...held.map((k) => k.key).filter((k) => ready(b, k))];

function score(start: Battle, first: Action, held: Known[], level: number) {
  let sum = 0;
  for (let i = 0; i < LOOKS; i++) {
    const b = copy(start);
    let events = takeTurn(b, first, held, level);
    for (let t = 0; t < AHEAD && b.hp > 0 && events[events.length - 1]?.type !== 'won'; t++) {
      if (b.deal) answerDeal(b, Math.random() < 0.5);
      // Rough play from here on: mostly any spell that's ready.
      const c = choices(b, held);
      const guards = b.move === 'wrath' ? c.filter((a) => GUARDS.includes(a)) : []; // but nobody forgets to block Satan's great blow
      events = takeTurn(b, guards.length ? pick(guards) : c.length > 1 ? pick(c.slice(1)) : 'staff', held, level);
    }
    const won = events[events.length - 1]?.type === 'won';
    sum += b.hp <= 0 ? -1 - b.bossHp / bossMaxHp(b) : won ? 2 + b.hp / b.maxHp : (b.hp / b.maxHp) * 1 - b.bossHp / bossMaxHp(b);
  }
  return sum;
}

// Takes Satan's deal if things look better after it. DEAL=yes or DEAL=no always takes or refuses them.
function answer(b: Battle, held: Known[], level: number) {
  const after = (take: boolean) => {
    const c = copy(b);
    answerDeal(c, take);
    return c.charging ? score(c, 'staff', held, level) : Math.max(...choices(c, held).map((a) => score(c, a, held, level)));
  };
  const { DEAL } = process.env;
  answerDeal(b, DEAL ? DEAL === 'yes' : after(true) > after(false));
}

function fight(floor: number, set: Spell[], perks = {}) {
  const held = loadout(set, floor);
  const level = 1 + levelUps(floor);
  const b = startBattle(floor, 3, level, perks);
  for (let turn = 1; turn < 300; turn++) {
    if (b.deal) answer(b, held, level);
    const c = choices(b, held);
    // When the next move is hidden it can't be used to choose.
    const best = b.charging ? 'staff' : c.length === 1 ? c[0] : Math.random() < SLIP ? pick(c.slice(1)) : moveShown(b) ? c.map((a) => [score(b, a, held, level), a] as const).sort((x, y) => y[0] - x[0])[0][1] : c.map((a) => [score({ ...copy(b), move: Math.random() < 0.6 ? 'slash' : 'backstab' }, a, held, level), a] as const).sort((x, y) => y[0] - x[0])[0][1];
    const last = takeTurn(b, best, held, level).at(-1)!.type;
    if (last === 'won') return { won: true, turn };
    if (last === 'lost') return { won: false, turn };
  }
  return { won: false, turn: 300 };
}

for (let floor = 1; floor <= (ONLY > LAST_FLOOR ? DEEP_LAST : LAST_FLOOR); floor++) {
  const boss = bossOn(floor);
  if (!boss || (ONLY && floor !== ONLY)) continue;
  console.log(`\nFloor ${floor}: ${boss} (you: level ${1 + levelUps(floor)}, ${battleHp(3, 1 + levelUps(floor))} HP)`);
  const rate = (set: () => Spell[], perks: object) => {
    const all = Array.from({ length: FIGHTS }, () => fight(floor, set(), perks));
    const turns = all.reduce((sum, f) => sum + f.turn, 0) / FIGHTS;
    return `${String(Math.round((100 * all.filter((f) => f.won).length) / FIGHTS)).padStart(3)}% in ${turns.toFixed(0).padStart(2)} turns`;
  };
  const show = (name: string, set: () => Spell[]) => (!SET || SET === name) && console.log(`  ${name.padEnd(14)} ${rate(set, {})}   upgraded ${rate(set, UPGRADED)}`);
  for (const [name, set] of Object.entries(SETS)) show(name, () => set);
  show('Random', randomSet);
}
