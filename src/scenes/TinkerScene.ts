import { fusedMaze, nearestFusion, TINKER_RANK, weldable, weldRank } from '../fusion';
import type { Hero } from '../heroes';
import { Runes } from '../runes';
import type { Seam } from '../seam';
import { playSeam } from '../seamPlay';
import { play } from '../sound';
import { heldCap, Known, MAX_RANK, PairKey, spellInfo } from '../spells';
import { GOLD, iconKey } from '../ui';
import { coverWhenAway } from './CoverScene';
import { Fusion, FuserScene } from './FuserScene';

// The Tinker: what she can weld for you, her game (src/seam.ts), and how it went. It runs on top of MazeScene, paused underneath, which
// owns the stakes and the save: it's told when her one try on this floor begins, and how it ended.

export type TinkerVisit = {
  goOn: boolean; // you can meet her again below
  held: Known[];
  hero: Hero;
  runes: Runes;
  onTry: (pair: PairKey) => void; // from here on, quitting loses it
  onLost: (pair: PairKey) => void;
  onFused: (pair: PairKey) => void;
  onDone: (end: 'left' | 'lost' | 'fused', pair?: PairKey) => void;
};

const COPPER = 0xe08a3c;
const COPPER_TEXT = '#ffc27a';

export class TinkerScene extends FuserScene {
  private visit!: TinkerVisit;
  seam?: Seam; // the game on screen; tests play it through this

  constructor() {
    super('TinkerScene', { name: 'The Tinker', sprite: 'tinker', trim: COPPER, text: COPPER_TEXT });
  }

  init(data: TinkerVisit) {
    this.visit = data;
  }

  create() {
    this.scene.bringToTop(); // a practice link adds MazeScene last
    play('tinker');
    if (weldable(this.visit.held).length) this.offer();
    else this.turnAway();
  }

  // No pair ready: what you're closest to. She comes along further down.
  private turnAway() {
    this.clear(0.8);
    this.card('"Nothing here fits together yet."');
    const near = nearestFusion(this.visit.held, TINKER_RANK);
    if (near) {
      const { fusion: f, needs } = near;
      this.formula(f, 560);
      this.text(360, 690, `Bring ${spellInfo(f.key).name} and ${spellInfo(f.with).name} to rank ${TINKER_RANK}`, 30, '#e9d8ff').setFontStyle('bold');
      this.text(360, 742, `${needs} more rank${needs === 1 ? '' : 's'} to go`, 28, '#ffd166');
    } else this.text(360, 620, `She welds the two spells of a pair into one, once both are rank ${TINKER_RANK}. You hold no pair yet.`, 30, '#e9d8ff');
    this.text(360, 812, this.visit.goOn ? 'You\'ll find her again further down' : 'She goes no deeper than this', 26, COPPER_TEXT);
    this.button(935, 'Leave', () => this.leave('left'));
  }

  private offer() {
    this.choices('"Those two would hold. Shall we?"', 'Which two should she weld?', weldable(this.visit.held), (f) => this.explain(f), () => this.leave('left'));
  }

  private explain(f: Fusion) {
    this.clear(0.8);
    const rank = weldRank(this.visit.held, f);
    const most = heldCap({ key: f.key, rank, with: f.with }, this.visit.hero);
    this.about(f, [
      [`Maze: ${fusedMaze(f, rank)}`, '#e9d8ff'],
      [`Battle: ${f.battle}`, '#ffb3a6'],
      [`One spell at rank ${rank}${rank < MAX_RANK ? `, the lower of the two. It holds ${most} charge${most === 1 ? '' : 's'} until it's rank ${MAX_RANK}` : ''}. A slot opens for a new one at rank 1.`, '#ffd166'],
      ['The Seam: a ring climbs the crack. Drag her torch to keep the flame inside it. Three holes and it\'s ruined.', COPPER_TEXT],
    ]);
    this.text(360, 915, 'One try a floor. If it fails, both spells lose all their charges', 26, '#ff8a9a').setFontStyle('bold');
    this.button(1015, 'Begin', () => this.attempt(f), GOLD);
    this.button(1125, 'Back', () => this.offer());
  }

  private attempt(f: Fusion) {
    this.visit.onTry(f.pair);
    this.clear(0.97);
    const uncover = coverWhenAway(this, true);
    const half = (s: Fusion['key']) => ({ icon: iconKey(s), color: spellInfo(s).color });
    this.seam = playSeam(this, [half(f.key), half(f.with)], (won) => {
      uncover();
      if (won) {
        this.visit.onFused(f.pair);
        this.merge(f, '"Good as new. Better, even."', this.visit.runes, () => this.leave('fused', f.pair));
      } else this.failed(f);
    });
  }

  private failed(f: Fusion) {
    this.visit.onLost(f.pair);
    this.clear(0.8);
    this.card('"Ah. That one\'s on the torch."');
    [f.key, f.with].forEach((s, i) => this.add.image(i ? 460 : 260, 560, iconKey(s)).setScale(7).setAlpha(0.45));
    this.text(360, 675, 'The weld burned through', 34, '#ff8a9a').setFontStyle('bold');
    this.text(360, 730, `${spellInfo(f.key).name} and ${spellInfo(f.with).name} have no charges left`, 28, '#e9d8ff');
    this.text(360, 812, this.visit.goOn ? 'You can try again further down' : 'She goes no deeper than this', 26, COPPER_TEXT);
    play('hurt');
    this.button(935, 'Leave', () => this.leave('lost'));
  }

  private leave(end: 'left' | 'lost' | 'fused', pair?: PairKey) {
    this.scene.resume('MazeScene');
    this.scene.stop();
    this.visit.onDone(end, pair);
  }
}
