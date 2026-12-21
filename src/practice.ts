// Practice: open the game with ?floor=14 to start on that floor, for trying things out. Nothing you do there is kept (see src/store.ts).
import Phaser from 'phaser';
import { LAST_FLOOR } from './battle';
import { applyCard, newRun, nextCards, Run } from './run';
import { slotsBy, START_SPELLS } from './spells';
import { askedFloor, practising } from './store';

const CARDS_PER_FLOOR = 2 / 3; // level-ups to start with, about what the shortcuts give
const CHARGES = 2; // of each spell
const GOLD = 5;

let floor = askedFloor; // the one you're on

/** A run as if you'd played your way to this floor, with its level-ups already picked at random. */
export function practiceRun(at = floor): Run {
  const level = Phaser.Math.Clamp(at, 1, LAST_FLOOR);
  const run = newRun({ floor: level, cost: 0, cards: Math.round((level - 1) * CARDS_PER_FLOOR), slots: slotsBy(level - 1) - START_SPELLS.length });
  while (run.slotPicks + run.picks > 0) {
    nextCards(run);
    applyCard(run, run.cards.find((c) => c.kind !== 'new') ?? null);
  }
  for (const { key } of run.spells) run.charges[key] = Math.max(run.charges[key], CHARGES);
  run.gold = Math.max(run.gold, GOLD);
  return run;
}

/** Keeps the address in step, so a reload brings you back to this floor. */
export function practiceAt(level: number) {
  if (!practising) return;
  floor = level;
  history.replaceState(null, '', `?floor=${level}`);
}

/** To the title screen. From practice that means reloading without the link, which brings your real progress back. */
export function quitToTitle(scene: Phaser.Scene) {
  if (practising) location.assign(location.pathname);
  else scene.scene.start('TitleScene');
}

/** A label above the game, on every screen, so practice is never mistaken for a real run. */
export function showPracticeLabel() {
  const label = document.createElement('div');
  label.textContent = 'PRACTICE · nothing is saved';
  label.style.cssText = 'position:fixed;top:env(safe-area-inset-top);left:50%;transform:translateX(-50%);padding:2px 10px;border-radius:0 0 8px 8px;background:#ffd166;color:#14101f;font:bold 11px sans-serif;white-space:nowrap;pointer-events:none;z-index:1';
  document.body.append(label);
}
