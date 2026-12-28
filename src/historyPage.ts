// Run history, opened from Settings: totals, then your runs, newest first. A tap on one opens its details, which the end screen opens too.
import Phaser from 'phaser';
import { BOONS } from './boons';
import { GAMES } from './games';
import { callingInfo, callingRank, isCalling } from './calling';
import { RELICS } from './relics';
import { modeInfo } from './difficulty';
import { fusionOf, lookOf } from './fusion';
import { betEnd, CAUSES, duration, Entry, heartsLost, highlight, killCount, killer, loggedRuns, logText, LOG_RUNS, totals } from './history';
import { pagePanel } from './pagePanel';
import { GOLD_TEXT, Line, NOTE, openRows, Row } from './rows';
import { runeInfo } from './runes';
import { play } from './sound';
import { spellInfo } from './spells';
import { heroes } from './sprites';
import type { Cause, Kind } from './tally';
import { DULL, frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';
import { unlocked } from './unlock';
import { upgradeNow, UPGRADES } from './upgrades';

const WHITE = '#ffffff';
const PLAIN = '#e9d8ff';
const LOST = '#ff8a9a';
const BLUE = '#9be8ff';

/** What may be shown: nothing of a mode, or a hero, you haven't found. Newest first. */
function shownRuns() {
  const known: string[] = heroes();
  return loggedRuns().filter((e) => !e.deep || unlocked()).map((e) => (known.includes(e.hero) ? e : { ...e, hero: '' })).reverse();
}

const day = (at: number) => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const ending = (e: Entry) => (e.end.how === 'first' ? `Beat ${killer(e.end.boss).replace(/^The/, 'the')}` : e.end.how === 'won' ? 'Won!' : `${e.end.how === 'died' ? 'Died' : 'Left'} on floor ${e.floor}`);
const endColor = (e: Entry) => (e.end.how === 'won' || e.end.how === 'first' ? GOLD_TEXT : WHITE);
const FIRST = 'Your first win over this boss';
const s = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// ---- One run ----

function storyRows(e: Entry): Row[] {
  const { log } = e;
  const { name, text } = modeInfo(e.mode);
  const how = e.end.how === 'died' ? `${killer(e.end.by)} got you` : e.end.how === 'won' ? 'You made it out' : e.end.how === 'first' ? FIRST : 'You started a new run';
  const seed = log.floors.find((f) => f.floor === e.floor)?.seed;
  const rows: Row[] = [
    {
      icons: e.hero ? [e.hero] : undefined,
      trim: GOLD,
      name: ending(e),
      color: endColor(e),
      right: day(e.at),
      lines: [
        { msg: how, color: PLAIN },
        { msg: `${e.deep ? 'The Waking Dark · ' : ''}${name}${!e.deep && e.start > 1 ? ` · from floor ${e.start}` : ''}`, color: text },
        ...(seed ? [{ msg: `Seed of floor ${e.floor}: ${seed}`, color: NOTE }] : []),
        ...(log.partial ? [{ msg: `This run began before there was a log, so it only counts from floor ${log.partial} on`, color: NOTE }] : []),
      ],
    },
    { trim: GOLD, name: 'Highlight', color: GOLD_TEXT, lines: [{ msg: highlight(e), color: PLAIN }] },
    {
      name: duration(log.ms),
      color: WHITE,
      right: s(log.swipes, 'swipe'),
      lines: [
        { msg: `${s(e.cleared, 'floor')} cleared · ${e.beaten} boss${e.beaten === 1 ? '' : 'es'} beaten · level ${e.level}`, color: PLAIN },
        { msg: `${log.gold} gold earned · ${s(e.shards, 'shard')}`, color: BLUE },
      ],
    },
  ];
  // One line for each thing that hurt you, the worst first.
  const by = new Map<Cause, { n: number; floors: Set<number> }>();
  for (const h of log.hits) {
    const was = by.get(h.by) ?? { n: 0, floors: new Set() };
    was.n += h.n;
    by.set(h.by, { n: was.n, floors: was.floors.add(h.floor) });
  }
  const hurt = [...by].sort((a, b) => b[1].n - a[1].n).map(([cause, { n, floors }]): Line => ({ msg: `${CAUSES[cause].name}: ${n}, on floor${floors.size > 1 ? 's' : ''} ${[...floors].join(', ')}`, color: LOST }));
  rows.push({ icons: ['heart'], name: `Hearts lost: ${heartsLost(e)}`, color: WHITE, lines: hurt.length ? hurt : [{ msg: 'Not one', color: NOTE }] });
  if (log.fights.length) {
    rows.push({
      name: 'Boss fights',
      color: WHITE,
      lines: log.fights.map((f) => ({ msg: `${killer(f.boss).replace('The ', '')}: ${f.won ? `beaten in ${s(f.turns, 'turn')}, with ${f.hp} of ${f.of} health left` : f.hp ? `left after ${s(f.turns, 'turn')}` : `beat you in ${s(f.turns, 'turn')}`}`, color: f.won ? PLAIN : LOST })),
    });
  }
  if (log.bets?.length) {
    rows.push({ icons: ['outcast'], name: 'Outcast\'s bets', color: WHITE, lines: log.bets.map((b) => ({ msg: `${GAMES[b.game]?.name ?? b.game}: ${betEnd(b)}, on floor ${b.floor}`, color: b.won ? PLAIN : LOST })) });
  }
  const kills = (Object.entries(log.kills) as [Kind, number][]).sort((a, b) => b[1] - a[1]);
  if (kills.length) rows.push({ name: `Monsters killed: ${killCount(e)}`, color: WHITE, lines: [{ msg: kills.map(([kind, n]) => `${CAUSES[kind].name} ${n}`).join(' · '), color: PLAIN }] });
  return rows;
}

function buildRows(e: Entry): Row[] {
  const spells = e.spells.map((k): Row => {
    const { icon, color, text, name } = lookOf(k);
    const fusion = fusionOf(k);
    const [maze, boss] = e.log.casts[k.key] ?? [0, 0];
    const runes = [k.key, ...(fusion ? [fusion.with] : [])].flatMap((key) => (e.runes[key] ? [`${runeInfo(e.runes[key]).name} rune`] : []));
    return { icons: [icon], trim: color, name, color: text, right: fusion ? 'Fused' : `Rank ${k.rank}`, lines: [{ msg: [`Cast ${s(maze + boss, 'time')}`, ...runes].join(' · '), color: PLAIN }] };
  });
  if (spells.length) spells[0].header = 'Spells';
  const boons = BOONS.filter((b) => e.boons[b.key]).map((b): Row => ({ icons: [b.icon], trim: b.color, name: b.name, color: b.text, right: e.boons[b.key]! > 1 ? `x${e.boons[b.key]}` : undefined, lines: [{ msg: b.about, color: NOTE }] }));
  if (boons.length) boons[0].header = 'Boons';
  const upgrades = UPGRADES.filter((u) => e.perks[u.key]).map((u): Row => {
    const n = Math.min(e.perks[u.key]!, u.costs.length);
    return { icons: [u.icons?.[n - 1] ?? u.icon], trim: GOLD, name: u.names?.[n - 1] ?? u.name, color: GOLD_TEXT, right: u.costs.length > 1 ? `${n} of ${u.costs.length}` : undefined, lines: [{ msg: upgradeNow(u, n), color: NOTE }] };
  });
  if (upgrades.length) upgrades[0].header = 'Upgrades';
  const relics = RELICS.filter((r) => e.relics?.includes(r.key)).map((r): Row => ({ icons: [r.icon], trim: r.color, name: r.name, color: r.text, lines: [{ msg: r.about, color: NOTE }] }));
  if (relics.length) relics[0].header = 'Relics';
  const job = isCalling(e.calling) ? callingInfo(e.calling) : undefined;
  const rank = callingRank(e.floor) - 1;
  const classed: Row[] = job ? [{ header: 'Class', icons: [job.icon], trim: job.color, name: job.name, color: job.text, lines: [{ msg: job.maze[rank], color: NOTE }, { msg: job.boss[rank], color: NOTE }] }] : [];
  return [...classed, ...spells, ...relics, ...boons, ...upgrades];
}

export const openDetails = (scene: Phaser.Scene, { entry, depth, onClose = () => {} }: { entry: Entry; depth: number; onClose?: () => void }) =>
  openRows(scene, { title: 'Run details', tabs: [{ name: 'Story', rows: () => storyRows(entry) }, { name: 'Build', rows: () => buildRows(entry) }], depth, onClose });

// ---- All of them ----

const ROWS = 8; // to a page
const ROW_H = 88;
const ROW_GAP = 8;
const ROWS_TOP = 306;

export function openHistory(scene: Phaser.Scene, { depth, onClose }: { depth: number; onClose: () => void }) {
  const runs = shownRuns();
  const pages = Math.max(1, Math.ceil(runs.length / ROWS));
  let page = 0;
  let view: Phaser.GameObjects.Container | undefined;

  const text = (x: number, y: number, msg: string, size: number, color: string, originX = 0.5, pixel = false) =>
    scene.add.text(x, y, msg, { fontFamily: pixel ? PIXEL_FONT : READ_FONT, letterSpacing: pixel ? 1 : 0, fontSize: `${size}px`, color }).setOrigin(originX, 0.5);
  const tap = (bg: Phaser.GameObjects.Image, onTap: () => void) =>
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() > 30) return;
      play('tap');
      onTap();
    });
  const button = (x: number, y: number, w: number, h: number, msg: string, onTap: () => void, trim = VIOLET) => {
    const label = text(x, y, msg, 38, PLAIN, 0.5, true).setFontStyle('bold');
    const bg = frame(scene, x, y, w, h, trim, STONE).press();
    tap(bg, onTap);
    return [bg, label];
  };

  const totalsBox = () => {
    const t = totals(runs);
    const cell = (x: number, label: string, value: string, color: string) => [text(x, 142, label, 23, NOTE), text(x, 176, value, 34, color).setFontStyle('bold')];
    const line = (y: number, label: string, value: string, color: string) => [text(44, y, label, 24, NOTE, 0), text(676, y, value, 25, color, 1).setFontStyle('bold')];
    return [
      frame(scene, 360, 200, 688, 184, GOLD, PANEL),
      ...cell(130, runs.length >= LOG_RUNS ? 'Last runs' : 'Runs', String(t.runs), WHITE),
      ...cell(360, 'Wins', String(t.wins), GOLD_TEXT),
      ...cell(590, 'Deepest floor', String(t.deepest), BLUE),
      ...line(226, 'Deadliest', t.deadliest ? `${CAUSES[t.deadliest[0]].name}: ${s(t.deadliest[1], 'heart')}` : 'Nothing yet', LOST),
      ...line(262, 'Most used spell', t.spell ? `${spellInfo(t.spell[0]).name}: ${s(t.spell[1], 'time')}` : 'None yet', t.spell ? spellInfo(t.spell[0]).text : NOTE),
    ];
  };

  const runRow = (e: Entry, i: number) => {
    const y = ROWS_TOP + ROW_H / 2 + i * (ROW_H + ROW_GAP);
    const { name, text: tint } = modeInfo(e.mode);
    const bg = frame(scene, 360, y, 688, ROW_H, e.end.how === 'won' ? GOLD : DULL, STONE).press();
    tap(bg, () => openDetails(scene, { entry: e, depth: depth + 1 }));
    const by = e.end.how === 'died' ? killer(e.end.by) : e.end.how === 'won' ? 'You made it out' : e.end.how === 'first' ? FIRST : 'New run started';
    return [
      bg,
      ...(e.hero ? [scene.add.image(66, y, e.hero).setScale(3.4)] : []),
      text(116, y - 19, ending(e), 28, endColor(e), 0).setFontStyle('bold'),
      text(116, y + 19, by, 23, NOTE, 0),
      text(684, y - 19, `${e.deep ? 'Waking Dark · ' : ''}${name}`, 23, tint, 1),
      text(684, y + 19, `${duration(e.log.ms)} · ${day(e.at)}`, 23, NOTE, 1),
    ];
  };

  // Straight to the clipboard. If the phone won't have it, a panel shows the text, to copy from there.
  const copy = async (label: Phaser.GameObjects.Text) => {
    const log = logText([...runs].reverse());
    try {
      await navigator.clipboard.writeText(log);
      if (label.active) label.setText('Copied!');
    } catch {
      const panel = pagePanel('Run log');
      panel.add('div', 'margin-bottom:10px', 'Copy all of this and paste it to Claude.');
      panel.copyBox(log, 'Copy log');
      scene.input.enabled = false;
      panel.button('Close', panel.row()).onclick = () => {
        panel.close();
        setTimeout(() => (scene.input.enabled = true), 100);
      };
      panel.open();
    }
  };

  const draw = () => {
    view?.destroy();
    const parts: Phaser.GameObjects.GameObject[] = [
      scene.add.rectangle(360, 640, 720, 1280, 0x0b0814).setInteractive(), // swallows taps
      text(360, 58, 'Run history', 56, GOLD_TEXT, 0.5, true).setFontStyle('bold'),
      ...totalsBox(),
      ...runs.slice(page * ROWS, (page + 1) * ROWS).flatMap(runRow),
    ];
    if (!runs.length) parts.push(text(360, 620, 'Your runs show up here once they end.', 28, NOTE));
    if (pages > 1) {
      const turn = (by: number) => () => {
        page = (page + by + pages) % pages;
        draw();
      };
      parts.push(...button(130, 1118, 180, 68, '‹', turn(-1)), text(360, 1118, `Page ${page + 1} of ${pages}`, 26, NOTE), ...button(590, 1118, 180, 68, '›', turn(1)));
    }
    const back = () => {
      view?.destroy();
      onClose();
    };
    if (runs.length) {
      const [bg, label] = button(525, 1212, 310, 84, 'Copy log', () => void copy(label as Phaser.GameObjects.Text), GOLD);
      parts.push(...button(195, 1212, 310, 84, 'Back', back), bg, label);
    } else parts.push(...button(360, 1212, 420, 84, 'Back', back));
    view = scene.add.container(0, 0, parts).setDepth(depth);
  };
  draw();
}
