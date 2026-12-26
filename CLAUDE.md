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
- `scripts/`: tools for working on the game (simulations, packages, shipping, cleaning up)
- `docs/code/`: how each system works
- `public/`: static assets served as-is
- `.github/workflows/deploy.yml`: builds and publishes to Pages on every push to `main`

## Commands
- `npm run dev`: dev server on the LAN (`--host`)
- `npm run build`: typecheck + production build (must pass before any commit)
- `npm run typecheck`: types only
- `npm run sim -- ...`: simulates boss fights, whole runs, the colosseum and more, for balancing. Read `docs/code/sim.md` first
- `npm run ship`: once Matt has approved and the work is committed, takes in anything new on `main`, builds, pushes, waits for the deploy and updates the main folder. Use it instead of pushing by hand. It takes a minute or two
- `npm run tidy`: lists old session copies and the space they take; `-- --clear` deletes the packages and builds of those not in use. Ask Matt before clearing
- Packages: never run `npm ci` by hand. The commands above first check that every package is there (`scripts/deps.mjs`) and install what's missing. A session's worktree uses the main folder's `node_modules`, so it usually has none of its own

## Practice link
`https://matt4te.github.io/mazes-and-magic/?floor=14` opens the game on any floor from 1 to 24, and saves nothing. Give Matt this link for anything deeper than floor 3, with the options that show the change (`&spells=ward,thorns`, `&vault`, `&strange=dark`...). All of them are in `docs/code/testing.md`. `src/practice.ts` runs it. Remove it, or hide it, before the App Store.

## Phase 10 is a secret from new players
Matt has beaten it and read all its texts, so talk about it freely with him, in replies, commit messages, docs and screenshots. `docs/ENDGAME_SPOILERS.md` has the design; read it before touching any of it. In the game it stays hidden:
- Nothing about it may show before the unlock: not in `src/help.ts` (this overrides the rule below that every mechanic goes in the help), the practice link or its floor buttons, the title screen, or the text of a backup code. In exchange, everything new needs a clear warning you can see in play.
- Normal runs still end at floor 24 and still say "of 24". In a deep run nothing says how many floors there are.
- The practice link can't reach it, so Claude tests it, in the preview pane and with `npm run sim`.

## Phone workflow (how Matt tests)
1. Claude makes the change and runs `npm run build` to confirm it compiles.
2. When Matt approves, Claude commits and runs `npm run ship`, which reports when it's live.
3. GitHub Actions deploys in about a minute. Matt reloads the Pages URL on his phone (it's added to his home screen).

## Working rules for remote sessions
- Keep replies short and scannable. Matt is reading on a phone.
- Say what changed in game terms ("enemies now chase you"), not just file names.
- After each meaningful change, give one line on what to try on the phone to verify it.
- Commit in small, working increments so a bad change is easy to roll back.
- Never leave `main` broken. If a build fails, fix it before pushing.
- When there's a design decision (mechanics, art direction, controls), give a recommendation and ask rather than guessing.

## Session habits
- One Claude Code session per feature; follow-up tweaks to that feature stay in the same session. Run one session at a time, since each pushes straight to `main`.
- Matt usually tests away from home, so the deploy to Pages is the real test. Sessions run in a git worktree: `npm run ship` pushes to `main` from there.
- `ROADMAP.md` is the feature plan. Tick items off as they ship. Name new sections by their subject, never by a phase number, and ask Matt before restructuring it.
- `src/help.ts` is the in-game "How to play" text. Any change that adds or alters a mechanic the player sees (controls, items, spells, enemies, hearts) must update it in the same commit. Entries stay hidden until you've met the thing, so a new one needs an `id` (`docs/code/screens.md`).

## How the code works
The details of each system are in `docs/code/`. **Before changing something, read its file**, and grep the folder for the names of the functions you touch. When you change how a system works, update its file in the same commit. Put new details there, not here: this file is read in full at the start of every session.

| File | What's in it |
|---|---|
| `spells.md` | Spells, charges, pairs, trios, fused spells, runes, XP and level-up cards, boons, orbs; adding a spell |
| `floors.md` | Seeds, maze art, themes, light, fog, torches, exit, traps, strange floors, ladders |
| `monsters.md` | Every monster in the maze, how they see and move, contact, champions, treasure goblin |
| `bosses.md` | Boss fights, their tricks, boss strength, weapons, the colosseum; adding a boss |
| `runs.md` | `Carry`, saving, hearts, gold, difficulty levels, upgrades, shards, backup code, Phase 10 runs and unlock, run log |
| `people.md` | Shop, items, trader, Runesmith, vault, Outcast, Twins, goblin's hoard and market, lost heroes, heroes who come for a deed |
| `screens.md` | Heroes, title screen, Your build, story, going down, run history, settings, the look of menus and buttons |
| `feel.md` | Swipes, corridor run, pausing, first-meeting cards, sound, music, effects, sprites, depth layers |
| `testing.md` | Testing in the preview pane with `t`, the practice link's options |
| `sim.md` | `npm run sim` and its options |

## Rules that hold everywhere
- Progress goes through `store` (`src/store.ts`), never `localStorage` directly, so practice can't change it.
- What survives a floor is in `Carry` (`src/run.ts`), with a default in `loadRun()` so older saves keep loading. Reloading restarts the floor: anything lost or won for good must go into `saved` at once.
- Never lose what Matt has bought: never rename or remove an upgrade key, shorten or reorder its tiers, or weaken what's owned without asking. New permanent progress goes in the backup code too (`src/backup.ts`), and old codes must keep working.
- Everything that decides how a floor starts draws from `this.dice('its own name')`, never `Math.random`, so a seed gives the same floor again.
- Every ending goes through `endRun()`, every heart lost in the maze through `hurt()` with a `Cause`, and every maze cast through `spend()`.
- Game code reads `perks`, never `ownedPerks()`. Ask `lastFloor(deep)`, not `LAST_FLOOR`, and `isGoal()`, `isNpc()`, `solid()`, `deadly()`, `enemyAt()` rather than comparing cells yourself.
- Menus stop the game with `setFrozen()`. `time.now` runs on meanwhile, so any new "until" time must be moved along there. A timed scene of its own needs `coverWhenAway()`.
- Something new to meet needs a row in `MEETINGS` (`src/bestiary.ts`), with a line Matt has approved. New effects need a sound recipe (`src/sound.ts`) and use `shake()` from `src/juice.ts`.
- UI uses `src/ui.ts`: `frame()` for boxes, `PIXEL_FONT` only for big titles and menu buttons, `READ_FONT` for names, numbers and sentences.
- Nothing may suggest climbing up: the dungeon goes down.
- Sprites are 16x16 character grids in `src/sprites.ts`; every row must be exactly 16 chars (bosses are 32x32).

## Notes
- The project sits in an iCloud-synced folder. `node_modules` and `dist` are marked with the `com.apple.fileprovider.ignore#P` xattr so iCloud skips them. If either folder is deleted and recreated, re-mark it:
  `xattr -w 'com.apple.fileprovider.ignore#P' 1 node_modules dist`
- Git commits use the GitHub noreply email (set in the repo's local git config).
