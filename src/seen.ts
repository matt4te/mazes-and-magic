// What you've come across, so "How to play" can leave out the rest. Monsters, traps, people and bosses are in src/bestiary.ts already
// (`mm.known`). This adds what has no first-meeting card: spells, relics, runes, curses and so on. No drawing here.
// Seeing something on offer counts, since you've read what it does by then. Only what's in the lists below is ever kept, and nothing
// of Phase 10 is in them.
import { BOSSES, BossKey } from './battle';
import { Calling, CALLINGS } from './calling';
import { hasMet, MeetKey, meetingInfo, record } from './bestiary';
import { Curse, CURSES } from './chest';
import type { DeedHero } from './deeds';
import { Friend, rescued } from './friend';
import { FUSIONS } from './fusion';
import { GameKey, GAMES } from './games';
import { deedHeroes } from './heroes';
import { loggedRuns } from './history';
import { Relic, RELICS } from './relics';
import { Carry, loadRun } from './run';
import { isDeep, RuneKey, runeKind, Runes, RUNES } from './runes';
import { PairKey, PAIRS, Spell, SPELLS, START_SPELLS, TrioKey, TRIOS } from './spells';
import { Spirit, SPIRITS } from './spirit';
import { askedCards, store } from './store';
import { Rare, RARES, Strange, STRANGE } from './strange';
import { ownedPerks, UpgradeKey } from './upgrades';
import { PrizeKey, PRIZES } from './vault';

const WARES = ['scroll', 'brew', 'watch', 'kit'] as const; // what the trader doesn't have from the start
const THINGS = ['fork', 'boon', 'hoard', 'bonus', 'rest'] as const;

/** What this file keeps. */
export type SeenKey =
  | `spell:${Spell}`
  | `spirit:${Spirit}`
  | `relic:${Relic}`
  | `class:${Calling}`
  | `rune:${RuneKey}`
  | `deep:${RuneKey}` // a deep rune
  | `curse:${Curse}`
  | `strange:${Strange}`
  | `rare:${Rare}` // a market stall's special
  | `prize:${PrizeKey}` // in a vault
  | `game:${GameKey}` // the Outcast's
  | `ware:${(typeof WARES)[number]}`
  | `thing:${(typeof THINGS)[number]}`;
/** And what follows from that, or is kept elsewhere. An entry in the help has one of these. */
export type KnowKey = SeenKey | `met:${MeetKey}` | `perk:${UpgradeKey}` | `hero:${Friend | DeedHero}` | `pair:${PairKey}` | `trio:${TrioKey}` | `fused:${PairKey}`;

const KEY = 'mm.seen';
const ofKind = (kind: string, keys: readonly string[]) => keys.map((key) => `${kind}:${key}`);
let all: Set<string> | undefined;
const real = () =>
  (all ??= new Set([
    ...ofKind('spell', SPELLS.map((s) => s.key)),
    ...ofKind('spirit', SPIRITS.map((s) => s.key)),
    ...ofKind('relic', RELICS.map((r) => r.key)),
    ...ofKind('class', CALLINGS.map((c) => c.key)),
    ...ofKind('rune', RUNES.map((r) => r.key)),
    ...ofKind('deep', RUNES.map((r) => r.key)),
    ...ofKind('curse', CURSES.map((c) => c.key)),
    ...ofKind('strange', STRANGE.map((s) => s.key)), // Silence isn't in it, on purpose
    ...ofKind('rare', RARES),
    ...ofKind('prize', PRIZES.map((p) => p.key)),
    ...ofKind('game', Object.keys(GAMES)),
    ...ofKind('ware', WARES),
    ...ofKind('thing', THINGS),
  ]));

/** Only real ones, once each. */
export const cleanSeen = (raw: unknown) => (Array.isArray(raw) ? [...real()].filter((key) => raw.includes(key)) : []) as SeenKey[];

let seen: Set<SeenKey> | undefined;

function write(next: Iterable<SeenKey>) {
  seen = new Set(next);
  try {
    store.set(KEY, JSON.stringify([...seen]));
  } catch {
    // No room.
  }
}

