// Keeps what's saved from being lost. localStorage is the main save, since it writes at once, even as the game is closed.
// This holds a second copy of all of it in IndexedDB, and asks the device never to clear either of them.
// `mm.stamp` counts the changes. Both have it, so as the game opens the one with more of them is the newer.
// For the app stores, only loadCopy() and writeCopy() need to change, to the phone's own storage.

export const STAMP_KEY = 'mm.stamp';
const DB = 'mazes-and-magic';
const TABLE = 'save'; // a row for each key of localStorage

const OPEN_MS = 2000; // some iPhones never answer: the game mustn't wait for ever
const OPEN_EMPTY_MS = 8000; // with nothing in the main save it's worth waiting longer

const isOurs = (key: string) => key.startsWith('mm.');
const stampOf = (text: string | null | undefined) => (text ? Number(text) || 0 : -1); // -1: there's no save
const mainStamp = () => stampOf(localStorage.getItem(STAMP_KEY));

function mainSave() {
  const all = new Map<string, string>();
  for (const key of Object.keys(localStorage)) if (isOurs(key)) all.set(key, localStorage.getItem(key)!);
  return all;
}

// ---- The copy ----

let opened: Promise<IDBDatabase> | null = null;

function openDb() {
  opened ??= new Promise<IDBDatabase>((done, fail) => {
    const ask = indexedDB.open(DB, 1);
    ask.onupgradeneeded = () => ask.result.createObjectStore(TABLE);
    ask.onerror = () => fail(ask.error);
    ask.onsuccess = () => {
      const db = ask.result;
      db.onclose = () => (opened = null); // iPhones may cut it off while the game is in the background
      db.onversionchange = () => {
        db.close();
        opened = null;
      };
      done(db);
    };
  });
  return opened;
}

/** One transaction: all of it happens, or none. */
async function transact(mode: IDBTransactionMode, work: (rows: IDBObjectStore) => void) {
  try {
    const db = await openDb();
    await new Promise<void>((done, fail) => {
      const t = db.transaction(TABLE, mode);
      t.oncomplete = () => done();
      t.onabort = t.onerror = () => fail(t.error);
      work(t.objectStore(TABLE));
    });
  } catch (e) {
    opened = null; // the next try opens it again
    throw e;
  }
}

async function loadCopy() {
  const all = new Map<string, string>();
  await transact('readonly', (rows) => {
    const ask = rows.openCursor();
    ask.onsuccess = () => {
      const row = ask.result;
      if (!row) return;
      all.set(String(row.key), String(row.value));
      row.continue();
    };
  });
  return all;
}

/** `null` deletes a key. */
const writeCopy = (changes: Map<string, string | null>) =>
  transact('readwrite', (rows) => {
    for (const [key, value] of changes) {
      if (value === null) rows.delete(key);
      else rows.put(value, key);
    }
  });

// ---- Keeping it up to date ----

let copied: Map<string, string> | null = null; // what the copy holds. null: it's left alone, before keepSafe() or because it couldn't be read
let writing = false;
let again = false;

async function update() {
  if (!copied) return;
  if (writing) {
    again = true;
    return;
  }
  writing = true;
  let tries = 2;
  do {
    again = false;
    const now = mainSave();
    const changes = new Map<string, string | null>();
    for (const [key, value] of now) if (copied.get(key) !== value) changes.set(key, value);
    for (const key of copied.keys()) if (!now.has(key)) changes.set(key, null);
    if (!changes.size) continue;
    try {
      await writeCopy(changes);
      copied = now;
    } catch {
      // The main save has it all. If the second try fails too, the next change makes another.
      again = --tries > 0;
    }
  } while (again);
  writing = false;
}

let due = false;
/** Call after every change to the main save. Changes made together are copied together. */
export function changed() {
  localStorage.setItem(STAMP_KEY, String(Math.max(0, mainStamp()) + 1));
  if (due) return;
  due = true;
  queueMicrotask(() => {
    due = false;
    void update();
  });
}

/** Call once as the game opens, before anything is played, and never in practice.
 *  True if the main save was missing or older and has been put back from the copy: the page must then be reloaded, since some of it is in memory by now. */
export async function keepSafe() {
  void askToKeep();
  let copy: Map<string, string>;
  try {
    const late = new Promise<never>((_, fail) => setTimeout(() => fail(new Error('late')), mainStamp() < 0 ? OPEN_EMPTY_MS : OPEN_MS));
    copy = await Promise.race([loadCopy(), late]);
  } catch {
    return false; // The copy stays as it is until next time: it may be the newer one.
  }
  const stamp = stampOf(copy.get(STAMP_KEY));
  if (stamp > mainStamp()) {
    try {
      for (const key of mainSave().keys()) if (!copy.has(key)) localStorage.removeItem(key);
      for (const [key, value] of copy) if (key !== STAMP_KEY) localStorage.setItem(key, value);
      localStorage.setItem(STAMP_KEY, String(stamp)); // last: without it, the next time starts over
    } catch {
      // No room.
    }
    return mainStamp() === stamp; // or it would reload for ever
  }
  copied = copy;
  changed();
  document.addEventListener('visibilitychange', () => void update()); // settings don't go through the store, so they're copied here
  return false;
}

// ---- Asking the device ----

let kept = false;
/** Whether the device has promised not to clear what's saved. */
export const isKept = () => kept;

async function askToKeep() {
  try {
    kept = (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    // It's too old to be asked.
  }
}
