// The Outcast's games, and which one comes next. You see them all before any repeats, even across runs.
import { FIREFLIES } from './fireflies';
import { KNIFE_DANCE } from './knifeDance';
import { LIGHTS_OUT } from './lightsOut';
import { Minigame } from './minigame';
import { RAT_RACE } from './ratRace';
import { askedOutcast, store } from './store';
import { THREE_SKULLS } from './threeSkulls';

export const GAMES = { lightsOut: LIGHTS_OUT, threeSkulls: THREE_SKULLS, knifeDance: KNIFE_DANCE, ratRace: RAT_RACE, fireflies: FIREFLIES } satisfies Record<string, Minigame>;
export type GameKey = keyof typeof GAMES;

const KEYS = Object.keys(GAMES) as GameKey[];
const PLAYED_KEY = 'mm.games'; // the games you've bet on since they last all came round

export const isGame = (key: unknown): key is GameKey => KEYS.includes(key as GameKey);

function played(): GameKey[] {
  try {
    const list: unknown = JSON.parse(store.get(PLAYED_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter(isGame) : [];
  } catch {
    return [];
  }
}

export function pickGame(): GameKey {
  const asked = KEYS.find((k) => k.toLowerCase() === askedOutcast?.toLowerCase());
  if (asked) return asked;
  const seen = played();
  const fresh = KEYS.filter((k) => !seen.includes(k));
  const from = fresh.length ? fresh : KEYS;
  return from[Math.floor(Math.random() * from.length)];
}

export function markPlayed(key: GameKey) {
  const seen = [...new Set([...played(), key])];
  // All seen: start over, but don't deal the same one twice in a row.
  store.set(PLAYED_KEY, JSON.stringify(seen.length < KEYS.length ? seen : [key]));
}
