// Juggles three flames in the dark, lights the torches without looking, and takes a bow. He has forgotten the third flame.
import { play } from '../sound';
import { defineShow, FIRE, UNDER } from './stage';

type Spot = [col: number, row: number]; // in his drawing: where the foot of a flame is
type Side = 'L' | 'R';
type Leg = { from: number; to: number; a: Spot; b: Spot; arc: boolean };

const HIGH: Record<Side, Spot> = { L: [1, 7.2], R: [15, 7.2] };
const LOW: Record<Side, Spot> = { L: [1, 10.2], R: [15, 10.2] };
const USUAL: Record<Side, Spot> = { L: [2, 14], R: [14, 14] }; // as in his usual drawing
const HIP: Spot = [14.2, 11]; // behind his back, and out on the other side
const PULL = 700; // how fast things fall, in the drawing's pixels per second per second

export default defineShow({
  base: [
    '......aaoo......',
    '.....aaOOOo.....',
    '....aaFFFFOo....',
    '....aFffffFo....',
    '....FfeffefF....',
    '....FfwwwwfF....',
    '...TtFffffFtt...',
    '..TTtarssrottt..',
    '..aO.aGssgo.OO..',
    '.aaO.aussro.OOo.',
    '.RR..aGttgo..RR.',
    '.ss..aPpppo..ss.',
    '....uaPpppor....',
    '...uraP..porr...',
    '...u..P..p..r...',
    '....kkk..kkk....',
  ],
  extra: { c: '#1d1822', C: '#383040' }, // singed
  poses: {
    Stand: {},
    // The hand that throws is up, the one that catches is down.
    ThrowL: { 7: 's.TTtarssrottt..', 8: 'sRaO.aGssgo.OO..', 9: '.RaO.aussro.OO..', 10: '..a..aGttgo..ORs', 11: '.....aPpppo...ss' },
    ThrowR: { 7: '..TTtarssrottt.s', 8: '..aO.aGssgo.OORs', 9: '..aO.aussro.OOR.', 10: 'sRa..aGttgo..O..', 11: 'ss...aPpppo.....' },
    Back: {
      0: '......aaoo..ss..', 1: '.....aaOOOo.ss..', 2: '....aaFFFFOoRR..', 3: '....aFffffFoOO..', 4: '....FfeffwfFOO..', 5: '....FfwwwwfFOO..',
      6: '...TtFffffFttO..', 7: '..TTtarssrott...', 8: '.aO..aGssgo.....', 9: '..aO.aussro.....', 10: '...aOaGttgo..s..', 11: '.....aPpppoORss.',
    },
    FlickR: {
      4: '....FeffeffF.ss.', 5: '....FfwwwwfF.RR.', 6: '...TtFffffFttOO.', 7: '..TTtarssrotttO.', 8: '..aO.aGssgo.....', 9: '..aO.aussro.....',
      10: 'sRa..aGttgo.....', 11: 'ss...aPpppo.....',
    },
    FlickL: {
      4: '.ss.FffeffeF....', 5: '.RR.FfwwwwfF....', 6: '.aaTtFffffFtt...', 7: '.aTTtarssrottt..', 8: '.....aGssgo.OO..', 9: '.....aussro.OOo.',
      10: '.....aGttgo..RR.', 11: '.....aPpppo..ss.',
    },
    Dip: {
      0: '................', 1: '................', 2: '................', 3: '......aaoo......', 4: '.....aaOOOo.....', 5: '....aaFFFFOo....',
      6: 's...aFffffFo....', 7: 'sRaTFfwffwfFtt..', 8: '.aaTFfwwwwfFttO.', 9: '..a.tFffffFt.OO.', 10: '.....aGttgoRRO..', 11: '.....aPppssR....',
    },
    Bow: [
      '................',
      '................',
      '................',
      'ss..............',
      'sR...aaOTt......',
      '.aOaaaOOOTTt....',
      '..aaOOOOOtaaoo..',
      '...aOOoGtaaOOOo.',
      '...aaorsaaOOOOOo',
      '...uaPp.aFFFFOOo',
      '...uaPpp.FfffFOo',
      '...uraPpp.FfwfF.',
      '...u.aP.pp.FwwF.',
      '...u.aP..pp.FF..',
      '.....aP...p.....',
      '....kkk..kkk....',
    ],
    Sniff: { 4: '....FffeffeF....' },
    LookUp: { 1: '....aaFFFFOo....', 2: '....aFeffeFo....', 3: '....FfeffefF....', 4: '....FfwwwwfF....', 5: '....FfwwwwfF....' },
    PatL: {
      0: '....ssccCC...ss.', 1: '..RRsccCCCo..Rs.', 2: '..aOaaFFFFOo.OO.', 3: '..aOaFeffeFo.OO.', 4: '..aOFfeffefFOO..', 5: '..aOFfwwwwfFOO..',
      6: '..aTtFffffFttO..', 8: '.....aGssgo.....', 9: '.....aussro.....', 10: '.....aGttgo.....', 11: '.....aPpppo.....',
    },
    PatR: {
      0: '.ss...ccCCss....', 1: '.sR..ccCCCosRR..', 2: '.aO.aaFFFFOoOO..', 3: '.aO.aFeffeFoOO..', 4: '..aOFfeffefFOO..', 5: '..aOFfwwwwfFOO..',
      6: '..aTtFffffFttO..', 8: '.....aGssgo.....', 9: '.....aussro.....', 10: '.....aGttgo.....', 11: '.....aPpppo.....',
    },
    Cool: {
      0: '......ccCC......', 1: '.....ccCCOo.....', 4: '....FffeffeF....', 8: '..aOOOOOOOORss..', 9: '..ssRaaaaaaaOo..', 10: '.....aGttgo.....', 11: '.....aPpppo.....',
      13: '...uraPpporr....', 14: '...u...pP...r...', 15: '.....kkkkkk.....',
    },
  },
  held: {
    Flame: ['..........', '..........', '..........', '...F......', '...FF.....', '..FFYF....', '..FYYF....', '..FYYYF...', '..FYYYF...', '...FFF....'],
    Flicker: ['..........', '..........', '..........', '.....F....', '....FF....', '...FYF....', '..FFYYF...', '..FYYYF...', '..FYYYF...', '...FFF....'],
    Low: ['..........', '..........', '..........', '..........', '..........', '..........', '....FY....', '...FYYF...', '...FYYF...', '....FF....'], // as in his usual drawing
    Blaze: ['...F......', '...FF..F..', '.F.FFF.F..', '.FFFYFFF..', '.FFYYYFF..', '.FYYYYYF..', '.FYYYYYF..', '.FYYYYYF..', '..FYYYF...', '...FFF....'],
    Blaze2: ['.....F....', '.F..FF....', '.F.FFF.F..', '.FFFYFFF..', '.FFYYFFF..', '.FYYYYFF..', '.FYYYYYF..', '.FYYYYYF..', '..FYYYF...', '...FFF....'],
  },
  play({ act, hero, x, y, scale, plain, torches, pose, hold, swap }) {
    const sparks = plain ? FIRE : [0x6f86ee, 0xd5deff, 0xfff6cf];
    const glow = plain ? 0xff8a3c : 0x7f9bff;
    const at = (px: number, py: number): Spot => [(px - x) / scale + 8, (py - y) / scale + 8];

    const dim = act.add(act.scene.add.rectangle(360, 640, 720, 1280, 0x07050d).setAlpha(0), UNDER);
    act.at(40, () => play('lampOut'));
    act.tween({ targets: dim, alpha: 0.88, delay: 40, duration: 220 });

    // The flames. Each goes along its legs: in a hand, or through the air.
    const clock = { ms: 0 };
    act.tween({ targets: clock, ms: 20000, duration: 20000 });
    const flames = [0, 1, 2].map((i) => {
      const held = hold('Flame', [4.5, 10], {}, 1);
      held.drop();
      held.image.setVisible(false);
      return { held, light: act.light(0, 0, 110, glow, 0, UNDER), legs: [] as Leg[], born: -1000, gone: Infinity, big: false, worn: false, trail: 0, beat: i * 40 };
    });
    type Flame = (typeof flames)[number];
    const [a, b, c] = flames;
    const fly = (f: Flame, from: number, to: number, p: Spot, q: Spot, arc = true) => f.legs.push({ from, to, a: p, b: q, arc });
    const draw = (f: Flame) => {
      const { ms } = clock;
      const { image } = f.held;
      const on = ms >= f.born && ms < f.gone;
      image.setVisible(on);
      f.light.setVisible(on);
      if (!on) return;
      const odd = Math.floor((ms + f.beat) / 90) % 2;
      swap(f.held, f.big ? (odd ? 'Blaze' : 'Blaze2') : odd ? 'Flame' : 'Flicker');
      const leg = f.legs.filter((l) => l.from <= ms).pop();
      if (!f.worn && leg) {
        const p = Math.min(1, (ms - leg.from) / (leg.to - leg.from));
        const s = (leg.to - leg.from) / 1000;
        const lift = leg.arc ? (PULL / 2) * s * s * p * (1 - p) : 0;
        const [col, row] = [leg.a[0] + (leg.b[0] - leg.a[0]) * p, leg.a[1] + (leg.b[1] - leg.a[1]) * p - lift];
        image.setPosition(x + (col - 8) * scale, y + (row - 8) * scale).setScale(scale * Math.min(1, 0.3 + (ms - f.born) / 90));
        if (leg.arc && p < 1 && ms > f.trail) {
          f.trail = ms + 35;
          const spark = act.add(act.scene.add.rectangle(image.x, image.y - 25, 14, 14, sparks[odd]).setAlpha(0.8), 0.5);
          act.tween({ targets: spark, alpha: 0, scale: 0.3, duration: 240 });
        }
      }
      f.light.setPosition(image.x, image.y - 30).setAlpha(0.45 + odd * 0.1);
    };
    act.each(() => flames.forEach(draw));

    // Left, right, left, right: each flame is thrown again three throws later, and the longer it's away the higher it goes.
    const beats = [260, 400, 545, 700, 875, 1075, 1300, 1535, 1770, 2005, 2240];
    const CATCH = 110; // how long before its throw a flame is caught
    const RAISE = 45;
    const BACK = 6;
    pose(0, 'Stand');
    fly(a, 0, beats[0], USUAL.L, HIGH.L, false);
    fly(b, 0, beats[0], USUAL.R, LOW.R, false);
    c.born = beats[0] + 90;
    fly(c, c.born, c.born + 1, LOW.L, LOW.L, false);
    beats.forEach((ms, k) => {
      const side: Side = k % 2 ? 'R' : 'L';
      const flame = flames[k % 3];
      const spot = (n: number, raised: boolean): Spot => (n === BACK ? HIP : (raised ? HIGH : LOW)[n % 2 ? 'R' : 'L']);
      if (k > 0 && k < 9) fly(flame, ms - RAISE, ms, spot(k, false), spot(k, true), false);
      if (k < 8) {
        fly(flame, ms, beats[k + 3] - CATCH, spot(k, true), spot(k + 3, false));
        act.at(ms, () => play(k === BACK ? 'fireball' : 'candle'));
      }
      if (k === BACK) pose(ms - CATCH - 40, 'Back');
      else if (k < 9) pose(k === BACK + 1 ? ms - CATCH - 60 : ms - RAISE, k === BACK + 1 ? 'ThrowL' : `Throw${side}`);
      if (k === BACK + 1) pose(ms - RAISE, 'ThrowR');
    });

    // The third one goes so high that it stays up there, on top of the arch.
    const ledge = at(360, 466);
    const up = beats[8];
    fly(c, up, up + 420, HIGH.L, ledge);

    // The other two, over his shoulders, without looking.
    const lit = [beats[9], beats[10]].map((ms, i) => {
      const flame = [a, b][i];
      const t = (i ? torches[0] : torches[1]) ?? torches[0];
      const shoulder: Spot = [i ? 2 : 14, 4];
      fly(flame, ms - 60, ms, LOW[i ? 'L' : 'R'], shoulder, false);
      pose(ms - 60, i ? 'FlickL' : 'FlickR');
      const there = ms + 330;
      fly(flame, ms, there, shoulder, at(t.x, t.y));
      flame.gone = there;
      act.at(ms, () => play('fireball'));
      act.at(there, () => {
        play('torch');
        act.burst(t.x, t.y - 20, sparks, 16, 130);
        const flash = act.light(t.x, t.y - 24, 260, glow, 1, UNDER);
        act.tween({ targets: flash, alpha: 0, duration: 600 });
      });
      act.tween({ targets: dim, alpha: i ? 0 : 0.5, delay: there, duration: 220 });
      return there;
    })[1];

    // The bow. The hood goes down, and the flame comes after it.
    const bow = lit + 60;
    pose(bow, 'Dip');
    pose(bow + 90, 'Bow');
    const fall = bow + 260;
    for (let i = 0; i < 4; i++) fly(c, fall - 200 + i * 50, fall - 150 + i * 50, [ledge[0] + (i % 2 ? 0.7 : i ? -0.7 : 0), ledge[1]], [ledge[0] + (i % 2 ? -0.7 : 0.7), ledge[1]], false);
    const HOOD = { col: 11.5, row: 7 };
    const land = fall + 300;
    fly(c, fall, land, ledge, [HOOD.col, HOOD.row]);
    const wear = (ms: number, row: number) => act.at(ms, () => Object.assign(c.held.hand, { col: 8, row }));
    act.at(land, () => {
      c.worn = true;
      c.held.grab({ ...HOOD, turn: 0 });
      play('ember');
      act.burst(x + 35, y - 20, sparks, 6, 60);
    });
    act.tween({ targets: hero, scaleY: scale * 0.94, y: y + scale * 0.48, delay: land, duration: 60, yoyo: true });

    // Up again. Something smells.
    const rise = land + 260;
    pose(rise, 'Dip');
    wear(rise, 4.2);
    pose(rise + 90, 'Stand');
    wear(rise + 90, 1.2);
    const sniff = rise + 230;
    pose(sniff, 'Sniff');
    act.at(sniff, () => play('sniff'));
    act.tween({ targets: hero, scaleY: scale * 1.04, y: y - scale * 0.32, delay: sniff, duration: 65, yoyo: true, repeat: 1 });
    const look = sniff + 380;
    pose(look, 'LookUp');
    act.at(look + 200, () => {
      c.big = true;
      play('burn');
    });

    // Both hands, quick.
    const pat = look + 520;
    act.at(pat, () => {
      play('shriek');
      c.held.image.setDepth(hero.depth - 0.1); // his hands go over it
    });
    for (let i = 0; i < 7; i++) {
      const ms = pat + i * 80;
      pose(ms, i % 2 ? 'PatR' : 'PatL');
      act.tween({ targets: hero, x: x + (i % 2 ? 9 : -9), y: y - (i % 2 ? 0 : 12), delay: ms, duration: 60 });
      act.at(ms, () => {
        if (i % 2) play('step', i);
        if (i === 3) c.big = false;
      });
    }
    const out = pat + 480;
    c.gone = out;
    act.at(out, () => play('snuff'));

    // He meant to do that.
    const cool = pat + 600;
    act.tween({ targets: hero, x: x - 8, y, angle: -8, delay: cool, duration: 120, ease: 'Back.easeOut' });
    pose(cool, 'Cool');
    act.at(cool, () => play('huff'));
    const light = cool + 720;
    for (let ms = out; ms < light - 200; ms += 110) {
      act.at(ms, () => {
        const puff = act.add(act.scene.add.rectangle(hero.x - 8 + Math.random() * 12, y - 84, 16, 16, 0x57506a).setAlpha(0.9), 1);
        act.tween({ targets: puff, y: y - 200, x: puff.x + (Math.random() - 0.3) * 50, scale: 2, alpha: 0, angle: 90, duration: 600 });
      });
    }
    act.tween({ targets: hero, x, angle: 0, delay: light - 70, duration: 70 });
    pose(light, 'Stand');
    for (const [i, side] of (['L', 'R'] as const).entries()) {
      act.at(light + 60, () => {
        const f = hold('Flame', [4.5, 10], { col: USUAL[side][0], row: USUAL[side][1] }, 1);
        if (!i) play('candle');
        act.at(90, () => swap(f, 'Flicker'));
        act.at(180, () => {
          swap(f, 'Low');
          f.hand.col = i ? 13.5 : 1.5;
        });
      });
    }
    return light + 320;
  },
});
