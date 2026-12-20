// "How to play" text shown from the title screen.
// Keep this in step with the game: when a mechanic is added or changed, update it here.

export type HelpIcon =
  | { sprite: string } // a texture key from src/sprites.ts ('hero' means the selected hero)
  | { dot: number }; // a coloured dot (spells)

export type HelpLine = { icon: HelpIcon; label: string; color: string; text: string; indent?: boolean };

// Two pages, because one is taller than the screen.
export const HELP: HelpLine[][] = [[
  { icon: { sprite: 'hero' }, label: 'Move', color: '#e9d8ff', text: 'Swipe to glide until you hit a wall.' },
  { icon: { sprite: 'door' }, label: 'Goal', color: '#e9d8ff', text: 'Find the exit door hidden in the fog.' },
  { icon: { sprite: 'torch' }, label: 'Torches', color: '#ffb347', text: 'Grab one to see farther for a few moves.' },
  { icon: { sprite: 'orb' }, label: 'Spells', color: '#c77dff', text: 'You carry 4. Glowing orbs charge one at random.' },
  { icon: { dot: 0xff6b35 }, label: 'Blast', color: '#ff8a5c', text: 'Tap, then swipe to break a wall.', indent: true },
  { icon: { dot: 0x7bdff2 }, label: 'Reveal', color: '#7bdff2', text: 'Tap to mark the exit through the fog.', indent: true },
  { icon: { dot: 0xc77dff }, label: 'Blink', color: '#d9a6ff', text: 'Tap, then swipe to jump 3 cells through walls.', indent: true },
  { icon: { dot: 0x4d8dff }, label: 'Freeze', color: '#8ab4ff', text: 'Tap to ice enemies in sight. Safe to hit until they thaw.', indent: true },
  { icon: { dot: 0x4fd69c }, label: 'Ward', color: '#7ff0bf', text: 'Tap to block one hit. Fades after 10 swipes.', indent: true },
  { icon: { dot: 0xff5fa2 }, label: 'Banish', color: '#ff8fbf', text: 'Tap, then swipe at an enemy to destroy it for good.', indent: true },
  { icon: { dot: 0xffd166 }, label: 'Leveling up', color: '#ffd166', text: 'Enemies and cleared floors give XP. Each level, pick a card: upgrade a spell, or swap one for a new spell. You start without Blink and Banish.' },
], [
  { icon: { sprite: 'looter' }, label: 'Looters', color: '#e9d8ff', text: 'Wander. Glide into them to take them out safely.' },
  { icon: { sprite: 'goblin' }, label: 'Goblins', color: '#e9d8ff', text: 'Spot you in a straight line and charge. Touching one costs a heart unless frozen.' },
  { icon: { sprite: 'skeleton' }, label: 'Skeletons', color: '#e9d8ff', text: 'Hunt you down. Glide into them to knock them down safely, but they rise again.' },
  { icon: { sprite: 'heart' }, label: 'Hearts', color: '#ff8a9a', text: '+1 for each floor cleared, up to 3. Lose them all and your run is over.' },
  { icon: { sprite: 'door' }, label: 'Saving', color: '#e9d8ff', text: 'Your run saves by itself. Come back any time to the start of the floor you were on.' },
  { icon: { sprite: 'coin' }, label: 'Gold', color: '#ffd166', text: '1 for each enemy defeated. Risen skeletons pay no gold or XP.' },
  { icon: { sprite: 'trader' }, label: 'Trader', color: '#ffd166', text: 'One on every floor. Glide into him to buy items. Your bag (top) holds 3; tap an item to use it.' },
  { icon: { sprite: 'orb' }, label: 'Spell orb', color: '#d9a6ff', text: 'Tap, then tap a spell to charge it.', indent: true },
  { icon: { sprite: 'heart' }, label: 'Heart refill', color: '#ff8a9a', text: 'Restores 1 heart.', indent: true },
  { icon: { sprite: 'shield' }, label: 'Shield', color: '#ffd166', text: 'Blocks one hit. Never fades, even between floors.', indent: true },
]];
