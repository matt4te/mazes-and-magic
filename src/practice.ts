// Practice: open the game with ?floor=14 to start on that floor, for trying things out. Add &spells=ward,thorns to hold those spells, at the rank trios need, &goblin to meet the treasure goblin on every floor, &hoard for the same with his hoard behind every catch, &boons to start with every spell at rank 5 and boons to pick, &runesmith to meet the Runesmith on every floor from 10, &runes to have a rune on each spell (&runes=deep for deep ones, &runes=echo for that one on all), &vault to find a locked vault on each of those, &arena for a fake one, &outcast (or &outcast=ratRace, for one of his games) to get the Outcast's offer at the start of every floor from 2, and &champion (or &champion=fast, split or shield) for a champion on every floor, and &strange (or &strange=dark) to make every floor from 4 a strange one, with the twists of that depth unless you name one, and &fuse to meet the Twins on every floor from 11 with pairs they can fuse (&fuse=shatter: with that one already fused; &fuse=gift or &fuse=new: with nothing to fuse yet, so they give a rank or a new spell). &tinker puts the Tinker on every floor from 5 to 9 with two pairs she can fuse (&tinker=shatter: that one is one of them; &tinker=none: no pair). &petra puts Petra on every floor from 7, and &moose puts Moose on every floor from 13, and &gibbz puts Gibbz on every floor from 19. &hero=petra plays as her, rescued or not. &tell=petra shows her story first, as when she joins (anyone's but Wick's). &relics=ram,magnet holds those relics (src/relics.ts); without it you have what that depth gives, at random, and pick one yourself on floors 2, 7, 13 and 19. &fork splits the stairs before every floor from 4, and &fork=growl,chains picks the doors (growl, gold, chains, light, silence). &cards shows the first-meeting cards, as if you'd met nobody. &first makes the first boss you beat end the run, as a first win does. &home shows who drags you home after a death, as a real run does. &boss=monk,queen,wyrm puts those bosses on their floors (9, 12, 15) and among the Evil Wizard's shapes. &seed=1234567890 opens one exact floor (src/seed.ts), with random spells unless you ask for some. &level=chilling or locking picks the difficulty. Nothing you do there is kept (see src/store.ts).
import Phaser from 'phaser';
import { LAST_FLOOR } from './battle';
import { trimCharges } from './boons';
import { ASKED_JOIN, deedInfo } from './deeds';
import { splitStairs } from './fork';
import { fuse, FUSIONS, TINKER_LAST, TINKER_RANK } from './fusion';
import { applyCard, newRun, nextCards, Run, seatGuests, SPECIALS_FROM } from './run';
import { Calling, CALLINGS, newCalling } from './calling';
import { dealRelics, relicFloors, RELICS, relicsBy, takeRelic } from './relics';
import { carve, isDeep, RUNES, runeTargets } from './runes';
import { guestsIn } from './seed';
import { isSpirit } from './spirit';
import { Known, MAX_RANK, NO_CHARGES, pairsWith, slotsBy, SPELLS, START_SPELLS, TRIO_RANK } from './spells';
import { askedClass, askedArena, askedBoons, askedBoss, askedCards, askedChampion, askedChest, askedFirst, askedFloor, askedFork, askedFuse, askedGoblin, askedHoard, askedHome, askedFriend, askedHero, askedJoin, askedMode, askedOutcast, askedPerks, askedRelics, askedRunes, askedSeed, askedSmith, askedSpells, askedSpirit, askedStrange, askedTell, askedTinker, askedVault, practising, store } from './store';
import { cleanPerks, OWNED_KEY, ownedPerks } from './upgrades';

const CARDS_PER_FLOOR = 2 / 3; // level-ups to start with, a little short of what a full run gives
const CHARGES = 2; // of each spell
const BOON_PICKS = 4; // for &boons
const GOLD = 15; // enough to try the shop on any floor
const GOLD_DEEP = 35; // and once the trader has his specials
const GOLD_SMITH = 99; // for &runesmith

const MOST = slotsBy(LAST_FLOOR); // spells you can ever hold

let floor = askedFloor; // the one you're on

// The spells the link asks for, then the usual ones until there are four. Null if it asks for none.
function askedLoadout(): Known[] | null {
  const asked = SPELLS.map((s) => s.key).filter((key) => askedSpells.toLowerCase().replace('possess', 'tame').split(',').includes(key));
  if (!asked.length) return null;
  const fill = START_SPELLS.map((k) => k.key).filter((key) => !asked.includes(key));
  return [...asked, ...fill.slice(0, Math.max(0, START_SPELLS.length - asked.length))].slice(0, MOST).map((key) => ({ key, rank: asked.includes(key) ? TRIO_RANK : 1 }));
}

