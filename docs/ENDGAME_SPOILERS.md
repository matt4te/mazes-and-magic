# SPOILERS: The Waking Dark

This is the full design behind Phase 10 in `ROADMAP.md`. Matt has beaten it, so nothing here is secret from him any more. Parts marked secret are still kept from players until they reach them. All numbers are first estimates.

## Story
- The Evil Wizard was the lock. The Timekeeper counts down to the Sleeper's waking. The Sleeper lies on the gate of hell: it is the last seal, and beating it opens the gate.
- **Secret: the false ending.** Beating the Sleeper on floor 30 starts what looks like the end: the victory music, "Victory!", the shard count. Then it burns away, the floor gives out and you fall to floor 31. Save the run at floor 31 *before* playing it, so closing the app can't lose it. Until then nothing in the game may say how many floors there are ("Floor 28", never "of 33"). Matt knows there are 33 floors, but not that this happens.
  - Built in step 5 as `InterludeScene`, reached from BattleScene's `falseEnd()` when a deep run beats `FALSE_END`. It turns on any button, never by itself, and takes about 4s to burn. The words in the dark after it wait for a tap. Nothing is paid or recorded in it: `openRunEnd()` gets `unpaid`. The level-ups and healing from the boss are already in the saved run.

- The new opening (`docs/LORE.md`, "Late floors worth playing", step 5) says the wizard stole the dawn. Once the mode is beaten (`healed()`) the sun is back for good, so picture 4 has a third version, which makes the opening a tale being told again: "So it began, and you know how it ends. But the lantern is still lit, and they always ask you to tell it once more." (`LAST_WORDS` in OpeningScene). Keep it out of `LORE.md` until Matt gets there.

## Unlock animation
The dawn and "Victory!" play as now, and the shards are paid and shown. When the player leaves that screen: the music cuts out, the ground shakes, the sun goes dark, and the dungeon door cracks open with stars below it. Fade to the new title screen. It waits for a tap at each of its four lines ("Late floors worth playing", step 5), and has a Skip button after the first viewing.

- Unlocked means `wins() > 0`, so backup codes already carry it. A separate flag says the animation has been seen.
- Built in step 2 as `UnlockScene`: after the first win every button on the victory screen leads to it, later only "Quit to title" does. If the title screen opens it, it shows the dawn again and waits for a tap, because phones allow no sound before one.
- Practice (`practising`) must never play it: the practice link reaches the wizard, and Matt uses it.

## Title screen
The same hall, split open: starlight through the cracked floor, a darker title theme, the new monsters among the walkers (only ones the player has met). A rift beside the hero is the way in. Normal runs start as before. Once Satan is beaten the hall is whole again, in dawn light, with the rift still open.

Built in step 2: the split hall (`makeHall(..., split)`), the rift (`openRift()` in TitleScene, `RIFT` in `src/titleArt.ts`) and the `waking` music. Still to do: each later zone's step adds its monsters to the walkers, once met (`meet()` in `src/unlock.ts`, called from `showEnemy()`; the moth, the gargoyle and the hellhound are in); the dawn-lit hall came with the true ending (`hallState()` in `src/unlock.ts`).

## Starting a run
- After the six spells, pick one relic of three, or four with the Relic hunter upgrade (`src/relics.ts`). It's the only one a deep run gets.
- Draft six spells, one at a time, from three cards each (`rollSlotCards()` is close). Pair finder and rerolls work here.
- They start at rank 1. The best win's XP sets `playerLevel` (by `xpNeeded()`), and each level gained is one rank to spend, on one screen with a plus button per spell. About 16 to spend, out of 24 needed to max all six. Undo until confirmed.
- XP of a win = everything behind its `playerLevel` and `xp`, plus the 25 the wizard himself is worth, since `reward()` returns before paying it. Levels granted by a shortcut count.
- Perks are copied from what you own, as in `newRun()`. Shortcuts and the Outcast don't appear. The trader does, except in hell.
- Boons and the Runesmith ("Late floors worth playing") are in too, on Matt's word. Levels past the 24th rank wait as level-ups, so they deal boons on floor 25. The Runesmith is on one floor of each zone (25 to 27, 28 to 30, 31 to 33, for 30, 35 and 40 gold), and he is the only one who sells anything in hell. Runs start with no runes. **Matt knows he appears at least once a run, but not where, nor that the trader stays away from hell.**

Built in step 3 (`DraftScene`). A win from before XP was recorded counts as 940 XP.

