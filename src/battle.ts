// Boss fight rules: plain data and functions, no drawing (BattleScene does that).
// You act, then the boss makes the move it showed. `takeTurn` changes the battle and returns what happened, in order.
import { Known, Spell } from './spells';

export type BossKey = 'goblinKing' | 'lurker' | 'skeletonWarrior' | 'wraith';
export type Action = Spell | 'staff';

type Move = {
  name: string;
  damage: number; // 0: it doesn't attack this turn
  say?: string; // what the message line reads when it isn't an attack
  info?: string; // what the "next move" box says about it, if it isn't an attack
  windup?: boolean; // if cancelled it has to be repeated, so the attack it sets up is delayed rather than skipped
  unseen?: boolean; // the boss is out of sight while this is its next move
  fades?: boolean; // it takes half damage for your next FADE_TURNS turns
  locks?: boolean; // if it hits, one of your spells is locked for LOCK_TURNS turns
};

type Boss = {
  name: string;
  hp: number;
  sprite: string;
  intro: string;
  first: string;
  hides?: boolean; // its next move is a secret unless Reveal has exposed it
  rises?: boolean; // gets up once at RISE_HP, unless Banish lands the final blow
  moves: Record<string, Move>;
  next: (move: string) => string;
};

const FADE_TURNS = 2;
const LOCK_TURNS = 2;
const EXPOSED_TURNS = 3; // long enough that casting Reveal whenever it's ready keeps the Lurker exposed
const RISE_HP = 0.3;

const coin = () => Math.random() < 0.5;

