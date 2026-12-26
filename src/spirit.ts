// The spirit pets: with the spell Possess (its key is still `tame`) you pick one, and it's yours for as long as you hold the spell.
// It takes over monsters in the maze, and fights bosses itself. No Phaser here, so the simulator can use it.
import { Known, knownOf } from './spells';

export type Spirit = 'wolf' | 'fox' | 'owl'; // also the key of its sprite

type SpiritInfo = {
  key: Spirit;
  name: string;
  color: number;
  text: string;
  maze: string;
  battle: string;
  bite: number; // times the spell's own damage
  nerve: number; // blows that get through to you before it runs off
  reach: number; // steps within which the monster it's in leaps at another
};

export const SPIRITS: SpiritInfo[] = [
  { key: 'wolf', name: 'Wolf', color: 0x7fc8ff, text: '#a9dcff', maze: 'The monster it takes over can kill ogres, not only stun them', battle: 'Bites the hardest. A blow that gets through to you scares it off', bite: 1.25, nerve: 1, reach: 2 },
  { key: 'fox', name: 'Fox', color: 0xff9d4d, text: '#ffbe85', maze: 'The monster it takes over leaps at others from 3 steps away, not 2', battle: 'Every third bite trips the boss: its next blow is 30% weaker', bite: 1, nerve: 1, reach: 3 },
  { key: 'owl', name: 'Owl', color: 0xc9a2ff, text: '#dcc4ff', maze: 'The monster it takes over lights up everything within 6 steps of it', battle: 'Bites the softest, but it takes two blows to scare it off', bite: 0.7, nerve: 2, reach: 2 },
];

export const TRIP_BITES = 3; // the Fox trips the boss with every one of these
export const TRIP = 0.3; // and this much of its next blow is gone
export const OWL_SIGHT = 6; // steps

export const isSpirit = (key: unknown): key is Spirit => SPIRITS.some((s) => s.key === key);
export const spiritInfo = (key: Spirit) => SPIRITS.find((s) => s.key === key)!;
/** Whether you hold the spell but haven't picked who comes with it. */
export const needsSpirit = (c: { spells: Known[]; spirit: Spirit | null }) => !c.spirit && !!knownOf(c.spells, 'tame');

const BLINK_EVERY = 2900;
/** The drawing to show at this moment. */
export function spiritFrame(key: Spirit, time: number, move: 'stand' | 'run' | 'leap' = 'stand') {
  if (move === 'leap') return `${key}Leap`;
  if (move === 'run') return Math.floor(time / 90) % 2 ? `${key}Run` : `${key}Run2`;
  if (time % BLINK_EVERY < 130) return `${key}Blink`;
  // It wags its tail now and then, or stretches its wings.
  return time % 1700 < 520 && Math.floor(time / 130) % 2 ? `${key}Wag` : key;
}