Since step 5 a run goes all the way to floor 33. `recordDeepWin()` counts the wins in `mm.deepWins` (also in the backup code, but left out of it while there are none), and that count alone opens the dawn-lit hall and the starlit heroes.

## Monsters
- **Lamp moth (25):** flutters towards your lantern, faster while a torch burns. A touch costs no heart, but takes your light: vision drops to 1 step, and the moth flees, glowing through the fog. Glide into it to get the light back. If it isn't caught, the light returns on the next floor. At most one theft at a time.
- **Gargoyle (28):** solid stone while you face it (your last swipe points its way, in a straight line with nothing between you). It creeps a cell at a time whenever you don't. It costs a heart if it reaches you, then crumbles. As stone it stops your glide like a wall, which can be useful. Blast, Banish and Lightning destroy it. It scrapes when it moves in sight.
  - Built in step 4. It comes for you from 7 walking steps away and goes home to its dead end when you're farther. Beside you it rears for 0.75s first: turn to face it or leave. Stared at for 9s it crumbles and pays nothing, so it can never trap you in a dead end.
- **Hellhound (31, secret):** breaks the rule that monsters lose you once you're out of sight. It follows the exact path you walked, and gains on you. From behind it costs a heart. Turn and glide head-on into it and it yelps and loses the scent for 8s; a second time kills it. Blink and Recall break the trail, and Ember's fire across the trail kills it. Tell: its glowing paw prints appear on your trail, even through fog, before it arrives.
  - Built in step 5, two a floor. It howls when it picks up your scent, from 7 walking steps away, follows at 340ms a cell, and crouches beside you for 0.45s before it springs. Any glide into it counts, from either side. A linked mirror breaks the trail too, and it waits at a decoy.

## Traps
- **False door (25):** looks like the exit. Glide in and it bites for a heart, then crumbles. Tell: its torches burn the wrong way round, and it blinks every few seconds. Reveal marks only the real door. The real exit is never the only one that looks odd.
- **Shifting rune (28):** a faint rune. Stepping on it closes some walls and opens others within about 4 cells, and puts those cells back in the fog. Check `canReachExit()` before committing, never close a wall on a monster, item, trader or web, and redraw with `art.draw()` and `fog.repaint()`. Riskiest thing to build here.
  - Built in step 4, two a floor. Checked by script with 480 shifts: no cell was ever cut off.
- **Brimstone (31, secret):** breaks the rule that the maze waits for you. Patches of floor heat up under you once you stop on them: glowing at 1s, burning for a heart at 2.5s, cooling once you leave. Gliding over is safe. Pausing and being frozen stop the clock. Never at the start cell. Burns monsters that stand still too.
  - Built in step 5: five patches a floor of two or three cells, each around a corner or junction. It glows at 0.9s and burns at 2.6s, then again every 1.7s. The cracks can be seen before you step on them, and nothing else on hell's floor glows.

