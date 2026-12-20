// Boss fight rules: plain data and functions, no drawing (BattleScene does that).
// You act, then the boss makes the move it showed. `takeTurn` changes the battle and returns what happened, in order.
import { Known, Spell } from './spells';

export type BossKey = 'goblinKing';
export type Action = Spell | 'staff';

type Move = {
  name: string;
  damage: number; // 0: it doesn't attack this turn
  windup?: boolean; // if cancelled it has to be repeated, so the attack it sets up is delayed rather than skipped
};

type Boss = {
  name: string;
  hp: number;
  sprite: string;
  intro: string;
  first: string;
  moves: Record<string, Move>;
  next: (move: string) => string;
};

export const BOSSES: Record<BossKey, Boss> = {
  goblinKing: {
    name: 'Goblin King',
    hp: 130,
    sprite: 'goblinKing',
    intro: '"Who dares glide into MY hall?"',
    first: 'swipe',
    moves: {
      swipe: { name: 'Club swipe', damage: 10 },
      swipe2: { name: 'Club swipe', damage: 10 },
      windup: { name: 'Winding up', damage: 0, windup: true },
      charge: { name: 'Royal charge', damage: 28 },
    },
    // One or two swipes, then he winds up and charges.
    next: (move) => {
      if (move === 'windup') return 'charge';
      if (move === 'charge') return 'swipe';
      return move === 'swipe' && Math.random() < 0.5 ? 'swipe2' : 'windup';
    },
  },
};

// The boss behind a floor's exit door, if there is one.
export const bossOn = (floor: number): BossKey | null => (floor === 5 ? 'goblinKing' : null);

// ---- Spells in battle ----

type BattleSpell = { power: number[]; cooldown: number; text: (n: number) => string }; // power by rank; cooldown: turns until you can cast it again

const REVEAL_BOOST = [75, 85, 100, 115, 130]; // % on your next hit
export const BATTLE_SPELLS: Record<Spell, BattleSpell> = {
  blast: { power: [12, 15, 19, 24, 30], cooldown: 0, text: (n) => `${n} damage` },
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

// Always available, so you can't run out of things to do while your spells recover.
export const staffDamage = (playerLevel: number) => 5 + playerLevel;

// ---- The fight ----

export type Battle = {
  boss: BossKey;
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
};

export type BattleEvent =
  | { type: 'cast'; spell: Action }
  | { type: 'release' } // a charged Banish goes off
  | { type: 'hitBoss'; n: number; from: Action; boosted?: boolean }
  | { type: 'heal'; n: number }
  | { type: 'bossMove'; name: string; attack: boolean }
  | { type: 'cancelled' }
  | { type: 'dodged' }
  | { type: 'hitYou'; n: number; absorbed: number }
  | { type: 'won' }
  | { type: 'lost' };

export const battleHp = (hearts: number, playerLevel: number) => 60 + 10 * hearts + 5 * (playerLevel - 1);

export function startBattle(boss: BossKey, hearts: number, playerLevel: number): Battle {
  const hp = battleHp(hearts, playerLevel);
  const none = () => ({ turns: 0, power: 0 });
  return { boss, bossHp: BOSSES[boss].hp, move: BOSSES[boss].first, hp, maxHp: hp, cooldowns: {}, ward: 0, dodge: 0, charging: 0, boost: 0, burn: none(), thorns: none(), hex: none() };
}

// The damage the boss's shown move would do, before any ward.
export function incoming(b: Battle) {
  return Math.round(BOSSES[b.boss].moves[b.move].damage * (b.hex.turns > 0 ? 1 - b.hex.power / 100 : 1));
}

export function ready(b: Battle, action: Action) {
  return action === 'staff' || !b.cooldowns[action];
}

// Plays one full turn. While Banish is charging, your turn is spent releasing it, whatever `action` says.
export function takeTurn(b: Battle, action: Action, held: Known[], playerLevel: number): BattleEvent[] {
  const events: BattleEvent[] = [];
  const boss = BOSSES[b.boss];
  const hitBoss = (n: number, from: Action, useBoost = false) => {
    const boosted = useBoost && b.boost > 0;
    if (boosted) {
      n = Math.round(n * (1 + b.boost / 100));
      b.boost = 0;
    }
    b.bossHp = Math.max(0, b.bossHp - n);
    events.push({ type: 'hitBoss', n, from, boosted });
    return n;
  };
  const over = () => {
    if (b.hp <= 0) events.push({ type: 'lost' });
    else if (b.bossHp <= 0) events.push({ type: 'won' });
    else return false;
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
    if (action === 'staff') hitBoss(staffDamage(playerLevel), 'staff', true);
    else {
      const rank = held.find((k) => k.key === action)?.rank ?? 1;
      const n = BATTLE_SPELLS[action].power[rank - 1];
      b.cooldowns[action] = BATTLE_SPELLS[action].cooldown + 1; // this turn's countdown takes one off
      if (action === 'blast') hitBoss(n, action, true);
      else if (action === 'ward') b.ward = n;
      else if (action === 'freeze') {
        hitBoss(n, action, true);
        cancelled = true;
      } else if (action === 'reveal') {
        hitBoss(n, action, true);
        b.boost = REVEAL_BOOST[rank - 1];
      } else if (action === 'blink') b.dodge = n;
      else if (action === 'banish') b.charging = n;
      else if (action === 'ember') b.burn = { turns: BURN_TURNS, power: n };
      else if (action === 'drain') {
        const heal = Math.min(b.maxHp - b.hp, hitBoss(n, action, true));
        b.hp += heal;
        events.push({ type: 'heal', n: heal });
      } else if (action === 'thorns') b.thorns = { turns: THORN_TURNS, power: n };
      else b.hex = { turns: HEX_TURNS, power: n };
    }
  }
  if (over()) return events;

  // The boss's move.
  const move = boss.moves[b.move];
  if (cancelled) events.push({ type: 'cancelled' });
  else {
    events.push({ type: 'bossMove', name: move.name, attack: move.damage > 0 });
    if (move.damage > 0 && b.dodge > 0) {
      events.push({ type: 'dodged' });
      hitBoss(b.dodge, 'blink');
      b.dodge = 0;
    } else if (move.damage > 0) {
      const n = incoming(b);
      const absorbed = Math.min(b.ward, n);
      b.hp = Math.max(0, b.hp - (n - absorbed));
      events.push({ type: 'hitYou', n: n - absorbed, absorbed });
      if (b.hp > 0 && b.thorns.turns > 0) hitBoss(b.thorns.power, 'thorns');
    }
  }
  if (over()) return events;
  if (!(cancelled && move.windup)) b.move = boss.next(b.move);

  // End of the turn.
  if (b.burn.turns > 0) {
    b.burn.turns--;
    hitBoss(b.burn.power, 'ember');
    if (over()) return events;
  }
  b.ward = 0;
  if (b.thorns.turns > 0) b.thorns.turns--;
  if (b.hex.turns > 0) b.hex.turns--;
  for (const key of Object.keys(b.cooldowns) as Spell[]) b.cooldowns[key] = Math.max(0, b.cooldowns[key]! - 1);
  return events;
}
