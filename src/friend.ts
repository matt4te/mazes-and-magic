// The lost heroes: which floor each waits on, and every word they say (approved by Matt). Lead one back to the stairs you came in by, or keep up
// with one who leads you to the exit, and they join the portraits on the title screen. No Phaser here; how they follow you is in MazeScene, their talk in src/friendMenu.ts, and the story they tell once they're safe in src/introduce.ts.
import { DEEP_FIRST, DEEP_LAST, LAST_FLOOR } from './battle';
import { askedFriend, practising, store } from './store';

export type Friend = 'petra' | 'moose' | 'gibbz' | 'wick'; // also the key of their sprite, and of the hero they become
export const FRIENDS: Friend[] = ['petra', 'moose', 'gibbz', 'wick']; // the order they're found in, and stand in on the title screen

/** The floor they wait on this run. 0: nobody, because they're rescued already, or were scared off. */
export type FriendSpot = { floor: number; who: Friend };

// The floors each may be on. One hero a run, and the next only turns up once the one before is safe.
const FLOORS: Record<Friend, [number, number]> = { petra: [7, 12], moose: [13, 18], gibbz: [19, LAST_FLOOR], wick: [DEEP_FIRST, DEEP_LAST] };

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
  down: string; // you're about to go down without them: by the exit or a ladder, or only a ladder for one who leads
  leave: string; // you took the exit or a ladder with them behind you
  line: string[]; // said once they're safe, a box and a tap to each (introduce() in src/introduce.ts): who they are, why they were down here, and why they'll come along
  gone: string;
  leads?: { lag: string }; // she takes you to the exit, instead of following you to the stairs, and says this when you fall behind
  shell?: { sprite: string; hides: string; sound: 'tuck' }; // the first touch only sends him into hiding, and shows this
  perk: string; // what they do, in one line: see src/heroes.ts
  note: string; // how they play: shown the first time you pick them, and in the help once they're rescued
  sounds: { near: 'smash' | 'meow' | 'plod' | 'hum'; scared: 'farSmash' | 'hiss' | 'huff' | 'shriek'; bye: 'cheer' | 'purr' | 'yawn' | 'giggle' };
};

