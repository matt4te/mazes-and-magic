// Boss fight rules: plain data and functions, no drawing (BattleScene does that).
// You act, then the boss makes the move it showed. `takeTurn` changes the battle and returns what happened, in order.
import { at, Calling, CHANNEL_CASTS, CHANNEL_HIT, DUEL_EDGE, EDGES, GOLD_BLOW, GOLD_HIT, PATH_CUT, RAGE_HIT, SERVANT_BITE, SHADE_HIT, Trained, WARD_PLATE } from './calling';
import { Spirit, spiritInfo, TRIP, TRIP_BITES } from './spirit';
import { bossTimes, Mode } from './difficulty';
import { Casts, countCast, echoNext, RuneKey, runeOn, Runes } from './runes';
import { fusionOf } from './fusion';
import { ComboKey, Known, knownOf, paired, PairKey, Spell, spellInfo, trioed } from './spells';

export type BossKey = 'goblinKing' | 'spiderQueen' | 'lurker' | 'skeletonWarrior' | 'forgeGolem' | 'wraith' | 'mirrorWitch' | 'wizard' | 'timekeeper' | 'sleeper' | 'satan' | AltKey;
export type AltKey = 'candleMonk' | 'frostQueen' | 'magmaWyrm'; // stand in for the usual boss of a floor (ALTERNATES)
export type FormKey = Exclude<BossKey, 'wizard' | 'timekeeper' | 'sleeper' | 'satan'>; // the shapes the Evil Wizard can take
export type ArenaKey = 'goblin' | 'spider' | 'skeleton' | 'ghost' | 'ogre'; // the maze monsters you meet in the colosseum (src/arena.ts)
export type Fighter = BossKey | ArenaKey;
export type Action = Spell | 'staff';

type Move = {
  name: string;
  damage: number; // 0: it doesn't attack this turn
  say?: string; // what the message line reads when it isn't an attack
  info?: string; // what the "next move" box says about it, if it isn't an attack
  windup?: boolean; // if cancelled it has to be repeated, so the attack it sets up is delayed rather than skipped
  unseen?: boolean; // the boss is out of sight while this is its next move
  fades?: boolean; // it takes half damage for your next FADE_TURNS turns
  venom?: number; // if any of it gets through, you lose this much more health a turn for VENOM_TURNS turns; bites add up
  copies?: boolean; // she does whatever you just did, turned against you
  opens?: boolean; // his armor stays open for OPEN_TURNS turns
  locks?: boolean; // if it hits, one of your spells is locked for LOCK_TURNS turns
  stirs?: number; // it adds this to the Sleeper's own waking bar
  offers?: boolean; // it puts a deal to you (`b.deal`), to answer before your next action
  tolls?: boolean; // everything on the clock lands at once, with this on top
  lights?: number; // candles it lights, as it ends
  snuffs?: boolean; // all the candles go out with it
  under?: boolean; // he's under the lava while this is his next move, and your hits can't reach him
  dives?: boolean; // he goes under with it
  surfaces?: boolean; // he comes back up with it, worn out for WORN_TURNS turns
};

type Boss = {
  name: string;
  hp: number;
  sprite: string;
  intro: string;
  first: string;
  hides?: boolean; // its next move is a secret unless Reveal has exposed it
  rises?: boolean; // gets up once at RISE_HP, unless Banish lands the final blow
  armored?: boolean; // hits do half damage, until one of CRACK_HIT or more breaks through
  clocked?: boolean; // its attacks go on a clock (`b.clock`) and land two turns later
  sleeps?: boolean; // your hits wake it (`b.waking`), big ones much faster; awake (`b.awake`), it hits hard and takes more damage
  bargains?: boolean; // he offers deals instead of his great blow, until his last third, when he makes you pay for each one
  candles?: boolean; // lights candles (`b.candles`), and CANDLES of them mean a huge blow. Each hit you land puts one out
  freezes?: boolean; // what you do again within REPEAT_TURNS turns freezes (`b.iced`)
  moves: Record<string, Move>;
  next: (move: string) => string;
};

const FADE_TURNS = 2;
const LOCK_TURNS = 2;
const VENOM_TURNS = 3; // counting the turn it bites; every bite starts the count again
const EXPOSED_TURNS = 3; // long enough that casting Reveal whenever it's ready keeps the Lurker exposed
export const CRACK_HIT = 30; // damage in one hit that cracks the Forge Golem's armor (and isn't halved)
const CRACK_TURNS = 3;
const OPEN_TURNS = 2;
const RISE_HP = 0.3;
const BRACE_TURNS = 4; // after a full dodge or cancel, Blink and Freeze only halve its attacks for this long
const BRACED_BLOW = 0.5;
export const CANDLES = 4; // lit, they bring the Candle Monk's great blow
const FORM_CANDLES = 2; // already lit as the Evil Wizard takes his shape
const REPEAT_TURNS = 2; // how far back the Frost Queen remembers what you did
const ICE_TURNS = 3;
export const ICED_SWING = 0.5; // a frozen weapon still swings, but this much as hard
const WORN_TURNS = 2;
export const WORN_HURT = 1.5; // what your hits are multiplied by after the Magma Wyrm comes up

const coin = () => Math.random() < 0.5;

