// The current run: what carries from floor to floor, and its save in localStorage.
// A run is saved from the start of each floor and deleted the moment you die.
import { Battle, bossMaxHp, BOSSES, bossOn, DEEP_FIRST, foeOf, Foes, LAST_FLOOR, lastFloor, startBattle, ZONE_FLOORS } from './battle';
import { allMaxed, BOON_CHARGES, BOON_GOLD, boonHp, BoonKey, Boons, boonSharp, boonTargets, canSwap, cleanBoons, holdsUpTo, isBoon, rollBoons, trimCharges } from './boons';
import { countRun } from './bestiary';
import { BONUS, bonusAfter, bonusHero } from './bonus';
import { chestFor, ChestSpot, cleanChest, cleanCurse, Cursed, isCursed } from './chest';
import { CallingState, cleanCalling, newCalling, noCalling, trainedFor } from './calling';
import { championFor, ChampionSpot, rollChampion } from './champion';
import { askedFoes, cleanFoes } from './foes';
import { forkFor, ForkSpot } from './fork';
import { deedsOn, DeedSpot } from './deeds';
import { friendFor, friendOn, FriendSpot } from './friend';
import { Found, Hero, heroThen, isFound, playable, savedHero, settleHero } from './heroes';
import { cleanKnown, Gift, TINKER_LAST, tinkerFor, TinkerSpot, TwinsSpot, twinsFor } from './fusion';
import { isMode, Mode, modeInfo, MODES } from './difficulty';
import { GameKey, isGame, pickGame } from './games';
import { rememberedSpells } from './remembered'; // which imports this too: only use it inside functions
import { addedRank, arrivalRank, Card, SpellCard, Charges, Known, levelFromXp, MAX_RANK, slotsBy, NO_CHARGES, rollCards, rollSlotCards, Spell, SPELLS, START_SPELLS, totalXp, XP_BOSS, xpNeeded } from './spells';
import { cleanRelics, dealRelics, Relic, RelicState, takeRelic } from './relics';
import { dropDeepRuns, entryOf, loggedRuns, logRun } from './history';
import { matching } from './power';
import { cleanSeed, guestsIn, noSeed, SeedSpot } from './seed';
import { Casts, cleanRunes, loseRune, runeCount, Runes, smithFor, SmithSpot } from './runes';
import { askedMode, askedOutcast, practising, store } from './store';
import { isSpirit, Spirit } from './spirit';
import { Food, FOODS, startBag } from './refill';
import { strangeFor, StrangeSpot, twist } from './strange';
import { cleanTally, End, newTally, Tally } from './tally';
import { noTreasure, rollTreasure, TreasureSpot } from './treasure';
import { VAULT_SHARDS, vaultFor, VaultSpot } from './vault';
import { addShards, bagSize, bankedShards, bonusHp, bossCharges, bossGold, breatherHearts, cleanPerks, findsPairs, maxHearts, ownedPerks, Perks, rerollsOf, startCharges, startGold, startingKnown } from './upgrades';

/** What the trader sells. */
export type Goods = 'orb' | 'heart' | 'shield';
/** What the bag can hold. Each is also the key of its sprite. */
export type Item = Goods | Food;
const ITEMS: Item[] = ['orb', 'heart', 'shield', ...FOODS];

/** From this floor on the trader also sells specials: a battle potion, a watcher's scroll and a trap kit. */
export const SPECIALS_FROM = 10;

