// "Your build": the page both pause menus open, with your spells, your pairs and trios, and the rest of your run.
import Phaser from 'phaser';
import { battleText, BRAWN_SPELLS, forBrawn, LAST_FLOOR, spellBonus } from './battle';
import { curseInfo, floorsLeft } from './chest';
import { callingInfo, callingRank } from './calling';
import { RELICS } from './relics';
import { BOONS, boonSharp, holdsUpTo } from './boons';
import { fusedMaze, fusionOf, gainText, lookOf } from './fusion';
import { modeInfo } from './difficulty';
import { heroInfo } from './heroes';
import { GOLD_TEXT, Line, NOTE, openRows, Row } from './rows';
import { Run, shardsEarned } from './run';
import { runeInfo, runeOn } from './runes';
import { spiritInfo } from './spirit';
import { rememberedSpells } from './remembered';
import { Known, knownOf, MAX_RANK, pairsIn, pairsWith, rankText, Spell, spellInfo, spellNow, Trio, TRIO_RANK, trioLacks, triosIn, triosWaiting, triosWith, xpNeeded } from './spells';
import { DULL, GOLD, iconKey } from './ui';
import { ownedPerks, Perks, rerollsOf, upgradeNow, UPGRADES } from './upgrades';

const MAZE = '#e9d8ff';
const BATTLE = '#ffb3a8';

// ---- What each tab says ----

function spellRows(run: Run): Row[] {
  const runeLine = (key: Spell): Line[] => {
    const rune = run.runes[key] && runeInfo(run.runes[key]);
    const echo = runeOn(run.runes, key, 'echo');
    return rune ? [{ msg: `${rune.name} rune: ${rune.maze}${echo ? ` (${echo.echo - (run.casts[key] ?? 0)} to go)` : ''}. Battle: ${rune.battle}`, color: rune.text }] : [];
  };
  const petLine = (key: Spell): Line[] => {
    const pet = key === 'tame' && run.spirit && spiritInfo(run.spirit);
    return pet ? [{ msg: `${pet.name}: ${pet.maze}. Battle: ${pet.battle}`, color: pet.text }] : [];
  };
  return run.spells.map((k) => {
    const { key, rank } = k;
    const sp = lookOf(k);
    const bonus = forBrawn(spellBonus(run.perks.weapon, boonSharp(run.boons)), run.hero === 'petra' ? BRAWN_SPELLS : 1);
    const fusion = fusionOf(k);
    if (fusion) {
      return {
        icons: [sp.icon],
        trim: sp.color,
        name: sp.name,
        color: sp.text,
        right: `${rank < MAX_RANK ? `Rank ${rank}` : 'Fused'} · ${run.charges[key]}/${holdsUpTo(run, key)} charges`,
        lines: [
          ...runeLine(key),
          ...runeLine(fusion.with),
          ...petLine(key),
          ...petLine(fusion.with),
          { msg: `Maze: ${fusedMaze(fusion, rank)}`, color: MAZE },
          { msg: `Battle: ${fusion.battle}`, color: BATTLE },
          { msg: `Counts as ${spellInfo(key).name} and ${spellInfo(fusion.with).name} for your pairs and trios`, color: GOLD_TEXT },
          ...(rank < MAX_RANK ? [{ msg: `Rank ${rank + 1}: ${gainText(k, rank + 1, run.hero)}`, color: GOLD_TEXT }] : []),
        ],
      };
    }
    return {
      icons: [iconKey(key)],
      trim: sp.color,
      name: sp.name,
      color: sp.text,
      right: `Rank ${rank} · ${run.charges[key]}/${holdsUpTo(run, key)} charges`,
      lines: [
        ...runeLine(key),
        ...petLine(key),
        { msg: `Maze: ${spellNow(key, rank)}`, color: MAZE },
        { msg: `Battle: ${battleText(key, rank, false, bonus, run.spirit)}`, color: BATTLE },
        { msg: rank < MAX_RANK ? `Rank ${rank + 1}: ${rankText(key, rank + 1, run.hero)}. Battle: ${battleText(key, rank + 1, false, bonus, run.spirit)}` : 'Highest rank', color: GOLD_TEXT },
      ],
    };
  });
}