const INFO: Record<Friend, FriendInfo> = {
  petra: {
    name: 'Petra',
    color: 0xff5fb0,
    text: '#ffa6d6',
    arrive: 'Something on this floor is getting smashed...',
    sight: 'A princess with a giant hammer? Glide into her',
    talk: '"I\'m Princess Petra.\nI\'m not lost, I\'m busy.\nThe exit\'s this way. Try to keep up!"',
    again: '"There you are! Ready to run?"',
    rule: 'Follow Petra to the exit. Lose sight of her for 5 seconds and she\'s gone.',
    later: '"Fine. I\'ll find something to hit."',
    follow: 'Petra charges! Stay close',
    scared: 'Petra is long gone. Maybe next run',
    down: '"A ladder? Boring!\nThe exit\'s this way!"',
    leave: 'You left Petra behind. Maybe next run',
    line: [
      '"When the sun went out, the whole castle hid under their beds. I went looking for a bigger hammer."',
      '"Father\'s knights all came back with scars. So I left him a note: \'Gone to get the sun. Back by breakfast.\'"',
      '"There hasn\'t been a breakfast since. I\'ve smashed eleven doors and an ogre! It\'s been wonderful. A bit lonely, though."',
      '"You kept up! Nobody ever keeps up.\nNext time, I\'m coming with you."',
    ],
    gone: 'Petra kicks the door open and marches out',
    leads: { lag: '"Keep up!"' },
    perk: 'Her own swing is three times as strong, and she glides into monsters unhurt.',
    note: 'In fights, her own swing is three times as strong, but her spells do 20% less damage. They also hold two fewer charges. She glides into goblins, rogues and her double unhurt, and rats can\'t rob her. Her first hit stuns an ogre, and the second fells it. What walks into her still hurts, though.',
    sounds: { near: 'smash', scared: 'farSmash', bye: 'cheer' },
  },
  moose: {
    name: 'Moose',
    color: 0x5a86f0,
    text: '#ffcf9a',
    arrive: 'Somewhere on this floor, a cat is complaining...',
    sight: 'A cat in a wizard hat? Glide into him',
    talk: '"I\'m not freaking even lost.\nI\'m exploring. But you can\nfreaking even walk me out."',
    again: '"Oh, you again.\nAre you freaking even ready?"',
    rule: 'Lead Moose back to the stairs where you came in. If a monster touches him, he\'ll bolt.',
    later: '"Fine. I didn\'t freaking even want to go.\nIt\'s stinking nap time."',
    follow: 'Moose follows, at his own pace',
    scared: 'Moose hisses and bolts! Maybe next run',
    down: '"That\'s freaking even down! I said out.\nYou\'re not freaking even leaving me here, are you?"',
    leave: 'Moose won\'t go any deeper. Maybe next run',
    line: [
      '"I didn\'t freaking even need your help.\nYou did okay, though.\nFor a stinking human."',
      '"There was a patch of sun on my windowsill. Every freaking even morning. Mine."',
      '"Then some stinking wizard freaking even took it! We\'re not even related. I came down to complain, and stayed for the stinking even rats."',
      '"I want my freaking even patch back. I can\'t freaking even. You hold the stinking lantern."',
    ],
    gone: 'Moose trots off, tail high',
    perk: 'Rats freeze in fear when they see him, and pay 1 extra gold.',
    note: 'Rats freeze in fear when they see him. They can\'t hurt him or take his gold, and each one he catches pays 1 extra. He still complains.',
    sounds: { near: 'meow', scared: 'hiss', bye: 'purr' },
  },
  gibbz: {
    name: 'Gibbz',
    color: 0x6fa050,
    text: '#b6e08c',
    arrive: 'Something on this floor is moving very, very slowly...',
    sight: 'A turtle in a wizard hat? Glide into him',
    talk: '"I came in with the first heroes.\nI\'m nearly at the stairs."',
    again: '"Back already? You\'re very fast."',
    rule: 'Lead Gibbz back to where you came in. One touch sends him into his shell. A second, and he\'s gone.',
    later: '"Take your time. I do."',
    follow: 'Gibbz follows. He calls this running',
    scared: 'Gibbz has had enough, and slips away! Maybe next run',
    down: '"That\'s the wrong way.\nI may be slow, but I noticed."',
    leave: 'Gibbz won\'t go any deeper. Maybe next run',
    line: [
      '"Out already? What a rush.\nI may need a nap."',
      '"When the dawn was stolen, the first heroes ran in to get it back. I ran too. I lost sight of them at the door."',
      '"Later they all came running back, covered in scars. \'Turn around, Gibbz!\' they said. But I\'d only just got going."',
      '"Somebody still has to bring back the morning. Let\'s go together this time. Not too fast."',
    ],
    gone: 'Gibbz sets off up the hall. He\'ll be a while',
    shell: { sprite: 'gibbzShell', hides: 'Gibbz hides in his shell! One more touch and he\'s gone', sound: 'tuck' },
    perk: 'His shell takes the first hit in every boss fight, and one from a monster on each floor if he\'s standing still.',
    note: 'In every boss fight, his shell takes the first hit. Once on each floor, it also takes a hit from a monster, if he\'s standing still. He says he planned it that way.',
    sounds: { near: 'plod', scared: 'huff', bye: 'yawn' },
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
    down: '"Oh. You\'re going down?\nI was going to be so good at leaving."',
    leave: 'Wick won\'t go any deeper. Maybe next run',
    line: [
      '"You walked me all the way here! Where I\'m from, \'walking someone out\' means something much worse."',
      '"My job was to scare people away. I did the scowl and everything! But then they\'d leave, and it got so quiet."',
      '"You\'re the first one who stayed. So I\'m on your side now. I made you a card, but it caught fire."',
      '"Is that the way out? It\'s so bright!\nI\'m going to be so nice to everyone."',
    ],
    gone: 'Wick waves until he\'s out of sight',
    perk: 'The first monster to spot him on each floor becomes his friend.',
    note: 'On each floor, the first monster to spot him becomes his friend. It wanders about until he leaves, and never hurts him. He waves back.',
    sounds: { near: 'hum', scared: 'shriek', bye: 'giggle' },
  },
};
export const friendInfo = (who: Friend) => INFO[who];
/** Whose stretch of the dungeon this floor is in, for one opened from its seed alone. */
export const friendOn = (floor: number, deep: boolean): Friend => (deep ? 'wick' : floor < FLOORS.moose[0] ? 'petra' : floor < FLOORS.gibbz[0] ? 'moose' : 'gibbz');