export const BOSSES: Record<Fighter, Boss> = {
  goblinKing: {
    name: 'Goblin King',
    hp: 150,
    sprite: 'goblinKing',
    intro: '"Who dares glide into MY hall?"',
    first: 'swipe',
    moves: {
      swipe: { name: 'Club swipe', damage: 11 },
      swipe2: { name: 'Club swipe', damage: 11 },
      windup: { name: 'Winding up', damage: 0, windup: true, say: 'is winding up. Get ready!', info: 'A big attack is coming' },
      charge: { name: 'Royal charge', damage: 32 },
    },
    // One or two swipes, then he winds up and charges.
    next: (move) => {
      if (move === 'windup') return 'charge';
      if (move === 'charge') return 'swipe';
      return move === 'swipe' && coin() ? 'swipe2' : 'windup';
    },
  },
  spiderQueen: {
    name: 'Spider Queen',
    hp: 168,
    sprite: 'spiderQueen',
    intro: '"Hush, little fly. Hold still."',
    first: 'bite',
    moves: {
      bite: { name: 'Venom bite', damage: 7, venom: 2 },
      bite2: { name: 'Venom bite', damage: 7, venom: 2 },
      windup: { name: 'Rearing up', damage: 0, windup: true, say: 'rears up, fangs dripping!', info: 'A big attack is coming' },
      strike: { name: 'Fang strike', damage: 22, venom: 3 },
    },
    next: (move) => {
      if (move === 'windup') return 'strike';
      if (move === 'strike') return 'bite';
      return move === 'bite' && coin() ? 'bite2' : 'windup';
    },
  },
  lurker: {
    name: 'Lurker',
    hp: 225,
    sprite: 'lurker',
    intro: '"You won\'t see it coming."',
    first: 'slash',
    hides: true,
    moves: {
      slash: { name: 'Knife slash', damage: 16 },
      slash2: { name: 'Knife slash', damage: 16 },
      vanish: { name: 'Vanish', damage: 0, windup: true, say: 'slips into the shadows...', info: 'A backstab will follow' },
      stalk: { name: 'Stalk', damage: 0, windup: true, unseen: true, say: 'circles you in the dark...', info: 'The backstab comes after this' },
      backstab: { name: 'Backstab', damage: 29, unseen: true },
    },
    // You always see him vanish; what you can't see is whether the backstab comes at once or a turn later.
    next: (move) => {
      if (move === 'vanish') return coin() ? 'stalk' : 'backstab';
      if (move === 'stalk') return 'backstab';
      if (move === 'backstab') return 'slash';
      return move === 'slash' && coin() ? 'slash2' : 'vanish';
    },
  },
  skeletonWarrior: {
    name: 'Skeleton Warrior',
    hp: 310,
    sprite: 'skeletonWarrior',
    intro: '"I have died before. It did not take."',
    first: 'slash',
    rises: true,
    moves: {
      slash: { name: 'Sword slash', damage: 16 },
      bash: { name: 'Shield bash', damage: 10 },
      windup: { name: 'Raising his sword', damage: 0, windup: true, say: 'raises his sword high!', info: 'A big attack is coming' },
      cleave: { name: 'Grave cleave', damage: 30 },
    },
    next: (move) => {
      if (move === 'slash') return coin() ? 'bash' : 'windup';
      if (move === 'bash') return 'windup';
      return move === 'windup' ? 'cleave' : 'slash';
    },
  },
  forgeGolem: {
    name: 'Forge Golem',
    hp: 445,
    sprite: 'forgeGolem',
    intro: '"FUEL. FOR. THE. FIRE."',
    first: 'punch',
    armored: true,
    moves: {
      punch: { name: 'Iron fist', damage: 18 },
      punch2: { name: 'Iron fist', damage: 18 },
      windup: { name: 'Stoking the fire', damage: 0, windup: true, say: 'stokes his fire. Get ready!', info: 'A big attack is coming' },
      slam: { name: 'Hammer slam', damage: 45 },
      vent: { name: 'Venting steam', damage: 0, opens: true, say: 'vents steam. His armor is open!', info: 'His armor will open' },
    },
    // The slam always leaves him open, so there's a way in without a big hit of your own.
    next: (move) => {
      if (move === 'windup') return 'slam';
      if (move === 'slam') return 'vent';
      if (move === 'vent') return 'punch';
      return move === 'punch' && coin() ? 'punch2' : 'windup';
    },
  },
  wraith: {
    name: 'Wraith',
    hp: 515,
    sprite: 'wraith',
    intro: '"Your magic... I will have it."',
    first: 'touch',
    moves: {
      touch: { name: 'Cold touch', damage: 15 },
      fade: { name: 'Fade', damage: 0, fades: true, say: 'fades. Your hits do half damage!', info: 'Takes half damage for 2 turns' },
      wail: { name: 'Stealing wail', damage: 16, locks: true },
      windup: { name: 'Gathering souls', damage: 0, windup: true, say: 'gathers souls. Get ready!', info: 'A big attack is coming' },
      rend: { name: 'Soul rend', damage: 44 },
    },
    next: (move) => {
      if (move === 'touch') return coin() ? 'fade' : 'wail';
      if (move === 'fade') return 'wail';
      if (move === 'wail') return 'windup';
      return move === 'windup' ? 'rend' : 'touch';
    },
  },
  mirrorWitch: {
    name: 'Mirror Witch',
    hp: 500,
    sprite: 'mirrorWitch',
    intro: '"Show me your tricks. I\'ll show you mine."',
    first: 'shards',
    moves: {
      shards: { name: 'Glass shards', damage: 15 },
      reflect: { name: 'Reflection', damage: 0, copies: true, info: 'Copies what you do now' },
      windup: { name: 'Raising her mirror', damage: 0, windup: true, say: 'raises her mirror high!', info: 'A big attack is coming' },
      storm: { name: 'Mirror storm', damage: 45 },
    },
    next: (move) => {
      if (move === 'shards') return 'reflect';
      if (move === 'reflect') return coin() ? 'shards' : 'windup';
      return move === 'windup' ? 'storm' : 'shards';
    },
  },
  wizard: {
    name: 'Evil Wizard',
    hp: 1050,
    sprite: 'evilWizard',
    intro: '"Twenty-four floors, to die at my feet."',
    first: 'bolt',
    moves: {
      bolt: { name: 'Shadow bolt', damage: 22 },
      windup: { name: 'Dark ritual', damage: 0, windup: true, say: 'begins a dark ritual. Get ready!', info: 'A big attack is coming' },
      doom: { name: 'Doom', damage: 64 },
      shift: { name: 'Shapeshift', damage: 0, windup: true, say: 'twists into another shape!' }, // what it says depends on the form
    },
    // A bolt, sometimes the ritual, then he takes a form. takeTurn() plays the form out and brings him back here.
    next: (move) => {
      if (move === 'bolt') return coin() ? 'windup' : 'shift';
      return move === 'windup' ? 'doom' : 'shift';
    },
  },
  timekeeper: {
    name: 'Timekeeper',
    hp: 840,
    sprite: 'timekeeper',
    intro: '"You are early. Everyone is, down here."',
    first: 'minute',
    clocked: true,
    moves: {
      second: { name: 'Second hand', damage: 17, say: 'sets the second hand' },
      minute: { name: 'Minute hand', damage: 24, say: 'sets the minute hand' },
      hour: { name: 'Hour hand', damage: 30, say: 'sets the hour hand' },
      wind: { name: 'Quarter bell', damage: 16, say: 'winds the clock!' },
      midnight: { name: 'Midnight', damage: 20, tolls: true },
    },
    // Two or three hands, then he winds the clock, and the turn after that it strikes.
    next: (move) => {
      if (move === 'second') return coin() ? 'minute' : 'hour';
      if (move === 'minute') return coin() ? 'hour' : 'wind';
      if (move === 'hour') return 'wind';
      return move === 'wind' ? 'midnight' : 'second';
    },
  },
  sleeper: {
    name: 'Sleeper',
    hp: 1000,
    sprite: 'sleeper',
    intro: 'It is asleep. Big hits will wake it...',
    first: 'dream',
    sleeps: true,
    moves: {
      dream: { name: 'Uneasy dream', damage: 13 },
      dream2: { name: 'Uneasy dream', damage: 13 },
      nightmare: { name: 'Nightmare', damage: 22, stirs: 18 },
      grasp: { name: 'Waking grasp', damage: 42 },
      crush: { name: 'World crush', damage: 51 },
      gaze: { name: 'Open eye', damage: 59 },
    },
    // Asleep it dreams, on and on. Awake it goes through its last three, each worse than the one before.
    next: (move) => {
      if (move === 'grasp') return 'crush';
      if (move === 'crush') return 'gaze';
      return move === 'dream' ? (coin() ? 'dream2' : 'nightmare') : move === 'dream2' ? 'nightmare' : 'dream';
    },
  },
  satan: {
    name: 'Satan',
    hp: 1140,
    sprite: 'satan',
    intro: '"You opened my gate. Let me thank you."',
    first: 'claw',
    bargains: true,
    moves: {
      claw: { name: 'Burning claw', damage: 18 },
      lash: { name: 'Barbed tail', damage: 23 },
      wings: { name: 'Wing storm', damage: 18 },
      offer: { name: 'A bargain', damage: 0, windup: true, offers: true, say: 'holds out his hand...', info: 'He will offer you a deal' },
      gather: { name: 'Calling hellfire', damage: 0, windup: true, say: 'calls up hellfire. Get ready!', info: 'Damnation is coming' },
      wrath: { name: 'Damnation', damage: 76 },
    },
    // Two or three blows, then a deal, and Damnation if you turn it down. In his last third takeTurn() puts `gather` in place of the deal.
    next: (move) => {
      if (move === 'offer' || move === 'gather') return 'wrath';
      return move === 'wrath' ? 'claw' : move === 'claw' ? 'lash' : move === 'lash' && coin() ? 'wings' : 'offer';
    },
  },
  // The alternates, each on the floor of an earlier one (ALTERNATES).
  candleMonk: {
    name: 'Candle Monk',
    hp: 240,
    sprite: 'candleMonk',
    intro: '"One flame for each of your sins."',
    first: 'lash',
    candles: true,
    moves: {
      lash: { name: 'Wax lash', damage: 21, lights: 1 },
      chant: { name: 'Chant', damage: 0, lights: 2, say: 'chants. Two more flames!', info: 'He will light 2 candles' },
      vigil: { name: 'Last vigil', damage: 42, snuffs: true },
    },
    // takeTurn() puts `vigil` next once all the candles burn.
    next: (move) => (move === 'lash' ? 'chant' : 'lash'),
  },
  frostQueen: {
    name: 'Frost Queen',
    hp: 340,
    sprite: 'frostQueen',
    intro: '"How dull. You did that already."',
    first: 'shard',
    freezes: true,
    moves: {
      shard: { name: 'Ice shard', damage: 17 },
      gust: { name: 'Bitter wind', damage: 12 },
      windup: { name: 'Calling the storm', damage: 0, windup: true, say: 'calls up a storm. Get ready!', info: 'A big attack is coming' },
      blizzard: { name: 'Blizzard', damage: 34 },
    },
    next: (move) => {
      if (move === 'shard') return coin() ? 'gust' : 'windup';
      if (move === 'gust') return 'windup';
      return move === 'windup' ? 'blizzard' : 'shard';
    },
  },
  magmaWyrm: {
    name: 'Magma Wyrm',
    hp: 395,
    sprite: 'magmaWyrm',
    intro: '"The fire was mine before the forge was."',
    first: 'bite',
    moves: {
      bite: { name: 'Molten bite', damage: 16 },
      bite2: { name: 'Molten bite', damage: 16 },
      dive: { name: 'Diving', damage: 0, windup: true, dives: true, say: 'dives under the lava!', info: 'Only burning will reach him' },
      spit: { name: 'Lava spit', damage: 12, under: true },
      erupt: { name: 'Eruption', damage: 41, under: true, surfaces: true },
    },
    next: (move) => {
      if (move === 'dive') return 'spit';
      if (move === 'spit') return 'erupt';
      return move === 'erupt' ? 'bite' : move === 'bite' ? 'bite2' : 'dive';
    },
  },
  // The colosseum's fighters: maze monsters, each with a version of its trick. Their health and blows grow with the depth (src/arena.ts).
  goblin: {
    name: 'Goblin',
    hp: 52,
    sprite: 'goblin',
    intro: '',
    first: 'jab',
    moves: {
      jab: { name: 'Jab', damage: 19 },
      windup: { name: 'Lining you up', damage: 0, windup: true, say: 'lines you up. Get ready!', info: 'A charge is coming' },
      charge: { name: 'Charge', damage: 48 },
    },
    next: (move) => (move === 'jab' ? 'windup' : move === 'windup' ? 'charge' : 'jab'),
  },
  spider: {
    name: 'Spider',
    hp: 46,
    sprite: 'spider',
    intro: '',
    first: 'bite',
    moves: {
      bite: { name: 'Venom bite', damage: 12, venom: 4 },
      bite2: { name: 'Venom bite', damage: 12, venom: 4 },
      web: { name: 'Spinning a web', damage: 0, say: 'spins a web and rests', info: 'It rests this turn' },
    },
    next: (move) => (move === 'bite' ? 'bite2' : move === 'bite2' ? 'web' : 'bite'),
  },
  skeleton: {
    name: 'Skeleton',
    hp: 48,
    sprite: 'skeleton',
    intro: '',
    first: 'slash',
    rises: true,
    moves: {
      slash: { name: 'Rusty slash', damage: 21 },
      rattle: { name: 'Bone rattle', damage: 15 },
    },
    next: (move) => (move === 'slash' ? 'rattle' : 'slash'),
  },
  ghost: {
    name: 'Ghost',
    hp: 42,
    sprite: 'ghost',
    intro: '',
    first: 'touch',
    moves: {
      touch: { name: 'Cold touch', damage: 17 },
      chill: { name: 'Stealing chill', damage: 19, locks: true },
    },
    next: (move) => (move === 'touch' ? 'chill' : 'touch'),
  },
  ogre: {
    name: 'Ogre',
    hp: 78,
    sprite: 'ogre',
    intro: '',
    first: 'swat',
    moves: {
      swat: { name: 'Swat', damage: 21 },
      windup: { name: 'Raising its fists', damage: 0, windup: true, say: 'raises both fists. Get ready!', info: 'A slam is coming' },
      slam: { name: 'Slam', damage: 60 },
      tired: { name: 'Catching its breath', damage: 0, say: 'catches its breath', info: 'It does nothing this turn' },
    },
    next: (move) => (move === 'swat' ? 'windup' : move === 'windup' ? 'slam' : move === 'slam' ? 'tired' : 'swat'),
  },
};
// What's on his clock when the fight starts, and again after it strikes: a turn to breathe, then this.
const FRESH_CLOCK = ['', 'second'];

// The Sleeper. Its first move awake, how full the waking bar gets, and what one hit adds to it: the square of the damage,
// so one of 40 wakes it as much as sixteen of 10.
const WOKEN = 'grasp';
export const WAKE_FULL = 100;
const wakes = (n: number) => (n * n) / 26;
const DOZE = 6; // what it settles by each turn
export const AWAKE_TURNS = 3;
export const AWAKE_HURT = 2; // what your hits are multiplied by while it's awake
const DARKER = 0.2; // each time it sinks back to sleep its dreams hit this much harder, so waiting it out doesn't work

// Satan. When he stops bargaining, what each deal you took adds to his blows from then on, what a deal can take from your health,
// and how little of it he'll leave you with.
const COLLECT_HP = 1 / 3;
export const GRUDGE = 0.08;
const DEAL_HP = 0.1;
const DEAL_HP_LEAST = 0.4;
// Spells you can win a fight with. He never seals the last one you have.
const ATTACKERS: Spell[] = ['blast', 'banish', 'lightning', 'ember', 'drain'];

/** Beating this floor's boss wins the run. */
export const LAST_FLOOR = 24;
/** The floors of a `deep` run (see Carry in src/run.ts). Nothing on screen may say how many there are. */
export const DEEP_FIRST = 25;
export const DEEP_LAST = 33;
/** What the wizard left on the walls, read on the way down to these floors of a `deep` run. */
export const WRITINGS: Record<number, string> = {
  25: "On the wall, in the wizard's hand: 'Something down here is counting. I never learned to what.'",
  28: "The same hand, shakier: 'It sleeps across a gate. I gave it the dawn, so it would never wake.'",
  31: "Burned into the rock, the last thing he wrote: 'He will offer you a bargain. He offered me one.'",
};
/** The deepest floor of theirs that's finished. */
export const DEEP_OPEN = 33;
/** Beating this floor's boss looks like the end of the run, and isn't (InterludeScene). */
export const FALSE_END = 30;
export const lastFloor = (deep: boolean) => (deep ? DEEP_OPEN : LAST_FLOOR);

/** Every third floor has a boss behind its exit door, and ends its zone. */
export const ZONE_FLOORS = 3;
// Those of a deep run.
const DEEP_ORDER: BossKey[] = ['timekeeper', 'sleeper', 'satan'];
const ORDER: BossKey[] = ['goblinKing', 'spiderQueen', 'lurker', 'skeletonWarrior', 'forgeGolem', 'wraith', 'mirrorWitch', 'wizard', ...DEEP_ORDER];
export const bossOn = (floor: number): BossKey | null => (floor % ZONE_FLOORS === 0 ? (ORDER[floor / ZONE_FLOORS - 1] ?? null) : null);
/** Who can take a floor's usual boss's place. src/foes.ts decides when. */
export const ALTERNATES: Record<number, AltKey> = { 9: 'candleMonk', 12: 'frostQueen', 15: 'magmaWyrm' };
/** The alternates a run has met, or is about to, by floor. */
export type Foes = Partial<Record<number, AltKey>>;
/** The boss at the end of the floor this run is on. Ask this, not bossOn(), for anything about who it is. */
export const foeOf = (run: { level: number; foes?: Foes }): BossKey | null => (bossOn(run.level) && run.foes?.[run.level]) || bossOn(run.level);
export const bossName = (boss: BossKey) => BOSSES[boss].name;
/** The same at the start of a sentence: Satan goes without a "The". */
export const named = (boss: BossKey) => (BOSSES[boss].bargains ? '' : 'The ') + bossName(boss);

// ---- The Evil Wizard's forms ----

