// Whether the Phase 10 mode is open to the player, and whether they've seen it open (docs/ENDGAME_SPOILERS.md).
import type { Theme } from './music';
import { wins } from './run';
import { practising, store } from './store';

/** Turn this on when the mode has something to play (Phase 10, step 3). Until then a win changes nothing, and is remembered. */
const READY = false;
const DEV_KEY = 'mm.devDeep'; // 'on' opens it in a dev build, whatever READY says

const ready = READY || (import.meta.env.DEV && localStorage.getItem(DEV_KEY) === 'on');

/** Never in practice, whose link can reach the wizard. */
export const unlocked = () => ready && !practising && wins() > 0;

const SEEN_KEY = 'mm.unlockSeen'; // not in the backup code: a new device may as well show it again
export const unlockSeen = () => store.get(SEEN_KEY) === 'yes';
export const sawUnlock = () => store.set(SEEN_KEY, 'yes');
/** Earned, but not shown yet. */
export const unlockWaiting = () => unlocked() && !unlockSeen();

/** What plays on the title screen and the upgrade board. */
export const titleMusic = (): Theme => (unlocked() ? 'waking' : 'title');
