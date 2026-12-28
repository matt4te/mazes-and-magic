import Phaser from 'phaser';
import { AftermathScene } from './scenes/AftermathScene';
import { ArenaScene } from './scenes/ArenaScene';
import { BattleScene } from './scenes/BattleScene';
import { BoardScene } from './scenes/BoardScene';
import { ClassScene } from './scenes/ClassScene';
import { ClimbScene } from './scenes/ClimbScene';
import { CoverScene } from './scenes/CoverScene';
import { DescentScene } from './scenes/DescentScene';
import { ForkScene } from './scenes/ForkScene';
import { DraftScene } from './scenes/DraftScene';
import { DraggedScene } from './scenes/DraggedScene';
import { HoardScene } from './scenes/HoardScene';
import { HomeScene } from './scenes/HomeScene';
import { InterludeScene } from './scenes/InterludeScene';
import { JoinScene, type Joining } from './scenes/JoinScene';
import { MazeScene } from './scenes/MazeScene';
import { RelicScene } from './scenes/RelicScene';
import { OpeningScene } from './scenes/OpeningScene';
import { OutcastScene } from './scenes/OutcastScene';
import { TinkerScene } from './scenes/TinkerScene';
import { TwinsScene } from './scenes/TwinsScene';
import { SunriseScene } from './scenes/SunriseScene';
import { TitleScene } from './scenes/TitleScene';
import { UnlockScene } from './scenes/UnlockScene';
import { VictoryScene } from './scenes/VictoryScene';
import { startDeepTest } from './deepTest';
import { resetHeroes, settleOrder, TELLING } from './heroes';
import { STAND } from './introduce';
import { showPracticeLabel, practiceRun } from './practice';
import { floorScene } from './relics';
import type { Spell } from './spells';
import { practising, startAfresh } from './store';
import { makeCode } from './backup';
import { keepSafe } from './keep';
import { initAudio } from './audio';
import { initMusic, musicOn } from './music';
import { soundOn } from './sound';
import { loadFonts } from './ui';
import { startHelp } from './help';

initAudio(() => soundOn() || musicOn());
initMusic();

await loadFonts();
if ((!practising && (await keepSafe())) || startAfresh(makeCode)) {
  location.reload(); // some of what was put back or erased is held in memory by now
  await new Promise(() => {});
}
resetHeroes();
settleOrder();
startHelp();

// Before the game, since it also keeps frames coming in a preview pane that stalls.
const dev = import.meta.env.DEV ? await import('./devTools') : null;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#14101f',
  audio: { noAudio: true }, // src/sound.ts and src/music.ts make all the sound
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 720,
    height: 1280,
  },
  // The first scene starts by itself; a practice link goes straight to its floor instead.
  scene: practising ? [] : [TitleScene, OpeningScene, ClassScene, RelicScene, MazeScene, DescentScene, ForkScene, OutcastScene, TinkerScene, TwinsScene, HoardScene, JoinScene, BattleScene, AftermathScene, DraggedScene, ArenaScene, BoardScene, VictoryScene, UnlockScene, DraftScene, InterludeScene, ClimbScene, SunriseScene, HomeScene, CoverScene],
});
if (practising) {
  showPracticeLabel();
  game.events.once(Phaser.Core.Events.READY, () => {
    for (const [key, scene] of Object.entries({ MazeScene, ClassScene, RelicScene, DescentScene, ForkScene, OutcastScene, TinkerScene, TwinsScene, HoardScene, JoinScene, BattleScene, AftermathScene, DraggedScene, ArenaScene, VictoryScene, CoverScene })) game.scene.add(key, scene);
    const run = practiceRun();
    const play = () => game.scene.start(floorScene(run), run);
    if (TELLING) game.scene.start('JoinScene', { who: TELLING, from: { x: STAND.x, y: 420, scale: 4 }, onDone: play } satisfies Joining);
    else play();
  });
}

// Dev-only handle for debugging from the console; stripped from production builds.
if (import.meta.env.DEV) Object.assign(window, { game, deep: (floor?: number, spells?: Spell[], seed?: number) => startDeepTest(game, floor, spells, seed), t: dev?.testTools(game) });