// For &fuse: two pairs at random, or the two halves of the one it names.
const FUSED = FUSIONS.find((f) => f.pair.toLowerCase() === askedFuse?.toLowerCase());
// As many spells as you can hold, none of which pair up.
function loners() {
  const held: Known[] = [];
  for (const { key } of Phaser.Utils.Array.Shuffle([...SPELLS])) if (held.length < MOST && !pairsWith(held, key).length) held.push({ key, rank: 1 });
  return held.map((k) => k.key);
}

const GIFT = askedFuse?.toLowerCase(); // 'gift': pairs that aren't ready. 'new': no pair at all
function fuseLoadout(): Known[] {
  return GIFT === 'new' ? loners().map((key) => ({ key, rank: 1 })) : twoPairs(FUSED);
}

function twoPairs(named?: (typeof FUSIONS)[number]): Known[] {
  const [first, ...rest] = named ? [named] : Phaser.Utils.Array.Shuffle([...FUSIONS]);
  const other = rest.find((f) => ![f.key, f.with].some((s) => s === first.key || s === first.with));
  const keys = [first.key, first.with, ...(other ? [other.key, other.with] : START_SPELLS.map((k) => k.key).filter((s) => s !== first.key && s !== first.with).slice(0, 2))];
  return keys.map((key) => ({ key, rank: MAX_RANK }));
}

// For &tinker: two pairs at rank 2, one of them the pair it names, or with &tinker=none no pair at all.
function tinkerLoadout(level: number): Known[] {
  const named = FUSIONS.find((f) => f.pair.toLowerCase() === askedTinker?.toLowerCase());
  const keys = askedTinker === 'none' ? loners().slice(0, slotsBy(level - 1)) : twoPairs(named).map((k) => k.key);
  return keys.map((key) => ({ key, rank: TINKER_RANK }));
}

// For &runes: the one it names on every spell that can have it, or else each in turn, as far as they go.
function giveRunes(run: Run) {
  const named = RUNES.find((r) => r.key === askedRunes?.toLowerCase())?.key;
  const deep = askedRunes?.toLowerCase() === 'deep';
  run.spells.forEach(({ key }, i) => {
    const turn = RUNES.map((_, j) => RUNES[(i + j) % RUNES.length].key);
    const rune = (named ? [named] : turn).find((r) => runeTargets(r, run.spells, run.runes).includes(key));
    if (!rune) return;
    carve(run, rune, key);
    if (deep && !isDeep(run.runes[key])) carve(run, rune, key);
  });
}

/** A run as if you'd played your way to this floor, with its level-ups already picked at random. */
export function practiceRun(at = floor): Run {
  if (askedPerks) {
    const asked = Object.fromEntries(askedPerks.split(',').map((p) => p.split(':')).map(([key, n = '1']) => [key, Number(n)]));
    store.set(OWNED_KEY, JSON.stringify(cleanPerks({ ...ownedPerks(), ...asked }))); // only in memory, like all of practice
  }
  const level = Phaser.Math.Clamp(at, 1, LAST_FLOOR);
  const seed = level === askedFloor ? askedSeed : 0;
  const run = newRun({ floor: level, cards: Math.round((level - 1) * CARDS_PER_FLOOR), slots: slotsBy(level - 1) - START_SPELLS.length }, seed ? guestsIn(seed).mode : undefined);
  if (seed) seatGuests(run, seed);
  const loadout = askedLoadout() ?? (askedTinker !== null && level <= TINKER_LAST ? tinkerLoadout(level) : askedFuse === null ? null : fuseLoadout());
  if (loadout) {
    run.slotPicks = Math.max(0, run.slotPicks + START_SPELLS.length - loadout.length);
    run.spells = loadout;
    run.charges = { ...NO_CHARGES };
  }
  // The class the link asks for, or a random one if you'd have picked it floors ago.
  const wanted = askedClass?.toLowerCase();
  const job = CALLINGS.find((c) => c.name.toLowerCase() === wanted)?.key ?? (wanted === undefined && level > 1 ? (Phaser.Utils.Array.GetRandom(CALLINGS).key as Calling) : null);
  run.calling = { ...newCalling(!job && wanted !== 'none'), key: job };
  // The relics the link asks for, or those you'd have by now, at random. On a floor where you pick one, that pick is yours.
  if (isSpirit(askedSpirit)) run.spirit = askedSpirit;
  const relics = RELICS.map((r) => r.key).filter((key) => askedRelics.toLowerCase().split(',').includes(key));
  if (relics.length) for (const key of relics) takeRelic(run, key);
  else for (let left = relicsBy(run) - (relicFloors(run).includes(level) ? 1 : 0); left > 0; left--) takeRelic(run, dealRelics(run.relics, run.perks)[0]);
  if (relics.length) run.relicTurns = relicsBy(run);
  while (run.slotPicks + run.picks > 0) {
    nextCards(run);
    applyCard(run, run.cards.find((c) => c.kind !== 'new') ?? null);
  }
  if (askedBoons || askedFuse !== null) {
    run.spells.forEach((k, i) => (k.rank = askedBoons ? MAX_RANK : GIFT === 'gift' ? [5, 4, 4, 3][i] ?? 2 : GIFT === 'new' ? 3 : MAX_RANK));
    if (askedBoons) run.picks = BOON_PICKS;
  }
  if (askedRunes !== null) giveRunes(run);
  if (FUSED) fuse(run, FUSED.pair);
  for (const { key } of run.spells) run.charges[key] = Math.max(run.charges[key], CHARGES);
  trimCharges(run);
  nextCards(run);
  run.gold = Math.max(run.gold, askedSmith ? GOLD_SMITH : level >= SPECIALS_FROM ? GOLD_DEEP : GOLD);
  if (askedFork !== null) splitStairs(run);
  run.perks.bell = 1; // to try it before paying for it
  if (ASKED_JOIN && deedInfo(ASKED_JOIN).deed === 'heals') {
    // One deed short, so give them a heart to heal and something to do it with.
    run.hearts = Math.max(1, run.hearts - 1);
    run.bag = ['heart'];
  }
  return run;
}