## Bosses
- **The Timekeeper (27):** each attack goes on a clock and lands two turns later. The screen shows what lands now, next turn and the turn after. His big move makes everything on the clock land at once. Ward and Blink answer what lands this turn; Freeze stops the clock for a turn. Decide how Hex counts (suggestion: when the attack lands).
  - Built in step 3, harder since step 6. 840 HP; hands of 17, 24 and 30, a 16 quarter bell, then midnight (20 on top of all that's set). Hex counts on landing, and Freeze holds everything where it is. See Balance below.
- **The Sleeper (30):** a waking bar. Damage fills it, and one big hit fills it far more than the same damage in small ones. It drains a little each turn. Asleep, its dreams hit lightly. When the bar is full it is awake for 3 turns and hits brutally, then sinks back. Burst builds (Avalanche, Reaper) must still be able to win, by bursting it down while it's awake, when it takes extra damage.
  - Built in step 4, a little harder since step 6. 940 HP (900 before runes and boons). A hit adds its damage squared / 26 to a bar of 100, which drains 6 a turn. Asleep: dreams of 13 and a nightmare of 22 that adds 18 to the bar. Awake: 42, 51, 59, and your hits do double. Each time it goes back to sleep its dreams hit 20% harder, so stalling fails.
- **Satan (33). His trick is secret: the bargain.** Every few turns he offers a deal, on two buttons. Accept and his great blow doesn't come, but you pay for the rest of the fight: one spell sealed, or a fifth of your maximum health. Refuse and the blow lands, and you can block it as usual. In his last third he stops bargaining and grows stronger for each deal you took. So deals save you now and cost you later. Never offer to seal the last attacking spell.
  - Built in step 5, much harder since step 6. 1060 HP (1000 before runes and boons). Claw 18, tail 23, sometimes wings 18, then the offer, then Damnation 76 if you refuse. A deal costs a spell or a tenth of your full health (not a fifth: deals came round too often for that), down to 40% of it, and adds 8% to his blows in his last third, when Damnation comes every time. Before step 6, always accepting won about 37% of fights, always refusing 59%, choosing well 66%: sets with no defence do better to accept, defensive ones to refuse. `DEAL=yes` or `DEAL=no` in front of the sim forces the answer.

## True ending (secret)
After Satan, a long climb: hell, the dream, the stars, the hall, and out into the real sunrise, with everything you beat watching from the dark. Then the shards and the starlit heroes, which are looks-only pale recolours made the way `glassKey()` does it, picked by tapping the chosen portrait again.

Built in step 6:
- `ClimbScene`, from BattleScene's `showRunEnd()`: 13 seconds up 18 flights, the lowest nine a floor each, past `WATCHERS` in niches. The one place in the game that goes up. `drawShaft()` in `src/shaftArt.ts` paints it, shared with DescentScene.
- `SunriseScene`: UnlockScene backwards. The crack closes, the black sun slides off, then "Daybreak!", the shards, and on the first win the heroes turn to starlight. Everything was paid and recorded when Satan fell, so both scenes only show things. Each line of the climb waits for a tap before the next one, and the hero stops until then. From the second win there's a Skip button.
- The story ("Late floors worth playing"): `SunriseScene` stops once the sun is back for two lines, `HomeScene` shows the opening's village put right (`paintVale(…, 'home')`) with four more, then SunriseScene starts again with `after` for "Daybreak!", the shards and the starlight. It answers the opening: nobody had time to ask why he took the dawn, the ones who came back with scars had followed you down and come out with you, all the old spells are taught again, and the wizard gets a stone. The last line mirrors the first line of the opening. Lines are told by `tellStory()` in `src/story.ts`, with Skip from the second win.
- On the way down, `WRITINGS` in `src/battle.ts` holds what the wizard left on the walls, one line a zone (25, 28, 31). DescentScene shows the first two on a longer stair, and InterludeScene the third in the dark after the fall. They hint at the Timekeeper, the Sleeper and the bargain, and say the wizard was offered one too.
- Matt has beaten the mode, and reviewed all of these texts.
- Starlight is on (`wearStarlight()`) from that first win. Tapping the chosen portrait changes it (`tapHero()` in TitleScene), for all four heroes at once, and a small star marks that portrait. `starKey()` textures have a bright outline so they can't be mistaken for your double's `glassKey()` ones.
- `healed()` in `src/unlock.ts` means the mode has been beaten: the dawn hall, the `dawn` music, and no more UnlockScene, even after another normal win.

## Balance
**Current numbers: "The Waking Dark" under "Difficulty levels" in `ROADMAP.md`.** The level multiplies the boss numbers above (`boss` in `src/difficulty.ts`), the Timekeeper's clock included. Not scaled: how fast the Sleeper wakes, and the share of health a deal costs. A moth running off with your light isn't hastened on LOCKING IN, so it can always be caught. The first zone has no double, and fewer monsters and traps.

The rest of this section is history, from before fusion, gold and the levels counted. Its `OWN` and `TRADE=1` settings are gone from the sim.

Set in step 6 with `SLIP=0.25 npm run sim -- run 1000`. The draft and fights follow the real rules, but the mazes are a guess: each floor costs a random number of hearts (`LOST` is the average).
- Well upgraded (about 430 shards: 5 hearts, health, Second wind, Quick cast, second weapon, Pair finder): wins 45% at 1 heart a floor, 30% at 1.25 and 23% at 1.5. The Timekeeper falls to about 9 in 10 who meet him, the Sleeper to 3 in 4 and Satan to 2 in 3.
- 195 shards: 7% at 1 heart a floor, 2% at 1.5. With nothing, about 0 to 1%.
- The locked vault and the colosseum ("Late floors worth playing") are in deep runs too, on one floor in every three. Opening every one took the well upgraded player from 32% to 48% at 1.25 hearts, so the Sleeper went from 940 to 1000 health and Satan from 1060 to 1140: 38%, and less for someone who misses a few. The older figures here are from before that. `VAULTS=0` leaves them out.
- Boons and the Runesmith were added in "Late floors worth playing": with a rune from every visit, they took the well upgraded player from 31% to 41% at 1.25 hearts. The Sleeper and Satan got more health (above) to bring that back to 31%, with 43% at 1 heart and 22% at 1.5. `NEW=0` in front of the sim leaves them out.
- Champions ("Late floors worth playing") are in deep runs too, on one in every three floors. The sim doesn't count their prizes, nor the danger of getting them, and nothing was retuned for them.
- The figures above never counted the trader's level-up card. Buying it on every floor to 30 (`TRADE=1`) takes 31% to 58%, and a win worth 1700 XP on top (`XP=1700`) to 73%. That much gold can't all be found in a real run, but if Matt finds the mode too easy, look there first.
- The simulated player looks ahead better than a person, so expect less. The first thing to check once Matt has played it is how many hearts a floor really costs him, then set `LOST` to that. If it's too hard with few upgrades, soften the Timekeeper first: he ends most of those runs.

## Must not leak
Checked in step 6 by reading every text and texture the game shows before the unlock (title, help, board, backup panel and code, Your build, floor 24) and on `?floor=30`, which still stops at 24.
`src/help.ts`; "of 24" on Your build's Run page; the practice link (still capped at 24) and its floor buttons; title walkers; the victory screen before the animation; the best floor shown on the title screen; the error text of a backup code.

## How the code works
- Lamp moth: `stealLight()` and `relight()`. While `lampThief` holds your light `vision()` is 1. Only one theft at a time, and a new floor gives the light back. A moth with your light shows through the fog and runs with `fleeStep()`.
- False doors: `fakes` maps a cell to its image; `tryDoor()` bites. Use `isDoor()` (the exit or a fake) when placing anything, and `isGoal()` only for the real exit. The tell is in the sprites (`doorLit` against `falseDoor`): keep them alike but for that.
- Timekeeper: a `clocked` boss. `b.clock` holds what lands this turn and next, and `b.move` is what goes on it now, landing the turn after. `clockFace()` is the one place that works out what lands when: the screen, `incoming()` and `takeTurn()` all use it. A move with `tolls` lands everything at once. Freeze stops the clock for a turn, and a hex counts when the attack lands.
- Gargoyle: `thinkGargoyle()`. `facing` is the way you last swiped, spells and bumps included, and `watched()` says whether it points at one. `repels()` is true for it unless frozen or hexed, so glides and landings bounce off through `bumpOgre()`, unhurt. `home` is its dead end, `stared` how long you've faced it. Arrows clang off, and `castBlast()` breaks it without the Shatter pair.
- Shifting runes: `runes` maps a cell to its image, and `tripRune()` sets one off. `shiftWalls()` in `src/maze.ts` opens a wall and closes another on the loop that makes, so the maze stays whole. Anything new that stands in a cell or hangs on its walls must be added to `held` in `tripRune()`.
- Sleeper: a `sleeps` boss. `b.waking` is its bar, `b.awake` its moves left awake, `b.naps` how often it has gone back to sleep. `rouse()` in `takeTurn()` wakes it, which costs it that turn if your action did it. BattleScene's `awake` is what's on screen, a step behind the rules, changed by the `woke` and `slept` events.
- Hellhound: `thinkHound()`. `trail` is every cell you've walked since you last jumped; call `tread()` for any new way of moving the hero, and it starts the trail afresh by itself when the step isn't to the next cell. `e.scent` is the hound's place on it (-1 without your scent), `sniff()` finds one, `dropScent()` loses it. `repels()` is true the first time you run into it, and `bumpOgre()` then calls `yelp()`.
- Brimstone: `brimstone` maps a cell to its glow and heat. `layBrimstone()` places it and `tickBrimstone()` heats, cools and burns. It isn't part of `deadly()`, since it only burns what stands still.
- No trader from `NO_TRADER_FROM` (31) on: `traderX` is -1 there and nothing else needs to know.
- Satan: a `bargains` boss. A move with `offers` sets `b.deal`, and `answerDeal()` must be called before the next `takeTurn()`; it isn't a turn. `b.sealed` holds spells he took (`ready()` is false for them), `b.deals` how many deals you took, and `b.wroth` is his last third, when `offer` becomes `gather`. BattleScene's `offer()` shows the panel, also when a saved fight is reopened, and a charging Banish waits for the answer. Use `named(floor)` for a boss at the start of a sentence, so he doesn't become "The Satan".
- Wick, the second lost hero (`src/friend.ts`), waits on one floor from `DEEP_FIRST` to `DEEP_LAST`. Matt approved him and his lines, so he's no secret, but the help still doesn't mention him. To test: `const r = deep(28)`, then start MazeScene with `{ ...r, friend: { floor: 28 } }`. A scripted player who never casts gets him out in about 6 runs of 10; ghosts are what scares him most.