// He takes an earlier boss's shape for a few turns: its looks, its trick, and then its heaviest blow. One of these plans each time.
const PLANS: Record<FormKey, string[][]> = {
  goblinKing: [['swipe', 'windup', 'charge']],
  spiderQueen: [['bite', 'windup', 'strike']],
  lurker: [['slash', 'vanish', 'backstab'], ['vanish', 'stalk', 'backstab']],
  skeletonWarrior: [['slash', 'windup', 'cleave'], ['bash', 'windup', 'cleave']],
  forgeGolem: [['punch', 'windup', 'slam']],
  wraith: [['fade', 'wail', 'rend']],
  mirrorWitch: [['reflect', 'windup', 'storm']],
  candleMonk: [['lash', 'chant', 'lash']], // the great blow cuts in if you let the candles burn
  frostQueen: [['shard', 'windup', 'blizzard']],
  magmaWyrm: [['bite', 'dive', 'erupt']],
};
const FORM_HP = 90; // damage that breaks a form early
const FORM_RISE = 0.4; // the share of that the Skeleton Warrior's form gets back, once
const FORM_BLOW = 64; // every form's heaviest blow
const FORM_GROWTH: Record<FormKey, number> = { goblinKing: 1.75, spiderQueen: 1.5, lurker: 1.33, skeletonWarrior: 1.44, forgeGolem: 1.2, wraith: 1.33, mirrorWitch: 1.4, candleMonk: 1.4, frostQueen: 1.44, magmaWyrm: 1.2 }; // what its other attacks are multiplied by

/** The shapes he can take in a run: the bosses you met on it, and the usual ones where you met none. */
const facesOf = (foes: Foes = {}) => ORDER.slice(0, ORDER.indexOf('wizard')).map((usual, i) => foes[(i + 1) * ZONE_FLOORS] ?? usual) as FormKey[];

function shuffledForms(faces: FormKey[], last?: FormKey): FormKey[] {
  const forms = [...faces];
  for (let i = forms.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [forms[i], forms[j]] = [forms[j], forms[i]];
  }
  return forms[0] === last ? forms.reverse() : forms; // never the same one twice running
}

/** Who you're facing right now: the boss, or the form the Evil Wizard has taken. */
export const shape = (b: Battle): Fighter => b.form?.key ?? b.boss;

// ---- Spells in battle ----

type BattleSpell = { power: number[]; cooldown: number; text: (n: number) => string }; // power by rank; cooldown: turns until you can cast it again

const REVEAL_BOOST = [75, 85, 100, 115, 130]; // % on your next hit
export const BATTLE_SPELLS: Record<Spell, BattleSpell> = {
  blast: { power: [16, 21, 27, 34, 42], cooldown: 1, text: (n) => `${n} damage` },
  ward: { power: [20, 25, 31, 38, 48], cooldown: 2, text: (n) => `Absorbs ${n} this turn` },
  freeze: { power: [8, 10, 12, 15, 19], cooldown: 5, text: (n) => `${n} damage, cancels its move` },
  reveal: { power: [6, 8, 10, 12, 15], cooldown: 2, text: () => '' },
  blink: { power: [5, 7, 9, 11, 14], cooldown: 5, text: (n) => `Dodge next attack, hit for ${n}` },
  banish: { power: [34, 42, 53, 66, 82], cooldown: 3, text: (n) => `Charge a turn, then ${n} damage` },
  lightning: { power: [10, 13, 16, 20, 25], cooldown: 2, text: (n) => `Hits twice for ${n}` },
  ember: { power: [5, 6, 8, 10, 12], cooldown: 3, text: (n) => `Burns for ${n}, 4 turns` },
  drain: { power: [8, 10, 12, 15, 19], cooldown: 3, text: (n) => `${n} damage, heals the same` },
  thorns: { power: [15, 19, 24, 30, 38], cooldown: 4, text: (n) => `${n} back per hit, 3 turns` },
  hex: { power: [35, 40, 45, 50, 55], cooldown: 4, text: (n) => `Boss deals ${n}% less, 3 turns` },
  decoy: { power: [15, 19, 23, 29, 36], cooldown: 5, text: (n) => `Takes the next ${n} damage` },
  recall: { power: [45, 54, 63, 72, 80], cooldown: 4, text: (n) => `Heals back ${n}% of the last hit` },
  gust: { power: [8, 10, 13, 16, 20], cooldown: 5, text: (n) => `${n} damage, delays its move` },
  tame: { power: [8, 10, 13, 16, 20], cooldown: 4, text: (n) => `Bites for ${n} each turn` },
  swap: { power: [30, 35, 40, 45, 50], cooldown: 4, text: (n) => `Turns ${n}% of its next blow on it` },
  quake: { power: [12, 15, 19, 24, 30], cooldown: 3, text: (n) => `Hits ${n}, +${QUAKE_MORE * 100}% per spent spell` },
  flare: { power: [14, 18, 23, 29, 36], cooldown: 2, text: (n) => `Hits ${n}, +${FLARE_MORE * 100}% at full health` },
};
// Fused spells do what both halves do in one turn, so each has its own numbers here. `cooldown` works like a spell's own, and
// `power` is the share of both halves' strength it keeps. These keep them about as good as each other (FUSED=1 in scripts/sim.ts).
export const FUSED: Record<string, { cooldown: number; power: number }> = {
  shatter: { cooldown: 4, power: 1.3 },
  firestorm: { cooldown: 4, power: 0.95 },
  bristle: { cooldown: 4, power: 1.1 },
  vanish: { cooldown: 4, power: 1.1 },
  aftershock: { cooldown: 4, power: 1.1 },
  trueSight: { cooldown: 4, power: 0.7 },
  siphon: { cooldown: 5, power: 0.93 },
  backdraft: { cooldown: 4, power: 1.1 },
  bloodBond: { cooldown: 4, power: 1 },
  familiar: { cooldown: 4, power: 0.95 },
  ensnare: { cooldown: 4, power: 1.2 },
  landslide: { cooldown: 4, power: 1.25 },
  daybreak: { cooldown: 4, power: 0.8 },
  lightningRod: { cooldown: 4, power: 0.8 },
  homeward: { cooldown: 4, power: 1.1 },
  witchlight: { cooldown: 4, power: 1 },
  shadowstep: { cooldown: 5, power: 0.9 },
  permafrost: { cooldown: 4, power: 1.45 },
};
/** How strong a spell you hold is in a fight, on its own or as half of a fused one. */
function strength(held: Known[], s: Spell) {
  const k = knownOf(held, s);
  const fusion = fusionOf(k);
  return Math.round(BATTLE_SPELLS[s].power[(k?.rank ?? 1) - 1] * (fusion ? FUSED[fusion.pair].power : 1));
}

// What pairs and trios of spells add (see PAIRS and TRIOS in src/spells.ts).
const SHATTER_HIT = 1.5; // Blast, the turn after Freeze
const AVALANCHE_HIT = 1.5; // Blast and Lightning, for AVALANCHE_TURNS after Freeze
const AVALANCHE_TURNS = 2;
const PHANTOM_BACK = 0.2; // of an attack you fully dodge. Half was far too strong: 99% wins on floor 24, 88% careless
const REAPER_HIT = 2; // Banish, on a hexed boss
const WILDFIRE_BURN = 0.25; // of what Ward absorbs, each turn
const SIPHON_HEAL = 1.25; // Drain, on a hexed boss. Double was far too strong: 78% wins on floor 24 with no upgrades
const TRUE_SIGHT_BOOST = 0.75; // the share of Reveal's bonus an instant Banish keeps
const BRISTLE_BACK = 1; // of what Ward absorbs
const VANISH_DECOY = 0.15; // of a Decoy, for each dodge
const FIRESTORM_BURN = 2; // of the burn's damage, on each Lightning hit
const BACKDRAFT_BURN = 1.5; // of Ember's own burn, so fanning it twice adds nothing
const BOND_HEAL = 0.5; // of each bite
const ENSNARE_HIT = 1.5; // what Swap turns back, while Thorns is up
const QUAKE_MORE = 0.25; // for each other spell that's recovering
const TEMPEST_HIT = 1 / 3; // of Quake and of Flare, on top of Gust
const ROD_HITS = 3; // Lightning's, while a decoy stands
const BAIT_HIT = 0.5; // of Lightning, when Swap turns a blow back
const HOMEWARD_WARD = 0.5; // of what Recall heals
const SHADOW_HIT = 0.5; // more for Banish, after a dodge
const MOTH_BURN = 1.5; // the burn, on a hexed boss
const FLARE_MORE = 0.75; // on a boss at full health, and less the more it's hurt

// Each weapon also makes everything your spells do to the boss hit harder.
const SPELL_BONUS = 0.03;
/** How much harder your spells hit: the weapon's share, and `sharp` % from the Sharp mind boon. */
export const spellBonus = (weapon = 0, sharp = 0) => SPELL_BONUS * weapon + sharp / 100;
const sharpen = (n: number, bonus: number) => Math.round(n * (1 + bonus));

// Petra hits harder with her weapon, and softer with spells. Only her own swing is multiplied: what the weapon upgrades add counts once.
// Matt found her far too strong at 3 (upgrades included) and 0.95. Whole runs won with half the upgrades and with nearly all (HERO=petra in the
// simulator, SLIP=0.25): 62% and 84% then, 27% and 57% now, where a hero without a perk wins about 55% and 79%. Gliding unhurt and her fewer
// maze charges aren't counted in that.
export const BRAWN_WEAPON = 3;
export const BRAWN_SPELLS = 0.8;
/** A bonus with her share multiplied in. */
export const forBrawn = (bonus: number, times: number) => (1 + bonus) * times - 1;

// The trader's battle potion: every hit of yours does this much more, for your first turns of one fight.
export const POTION_HIT = 0.4;
export const POTION_TURNS = 5;
const potionBonus = (b: Battle, turns = 1) => (b.potion >= turns ? POTION_HIT : 0);
/** How much harder a spell cast now hits. Banish lands a turn later, by when the potion may have worn off. */
// `cast`: the spell being cast, for what only counts once.
export const hitBonus = (b: Battle, spell?: Spell, cast = spell) => forBrawn(spellBonus(b.weapon, b.sharp) + potionBonus(b, spell === 'banish' ? 2 : 1) + raging(b) + keen(b) + rich(b) + (cast ? charged(b, cast) + ambush(b, cast) : 0), b.brawn ? BRAWN_SPELLS : 1);
const swingBonus = (b: Battle, own = true) => forBrawn(potionBonus(b) + raging(b) + rich(b) + (own ? ambush(b, 'staff') : 0), b.iced.staff ? ICED_SWING : 1);

// ---- Your class (src/calling.ts) ----

const trained = (b: Battle, key: Calling, by: [number, number, number]) => (b.calling?.key === key ? at(by, b.calling.rank) : 0);
/** Berserker: how much harder you hit now, by the health you've lost. */
export const raging = (b: Battle) => (trained(b, 'rage', RAGE_HIT) / 100) * (1 - b.hp / b.maxHp);
/** Duelist: how much harder your spells hit, by the weapon hits you've landed in this fight. */
export const keen = (b: Battle) => (trained(b, 'duel', DUEL_EDGE) / 100) * (b.edge ?? 0);
/** Goldblood: how much harder you hit, by the gold you hold. */
export const rich = (b: Battle) => Math.min(Math.floor((b.calling?.gold ?? 0) / GOLD_BLOW), trained(b, 'gold', GOLD_HIT)) / 100;
/** Channeler: how much harder this spell hits, once you've cast enough others. */
export const charged = (b: Battle, spell: Spell) => (HITTERS.includes(spell) && (b.channel ?? 0) >= CHANNEL_CASTS ? trained(b, 'channel', CHANNEL_HIT) / 100 : 0);
// Shade: what adds to your first hit. A burn, thorns, a counter and your pet's bite aren't it.
const DIRECT: Action[] = ['staff', 'blast', 'freeze', 'reveal', 'banish', 'lightning', 'drain', 'gust', 'quake', 'flare'];
export const ambush = (b: Battle, from: Action = 'staff') => (!b.sprung && DIRECT.includes(from) ? Math.max(0, trained(b, 'shade', SHADE_HIT) - 1) : 0);
/** Gravecaller: what the servant does each turn, before anything that makes your weapon hit harder. */
const servantBite = (b: Battle, playerLevel: number) => Math.round(staffDamage(playerLevel, b.weapon) * trained(b, 'grave', SERVANT_BITE));
/** Pathfinder: the share of the boss's health you've already taken off as the fight begins. */
export const scouted = (b: Battle) => Math.min(b.calling?.ends ?? 0, trained(b, 'path', PATH_CUT)) / 100;

