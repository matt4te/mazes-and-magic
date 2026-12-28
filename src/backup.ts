// The backup code: everything you've earned for good, as text you can copy out of the game and paste back in.
// Progress lives only in this browser, so this is the way to keep it safe, or to carry it to another device.
// A code holds a version, a checksum (so half a code is refused) and the values below. Keep reading old versions.
import { LAST_FLOOR } from './battle';
import { cleanKnown, Known, mergeKnown, record } from './bestiary';
import { Mode } from './difficulty';
import { cleanPack, isDeedHero, mergeDeeds, packDeeds } from './deeds';
import { Friend, FRIENDS, rescue } from './friend';
import { Found, foundOrder, isFound, join, Joiner, noteIntroduced } from './heroes';
import { pagePanel } from './pagePanel';
import { BEST_KEY, DEEP_WINS_KEY, modeKey, SHORTCUT_KEY, WIN_XP_KEY, WINS_KEY } from './run';
import { readAll } from './help';
import { cleanSeen, mergeSeen, SeenKey, seenKeys } from './seen';
import { codeFromBefore, eraseAll, store } from './store';
import { forgetWins } from './unlock';
import { cleanPerks, OWNED_KEY, Perks, SHARDS_KEY, START_KEY } from './upgrades';

// The saved run is left out: it still pays its shards on the device it's on, and a code could bring back the dead.
type Progress = { shards: number; upgrades: Perks; startSpells: unknown; shortcut: number; best: number; wins: number; winXp: number; deepWins: number; team: Found[]; tally: number[]; known: Known; seen: SeenKey[]; levels: Partial<Record<Mode, Marks>> };
// What each difficulty level but Gaming keeps for itself. Gaming's are the plain ones above, except that `wins` counts every level.
// Shortcuts are gone from the game, but one you held stays in the code, as it stays in the save.
type Marks = { shortcut: number; best: number; wins: number };
const OTHERS: Mode[] = ['chilling', 'locking'];

const HEAD = 'MAGIC1';
const FORGET = 'forgetwins'; // typed in place of a code, spaces and capitals aside: goes back to before you ever won

const BEFORE = 'bringback'; // the same, for the code kept from before everyone started over (startAfresh())

const whole = (n: unknown) => Math.max(0, Math.floor(Number(n)) || 0);
const parse = (text: string | null): unknown => {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
};

const marks = (raw: Partial<Record<keyof Marks, unknown>>): Marks => {
  const shortcut = whole(raw.shortcut);
  return { shortcut: shortcut < LAST_FLOOR ? shortcut : 0, best: Math.min(LAST_FLOOR, whole(raw.best)), wins: whole(raw.wins) };
};

function clean(raw: Record<string, unknown>): Progress {
  const levels: Progress['levels'] = {};
  for (const mode of OTHERS) {
    const m = marks((raw.levels as Progress['levels'] | undefined)?.[mode] ?? {}); // missing from older codes
    if (m.shortcut || m.best || m.wins) levels[mode] = m;
  }
  return {
    shards: whole(raw.shards),
    upgrades: cleanPerks(raw.upgrades),
    startSpells: Array.isArray(raw.startSpells) ? raw.startSpells : null, // startSpells() checks them each time they're read
    ...marks(raw),
    winXp: whole(raw.winXp), // missing from older codes, like the next
    deepWins: whole(raw.deepWins),
    team: Array.isArray(raw.team) ? [...new Set(raw.team)].filter(isFound) : [], // in the order they joined, the newest last: older codes have a fixed order, which will do. It was `heroes` in codes from before everyone started over with them, which is left unread on purpose
    tally: cleanPack(raw.tally), // the counts of src/deeds.ts, missing from older codes, like the next
    known: cleanKnown(raw.known, whole(raw.wins) > 0),
    seen: cleanSeen(raw.seen), // the same
    levels,
  };
}

const current = () =>
  clean({
    shards: store.get(SHARDS_KEY),
    upgrades: parse(store.get(OWNED_KEY)),
    startSpells: parse(store.get(START_KEY)),
    shortcut: store.get(SHORTCUT_KEY),
    best: store.get(BEST_KEY),
    wins: store.get(WINS_KEY),
    winXp: store.get(WIN_XP_KEY),
    deepWins: store.get(DEEP_WINS_KEY),
    team: foundOrder(),
    tally: packDeeds(),
    known: record(),
    seen: seenKeys(),
    levels: Object.fromEntries(OTHERS.map((mode) => [mode, { shortcut: store.get(modeKey(SHORTCUT_KEY, mode)), best: store.get(modeKey(BEST_KEY, mode)), wins: store.get(modeKey(WINS_KEY, mode)) }])),
  });

function checksum(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
}

export function makeCode(p = current()) {
  const { deepWins, team, tally, ...rest } = p;
  // A code that's been unpicked says nothing about a mode, or a hero, you haven't found.
  const body = btoa(JSON.stringify({ ...rest, ...(deepWins ? { deepWins } : {}), ...(team.length ? { team } : {}), ...(tally.some(Boolean) ? { tally } : {}) }));
  return `${HEAD}.${checksum(body)}.${body}`;
}

/** What a pasted code holds, or null if it isn't a whole one. */
export function readCode(text: string): Progress | null {
  const [head, sum, body] = text.replace(/\s/g, '').split('.');
  if (head !== HEAD || !body || checksum(body) !== sum) return null;
  try {
    const raw = JSON.parse(atob(body));
    return raw && typeof raw === 'object' ? clean(raw) : null;
  } catch {
    return null;
  }
}