function synergyRows(held: Known[]): Row[] {
  const both = (p: { maze: string; battle: string }): Line[] => [
    { msg: `Maze: ${p.maze}`, color: MAZE },
    { msg: `Battle: ${p.battle}`, color: BATTLE },
  ];
  const names = (keys: Spell[]) => keys.map((s) => spellInfo(s).name);
  const trioRow = (t: Trio, trim: number, needs: Line[] = []): Row => ({ icons: t.spells.map(iconKey), trim, name: t.name, color: t.text, right: names(t.spells).join(' + '), lines: [...needs, ...both(t)] });
  const waiting = triosWaiting(held).map((t) => trioRow(t, DULL, [{ msg: `Needs rank ${TRIO_RANK}: ${names(trioLacks(held, t)).join(', ')}`, color: GOLD_TEXT }]));
  const active = triosIn(held).map((t) => trioRow(t, GOLD));
  // A fused pair is a spell of its own by now, on the Spells tab.
  const fused = held.flatMap((k) => fusionOf(k)?.pair ?? []);
  active.push(...pairsIn(held).filter((p) => !fused.includes(p.key)).map((p): Row => ({ icons: p.spells.map(iconKey), trim: GOLD, name: p.name, color: p.text, right: p.spells.map((s) => spellInfo(s).name).join(' + '), lines: both(p) })));
  const missing = rememberedSpells().filter((key) => !knownOf(held, key));
  const near = missing.flatMap((key: Spell) =>
    triosWith(held, key).map((t): Row => ({ icons: [iconKey(key)], trim: DULL, name: `Learn ${spellInfo(key).name}`, color: spellInfo(key).text, right: `${t.name} trio`, lines: [{ msg: `With ${names(t.spells.filter((s) => s !== key)).join(' and ')}, all at rank ${TRIO_RANK}`, color: GOLD_TEXT }, ...both(t)] })),
  );
  near.push(...missing.flatMap((key: Spell) =>
    pairsWith(held, key).map(({ pair, partner }): Row => ({ icons: [iconKey(key)], trim: DULL, name: `Learn ${spellInfo(key).name}`, color: spellInfo(key).text, right: `Pairs with ${spellInfo(partner).name}`, lines: both(pair) })),
  ));
  if (!active.length) active.push({ name: 'None yet', color: NOTE, lines: [{ msg: 'Some spells do something extra while you hold them together.', color: NOTE }] });
  active[0].header = 'Active';
  if (waiting.length) waiting[0].header = 'Almost ready';
  if (near.length) near[0].header = 'One spell away';
  return [...active, ...waiting, ...near];
}