/** What your weapon does to the boss now, before any strong hit. */
export const weaponHit = (b: Battle, playerLevel: number) => sharpen(staffDamage(playerLevel, b.weapon, b.brawn), swingBonus(b));
const HITTERS: Spell[] = ['blast', 'freeze', 'reveal', 'blink', 'banish', 'lightning', 'ember', 'drain', 'thorns', 'gust', 'tame', 'quake', 'flare']; // whose power is damage

// Banish's damage with the Reaper trio, before hitBoss() multiplies it by Reveal's bonus (`boost`). This makes the two bonuses
// add up instead: multiplied, they beat the last boss every time.
// `more`: the Shadowstep pair's share, which adds up with it too.
const reaped = (n: number, boost: number, more = 0) => Math.round((n * (REAPER_HIT + more + boost)) / (1 + boost));

/** How many times Lightning hits now. */
const zaps = (b: Battle, held: Known[]) => (b.decoy > 0 && paired(held, 'lightningRod') ? ROD_HITS : 2);
/** What Banish gains from your last dodge. */
const shadowed = (b: Battle, held: Known[]) => (b.poised && paired(held, 'shadowstep') ? SHADOW_HIT : 0);
/** What multiplies a burn now. */
const scorching = (b: Battle, held: Known[]) => (b.hex.turns > 0 && trioed(held, 'mothFlame') ? MOTH_BURN : 1);
/** The button Freeze is on, if Quake would make it recover sooner. */
const thawing = (b: Battle, held: Known[]) => {
  const key = paired(held, 'permafrost') ? knownOf(held, 'freeze')?.key : undefined;
  return key && key !== 'quake' && b.cooldowns[key] ? key : undefined;
};

/** The burn once Gust has fanned it, with the Backdraft pair. */
const fanned = (b: Battle, held: Known[]) => Math.max(b.burn.power, Math.round(strength(held, 'ember') * BACKDRAFT_BURN));

/** How many spells are recovering, as Quake counts them. Gust is two with the Landslide pair, and always is when it's part of the same spell. */
function recovering(b: Battle, held: Known[]) {
  const slides = paired(held, 'landslide');
  return held.reduce((n, k) => {
    if (k.key === 'quake') return n + (k.with === 'gust' ? 2 : 0);
    return n + (!b.cooldowns[k.key] ? 0 : slides && (k.key === 'gust' || k.with === 'gust') ? 2 : 1);
  }, 0);
}
/** What Quake does now, against its own power. */
const quaking = (b: Battle, held: Known[]) => 1 + QUAKE_MORE * recovering(b, held);
/** Whether Gust is recovering, which counts double for Quake with the Landslide pair. */
const slid = (b: Battle, held: Known[]) => paired(held, 'landslide') && !!b.cooldowns.gust;

/** What the Tempest trio adds to Gust. */
const stormed = (held: Known[]) => (trioed(held, 'tempest') ? Math.round((strength(held, 'quake') + strength(held, 'flare')) * TEMPEST_HIT) : 0);

/** Whether Reveal has shown Flare where to shine, with the Daybreak pair. */
const dawned = (b: Battle, held: Known[]) => b.boost > 0 && paired(held, 'daybreak');
/** What Flare does now, against its own power. */
const flaring = (b: Battle, held: Known[]) => 1 + FLARE_MORE * (dawned(b, held) ? 1 : Math.min(1, b.bossHp / bossMaxHp(b)));

/** What Recall would heal right now. */
const recallHeal = (b: Battle, percent: number) => Math.min(b.maxHp - b.hp, Math.round((b.struck * percent) / 100));

/** What a button says instead while a pair or trio (or, for Recall, the last hit) changes what the spell does, or null. */
export function pairText(b: Battle, key: Spell, held: Known[]) {
  const n = BATTLE_SPELLS[key].power[(held.find((k) => k.key === key)?.rank ?? 1) - 1];
  const hit = (dmg: number) => sharpen(Math.round(dmg), hitBonus(b, undefined, key));
  if (key === 'blast' && b.chilled > 0 && trioed(held, 'avalanche')) return `Avalanche: ${hit(n * AVALANCHE_HIT)} damage`;
  if (key === 'lightning' && b.chilled > 0 && trioed(held, 'avalanche')) {
    const burns = b.burn.turns > 0 && paired(held, 'firestorm');
    return `${burns ? '' : 'Avalanche: hits '}${zaps(b, held)} x ${hit(n * AVALANCHE_HIT)}${burns ? `, +${hit(b.burn.power * FIRESTORM_BURN)} burn each` : ''}`;
  }
  if (key === 'blast' && b.chilled > 0 && paired(held, 'shatter')) return `Shatter: ${hit(n * SHATTER_HIT)} damage`;
  if (key === 'drain' && b.hex.turns > 0 && paired(held, 'siphon')) return `${hit(n)} damage, heals ${Math.round(hit(n) * SIPHON_HEAL)}`;
  if (key === 'banish') {
    const reaps = b.hex.turns > 0 && trioed(held, 'reaper');
    const sees = b.boost > 0 && paired(held, 'trueSight');
    const boost = (b.boost * (sees ? TRUE_SIGHT_BOOST : 1)) / 100;
    const more = shadowed(b, held);
    if (reaps || sees) return `${reaps ? 'Reaper: strikes' : 'Strikes'} now for ${hit((reaps ? reaped(n, boost, more) : n * (1 + more)) * (1 + boost))}`;
    if (more) return `Shadowstep: charge, then ${hit(n * (1 + more))}`;
  }
  if (key === 'lightning' && b.burn.turns > 0 && paired(held, 'firestorm')) return `${zaps(b, held)} x ${hit(n)}, +${hit(b.burn.power * FIRESTORM_BURN)} burn each`;
  if (key === 'lightning' && zaps(b, held) > 2) return `Lightning Rod: hits ${zaps(b, held)} x ${hit(n)}`;
  if (key === 'ember' && scorching(b, held) > 1) return `Burns for ${hit(n * MOTH_BURN)} while hexed`;
  if (key === 'gust' && b.burn.turns > 0 && paired(held, 'backdraft')) return `${hit(n + stormed(held))} damage, ${b.braced > 0 ? 'halves' : 'delays'} it, burn ${hit(fanned(b, held))}`;
  if (key === 'gust' && trioed(held, 'tempest')) return `Tempest: ${hit(n + stormed(held))} damage, ${b.braced > 0 ? 'halves' : 'delays'} it`;
  if (key === 'quake' && recovering(b, held)) return `${slid(b, held) ? 'Landslide: ' : ''}${hit(n * quaking(b, held))} damage, +${Math.round((quaking(b, held) - 1) * 100)}%`;
  if (key === 'flare' && dawned(b, held)) return `Daybreak: ${hit(Math.round(n * flaring(b, held)) * (1 + b.boost / 100))} damage`;
  if (key === 'flare' && b.hex.turns > 0 && paired(held, 'witchlight')) return `${hit(n * flaring(b, held))} damage, hex lasts longer`;
  if (key === 'flare') return `${hit(n * flaring(b, held))} damage, +${Math.round((flaring(b, held) - 1) * 100)}% for its health`;
  if (key === 'tame') {
    const bite = hit(biteOf(n, b.spirit));
    return paired(held, 'bloodBond') ? `Bites for ${bite}, heals ${Math.round(bite * BOND_HEAL)} a turn` : `Bites for ${bite} each turn`;
  }
  if (key === 'swap' && b.boost > 0 && trioed(held, 'puppeteer')) return `Puppeteer: turns ${n}%, +${b.boost}% harder`;
  if (key === 'swap' && b.thorns.turns > 0 && paired(held, 'ensnare')) return `Turns ${n}% of a blow, x${ENSNARE_HIT}`;
  if (key === 'swap' && b.pet && paired(held, 'familiar')) return `Turns ${n}% of a blow, pet stays`;
  if (key === 'blink' && b.braced === 0 && trioed(held, 'phantom')) return `Dodge, hit for ${hit(n)} + 1/5 back`;
  if (key === 'blink' && b.braced === 0 && paired(held, 'vanish')) return `Dodge, hit for ${hit(n)}, leave a decoy`;
  if (key === 'recall') {
    const heal = recallHeal(b, n);
    if (heal <= 0) return 'No hit to heal back yet';
    const guards = paired(held, 'homeward') ? `, absorbs ${Math.round(heal * HOMEWARD_WARD)}` : '';
    return paired(held, 'aftershock') ? `Heals ${heal}, hits ${hit(heal)}${guards}` : `Heals back ${heal}${guards}`;
  }
  if (key === 'ward' && trioed(held, 'wildfire')) return `Absorbs ${n}, hits back and burns`;
  if (key === 'ward' && paired(held, 'bristle')) return `Absorbs ${n}, all hits back`;
  return null;
}

const BURN_TURNS = 4;
const THORN_TURNS = 3;
const HEX_TURNS = 3;

/** What a fused spell's button says. */
export function fusedText(b: Battle, k: Known, held: Known[]) {
  const power = (s: Spell) => strength([k], s);
  const hit = (s: Spell, times = 1) => sharpen(Math.round(power(s) * times), hitBonus(b, undefined, s));
  switch (fusionOf(k)?.pair) {
    case 'shatter': return `${b.braced > 0 ? 'Halves' : 'Stops'} its move, ${hit('freeze') + hit('blast', SHATTER_HIT)} damage`;
    case 'firestorm': return `2 x ${hit('lightning') + hit('ember', FIRESTORM_BURN)}, then burns`;
    case 'bristle': return `Absorbs ${power('ward')}, ${hit('thorns')} back a hit`;
    case 'vanish': return `${b.braced > 0 ? 'Halve' : 'Dodge'}, hit ${hit('blink')}, decoy ${power('decoy')}`;
    case 'aftershock': {
      const heal = recallHeal(b, power('recall'));
      return `${hit('blast') + (heal > 0 ? hit('recall', heal / power('recall')) : 0)} damage, heals ${Math.max(0, heal)}`;
    }
    case 'trueSight': return `Strikes now for ${hit('reveal') + Math.round(hit('banish') * (1 + (REVEAL_BOOST[k.rank - 1] * TRUE_SIGHT_BOOST) / 100))}`;
    case 'siphon': return `Hex, ${hit('drain')} damage, heals ${Math.round(hit('drain') * SIPHON_HEAL)}`;
    case 'backdraft': return `${b.braced > 0 ? 'Halves' : 'Delays'} it, ${hit('gust', 1 + stormed(held) / power('gust'))} damage, burn ${hit('ember', BACKDRAFT_BURN)}`;
    case 'landslide': return `${b.braced > 0 ? 'Halves' : 'Delays'} it, ${hit('gust', 1 + stormed(held) / power('gust')) + hit('quake', quaking(b, held))} damage`;
    case 'daybreak': return `Hits for ${hit('reveal') + Math.round(hit('flare', 1 + FLARE_MORE) * (1 + REVEAL_BOOST[k.rank - 1] / 100))}, as if unhurt`;
    case 'lightningRod': return `Decoy ${power('decoy')}, then hits ${ROD_HITS} x ${hit('lightning')}`;
    case 'homeward': {
      const heal = Math.max(0, recallHeal(b, power('recall')));
      return `Absorbs ${power('ward') + Math.round(heal * HOMEWARD_WARD)}, heals back ${heal}`;
    }
    case 'witchlight': return `Hex for ${HEX_TURNS + 1} turns, ${hit('flare', flaring(b, held))} damage`;
    case 'shadowstep': return `${b.braced > 0 ? 'Halve' : 'Dodge'}, hit ${hit('blink')}, then Banish ${hit('banish', b.braced > 0 ? 1 : 1 + SHADOW_HIT)}`;
    case 'permafrost': return `${b.braced > 0 ? 'Halves' : 'Stops'} its move, ${hit('freeze') + hit('quake', quaking(b, held))} damage`;
    case 'bloodBond': return `Drains ${hit('drain')}, then bites for ${hit('tame', biteOf(power('tame'), b.spirit) / power('tame'))}`;
    case 'ensnare': return `Thorns ${hit('thorns')}, turns ${power('swap')}% of a blow`;
    case 'familiar': return `Bites for ${hit('tame', biteOf(power('tame'), b.spirit) / power('tame'))}, turns ${power('swap')}% of a blow`;
    default: return '';
  }
}

