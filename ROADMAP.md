# Roadmap

Each section is a set of small, phone-testable commits, in the order we worked on them. New ones are named by their subject. The numbers on older ones are only labels for that order, and mean nothing in the game.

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

## Phase 6: Runs, levelling and bosses
- [x] A run saves by itself (resume at the start of the floor); any death ends it, with no retry or restart
- [x] Loadout of 4 spells (start: Blast, Ward, Freeze, Reveal), XP, and level-up cards at the start of the next floor; ranks for the original six spells
- [x] Four new spells in the maze: Ember, Drain, Thorns, Hex
- [x] Turn-based battle screen and the Goblin King (floor 5), and the spell slot for beating him
- [x] Lurker (floor 10), Skeleton Warrior (15), Wraith (20); after that they repeat, stronger
- [x] Meta-progression between runs: see Phase 8

## Phase 6.5: More monsters
- [x] Rats (floor 4): sprint at random; head-on costs a heart, from behind or the side is free
- [x] Ghosts (floor 8): drift through walls; a touch freezes you for 3s and steals all charges of one random spell
- [x] Ogres (floor 6): a slow, telegraphed slam for 2 hearts; a miss leaves them stunned and free to kill
- [x] Spawn table per floor (`SPAWNS`), replacing the old count formula
- [x] 40 to 60% more enemies on most floors; ogres right after the Goblin King
- [x] Rogues (floor 11): hidden until they spot you or you're next to them, then throw daggers down the corridor

## Phase 6.6: Traps
- [x] Floor spikes (floor 7): rise behind you for 8s, never between you and the exit; monsters cross them
- [x] Wall arrows (floor 9): a slit that shoots slow arrows down its corridor; they hit monsters too
- [x] Smoke bombs (floor 12): hidden; the smoke lasts all floor and only a torch sees through it

### Agreed design (numbers are first estimates, to tune by playing)
Spells have a maze effect and a battle effect, and 5 ranks that improve both. Orbs charge any spell you hold. In battle, spells use cooldowns (turns), not charges.

| Spell | Battle effect, ranks 1 to 5 | Cooldown | Maze at rank 3 / 5 |
|---|---|---|---|
| Blast | Damage 12/15/19/24/30 | 1 | Breaks 2 / 3 walls |
| Ward | Absorbs 14/18/22/27/34 this turn | 2 | Lasts 15 / 20 swipes |
| Freeze | Damage 8/10/12/15/19, always cancels the boss's move | 5 | 6s / 8s |
| Reveal | Damage 6/8/10/12/15, next hit +75/85/100/115/130% | 2 | Also shows the trader / all orbs |
| Blink | Dodges the next attack, hits back 5/7/9/11/14 | 4 | 4 / 5 cells |
| Banish | Charges a turn, then 34/42/53/66/82 | 3 | Hits 2 / all enemies in line |
| Ember | Burns 5/6/8/10/12 a turn for 4 turns | 3 | 9 swipes / next 2 glides |
| Drain | Damage 8/10/12/15/19, heals the same | 3 | 15 swipes / next 2 kills |
| Thorns | Boss takes 10/13/16/20/25 each time it hits you, 3 turns | 4 | Also fills adjacent cells / kills what touches it |
| Hex | Boss deals 30/35/40/45/50% less, 3 turns | 4 | 15s / rest of the floor |

Every spell holds 3 charges, 4 from rank 2 and 5 from rank 4, so those ranks also pay off in the maze.

New maze effects at rank 1:
- Ember: your next glide leaves a fire trail for 6 swipes; enemies that touch it die.
- Drain: your next kill within 10 swipes restores 1 heart. Its orbs are half as common, like Banish.
- Thorns: brambles on your cell for the whole floor; you can pass, enemies can't.
- Hex: enemies in sight forget you and wander like looters for 10s.

Levelling:
- XP: looter 2, goblin 3, skeleton 3 (first kill only), floor 10, boss 40. The first level costs 20, each one after costs 5 more.
- Three cards, at least one upgrade and one new spell when available. You pick which spell to replace; the new one arrives one rank below it (minimum 1).
- Beating the Goblin King opens a 5th spell slot and the Lurker a 6th. Each comes with a choice of three new spells to fill it.

A staff attack (5 + your level, at most 11) is always ready, for when every spell is recovering.

Battles: the floor's exit door leads to the boss. The bag stays closed. You have 60 HP, +10 per heart, +5 per level gained. The boss shows its next move. Save every turn, so closing the app can't undo a loss.

| Floor | Boss | HP | Trick |
|---|---|---|---|
| 5 | Goblin King | 147 | Swipes for 11, winds up, then charges for 32 |
| 10 | Lurker | 220 | Hides his next move; Reveal exposes it for 3 turns. Vanishes, then backstabs for 42 at once or a turn later |
| 15 | Skeleton Warrior | 296 | Cleaves for 39. Rises once at 30% HP unless Banish lands the final blow |
| 20 | Wraith | 425 | Fades to take half damage; its wail locks one of your spells for 2 turns; rends for 42 |
| 25 | Evil Wizard | 900 | Bolts for 20, sometimes a ritual into Doom for 56, then takes a past boss's form |

Floor 25 is the last.

## Phase 7: Polish
- [x] Two more heroes: Ember Rogue and Broom Rider (looks-only), four across on the title screen
- [x] Art direction pass: a lantern-lit storybook dungeon
  - [x] Maze: stone walls, textured floors, soft fog and lantern light (src/dungeon.ts)
  - [x] Depth themes, named on arrival: Violet Crypt (1-5), Goblin Warrens (6-10), Frozen Catacombs (11-15), Ember Ossuary (16-20), Spectral Deep (21+)
  - [x] Sprites: outlines, shading, shadows, idle movement (heroes keep their designs)
  - [x] Menus and HUD: stone and gold frames, spell icons, Pixelify Sans for headings and buttons
  - [x] Title screen: logo and dungeon archway
  - [x] Boss halls and more detailed bosses
- [x] Core sound effects, made in code (src/sound.ts), with an on/off button on the title screen and in the pause menu
- [x] Spell sounds and warning cues (only for monsters you can see)
- [x] Boss fight sounds
- [x] Music (src/music.ts): title theme, sparse eerie maze music that darkens after each boss, boss theme. On by default, quieter than the effects, with its own on/off button
- [x] Juice: movement lean, dust and afterimages; floor transitions; impact freezes, flying coins and a last-heart warning; spell and boss effects; screen shake on/off in the pause menu

## Phase 8: The roguelite loop
Goal: a first win after 10 to 15 runs. Full balance waits until Matt has played it all together.
- [x] Step 1: shards, the end-of-run screen, a win at floor 25, tougher bosses, Blast gets a 1-turn cooldown in battle
- [x] Step 2: the upgrade board (title screen and end-of-run screen), with Body and Magic
- [x] Step 3: Gear and Exploring (shown as "Explore")
- [x] Step 4: shortcuts (offered whenever you start a new run)
- [x] Step 5: the evil wizard and the victory screen
- [ ] The Outcast: waits on one random floor in every five (never floor 1) and bets 5 shards against a heart on a minigame. One try, no hint that he's there, not on your last heart. Aim: about a 50% win rate
  - [x] Step 1: the Outcast, the bet and Lights Out (memorise a small maze, then walk it in the dark)
  - [x] Step 2: Three Skulls (follow the skull hiding the shard), with the game picked at random and no repeats until you've seen them all
  - [x] Step 3: Knife Dance (dodge daggers across three lanes)
  - [ ] Step 4: tune the difficulty by playing (made harder in Phase 9, step 1)
- [x] Full balance pass (Phase 9, step 7)

Shards: 1 per floor cleared, 6 per boss (was 3), 5 per bet won against the Outcast, paid when a run ends (dying, winning, or giving up a saved run). A full win pays 72, plus up to 20 from bets. Upgrades are shared by every hero and apply from the next new run. All 10 spells are available from the start.

| Group | Upgrade | Cost |
|---|---|---|
| Body | 4th heart, then 5th | 35, 65 |
| Body | Second wind: survive one fatal hit per run | 50 |
| Body | +10 battle HP, three times | 15, 25, 40 |
| Magic | First spell in each boss fight has no cooldown | 40 |
| Magic | Swap 1 starting spell, then any | 15, 30 |
| Magic | Start with 1 charge per spell, then 2 | 10, 20 |
| Magic | Start with 1 level-up card, then 2 | 20, 40 |
| Magic | Reroll cards once per run, then 3 times | 15, 25 |
| Gear | Weapon: five, replacing the staff in turn | see below |
| Gear | 4th bag slot | 20 |
| Gear | Start with 3 gold, then 6 | 10, 20 |
| Gear | Trader sells a level-up card (10 gold, one per floor, picked on leaving the floor) | 25 |
| Exploring | See 1 step farther | 30 |
| Exploring | Torch: lit at the start of the run, then of every floor, then +4 steps instead of +2 | 10, 25, 40 |
| Exploring | Ladders: 1, 2, then 3 per run | 30, 45, 60 |

Weapons (names and order agreed; numbers and perks to tune by playing). Each adds 2 damage over the staff, which tops out at 11, and keeps the perks before it.

| Weapon | Max damage | Perk | Cost |
|---|---|---|---|
| Mystic Dagger | 13 | None | 25 |
| Storm Hammer | 15 | Every 3rd hit does double | 40 |
| Rune Sword | 17 | That 3rd hit also takes a turn off your cooldowns | 55 |
| Orb of Power | 19 | The 3rd hit does triple | 70 |
| Soul Scythe | 21 | Heals you for a quarter of its damage | 90 |

Ladders: escape to the next floor with +1 heart, any time. Not on boss floors or while frozen by a ghost. A skipped floor pays no shards or floor XP. They get their own button, outside the bag.

Shortcuts: beating a boss on a run from floor 1 earns its shortcut. You hold one at a time (the deepest), until you use it. Using it spends it, and bosses beaten on a shortcut run earn none.

| Start at | Cost | Level-up cards you start with |
|---|---|---|
| Floor 7 | 5 | 4, plus 1 spell slot |
| Floor 13 | 10 | 8, plus 2 spell slots |
| Floor 19 | 15 | 12, plus 2 spell slots |

Evil wizard (floor 24): takes a past boss's form for 3 turns, with its moves and trick, on one shared health bar. 90 damage breaks the form early and costs him his move; freezing its wind-up also ends it. Its heaviest blow is 64 and its other attacks scale with it. Aim: about 5% for excellent play on a fresh save, about 50% once well upgraded, tuned for around 200 shards spent. See Phase 9, step 7 for where it stands.

## Phase 9: Changes from the first long playthrough
All of this comes before the App Store. Listed in build order.