function runRows(run: Run, wind: boolean): Row[] {
  const { perks } = run;
  const shards = shardsEarned(run);
  const left = [
    run.potion && 'Battle potion: ready for the next boss',
    perks.wind && `Second wind: ${wind ? 'ready' : 'used'}`,
    perks.ladder && `Ladders: ${run.ladders} of ${perks.ladder}`,
    // The Wizard gains more as he goes, so there's no total to give.
    run.hero === 'wizard' ? `Card swaps: ${run.rerolls}` : perks.reroll && `Card swaps: ${run.rerolls} of ${rerollsOf(perks)}`,
  ].filter((s): s is string => !!s);
  const progress: Row = {
    name: run.deep ? `Floor ${run.level}` : `Floor ${run.level} of ${LAST_FLOOR}`,
    color: '#ffffff',
    right: `Level ${run.playerLevel}`,
    lines: [
      { msg: `${run.xp} of ${xpNeeded(run.playerLevel)} XP to level ${run.playerLevel + 1}`, color: MAZE },
      { msg: `${shards} shard${shards === 1 ? '' : 's'} earned${run.bonus ? `, with the ${run.bonus * 100}% bonus` : ''}, paid when the run ends`, color: '#9be8ff' },
      { msg: `Difficulty: ${modeInfo(run.mode).name}`, color: modeInfo(run.mode).text },
      ...(left.length ? [{ msg: left.join(' · '), color: GOLD_TEXT }] : []),
      ...(run.seed.floor === run.level ? [{ msg: `Seed of this floor: ${run.seed.n}`, color: NOTE }] : []),
    ],
  };
  const { name, text, perk } = heroInfo(run.hero);
  const hero: Row = { icons: [run.hero], trim: GOLD, name, color: text, lines: [{ msg: perk, color: NOTE }] };
  // The ones that keep working. A heart, charges or gold were spent as you took them.
  const boons = BOONS.filter((b) => run.boons[b.key] && !['heart', 'charge', 'gold'].includes(b.key)).map((b): Row => ({
    icons: [b.icon],
    trim: b.color,
    name: b.name,
    color: b.text,
    right: b.key === 'well' && run.well ? spellInfo(run.well).name : run.boons[b.key]! > 1 ? `x${run.boons[b.key]}` : undefined,
    lines: [{ msg: b.about, color: NOTE }],
  }));
  if (boons.length) boons[0].header = 'Boons';
  const list = (has: Perks, wanted: (n: number, inRun: number) => boolean, trim: number) =>
    UPGRADES.filter((u) => wanted(has[u.key] ?? 0, perks[u.key] ?? 0)).map((u): Row => {
      const n = has[u.key]!;
      return { icons: [u.icons?.[n - 1] ?? u.icon], trim, name: u.names?.[n - 1] ?? u.name, color: GOLD_TEXT, right: u.costs.length > 1 ? `${n} of ${u.costs.length}` : undefined, lines: [{ msg: upgradeNow(u, n), color: NOTE }] };
    });
  const active = list(perks, (n) => n > 0, GOLD);
  const later = list(ownedPerks(), (n, inRun) => n > inRun, DULL);
  if (!active.length) active.push({ name: 'None yet', color: NOTE, lines: [{ msg: 'Shards buy upgrades on the title screen.', color: NOTE }] });
  active[0].header = 'Upgrades in this run';
  if (later.length) later[0].header = 'From your next run';
  const relics = RELICS.filter((r) => run.relics.includes(r.key)).map((r): Row => ({ icons: [r.icon], trim: r.color, name: r.name, color: r.text, lines: [{ msg: r.about, color: NOTE }] }));
  if (relics.length) relics[0].header = 'Relics';
  const job = run.calling.key && callingInfo(run.calling.key);
  const rank = callingRank(run.level) - 1;
  const classed: Row[] = job ? [{ icons: [job.icon], trim: job.color, name: job.name, color: job.text, right: `Class, ${rank + 1} of 3`, lines: [{ msg: job.maze[rank], color: MAZE }, { msg: `Boss fights: ${job.boss[rank]}`, color: NOTE }] }] : [];
  const { curse } = run;
  const info = curse && curse.left > 0 && curseInfo(curse.key);
  const cursed: Row[] = info ? [{ header: 'Curse', icons: [info.icon], trim: info.color, name: info.name, color: info.text, right: floorsLeft(curse.left), lines: [{ msg: info.bad, color: NOTE }, { msg: info.good, color: GOLD_TEXT }] }] : [];
  return [progress, hero, ...classed, ...cursed, ...relics, ...boons, ...active, ...later];
}

type Options = {
  run: Run;
  wind?: boolean; // Second wind is still to be used, if a boss fight knows better than the run
  depth: number;
  onClose: () => void;
};

/** Opens the page over a pause menu. Returns what closes it. */
export const openBuild = (scene: Phaser.Scene, { run, wind = run.wind, depth, onClose }: Options) =>
  openRows(scene, {
    title: 'Your build',
    tabs: [
      { name: 'Spells', rows: () => spellRows(run) },
      { name: 'Synergy', rows: () => synergyRows(run.spells) },
      { name: 'Run', rows: () => runRows(run, wind) },
    ],
    depth,
    onClose,
  });
