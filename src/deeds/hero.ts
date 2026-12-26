// What a hero who joins for a deed has to say about themselves. Each has a file beside this one, and a row in DEED_HEROES (src/deeds.ts). No Phaser here.
import type { Deed } from '../deeds';
import type { Sound } from '../sound';
import type { SpriteDef } from '../sprites';

export type DeedInfo = {
  deed: Deed; // what you've to do
  need: number; // and how many times, over any number of runs
  comes: 'then' | 'called'; // right after the deed that reaches it, or when MazeScene calls callHero() for a moment of their own
  draft?: true; // still being made: the count is kept, but they only join on a practice link (&join=foggy)
  name: string;
  color: number;
  text: string;
  line: string | string[]; // what they say as they join: one box, or several with a tap to each. At most 5 rows of about 35 letters, and 3 in the last one. Approved by Matt word for word, like the next two
  perk: string; // what they do, in one line
  note?: string; // how they play, if the line doesn't say it all: shown the first time you pick them, and in the help
  near: Sound; // heard as they walk onto the title screen
  sprite: SpriteDef; // facing right
};
