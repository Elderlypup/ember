import { dkey } from './game.js';

// One JSON document in localStorage. One user, small data.
// shortcut: localStorage caps near 5 MB, move to IndexedDB if journal text ever gets close.
const KEY = 'ember.v1';

export function fresh() {
  return {
    v: 1,
    profile: { name: '', createdAt: new Date().toISOString(), onboarded: false, kcalTarget: 2200, macros: { c: 250, f: 70, p: 150 }, apiKey: '', lastBackup: null, penaltyFrom: dkey() },
    tags: [], habits: [], logs: {}, tasks: [], goals: [], quits: [], journal: [], focus: [],
    foods: [], routines: [], workouts: [], coach: [], xp: [],
    active: { focus: null, workout: null },
  };
}

export function migrate(s) {
  const f = fresh();
  return { ...f, ...s, profile: { ...f.profile, ...s.profile }, active: { ...f.active, ...s.active } };
}

export function load(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(KEY);
    return raw ? migrate(JSON.parse(raw)) : fresh();
  } catch {
    return fresh();
  }
}

// Throws on quota errors; the caller shows them.
export const save = (s, storage = globalThis.localStorage) => storage.setItem(KEY, JSON.stringify(s));

// Validate a backup file before it replaces everything.
export function parseBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch { throw new Error("That file isn't a backup (not JSON)."); }
  if (!d || d.v !== 1 || !Array.isArray(d.habits) || !Array.isArray(d.xp) || typeof d.logs !== 'object') {
    throw new Error("That file isn't an Ember backup.");
  }
  return migrate(d);
}