export type Carry = {
  charges: Charges;
  hearts: number;
  gold: number;
  bag: Item[];
  shield: boolean;
  spells: Known[]; // the spells you hold, in bar order
  xp: number; // towards the next player level
  playerLevel: number;
  picks: number; // level-ups still to choose a card for
  slotPicks: number; // new spell slots still to fill (from bosses); these come before level-ups
  cards: Card[]; // the cards on offer, saved so a reload can't reroll them
  cleared: number; // floors cleared this run, and bosses beaten: what its shards are worth
  beaten: number;
  bets: number; // won against the Outcast this run
  outcast: OutcastSpot;
  treasure: TreasureSpot; // whether the treasure goblin is on this floor
  champion: ChampionSpot; // the floor this zone's champion is on, and its trick
  strange: StrangeSpot; // whether this floor has a twist, and which
  fork: ForkSpot; // where the stairs split in this zone, and the doors you're at (src/fork.ts)
  foes: Foes; // the alternate bosses it has met, by floor, the one behind this floor's door included (src/foes.ts)
  seed: SeedSpot; // the number the floor is made from (src/seed.ts), rolled in MazeScene as you reach it
  perks: Perks; // the permanent upgrades you owned when this run began
  wind: boolean; // Second wind is still to be used
  rerolls: number; // left this run
  ladders: number; // left this run
  boons: Boons; // taken this run (src/boons.ts)
  well: Spell | null; // the spell that has the Deep well boon
  potion: boolean; // the trader's battle potion, bought and waiting for the next boss
  runes: Runes; // the Runesmith's, carved on your spells (src/runes.ts)
  spirit: Spirit | null; // the pet that comes with Possess, once you've picked it (src/spirit.ts)
  casts: Casts; // towards the next free one, for spells with Echo
  smith: SmithSpot; // the floor he's on next, and what he deals there
  runesBought: number; // from him, this run: each costs more
  twins: TwinsSpot; // the floor the Twins are on next, who fuse two spells into one
  tinker: TinkerSpot; // the floor the Tinker is on, who does it early
  vault: VaultSpot; // the floor the next locked vault is on, and what's in it
  chest: ChestSpot; // the floor the next cursed chest is on (src/chest.ts)
  curse: Cursed | null; // the one you're under
  hoards: number; // times you took a vault's shards this run
  bonus: number; // the share of shards it pays on top, fixed as it began: 0, or BONUS for the hero who had it (src/bonus.ts)
  friend: FriendSpot; // the floor a lost hero waits on (src/friend.ts)
  heroesMet: Found[]; // the new heroes you came across this run, whether or not they joined: one at most (roomFor() in src/heroes.ts)
  deeds: DeedSpot; // what this floor has added to the lifetime counts (src/deeds.ts)
  calling: CallingState; // your class (src/calling.ts)
  hero: Hero; // who plays it, from start to end: each has a perk (src/heroes.ts)
  dodged: number; // the zone, counted from 1, in which the Broom Rider last used her dodge. 0: not yet
  halvedOn: number; // the floor Nib last got his half price on. 0: not yet
  start: number; // the floor this run began on: 1, or later by a shortcut
  mode: Mode; // the difficulty level it began on, and keeps
  deep: boolean; // a run of the Phase 10 mode, with floors, a save and shards of its own (docs/ENDGAME_SPOILERS.md)
  log: Tally; // what it has counted so far, for the run log: one object that every copy of the run shares
} & RelicState; // and its relics (src/relics.ts)
export type Run = { level: number; atBoss?: boolean; battle?: Battle } & Carry; // atBoss: the floor is cleared and its boss is next

// The Outcast waits on one floor in every six, with one game. `played`: you took his bet, so he's gone.
export type OutcastSpot = { floor: number; game: GameKey; played: boolean };

const OUTCAST_FLOORS = 6;
/** Which of his stretches of the dungeon a floor is in: 0 to 3. */
export const outcastZone = (floor: number) => Math.floor((floor - 1) / OUTCAST_FLOORS);

/** Picks his floor among those left in this stretch, but none of `avoid`: the Runesmith's and the Tinker's. Never floor 1. */
export function placeOutcast(level: number, avoid: number[] = []): OutcastSpot {
  if (askedOutcast !== null) return { floor: Math.max(2, level), game: pickGame(), played: false };
  const first = Math.max(2, level);
  const last = (outcastZone(level) + 1) * OUTCAST_FLOORS;
  const all = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const free = all.filter((f) => !avoid.includes(f));
  const from = free.length ? free : all;
  return { floor: from[Math.floor(Math.random() * from.length)], game: pickGame(), played: false };
}

/** For `deep` runs, where he never appears. */
export const noOutcast = (): OutcastSpot => ({ floor: 0, game: pickGame(), played: true });

const RUN_KEY = 'mm.run';
const DEEP_KEY = 'mm.deep'; // the save of a `deep` run, so neither kind ever touches the other's
const saveKey = (deep?: boolean) => (deep ? DEEP_KEY : RUN_KEY);

// ---- Difficulty levels ----

const MODE_KEY = 'mm.mode'; // a setting, like the hero, so neither this nor the next is in the store or the backup code
const ASKED_KEY = 'mm.modeAsked';

/** LOCKING IN opens once a `deep` run has been beaten. A practice link can always ask for it. */
export const modeOpen = (mode: Mode) => mode !== 'locking' || practising || deepWins() > 0;

/** The level new runs begin on. */
export function chosenMode(): Mode {
  const mode = practising ? askedMode : localStorage.getItem(MODE_KEY);
  return isMode(mode) && modeOpen(mode) ? mode : 'gaming';
}
export function chooseMode(mode: Mode) {
  localStorage.setItem(MODE_KEY, mode);
  localStorage.setItem(ASKED_KEY, 'yes');
}
/** Whether you've ever picked a level. The first new run asks. */
export const modeAsked = () => practising || localStorage.getItem(ASKED_KEY) === 'yes';

/** Records are kept for each level. Gaming has the keys from before there were levels. */
export const modeKey = (key: string, mode: Mode) => (mode === 'gaming' ? key : `${key}.${mode}`);

export const BEST_KEY = 'mm.bestLevel';
export const bestFloor = (mode: Mode) => Number(store.get(modeKey(BEST_KEY, mode))) || 0;