export const RESCUED_KEY = 'mm.rescued'; // who you've led out, for good
export const rescued = () => FRIENDS.filter((f) => (store.get(RESCUED_KEY) ?? '').split(',').includes(f));
export function rescue(who: Friend) {
  if (rescued().includes(who)) return;
  store.set(RESCUED_KEY, FRIENDS.filter((f) => f === who || rescued().includes(f)).join(','));
  noteOrder(who);
}

const ORDER_KEY = 'mm.order'; // everyone who has joined, whether by a rescue or after a boss: the newest last. The title screen's pages go by it
export const keptOrder = () => (store.get(ORDER_KEY) ?? '').split(',').filter(Boolean);
export const keepOrder = (all: string[]) => store.set(ORDER_KEY, all.join(','));
/** Someone has just joined. */
export const noteOrder = (who: string) => keepOrder([...keptOrder().filter((h) => h !== who), who]);

export const WELCOMED_KEY = 'mm.welcomed'; // who has already walked in on the title screen. Not in the backup code: a new device may as well show it again
export const welcomed = () => (store.get(WELCOMED_KEY) ?? '').split(',');
export const welcome = (who: string) => store.set(WELCOMED_KEY, [...welcomed().filter(Boolean), who].join(','));
/** Back to being lost. */
export function forgetFriend(who: Friend) {
  store.set(RESCUED_KEY, rescued().filter((f) => f !== who).join(','));
  store.set(WELCOMED_KEY, welcomed().filter((f) => f && f !== who).join(','));
  keepOrder(keptOrder().filter((h) => h !== who));
}

/** The hero for this run, and their floor: kept from the save, or rolled among those still ahead. `level` is the first it may be. */
export function friendFor(level: number, was: Partial<FriendSpot> | undefined, deep = false): FriendSpot {
  const asked = FRIENDS.find((f) => f === askedFriend);
  if (asked && !deep) return { who: asked, floor: level >= FLOORS[asked][0] && level <= LAST_FLOOR ? level : 0 };
  const next = deep ? 'wick' : (FRIENDS.find((f) => f !== 'wick' && !rescued().includes(f)) ?? 'moose');
  const who = was ? (was.who ?? (deep ? 'wick' : 'moose')) : next; // saves from when there was only Moose don't say
  if (rescued().includes(who)) return { who, floor: 0 };
  // A save from before the order was set, or from before the heroes started over, can hold one whose turn it isn't. Not on this floor, which is already made.
  const skipped = was && !deep && !practising && who !== next && Number(was.floor) >= level;
  if (skipped) return friendFor(level + 1, undefined);
  if (was) return { who, floor: Math.max(0, Math.floor(Number(was.floor)) || 0) };
  const [first, to] = FLOORS[who];
  const from = Math.max(level, first);
  return { who, floor: from > to ? 0 : from + Math.floor(Math.random() * (to - from + 1)) };
}

export const NOTED_KEY = 'mm.noted'; // whose note you've read (unreadNote() in src/heroes.ts). Not in the backup code either