/** The first time, it's filled in from the run log and the runs you have going. */
function mine() {
  if (seen) return seen;
  const saved = askedCards ? '[]' : store.get(KEY); // &cards: nothing has been seen yet
  try {
    if (saved) seen = new Set(cleanSeen(JSON.parse(saved)));
  } catch {
    // Unreadable: start over from the log.
  }
  if (!seen) write(cleanSeen(looksBack()));
  return seen!;
}

export const seenKeys = () => [...mine()];

/** Call when something is shown to you. Whatever isn't real is left out. */
export function noteSeen(...keys: SeenKey[]) {
  const had = mine();
  const fresh = keys.filter((key) => !had.has(key) && real().has(key));
  if (fresh.length) write([...had, ...fresh]);
}

type Build = Pick<Carry, 'spells' | 'runes' | 'relics' | 'boons'> & Partial<Pick<Carry, 'spirit' | 'curse'>>;

const runeKeys = (runes: Runes) => Object.values(runes).flatMap((c): SeenKey[] => [`rune:${runeKind(c)!}`, ...(isDeep(c) ? [`deep:${runeKind(c)!}` as const] : [])]);
const buildKeys = ({ spells, runes, relics, boons, spirit, curse }: Build): SeenKey[] => [
  ...spells.flatMap((k): SeenKey[] => [`spell:${k.key}`, ...(k.with ? [`spell:${k.with}` as const] : [])]),
  ...runeKeys(runes),
  ...relics.map((r) => `relic:${r}` as const),
  ...(Object.keys(boons).length ? ['thing:boon' as const] : []),
  ...(spirit ? [`spirit:${spirit}` as const] : []),
  ...(curse ? [`curse:${curse.key}` as const] : []),
];

/** Everything a run holds, for what comes to you without a menu. */
export const noteRun = (run: Build) => noteSeen(...buildKeys(run));

/** What older runs tell. It may hold keys that aren't real. */
function looksBack(): string[] {
  const keys: string[] = [];
  try {
    for (const { spells, runes, relics, boons, log } of loggedRuns()) {
      keys.push(...buildKeys({ spells: spells ?? [], runes: runes ?? {}, relics: relics ?? [], boons: boons ?? {} }));
      keys.push(...ofKind('spell', Object.keys(log.casts ?? {})));
      for (const o of log.offers ?? []) keys.push(...ofKind(o.kind, o.of));
      for (const f of log.floors ?? []) if (f.twist) keys.push(`strange:${f.twist}`);
      for (const c of log.chests ?? []) keys.push(`curse:${c.curse}`);
      if (log.forks?.length) keys.push('thing:fork');
    }
    for (const run of [loadRun(), loadRun(true)]) if (run) keys.push(...buildKeys(run));
    keys.push(...ofKind('game', JSON.parse(store.get('mm.games') ?? '[]') as string[]));
  } catch {
    // Something old can't be read: what was found so far will do.
  }
  return keys;
}

/** From a backup code. It only ever adds. */
export const mergeSeen = (from: SeenKey[]) => noteSeen(...from);

/** Killing it counts too, for what you met before there were cards. */
const met = (key: MeetKey) => hasMet(key) || !!record().felled[key];
export const metAnyBoss = () => (Object.keys(BOSSES) as BossKey[]).some((key) => !meetingInfo(key).deep && met(key));
export const metFuser = () => met('tinker') || met('twins');
/** Any of a kind, like 'relic'. */
export const seenAny = (kind: string) => seenKeys().some((key) => key.startsWith(`${kind}:`));

const holds = (spells: Spell[]) => spells.every((s) => knows(`spell:${s}`));

export function knows(id: KnowKey): boolean {
  const [kind, key] = id.split(':');
  if (kind === 'met') return met(key as MeetKey);
  if (kind === 'perk') return !!ownedPerks()[key as UpgradeKey];
  if (kind === 'hero') return rescued().includes(key as Friend) || deedHeroes().includes(key as DeedHero);
  if (kind === 'pair') return holds(PAIRS.find((p) => p.key === key)!.spells);
  if (kind === 'trio') return holds(TRIOS.find((t) => t.key === key)!.spells);
  if (kind === 'fused') {
    const f = FUSIONS.find((x) => x.pair === key)!;
    return metFuser() && holds([f.key, f.with]);
  }
  if (kind === 'spell' && START_SPELLS.some((s) => s.key === key)) return true;
  return mine().has(id as SeenKey);
}
