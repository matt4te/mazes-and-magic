// The run log: your last runs, kept on this device and nowhere else (not in the backup code). endRun() adds each one, never in practice.
import { BOSSES } from './battle';
import type { Boons } from './boons';
import { Calling, callingInfo, isCalling } from './calling';
import type { Relic } from './relics';
import { Mode, modeInfo } from './difficulty';
import type { Carry } from './run';
import type { Runes } from './runes';
import type { Known, Spell } from './spells';
import { practising, store } from './store';
import type { Bet, Cause, End, Offered, Tally } from './tally';
import type { Perks } from './upgrades';

const LOG_KEY = 'mm.log';
export const LOG_RUNS = 100;

export type Entry = {
  at: number; // when it ended
  mode: Mode;
  deep: boolean;
  hero: string; // '' if it isn't yours to know any more
  start: number;
  floor: number; // where it ended
  cleared: number;
  beaten: number;
  bets: number;
  level: number; // yours
  gold: number; // left over
  shards: number;
  bonus?: number; // the share of them on top, if the hero had the shard bonus
  perks: Perks;
  spells: Known[];
  runes: Runes;
  boons: Boons;
  relics?: Relic[]; // missing in runs from before there were any
  calling?: Calling; // the class, if the run had one
  end: End;
  log: Tally;
};

type Ended = Carry & { level?: number };

/** The run as the log keeps it. */
export const entryOf = (c: Ended, end: End, shards: number, hero: string): Entry => ({
  at: Date.now(),
  mode: c.mode,
  deep: c.deep,
  hero,
  start: c.start,
  floor: c.level ?? c.log.floors[c.log.floors.length - 1]?.floor ?? c.start,
  cleared: c.cleared,
  beaten: c.beaten,
  bets: c.bets,
  level: c.playerLevel,
  gold: c.gold,
  shards,
  ...(c.bonus ? { bonus: c.bonus } : {}),
  perks: c.perks,
  spells: c.spells,
  runes: c.runes,
  boons: c.boons,
  relics: c.relics,
  ...(c.calling.key ? { calling: c.calling.key } : {}),
  end,
  log: c.log,
});

/** Oldest first. */
export function loggedRuns(): Entry[] {
  try {
    const all = JSON.parse(store.get(LOG_KEY) ?? '[]') as Entry[];
    return Array.isArray(all) ? all.filter((e) => e?.log && e.end && Array.isArray(e.log.hits)) : [];
  } catch {
    return [];
  }
}

/** Never throws: a full phone may cost you the log, but not the shards that are paid along with it. */
function write(all: Entry[]) {
  for (const keep of [LOG_RUNS, LOG_RUNS / 4]) {
    try {
      store.set(LOG_KEY, JSON.stringify(all.slice(-keep)));
      return;
    } catch {
      // No room. Try with fewer.
    }
  }
}

export function logRun(e: Entry) {
  if (!practising) write([...loggedRuns(), e]);
}

/** For forgetting that the mode exists. */
export const dropDeepRuns = () => write(loggedRuns().filter((e) => !e.deep));

// ---- Reading it ----

// `by`: at the start of a sentence.
export const CAUSES: Record<Cause, { name: string; by: string }> = {
  goblin: { name: 'Goblin', by: 'A goblin' },
  looter: { name: 'Looter', by: 'A looter' },
  skeleton: { name: 'Skeleton', by: 'A skeleton' },
  spider: { name: 'Spider', by: 'A spider' },
  rat: { name: 'Rat', by: 'A rat' },
  ghost: { name: 'Ghost', by: 'A ghost' },
  ogre: { name: 'Ogre', by: 'An ogre' },
  rogue: { name: 'Rogue', by: 'A rogue' },
  necromancer: { name: 'Necromancer', by: 'A necromancer' },
  double: { name: 'Your double', by: 'Your double' },
  mage: { name: 'Wizard', by: 'A wizard' },
  moth: { name: 'Lamp moth', by: 'A lamp moth' },
  gargoyle: { name: 'Gargoyle', by: 'A gargoyle' },
  hellhound: { name: 'Hellhound', by: 'A hellhound' },
  treasure: { name: 'Treasure goblin', by: 'The treasure goblin' },
  ratKing: { name: 'Rat king', by: 'The rat king' },
  arrow: { name: 'Wall arrow', by: 'An arrow' },
  vent: { name: 'Flame vent', by: 'A flame vent' },
  falseDoor: { name: 'False door', by: 'A false door' },
  brimstone: { name: 'Brimstone', by: 'Brimstone' },
  outcast: { name: 'Lost bet', by: 'A lost bet' },
  twins: { name: 'The Twins', by: 'The Twins' },
  arena: { name: 'Colosseum', by: 'The colosseum' },
  stall: { name: 'Blood bargain', by: 'A blood bargain' },
};

