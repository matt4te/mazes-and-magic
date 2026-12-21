// Where progress is kept: the saved run, shards, upgrades, records. Everything of that kind must go through here.
// On a practice link (?floor=14) it reads what you really have, but writes only to memory, so practice can't change it.
// Settings (sound, music, screen shake, hero) aren't progress, and use localStorage directly.

const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('floor'); // there's no page in scripts/sim.ts

/** This page was opened by a practice link, and stays in practice until it's left. */
export const practising = /^\d{1,3}$/.test(asked ?? '');
export const askedFloor = practising ? Number(asked) : 1;

const memory = new Map<string, string | null>(); // null: deleted

export const store = {
  get: (key: string) => (memory.has(key) ? memory.get(key)! : localStorage.getItem(key)),
  set(key: string, value: string) {
    if (practising) memory.set(key, value);
    else localStorage.setItem(key, value);
  },
  remove(key: string) {
    if (practising) memory.set(key, null);
    else localStorage.removeItem(key);
  },
};
