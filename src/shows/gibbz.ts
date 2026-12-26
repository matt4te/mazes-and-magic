// Everything grows, floats and changes colour round him as he goes by, and he doesn't even try. He falls asleep in the middle of it.
import { play } from '../sound';
import type { SpriteDef } from '../sprites';
import { BEHIND, defineShow, UNDER } from './stage';

// Things that grow.
const LEAF = { g: '#4fae4a', G: '#2c7a3c' };
const plant = (rows: string[], palette: Record<string, string>): SpriteDef => ({ rows, palette: { ...LEAF, ...palette } });
const low = (rows: string[]) => [...Array<string>(16 - rows.length).fill('................'), ...rows];
const DAISY = [
  '....ppp....',
  '.pp.ppp.PP.',
  '.ppppyppPP.',
  '..ppyyyPP..',
  '.pppyyyPPP.',
  '.pp.PPP.PP.',
  '....PPP....',
  '.....g.....',
  '.gg..g..gg.',
  '..gg.G.gg..',
  '....gGG....',
];
const TULIP = [
  '...........',
  '...p.p.P...',
  '...pppPP...',
  '...pppPP...',
  '...pppPP...',
  '....pPP....',
  '.....g.....',
  '.g...g...G.',
  '.gg..g..GG.',
  '..gg.g.GG..',
  '...ggGGG...',
];
const BELLS = [
  '....ggg....',
  '...g...g...',
  '..pp...gg..',
  '.pppP..ppP.',
  '.pppP.pppP.',
  '.p.pP.p.pP.',
  '.....g.....',
  '..gg.g.....',
  '...ggg.gg..',
  '.....Ggg...',
  '.....GG....',
];
const BLOSSOM = [
  '..pp.pp..',
  '.ppppppp.',
  '.pppPppp.',
  '..pyyyp..',
  'ppPyyyPpp',
  'pppyyyppp',
  'pppPpPppp',
  '.pp.p.pp.',
  '.........',
];
const PEBBLE = [
  '........',
  '..sss...',
  '.swwssS.',
  'sswssSSS',
  'ssssSSSS',
  '.SSSSSS.',
  '........',
  '........',
];
const PETAL = [
  '.pp..',
  'pppP.',
  '.ppPP',
  '..PP.',
  '.....',
];

