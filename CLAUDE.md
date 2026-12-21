# Mazes and Magic

A mobile-first 2D maze game. Matt builds it mostly from his phone, steering Claude Code sessions on his Mac through Remote Control. He can't see the Mac screen, run a simulator or open devtools during those sessions, so every change has to be testable from a phone browser.

## Stack
- Phaser 4 + TypeScript (strict) + Vite
- Portrait, 720x1280 logical resolution, `Phaser.Scale.FIT`. Design for touch first (swipe/tap); keyboard is a bonus for desktop.
- Deployed to GitHub Pages: https://matt4te.github.io/mazes-and-magic/
- Later: wrap with Capacitor for the App Store/Play Store. Avoid choices that would block that (no server dependency; assets bundled locally).

## Layout
- `src/main.ts`: game config and scene list
- `src/scenes/`: one file per Phaser scene
- `public/`: static assets served as-is
- `.github/workflows/deploy.yml`: builds and publishes to Pages on every push to `main`

## Commands
- `npm run dev`: dev server on the LAN (`--host`)
- `npm run build`: typecheck + production build (must pass before any commit)
- `npm run typecheck`: types only

## Phone workflow (how Matt tests)
1. Claude makes the change and runs `npm run build` to confirm it compiles.
2. Claude commits and pushes to `main` when Matt approves.
3. GitHub Actions deploys in about a minute. Matt reloads the Pages URL on his phone (it's added to his home screen).
4. Check the deploy with `gh run list --limit 1` / `gh run watch`, and report when it's live.

## Working rules for remote sessions
- Keep replies short and scannable. Matt is reading on a phone.
- Say what changed in game terms ("enemies now chase you"), not just file names.
- After each meaningful change, give one line on what to try on the phone to verify it.
- Commit in small, working increments so a bad change is easy to roll back.
- Never leave `main` broken. If a build fails, fix it before pushing.
- When there's a design decision (mechanics, art direction, controls), give a recommendation and ask rather than guessing.

## Session habits
- One Claude Code session per feature; follow-up tweaks to that feature stay in the same session. Run one session at a time, since each pushes straight to `main`.
- Matt usually tests away from home, so the deploy to Pages is the real test. Sessions run in a git worktree: push with `git push origin HEAD:main`, then confirm the deploy.
- `ROADMAP.md` is the feature plan. Tick items off as they ship.
- `src/help.ts` is the in-game "How to play" text. Any change that adds or alters a mechanic the player sees (controls, items, spells, enemies, hearts) must update it in the same commit.

## Game systems (MazeScene)
- Heroes: `HEROES` in `src/sprites.ts` (`wizard`, `moonGirl`, `emberRogue`, `broomRider`) are looks-only. To add one, draw it in `SPRITES` (facing right, since heading west flips it) and add its key to `HEROES`; the title's portraits space themselves by `PICK_GAP`, and four is the most that fits. TitleScene saves the pick to localStorage (`HERO_KEY`); MazeScene draws the player with `savedHero()`. Title: tap a portrait to select that hero, tap any empty spot to start, or to continue the saved run (arrow keys select on desktop). With a save there's also a "New run" button, which needs a second tap.
- Title screen: `src/titleArt.ts` paints the hall (`makeHall()`, in the theme of the saved run's floor) and the logo (`makeLogo()`, from the letter grids in `GLYPHS`) at 4 screen pixels to one art pixel; `ARCH` and `TORCH_SPOTS` say where things stand. The chosen hero stands in the arch (`hero`) and the portraits below (`picks`) choose one. `spawnWalker()` sends a monster across the hall behind the hero every few seconds. "How to play" opens a panel built from `HELP` (an array of pages; each must fit 1280px); its scene-level pointerup ignores taps while the panel is open so closing it doesn't start the game.
- Dungeon art: `src/dungeon.ts` paints the maze at 16 art pixels per cell (the sprites' density) and has no game rules. `DungeonArt` is the walls and floor; after opening a wall, call `art.draw()` and `fog.repaint()`. Keep floor details dark and flat, so they never look like items or traps.
- Depth themes: `THEMES` in `src/dungeon.ts` has one look per five floors (colours, floor pattern, `decor` shares), and the last goes on for ever. `themeOf(floor)` picks it; the banner names it on its first floor. In every theme floors stay dark and walls light. Use `this.theme` in MazeScene for anything that should match the stone (rubble, dust).
- Light: `glow` is the hero's lantern, added over the maze but under everything standing on it. `updateGlow()` makes it wider and warmer with a torch; `cropLight()` keeps it off the HUD.
- Fog of war: `updateFog(x, y)` sets each cell's darkness on the `Fog` from `src/dungeon.ts`, which eases there and blends light between cells, only through openings. Vision is `VISION` walking steps (BFS through openings, so walls block it). Explored cells stay dimmed; enemies and the exit door are hidden unless in sight. Tuning constants sit at the top of the file.
- Torches: `torchLeft` counts remaining swipes; `vision()` adds `TORCH_BONUS` while it's above 0 (more with the last Torches upgrade). The swipe that grabs a torch doesn't burn it down. They spawn at least 5 walking steps from the start, and the count resets every level.
- Loadout: `spells` is the list you hold (key + rank), in bar order. `src/spells.ts` has every spell's data, ranks, XP costs and `rollCards()`. `power(s)` is a spell's strength at its rank, `cap(s)` its max charges.
- XP: `gainXp()` banks a level-up in `picks`; `win()` rolls `cards` into the save (so a reload can't reroll them) and the next floor opens them with `openCards()` (`src/levelUp.ts`). `choosing` blocks the pause keys while it's open. The maze number is a "floor" on screen (`level` in code); "level" on screen is the player's (`playerLevel`).
- Spells: `charges` (per spell, capped by `cap()`) carry between levels through `init` data. `armed` holds Blast/Blink until the next swipe (`swipe()` routes to the cast or `slide()`); Banish arms the same way; all the others cast on tap. A cast that can't do anything costs no charge. Orbs (`spawnOrbs`/`takeOrb`) grant a random held spell that isn't full, weighted by `weight`, and stay put if all are full. Blast edits `open` and redraws the maze. Spells don't burn torch swipes.
- Adding a spell: extend `Spell`, `SPELLS` and `NO_CHARGES` in `src/spells.ts`, then route it in `tapSpell()` or `swipe()`. It joins the level-up cards by itself. The bar sizes its buttons to the spells held, up to 6.
- Freeze: `e.frozen` (ms) and `e.ice`; `tickIce()` runs it down in `update()`, so pause holds it. The enemy's tweens are paused individually, so it can be frozen mid-step, and `enemyMeeting()` then counts both of its cells. `collide()` never costs a heart on a frozen enemy.
- Ward: `wardLeft` swipes, burned in `slide()` like a torch; `hurt()` spends it instead of a heart. Resets every level.
- Banish: `e.banished` holds the target while the bolt flies and stops a skeleton respawning. It only targets cells in `sight`, so a free miss can't scan the fog.
- Ember: `emberGlides` counts glides that still leave fire; `slide()` lights each cell you leave (never the one you stop on) and `burnDown()` ages `fires` per swipe. Drain: `killEnemy()` calls `drainHeal()`; a kill at full hearts doesn't use it up.
- Ground hazards: `solid(x, y)` is every cell enemies can't enter (trader, Outcast, brambles), `deadly(x, y)` every cell that kills them (fire, rank 5 brambles). Use these in enemy code, not `isNpc()`. Enemies don't avoid fire.
- Boss fights: `bossOn(floor)` says which floors have one. `win()` then saves the run with `atBoss` and starts BattleScene, which picks any waiting level-ups first. All rules are in `src/battle.ts` (no Phaser, so fights can be simulated in Node for balance): `takeTurn()` plays a whole turn and returns events, and BattleScene animates them. The run is saved as soon as the turn is decided, before the animation.
- Adding a boss: add it to `BossKey`, `BOSSES` and `ORDER`, give it colours in `HALLS` and something to stand in front of in `NOOKS` (`src/hallArt.ts`, which paints the halls), torch colours in `FLAMES` (`src/sprites.ts`), and draw a 32x32 sprite. Tricks are flags on the boss or move (`hides`, `rises`, `fades`, `locks`, `unseen`). Use `bossName(floor)` for display. A spell's battle numbers are in `BATTLE_SPELLS`.
- Evil Wizard: `b.boss` stays `wizard` for the whole fight; `b.form` is the shape he has taken (its moves come from `PLANS`) and `shape(b)` is who to look up in `BOSSES`. Damage comes off his health and the form's together. `form` and `unform` events drive the change on screen, where `looks` is the shape being shown. A new earlier boss needs a plan in `PLANS`.
- Winning: `recordWin()` (`mm.wins`), then `VictoryScene`, which paints the dawn and puts `openRunEnd()` under it.
- End of a run: `LAST_FLOOR` (`src/battle.ts`) is 25, and beating its boss wins. Every ending (death, win, or "New run" over a save) goes through `endRun()` in `src/run.ts`, which banks the shards (`mm.shards`) and deletes the save together. Shards come from `cleared` and `beaten` in `Carry`. `openRunEnd()` (`src/runEnd.ts`) is the screen both scenes show.
- Upgrades: `src/upgrades.ts` has every permanent upgrade (`UPGRADES`: costs and one text per purchase), the shard bank, and your chosen starting spells. `BoardScene` lists them by group, so a new one only needs a row there, an icon sprite and its effect. `newRun()` in `src/run.ts` starts every run and copies what you own into `perks` in `Carry`; game code must read `perks`, never `ownedPerks()`, so buying can't change a saved run. Never start a run with a bare `{ level: 1 }` outside of testing.
- Shortcuts: `SHORTCUTS` in `src/run.ts`. `earnShortcut()` runs when a boss dies, and only counts for runs whose `start` is 1. Every "New run" button goes through `chooseStart()` (`src/startRun.ts`), which asks where to begin if you hold one and hands back the run to start.
- Weapons: `WEAPONS` in `src/battle.ts`, picked by `b.weapon`; the action is still called `staff` in code. `swing()` has their perks, and `comboIn()` counts down to the strong hit.
- Ladders: `climb()` is a floor change that isn't a clear, so it must not touch `cleared`, `recordFloor()` or XP. The trader's level-up card only adds to `picks`, so it's dealt on the next floor and this floor's save stays as it was.
- Second wind (`wind`) saves you once, in `hurt()` or `takeTurn()`. `maxHearts` replaces a fixed 3. `rerolls` are spent from the level-up screen, in either scene.
- Boss reward: `slotPicks` opens "add a spell" cards on the next floor, before any level-up. `applyCard()`, `addXp()` and `nextCards()` in `src/run.ts` are shared by both scenes.
- Hex: `e.hexed` (ms, Infinity at rank 5) makes `think()` treat any enemy as a looter, and `collide()` treat gliding into it as safe.
- Exit: `placeExit()` picks `goalX`/`goalY` (a dead end among the farthest 30% of cells) before anything spawns; always use `isGoal()`, never the corner. Reveal sets `exitMarked`, which keeps the door drawn above the fog at reduced alpha.
- Enemies: `enemies` is an array of `Enemy` records (cell `x`/`y`, `fx`/`fy` while stepping, `dir`, `wait`). `update()` calls `think()` on every enemy that isn't mid-step. Looters wander (random pick at junctions, turn back only at dead ends). Goblins idle until `goblinSees()` finds you within `GOBLIN_SIGHT` cells in a straight line, then a "!" and a windup, then they charge straight until a wall. A step reserves its target cell, so use `enemyAt(x, y)` for occupancy.
- Skeletons: `seesPlayer(e, SKELETON_SIGHT)` sets `e.hunt` to your cell. `huntStep()` follows the shortest walk to that cell (one BFS from the target), and the hunt drops once it arrives without seeing you. `killEnemy` queues `respawnSkeleton()` (on the scene clock, so pause holds it): it rises `SKELETON_RESPAWN_DIST`+ steps away, out of sight. Use `addEnemy()` to add any enemy mid-level.
- Spawns: `SPAWNS` in MazeScene lists how many of each kind live on each floor.
- Rats: `looterStep()` at double pace, with `RAT_TURN_CHANCE` to stop and turn round. `collide()` compares `e.dir` with `slideDir` (null for Blink): a head-on slide calls `snatch()`, which takes a gold, and the rat dies paying none (`e.thief`). Any other slide kills it for free, and one that steps onto your cell while you stand still costs a heart.
- Ghosts: `ghostStep()` ignores walls, fire and brambles (check `e.kind !== 'ghost'` next to any `deadly()`). Within `GHOST_SIGHT` cells they set `e.hunt` and close in. `showEnemy()` draws them through the fog within `GHOST_GLIMPSE`; always use it rather than setting enemy visibility yourself.
- `haunt()` is the ghost's touch: `freezePlayer()` sets `chill` (ms, run down in `update()`), which blocks `swipe()`, `tapSpell()` and `tapBag()`; any hit thaws you. It zeroes one spell's charges in `saved` too. `block()` spends a ward or shield, for hearts and ghosts alike.
- Ogres: hunt like skeletons at `OGRE_STEP_MS`. Seeing you within `OGRE_REACH` starts `windUp()`, which marks `e.slam` in red; `tickWindup()` lands it on wherever you are then. A hit is `hurt(OGRE_DAMAGE)`, a miss sets `e.stunned`. `calm(e)` clears a windup or stun and its `marks`. Ogres stand still while `chill` holds the player.
- Rogues: never move, spawn in dead ends, and are `hidden` (out of `enemyInSight()`, so spells skip them) until `seesPlayer()` finds you. `thinkRogue()` runs alert, raised arm (`windup`, the `rogueThrow` texture) and gap. `daggers` move in `tickDaggers()`, not tweens, and hit by distance to the player sprite. They hold back during `chill` too.
- Traps: `TRAPS` lists how many of each per floor; `spawnTraps()` runs after the items, so it can avoid them. Each draws below the fog, so explored traps stay dimly on the map.
- Spikes: `spikes` maps a cell to its image and `up` (ms left, run down in `update()`). `springSpikes()` runs as you leave a cell and backs out if `canReachExit()` fails. `spiked(x, y)` blocks only the player (slides and Blink landings), so it's not part of `solid()`.
- Arrow slits: `slits` hold the cell, the way they shoot, `aim` (the red glow) and `wait`. Arrows share `daggers` and `tickDaggers()` with rogues, with `arrow: true` (hits monsters) and their own `ms` per cell; `launch()` makes both. `breakSlit()` removes one when Blast opens its wall.
- Smoke: `bombs` are unseen cells; `tripBomb()` fills `smoke` for the rest of the floor. `look()` decides what you see (`walkDistances` with `bySight` stops at smoke), and `updateFog()` draws it. Monsters see through smoke, and things drawn at `DEPTH_FX` (ghost glimmer, marked exit) still show over it.
- Contact: `collide(e, playerMoving)` always kills the enemy; it costs a heart (`hurt()`) (2 for an ogre) unless the enemy was frozen or stunned, or you were moving into one that doesn't `bites()`. Slides step cell by cell and check `enemyMeeting()` each cell (this also catches two sprites swapping cells), and a hit ends the slide. An enemy that finishes a step on your cell calls `collide` too. `hurt()` gives `INVULN_MS` of protection. Blink landing counts as a slide.
- Carry-over: everything that survives a floor is in the `Carry` type in `src/run.ts` (charges, hearts, gold, bag, shield, spells, XP, pending cards). `carry()` snapshots it. Add new persistent state there, with a default in `loadRun()` so older saves keep loading.
- Saving: `saved` holds the floor's starting state and `save()` writes it (`mm.run` in localStorage). Reloading restarts the floor, so anything lost must also go into `saved` at once (hearts, a broken shield, used bag hearts/shields) or a reload undoes it. `win()` saves the next floor straight away. There is no restart or retry: death is permanent.
- Gold: `killEnemy()` pays `e.gold` and `KILL_XP` (gold 1; `respawnSkeleton()` sets 0, so skeletons can't be farmed).
- Trader: `placeTrader()` picks a dead end (`npcSpot()`); `create()` redraws the maze if there is none. His cell is solid: `slide()` stops short of it and opens the shop, Blink lands short, and enemies can't enter or see past it. Use `isNpc()` (the trader or the Outcast) when placing anything. The shop and pause menu both stop the game with `setFrozen()`. "Use now" (`healNow()`, `pickShopSpell()`) buys and uses without the bag; nothing done in the shop is saved, so a reload gives back the gold.
- Outcast: one floor per zone (five floors), never floor 1. `outcast` in `Carry` says which, and whether you've `played`; `placeOutcast()` in `src/run.ts` rolls it. `openBet()` launches OutcastScene over a paused MazeScene, so the bet has its own clock and tweens. Taking the bet saves it as lost at once, and winning puts the heart back. He won't play for your last heart, and wards and shields don't count. `bets` (won) pays `SHARDS_BET` each in `shardsEarned()`.
- Outcast's games: a `Minigame` (`src/minigame.ts`) has a name, rules and `play()`, which gets the zone for difficulty and calls `done(won)` once. Add it to `GAMES` in `src/games.ts`, which also picks the next one: no repeats until you've bet on them all (`mm.games`, kept between runs). The game is fixed when his floor is rolled (`outcast.game`), so a reload can't swap it. Lights Out is `src/lightsOut.ts`; tune it with `LEVELS` and `STUDY_MS`. Three Skulls is `src/threeSkulls.ts`; tune it with `SHUFFLES`. Knife Dance is `src/knifeDance.ts`; tune it with `DANCES`. `pickLanes()` must always leave a lane you can reach.
- Items: `ITEMS` (price, text) and `Item`; the sprite key must match the item key. `bag` holds up to `bagSize`; `tapBag()` routes to the effect. An orb sets `pickingOrb`, and the next `tapSpell()` goes to `useOrb()`. `hurt()` spends a ward before a shield.
- Hearts: `hearts` carry over through `init` data (+1 per level cleared, capped at `maxHearts`). At 0, `gameOver()` sets `done`, calls `endRun()` and shows the end screen; the only way on is a new run.
- Sound: `src/sound.ts` makes every effect in code (Web Audio; Phaser's own audio is off). To add one, add a recipe to `SOUNDS` and call `play('name')`. `spend()` plays the sound named after the spell, so a new spell needs a recipe of the same name. A boss's voice is named after its `BossKey`, so a new boss needs one too. Monsters use `cue(e, 'name')`, which stays silent unless you can see them, so sound never gives away what's in the fog. The setting is `mm.sound` in localStorage.
- Music: `src/music.ts`, also made in code. Scenes call `playMusic('title' | 'maze' | BossKey, floor)` in `create()`; the same theme carries on across floors. `stopMusic()` fades it out (death, a boss door, the end of a fight). `pump()` runs on a timer and queues notes ahead. `DEPTHS` sets how the maze music darkens every five floors, and a new boss needs a pitch in `BOSS_SHIFT`. The setting is `mm.music`. `src/audio.ts` holds the audio connection that music and effects share.
- Juice: `src/juice.ts` has the effects both game scenes share. Use its `shake()`, never the camera's own, so the "Screen shake" setting (`mm.shake`) is obeyed. `hitStop()` freezes tweens for a moment and MazeScene's `update()` waits too; every `create()` that uses it calls `clearStop()`. `pop()` swells a HUD item, `flyTo()` sends coins and sparks to it, and `irisIn()`/`irisOut()` open and close a floor.
- Hero poses: `strikePose()` owns the hero's scale and angle (lean, squash) and `bumpWall()` the nudge. Call `settle()` before anything else moves the hero, and stop `pose` before scaling them.
- Sprite finish: `makeSpriteTextures()` adds a dark outline and light from above (`finish` in `SPRITES`: heroes get the outline only, items that draw their own edge get `none`), so draw sprites flat. Textures have `SPRITE_PAD` clear pixels all round; scale by `SPRITE_SIZE`, not the texture's width. `blink` maps eye characters to a lid colour and makes the `blinkKey()` texture.
- Idle and shadows: `idle()` blinks monsters and hops them as they walk; `stand()` does it through the origin, so x, y and scale stay free for tweens. `drawShadows()` redraws every shadow each frame. `halo()` is the light under an item: make it before the item, then add both to `halos`, which hides and destroys it with its owner.
- Depth layers: maze, lantern, shadows, item lights, items and door (all 0, in the order `create()` makes them) < enemies (`DEPTH_ENEMY`) < fog (`DEPTH_FOG`) < spell effects (`DEPTH_FX`) < player (`DEPTH_PLAYER`) < pause menu (`DEPTH_MENU`). Anything that should show through the fog needs a depth above the fog layer.
- Pause: the `paused` flag blocks input; pausing also stops tweens and the clock. `create()` un-pauses both, because a restart from the pause menu carries the paused state over.
- Menu look: `src/ui.ts` has the fonts, colours and `frame()`, the carved stone box behind every button and panel (`look()` recolours it, `press()` lights it under a finger). Don't use plain rectangles for UI. `PIXEL_FONT` is for big titles and menu buttons, always with `letterSpacing: 1`. Names (spells, items, bosses, help entries), numbers and sentences use `READ_FONT`, because small pixel letters and digits are easy to misread: C as O, B as G (`headingFont(msg)` checks for digits only). `main.ts` waits for the font before starting the game.
- Spell icons are sprites named by `iconKey()`; a new spell needs one, for the bar, cards, battle buttons and help.
- HUD objects need `DEPTH_HUD`: the fog's dark edge reaches past the maze and covers anything lower.
- Buttons use `makeButton()` and fire on pointerup, so the finger that taps "Quit to title" doesn't also tap the title screen.

## Testing in the preview pane
- To meet the Outcast: `game.scene.start('MazeScene', { level: 3, outcast: { floor: 3, game: 'threeSkulls', played: false } })`, then `openBet()`.
- Jump straight into a level: `game.scene.stop('TitleScene'); game.scene.start('MazeScene', { level: 3 })`.
- To check fog visuals without walking a maze, call `updateFog(x, y)` on a few cells (it marks them explored), then screenshot.
- To test torches, teleport next to one (`player.setPosition`, `px`/`py`, `updateFog`) and `slide()` into it. Set `torchLeft = 1` to test burnout. A slide often needs several screenshots before it finishes.
- The dev server falls back to port 5174 if 5173 is busy; use the port that `preview_start` reports.
- Dev builds expose `window.game` (stripped from production). Use `window.game.scene.getScene('MazeScene')` to read state or call `slide()` directly instead of steering through a maze by hand.
- Tweens run on real time, so calling `game.step()` with fake timestamps won't push walks forward. With the pane hidden, drive the loop in real time instead: `await` a loop of `setTimeout(16)` + `game.step(performance.now(), dt)`. To freeze an enemy for a test, set `e.wait = 1e9`.
- When the browser pane is hidden, animation frames are throttled: tweens stall mid-move until a screenshot forces a frame. Take a screenshot between moves.
- To test spells, start with charges: `game.scene.start('MazeScene', { level: 3, charges: { blast: 2, reveal: 1, blink: 3 } })`, then call `tapSpell('blast')` and `swipe('S')`. Pass `spells: [{ key: 'blink', rank: 3 }, ...]` to set the loadout, and `picks: 1` to open the level-up cards. Number keys also cast/arm spells on desktop.
- To check sounds without hearing them, render `SOUNDS[name]` into an `OfflineAudioContext` and measure peak and length. Start it a second in, not at 0: the limiter lets short sounds through much louder once it's running. Audio needs a real click in the pane first. After an edit, import the module by the exact URL the scenes use (it can carry `?t=...`), or you get a second copy.
- Sprites are 16x16 character grids in `src/sprites.ts`; every row must be exactly 16 chars (bosses are 32x32).
- To jump to a boss: `game.scene.start('BattleScene', { level: 5, hearts: 3, playerLevel: 4, xp: 0, gold: 0, picks: 0, slotPicks: 0, cards: [], bag: [], shield: false, charges: {...}, spells: [...] })`.

## Notes
- The project sits in an iCloud-synced folder. `node_modules` and `dist` are marked with the `com.apple.fileprovider.ignore#P` xattr so iCloud skips them. If either folder is deleted and recreated, re-mark it:
  `xattr -w 'com.apple.fileprovider.ignore#P' 1 node_modules dist`
- Git commits use the GitHub noreply email (set in the repo's local git config).
