// Her broom won't start, so she kicks it, and it goes without her. She gets it back without even looking.
import { play } from '../sound';
import { defineShow } from './stage';

// Parts that several poses share.
const SHUT = { 6: 'bbbBBbsslls.....' };
const YELL = { 7: '.bbbbbssmms.....' };
const GRIN = { 7: '.bbbbbsssmm.....' };
const WIDE = { 5: 'b.bbBBbbses.....', 6: 'bbbBBbsssss.....' }; // eyes a row up, or they run into an open mouth
const BARE = { 0: '................', 1: '................', 2: '.....b..b.......', 3: '....bBBbb.......', 4: '..bbBBBBbbb.....', 5: 'b.bbBBbbsss.....' };
const ASTRIDE = { 10: '....Nnnnnnsn....', 11: 'yYy.Nnnnnnns....', 12: 'YYyyrTTTTttttttt', 13: 'yyy...Nnnn......', 14: '........nnk.....', 15: '.........kk.....' };
const FOLDED = { ...SHUT, 9: 'rr..NNnnnnnn....', 10: '....nNNNNNNs....', 11: '....Ndddddd.....' };
const ARMS_OUT = { 8: 'rrRRrrrrrr......', 9: '.snnNNnnnnnnnns.', 14: '...ss....ss.....', 15: '..kkk....kkk....' };