export function battleText(key: Spell, rank: number, braced = false, bonus = 0, spirit?: Spirit | null) {
  const power = key === 'tame' ? biteOf(BATTLE_SPELLS[key].power[rank - 1], spirit) : BATTLE_SPELLS[key].power[rank - 1];
  const n = HITTERS.includes(key) ? sharpen(power, bonus) : power;
  if (braced && key === 'blink') return `Halve next attack, hit for ${n}`;
  if (braced && (key === 'freeze' || key === 'gust')) return `${n} damage, halves its attack`;
  return key === 'reveal' ? `${n} damage, next hit +${REVEAL_BOOST[rank - 1]}%` : BATTLE_SPELLS[key].text(n);
}

// Always available, so you can't run out of things to do while your spells recover. Capped just under a rank 1 Blast.
// The staff, then the weapons that replace it (bought on the upgrade board). Each adds 2 damage, makes spells hit harder (SPELL_BONUS) and keeps the perks before it.
export const WEAPONS = [
  { name: 'Staff', icon: 'icon-staff', color: 0xe9d8ff },
  { name: 'Mystic Dagger', icon: 'icon-dagger', color: 0xc77dff },
  { name: 'Storm Hammer', icon: 'icon-hammer', color: 0x7bdff2 }, // every 3rd hit does double
  { name: 'Rune Sword', icon: 'icon-sword', color: 0x8ab4ff }, // and that hit takes a turn off your cooldowns
  { name: 'Orb of Power', icon: 'icon-power', color: 0xffb627 }, // and it does triple
  { name: 'Soul Scythe', icon: 'icon-scythe', color: 0x7ff0bf }, // and every hit heals you
];
const COMBO = 3;
const SCYTHE_HEAL = 0.25;
export const comboTimes = (weapon: number) => (weapon >= 4 ? 3 : weapon >= 2 ? 2 : 1);
/** Weapon hits until the one that does more, counting it; 0 if the weapon has none. */
export const comboIn = (b: Battle) => (b.weapon >= 2 ? COMBO - b.swings : 0);
export const staffDamage = (playerLevel: number, weapon = 0, brawn = false) => Math.min(11, 5 + playerLevel) * (brawn ? BRAWN_WEAPON : 1) + 2 * weapon;

// ---- The fight ----

export type Battle = {
  mode: Mode; // the difficulty level, for the boss's strength
  match: number; // multiplies the boss's health, and its blows by a third as much: below 1 for a weak build, above it for a strong one (src/power.ts)
  boss: Fighter;
  floor: number;
  bossHp: number;
  move: string; // what the boss does after your next action
  hp: number;
  maxHp: number;
  cooldowns: Partial<Record<Spell, number>>; // turns left; missing or 0 means ready
  ward: number; // damage absorbed this turn
  decoy: number; // damage your decoy can still take for you
  pet?: number; // what your spirit pet bites for each turn, until a blow gets through to you. Fights saved before there were any don't have it
  spirit?: Spirit | null; // whose bite it is (src/spirit.ts)
  nerve?: number; // blows it still takes to scare it off
  bites?: number; // so far, towards the Fox's next trip
  tripped?: boolean; // the Fox did: the boss's next blow is weaker
  turning?: number; // Swap: the % of the boss's next blow that hits it instead of you. Fights saved before there was any don't have it
  struck: number; // the last hit that got through to you, until Recall heals it back
  dodge: number; // the hit you give back when you dodge; 0: not dodging
  charging: number; // Banish damage that lands on your next turn
  poised?: boolean; // Shadowstep: you dodged, so the next Banish hits harder. Fights saved before there was any don't have it
  boost: number; // % on your next hit
  chilled: number; // turns left in which Blast (and Lightning, with Avalanche) can shatter the ice, counting this one
  burn: { turns: number; power: number };
  thorns: { turns: number; power: number };
  hex: { turns: number; power: number };
  exposed: number; // turns the Lurker's next move stays visible
  braced: number; // turns Blink and Freeze only halve its attacks
  glass: number; // damage the Mirror Witch's copy of a Ward or Blink still absorbs
  cursed: { turns: number; power: number }; // her copy of Hex: your hits do this many % less
  cracked: number; // turns the Forge Golem's armor stays open
  faded: number; // turns the Wraith takes half damage
  lock: { spell: Spell | null; turns: number };
  venom: { turns: number; power: number }; // power: the health you lose each turn
  risen: boolean; // the Skeleton Warrior has used up his second life
  wind: boolean; // Second wind: the next blow that would finish you doesn't
  quick: boolean; // Quick cast: the next spell needs no time to recover
  swift: boolean; // and slow spells recover a turn sooner, all fight
  weapon: number; // which of WEAPONS you hold
  sharp: number; // % your spells hit harder, from a boon
  calling?: Trained; // your class (src/calling.ts). Not in the colosseum
  channel?: number; // Channeler: spells cast since the last charged one
  sprung?: boolean; // Shade: the first hit has landed
  plate?: number; // Warden: what the shield can still take
  edge?: number; // Duelist: weapon hits so far that make your spells stronger
  brawn?: boolean; // you play Petra
  shell?: boolean; // you play Gibbz, and his shell will still take the next hit that gets through
  potion: number; // turns left of the trader's battle potion, counting this one
  runes: Runes; // carved on your spells
  casts: Casts; // in this fight, towards Echo's next one
  opened?: Spell[]; // cast at least once, for a deep Haste. Fights saved before there were any don't have it
  swings: number; // its hits since the last strong one
  form: { key: FormKey; plan: string[]; hp: number; max: number } | null; // the Evil Wizard's current shape: its moves after `move`, and the damage left to break it
  forms: FormKey[]; // the shapes he takes next, in order
  faces: FormKey[]; // all those he can take in this run
  candles: number; // lit by the Candle Monk
  recent: (Action | '')[]; // what you did in your last REPEAT_TURNS turns, for the Frost Queen
  iced: Partial<Record<Action, number>>; // what she has frozen, and for how many turns more
  worn: number; // turns the Magma Wyrm takes more damage, after coming up
  clock: string[]; // the Timekeeper's moves that land this turn and next ('' for none); `move` lands the turn after. Fights saved before he existed don't have it
  waking: number; // how near the Sleeper is to waking, up to WAKE_FULL
  awake: number; // its moves left before it sinks back to sleep; 0: asleep
  naps: number; // times it has gone back to sleep
  full: number; // your full health as the fight began, before any deals
  deal: Deal | null; // Satan's offer, waiting for your answer: call answerDeal() before the next takeTurn()
  deals: number; // how many you took
  sealed: Spell[]; // spells they cost you, for the rest of the fight
  arena?: { left: ArenaKey[]; size: number; tough: number; might: number }; // in the colosseum: who's still to come, how many there were, and what multiplies their health and their blows
  wroth: boolean; // his last third: no more deals, and his blows grow with those you took
};

/** What a deal costs you, for the rest of the fight. */
export type Deal = { kind: 'seal'; spell: Spell } | { kind: 'health'; n: number };

export type BattleEvent =
  | { type: 'cast'; spell: Action; fused?: PairKey } // fused: the spell the Twins made of it (src/fusion.ts)
  | { type: 'pair'; key: ComboKey } // a pair or trio you hold goes off
  | { type: 'rune'; key: RuneKey; spell: Spell } // the rune on that spell just helped you
  | { type: 'release' } // a charged Banish goes off
  | { type: 'hitBoss'; n: number; from: Action; boosted?: boolean; dulled?: boolean; waking: number } // dulled: armor or glass took some of it
  | { type: 'copied'; spell: Action; kind: 'guard' | 'curse'; n: number } // she turned your spell into her own defence
  | { type: 'bossHeal'; n: number }
  | { type: 'cracked' }
  | { type: 'heal'; n: number }
  | { type: 'bossMove'; name: string; attack: boolean; say?: string; tolls?: boolean; stirs?: boolean; dives?: boolean; under?: boolean; surfaces?: boolean }
  | { type: 'cancelled' }
  | { type: 'delayed' } // Gust: it does nothing this turn, and the same move comes next
  | { type: 'braced'; attack: boolean } // Blink, Freeze or Gust met a braced boss: its attack is halved, and anything else goes ahead
  | { type: 'dodged' }
  | { type: 'hitYou'; n: number; absorbed: number; decoyed: number; shelled: number; plated: number } // absorbed: by a ward; decoyed: by your decoy; shelled: by Gibbz's shell
  | { type: 'petGone' } // a blow got through to you, and your pet ran off
  | { type: 'petStays' } // it did, but it takes more than that
  | { type: 'ambush' } // the Shade's first hit: it comes next
  | { type: 'servant' } // the Gravecaller's strikes: its hit comes next
  | { type: 'tripped' } // the Fox: the boss's next blow is weaker
  | { type: 'locked'; spell: Spell }
  | { type: 'bitten'; n: number } // venom got in: you now lose n a turn
  | { type: 'venom'; n: number } // and it does its work
  | { type: 'candles'; n: number; lit: boolean } // how many burn now, and whether he lit one or you put one out
  | { type: 'vigil' } // all of them burn: his great blow is next
  | { type: 'froze'; action: Action }
  | { type: 'missed'; from: Action } // your hit can't reach him under the lava
  | { type: 'worn' } // he's up again, and worn out
  | { type: 'rose'; hp: number }
  | { type: 'form'; key: FormKey } // the Evil Wizard takes a shape
  | { type: 'unform'; broken: boolean } // and loses it: you broke it, or its time was up
  | { type: 'woke' } // the Sleeper opens its eyes
  | { type: 'slept' } // and shuts them again
  | { type: 'wroth'; deals: number } // Satan is done bargaining, and collects
  | { type: 'next'; key: ArenaKey } // the one you fought is down, and the next comes out
  | { type: 'wind'; hp: number } // Second wind got you back up
  | { type: 'won'; by: Action } // by: what landed the final blow
  | { type: 'lost' };

const SLOW = 3; // turns of recovery from which Quick cast takes one off

/** Turns until you can cast it again. Quick cast and the Haste rune each take one off. */
const recovery = (k: Known, swift: boolean, haste: boolean) => {
  const fusion = fusionOf(k);
  const { cooldown } = fusion ? FUSED[fusion.pair] : BATTLE_SPELLS[k.key];
  return cooldown - (swift && cooldown >= SLOW ? 1 : 0) - (haste ? 1 : 0);
};

/** Whether Echo makes the next cast of this spell need no time to recover. */
export const echoing = (b: Battle, key: Spell, joined?: Spell) => [key, joined].some((s) => s && echoNext(b.runes, b.casts, s));

/** Whether a deep Haste does the same: on its first cast of the fight. */
export const rushing = (b: Battle, key: Spell, joined?: Spell) => !b.opened?.includes(key) && [key, joined].some((s) => s && (runeOn(b.runes, s, 'haste')?.haste ?? 0) > 1);

export const battleHp = (hearts: number, playerLevel: number) => 60 + 10 * hearts + 5 * (playerLevel - 1);

const WIND_HP = 0.25; // of your full health

// `perks`: what your permanent upgrades and boons bring to the fight.
export function startBattle(floor: number, hearts: number, playerLevel: number, perks: { hp?: number; wind?: boolean; quick?: boolean; weapon?: number; sharp?: number; potion?: boolean; runes?: Runes; spirit?: Spirit | null; mode?: Mode; match?: number; brawn?: boolean; shell?: boolean; calling?: Trained; foes?: Foes } = {}): Battle {
  const boss = foeOf({ level: floor, foes: perks.foes }) ?? 'goblinKing';
  const faces = facesOf(perks.foes);
  const hp = battleHp(hearts, playerLevel) + (perks.hp ?? 0);
  const none = () => ({ turns: 0, power: 0 });
  const b: Battle = { mode: perks.mode ?? 'gaming', match: perks.match ?? 1, boss, floor, bossHp: 0, move: BOSSES[boss].first, hp, maxHp: hp, cooldowns: {}, ward: 0, decoy: 0, struck: 0, dodge: 0, charging: 0, boost: 0, chilled: 0, burn: none(), thorns: none(), hex: none(), exposed: 0, braced: 0, glass: 0, cursed: none(), cracked: 0, faded: 0, lock: { spell: null, turns: 0 }, venom: none(), risen: false, wind: perks.wind ?? false, quick: perks.quick ?? false, swift: perks.quick ?? false, weapon: perks.weapon ?? 0, sharp: perks.sharp ?? 0, brawn: perks.brawn ?? false, shell: perks.shell ?? false, potion: perks.potion ? POTION_TURNS : 0, runes: { ...perks.runes }, spirit: perks.spirit ?? null, casts: {}, swings: 0, form: null, forms: shuffledForms(faces), faces, candles: 0, recent: [], iced: {}, worn: 0, clock: BOSSES[boss].clocked ? [...FRESH_CLOCK] : [], waking: 0, awake: 0, naps: 0, full: hp, deal: null, deals: 0, sealed: [], wroth: false };
  b.calling = perks.calling;
  b.plate = Math.round((b.maxHp * trained(b, 'ward', WARD_PLATE)) / 100);
  b.bossHp = Math.round(bossMaxHp(b) * (1 - scouted(b)));
  return b;
}

