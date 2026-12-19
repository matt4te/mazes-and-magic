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

## Notes
- The project sits in an iCloud-synced folder. `node_modules` and `dist` are marked with the `com.apple.fileprovider.ignore#P` xattr so iCloud skips them. If either folder is deleted and recreated, re-mark it:
  `xattr -w 'com.apple.fileprovider.ignore#P' 1 node_modules dist`
- Git commits use the GitHub noreply email (set in the repo's local git config).