/** Keeps your deepest floor on each level. A `deep` run doesn't count: the title screen shows this number. */
export function recordFloor({ level: floor, deep, mode }: Pick<Run, 'level' | 'deep' | 'mode'>) {
  if (!deep && floor > bestFloor(mode)) store.set(modeKey(BEST_KEY, mode), String(floor));
}

export const WINS_KEY = 'mm.wins';
/** Wins on every level together. */
export const wins = () => Number(store.get(WINS_KEY) ?? 0);
/** Wins on this level. Gaming's are the ones that aren't another's. */
export const winsOn = (mode: Mode): number => (mode === 'gaming' ? Math.max(0, wins() - winsOn('chilling') - winsOn('locking')) : Number(store.get(modeKey(WINS_KEY, mode))) || 0);
export const WIN_XP_KEY = 'mm.winXp';
/** All the XP of your best win: what a `deep` run gets to spend. */
export const bestWinXp = () => Number(store.get(WIN_XP_KEY)) || 0;

/** `deep` runs beaten to the end. */
export const DEEP_WINS_KEY = 'mm.deepWins';
export const deepWins = () => Number(store.get(DEEP_WINS_KEY)) || 0;
export const recordDeepWin = () => store.set(DEEP_WINS_KEY, String(deepWins() + 1));

/** Call as the last boss falls, with the run as it was in the fight: his own XP is added here, since nothing else pays it. */
export function recordWin(run: Run) {
  if (run.mode !== 'gaming') store.set(modeKey(WINS_KEY, run.mode), String(winsOn(run.mode) + 1));
  store.set(WINS_KEY, String(wins() + 1));
  store.set(WIN_XP_KEY, String(Math.max(bestWinXp(), totalXp(run.playerLevel, run.xp) + XP_BOSS)));
}

/** Goes back to before you ever won, on every level. Your shards, upgrades and shortcuts stay, and a `deep` run in progress is paid out. */
export function forgetWinRecords() {
  const deep = loadRun(true);
  if (deep) endRun(deep, { how: 'left' });
  dropDeepRuns();
  for (const key of [WIN_XP_KEY, DEEP_WINS_KEY, DRAFT_KEY]) store.remove(key);
  for (const { key: mode } of MODES) {
    store.remove(modeKey(WINS_KEY, mode));
    // Only a win records the last floor.
    if (bestFloor(mode) >= LAST_FLOOR) store.set(modeKey(BEST_KEY, mode), String(LAST_FLOOR - 1));
  }
}

// ---- Shards: what a run pays into your permanent bank when it ends ----

export const SHARDS_FLOOR = 1;
export const SHARDS_BOSS = 6;
export const SHARDS_BET = 5;

export type Earnings = Pick<Carry, 'cleared' | 'beaten' | 'bets' | 'hoards' | 'deep' | 'mode' | 'bonus'>;

/** What a floor and a boss pay in this kind of run. */
export const shardRates = (deep: boolean) => (deep ? { floor: 2, boss: 10 } : { floor: SHARDS_FLOOR, boss: SHARDS_BOSS });

/** Before the difficulty level counts. */
export const shardsBase = (c: Earnings) => c.cleared * shardRates(c.deep).floor + c.beaten * shardRates(c.deep).boss + c.bets * SHARDS_BET + (c.hoards ?? 0) * VAULT_SHARDS;
/** With the difficulty level, but before the hero's bonus. */
export const shardsPlain = (c: Earnings) => Math.ceil(shardsBase(c) * modeInfo(c.mode).shards);
/** All that a run pays. */
export const shardsEarned = (c: Earnings) => Math.ceil(shardsPlain(c) * (1 + c.bonus));

/** Ends a run for good, won or lost: pays its shards and deletes the save together, so it can't pay twice. Then it goes into the run log. */
export function endRun(c: Carry & { level?: number }, end: End) {
  const shards = shardsEarned(c);
  addShards(shards);
  store.remove(saveKey(c.deep));
  c.log.end = end;
  countRun(c.log);
  logRun(entryOf(c, end, shards, c.hero));
  bonusAfter(c);
}

// ---- Shortcuts ----

// Beating a boss on a run from floor 1 earns the shortcut past it. You hold the deepest until you use it.
// `cards` and `slots` stand in for the level-ups and boss spell slots you skip, a little short of what a full run gives.
export type Shortcut = { floor: number; cost: number; cards: number; slots: number };
export const SHORTCUTS: Shortcut[] = [
  { floor: 7, cost: 5, cards: 4, slots: 1 },
  { floor: 13, cost: 10, cards: 8, slots: 2 },
  { floor: 19, cost: 15, cards: 12, slots: 2 },
];
export const SHORTCUT_KEY = 'mm.shortcut';

// Shortcuts from when bosses were five floors apart led to 6, 11 and 16: those now lead to the next one down.
const shortcutOn = (mode: Mode) => {
  const floor = Number(store.get(modeKey(SHORTCUT_KEY, mode)) ?? 0);
  return floor > 0 ? (SHORTCUTS.find((s) => s.floor >= floor) ?? null) : null;
};