/** Keeps the address in step, so a reload brings you back to this floor. */
export function practiceAt(level: number) {
  if (!practising) return;
  floor = level;
  history.replaceState(null, '', `?floor=${level}${askedClass !== null ? `&class=${encodeURIComponent(askedClass)}` : ''}${askedPerks ? `&perks=${encodeURIComponent(askedPerks)}` : ''}${askedSeed && level === askedFloor ? `&seed=${askedSeed}` : ''}${askedTell && level === askedFloor ? `&tell=${encodeURIComponent(askedTell)}` : ''}${askedSpells ? `&spells=${encodeURIComponent(askedSpells)}` : ''}${askedSpirit ? `&spirit=${encodeURIComponent(askedSpirit)}` : ''}${askedHoard ? '&hoard' : askedGoblin ? '&goblin' : ''}${askedBoons ? '&boons' : ''}${askedSmith ? '&runesmith' : ''}${askedRunes === null ? '' : askedRunes ? `&runes=${encodeURIComponent(askedRunes)}` : '&runes'}${askedVault ? '&vault' : ''}${askedArena ? '&arena' : ''}${askedOutcast === null ? '' : askedOutcast ? `&outcast=${encodeURIComponent(askedOutcast)}` : '&outcast'}${askedFriend ? `&${askedFriend}` : ''}${askedHero === null ? '' : `&hero=${encodeURIComponent(askedHero)}`}${askedJoin === null ? '' : `&join=${encodeURIComponent(askedJoin)}`}${askedRelics ? `&relics=${encodeURIComponent(askedRelics)}` : ''}${askedBoss ? `&boss=${encodeURIComponent(askedBoss)}` : ''}${askedCards ? '&cards' : ''}${askedFirst ? '&first' : ''}${askedHome ? '&home' : ''}${askedMode === null ? '' : `&level=${encodeURIComponent(askedMode)}`}${askedChampion === null ? '' : askedChampion ? `&champion=${encodeURIComponent(askedChampion)}` : '&champion'}${askedChest === null ? '' : askedChest ? `&chest=${encodeURIComponent(askedChest)}` : '&chest'}${askedStrange === null ? '' : askedStrange ? `&strange=${encodeURIComponent(askedStrange)}` : '&strange'}${askedFork === null ? '' : askedFork ? `&fork=${encodeURIComponent(askedFork)}` : '&fork'}${askedFuse === null ? '' : askedFuse ? `&fuse=${encodeURIComponent(askedFuse)}` : '&fuse'}${askedTinker === null ? '' : askedTinker ? `&tinker=${encodeURIComponent(askedTinker)}` : '&tinker'}`);
}

/** To the title screen. From practice that means reloading without the link, which brings your real progress back. */
export function quitToTitle(scene: Phaser.Scene) {
  if (practising) location.assign(location.pathname);
  else scene.scene.start('TitleScene');
}

/** A label above the game, on every screen, so practice is never mistaken for a real run. */
export function showPracticeLabel() {
  const label = document.createElement('div');
  label.textContent = 'PRACTICE · nothing is saved';
  label.style.cssText = 'position:fixed;top:env(safe-area-inset-top);left:50%;transform:translateX(-50%);padding:2px 10px;border-radius:0 0 8px 8px;background:#ffd166;color:#14101f;font:bold 11px sans-serif;white-space:nowrap;pointer-events:none;z-index:1';
  document.body.append(label);
}