/** A fight in the colosseum: `foes` one after another, on one bar of health. */
export function startArena(foes: ArenaKey[], tough: number, might: number, hearts: number, playerLevel: number, perks: Parameters<typeof startBattle>[3]): Battle {
  const b = startBattle(0, hearts, playerLevel, perks);
  b.shell = false; // only for bosses
  b.calling = undefined; // the same
  b.plate = 0;
  b.arena = { left: foes.slice(1), size: foes.length, tough, might };
  b.boss = foes[0];
  b.move = BOSSES[b.boss].first;
  b.bossHp = bossMaxHp(b);
  return b;
}

// What multiplies a boss's health and blows, on floors 3, 6, 9 and so on: `boss` in src/difficulty.ts, on top of the numbers in BOSSES.
// Venom, the Mirror Witch's copies and what it takes to break a form don't grow. `npm run sim -- normal` measures it: see "Difficulty levels" in ROADMAP.md.
const bossStrength = (b: Battle) => bossTimes(b.mode, b.floor, ZONE_FLOORS); // the colosseum has its own, in src/arena.ts

const blowTimes = (b: Battle) => b.arena?.might ?? bossStrength(b) * (1 - (1 - b.match) / 3);

export const bossMaxHp = (b: Battle) => Math.round(BOSSES[b.boss].hp * (b.arena?.tough ?? bossStrength(b) * b.match));

/** Whether this boss's attacks go on a clock. */
export const clocked = (b: Battle) => !!BOSSES[shape(b)].clocked;

/** Whether this boss sleeps until your hits wake it. */
export const sleeps = (b: Battle) => !!BOSSES[shape(b)].sleeps;

/** What will land on you this turn, the next and the one after, as things stand. All of it is certain, except that a coming strike can still add to the last. */
export function clockFace(b: Battle): { n: number; name: string; tolls: boolean }[] {
  const { moves, next } = BOSSES[b.boss];
  const times = blowTimes(b);
  const slot = (keys: string[], turn: number) => {
    const set = keys.filter(Boolean).map((key) => moves[key]);
    const tolls = set.some((m) => m.tolls);
    const weaker = (b.hex.turns > turn ? 1 - b.hex.power / 100 : 1) * (turn === 0 ? trips(b) : 1); // a hex counts when the attack lands
    return { n: Math.round(set.reduce((sum, m) => sum + m.damage, 0) * times * weaker), name: tolls ? 'Midnight' : (set[0]?.name ?? ''), tolls };
  };
  const [now, soon] = b.clock;
  if (moves[b.move].tolls) return [slot([now, soon, b.move], 0), slot([FRESH_CLOCK[0]], 1), slot([FRESH_CLOCK[1]], 2)];
  if (b.move === 'wind') return [slot([now], 0), slot([soon, b.move, next(b.move)], 1), slot([FRESH_CLOCK[0]], 2)];
  return [slot([now], 0), slot([soon], 1), slot([b.move], 2)];
}

const trips = (b: Battle) => (b.tripped ? 1 - TRIP : 1);
// What your pet's bite does, out of the spell's own damage.
const biteOf = (n: number, spirit?: Spirit | null) => Math.round(n * (spirit ? spiritInfo(spirit).bite : 1));

// The damage the boss's next move would do, before any ward.
export function incoming(b: Battle) {
  if (clocked(b)) return clockFace(b)[0].n;
  const { moves } = BOSSES[shape(b)];
  let n = moves[b.move].damage;
  if (b.form) n = n === Math.max(...Object.values(moves).map((m) => m.damage)) ? FORM_BLOW : n * FORM_GROWTH[b.form.key];
  if (b.awake === 0 && b.naps > 0) n *= 1 + DARKER * b.naps;
  if (b.wroth) n *= 1 + GRUDGE * b.deals;
  n *= blowTimes(b) * trips(b);
  return Math.round(n * (b.hex.turns > 0 ? 1 - b.hex.power / 100 : 1));
}

// Whether you can see the boss's next move.
export const moveShown = (b: Battle) => !BOSSES[shape(b)].hides || b.exposed > 0;

// ---- The Mirror Witch's copies ----

const CURSE_TURNS = 2;
// What her copy of each spell hits you for, against the spell's own power. Ward and Blink become a guard, and Hex a curse on you.
const COPY_HIT: Partial<Record<Spell, number>> = { blast: 1.1, freeze: 2, reveal: 2, banish: 0.75, lightning: 1.8, ember: 3, drain: 1.5, thorns: 1, gust: 2, tame: 2, quake: 1.5, flare: 1.3 };
const COPY_GUARD: Partial<Record<Spell, number>> = { ward: 1, blink: 2, decoy: 1, recall: 0.5, swap: 0.5 }; // these two powers are percentages

/** What she would do to you if you took this action now. A Freeze that isn't braced cancels it instead. */
export function mirrored(b: Battle, action: Action, held: Known[], playerLevel: number): { kind: 'hit' | 'guard' | 'curse'; n: number } {
  const weaker = b.hex.turns > 0 ? 1 - b.hex.power / 100 : 1;
  if (action === 'staff') return { kind: 'hit', n: Math.round(staffDamage(playerLevel) * weaker) };
  const n = strength(held, action);
  if (action === 'hex') return { kind: 'curse', n };
  const guard = COPY_GUARD[action];
  return guard ? { kind: 'guard', n: Math.round(n * guard) } : { kind: 'hit', n: Math.round(n * COPY_HIT[action]! * weaker) };
}

/** Whether the boss's next move copies yours. */
export const copying = (b: Battle) => !!BOSSES[shape(b)].moves[b.move].copies;

/** Whether the boss's armor is up right now. */
export const armorUp = (b: Battle) => !!BOSSES[shape(b)].armored && b.cracked === 0;

// What the "next move" box says about a move that isn't an attack.
export const moveInfo = (b: Battle) => (b.boss === 'wizard' && b.move === 'shift' ? `Becomes the ${BOSSES[b.forms[0]].name}` : (BOSSES[shape(b)].moves[b.move].info ?? ''));

// ---- Satan's deals ----

/** What he asks for: one of your spells or a tenth of your health, whichever he can still take. */
function makeDeal(b: Battle, held: Known[]): Deal | null {
  const open = held.map((k) => k.key).filter((key) => !b.sealed.includes(key));
  const attackers = open.filter((key) => ATTACKERS.includes(key));
  const spells = open.length > 2 ? open.filter((key) => attackers.length > 1 || key !== attackers[0]) : [];
  const n = Math.round(b.full * DEAL_HP);
  const health = b.maxHp - n >= b.full * DEAL_HP_LEAST;
  if (spells.length && (!health || coin())) return { kind: 'seal', spell: spells[Math.floor(Math.random() * spells.length)] };
  return health ? { kind: 'health', n } : null;
}

/** Your answer. Taking it costs you, but his great blow doesn't come. It isn't a turn. */
export function answerDeal(b: Battle, take: boolean) {
  const { deal } = b;
  b.deal = null;
  if (!deal || !take) return;
  b.deals++;
  if (deal.kind === 'seal') b.sealed.push(deal.spell);
  else {
    b.maxHp -= deal.n;
    b.hp = Math.min(b.hp, b.maxHp);
  }
  b.move = BOSSES[b.boss].first;
}

/** Whether he's under the lava, where only burning reaches him. */
export const submerged = (b: Battle) => !!BOSSES[shape(b)].moves[b.move].under;

/** Whether the Frost Queen would freeze this if you did it now. */
export const wouldFreeze = (b: Battle, action: Action) => !!BOSSES[shape(b)].freezes && b.recent.includes(action);

export const locked = (b: Battle, action: Action) => b.lock.turns > 0 && b.lock.spell === action;

export function ready(b: Battle, action: Action) {
  if (action === 'recall' && (b.struck <= 0 || b.hp >= b.maxHp)) return false; // nothing to heal back
  return action === 'staff' || (!b.cooldowns[action] && !b.iced[action] && !locked(b, action) && !b.sealed.includes(action));
}

