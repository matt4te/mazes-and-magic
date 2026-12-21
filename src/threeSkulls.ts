// Three Skulls: a shard goes under one of three skulls, and they change places. Tap the one hiding it.
import Phaser from 'phaser';
import { themeOf } from './dungeon';
import { Minigame } from './minigame';
import { play } from './sound';
import { READ_FONT } from './ui';

// One row per part of the dungeon: how many moves, how long each takes, and the share of them that shift all three skulls at once.
export const SHUFFLES = [
  { moves: 9, ms: 290, all: 0.2 },
  { moves: 10, ms: 255, all: 0.3 },
  { moves: 11, ms: 225, all: 0.4 },
  { moves: 12, ms: 200, all: 0.5 },
  { moves: 13, ms: 180, all: 0.6 },
];
const SLOTS = [140, 360, 580]; // x of each place
const Y = 690;
const LIFT = 150;
const SCALE = 11;
const PAUSE_MS = 45; // between moves
const SWAPS = [[1, 0, 2], [0, 2, 1], [2, 1, 0]];
const TURNS = [[1, 2, 0], [2, 0, 1]];

/** A list of moves. Each says which place the skull in place 0, 1 and 2 goes to. */
export function makeShuffle({ moves, all }: (typeof SHUFFLES)[number]) {
  return Array.from({ length: moves }, () => Phaser.Utils.Array.GetRandom(Math.random() < all ? TURNS : SWAPS) as number[]);
}

export const THREE_SKULLS: Minigame = {
  name: 'Three Skulls',
  rules: 'He hides a shard under one of three skulls, then shuffles them. Keep your eyes on it, and tap the right skull. Pick wrong and you lose.',
  play(scene, floor, zone, done) {
    const level = SHUFFLES[zone];
    const theme = themeOf(floor);
    const moves = makeShuffle(level);

    const title = scene.add.text(360, 220, 'Watch the shard...', { fontFamily: READ_FONT, fontSize: '36px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    scene.add.rectangle(360, Y, 680, 470, theme.tiles[0]).setStrokeStyle(12, theme.cap);
    const shard = scene.add.image(0, Y + 35, 'shard').setScale(6);
    const skulls = SLOTS.map((x, slot) => {
      const shadow = scene.add.ellipse(x, Y + 85, 150, 36, 0x000000, 0.4);
      return { slot, shadow, img: scene.add.image(x, Y, 'skull').setScale(SCALE).setDepth(1) };
    });
    const prize = skulls[Math.floor(Math.random() * 3)];
    shard.setX(SLOTS[prize.slot]);

    let choosing = false;
    const raise = (s: (typeof skulls)[number], up: boolean, then = () => {}) =>
      scene.tweens.add({ targets: s.img, y: up ? Y - LIFT : Y, duration: 260, ease: 'Sine.easeInOut', onComplete: then });

    const shuffle = (i: number) => {
      if (i === moves.length) {
        title.setText('Where is it? Tap a skull').setColor('#ffd166');
        choosing = true;
        return;
      }
      play('glide', 1);
      const going = skulls.map((s) => ({ s, from: SLOTS[s.slot], to: SLOTS[moves[i][s.slot]] }));
      scene.tweens.addCounter({
        from: 0,
        to: 1,
        duration: level.ms,
        ease: 'Sine.easeInOut',
        onUpdate: (t) => {
          const at = t.getValue() ?? 1;
          for (const { s, from, to } of going) {
            // Skulls heading right pass in front, those heading left behind.
            const bow = Math.sin(at * Math.PI) * Math.sign(to - from) * 70;
            s.img.setPosition(from + (to - from) * at, Y + bow).setDepth(1 + bow / 100);
            s.shadow.setPosition(s.img.x, Y + 85 + bow);
          }
        },
        onComplete: () => {
          for (const { s, to } of going) {
            s.slot = moves[i][s.slot];
            s.img.setPosition(to, Y).setDepth(1);
            s.shadow.setPosition(to, Y + 85);
          }
          scene.time.delayedCall(PAUSE_MS, () => shuffle(i + 1));
        },
      });
    };

    const choose = (p: Phaser.Input.Pointer) => {
      if (!choosing || p.getDistance() > 30 || Math.abs(p.x - 360) > 340 || Math.abs(p.y - Y) > 235) return;
      choosing = false;
      scene.input.off('pointerup', choose);
      const slot = p.x < 250 ? 0 : p.x < 470 ? 1 : 2;
      const picked = skulls.find((s) => s.slot === slot)!;
      const won = picked === prize;
      play('tap');
      shard.setX(SLOTS[prize.slot]).setVisible(true);
      raise(picked, true, () => {
        title.setText(won ? 'You found it!' : 'Nothing there!').setColor(won ? '#ffd166' : '#ff8a80');
        if (!won) {
          play('bump');
          raise(prize, true); // so you see where it was
        }
        scene.time.delayedCall(1300, () => done(won));
      });
    };
    scene.input.on('pointerup', choose);

    // Show it, cover it, go.
    scene.time.delayedCall(500, () =>
      raise(prize, true, () =>
        scene.time.delayedCall(900, () =>
          raise(prize, false, () => {
            shard.setVisible(false);
            play('bump');
            title.setText('Keep your eyes on it!');
            scene.time.delayedCall(350, () => shuffle(0));
          }),
        ),
      ),
    );
  },
};