/** Who or what ended it, ready for "got you". */
export const killer = (by: (End & { how: 'died' })['by']) => {
  if (by in CAUSES) return CAUSES[by as Cause].by;
  const boss = BOSSES[by as keyof typeof BOSSES];
  return `${boss.bargains ? '' : 'The '}${boss.name}`;
};

export const heartsLost = (e: Entry) => e.log.hits.reduce((sum, h) => sum + h.n, 0);
export const killCount = (e: Entry) => Object.values(e.log.kills).reduce((sum, n) => sum + n, 0);
export function duration(ms: number) {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : m ? `${m}m ${s % 60}s` : `${s}s`;
}

const most = <K extends string>(counts: Map<K, number>) => [...counts].sort((a, b) => b[1] - a[1])[0] as [K, number] | undefined;
const addTo = <K extends string>(counts: Map<K, number>, key: K, n: number) => counts.set(key, (counts.get(key) ?? 0) + n);

const PRICES: Cause[] = ['outcast', 'twins', 'arena']; // hearts you chose to risk

/** What the runs come to together. */
export function totals(runs: Entry[]) {
  const hurt = new Map<Cause, number>();
  const cast = new Map<Spell, number>();
  for (const { log } of runs) {
    for (const h of log.hits) if (!PRICES.includes(h.by)) addTo(hurt, h.by, h.n);
    for (const [s, [maze, boss]] of Object.entries(log.casts) as [Spell, [number, number]][]) addTo(cast, s, maze + boss);
  }
  return { runs: runs.length, wins: runs.filter((e) => e.end.how === 'won').length, deepest: Math.max(0, ...runs.map((e) => e.floor)), deadliest: most(hurt), spell: most(cast) };
}

/** The one thing worth telling about it. */
export function highlight(e: Entry): string {
  const { log } = e;
  const close = log.fights.filter((f) => f.won && f.hp > 0 && f.hp <= f.of * 0.15).sort((a, b) => a.hp / a.of - b.hp / b.of)[0];
  if (close) return `Beat ${killer(close.boss).replace(/^The/, 'the')} with only ${close.hp} health left`;
  // The floor it ended on wasn't finished, unless a win ended it.
  const done = e.end.how === 'won' || e.end.how === 'first' ? log.floors : log.floors.slice(0, -1);
  let [streak, best] = [0, 0];
  for (const { floor } of done) best = Math.max(best, (streak = log.hits.some((h) => h.floor === floor) ? 0 : streak + 1));
  if (best >= 3) return `${best} floors in a row without losing a heart`;
  if (log.wind) return `Second wind saved you on floor ${log.wind}`;
  const quick = log.fights.filter((f) => f.won).sort((a, b) => a.turns - b.turns)[0];
  if (quick) return `Beat ${killer(quick.boss).replace(/^The/, 'the')} in ${quick.turns} turn${quick.turns === 1 ? '' : 's'}`;
  const kills = killCount(e);
  return kills ? `Took ${kills} monster${kills === 1 ? '' : 's'} down with you` : 'It was over before it began';
}

/** How a bet against the Outcast went. */
export const betEnd = (b: Bet) => (b.won === undefined ? 'quit' : b.won ? 'won' : 'lost');

