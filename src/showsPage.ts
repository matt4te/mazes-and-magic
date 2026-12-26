// Dev only (shows.html, never in the build): plays each hero's show, or lays it out as pictures to check. See docs/code/testing.md.
// ?hero=petra plays it. Add &poses for all their drawings, or &sheet for the show frame by frame: &from=0&to=4000&step=200&crop=0,380,720,520&cols=5&size=0.5. &star: in starlight. &one: with a single torch, as once the Phase 10 mode is open.
import Phaser from 'phaser';
import { LIGHT, lightScale, makeLightTexture, themeOf } from './dungeon';
import { initAudio } from './audio';
import { Hero, heroInfo, HEROES } from './heroes';
import { DEED_HEROES } from './deeds';
import { FRIENDS } from './friend';
import { SHOWS, showHero } from './heroShow';
import { makeShowTextures } from './shows/stage';
import { play, soundOn } from './sound';
import { makeSpriteTextures, SPRITE_SIZE, starKey } from './sprites';
import { ARCH, HALL, makeHall, TITLE_PX, TORCH_SPOTS } from './titleArt';

const params = new URLSearchParams(location.search);
const ALL: Hero[] = [...HEROES, ...DEED_HEROES, ...FRIENDS];
let who = ALL.find((h) => h === params.get('hero')) ?? 'wizard';
let star = params.has('star');
let slow = false;
const pictures = params.has('poses') || params.has('sheet');
const TORCHES = params.has('one') ? TORCH_SPOTS.slice(0, 1) : TORCH_SPOTS;
const look = () => (star ? starKey(who) : who);

// The same places and sizes as TitleScene.
const SCALE = 10;
const FLOOR_Y = ARCH.floor * TITLE_PX;
const VIEW = { y: 385, height: 505 }; // the part of the title screen it plays in
const HERO_Y = FLOOR_Y + 6 - (SPRITE_SIZE / 2) * SCALE;

class ShowsScene extends Phaser.Scene {
  hero!: Phaser.GameObjects.Image;
  stop?: () => void;
  done = false;

  create() {
    if (!pictures) this.cameras.main.setScroll(0, VIEW.y);
    makeSpriteTextures(this);
    makeLightTexture(this);
    makeHall(this, themeOf(1), 'whole');
    this.add.image(0, 0, HALL).setOrigin(0).setScale(TITLE_PX);
    this.add.image(360, FLOOR_Y - 110, LIGHT).setScale(lightScale(330)).setTint(0xffa53a).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
    for (const { x, y } of TORCHES) {
      this.add.image(x, y - 24, LIGHT).setScale(lightScale(170)).setTint(0xff9a3c).setAlpha(0.45).setBlendMode(Phaser.BlendModes.ADD);
      this.add.image(x, y, 'torch').setScale(6);
    }
    this.add.ellipse(360, FLOOR_Y + 6, 150, 26, 0x000000, 0.45).setDepth(2);
    this.hero = this.add.image(360, HERO_Y, look()).setScale(SCALE).setDepth(2);
  }

  go() {
    this.stop?.();
    this.done = false;
    this.time.timeScale = this.tweens.timeScale = slow ? 0.35 : 1;
    this.stop = showHero(this, { hero: this.hero, who, x: 360, y: HERO_Y, scale: SCALE, look: look(), torches: TORCHES, depth: 3, onDone: () => (this.done = true) });
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#14101f',
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 720, height: pictures ? 1280 : VIEW.height },
  scene: ShowsScene,
});
const scene = () => game.scene.getScene('default') as ShowsScene;

function canvas(width: number, height: number) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4a4458';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px monospace';
  document.body.replaceChildren(c);
  return ctx;
}

function drawPoses() {
  const show = SHOWS[who];
  makeShowTextures(scene(), who, show, look());
  const keys = [look(), ...[...Object.keys(show.poses), ...Object.keys(show.held ?? {})].map((n) => `${look()}-${n}`), ...Object.keys(show.things ?? {}).map((n) => `show-${who}-${n}`)];
  const [cols, cell] = [6, 230];
  const ctx = canvas(cols * cell, Math.ceil(keys.length / cols) * cell);
  keys.forEach((key, i) => {
    const [x, y] = [(i % cols) * cell, Math.floor(i / cols) * cell];
    const img = scene().textures.get(key).getSourceImage() as HTMLCanvasElement;
    ctx.drawImage(img, x + 6, y + 22, img.width * 11, img.height * 11);
    ctx.fillText(key.split('-').pop()!, x + 8, y + 16);
  });
}

// Steps the game by hand, so the pictures are the same every time and need no waiting.
function drawSheet() {
  const num = (key: string, or: number) => Number(params.get(key) ?? or);
  const [from, to, step, cols, size] = [num('from', 0), num('to', 8000), num('step', 200), num('cols', 5), num('size', 0.5)];
  const [cx, cy, cw, ch] = (params.get('crop') ?? '0,380,720,520').split(',').map(Number);
  const shots: { ms: number; img: HTMLCanvasElement }[] = [];
  const FRAME = 10;
  let now = performance.now() + 1000;
  const ahead = Date.now() - now;
  Date.now = () => now + ahead; // tweens go by this clock
  const tick = () => game.step((now += FRAME), FRAME);
  tick();
  scene().go();
  for (let ms = 0; ms <= to; ms += FRAME) {
    tick();
    if (ms >= from && (ms - from) % step === 0) {
      const img = document.createElement('canvas');
      [img.width, img.height] = [cw * size, ch * size];
      img.getContext('2d')!.drawImage(game.canvas, cx, cy, cw, ch, 0, 0, img.width, img.height);
      shots.push({ ms, img });
    }
    if (scene().done) break;
  }
  const [w, h] = [cw * size + 4, ch * size + 4];
  const ctx = canvas(cols * w, Math.ceil(shots.length / cols) * h);
  shots.forEach(({ ms, img }, i) => {
    const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
    ctx.drawImage(img, x, y);
    ctx.strokeText(String(ms), x + 6, y + 18);
    ctx.fillText(String(ms), x + 6, y + 18);
  });
}

function drawBar() {
  const button = (label: string, on: boolean, go: () => void, face?: string) => {
    const b = document.createElement('button');
    b.ariaPressed = String(on);
    if (face) {
      const img = scene().textures.get(face).getSourceImage() as HTMLCanvasElement;
      const c = document.createElement('canvas');
      [c.width, c.height] = [img.width, img.height];
      c.getContext('2d')!.drawImage(img, 0, 0);
      b.append(c);
    }
    b.append(label);
    b.onclick = () => {
      go();
      play('tap');
      drawBar();
      scene().go();
    };
    return b;
  };
  document.getElementById('heroes')!.replaceChildren(...ALL.map((h) => button(heroInfo(h).name, h === who, () => (who = h), star ? starKey(h) : h)));
  document.getElementById('options')!.replaceChildren(button('Replay', false, () => {}), button('Slow motion', slow, () => (slow = !slow)), button('Starlight', star, () => (star = !star)));
}

if (!pictures) initAudio(soundOn);
game.events.once(Phaser.Core.Events.READY, () => {
  const wait = () => {
    if (!scene()?.hero) return void setTimeout(wait, 20);
    if (pictures) {
      game.loop.stop();
      if (params.has('poses')) drawPoses();
      else drawSheet();
      document.title = 'ready';
      return;
    }
    drawBar();
    scene().go();
  };
  wait();
});