// You hold one for each level it was earned on. It works there and on the easier ones.
const HARDER: Record<Mode, Mode[]> = { chilling: ['chilling', 'gaming', 'locking'], gaming: ['gaming', 'locking'], locking: ['locking'] };
/** The deepest shortcut a run on this level could use, and the level it's from (its own, if that's as deep). */
export function heldShortcut(mode = chosenMode()): (Shortcut & { from: Mode }) | null {
  const held = HARDER[mode].flatMap((from) => {
    const s = shortcutOn(from);
    return s ? [{ ...s, from }] : [];
  });
  return held.sort((a, b) => b.floor - a.floor)[0] ?? null;
}

/** Call when this run beats its floor's boss. Returns the shortcut if that earned you a better one than you had. */
export function earnShortcut(run: Run) {
  if (practising) return null;
  const won = run.start === 1 ? SHORTCUTS.find((s) => s.floor === run.level + 1) : undefined;
  if (!won || won.floor <= (shortcutOn(run.mode)?.floor ?? 0)) return null;
  store.set(modeKey(SHORTCUT_KEY, run.mode), String(won.floor));
  return won;
}

/** Pays for the shortcut and uses it up. The run is saved at once, so closing the app can't lose both. */
export function takeShortcut(lucky = bonusHero()): Run | null {
  const s = heldShortcut();
  if (!s || bankedShards() < s.cost) return null;
  const run = newRun(s, undefined, lucky);
  saveRun(run);
  store.remove(modeKey(SHORTCUT_KEY, s.from));
  addShards(-s.cost);
  return run;
}

// A player's very first run has no class, since there's enough to learn. Shards are for a backup code on a new phone, which has no log.
const knowsRuns = () => practising || loggedRuns().length > 0 || bankedShards() > 0;

/** A run with everything you own, from floor 1 or past a shortcut. `lucky` is whose runs pay the shard bonus. */
export function newRun(from?: Shortcut, mode = chosenMode(), lucky = bonusHero()): Run {
  const perks = ownedPerks();
  settleHero();
  const hero = savedHero();
  const smith = smithFor(from?.floor ?? 1, undefined, 0);
  const outcast = placeOutcast(from?.floor ?? 1, [smith.floor]);
  const vault = vaultFor(from?.floor ?? 1, undefined, [smith.floor, outcast.floor]);
  const friend = friendFor(from?.floor ?? 1, undefined);
  const champion = rollChampion(from?.floor ?? 1);
  const chest = chestFor(from?.floor ?? 1);
  const tinker = tinkerFor(from?.floor ?? 1, undefined, [outcast.floor, chest.floor, friend.floor]);
  const spells = startingKnown();
  const charges = { ...NO_CHARGES };
  for (const { key } of spells) charges[key] = startCharges(perks);
  trimCharges({ spells, charges, well: null, hero });
  return {
    level: from?.floor ?? 1,
    charges,
    hearts: maxHearts(perks, mode),
    gold: startGold(perks, from?.floor ?? 1),
    bag: startBag(hero),
    shield: false,
    spells,
    xp: 0,
    playerLevel: 1 + (from?.cards ?? 0),
    picks: (perks.study ?? 0) + (from?.cards ?? 0),
    slotPicks: from?.slots ?? 0,
    cards: [],
    cleared: 0,
    beaten: 0,
    bets: 0,
    outcast,
    treasure: rollTreasure(from?.floor ?? 1),
    champion,
    strange: strangeFor(from?.floor ?? 1, undefined, [smith.floor, vault.floor, friend.floor, champion.floor, tinker.floor]),
    fork: forkFor(from?.floor ?? 1),
    foes: askedFoes(),
    seed: noSeed(),
    perks,
    wind: !!perks.wind,
    rerolls: rerollsOf(perks) + (hero === 'wizard' ? 1 : 0),
    ladders: perks.ladder ?? 0,
    boons: {},
    well: null,
    potion: false,
    runes: {},
    spirit: null,
    casts: {},
    smith,
    runesBought: 0,
    twins: twinsFor(from?.floor ?? 1, undefined, [smith.floor, outcast.floor, vault.floor], (from?.floor ?? 1) >= DEEP_FIRST),
    tinker,
    vault,
    chest,
    curse: null,
    hoards: 0,
    bonus: hero === lucky ? BONUS : 0,
    friend,
    heroesMet: [],
    deeds: deedsOn(from?.floor ?? 1),
    calling: newCalling(knowsRuns()),
    hero,
    dodged: 0,
    halvedOn: 0,
    start: from?.floor ?? 1,
    mode,
    deep: false,
    relics: [],
    relicDeal: [],
    relicTurns: 0,
    log: newTally(),
  };
}

// ---- Starting a `deep` run: a draft of spells, then ranks to spend on them ----