/** What was on offer, and what you took: "12 haste of haste/echo/greed". */
const offered = (log: Tally, kind: Offered['kind']) => log.offers?.filter((o) => o.kind === kind).map((o) => `${o.floor} ${o.took ?? 'none'} of ${o.of.join('/')}`).join(', ') || 'none';
const pairs = (counts: Record<string, unknown>) => Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(', ') || 'none';

/** The whole log as text, one line to a run, to paste to Claude. */
export function logText(runs: Entry[]) {
  const line = (e: Entry) => {
    const { log } = e;
    const s = (ms: number) => Math.round(ms / 1000);
    return [
      new Date(e.at).toISOString().slice(0, 16).replace('T', ' '),
      `${modeInfo(e.mode).name}${e.deep ? ', deep' : ''}`,
      e.hero || 'hero unknown',
      `floors ${e.start}-${e.floor}, cleared ${e.cleared}, bosses ${e.beaten}, bets ${e.bets}`,
      e.end.how === 'died' ? `died: ${e.end.by}` : e.end.how === 'won' ? 'WON' : e.end.how === 'first' ? `ended by a first win: ${e.end.boss}` : 'abandoned',
      ...(log.partial ? [`partial: counted from floor ${log.partial}`] : []),
      `level ${e.level}, ${s(log.ms)}s, ${log.swipes} swipes, replays ${log.replays}`,
      `gold +${log.gold}, ${e.gold} left, shards ${e.shards}${e.bonus ? ` with a ${e.bonus * 100}% bonus` : ''}`,
      `spells: ${e.spells.map((k) => `${k.key}${k.with ? `+${k.with}` : ''} ${k.rank}`).join(', ')}`,
      `runes: ${pairs(e.runes)}`,
      `boons: ${pairs(e.boons)}`,
      `relics: ${e.relics?.join(', ') || 'none'}`,
      `class: ${isCalling(e.calling) ? callingInfo(e.calling).name : 'none'} (offered ${offered(log, 'class')})`,
      `relics offered: ${offered(log, 'relic')}`,
      `runes offered: ${offered(log, 'rune')}`,
      `cursed chests: ${log.chests?.map((c) => `${c.floor} ${c.prize} for ${c.curse}`).join(', ') || 'none'}`,
      `bets: ${log.bets ? log.bets.map((b) => `${b.floor} ${b.game} ${betEnd(b)}`).join(', ') || 'none' : 'games not recorded'}`,
      `market specials: ${log.deals?.map((d) => `${d.floor} ${d.what}`).join(', ') || 'none'}`,
      `forks: ${log.forks?.map((f) => `${f.floor} ${f.took} over ${f.doors.find((d) => d !== f.took)}`).join(', ') || 'none'}`,
      `upgrades: ${pairs(e.perks)}`,
      `casts maze/boss: ${Object.entries(log.casts).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(', ') || 'none'}`,
      `hearts lost ${heartsLost(e)}: ${log.hits.map((h) => `${h.floor} ${h.by}${h.n > 1 ? ` x${h.n}` : ''}`).join(', ') || 'none'}`,
      ...(log.wind ? [`second wind on ${log.wind}`] : []),
      `fights: ${log.fights.map((f) => `${f.floor} ${f.boss} ${f.won ? 'won' : 'not won'} in ${f.turns}, health ${f.hp}/${f.of}`).join('; ') || 'none'}`,
      `kills: ${pairs(log.kills)}`,
      `floors: ${log.floors.map((f) => `${f.floor}:${s(f.ms)}/${f.swipes}/${f.hearts}${f.twist ? `/${f.twist}` : ''}${f.seed ? `#${f.seed}` : ''}`).join(' ')}`,
    ].join(' | ');
  };
  return [`Mazes and Magic run log: ${runs.length} runs, oldest first. "floors" is floor:seconds/swipes/hearts on arrival, then # and its seed, which opens that floor in practice (?floor=14&seed=...) as long as the game makes floors the same way. Hearts lost are "floor cause". Relics and runes offered are "floor taken of the ones on offer"; runs from before 2026-12-26 don't have them. Bets are "floor game result", where quit means the app was closed in the middle of the game; runs from before 2026-12-28 don't have them.`, ...runs.map(line)].join('\n');
}