Step 1: quick fixes and tuning
- [x] Bug: on iPhone, sound is gone after leaving Chrome and coming back. The first tap after coming back now starts a new audio connection (still to be proved on an iPhone)
- [x] Goblins start on floor 2
- [x] Nerf rats:
  - You glide into it head-on: it dies, but takes 1 of your gold and pays none
  - You glide into it from behind or the side: it dies, and nothing happens to you
  - It runs into you while you stand still: costs 1 heart, from any side
- [x] Torches last longer (15 swipes, was 8)
- [x] Mazes grow more slowly: a column every two floors, full size (15x22) on floor 17. Floors 3-12 have fewer monsters to match, so they pay a little less XP and gold (check in step 7)
- [x] Trader: a "Use now" button beside "Buy" for spell orbs and heart refills, which works even with a full bag. For an orb you pick the spell in the shop
- [x] Harder Outcast games: Lights Out and Three Skulls start about where their third or fourth level was and go past the old hardest. Knife Dance stays as it is. Aim is still about a 50% win rate

Step 2: ogres
- [x] Gliding into an ogre bounces you back a cell and doesn't kill it:
  - From behind or the side, or when you couldn't see it in the fog: unhurt, but it wakes and winds up its slam
  - Head-on into one you could see: 2 hearts, then it rests a moment before it can slam
- [x] It dies to a glide only while stunned, frozen or hexed. Spells, fire and arrows still kill it

Step 3: Blink and Freeze in boss fights
- [x] After a full dodge or cancel the boss is braced for 4 turns, and both spells only halve its attacks until then
- [x] Ward absorbs more (20 to 48, was 14 to 34), the Lurker's and Skeleton Warrior's big attacks are smaller, and every boss but the Lurker and Evil Wizard has more health
- For step 7: Freeze without Blink is now the strongest setup, Blink without Freeze is weak against the Skeleton Warrior, and a loadout with no Ward, Blink or Freeze still loses most fights

Step 4: more bosses and zones
- [x] 24 floors with 8 bosses, one every 3 floors, each ending its own zone with its own look. The Evil Wizard moves to floor 24 and stays last
- [x] Rework what assumes a boss every 5 floors: zones, monster and trap tables, spell slots, shortcuts, shards, the Outcast's floors and his games' difficulty (five steps today, one per zone), music, old saves
- [x] 3 new bosses, one at a time
  - [x] Spider Queen (floor 6): bites that get through stack venom, which hurts every turn. Blocking the whole bite stops it
  - [x] Forge Golem (floor 15): armor halves small hits; one hit of 30 or more cracks it for 3 turns, and it opens for 2 after his slam, so every loadout has a way in
  - [x] Mirror Witch (floor 21): on her Reflection turn she copies what you do and turns it on you
  - [x] The Evil Wizard takes their shapes too

| Floors | Zone | Boss |
|---|---|---|
| 1-3 | Goblin Warrens | Goblin King (opens a spell slot) |
| 4-6 | Webbed Hollow | Spider Queen (shortcut to 7) |
| 7-9 | Violet Crypt | Lurker (opens a spell slot) |
| 10-12 | Frozen Catacombs | Skeleton Warrior (shortcut to 13) |
| 13-15 | Ember Forge | Forge Golem |
| 16-18 | Spectral Deep | Wraith (shortcut to 19) |
| 19-21 | Mirror Halls | Mirror Witch |
| 22-24 | Wizard's Sanctum | Evil Wizard |

Bosses pay 6 shards (3 until the difficulty levels came) and 25 XP each (were 5 and 40). The Outcast waits on one floor in every six. The tables in Phases 6 and 8 describe the old 25 floors.

Step 5: more to fight and avoid
Built and shipped one at a time, in this order. New monsters mostly replace old ones, so floors don't get more crowded. Rats now start on floor 5 and spikes on floor 6, so floors 4 to 10 each bring one new thing.
- [x] Spider (floor 4): wanders, leaving webs across straight corridors. A web stops your glide and breaks, and spiders within 8 steps rush you. Gliding into one is a safe kill; standing still costs a heart
- [x] Flame vents (floor 14): floor grates that glow, then erupt on a steady beat. They cost a heart and kill monsters too, but wandering ones steer around them, so you have to lure them in. Hot vents show through the fog
- [x] Necromancer (floor 17): flees when it sees you, and gets cornered in dead ends. Monsters killed within 10 steps of it, counted straight through walls, rise again and pay nothing. Outside that they stay dead, so you can hunt it or fight away from it
- [x] Your double (floor 20): looks like your hero and mirrors every glide within 8 cells: the same way up and down, the other way left and right (always opposite would mean it could never be pinned). Head-on costs a heart; from behind or against a wall it shatters
- [x] Linked mirrors (floor 19): a pair in two dead ends. Glide into one and you step out of its twin. Monsters keep off them
- [x] Wizard (floor 22): appears out of thin air in line with you, shoots a fireball and vanishes. You have about a second to catch it before the shot, and another after

Step 6: spells
Pairs of spells do something extra while you hold both, at any rank. Built and shipped in this order:
- [x] The pair system, shown on level-up cards, in the pause menus and in help, with four pairs of today's spells:
  - Shatter (Blast + Freeze): Blast also destroys frozen enemies in its path. Boss: Blast hits 50% harder the turn after Freeze
  - Siphon (Drain + Hex): a Drain kill on a hexed enemy restores 2 hearts. Boss: Drain heals 25% more while it's hexed
  - True Sight (Reveal + Banish): Reveal shows every enemy for 10 swipes, and Banish hits through fog. Boss: Banish strikes at once after Reveal
  - Bristle (Ward + Thorns): an enemy your ward blocks dies. Boss: half of what Ward absorbs hits back
- [x] Lightning, and Firestorm (with Ember). Kills the first enemy in line, then jumps to 1 more within 4 cells (rank 3: within 8; rank 5: 3 jumps). Only stuns ogres. Boss: hits twice. Firestorm: what it kills leaves fire. Boss: each hit burns a burning boss again, 50% harder
- [x] Decoy, and Vanish (with Blink). Leaves a copy of you that monsters chase for 6s (rank 3: 9s; rank 5: 14s). Boss: soaks up 16 to 39 damage, over as many turns as it lasts. Vanish: Blink leaves a decoy. Boss: a dodge sets up one a quarter as strong
- [x] Recall, and Aftershock (with Blast). Tap to leave a mark, tap again to jump back for free (rank 3: 2 jumps a mark; rank 5: 3). Boss: heals back 50% to 90% of the last hit that got through. Aftershock: the mark explodes when you jump, killing within 2 steps and stunning ogres. Boss: Recall also deals what it heals

Step 7: full balance pass (the one listed in Phase 8). The spell and boss numbers in Phases 6 and 8 are the old ones; `src/battle.ts` has today's.
- [x] Strong setups reined in: instant Banish keeps 3/4 of Reveal's bonus, Vanish's decoy is smaller, Recall heals 45 to 80%, Blink recovers in 5 turns (was 4), Decoy absorbs a little less
- [x] Weak spells lifted: Blast, Lightning, Thorns and Hex. Firestorm burns twice as hard, and Bristle hits back with all that Ward absorbs
- [x] Bosses from floor 9 have more health, and the big attacks from floor 15 hit harder
- [x] Evil Wizard: 1050 health and harder hits, but his forms break after 90 damage (was 120), which brings attacking builds much closer to defensive ones
- [x] Trader prices rise each zone: heart 3 to 10, shield 4 to 9, orb 2 to 6
- [x] Left alone: XP (matches what the simulator assumes) and shards (dying around floor 10 pays 18, so 200 takes about 11 runs)
- To check by playing: whether the maze itself is fair at each depth, which the simulator can't tell

Simulated wins after step 7 with random spells, at 3 hearts. Upgraded is 195 shards: +30 HP, Second wind, Quick cast, Mystic Dagger. The careless player wastes a quarter of its turns, which is closer to a person.

| Floor | Boss | No upgrades | Upgraded | Careless | Careless, upgraded |
|---|---|---|---|---|---|
| 12 | Skeleton Warrior | 70% | 99% | 57% | 98% |
| 15 | Forge Golem | 59% | 99% | 39% | 92% |
| 18 | Wraith | 33% | 96% | 18% | 87% |
| 21 | Mirror Witch | 49% | 95% | 28% | 85% |
| 24 | Evil Wizard | 24% (was 24%) | 57% (was 50%) | 10% | 34% |

On floor 24 the fixed builds in `npm run sim` win 0 to 32% with no upgrades and 2 to 75% with them (were 0 to 46% and 0 to 91%). Weakest: Recall without Blink or Blast (2%) and Decoy without Blink (11%).

Boss fight numbers after step 3: simulated wins at 3 hearts with no upgrades, 300 fights each, before and after. The simulated player makes almost no mistakes and the spell ranks are guesses, so compare the columns rather than trusting any one figure.

| Floor | Blink and Freeze | Blink only | Freeze only | Neither |
|---|---|---|---|---|
| 5 | 100% → 87% | 100% → 98% | 100% → 99% | 54% → 70% |
| 10 | 99% → 97% | 82% → 98% | 65% → 94% | 9% → 61% |
| 15 | 100% → 98% | 28% → 48% | 95% → 100% | 15% → 62% |
| 20 | 98% → 81% | 74% → 67% | 91% → 94% | 65% → 66% |
| 25 | 92% → 34% | 31% → 33% | 41% → 66% | 16% → 33% |

Boss fights after step 4: simulated wins from `npm run sim -- 200`, at 3 hearts with no upgrades except in the last column (4 hearts, +30 HP, Second wind, Quick cast, Storm Hammer). A different simulated player from step 3's, so don't compare the two tables.

| Floor | Boss | Blink and Freeze | Blink only | Freeze only | Neither | No defence | Upgraded |
|---|---|---|---|---|---|---|---|
| 3 | Goblin King | 100% | 100% | 100% | 89% | 100% | 100% |
| 6 | Spider Queen | 96% | 100% | 100% | 89% | 66% | 100% |
| 9 | Lurker | 41% | 92% | 85% | 41% | 97% | 100% |
| 12 | Skeleton Warrior | 85% | 89% | 69% | 4% | 38% | 100% |
| 15 | Forge Golem | 85% | 99% | 74% | 38% | 0% | 100% |
| 18 | Wraith | 56% | 54% | 23% | 2% | 1% | 100% |
| 21 | Mirror Witch | 28% | 75% | 46% | 24% | 0% | 100% |
| 24 | Evil Wizard | 9% | 4% | 0% | 0% | 0% | 68% |

