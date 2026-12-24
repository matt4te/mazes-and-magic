// The two lost heroes: which floor each waits on, and every word they say (approved by Matt). Lead one back to the stairs you came in by
// and they join the portraits on the title screen. No Phaser here; how they follow you is in MazeScene, and their talk in src/friendMenu.ts.
import { DEEP_FIRST, DEEP_LAST, LAST_FLOOR } from './battle';
import { askedMoose, store } from './store';

export type Friend = 'moose' | 'wick'; // also the key of their sprite, and of the hero they become
export const FRIENDS: Friend[] = ['moose', 'wick'];

/** The floor they wait on this run. 0: nobody, because they're rescued already, or were scared off. */
export type FriendSpot = { floor: number };

const MOOSE_FROM = 17; // the first floor with a full-size maze

type FriendInfo = {
  name: string;
  color: number;
  text: string;
  arrive: string; // hints
  sight: string;
  talk: string; // what they say, with a line break
  again: string; // the same, once you've said "Not now"
  rule: string;
  later: string; // "Not now"
  follow: string;
  scared: string;
  leave: string; // you took the exit or a ladder with them behind you
  bye: string; // said at the entrance
  gone: string;
  sounds: { near: 'meow' | 'hum'; scared: 'hiss' | 'shriek'; bye: 'purr' | 'giggle' };
};

const INFO: Record<Friend, FriendInfo> = {
  moose: {
    name: 'Moose',
    color: 0x5a86f0,
    text: '#ffcf9a',
    arrive: 'Somewhere on this floor, a cat is complaining...',
    sight: 'A cat in a wizard hat? Glide into him',
    talk: '"I\'m not lost. I\'m exploring.\nBut you may walk me out."',
    again: '"Oh, you again. Ready now?"',
    rule: 'Lead Moose back to the stairs where you came in. If a monster touches him, he\'ll bolt.',
    later: '"Fine. I was about to nap anyway."',
    follow: 'Moose follows, at his own pace',
    scared: 'Moose hisses and bolts! Maybe next run',
    leave: 'Moose won\'t go any deeper. Maybe next run',
    bye: '"I knew the way all along.\nYou did well, though. For a human."',
    gone: 'Moose trots off, tail high',
    sounds: { near: 'meow', scared: 'hiss', bye: 'purr' },
  },
  wick: {
    name: 'Wick',
    color: 0xff5ad0,
    text: '#ffb0ea',
    arrive: 'Someone on this floor is humming, badly...',
    sight: 'A demon! He\'s... waving? Glide into him',
    talk: '"Oh good, a visitor! I\'m Wick.\nI\'m no good at being evil. Can I come with you?"',
    again: '"You came back! Nobody comes back!"',
    rule: 'Lead Wick back to where you came in. If a monster touches him, he\'ll flee.',
    later: '"No rush! I\'ll practice my scowl."',
    follow: 'Wick skips along behind you',
    scared: 'Wick shrieks and runs! Maybe next run',
    leave: 'Wick won\'t go any deeper. Maybe next run',
    bye: '"Is that the way out? It\'s so bright!\nI\'m going to be so nice to everyone."',
    gone: 'Wick waves until he\'s out of sight',
    sounds: { near: 'hum', scared: 'shriek', bye: 'giggle' },
  },
};
export const friendInfo = (who: Friend) => INFO[who];
export const friendOf = (deep: boolean): Friend => (deep ? 'wick' : 'moose');

export const RESCUED_KEY = 'mm.rescued'; // who you've led out, for good
export const rescued = () => FRIENDS.filter((f) => (store.get(RESCUED_KEY) ?? '').split(',').includes(f));
export const rescue = (who: Friend) => store.set(RESCUED_KEY, FRIENDS.filter((f) => f === who || rescued().includes(f)).join(','));

const WELCOMED_KEY = 'mm.welcomed'; // who has already walked in on the title screen. Not in the backup code: a new device may as well show it again
const welcomed = () => (store.get(WELCOMED_KEY) ?? '').split(',');
/** The rescued heroes the title screen hasn't shown yet. */
export const newcomers = () => rescued().filter((f) => !welcomed().includes(f));
export const welcome = (who: Friend) => store.set(WELCOMED_KEY, [...welcomed().filter(Boolean), who].join(','));
/** Back to being lost. */
export function forgetFriend(who: Friend) {
  store.set(RESCUED_KEY, rescued().filter((f) => f !== who).join(','));
  store.set(WELCOMED_KEY, welcomed().filter((f) => f && f !== who).join(','));
}

/** The floor for this run: kept from the save, or rolled among those still ahead. `level` is the first it may be. */
export function friendFor(level: number, was: FriendSpot | undefined, deep = false): FriendSpot {
  if (askedMoose && !deep) return { floor: level >= MOOSE_FROM && level <= LAST_FLOOR ? level : 0 };
  if (deep) return { floor: 0 }; // Wick isn't ready yet
  if (rescued().includes(friendOf(deep))) return { floor: 0 };
  if (was) return { floor: Math.max(0, Math.floor(Number(was.floor)) || 0) };
  const from = Math.max(level, deep ? DEEP_FIRST : MOOSE_FROM);
  const to = deep ? DEEP_LAST : LAST_FLOOR;
  return { floor: from > to ? 0 : from + Math.floor(Math.random() * (to - from + 1)) };
}