export const DRAFT_SPELLS = 6;
const DEEP_CHARGES = 2; // of each spell, at least: nobody starts that far down with nothing
const USUAL_WIN_XP = 940; // what a win is worth, for one from before its XP was kept

/** All the XP a `deep` run starts with. */
const deepXp = () => bestWinXp() || USUAL_WIN_XP;

/** The spells picked so far and the cards on offer. Saved after every pick, so closing the app can't deal new ones. */
export type Draft = { spells: Spell[]; cards: SpellCard[]; rerolls: number; relics: Relic[]; relic: Relic | null }; // `relics`: the ones on offer once the spells are picked, and `relic` the one you took
const DRAFT_KEY = 'mm.draft';
export const drafted = (d: Draft): Known[] => d.spells.map((key) => ({ key, rank: 1 }));

const saveDraft = (d: Draft) => store.set(DRAFT_KEY, JSON.stringify(d));
const dealDraft = (d: Draft) => (d.cards = d.spells.length < DRAFT_SPELLS ? rollSlotCards(drafted(d), findsPairs(ownedPerks()), rememberedSpells()) : []);

/** The draft under way, or a new one. */
export function openDraft(): Draft {
  try {
    const d = JSON.parse(store.get(DRAFT_KEY) ?? 'null') as Draft | null;
    const spells = d?.spells.filter((key, i, all) => isSpell(key) && all.indexOf(key) === i).slice(0, DRAFT_SPELLS);
    if (d && spells) {
      const cards = d.cards.filter((c) => c.kind === 'add' && isSpell(c.spell) && !spells.includes(c.spell));
      const draft: Draft = { spells, cards, rerolls: Math.max(0, Math.floor(Number(d.rerolls)) || 0), relics: cleanRelics(d.relics), relic: cleanRelics([d.relic])[0] ?? null };
      if (!cards.length) dealDraft(draft);
      if (!draft.relics.length) {
        draft.relics = dealRelics([], ownedPerks());
        saveDraft(draft);
      }
      return draft;
    }
  } catch {
    // It can't be read, so start again.
  }
  const draft: Draft = { spells: [], cards: [], rerolls: rerollsOf(ownedPerks()), relics: dealRelics([], ownedPerks()), relic: null };
  dealDraft(draft);
  saveDraft(draft);
  return draft;
}

export function draftSpell(d: Draft, key: Spell) {
  d.spells.push(key);
  dealDraft(d);
  saveDraft(d);
}

export function draftRelic(d: Draft, key: Relic) {
  d.relic = key;
  saveDraft(d);
}

export function rerollDraft(d: Draft) {
  if (d.rerolls <= 0) return;
  d.rerolls--;
  dealDraft(d);
  saveDraft(d);
}

// One for each level above 1, and the cards Early study would have given.
const draftLevels = () => levelFromXp(deepXp()).playerLevel - 1 + (ownedPerks().study ?? 0);
const MOST_RANKS = DRAFT_SPELLS * (MAX_RANK - 1); // every spell at the highest rank

/** Ranks to spend on the drafted spells. */
export const draftRanks = () => Math.min(MOST_RANKS, draftLevels());

/** Turns a finished draft into the saved run. */
export function finishDraft(d: Draft, spells: Known[]): Run {
  const run = newDeepRun(spells);
  run.rerolls += d.rerolls - rerollsOf(run.perks); // the draft and the run share them, but the Wizard's own waits for the run
  if (d.relic) {
    run.log.offers.push({ floor: DEEP_FIRST, kind: 'relic', of: d.relics, took: d.relic });
    takeRelic(run, d.relic);
  }
  saveRun(run);
  store.remove(DRAFT_KEY);
  return run;
}

/** A `deep` run with these spells, at the level your best win's XP makes. Its ranks are already spent on them, and levels past the last rank wait as level-ups, which deal boons. */
export function newDeepRun(spells: Known[]): Run {
  const run = newRun({ floor: DEEP_FIRST, cost: 0, cards: 0, slots: 0 }); // with your upgrades, gold for the prices down there, and the difficulty level you've picked
  const charges = { ...NO_CHARGES };
  for (const { key } of spells) charges[key] = Math.max(DEEP_CHARGES, startCharges(run.perks));
  trimCharges({ spells, charges, well: null, hero: run.hero });
  return { ...run, ...levelFromXp(deepXp()), picks: Math.max(0, draftLevels() - MOST_RANKS), spells, charges, calling: noCalling(), outcast: noOutcast(), treasure: noTreasure(DEEP_FIRST), friend: friendFor(DEEP_FIRST, undefined, true), fork: forkFor(DEEP_FIRST, undefined, true), bonus: 0, deep: true };
}

