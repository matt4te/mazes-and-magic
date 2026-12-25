// A full-screen page of rows, split over tabs. "Your build" and a run's details are both made of these.
// It sizes its text to fit and splits a tab into pages when it can't, so whatever is listed needs no layout work.
import Phaser from 'phaser';
import { play } from './sound';
import { DULL, frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';

export type Line = { msg: string; color: string };
export type Row = {
  header?: string; // a heading above this row
  icons?: string[]; // one to three sprites
  trim?: number;
  name: string;
  color: string;
  right?: string; // beside the name
  lines: Line[];
};
export type RowTab = { name: string; rows: () => Row[] };

const TOP = 200;
const BOTTOM = 1150;
const SIZES = [25, 24, 23, 22]; // the largest that fits on one page is used
const PAGED = 24; // when none does
const GAP = 10;
// Where one, two or three icons sit beside a row, from the middle of their space.
const ICON_SPOTS = [
  { scale: 3.6, at: [[0, 0]] },
  { scale: 2.8, at: [[-14, -24], [14, 24]] },
  { scale: 2.6, at: [[0, -24], [-23, 21], [23, 21]] },
];

export const NOTE = '#cbbbe8';
export const GOLD_TEXT = '#ffd166';

type Options = { title: string; tabs: RowTab[]; depth: number; onClose: () => void };

/** Opens the page. Returns what closes it. Uses no tweens, because a pause menu stops them. */
export function openRows(scene: Phaser.Scene, { title: heading, tabs, depth, onClose }: Options) {
  let view: Phaser.GameObjects.Container | undefined;
  let tab = tabs[0];
  let page = 0;

  const close = () => {
    if (!view) return;
    view.destroy();
    view = undefined;
    onClose();
  };
  const title = (x: number, y: number, msg: string, size: number, color: string) =>
    scene.add.text(x, y, msg, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: `${size}px`, color, fontStyle: 'bold' }).setOrigin(0.5);
  const button = (x: number, y: number, w: number, h: number, msg: string, size: number, onTap: () => void, trim = VIOLET, fill = STONE, color = '#e9d8ff') => {
    const bg = frame(scene, x, y, w, h, trim, fill).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() > 30) return;
      play('tap');
      onTap();
    });
    return [bg, title(x, y, msg, size, color)];
  };

  // One row, drawn from y = 0 so it can be measured before it's placed.
  const drawRow = (row: Row, size: number) => {
    const parts: (Phaser.GameObjects.Text | Phaser.GameObjects.Image)[] = [];
    let y = 0;
    if (row.header) {
      parts.push(scene.add.text(24, y + 4, row.header, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '32px', color: GOLD_TEXT, fontStyle: 'bold' }));
      y += 48;
    }
    const top = y;
    const x = row.icons ? 124 : 40;
    const style = (n: number, color: string) => ({ fontFamily: READ_FONT, fontSize: `${n}px`, color });
    y += 12;
    const name = scene.add.text(x, y, row.name, { ...style(size + 5, row.color), fontStyle: 'bold' });
    const texts = [name];
    if (row.right) texts.push(scene.add.text(684, y + name.height / 2, row.right, style(size - 1, NOTE)).setOrigin(1, 0.5));
    y += name.height + 2;
    for (const { msg, color } of row.lines) {
      const line = scene.add.text(x, y, msg, { ...style(size, color), wordWrap: { width: 684 - x } });
      texts.push(line);
      y += line.height + 1;
    }
    const h = Math.ceil((y + 11 - top) / 4) * 4;
    const mid = top + h / 2;
    const spots = ICON_SPOTS[(row.icons?.length ?? 1) - 1];
    const icons = (row.icons ?? []).map((key, i) => scene.add.image(72 + spots.at[i][0], mid + spots.at[i][1], key).setScale(spots.scale));
    parts.push(frame(scene, 360, mid, 688, h, row.trim ?? DULL, PANEL), ...icons, ...texts);
    return { parts, h: top + h };
  };
  type Drawn = ReturnType<typeof drawRow>;
  const tall = (rows: Drawn[]) => rows.reduce((sum, r) => sum + r.h + GAP, -GAP);

  // Every row at the largest size that fits them all, or split over pages.
  const layOut = (rows: Row[]): Drawn[][] => {
    const drop = (drawn: Drawn[]) => drawn.forEach((r) => r.parts.forEach((p) => p.destroy()));
    for (const size of SIZES) {
      const drawn = rows.map((r) => drawRow(r, size));
      if (tall(drawn) <= BOTTOM - TOP) return [drawn];
      drop(drawn);
    }
    const pages: Drawn[][] = [[]];
    for (const r of rows.map((row) => drawRow(row, PAGED))) {
      const last = pages[pages.length - 1];
      if (last.length && tall([...last, r]) > BOTTOM - TOP) pages.push([r]);
      else last.push(r);
    }
    return pages;
  };

  const draw = () => {
    view?.destroy();
    const shade = scene.add.rectangle(360, 640, 720, 1280, 0x0b0814).setInteractive(); // swallows taps
    const parts: Phaser.GameObjects.GameObject[] = [shade, title(360, 62, heading, 56, GOLD_TEXT)];
    const w = 688 / tabs.length;
    tabs.forEach((t, i) => {
      const on = t === tab;
      parts.push(...button(16 + w * (i + 0.5), 146, w - 8, 76, t.name, 34, () => {
        tab = t;
        page = 0;
        draw();
      }, on ? GOLD : DULL, on ? STONE : PANEL, on ? GOLD_TEXT : '#8f7cb3'));
    });
    const pages = layOut(tab.rows());
    pages.forEach((rows, i) => {
      if (i !== page) return rows.forEach((r) => r.parts.forEach((p) => p.destroy()));
      let y = TOP;
      for (const r of rows) {
        for (const p of r.parts) p.y += y;
        parts.push(...r.parts);
        y += r.h + GAP;
      }
    });
    if (pages.length > 1) {
      const turn = (by: number) => () => {
        page += by;
        draw();
      };
      parts.push(...button(195, 1212, 310, 84, 'Back', 42, page ? turn(-1) : close)); // a page back, or out from the first
      parts.push(...(page < pages.length - 1 ? button(525, 1212, 310, 84, 'More ›', 38, turn(1), GOLD) : button(525, 1212, 310, 84, 'Close', 42, close)));
    } else parts.push(...button(360, 1212, 420, 84, 'Back', 42, close));
    view = scene.add.container(0, 0, parts).setDepth(depth);
  };

  draw();
  return close;
}
