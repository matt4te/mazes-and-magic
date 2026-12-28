// Where progress is kept: the saved run, shards, upgrades, records. Everything of that kind must go through here.
// On a practice link (?floor=14) it reads what you really have, but writes only to memory, so practice can't change it.
// Settings (sound, music, screen shake, hero) aren't progress, and use localStorage directly.
// Every change is also copied to a second place (src/keep.ts).
import { changed, STAMP_KEY } from './keep';

const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search); // there's no page in scripts/sim.ts
const asked = params.get('floor');

/** This page was opened by a practice link, and stays in practice until it's left. */
export const practising = /^\d{1,3}$/.test(asked ?? '');
export const askedFloor = practising ? Number(asked) : 1;
export const askedSpells = practising ? (params.get('spells') ?? '') : ''; // &spells=ward,thorns: hold these
export const askedHoard = practising && params.has('hoard'); // &hoard: the treasure goblin is on every floor from 2, and catching him always opens his hoard
export const askedGoblin = askedHoard || (practising && params.has('goblin')); // &goblin: the treasure goblin is on every floor from 2
export const askedSmith = practising && params.has('runesmith'); // &runesmith: the Runesmith is on every floor from 10
export const askedRunes = practising ? params.get('runes') : null; // &runes: a rune on each spell you hold; &runes=deep: deep ones; &runes=echo: that one on all of them (src/runes.ts)
export const askedOutcast = practising ? params.get('outcast') : null; // &outcast: the Outcast is on every floor from 2, and makes his offer as it starts; &outcast=ratRace picks his game (src/games.ts)
export const askedSpirit = practising ? params.get('spirit') : null; // &spirit=owl: the pet that comes with Possess (wolf, fox or owl); without it you pick one (src/spirit.ts)
export const askedVault = practising && params.has('vault'); // &vault: a locked vault is on every floor from 10
export const askedArena = practising && params.has('arena'); // &arena: the same, but every one is the colosseum
export const askedChest = practising ? params.get('chest') : null; // &chest: a cursed chest on every floor from 3; &chest=eyes picks its curse (eyes, steps, purse or wound)
export const askedChampion = practising ? params.get('champion') : null; // &champion: one on every floor; &champion=split picks its trick (fast, split or shield)
export const askedStrange = practising ? params.get('strange') : null; // &strange: every floor from 4 that can be a strange one is (not 10); &strange=dark picks which, on any floor from 4 (src/strange.ts)
export const askedFork = practising ? params.get('fork') : null; // &fork: the stairs split before every floor from 4 (not after a boss, unless the link opens that floor); &fork=growl,chains picks the doors: growl, gold, chains, light, silence (src/fork.ts)
export const askedBoss = practising ? (params.get('boss') ?? '') : ''; // &boss=monk,queen: these take the usual boss's place on their floors, 9, 12 and 15 (monk, queen, wyrm) (src/foes.ts)
export const askedRelics = practising ? (params.get('relics') ?? '') : ''; // &relics=ram,magnet: hold these (src/relics.ts)
export const askedClass = practising ? (params.get('class') ?? null) : null; // &class=gravecaller: play that class (src/calling.ts); &class: pick one before the floor starts; &class=none: no class
export const askedPerks = practising ? (params.get('perks') ?? '') : ''; // &perks=breather:2,map:2: own these upgrades too, each bought that many times (the keys in src/upgrades.ts)
export const askedBoons = practising && params.has('boons'); // &boons: every spell at the highest rank, and boons to pick

export const askedFirst = practising && params.has('first'); // &first: every boss counts as one you've never beaten, so the first you beat ends the run (src/firstWins.ts)
export const askedHome = practising && params.has('home'); // &home: a death is followed by the way home, as in a real run (src/homeLines.ts)
export const askedCards = practising && params.has('cards'); // &cards: nothing has been met yet, so every first-meeting card shows once more (src/bestiary.ts)
export const askedFriend = practising ? (['petra', 'moose', 'gibbz'].find((f) => params.has(f)) ?? null) : null; // &petra: she waits on every floor from 7; &moose: he does on every floor from 13; &gibbz: from 19 (src/friend.ts)
export const askedHero = practising ? params.get('hero') : null; // &hero=petra: who you play, rescued or not (src/heroes.ts)
export const askedJoin = practising ? params.get('join') : null; // &join=fojo: that hero is one deed short of joining, joined already or not (src/deeds.ts)
export const askedTell = practising ? params.get('tell') : null; // &tell=petra: what that hero says as they join, before the floor starts (src/practice.ts). Never Wick
export const askedMode = practising ? params.get('level') : null; // &level=chilling or locking: the difficulty (src/difficulty.ts)
export const askedSeed = practising && /^\d{1,10}$/.test(params.get('seed') ?? '') ? Number(params.get('seed')) : 0; // &seed=1234567890: that exact floor, with the difficulty and everyone it had (src/seed.ts). Only for the floor in the link
export const askedFuse = practising ? params.get('fuse') : null; // &fuse: the Twins are on every floor from 11, and you hold a pair they can fuse; &fuse=shatter: you hold that fused spell already; &fuse=gift or new: nothing to fuse, so they give a rank or a new spell

export const askedTinker = practising ? params.get('tinker') : null; // &tinker: the Tinker is on every floor from 5 to 9, and you hold two pairs she can fuse; &tinker=shatter: that pair is one of them; &tinker=none: you hold no pair (src/fusion.ts)

const FRESH_KEY = 'mm.fresh'; // which of the times everyone started over this browser has had
const FRESH = 'spells';
const BEFORE_KEY = 'mm.before'; // a backup code of what that erased

const KEEP = ['mm.sound', 'mm.music', 'mm.shake', FRESH_KEY, STAMP_KEY]; // how the phone is set up, not how you've played

/** Erases everything the game has saved but those, so it's as a new player finds it. Reload the page straight after: some of it is also held in memory. */
export function eraseAll() {
  if (practising) return;
  // By prefix, so a key added later is erased too. Other pages of the same site keep theirs.
  for (const key of Object.keys(localStorage)) if (key.startsWith('mm.') && !KEEP.includes(key)) localStorage.removeItem(key);
  changed(); // so the copy is the older one, even if the reload comes before it's erased too
}

/** Everyone starts over from nothing, once in each browser: Matt's choice, when spells began to be unlocked. `code` makes the backup code that's
 *  kept from before (`bring back` in the restore box). True if something was erased, and then the page has to be reloaded. */
export function startAfresh(code: () => string) {
  if (practising || localStorage.getItem(FRESH_KEY) === FRESH) return false;
  const played = Object.keys(localStorage).some((key) => key.startsWith('mm.') && !KEEP.includes(key));
  if (played) {
    let was = '';
    try {
      was = code();
    } catch {
      // What's there can't be read, so there's nothing to keep.
    }
    eraseAll();
    if (was) localStorage.setItem(BEFORE_KEY, was);
  }
  localStorage.setItem(FRESH_KEY, FRESH);
  return played;
}
export const codeFromBefore = () => localStorage.getItem(BEFORE_KEY) ?? '';

const memory = new Map<string, string | null>(); // null: deleted

export const store = {
  get: (key: string) => (memory.has(key) ? memory.get(key)! : localStorage.getItem(key)),
  set(key: string, value: string) {
    if (practising) memory.set(key, value);
    else {
      localStorage.setItem(key, value);
      changed();
    }
  },
  remove(key: string) {
    if (practising) memory.set(key, null);
    else {
      localStorage.removeItem(key);
      changed();
    }
  },
};
