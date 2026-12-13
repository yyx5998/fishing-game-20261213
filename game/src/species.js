// The cove's fish: where each one feeds, when it wakes, how it fights,
// and what the dock shop pays for it. Patterns drive the painted fish.
export const SPECIES = [
  { id: 'minnow',   name: 'Copper Minnow',   spot: 0, depth: 0.18, hours: [6, 19],  size: [9, 16],   value: 3,  fight: 0.35, body: '#e8a04c', belly: '#ffe3b3', fin: '#c46a2d', pattern: 'stripe' },
  { id: 'perch',    name: 'Reed Perch',      spot: 0, depth: 0.35, hours: [7, 18],  size: [18, 32],  value: 8,  fight: 0.55, body: '#7fa653', belly: '#e7efc0', fin: '#4d7038', pattern: 'bars' },
  { id: 'sunfish',  name: 'Ember Sunfish',   spot: 0, depth: 0.28, hours: [9, 17],  size: [14, 24],  value: 11, fight: 0.5,  body: '#e2762e', belly: '#ffd27a', fin: '#8f3d1e', pattern: 'spots' },
  { id: 'carp',     name: 'Amber Carp',      spot: 1, depth: 0.72, hours: [6, 15],  size: [34, 58],  value: 16, fight: 0.8,  body: '#c98f3d', belly: '#f4dcab', fin: '#8a5a24', pattern: 'scales' },
  { id: 'trout',    name: 'Stone Trout',     spot: 1, depth: 0.45, hours: [6, 11],  size: [26, 44],  value: 19, fight: 0.95, body: '#8d9aa5', belly: '#eef3f2', fin: '#5d6d78', pattern: 'speckle' },
  { id: 'pike',     name: 'Reed Pike',       spot: 1, depth: 0.4,  hours: [15, 19], size: [42, 70],  value: 26, fight: 1.15, body: '#5f7d4a', belly: '#dfe8bd', fin: '#3c5530', pattern: 'spots', long: true },
  { id: 'catfish',  name: 'Mudwhisker',      spot: 2, depth: 0.88, hours: [16, 19], size: [48, 82],  value: 34, fight: 1.25, body: '#6b5a73', belly: '#cbb8cf', fin: '#453a4e', pattern: 'plain', whiskers: true },
  { id: 'bass',     name: 'Channel Bass',    spot: 2, depth: 0.55, hours: [8, 19],  size: [30, 52],  value: 24, fight: 1.05, body: '#4f7d6b', belly: '#dcecc9', fin: '#33544a', pattern: 'stripe' },
  { id: 'koi',      name: 'Cinnabar Koi',    spot: 1, depth: 0.6,  hours: [17, 19], size: [36, 55],  value: 60, fight: 1.0,  body: '#f3ead8', belly: '#ffffff', fin: '#d64533', pattern: 'koi' },
  { id: 'sturgeon', name: 'Old Copperback',  spot: 2, depth: 0.8,  hours: [6, 9],   size: [70, 115], value: 85, fight: 1.55, body: '#7a6248', belly: '#e3d3ae', fin: '#4e3f2c', pattern: 'scales', long: true },
  { id: 'moonfish', name: 'Moonmoth Fish',   spot: 2, depth: 0.3,  hours: [18, 19], size: [22, 36],  value: 48, fight: 0.9,  body: '#b9c8e8', belly: '#ffffff', fin: '#7d93c4', pattern: 'spots' },
  { id: 'darter',   name: 'Glass Darter',    spot: 0, depth: 0.5,  hours: [11, 16], size: [12, 20],  value: 14, fight: 0.65, body: '#9fd4d8', belly: '#ffffff', fin: '#5b9aa6', pattern: 'stripe' },
];

export const SPOTS = [
  { name: 'Reed Shallows', note: 'warm, bright, forgiving', cast: [430, 700], tint: '#2e7d86' },
  { name: 'Stone Drop',    note: 'the shelf falls away here', cast: [620, 920], tint: '#256b7d' },
  { name: 'Deep Channel',  note: 'dark water, heavy fish', cast: [820, 1140], tint: '#1d5570' },
];

export const BAITS = [
  { name: 'Bread Crumb', note: 'small fish, quick bites', price: 0, bite: 1.25, sizeBias: 0.85, rare: 0.7 },
  { name: 'Worm Tin',    note: 'an honest all-rounder', price: 18, bite: 1.0, sizeBias: 1.0, rare: 1.0 },
  { name: 'Glow Lure',   note: 'slow, but the big ones look', price: 45, bite: 0.72, sizeBias: 1.22, rare: 1.7 },
];

export const UPGRADES = [
  { id: 'rod',  name: 'Cedar Rod',    note: 'reels 25% faster', price: 40 },
  { id: 'line', name: 'Braided Line', note: 'tension forgives more', price: 55 },
  { id: 'net',  name: 'Wide Net',     note: 'nearly-landed fish stay', price: 35 },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Pick who is near the hook: the spot and the hour decide most of it,
// the bait nudges size and rarity, and deep casts meet deep fish.
export function pickFish(rng, spot, hour, bait, castDepth) {
  const pool = [];
  for (const s of SPECIES) {
    let w = s.spot === spot ? 10 : 1.2;
    if (hour < s.hours[0] || hour > s.hours[1]) w *= 0.12;
    w *= 1 - Math.min(0.75, Math.abs(s.depth - castDepth) * 1.1);
    if (s.value >= 40) w *= bait.rare;
    pool.push([s, w]);
  }
  let total = pool.reduce((a, [, w]) => a + w, 0);
  let roll = rng() * total;
  let chosen = pool[0][0];
  for (const [s, w] of pool) { roll -= w; if (roll <= 0) { chosen = s; break; } }
  const t = Math.pow(rng(), 1.6); // most fish modest, a few memorable
  const cm = Math.round((chosen.size[0] + t * (chosen.size[1] - chosen.size[0])) * bait.sizeBias);
  const worth = Math.max(1, Math.round(chosen.value * (0.55 + (cm / chosen.size[1]) * 0.9)));
  return { species: chosen, cm, worth };
}
