// "How to play": a menu of sections, each with topics, each with its text. The words are in src/help.ts.
import Phaser from 'phaser';
import { HELP, helpFresh, HelpLine, HelpSection, HelpTopic, hidesSome, isFresh, markRead, safeIcon, shownLines, shownSections, shownTopics, topicFresh } from './help';
import { savedHero } from './heroes';
import { closeAll, GOLD_TEXT, NOTE, openRows, Row } from './rows';
import { play } from './sound';
import { glassKey } from './sprites';
import { DULL, frame, GOLD, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';
import { heroLook } from './unlock';

const TOP = 124;
const ROW_H = 136;
const GAP = 12;
const TEXT_X = 140;
const TEXT_W = 480;

const sprite = (key: string) => (key === 'hero' ? heroLook() : key === 'glass' ? glassKey(savedHero()) : key);

const toRow = (l: HelpLine): Row => rowOf(l, isFresh(l) ? () => markRead(l) : undefined);
const rowOf = ({ icon, label, color, text, indent, header }: HelpLine, fresh?: () => void): Row => ({
  header,
  fresh,
  ...('sprite' in icon ? { icons: [sprite(icon.sprite)] } : { dot: icon.dot }),
  trim: indent ? DULL : GOLD,
  name: label,
  color,
  lines: [{ msg: text, color: NOTE }],
});

type Choice = { name: string; icon: string; about: string; fresh: boolean; onTap: () => void };

/** The gold dot that says there's something new to read. */
const dot = (scene: Phaser.Scene, x: number, y: number) => scene.add.circle(x, y, 11, GOLD).setStrokeStyle(4, 0x14101f);

/** Puts the dot on a "How to play" button of this size. Returns what shows or hides it: call that whenever the button comes into view. */
export function helpDot(scene: Phaser.Scene, button: Phaser.GameObjects.Container, w: number, h: number) {
  const mark = dot(scene, w / 2 - 6, 6 - h / 2);
  button.add(mark);
  const update = () => void mark.setVisible(helpFresh());
  update();
  return update;
}

/** Opens the menu. Returns what closes it, from any depth. Uses no tweens, because a pause menu stops them. */
export function openHelp(scene: Phaser.Scene, { depth, onClose }: { depth: number; onClose: () => void }) {
  let clear: (() => void) | undefined; // takes down what's showing
  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    clear?.();
    onClose();
  };

  const menu = (heading: string, choices: Choice[], more: boolean, back: () => void) => {
    clear?.();
    const button = (y: number, w: number, h: number, trim: number, onTap: () => void) => {
      const bg = frame(scene, 360, y, w, h, trim, STONE).press();
      bg.on('pointerup', (p: Phaser.Input.Pointer) => {
        if (p.getDistance() > 30) return;
        play('tap');
        onTap();
      });
      return bg;
    };
    const big = (x: number, y: number, msg: string, size: number, color: string) => scene.add.text(x, y, msg, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: `${size}px`, color, fontStyle: 'bold' });
    const title = big(360, 62, heading, 56, GOLD_TEXT).setOrigin(0.5);
    title.setScale(Math.min(1, 480 / title.width));
    const rows = choices.flatMap(({ name, icon, about, fresh, onTap }, i) => {
      const y = TOP + ROW_H / 2 + i * (ROW_H + GAP);
      const image = scene.add.image(80, y, sprite(icon));
      image.setScale(64 / Math.max(image.width, image.height));
      const label = scene.add.text(TEXT_X, about ? y - 22 : y, name, { fontFamily: READ_FONT, fontSize: '36px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0, 0.5); // small pixel letters make its B a G
      label.setScale(Math.min(1, TEXT_W / label.width));
      const note = scene.add.text(TEXT_X, y + 24, about, { fontFamily: READ_FONT, fontSize: '25px', color: NOTE }).setOrigin(0, 0.5);
      for (let cut = about; note.width > TEXT_W; ) {
        cut = cut.slice(0, cut.lastIndexOf(' · '));
        note.setText(`${cut}…`);
      }
      return [button(y, 688, ROW_H, VIOLET, onTap), image, label, note, big(664, y, '›', 44, GOLD_TEXT).setOrigin(0.5), ...(fresh ? [dot(scene, 116, y - 40)] : [])];
    });
    // Only where there's room: a full menu has none.
    const end = TOP + choices.length * (ROW_H + GAP);
    const hint = more && end < 1100 ? [scene.add.text(360, end + 34, 'There\'s more to find in the dungeon', { fontFamily: READ_FONT, fontSize: '26px', color: NOTE }).setOrigin(0.5)] : [];
    const view = scene.add
      .container(0, 0, [scene.add.rectangle(360, 640, 720, 1280, 0x0b0814).setInteractive(), title, ...closeAll(scene, close), ...rows, ...hint, button(1212, 420, 84, VIOLET, back), big(360, 1212, 'Back', 42, '#e9d8ff').setOrigin(0.5)])
      .setDepth(depth);
    clear = () => view.destroy();
  };

  const showSections = () => {
    const sections = shownSections();
    const choices = sections.map((s) => {
      const topics = shownTopics(s);
      return { name: s.name, icon: safeIcon(s.icon, s.topics), about: s.about ?? topics.map((t) => t.name).join(' · '), fresh: topics.some(topicFresh), onTap: () => showTopics(s) };
    });
    menu('How to play', choices, sections.some(hidesSome) || sections.length < HELP.length, close);
  };
  const showTopics = (section: HelpSection) =>
    menu(section.name, shownTopics(section).map((t) => {
      const lines = shownLines(t);
      const labels = lines.map((l) => l.label).filter((l) => l !== t.name);
      return { name: t.name, icon: safeIcon(t.icon, [t]), about: lines.length > 1 ? labels.join(' · ') : '', fresh: topicFresh(t), onTap: () => showTopic(section, t) };
    }), hidesSome(section), showSections);
  const showTopic = (section: HelpSection, topic: HelpTopic) => {
    clear?.();
    clear = undefined;
    // Closing the page is one step up, unless the whole menu is closing.
    const up = () => open && showTopics(section);
    clear = openRows(scene, { title: topic.name, tabs: [{ name: topic.name, rows: () => shownLines(topic).map(toRow) }], depth, onClose: up, exit: { label: 'Topics', onTap: close } });
  };

  showSections();
  return close;
}