function restore(p: Progress) {
  const put = (key: string, value: string | null) => (value === null ? store.remove(key) : store.set(key, value));
  put(SHARDS_KEY, String(p.shards));
  put(OWNED_KEY, JSON.stringify(p.upgrades));
  put(START_KEY, p.startSpells ? JSON.stringify(p.startSpells) : null);
  put(SHORTCUT_KEY, p.shortcut ? String(p.shortcut) : null);
  put(BEST_KEY, p.best ? String(p.best) : null);
  put(WINS_KEY, p.wins ? String(p.wins) : null);
  for (const mode of OTHERS) {
    const m = p.levels[mode];
    put(modeKey(SHORTCUT_KEY, mode), m?.shortcut ? String(m.shortcut) : null);
    put(modeKey(BEST_KEY, mode), m?.best ? String(m.best) : null);
    put(modeKey(WINS_KEY, mode), m?.wins ? String(m.wins) : null);
  }
  put(WIN_XP_KEY, p.winXp ? String(p.winXp) : null);
  put(DEEP_WINS_KEY, p.deepWins ? String(p.deepWins) : null);
  for (const h of p.team) FRIENDS.includes(h as Friend) ? rescue(h as Friend) : join(h as Joiner); // only ever adds, so a code from before a rescue can't lose anyone. Those already here keep their order
  for (const h of p.team) if (isDeedHero(h)) noteIntroduced(h); // you heard their line where the code was made
  mergeDeeds(p.tally);
  mergeKnown(p.known, p.wins > 0);
  mergeSeen(p.seen);
  readAll(); // or all you've known for years would be new in the help
}

const summary = (p: Progress) => {
  const bought = Object.values(p.upgrades).reduce((sum, n) => sum + n, 0);
  return `${bought} upgrade${bought === 1 ? '' : 's'}, ${p.shards} shard${p.shards === 1 ? '' : 's'}`;
};

// ---- The panel ----

/** Opens the backup panel over the game. `onClose` says whether progress was replaced. */
export function openBackup(onClose: (restored: boolean) => void) {
  const { add, row, button, box, copyBox, ...panel } = pagePanel('Backup code');
  add('div', 'margin-bottom:10px', `Holds what you have now: ${summary(current())}. Keep it somewhere safe, like your notes. It doesn't include a run in progress, or your run history.`);
  copyBox(makeCode(), 'Copy code');

  add('div', 'font:bold 19px sans-serif;color:#ffd166;margin:20px 0 6px', 'Restore from a code');
  const theirs = box();
  theirs.placeholder = 'Paste a code here';
  theirs.autocapitalize = 'off';
  theirs.spellcheck = false;
  const note = add('div', 'min-height:44px;margin-top:8px');
  const buttons = row();
  const use = button('Restore', buttons);
  const close = (restored: boolean) => {
    panel.close();
    onClose(restored);
  };
  button('Close', buttons).onclick = () => close(false);

  // Restoring replaces what's here, so it shows both and takes a second tap.
  let sure = false;
  const calm = () => {
    sure = false;
    use.textContent = 'Restore';
    use.style.borderColor = '#9a78dc';
    note.textContent = '';
  };
  theirs.oninput = calm;
  use.onclick = () => {
    if (theirs.value.replace(/\s/g, '').toLowerCase() === FORGET) {
      if (sure) {
        forgetWins();
        close(true);
        return;
      }
      sure = true;
      use.textContent = 'Yes, forget';
      use.style.borderColor = '#ff8a80';
      note.textContent = 'This forgets every win and all that winning opened. You keep your shards and upgrades. Copy your code first if you may want it back.';
      return;
    }
    const typed = theirs.value.replace(/\s/g, '').toLowerCase();
    const found = readCode(typed === BEFORE ? codeFromBefore() : theirs.value);
    if (!found) {
      calm();
      note.textContent = theirs.value.trim() ? 'That code isn\'t complete. Copy all of it and try again.' : 'Paste a code first.';
      return;
    }
    if (!sure) {
      sure = true;
      use.textContent = 'Yes, replace';
      use.style.borderColor = '#ff8a80';
      note.textContent = `This replaces what you have now (${summary(current())}) with the code's ${summary(found)}.`;
      return;
    }
    restore(found);
    close(true);
  };
  panel.open();
}

/** Opens the panel that erases everything, with the code that would bring it back. `onClose` is for when nothing was erased: otherwise the page reloads. */
export function openStartOver(onClose: () => void) {
  const { add, row, button, copyBox, ...panel } = pagePanel('Start over');
  add('div', 'margin-bottom:10px', 'Erases everything: shards, upgrades, heroes, records, run history and any run in progress. The game will be as it was the first time you opened it.');
  add('div', 'margin-bottom:10px', `This code brings back what you have now (${summary(current())}), but not your run history or a run in progress. Without it, nothing can be brought back.`);
  copyBox(makeCode(), 'Copy code');
  const note = add('div', 'min-height:44px;margin-top:14px;color:#ff8a80');
  const buttons = row();
  const erase = button('Erase all', buttons);
  button('Cancel', buttons).onclick = () => {
    panel.close();
    onClose();
  };
  let sure = false;
  erase.onclick = () => {
    if (sure) {
      eraseAll();
      location.reload();
      return;
    }
    sure = true;
    erase.textContent = 'Yes, erase';
    erase.style.borderColor = '#ff8a80';
    note.textContent = 'Have you kept your code? Tap once more to erase everything.';
  };
  panel.open();
}
