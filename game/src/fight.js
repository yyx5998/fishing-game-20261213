// Casting, the bite, and the fight: read the fish, reel on the quiet
// water, and ease off the moment it surges or the line will sing and snap.
import { BAITS, SPOTS, pickFish } from './species.js';
import { say } from './state.js';

export const SURFACE_Y = 318;
export const ROD_TIP = { x: 372, y: 168 };

export function castTarget(state) {
  const [lo, hi] = SPOTS[state.spot].cast;
  return lo + state.power * (hi - lo);
}

export function beginCharge(state) {
  if (state.phase !== 'aim') return;
  state.phase = 'charging';
  state.power = 0;
  state.powerDir = 1;
}

export function releaseCast(state) {
  if (state.phase !== 'charging') return;
  const x = castTarget(state);
  state.casts += 1;
  state.bobber = { x, y: SURFACE_Y, sink: 0, splash: 1 };
  state.hookDepth = 0.22 + state.power * 0.62;
  state.phase = 'waiting';
  state.nibbles = 0;
  const bait = BAITS[state.baitIndex];
  state.waitFor = (2.2 + state.rng() * 4.5) / bait.bite;
  state.ripples.push({ x, y: SURFACE_Y, r: 6, a: 0.9 });
  say(state, `Cast into the ${SPOTS[state.spot].name}. Watch the bobber…`);
}

export function updateWaiting(state, dt) {
  state.waitFor -= dt;
  if (state.bobber) state.bobber.splash = Math.max(0, state.bobber.splash - dt * 1.4);
  // A nibble or two first, so the real bite has to be read, not guessed.
  if (state.waitFor < 1.4 && state.nibbles === 0) {
    state.nibbles = 1;
    state.bobber.sink = 0.45;
    say(state, 'A nibble… not yet.');
  }
  if (state.waitFor <= 0) {
    state.phase = 'bite';
    state.biteWindow = 0.85;
    state.bobber.sink = 1;
    state.ripples.push({ x: state.bobber.x, y: SURFACE_Y, r: 10, a: 1 });
    say(state, 'BITE! Strike now — Space!');
  }
}

export function strike(state) {
  if (state.phase === 'waiting') {
    say(state, 'Too soon — you pulled the bait away. Cast again.');
    state.phase = 'aim';
    state.bobber = null;
    return 'early';
  }
  if (state.phase !== 'bite') return null;
  const bait = BAITS[state.baitIndex];
  const fish = pickFish(state.rng, state.spot, state.hour, bait, state.hookDepth);
  const perfect = state.biteWindow > 0.55;
  state.fish = fish;
  state.fight = {
    distance: 26 + state.power * 30,        // metres of line out
    tension: perfect ? 0.25 : 0.45,
    stamina: 1,
    surge: 0,
    surgeIn: 1.6 + state.rng() * 2,
    flash: 0,
    perfect,
    x: state.bobber.x,
    y: SURFACE_Y + 90 + fish.species.depth * 190,
  };
  state.phase = 'fight';
  say(state, perfect
    ? `Perfect strike! A ${fish.species.name} is on — hold to reel, ease off on the surge.`
    : `Hooked a ${fish.species.name}! Hold to reel, ease off when it surges.`);
  return 'hooked';
}

export function updateBite(state, dt) {
  state.biteWindow -= dt;
  if (state.biteWindow <= 0) {
    state.phase = 'aim';
    state.bobber = null;
    say(state, 'It slipped the hook. The bobber settles again… cast once more.');
  }
}

// Returns 'landed', 'snapped', 'escaped', or null while the fight goes on.
export function updateFight(state, dt, reeling) {
  const f = state.fight;
  const fish = state.fish;
  const strength = fish.species.fight * (0.7 + fish.cm / 90);
  f.flash = Math.max(0, f.flash - dt * 2);

  f.surgeIn -= dt;
  if (f.surgeIn <= 0 && f.surge <= 0) {
    f.surge = 0.85 + state.rng() * 0.5;
    f.flash = 1;
    say(state, 'SURGE — ease off the reel!');
  }
  if (f.surge > 0) {
    f.surge -= dt;
    if (f.surge <= 0) f.surgeIn = (1.7 + state.rng() * 2.2) / strength;
  }

  const rodBonus = state.upgrades.rod ? 1.25 : 1;
  const lineBonus = state.upgrades.line ? 0.72 : 1;
  if (reeling) {
    f.distance -= dt * 7.5 * rodBonus * (f.surge > 0 ? 0.25 : 1);
    f.tension += dt * (f.surge > 0 ? 0.85 : 0.34) * strength * lineBonus;
    f.stamina -= dt * 0.055 * rodBonus;
  } else {
    f.tension -= dt * 0.55;
    if (f.surge > 0) f.distance += dt * 3.2 * strength; // it takes line, fairly
    f.stamina -= dt * 0.012;
  }
  if (f.surge > 0 && !reeling) f.tension += dt * 0.1 * strength;
  f.tension = Math.max(0, Math.min(1.15, f.tension));
  f.stamina = Math.max(0, f.stamina);

  // The fish tires: a spent fish comes in even against a careful hand.
  if (f.stamina <= 0) f.distance -= dt * 6;
  f.x += ((430 + f.distance * 9) - f.x) * Math.min(1, dt * 2.2);
  f.y += Math.sin(state.time * 3.1) * dt * 26;

  if (f.tension >= 1) return 'snapped';
  if (f.distance <= 4) return 'landed';
  if (f.distance > 78) return state.upgrades.net ? 'landed' : 'escaped';
  return null;
}

export function endFight(state, outcome) {
  const fish = state.fish;
  state.fish = null;
  state.fight = null;
  state.bobber = null;
  if (outcome === 'landed') {
    state.phase = 'caught';
    return fish;
  }
  state.lost += 1;
  state.phase = 'aim';
  say(state, outcome === 'snapped'
    ? 'The line snapped! Reel the quiet water, never the surge.'
    : 'It ran the channel and was gone. A wide net would have held it.');
  return null;
}
