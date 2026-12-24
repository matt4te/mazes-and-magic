// "Your build": the page both pause menus open, with your spells, your pairs and trios, and the rest of your run.
import Phaser from 'phaser';
import { battleText, LAST_FLOOR, spellBonus } from './battle';
import { BOONS, boonSharp, holdsUpTo } from './boons';
import { fusionOf, lookOf } from './fusion';
import { modeInfo } from './difficulty';
import { Run, shardsEarned } from './run';
import { ECHO_EVERY, runeInfo } from './runes';
import { play } from './sound';
import { Known, knownOf, MAX_RANK, pairsIn, pairsWith, rankText, Spell, spellInfo, SPELLS, spellNow, Trio, TRIO_RANK, trioLacks, triosIn, triosWaiting, triosWith, xpNeeded } from './spells';
import { DULL, frame, GOLD, iconKey, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';
import { ownedPerks, Perks, rerollsOf, upgradeNow, UPGRADES } from './upgrades';

type Tab = 'Spells' | 'Synergy' | 'Run';
const TABS: Tab[] = ['Spells', 'Synergy', 'Run'];

type Line = { msg: string; color: string };
type Row = {
  header?: string; // a heading above this row
  icons?: string[]; // one to three sprites
  trim?: number;
  name: string;
  color: string;
  right?: string; // beside the name
  lines: Line[];
};

const TOP = 200;
const BOTTOM = 1150;
const SIZES = [25, 24, 23, 22]; // the largest that fits on one page is used
const PAGED = 24; // when none does
const GAP = 10;
// Where one, two or three icons sit beside a row, from the middle of their space.
const ICON_SPOTS = [
  { scale: 3.6, at: [[0, 0]] },
  { scale: 2.8, at: [[-14, -24], [14, 24]] },
  { scale: 2.6, at: [[0, -24], [-23, 21], [23, 21]] },
];

const MAZE = '#e9d8ff';
const BATTLE = '#ffb3a8';
const NOTE = '#cbbbe8';
const GOLD_TEXT = '#ffd166';

// ---- What each tab says ----

function spellRows(run: Run): Row[] {
  const runeLine = (key: Spell): Line[] => {
    const rune = run.runes[key] && runeInfo(run.runes[key]);
    return rune ? [{ msg: `${rune.name} rune: ${rune.maze}${rune.key === 'echo' ? ` (${ECHO_EVERY - (run.casts[key] ?? 0)} to go)` : ''}. Battle: ${rune.battle}`, color: rune.text }] : [];
  };
  return run.spells.map((k) => {
    const { key, rank } = k;
    const sp = lookOf(k);
    const bonus = spellBonus(run.perks.weapon, boonSharp(run.boons));
    const fusion = fusionOf(k);
    if (fusion) {
      return {
        icons: [sp.icon],
        trim: sp.color,
        name: sp.name,
        color: sp.text,
        right: `Fused · ${run.charges[key]}/${holdsUpTo(run, key)} charges`,
        lines: [
          ...runeLine(key),
          ...runeLine(fusion.with),
          { msg: `Maze: ${fusion.maze}`, color: MAZE },
          { msg: `Battle: ${fusion.battle}`, color: BATTLE },
          { msg: `Counts as ${spellInfo(key).name} and ${spellInfo(fusion.with).name} for your pairs and trios`, color: GOLD_TEXT },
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
        { msg: `Maze: ${spellNow(key, rank)}`, color: MAZE },
        { msg: `Battle: ${battleText(key, rank, false, bonus)}`, color: BATTLE },
        { msg: rank < MAX_RANK ? `Rank ${rank + 1}: ${rankText(key, rank + 1)}. Battle: ${battleText(key, rank + 1, false, bonus)}` : 'Highest rank', color: GOLD_TEXT },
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
  const missing = SPELLS.map((s) => s.key).filter((key) => !knownOf(held, key));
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
    perks.reroll && `Card swaps: ${run.rerolls} of ${rerollsOf(perks)}`,
  ].filter((s): s is string => !!s);
  const progress: Row = {
    name: run.deep ? `Floor ${run.level}` : `Floor ${run.level} of ${LAST_FLOOR}`,
    color: '#ffffff',
    right: `Level ${run.playerLevel}`,
    lines: [
      { msg: `${run.xp} of ${xpNeeded(run.playerLevel)} XP to level ${run.playerLevel + 1}`, color: MAZE },
      { msg: `${shards} shard${shards === 1 ? '' : 's'} earned, paid when the run ends`, color: '#9be8ff' },
      ...(run.deep ? [] : [{ msg: `Difficulty: ${modeInfo(run.mode).name}`, color: modeInfo(run.mode).text }]),
      ...(left.length ? [{ msg: left.join(' · '), color: GOLD_TEXT }] : []),
    ],
  };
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
  return [progress, ...boons, ...active, ...later];
}

// ---- The page ----

type Options = {
  run: Run;
  wind?: boolean; // Second wind is still to be used, if a boss fight knows better than the run
  depth: number;
  onClose: () => void;
};

/** Opens the page over a pause menu. Returns what closes it. Uses no tweens, because pausing stops them. */
export function openBuild(scene: Phaser.Scene, { run, wind = run.wind, depth, onClose }: Options) {
  let view: Phaser.GameObjects.Container | undefined;
  let tab: Tab = 'Spells';
  let page = 0;

  const close = () => {
    if (!view) return;
    view.destroy();
    view = undefined;
    onClose();
  };
  const title = (x: number, y: number, msg: string, size: number, color: string) =>
    scene.add.text(x, y, msg, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: `${size}px`, color, fontStyle: 'bold' }).setOrigin(0.5);
  const button = (x: number, y: number, w: number, h: number, msg: string, size: number, onTap: () => void, trim = VIOLET, fill = STONE, color = '#e9d8ff') => {
    const bg = frame(scene, x, y, w, h, trim, fill).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() > 30) return;
      play('tap');
      onTap();
    });
    return [bg, title(x, y, msg, size, color)];
  };

  // One row, drawn from y = 0 so it can be measured before it's placed.
  const drawRow = (row: Row, size: number) => {
    const parts: (Phaser.GameObjects.Text | Phaser.GameObjects.Image)[] = [];
    let y = 0;
    if (row.header) {
      parts.push(scene.add.text(24, y + 4, row.header, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '32px', color: GOLD_TEXT, fontStyle: 'bold' }));
      y += 48;
    }
    const top = y;
    const x = row.icons ? 124 : 40;
    const style = (n: number, color: string) => ({ fontFamily: READ_FONT, fontSize: `${n}px`, color });
    y += 12;
    const name = scene.add.text(x, y, row.name, { ...style(size + 5, row.color), fontStyle: 'bold' });
    const texts = [name];
    if (row.right) texts.push(scene.add.text(684, y + name.height / 2, row.right, style(size - 1, NOTE)).setOrigin(1, 0.5));
    y += name.height + 2;
    for (const { msg, color } of row.lines) {
      const line = scene.add.text(x, y, msg, { ...style(size, color), wordWrap: { width: 684 - x } });
      texts.push(line);
      y += line.height + 1;
    }
    const h = Math.ceil((y + 11 - top) / 4) * 4;
    const mid = top + h / 2;
    const spots = ICON_SPOTS[(row.icons?.length ?? 1) - 1];
    const icons = (row.icons ?? []).map((key, i) => scene.add.image(72 + spots.at[i][0], mid + spots.at[i][1], key).setScale(spots.scale));
    parts.push(frame(scene, 360, mid, 688, h, row.trim ?? DULL, PANEL), ...icons, ...texts);
    return { parts, h: top + h };
  };
  type Drawn = ReturnType<typeof drawRow>;
  const tall = (rows: Drawn[]) => rows.reduce((sum, r) => sum + r.h + GAP, -GAP);

  // Every row at the largest size that fits them all, or split over pages.
  const layOut = (rows: Row[]): Drawn[][] => {
    const drop = (drawn: Drawn[]) => drawn.forEach((r) => r.parts.forEach((p) => p.destroy()));
    for (const size of SIZES) {
      const drawn = rows.map((r) => drawRow(r, size));
      if (tall(drawn) <= BOTTOM - TOP) return [drawn];
      drop(drawn);
    }
    const pages: Drawn[][] = [[]];
    for (const r of rows.map((row) => drawRow(row, PAGED))) {
      const last = pages[pages.length - 1];
      if (last.length && tall([...last, r]) > BOTTOM - TOP) pages.push([r]);
      else last.push(r);
    }
    return pages;
  };

  const draw = () => {
    view?.destroy();
    const shade = scene.add.rectangle(360, 640, 720, 1280, 0x0b0814).setInteractive(); // swallows taps
    const parts: Phaser.GameObjects.GameObject[] = [shade, title(360, 62, 'Your build', 56, GOLD_TEXT)];
    TABS.forEach((t, i) => {
      const on = t === tab;
      parts.push(...button(131 + i * 229, 146, 221, 76, t, 34, () => {
        tab = t;
        page = 0;
        draw();
      }, on ? GOLD : DULL, on ? STONE : PANEL, on ? GOLD_TEXT : '#8f7cb3'));
    });
    const pages = layOut(tab === 'Spells' ? spellRows(run) : tab === 'Synergy' ? synergyRows(run.spells) : runRows(run, wind));
    pages.forEach((rows, i) => {
      if (i !== page) return rows.forEach((r) => r.parts.forEach((p) => p.destroy()));
      let y = TOP;
      for (const r of rows) {
        for (const p of r.parts) p.y += y;
        parts.push(...r.parts);
        y += r.h + GAP;
      }
    });
    if (pages.length > 1) {
      parts.push(...button(195, 1212, 310, 84, 'Back', 42, close));
      parts.push(...button(525, 1212, 310, 84, page < pages.length - 1 ? 'More ›' : '‹ First page', 38, () => {
        page = (page + 1) % pages.length;
        draw();
      }, GOLD));
    } else parts.push(...button(360, 1212, 420, 84, 'Back', 42, close));
    view = scene.add.container(0, 0, parts).setDepth(depth);
  };

  draw();
  return close;
}
