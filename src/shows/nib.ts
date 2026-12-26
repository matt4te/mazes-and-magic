// Runs in at full tilt out of habit, falls flat, and finds that nobody's after him. Then he cuts a price in half with a flick of a coin.
import { play } from '../sound';
import type { SpriteDef } from '../sprites';
import { BEHIND, defineShow } from './stage';

// The price on the heart: six coins in two rows. The coin goes between them.
const PALETTE = { t: '#fff6d8', T: '#c9b78c', k: '#a8641a', y: '#ffb52e', Y: '#ffe27a' };
const TAG = [
  '.....ttt.....',
  '...tttkttt...',
  '.ttttttttttt.',
  'ttttttttttttt',
  'tYYytYYytYYyt',
  'tYyytYyytYyyt',
  'tyyktyyktyykt',
  'ttttttttttttt',
  'tYYytYYytYYyt',
  'tYyytYyytYyyt',
  'tyyktyyktyykt',
  'TTTTTTTTTTTTT',
  '.............',
];
const CUT = 7;
const tag = (keep: (row: number) => boolean): SpriteDef => ({ finish: 'outline', palette: PALETTE, rows: TAG.map((row, i) => (keep(i) ? row : '.'.repeat(row.length))) });

export default defineShow({
  poses: {
    RunA: {
      10: '.gg.lvvwwwvv....',
      11: '..gglvvvyvvvvgg.',
      12: '....vvvvvvvVggg.',
      13: '...gVvvvyvvVg...',
      14: '.kgg.......ggk..',
      15: '.kk..........kk.',
    },
    RunB: {
      11: '...lvvvvyvvvg...',
      12: '...gvvvvvvvgg...',
      13: '....VvvvyvvV....',
      14: '......gggg......',
      15: '.....kkkkkk.....',
    },
    Ouch: {
      6: '.GggggggGggGggG.',
      8: '....gggGggggg...',
      9: '.....GggeeGg....',
    },
    Look: {
      5: '.Gg..gggeggeg.g.',
      6: '.GggggggggggggG.',
    },
    Broke: {
      5: '.Gg..gggeggeg.g.',
      6: '.GggggggggggggG.',
      8: '....gggGggggg...',
      9: '.....GggeeGg....',
      10: '....lvvwwwvv....',
      11: '..glvvvvyvvvvg..',
      12: '.gg.vvvvvvvV.gg.',
    },
    Wind: {
      5: '.Gg..gggeggeg.g.',
      6: '.GggggggggggggG.',
      10: 'gg..lvvwwwvv....',
      11: '.gglvvvvyvvvv...',
      12: '....vvvvvvvVgg..',
    },
    Flick: {
      5: '.Gg..gggeggeg.gg',
      6: '.GgggggggggggGgg',
      7: '..Gggggggggggggg',
      8: '....gggGwwwwggg.',
      9: '.....GgggGGgvv..',
      10: '....lvvwwwvvvv..',
      11: '...lvvvvyvvvV...',
      12: '..ggVvvvvvvV....',
    },
    // Without looking.
    Catch: {
      6: '.GgggggGGgGGggG.',
      10: 'gg..lvvwwwvv....',
      11: 'ggglvvvvyvvvv...',
      12: '....vvvvvvvVgg..',
    },
    Smug: {
      6: '.GgggggGGgGGggG.',
    },
    Hug: {
      6: '.GgggggGGgGGggG.',
      11: '...lvvvvyvvvvg..',
      12: '....vvvvvvvVgg..',
    },
  },
  things: {
    Tag: tag(() => true),
    Top: tag((row) => row <= CUT),
    Low: tag((row) => row > CUT),
  },
  play({ act, hero, x, y, scale, foot, pose, thing }) {
    const { scene } = act;
    const dust = (at: number, count = 8) => act.burst(at, foot - 10, [0xcfc8bd, 0x8a8496], count, 80);
    const coin = (cx: number, cy: number, size = 3) => act.add(scene.add.image(cx, cy, 'coin').setScale(size), 3);

    // As fast as he can go, as ever.
    const [spotX, HOLD] = [x - 70, { x: x + 128, y: y - 150 }];
    hero.setPosition(-50, y).setAngle(12);
    play('cackle');
    for (let i = 0; i < 8; i++) {
      pose(i * 65, i % 2 ? 'RunB' : 'RunA');
      if (i % 2) act.at(i * 65, () => {
        play('step', i / 8);
        dust(hero.x - 50, 4);
      });
    }
    act.tween({ targets: hero, x: x - 40, duration: 520 });
    // His feet get there first.
    const trip = 520;
    pose(trip, 'Ouch');
    act.at(trip, () => play('lunge'));
    act.tween({ targets: hero, x: x + 70, delay: trip, duration: 300 });
    act.tween({ targets: hero, y: y - 90, delay: trip, duration: 140, yoyo: true, ease: 'Quad.easeOut' });
    act.tween({ targets: hero, angle: 90, delay: trip, duration: 280 });
    const flat = trip + 300;
    act.at(flat, () => {
      play('bump');
      hero.setPosition(x + 70, foot - scale * 4.5).setAngle(90);
      dust(x + 130, 12);
    });
    act.tween({ targets: hero, x: x + 110, delay: flat, duration: 260, ease: 'Cubic.easeOut' });

    // Up, and a look over each shoulder. Nobody?
    const up = flat + 480;
    pose(up);
    act.at(up, () => {
      play('huff');
      hero.setPosition(x + 60, y).setAngle(0).setFlipX(true);
    });
    act.tween({ targets: hero, y: y - 30, delay: up, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
    act.at(up + 330, () => hero.setFlipX(false));
    act.at(up + 600, () => hero.setFlipX(true));

    // Something's for sale.
    const sale = up + 800;
    const string = act.add(scene.add.rectangle(HOLD.x, HOLD.y - 30, 4, 80, 0xd8cfe6).setOrigin(0.5, 1), BEHIND); // up to the arch: the game's name is above it
    const heart = act.add(scene.add.image(HOLD.x, HOLD.y, 'heart').setScale(6), 2);
    const [tagY, tagSize] = [HOLD.y + 100, 7];
    const price = thing('Tag', HOLD.x, tagY, tagSize, 1.9);
    const goods = [string, heart, price];
    for (const o of goods) o.setAlpha(0).y -= 80;
    act.at(sale - 150, () => play('shimmer'));
    act.tween({ targets: goods, y: '+=80', delay: sale - 150, duration: 420, ease: 'Back.easeOut' });
    act.tween({ targets: goods, alpha: 1, delay: sale - 150, duration: 150 });
    act.tween({ targets: hero, x: spotX, delay: sale, duration: 330, ease: 'Sine.easeInOut' });
    for (let i = 0; i < 4; i++) pose(sale + i * 80, i % 2 ? 'RunB' : 'RunA');
    act.at(sale + 330, () => hero.setFlipX(false));
    pose(sale + 330, 'Look');

    // Six coins, it says. He has three.
    const count = sale + 620;
    pose(count, 'Broke');
    let top = price;
    const purse: ReturnType<typeof coin>[] = [];
    for (let i = 0; i < 3; i++) {
      act.at(count + i * 130, () => {
        play('coin');
        const c = coin(hero.x + 60, y + 30);
        purse.push(c);
        act.tween({ targets: c, x: hero.x - 55 + i * 55, y: y - 125, duration: 160, ease: 'Back.easeOut' });
      });
    }

    // Then the price is wrong.
    const wind = count + 820;
    const flick = wind + 260;
    const cut = flick + 120;
    pose(wind, 'Wind');
    act.at(wind, () => {
      play('gold');
      for (const c of purse) act.tween({ targets: c, x: hero.x - 78, y: y + 30, scale: c === purse[2] ? 3 : 0, duration: 140 });
    });
    pose(flick, 'Flick');
    const cutY = tagY + tagSize; // under the first row of coins
    act.at(flick, () => {
      play('dagger');
      const c = purse[2];
      const spin = act.tween({ targets: c, scaleX: { from: 3, to: -3 }, duration: 50, yoyo: true, repeat: -1 });
      c.setPosition(hero.x + 80, y - 40);
      act.tween({ targets: c, x: HOLD.x, y: cutY, duration: 120 });
      act.tween({ targets: c, x: x + 330, delay: 120, duration: 100 });
      // Off the wall, over the top, and down behind him.
      act.at(220, () => {
        play('clang');
        act.burst(x + 330, cutY, [0xfff3a0, 0xffd166], 8, 80);
        const back = { t: 0 };
        const land = { x: hero.x - 78, y: y + 28 };
        act.tween({ targets: back, t: 1, duration: 620, onUpdate: () => c.setPosition(x + 330 + (land.x - x - 330) * back.t, cutY + (land.y - cutY) * back.t - Math.sin(back.t * Math.PI) * 210) });
        act.at(620, () => {
          spin.remove();
          play('snap');
          c.setScale(3).setPosition(land.x, land.y);
          act.burst(land.x, land.y, [0xfff3a0, 0xffd166, 0xffffff], 10, 90);
        });
      });
    });
    act.at(cut, () => {
      play('snap');
      price.setVisible(false);
      top = thing('Top', HOLD.x, tagY, tagSize, 1.9);
      const low = thing('Low', HOLD.x, tagY, tagSize, 2.1);
      const slash = act.add(scene.add.rectangle(HOLD.x, cutY, 200, 7, 0xffffff), 3);
      act.tween({ targets: slash, scaleY: 0, scaleX: 1.6, duration: 200 });
      act.tween({ targets: low, y: foot - 30, angle: 38, x: HOLD.x + 45, duration: 480, ease: 'Quad.easeIn' });
      act.tween({ targets: low, alpha: 0, delay: 520, duration: 250 });
      act.tween({ targets: [heart, top], angle: { from: -7, to: 7 }, duration: 90, yoyo: true, repeat: 2, onComplete: () => { for (const o of [heart, top]) o.setAngle(0); } });
    });
    pose(flick + 430, 'Catch');

    // Three it is.
    const pay = flick + 1200;
    pose(pay, 'Flick');
    act.at(pay, () => {
      play('gold');
      for (const [i, c] of purse.entries()) {
        c.setScale(3).setPosition(hero.x + 80, y - 40);
        act.tween({ targets: c, x: HOLD.x - 45 + i * 45, y: y - 260, delay: i * 50, duration: 300, ease: 'Quad.easeOut' });
        act.tween({ targets: c, alpha: 0, delay: i * 50 + 200, duration: 130 });
      }
    });
    const drop = pay + 330;
    act.at(drop, () => {
      play('snap');
      act.tween({ targets: [string, top], y: '-=70', alpha: 0, duration: 200, ease: 'Quad.easeIn' });
      act.tween({ targets: heart, y: y + 25, duration: 260, ease: 'Quad.easeIn' });
    });
    act.tween({ targets: hero, x: HOLD.x - 62, delay: drop, duration: 240, ease: 'Sine.easeOut' });
    pose(drop, 'RunA');
    pose(drop + 260, 'Hug');
    act.at(drop + 260, () => {
      play('heal');
      act.burst(HOLD.x, y + 25, [0xff8a9a, 0xe8384f, 0xffffff], 12, 110);
    });
    act.tween({ targets: [hero, heart], y: '-=26', delay: drop + 300, duration: 110, yoyo: true, repeat: 1, ease: 'Quad.easeOut' });
    return drop + 1150;
  },
});
