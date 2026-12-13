// Copperfin Cove — one fishing day, dawn to dusk.
// Hold and release to cast, read the bobber, strike on the dive, then
// reel the quiet water and ease off every surge until the fish is yours.
import { BAITS, SPECIES, SPOTS, speciesById } from './species.js';
import { buyRow, newDay, recordCatch, say, sellCatch, shopRows } from './state.js';
import { beginCharge, endFight, releaseCast, strike, updateBite, updateFight, updateWaiting } from './fight.js';
import { draw } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
let state = newDay(seed);
let holding = false;
let shopHits = null;
let audio = null;

function seedSwimmers() {
  state.swimmers = [];
  for (let i = 0; i < 9; i++) {
    const species = SPECIES[Math.floor(state.rng() * SPECIES.length)];
    state.swimmers.push({
      species,
      x: 520 + state.rng() * 700,
      y: 390 + species.depth * 240 + state.rng() * 30,
      length: 42 + state.rng() * 46,
      dir: state.rng() > 0.5 ? 1 : -1,
      speed: 14 + state.rng() * 26,
      phase: state.rng() * 9,
    });
  }
}
seedSwimmers();

function tone(freq, dur = 0.12, type = 'sine', gain = 0.05) {
  if (!state.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  } catch { /* sound is a garnish, never the meal */ }
}

function press() {
  if (state.panel) return;
  if (state.phase === 'aim') { beginCharge(state); tone(220, 0.08, 'triangle', 0.03); }
  else if (state.phase === 'waiting' || state.phase === 'bite') {
    const result = strike(state);
    if (result === 'hooked') { tone(660, 0.16, 'triangle', 0.07); holding = true; }
    else tone(180, 0.12, 'sine', 0.04);
  } else if (state.phase === 'fight') {
    holding = true;
  } else if (state.phase === 'caught') {
    state.phase = 'aim';
    say(state, 'Cast again — the light is still good.');
  }
}

function release() {
  if (state.phase === 'charging') {
    releaseCast(state);
    tone(440, 0.1, 'triangle', 0.04);
    setTimeout(() => tone(300, 0.14, 'sine', 0.05), 260);
  }
  holding = false;
}

function chooseSpot(delta) {
  if (state.phase !== 'aim' && state.phase !== 'charging') return;
  state.spot = (state.spot + delta + SPOTS.length) % SPOTS.length;
  say(state, `${SPOTS[state.spot].name} — ${SPOTS[state.spot].note}.`);
}

function chooseBait(index) {
  if (!state.baitsOwned[index]) {
    say(state, `${BAITS[index].name} is in the dock shop (B) for ${BAITS[index].price} coins.`);
    return;
  }
  state.baitIndex = index;
  say(state, `${BAITS[index].name} on the hook.`);
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'spacebar') { event.preventDefault(); holding = true; press(); }
  else if (key === 'a' || key === 'arrowleft') chooseSpot(-1);
  else if (key === 'd' || key === 'arrowright') chooseSpot(1);
  else if (key >= '1' && key <= '6' && state.panel === 'shop') {
    const row = shopRows(state)[Number(key) - 1];
    if (row && buyRow(state, row)) tone(880, 0.12, 'triangle', 0.05);
  }
  else if (key >= '1' && key <= '3') chooseBait(Number(key) - 1);
  else if (key === 'l') state.panel = state.panel === 'log' ? null : 'log';
  else if (key === 'b') state.panel = state.panel === 'shop' ? null : 'shop';
  else if (key === 'escape') state.panel = null;
  else if (key === 'enter' && state.panel === 'shop') { if (sellCatch(state)) tone(990, 0.16, 'triangle', 0.06); }
  else if (key === 'm') { state.sound = !state.sound; say(state, state.sound ? 'Sound on.' : 'Sound off. Just the water.'); }
  else if (key === 'r') { state = newDay(seed + Math.floor(Math.random() * 999)); seedSwimmers(); }
});

window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Spacebar') release();
});

canvas.addEventListener('mousedown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (1280 / rect.width);
  const y = (event.clientY - rect.top) * (720 / rect.height);
  if (state.panel === 'shop' && shopHits) {
    const hit = shopHits.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
    if (hit && buyRow(state, hit.row)) tone(880, 0.12, 'triangle', 0.05);
    return;
  }
  if (state.panel) { state.panel = null; return; }
  holding = true;
  press();
});
window.addEventListener('mouseup', release);
canvas.addEventListener('touchstart', (event) => { event.preventDefault(); holding = true; press(); }, { passive: false });
canvas.addEventListener('touchend', (event) => { event.preventDefault(); release(); }, { passive: false });