export default defineShow({
  // Standing, without the broom.
  base: [
    '....NNn.........',
    '...NNnnn........',
    '..Nn.Nnnn.......',
    '.....rRrry......',
    '..NNNNNNnnnn....',
    'b..bBBbbsss.....',
    'bbbBBbssses.....',
    '.bbbbbsssss.....',
    '.rRRrrrrrr......',
    'rr..NNnnnnn.....',
    '....NNnnnnnn....',
    '....NNnnnn.s....',
    '...NNnnnnnn.....',
    '...Nnnnnnnnn....',
    '.....ss..ss.....',
    '.....kkk.kkk....',
  ],
  extra: { l: '#7a3b3f', m: '#9c2438', d: '#454a94' },
  poses: {
    Urge: { ...ASTRIDE, ...SHUT, ...YELL, 14: '......nnk.......', 15: '......kk........' },
    Glum: { ...ASTRIDE, 6: 'bbbBBbsssss.....', 7: '.bbbbbssses.....' },
    Stand: {},
    Windup: [
      '.....NNn........',
      '....NNnnn.......',
      '...Nn.Nnnn......',
      '......rRrry.....',
      '...NNNNNNnnnn...',
      '.b..bBBbbses....',
      '.bbbBBbsssss....',
      '..bbbbbsssmm....',
      '..rRRrrrrrr.....',
      '.rr.NNnnnnnnns..',
      '..snNNnnnnn.....',
      '....NNnnnnn.....',
      '.kssNnnnnnn.....',
      'kkss.Nnnnnnn....',
      'kk.......ss.....',
      '.........kkk....',
    ],
    Kick: [
      '..NNn...........',
      '.NNnnn..........',
      'Nn.Nnnn.........',
      '...rRrry........',
      'NNNNNNnnnn......',
      'b.bBBbbsss......',
      'bbBBbsslls......',
      '.bbbbssmms......',
      'rRRrrrrrr..s....',
      '...NNnnnnnn.....',
      's.nNNnnnn.......',
      '.nnNNnnnnnn...k.',
      '...Nnnnnnnnssskk',
      '...Nnnnnn.ssskkk',
      '....ss..........',
      '....kkk.........',
    ],
    Reach: [
      '....NNn.........',
      '...NNnnn........',
      '..Nn.Nnnn.......',
      '......rRrry.....',
      '...NNNNNNnnnn...',
      'b...bBBbbses....',
      'bbbbBBbsssss....',
      '.bbbbbbssmms....',
      'rrRRrrrrrr......',
      '....NNnnnnnnnnss',
      '....NNnnnnn.....',
      '....NNnnnnnnnss.',
      '...NNnnnnnn.....',
      '..NNnnnnnnnn....',
      '..ss......ss....',
      '.kk.......kkk...',
    ],
    Wait: FOLDED,
    Tap: { ...FOLDED, 14: '.....ss..sskk...', 15: '.....kkk.kk.....' },
    Whistle: { ...SHUT, 7: '.bbbbbssmsss....', 8: '.rRRrrrrrr.nn...', 9: 'rr..NNnnnnnn....', 10: '...nNNnnnnn.....', 11: '..n.NNnnnn......', 12: '...sNnnnnnn.....' },
    Hop: { ...FOLDED, 14: '....kkk.kkk.....', 15: '................' },
    Catch: [
      '................',
      '....NNn.........',
      '...NNnnn........',
      '..Nn.Nnnn.......',
      '.....rRrry......',
      '..NNNNNNnnnn....',
      'b..bBBbbsss.....',
      'bbbBBbsslls.....',
      '.bbbbbsssmm.....',
      'rrRRrrrrrr......',
      '.snnNNnnnnnnnns.',
      '....NNnnnnn.....',
      '...NNnnnnnnn....',
      '..NNnnnnnnnnn...',
      '..ss......ss....',
      '.kkk......kkk...',
    ],
    Surf: { ...ARMS_OUT, ...WIDE, ...GRIN },
    SurfBare: { ...BARE, ...ARMS_OUT, ...WIDE, ...GRIN },
    WobbleUp: { ...BARE, 5: 'b.bbBBbbses.....', 6: 'bbbBBbsssss..s..', 7: '.bbbbbssmms.nn..', 8: 'rrRRrrrrrr.nn...', 9: '....NNnnnnnn....', 10: '..nnNNnnnnn.....', 11: '.nn.NNnnnn......', 12: '.s.NNnnnnnn.....', 13: '...Nnnnnnnnnss..', 14: '...ss......kkk..', 15: '..kkk...........' },
    WobbleDown: { ...BARE, 5: 's.bbBBbbses.....', 6: 'nn.BBbsssss.....', 7: '.nnbbbssmms.....', 8: 'rrnrrrrrrr......', 9: '...nNNnnnnn.....', 10: '....NNnnnnnn....', 11: '....NNnnnn.nn...', 12: '...NNnnnnnn.s...', 13: '.ssNnnnnnnnn....', 14: 'kkk......ss.....', 15: '.........kkk....' },
    Skid: [
      '................',
      '................',
      '................',
      '....b..b........',
      '...bBBbb........',
      '.bbBBBBbbb......',
      'b.bBBbbses......',
      'bbBBbsssss......',
      '.bbbbsssmm......',
      'rrRrrrrrr..ns...',
      's..NNnnnnnnn....',
      '.nnNNnnnn.......',
      '..NNnnnnnnn.....',
      '..Nnnnnnnnnnss..',
      '..ss........kkk.',
      '.kkk............',
    ],
    ProudBare: { ...BARE, ...ASTRIDE, ...SHUT, ...GRIN },
    // Under the hat, which is held over it: no forehead to be seen.
    Blind: { ...ASTRIDE, ...YELL, 0: '................', 1: '................', 2: '................', 3: '................', 4: '................', 5: 'b..bBBb.........' },
    Push: { ...ASTRIDE, ...GRIN, 0: '................', 1: '................', 2: '................', 3: '................', 4: '................', 5: 'b..bBBbbses.s...', 6: 'bbbBBbsssss.nn..', 8: '.rRRrrrrrr.nn...', 9: 'rr..NNnnnnnn....', 10: '....Nnnnnnn.....' },
    Wink: { ...ASTRIDE, ...SHUT, ...GRIN },
  },
  held: {
    Broom: [
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      'yYy.............',
      'YYyyrTTTTttttttt',
      'yyy.............',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    Hat: [
      '....NNn.........',
      '...NNnnn........',
      '..Nn.Nnnn.......',
      '.....rRrry......',
      '..NNNNNNnnnn....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  play({ act, hero, x, y, scale, foot, pose, hold }) {
    const offX = x - 115; // where she stands once she's off it
    const waitX = x - 80;
    const low = y - 20; // how high she is when she stands on the broom
    const lying = foot - 18;
    const puff = (px: number, py: number, count: number, far: number) => {
      for (let i = 0; i < count; i++) {
        const cloud = act.add(act.scene.add.rectangle(px, py, 26, 26, i % 2 ? 0x8a8496 : 0xcfc8bd).setStrokeStyle(5, 0x1a1030), 1);
        act.tween({ targets: cloud, x: px - far * (0.4 + (0.6 * i) / count), y: py - 14 - ((i * 37) % 50), angle: 90, scale: { from: 0.5, to: 1.3 }, alpha: { from: 1, to: 0 }, duration: 420 + i * 40, ease: 'Cubic.easeOut' });
      }
    };
    const spark = (px: number, py: number, i: number, last: number) => {
      const star = act.add(act.scene.add.star(px, py, 4, 6, 17, i % 2 ? 0xb3b7ff : 0xffe27a).setStrokeStyle(4, 0x2a1a50), -0.5);
      act.tween({ targets: star, alpha: 0, scale: 0.3, angle: 140, y: py + 18, delay: last * 0.5, duration: last * 0.5 });
    };

    // Giddy-up. A cough, a lurch, a longer cough, and it dies.
    pose(0, 'Urge');
    act.at(0, () => play('tap'));
    act.tween({ targets: hero, y: y - 34, duration: 100, yoyo: true, ease: 'Quad.easeOut' });
    const cough = (at: number, far: number, count: number) => {
      act.at(at, () => {
        play('vent');
        puff(hero.x - 80, y + 45, count, far);
      });
      act.tween({ targets: hero, x: x + far * 0.4, angle: -7, delay: at, duration: 70, yoyo: true, ease: 'Quad.easeOut' });
    };
    cough(210, 60, 3);
    pose(400);
    pose(470, 'Urge');
    act.tween({ targets: hero, y: y - 20, delay: 470, duration: 60, yoyo: true });
    cough(590, 95, 5);
    for (let i = 0; i < 4; i++) act.tween({ targets: hero, x: x + (i % 2 ? -7 : 7), delay: 740 + i * 30, duration: 15, yoyo: true });
    pose(860, 'Glum');
    act.tween({ targets: hero, angle: 7, delay: 860, duration: 120, ease: 'Back.easeOut' });

    // Off she gets, and gives it a kick.
    const off = 1040;
    act.at(off, () => {
      hero.setAngle(0);
      const broom = hold('Broom', [8, 8.5], { col: 8, row: 12.5 });
      broom.drop();
      ride(broom);
    });
    pose(off, 'Stand');
    act.tween({ targets: hero, x: offX, delay: off, duration: 180 });
    act.tween({ targets: hero, y: y - 45, delay: off, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
    const windup = off + 200;
    pose(windup, 'Windup');
    act.tween({ targets: hero, x: offX - 14, angle: 5, delay: windup, duration: 170, ease: 'Quad.easeOut' });
    const kick = windup + 210;
    pose(kick, 'Kick');
    act.tween({ targets: hero, x: offX, angle: -5, delay: kick, duration: 50 });
    const reach = kick + 200;
    pose(reach, 'Reach');
    act.tween({ targets: hero, x: waitX, angle: 7, delay: reach, duration: 160, ease: 'Quad.easeOut' });

    // Fine. She can wait.
    const wait = reach + 370;
    act.tween({ targets: hero, angle: 0, delay: wait - 60, duration: 60 });
    pose(wait, 'Wait');
    act.at(wait, () => play('huff'));
    for (let i = 0; i < 3; i++) {
      pose(wait + 200 + i * 170, 'Tap');
      pose(wait + 285 + i * 170, 'Wait');
      act.at(wait + 285 + i * 170, () => play('step', 0));
    }
    // A whistle, and a hop with her eyes shut. It's there when she comes down.
    const whistle = wait + 680;
    pose(whistle, 'Whistle');
    act.at(whistle, () => {
      play('tame');
      for (let i = 0; i < 3; i++) {
        const note = act.add(act.scene.add.rectangle(waitX + 70, y - 15, 20, 7, 0xffffff).setStrokeStyle(4, 0x1a1030).setAngle(-35 + i * 35), 2);
        act.tween({ targets: note, x: note.x + 60, y: note.y - 40 + i * 40, alpha: { from: 1, to: 0 }, duration: 330, ease: 'Quad.easeOut' });
      }
    });
    const hop = whistle + 330;
    const land = hop + 340;
    pose(hop, 'Hop');
    act.at(hop, () => play('lunge'));
    act.tween({ targets: hero, y: y - 120, delay: hop, duration: 170, ease: 'Quad.easeOut' });
    act.tween({ targets: hero, y: low, delay: hop + 170, duration: 170, ease: 'Quad.easeIn' });
    pose(land, 'Catch');
    pose(land + 150, 'Surf');

    // Up and all the way round, head to the middle, slowest at the top.
    const loop = land + 130;
    const LOOP = 1150;
    const skid = loop + LOOP;
    const stop = skid + 260;
    const R = 115;
    const END = Math.PI * 1.7; // the last of the round is the skid
    const at = { turn: 0, lean: 0 };
    const place = () => {
      hero.setPosition(x + Math.sin(at.turn) * R, low - R + Math.cos(at.turn) * R).setAngle((-at.turn * 180) / Math.PI + at.lean);
    };
    act.tween({ targets: hero, x, delay: land, duration: 130 });
    act.tween({ targets: { p: 0 }, p: 1, delay: loop, duration: LOOP, onUpdate: (_t: unknown, o: { p: number }) => {
      at.turn = END * o.p + 0.45 * Math.sin(Math.PI * 2 * o.p);
      place();
    } });
    const wobble = loop + 400;
    const hatOff = wobble + 60; // upside down, and it drops off
    for (let i = 0; i < 4; i++) {
      if (i) pose(wobble + i * 90 - 30, i % 2 ? 'WobbleDown' : 'WobbleUp');
      act.tween({ targets: at, lean: i % 2 ? -17 : 17, delay: wobble + i * 90, duration: 80, ease: 'Sine.easeInOut' });
    }
    act.at(wobble, () => play('yelp'));
    act.tween({ targets: at, lean: 0, delay: wobble + 360, duration: 100 });
    pose(wobble + 380, 'SurfBare');

    // Brakes on, and she stops where she started.
    pose(skid, 'Skid');
    act.at(skid, () => play('scrape'));
    act.tween({ targets: at, turn: Math.PI * 2, delay: skid, duration: stop - skid, ease: 'Cubic.easeOut', onUpdate: place });
    act.tween({ targets: at, lean: -16, delay: skid, duration: 90, yoyo: true, hold: 60, onUpdate: place });
    const sit = stop + 100;
    const sat = sit + 110;
    pose(stop, 'SurfBare');
    act.tween({ targets: hero, y: y - 45, delay: sit, duration: 110, ease: 'Quad.easeOut' });
    pose(sat, 'ProudBare');
    act.tween({ targets: hero, y, delay: sat, duration: 110, ease: 'Quad.easeIn' });

    // The hat comes down in its own time.
    const plop = sat + 520;
    const push = plop + 330;
    const wink = push + 230;
    act.at(hatOff, () => {
      const hat = hold('Hat', [7, 4.5], { col: 7, row: 4.5 }, 1);
      hat.drop();
      const fall = plop - hatOff;
      const [out, up] = [300, 420];
      act.tween({ targets: hat.image, x: x + 175, y: y - 130, angle: -25, duration: out, ease: 'Sine.easeOut' });
      act.tween({ targets: hat.image, y: y - 300, delay: out, duration: up, ease: 'Sine.easeInOut' });
      act.tween({ targets: hat.image, x: x + 75, angle: 15, delay: out, duration: up, ease: 'Sine.easeInOut' });
      const down = out + up;
      act.tween({ targets: hat.image, y: y - 15, delay: down, duration: fall - down, ease: 'Sine.easeIn' });
      const sway = (fall - down) / 3;
      [-45, 25, -10].forEach((dx, i) => act.tween({ targets: hat.image, x: x + dx, angle: [-16, 12, 0][i], delay: down + sway * i, duration: sway, ease: 'Sine.easeInOut' }));
      act.at(fall, () => {
        play('bump');
        hat.grab({ col: 7, row: 6.5, turn: 0 });
      });
      act.tween({ targets: hat.hand, row: 4.5, delay: push + 60 - hatOff, duration: 100, ease: 'Back.easeOut' });
      act.at(wink - hatOff, () => hat.image.setVisible(false));
    });
    pose(plop, 'Blind');
    act.tween({ targets: hero, scaleY: scale * 0.9, y: y + scale * 0.8, delay: plop, duration: 70, yoyo: true });
    pose(push, 'Push');
    act.at(push, () => play('tap'));
    pose(wink, 'Wink');
    act.at(wink, () => {
      play('shimmer');
      const glint = act.add(act.scene.add.star(x + 62, y - 38, 4, 7, 26, 0xffffff).setStrokeStyle(5, 0x2a1a50), 3);
      act.tween({ targets: glint, scale: { from: 0.2, to: 1 }, angle: 90, duration: 160, yoyo: true, onComplete: () => glint.setVisible(false) });
    });
    pose(wink + 400);

    // What the broom does, from when she gets off it until she's sitting on it again.
    function ride(broom: ReturnType<typeof hold>) {
      const { image } = broom;
      const then = (ms: number) => ms - off;
      act.tween({ targets: image, x: x + 40, duration: 170 });
      act.tween({ targets: image, y: lying, duration: 170, ease: 'Bounce.easeOut' });
      act.at(130, () => play('bump'));
      act.at(then(kick + 30), () => {
        play('smash');
        act.burst(image.x - 80, image.y, [0xfff0a8, 0xe0506a, 0x9aa2f0], 10, 100);
      });
      act.at(then(kick + 90), () => play('gust'));
      act.tween({ targets: image, x: x + 56, angle: -9, delay: then(kick + 30), duration: 50 });
      act.tween({ targets: image, x: 900, y: lying - 90, delay: then(kick + 90), duration: 330, ease: 'Quad.easeIn' });
      act.at(then(land - 330), () => image.setPosition(-190, low + 85).setAngle(0));
      act.tween({ targets: image, x: { from: -190, to: waitX }, delay: then(land - 330), duration: 330 });
      act.at(then(land), () => {
        play('block');
        broom.grab({ col: 8, row: 16.5, turn: 0 });
        act.burst(waitX, low + 85, [0xffe27a, 0xb3b7ff], 8, 90);
      });
      act.tween({ targets: broom.hand, row: 12.5, delay: then(sit), duration: 110 });
      act.at(then(sat), () => image.setVisible(false));
      // Sparks from the bristles while it flies.
      let n = 0;
      const trail = (from: number, to: number, every: number, last: number) => {
        for (let ms = from; ms < to; ms += every) {
          act.at(then(ms), () => {
            const a = image.rotation;
            spark(image.x - Math.cos(a) * 85, image.y - Math.sin(a) * 85, n++, last);
          });
        }
      };
      trail(kick + 100, kick + 400, 28, 350);
      trail(land - 260, loop, 28, 350);
      trail(loop, skid + 160, 26, 800);
      act.at(then(loop), () => play('gust'));
      act.at(then(skid + 40), () => puff(x + 95, foot - 14, 5, -90));
    }
    return wink + 480;
  },
});