/** Puts a run on the exact floor this number makes: everyone it had is there, and nobody else. Its difficulty is up to newRun(). */
export function seatGuests(run: Run, n: number) {
  const { level } = run;
  const g = guestsIn(n);
  // Whoever isn't here gets a floor beside it, in the same stretch, or they'd be rolled again and could land here.
  const spot = (here: boolean, keeps: (floor: number) => boolean) => (here ? level : ([level + 1, level - 1].find(keeps) ?? 0));
  run.seed = { floor: level, n };
  if (!run.deep) run.outcast = { ...run.outcast, floor: spot(g.outcast, (f) => outcastZone(f) === outcastZone(level)), played: false };
  run.smith = { ...run.smith, floor: spot(g.smith, (floor) => smithFor(level, { ...run.smith, floor }, 0).floor === floor) };
  run.vault = { ...run.vault, floor: spot(g.vault, (floor) => vaultFor(level, { ...run.vault, floor }, []).floor === floor), fake: g.fake, taken: [] };
  run.chest = { floor: spot(g.chest, (floor) => chestFor(level, { floor, taken: false }).floor === floor), taken: false };
  // The number has one flag for whoever fuses spells: the Tinker down to her last floor, and the Twins below it.
  const tinkers = level <= TINKER_LAST;
  run.tinker = { floor: tinkers && g.twins ? level : 0 };
  if (!tinkers) run.twins = { visit: run.twins.visit, floor: g.twins ? level : level + 1, from: 0 };
  run.friend = { who: friendOn(level, run.deep), floor: g.friend ? level : 0 };
  run.treasure = { floor: level, here: g.treasure };
  run.champion = { floor: level, trick: g.trick };
  run.strange = { floor: level, ...twist(g.strange) };
}

/** The fight at the end of this floor. */
/** What you bring to any fight, a boss's or the colosseum's. */
export const fightPerks = (run: Run) => ({ hp: bonusHp(run.perks) + boonHp(run.boons), sharp: boonSharp(run.boons), wind: run.wind, quick: !!run.perks.quick, weapon: run.perks.weapon, potion: run.potion, runes: run.runes, spirit: run.spirit, mode: run.mode, brawn: run.hero === 'petra', shell: run.hero === 'gibbz', calling: trainedFor(run.calling, run.level, Math.ceil(run.level / ZONE_FLOORS), run.gold) });
export function battleFor(run: Run) {
  const { perks, spells, mode } = run;
  const build = { spells, runes: runeCount(run.runes), level: run.playerLevel, hearts: maxHearts(perks, mode, run.relics), hp: bonusHp(perks) + boonHp(run.boons), sharp: boonSharp(run.boons), weapon: perks.weapon ?? 0, quick: !!perks.quick };
  return startBattle(run.level, run.hearts, run.playerLevel, { ...fightPerks(run), foes: run.foes, match: matching(run.level, mode, ZONE_FLOORS, build) });
}

// Opens the spell slots a boss on this floor earns. Runs saved when bosses stood elsewhere catch up here too.
export function openSlots(c: Carry, floor: number) {
  c.slotPicks = Math.max(c.slotPicks, slotsBy(floor) - c.spells.length);
}

// What the Purse and Charged up upgrades, the Spoils boon and the Wizard's perk add when a boss falls. Call it before a new spell slot is filled.
export function bossSpoils(c: Carry) {
  c.gold += bossGold(c.perks);
  if (c.hero === 'wizard') c.rerolls++;
  c.charges = { ...c.charges };
  for (const { key } of c.spells) c.charges[key] = Math.max(c.charges[key], Math.min(holdsUpTo(c, key), c.charges[key] + bossCharges(c.perks)));
  if (!c.boons.spoils) return;
  if (!c.shield) c.shield = true;
  else if (c.bag.length < bagSize(c.perks)) c.bag = [...c.bag, 'shield'];
}

/** Hearts back for clearing `floor`, by the level you play on, and more for a boss with the Breather. With the Glass heart only bosses give any, and with an Open wound nothing does. */
export function heartsAfter(c: Carry, floor: number) {
  const boss = !!bossOn(floor);
  if (isCursed(c, 'wound') || (c.relics.includes('glass') && !boss)) return Math.min(maxHearts(c.perks, c.mode, c.relics), c.hearts);
  return Math.min(maxHearts(c.perks, c.mode, c.relics), c.hearts + modeInfo(c.mode).heal(floor) + (boss ? breatherHearts(c.perks) : 0));
}

/** What the Head start boon does as you reach a new floor. Call it once, on the run about to be saved for that floor. */
export function arrive(c: Carry) {
  if (!c.boons.head) return;
  const [low] = c.spells.map((k) => k.key).filter((key) => c.charges[key] < holdsUpTo(c, key)).sort((a, b) => c.charges[a] - c.charges[b]);
  if (low) c.charges = { ...c.charges, [low]: c.charges[low] + 1 };
}

// Returns how many levels it gained you.
export function addXp(c: Carry, n: number) {
  let gained = 0;
  c.xp += n;
  while (c.xp >= xpNeeded(c.playerLevel)) {
    c.xp -= xpNeeded(c.playerLevel);
    c.playerLevel++;
    c.picks++;
    gained++;
  }
  return gained;
}

