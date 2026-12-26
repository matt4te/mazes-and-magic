// Wants to be scary, and isn't. Then, just once, he is, and it's the last thing he wanted.
import { shake } from '../juice';
import { play } from '../sound';
import { SPRITES } from '../sprites';
import { defineShow, UNDER } from './stage';

const PINK = [0xff5ad0, 0xffd0f0, 0xd592f2];
const RED = 0xff2038;

export default defineShow({
  poses: {
    // On tiptoe, paws up, looking sly.
    TipUp: [
      '..Y....f....Y...',
      '.Yy...ff.f..Yy..',
      '.OH..fffff..OH..',
      '.yyy.fGGGf.yyy..',
      '..OHHGGGGGHHH...',
      '..w.qqqpppp.....',
      '.ww.qkkpkkp.....',
      '.Xw.qpeppep.....',
      '.Xwwqppppkp.....',
      '.XWwwpkkFpp.....',
      '.XwwcCccccccqq..',
      '..w.vvcCvvxxqp..',
      '....xvcvvqq.....',
      '.t..xxvvvvkk....',
      '.tt.xVvv..kk....',
      '..tt.kk.........',
    ],
    TipDown: [
      '................',
      '..Y....f....Y...',
      '.Yy..f.ff...Yy..',
      '.OH..fffff..OH..',
      '.yyy.fGGGf.yyy..',
      '..OHHGGGGGHHH...',
      '..w.qqqpppp.....',
      '.ww.qkkpkkp.....',
      '.Xw.qpeppep.....',
      '.Xwwqppppkp.....',
      '.XWwwpkkFpp.....',
      '.XwwcCccccccxqq.',
      '..w.vvcCvvqq.qp.',
      '.t..xxvcvvqp....',
      't..xxVvvvVvv....',
      '.ttkk.....kk....',
    ],
    // His scariest face. His eyes are shut.
    Boo: [
      '..Y....f....Y...',
      '.Yy...ff.f..Yy..',
      '.OH..fffff..OH..',
      '.yyy.fGGGf.yyy..',
      'O.OHHGGGGGHHHO.O',
      'qOq.qqqpppp..qOp',
      'qqq.qkpppkp..qpp',
      '.qq.qpkpkpp..pp.',
      '.xxwqkpppkpw.xx.',
      '.wxxqpkFkppwxxw.',
      '.wwxcCcccccxxww.',
      '..w.vvcCvvv.w...',
      '....xvcCvvv.....',
      '....xxvcvvv.....',
      '...xxVvvvVvvt.t.',
      '....kk...kk.ttt.',
    ],
    Peep: [
      '..Y....f....Y...',
      '.Yy...ff.f..Yy..',
      '.OH..fffff..OH..',
      '.yyy.fGGGf.yyy..',
      'O.OHHGGGGGHHHO.O',
      'qOq.qqqpkkk..qOp',
      'qqq.qkppeep..qpp',
      '.qq.qpkpekp..pp.',
      '.xxwqkppppp..xx.',
      '.wxxqppkkppwxxw.',
      '.wwxcCcccccxxww.',
      '..w.vvcCvvv.w...',
      '....xvcCvvv.....',
      '....xxvcvvv.....',
      '...xxVvvvVvvt.t.',
      '....kk...kk.ttt.',
    ],
    // All of him pulled in, for a really big one.
    Gather: [
      '................',
      '................',
      '................',
      '..Y....f....Y...',
      '.Yy...ff.f..Yy..',
      '.OH..fffff..OH..',
      '.yyy.fGGGf.yyy..',
      '..OHHGGGGGHHH...',
      '.ww.qkqppkp.ww..',
      '.Xwwqpkpkppwww..',
      'XWwwqkpppkpwwWw.',
      'XWwccCcccccccWw.',
      'Xw.xqqcCqqvv.ww.',
      '...xqqcCqpvv....',
      '..xxxVvcvVvvv.t.',
      '...kkk..kkk..ttt',
    ],
    Loom: [
      '..Y....f....Y...',
      '.Yy...ff.f..Yy..',
      '.OH..fffff..OH..',
      '.yyy.fGGGf.yyy..',
      'O.OHHGGGGGHHHO.O',
      'qOq.kqqpppk..qOp',
      'qqqwqekpkepwqpp.',
      'XqqwqkkkkkpwqpW.',
      'XxxwkFkFkFkwxxW.',
      'XWxxkrrrrrkxxWw.',
      'XWwxkFkFkFkxwWw.',
      'XWwccCccccccwWw.',
      'X.wxVvcCvvVvw.w.',
      '....xxvcvvv.....',
      '...xxVvvvVvvt.t.',
      '...kk.....kkttt.',
    ],
    // What has he done?
    Horror: [
      '..Y....f....Y...',
      '.Yy....ff...Yy..',
      '.OH...fff...OH..',
      '.yyy.fGGGf.yyy..',
      '..OHHGGGGGHHH...',
      '....kkqppkk.....',
      '....FFqpFFp.....',
      '....FkqpkFp.....',
      '.w.qqwkkkwqp.w..',
      '.wwqqwkrkwqpww..',
      '.wwxqqkkkpqxww..',
      '.wwxxCccccxxww..',
      '.XwvvvcCvvv.ww..',
      '..w.xxvcvvv.w...',
      '...xxVvvvVvv.t..',
      '....kkk.kkk.ttt.',
    ],
    Ah: [
      'Y....f.....Y....',
      'yY..ff.f..Yy....',
      'OH..fffff.OH....',
      'yyy.fGGGf.yyy...',
      '.OHHGGGGGHHH....',
      '...qqqpppp......',
      'X..qkkpkkp...w..',
      'XX.qppppppp.ww..',
      'XXwqppkkkpp.ww..',
      'XwWwqpkrkpwwWw..',
      'XWwccCccccccWw..',
      'X.wxVvcCvvVvw...',
      '..w.qxcCvvp.....',
      '....xxvcvvv.....',
      '...xxVvvvVvvt.t.',
      '....kk...kk.ttt.',
    ],
    Choo: [
      '................',
      '................',
      '................',
      '....Y....f....Y.',
      '...Yy..ff.f..Yy.',
      '...OH..fffff.OH.',
      '...yyy.fGGGf.yyy',
      'X...OHHGGGGGHHH.',
      'XXw...qkpppkp.w.',
      'XWwww.qpkpkppww.',
      '.XWww.qkppkkpWw.',
      '..wwccCccckkcww.',
      '...xVvcCvvVv....',
      '...qxxvcvvvp....',
      '...xxVvvvVvvt.t.',
      '....kk...kk.ttt.',
    ],
    // Down low, with a paw held out.
    Offer: [
      '................',
      '................',
      '................',
      '..Y....f....Y...',
      '.Yy...ff.f..Yy..',
      '.OH..fffff..OH..',
      '.yyy.fGGGf.yyy..',
      '..OHHGGGGGHHH...',
      '.X..qqqpppp.....',
      '.Xw.qeppepp.....',
      '.XwwqppppppwqqpO',
      '.XWwqkFkFkpxxpp.',
      '..wccckrkccxx...',
      '.t.xVvcCvvvv....',
      't.xxVvvvvVvvv...',
      '.ttkkk...kkk....',
    ],
    // Both paws, and a giggle.
    WaveIn: [
      '..Y....f....Y...',
      '.Yy...ff.f..Yy..',
      '.OH..fffff..OH..',
      '.yyy.fGGGf.yyy..',
      '..OHHGGGGGHHH...',
      '.qq.qqqpppp.qp..',
      '.qq.qkpppkp.qp..',
      '.xx.kpkpkpk.xx..',
      '.xxwqkFkFkpwxx..',
      '.wxxqpkrkppxxw..',
      '.wwxcCcccccxww..',
      '..w.vvcCvvv.w...',
      '....xvcCvvv.....',
      '....xxvcvvv.....',
      '...xxVvvvVvvt.t.',
      '....kk...kk.ttt.',
    ],
    WaveOut: [
      '..Y....f....Y...',
      '.Yy..f.ff...Yy..',
      '.OH..fffff..OH..',
      '.yyy.fGGGf.yyy..',
      '..OHHGGGGGHHH...',
      '....qqqpppp.....',
      'qq..qkpppkp...qp',
      'qqx.kpkpkpk..xqp',
      '.xxwqkFkFkpwxxx.',
      '..xxqpkrkppwxxw.',
      '.wwxcCcccccxww..',
      '..w.vvcCvvv.w...',
      '....xvcCvvv.....',
      '....xxvcvvv.....',
      '...xxVvvvVvv.t..',
      '....kk...kk.ttt.',
    ],
  },
  held: {
    heart: [
      '.f...f.',
      'fff.fff',
      'fGGfGff',
      'fGOGGff',
      '.fGGff.',
      '..fff..',
      '...f...',
    ],
    heart2: [
      '..f.f..',
      '.ff.ff.',
      'fGffGff',
      'fGOGGff',
      '.fGGff.',
      '..fff..',
      '...f...',
    ],
  },
  things: {
    sit: {
      palette: SPRITES.rat.palette,
      rows: [
        '................',
        '..BB.....BB.....',
        '.BppB...BppB....',
        '.BppbbbbbppB....',
        '..bbbbbbbbb.....',
        '..bbebbbebb.....',
        '..bbebbbebb.....',
        '..bbbwpwbbb.....',
        '...bbwwwbb......',
        '...bbbwbbbb.....',
        '..bppwwwppb....t',
        '..bbwwwwwbb....t',
        '..bbwwwwwbbb..t.',
        '..bbbwwwbbbttt..',
        '..ppp...ppp.....',
        '................',
      ],
    },
    wave: {
      palette: SPRITES.rat.palette,
      rows: [
        '................',
        '..BB.....BB.....',
        '.BppB...BppB....',
        '.BppbbbbbppB.pp.',
        '..bbbbbbbbb..pp.',
        '..bbebbbebb.bb..',
        '..bbebbbebb.bb..',
        '..bbbwpwbbbbb...',
        '...bbwwwbbbb....',
        '...bbbwbbbb.....',
        '..bppwwwbbb....t',
        '..bbwwwwwbb....t',
        '..bbwwwwwbbb..t.',
        '..bbbwwwbbbttt..',
        '..ppp...ppp.....',
        '................',
      ],
    },
    // What rises behind him: his own horns, hair, claws and wings, but not his size.
    shade: {
      finish: 'none',
      palette: { d: '#0c040c', m: '#2a0614', R: '#5c0c1e', r: '#c81e34' },
      rows: [
      '..........r..........................r..........',
      '..........R..........................R..........',
      '.........rR..........................Rr.........',
      '........rdR............rr............Rdr........',
      '........RdR............RR............RdR........',
      '........RdR............RR............RdR........',
      '........Rddr...........RR...........rddR........',
      '........Rdddr.......r.rddr.r.......rdddR........',
      '........RdddR.......RrddddrR.......RdddR........',
      '.........Rdddrr....rddddddddr....rrdddR.........',
      '.........Rdddddrrr.RddddddddR.rrrdddddR.........',
      '....r.....RdddddddrddddddddddrdddddddR.....r....',
      '....R......RddddddddddddddddddddddddR......R....',
      'r...R.......RddddddddddddddddddddddR.......R...r',
      '....R..r......RddddddddddddddddddR......r..R....',
      '.r..R..R.......RddddddddddddddddR.......R..R..r.',
      '.R..R.rR........RddddddddddddddR........Rr.R..R.',
      '.RrrdrdR........RddddddddddddddR........RdrdrrR.',
      '.RdddddR........RddddddddddddddR........RdddddR.',
      '..RddddR.......rddddddddddddddddr.......RddddR..',
      '..RdddR........RddddddddddddddddR........RdddR..',
      '..RdddR.........RddddddddddddddR.........RdddR..',
      '..RdddR.........RddddddddddddddR.........RdddR..',
      '..Rddddr........RddddddddddddddR........rddddR..',
      '...Rddddr........RddddddddddddR........rddddR...',
      'r..Rdddddr........RddddddddddR........rdddddR..r',
      'mr..RdddddrrrrrrrrddddddddddddrrrrrrrrdddddR..rm',
      'mmr..RddddddddddddddddddddddddddddddddddddR..rmm',
      'mmmr.RddddddddddddddddddddddddddddddddddddR.rmmm',
      'mmmmr.RddddddddddddddddddddddddddddddddddR.rmmmm',
      'mmmmmrmddddddddddddddddddddddddddddddddddmrmmmmm',
      'mmmmmmmmmddddddddddddddddddddddddddddddmmmmmmmmm',
      'mmmmmmmmmmmmddddddddddddddddddddddddmmmmmmmmmmmm',
      'mmmmmmmmmmmmddddddddddddddddddddddddmmmmmmmmmmmm',
      'mmmmmmmmmmmmddddddddddddddddddddddddmmmmmmmmmmmm',
      'mm..mmmmmmmmddddddddddddddddddddddddmmmmmmmm..mm',
      'm...mmmmmmmmddddddddddddddddddddddddmmmmmmmm...m',
      '....mmmmmmmmmddddddddddddddddddddddmmmmmmmmm....',
      '....mmm.mmmmmddddddddddddddddddddddmmmmm.mmm....',
      '....mm..mmmmmddddddddddddddddddddddmmmmm..mm....',
      '....mm..mmmmmddddddddddddddddddddddmmmmm..mm....',
      '....m....mmmddddddddddddddddddddddddmmm....m....',
      '.........mmmddddddddddddddddddddddddmmm.........',
      '.........mmmddddddddddddddddddddddddmmm.........',
      '..........mddddddddddddddddddddddddddm..........',
      '..........mddddddddddddddddddddddddddm..........',
      '...........RddddddddddddddddddddddddR...........',
      '..........rddddddddddddddddddddddddddr..........',
      ],
    },
    eye: {
      finish: 'none',
      palette: { r: '#ff3a2a', y: '#ffc23a', w: '#fff6d0' },
      rows: [
        'r.....',
        'rrr...',
        'ryyrr.',
        '.rywyr',
        '..ryyr',
        '...rr.',
      ],
    },
    maw: {
      finish: 'none',
      palette: { r: '#ff3a2a', y: '#ffc23a' },
      rows: [
        'r............r',
        'rr..........rr',
        'ryr..r..r..ryr',
        'ryyrryrryrryyr',
        '.ryyyyyyyyyyr.',
        '.ryyyyyyyyyyr.',
        '..rryryyryrr..',
        '....r.rr.r....',
        '..............',
        '..............',
        '..............',
        '..............',
        '..............',
        '..............',
      ],
    },
  },
  play({ act, hero, x, y, scale, foot, torches, pose, hold, swap, thing }) {
    const { scene } = act;

    // He tiptoes in. Nobody has noticed him, he's sure of it.
    hero.setX(-90);
    const STEPS = 6;
    for (let i = 0; i < STEPS; i++) {
      const ms = i * 165;
      pose(ms, i % 2 ? 'TipDown' : 'TipUp');
      act.at(ms + 100, () => play('step', 0));
      act.tween({ targets: hero, x: -90 + ((x + 90) * (i + 1)) / STEPS, delay: ms, duration: 140, ease: 'Sine.easeInOut' });
      act.tween({ targets: hero, y: y - 16, delay: ms, duration: 70, yoyo: true, ease: 'Sine.easeOut' });
    }

    // Boo! It's adorable. One eye opens: are you scared?
    const boo = 1080;
    pose(boo, 'Boo');
    act.at(boo, () => play('growl'));
    act.tween({ targets: hero, y: y - 34, delay: boo, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
    act.tween({ targets: hero, angle: { from: -3, to: 3 }, delay: boo + 190, duration: 45, yoyo: true, repeat: 4, onComplete: () => hero.setAngle(0) });
    const peep = boo + 690;
    pose(peep, 'Peep');
    act.tween({ targets: hero, angle: 5, delay: peep + 120, duration: 130, hold: 260, yoyo: true, ease: 'Sine.easeInOut' });

    // A rat wanders in, minding its own business.
    const RAT = 6;
    const ratY = foot - RAT * 6;
    const rat = act.add(scene.add.image(790, ratY, 'rat').setScale(RAT).setFlipX(true), 1);
    const scurry = (delay: number, duration: number, toX: number, ease = 'Linear') => {
      act.tween({ targets: rat, x: toX, delay, duration, ease });
      const hops = Math.max(1, Math.round(duration / 130));
      act.tween({ targets: rat, y: ratY - 9, delay, duration: duration / hops / 2, yoyo: true, repeat: hops - 1 });
    };
    scurry(peep - 60, 780, 575);
    act.at(peep + 740, () => play('sniff'));

    // Right. A bigger one. He pulls himself in, and the light goes with him.
    const gather = peep + 640;
    const loom = gather + 440;
    const snap = loom + 1250;
    pose(gather, 'Gather');
    act.tween({ targets: hero, scaleY: scale * 0.92, y: y + scale * 0.64, delay: gather, duration: 380, ease: 'Sine.easeIn' });
    act.tween({ targets: hero, x: { from: x - 3, to: x + 3 }, delay: gather + 120, duration: 35, yoyo: true, repeat: 3, onComplete: () => hero.setX(x) });
    const dark = act.add(scene.add.rectangle(360, 640, 760, 1320, 0x0b0309).setAlpha(0), UNDER);
    act.tween({ targets: dark, alpha: 0.55, delay: gather, duration: 360 });
    act.at(gather + 60, () => play('lampOut'));

    act.at(loom, () => {
      play('wakeRoar');
      shake(scene, 1000, 0.008);
      dark.setAlpha(0.9);
      hero.setPosition(x, y).setScale(scale).setTint(0xffa0a0);
      rat.setTint(0xff9a9a);
      const lights = [
        act.light(x, y - 190, 440, RED, 0.95, UNDER + 0.05),
        act.light(x, y - 190, 260, RED, 0.8, UNDER + 0.05),
        ...torches.map((t) => act.light(t.x, t.y - 20, 110, RED, 0.9, UNDER + 0.05)),
        ...torches.map((t) => act.add(scene.add.image(t.x, t.y, 'torch').setScale(6).setTint(0xff3040), UNDER + 0.06)),
      ];
      const shade = thing('shade', x, foot + 10, scale, UNDER + 0.1).setOrigin(0.5, 1).setScale(scale * 0.5, 0);
      act.tween({ targets: shade, scaleX: scale * 1.02, scaleY: scale * 0.95, duration: 330, ease: 'Back.easeOut' });
      act.tween({ targets: shade, scaleX: scale * 1.08, scaleY: scale * 0.99, delay: 340, duration: 800 });
      // Its eyes open, and then its mouth.
      const face = (key: 'eye' | 'maw', dx: number, dy: number, size: number, delay: number, flip = false) => {
        const part = thing(key, x + dx, foot - dy, size, UNDER + 0.2).setFlipX(flip).setScale(size, 0);
        act.tween({ targets: part, scaleY: size, delay, duration: 90, ease: 'Back.easeOut' });
        lights.push(part);
      };
      const eyes = [-42, 42].map((dx) => act.light(x + dx, foot - 300, 75, 0xff5a20, 0, UNDER + 0.3));
      face('eye', -42, 300, 9, 330);
      face('eye', 42, 300, 9, 330, true);
      face('maw', 0, 210, 9, 450);
      act.tween({ targets: eyes, alpha: 0.9, delay: 330, duration: 90 });
      act.tween({ targets: eyes, alpha: 0.5, delay: 450, duration: 70, yoyo: true, repeat: 5 });
      act.at(snap - loom, () => {
        for (const o of [...lights, ...eyes, shade, dark]) o.setVisible(false);
        hero.clearTint();
        rat.clearTint();
      });
    });
    pose(loom, 'Loom');
    act.tween({ targets: hero, scale: scale * 1.18, y: y - scale * 1.44, delay: loom + 10, duration: 160, ease: 'Back.easeOut' });

    // The rat has seen enough.
    const bolt = loom + 620;
    act.tween({ targets: rat, y: ratY - 60, delay: loom + 430, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
    act.at(loom + 430, () => play('squeal'));
    act.at(bolt, () => rat.setFlipX(false));
    scurry(bolt, 330, 800, 'Quad.easeIn');

    // Oh no. No, no. Come back!
    pose(snap, 'Horror');
    act.at(snap, () => {
      play('yelp');
      hero.setPosition(x, y).setScale(scale);
    });
    act.tween({ targets: hero, y: y - 26, delay: snap + 10, duration: 80, yoyo: true, ease: 'Quad.easeOut' });
    act.tween({ targets: hero, x: { from: x - 4, to: x + 4 }, delay: snap + 200, duration: 50, yoyo: true, repeat: 2, onComplete: () => hero.setX(x) });

    // All that fire has gone up his nose.
    const ah = snap + 600;
    const choo = ah + 330;
    pose(ah, 'Ah');
    act.at(ah, () => play('sniff'));
    act.tween({ targets: hero, angle: -9, y: y - 8, delay: ah, duration: 300, ease: 'Sine.easeOut' });
    pose(choo, 'Choo');
    act.at(choo, () => {
      play('huff');
      hero.setAngle(8).setY(y);
      act.burst(x + 80, y + 20, PINK, 14, 130);
      act.burst(x + 130, y + 10, PINK, 18, 230);
      const puff = act.light(x + 80, y + 20, 130, PINK[0], 0.9, 2);
      act.tween({ targets: puff, alpha: 0, duration: 350 });
    });
    act.tween({ targets: hero, angle: 0, delay: choo + 60, duration: 200, ease: 'Back.easeOut' });

    // Two ears at the edge of the hall.
    act.at(choo + 120, () => rat.setFlipX(true));
    scurry(choo + 180, 260, 690, 'Sine.easeOut');

    // He gets down low, and holds out the smallest, kindest fire he can make.
    const offer = choo + 420;
    pose(offer, 'Offer');
    act.at(offer + 130, () => {
      play('ember');
      const heart = hold('heart', [3.5, 7], { col: 16.4, row: 9.4 }, 2);
      const glow = act.light(heart.image.x, heart.image.y - 35, 120, PINK[0], 0.6, 1.9);
      act.tween({ targets: glow, alpha: 0.35, duration: 160, yoyo: true, repeat: -1 });
      for (let i = 0; i < 20; i++) act.at(i * 120, () => swap(heart, i % 2 ? 'heart2' : 'heart'));
      // Once they're friends it floats away, up between them.
      act.at(sit + 60 - offer - 130, () => {
        heart.drop();
        act.tween({ targets: [heart.image, glow], y: '-=190', duration: 800, ease: 'Sine.easeInOut' });
        act.at(800, () => {
          act.burst(heart.image.x, heart.image.y - 35, PINK, 12, 110);
          play('firefly', 4);
          heart.image.setVisible(false);
          glow.setVisible(false);
        });
      });
    });

    // A bit closer. A bit closer. Closer.
    let ms = offer + 330;
    for (const [toX, rest] of [[635, 130], [575, 170], [520, 60]]) {
      scurry(ms, 190, toX, 'Sine.easeOut');
      ms += 190 + rest;
    }
    const sit = ms;
    const sitY = foot - RAT * 7;
    const wave = sit + 230;
    const WAVES = 8;
    const end = wave + WAVES * 130;
    act.at(sit, () => {
      rat.setVisible(false);
      play('heal');
      const friend = thing('sit', 520, sitY, RAT, 1);
      act.tween({ targets: friend, y: sitY - 14, duration: 80, yoyo: true, ease: 'Quad.easeOut' });
      for (let i = 0; i < 9; i++) act.at(260 + i * 130, () => friend.setTexture(i % 2 ? 'show-wick-sit' : 'show-wick-wave'));
      act.at(end - sit, () => {
        friend.setVisible(false);
        rat.setVisible(true).setFlipX(false);
      });
    });

    // Hello! From both of them.
    act.at(wave + 60, () => play('giggle'));
    for (let i = 0; i < WAVES; i++) {
      pose(wave + i * 130, i % 2 ? 'WaveOut' : 'WaveIn');
      act.tween({ targets: hero, y: y - 12, angle: i % 2 ? 3 : -3, delay: wave + i * 130, duration: 60, yoyo: true, ease: 'Sine.easeOut' });
    }
    pose(end);
    act.at(end, () => hero.setAngle(0).setY(y));
    // And off it goes, to tell the others.
    scurry(end + 20, 420, 800, 'Quad.easeIn');
    return end + 450;
  },
});
