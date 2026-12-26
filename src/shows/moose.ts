// Stalks a drifting spark, misses it, and washes as if he'd meant to. Then he catches it without looking.
import { play } from '../sound';
import { BEHIND, defineShow } from './stage';

export default defineShow({
  poses: {
    Crouch: [
      '.DDD............',
      'DDTdd...........',
      'DdTddd..........',
      'dTdddd..........',
      'DdTddd..HH......',
      'DddTdd...Hhh....',
      '.DdTdt....Hhh...',
      '..dTtt..d.Hhh.d.',
      '..tTdtdttdYyydt.',
      '.tTtdtdtHHHhhhh.',
      '.tTdtrRrTdLlldt.',
      '.dTtrRrrTddLddt.',
      '.ddtrrRrTdLdldt.',
      '.tddtrrrkeTttek.',
      '.tdd..ttLccnccl.',
      '.ddd..dd.cc..cc.',
    ],
    Creep: [
      '................',
      '...DDDD.........',
      '..DDTddd........',
      '..DdTddd........',
      '.DdTddd.HH......',
      '.DddTdd..Hhh....',
      '.DdTdt....Hhh...',
      '..dTtt..d.Hhh.d.',
      '.tTtdtdttdYyydt.',
      '.tTtdtdtHHHhhhh.',
      '.tdTtrRrTdLlldt.',
      '.tdTrRrrTddLddt.',
      '.tddrrRrTdLdldt.',
      '..tddrrrkeTttek.',
      '..tdd.ttLccnccl.',
      '.ddd...dd..cccc.',
    ],
    Leap: [
      '........HH......',
      '.........Hhh....',
      '..........Hhh...',
      'DDD.....d.Hhh.d.',
      'DTdDd...tdYyydt.',
      'dTdddd..HHHhhhh.',
      'DdTdddttTdLlldt.',
      '.DddTtdtTddLddt.',
      '...tTdrRTdLdldt.',
      '..tTtrRrkeTttek.',
      '.tTdrRrrLccnccl.',
      'tTd.rrrGGccccccT',
      'dd..rr..TtccTtcc',
      'd.......dTt.dcc.',
      '.........ccc....',
      '................',
    ],
    Roll: [
      '................',
      '.....dtTtd..HH..',
      '...dTtdtTdtdHhh.',
      '..dTtdTtdTtYyHh.',
      '..tdTtdtTdHHhhh.',
      '.dTtdrrTdLldtHh.',
      '.tTdrRrkeTtek...',
      '.dtTrRrLcncclT..',
      '.tdTrRrGccccTtc.',
      '.dTdrrrGcccdTcc.',
      '.tTtdrGcccTtcc..',
      '..dTtdTcccTtc...',
      '..DdTtdTtccd....',
      '...DDdTtTtcc....',
      '.....DDDdd......',
      '................',
    ],
    Flop: [
      '................',
      '................',
      '................',
      '................',
      '................',
      '..cc..cc..cc.cc.',
      '..tt..tt..tt.tt.',
      '..dT..dT..dT.Td.',
      '.tTcccccGcccccd.',
      '.dTccccGGLcnccl.',
      'DtTtdcrRrTkTtTk.',
      'dTdtTdrRrTdLdld.',
      'DdTdtTrrrtdYyydt',
      '.DdTdtdtdHHHhhhh',
      '..DDDdd.....HhhH',
      '..............HH',
    ],
    Wash: [
      '.DD.....HH......',
      'DDdd.....Hhh....',
      'DdTddd....Hhh...',
      'dTdddd..d.Hhh.d.',
      'DdTddd..tdYyydt.',
      'DddTdd..HHHhhhh.',
      '.DdTddd.TdLlldt.',
      '.DddTdt.TddLddt.',
      '..TdrRrrTdLdldt.',
      '..rrRrrrkkTtkk..',
      '.rrRrrrrLccncccc',
      '.rRrrrrGccccnccc',
      'rrRrrGGcccccdTt.',
      '.dTtTTtd.dccTt..',
      '.tTdtTTtdtt.....',
      '.dddddcccdd.....',
    ],
    Rub: [
      '.DD.....HH......',
      'DDdd.....Hhh....',
      'DdTddd....Hhh...',
      'dTdddd..d.Hhh.d.',
      'DdTddd..tdYyydt.',
      'DddTdd..HHHhhhh.',
      '.DdTddd.TdLldcc.',
      '.DddTdt.TddLdccc',
      '..TdrRrrTdLdlccT',
      '..rrRrrrkkTttdTt',
      '.rrRrrrrLccnccTt',
      '.rRrrrrGccccccTt',
      'rrRrrGGccccccdt.',
      '.dTtTTtd.dcccd..',
      '.tTdtTTtdtt.....',
      '.dddddcccdd.....',
    ],
    Peek: [
      '.DD.....HH......',
      'DDdd.....Hhh....',
      'DdTddd....Hhh...',
      'dTdddd..d.Hhh.d.',
      'DdTddd..tdYyydt.',
      'DddTdd..HHHhhhh.',
      '.DdTddd.TdLlldt.',
      '.DddTdt.TddLddt.',
      '..TdrRrrTdLdldt.',
      '..rrRrrrkkTttek.',
      '.rrRrrrrLccncccc',
      '.rRrrrrGccccnccc',
      'rrRrrGGcccccdTt.',
      '.dTtTTtd.dccTt..',
      '.tTdtTTtdtt.....',
      '.dddddcccdd.....',
    ],
    FlickIn: [
      '...DDDD.HH......',
      '..DDTTDd.Hhh....',
      '.DdTdddD..Hhh...',
      '.dTddd..d.Hhh.d.',
      'DdTddd..tdYyydt.',
      'DddTdd..HHHhhhh.',
      '.DdTddd.TdLlldt.',
      '.DddTdt.TddLddt.',
      '..TdrRrrTdLdldt.',
      '..rrRrrrkkTtkk..',
      '.rrRrrrrLccncccc',
      '.rRrrrrGccccnccc',
      'rrRrrGGcccccdTt.',
      '.dTtTTtd.dccTt..',
      '.tTdtTTtdtt.....',
      '.dddddcccdd.....',
    ],
    FlickOut: [
      '........HH......',
      'DD.......Hhh....',
      'DTDd......Hhh...',
      'DdTTdd..d.Hhh.d.',
      '.DdTdd..tdYyydt.',
      'DddTdd..HHHhhhh.',
      '.DdTddd.TdLlldt.',
      '.DddTdt.TddLddt.',
      '..TdrRrrTdLdldt.',
      '..rrRrrrkkTtkk..',
      '.rrRrrrrLccncccc',
      '.rRrrrrGccccnccc',
      'rrRrrGGcccccdTt.',
      '.dTtTTtd.dccTt..',
      '.tTdtTTtdtt.....',
      '.dddddcccdd.....',
    ],
    Smug: [
      '.DD.....HH......',
      'DDdd.....Hhh....',
      'DdTddd....Hhh...',
      'dTdddd..d.Hhh.d.',
      'DdTddd..tdYyydt.',
      'DddTdd..HHHhhhh.',
      '.DdTddd.TdLlldt.',
      '.DddTdt.TddLddt.',
      '..TdrRrrTkkdkkt.',
      '..rrRrrrkeTttek.',
      '.rrRrrrrLccncDl.',
      '.rRrrrrGcccDccc.',
      'rrRrrGGcccccccc.',
      '.dTtTTtdcdcccd..',
      '.tTdtTTtdtt.tt..',
      '.dddddcccdd.cc..',
    ],
  },
  held: {
    // His other foreleg, for the catch. The paw is at the top.
    Arm: [
      '.....c.cc.c.....',
      '.....cccccc.....',
      '.....cccccc.....',
      '......cccc......',
      '......Ttt.......',
      '......Ttt.......',
      '......ddd.......',
      '......Ttt.......',
      '......Ttt.......',
      '......ddd.......',
      '......Ttt.......',
      '......Ttt.......',
      '......ddd.......',
      '......Ttt.......',
      '......Ttt.......',
      '......ddd.......',
    ],
  },
  play({ act, hero, x, y, scale, foot, pose, hold }) {
    const [hideX, landX] = [x - 220, x - 85];

    // The spark: blue, with a dark edge, or it's lost in the light of the archway. It never stops bobbing.
    const star = act.add(act.scene.add.star(0, 0, 4, 10, 27, 0x5fe0ff).setStrokeStyle(5, 0x1a1030), 3);
    const glow = act.light(0, 0, 100, 0x3f8fff, 0.8, 2);
    const at = { x: x + 170, y: y - 230, bob: 0 };
    act.tween({ targets: star, angle: 360, duration: 1500, repeat: -1 });
    let caught = false;
    act.tween({ targets: at, bob: { from: -9, to: 9 }, duration: 330, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: (_t: unknown, o: { x: number; y: number; bob: number }) => {
      const lift = caught ? 0 : o.bob;
      star.setPosition(o.x, o.y + lift);
      glow.setPosition(o.x, o.y + lift);
    } });
    const drift = (delay: number, duration: number, toX: number, toY: number, ease = 'Sine.easeInOut') => {
      act.tween({ targets: at, x: toX, delay, duration, ease });
      act.tween({ targets: at, y: toY, delay, duration, ease });
    };
    drift(0, 1000, landX + 25, y + 25);

    // He creeps in low, one paw at a time, and stops.
    hero.setX(-90);
    pose(0, 'Crouch');
    for (let i = 0; i < 6; i++) {
      pose(i * 170, i % 2 ? 'Crouch' : 'Creep');
      act.at(i * 170, () => play('step', 0));
      act.tween({ targets: hero, x: -90 + ((hideX + 90) * (i + 1)) / 6, delay: i * 170, duration: 130, ease: 'Sine.easeOut' });
    }
    // The wiggle, faster and faster.
    let ms = 1150;
    for (let i = 0; i < 8; i++) {
      pose(ms, i % 2 ? 'Crouch' : 'Creep');
      act.tween({ targets: hero, x: hideX + (i % 2 ? 5 : -7), angle: i % 2 ? 2 : -2, delay: ms, duration: 50 });
      ms += 100 - i * 6;
    }
    // The pounce. The spark is gone before he gets there.
    const leap = ms + 60;
    const land = leap + 300;
    pose(leap, 'Leap');
    act.at(leap, () => play('lunge'));
    act.tween({ targets: hero, x: landX, delay: leap, duration: 300 });
    act.tween({ targets: hero, y: y - 120, angle: -18, delay: leap, duration: 150, ease: 'Quad.easeOut' });
    act.tween({ targets: hero, y, angle: 30, delay: leap + 150, duration: 150, ease: 'Quad.easeIn' });
    drift(leap + 170, 260, x + 150, y - 150, 'Cubic.easeOut');
    // Head over heels, onto his back.
    pose(land, 'Roll');
    act.at(land, () => {
      play('bump');
      act.burst(landX + 50, foot - 10, [0xcfc8bd, 0x8a8496], 10, 90);
    });
    act.tween({ targets: hero, x, delay: land, duration: 460, ease: 'Sine.easeOut' });
    act.tween({ targets: hero, angle: { from: 30, to: 360 }, delay: land, duration: 460, ease: 'Sine.easeOut' });
    const flop = land + 460;
    pose(flop, 'Flop');
    act.at(flop, () => {
      play('bump');
      hero.setAngle(0);
    });
    act.tween({ targets: hero, scaleY: scale * 0.88, y: y + scale * 0.96, delay: flop, duration: 80, yoyo: true });
    // Up again, and washing. Nothing happened.
    const sit = flop + 400;
    pose(sit);
    act.at(sit, () => play('huff'));
    act.tween({ targets: hero, y: y - 22, delay: sit, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
    drift(sit, 900, x + 30, y - 135);
    const wash = ['Wash', 'Rub', 'Wash', 'Rub', 'Peek', 'Wash'] as const;
    let next = sit + 330;
    for (const p of wash) {
      pose(next, p);
      next += p === 'Peek' ? 480 : 160; // a look, to see if you saw
    }
    act.at(sit + 330, () => play('purr'));
    // The spark comes closer. Only the tip of his tail lets on that he knows.
    const near = next - 160;
    const [catchX, catchY] = [x + 76, y - 116];
    drift(near, 330, catchX, catchY);
    pose(near + 80, 'FlickIn');
    pose(near + 165, 'FlickOut');
    pose(near + 250, 'FlickIn');
    pose(near + 330, 'Wash');
    // Up goes the other paw, and he never stops licking this one.
    const reach = near + 350;
    const snap = reach + 60;
    const down = snap + 190;
    act.at(reach, () => {
      play('pounce');
      const arm = hold('Arm', [8, 14], { col: 14.4, row: 11, turn: 24 }, BEHIND);
      act.tween({ targets: arm.hand, row: 8.4, turn: 5, duration: 60 });
      act.tween({ targets: arm.hand, row: 12, turn: 24, delay: down - reach, duration: 90, onComplete: () => arm.image.setVisible(false) });
      act.at(snap - reach, () => {
        play('snap');
        caught = true;
        // Under his paw, with its points sticking out.
        star.setDepth(arm.image.depth - 0.1).setScale(1.9).setStrokeStyle(3, 0x1a1030);
        glow.setDepth(arm.image.depth - 0.2);
        act.burst(catchX, catchY, [0x5fe0ff, 0x3f6fd8, 0x1f3fa8], 12, 100);
        const ring = act.add(act.scene.add.circle(catchX, catchY, 30).setStrokeStyle(8, 0x3f8fff), 2);
        act.tween({ targets: ring, scale: 2.4, alpha: 0, duration: 260, ease: 'Cubic.easeOut' });
      });
    });
    // Its light goes down with the paw, and out. He washes on.
    drift(down, 90, x + 95, y);
    act.tween({ targets: star, scale: 0, delay: down, duration: 90 });
    act.tween({ targets: glow, alpha: 0, delay: down + 90, duration: 250 });
    pose(down + 90, 'Rub');
    pose(down + 220, 'Wash');
    act.at(down + 90, () => play('purr'));
    // You did see that?
    pose(down + 320, 'Smug');
    return down + 690;
  },
});
