// Which spells the village has remembered. You start with four; the others come back one by one, as each boss falls for the first time
// and as some heroes join. Nothing of its own is saved: it follows from the bosses you've beaten and who has joined. No Phaser here.
// Who teaches what is in src/lessons.ts.
import type { BossKey } from './battle';
import { record } from './bestiary';
import { foundOrder } from './heroes';
import { BY_BOSS, BY_HERO } from './lessons';
import { wins } from './run';
import { EVERY_SPELL, Spell, START_SPELLS } from './spells';
import { practising } from './store';

/** The spells that can be offered to you now. Ask this wherever a new spell is on offer; one you hold already is never taken away. Practice has them all. */
export function rememberedSpells(): Spell[] {
  if (practising) return [...EVERY_SPELL];
  const { felled } = record();
  const won = wins() > 0; // a backup code from before bosses were counted: nobody wins without beating them all
  const known = new Set<Spell>(START_SPELLS.map((k) => k.key));
  for (const [boss, { spells }] of Object.entries(BY_BOSS)) if (won || felled[boss as BossKey]) for (const s of spells) known.add(s);
  for (const who of foundOrder()) for (const s of BY_HERO[who]?.spells ?? []) known.add(s);
  return EVERY_SPELL.filter((s) => known.has(s));
}

/** Whether a hero has taught you one, so the help may say that they do. */
export const heroTaught = () => foundOrder().some((who) => BY_HERO[who]);
