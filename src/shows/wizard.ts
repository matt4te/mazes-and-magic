// A grand spell fizzles. He looks into the crystal to see why, and it goes off after all: only his shield is quicker. Shame about the hat.
import Phaser from 'phaser';
import { play } from '../sound';
import { BEHIND, defineShow } from './stage';

const EDGE = 0x1a1030;
const [DOME_W, DOME_H] = [142, 206]; // half its width, and its height

/** How high the blast streams at `dx` from the middle of the shield, for the part of it that comes in at `high`: it bends over the top. */
function stream(dx: number, high: number) {
  const u = dx / DOME_W;
  const b = high / DOME_H;
  let v = b + 1;
  for (let i = 0; i < 14; i++) v = b + v / (u * u + v * v); // the way water goes around a stone
  return v * DOME_H;
}

export default defineShow({
  // Without the staff.
  base: [
    '...LL...........',
    '...LLLh.........',
    '.....LLhh.......',
    '.....LhhhH......',
    '..MMMMMHHHHH....',
    '....sesses......',
    '....swwwws......',
    '....cwwwwc......',
    '.cCcwwwWccrrrr..',
    'cc.qrwwWrr......',
    '..s.qrwWrr......',
    '....qrrWrr......',
    '...qqrrrrrr.....',
    '...RRRRRRRR.....',
    '....kk..kk......',
    '................',
  ],
  extra: { m: '#7a2a3a', x: '#2b2430', i: '#3f86d8', d: '#4d5563', D: '#77808e', f: '#ff8a2a', F: '#fff6c0' },
  poses: {
    Dip: [
      '................',
      '................',
      '..LL............',
      '..LLLh..........',
      '....LLhh........',
      '.....LhhhH......',
      '..MMMMMHHHHH....',
      '....sesses......',
      '....swwwws......',
      '....cwwwwc......',
      '.cCcwwwWccrrrr..',
      'cc.qrwwWrr......',
      '..sqrrwWrrr.....',
      '..RRRRRRRRRR....',
      '...kk....kk.....',
      '................',
    ],
    Grand: {
      3: '.....LhhhH...rr.',
      4: '..MMMMMHHHHH.rr.',
      5: '....sesses..rrr.',
      6: '....swwwws.rrr..',
      7: 'ss..cwmmwcrrr...',
      8: 'srr.cwmmWccr....',
      9: '.rrrqrwWrr......',
      10: '..rrqrwWrr......',
    },
    Sad: {
      0: '................',
      1: '................',
      2: '.....LLhh.......',
      3: '.LLLLLhhhH......',
      4: 'LLMMMMMHHHHH....',
      5: '....ssesse......',
      7: '....cwmmwc......',
    },
    Shake: {
      5: '....eesees......',
      6: '....sesses......',
      7: '....cwmmwcrrr...',
      8: '.cCcwwwWccrrrr..',
      9: 'cc.qrwwWrrrrr...',
      10: '....qrwWrr......',
    },
    Peer: [
      '................',
      '..LL............',
      '..LLLh..........',
      '....LLhhhHHH....',
      '...MMMMHHHH.....',
      '.MMMssswwwws....',
      '....sssweiws....',
      '....eeswiiws....',
      '....ssswwwws....',
      '...cwwwwsss.....',
      '.cCccwwwWcc.....',
      'cc.qrrwwrrrr....',
      '...qrrrWrr......',
      '..RRRRRRRRR.....',
      '....kk..kk......',
      '................',
    ],
    Shock: [
      '..LLLLh.........',
      '....LLhhH.......',
      '.MMMMMHHHHHH....',
      '................',
      '...wwwswwws.....',
      '...wewswews.....',
      '...wwwswwws.....',
      '...ssssssss.....',
      '...cwwmmwwc.....',
      '.cCcwwmmWccrr...',
      'cc.qrwwWrrrrr...',
      '....qrrWrr......',
      '...qqrrrrrr.....',
      '...RRRRRRRR.....',
      '....kk..kk......',
      '................',
    ],
    Shield: [
      '.LL.............',
      '.LLLLh..........',
      '....LLhh........',
      '....LhhhH.......',
      '.MMMMMHHHHH..ss.',
      '....seesee...ss.',
      '....swwwws.rrrs.',
      '....cwwwwcrrrr..',
      '.cCcwwwWccrr.ss.',
      'cc.qrwwWrrr..ss.',
      '...qrrwWrrrrrrs.',
      '...qrrrWrrrrrr..',
      '..qqrrrrrrr.....',
      '..RRRRRRRRRR....',
      '..kk.....kk.....',
      '................',
    ],
    PeekOut: [
      '.LL.............',
      '.LLLLh..........',
      '....LLhhhHHH....',
      '...MMMMHHHH.....',
      '.MMMssswwwws.ss.',
      '....ssswweis.ss.',
      '....eeswwiisrrs.',
      '....ssswwwwsrr..',
      '.cCcwwwwsscrrss.',
      'cc.qrwwWrrr..ss.',
      '...qrrwWrrrrrrs.',
      '...qrrrWrrrrrr..',
      '..qqrrrrrrr.....',
      '..RRRRRRRRRR....',
      '..kk.....kk.....',
      '................',
    ],
    Proud: {
      0: '...xx...........',
      1: '...xLLh.........',
      3: '.....LhhhHHHH...',
      4: '...MMMMHHHH.....',
      5: '..MMseesee......',
      6: '....sssssww.....',
      7: '....cwwwwwww....',
      8: '.cCccwwwwWcrrr..',
      9: 'cc.qrrwwWr......',
    },
    Notice: {
      0: '...xx...........',
      1: '...xLLh.........',
    },
    LookUp: {
      0: '...xx...........',
      1: '...xLLh.........',
      5: '....ewsews......',
      6: '....wwswws......',
      7: '....ssssss......',
      8: '.cCcwwwwccrrrr..',
    },
    Pinch: {
      0: '.ssxss..........',
      1: '.sssLLh.........',
      2: '..qr.LLhh.......',
      3: '.qrR.LhhhH......',
      4: '.qrRMMMHHHHH....',
      5: '.qrRseesee......',
      6: '.qrRswwwws......',
      7: '..qrcwwwwc......',
      8: '..qrcwwWccrrrr..',
      10: '....qrwWrr......',
    },
  },
  held: {
    staff: [
      '......ggg.......',
      '......gGg.......',
      '......BgB.......',
      '.......T........',
      '.......T........',
      '.......b........',
      '.......b........',
      '......sb........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '................',
    ],
    loose: [
      '......ggg.......',
      '......gGg.......',
      '......BgB.......',
      '.......T........',
      '.......T........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '................',
    ],
    dull: [
      '......ddd.......',
      '......dDd.......',
      '......BdB.......',
      '.......T........',
      '.......T........',
      '.......b........',
      '.......b........',
      '......sb........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '................',
    ],
    hot: [
      '.....fFFFf......',
      '.....FFFFF......',
      '.....fFFFf......',
      '......fTf.......',
      '.......T........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '.......b........',
      '................',
    ],
  },
  things: {
    flame: { palette: { r: '#e8402a', o: '#ff9a2e', y: '#fff0a0' }, rows: ['...r..', '..rr..', '.rror.', '.royr.', 'royyor', '.ryyr.'] },
    flame2: { palette: { r: '#e8402a', o: '#ff9a2e', y: '#fff0a0' }, rows: ['..r...', '..rr.r', '.rorr.', 'rroyr.', 'royyor', '.ryyr.'] },
    puff: { palette: { a: '#b9b4c4', b: '#8a8496' }, rows: ['..aa..', '.aaaa.', 'aaaaab', 'aaaabb', '.abbb.', '..bb..'] },
  },
  play({ act, hero, x, y, scale, foot, pose, hold, swap, thing }) {
    const { scene } = act;
    const usual = { col: 14.5, row: 7.5, turn: 0 };
    const staff = hold('staff', [7.5, 7.5], usual, 1);
    const tip = new Phaser.Math.Vector2(); // the crystal, wherever the staff is
    const glow = act.light(0, 0, 150, 0x7bdff2, 0, BEHIND);
    act.each(() => {
      tip.set(0, -6.5 * scale).rotate(staff.image.rotation).add(staff.image);
      glow.setPosition(tip.x, tip.y);
    });
    const puffs = (n: number, px: number, py: number, size: number, up: number) => {
      for (let i = 0; i < n; i++) {
        const p = thing('puff', px, py, size, 3);
        act.tween({ targets: p, x: px + (i - (n - 1) / 2) * 42, y: py - up + Math.abs(i - (n - 1) / 2) * 24, scale: size * 1.5, duration: 650, ease: 'Cubic.easeOut' });
        act.tween({ targets: p, alpha: 0, delay: 300, duration: 350 });
      }
    };

    // Behold! Down, and up with the staff.
    pose(0, 'Dip');
    act.tween({ targets: staff.hand, row: 10, turn: 14, duration: 90 });
    const up = 170;
    pose(up, 'Grand');
    act.at(up, () => play('charge'));
    act.tween({ targets: staff.hand, col: 14, row: 2.5, turn: 0, delay: up, duration: 130, ease: 'Back.easeOut' });
    act.tween({ targets: hero, y: y - 26, delay: up, duration: 110, yoyo: true, ease: 'Quad.easeOut' });
    act.tween({ targets: glow, alpha: 1, scale: glow.scale * 1.5, delay: up, duration: 650, ease: 'Sine.easeIn' });
    const magic = [0xc77dff, 0x5fe0ff, 0xff6ad8];
    for (let i = 0; i < 18; i++) {
      act.at(up + 80 + i * 24, () => {
        const a = i * 2.4;
        const spark = act.add(scene.add.rectangle(0, 0, 17, 17, magic[i % 3]).setStrokeStyle(4, EDGE), 3);
        const from = { far: 190, a };
        act.tween({ targets: from, far: 0, a: a + 1.6, duration: 330, ease: 'Sine.easeIn', onUpdate: () => spark.setPosition(tip.x + Math.cos(from.a) * from.far, tip.y + Math.sin(from.a) * from.far), onComplete: () => spark.setVisible(false) });
      });
    }

    // Pfft.
    const fizzle = 920;
    act.at(fizzle, () => {
      play('snuff');
      swap(staff, 'dull');
      puffs(3, tip.x, tip.y, 9, 60);
    });
    act.tween({ targets: glow, alpha: 0, delay: fizzle, duration: 60 });
    pose(fizzle + 130, 'Sad');
    act.at(fizzle + 130, () => play('deny'));
    act.tween({ targets: staff.hand, ...usual, row: 8.5, turn: 24, delay: fizzle + 130, duration: 200, ease: 'Bounce.easeOut' });

    // He shakes it.
    const shake = 1420;
    pose(shake, 'Shake');
    act.at(shake, () => play('rattle'));
    act.tween({ targets: staff.hand, col: 13.5, row: 7.5, turn: 0, delay: shake, duration: 50 });
    for (let i = 0; i < 7; i++) {
      const side = i % 2 ? 1 : -1;
      act.tween({ targets: staff.hand, row: 7.5 + side * 1.6, turn: side * 13, delay: shake + 50 + i * 60, duration: 55 });
      act.tween({ targets: hero, angle: side * 3, delay: shake + 50 + i * 60, duration: 55 });
    }

    // Anyone in there?
    const peer = 1920;
    pose(peer, 'Peer');
    act.at(peer, () => play('sniff'));
    act.tween({ targets: hero, angle: 5, delay: peer, duration: 160, ease: 'Back.easeOut' });
    act.tween({ targets: staff.hand, col: 10, row: 11, turn: 42, delay: peer, duration: 160, ease: 'Back.easeOut' });

    // There is. Faster and faster.
    let ms = 2400;
    const shock = 2690;
    for (const [i, wait] of [170, 120, 90, 70, 55, 45, 40].entries()) {
      act.at(ms, () => {
        play('aim');
        swap(staff, 'hot');
        glow.setTint(0xff6b1a).setAlpha(1);
      });
      if (i < 6) act.at(ms + wait * 0.5, () => {
        swap(staff, 'dull');
        glow.setAlpha(0.2);
      });
      ms += wait;
    }
    pose(shock, 'Shock');
    act.tween({ targets: hero, angle: 0, y: y - 24, delay: shock, duration: 70, yoyo: true, ease: 'Quad.easeOut' });
    act.tween({ targets: staff.hand, col: 14, row: 10, turn: 24, delay: shock, duration: 70 });

    // Away with it, and up with the shield.
    const toss = 2960;
    const ward = toss + 60;
    const blast = ward + 170;
    const [bx, by] = [x + 215, foot - 165];
    pose(toss, 'Shield');
    act.at(toss, () => {
      play('ward');
      hero.setAngle(0).setPosition(x + 14, y);
      staff.drop();
      act.tween({ targets: staff.image, x: bx, y: by + 65, angle: 0, duration: blast - toss, ease: 'Cubic.easeOut' });
    });
    const inside = act.add(scene.add.graphics({ x, y: foot }), BEHIND).setScale(0);
    const dome = act.add(scene.add.graphics({ x, y: foot }), 4).setScale(0);
    const arc = (from: number, to: number, inset = 0) => {
      const points: Phaser.Math.Vector2[] = [];
      for (let i = 0; i <= 32; i++) {
        const a = Phaser.Math.DegToRad(from + ((to - from) * i) / 32);
        points.push(new Phaser.Math.Vector2(Math.cos(a) * (DOME_W - inset), -Math.sin(a) * (DOME_H - inset)));
      }
      return points;
    };
    inside.fillStyle(0x2f6fc8, 0.75).fillPoints(arc(0, 180), true);
    dome.lineStyle(26, EDGE).strokePoints(arc(0, 180));
    dome.lineStyle(14, 0x5fe0ff).strokePoints(arc(0, 180));
    dome.lineStyle(5, 0xffffff).strokePoints(arc(0, 180, 3));
    dome.lineStyle(12, 0xffffff, 0.85).strokePoints(arc(52, 78, 30));
    act.tween({ targets: [dome, inside], scale: 1, delay: ward, duration: 120, ease: 'Back.easeOut' });

    // The blast comes from the right and bends over him, in columns as wide as a pixel of his.
    const fire = act.add(scene.add.graphics(), 3);
    const front = { head: 0, tail: 0 };
    const layers: [number, number][] = [[0x5a1020, 185], [0xc8281e, 145], [0xff6b1a, 100], [0xffc23a, 55], [0xfff6c0, 20]];
    act.each(() => {
      fire.clear();
      if (!front.head || front.tail >= 1) return;
      const left = 730 - front.head * 780;
      const right = 730 - front.tail * 780;
      const t = scene.time.now / 45;
      for (const [color, high] of layers) {
        fire.fillStyle(color);
        for (let cx = Math.max(0, Math.ceil(left / 10) * 10); cx < Math.min(720, right); cx += 10) {
          const dx = cx + 5 - x;
          const ends = Math.min(1, (cx - left) / 150, (right - cx) / 150); // thin at both ends
          const lick = 0.8 + 0.2 * Math.sin(cx / 26 + t) + 0.14 * Math.sin(cx / 11 + t * 1.7);
          const top = Math.min(450, stream(dx, high * ends * lick));
          const low = Math.abs(dx) < DOME_W ? DOME_H * Math.sqrt(1 - (dx / DOME_W) ** 2) : 0;
          const h = Math.round((top - low) / 10) * 10;
          if (h > 0) fire.fillRect(cx, foot - low - h, 10, h);
        }
      }
    });
    act.at(blast, () => {
      play('blast');
      staff.image.setAngle(0);
      const flash = act.add(scene.add.circle(bx, by, 60, 0xfff6c0).setStrokeStyle(16, 0xff6b1a), 3.5);
      act.tween({ targets: flash, scale: 2.6, alpha: 0, duration: 260, ease: 'Cubic.easeOut' });
      act.burst(bx, by, [0xfff6c0, 0xff6b1a, 0x5a1020], 18, 260, 3.6);
      // The staff goes up with it.
      act.tween({ targets: staff.image, x: x + 150, y: 500, duration: 420, ease: 'Cubic.easeOut' });
      act.tween({ targets: staff.image, angle: 1080, duration: 1010 });
      swap(staff, 'loose');
      glow.setAlpha(0);
    });
    act.tween({ targets: front, head: 1.15, delay: blast, duration: 260 });
    act.tween({ targets: front, tail: 1, delay: blast + 720, duration: 260, ease: 'Sine.easeIn' });
    act.tween({ targets: hero, x: x + 2, delay: blast, duration: 120, ease: 'Quad.easeOut' });
    act.tween({ targets: hero, x: { from: x, to: x + 4 }, delay: blast + 120, duration: 40, yoyo: true, repeat: 9 });
    act.tween({ targets: dome, alpha: { from: 1, to: 0.8 }, delay: blast, duration: 60, yoyo: true, repeat: 6 });
    pose(blast + 280, 'PeekOut');

    // Down with it. His staff comes back to his hand without him looking.
    const calm = blast + 1010;
    pose(calm, 'Proud');
    act.tween({ targets: staff.image, x: x + 65, y: y - 5, delay: calm - 260, duration: 260, ease: 'Quad.easeIn' });
    act.at(calm, () => {
      play('tuck');
      swap(staff, 'staff');
      staff.grab(usual);
      hero.setX(x);
    });
    act.tween({ targets: hero, y: y + scale * 0.5, scaleY: scale * 0.94, delay: calm, duration: 70, yoyo: true });
    act.tween({ targets: [dome, inside], alpha: 0, scaleY: 0.1, delay: calm - 90, duration: 160 });

    // The hat.
    const [hatX, hatY] = [x - 4.4 * scale, y - 9.2 * scale];
    const flames = [thing('flame', hatX, hatY, 8, 2), thing('flame2', hatX, hatY, 8, 2)];
    for (const f of flames) f.setVisible(false);
    const look = calm + 480;
    const pinch = look + 650;
    const out = pinch + 150;
    for (let i = 0; calm + i * 80 < out; i++) act.at(calm + i * 80, () => flames.forEach((f, n) => f.setVisible(n === i % 2)));
    const heat = act.light(hatX, hatY, 90, 0xff8a2a, 0, BEHIND);
    act.tween({ targets: heat, alpha: 0.8, delay: calm, duration: 100 });
    act.at(calm + 60, () => play('candle'));
    pose(look, 'Notice');
    pose(look + 220, 'LookUp');
    pose(pinch, 'Pinch');
    act.at(out, () => {
      play('sizzle');
      for (const f of [...flames, heat]) f.setVisible(false);
      for (let i = 0; i < 4; i++) {
        const wisp = thing('puff', hatX, hatY + 10, 3, 3).setAlpha(0);
        act.tween({ targets: wisp, y: hatY - 130, scale: 5, delay: i * 90, duration: 480, ease: 'Sine.easeOut' });
        act.tween({ targets: wisp, x: hatX + 16, delay: i * 90, duration: 120, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
        act.tween({ targets: wisp, alpha: { from: 0.95, to: 0 }, delay: i * 90, duration: 480, ease: 'Quad.easeIn' });
      }
    });
    const end = out + 330;
    pose(end);
    act.at(end, () => staff.image.setVisible(false)); // the usual drawing has it
    return end + 270;
  },
});
