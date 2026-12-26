// The Seam on screen. The rules are in src/seam.ts.
import Phaser from 'phaser';
import { shake } from './juice';
import { HOLES, LEAD, Seam, SeamEvent, Spot, Touch } from './seam';
import { play } from './sound';
import { SPRITE_SIZE } from './sprites';
import { blend, READ_FONT } from './ui';

const GRIP = 120; // the handle's knob hangs this far below the flame, so your thumb doesn't cover it
const RING = 42; // the ring to keep the flame in
const SHOW_MS = 2600; // one round of the hand that shows how, before you start
const PLATE = { x: 360, y: 645, w: 640, h: 790 };
const FIZZ_MS = 110;
const SAYS: Record<Touch, [string, string]> = {
  good: ['Steady...', '#ffd9a0'],
  slow: ['Catch up with the ring!', '#ffb066'],
  ahead: ['Too fast! Wait for the ring', '#ffb066'],
  astray: ['Get back in the ring!', '#ff8a9a'],
  off: ['Put your thumb back!', '#9bd0ff'],
};

type Half = { icon: string; color: number };

/** Draws the whole screen and calls `done` once. Gives back the game, for tests. */
export function playSeam(scene: Phaser.Scene, halves: [Half, Half], done: (won: boolean) => void) {
  const seam = new Seam();
  const both = blend(halves[0].color, halves[1].color, 0.5);
  const text = (y: number, msg: string, size: number, color: string) => scene.add.text(360, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, align: 'center', fontStyle: 'bold' }).setOrigin(0.5);
  text(80, 'The Seam', 40, '#ffc27a');
  text(136, 'Keep the flame inside the moving ring', 28, '#e9d8ff');
  const call = text(200, 'Drag the torch by its handle', 34, '#ffd166');

  // The plate: one spell on each side of the crack.
  const plate = scene.add.graphics();
  const { x, y, w, h } = PLATE;
  const [left, right, top, bottom] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2];
  const crack = [{ x: seam.crack[0].x, y: bottom }, ...seam.crack, { x: seam.crack[seam.crack.length - 1].x, y: top }];
  halves.forEach((half, i) => {
    const edge = i ? right : left;
    plate.fillStyle(blend(half.color, 0x14101f, 0.72)).fillPoints([{ x: edge, y: bottom }, ...crack, { x: edge, y: top }].map((p) => new Phaser.Math.Vector2(p.x, p.y)), true);
    scene.add.image(i ? right - 62 : left + 62, bottom - 62, half.icon).setScale(72 / SPRITE_SIZE);
  });
  plate.lineStyle(8, 0x6a5c8c).strokeRect(left, top, w, h);
  const line = (g: Phaser.GameObjects.Graphics, points: Spot[], width: number, color: number, alpha = 1) => {
    if (points.length < 2) return;
    g.lineStyle(width, color, alpha).beginPath().moveTo(points[0].x, points[0].y);
    for (const p of points.slice(1)) g.lineTo(p.x, p.y);
    g.strokePath();
    for (const p of points) g.fillStyle(color, alpha).fillCircle(p.x, p.y, width / 2);
  };
  line(plate, seam.crack, 22, 0x07050d);
  line(plate, seam.crack, 6, 0x3a2f55);
  const end = seam.crack[seam.crack.length - 1];
  scene.add.circle(end.x, end.y, 20).setStrokeStyle(5, 0xffd166);

  const weld = scene.add.graphics();
  const heat = scene.add.circle(0, 0, 34, 0xff5a2b, 0);
  // It runs up the crack just ahead of the weld, as fast as metal melts, and waits when the flame isn't in it.
  const ahead = (along: number) => seam.spot(Math.min(seam.length, along + LEAD / 2));
  const ring = scene.add.circle(0, 0, RING).setStrokeStyle(6, 0xffd166);
  const knob = scene.add.circle(0, GRIP, 36, 0xc9803a).setStrokeStyle(6, 0xffe0a8);
  const torch = scene.add.container(seam.tip.x, seam.tip.y, [scene.add.rectangle(0, GRIP / 2, 14, GRIP - 20, 0x8d96a6).setStrokeStyle(4, 0x3d3f4d), knob, scene.add.circle(0, 0, 19, 0xff8a3c, 0.9), scene.add.circle(0, 0, 10, 0xfff6c2)]);
  text(1110, 'Holes left before it\'s ruined', 26, '#cbbbe8');
  // One light to each hole it can take.
  const lights = Array.from({ length: HOLES }, (_, i) => scene.add.circle(360 + (i - (HOLES - 1) / 2) * 56, 1165, 16, 0xffb066).setStrokeStyle(4, 0x6a5c8c));

  // The finger that holds the torch. A second one changes nothing.
  let finger: Phaser.Input.Pointer | null = null;
  // Where the flame is from your finger. The torch never jumps: it moves as your finger does, wherever you put it down.
  let hold = { x: 0, y: 0 };
  let touched = false;
  const press = (p: Phaser.Input.Pointer) => {
    if (finger) return;
    finger = p;
    if (!touched) torch.setPosition(seam.tip.x, seam.tip.y); // the hand that shows how may have it elsewhere
    touched = true;
    hold = { x: torch.x - p.x, y: torch.y - p.y };
  };
  const lift = (p: Phaser.Input.Pointer) => {
    if (p === finger) finger = null;
  };
  const sparks = (at: Spot, n: number, colors: number[], reach = 60) => {
    for (let i = 0; i < n; i++) {
      const dot = scene.add.rectangle(at.x, at.y, 9, 9, colors[i % colors.length]);
      const angle = Math.random() * Math.PI * 2;
      const by = reach * (0.4 + Math.random());
      scene.tweens.add({ targets: dot, x: at.x + Math.cos(angle) * by, y: at.y + Math.sin(angle) * by + 20, alpha: 0, duration: 260 + Math.random() * 220, onComplete: () => dot.destroy() });
    }
  };
  let shown: string | null = null;
  const say = (msg: string, color: string) => {
    if (msg === shown) return;
    shown = msg;
    call.setText(msg).setColor(color);
  };

  const stop = () => {
    scene.input.off('pointerdown', press);
    scene.input.off('pointerup', lift);
    scene.input.off('pointerupoutside', lift);
    scene.events.off('update', update);
  };
  const finish = (won: boolean) => {
    stop();
    torch.setVisible(false);
    ring.setVisible(false);
    heat.setAlpha(0);
    say(won ? 'Sealed!' : 'It\'s ruined!', won ? '#ffd166' : '#ff8a9a');
    if (won) {
      const glow = scene.add.graphics();
      line(glow, seam.crack, 30, 0xffffff);
      scene.tweens.add({ targets: glow, alpha: 0, duration: 700 });
      shake(scene, 160, 0.008);
    } else shake(scene, 260, 0.014);
    scene.time.delayedCall(won ? 850 : 1000, () => done(won));
  };
  const show = (events: SeamEvent[]) => {
    for (const e of events) {
      if (e === 'lit') play('torch');
      else if (e === 'burnt' || e === 'cracked') {
        const at = seam.holes[seam.holes.length - 1];
        play('hole');
        shake(scene, 160, 0.01);
        scene.add.circle(at.x, at.y, 26, 0x07050d).setStrokeStyle(6, 0x8a3b22);
        scene.children.bringToTop(torch);
        sparks(at, 14, [0xff5a2b, 0xffb066, 0x4a2a1c], 110);
        lights[HOLES - seam.holes.length].setFillStyle(0x1d1630);
        hint = { until: scene.time.now + 900, msg: e === 'burnt' ? 'It burned through!' : 'It cooled and cracked!' };
      } else finish(e === 'won');
    }
  };
  let hint = { until: 0, msg: '' };
  let fizz = 0;
  let drawn = 0; // points of the weld on screen
  const update = (time: number, delta: number) => {
    const flame = finger?.isDown ? { x: finger.x + hold.x, y: finger.y + hold.y } : null;
    if (flame) torch.setPosition(flame.x, flame.y);
    else if (!touched) {
      // Until you touch it, the torch shows how: up the first stretch in its ring, and again.
      const at = ahead(Math.max(0, ((time % SHOW_MS) / SHOW_MS) * 1.3 - 0.2) * 260 - LEAD / 2);
      torch.setPosition(at.x, at.y);
      ring.setPosition(at.x, at.y);
    }
    torch.setAlpha(flame ? 1 : 0.65);
    knob.setScale(flame ? 1 : 1 + Math.sin(time / 160) * 0.12);
    torch.list.slice(2).forEach((o, i) => (o as Phaser.GameObjects.Arc).setScale((flame ? 1 : 0.5) + Math.sin(time / 45 + i) * 0.14));
    const before = seam.done;
    const events = seam.step(Math.min(delta, 60), flame);
    const { tip } = seam;
    if (touched) {
      const at = ahead(seam.done);
      ring.setPosition(at.x, at.y).setStrokeStyle(6, seam.touch === 'good' ? 0x8dff9a : seam.begun ? 0xff8a9a : 0xffd166);
    }
    const points = seam.crack.slice(0, Math.max(1, Math.round((seam.crack.length * seam.done) / seam.length)));
    if (points.length > drawn) {
      line(weld, points.slice(Math.max(0, drawn - 1)), 24, both);
      line(weld, points.slice(Math.max(0, drawn - 1)), 9, 0xfff3d0, 0.8);
      drawn = points.length;
    }
    if (seam.begun) {
      heat.setPosition(tip.x, tip.y).setFillStyle(seam.touch === 'off' ? 0x9bd0ff : 0xff5a2b, 0.15 + 0.75 * Math.max(seam.heat, seam.cold)).setScale(0.7 + Math.max(seam.heat, seam.cold));
      if (time < hint.until) say(hint.msg, '#ff8a9a');
      else say(...SAYS[seam.touch]);
    }
    if (seam.done > before && time > fizz) {
      fizz = time + FIZZ_MS;
      play('weld');
      sparks(tip, 3, [0xffffff, 0xffd166, both]);
    }
    show(events);
  };
  scene.input.on('pointerdown', press);
  scene.input.on('pointerup', lift);
  scene.input.on('pointerupoutside', lift);
  scene.events.on('update', update);
  scene.events.once('shutdown', stop);
  return seam;
}
