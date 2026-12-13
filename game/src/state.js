// One fishing day at Copperfin Cove: the clock, the purse, the log,
// and everything the dock shop has sold you so far.
import { BAITS, UPGRADES } from './species.js';

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newDay(seed = 7) {
  return {
    rng: makeRng(seed),
    time: 0,                 // seconds into the day
    hour: 6.2,               // the cove wakes a little after six
    phase: 'aim',            // aim | charging | waiting | bite | fight | caught | dayend
    spot: 0,
    baitIndex: 0,
    baitsOwned: [true, false, false],
    upgrades: { rod: false, line: false, net: false },
    coins: 12,
    caught: [],              // { species, cm, worth, hour }
    sold: 0,                 // coins already taken at the shop
    casts: 0,
    lost: 0,
    best: null,
    power: 0,                // cast charge 0..1
    powerDir: 1,
    bobber: null,            // { x, y, sink }
    hookDepth: 0.4,
    waitFor: 0,
    biteWindow: 0,
    nibbles: 0,
    fish: null,              // the one on the line, once hooked
    fight: null,             // { distance, tension, stamina, surge, surgeIn, flash }
    lastCatch: null,
    panel: null,             // 'log' | 'shop' | null
    message: 'Hold to charge a cast, let go to throw.',
    messageAt: 0,
    ripples: [],
    swimmers: [],
    sound: true,
    shake: 0,
  };
}

export function dayValue(state) {
  return state.caught.reduce((a, c) => a + c.worth, 0);
}

export function unsoldValue(state) {
  return dayValue(state) - state.soldValue || 0;
}

export function say(state, text) {
  state.message = text;
  state.messageAt = state.time;
}

export function recordCatch(state, fish) {
  const entry = { species: fish.species, cm: fish.cm, worth: fish.worth, hour: state.hour };
  state.caught.push(entry);
  state.lastCatch = entry;
  if (!state.best || entry.worth > state.best.worth) state.best = entry;
  return entry;
}

// The log, folded by species: count, best length, and what they were worth.
export function logRows(state) {
  const byId = new Map();
  for (const c of state.caught) {
    const row = byId.get(c.species.id) || { species: c.species, count: 0, bestCm: 0, worth: 0 };
    row.count += 1;
    row.bestCm = Math.max(row.bestCm, c.cm);
    row.worth += c.worth;
    byId.set(c.species.id, row);
  }
  return [...byId.values()].sort((a, b) => b.worth - a.worth);
}

export function shopRows(state) {
  const rows = [];
  BAITS.forEach((bait, i) => {
    rows.push({
      kind: 'bait', index: i, name: bait.name, note: bait.note, price: bait.price,
      owned: state.baitsOwned[i], active: state.baitIndex === i,
      label: state.baitIndex === i ? 'on the hook' : state.baitsOwned[i] ? 'use it' : `${bait.price} coins`,
    });
  });
  for (const up of UPGRADES) {
    rows.push({
      kind: 'upgrade', id: up.id, name: up.name, note: up.note, price: up.price,
      owned: state.upgrades[up.id], active: false,
      label: state.upgrades[up.id] ? 'yours' : `${up.price} coins`,
    });
  }
  return rows;
}

export function buyRow(state, row) {
  if (row.kind === 'bait' && state.baitsOwned[row.index]) {
    state.baitIndex = row.index;
    say(state, `${row.name} on the hook.`);
    return true;
  }
  if (row.owned) { say(state, 'Already yours.'); return false; }
  if (state.coins < row.price) { say(state, `Not enough coins for ${row.name} yet — sell the day's catch.`); return false; }
  state.coins -= row.price;
  if (row.kind === 'bait') { state.baitsOwned[row.index] = true; state.baitIndex = row.index; }
  else state.upgrades[row.id] = true;
  say(state, `${row.name} is yours.`);
  return true;
}

export function sellCatch(state) {
  const owed = dayValue(state) - (state.soldValue || 0);
  if (owed <= 0) { say(state, 'Nothing new to sell — the log is already settled.'); return 0; }
  state.coins += owed;
  state.sold += owed;
  state.soldValue = dayValue(state);
  say(state, `Sold the catch for ${owed} coins. The day was worth it.`);
  return owed;
}

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function dayPhaseName(hour) {
  if (hour < 8) return 'first light';
  if (hour < 11) return 'morning';
  if (hour < 15) return 'bright midday';
  if (hour < 17.5) return 'golden afternoon';
  return 'dusk — the big ones stir';
}
