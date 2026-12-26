// Strolls through a volley of arrows, never notices the one that nails down his blindfold, and gets even in a cloud of smoke.
import { foggy } from '../deeds/foggy';
import { shake } from '../juice';
import { fogBank, lenses } from '../moments/foggy';
import { play } from '../sound';
import { BEHIND, defineShow } from './stage';

const ROWS = foggy.sprite.rows;
const BLANK = '.'.repeat(16);
// His usual drawing with each row pushed sideways: how he leans.
const lean = (by: number[]) => ROWS.map((row, i) => (by[i] < 0 ? row.slice(-by[i]) + '.'.repeat(-by[i]) : '.'.repeat(by[i]) + row.slice(0, 16 - by[i])));
const STONE = [0xcfc8bd, 0x8a8496, 0x5d566b];
const ARROW = 0.8; // how big an arrow is beside him

export default defineShow({
  poses: {
    StepL: { 14: '...ccc...ccc....', 15: '..kkk.....kkk...' },
    StepR: { 14: '.....ccccc......', 15: '.....kkkkk......' },
    LeanBack: lean([-3, -3, -3, -3, -3, -3, -3, -3, -2, -1, -1, 0, 0, 0, 0, 0]),
    Hop: { 14: '...kkk...kkk....', 15: BLANK },
    // Hands in his pockets.
    Cool: { 13: '...cccccCccc....' },
    // Two fingers up: too easy.
    Smug: { 5: '..xxxxxxxxxxx.s.', 6: '.xxxXXxxxXXxx.s.', 7: '.x.HsssssssS.ss.', 8: '....SsssSSs..ss.', 9: '...vcccccvcc.cv.', 10: '...cccccCcccccv.', 11: '..cvvcccCcccc...', 13: '...cccccCccc....' },
    Yank: [
      '.....h..hh......',
      '.hh.hhh.hh..h...',
      '..hhhHhhhHhhh...',
      'hhHhhHhhhHhhhh..',
      'HhhHhhhHhhHhH.s.',
      'xxxxxxxxxxxx.cv.',
      'xxxXXxxxXXxx.cc.',
      '...HssssssSscc..',
      '....SskkSs.cc...',
      '...vcccccvcc....',
      '.svvccccCccc....',
      '..ccvvccCcccc.k.',
      '....ccCccccccckk',
      '.....ccccccccckk',
      '..........cccck.',
      '...........kkk..',
    ],
    // It has slipped, and there they are.
    Sit: [
      '................',
      '................',
      '................',
      '......h..hh.....',
      '..hh.hhh.hh..h..',
      '...hhhHhhhHhhh..',
      'hhhHhhHhhhHhhhh.',
      '.HhhHhhhHhhHhH..',
      '...HHsssssssS...',
      '...HsWlssWlss...',
      '...HslLsslLss...',
      '..xxXXxxxXXxx...',
      '.x.vcccccvcc....',
      '..sccccCcccccsk.',
      '...cccCccccccckk',
      '...cccc.ccccckk.',
    ],
    Fix: [
      '................',
      '................',
      '................',
      '......h..hh.....',
      '..hh.hhh.hh..h..',
      '...hhhHhhhHhhh..',
      'hhhHhhHhhhHhhhh.',
      '.HhhHhhhHhhHhH..',
      '..xxxxxxxxxxxs..',
      '.xxxXXxxxXXxxs..',
      '.x.HsssssssScc..',
      '....SsssSSs.cc..',
      '...vcccccvccc...',
      '..sccccCccccc.k.',
      '...cccCccccccckk',
      '...cccc.ccccckk.',
    ],
    Throw: { 8: '....SsssSSs..s..', 9: '...vcccccvcvvs..', 10: '...cccccCcccc...', 13: '..scccccCccc....' },
    // One hand up, with all of them in it.
    Hold: { 6: '.xxxXXxxxXXxx.s.', 7: '.x.HsssssssS.ss.', 8: '....SsssSSs..cv.', 9: '...vcccccvcccv..', 10: '...cccccCcccc...', 11: '..cvvcccCcccc...', 13: '..scccccCccc....' },
  },
  play({ act, hero, x, y, scale, foot, plain, pose }) {
    const { scene } = act;
    const at = (col: number, row: number) => ({ x: x + (col - 8) * scale, y: y + (row - 8) * scale });
    const shoot = (ms: number, fromX: number, fromY: number, toX: number, toY: number, took: number, then?: (a: Phaser.GameObjects.Image) => void) => {
      act.at(ms, () => {
        play('arrow');
        const arrow = act.add(scene.add.image(fromX, fromY, 'arrow').setScale(scale * ARROW), 3);
        arrow.setRotation(Math.atan2(toY - fromY, toX - fromX));
        act.tween({ targets: arrow, x: toX, y: toY, duration: took, onComplete: () => (then ? then(arrow) : arrow.destroy()) });
      });
    };
    const steps = (ms: number, fromX: number, toX: number, count: number, each: number) => {
      for (let i = 0; i < count; i++) {
        pose(ms + i * each, i % 2 ? 'StepR' : 'StepL');
        act.at(ms + i * each, () => play('step', 0));
      }
      act.tween({ targets: hero, x: { from: fromX, to: toX }, delay: ms, duration: count * each });
    };

    // In he strolls. One goes past his nose, and the next under his boots.
    hero.setX(-80);
    steps(0, -80, x, 8, 140);
    shoot(300, 790, y - 1.5 * scale, -90, y - 1.5 * scale, 620);
    pose(590, 'LeanBack');
    act.at(590, () => play('sidestep'));
    pose(790, 'StepL');
    shoot(800, 790, foot - 1.4 * scale, -90, foot - 1.4 * scale, 560);
    pose(1050, 'Hop');
    act.at(1050, () => play('sidestep'));
    act.tween({ targets: hero, y: y - 62, delay: 1050, duration: 130, yoyo: true, ease: 'Quad.easeOut' });
    act.at(1310, () => play('bump'));
    pose(1310, 'Cool');

    // The third isn't even close. So he thinks: it has the tail of his blindfold.
    const pin = { x: x - 11 * scale, y: foot - 1.2 * scale };
    let tied = false;
    let knot = -2.3; // how far down his middle it's tied, in his own pixels: it slips
    const cloth = act.add(scene.add.graphics(), 1);
    act.each(() => {
      cloth.clear();
      if (!tied) return;
      const neck = { x: hero.x - 5.5 * scale, y: hero.y + knot * scale };
      const far = Math.hypot(neck.x - pin.x, neck.y - pin.y);
      const sag = Math.max(0, 14 * scale - far) * 0.6;
      const count = Math.ceil(far / (scale * 0.7));
      const px = scale * 1.1;
      for (const [grow, color] of [[scale * 1.9, 0x0d0a14], [0, plain ? 0x4a4470 : 0xa9c4ff]]) {
        cloth.fillStyle(color);
        for (let i = 0; i <= count; i++) {
          const t = i / count;
          const [cx, cy] = [neck.x + (pin.x - neck.x) * t, neck.y + (pin.y - neck.y) * t + Math.sin(t * Math.PI) * sag];
          cloth.fillRect(cx - (px + grow) / 2, cy - (px + grow) / 2, px + grow, px + grow);
        }
      }
    });
    let nail: Phaser.GameObjects.Image | undefined;
    shoot(1560, x - 330, y - 480, pin.x - 1.4 * scale, pin.y - 2.8 * scale, 260, (a) => {
      nail = a;
      tied = true;
      play('clang');
      act.burst(pin.x, pin.y, STONE, 7, 70);
      act.tween({ targets: a, angle: a.angle + 7, duration: 45, yoyo: true, repeat: 3 });
    });
    pose(1980, 'Smug');
    act.tween({ targets: hero, scaleY: scale * 0.95, y: y + scale * 0.4, delay: 1980, duration: 110, yoyo: true, repeat: 1 });

    // Off he goes, as far as it reaches.
    const taut = x + 5 * scale;
    steps(2500, x, taut, 4, 130);
    pose(3020, 'Yank');
    act.at(3020, () => play('twang'));
    act.tween({ targets: hero, x: x + 1.5 * scale, delay: 3050, duration: 330, ease: 'Quad.easeIn' });
    act.tween({ targets: hero, y: y - 3 * scale, angle: -24, delay: 3020, duration: 190, ease: 'Quad.easeOut' });
    act.tween({ targets: hero, y, angle: 0, delay: 3210, duration: 170, ease: 'Quad.easeIn' });
    pose(3380, 'Sit');
    act.at(3380, () => {
      knot = 3.5;
      play('bump');
      shake(scene, 90, 0.004);
      act.burst(x + 1.5 * scale, foot - 8, STONE, 9, 90);
    });
    pose(3900, 'Fix');
    act.at(3900, () => {
      knot = 0.7;
      play('snap');
    });

    // Now it's personal.
    pose(4180, 'Throw');
    act.tween({ targets: hero, x, delay: 4180, duration: 120 });
    act.at(4180, () => {
      knot = -2.3;
      play('huff');
    });
    let clear = () => {};
    act.at(4330, () => {
      play('smoke');
      clear = fogBank(act, x, y, 11 * scale, 9.5 * scale, 4, 26);
    });
    const eyes = lenses(act, x, y, scale, 5);
    act.tween({ targets: eyes, open: 1, delay: 4720, duration: 90 });
    act.at(4640, () => {
      tied = false;
      nail?.setVisible(false);
      hero.setVisible(false);
    });
    // Three go in from both sides, and none comes out.
    [[-1, -3], [1, 1], [-1, 3]].forEach(([side, row], i) => {
      const ms = 4860 + i * 190;
      const ay = y + row * scale;
      shoot(ms, side < 0 ? -80 : 800, ay, x + side * 5 * scale, ay, 170, (a) => {
        a.destroy();
        play('snap');
      });
      act.tween({ targets: eyes, turn: side * 2.2, y: y + [30, -34, 0][i], delay: ms + 30, duration: 90 });
    });
    act.tween({ targets: eyes, turn: 0, y, delay: 5480, duration: 100 });
    act.tween({ targets: eyes, open: 0.1, delay: 5620, duration: 60, yoyo: true });
    act.at(5820, () => {
      clear();
      play('glide', 4);
      hero.setVisible(true);
      const fist = at(14.5, 7.4);
      for (const turn of [-122, -90, -58]) {
        const a = act.add(scene.add.image(fist.x, fist.y, 'arrow').setScale(scale * 0.7).setAngle(-90), BEHIND);
        a.setOrigin(0.3, 0.5);
        act.tween({ targets: a, angle: turn, delay: 180, duration: 200, ease: 'Back.easeOut' });
      }
      act.tween({ targets: eyes, open: 0, delay: 100, duration: 160 });
    });
    pose(5810, 'Hold');
    act.at(6000, () => play('shimmer'));
    return 6800;
  },
});
