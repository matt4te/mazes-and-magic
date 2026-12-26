// An ordinary chest, honest. Until something shiny lands on its lid.
import { shake } from '../juice';
import { play } from '../sound';
import { SPRITES } from '../sprites';
import { defineShow } from './stage';

const GOLD = [0xffd166, 0xfff3a0, 0xc48f2e];
const HEX = [0x8a5cc2, 0x5a3fa0, 0x8dff6a];
const TONGUE = 0xe0506a;

// Sitting, with the lid just off.
const LID_UP = {
  3: '.kmPppPmmPppPmk.',
  4: '.kmmmmmmmmmmmmk.',
  5: '.kkkkkkkkkkkkkk.',
  7: '.kkkkkeeeekkkkk.',
  8: '.kmmmmeKKemmmmk.',
  9: '.kmPPPeKKePPPmk.',
  10: '.kmPppeeeeppPmk.',
  11: '.kmPppPmmPppPmk.',
  12: '.kmPppPmmPppPmk.',
  13: '.kmmmmmmmmmmmmk.',
  14: '..kkkkkkkkkkkk..',
  15: '................',
};

// His standing up in the maze (src/moments/latch.ts) uses these too.
export default defineShow({
  poses: {
    Shut: SPRITES.chestShut.rows,
    // Something looks out.
    Peek: { ...LID_UP, 6: '.kDDwwkDDwwkDDk.' },
    PeekL: { ...LID_UP, 6: '.kDDkwwDDkwwDDk.' },
    LookL: { 6: '.kDDkwwDDkwwDDk.' },
    LookUp: { 5: '.kDDwkwDDwkwDDk.', 6: '.kDDwwwDDwwwDDk.' },
    Cross: { 5: '.kDDmmmDDmmmDDk.', 6: '.kDDwkwDDwkwDDk.', 8: '.kWDWWDWWDWWDWk.', 9: '.kmmmmmmmmmmmmk.', 10: '.kmPPPeKKePPPmk.' },
    Grin: { 5: '.kDDDwDDDDwDDDk.', 6: '.kDDwDwDDwDwDDk.', 8: '.kWWWWWWWWWWWWk.', 9: '.kmmmmmmmmmmmmk.', 10: '.kmPPPeKKePPPmk.' },
    Wide: {
      0: '.kkkkkkkkkkkkkk.',
      1: 'kmPppPPmmPPppPmk',
      2: 'kmmmmmmmmmmmmmmk',
      3: '.kWDDDWWWWDDDWk.',
      4: '.kDwkwDDDDwkwDk.',
      5: '.kDwwwDDDDwwwDk.',
      6: '.kDDDDDDDDDDDDk.',
      8: '.kDDrrrrrrrDDDk.',
      9: '.kWDWWDWWDWWDWk.',
      10: '.kmmmmmmmmmmmmk.',
    },
    Chomp: {
      0: '................',
      1: '................',
      2: '..kkkkkkkkkkkk..',
      3: '.kmPPPPmmPPPPmk.',
      4: '.kmPppPmmPppPmk.',
      5: '.kmPppPmmPppPmk.',
      6: '.kmmmmmmmmmmmmk.',
      7: '.kWkWkWkkWkWkWk.',
      8: '.kkWkWkWWkWkWkk.',
      9: '.kmmmmeeeemmmmk.',
      10: '.kmPPPeKKePPPmk.',
    },
  },
  things: {
    coin: {
      palette: { g: '#ffd166', G: '#fff3a0', d: '#c48f2e' },
      rows: ['..gggg..', '.gGGGgg.', 'gGGddggd', 'gGgddggd', 'gGgddggd', 'gGgddggd', '.gggggd.', '..dddd..'],
    },
    edge: {
      palette: { g: '#ffd166', G: '#fff3a0', d: '#c48f2e' },
      rows: ['...gg...', '...Ggd..', '...Ggd..', '...Ggd..', '...Ggd..', '...Ggd..', '...Ggd..', '...dd...'],
    },
    gem: {
      palette: { c: '#7bdff2', C: '#e8fbff', b: '#2f8fc0' },
      rows: ['........', '.cCCccb.', 'cCCcccbb', 'cCccccbb', '.cccccb.', '..cccb..', '...cb...', '........'],
    },
    crown: {
      palette: { g: '#ffd166', G: '#fff3a0', d: '#c48f2e', r: '#ff5a6e' },
      rows: ['........', 'g..gg..g', 'gg.gg.gg', 'gGggggdg', 'gGgrrgdg', 'gGggggdd', 'dddddddd', '........'],
    },
    cloud: {
      palette: { v: '#8f6fd0', V: '#5a3fa0', e: '#8dff6a' },
      rows: ['............', '............', '....vvv.....', '..vvvvvvvv..', '.vvvvvvvvvv.', 'vvvevvvvevvv', 'vvveevveevvv', '.VvvvvvvvvV.', '..VVvvvvVV..', '...V.VV.V...', '............', '............'],
    },
  },
  play({ act, hero, x, y, scale, foot, pose, thing }) {
    const { scene } = act;
    const SMALL = 6;
    const floor = foot - 4 * SMALL;
    const lid = y - 8 * scale;

    // Something thrown, along an arc, turning as it goes.
    const toss = (o: typeof hero, ms: number, len: number, [x0, y0]: number[], [x1, y1]: number[], high: number, turn = 0) =>
      act.at(ms, () => {
        o.setVisible(true);
        const f = { t: 0 };
        act.tween({ targets: f, t: 1, duration: len, onUpdate: () => o.setPosition(x0 + (x1 - x0) * f.t, y0 + (y1 - y0) * f.t - 4 * high * f.t * (1 - f.t)).setAngle(turn * f.t) });
      });
    const spin = (o: typeof hero, from: number, to: number) => {
      for (let ms = from, i = 0; ms < to; ms += 80, i++) act.at(ms, () => o.setTexture(i % 2 ? 'show-latch-coin' : 'show-latch-edge'));
      act.at(to, () => o.setTexture('show-latch-coin'));
    };
    const squash = (ms: number, by = 0.86) => act.tween({ targets: hero, scaleY: scale * by, y: y + 8 * scale * (1 - by), delay: ms, duration: 70, yoyo: true });

    // Just a chest. A coin bounces off it.
    pose(0, 'Shut');
    const one = thing('coin', x, -60, SMALL, 1).setVisible(false);
    toss(one, 60, 330, [x + 10, 330], [x + 10, lid + 34], 0);
    spin(one, 60, 390);
    act.at(390, () => {
      play('clang');
      act.burst(x + 10, lid + 34, GOLD, 6, 70);
    });
    squash(390, 0.92);
    const right = [x + 190, floor];
    toss(one, 390, 420, [x + 10, lid + 34], right, 90);
    spin(one, 390, 810);
    act.at(810, () => play('coin'));

    // Who did that?
    pose(640, 'Peek');
    act.at(640, () => play('scrape'));
    pose(900, 'PeekL');
    pose(1120, 'Peek');

    // Up he gets. More?
    const up = 1330;
    pose(up, 'LookUp');
    act.at(up, () => play('rattle'));
    act.tween({ targets: hero, y: y - 34, delay: up, duration: 100, yoyo: true, ease: 'Quad.easeOut' });

    // More! And he snaps too soon.
    const two = thing('coin', x, -60, SMALL, 1).setVisible(false);
    const drop = up + 420;
    toss(two, drop, 480, [x - 10, 300], [x - 10, lid + 40], 0);
    spin(two, drop, drop + 480);
    pose(drop + 40, 'Wide');
    act.tween({ targets: hero, x: { from: x - 4, to: x + 4 }, delay: drop + 60, duration: 45, yoyo: true, repeat: 1, onComplete: () => hero.setX(x) });
    pose(drop + 300, 'Chomp');
    act.at(drop + 300, () => play('bite'));
    const bonk = drop + 480;
    act.at(bonk, () => play('clang'));
    squash(bonk, 0.84);
    const left = [x - 190, floor];
    toss(two, bonk, 420, [x - 10, lid + 40], left, 110);
    spin(two, bonk, bonk + 420);
    act.at(bonk + 420, () => play('coin'));
    pose(bonk + 200, 'Cross');
    act.at(bonk + 260, () => play('huff'));

    // Two at once, from both sides. Anyone else would have to choose.
    const pair = bonk + 900;
    const gem = thing('gem', -60, 0, 8, 1).setVisible(false);
    const crown = thing('crown', 780, 0, 8, 1).setVisible(false);
    const HIGH = y - 150;
    pose(pair - 200, 'LookL');
    pose(pair + 20);
    pose(pair + 200, 'LookL');
    toss(gem, pair, 620, [-60, y - 40], [x - 105, HIGH], 110, 360);
    toss(crown, pair, 850, [780, y - 40], [x + 105, HIGH], 130, -360);
    act.at(pair, () => play('shimmer'));
    const leap = pair + 430;
    pose(leap, 'Wide');
    act.at(leap, () => {
      play('lunge');
      hero.setFlipX(true);
    });
    act.tween({ targets: hero, x: x - 75, y: HIGH + 30, angle: -14, delay: leap, duration: 190, ease: 'Quad.easeOut' });
    const eat = (ms: number, o: typeof hero, colors: number[]) => {
      pose(ms, 'Chomp');
      act.at(ms, () => {
        play('bite');
        o.setVisible(false);
        act.burst(o.x, o.y, colors, 12, 120);
      });
    };
    eat(leap + 190, gem, [0x7bdff2, 0xe8fbff]);
    // Round in the air, and the other.
    act.at(leap + 260, () => hero.setFlipX(false));
    pose(leap + 280, 'Wide');
    act.tween({ targets: hero, x: x + 75, angle: 14, delay: leap + 250, duration: 170, ease: 'Sine.easeInOut' });
    eat(leap + 420, crown, GOLD);
    act.tween({ targets: hero, x, y, angle: 0, delay: leap + 500, duration: 170, ease: 'Quad.easeIn' });
    const land = leap + 670;
    act.at(land, () => {
      play('smash');
      shake(scene, 140, 0.006);
    });
    squash(land, 0.8);

    // He hasn't forgotten the coins.
    const lick = (ms: number, coin: typeof hero, side: 1 | -1) => {
      act.at(ms, () => {
        hero.setFlipX(side < 0);
        play('gust');
        const from = x + side * 40;
        const mouth = y + 5;
        const tongue = act.add(scene.add.rectangle(from, mouth, 1, 18, TONGUE).setOrigin(0, 0.5), 2);
        tongue.setRotation(Math.atan2(floor - mouth, coin.x - from));
        const far = Math.hypot(floor - mouth, coin.x - from);
        act.tween({ targets: tongue, scaleX: far, duration: 100, ease: 'Quad.easeOut' });
        act.tween({ targets: tongue, scaleX: 1, delay: 150, duration: 110, onComplete: () => tongue.setVisible(false) });
        act.tween({ targets: coin, x: from, y: mouth, delay: 150, duration: 110, onComplete: () => coin.setVisible(false) });
      });
      pose(ms, 'Wide');
      pose(ms + 270, 'Chomp');
      act.at(ms + 270, () => play('gold'));
    };
    lick(land + 330, one, 1);
    lick(land + 760, two, -1);

    // Down it goes, and something comes back up.
    const chew = land + 1130;
    act.at(chew, () => {
      hero.setFlipX(false);
      play('munch');
    });
    for (let i = 0; i < 3; i++) squash(chew + i * 150, 0.9);
    const burp = chew + 640;
    pose(burp, 'Wide');
    act.at(burp, () => {
      play('curse');
      act.burst(x, y - 10, HEX, 14, 130);
      const cloud = thing('cloud', x, y - 10, 2, 1);
      act.tween({ targets: cloud, y: lid - 42, scale: 9, duration: 420, ease: 'Back.easeOut' });
      act.tween({ targets: cloud, x: { from: x - 8, to: x + 8 }, delay: 430, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      act.tween({ targets: cloud, alpha: 0, delay: 1650, duration: 300 });
    });
    // Oh, that. He can live with that.
    pose(burp + 420, 'LookUp');
    pose(burp + 980, 'Grin');
    act.at(burp + 980, () => play('giggle'));
    act.tween({ targets: hero, y: y - 14, delay: burp + 980, duration: 80, yoyo: true, repeat: 2, ease: 'Sine.easeOut' });
    return burp + 1980;
  },
});
