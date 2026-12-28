// The screen that ends a run, won or lost: what it earned, and your shards growing by that much.
import Phaser from 'phaser';
import { modeInfo } from './difficulty';
import { entryOf } from './history';
import { openDetails } from './historyPage';
import { Carry, SHARDS_BET, shardRates, shardsBase, shardsEarned, shardsPlain } from './run';
import { practiceRun, quitToTitle } from './practice';
import { floorScene } from './relics';
import { practising } from './store';
import { play } from './sound';
import { mustPick } from './resting';
import { chooseStart } from './startRun';
import { VAULT_SHARDS } from './vault';
import { bankedShards, canBuyAny } from './upgrades';
import { frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';

// Practice only: the same floor once more.
function again(scene: Phaser.Scene) {
  const run = practiceRun();
  scene.scene.start(floorScene(run), run);
}

type RunEnd = {
  title: string;
  color: string;
  line: string;
  run: Carry & { level?: number }; // already paid by endRun()
  depth: number;
  low?: boolean; // the victory screen draws its own picture and title above this
  unpaid?: boolean; // the run isn't really over, so endRun() hasn't been called
  detour?: (quitting: boolean) => boolean; // called as you leave; true if it takes you somewhere else instead
};

const SHARD_TEXT = '#9be8ff';

export function openRunEnd(scene: Phaser.Scene, { title, color, line, run, depth, low = false, unpaid = false, detour }: RunEnd) {
  const earned = shardsEarned(run);
  const rates = shardRates(run.deep);
  const bank = bankedShards() + (unpaid ? earned : 0); // what it comes to at the end
  const text = (x: number, y: number, msg: string, size: number, tint: string, originX = 0.5) =>
    scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color: tint, align: 'center', wordWrap: { width: 640 } }).setOrigin(originX, 0.5);
  const row = (y: number, label: string, n: number) => [text(110, y, label, full ? 26 : 30, '#e9d8ff', 0), text(610, y, n < 0 ? `−${-n}` : `+${n}`, full ? 28 : 32, SHARD_TEXT, 1).setFontStyle('bold')];
  const button = (y: number, label: string, onTap: () => void, trim = VIOLET, x = 360, w = 420) => {
    const bg = frame(scene, x, y, w, 100, trim, STONE).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() > 30) return; // the end of a swipe, not a tap
      play('tap');
      onTap();
    });
    return [bg, scene.add.text(x, y, label, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: w < 420 ? '38px' : '44px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5)];
  };

  // A run that isn't really over has none, but then `detour` always steps in first.
  const details = run.log.end && entryOf(run, run.log.end, earned, run.hero);
  const leave = (go: () => void, quitting = false) => () => {
    if (!detour?.(quitting)) go();
  };
  const realButtons = () => [
    // Not after a deep run: a normal run may be waiting, and this would write over it.
    // Whoever has just played may have to rest, and then you pick someone else first.
    ...(run.deep ? [] : mustPick() ? button(820, 'Pick a hero', leave(() => scene.scene.start('TitleScene'))) : button(820, 'New run', leave(() => chooseStart(scene, { depth: depth + 1, go: (next) => scene.scene.start('OpeningScene', { run: next }) })))),
    ...button(940, 'Upgrades', leave(() => scene.scene.start('BoardScene')), canBuyAny() ? GOLD : VIOLET, 195, 310), // gold: you can afford one
    ...button(940, 'Run details', details ? () => openDetails(scene, { entry: details, depth: depth + 5 }) : leave(() => {}), VIOLET, 525, 310),
    ...button(1060, 'Quit to title', leave(() => scene.scene.start('TitleScene'), true)),
  ];

  const { name, shards } = modeInfo(run.mode);
  const extra: (readonly [string, number])[] = [
    ...(run.bets ? [[`Bets won: ${run.bets}`, run.bets * SHARDS_BET] as const] : []),
    ...(run.hoards ? [[`Shards from vaults`, run.hoards * VAULT_SHARDS] as const] : []),
    ...(shards !== 1 ? [[`${name}: ${shards} times the shards`, shardsPlain(run) - shardsBase(run)] as const] : []),
    ...(run.bonus ? [[`Shard bonus: +${run.bonus * 100}%`, earned - shardsPlain(run)] as const] : []),
  ];
  const rowY = (i: number) => [495 + i * 55, 480 + i * 45, 469 + i * 36, 470 + i * 31, 472 + i * 26][extra.length];
  const full = extra.length > 2; // five or six rows need all the room there is
  const total = text(375, 676, String(bank - earned), 48, SHARD_TEXT, 0).setFontStyle('bold');
  const gem = scene.add.image(335, 676, 'shard').setScale(3.6);
  const menu = scene.add
    .container(0, 0, [
      scene.add.rectangle(360, low ? 540 : 640, 720, 1280, 0x000000, low ? 0.001 : 0.84).setInteractive(), // swallows taps
      scene.add.text(360, 300, title, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '62px', color, align: 'center', wordWrap: { width: 680 } }).setOrigin(0.5),
      text(360, 390, line, 30, '#e9d8ff'),
      frame(scene, 360, 590, 580, 290, GOLD, PANEL),
      ...row(rowY(0), `Floors cleared: ${run.cleared}`, run.cleared * rates.floor),
      ...row(rowY(1), `Bosses beaten: ${run.beaten}`, run.beaten * rates.boss),
      ...extra.flatMap(([label, n], i) => row(rowY(2 + i), label, n)),
      scene.add.rectangle(360, full ? 620 : 600, 500, 4, GOLD, 0.6),
      text(110, 676, 'Your shards', 30, '#e9d8ff', 0),
      gem,
      total,
      ...(practising
        ? [...button(820, 'Try again', () => again(scene)), ...button(940, 'Leave practice', () => quitToTitle(scene))]
        : realButtons()),
    ])
    .setDepth(depth)
    .setY(low ? 100 : 0)
    .setAlpha(0);
  scene.tweens.add({ targets: menu, alpha: 1, duration: 300 });
  if (!earned) return menu;
  scene.tweens.addCounter({
    from: bank - earned,
    to: bank,
    delay: 500,
    duration: Math.min(1200, 300 + earned * 40),
    onStart: () => play('shards'),
    onUpdate: (t) => total.setText(String(Math.round(t.getValue() ?? bank))),
    onComplete: () => {
      total.setText(String(bank));
      scene.tweens.add({ targets: gem, scale: 4.8, duration: 120, yoyo: true });
    },
  });
  return menu;
}
