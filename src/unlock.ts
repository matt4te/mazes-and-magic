// Whether the Phase 10 mode is open to the player, and whether they've seen it open (docs/ENDGAME_SPOILERS.md).
import type { Theme } from './music';
import { forgetDeep } from './bestiary';
import { forgetFriend } from './friend';
import { deepWins, forgetWinRecords, wins } from './run';
import { Hero, savedHero, starKey } from './sprites';
import { practising, store } from './store';
import type { HallState } from './titleArt';

/** Never in practice, whose link can reach the wizard. */
export const unlocked = () => !practising && wins() > 0;

const SEEN_KEY = 'mm.unlockSeen'; // not in the backup code: a new device may as well show it again
export const unlockSeen = () => store.get(SEEN_KEY) === 'yes';
export const sawUnlock = () => store.set(SEEN_KEY, 'yes');
/** The mode has been beaten too: the title screen's hall is whole again, and heroes can wear starlight. */
export const healed = () => unlocked() && deepWins() > 0;
/** Earned, but not shown yet. A backup code can bring back a hall that's already healed. */
export const unlockWaiting = () => unlocked() && !unlockSeen() && !healed();

const MET_KEY = 'mm.met'; // not in the backup code either: only the title screen's walkers use it
/** The monsters met below floor 24, which may then wander through the title screen. */
export const met = () => (unlocked() ? (store.get(MET_KEY) ?? '').split(',').filter(Boolean) : []);
export const meet = (kind: string) => {
  const all = (store.get(MET_KEY) ?? '').split(',').filter(Boolean);
  if (!all.includes(kind)) store.set(MET_KEY, [...all, kind].join(','));
};

/** What plays on the title screen and the upgrade board. */
export const titleMusic = (): Theme => (healed() ? 'dawn' : unlocked() ? 'waking' : 'title');
export const hallState = (): HallState => (healed() ? 'dawn' : unlocked() ? 'split' : 'whole');

// ---- Starlit heroes: looks only, for having beaten the mode ----

const STARLIT_KEY = 'mm.starlit'; // a setting, like the hero, so it isn't in the store or the backup code
export const starlit = () => deepWins() > 0 && localStorage.getItem(STARLIT_KEY) === 'on';
export const wearStarlight = (on: boolean) => localStorage.setItem(STARLIT_KEY, on ? 'on' : 'off');
/** The texture of the hero you play, in the look you chose. */
export const heroLook = (hero: Hero = savedHero()) => (starlit() ? starKey(hero) : hero);

/** Forgets every win and all that winning opened, so it can all be earned and seen again. A backup code from before brings it back. */
export function forgetWins() {
  forgetWinRecords();
  forgetDeep(); // after it, since that ends a run, which counts its kills
  store.remove(SEEN_KEY);
  store.remove(MET_KEY);
  localStorage.removeItem(STARLIT_KEY);
  forgetFriend('wick'); // only a win lets you reach him
}