export const BOSSES: Record<BossKey, Boss> = {
  goblinKing: {
    name: 'Goblin King',
    hp: 147,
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
  lurker: {
    name: 'Lurker',
    hp: 220,
    sprite: 'lurker',
    intro: '"You won\'t see it coming."',
    first: 'slash',
    hides: true,
    moves: {
      slash: { name: 'Knife slash', damage: 16 },
      slash2: { name: 'Knife slash', damage: 16 },
      vanish: { name: 'Vanish', damage: 0, windup: true, say: 'slips into the shadows...', info: 'A backstab will follow' },
      stalk: { name: 'Stalk', damage: 0, windup: true, unseen: true, say: 'circles you in the dark...', info: 'The backstab comes after this' },
      backstab: { name: 'Backstab', damage: 42, unseen: true },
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
    hp: 296,
    sprite: 'skeletonWarrior',
    intro: '"I have died before. It did not take."',
    first: 'slash',
    rises: true,
    moves: {
      slash: { name: 'Sword slash', damage: 16 },
      bash: { name: 'Shield bash', damage: 10 },
      windup: { name: 'Raising his sword', damage: 0, windup: true, say: 'raises his sword high!', info: 'A big attack is coming' },
      cleave: { name: 'Grave cleave', damage: 39 },
    },
    next: (move) => {
      if (move === 'slash') return coin() ? 'bash' : 'windup';
      if (move === 'bash') return 'windup';
      return move === 'windup' ? 'cleave' : 'slash';
    },
  },
  wraith: {
    name: 'Wraith',
    hp: 425,
    sprite: 'wraith',
    intro: '"Your magic... I will have it."',
    first: 'touch',
    moves: {
      touch: { name: 'Cold touch', damage: 15 },
      fade: { name: 'Fade', damage: 0, fades: true, say: 'fades. Your hits do half damage!', info: 'Takes half damage for 2 turns' },
      wail: { name: 'Stealing wail', damage: 16, locks: true },
      windup: { name: 'Gathering souls', damage: 0, windup: true, say: 'gathers souls. Get ready!', info: 'A big attack is coming' },
      rend: { name: 'Soul rend', damage: 42 },
    },
    next: (move) => {
      if (move === 'touch') return coin() ? 'fade' : 'wail';
      if (move === 'fade') return 'wail';
      if (move === 'wail') return 'windup';
      return move === 'windup' ? 'rend' : 'touch';
    },
  },
};

/** Beating this floor's boss wins the run. */
export const LAST_FLOOR = 25;

// Every fifth floor has a boss behind its exit door. The last one is a stronger Goblin King until the evil wizard is built.
const ORDER: BossKey[] = ['goblinKing', 'lurker', 'skeletonWarrior', 'wraith'];
// A repeat boss's health and heaviest blow depend on the floor, not on which boss it is, so each is tougher than the last.
const repeatHp = (floor: number) => 425 + 11 * (floor - 20);
const repeatBlow = (floor: number) => 42 + 0.8 * (floor - 20);
export const bossOn = (floor: number): BossKey | null => (floor > 0 && floor % 5 === 0 ? ORDER[(floor / 5 - 1) % ORDER.length] : null);
const loopOn = (floor: number) => Math.floor((floor / 5 - 1) / ORDER.length);

export function bossName(floor: number) {
  const loop = loopOn(floor);
  return `${BOSSES[bossOn(floor)!].name}${loop > 0 ? ` ${['II', 'III', 'IV', 'V'][loop - 1] ?? loop + 1}` : ''}`;
}

// ---- Spells in battle ----

type BattleSpell = { power: number[]; cooldown: number; text: (n: number) => string }; // power by rank; cooldown: turns until you can cast it again

const REVEAL_BOOST = [75, 85, 100, 115, 130]; // % on your next hit
export const BATTLE_SPELLS: Record<Spell, BattleSpell> = {
  blast: { power: [12, 15, 19, 24, 30], cooldown: 1, text: (n) => `${n} damage` },
  ward: { power: [14, 18, 22, 27, 34], cooldown: 2, text: (n) => `Absorbs ${n} this turn` },
  freeze: { power: [8, 10, 12, 15, 19], cooldown: 5, text: (n) => `${n} damage, cancels its move` },
  reveal: { power: [6, 8, 10, 12, 15], cooldown: 2, text: () => '' },
  blink: { power: [5, 7, 9, 11, 14], cooldown: 4, text: (n) => `Dodge next attack, hit for ${n}` },
  banish: { power: [34, 42, 53, 66, 82], cooldown: 3, text: (n) => `Charge a turn, then ${n} damage` },
  ember: { power: [5, 6, 8, 10, 12], cooldown: 3, text: (n) => `Burns for ${n}, 4 turns` },
  drain: { power: [8, 10, 12, 15, 19], cooldown: 3, text: (n) => `${n} damage, heals the same` },
  thorns: { power: [10, 13, 16, 20, 25], cooldown: 4, text: (n) => `${n} back per hit, 3 turns` },
  hex: { power: [30, 35, 40, 45, 50], cooldown: 4, text: (n) => `Boss deals ${n}% less, 3 turns` },
};
const BURN_TURNS = 4;
const THORN_TURNS = 3;
const HEX_TURNS = 3;

export function battleText(key: Spell, rank: number) {
  const n = BATTLE_SPELLS[key].power[rank - 1];
  return key === 'reveal' ? `${n} damage, next hit +${REVEAL_BOOST[rank - 1]}%` : BATTLE_SPELLS[key].text(n);
}

// Always available, so you can't run out of things to do while your spells recover. Capped just under a rank 1 Blast.
// The staff, then the weapons that replace it (bought on the upgrade board). Each adds 2 damage and keeps the perks before it.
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
export const staffDamage = (playerLevel: number, weapon = 0) => Math.min(11, 5 + playerLevel) + 2 * weapon;

// ---- The fight ----

export type Battle = {
  boss: BossKey;
  floor: number;
  bossHp: number;
  move: string; // what the boss does after your next action
  hp: number;
  maxHp: number;
  cooldowns: Partial<Record<Spell, number>>; // turns left; missing or 0 means ready
  ward: number; // damage absorbed this turn
  dodge: number; // the hit you give back when you dodge; 0: not dodging
  charging: number; // Banish damage that lands on your next turn
  boost: number; // % on your next hit
  burn: { turns: number; power: number };
  thorns: { turns: number; power: number };
  hex: { turns: number; power: number };
  exposed: number; // turns the Lurker's next move stays visible
  faded: number; // turns the Wraith takes half damage
  lock: { spell: Spell | null; turns: number };
  risen: boolean; // the Skeleton Warrior has used up his second life
  wind: boolean; // Second wind: the next blow that would finish you doesn't
  quick: boolean; // Quick cast: the next spell needs no time to recover
  weapon: number; // which of WEAPONS you hold
  swings: number; // its hits since the last strong one
};

export type BattleEvent =
  | { type: 'cast'; spell: Action }
  | { type: 'release' } // a charged Banish goes off
  | { type: 'hitBoss'; n: number; from: Action; boosted?: boolean }
  | { type: 'heal'; n: number }
  | { type: 'bossMove'; name: string; attack: boolean; say?: string }
  | { type: 'cancelled' }
  | { type: 'dodged' }
  | { type: 'hitYou'; n: number; absorbed: number }
  | { type: 'locked'; spell: Spell }
  | { type: 'rose'; hp: number }
  | { type: 'wind'; hp: number } // Second wind got you back up
  | { type: 'won' }
  | { type: 'lost' };

export const battleHp = (hearts: number, playerLevel: number) => 60 + 10 * hearts + 5 * (playerLevel - 1);

const WIND_HP = 0.25; // of your full health

// `perks`: what your permanent upgrades bring to the fight.
export function startBattle(floor: number, hearts: number, playerLevel: number, perks: { hp?: number; wind?: boolean; quick?: boolean; weapon?: number } = {}): Battle {
  const boss = bossOn(floor) ?? 'goblinKing';
  const hp = battleHp(hearts, playerLevel) + (perks.hp ?? 0);
  const none = () => ({ turns: 0, power: 0 });
  const b: Battle = { boss, floor, bossHp: 0, move: BOSSES[boss].first, hp, maxHp: hp, cooldowns: {}, ward: 0, dodge: 0, charging: 0, boost: 0, burn: none(), thorns: none(), hex: none(), exposed: 0, faded: 0, lock: { spell: null, turns: 0 }, risen: false, wind: perks.wind ?? false, quick: perks.quick ?? false, weapon: perks.weapon ?? 0, swings: 0 };
  b.bossHp = bossMaxHp(b);
  return b;
}

export const bossMaxHp = (b: Battle) => (loopOn(b.floor) > 0 ? repeatHp(b.floor) : BOSSES[b.boss].hp);

// The damage the boss's next move would do, before any ward.
export function incoming(b: Battle) {
  const { moves } = BOSSES[b.boss];
  const scale = loopOn(b.floor) > 0 ? repeatBlow(b.floor) / Math.max(...Object.values(moves).map((m) => m.damage)) : 1;
  return Math.round(moves[b.move].damage * scale * (b.hex.turns > 0 ? 1 - b.hex.power / 100 : 1));
}

// Whether you can see the boss's next move.
export const moveShown = (b: Battle) => !BOSSES[b.boss].hides || b.exposed > 0;

export const locked = (b: Battle, action: Action) => b.lock.turns > 0 && b.lock.spell === action;

export function ready(b: Battle, action: Action) {
  return action === 'staff' || (!b.cooldowns[action] && !locked(b, action));
}

// Plays one full turn. While Banish is charging, your turn is spent releasing it, whatever `action` says.
export function takeTurn(b: Battle, action: Action, held: Known[], playerLevel: number): BattleEvent[] {
  const events: BattleEvent[] = [];
  const boss = BOSSES[b.boss];
  let lastHit: Action = 'staff';
  let rose = false;
  const hitBoss = (n: number, from: Action, useBoost = false, strong = false) => {
    const boosted = useBoost && b.boost > 0;
    if (boosted) {
      n = Math.round(n * (1 + b.boost / 100));
      b.boost = 0;
    }
    if (b.faded > 0) n = Math.ceil(n / 2);
    lastHit = from;
    b.bossHp = Math.max(0, b.bossHp - n);
    events.push({ type: 'hitBoss', n, from, boosted: boosted || strong });
    return n;
  };
  const healBy = (n: number) => {
    const heal = Math.min(b.maxHp - b.hp, n);
    b.hp += heal;
    events.push({ type: 'heal', n: heal });
  };
  const swing = () => {
    b.swings = (b.swings + 1) % COMBO;
    const strong = b.weapon >= 2 && b.swings === 0;
    const n = hitBoss(staffDamage(playerLevel, b.weapon) * (strong ? comboTimes(b.weapon) : 1), 'staff', true, strong);
    if (strong && b.weapon >= 3) for (const key of Object.keys(b.cooldowns) as Spell[]) b.cooldowns[key] = Math.max(0, b.cooldowns[key]! - 1);
    if (b.weapon >= 5 && b.hp < b.maxHp) healBy(Math.ceil(n * SCYTHE_HEAL));
  };
  const over = () => {
    if (b.hp <= 0) events.push({ type: 'lost' });
    else if (b.bossHp > 0) return false;
    else if (boss.rises && !b.risen && lastHit !== 'banish') {
      // Down, but not for good. He starts over from his first move.
      b.risen = true;
      b.bossHp = Math.round(bossMaxHp(b) * RISE_HP);
      b.burn = { turns: 0, power: 0 };
      b.move = boss.first;
      rose = true;
      events.push({ type: 'rose', hp: b.bossHp });
      return false;
    } else events.push({ type: 'won' });
    return true;
  };

  // Your action.
  let cancelled = false;
  if (b.charging > 0) {
    events.push({ type: 'release' });
    const n = b.charging;
    b.charging = 0;
    hitBoss(n, 'banish', true);
  } else {
    events.push({ type: 'cast', spell: action });
    if (action === 'staff') swing();
    else {
      const rank = held.find((k) => k.key === action)?.rank ?? 1;
      const n = BATTLE_SPELLS[action].power[rank - 1];
      b.cooldowns[action] = b.quick ? 0 : BATTLE_SPELLS[action].cooldown + 1; // this turn's countdown takes one off
      b.quick = false;
      if (action === 'blast') hitBoss(n, action, true);
      else if (action === 'ward') b.ward = n;
      else if (action === 'freeze') {
        hitBoss(n, action, true);
        cancelled = true;
      } else if (action === 'reveal') {
        hitBoss(n, action, true);
        b.boost = REVEAL_BOOST[rank - 1];
        if (boss.hides) b.exposed = EXPOSED_TURNS + 1; // this turn's countdown takes one off
      } else if (action === 'blink') b.dodge = n;
      else if (action === 'banish') b.charging = n;
      else if (action === 'ember') b.burn = { turns: BURN_TURNS, power: n };
      else if (action === 'drain') healBy(hitBoss(n, action, true));
      else if (action === 'thorns') b.thorns = { turns: THORN_TURNS, power: n };
      else b.hex = { turns: HEX_TURNS, power: n };
    }
  }
  if (over()) return events;

  // The boss's move. Getting back up takes his whole turn.
  if (!rose) {
    const move = boss.moves[b.move];
    if (cancelled) events.push({ type: 'cancelled' });
    else {
      events.push({ type: 'bossMove', name: move.name, attack: move.damage > 0, say: move.say });
      if (move.fades) b.faded = FADE_TURNS + 1;
      if (move.damage > 0 && b.dodge > 0) {
        events.push({ type: 'dodged' });
        hitBoss(b.dodge, 'blink');
        b.dodge = 0;
      } else if (move.damage > 0) {
        const n = incoming(b);
        const absorbed = Math.min(b.ward, n);
        b.hp = Math.max(0, b.hp - (n - absorbed));
        events.push({ type: 'hitYou', n: n - absorbed, absorbed });
        if (b.hp <= 0 && b.wind) {
          b.wind = false;
          b.hp = Math.ceil(b.maxHp * WIND_HP);
          events.push({ type: 'wind', hp: b.hp });
        }
        if (b.hp > 0 && move.locks) {
          const open = held.filter((k) => ready(b, k.key));
          if (open.length) {
            const spell = open[Math.floor(Math.random() * open.length)].key;
            b.lock = { spell, turns: LOCK_TURNS + 1 };
            events.push({ type: 'locked', spell });
          }
        }
        if (b.hp > 0 && b.thorns.turns > 0) hitBoss(b.thorns.power, 'thorns');
      }
    }
    if (over()) return events;
    if (!rose && !(cancelled && move.windup)) b.move = boss.next(b.move);
  }

  // End of the turn.
  if (b.burn.turns > 0) {
    b.burn.turns--;
    hitBoss(b.burn.power, 'ember');
    if (over()) return events;
  }
  b.ward = 0;
  if (b.thorns.turns > 0) b.thorns.turns--;
  if (b.hex.turns > 0) b.hex.turns--;
  if (b.lock.turns > 0) b.lock.turns--;
  if (b.exposed > 0) b.exposed--;
  if (b.faded > 0) b.faded--;
  for (const key of Object.keys(b.cooldowns) as Spell[]) b.cooldowns[key] = Math.max(0, b.cooldowns[key]! - 1);
  return events;
}