// Plays one full turn. While Banish is charging, your turn is spent releasing it, whatever `action` says.
export function takeTurn(b: Battle, action: Action, held: Known[], playerLevel: number): BattleEvent[] {
  const events: BattleEvent[] = [];
  let boss = BOSSES[shape(b)];
  let lastHit: Action = 'staff';
  let down = false; // knocked down or out of a form: he loses this turn's move
  let under = submerged(b);
  let acting = false; // while your own swing or spell is at work, and not what follows from it
  let landed = false; // and it hit
  const hitBoss = (n: number, from: Action, useBoost = false, strong = false) => {
    if (under && from !== 'ember') {
      events.push({ type: 'missed', from }); // Reveal's bonus is kept for a hit that lands
      return 0;
    }
    const boosted = useBoost && b.boost > 0;
    if (boosted) {
      n = Math.round(n * (1 + b.boost / 100));
      b.boost = 0;
    }
    if (acting && !landed && ambush(b, from)) events.push({ type: 'ambush' });
    n = sharpen(n, from === 'staff' ? swingBonus(b, acting) : hitBonus(b, undefined, acting ? from : undefined));
    if (acting && DIRECT.includes(from)) landed = true;
    if (b.cursed.turns > 0) n = Math.round(n * (1 - b.cursed.power / 100));
    if (b.faded > 0) n = Math.ceil(n / 2);
    const armored = !!boss.armored && b.cracked === 0;
    const cracks = armored && n >= CRACK_HIT;
    if (armored && !cracks) n = Math.ceil(n / 2);
    if (boss.sleeps && b.awake > 0) n = Math.round(n * AWAKE_HURT);
    if (b.worn > 0) n = Math.round(n * WORN_HURT);
    const stopped = Math.min(b.glass, n);
    b.glass -= stopped;
    n -= stopped;
    lastHit = from;
    b.bossHp = Math.max(0, b.bossHp - n);
    if (b.form) b.form.hp = Math.max(0, b.form.hp - n);
    if (boss.sleeps && b.awake === 0) b.waking = Math.min(WAKE_FULL, b.waking + wakes(n));
    events.push({ type: 'hitBoss', n, from, boosted: boosted || strong, dulled: (armored && !cracks) || stopped > 0, waking: b.waking });
    if (boss.candles && b.candles > 0 && b.move !== 'vigil') events.push({ type: 'candles', n: --b.candles, lit: false });
    if (cracks) {
      b.cracked = CRACK_TURNS + 1; // this turn's countdown takes one off
      if (b.bossHp > 0) events.push({ type: 'cracked' });
    }
    return n;
  };
  const healBy = (n: number) => {
    const heal = Math.min(b.maxHp - b.hp, n);
    b.hp += heal;
    events.push({ type: 'heal', n: heal });
  };
  // Second wind saves you from the first thing that would finish you.
  const lose = (n: number) => {
    b.hp = Math.max(0, b.hp - n);
    return () => {
      if (b.hp > 0 || !b.wind) return;
      b.wind = false;
      b.hp = Math.ceil(b.maxHp * WIND_HP);
      events.push({ type: 'wind', hp: b.hp });
    };
  };
  const swing = () => {
    b.swings = (b.swings + 1) % COMBO;
    const strong = b.weapon >= 2 && b.swings === 0;
    const n = hitBoss(staffDamage(playerLevel, b.weapon, b.brawn) * (strong ? comboTimes(b.weapon) : 1), 'staff', true, strong);
    if (b.calling?.key === 'duel') b.edge = Math.min(EDGES, (b.edge ?? 0) + 1);
    if (strong && b.weapon >= 3) for (const key of Object.keys(b.cooldowns) as Spell[]) b.cooldowns[key] = Math.max(0, b.cooldowns[key]! - 1);
    if (b.weapon >= 5 && b.hp < b.maxHp) healBy(Math.ceil(n * SCYTHE_HEAL));
  };
  const takeForm = () => {
    const key = b.forms.shift()!;
    if (!b.forms.length) b.forms = shuffledForms(b.faces, key);
    const plans = PLANS[key];
    const [first, ...plan] = plans[Math.floor(Math.random() * plans.length)];
    b.form = { key, plan, hp: FORM_HP, max: FORM_HP };
    b.move = first;
    b.risen = false;
    b.cracked = b.glass = 0;
    b.candles = BOSSES[key].candles ? FORM_CANDLES : 0;
    b.recent = [];
    events.push({ type: 'form', key });
  };
  const dropForm = (broken: boolean) => {
    b.form = null;
    b.faded = b.exposed = b.cracked = b.glass = b.candles = 0;
    b.iced = {};
    under = false;
    boss = BOSSES[b.boss];
    b.move = boss.first;
    down = broken;
    events.push({ type: 'unform', broken });
  };
  const over = () => {
    if (b.hp <= 0) events.push({ type: 'lost' });
    else if (b.bossHp > 0) {
      if (b.form?.hp !== 0) return false;
      if (boss.rises && !b.risen && lastHit !== 'banish') {
        b.risen = down = true;
        b.form.hp = Math.round(b.form.max * FORM_RISE);
        events.push({ type: 'rose', hp: b.bossHp });
      } else dropForm(true);
      return false;
    } else if (!b.form && boss.rises && !b.risen && lastHit !== 'banish') {
      // Down, but not for good. He starts over from his first move.
      b.risen = true;
      b.bossHp = Math.round(bossMaxHp(b) * RISE_HP);
      b.burn = { turns: 0, power: 0 };
      b.move = boss.first;
      down = true;
      events.push({ type: 'rose', hp: b.bossHp });
      return false;
    } else if (b.arena?.left.length) {
      // The next one needs the turn to come out, and starts afresh. What you've put on yourself stays.
      b.boss = b.arena.left.shift()!;
      boss = BOSSES[b.boss];
      b.bossHp = bossMaxHp(b);
      b.move = boss.first;
      b.risen = false;
      b.boost = b.braced = b.chilled = 0;
      b.burn = { turns: 0, power: 0 };
      b.hex = { turns: 0, power: 0 };
      down = true;
      events.push({ type: 'next', key: b.boss as ArenaKey });
      return false;
    } else events.push({ type: 'won', by: lastHit });
    return true;
  };

  // The bar is full: the Sleeper wakes, and shows its first real blow. Woken by your action it needs the turn to rise.
  const rouse = () => {
    if (!boss.sleeps || b.awake > 0 || b.waking < WAKE_FULL) return false;
    b.awake = AWAKE_TURNS;
    b.move = WOKEN;
    events.push({ type: 'woke' });
    return true;
  };

  // Banish lands. With the Reaper trio it uses up a hex to hit harder, and needs no turn to charge.
  const banish = (n: number) => {
    const reaps = b.hex.turns > 0 && trioed(held, 'reaper');
    if (reaps) {
      events.push({ type: 'pair', key: 'reaper' });
      b.hex = { turns: 0, power: 0 };
    }
    const more = shadowed(b, held);
    if (more) events.push({ type: 'pair', key: 'shadowstep' });
    b.poised = false;
    hitBoss(reaps ? reaped(n, b.boost / 100, more) : Math.round(n * (1 + more)), 'banish', true, reaps || more > 0);
  };

  // Your pet's bite. With the Blood Bond pair it heals you too.
  const bite = (n: number, useBoost = false) => {
    const dealt = hitBoss(n, 'tame', useBoost);
    b.bites = (b.bites ?? 0) + 1;
    if (b.spirit === 'fox' && b.bites % TRIP_BITES === 0 && b.bossHp > 0) {
      b.tripped = true;
      events.push({ type: 'tripped' });
    }
    if (dealt > 0 && b.hp < b.maxHp && paired(held, 'bloodBond')) healBy(Math.round(dealt * BOND_HEAL));
  };

  // Your action.
  const pet = b.pet ?? 0; // one that was with you before this turn
  let cancelled = false;
  let blown = false; // it was Gust that stopped its move, which only puts it off
  const last: Action = b.charging > 0 ? 'banish' : action; // what the Mirror Witch would copy
  let sheltered = 0; // the Shelter rune: how much weaker the boss's attack is this turn
  let chilled = false; // Freeze or Gust on a braced boss: its attack is only halved
  const shown = b.boost; // Reveal's bonus before you act
  // What one spell does. A fused spell does this twice, once for each half.
  const work = (action: Spell) => {
    const rank = knownOf(held, action)?.rank ?? 1;
    const n = strength(held, action);
    if (action === 'blast') {
      const slides = b.chilled > 0 && trioed(held, 'avalanche'); // it includes Shatter, so it takes its place
      const shatters = b.chilled > 0 && paired(held, 'shatter');
      if (shatters) events.push({ type: 'pair', key: slides ? 'avalanche' : 'shatter' });
      hitBoss(Math.round(n * (slides ? AVALANCHE_HIT : shatters ? SHATTER_HIT : 1)), action, true, shatters);
    }
    else if (action === 'ward') b.ward += n; // on top of Homeward's, when they're fused
    else if (action === 'freeze') {
      hitBoss(n, action, true);
      b.chilled = (trioed(held, 'avalanche') ? AVALANCHE_TURNS : 1) + 1; // this turn's countdown takes one off
      if (b.braced > 0) chilled = true;
      else cancelled = true;
    } else if (action === 'gust') {
      const storm = stormed(held);
      if (storm) events.push({ type: 'pair', key: 'tempest' });
      hitBoss(n + storm, action, true, storm > 0);
      if (b.burn.turns > 0 && paired(held, 'backdraft')) {
        events.push({ type: 'pair', key: 'backdraft' });
        b.burn = { turns: BURN_TURNS, power: fanned(b, held) };
      }
      if (b.pet && !under && b.bossHp > 0 && trioed(held, 'wildHunt')) {
        events.push({ type: 'pair', key: 'wildHunt' });
        bite(b.pet);
      }
      if (b.braced > 0) chilled = true;
      else cancelled = blown = true;
    } else if (action === 'reveal') {
      hitBoss(n, action, true);
      b.boost = REVEAL_BOOST[rank - 1];
      if (boss.hides) b.exposed = EXPOSED_TURNS + 1; // this turn's countdown takes one off
    } else if (action === 'blink') b.dodge = n;
    else if (action === 'banish') {
      if (b.boost > 0 && paired(held, 'trueSight')) {
        b.boost *= TRUE_SIGHT_BOOST;
        events.push({ type: 'pair', key: 'trueSight' }, { type: 'release' });
        banish(n);
      } else if (b.hex.turns > 0 && trioed(held, 'reaper')) {
        events.push({ type: 'release' });
        banish(n);
      } else b.charging = n;
    }
    else if (action === 'lightning') {
      const burns = b.burn.turns > 0 && paired(held, 'firestorm');
      const slides = b.chilled > 0 && trioed(held, 'avalanche');
      if (slides) events.push({ type: 'pair', key: 'avalanche' });
      const hits = zaps(b, held);
      if (hits > 2) events.push({ type: 'pair', key: 'lightningRod' });
      for (let i = 0; i < hits && b.bossHp > 0; i++) {
        hitBoss(Math.round(n * (slides ? AVALANCHE_HIT : 1)), action, true, slides);
        if (!burns || b.bossHp <= 0) continue;
        if (i === 0) events.push({ type: 'pair', key: 'firestorm' });
        hitBoss(Math.round(b.burn.power * FIRESTORM_BURN), 'ember');
      }
    } else if (action === 'ember') b.burn = { turns: BURN_TURNS, power: n };
    else if (action === 'drain') {
      const siphons = b.hex.turns > 0 && paired(held, 'siphon');
      const dealt = hitBoss(n, action, true);
      if (siphons) events.push({ type: 'pair', key: 'siphon' });
      healBy(Math.round(dealt * (siphons ? SIPHON_HEAL : 1)));
    }
    else if (action === 'recall') {
      const heal = recallHeal(b, n);
      b.struck = 0;
      if (heal > 0) healBy(heal);
      if (heal > 0 && paired(held, 'homeward')) {
        events.push({ type: 'pair', key: 'homeward' });
        b.ward += Math.round(heal * HOMEWARD_WARD);
      }
      if (heal > 0 && paired(held, 'aftershock')) {
        events.push({ type: 'pair', key: 'aftershock' });
        hitBoss(heal, action);
      }
    }
    else if (action === 'decoy') b.decoy = Math.max(b.decoy, n);
    else if (action === 'thorns') b.thorns = { turns: THORN_TURNS, power: n };
    else if (action === 'tame') {
      if (paired(held, 'bloodBond')) events.push({ type: 'pair', key: 'bloodBond' });
      b.pet = biteOf(n, b.spirit);
      b.nerve = b.spirit ? spiritInfo(b.spirit).nerve : 1;
      bite(b.pet, true);
    }
    else if (action === 'swap') b.turning = n;
    else if (action === 'quake') {
      if (slid(b, held)) events.push({ type: 'pair', key: 'landslide' });
      hitBoss(Math.round(n * quaking(b, held)), action, true);
      const sooner = thawing(b, held);
      if (sooner) {
        events.push({ type: 'pair', key: 'permafrost' });
        b.cooldowns[sooner]!--;
      }
    }
    else if (action === 'flare') {
      if (dawned(b, held)) events.push({ type: 'pair', key: 'daybreak' });
      hitBoss(Math.round(n * flaring(b, held)), action, true);
      if (b.hex.turns > 0 && paired(held, 'witchlight')) {
        events.push({ type: 'pair', key: 'witchlight' });
        b.hex.turns++;
      }
    }
    else b.hex = { turns: HEX_TURNS, power: n };
  };

  acting = true;
  if (b.charging > 0) {
    events.push({ type: 'release' });
    const n = b.charging;
    b.charging = 0;
    banish(n);
  } else {
    events.push({ type: 'cast', spell: action, fused: fusionOf(held.find((k) => k.key === action))?.pair });
    if (action === 'staff') swing();
    else {
      // A fused spell does what both of its halves do, the joined one first, and recovers as FUSED says.
      const joined = held.find((k) => k.key === action)?.with;
      const halves: Spell[] = joined ? [joined, action] : [action];
      const rushes = rushing(b, action, joined);
      const echoes = echoing(b, action, joined);
      for (const s of halves) b.casts = countCast(b.runes, b.casts, s);
      b.opened = [...(b.opened ?? []), action];
      if (echoes || rushes) events.push({ type: 'rune', key: echoes ? 'echo' : 'haste', spell: action });
      sheltered = Math.max(...halves.map((s) => runeOn(b.runes, s, 'shelter')?.shelterCut ?? 0));
      b.cooldowns[action] = b.quick || echoes || rushes ? 0 : recovery(held.find((k) => k.key === action)!, b.swift, halves.some((s) => runeOn(b.runes, s, 'haste'))) + 1; // this turn's countdown takes one off
      if (!rushes) b.quick = false; // a rune that does it leaves Quick cast's own for the next
      const charge = Math.max(0, ...halves.map((s) => charged(b, s)));
      for (const s of halves) {
        if (b.bossHp <= 0) continue;
        work(s);
        // What only hits later takes the Channeler's charge along.
        if (s === 'ember') b.burn.power = Math.round(b.burn.power * (1 + charge));
        if (s === 'thorns') b.thorns.power = Math.round(b.thorns.power * (1 + charge));
        if (s === 'blink') b.dodge = Math.round(b.dodge * (1 + charge));
        if (s === 'banish') b.charging = Math.round(b.charging * (1 + charge));
        if (s === 'tame' && b.pet) b.pet = Math.round(b.pet * (1 + charge));
      }
      if (b.calling?.key === 'channel') b.channel = charge ? 0 : Math.min(CHANNEL_CASTS, (b.channel ?? 0) + 1);
    }
  }
  acting = false;
  if (landed) b.sprung = true;
  // It bites after you've struck, unless he's under the lava, where it waits for him.
  if (pet > 0 && b.bossHp > 0 && b.form?.hp !== 0 && !under) bite(pet);
  const servant = servantBite(b, playerLevel);
  if (servant > 0 && b.bossHp > 0 && b.form?.hp !== 0 && !under) {
    events.push({ type: 'servant' });
    hitBoss(servant, 'staff');
  }
  if (over()) return events;
  if (rouse()) down = true;

  // The Frost Queen freezes what she has just seen. Letting a Banish go isn't doing it again.
  const did: Action | '' = events[0]?.type === 'release' ? '' : action;
  if (did && wouldFreeze(b, did)) {
    b.iced = { ...b.iced, [did]: ICE_TURNS + 1 }; // this turn's countdown takes one off
    events.push({ type: 'froze', action: did });
  }
  b.recent = [...b.recent, did].slice(-REPEAT_TURNS);

  // The boss's move. Getting back up takes his whole turn, and so does losing a form you broke, or waking.
  if (!down) {
    const move = boss.moves[b.move];
    // Under the lava nothing can be put off, or he'd stay there; nor can the candles' great blow, since they're out.
    const delayed = blown && !move.under && !move.snuffs;
    if (cancelled) {
      events.push({ type: delayed ? 'delayed' : 'cancelled' });
      b.braced = BRACE_TURNS + 1; // this turn's countdown takes one off
    } else {
      const copy = move.copies ? mirrored(b, last, held, playerLevel) : null;
      const blow = copy ? (copy.kind === 'hit' ? copy.n : 0) : incoming(b);
      const what = last === 'staff' ? 'attack' : spellInfo(last).name;
      const landing = boss.clocked ? clockFace(b)[0] : null;
      events.push({ type: 'bossMove', name: copy ? `your own ${what}` : landing ? landing.name : move.name, attack: blow > 0, say: copy ? `copies your ${what}!` : move.say, tolls: landing?.tolls, stirs: !!move.stirs, dives: move.dives, under: move.under, surfaces: move.surfaces });
      if (move.surfaces) under = false; // he's out as the blow lands, so a counter or thorns reach him
      if (copy?.kind === 'guard') b.glass = Math.max(b.glass, copy.n);
      if (copy?.kind === 'curse') b.cursed = { turns: CURSE_TURNS + 1, power: copy.n };
      if (copy && copy.kind !== 'hit') events.push({ type: 'copied', spell: last, kind: copy.kind, n: copy.n });
      if (move.stirs && b.awake === 0) b.waking = Math.min(WAKE_FULL, b.waking + move.stirs);
      if (move.fades) b.faded = FADE_TURNS + 1;
      if (move.offers) b.deal = makeDeal(b, held);
      if (move.opens) b.cracked = Math.max(b.cracked, OPEN_TURNS + 1);
      const attack = blow > 0;
      if (attack && !copy) b.tripped = false;
      const grazed = attack && b.dodge > 0 && b.braced > 0;
      if (chilled || grazed) events.push({ type: 'braced', attack });
      if (attack && b.dodge > 0 && !grazed) {
        events.push({ type: 'dodged' });
        hitBoss(b.dodge, 'blink');
        b.dodge = 0;
        b.braced = BRACE_TURNS + 1;
        b.poised = paired(held, 'shadowstep');
        if (paired(held, 'vanish')) {
          b.decoy = Math.max(b.decoy, Math.round(strength(held, 'decoy') * VANISH_DECOY));
          events.push({ type: 'pair', key: 'vanish' });
        }
        if (b.bossHp > 0 && trioed(held, 'phantom')) {
          events.push({ type: 'pair', key: 'phantom' });
          hitBoss(Math.round(blow * PHANTOM_BACK), 'blink');
        }
      } else if (attack) {
        const whole = Math.round(blow * (chilled || grazed ? BRACED_BLOW : 1) * (1 - sheltered));
        const turned = Math.round((whole * (b.turning ?? 0)) / 100);
        b.turning = 0;
        const n = whole - turned;
        if (sheltered) events.push({ type: 'rune', key: 'shelter', spell: action as Spell });
        const absorbed = Math.min(b.ward, n);
        const decoyed = Math.min(b.decoy, n - absorbed);
        b.decoy -= decoyed;
        // Gibbz's shell takes the whole of the first hit a ward and a decoy let through.
        const shelled = b.shell ? n - absorbed - decoyed : 0;
        if (shelled > 0) b.shell = false;
        // The Warden's shield takes what's left, until it's used up.
        const plated = Math.min(b.plate ?? 0, n - absorbed - decoyed - shelled);
        b.plate = (b.plate ?? 0) - plated;
        const through = n - absorbed - decoyed - shelled - plated;
        const saved = lose(through);
        if (through > 0) b.struck = through;
        events.push({ type: 'hitYou', n: through, absorbed, decoyed, shelled, plated });
        if (through > 0 && b.pet && turned > 0 && paired(held, 'familiar')) events.push({ type: 'pair', key: 'familiar' });
        else if (through > 0 && b.pet) {
          b.nerve = (b.nerve ?? 1) - 1;
          if (b.nerve <= 0) b.pet = 0;
          events.push({ type: b.pet ? 'petStays' : 'petGone' });
        }
        saved();
        if (b.hp > 0 && turned > 0) {
          const snares = b.thorns.turns > 0 && paired(held, 'ensnare');
          if (snares) events.push({ type: 'pair', key: 'ensnare' });
          const pulls = trioed(held, 'puppeteer');
          // Fused with Tame, the bite that comes first doesn't cost Swap the bonus.
          if (pulls && action === 'swap' && held.some((k) => k.key === 'swap' && k.with === 'tame')) b.boost = Math.max(b.boost, shown);
          if (pulls && b.boost > 0) events.push({ type: 'pair', key: 'puppeteer' });
          hitBoss(Math.round(turned * (snares ? ENSNARE_HIT : 1)), 'swap', pulls, snares);
          if (b.bossHp > 0 && trioed(held, 'baitSwitch')) {
            events.push({ type: 'pair', key: 'baitSwitch' });
            hitBoss(Math.round(strength(held, 'lightning') * BAIT_HIT), 'lightning');
          }
        }
        if (b.hp > 0 && absorbed > 0 && paired(held, 'bristle')) {
          events.push({ type: 'pair', key: 'bristle' });
          hitBoss(Math.round(absorbed * BRISTLE_BACK), 'ward');
        }
        if (b.hp > 0 && absorbed > 0 && trioed(held, 'wildfire')) {
          events.push({ type: 'pair', key: 'wildfire' });
          // It never weakens a burn from Ember, only keeps it going.
          b.burn = { turns: BURN_TURNS, power: Math.max(b.burn.turns > 0 ? b.burn.power : 0, Math.round(absorbed * WILDFIRE_BURN)) };
        }
        if (b.hp > 0 && move.venom && through > 0) {
          b.venom = { turns: VENOM_TURNS, power: b.venom.power + Math.round(move.venom * (b.form ? FORM_GROWTH[b.form.key] : 1)) };
          events.push({ type: 'bitten', n: b.venom.power });
        }
        if (last === 'drain' && copy && through > 0) {
          const heal = Math.min(bossMaxHp(b) - b.bossHp, through);
          b.bossHp += heal;
          if (b.form) b.form.hp = Math.min(b.form.max, b.form.hp + heal);
          if (heal > 0) events.push({ type: 'bossHeal', n: heal });
        }
        if (b.hp > 0 && move.locks) {
          const open = held.filter((k) => ready(b, k.key));
          if (open.length) {
            const spell = open[Math.floor(Math.random() * open.length)].key;
            b.lock = { spell, turns: LOCK_TURNS + 1 };
            events.push({ type: 'locked', spell });
          }
        }
        if (b.hp > 0 && grazed) hitBoss(b.dodge, 'blink');
        if (grazed) b.dodge = 0;
        if (b.hp > 0 && b.thorns.turns > 0) hitBoss(b.thorns.power, 'thorns');
      }
    }
    if (move.snuffs && b.candles > 0) events.push({ type: 'candles', n: (b.candles = 0), lit: false }); // frozen or not, his vigil is over
    if (over()) return events;
    if (move.lights && !cancelled) events.push({ type: 'candles', n: (b.candles = Math.min(CANDLES, b.candles + move.lights)), lit: true });
    if (move.surfaces) {
      under = false; // even if it was frozen
      b.worn = WORN_TURNS + 1; // this turn's countdown takes one off
      events.push({ type: 'worn' });
    }
    const stuck = cancelled && (delayed || move.windup || boss.clocked); // it was cancelled, so he has to start it again (or his clock stood still)
    if (boss.clocked && !cancelled) b.clock = move.tolls ? [...FRESH_CLOCK] : [b.clock[1], b.move];
    if (down) {
      // His next move is already set.
    } else if (b.form) {
      if (delayed) { /* the same move is still to come */ }
      else if (stuck || !b.form.plan.length) dropForm(false); // freezing a wind-up also costs him the form
      else b.move = b.form.plan.shift()!;
    } else if (b.boss === 'wizard' && b.move === 'shift' && !cancelled) takeForm();
    else if (b.awake > 0 && --b.awake === 0) {
      b.waking = 0;
      b.naps++;
      b.move = boss.first;
      events.push({ type: 'slept' });
    } else if (!stuck) b.move = boss.next(b.move);
  }

  // End of the turn.
  if (b.burn.turns > 0) {
    b.burn.turns--;
    const flares = scorching(b, held);
    if (flares > 1) events.push({ type: 'pair', key: 'mothFlame' });
    hitBoss(Math.round(b.burn.power * flares), 'ember');
    if (over()) return events;
  }
  if (b.venom.turns > 0) {
    const n = b.venom.power;
    if (--b.venom.turns === 0) b.venom.power = 0;
    const saved = lose(n);
    events.push({ type: 'venom', n });
    saved();
    if (over()) return events;
  }
  if (!rouse() && boss.sleeps && b.awake === 0) b.waking = Math.max(0, b.waking - DOZE); // thorns, a counter or a burn can wake it too
  // He collects only once any deal on the table is answered, and at the end of a turn, so the blow you're shown is the one you get.
  if (boss.bargains && !b.wroth && !b.deal && b.bossHp <= bossMaxHp(b) * COLLECT_HP) {
    b.wroth = true;
    events.push({ type: 'wroth', deals: b.deals });
  }
  if (b.wroth && b.move === 'offer') b.move = 'gather';
  // Only now, so a burn can still put the last candle out.
  if (BOSSES[shape(b)].candles && b.candles >= CANDLES && b.move !== 'vigil') {
    b.move = 'vigil';
    if (b.form) b.form.plan = [];
    events.push({ type: 'vigil' });
  }
  b.ward = 0;
  if (b.potion > 0) b.potion--;
  if (b.chilled > 0) b.chilled--;
  if (b.thorns.turns > 0) b.thorns.turns--;
  if (b.hex.turns > 0) b.hex.turns--;
  if (b.lock.turns > 0) b.lock.turns--;
  if (b.exposed > 0) b.exposed--;
  if (b.braced > 0) b.braced--;
  if (b.cursed.turns > 0) b.cursed.turns--;
  if (b.cracked > 0) b.cracked--;
  if (b.faded > 0) b.faded--;
  if (b.worn > 0) b.worn--;
  b.iced = Object.fromEntries(Object.entries(b.iced).map(([key, n]) => [key, n - 1] as const).filter(([, n]) => n > 0));
  for (const key of Object.keys(b.cooldowns) as Spell[]) b.cooldowns[key] = Math.max(0, b.cooldowns[key]! - 1);
  return events;
}