## Upgrades, second pass
Simulated one at a time, Quick cast and the first four weapons added almost nothing to boss fights. Nothing bought is ever lost: only stronger effects and extra tiers.
- [x] Backup code: copy your upgrades, shards and records out as text, and paste them back in
- [x] Weapons also strengthen spells, 3% for each weapon; Quick cast also makes spells of 3+ turns recover a turn sooner. Simulated careless wins on floor 24 with +30 HP, Second wind, Quick cast and 4 hearts, by weapon: 44, 58, 59, 70, 88% (were 36, 39, 41, 44, 68%). With every boss upgrade and two more level-ups: 95% (was 84%)
- [x] Purse grows with the floor you start on, and a third tier pays gold for each boss; Charged up gets a third tier that charges every spell after a boss; ladders restore 2 hearts
- [x] New: Sure-footed (Body, 35), Trader's map (Explore, 20), Pair finder (third tier of New cards, 35)
- [x] "Your build" in the pause menu: your spells and their next ranks, active pairs and ones a spell away, and the run's upgrades and progress
- [x] Trios: three spells that do something big while you hold them all at rank 2. No spell is in two, so two trios fill all six slots
  - [x] Avalanche (Blast + Freeze + Lightning): hitting a frozen enemy with Blast or Lightning shatters every frozen enemy in sight, even ogres. Boss: both hit 50% harder for 2 turns after Freeze. Simulated wins on floor 24 (400 fights): 13 → 30%, upgraded 65 → 92%, careless and upgraded 21 → 42%
  - [x] Phantom (Blink + Decoy + Recall): every Blink leaves a free Recall mark, unless you placed one. Boss: a full dodge throws a fifth of the attack back (half won 99%)
  - [x] Reaper (Drain + Hex + Banish): banishing a hexed enemy destroys every hexed enemy in sight for good. Boss: Banish strikes a hexed boss at once and twice as hard, but ends the hex. Reveal's bonus adds to that rather than multiplying it
  - [x] Wildfire (Ward + Thorns + Ember): a hit your ward blocks sets fire to everything within 2 steps. Boss: what Ward absorbs also burns it, over 4 turns
  - [x] Pair finder looks for trios first, then pairs

Simulated wins on floor 24 for each trio's build, before and after it (400 fights each):

| Build | No upgrades | Upgraded | Careless, upgraded |
|---|---|---|---|
| Avalanche | 13 → 30% | 65 → 92% | 21 → 42% |
| Phantom | 21 → 40% | 94 → 95% | 49 → 64% |
| Reaper | 0 → 5% | 1 → 75% | 0 → 28% |
| Wildfire | 1 → 12% | 30 → 69% | 9 → 27% |
| Reaper + True Sight | 11 → 25% | 82 → 98% | 31 → 70% |

- To check by playing: whether Rare goods is too good, now that its card stays at 10 gold while other prices rise

## Going down
Make it clear that each floor is deeper, not higher. Build it before Phase 10, whose story depends on it.
- [x] A short animation between floors: the hero walks down a torchlit spiral stair, the floor number ticks up beside them ("Floor 7", with a down arrow), and the stone changes from this floor's look to the next one's. About 1.5 seconds, a tap skips it, and it replaces today's plain close to black rather than adding to it. The next floor is saved before it plays, as now
- [x] It also plays after a boss, a little longer, since that's where the zones change
- [x] Ladders go down too: the hero climbs down through a hatch in the floor. They used to climb up
- [x] Check every text, sound and picture for anything that suggests going up

## Phase 10: The Waking Dark (secret endgame)
A hidden mode that opens when you beat the Evil Wizard. The wizard was the lock: something sleeps under floor 24, and he kept it asleep. Each new monster, trap and boss breaks a rule the first 24 floors taught you.