// Whether a boss is still ahead that pays you as it falls: all but the last do.
const bossesAhead = (c: Carry) => Math.floor((c.start - 1) / ZONE_FLOORS) + c.beaten < lastFloor(c.deep) / ZONE_FLOORS - 1;

// Boons, once no spell can rank up, with the new spells you could swap for. All are dealt at once, so looking at the other swaps can't reroll.
function levelCards(c: Carry, pair: boolean, pool: readonly Spell[]): Card[] {
  const cards = rollCards(c.spells, pair, pool);
  if (!allMaxed(c.spells)) return cards;
  const swap = canSwap(c.spells, cards.length);
  const boons = rollBoons(c, c.hearts < maxHearts(c.perks, c.mode, c.relics), bossesAhead(c), swap).map((boon): Card => ({ kind: 'boon', boon }));
  return swap ? [...boons, ...cards] : boons;
}

// Deals the cards for the next choice waiting, if there is one. Hearts and charges must be up to date, since boons depend on them.
export function nextCards(c: Carry) {
  const pair = findsPairs(c.perks);
  const pool = rememberedSpells();
  const fill = c.slotPicks > 0 ? rollSlotCards(c.spells, pair, pool) : [];
  // With no spell left to fill a slot, it waits until there is one, and doesn't hold up your level-ups.
  c.cards = fill.length ? fill : c.picks > 0 ? levelCards(c, pair, pool) : [];
}

// Swaps the cards on offer for new ones.
export function rerollCards(c: Carry) {
  if (c.rerolls <= 0) return;
  c.rerolls--;
  nextCards(c);
}

// `on`: the spell it goes to, for one that asks.
function takeBoon(c: Carry, key: BoonKey, on = boonTargets(key, c)[0]) {
  c.boons = { ...c.boons, [key]: (c.boons[key] ?? 0) + 1 };
  if (key === 'well') c.well = on;
  else if (key === 'heart') c.hearts = Math.min(maxHearts(c.perks, c.mode, c.relics), c.hearts + 1);
  else if (key === 'gold') {
    c.gold += BOON_GOLD;
    c.log.gold += BOON_GOLD;
  } else if (key === 'charge' && on) c.charges[on] = Math.max(c.charges[on], Math.min(holdsUpTo(c, on), c.charges[on] + BOON_CHARGES));
}

// The new spell takes the old one's place, charges and Deep well, but its rune is lost.
function swapSpell(c: Carry, spell: Spell, replace: Spell, rank: number) {
  c.spells = c.spells.map((k) => (k.key === replace ? { key: spell, rank } : k));
  if (c.well === replace) c.well = spell;
  loseRune(c, replace);
  if (replace === 'tame') c.spirit = null; // learn it again, and you pick again
  c.charges[spell] = Math.min(c.charges[replace], holdsUpTo(c, spell));
  c.charges[replace] = 0;
}

/** What the Twins give you when you've nothing to fuse. A new spell keeps the rank of the one it replaces. */
export function takeGift(c: Carry, { spell, replace }: Gift) {
  const old = c.spells.find((k) => k.key === (replace ?? spell));
  if (old && replace) swapSpell(c, spell, replace, old.rank);
  else if (old) c.spells = c.spells.map((k) => (k === old ? { ...k, rank: Math.min(MAX_RANK, k.rank + 1) } : k));
  c.twins = { ...c.twins, gifted: true };
}

// Takes a card (null: skipped) and deals the next ones.
// `replace`: the spell it replaces or, for a boon that asks, the one it goes to.
export function applyCard(c: Carry, card: Card | null, replace?: Spell) {
  if (card?.kind === 'add') {
    c.spells.push({ key: card.spell, rank: addedRank(c.spells) });
    c.charges[card.spell] = 1;
    c.slotPicks--;
  } else {
    if (card?.kind === 'boon') takeBoon(c, card.boon, replace);
    else if (card?.kind === 'upgrade') c.spells.find((k) => k.key === card.spell)!.rank++;
    else if (card) swapSpell(c, card.spell, replace!, arrivalRank(c.spells.find((k) => k.key === replace)!.rank));
    c.picks--;
  }
  nextCards(c);
}

export function saveRun(run: Run) {
  store.set(saveKey(run.deep), JSON.stringify(run));
}

const isSpell = (key: unknown) => SPELLS.some((s) => s.key === key);

