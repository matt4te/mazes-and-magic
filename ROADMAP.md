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
- [ ] Spell charges picked up in the maze; tap-to-cast UI along the bottom
- [ ] Blast: break one wall in a direction
- [ ] Reveal: briefly light the path to the goal (pairs with fog)
- [ ] Blink: teleport a few cells

## Phase 4: Monsters
- [ ] Wandering enemies that patrol corridors; touching one costs a life / ends the level
- [ ] Chasers that pathfind toward you once they see you
- [ ] Lives / health HUD

## Phase 5: Spells vs monsters
- [ ] Stun / freeze spell
- [ ] Banish (destroy) spell
- [ ] Ward: temporary shield

## Phase 6: Roguelite runs
- [ ] A run is a sequence of floors; death ends the run
- [ ] Pick one of three perks/spells after each floor
- [ ] Meta-progression between runs (unlock spells, starting bonuses)

## Phase 7: Polish
- [ ] Art direction pass (sprites, tiles, palette)
- [ ] Sound and music
- [ ] Juice: particles, screen shake, transitions
- [ ] Capacitor wrap for App Store / Play Store
