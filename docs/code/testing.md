# Testing

## In the preview pane
Dev builds have three handles in the console: `game`, `deep()` and `t` (`src/devTools.ts`). None of them is in the real game.

**Use `t` rather than writing your own helpers.** The pane draws one frame a second when it isn't in front, so `devTools.ts` makes the missing frames from a timer: the game runs at about 50 a second there by itself. Never drive the loop by hand (`game.loop.sleep()`, `game.step()`).

- `t.backup()` first and `await t.restore()` last, if a test touches progress. The backup survives a reload, and restoring ends on the title screen.
- `await t.floor(3, { spells, charges, hearts, ... })` opens a floor, closes its first-meeting cards, holds every monster still (pass `false` as the third argument to let them move) and gives you MazeScene.
- `await t.boss(6, { spells, hearts, ... })` starts the boss fight that ends a floor, with a new run's build unless you pass another.
- `await t.start('BoardScene', {...})` starts any scene alone. `t.maze()` and `t.scene(key)` give you a scene, `t.active()` says which are running.
- `await t.swipe('E')` makes one swipe and waits for the glide to end; it returns where you are and your hearts. `await t.put(x, y)` puts the hero on a cell.
- `await t.drag('E', 500)` is a real finger, kept down for 500 ms: for swipes, corridor runs and menus. `await t.tap(x, y)` taps, in game pixels (720 x 1280).
- `await t.until(() => ..., 5000)` waits for something and throws if it doesn't come. Use it instead of a guessed `t.wait(ms)`. One script must end within 45 seconds: split longer tests.
- `t.dismiss()` closes first-meeting cards, `t.texts()` lists every text on screen.
- `t.drag` and `t.tap` are mouse events. For what only touch does, use the mobile preset, reload, and send `TouchEvent`s to `game.canvas`: `touchstart`, a few `touchmove`s, `touchend`.

If a helper is missing, add it to `src/devTools.ts` rather than to one test.

- To see the game with Phase 10 open: `localStorage['mm.wins'] = '1'`, then reload. Remove `mm.unlockSeen` to see the unlock again. Clear all of them afterwards.
- To test a deep run: `deep(28)` in the console starts one on that floor with random spells, `deep(28, ['ward', 'thorns'])` holds those, `deep(28, [], 1234567890)` opens the exact floor of that seed, `deep(28, [], 0, true)` uses the new mazes (`src/shapes.ts`), for every floor until you call it again, and `deep()` carries on with its save. It's in `src/deepTest.ts`, and only dev builds have it.
- To meet the Outcast: `game.scene.start('MazeScene', { level: 3, outcast: { floor: 3, game: 'threeSkulls', played: false } })`, then `openBet()`.
- To check fog visuals without walking a maze, call `updateFog(x, y)` on a few cells (it marks them explored), then screenshot.
- To see one first-meeting card again, edit `mm.known` in localStorage and reload, or use `&cards`. Importing `/src/bestiary.ts` in the console can give you a second copy: use the exact URL the game loaded (`performance.getEntriesByType('resource')`).
- To test spells, start with charges: `game.scene.start('MazeScene', { level: 3, charges: { blast: 2, reveal: 1, blink: 3 } })`, then call `tapSpell('blast')` and `swipe('S')`. Pass `spells: [{ key: 'blink', rank: 3 }, ...]` to set the loadout, and `picks: 1` to open the level-up cards. Number keys also cast/arm spells on desktop.
- To check sounds without hearing them, render `SOUNDS[name]` into an `OfflineAudioContext` and measure peak and length. Start it a second in, not at 0: the limiter lets short sounds through much louder once it's running. Audio needs a real click in the pane first. After an edit, import the module by the exact URL the scenes use (it can carry `?t=...`), or you get a second copy.
- Sprites are 16x16 character grids in `src/sprites.ts`; every row must be exactly 16 chars (bosses are 32x32).
- Set `torchLeft = 1` to test a torch burning out.

## Practice link
`https://matt4te.github.io/mazes-and-magic/?floor=14` opens the game on any floor from 1 to 24, with random level-ups for that depth, floor-hopping buttons in the pause menu, and a yellow label. Add `&spells=ward,thorns` (up to 6) to hold those spells, at rank 2 or more so trios work, `&goblin` to put the treasure goblin on every floor from 2, `&hoard` for the same with his hoard behind every catch, `&boons` to start with every spell at rank 5 and four boons to pick, `&runesmith` to put the Runesmith on every floor from 10, with gold to spend, `&vault` to put a locked vault on each of those, `&arena` to make each of them the colosseum, `&champion` to put a champion on every floor (`&champion=split` picks its trick: `fast`, `split` or `shield`), `&strange` to make every floor from 4 a strange one, except 10 (`&strange=dark` picks which, on any of them: `lantern`, `payday`, `market`, `dark` or `rats`), `&fuse` to put the Twins on every floor from 11 with two pairs they can fuse (`&fuse=shatter` holds that one fused already, any pair's key works), `&petra` to put Petra on every floor from 7 and `&moose` to put Moose on every floor from 13 and `&gibbz` to put Gibbz on every floor from 19, rescued or not, `&hero=petra` to play as her (or as any hero but Wick, whom the link mustn't give away), `&cards` to show the first-meeting cards as if you'd met nobody (practice has none otherwise), `&newmaze` to make every floor the new way, with shapes, loops, other starts and terrain: violet torches on floors 7 to 9, ice on 10 to 12, conveyor belts on 13 to 15, fading walls on 16 to 18 one-way gates on 19 to 21, and two of the last four on 22 to 24 (`docs/code/floors.md`; the same seed gives another floor with it), and `&seed=1234567890` to open one exact floor, from the number Matt sends (give its floor too; the difficulty and who's there come with the number, your spells and what people sell don't). `&level=chilling` or `&level=locking` picks the difficulty. `src/practice.ts` runs it. Progress goes through `store` (`src/store.ts`), which only writes to memory in practice: never use `localStorage` directly for progress. Give Matt this link for anything deeper than floor 3. Remove it, or hide it, before the App Store.
