// Which spells and classes the village has remembered. You start with four; the others come back one by one, as each boss falls for the first time
// and as some heroes join. Nothing of its own is saved: it follows from the bosses you've beaten and who has joined. No Phaser here.
// Who teaches what is in src/lessons.ts.
import type { BossKey } from './battle';
import { Calling, CALLINGS } from './calling';
import { record } from './bestiary';
import { foundOrder } from './heroes';
import { BY_BOSS, BY_HERO, Lesson } from './lessons';
import { wins } from './run';
import { EVERY_SPELL, Spell, START_SPELLS } from './spells';
import { practising } from './store';

// What you've been taught so far.
function lessons(): Lesson[] {
  const { felled } = record();
  const won = wins() > 0; // a backup code from before bosses were counted: nobody wins without beating them all
  return [...Object.entries(BY_BOSS).flatMap(([boss, l]) => (won || felled[boss as BossKey] ? [l] : [])), ...foundOrder().flatMap((who) => BY_HERO[who] ?? [])];
}

/** The classes that can be offered to you now, none at first. A run that has one keeps it. Practice has them all. */
export function rememberedClasses(): Calling[] {
  const known = practising ? [] : lessons().flatMap((l) => l.classes?.keys ?? []);
  return CALLINGS.map((c) => c.key).filter((key) => practising || known.includes(key));
}

/** The spells that can be offered to you now. Ask this wherever a new spell is on offer; one you hold already is never taken away. Practice has them all. */
export function rememberedSpells(): Spell[] {
  if (practising) return [...EVERY_SPELL];
  const known = new Set<Spell>([...START_SPELLS.map((k) => k.key), ...lessons().flatMap((l) => l.spells)]);
  return EVERY_SPELL.filter((s) => known.has(s));
}

/** Whether a hero has taught you one, so the help may say that they do. */
export const heroTaught = () => foundOrder().some((who) => BY_HERO[who]);
