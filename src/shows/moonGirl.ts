// Sitka: one perfect shot draws a stag in the night sky. While she's busy being proud of it, he leans down and takes her hood.
import { play } from '../sound';
import { ARCH, TITLE_PX } from '../titleArt';
import { BEHIND, defineShow, UNDER } from './stage';

const STARDUST = [0xffffff, 0xcfe0f8, 0xa9b8d0];
const NIGHT = [0x0b0a2a, 0x12103a, 0x1b184e, 0x262262];

// The stag, seen from the front, from the middle of the arch. It's drawn from his nose up to the ends of his antlers, both sides at once.
const NOSE = { x: 0, y: 40 };
const SIDE = [[13, 46], [20, 18], [29, -12], [14, -24], [24, -48], [46, -62], [54, -94]]; // chin, cheek, brow, antler
const BRANCHES = [[2, [62, -22]], [4, [14, -80]], [5, [74, -68]]] as [number, number[]][]; // an ear and two tines, and which star each hangs from
const EYE = [14, -4];

export default defineShow({
  // Her usual drawing without the bow.
  base: [
    '....ggg.........',
    '...gGGGg........',
    '..gGGGGGg.......',
    'f.gGGGNNGg......',
    'f.gGhhhNNg......',
    'BfgGhssssg......',
    'BBgGsesesg......',
    '.BgGhssssg......',
    '..ggGsmsgg......',
    '.ggGtNNtssss....',
    '.gGgtTtttg......',
    '.gGgtTtttg......',
    '.gGgbbYbbg......',
    'ggGgtTttTg......',
    'gGGg.l.lg.......',
    '....kk.kk.......',
  ],
  extra: { H: '#5c4560', z: '#c8f6ff' },
  poses: {
    Stride: { 13: 'ggGgtTttTgg.....', 14: 'gGGgll..llg.....', 15: '...kk....kk.....' },
    // Low and quiet.
    Stalk: [
      '................',
      '................',
      '................',
      '................',
      '.....ggg........',
      '....gGGGgg......',
      'f..gGGGNNGg.....',
      'fBgGGhhhNNg.....',
      '.BBgGhssssg.....',
      '..BgGsesesg.....',
      '.ggGghssssgg....',
      'gGGgGtsmsssss...',
      'gGgttTttTg......',
      'gGgbbbYbbg......',
      '.gg.ll...ll.....',
      '...kk.....kk....',
    ],
    Creep: [
      '................',
      '................',
      '................',
      '................',
      '.....ggg........',
      '....gGGGgg......',
      'f..gGGGNNGg.....',
      'fBgGGhhhNNg.....',
      '.BBgGhssssg.....',
      '..BgGsesesg.....',
      '.ggGghssssgg....',
      'gGGgGtsmsssss...',
      'gGgttTttTg......',
      'gGgbbbYbbg......',
      '.gg..llll.......',
      '.....kkkk.......',
    ],
    // One eye shut.
    Aim: {
      5: 'BfgGhssssg....ss',
      6: 'BBgGsksesg...sss',
      7: '.BgGhssssg..ss..',
      8: '..ssGsmsgg.ss...',
      9: '.gsstNNttss.....',
    },
    Loose: {
      0: '..ggg...........',
      1: '.gGGGgg.........',
      2: '.gGGGGGg........',
      3: 'fggGGGNNGg......',
      5: 'BfgGhssssg....ss',
      6: 'BBgGsesesg...sss',
      7: '.BgGhssssg..ss..',
      8: '..ggGsmsgg.ss...',
      9: '.ggGtNNttss.....',
      10: 'sssgtTtttg......',
    },
    // Hands on her hips, eyes shut.
    Proud: {
      6: 'BBgGsksksg......',
      8: '..ggGmmmgg......',
      9: '.ggGtNNttsg.....',
      10: '.gGgtTtttgss....',
      11: '.gGgtTtttg.ss...',
      12: '.gGgbbYbbsss....',
    },
    // Something has her by the hood.
    Oh: {
      0: '.....gg.........',
      1: '....gGGg........',
      4: 'f.gGhhhNNg......',
      5: 'BfgGsesesg......',
      6: 'BBgGsssssg......',
      8: '..ggGmmsgg......',
      9: '.gsstNNttss.....',
      10: '.gGgtTtttg.s....',
    },
    // Without it.
    Bare: [
      '................',
      '....hhhhh.......',
      '...hHHhhhh......',
      'f..hHhhhhhh.....',
      'f..hhhhhhhh.....',
      'Bf.hhssssh......',
      'BB.hsesesh......',
      '.B.hhssssh......',
      '...hhsmsh.......',
      '..hhtNNtss......',
      '..h.tTttts......',
      '....tTttts......',
      '....bbYbb.......',
      '....tTttT.......',
      '.....l.l........',
      '....kk.kk.......',
    ],
    Grab: [
      'ss..........ss..',
      '.s..hhhhh...s...',
      '.ss.HHhhhh.ss...',
      '..s.Hhhhhhhs....',
      '..sshhhhhhss....',
      'Bf.shsesessh....',
      'BB.shssssssh....',
      '.B.hsssssssh....',
      '...hhsmmhsh.....',
      '..hhtNNtt.......',
      '..h.tTttt.......',
      '....tTttt.......',
      '....bbYbb.......',
      '....tTttT.......',
      '....ll.ll.......',
      '...kk...kk......',
    ],
    // It's back, the wrong way round.
    Covered: {
      3: 'f.gGGGGGGg......',
      4: 'f.gGGGGGGg......',
      5: 'BfgGGGGGGg......',
      6: 'BBgGGGGGGg......',
      8: '..ggGmmsgg......',
      9: 'sssGtNNttsss....',
    },
    Peek: {
      3: 'f.gGGGGGGg......',
      4: 'f.gGGGGGGss.....',
      5: 'BfgGhsssgss.....',
      6: 'BBgGsesesgs.....',
      8: '..ggGsmsggs.....',
      9: '.ggGtNNtss......',
    },
    // She has to laugh.
    Wave: {
      3: 'f.gGGGNNGg..ss..',
      4: 'f.gGhhhNNg..ss..',
      5: 'BfgGhssssg..s...',
      6: 'BBgGsksksg.ss...',
      7: '.BgGhssssg.s....',
      8: '..ggGmmmggss....',
      9: '.ggGtNNttss.....',
    },
    Bow: { // a hunter's thanks
      0: '................',
      1: '.....ggg........',
      2: '....gGGGg.......',
      3: 'f..gGGGGGg......',
      4: 'f..gGGGNNGg.....',
      5: 'Bf.gGhhhNNg.....',
      6: 'BB.gGhssssg.....',
      7: '.B.gGsksksg.....',
      8: '..ggGhsmsgg.....',
      9: '.ggGtNNttg......',
      10: '.gGgtssttg......',
    },
  },
  held: {
    // In the same place as in her usual drawing, with the hand that holds it.
    Silver: [
      '............N...',
      '............xN..',
      '............x.N.',
      '............x.S.',
      '............x..N',
      '............x..N',
      '............x..S',
      '............x..S',
      '............x..S',
      '............sssS',
      '............x..S',
      '............x..N',
      '............x.N.',
      '............x.S.',
      '............xN..',
      '............N...',
    ],
    Slung: [
      '............N...',
      '............xN..',
      '............x.N.',
      '............x.S.',
      '............x..N',
      '............x..N',
      '............x..S',
      '............x..S',
      '............x..S',
      '............x..S',
      '............x..S',
      '............x..N',
      '............x.N.',
      '............x.S.',
      '............xN..',
      '............N...',
    ],
    // Held out to shoot, the string turned to moonlight.
    Lit: [
      '.................',
      '........NN.......',
      '........zSN......',
      '........z.SN.....',
      '........z..SN....',
      '........z...SN...',
      '........z...SN...',
      '........z....SN..',
      '........z...ssN..',
      '........z....SN..',
      '........z...SN...',
      '........z...SN...',
      '........z..SN....',
      '........z.SN.....',
      '........zSN......',
      '........NN.......',
      '.................',
    ],
    Drawn: [
      '.................',
      '.................',
      '......NNN........',
      '......z.SNN......',
      '.....z....SN.....',
      '.....z.....SN....',
      '....z......SN....',
      '....z.......SN...',
      '...z........ssN..',
      '....z.......SN...',
      '....z......SN....',
      '.....z.....SN....',
      '.....z....SN.....',
      '......z.SNN......',
      '......NNN........',
      '.................',
      '.................',
    ],
    // Her hood and cloak, bunched up in his mouth, so you can still see her face.
    Hood: [
      '......ggg.......',
      '....ggGGGgg.....',
      '..ggGGgGGNNgg...',
      '.gGGggGGgGNNGg..',
      '.gGg.gGGg.gGGg..',
      '.gg..gGg...gGg..',
      '......g.....g...',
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
  things: {
    // A star for a point.
    arrow: {
      finish: 'outline',
      palette: { z: '#dfe8f6', Z: '#8fa3c4', w: '#ffffff', g: '#c8f6ff' },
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
  },
  play({ act, hero, x, y, scale, foot, pose, hold, swap, thing }) {
    const { scene } = act;
    const shotX = x - 185; // she shoots from beside the arch
    const [skyX, skyY] = [ARCH.x * TITLE_PX, ARCH.y * TITLE_PX - 14];

    // In she steals, low and fast, and freezes. Then two more steps.
    const from = -60;
    const bow = hold('Silver', [13, 9.5], { col: 13, row: 11.5, turn: 35 });
    hero.setX(from);
    const steps = 6;
    const walk = 95;
    const wait = 230;
    for (let i = 0; i < steps; i++) {
      const ms = i * walk + (i >= 4 ? wait : 0);
      pose(ms, i % 2 ? 'Creep' : 'Stalk');
      act.at(ms, () => play('step', i / steps));
      act.tween({ targets: hero, x: from + ((shotX - from) * (i + 1)) / steps, delay: ms, duration: walk });
    }
    const draw = steps * walk + wait + 120;

    // Up, drawn and aimed in one move, and she holds her breath.
    const AIM = -45;
    const dir = { x: Math.cos((AIM * Math.PI) / 180), y: Math.sin((AIM * Math.PI) / 180) };
    pose(draw, 'Aim');
    const glow = act.light(0, 0, 130, 0xbfd8ff, 0, 1);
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

    // Loose!
    const shot = draw + 700;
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
    pose(burst + 330);
    act.at(burst + 330, () => {
      swap(bow, 'Silver');
      bow.image.setOrigin(14 / 18, 10.5 / 18).setDepth(hero.depth + 0.1);
      bow.grab({ col: 13, row: 9.5, turn: 0 });
    });

    // The stars come out, from his nose to his antlers. All of him is in one container, so he can move.
    const stag = act.add(scene.add.container(skyX, skyY), BEHIND);
    const spark = (px: number, py: number, size: number, color = 0xf6faff) => {
      const s = scene.add.star(px, py, 4, size * 0.4, size, color).setScale(0);
      stag.add(s);
      return s;
    };
    const link = (a: number[], b: number[]) => {
      const l = scene.add.rectangle(a[0], a[1], Math.hypot(b[0] - a[0], b[1] - a[1]), 6, 0x7fa8e8).setOrigin(0, 0.5).setRotation(Math.atan2(b[1] - a[1], b[0] - a[0])).setScale(0, 1);
      stag.addAt(l, 0);
      return l;
    };
    const start = burst + 130;
    const each = 85;
    const appear = (ms: number, a: number[] | null, b: number[], size: number) => {
      act.tween({ targets: spark(b[0], b[1], size), scale: 1, delay: ms, duration: 160, ease: 'Back.easeOut' });
      if (a) act.tween({ targets: link(a, b), scaleX: 1, delay: ms, duration: each });
    };
    for (const side of [-1, 1]) {
      const at = ([px, py]: number[]) => [px * side, py];
      SIDE.forEach((p, i) => appear(start + i * each, i ? at(SIDE[i - 1]) : null, at(p), i === SIDE.length - 1 ? 16 : i < 4 ? 7 : 11));
      for (const [i, tip] of BRANCHES) appear(start + (i + 1) * each, at(SIDE[i]), at(tip), 13);
    }
    act.tween({ targets: [link([-13, 46], [13, 46]), link([-14, -24], [14, -24])], scaleX: 1, delay: start, duration: each });
    SIDE.forEach((_, i) => act.at(start + i * each, () => play('firefly', i * 1.5)));
    const done = start + SIDE.length * each + 60;
    const eyes = [-1, 1].map((side) => spark(EYE[0] * side, EYE[1], 12, 0xffffff));
    act.tween({ targets: [...eyes, spark(NOSE.x, NOSE.y, 14, 0xc8f6ff)], scale: 1, delay: done, duration: 200, ease: 'Back.easeOut' });
    act.at(done, () => play('orb'));

    // Under him she goes. One arrow. Not bad.
    const proud = done + 60;
    const slung = () => {
      swap(bow, 'Slung');
      bow.image.setOrigin(15 / 18, 0.5).setDepth(hero.depth - 0.1);
      bow.grab({ col: 13, row: 8, turn: 28 });
    };
    act.at(proud, slung);
    for (let i = 0; i < 3; i++) {
      pose(proud + i * 95, i % 2 ? undefined : 'Stride');
      act.at(proud + i * 95, () => play('step', i / 3));
    }
    act.tween({ targets: hero, x, delay: proud, duration: 285 });
    const stand = proud + 285;
    pose(stand, 'Proud');
    act.at(stand, () => play('cheer'));
    act.tween({ targets: hero, scaleY: scale * 1.05, y: y - scale * 0.4, delay: stand, duration: 140, yoyo: true, ease: 'Sine.easeOut' });

    // He blinks. He leans down out of the sky, and has a sniff.
    const blink = stand + 220;
    act.tween({ targets: eyes, scaleY: 0.1, delay: blink, duration: 70, yoyo: true });
    const lean = blink + 200;
    const top = y - (8 - 0.5) * scale; // the top of her hood
    const LOW = top - NOSE.y - 4;
    act.tween({ targets: stag, y: LOW, delay: lean, duration: 380, ease: 'Sine.easeInOut' });
    act.at(lean + 390, () => play('sniff'));
    act.tween({ targets: stag, angle: { from: -4, to: 4 }, delay: lean + 390, duration: 90, yoyo: true, repeat: 1 });

    // Got it.
    const bite = lean + 760;
    pose(bite, 'Oh');
    act.at(bite, () => play('munch'));
    act.tween({ targets: hero, y: y - 14, delay: bite, duration: 160, ease: 'Quad.easeOut' });
    act.tween({ targets: stag, y: LOW - 14, delay: bite, duration: 160, ease: 'Quad.easeOut' });
    const pop = bite + 260;
    pose(pop, 'Bare');
    const hood = hold('Hood', [7.5, 1], { col: 7, row: 1 }, 0.3);
    hood.drop();
    hood.image.setVisible(false);
    let bitten = true;
    act.each(() => {
      if (bitten) hood.image.setPosition(stag.x + Math.sin(stag.rotation) * -NOSE.y, stag.y + NOSE.y + 4).setAngle(stag.angle * -2);
    });
    act.at(pop, () => {
      hood.image.setVisible(true);
      hood.image.setDepth(hero.depth - 0.05);
      play('snatch');
      act.burst(x, top, STARDUST, 7, 80);
    });
    act.tween({ targets: hero, y, delay: pop, duration: 120, ease: 'Quad.easeIn' });
    act.tween({ targets: stag, y: skyY - 18, delay: pop, duration: 260, ease: 'Back.easeOut' });

    // Hey! Two jumps, and she's nowhere near.
    const jump = pop + 420;
    for (let i = 0; i < 2; i++) {
      const ms = jump + i * 330;
      pose(ms, 'Grab');
      act.at(ms, () => play('lunge'));
      act.tween({ targets: hero, y: y - 40, delay: ms, duration: 130, yoyo: true, ease: 'Quad.easeOut' });
      act.tween({ targets: stag, y: skyY - 44, angle: i ? 8 : -8, delay: ms, duration: 130, yoyo: true, ease: 'Sine.easeOut' });
      pose(ms + 265, 'Bare');
      act.at(ms + 265, () => play('bump'));
    }

    // Fine. He lets go, and it lands the wrong way round.
    const letGo = jump + 820;
    const land = letGo + 260;
    act.at(letGo, () => {
      bitten = false;
      play('tap');
      act.tween({ targets: hood.image, x, y: top, angle: 0, duration: 260, ease: 'Quad.easeIn' });
    });
    pose(land, 'Covered');
    act.at(land, () => {
      hood.image.setVisible(false);
      play('tuck');
    });
    act.tween({ targets: hero, scaleY: scale * 0.9, y: y + scale * 0.8, delay: land, duration: 80, yoyo: true, ease: 'Quad.easeOut' });
    act.at(land + 200, () => play('huff'));
    const peek = land + 480;
    pose(peek, 'Peek');

    // She has to laugh. He bows, she bows, and the night lifts.
    const laugh = peek + 330;
    pose(laugh, 'Wave');
    act.at(laugh, () => play('giggle'));
    act.tween({ targets: hero, angle: { from: -3, to: 3 }, delay: laugh, duration: 90, yoyo: true, repeat: 1 });
    const thanks = laugh + 420;
    pose(thanks, 'Bow');
    act.tween({ targets: hero, angle: 0, delay: thanks, duration: 60 });
    act.tween({ targets: stag, y: skyY + 14, delay: thanks, duration: 200, yoyo: true, ease: 'Sine.easeInOut' });
    act.at(thanks + 60, () => play('runeGlow'));
    act.tween({ targets: dark, alpha: 0, delay: thanks + 260, duration: 380, onUpdate: paint });
    act.tween({ targets: stag, alpha: 0, delay: thanks + 260, duration: 380 });

    // And the bow is in her hand again.
    const end = thanks + 460;
    pose(end);
    act.at(end, () => {
      bow.image.setVisible(false);
      play('twang');
      act.burst(x + 5 * scale, foot - 6 * scale, STARDUST, 6, 60);
    });
    return end + 250;
  },
});