Matt wants to be surprised too, so the full design is in `docs/ENDGAME_SPOILERS.md` (he shouldn't open it; Claude must read it before any step). Rules for every step:
- Matt won't test this until he beats the wizard, so Claude tests it all in the preview pane and with `npm run sim`. Reports and commit messages say which step is done, and name nothing he hasn't already agreed to below.
- Nothing about it in "How to play" (`src/help.ts`), the practice link or its floor buttons, or anywhere else before the unlock. This overrides the rule in CLAUDE.md that every mechanic goes in the help. In exchange, everything new needs a clear warning you can see.
- Normal runs still end at floor 24 and still say "of 24".

| Floors | Zone | Monster | Trap | Boss |
|---|---|---|---|---|
| 25-27 | Stars under the dungeon | Lamp moth: steals your light; chase its glow to get it back | False door: looks like the exit, but bites. Reveal marks only the real one | The Timekeeper: his attacks land two turns late, so they pile up |
| 28-30 | The sleeper's dream | Gargoyle: stone while you face it, creeps up when you turn away. Blast shatters it | Shifting rune: moves the walls near you, never cutting off the exit | The Sleeper: big hits wake it faster, and awake it's brutal |
| 31-33 | Hell | Secret | Secret | Satan |

How a run works:
- You draft six spells, each from three cards. The XP from your winning run then becomes level-ups to spend on those spells, all on one screen. Your best win counts, so a later one can't lower it.
- Your upgrades apply as usual. It has its own save, so a normal run is never touched.
- It pays 2 shards a floor and 10 a boss (48 in all). Beating Satan gives a true ending and a starlit version of every hero.

Step 1: groundwork (ship this before Matt beats the wizard, or that win's XP is lost)
- [x] Record the total XP of each win, keep the best, and add it to the backup code
- [x] Let the game go past floor 24 in this mode only: zones, monster and trap tables, bosses, prices, a second save. A way in for Claude's testing that the practice link doesn't reveal
- [x] Add the secrecy rules above to CLAUDE.md

Step 2: the unlock
- [x] The animation after the victory screen. A win from before this step plays it the next time the title screen opens. A practice win never does
- [x] The new title screen, with its own music and a second way in, shown only once the mode has something to play (step 3). The animation waits for that too, since it leads there: until then a win looks as it always did, and is remembered

Step 3: floors 25-27, playable from start to finish
- [x] Last of all, open the mode (`src/unlock.ts`)
- [x] The spell draft and the level-up screen
- [x] The zone's look and music, lamp moth and false door
- [x] The Timekeeper

Step 4: floors 28-30
- [x] The zone's look and music, gargoyle and shifting rune
- [x] The Sleeper. A run ends after it until step 5 is built

Step 5: floors 31-33
- [x] Hell's look and music, its monster and its trap
- [x] Satan

Step 6: ending and balance
- [x] The true ending and the starlit heroes
- [x] Balance with `npm run sim`, all the way from the draft to Satan. First aim, to adjust once Matt has played it: a well-upgraded player wins about 1 run in 4
- [x] Check that nothing gives the mode away before the unlock

## Fairer deep mazes
From Matt's playing: the maze, not the bosses, was the problem on later floors.
- [x] Orbs and torches keep growing with the maze: 5 orbs on floor 8, 7 on floor 14 and 10 from floor 17 (were 5), and up to 6 torches (were 3)
- [x] Orbs are three times as likely to charge an empty spell, and Reveal's are half as common, like Banish's
- [x] Necromancers raise each monster only once, and glow through the fog for 3s when they do
- [x] A ghost's touch steals 1 charge from your fullest spell (was every charge of a random one) and freezes you for 2s (was 3)

## The treasure goblin
- [x] On about one floor in three from floor 2 (7 or 8 a run), wandering unseen. He runs once you see him and vanishes after 5 seconds out of your sight. The roll is saved, and seeing him uses it up
- [x] Catch him for a prize you can use: one spell filled (30%), a heart (25%), a shield (20%), gold, 5 to 12 by zone (15%), or a random spell up a rank (10%)
- [ ] Tune his speed by playing. Aim: you catch about half of those you meet

## Late floors worth playing
From Matt's playing: his build was maxed well before the Mirror Witch (floor 21), after which gold and XP had no use, there were too many orbs, and late floors needed more to find. Matt likes the ideas below; the details and build order are suggestions.

Why builds max out: Rare goods. Its level-up card stays at 10 gold while floors come to pay about 20, so it's bought on nearly every floor and doubles your level-ups. Maxing six spells takes about 22 to 24, which comes around floors 11 to 14 (without the card: floor 24 or never). Decided: the price stays at 10. Boons, consumables, fusion and the Runesmith give gold and XP a use instead.

Step 1: quick tuning
- [x] Fewer orbs in big mazes: 8 from floor 17 (were 10), 7 on floors 15 and 16 (were 8), 6 on floors 13 and 14 (were 7), 5 on floors 11 and 12 (were 6). Floors 1 to 10 are unchanged
- Decided: no extra monsters from floor 17. Matt finds these floors fine with fewer orbs

Step 2: call the trader (shard board)
- [x] New upgrade, "Trader's bell" (Gear, 40 shards): once you've had the trader in sight, open his shop from anywhere on that floor, once per floor. Being marked by Trader's map or Reveal doesn't count as finding him. Like the bag, it doesn't work while a ghost has you frozen
- Decided: it works in the middle of a chase, and one ring per floor keeps late gold from turning into endless hearts

Step 3: a use for XP and gold once you're maxed
- [x] Boons: when no spell can rank up, a level-up (or a card from the trader) offers three bonuses for the run instead. Eight big ones, once each (battle health, harder spells, a bigger charge cap for one spell, a charge on each new floor, longer torches, shorter freezes, longer safety after a hit, a shield from each boss), then small ones that repeat (a little battle health, a heart, charges, gold). You can still swap a spell instead. Vigor, Sharp mind and the small health boon were cut after simulating: at +15, 5% and +2 they made careless play too safe
- [x] More in the shop from floor 10, on a "Specials" tab, one of each per floor and no bag space needed: a battle potion (8 gold: +40% hits for the first 5 turns of the next boss fight), a watcher's scroll (5: every monster on the floor shows through the fog) and a trap kit (6: disarms the next 3 traps on the floor, and spikes stay down until it's used up). In the simulator, over all 19 spell sets, the potion takes careless play from 46% to 64% wins on floor 18 and from 33% to 49% on floor 21, and changes little on floor 24
- [x] The Runesmith: on one floor in each of 10 to 14, 15 to 19 and 20 to 23. He shows three runes and carves one on a spell for 25, 30 or 35 gold, for the rest of the run. Echo (every 4th cast free), Haste (first cast on a floor free, ready a turn sooner in a fight), Shelter (safe for 2s, 15% less damage that turn), Greed (its kills pay double, +5 gold for a final blow). Simulated: none of them moves a boss fight much. Prices are a first guess, to tune after playing
- [x] Boons and the Runesmith in Phase 10 as well. Matt's call: nothing you like in a normal run should be missing there
- [x] Fusion, the big one. The Twins (from floor 11, and once more from 16) fuse a pair with both spells at rank 5 into one stronger spell for the rest of the run, which frees a slot for a new spell at rank 1. All seven pairs have a fused spell of their own. With nothing to fuse, they follow you down until there is. In Phase 10 as well
- [x] Orbit, their mini game: your two spells circle a ring in opposite directions, and you tap as they cross. Three rounds, about 20 seconds: steady, then changing speed, then turning round. Three misses in a round cost a heart, never your last, and you can try again. It replaced the Binding, a sliding puzzle that didn't click with Matt
- [ ] Tune Orbit after playing (`ROUNDS` in `src/orbit.ts`)
- Not suggested: ranks 6 and up. They only move the wall, need new numbers for every spell, and make bosses easier

Step 4: more to find on late floors, one at a time, best first
- [x] The locked vault: a sealed room you can see but not enter. One marked monster on the floor carries the key, and the vault holds a big prize. Gives a floor a goal besides the exit
  - One floor in every three from floor 10, so five a run. It fills a dead end behind golden bars, and no spell opens it
  - An ordinary monster glows gold and drops the key where it dies, whatever killed it
  - Take one of three: a free rune, a level-up, 25 gold, full hearts and a shield, or 5 shards. Only ones you can use are shown
- [x] The colosseum: a fake vault. The door slams behind you, a crowd roars, and you fight 3 to 5 ordinary maze monsters one after another, in the boss fight format. Needs the vault first
  - The arena allows only 3 of your spells, picked to break up your pairs and trios, plus your weapon. Always at least one that attacks and one that defends, if you hold them
  - Your battle health carries over from one monster to the next. Each has one simple trick from the maze: the goblin charges, the spider's bite is venomous, the skeleton rises once, the ghost locks a spell, the ogre slams
  - A small tell sets it apart from a real vault, such as bones by the door and a faint cheer as you come near
  - Winning pays better than a real vault: two of its three prizes. Losing costs 2 hearts and pays nothing, but never takes your last heart
  - About one vault in three is one. 3 monsters on floors 10 to 15, 4 to floor 21 and 5 after. The battle potion and Second wind stay out of it
  - Simulated wins with random spells at 2 or 3 hearts, careful and careless: about 61% and 52% with no upgrades, 89% and 82% with 195 shards of them. Made harder since (see "Difficulty levels")
- [x] Champions: now and then a monster is bigger, glows and has one extra trick (fast, splits in two, shielded once). Killing it drops a prize like the treasure goblin's
  - On about one floor in three from floor 10, one at most. Only goblins, looters, skeletons, spiders and rats: ogres and ghosts are unfair enough already
  - Red is fast. Green splits into two small ones, and pays when both are dead, but Banish stops the split. Blue's shield takes the first hit, whatever it is, and then it reels for a moment
  - Phase 10 has them too
- [x] Strange floors: now and then a late floor has a twist, named on arrival, with better pay to match
  - From floor 11, about two a run, never two floors in a row. Not on a floor with a vault or the Runesmith, and no champion there. Matt's call: not in Phase 10
  - [x] Pitch dark (not "Lights out", which is one of the Outcast's games): you see 2 steps and forget the way behind you, with twice the torches. Kills pay double gold and XP
  - [x] Rat king's nest: only rats, and a king who takes 3 hits, runs and calls 2 more rats at each. He holds the gold they steal. Two prizes for killing him, but you can just leave
  - [x] Goblin market: three stalls with one thing each at half price. Only goblins and looters, more of them, and each hit from one also costs 3 gold
- [x] The goblin's hoard: from floor 10, 3 catches in 10 also open a portal to a room of gold, about one a run
  - 12 seconds, no monsters, and the maze waits. Glides only stop at walls and pillars. You keep his usual prize as well
  - 35 gold in each room: 20 coins and 5 sacks of 3. Simulated, a slow player leaves with about 18 and a practised one with 25. To tune after playing
- A lost hero to lead out: now has its own section, "Heroes to find"

Step 5: the story (needs nothing from the steps above, so it can be built any time)
- [x] Matt reviews the texts in `docs/LORE.md`
- [x] An opening before each new run that says why you're hunting the wizard: four pictures, in full every time, with a Skip button
- [x] Longer, better text after you beat the Evil Wizard
- [x] More story in Phase 10, and a longer ending to it (Matt has reviewed the words)

Step 6: rebalance the bosses (next). Boons, runes, the battle potion and fused spells were all added after the last full pass
- Matt's call: fused spells were built to be fun in the maze first, and strong fights were left for this step. Keep the maze effects as they are, and tune the fight numbers
- In a fight a fused spell does what both halves do, at full strength, in one turn. That saves a turn, always sets off the pair's bonus, and frees a slot for a sixth spell
- Measured on floor 12, where the boss has 310 health, at rank 5 with no upgrades:

| Fused spell | One cast | Ready again on |
|---|---|---|
| True Sight | 177 damage | 4th turn |
| Firestorm | 98 damage, then burns for 12 a turn | 4th turn |
| Shatter | 82 damage, and stops its move | 6th turn |
| Aftershock | 58 damage after a 16 damage hit, and heals the 16 | 5th turn |
| Bristle | absorbs 48, 38 back for each hit | 5th turn |
| Vanish | dodges, 14 damage, decoy of 36 | 6th turn |
| Siphon | hex, 19 damage, heals 24 | 5th turn |

- True Sight is the clear outlier: two casts beat that boss
- [x] Teach `npm run sim` to play fused spells: `npm run sim -- normal` plays whole runs with them
- [x] Decide the aim with Matt: on Gaming, beating all 8 bosses about half the time at 200 shards, 75% at 500 and 100% with everything (see "Difficulty levels"). Before fusion, maxed and upgraded builds with careless play (`BOONS=1 SLIP=0.6`, 100 fights, four builds) won 96 to 100% on floor 21 and 83 to 99% on floor 24, and 93 to 100% with boons
- [x] Bring the fused spells closer together, True Sight first. Each has its own cooldown and strength now (`FUSED` in `src/battle.ts`). The table above is from before. Average wins on floors 12 to 24 against the bosses planned for Gaming, with upgrades (`npm run sim -- fused`):

| Fused spell | Before | Now | Strength | Ready again on |
|---|---|---|---|---|
| True Sight | 95% | 83% | 70% | 5th turn (was 4th) |
| Siphon | 92% | 81% | 93% | 6th turn (was 5th) |
| Firestorm | 87% | 83% | 95% | 5th turn (was 4th) |
| Bristle | 81% | 82% | 110% | 5th turn |
| Vanish | 78% | 83% | 110% | 5th turn (was 6th) |
| Aftershock | 76% | 83% | 110% | 5th turn |
| Shatter | 70% | 79% | 130% | 5th turn (was 6th) |

- The same pairs left unfused win 51 to 72%, so fusing is always worth it
- [x] Then the bosses, from floor 12 on, without making them unfair to a build that never met the Twins (see "Difficulty levels")
- [x] Check Phase 10 the same way, since fusion works there too (see "The Waking Dark" under "Difficulty levels")

## Difficulty levels
Three levels, picked on the title screen: **Chilling**, **Gaming** and **LOCKING IN**.

| | Chilling | Gaming | LOCKING IN |
|---|---|---|---|
| Player | Learning, or half paying attention | Knows the rules, decent build and decisions | Wants a wall to climb |
| Mistakes | Often, and barely punished | Cost you | End runs |
| To win | Just keep playing | A good build | Many shard upgrades, plus boons and fusions |
| Shards | Three quarters | As now | One and a half times |
| Unlocked | From the start | From the start (the default) | Once you've beaten the devil |

Decided with Matt:
- Easy is always easy and hard is always hard, whatever build-matching wants
- Good stats must feel good, above all on Gaming: with every upgrade you should beat its bosses, and the challenge beyond that is LOCKING IN
- First agree on what "as now" is, since the game has changed a lot (step 1)
- Levels apply in the Waking Dark too. Its 3 zones should climb the way the 8 zones of a normal run do: the first like floors 1 to 9, the second like 10 to 18, the last like 19 to 24
- A Chilling win opens the Waking Dark
- LOCKING IN shows from the start with a padlock and only says "Not yet", since nothing may hint at Phase 10 before its unlock. After that it says what it takes

### Where the game stands today
From `npm run sim -- normal`, which plays whole runs with the game's own cards, gold, vaults, runes, boons and fusions, 200 runs each. "All 8" is how often a run beats every boss if the maze never kills you, so real runs win less often. The maze is a guess, and the simulated player looks ahead better than a person. The 200 and 500 rows are builds with 180 and 445 shards in things that help in a fight, leaving a little for the maze.

| Shards | All 8, before the late-floor features | All 8, today | Today, careless (wastes 6 turns in 10) |
|---|---|---|---|
| None | 17% | 49% | 16% |
| 90 | 87% | 99% | 83% |
| 200 | 95% | 99% | 89% |
| 500 | 100% | 100% | 100% |
| All 1230 | 100% | 100% | 100% |

- Bosses stop being a threat after about 90 shards. Everything you buy after that hardly shows in a fight
- This fits real runs. Matt has around 200 shards and finds every boss easy, and when he dies it's in the maze. His daughter always dies in the maze too, around floor 15
- The trader's level-up card (Rare goods, 25 shards) helps the most of what was tested: without it, 200 shards beat all 8 bosses 83% of the time instead of 99%. Fusion makes no difference today, since those builds win anyway

### Suggested boss strength
Matt's targets for beating all 8 bosses on Gaming: about 50% at 200 shards, 75% at 500 and 100% with everything. Whoever finds that too easy moves up to LOCKING IN.

Health and blows, against today's bosses, before any matching:

| Floor | 3 | 6 | 9 | 12 | 15 | 18 | 21 | 24 |
|---|---|---|---|---|---|---|---|---|
| Chilling | x0.8 | x0.8 | x0.8 | x0.8 | x0.75 | x0.75 | x0.75 | x0.65 |
| Gaming (in the game) | x1 | x1.05 | x1.15 | x1.3 | x1.4 | x1.45 | x1.5 | x1.55 |
| LOCKING IN | x1.3 | x1.35 | x1.45 | x1.55 | x1.65 | x1.7 | x1.9 | x2 |

The first estimate for Gaming ended x1.6 and x1.7. It hit the targets too, but punished a run that never met the Twins, so the climb is spread over floors 12 to 24 instead. The other two rows are first estimates, and are in the game now.

How often each beats all 8 bosses, simulated the same way (Gaming as it is now, with 500 runs each):

| Shards | Chilling, careless | Gaming | LOCKING IN |
|---|---|---|---|
| None | 94% | 0% | not run |
| 90 | 100% | 28% | 3% |
| 200 | 100% | 46 to 50% | 2% |
| 500 | 100% | 79% | 12% |
| All 1230 | 100% | 98% | 76% |

- How well you play matters as much as shards. On Gaming, 200 shards win 34% for a sloppy player (wastes 4 turns in 10), and 500 shards 54%
- Fusing matters: without it, 200 shards win 15%, 500 win 39% and everything 76%
- With no upgrades the boss on floor 12 falls about 1 time in 3, so new players need Chilling
- These depend a lot on how the simulated player picks its cards: a smarter rule for swapping spells took 200 shards from 51% to 85% against the same bosses. So this is a starting point, to be tuned by playing

### Build-matching
Gaming only: a boss has up to 10% less health against a weak build and up to 10% more against a strong one, and its blows change by a third of that. Decided with Matt: Chilling is easy and LOCKING IN is hard enough already. It only ever helped, by up to 5%, until Matt beat every boss on his first try.

Since then, simulated wins against all 8 bosses are 54% at 180 shards, 71% at 445 (84% before) and 95% with everything. Each upgrade tried still raised them: from 55%, a better weapon gives 63%, and a heart or more health 64%.

How it works (`src/power.ts`):
- A power score from what helps in a fight: spell ranks, pairs, fused spells, runes, player level, weapon, health, Quick cast and the Sharp boon. The weights come from about 80,000 simulated fights. A fusion is worth about 4 ranks. Trios hardly matter against bosses, so they don't count
- It's compared with the usual build of someone with 200 shards at that boss
- Second wind doesn't count. When it did, buying it made every boss after the one it saved you from harder
- Full hearts count, not the hearts you have left, so arriving hurt never helps. The battle potion doesn't count, since you paid for that edge
- Fixed when the fight starts and saved with it, so a reload can't change it
- The colosseum and the Waking Dark have none
- The help says only that bosses go a little easier on a weak build. Nothing shows in the fight

How often a build beats all 8 bosses on Gaming, before and after (1500 runs each before, 400 to 800 after):

| Shards | Before | With matching |
|---|---|---|
| None | 0% | 0% |
| 90 | 28% | 33% |
| 200 | 49% | 50% |
| 500 | 76% | 76% |
| All 1230 | 99% | 99% |

- The biggest help is where weak builds got stuck: with no upgrades, the boss on floor 12 now falls 39% of the time instead of 32%
- Each upgrade was tested alone, on a new save and on one with 90 shards: every one still raises your wins
### In the maze
No matching here, only the level. The maze is what ends real runs today, so this matters at least as much as the bosses. With tougher bosses on top, watch that Gaming doesn't become too hard overall. First guesses, since the simulator can't judge the maze:
- Chilling: 2 more hearts, 2 hearts back per floor, twice as long safe after a hit, an ogre costs 1 heart, about a quarter fewer monsters (each pays more, so XP and gold stay the same), and you see 1 step farther, so floors go quickly
- Gaming: as now
- LOCKING IN: a heart back only every second floor, a quarter more monsters, 15% faster ones, and torches a third shorter (10 swipes). The extra monsters pay nothing: with pay, 500 shards beat all 8 bosses 41% of the time instead of about 10%. Warnings keep their length on every level, so what you've learned stays true

### The Waking Dark
Decided with Matt: the same aims as floors 1 to 24 on Gaming (50% at 200 shards, 75% at 500, about 100% with everything), and a run there uses the level picked on the title screen, then keeps it. Beating it on any level opens LOCKING IN.

What multiplies its bosses, whose own numbers are bigger:

| Floor | 27 | 30 | 33 |
|---|---|---|---|
| Chilling | x0.65 | x0.72 | x0.7 |
| Gaming | x0.85 | x1.15 | x1.2 |
| LOCKING IN | x1 | x1.35 | x1.35 |

How often each beats all three bosses if the maze never kills it (`npm run sim -- run`, 150 to 300 runs each):

| Shards | Chilling, careless | Gaming | LOCKING IN |
|---|---|---|---|
| None | 92% | 2% | 0% |
| 90 | 99% | 24% | 1% |
| 200 | 100% | 52% | 14% |
| 500 | not run | 87% | 38% |
| All 1230 | not run | 95% | 69% |

- On Gaming at 200 shards the three bosses fall 100%, 88% and 56% of the time, so it climbs. Before, it was 94%, 97% and 89%
- Spreading ranks evenly instead of making a pair ready for the Twins wins 45% at 200 shards and 79% at 500
- The mazes climb too: 17, 20 and 23 monsters on Gaming, and fewer traps in the first zone. With a guess at what they cost in hearts, whole runs win about 34% at 200 shards, 71% at 500 and 89% with everything
- The older endgame figures left out gold, the trader's level-up card and fusion, so it was easier than they said
- The colosseum there follows: 75 to 84% at 200 shards on Gaming

### Rules around it
- A run keeps the level it began on. Changing it on the title screen only affects the next new run. Saves from before this count as Gaming
- Title screen: one button showing the level, which opens a panel with the three and a line on each
- A shortcut works on the level it was earned on, or an easier one. You hold one for each level
- The shard rate counts for everything a run pays, bets and vaults too, rounded up
- Wins and the best floor are counted per level, and the backup code carries them

### Steps
- [x] Teach `npm run sim` to play whole normal runs, and measure where the game stands
- [x] Check that against real runs: around 200 shards, bosses easy, deaths in the maze
- [x] Agree on Matt's targets for Gaming
- [x] Give the bosses the Gaming row above, the new "as now" (`boss` in `src/difficulty.ts`). This is also the boss half of step 6 in "Late floors worth playing"
- [x] Make the colosseum keep up with them, up to floor 24: 200 shards won it 93 to 98% of the time in whole runs, and now 72 to 89%. 500 shards win it about 94%
- [x] The level itself: title screen button and panel, saved with the run, shards, records, backup code, help. The panel also opens by itself before your first new run
- [x] Boss and colosseum strength for Chilling and LOCKING IN: the rows above. The colosseum changes as much as the boss of its zone
- [x] Maze changes for each level
- [x] Build-matching: the power score, then its limits. Gaming only
- [x] The Waking Dark: its zones on the same climb, the levels there, and the LOCKING IN unlock
- [ ] Tune by playing

## Heroes to find
More heroes, who are lost in the dungeon. You find each one, talk to them, and lead them back to the stairs you came in by. Petra leads you to the exit instead. Matt approved the looks and every line they say.

- They follow about three steps behind you, on the path you walked. Your glides, your spells and traps never hurt them, but one touch from a monster and they run off until another run
- One hero per run, on a random floor, in this order: Petra (floors 7 to 12), Moose (13 to 18), Gibbz (19 to 24). The next only turns up once the one before is rescued. Taking the exit or a ladder leaves them behind
- The title screen gives no hint of them. The next visit after a rescue, they walk in and take a place among the portraits

Steps
- [x] New order for the portraits: wizard, Broom Rider, Ember Rogue, Bunny Girl
- [x] Moose, a Maine coon tabby in a wizard hat, on a floor from 13 to 18 (it was 24), with a practice link
- [x] His arrival on the title screen, and the rescued heroes in the backup code
- [x] Wick, a friendly demon, somewhere in Phase 10
- [x] Petra, the warrior princess, thought up by Matt's daughter. She charges to the exit and you keep up. Played, she glides into monsters unhurt, and her weapon hits three times as hard for 5% weaker spells (nerfed since: see "Notes from Matt's next playthrough")
- [x] A note on how each found hero plays: the first time you pick them, and in the help once rescued
- [x] Gibbz, a painted turtle with a beard and a hat too big for him, with a practice link. A touch from a monster sends him into his shell for 4 seconds, and a second touch sends him away. Matt approves every line he says

## After the review
Picked by Matt from the review on 2026-12-24. Each one gets scoped with him before it's built. No rebalancing after each feature: one pass at the end, from his run logs.

Foundations
- [x] Run log. The last 100 runs, kept quietly on the phone (not practice), with a "Copy log" button on the run history page (in Settings), to paste to Claude. For each run: difficulty, hero, upgrades, spells, floors, bosses, gold, swipes, time, every heart lost (what took it and where) and what ended it
- [x] Seeds: one number for each floor decides its maze, people, monsters, items and traps, so it can be made again. Closing and reopening the app gives the same floor (it used to give a new one), and that costs nothing: the run log counts replays, to see if it matters. The number is on the Run tab of Your build, in the run details and in the copied log, and `&seed=` on the practice link opens that floor. What happens as you play stays random. For the daily dungeon, the cards and the other rolls between floors still need seeding
- [x] Auto-pause: leaving the app opens the pause menu in the maze. Timed games (the Outcast's, Orbit, the hoard) stop behind a cover that hides the board, with a 3-second countdown when you come back. Knife Dance and Orbit show the frozen board for its last second
- [x] Settings: replaces the difficulty button on the title screen. Holds difficulty, run history, backup, music, sound and screen shake
- [x] End screen: says what killed you, and a "Run details" button opens a page with your build, time, swipes, kills, gold, hearts lost and to what, and one highlight
- [x] Run history: totals at the top (runs, wins, deepest floor, deadliest monster, most used spell), then the runs. A tap opens the same details page
- [x] First-meeting cards: the game stops for a picture, a name and one line, the first time you see each monster, trap, person and boss, even mid-glide. Everyone sees them all once, Matt too. Phase 10's show only a name, and a false door gets its card once it bites. No cards for items, strange floors, webs, the colosseum (it has its own page) or the lost heroes. A swipe under way is kept, and nothing can hurt you for 0.7s after a card. Also counts what you've met and killed for good (`mm.known`, in the backup code), filled in from the run log, for the bestiary and feats

The maze
- [x] Snappier swipes: you move as soon as the swipe is clear, not when the finger lifts, and one swipe made mid-glide is remembered. A hit, a menu, or a glide that's cut short forgets it. Turning without lifting is another swipe. Arrow keys do the same
- [x] Corridor run: keep the finger down to follow the corridor. Stops at junctions, people (without opening anything), traps you've seen, doors and mirrors, and never runs with a monster in view. Lifting stops at the next corner. Each corner still counts as a swipe for torches and spells. Aimed spells never run on
- Switched on for real runs on 2026-12-24, all together: loops, varied starts, shapes and terrain. The Waking Dark has the loops and starts
- [x] Loops: none on floor 1, 1 or 2 on floors 2-6, 2 on 7-10, 3 on 11-16 and 4 from 17 on. They never use up a dead end, which traders, vaults, exits and catching the treasure goblin need. At full size, the shortest way to the exit drops from about 112 swipes to 73 in winding mazes, 47 in branchy and symmetrical ones and 38 in long halls (other starts count in that too). Matt is fine with shorter floors, and with loops that lead round the first spikes, vent or web. If they feel too short, go back to 2 loops
- [x] Varied starts: anywhere along the outer edge, not in the middle, so the exit can still be far away
- [x] A shape and terrain for each zone (below). The Sanctum's three floors never share a shape. Every floor is checked, so terrain can never trap you or block the exit
- Ice: 2 patches on floor 10 and 3 on 11 and 12, about 1 cell in 6. Pale blue floor where you slide past openings, until a wall or the end of the ice. A swipe made while sliding turns you at the next opening that way. Slower than a normal glide, with openings a few cells in, so there's time to swipe. Monsters aren't affected, and hitting one ends the slide
- Sand: 3 patches on floor 13, 4 on 14 and 15, each 5 to 9 cells, about 1 cell in 10. You wade at a third of your speed, monsters at half of theirs, and they notice you from 2 cells closer. On about 9 floors in 10 a patch lies across the shortest way, with a way round about 9 steps longer: cross it to sneak, or go round in a hurry. Never across every way to the exit. It replaced conveyor belts, which were annoying around turns
- Fading walls: 4 on floor 16, 5 on 17 and 6 on 18. Solid for 4 seconds, gone for 4, each in its own time, and they shimmer for the last second. Only ever shortcuts. Monsters use them, the treasure goblin doesn't, and Blast opens one for good
- [x] The big switch: all of it on for real runs, with its help page, "Ice, sand and gates"
- The Sanctum's mix: each floor has two of ice, sand, fading walls and gates, in smaller amounts, and a run never gets the same pair twice
- One-way gates: 2 pairs on floors 19 to 21, each gate with a twin on the other side of the maze that opens the other way. Always on loops, so there's a way round. Monsters obey them, so one can shake off a hunter. Ghosts and Blink pass, and Blast breaks one
- Violet torches: 3 on floors 7 and 8, 4 on floor 9. They light the cells within 2 steps, even through the fog, and show the monsters there. Those don't count as in sight for spells
- Snappier swipes and Corridor run shipped first, by themselves, since they're controls. The maze changes below them ship all together. The Waking Dark gets loops and varied starts, but no new terrain
- To watch in the run logs: long halls make goblins, rogues and wall arrows more dangerous, since they need straight lines

| Floors | Zone | Shape | Terrain |
|---|---|---|---|
| 1-3 | Goblin Warrens | Branchy | None |
| 4-6 | Webbed Hollow | Long halls | Webs, as now |
| 7-9 | Violet Crypt | Winding, as now | Violet torches on the walls |
| 10-12 | Frozen Catacombs | Long halls | Ice |
| 13-15 | Ember Forge | Branchy | Sand |
| 16-18 | Spectral Deep | Winding | Walls that fade in and out |
| 19-21 | Mirror Halls | Symmetrical | One-way gates |
| 22-24 | Wizard's Sanctum | Different each floor | A mix of the four above |

Early floors
- [x] Champions: one in every zone, from floor 1 on, with the same prizes as now. Tricks arrive one at a time: splits from the start, shielded from floor 4, fast from 7
- [x] Early strange floors, about one a run on floors 4 to 9. Lantern night (new): no fog, half again as many monsters. Payday (new): only looters, each with double gold. The goblin market from floor 7. Pitch dark and the Rat king stay at 11 and deeper
- [x] Relics: passive items for the run that change how you move and explore, not more boss damage. Pick 1 of 3 on floor 2, then after the bosses on floors 6, 12 and 18. Feats can unlock more later

| Relic | What it does |
|---|---|
| Ram's horn | Gliding 6+ cells kills any ordinary monster, even head-on |
| Soft shoes | Monsters notice you from 2 cells closer |
| Magnet stone | Items within 2 cells fly to you |
| Grave dust | Skeletons never rise again |
| Miser's coin | A hit takes 8 gold instead of a heart, if you have it |
| Twin orb | Orbs charge two spells, but there are half as many |
| Glass heart | 2 more hearts, but only bosses heal you between floors |
| Spring heel | Once a floor, hit the same wall twice to break it |
| Old compass | Points to the exit for your first 5 swipes on a floor |
| Moth lantern | Torches last twice as long, but ghosts see you from farther |

- [x] Cursed chests: three a run on floors 3 to 22, at least three floors apart, in dead ends. The prize and the curse are both shown before you decide, and you can leave and come back. One curse at a time, lifted once you've cleared three floors. Prizes: a relic (the rarest), a spell rank, or full hearts and a shield. Curses: Dim eyes (see 1 step less), Loud steps (monsters notice you from 2 cells farther), Marked purse (everything costs double, never with a relic), Open wound (no heart for clearing a floor). The Waking Dark has one a run
- [x] Fork in the stairs, once a zone: two doors, each with a hint that always means the same. "Something growls" is a champion, "It smells of gold" the treasure goblin, "Chains rattle" a cursed chest, "A strange light" a strange floor, "Silence" fewer monsters and less pay. From floor 4, leading to the 2nd or 3rd floor of the zone. Doors move what was coming rather than add to it, and what you leave is gone
- The Waking Dark gets relics (one picked with the draft, done) and cursed chests (done), but no fork

Variety
- [x] Alternate bosses, starting with three. Each can only turn up once you've beaten the usual boss there in an earlier run, and then it's a coin flip. The Evil Wizard takes the shapes of the bosses you met on that run

| Floor | Boss | Trick |
|---|---|---|
| 9 | Candle Monk | Lights a candle each turn, two when he chants, and four mean a huge blow. Every hit you land snuffs one, until all four burn |
| 12 | Frost Queen | Do the same thing again within 2 turns and she freezes it for 3 turns. A frozen weapon still hits for half |
| 15 | Magma Wyrm | Dives under the lava for 2 turns, where only burning reaches him, then erupts and is weak for 2 turns |

- [x] Two more Outcast games. Rat Race: you and his rat start in opposite corners of one maze, and the first to the cheese wins. Fireflies: tap 12 in 15 seconds, and a wasp costs 3 seconds. No sliding puzzles: the Binding didn't click
- [x] Redesign Bunny Girl (then Moon Girl), who looked too much like Sailor Moon: a white rabbit hood, a crescent moon for a bow and a quiver on her back
- [x] New looks for the first two, close to the old ones. Broom Rider: highlights, windswept hair and a red scarf. Wizard: highlights, a crooked hat, a red scarf and a blue crystal on his staff
- [x] A new look for Moose, close to the old one: highlights, a crooked hat, a fluffier chest and a red cape
- [x] A new look for Gibbz, close to the old one: highlights, a glowing spiral and a gold rim on his shell, a red scarf and a longer beard. The shell he hides in matches
- [x] A new look for Petra, close to the old one: highlights, a gold edge on her hammer and a tall crown
- [x] A new look for Wick, close to the old one: highlights, gold on his horns and a red scarf
- [x] A new look for Ember Rogue, close to the old one: highlights, bigger flames, a glowing edge to his hood, yellow eyes and a darker mask
- [x] Moon Girl is now called Bunny Girl, with a new look close to the old one: highlights, a bigger moon for her bow, a red scarf and a floppy ear
- [x] A perk for each hero, with no drawbacks. A run keeps the hero it began with. The chosen hero's perk shows under the portraits, on the Run tab and in the help

| Hero | Perk |
|---|---|
| Wizard | A card reroll to start with, and one more for each boss he beats |
| Broom Rider | Dodges the first hit in the maze in every zone |
| Ember Rogue | Starts every floor with a lit torch, and his torches last 10 swipes longer |
| Bunny Girl | Her first spell on each floor is free |
| Petra | Her own rules: her own swing is 3x as strong (weapon upgrades count once), spells do 20% less damage and hold 2 fewer charges, and she glides into monsters unhurt |
| Moose | Rats that see him freeze, and can't hurt or rob him |
| Wick | The first monster to spot him on each floor takes him for a friend, and wanders off for 8 seconds |
| Gibbz | His shell takes the first hit in every boss fight |

- [x] Ember Rogue (a he) and Bunny Girl have to be earned: he climbs out of the Forge Golem's chest on floor 15, and she hops down a moonbeam after the Lurker on floor 9. Everyone, Matt too, found all their heroes again from the start, once: shards, upgrades, wins and records stayed
- [x] A short animation on the title screen every time you pick a hero, one for each of the eight
- [x] Gibbz the turtle: see "Heroes to find"
- [x] Reminder for Matt: ask his daughter if she wants to design another hero (Petra)

Last
- [ ] Balance pass over everything above, from the run logs
  - [x] From the first 10 logs (2026-12-26): a slit's glow and sound come through the fog, since arrows cost 28% of all hearts and could shoot unseen. The Silence door gives a heart back (never picked in 10 offers). The log keeps which relics and runes were on offer
  - [ ] If arrows still lead after that: 2 slits instead of 3 on floors 20 to 24

## Fixes from Matt's playthrough
- [x] The Runesmith's prices go by runes bought: 15, 25, then 40
- [x] Build-matching goes both ways on Gaming, up to 10%
- [x] Two new heroes met in a run at most, and an old save can't bring a lost hero before his turn
- [x] Back on "Your build" goes to the page before
- [x] No gold in vaults before floor 16
- [x] The trader's Specials tab flashes in bright green
- [x] Every goblin stall sells the same three things, picked from what you can use
- [x] Messages as a floor starts, leaving someone behind and the endgame's story wait for a tap
- [ ] Check boss strength against Matt's next run logs

## Notes from Matt's next playthrough
From 2026-12-25, agreed with Matt, in the order to build them.

- [x] Lost heroes can't always be led out. Since the new mazes, the entrance can be in the middle of a straight corridor, where a glide doesn't stop, and Moose, Gibbz and Wick only leave once you stand still on it. That's about 4 floors in 10 where Moose and Gibbz turn up. Glides stop at the entrance while someone is following you
- [x] With that fix: ask before you leave a floor with a lost hero following you, by the exit or by a ladder. With Petra, only on a ladder: she wants you to take the exit
- [x] A more fun animation for Moose when you pick him on the title screen: he stalks a drifting spark, wiggles, pounces, misses and tumbles, then sits up and washes as if he'd meant it
- [x] A little story for every hero when you pick them, as good as Moose's: drawn poses, a slip and a moment of real skill in each. Moose now catches the spark in the end
- [x] The Twins came too early: on floors 11 to 13, 2 to 58% of simulated runs have a pair ready, depending on upgrades. With nothing to fuse, they now give you something, once a visit, with no game to play: a rank for a spell of your choice from your pairs or, with no pair, a new spell that makes one, at the rank of the one it replaces. They still come along until you're ready to fuse
- [x] The Tinker: she fuses a pair early, once a run, on one of floors 5 to 9, as soon as both spells are rank 2. The fused spell takes the lower rank and holds 2 charges until rank 5. The Twins stay as they are
  - Her game is the Seam: drag a torch up a crooked crack, not too fast and not too slow, and three holes ruin it. A try is free; a loss empties both spells, and she's there for another go further down
  - Simulated, 200 runs each, with her game won 3 times in 4: runs that beat floor 24 go from 2 to 11% with no upgrades, 53 to 68% with 180 shards and 84 to 85% with 445 (77 to 88% in an earlier 200)
- [x] Cursed chests: Matt turned every one down. Now you pick one of two prizes, a relic or two ranks on one spell, with no more heals, and every curse has an upside. Loud steps: kills pay double gold. Dim eyes: double XP. Open wound: every 4th kill charges a spell. Marked purse: each floor starts with a lit torch, and torches last twice as long. If they're too strong, curses that last 4 floors come before weaker prizes
- [x] Runes that can be upgraded, so the Runesmith and the vault's free rune still matter once your spells have them. Carving the same rune again makes it "deep", once per rune: Echo every 3rd cast, Haste the first two casts on a floor, Shelter 3 seconds, Greed triple gold. Against bosses: Echo every 3rd cast, Haste's first cast of a fight needs no recovery, Shelter 25% (was 15%), Greed +10 gold. The Runesmith shows runes you can deepen first, and fusing two spells with the same rune makes it deep
  - Simulated: whole runs win 1 or 2 more in 100 with them, which is within chance. Only Shelter shows in a single fight: on Ward, in one set on floor 12, it takes careful play from about 26% to 51%, and deep to 73%. Watch it in Matt's run logs
- [x] Goods only the goblin market has, each with a catch, added to what it sells now: a stolen relic that comes with a curse, a mystery sack, and a spell rank paid for with a heart. The trader's Specials stay as they are, one-floor items included. One at each stall: a relic for 10 gold with a curse for 2 floors, a sack for 6 gold (3 in 4 hold a prize, or else a looter runs off with the gold), and a rank for a heart
- [x] More spells, pairs and trios, so there are more builds to choose from than Phantom and Reaper. Scope the list with Matt first. To start from: Swap, Magnet, Quake and Tame in `docs/IDEAS.md`, and Reveal, the only spell in no trio
  - Agreed with Matt on 2026-12-25: five spells, six pairs, each with a fused spell, and two trios. Magnet is out, since the Magnet stone relic does it; Gust and Flare came in instead. No spell is in two trios
  - [x] Gust, with Backdraft (Gust + Ember). It blows monsters down the corridor: fire, spikes, vents and each other kill them, and at rank 5 walls do too. Boss: puts its next move off by a turn, and braces it as Freeze does. Fused, a wall of fire rolls round the bends. Simulated, the fused spell wins about 85% on average, against 85 to 88% for Firestorm, Shatter and Vanish
  - [x] Tame, with Blood Bond (Tame + Drain). A monster joins you, kills the next one that comes within 2 steps, then leaves: 2 kills at rank 3, 3 at rank 5. Boss: bites every turn until a blow gets through to you. With Blood Bond, each pet's first kill gives a heart, and bites heal for half. Fused, a pack of up to 3. Simulated, the fused spell wins about 88% on average, but it's better than the others against the Evil Wizard (about 80%, against 40 to 45%) and a little worse on floor 21. If rank 5 is too strong in the maze: 2 kills and a longer leap
  - [x] Spirit pets: Tame is now Possess. You pick a Wolf, a Fox or an Owl when you get it, it follows you, takes over monsters and fights bosses itself. The Wolf kills ogres and bites hardest, the Fox leaps further and trips the boss, the Owl lights up the maze and takes two blows to scare off. Simulated on floors 6 and 9, all three do a little better than the spell did before, and the Owl does best with a fused or paired spell on floor 6. If it's too strong: a softer bite
  - [x] Swap: you trade places with the first monster in line, which is dazed for 3s, 6s from rank 3. Fire, spikes, a vent or deadly brambles where you stood kill it. At rank 5 the rest of the line is dazed too. Boss: 30 to 50% of its next blow hits it instead of you. Simulated, it does about as well as Decoy
  - [x] Familiar (Swap + Tame): when something would hit you, your pet jumps in the way, takes the hit and leaves. Boss: your pet stays when Swap turns part of the blow. Fused, what you trade places with becomes your pet, for 3 kills or one hit
  - [x] Ensnare (Swap + Thorns): brambles grow where the monster you trade places with lands, and it stays dazed twice as long. Boss: what Swap turns back hits 50% harder while Thorns is up. Fused, killing brambles burst out 2 steps around the spot you left. Simulated, both fused spells win about 89% on average, and Ensnare does better than Familiar on floor 18 but worse against the Evil Wizard
  - [x] Quake: stuns everything within 3 steps for 3s, even behind walls, 5s from rank 3, and 5 steps at rank 5. It costs a charge even if nothing is near, or it would search the fog for free. Boss: hits 25% harder for each of your other spells that's recovering. Simulated, it does about as well as Swap
  - [x] Landslide (Quake + Gust): stunned monsters die when Gust blows them into a wall or each other, even ogres. Boss: a recovering Gust counts as two spells for Quake. Fused, one tap throws everything within 5 steps away from you, and what they hit kills them. Simulated, the fused spell wins about 83% on average, against 87 to 89% for Shatter, Ensnare and Familiar. If it's too strong in the maze: 4 steps
  - [x] Flare: lights a corridor to its end for the rest of the floor and dazzles everything in it for 3s, 5s from rank 3. At rank 5 the light also goes 3 steps into side passages. Boss: hits up to 75% harder the healthier it is. Simulated, it does about as well as Quake and Swap
  - [x] Daybreak (Reveal + Flare): Reveal also sends a Flare down all four corridors. Boss: after Reveal, Flare hits as if it were at full health. Fused, light pours round every bend within 12 steps, and turns skeletons, ghosts and necromancers to dust. Simulated, the fused spell wins about 87% on average
  - [x] Trios. Simulated on strong builds over floors 9 to 24, trio off and then on: Tempest 36 → 54%, Puppeteer 40 → 42%, against 41 → 53% for Avalanche, 59 → 72% for Wildfire, 77 → 81% for Phantom and 42 → 80% for Reaper
    - [x] Tempest (Quake + Gust + Flare): Gust is a tap and blows down every corridor at once, as far as you see or Flare has lit, until what it throws hits something. Boss: Gust also hits with a third of Quake and of Flare. Fused, Backdraft rolls every way and Landslide also throws what stands in Flare's light
    - [x] Puppeteer (Reveal + Swap + Tame): for 10 swipes after Reveal you see every monster in your row and column, and Swap and Tame reach the first one through walls and fog. Boss: Reveal's bonus also counts for what Swap turns back. If Swap skips too much of a floor: cap it at 8 steps
  - [x] The third spell of a trio is twice as likely on level-up cards once you hold the other two, since 18 spells make trios about half as common
  - [x] Boss balance for all of them in the simulator: whole runs win as often as before the trios (51 → 50% with 180 shards, 74 → 74% with 445). `npm run sim -- trios` compares them
- [x] Second round of pairs and trios, picked by Matt on 2026-12-25 from a ranked list: five pairs, each with a fused spell, and three trios. Every spell is now in exactly two pairs, and in one or two trios. The rule for trios is now: at most two for a spell, and no two trios share more than one spell. The trios that would complete the set are in `docs/IDEAS.md`
  - [x] Lightning Rod (Lightning + Decoy): Lightning also strikes your decoy, wherever it stands, and everything within 2 steps of it. Boss: a third hit while a decoy stands. Fused, a decoy that strikes what comes near, 5 times
  - [x] Homeward (Ward + Recall): jumping back to your mark gives you a free ward. Boss: Recall also absorbs half of what it heals. Fused, the hit your ward blocks sends you back to your mark
  - [x] Witchlight (Hex + Flare): monsters are hexed for as long as they stand in Flare's light. Boss: Flare makes a hex last a turn longer. Fused, the light also creeps on, a step with each swipe. If it makes floors too safe, above all with Daybreak: the hex ends after 10s in the light
  - [x] Shadowstep (Blink + Banish): Blink destroys whatever you jump through or land on, for good. Boss: Banish hits 50% harder after a dodge. Fused, a longer jump that also takes what's beside it
  - [x] Permafrost (Freeze + Quake): Quake ices monsters instead of stunning them, even behind walls. Boss: Quake takes a turn off Freeze's recovery. Fused, the ice spreads to whatever comes next to it
  - [x] Trios: Moth to the Flame (Hex + Flare + Ember) walks hexed monsters into the nearest fire, Wild Hunt (Tame + Drain + Gust) sends your pets charging down the corridor, and Bait and Switch (Lightning + Decoy + Swap) trades places with your decoy on a second tap, with lightning where you stood
  - [x] The third spell of a trio no longer has double odds on level-up cards, now that there are nine trios. Pair finder still puts it first
  - [x] Simulated. Fused spells win 73 to 82% on average, against 80 to 92% for the older ones. Trios off and then on: Moth to the Flame 40 → 49%, Wild Hunt 62 → 70%, Bait and Switch 53 → 67%. Whole runs: 53 → 54% with 180 shards, and 74 → 79% with 445, so strong players have it a little easier. If that shows in Matt's run logs, start with Lightning Rod
- [x] Sand instead of conveyor belts, which Matt found annoying around turns: on floors 13 to 15 and in the Sanctum's mixes. It never moves you. You wade slowly, so do monsters that walk, and it muffles your steps. Petra slows down in it too, so you can keep up with her
- [x] Petra was far too strong, in the maze and with an upgraded weapon. Her spells do 20% less damage (it was 5%) and hold two fewer charges (1, 2 from rank 2, 3 from rank 4), and only her own swing is tripled: a fully upgraded hit does 43 instead of 63
  - Simulated: whole runs won go from 62 to 27% with 180 shards, and from 84 to 57% with 445. A hero with no perk wins about 55 and 79%. Gliding into monsters unhurt isn't counted, and neither are the fewer charges. Watch her in Matt's run logs

## Hero perks, second look
From Matt's run logs, once he had played with the perks. Lil' Witch, Bunny Girl, the Wizard and Petra stay as they are.
- [x] Ember Rogue: each kill adds 3 swipes to his lit torch. The Torches upgrade already lights every floor, so half his perk did nothing
- [x] Wick: the friend he makes on each floor stays one until he leaves, and can't hurt him. It used to last 8 seconds
- [x] Gibbz: once a floor, his shell also takes a monster's hit, if he's standing still
- [x] Moose: rats pay him 1 extra gold
- [ ] Watch Petra in the run logs. If she's still too easy, trim her gliding, not her spells

## Shard shop review
- [x] Breather (Body, 30 and 50): beating a boss gives back 1 more heart, then all of them. Simulated boss wins don't move (74, 72 and 74% with 180 shards on Gaming), so it only helps in the maze
- [x] Relic hunter (Explore, 30 and 60): four relics to choose from instead of three, then one more pick on floor 10
- [x] Trader's map, second purchase (35): also marks vaults, the Runesmith, the Tinker and the Twins. The Outcast, cursed chests and lost heroes stay a surprise
- [x] Rare goods first in Gear, with a clearer text. It's worth the most by far: 38% of runs beat all 8 bosses without it and 68% with it
- [x] Sure-footed costs 25 (was 35)

## How to play as a menu
- [x] Sections, then topics, then the text, instead of one long line of pages
- [x] Opens from the pause menus too, in the maze and in boss fights

## Starting over
- [x] "Start over" in Settings erases everything but the sound, music and shake settings. It shows the backup code first and takes a second tap

## More heroes on the title screen
Asked for by Matt on 2026-12-26.

Portraits in pages of four
- [x] Swipe the portraits sideways, or tap the dots under them. The main page always has the Wizard, Lil' Witch and the two newest unlocks; older ones follow on the next pages, newest first
- [x] Newcomers always walk in on the main page. Dots only count pages with heroes, so they hint at nobody
- [x] The order heroes joined in is saved, and in the backup code

Shard bonus for one hero
- [x] One hero on the title screen pays 50% more shards for a run, more likely one you've played less in your last 20 runs, and never the same one twice in a row. Not in the Waking Dark
- [x] It stays until a run that cleared at least 3 floors ends, so neither a reload nor giving up at once rolls a new one
- [x] A small shard by a page's dot when the bonus hero is on another page

Four more heroes
- [x] Latch, a chest with teeth and feet. Takes both prizes from a cursed chest, with its curse. Joins after you outlast 3 curses: the next chest you find stands up
- [x] Nib, the treasure goblin, tired of running. His first purchase on each floor is half price. Joins the 5th time you catch him
- [x] Fojo, a rogue at home among traps. Perk: traps don't affect him. Arrows and flame vents don't hurt him, he walks over raised spikes and sees through smoke. Joins once traps have got you 10 times: arrows, vents and smoke count, spikes don't, since they rise behind you on their own
- [x] Sasha, a purple-haired soldier who loves to eat. Perk: she starts with bread and a potato in her bag, and hearts from refills and treasure count double. Not from Drain, nor for clearing a floor. Joins once you've healed 10 hearts with refills, treasure or Drain
- [x] For each: sprite, perk, how they join, their lines, their show, the help, the backup code, a simulation (not for Fojo: traps only bite in the maze, which the sim doesn't play)
- [x] Every hero you unlock tells their story as they join, in a few boxes. The Wizard and Lil' Witch are there from the start and have none
- [x] One new hero a run at most (was two), so they come at a slower pace

## A first win ends the run
Decided by Matt on 2026-12-26, to slow down how fast heroes are unlocked. Built after the four new heroes.
- [x] The first time you beat each boss, the run ends as a victory: it pays its shards, the end screen names the boss, and you go back to the title. Normal runs only. Alternate bosses don't count, and the Evil Wizard ends a run already
- [x] A hero who joins after that boss still introduces themselves first
- [x] A story beat about that boss plays right after the win, before the end screen and the title. In order: the boss falls, a hero who joins there introduces themselves, the beat, the end screen, the title. The run is paid and ended before any of it, so closing the app loses nothing. Each waits for a tap. Approved by Matt:
  - Goblin King: "The goblins have no king tonight. In the village, someone dares to open a shutter."
  - Spider Queen: "They burned her webs off the old well. It's still frozen, but at least you can see the ice."
  - Lurker: "For the first time in years, nobody checks under the bed."
  - Skeleton Warrior: "The village buried him with honors, and a very heavy stone. Just in case."
  - Forge Golem: "The forge has gone cold. The smith says the last of the iron glowed like a sunrise."
  - Wraith: "The wailing has stopped. The whole village slept through the night. It's a long one."
  - Mirror Witch: "Your reflection only does what you do again. You check twice. One door left."
- [x] Goes by the bosses you've beaten since your last Start over. Matt has started over, so nobody's record needs resetting

## Spells are remembered over time
Asked for by Matt on 2026-12-26. You start with Blast, Ward, Freeze and Reveal, and the other 14 come back one by one.
- [x] First wins: Goblin King (Blink, Lightning, Gust), Spider Queen (Thorns), Lurker (Hex), Skeleton Warrior (Banish), Forge Golem (Ember), Wraith (Drain), Mirror Witch (Decoy)
- [x] Heroes: Bunny Girl (Flare), Petra (Quake), Moose (Possess), Nib (Swap), Fojo (Recall)
- [x] Locked spells stay hidden, and are never on offer anywhere. The practice link has them all
- [x] Everyone starts over from nothing, once
- [x] Matt approved the twelve lines (`docs/LORE.md`)

## Notes from Matt's full playthrough
From 2026-12-28, after he beat the Evil Wizard, with 14 run logs (11 real runs, 3.9 hours). Agreed with Matt on 2026-12-28, in the order to build them, one session for each heading. Lists marked "scope with Matt" still need his picks, and he approves every new line, name and look.

Smaller mazes
- [x] The mazes get too big too fast, and floor 17 is far too big. In the logs, time on a floor follows its number of cells: 26s on floor 1, 82s on floor 9, 149s on floor 17
  - One size for each zone, 7, 8, 9, 10, 10, 11, 11 and 11 columns. Floor 17 goes from 330 cells to 176, about 80s, and the mazes of a full run from about 41 minutes to 25. Deep runs keep their size for now
  - Checked with `npm run sim -- mazes 100`: terrain fits everywhere. On floors 11, 12 and 22 to 24, 1 to 4 halls in 100 are short of dead ends, which the game would have to redraw
  - Monsters, traps and terrain have to shrink along, but a floor keeps its gold and XP. Run the balance simulations again
  - Shipped on 2026-12-28: 3 to 12 monsters a floor instead of 3 to 21, and those that are left carry the pay of the missing ones. Simulated runs came out the same as before. The simulator only guesses how many hearts a floor costs, so check the next run logs for whether runs got easier

Level-ups
- [x] Still offer spell changes once every spell is at rank 5. They were there, behind "Swap a spell instead" on the boon screen, and Matt never noticed. Two boons and one new spell side by side, with a button for more swaps
  - Shipped on 2026-12-28. The spell shown is the one that fits best (a trio, else a pair), at the rank it arrives at

The Outcast
- [x] His games are a bit too hard on late floors. In the logs: no bet lost on floors 1 to 12, 3 lost from 13 on, with at least 2 won there. Matt finds Knife Dance and the two maze games (Lights Out and Rat Race) the hard ones, so only those change: floors 13 to 18 go halfway between today's levels for 7 to 12 and 13 to 18, and 19 to 24 get today's level for 13 to 18. Three Skulls and Fireflies stay
  - Shipped on 2026-12-28. Check the bets in the next run logs for whether it's enough
- [x] Put the game and its result in the run log, so each one can be tuned
  - Shipped on 2026-12-28, also in Run details. Closing the app in the middle of a game shows as "quit"

Heroes
- [x] Nib is too early and not a satisfying first unlock. Only treasure goblins caught on floor 10 or deeper count for him. Whoever has him keeps him
- [x] Someone better joins in the first few runs. The moon heroine, after the first win over the Goblin King (floor 3, was floor 9), so there are three heroes from then on
- [x] Bunny Girl becomes a moon huntress, after Artemis, with a silver bow, with the same perk and the same key in saves. New name, sprite, show, introduction and lines, all for Matt to approve
  - She's called Sitka: a green hood, a silver bow, and a stag in the stars who steals the hood. No bunnies left

Between runs
- [x] A short animated scene that explains why you leave the dungeon after a boss, such as resting and studying, and a different one for a death
  - After a first boss win you walk home and read by the fire until you nod off, and that's how the spells come back. After every death another of your heroes drags you home by the boots, and you wake up in bed. One tap ends it at any moment. Not in the Waking Dark
- [x] You can't play the same hero two runs in a row: the last one is resting. Only after a normal run that cleared a floor, shown on their portrait, and the shard bonus never goes to whoever is resting. Build it after the moon heroine moves, or the first runs have no choice of hero
  - Only from three heroes on. Whoever has the shard bonus stands in the archway instead

Strange floors
- [x] More of them. Matt took "A strange light" all 15 times a fork offered it, and met Lantern night in 9 of the 10 runs that got to floor 4. Floors 4 to 6 only have two kinds. Five new ones, at least three of them for floors 4 to 9
  - Shipped on 2026-12-28. Floors 4 to 9: Wild magic (kills charge all your spells, twice the monsters), Frozen over (ice nearly everywhere, lines of coins) and Flooded (rising water slows you, coins float in). From floor 11: Restless dead (kills come back once as a ghost that pays as much again) and Brawl (monsters fight each other and drop their gold)
  - As often as before: about one a run early and two late. Check in the next run logs whether they pay too much
- [x] "Chains rattle" was never taken in 8 offers, though he opens the cursed chests he finds. It now says "A chest whispers your name"

Early floors
- [x] More rewarding early floors, with a decision that defines the run: a class, picked as the run begins. The hero is who you are, the class is how you play, and the hero's own perk stays. Scoped with Matt on 2026-12-28
  - One of three, dealt from eight. One of them is new to you while there are any. It grows after the bosses on floors 3 and 9: first stronger, then something new
  - Not in deep runs
  - Remembered one by one, like spells: you start with none. Goblin King: Duelist and Pathfinder. Spider Queen: Shade. Petra: Berserker. Skeleton Warrior: Gravecaller. Forge Golem: Warden. Wraith: Channeler. Nib: Goldblood. They come in the study scene, or as the hero joins
  - [x] The pick, and the first four, shipped on 2026-12-28: Gravecaller (kills rise and serve you), Pathfinder (dead ends pay), Berserker (kills charge spells when you're low on hearts) and Duelist (glide kills in a row charge spells)
  - [x] The other four, shipped on 2026-12-28. Check in the next run logs which are picked and which win: Channeler (every 3rd spell works as if rank 5), Goldblood (gold you hold makes torches and wards last), Shade (stand still and monsters can't see you) and Warden (a shield on every floor that stuns as it breaks)

Shortcuts
- [x] Retired on 2026-12-28. Matt never uses them. The one to floor 7 costs 5 shards and gives up 18 more (27 with the hero bonus) to save about 4 minutes. Saves and backup codes keep what's there

## Before the App Store
Picked by Matt from the review on 2026-12-24, to scope and build after the new features and before Packaging. Ideas that weren't picked are in `docs/IDEAS.md`.
- [ ] A proper home-screen app. Offline play comes with the App Store version, so not in the web version, where it could keep phones on an old build
- [x] Safer saves: the game asks the phone to keep its storage for good, and every save has a second copy that comes back if the first is lost. A phone that wipes a site wipes both, so the App Store version still needs the phone's own storage (see Packaging)
- [ ] Vibration on hits, walls and boss blows
- [x] "How to play" only shows what you've come across, with a NEW tag on what you haven't read yet
- [ ] Bestiary, what's left of it: how many of each monster and boss you've beaten, and Phase 10 pages once it's unlocked
- [ ] Feats: a visible list of goals that pay shards, looks or unlocks
- [ ] Daily dungeon: the same run for everyone, one try, with a result to share
- [ ] Endless mode, after the true ending
- [ ] Boss rush: every boss in a row, against the clock
- [ ] Keepsakes: the people you meet warm to you over many runs, then give you a relic to start with
- [ ] Playable first floor: teach swiping, fog and one spell in play
- [ ] Use the full screen on tall phones
- [ ] Check the name: Steam has a similar game called Mazes and Mages
- [ ] Sasha is close to Sasha from Attack on Titan (a soldier with bread and a potato): give her a new name and a look of her own
- [ ] Fojo is close to Gojo from Jujutsu Kaisen (the name, white hair, black blindfold and coat): change the name and one or two of those, such as a grey or mist-coloured blindfold and coat

## Packaging
- [ ] Capacitor wrap for App Store / Play Store
- [ ] Keep the second copy of the save in the phone's own storage (Capacitor Preferences or a file), in `src/keep.ts`
