# Roadmap

Build order: each phase is a set of small, phone-testable commits. Later phases build on earlier ones.

## Phase 1: Core feel
- [x] Slide movement: one swipe glides down a corridor until a wall or junction
- [x] Level loop: title screen, reach the star to advance, mazes grow each level, best level saved
- [x] Pixel-art explorer, goblin and looter (src/sprites.ts); enemies stand still, sliding into one stops you and kills it

## Phase 2: Fog of war
- [x] Pause menu (top-left II button, Esc/P on desktop): Resume, Restart level, Quit to title
- [x] Only cells within 3 walking steps are visible; explored walls stay dimly mapped; enemies and the star show only in sight
- [x] Torches: +2 vision for 8 swipes (grab one mid-slide to relight); 1 per level, up to 3 by level 6; reset each level

## Phase 3: Spells vs the maze
- [x] Spell charges: glowing orbs grant a random spell (max 3 each, carried between levels); spell bar along the bottom, tap to arm then swipe to aim
- [x] Blast: a bolt breaks the first wall down the corridor (outer wall holds)
- [x] Reveal: marks the exit door through the fog (pulses, then stays faintly visible)
- [x] Exit is a dungeon door at a random far dead end (farthest 30% by walking distance)
- [x] Blink: teleport 3 cells straight through walls

## Phase 4: Monsters
- [x] Looters wander corridors nonstop; goblins wait, then charge in a straight line once they spot you (4 cells). Any contact kills the enemy; it costs a heart unless you slid into a looter
- [x] Skeletons (1 from level 3, 2 from level 6) wander until they spot you (5 cells straight), then hunt you through the maze to where they last saw you. Sliding into one is free; killed, it rises again elsewhere after 3s
- [x] Hearts HUD: 3 hearts, carried between levels, +1 per level cleared; 0 hearts = game over (retry level or quit)

## Phase 5: Spells vs monsters
- [x] Freeze: ices every enemy in sight for 4s; frozen enemies are free to hit, even goblins
- [x] Banish: a bolt destroys the first enemy in sight down a corridor; skeletons don't rise again
- [x] Ward: a bubble that blocks one hit, fades after 10 swipes
- [x] Six-spell bar in one row; 3 to 5 orbs per level, Banish half as common

## Phase 5.5: Gold and items
- [x] Gold: 1 per enemy defeated (a risen skeleton pays nothing), carried between floors
- [x] Trader: an old man in a dead end on every floor; glide into him to open his shop
- [x] Bag: 3 slots along the top, tap to use. Spell orb (2 gold, you pick the spell), heart refill (3), shield (4, blocks one hit and never fades)

## Phase 6: Roguelite runs
- [ ] A run is a sequence of floors; death ends the run
- [ ] Pick one of three perks/spells after each floor
- [ ] Meta-progression between runs (unlock spells, starting bonuses)

## Phase 7: Polish
- [x] Two more heroes: Ember Rogue and Broom Rider (looks-only), four across on the title screen
- [ ] Art direction pass (sprites, tiles, palette)
- [ ] Sound and music
- [ ] Juice: particles, screen shake, transitions
- [ ] Capacitor wrap for App Store / Play Store