export default defineShow({
  extra: { i: '#ffe07a' },
  poses: {
    // Hiding, and three more sides of it for the spin.
    Shell: [
      '................',
      '.....aa.........',
      '...aaah.........',
      '......ahh.......',
      '.....ahhh.......',
      '.....aHhhh......',
      '....BBbbbb......',
      '...aaaahhhh.....',
      '...BtCCcsy......',
      '..BtCttscssy....',
      '..yCtCCscssy....',
      '.ytCtttCscssy...',
      '.yttCCCsscssy...',
      '.ytttssccsiisy..',
      '.SKSKSkSkSkSkS..',
      '..PPPPPpppppp...',
    ],
    Front: [
      '................',
      '......aa........',
      '......aah.......',
      '.....aahh.......',
      '.....ahhh.......',
      '....aahHhh......',
      '....BBbbbb......',
      '...aaaahhhh.....',
      '....Btscsy......',
      '..BttscscsSy....',
      '..ytscssscsy....',
      '.ytscsssscssy...',
      '.ytseeeeeessy...',
      '.ytseiieiiessy..',
      '.SKSeeeeeeeSkS..',
      '..PPPPPpppppp...',
    ],
    Back: [
      '................',
      '......aa........',
      '......aaa.......',
      '......ahh.......',
      '.....ahhh.......',
      '....aahhhh......',
      '....BBbbbb......',
      '...aaaahhhh.....',
      '....BtCCsy......',
      '..BttCttCssy....',
      '..ytCtCCtCsy....',
      '.yttCtCtCcssy...',
      '.yttCttCCcssy...',
      '.ytttCCCccsssy..',
      '.SKSKSkSkSkSkS..',
      '..PPPPPpppppp...',
    ],
    Peek: [
      '................',
      '.....aa.........',
      '...aaah.........',
      '......ahh.......',
      '.....ahhh.......',
      '.....aHhhh......',
      '....BBbbbb......',
      '...aaaahhhh.....',
      '...BtCCcsy......',
      '..BtCttscssy....',
      '..yCtCCscssy....',
      '.ytCtttCseeey...',
      '.yttCCCseGGGey..',
      '.ytttssceweGey..',
      '.SKSKSkSeeeeeS..',
      '..PPPPPpppppp...',
    ],
    PeekOut: [
      '................',
      '.....aa.........',
      '...aaah.........',
      '......ahh.......',
      '.....ahhh.......',
      '.....aHhhh......',
      '....BBbbbb......',
      '...aaaahhhh.....',
      '...BtCCcsy......',
      '..BtCttscssy....',
      '..yCtCCscseey...',
      '.ytCtttCseGGey..',
      '.yttCCCseQweGGy.',
      '.ytttssceQeeGGG.',
      '.SKSKSkSeevvvv..',
      '..PPPPPpppppp...',
    ],
    HeadHalf: [
      '................',
      '................',
      '................',
      '........aa......',
      '......aaah......',
      '.........ahh....',
      '...Byyyy.ahhh...',
      '..BtCCcsaaHhhh..',
      '.BtCttscBBbbbb..',
      '.yCtCCsaaaahhhh.',
      'ytCtttCssrQweGG.',
      'yttCCCsscrQeeGG.',
      'ytttssccsrvvvvv.',
      'SKSKSkSkSrrvvVv.',
      '.PPPPppprrRvvV..',
      '..PPPppppp.vv...',
    ],
    HeadOut: [
      '................',
      '................',
      '................',
      '................',
      '.........aa.....',
      '.......aaah.....',
      '..........ahh...',
      '...Byyyy..ahhh..',
      '..BtCCcsyaaHhhh.',
      '.BtCttscyBBbbbb.',
      '.yCtCCscaaaahhhh',
      'ytCtttCscsrQweGG',
      'yttCCCsscsrQeeGG',
      'ytttssccssrvvvvv',
      'SKSKSkSkSrRrvvVv',
      '.PPPPppprrRvvVv.',
    ],
    LegBack: [
      '................',
      '................',
      '.........aa.....',
      '.......aaah.....',
      '..........ahh...',
      '...Byyyy..ahhh..',
      '..BtCCcsyaaHhhh.',
      '.BtCttscyBBbbbb.',
      '.yCtCCscaaaahhhh',
      'ytCtttCscsrQweGG',
      'yttCCCsscsrQeeGG',
      'ytttssccssrvvvvv',
      'SKSKSkSkSrRrvvVv',
      '.PPPPppprrRvvVv.',
      '.QLGG...prrvvV..',
      '.DDD.....r..v...',
    ],
    StepFront: {
      13: '.QLGG..QLLGrvV..',
      14: '.QLG.....QDDDV..',
      15: '.DDD............',
    },
    StepBack: {
      13: '..QLGG.QLrrvvV..',
      14: '...DDD..QrRvvV..',
      15: '........DDD.v...',
    },
    Half: {
      8: 'ytCtttCscsrQGGGG',
      9: 'yttCCCsscsrQweGG',
    },
    Shut: {
      8: 'ytCtttCscsrQGGGG',
      9: 'yttCCCsscsrQDDGG',
    },
    Yawn: [
      '.........aa.....',
      '.......aaah.....',
      '..........ahh...',
      '..........ahhh..',
      '...Byyyy.aaHhhh.',
      '..BtCCcsyBBbbbb.',
      '.BtCttscaaaahhhh',
      '.yCtCCscssrQDDGG',
      'ytCtttCscsrQGGGG',
      'yttCCCsscsrGeeee',
      'ytttssccssrGrRRr',
      'SKSKSkSkSrRverRe',
      '.PPPPppprrRvvvvV',
      '.QLGG..QLrrvvvV.',
      '.QLG....QrRvvV..',
      '.DDD....DDD.v...',
    ],
    // Asleep, the hat over his eyes: standing, then paddling.
    Nod: [
      '................',
      '................',
      '................',
      '.........aa.....',
      '...Byyyyaah.....',
      '..BtCCcsy.ahh...',
      '.BtCttscy.ahhh..',
      '.yCtCCscsaaHhhh.',
      'ytCtttCscBBbbbb.',
      'yttCCCssaaaahhhh',
      'ytttssccssrQGGGG',
      'SKSKSkSkSrRvvvvv',
      '.PPPPppprrRvvVv.',
      '.QLGG..QLrrvvV..',
      '.QLG....QrRvvV..',
      '.DDD....DDD.v...',
    ],
    PaddleA: [
      '................',
      '................',
      '................',
      '.........aa.....',
      '...Byyyyaah.....',
      '..BtCCcsy.ahh...',
      '.BtCttscy.ahhh..',
      '.yCtCCscsaaHhhh.',
      'ytCtttCscBBbbbb.',
      'yttCCCssaaaahhhh',
      'ytttssccssrQGGGG',
      'SKSKSkSkSrRvvvvv',
      '.PPPPppprrRvvVv.',
      'QLGG...rQLGGvV..',
      'QLG......QLGGDD.',
      'DD.........DDD..',
    ],
    PaddleB: [
      '................',
      '................',
      '................',
      '.........aa.....',
      '...Byyyyaah.....',
      '..BtCCcsy.ahh...',
      '.BtCttscy.ahhh..',
      '.yCtCCscsaaHhhh.',
      'ytCtttCscBBbbbb.',
      'yttCCCssaaaahhhh',
      'ytttssccssrQGGGG',
      'SKSKSkSkSrRvvvvv',
      '.PPPPppprrRvvVv.',
      '..QLGG.QLrrvvV..',
      '...QLDQLGrRvv...',
      '....DDDDD..v....',
    ],
    // Awake in mid-air, looking down.
    Wake: {
      8: 'ytCtttCscsrQwwGG',
      9: 'yttCCCsscsrQweGG',
      13: 'QLGG...QLrrvvV..',
      14: 'QLG....QLrRvvV..',
      15: 'DD.....DDD..v...',
    },
    TapUp: {
      8: 'ytCtttCscsrQGGGG',
      9: 'yttCCCsscsrQweGG',
      13: '.QLGG..QLLGGvV..',
      14: '.QLG.....QLDDD..',
      15: '.DDD.........D..',
    },
    Tap: {
      8: 'ytCtttCscsrQGGGG',
      9: 'yttCCCsscsrQweGG',
      12: '.PPPPppprQLvvVv.',
      13: '.QLGG..rrQLGvV..',
      14: '.QLG....rQLGvV..',
      15: '.DDD.....DDDDv..',
    },
    LookUp: {
      8: 'ytCtttCscsrQeeGG',
      9: 'yttCCCsscsrQwwGG',
    },
  },
  things: {
    toadstool: plant([
      '............',
      '....rrrr....',
      '..rrwwrrrr..',
      '.rrrwwrrrwR.',
      '.rwrrrrrrrR.',
      'rrrrrrwwrrRR',
      'RRrrrrwwrRRR',
      '..kkssSSKK..',
      '....ssSS....',
      '....ssSS....',
      '...sssSSS...',
      '..gGssSSgG..',
    ], { r: '#e8402f', R: '#a82330', w: '#fff6e4', s: '#fbe7c8', S: '#cfa98a', k: '#e0b894', K: '#a87f6c' }),
    bluecap: plant([
      '.....bb.....',
      '....bbbB....',
      '...bbcbbB...',
      '...bcbbbB...',
      '..bbbbbcBB..',
      '..bcbbbbBB..',
      '..B.BsSB.B..',
      '.....sS.....',
      '.....sS.....',
      '....ssS.....',
      '....sS......',
      '...gsSGg....',
    ], { b: '#4f8ff0', B: '#2f55b8', c: '#c8f4ff', s: '#e4ecff', S: '#9fb0dc' }),
    cluster: plant([
      '............',
      '............',
      '....oooo....',
      '..oolloooO..',
      '.oolooooooO.',
      '.OOOOOOOOOO.',
      '....ssS.....',
      '.oo.ssS.....',
      'olooSsS.ooo.',
      'OOOOssSolooO',
      '.sS.ssS.sS..',
      '.sSgssSgsSg.',
    ], { o: '#d987e8', O: '#8d45ac', l: '#ffd6ff', s: '#fdeedd', S: '#c7a7b8' }),
    daisy: plant(DAISY, { p: '#ffffff', P: '#c9c6ee', y: '#ffb52e' }),
    pinkDaisy: plant(DAISY, { p: '#ff8fc0', P: '#d8508f', y: '#fff0a8' }),
    tulip: plant(TULIP, { p: '#ff5a5f', P: '#b92a4c' }),
    violetTulip: plant(TULIP, { p: '#a46cf5', P: '#6a3bc4' }),
    bells: plant(BELLS, { p: '#62b4ff', P: '#2f6fd6' }),
    pink: plant(BLOSSOM, { p: '#ff8fc0', P: '#d8508f', y: '#fff0a8' }),
    white: plant(BLOSSOM, { p: '#ffffff', P: '#bdb8ea', y: '#ffb52e' }),
    blue: plant(BLOSSOM, { p: '#74bcff', P: '#2f6fd6', y: '#fff0a8' }),
    moss: plant(low([
      '...l...gl....l..',
      '.lgGg.lgggg.lGg.',
      'gGgGGgGgGGGgGGGg',
    ]), { l: '#a5e05c' }),
    mossy: plant(low([
      '..w...l..y...l..',
      '.lgg.ggGl.g.lgg.',
      'gGGgGGgGGgGGgGGG',
    ]), { l: '#a5e05c', w: '#ffffff', y: '#ffd166' }),
    fern: plant([
      '...l........',
      '..lg....l...',
      '.g.gl..lg...',
      'l.gg..lg.g..',
      '.gg.g.g.gg.l',
      '..gGg.ggg.lg',
      'g..gG.Gg.gg.',
      '.gg.GgG.gGg.',
      '..gGgGGgG..g',
      '....GgGG.gg.',
      '..ggGGGGg...',
      '....GGG.....',
    ], { l: '#a5e05c' }),
    vine: plant([
      '....G....',
      '....G.gl.',
      '....Gggll',
      '...GGgggl',
      '...G.ggg.',
      '...G.....',
      '...GG....',
      '....G....',
      '....G....',
    ], { l: '#a5e05c' }),
    pebble: { rows: PEBBLE, palette: { s: '#a9a4bd', S: '#6b6685', w: '#e6e2f4' } },
    slate: { rows: PEBBLE, palette: { s: '#6f8fae', S: '#44597c', w: '#c0dcee' } },
    russet: { rows: PEBBLE, palette: { s: '#c98d6c', S: '#87524a', w: '#f2c9a6' } },
    pinkPetal: { rows: PETAL, palette: { p: '#ff8fc0', P: '#d8508f' } },
    whitePetal: { rows: PETAL, palette: { p: '#ffffff', P: '#c9c6ee' } },
    violetPetal: { rows: PETAL, palette: { p: '#a46cf5', P: '#6a3bc4' } },
    z: { finish: 'outline', rows: ['zzzzz', '...z.', '..z..', '.z...', 'zzzzz'], palette: { z: '#ffffff' } },
  },
  play({ act, hero, x, y, scale, foot, torches, pose, thing }) {
    const { scene } = act;
    type Name = Parameters<typeof thing>[0];
    type Plant = ReturnType<typeof thing>;
    const start = x - 75; // where the shell stops
    const [peek, walk, STEP] = [780, 2040, 480];
    const nod = walk + STEP * 3 + 1000;
    const wake = nod + 1400;
    const tap = wake + 640;
    const bloom = tap + 980; // the one on his hat
    const fade = bloom + 560;
    const end = fade + 400;

    const garden: Plant[] = [];
    /** Up out of the floor, and never quite still after that. */
    const grow = (ms: number, name: Name, px: number, size: number, above = BEHIND, py = foot + 4) => {
      const p = thing(name, px, py, 0, above);
      p.setOrigin(0.5, (p.height - 1) / p.height);
      garden.push(p);
      act.tween({ targets: p, scaleX: size, delay: ms, duration: 420, ease: 'Back.easeOut' });
      act.tween({ targets: p, scaleY: size, delay: ms, duration: 330, ease: 'Back.easeOut', easeParams: [2.6] });
      act.tween({ targets: p, angle: { from: -4, to: 4 }, delay: ms + 400, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    };
    /** A soft green light where he touches the world. */
    const glow = (ms: number, px: number, py: number, radius: number, color = 0x59ff8a) => {
      const l = act.light(px, py, radius, color, 0, BEHIND);
      act.tween({ targets: l, alpha: 0.75, delay: ms, duration: 130, yoyo: true, hold: 90 });
    };

    // A shell comes spinning in, slower and slower.
    hero.setX(750);
    act.tween({ targets: hero, x: start, duration: 640, ease: 'Quad.easeOut' });
    act.at(0, () => play('scrape'));
    const sides = ['Shell', 'Front', 'Shell', 'Back'] as const;
    let ms = 0;
    for (let i = 0; i <= 12; i++) {
      pose(ms, sides[i % 4]);
      act.at(ms, () => hero.setFlipX(i % 4 === 2));
      ms += 38 + i * 2.6;
    }
    act.tween({ targets: hero, angle: { from: -6, to: 0 }, delay: 640, duration: 170, ease: 'Back.easeOut' });
    act.at(640, () => play('tuck'));
    // Moss, from under him outwards.
    ([[0, 'moss'], [-62, 'mossy'], [66, 'moss'], [-118, 'moss'], [128, 'mossy'], [188, 'moss']] as const).forEach(([dx, name], i) => grow(620 + i * 90, name, start + dx, 5.4, i % 2 ? 0.1 : UNDER));
    glow(620, start, foot - 20, 170);

    // An eye. The head. One leg, and then the others.
    pose(peek, 'Peek');
    pose(peek + 330, 'PeekOut');
    act.at(peek, () => play('blink'));
    grow(peek + 380, 'fern', start - 98, 5);
    pose(peek + 620, 'HeadHalf');
    pose(peek + 760, 'HeadOut');
    act.at(peek + 620, () => play('huff'));
    pose(peek + 1000, 'LegBack');
    act.tween({ targets: hero, angle: 9, delay: peek + 1000, duration: 90 });
    act.at(peek + 1000, () => play('plod'));
    pose(peek + 1190);
    act.tween({ targets: hero, angle: 0, delay: peek + 1190, duration: 90 });
    act.at(peek + 1190, () => play('plod'));

    // Three steps, and each does more than the last.
    for (let i = 0; i < 3; i++) {
      const at = walk + i * STEP;
      const down = at + 260;
      const to = start + 25 * (i + 1);
      pose(at, 'StepFront');
      act.tween({ targets: hero, x: to - 10, y: y - 7, angle: -3, delay: at, duration: 240, ease: 'Sine.easeInOut' });
      pose(down, 'StepBack');
      act.tween({ targets: hero, x: to, y, angle: 0, delay: down, duration: 150, ease: 'Sine.easeInOut' });
      pose(down + 160);
      act.at(down, () => play('plod'));
      glow(down, to + 30, foot - 10, 130 + i * 60);
    }
    const [one, two, three] = [0, 1, 2].map((i) => walk + i * STEP + 260);
    grow(one, 'toadstool', x + 146, 7.5);
    act.at(one, () => play('tap'));
    const ring: [Name, number, number, number][] = [
      ['tulip', 98, 5, 0.2], ['daisy', -28, 3, 0.2], ['pinkDaisy', -104, 6, BEHIND], ['daisy', 168, 5.8, 0.2], ['violetTulip', -140, 6, BEHIND], ['bells', 206, 6, BEHIND], ['pinkDaisy', -178, 4.6, 0.2],
    ];
    ring.forEach(([name, dx, size, above], i) => grow(two + i * 55, name, x + dx, size, above));
    act.at(two, () => play('orb'));
    grow(three + 60, 'bluecap', x - 206, 7.4, UNDER);
    grow(three + 200, 'cluster', x + 232, 6.2, UNDER);

    // Vines, up both sides and over the top.
    act.at(three, () => play('levelUp'));
    const [wide, bend, gap] = [149, foot - 238, 25];
    const links = 19;
    for (const side of [-1, 1]) {
      for (let i = 0; i < links; i++) {
        const far = i * gap + 8;
        const turn = Math.max(0, (far - 238) / wide); // round the arch, in radians
        const out = wide + Math.sin(i * 1.1) * 5;
        const px = x + side * Math.cos(turn) * out;
        const py = far < 238 ? foot - far : bend - Math.sin(turn) * out;
        const born = three + i * 42;
        const v = thing('vine', px, py, 0, BEHIND);
        v.setFlipX(i % 2 === 0).setAngle(-side * (turn * 180) / Math.PI);
        garden.push(v);
        act.tween({ targets: v, scale: 4.6, delay: born, duration: 300, ease: 'Back.easeOut' });
        if (i % 4 !== 2) continue;
        // Buds, which open when he taps.
        const b = thing((['pink', 'white', 'blue'] as const)[((i - 2) / 4 + (side > 0 ? 1 : 0)) % 3], px, py, 0, BEHIND + 0.1);
        garden.push(b);
        act.tween({ targets: b, scale: 2, delay: born + 150, duration: 250 });
        act.tween({ targets: b, scale: 5, angle: side * 72, delay: tap + 120 + i * 28, duration: 450, ease: 'Back.easeOut' });
      }
    }
    // The torches turn green, then sea blue in his sleep, and go back when he says so.
    for (const t of torches) {
      const flame = (key: string, color: number, from: number, till: number) => {
        const f = act.add(scene.add.image(t.x, t.y, key).setScale(6).setAlpha(0), 0);
        const l = act.light(t.x, t.y - 24, 190, color, 0);
        act.tween({ targets: f, alpha: 1, delay: from, duration: 220 });
        act.tween({ targets: l, alpha: 0.6, delay: from, duration: 220 });
        act.tween({ targets: [f, l], alpha: 0, delay: till, duration: 350 });
      };
      flame('torch-lurker', 0x6fff5c, three + 100, nod + 650);
      flame('torch-wraith', 0x4fffe0, nod + 400, tap + 300);
    }

    // Pebbles and petals: `up` is how much of the way they are from the floor to their place in the air.
    const clock = { t: 0 };
    act.tween({ targets: clock, t: end / 1000, duration: end });
    type Floater = { image: Plant; floor: [number, number]; air: [number, number]; up: number; phase: number; roll: number };
    const floaters: Floater[] = [];
    const float = (name: Name, size: number, from: [number, number], air: [number, number], ms: number, settle: [number, number], roll: number, above = 0.4) => {
      const image = thing(name, from[0], from[1], 0, above);
      const f: Floater = { image, floor: from, air, up: 0, phase: floaters.length * 1.7, roll };
      floaters.push(f);
      garden.push(image);
      act.tween({ targets: image, scale: size, delay: ms - 150, duration: 200 });
      act.tween({ targets: f, up: 1, delay: ms, duration: 1300, ease: 'Sine.easeInOut' });
      act.at(tap, () => (f.floor = settle));
      act.tween({ targets: f, up: 0, delay: tap + 100, duration: 850, ease: 'Sine.easeInOut' });
    };
    act.each(() => {
      for (const { image, floor, air, up, phase, roll } of floaters) {
        const a = clock.t * 1.5 + phase;
        image.setPosition(floor[0] + (air[0] + Math.sin(a) * 16 - floor[0]) * up, floor[1] + (air[1] + Math.cos(a * 1.3) * 12 - floor[1]) * up);
        image.setAngle(Math.sin(a) * roll * up);
      }
    });
    // The pebbles come down as a neat little pile.
    const pile = x + 122;
    float('slate', 7, [x + 110, foot - 6], [x + 112, foot - 150], three + 150, [pile, foot - 2], 25);
    float('pebble', 5.6, [x - 100, foot - 6], [x - 104, foot - 215], three + 260, [pile - 2, foot - 30], -30, BEHIND);
    float('russet', 4.2, [x + 140, foot - 6], [x + 88, foot - 300], three + 370, [pile + 1, foot - 52], 40);
    float('pebble', 4, [x - 120, foot - 6], [x - 78, foot - 90], three + 440, [x - 82, foot - 5], 30);
    const petals = ['pinkPetal', 'whitePetal', 'violetPetal'] as const;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const px = x + Math.cos(a) * 118;
      float(petals[i % 3], 4.4, [px, foot - 45], [px, foot - 195 + Math.sin(a) * 120], nod - 250 + i * 60, [x - 140 + i * 35, foot - 3], 140, BEHIND);
    }

    // A long slow blink. A yawn. The hat comes down, and up he goes.
    const blink = walk + STEP * 3 + 40;
    pose(blink, 'Half');
    pose(blink + 130, 'Shut');
    pose(blink + 420, 'Half');
    pose(blink + 550, 'Yawn');
    act.at(blink + 520, () => play('yawn'));
    act.tween({ targets: hero, scaleY: scale * 1.05, y: y - scale * 0.4, angle: -4, delay: blink + 550, duration: 210, yoyo: true, hold: 30, ease: 'Sine.easeInOut' });
    pose(nod, 'Nod');
    act.at(nod, () => play('slumber'));
    const high = y - 175;
    act.tween({ targets: hero, y: high, delay: nod + 180, duration: 1200, ease: 'Sine.easeInOut' });
    act.tween({ targets: hero, angle: { from: 0, to: 9 }, delay: nod + 180, duration: 600, yoyo: true, ease: 'Sine.easeInOut' });
    (['PaddleA', 'Nod', 'PaddleB', 'Nod', 'PaddleA', 'Nod'] as const).forEach((p, i) => pose(nod + 260 + i * 195, p));
    for (let i = 0; i < 3; i++) {
      const from = nod + 250 + i * 380;
      act.at(from, () => {
        const z = thing('z', hero.x + 62, hero.y - 55, 0, 1);
        act.tween({ targets: z, scale: 5 + i, x: z.x + 34, y: z.y - 85, duration: 560, ease: 'Sine.easeOut' });
        act.tween({ targets: z, alpha: 0, delay: 440, duration: 180 });
      });
    }

    // Oh. He's up here. He taps once on nothing at all, and everything does as it's told.
    pose(wake, 'Wake');
    act.at(wake, () => play('alert'));
    act.tween({ targets: hero, y: high - 10, delay: wake, duration: 90, yoyo: true });
    pose(wake + 390, 'Half');
    pose(tap - 170, 'TapUp');
    pose(tap, 'Tap');
    const [toeX, toeY] = [x + 30, high + 80];
    act.at(tap, () => {
      play('bell');
      act.burst(toeX, toeY, [0x59ff8a, 0xd8ffb0, 0x2fa85c], 10, 110);
      // Each ring is dark outside and light inside, to show on the bright archway.
      for (const [width, color, wait] of [[20, 0x0f5c3a, 0], [10, 0x7dffa0, 0], [9, 0x1f8f55, 140]]) {
        const ripple = act.add(scene.add.circle(toeX, toeY, 10).setStrokeStyle(width, color), 0.9);
        act.tween({ targets: ripple, radius: 430, delay: wait, duration: 900, ease: 'Sine.easeOut' });
        act.tween({ targets: ripple, alpha: { from: 0.9, to: 0 }, delay: wait, duration: 900, ease: 'Quad.easeIn' });
      }
    });
    glow(tap, toeX, toeY, 330);
    act.tween({ targets: hero, y, delay: tap + 200, duration: 760, ease: 'Sine.easeInOut' });
    pose(tap + 330, 'Half');
    act.at(tap + 950, () => play('plod'));
    act.tween({ targets: hero, scaleY: scale * 0.95, y: y + scale * 0.4, delay: tap + 960, duration: 70, yoyo: true });

    // And one more, on his hat.
    const last = thing('pink', x + 19, y - 74, 0, 1);
    act.at(bloom, () => play('tap'));
    act.tween({ targets: last, scale: 5, angle: { from: -120, to: 0 }, delay: bloom, duration: 300, ease: 'Back.easeOut', easeParams: [3] });
    pose(bloom + 130, 'LookUp');
    pose(bloom + 480);
    // It all goes back where it came from.
    act.at(fade, () => {
      garden.forEach((p, i) => act.tween({ targets: p, scale: 0, delay: (i % 7) * 20, duration: 230, ease: 'Back.easeIn' }));
      act.tween({ targets: last, scale: 0, delay: 200, duration: 180, ease: 'Back.easeIn' });
    });
    return end;
  },
});