// Deterministic scenes for the entry screenshots: real game state,
// arranged so each frame shows a different part of the day.
function arrangeShot(name) {
  state.hour = 17.6;
  state.coins = 64;
  const preCatch = [
    ['perch', 27, 9], ['sunfish', 21, 13], ['trout', 38, 24],
    ['bass', 44, 31], ['carp', 51, 22], ['pike', 63, 38],
  ];
  for (const [id, cm, worth] of preCatch) {
    recordCatch(state, { species: speciesById(id), cm, worth });
  }
  state.casts = 9;
  if (name === 'cast') {
    state.hour = 8.4;
    state.phase = 'waiting';
    state.spot = 1;
    state.power = 0.62;
    state.bobber = { x: 812, y: 318, sink: 0.4, splash: 0 };
    state.hookDepth = 0.55;
    state.ripples.push({ x: 812, y: 318, r: 34, a: 0.8 }, { x: 812, y: 318, r: 58, a: 0.45 });
    say(state, 'A nibble… not yet. Strike only when the bobber dives.');
  } else if (name === 'caught') {
    state.phase = 'caught';
    recordCatch(state, { species: speciesById('koi'), cm: 49, worth: 74 });
    say(state, 'What a fish. The whole cove saw that one.');
  } else if (name === 'shop') {
    state.phase = 'aim';
    state.panel = 'shop';
    state.baitsOwned = [true, true, false];
    state.baitIndex = 1;
    state.upgrades.rod = true;
    say(state, 'The dock shop settles the day.');
  } else { // fight — the cover: fish on the line, surge coming
    state.phase = 'fight';
    state.spot = 2;
    state.power = 0.8;
    state.bobber = { x: 940, y: 318, sink: 1, splash: 0 };
    state.fish = { species: speciesById('pike'), cm: 63, worth: 38 };
    state.fight = {
      distance: 24, tension: 0.62, stamina: 0.55, surge: 0.7, surgeIn: 2,
      flash: 1, perfect: true, x: 872, y: 472,
    };
    state.ripples.push({ x: 940, y: 318, r: 44, a: 0.9 }, { x: 872, y: 318, r: 70, a: 0.5 });
    say(state, 'SURGE — ease off the reel! A Reed Pike is on the line.');
  }
  state.messageAt = state.time;
}

const shot = params.get('shot');
if (shot) arrangeShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    state.time += dt;
    if (state.phase !== 'dayend' && !state.panel) {
      state.hour += dt * (12.8 / 240); // a full day in about four minutes
      if (state.hour >= 19) {
        state.hour = 19;
        if (state.phase === 'aim') state.phase = 'dayend';
      }
    }
    if (state.phase === 'charging') {
      state.power += state.powerDir * dt * 0.85;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
    }
    if (state.phase === 'waiting') updateWaiting(state, dt);
    if (state.phase === 'bite') updateBite(state, dt);
    if (state.phase === 'fight') {
      const outcome = updateFight(state, dt, holding);
      if (outcome) {
        const fish = endFight(state, outcome);
        state.shake = outcome === 'landed' ? 0.5 : 1;
        if (fish) {
          recordCatch(state, fish);
          tone(523, 0.14, 'triangle', 0.06);
          setTimeout(() => tone(784, 0.2, 'triangle', 0.06), 130);
          say(state, `${fish.species.name}, ${fish.cm} cm — worth ${fish.worth} coins. Caught ${state.caught.length} today.`);
        } else tone(140, 0.25, 'sawtooth', 0.04);
      }
    }
    for (const r of state.ripples) { r.r += dt * 46; r.a -= dt * 0.55; }
    state.ripples = state.ripples.filter((r) => r.a > 0);
    state.shake = Math.max(0, state.shake - dt * 2.4);
    for (const s of state.swimmers) {
      s.x += s.dir * s.speed * dt;
      s.y += Math.sin(state.time * 1.3 + s.phase) * dt * 9;
      if (s.x > 1240) s.dir = -1;
      if (s.x < 460) s.dir = 1;
    }
  } else {
    state.time += dt; // keep the water alive in screenshot scenes
    for (const s of state.swimmers) s.x += s.dir * s.speed * dt * 0.4;
  }
  shopHits = draw(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
