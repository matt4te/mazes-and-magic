// Whether the Phase 10 mode is open to the player, and whether they've seen it open (docs/ENDGAME_SPOILERS.md).
import type { Theme } from './music';
import { wins } from './run';
import { practising, store } from './store';

/** Never in practice, whose link can reach the wizard. */
export const unlocked = () => !practising && wins() > 0;

const SEEN_KEY = 'mm.unlockSeen'; // not in the backup code: a new device may as well show it again
export const unlockSeen = () => store.get(SEEN_KEY) === 'yes';
export const sawUnlock = () => store.set(SEEN_KEY, 'yes');
/** Earned, but not shown yet. */
export const unlockWaiting = () => unlocked() && !unlockSeen();

const MET_KEY = 'mm.met'; // not in the backup code either: only the title screen's walkers use it
/** The monsters met below floor 24, which may then wander through the title screen. */
export const met = () => (unlocked() ? (store.get(MET_KEY) ?? '').split(',').filter(Boolean) : []);
export const meet = (kind: string) => {
  const all = (store.get(MET_KEY) ?? '').split(',').filter(Boolean);
  if (!all.includes(kind)) store.set(MET_KEY, [...all, kind].join(','));
};

/** What plays on the title screen and the upgrade board. */
export const titleMusic = (): Theme => (unlocked() ? 'waking' : 'title');
