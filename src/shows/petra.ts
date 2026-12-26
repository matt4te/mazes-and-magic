// Slams her hammer so hard that it sticks, pulls until it flies off, and catches it without looking.
import { shake } from '../juice';
import { play } from '../sound';
import { SPRITE_PAD } from '../sprites';
import { BEHIND, defineShow } from './stage';

const PINK = [0xff5fb0, 0xffa0d4, 0xff2f7a];
const STONE = [0xcfc8bd, 0x8a8496, 0x5d566b];
const EDGE = 0x1a1030;

export default defineShow({
  base: [
    '...g.y.g........',
    '..YgGgggY.......',
    '.YHYYhhhh.......',
    '.Yhhhhhhh.......',
    '.YHhsssssh......',
    '.Yhhsesesh......',
    '.YH.sssss.......',
    '.Yh..sls........',
    'NhHNNmmmmmm.....',
    'MHhNmgmmmMMM....',
    '.YH.Nmmmm.......',
    '.YhGGggggg......',
    '.PPNmRppmmp.....',
    '.hhNmRppmmpp....',
    'whwpwpwpwpwpw...',
    'wwwwwwwwwwwww...',
  ],
  extra: { x: '#7a3f22', r: '#ff8a80', k: '#ff2f7a' },
  poses: {
    Stand: {},
    Wind: [
      '................',
      '..........NM....',
      '..........mM....',
      '...g.y.g..mM....',
      '..YgGgggY.mM....',
      '.YHYYhhhh.mm....',
      '.Yhhhhhhh.mm....',
      '.YHhsssssmm.....',
      '.Yhhsesesmm.....',
      '.YH.sssssmm.....',
      '.Yh..lll.mm.....',
      '.hHNNmmmmmm.....',
      '.YHNmgmmmm......',
      '.YhGGggggg......',
      '.PPNmRppmmpp....',
      'wwwwwwwwwwwwww..',
    ],
    Leap: [
      '..........NM....',
      '..........mM....',
      '...g.y.g..mM....',
      '..YgGgggY.mM....',
      'YYHYYhhhh.mm....',
      'Yhhhhhhhh.mm....',
      'h.HhsHsHsmm.....',
      '..hhsesesmm.....',
      'YYH.sllssmm.....',
      'Yh...ll.mmm.....',
      'h..NNmmmmm......',
      '...NmgmmmN......',
      '...GGggggg......',
      '.PPpRpppPppp....',
      'wwwwwwwwwwwww...',
      '...mNM..mNM.....',
    ],
    Slam: [
      '................',
      '................',
      '....g.y.g.......',
      '...YgGgggY......',
      '.YYHYYhhhh......',
      'YYhhhhhhhhh.....',
      'Y.YHhsssssh.....',
      '..Yhhsesesh.....',
      '..YHhsssss......',
      '..hHNNslllmmNM..',
      '..YhNmmmmmmmMM..',
      '..YHNmgmmmm.....',
      '...GGggggg......',
      '..PPmRppmm......',
      '.whPNmRppmp.....',
      'wwwwwwwwwww.....',
    ],
    Tug: {
      5: '.Yhhsseseh......',
      7: '.Yh..sll........',
      8: 'NhHNNmmmmmmmNM..',
      9: 'MHhNmgmmmM..MM..',
      12: '.PPNmRppmm......',
      13: '.hhNmRppmp......',
      14: 'whwpwpwpwp......',
      15: 'wwwwwwwwww......',
    },
    Huh: {
      7: '.Yh..sss........',
      8: 'NhHNNmmmmmmmNM..',
      9: 'MHhNmgmmmM..MM..',
      12: '.PPNmRppmm......',
      13: '.hhNmRppmp......',
      14: 'whwpwpwpwp......',
      15: 'wwwwwwwwww......',
    },
    Heave: [
      '..g.y.g.........',
      '.YgGgggY........',
      'YHYYhhhh........',
      'Yhhhhhhh........',
      'YHhsHsHsh.......',
      'Yhhsesesh.......',
      'YH.sssss........',
      'Yh..www.........',
      'hHNNmmmmmmmmNM..',
      'YhNmgmmmm...MM..',
      'YH.NmmmmmmmmNM..',
      'Yh.GGggggg..MM..',
      '..PNmRppmm......',
      '..PNmRppmp......',
      '..wPwpwpwp......',
      '..wwwwwwww......',
    ],
    Brace: [
      '.g.y.g..........',
      'YgGgggY.........',
      'HYYhhhh.........',
      'hhhhhhhh........',
      'Hhsssssh........',
      'hhxxsxxh........',
      'hrsssssr........',
      'YrrslsrrmmmmNM..',
      'hH.sss.mmmmmMM..',
      'YHNNmmmm........',
      'YhNmgmmm........',
      'YH.GGgggppm.....',
      '.hPPppppppmNM...',
      '.PPmRppp..mMM...',
      '.whpwpwp........',
      '.wwwwwwww.......',
    ],
    Fly: [
      '...g.y.g.....N..',
      'N.YgGgggY...mM..',
      'MmHYYhhhh..mm...',
      '.mmhhhhhhhmm....',
      '.YmmsssssMm.....',
      '.Yhhweswehm.....',
      '.YHhsllsm.......',
      'YYh..ll.mm......',
      'Yh.NNmmmmm......',
      'hH.Nmgmmm.......',
      'h...Nmmmm.......',
      '...GGggggg......',
      '..PpRpppppmmmN..',
      '..wPpRppppp.MMN.',
      '..wwwpwpppmmmN..',
      '....wwwwww..MMN.',
    ],
    Sit: [
      '................',
      '................',
      '................',
      '...g.y.g........',
      '..YgGgggY.......',
      '.YHYYhhhh.......',
      '.Yhhhhhhhh......',
      '.YHhwesweh......',
      '.YH.sssss.......',
      '.Yh..lls........',
      '.hHNNmmmmm......',
      '.YNNmgmmmmm.....',
      '.hM.Nmmmm.M.....',
      '.PMGGggggg.NM...',
      'PPpRpppppmmNM...',
      'wwwwwwwwwwMNM...',
    ],
    Blind: [
      '................',
      '................',
      '................',
      '................',
      '...YYhhh........',
      '..YhhhhhhY......',
      '.YhgAyAgAhg.....',
      '.YhgGggggGg.....',
      '.YHAAAAAAAA.....',
      '.YH.sssss.......',
      '.hh..sls........',
      '.hHNNmmmmm......',
      '.hMNmgmmmMM.....',
      '.PMGGggggg.NM...',
      'PPpRpppppmmNM...',
      'wwwwwwwwwwMNM...',
    ],
    Reach: [
      '................',
      '................',
      '............NNM.',
      '............NMM.',
      '...YYhhh....mM..',
      '..YhhhhhhY..mM..',
      '.YhgAyAgAhgmm...',
      '.YhgGggggGgmm...',
      '.YHAAAAAAAAm....',
      '.YH.sssss.mm....',
      '.hh..sls.mm.....',
      '.hHNNmmmmm......',
      '.hMNmgmmm.......',
      '.PMGGggggg.NM...',
      'PPpRpppppmmNM...',
      'wwwwwwwwwwMNM...',
    ],
    Grin: [
      '................',
      '................',
      '............NNM.',
      '...g.y.g....NMM.',
      'NMYgGgggY...mM..',
      'mMHYYhhhh...mM..',
      'mmhhhhhhhh.mm...',
      '.mmhsesxxh.mm...',
      '.YmmsssssYmm....',
      '.Yhm.www..mm....',
      '.hh..sss.mm.....',
      '.hHNNmmmmm......',
      '.hHNmgmmm.......',
      '.PPGGggggg.NM...',
      'PPpRpppppmmNM...',
      'wwwwwwwwwwMNM...',
    ],
  },
  held: {
    Hammer: [
      '....AA.AA....',
      '...AQqAqaA...',
      '...AQqaaaA...',
      '...AqaaaaA...',
      '....AaaaA....',
      '.....AaA.....',
      '......A......',
      '......B......',
      '......b......',
      '......b......',
      '......b......',
      '......b......',
      '......b......',
    ],
    Lit: [
      '....AA.AA....',
      '...AQqAkqA...',
      '...AQqkkaA...',
      '...AqakaaA...',
      '....AkkaA....',
      '.....AkA.....',
      '......A......',
      '......B......',
      '......b......',
      '......b......',
      '......b......',
      '......b......',
      '......b......',
    ],
  },
  things: {
    // What her hammer throws up, in front of where it's stuck.
    Rubble: {
      finish: 'outline',
      palette: { a: '#8a8496', b: '#5d566b', c: '#b5afc0' },
      rows: [
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '............',
        '..........c.',
        '.........cab',
      ],
    },
  },
  play({ act, hero, x, y, scale, foot, pose, hold, swap, thing }) {
    const { scene } = act;
    const HX = x + 66; // where the hammer goes into the floor
    const SUNK = 2; // rows of its head
    const REACH = 55; // from the middle of her to her hands on the handle
    const sitX = x - 82;
    const handX = sitX + 55;

    const hammer = hold('Lit', [6.5, 9.5], { col: 11.5, row: 9.5, turn: 0 }, BEHIND);
    const { image, hand } = hammer;
    const behind = image.depth;
    const glow = act.light(0, 0, 130, 0xff3f9a, 0.7, BEHIND - 0.1);
    let glowing = true;
    act.each(() => {
      const top = scale * 7;
      glow.setVisible(glowing && image.visible).setPosition(image.x + Math.sin(image.rotation) * top, image.y - Math.cos(image.rotation) * top);
    });

    // She winds up, jumps, and brings it down.
    pose(0, 'Wind');
    play('windup');
    Object.assign(hand, { col: 11.5, row: 2, turn: 10 });
    act.tween({ targets: hand, turn: -82, duration: 260, ease: 'Cubic.easeOut' });
    act.tween({ targets: hero, x: x - 25, scaleY: scale * 0.92, y: y + scale * 0.64, duration: 260, ease: 'Cubic.easeOut' });
    const leap = 340;
    pose(leap, 'Leap');
    act.at(leap, () => {
      play('lunge');
      hero.setScale(scale);
      hand.row = 1;
    });
    act.tween({ targets: hero, y: y - 120, angle: -14, delay: leap, duration: 260, ease: 'Cubic.easeOut' });
    act.tween({ targets: hand, turn: -100, delay: leap, duration: 260 });
    const swing = leap + 330;
    const hit = swing + 110;
    act.tween({ targets: hero, x: HX - REACH, y, angle: 0, delay: swing, duration: 110, ease: 'Quad.easeIn' });
    act.tween({ targets: hand, turn: 165, delay: swing, duration: 110, ease: 'Quad.easeIn' });

    // Stuck: how far it leans, and how far it's out.
    let debris: object[] = [];
    const stuck = { on: false, lean: 0, pull: false };
    act.each(() => {
      if (stuck.on) {
        const a = (stuck.lean * Math.PI) / 180;
        image.setPosition(HX + Math.sin(a) * 75, foot - 75).setAngle(180 + stuck.lean);
      }
      if (stuck.pull) hero.x = image.x - (REACH * Math.cos(hero.rotation) - 15 * Math.sin(hero.rotation));
    });
    pose(hit, 'Slam');
    act.at(hit, () => {
      play('smash');
      shake(scene, 380, 0.02);
      hero.setPosition(HX - REACH, y).setAngle(0);
      hammer.drop();
      image.setCrop(0, SPRITE_PAD + SUNK, image.width, image.height);
      stuck.on = true;
      act.burst(HX, foot - 20, [...PINK, ...STONE], 30, 280);
      for (const [i, color] of [EDGE, 0xff5fb0].entries()) {
        const ring = act.add(scene.add.ellipse(HX, foot - 6, 90, 26).setStrokeStyle(i ? 8 : 16, color), BEHIND + i * 0.1);
        act.tween({ targets: ring, scale: 5, alpha: 0, duration: 520, ease: 'Cubic.easeOut' });
      }
      const cracks = act.add(scene.add.graphics({ x: HX, y: foot }), BEHIND - 0.2);
      for (const [width, color] of [[12, EDGE], [4, 0xff5fb0]]) {
        cracks.lineStyle(width, color);
        for (const line of [[0, -4, -40, 2, -62, -8, -110, 0, -150, -8], [0, -4, 38, -8, 56, 2, 84, -4], [-62, -8, -84, -18], [0, -4, -14, 12, -44, 16], [0, -4, 24, 14, 60, 14]]) {
          cracks.beginPath().moveTo(line[0], line[1]);
          for (let i = 2; i < line.length; i += 2) cracks.lineTo(line[i], line[i + 1]);
          cracks.strokePath();
        }
      }
      debris = [cracks, thing('Rubble', HX, foot - 6 * scale, scale, 0.5)];
    });
    act.tween({ targets: hero, scaleY: scale * 0.86, y: y + scale * 1.1, delay: hit, duration: 90, yoyo: true });
    act.at(hit + 250, () => {
      swap(hammer, 'Hammer');
      glowing = false;
    });

    // A casual tug, with one hand. Another. Hm.
    const tug = hit + 460;
    pose(tug, 'Tug');
    act.at(tug, () => (stuck.pull = true));
    const heave = (at: number, lean: number, ms: number, wobble: number) => {
      act.at(at, () => play('bump'));
      act.tween({ targets: hero, angle: lean, delay: at, duration: ms, yoyo: true, ease: 'Quad.easeOut' });
      act.tween({ targets: stuck, lean: -wobble, delay: at, duration: ms, yoyo: true, ease: 'Quad.easeOut' });
    };
    heave(tug + 150, -5, 80, 1);
    heave(tug + 360, -7, 80, 1);
    pose(tug + 540, 'Huh');

    // Two hands.
    const two = tug + 840;
    pose(two, 'Heave');
    heave(two + 60, -13, 130, 3);
    heave(two + 350, -16, 130, 4);

    // A foot against it, and everything she's got.
    const brace = two + 640;
    const pop = brace + 760;
    pose(brace, 'Brace');
    act.at(brace, () => play('scrape'));
    act.tween({ targets: hero, angle: -12, delay: brace, duration: 700, ease: 'Sine.easeIn' });
    act.tween({ targets: stuck, lean: { from: -3, to: 3 }, delay: brace, duration: 35, yoyo: true, repeat: 10 });
    act.tween({ targets: hero, y: y - 5, delay: brace, duration: 40, yoyo: true, repeat: 9 });
    for (let i = 0; i < 4; i++) {
      act.at(brace + 120 + i * 170, () => {
        const drop = act.add(scene.add.rectangle(hero.x - 66, hero.y - 50, 14, 18, 0x7bdff2).setStrokeStyle(4, EDGE), 1);
        act.tween({ targets: drop, x: drop.x - 50 + i * 12, y: drop.y - 40, angle: -90, alpha: { from: 1.6, to: 0 }, duration: 380, ease: 'Quad.easeOut' });
      });
    }

    // Out it comes, and up, and up.
    act.at(pop, () => {
      play('gustCrash');
      shake(scene, 160, 0.01);
      stuck.on = stuck.pull = false;
      image.setCrop().setDepth(hero.depth + 1.5);
      act.burst(HX, foot - 30, STONE, 14, 170);
    });
    act.tween({ targets: image, y: 330, delay: pop, duration: 260 });
    act.tween({ targets: image, angle: 720, delay: pop, duration: 260 });
    act.tween({ targets: image, alpha: 0, delay: pop + 200, duration: 60 });
    act.at(pop + 330, () => {
      play('runeGlow');
      const glint = act.add(scene.add.star(HX, 440, 4, 7, 34, 0xffffff).setStrokeStyle(5, EDGE), 1);
      act.tween({ targets: glint, angle: 180, scale: 0, duration: 380, ease: 'Quad.easeIn' });
    });
    const land = pop + 380;
    pose(pop, 'Fly');
    act.tween({ targets: hero, x: sitX, delay: pop, duration: 360 });
    act.tween({ targets: hero, y: y - 70, delay: pop, duration: 180, yoyo: true, ease: 'Quad.easeOut' });
    act.tween({ targets: hero, angle: { from: -12, to: -360 }, delay: pop, duration: 360 });
    pose(land, 'Sit');
    act.at(land, () => {
      play('bump');
      hero.setAngle(0).setPosition(sitX, y);
      act.burst(sitX, foot - 8, STONE, 10, 100);
    });
    act.tween({ targets: hero, scaleY: scale * 0.86, y: y + scale * 1.1, delay: land, duration: 80, yoyo: true });
    pose(land + 260, 'Blind');
    act.at(land + 260, () => play('tick'));

    // Nothing. Only a shadow, growing.
    const caught = land + 1150;
    const shadow = act.add(scene.add.ellipse(handX + 10, foot + 6, 124, 34, 0x07040f, 0.85).setScale(0.2).setAlpha(0), 0.6);
    act.tween({ targets: shadow, scale: 1, delay: land + 420, duration: caught - land - 420 });
    act.tween({ targets: shadow, alpha: 1, delay: land + 420, duration: 150 });
    pose(caught - 330, 'Reach');

    // She has it.
    const fall = 170;
    act.at(caught - fall, () => {
      swap(hammer, 'Lit');
      image.setPosition(handX, 330).setAngle(-300).setAlpha(1).setDepth(behind);
    });
    act.tween({ targets: image, y: y - 50, angle: 0, delay: caught - fall, duration: fall - 10, ease: 'Quad.easeIn' });
    act.at(caught, () => {
      play('slam');
      play('clang');
      shake(scene, 260, 0.014);
      hammer.grab({ col: 13.5, row: 3, turn: 0 });
      glowing = true;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          const puff = act.add(scene.add.rectangle(sitX + side * 50, foot - 8, 22 - i * 2, 22 - i * 2, STONE[i % 2]).setStrokeStyle(4, EDGE), 0.5);
          act.tween({ targets: puff, x: puff.x + side * (40 + i * 24), y: puff.y - 6 - (i % 3) * 16, alpha: 0, angle: side * 120, duration: 520, ease: 'Cubic.easeOut' });
        }
      }
      act.burst(handX, y - 50, PINK, 12, 130);
    });
    act.tween({ targets: hero, scaleY: scale * 0.93, y: y + scale * 0.56, delay: caught, duration: 70, yoyo: true, ease: 'Quad.easeOut' });

    // Up goes the crown.
    const grin = caught + 580;
    pose(grin, 'Grin');
    act.at(grin, () => play('giggle'));
    act.tween({ targets: hero, y: y - 8, delay: grin, duration: 70, yoyo: true });

    // And up she hops.
    const up = grin + 480;
    pose(up, 'Stand');
    act.at(up, () => {
      play('cheer');
      swap(hammer, 'Hammer');
      glowing = false;
      hand.row = 4;
      act.tween({ targets: debris, alpha: 0, duration: 260 });
    });
    act.tween({ targets: shadow, alpha: 0, delay: up, duration: 150 });
    act.tween({ targets: hand, row: 9.5, turn: 360, delay: up, duration: 280 });
    act.tween({ targets: hero, x, delay: up, duration: 300 });
    act.tween({ targets: hero, y: y - 70, delay: up, duration: 150, yoyo: true, ease: 'Quad.easeOut' });
    const end = up + 300;
    pose(end);
    act.at(end, () => image.setVisible(false));
    act.tween({ targets: hero, scaleY: scale * 0.92, y: y + scale * 0.64, delay: end, duration: 70, yoyo: true });
    return end + 160;
  },
});