// The saved run, or null if there is none (or it can't be read). Missing fields get defaults, so older saves keep working.
export function loadRun(deep = false): Run | null {
  try {
    const r = JSON.parse(store.get(saveKey(deep)) ?? 'null') as Partial<Run> | null;
    if (!r || !Number.isInteger(r.level) || r.level! < 1) return null;
    if (r.dodged === undefined) {
      // From before heroes had perks, when you could switch during a run: it keeps whoever plays it now. Saved at once, before another is picked.
      r.hero = heroThen(r.hero);
      r.dodged = 0;
      store.set(saveKey(deep), JSON.stringify(r));
    }
    const spells = (r.spells ?? []).filter((k) => isSpell(k.key)).map(cleanKnown);
    const level = Math.max(deep ? DEEP_FIRST : 1, Math.min(lastFloor(deep), r.level!)); // runs used to go deeper
    const perks = cleanPerks(r.perks);
    const mode = isMode(r.mode) ? r.mode : 'gaming';
    const relics = cleanRelics(r.relics);
    const most = maxHearts(perks, mode, relics);
    const held = spells.length ? spells : START_SPELLS.map((k) => ({ ...k }));
    const outcast = r.outcast ? { ...r.outcast, game: isGame(r.outcast.game) ? r.outcast.game : pickGame() } : deep ? noOutcast() : placeOutcast(level, [r.tinker?.floor ?? 0]);
    const smith = smithFor(level, r.smith, outcast.floor);
    const vault = vaultFor(level, r.vault, [smith.floor, outcast.floor]);
    const friend = friendFor(r.friend ? level : level + 1, r.friend, deep); // a run from before there was one: not on this floor, whose twist is already rolled
    const champion = championFor(level, r.champion);
    const chest = cleanChest(r.chest) ?? chestFor(level + 1); // a run from before there were any: this floor is already made
    const tinker = tinkerFor(r.tinker ? level : level + 1, r.tinker && { floor: Number(r.tinker.floor) || 0 }, [outcast.floor, chest.floor, friend.floor], deep); // the same
    const run: Run = {
      level,
      charges: { ...NO_CHARGES, ...r.charges },
      hearts: Math.min(most, Math.max(1, r.hearts ?? most)),
      gold: r.gold ?? 0,
      bag: Array.isArray(r.bag) ? r.bag.filter((i) => ITEMS.includes(i)).slice(0, bagSize(perks)) : [],
      shield: r.shield ?? false,
      spells: held,
      xp: r.xp ?? 0,
      playerLevel: r.playerLevel ?? 1,
      picks: r.picks ?? 0,
      slotPicks: r.slotPicks ?? 0,
      cards: (r.cards ?? []).filter((c) => (c.kind === 'boon' ? isBoon(c.boon) : isSpell(c.spell))),
      cleared: r.cleared ?? level - 1,
      beaten: r.beaten ?? Math.floor((level - 1) / ZONE_FLOORS),
      bets: r.bets ?? 0,
      outcast,
      treasure: deep ? noTreasure(level) : r.treasure?.floor === level ? { floor: level, here: !!r.treasure.here } : rollTreasure(level),
      champion,
      strange: strangeFor(level, r.strange, [smith.floor, vault.floor, friend.floor, champion.floor, tinker.floor]),
      fork: forkFor(level, r.fork, deep),
      foes: cleanFoes(r.foes),
      seed: cleanSeed(r.seed),
      perks,
      wind: r.wind ?? false,
      rerolls: r.rerolls ?? 0,
      ladders: r.ladders ?? 0,
      boons: cleanBoons(r.boons),
      well: spells.some((k) => k.key === r.well) ? r.well! : null,
      potion: r.potion ?? false,
      runes: cleanRunes(r.runes, held),
      spirit: isSpirit(r.spirit) ? r.spirit : null,
      casts: { ...r.casts },
      smith,
      runesBought: r.runesBought ?? Object.keys(r.runes ?? {}).length, // before they were counted: near enough
      twins: twinsFor(level, r.twins, [smith.floor, outcast.floor, vault.floor], deep),
      tinker,
      vault,
      chest,
      curse: cleanCurse(r.curse),
      hoards: r.hoards ?? 0,
      bonus: r.bonus ?? 0,
      friend,
      heroesMet: (r.heroesMet ?? []).filter(isFound),
      deeds: deedsOn(level, r.deeds),
      calling: cleanCalling(r.calling),
      hero: playable(r.hero!),
      dodged: r.dodged,
      halvedOn: r.halvedOn ?? 0,
      start: r.start ?? 1,
      mode,
      deep,
      relics, // a run from before there were any gets all the picks it has missed (relicsOwed())
      relicDeal: cleanRelics(r.relicDeal).filter((key) => !relics.includes(key)),
      relicTurns: r.relicTurns ?? 0,
      log: cleanTally(r.log, level),
    };
    trimCharges(run);
    const boss = foeOf(run);
    if (r.atBoss && boss) {
      run.atBoss = true;
      const b = r.battle;
      if (b?.boss === boss && b.hp > 0 && b.bossHp > 0 && BOSSES[b.form?.key ?? boss].moves[b.move]) {
        run.battle = { ...battleFor(run), ...b, match: b.match ?? 1 }; // fights saved before `match` existed stay as they were
        run.battle.bossHp = Math.min(b.bossHp, bossMaxHp(run.battle)); // it may have been retuned since
      }
    }
    return run;
  } catch {
    return null;
  }
}
