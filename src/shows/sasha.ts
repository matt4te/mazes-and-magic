// Opens wide for the first bite of the day, and a rat runs off with it. One potato, one kick off the wall, and lunch comes back by air.
import { shake } from '../juice';
import { play } from '../sound';
import { SPRITES } from '../sprites';
import { BEHIND, defineShow } from './stage';

const CRUST = [0xf0b768, 0xd08a3e, 0xfff0cc];
const DUST = [0xcfc8bd, 0x8a8496];

export default defineShow({
  // Her usual drawing without the loaf in her hand.
  base: [
    '.Bb...PPppp.....',
    '.BWb.PPpppppp...',
    '..BbPPpppppppp..',
    '..BWpPppppppppp.',
    '..Bbpppsspsspp..',
    '.nnnpqsssssssq..',
    'nNNnpqsesssesq..',
    'nNNnpqsesssesq..',
    'nNNnPpsssmmss...',
    'nnnnpPgGGGGgg...',
    'nNNnqpaAAaadAd..',
    'nNNnPpaAaaadCs..',
    '.nnnqpDyDDyD.s..',
    '....y.CCcCcc....',
    '......cc..cc....',
    '......kk..kkk...',
  ],
  poses: {
    // The loaf in both hands, eyes shut, and as wide as it goes.
    Wide: {
      6: 'nNNnpqsesssesq..',
      7: 'nNNnpqessesseq..',
      8: 'nNNnPpsooooos...',
      9: 'nnnnpPsoooooCss.',
      10: 'nNNnqpgGGGggCCs.',
      11: 'nNNnPpaAAaad....',
      12: '.nnnqpDyDDyD....',
    },
    // Teeth on nothing.
    Snap: {
      6: 'nNNnpqsesssesq..',
      7: 'nNNnpqessesseq..',
      8: 'nNNnPpswwwwws...',
      9: 'nnnnpPgGGGGgCss.',
      10: 'nNNnqpaAAaadCCs.',
      12: '.nnnqpDyDDyD....',
    },
    Huh: {
      6: 'nNNnpqwwsswwsq..',
      7: 'nNNnpqwessewsq..',
      8: 'nNNnPpsssoos....',
      9: 'nnnnpPgGGGGgCss.',
      10: 'nNNnqpaAAaadCCs.',
      12: '.nnnqpDyDDyD....',
    },
    // She has made up her mind.
    Glare: {
      5: '.nnnpqqqsssqqq..',
      6: 'nNNnpqsqqsqqsq..',
      7: 'nNNnpqsesssesq..',
      8: 'nNNnPpssmmmss...',
      10: 'nNNnqpaAAaadCss.',
      11: 'nNNnPpaAaaad....',
      12: '.nnnqpDyDDyD....',
    },
    Kick: [
      '.Bb..PPppp......',
      '.BWbPPpppppp....',
      '..BPPpppppppp...',
      '..BpPppppppppp..',
      '..bpppsspsspp...',
      '.nnpqsqqsqqsq...',
      'nNNpqsesssesq...',
      'nNNpqsesssesq...',
      'nNNPpsswwwss....',
      'nnnpPgGGGGg.....',
      'nNsCpaAAaadCs...',
      'nNNPpaAaaadC..kk',
      '.nnqpDyDDyDcCckk',
      '...y.CCcCccCc.k.',
      '.....cc.........',
      '.....kkk........',
    ],
    // Watching it come down.
    Await: {
      6: 'nNNnpqeqsseqsq..',
      7: 'nNNnpqsssssssq..',
      8: 'nNNnPpsooooos...',
      9: 'nnnnpPsoooos....',
      10: 'nNNnqpgGGGgg....',
      11: 'nNNsCCaAAaCCs...',
    },
    // Got it. With no hands.
    Full: {
      6: 'nNNnpqsesssesq..',
      7: 'nNNnpqessesseq..',
      8: 'nNNnPSBBWBBWBB..',
      9: 'nnnnpPbbWbbWbbb.',
      10: 'nNNnqpgGGGgg....',
      11: 'nNNsCCaAAaCCs...',
    },
    ChewA: {
      6: 'nNNnpqqqsssqqq..',
      7: 'nNNnpSSsssssSSs.',
      8: 'nNNnPSSsmmmsSSs.',
      9: 'nnnnpPgGGGGggs..',
    },
    ChewB: {
      6: 'nNNnpqqqsssqqq..',
      7: 'nNNnpqsssssssq..',
      8: 'nNNnPSSSsmsSSSs.',
      9: 'nnnnpPSSsssSSs..',
      10: 'nNNnqpgGGGGgC...',
    },
  },
  held: {
    // Held by the middle.
    Loaf: [
      '...........',
      '...........',
      '...........',
      '..BBBBBBB..',
      '.BBWBBWBBb.',
      'BBbWbbWbbbb',
      '.bbbbbbbbb.',
      '...........',
      '...........',
      '...........',
      '...........',
    ],
    // What's left of it.
    Heel: [
      '.........',
      '.........',
      '..BBB....',
      '.BBWWW...',
      '.BbWWw...',
      '..bbWW...',
      '.........',
      '.........',
      '.........',
    ],
  },
  things: { Rat: SPRITES.rat, Potato: SPRITES.potato },
  play({ act, hero, x, y, scale, foot, pose, hold, swap, thing }) {
    const { scene } = act;
    const RAT = 7; // its scale
    const ratY = foot - 6 * RAT;
    const ratX = x + 205; // where it stops to eat
    const MOUTH = { x: x + 15, y: y + 8 };

    // Up comes the loaf. She doesn't look left.
    const loaf = hold('Loaf', [5.5, 5.5], { col: 13, row: 12.5, turn: -20 }, 0.5);
    pose(0, 'Wide');
    play('sniff');
    act.tween({ targets: loaf.hand, row: 9.4, col: 14, turn: -6, duration: 380, ease: 'Sine.easeOut' });
    act.tween({ targets: hero, angle: -7, duration: 380, ease: 'Sine.easeOut' });

    const rat = thing('Rat', -70, ratY, RAT, BEHIND);
    const run = { bob: 0, on: true };
    act.tween({ targets: run, bob: 8, duration: 55, yoyo: true, repeat: -1 });
    const snatch = 520;
    const land = snatch + 260;
    act.tween({ targets: rat, x: x + 55, duration: snatch });
    act.tween({ targets: rat, y: y + 5, angle: -25, delay: snatch - 170, duration: 170, ease: 'Quad.easeOut' });
    let carried = false; // the loaf is in its teeth
    act.each(() => {
      if (run.on) rat.setOrigin(0.5, 0.5 + run.bob / 160);
      if (carried) loaf.image.setPosition(rat.x + (rat.flipX ? -48 : 48), rat.y + 14).setAngle(rat.angle);
    });
    act.at(snatch, () => {
      play('snatch');
      loaf.drop();
      loaf.image.setDepth(hero.depth + 1);
      rat.setDepth(hero.depth + 0.8);
      carried = true;
    });
    pose(snatch + 40, 'Snap');
    act.at(snatch + 40, () => play('snap'));
    act.tween({ targets: hero, angle: 8, delay: snatch, duration: 70, ease: 'Quad.easeIn' });
    act.tween({ targets: rat, x: ratX, delay: snatch, duration: 260 });
    act.tween({ targets: rat, y: ratY, angle: 0, delay: snatch, duration: 260, ease: 'Quad.easeIn' });
    act.at(land, () => {
      play('step', 0);
      run.on = false;
      rat.setOrigin(0.5);
      act.burst(ratX, foot - 6, DUST, 6, 60);
    });

    // It tasted of nothing. Oh.
    pose(land + 180, 'Huh');
    act.at(land + 180, () => play('tick'));
    act.tween({ targets: hero, angle: 0, delay: land + 180, duration: 90 });
    const nibble = land + 330;
    act.at(nibble, () => rat.setFlipX(true));
    for (let i = 0; i < 4; i++) {
      act.tween({ targets: rat, angle: 6, delay: nibble + 100 + i * 210, duration: 70, yoyo: true });
      act.at(nibble + 100 + i * 210, () => {
        if (i % 2 === 0) play('munch');
        act.burst(rat.x - 50, rat.y + 20, CRUST, 4, 50);
      });
    }

    // Her stomach decides.
    const cross = land + 720;
    pose(cross, 'Glare');
    act.at(cross, () => {
      play('growl');
      shake(scene, 160, 0.005);
    });
    act.tween({ targets: hero, x: x + 4, delay: cross, duration: 35, yoyo: true, repeat: 5 });

    // A potato, over the shoulder and off the boot.
    const toss = cross + 430;
    const kick = toss + 400;
    const [kickX, kickY] = [x + 85, foot - 45];
    const [wallX, wallY] = [x + 325, foot - 250];
    const spud = thing('Potato', x - 65, y - 20, 5, BEHIND).setAlpha(0);
    act.at(toss, () => {
      play('pounce');
      spud.setAlpha(1);
    });
    act.tween({ targets: hero, scaleY: scale * 0.92, y: y + scale * 0.64, delay: toss, duration: 70, yoyo: true });
    act.tween({ targets: spud, x: kickX, angle: 300, delay: toss, duration: 400 });
    act.tween({ targets: spud, y: y - 165, delay: toss, duration: 190, ease: 'Quad.easeOut', onComplete: () => spud.setDepth(hero.depth + 1) });
    act.tween({ targets: spud, y: kickY, delay: toss + 190, duration: 210, ease: 'Quad.easeIn' });
    pose(kick - 30, 'Kick');
    act.tween({ targets: hero, angle: -12, delay: kick - 30, duration: 60 });
    act.at(kick, () => {
      play('smash');
      act.burst(kickX, kickY, [0xffffff, 0xffe27a], 8, 90);
    });
    const wall = kick + 150;
    const hit = wall + 140;
    act.tween({ targets: spud, x: wallX, y: wallY, angle: 700, delay: kick, duration: 150 });
    act.at(wall, () => {
      play('bump');
      shake(scene, 120, 0.01);
      act.burst(wallX + 15, wallY, DUST, 12, 120);
    });
    act.tween({ targets: spud, x: ratX + 45, y: ratY - 5, angle: 300, delay: wall, duration: 140 });

    // The rat lets go.
    const caught = hit + 640;
    act.at(hit, () => {
      play('squeal');
      carried = false;
      act.burst(ratX + 30, ratY, [0xffffff, 0xffe27a, 0xff8a9a], 12, 130);
    });
    act.tween({ targets: rat, y: ratY - 70, angle: 360, delay: hit, duration: 170, yoyo: true, ease: 'Quad.easeOut', onComplete: () => rat.setAngle(0) });
    act.tween({ targets: spud, x: ratX + 90, delay: hit, duration: 380, angle: 540 });
    act.tween({ targets: spud, y: ratY - 60, delay: hit, duration: 170, ease: 'Quad.easeOut' });
    act.tween({ targets: spud, y: foot - 30, delay: hit + 170, duration: 210, ease: 'Bounce.easeOut' });
    act.tween({ targets: loaf.image, x: MOUTH.x, delay: hit, duration: caught - hit });
    act.tween({ targets: loaf.image, angle: -720, delay: hit, duration: caught - hit });
    act.tween({ targets: loaf.image, y: y - 215, delay: hit, duration: 330, ease: 'Quad.easeOut' });
    act.tween({ targets: loaf.image, y: MOUTH.y, delay: hit + 330, duration: caught - hit - 330, ease: 'Quad.easeIn' });
    pose(hit + 110, 'Await');
    act.tween({ targets: hero, angle: -9, delay: hit + 110, duration: 120 });

    // Lunch.
    pose(caught, 'Full');
    act.at(caught, () => {
      play('snap');
      loaf.image.setVisible(false);
      hero.setAngle(0);
      act.burst(MOUTH.x, MOUTH.y, CRUST, 12, 120);
    });
    act.tween({ targets: hero, scaleY: scale * 0.88, y: y + scale * 0.96, delay: caught, duration: 80, yoyo: true });
    const chew = caught + 520;
    act.at(chew, () => {
      swap(loaf, 'Heel');
      loaf.image.setOrigin(0.5).setVisible(true);
      loaf.grab({ col: 14.2, row: 11.6, turn: 0 });
    });
    for (let i = 0; i < 6; i++) pose(chew + i * 150, i % 2 ? 'ChewB' : 'ChewA');
    for (const ms of [0, 450]) act.at(chew + ms, () => play('munch'));

    // The rat looks at what it got. Fair enough.
    act.at(caught + 150, () => rat.setFlipX(false));
    act.at(caught + 420, () => (run.on = true));
    act.tween({ targets: [rat, spud], x: '+=330', delay: caught + 420, duration: 900, ease: 'Sine.easeIn' });
    act.tween({ targets: spud, angle: '+=540', delay: caught + 420, duration: 900, ease: 'Sine.easeIn' });

    const end = chew + 900;
    pose(end);
    act.at(end, () => {
      play('giggle');
      loaf.image.setVisible(false);
    });
    act.tween({ targets: hero, y: y - 18, delay: end, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
    return end + 220;
  },
});
