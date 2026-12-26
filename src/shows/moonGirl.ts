// Shoots a star into the archway, which draws a bunny in the night sky. One of its stars comes loose, and finds her head.
import { play } from '../sound';
import { ARCH, TITLE_PX } from '../titleArt';
import { BEHIND, defineShow, UNDER } from './stage';

const STARDUST = [0xffffff, 0x9fe8ff, 0xffe27a];
const NIGHT = [0x0b0a2a, 0x12103a, 0x1b184e, 0x262262];

// The bunny in the sky, from the middle of the arch. The first line runs round it, and the loose star is the tip of an ear.
const OUTLINE = [[0, 66], [-42, 56], [-64, 22], [-50, -12], [-66, -62], [-52, -104], [-26, -66], [-16, -22], [16, -22], [26, -66], [52, -104], [66, -62], [50, -12], [64, 22], [42, 56]];
const LOOSE = 10;
const TIPS = [5, LOOSE];
const FACE = [[-25, 12], [25, 12], [0, 34]];

export default defineShow({
  // Her usual drawing without the bow.
  base: [
    '....ww..........',
    '...wpw..........',
    '...wpw..wwW.....',
    '...wpw..wwpW....',
    'f.FwwwwwwwpW....',
    'f.FwHHhhhhWW....',
    'a.awHsssssW.....',
    'BBBwHsesesW.....',
    'bBbwhsssssW.....',
    'bBb.whsmshW.....',
    'bBbwcCcccwww....',
    'bBbwccCrrwW.....',
    '.bbwHcCrrhW.....',
    '...wHcrbrhW.....',
    '...WqRRRRRW.....',
    '.....kk.kk......',
  ],
  extra: { z: '#c8f6ff', Z: '#5fd0ff', g: '#ffd23f', G: '#fff6b8' },
  poses: {
    Hop: {
      0: '..ww............',
      1: '.wppw.www.......',
      2: '..wppwwppw......',
      3: '...wppwwppw.....',
      4: 'f.FwwwwwwwwW....',
      5: 'f.FwHHhhhhW.....',
      14: '..kkqRRRRRkk....',
      15: '................',
    },
    Listen: {
      0: '....ww..ww......',
      1: '...wpw..wpW.....',
      2: '...wpw..wpW.....',
      3: '...wpw..wpW.....',
      4: 'f.FwwwwwwwW.....',
      5: 'f.FwHHhhhhW.....',
      6: 'a.awHsesesW.....',
    },
    Turn: {
      0: '....ww....ww....',
      1: '...wpw...wpW....',
      2: '...wpw..wpW.....',
      3: '...wpw..wpW.....',
      4: 'f.FwwwwwwwW.....',
      5: 'f.FwHHhhhhW.....',
      6: 'a.awHsseseW.....',
      7: 'BBBwHsseseW.....',
    },
    Aim: {
      0: '.ww..ww.........',
      1: '.wpw.wpw........',
      2: '..wpw.wpW.......',
      3: '..wpwwwpW.......',
      4: 'f.FwwwwwwwW.....',
      5: 'f.FwHHhhhhW...ss',
      6: 'a.awHsssssW..wss',
      7: 'BBBwHkksesW.wwW.',
      8: 'bBbwhsssmhWwwW..',
      9: 'bBb.whssswwwW...',
      10: 'bBbwcCccssW.....',
      11: 'bBbwccwwwwW.....',
    },
    Loose: {
      0: '...wwwww........',
      1: '...wppppww......',
      2: 'www.wwwppw......',
      3: 'wppww..www......',
      4: '.wwwwwwwwwW.....',
      5: 'f.FwHHhhhhW...ss',
      6: 'a.awHsesesW..wss',
      7: 'BBBwHsssssW.wwW.',
      8: 'bBbwhssmshWwwW..',
      9: 'bBb.whsmswwwW...',
      10: 'ssswwCcccrW.....',
      11: 'ssbwwcCrrwW.....',
    },
    Proud: {
      0: '....ww..ww......',
      1: '...wpw..wpW.....',
      2: '...wpw..wpW.....',
      3: '...wpw..wpW.....',
      4: 'f.FwwwwwwwW.....',
      5: 'f.FwHHhhhhW.....',
      6: 'a.awHsssssW.....',
      7: 'BBBwHkkskkW.....',
      8: 'bBbwhpssspW.....',
      9: 'bBb.whmmmhW.....',
      10: 'bBwwwcCccwwww...',
      11: 'bww.HccCrh..ww..',
      12: '.wwssccCrssww...',
    },
    // Her ears have noticed. She hasn't.
    Notice: {
      0: '......www..www..',
      1: '.....wppw.wppW..',
      2: '....wpww.wpWW...',
      3: '...wpw..wpW.....',
      4: 'f.FwwwwwwwW.....',
      5: 'f.FwHHhhhhW.....',
      6: 'a.awHsssssW.....',
      7: 'BBBwHkkskkW.....',
      8: 'bBbwhpssspW.....',
      9: 'bBb.whmmmhW.....',
      10: 'bBwwwcCccwwww...',
      11: 'bww.HccCrh..ww..',
      12: '.wwssccCrssww...',
    },
    Oh: {
      0: '......www..www..',
      1: '.....wppw.wppW..',
      2: '....wpww.wpWW...',
      3: '...wpw..wpW.....',
      4: 'f.FwwwwwwwW.....',
      5: 'f.FwHHehehW.....',
      6: 'a.awHsesesW.....',
      7: 'BBBwHsssssW.....',
      8: 'bBbwhssmmsW.....',
      9: 'bBb.whsmmhW.....',
      10: 'bBwwwcCccwwww...',
      11: 'bww.HccCrh..ww..',
      12: '.wwssccCrssww...',
    },
    Bonk: [
      '................',
      '................',
      '................',
      '................',
      'wwww......wwww..',
      'wpppw....wpppW..',
      '.wwwwwwwwwwwW...',
      'f.FwHHhhhhW.....',
      'a.awHksssksW....',
      'BBBwhskskhW.....',
      'bBb.wksmskW.....',
      'bBbwcCcccwWww...',
      'bBwwccCrrhW.ss..',
      '.sswHcCrrhW.....',
      '...WqRRRRRW.....',
      '....kk...kk.....',
    ],
    Flop: {
      0: '................',
      1: '................',
      2: '................',
      3: '....wwwwww......',
      4: '..wwwwwwwwww....',
      5: '.wpwHHhhhhWpw...',
      6: '.wpwHsssssWpw...',
      7: 'BwpwHsesesWpW...',
      8: 'bwpwhsssssWpW...',
      9: 'bwwwwhsmshWWW...',
      10: 'bBbwcCccccW.....',
      11: 'bBbwwcCrrww.....',
      12: '.bbwwcCrrwW.....',
      13: '...ssRrbrss.....',
    },
    Reach: [
      '................',
      '................',
      '................',
      '................',
      '....wwwwww......',
      '..wwwwwwwwww....',
      '.wpwHHhhhhWpw...',
      '.wpwHsssssWpw...',
      'awpwHsseseWpW...',
      'BwpwhsssssWpW...',
      'bwwwwhssmhWWW...',
      'bBbwcCccccwwww..',
      'bBbwccCrrhW.wws.',
      '.bbwHcrbrhW..ss.',
      '...WqRRRRRW.....',
      '....kkk.kkk.....',
    ],
    Look: {
      0: '................',
      1: '.........ww.....',
      2: '........wpW.....',
      3: '....wwwwwpW.....',
      4: '..wwwwwwwwW.....',
      5: '.wpwHHhhhhW.....',
      6: '.wpwHsssssW.....',
      7: 'BwpwHsseseW.....',
      8: 'bwpwhsssssW.g...',
      9: 'bwwwwhsmshWgGg..',
      10: 'bBbwcCcccggGGGgg',
      11: 'bBbwccCrwwgGGGg.',
      12: '.bbwHcCrwssgGsss',
      13: '...wHcrbrhg...g.',
    },
    Hug: {
      0: '....ww..ww......',
      1: '...wpw..wpW.....',
      2: '...wpw..wpW.....',
      3: '...wpw..wpW.....',
      4: 'f.FwwwwwwwW.....',
      5: 'f.FwHHhhhhW.....',
      6: 'a.awHsssssW.....',
      7: 'BBBwHkkskkW.....',
      8: 'bBbwhpsmspW.....',
      9: 'bBb.whsgshW.....',
      10: 'bBbwccgGgccW....',
      11: 'bBbwggGGGggW....',
      12: '.bbwwssGsswW....',
      13: '...wHggGggh.....',
      14: '...WqgRRRgRW....',
    },
    Snuggle: {
      0: '...ww....ww.....',
      1: '..wpw....wpW....',
      2: '..wpw....wpW....',
      3: '...wpw..wpW.....',
      4: 'f.FwwwwwwwW.....',
      5: 'f.FwHHhhhhW.....',
      6: 'a.awHsssssW.....',
      7: 'BBBwHkkskkW.....',
      8: 'bBbwhpsmspW.....',
      9: 'bBb.whsgshW.....',
      10: 'bBbwccgGgccW....',
      11: 'bBbwggGGGggW....',
      12: '.bbwwssGsswW....',
      13: '...wHggGggh.....',
      14: '...WqgRRRgRW....',
    },
  },
  held: {
    // In the same place as in her usual drawing, with the hand that holds it.
    Bow: [
      '..........yy....',
      '............yYY.',
      '............xyYY',
      '............x.YY',
      '............x.yY',
      '............x.yY',
      '............x.yY',
      '............x.yY',
      '............x.yY',
      '............x.yY',
      '............ssyY',
      '............x.yY',
      '............x.YY',
      '............xyYY',
      '............yYY.',
      '..........yy....',
    ],
    Slung: [
      '..........yy....',
      '............yYY.',
      '............xyYY',
      '............x.YY',
      '............x.yY',
      '............x.yY',
      '............x.yY',
      '............x.yY',
      '............x.yY',
      '............x.yY',
      '............x.yY',
      '............x.yY',
      '............x.YY',
      '............xyYY',
      '............yYY.',
      '..........yy....',
    ],
    // Held out to shoot, the string turned to moonlight.
    Lit: [
      '.................',
      '........yy.......',
      '........zyYY.....',
      '........z.yYY....',
      '........z..yYY...',
      '........z...yY...',
      '........z...yYY..',
      '........z....yY..',
      '........z...ssY..',
      '........z....yY..',
      '........z...yYY..',
      '........z...yY...',
      '........z..yYY...',
      '........z.yYY....',
      '........zyYY.....',
      '........yy.......',
      '.................',
    ],
    Drawn: [
      '.................',
      '.................',
      '......yyy........',
      '......zyYYY......',
      '.....z...yYY.....',
      '.....z....yYY....',
      '....z......yYY...',
      '....z.......yY...',
      '...z........ssY..',
      '....z.......yY...',
      '....z......yYY...',
      '.....z....yYY....',
      '.....z...yYY.....',
      '......zyYYY......',
      '......yyy........',
      '.................',
      '.................',
    ],
  },
  things: {
    // A star for a point.
    arrow: {
      finish: 'outline',
      palette: { z: '#c8f6ff', Z: '#4aa8f0', w: '#ffffff', g: '#ffe27a' },
      rows: [
        '.................',
        '.................',
        '.................',
        '.................',
        '.................',
        '.............g...',
        '.............g...',
        'Zz..........gwg..',
        '.Zzzzzzzzzggwwwgg',
        'Zz..........gwg..',
        '.............g...',
        '.............g...',
        '.................',
        '.................',
        '.................',
        '.................',
        '.................',
      ],
    },
    // The star as she holds it, laid over the poses that have it, so that it stays gold when she's in starlight.
    offered: {
      finish: 'none',
      palette: { g: '#ffd23f', G: '#fff6b8' },
      rows: [
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '............g...',
        '...........gGg..',
        '.........ggGGGgg',
        '..........gGGGg.',
        '...........gG...',
        '..........g...g.',
        '................',
        '................',
      ],
    },
    hugged: {
      finish: 'none',
      palette: { g: '#ffd23f', G: '#fff6b8' },
      rows: [
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '.......g........',
        '......gGg.......',
        '....ggGGGgg.....',
        '.......G........',
        '.....ggGgg......',
        '.....g...g......',
        '................',
      ],
    },
    star: {
      finish: 'outline',
      palette: { g: '#ffd23f', G: '#fff6b8' },
      rows: ['...g...', '..gGg..', 'ggGGGgg', '.gGGGg.', '.ggGgg.', '.g...g.', '.......'],
    },
  },
  play({ act, hero, x, y, scale, foot, plain, pose, hold, swap, thing }) {
    const { scene } = act;
    const shotX = x - 185; // she shoots from beside the arch
    const [skyX, skyY] = [ARCH.x * TITLE_PX, ARCH.y * TITLE_PX - 14];

    // In she hops, bow in hand.
    const from = -50;
    const hop = 210;
    const bow = hold('Bow', [13, 10.5], { col: 13, row: 10.5 });
    hero.setX(from);
    for (let i = 0; i < 3; i++) {
      const ms = i * (hop + 20);
      pose(ms, 'Hop');
      act.at(ms, () => play('step', i / 3));
      act.tween({ targets: hero, x: from + ((shotX - from) * (i + 1)) / 3, delay: ms, duration: hop });
      act.tween({ targets: hero, y: y - 64, delay: ms, duration: hop / 2, yoyo: true, ease: 'Quad.easeOut' });
    }
    // What was that? Both ears up.
    const listen = 3 * (hop + 20);
    pose(listen, 'Listen');
    act.tween({ targets: hero, scaleY: scale * 1.1, y: y - scale * 0.8, delay: listen, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
    pose(listen + 230, 'Turn');
    act.at(listen + 230, () => play('tap'));

    // She draws, and holds her breath.
    const draw = listen + 420;
    const AIM = -45;
    const dir = { x: Math.cos((AIM * Math.PI) / 180), y: Math.sin((AIM * Math.PI) / 180) };
    pose(draw, 'Aim');
    const glow = act.light(0, 0, 130, 0x6fd8ff, 0, 1);
    const arrow = thing('arrow', 0, 0, scale * 0.8, 1).setVisible(false);
    const pull = { back: 0 }; // how far the string is drawn, in her pixels
    let nocked = true;
    act.each(() => {
      if (!nocked) return;
      const { x: bx, y: by } = bow.image;
      arrow.setPosition(bx + dir.x * (3.5 - pull.back) * scale, by + dir.y * (3.5 - pull.back) * scale).setAngle(AIM);
      glow.setPosition(bx - dir.x * 30, by - dir.y * 30);
    });
    act.at(draw, () => {
      swap(bow, 'Lit');
      bow.image.setOrigin(14 / 19, 0.5).setDepth(hero.depth - 0.1);
      bow.grab({ col: 15.8, row: 5.8, turn: -10 });
      act.tween({ targets: bow.hand, turn: AIM, duration: 130, ease: 'Back.easeOut' });
      act.tween({ targets: glow, alpha: 0.5, duration: 500 });
      play('charge');
    });
    act.at(draw + 150, () => arrow.setVisible(true));
    act.at(draw + 260, () => swap(bow, 'Drawn'));
    act.tween({ targets: pull, back: 4, delay: draw + 170, duration: 180, ease: 'Sine.easeOut' });
    act.tween({ targets: hero, angle: -5, delay: draw + 170, duration: 200, ease: 'Sine.easeOut' });
    act.tween({ targets: hero, x: shotX - 3, delay: draw + 450, duration: 40, yoyo: true, repeat: 2 });

    // Loose!
    const shot = draw + 740;
    const burst = shot + 260;
    pose(shot, 'Loose');
    act.at(shot, () => {
      nocked = false;
      swap(bow, 'Lit');
      play('arrow');
      play('flare');
      act.tween({ targets: arrow, x: skyX, y: skyY, scale: scale * 0.55, duration: 260 });
      act.tween({ targets: glow, x: skyX, y: skyY, duration: 260 });
      act.tween({ targets: bow.hand, turn: { from: AIM + 14, to: AIM }, duration: 260, ease: 'Back.easeOut' });
    });
    act.tween({ targets: hero, x: shotX - 16, angle: -9, delay: shot, duration: 90, ease: 'Quad.easeOut' });
    act.tween({ targets: hero, x: shotX, angle: 0, delay: shot + 260, duration: 200, ease: 'Sine.easeInOut' });
    for (let ms = shot + 20; ms < burst; ms += 16) {
      act.at(ms, () => {
        const dust = act.add(scene.add.star(arrow.x - dir.x * 50 + Math.random() * 30 - 15, arrow.y - dir.y * 50 + Math.random() * 30 - 15, 4, 4, 13, STARDUST[ms % 3]).setStrokeStyle(3, 0x1a1030), 0.5);
        act.tween({ targets: dust, y: dust.y + 60, angle: 140, alpha: 0, duration: 700, ease: 'Sine.easeIn' });
      });
    }

    // Night falls in the arch, from where it burst.
    const sky = act.add(scene.add.graphics(), UNDER);
    const dark = { reach: 0, alpha: 1 };
    const paint = () => {
      sky.clear();
      const inside = ARCH.r * TITLE_PX;
      for (let row = skyY - 150; row < skyY + 190; row += TITLE_PX) {
        const up = ARCH.y * TITLE_PX - row - 2;
        const wide = Math.min(up > 0 ? Math.sqrt(Math.max(0, inside ** 2 - up ** 2)) : inside, Math.sqrt(Math.max(0, dark.reach ** 2 - (row - skyY) ** 2)));
        const w = Math.floor(wide / TITLE_PX) * TITLE_PX;
        const low = Math.max(0, (row - skyY - 80) / 110); // it thins out towards the floor
        if (w) sky.fillStyle(NIGHT[Math.min(3, Math.max(0, Math.floor((row - skyY + 110) / 60)))], 0.94 * (1 - low) * dark.alpha).fillRect(skyX - w, row, w * 2, TITLE_PX);
      }
    };
    act.tween({ targets: dark, reach: 250, delay: burst, duration: 380, ease: 'Cubic.easeOut', onUpdate: paint });
    act.at(burst, () => {
      arrow.setVisible(false);
      play('shimmer');
      act.burst(skyX, skyY, STARDUST, 18, 170);
      act.tween({ targets: glow, alpha: 0, duration: 400 });
    });

    // She lowers the bow to watch.
    pose(burst + 330, 'Turn');
    act.at(burst + 330, () => {
      swap(bow, 'Bow');
      bow.image.setOrigin(14 / 18, 11.5 / 18).setDepth(hero.depth + 0.1);
      bow.grab({ col: 13, row: 10.5, turn: 0 });
    });

    // And the stars come out, one after another.
    const spark = (px: number, py: number, size: number, color = 0xfff6c8) => act.add(scene.add.star(skyX + px, skyY + py, 4, size * 0.4, size, color).setScale(0), BEHIND);
    const link = (a: number[], b: number[]) =>
      act.add(scene.add.rectangle(skyX + a[0], skyY + a[1], Math.hypot(b[0] - a[0], b[1] - a[1]), 6, 0x7fc4ff).setOrigin(0, 0.5).setRotation(Math.atan2(b[1] - a[1], b[0] - a[0])).setScale(0, 1), BEHIND - 0.1);
    const start = burst + 130;
    const each = 42;
    const corners = OUTLINE.map(([px, py], i) => spark(px, py, TIPS.includes(i) ? 17 : 10));
    const lines = OUTLINE.map((p, i) => link(p, OUTLINE[(i + 1) % OUTLINE.length]));
    corners.forEach((s, i) => {
      act.tween({ targets: s, scale: 1, delay: start + i * each, duration: 160, ease: 'Back.easeOut' });
      act.tween({ targets: lines[i], scaleX: 1, delay: start + i * each, duration: each });
      if (i % 2 === 0) act.at(start + i * each, () => play('firefly', i / 1.5));
    });
    const face = FACE.map(([px, py], i) => spark(px, py, i < 2 ? 20 : 13, i < 2 ? 0xffffff : 0xff8fb0));
    const done = start + OUTLINE.length * each;
    act.tween({ targets: face, scale: 1, delay: done, duration: 220, ease: 'Back.easeOut' });
    act.at(done, () => play('orb'));

    // Under it she goes. Hers, all hers.
    const proud = done + 60;
    const slung = () => {
      swap(bow, 'Slung');
      bow.image.setOrigin(15 / 18, 0.5).setDepth(hero.depth - 0.1);
      bow.grab({ col: 13, row: 7.5, turn: 28 });
    };
    pose(proud - 40, 'Hop');
    act.at(proud - 40, () => {
      slung();
      play('step', 0);
    });
    act.tween({ targets: hero, x, delay: proud - 40, duration: 260 });
    act.tween({ targets: hero, y: y - 50, delay: proud - 40, duration: 130, yoyo: true, ease: 'Quad.easeOut' });
    const stand = proud + 220;
    pose(stand, 'Proud');
    act.at(stand, () => play('cheer'));
    act.tween({ targets: hero, scaleY: scale * 1.06, y: y - scale * 0.48, delay: stand, duration: 140, yoyo: true, ease: 'Sine.easeOut' });

    // One of them wobbles, and lets go.
    const loose = stand + 320;
    const tip = corners[LOOSE];
    act.tween({ targets: tip, angle: { from: -25, to: 25 }, scale: 1.5, delay: loose - 200, duration: 50, yoyo: true, repeat: 1 });
    const star = thing('star', tip.x, tip.y, 4, 3).setVisible(false);
    act.at(loose, () => {
      play('snap');
      tip.setVisible(false);
      star.setVisible(true);
      act.tween({ targets: [lines[LOOSE - 1], lines[LOOSE]], alpha: 0, duration: 200 });
    });
    const bonk = loose + 560;
    const head = y - 4.5 * scale;
    act.tween({ targets: star, x: x - 5, y: head - 25, scale, delay: loose, duration: 560, ease: 'Quad.easeIn' });
    act.tween({ targets: star, angle: 360, delay: loose, duration: 560 });
    pose(loose + 170, 'Notice');
    pose(loose + 400, 'Oh');

    // Bonk.
    const rest = { x: x + 95, y: foot - 28 };
    pose(bonk, 'Bonk');
    act.at(bonk, () => {
      play('bump');
      act.burst(x, head - 20, STARDUST, 9, 110);
    });
    act.tween({ targets: hero, scaleY: scale * 0.86, y: y + scale * 1.12, delay: bonk, duration: 80, yoyo: true, ease: 'Quad.easeOut' });
    act.tween({ targets: star, x: rest.x, delay: bonk, duration: 380 });
    act.tween({ targets: star, y: head - 95, delay: bonk, duration: 150, ease: 'Quad.easeOut' });
    act.tween({ targets: star, y: rest.y, delay: bonk + 150, duration: 230, ease: 'Quad.easeIn' });
    act.tween({ targets: star, angle: 720, delay: bonk, duration: 380 });
    act.at(bonk + 380, () => play('tap'));
    const flop = bonk + 230;
    pose(flop, 'Flop');
    act.at(flop + 60, () => play('huff'));

    // It's only little. She picks it up.
    const reach = flop + 400;
    pose(reach, 'Reach');
    const look = reach + 220;
    pose(look, 'Look');
    act.at(look, () => {
      star.setVisible(false);
      play('key');
    });
    act.tween({ targets: hero, y: y - 10, delay: look, duration: 90, yoyo: true });
    const hug = look + 320;
    const offered = thing('offered', x, y).setVisible(false);
    const hugged = thing('hugged', x, y).setVisible(false);
    act.each(() => {
      for (const s of [offered, hugged]) s.setPosition(hero.x, hero.y).setScale(hero.scaleX, hero.scaleY).setAngle(hero.angle);
    });
    act.at(look, () => offered.setVisible(true));
    act.at(hug, () => {
      offered.setVisible(false);
      hugged.setVisible(true);
    });
    act.at(hug, () => play('heal'));
    for (let i = 0; i < 4; i++) {
      pose(hug + i * 150, i % 2 ? 'Snuggle' : 'Hug');
      act.tween({ targets: hero, angle: i % 2 ? 4 : -4, delay: hug + i * 150, duration: 135, ease: 'Sine.easeInOut' });
    }
    const warm = act.light(x, y + 30, 150, 0xffd23f, 0, 1);
    act.tween({ targets: warm, alpha: 0.25, delay: hug, duration: 300, yoyo: true, hold: 100 });

    // The sky clears, and the star goes in with her arrows.
    const end = hug + 600;
    const fading = [sky, ...corners, ...lines.filter((_, i) => i !== LOOSE && i !== LOOSE - 1), ...face];
    act.tween({ targets: fading, alpha: 0, delay: hug + 100, duration: 500 });
    pose(end);
    act.at(end, () => {
      bow.image.setVisible(false);
      hugged.setVisible(false);
      star.setVisible(true).setPosition(x, y + 20).setAngle(0);
      play(plain ? 'gold' : 'shimmer');
    });
    act.tween({ targets: hero, angle: 0, delay: end, duration: 90 });
    act.tween({ targets: star, x: x - 6.5 * scale, delay: end, duration: 260 });
    act.tween({ targets: star, y: y - 90, delay: end, duration: 130, ease: 'Quad.easeOut' });
    act.tween({ targets: star, y: y - 30, scale: 3, delay: end + 130, duration: 130, ease: 'Quad.easeIn' });
    act.at(end + 260, () => {
      star.setVisible(false);
      act.burst(x - 6.5 * scale, y - 35, STARDUST, 6, 60);
    });
    return end + 400;
  },
});
