// Painting Copperfin Cove: a sunset over split water, so the line, the
// bobber and the fish below it all read in a single glance.
import { BAITS, SPOTS } from './species.js';
import { clockLabel, dayPhaseName, dayValue, logRows, shopRows } from './state.js';
import { ROD_TIP, SURFACE_Y, castTarget } from './fight.js';

const W = 1280;
const H = 720;

function skyColours(hour) {
  // Dawn gold -> bright noon -> ember dusk, by the day's clock.
  const stops = [
    [6, '#f7c873', '#f29a5c'], [9, '#a8d3e8', '#f6d9a0'], [13, '#8fc7e8', '#cfe8ef'],
    [16.5, '#f2b879', '#e8835a'], [19, '#7a4a6b', '#e2703a'],
  ];
  let a = stops[0], b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (hour >= stops[i][0] && hour <= stops[i + 1][0]) { a = stops[i]; b = stops[i + 1]; break; }
  }
  const t = Math.max(0, Math.min(1, (hour - a[0]) / Math.max(0.01, b[0] - a[0])));
  const mix = (c1, c2) => {
    const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const [r1, g1, b1] = p(c1), [r2, g2, b2] = p(c2);
    return `rgb(${Math.round(r1 + (r2 - r1) * t)},${Math.round(g1 + (g2 - g1) * t)},${Math.round(b1 + (b2 - b1) * t)})`;
  };
  return [mix(a[1], b[1]), mix(a[2], b[2])];
}

function drawSky(ctx, state) {
  const [top, horizon] = skyColours(state.hour);
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  g.addColorStop(0, top);
  g.addColorStop(1, horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SURFACE_Y);
  // Sun, low and coppery as the day ends.
  const sunX = 180 + ((state.hour - 6) / 13) * 920;
  const sunY = 250 - Math.sin(((state.hour - 6) / 13) * Math.PI) * 150;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,236,190,0.95)');
  glow.addColorStop(0.25, 'rgba(255,190,110,0.55)');
  glow.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  // Clouds as soft stacked ellipses.
  ctx.fillStyle = 'rgba(255,244,224,0.55)';
  for (const [cx, cy, s] of [[250, 128, 0.85], [600, 112, 0.65], [1010, 132, 0.9]]) {
    const drift = Math.sin(state.time * 0.05 + cx) * 8;
    for (const [dx, dy, rx] of [[0, 0, 74], [-52, 10, 50], [54, 12, 56], [8, -16, 48]]) {
      ctx.beginPath();
      ctx.ellipse(cx + drift + dx * s, cy + dy * s, rx * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Far hills and a pine shore.
  ctx.fillStyle = 'rgba(84,74,104,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 238 + Math.sin(x * 0.006 + 2) * 34 + Math.sin(x * 0.017) * 12);
  ctx.lineTo(W, SURFACE_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#33413e';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, 292 + Math.sin(x * 0.011 + 5) * 10);
  ctx.lineTo(W, SURFACE_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#26332f';
  for (let x = 24; x < W; x += 46) {
    const hgt = 34 + ((x * 37) % 30);
    const base = 300 + Math.sin(x * 0.011 + 5) * 8;
    ctx.beginPath();
    ctx.moveTo(x, base - hgt); ctx.lineTo(x - 13, base); ctx.lineTo(x + 13, base);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 2, base - 4, 4, 8);
  }
  // Birds, far off.
  ctx.strokeStyle = 'rgba(60,48,64,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = 760 + i * 56 + Math.sin(state.time * 0.4 + i) * 10;
    const by = 92 + (i % 3) * 22 + Math.cos(state.time * 0.7 + i * 2) * 4;
    const flap = Math.sin(state.time * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawWater(ctx, state) {
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  g.addColorStop(0, SPOTS[state.spot].tint);
  g.addColorStop(0.35, '#1c5a72');
  g.addColorStop(1, '#0d2f47');
  ctx.fillStyle = g;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);
  // Sun path glittering on the surface.
  const sunX = 180 + ((state.hour - 6) / 13) * 920;
  for (let i = 0; i < 70; i++) {
    const y = SURFACE_Y + 6 + ((i * 53) % 120);
    const spread = 26 + (y - SURFACE_Y) * 0.9;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(state.time * 1.6 + i) * 7;
    ctx.fillStyle = `rgba(255,${190 + (i % 40)},110,${0.5 - (y - SURFACE_Y) / 300})`;
    ctx.fillRect(x, y, 10 + (i % 5) * 5, 2.5);
  }
  // Light shafts under the surface.
  ctx.fillStyle = 'rgba(190,230,240,0.06)';
  for (let i = 0; i < 6; i++) {
    const x = 420 + i * 150 + Math.sin(state.time * 0.3 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y); ctx.lineTo(x + 54, SURFACE_Y);
    ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  // Surface line and wavelets.
  ctx.strokeStyle = 'rgba(255,240,210,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.045 + state.time * 2.2) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,235,245,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 22) {
      const y = SURFACE_Y + 26 + row * 34 + Math.sin(x * 0.03 + state.time * 1.4 + row * 2) * 3;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Weeds and stones on the cove floor.
  ctx.strokeStyle = 'rgba(64,140,110,0.8)';
  ctx.lineWidth = 4;
  for (let x = 470; x < W; x += 58) {
    const sway = Math.sin(state.time * 1.2 + x) * 9;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway, H - 52, x + sway * 1.7, H - 92 - ((x * 13) % 44));
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(20,44,58,0.85)';
  for (const [x, rx] of [[560, 70], [820, 96], [1100, 80]]) {
    ctx.beginPath(); ctx.ellipse(x, H + 6, rx, 30, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
  // Ripples where things touched the water.
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(255,244,214,${Math.max(0, r.a)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawFish(ctx, species, x, y, length, facing, t, alpha = 1) {
  const L = length;
  const Hh = L * (species.long ? 0.24 : 0.38);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.globalAlpha = alpha;
  const wag = Math.sin(t * 7) * 0.16;
  // Tail.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.68, -Hh * 0.85 + wag * L * 0.2);
  ctx.quadraticCurveTo(-L * 0.56, 0, -L * 0.68, Hh * 0.85 + wag * L * 0.2);
  ctx.closePath(); ctx.fill();
  // Body: a tapered teardrop, nose to the right.
  const grad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.28, -Hh * 0.62, -L * 0.12, -Hh * 0.5);
  ctx.quadraticCurveTo(-L * 0.46, -Hh * 0.3, -L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.46, Hh * 0.3, -L * 0.12, Hh * 0.5);
  ctx.quadraticCurveTo(L * 0.28, Hh * 0.62, L * 0.5, 0);
  ctx.fill();
  // Pattern, clipped to the body.
  ctx.save();
  ctx.clip();
  if (species.pattern === 'bars') {
    ctx.fillStyle = 'rgba(38,58,34,0.55)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-L * 0.36 + i * L * 0.17, -Hh / 2, L * 0.07, Hh);
  } else if (species.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(255,250,230,0.65)';
    ctx.fillRect(-L * 0.46, -Hh * 0.1, L * 0.96, Hh * 0.2);
  } else if (species.pattern === 'spots' || species.pattern === 'speckle') {
    ctx.fillStyle = species.pattern === 'spots' ? 'rgba(70,40,20,0.5)' : 'rgba(230,120,90,0.75)';
    const n = species.pattern === 'spots' ? 12 : 22;
    for (let i = 0; i < n; i++) {
      const px = -L * 0.4 + ((i * 37) % 80) / 100 * L;
      const py = Math.sin(i * 2.7) * Hh * 0.32;
      ctx.beginPath(); ctx.arc(px, py, Math.max(2, L * 0.035), 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(90,60,25,0.4)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.34 + i * L * 0.12 + (r % 2) * 8, -Hh * 0.28 + r * Hh * 0.28, L * 0.07, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  } else if (species.pattern === 'koi') {
    ctx.fillStyle = '#d64533';
    for (const [px, py, r] of [[-0.2, -0.18, 0.16], [0.12, 0.14, 0.13], [0.34, -0.1, 0.1]]) {
      ctx.beginPath(); ctx.ellipse(L * px, Hh * py, L * r, Hh * r * 1.5, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  // Dorsal and pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -Hh * 0.44);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 0.95, L * 0.2, -Hh * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(L * 0.16, Hh * 0.18);
  ctx.quadraticCurveTo(L * 0.02, Hh * 0.62, -L * 0.1, Hh * 0.3);
  ctx.closePath(); ctx.fill();
  // Gill curve, eye, mouth.
  ctx.strokeStyle = 'rgba(40,30,25,0.45)';
  ctx.lineWidth = Math.max(2, L * 0.02);
  ctx.beginPath(); ctx.arc(L * 0.24, 0, Hh * 0.42, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(L * 0.36, -Hh * 0.14, Math.max(2.4, L * 0.034), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c1a22';
  ctx.beginPath(); ctx.arc(L * 0.375, -Hh * 0.14, Math.max(1.4, L * 0.02), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,25,0.6)';
  ctx.beginPath(); ctx.arc(L * 0.47, Hh * 0.06, L * 0.05, 0.4, 2.4); ctx.stroke();
  if (species.whiskers) {
    ctx.lineWidth = 2.5;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, Hh * 0.12 * s);
      ctx.quadraticCurveTo(L * 0.66, Hh * 0.3 * s, L * 0.78, Hh * 0.18 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawDockAndAngler(ctx, state) {
  // Dock planks reaching into the cove.
  ctx.fillStyle = '#5d4030';
  ctx.fillRect(0, 332, 400, 16);
  ctx.fillStyle = '#6f4c37';
  for (let x = 6; x < 396; x += 44) ctx.fillRect(x, 330, 38, 6);
  ctx.fillStyle = '#4a3226';
  for (const x of [40, 170, 300, 378]) ctx.fillRect(x, 346, 14, 120);
  ctx.strokeStyle = 'rgba(255,240,210,0.25)';
  ctx.lineWidth = 2;
  for (const x of [47, 177, 307, 385]) {
    ctx.beginPath(); ctx.ellipse(x, 452, 26, 7, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Bucket with the day's catch peeking out, and a tackle crate.
  ctx.fillStyle = '#8a4b2d';
  ctx.beginPath();
  ctx.moveTo(96, 332); ctx.lineTo(104, 292); ctx.lineTo(148, 292); ctx.lineTo(156, 332);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a85f38';
  ctx.fillRect(100, 288, 52, 9);
  if (state.caught.length) {
    const last = state.caught[state.caught.length - 1];
    drawFish(ctx, last.species, 126, 284, 58, 1, state.time, 1);
  }
  ctx.fillStyle = '#74522f';
  ctx.fillRect(286, 300, 62, 32);
  ctx.strokeStyle = '#54391d'; ctx.lineWidth = 3;
  ctx.strokeRect(286, 300, 62, 32);
  ctx.beginPath(); ctx.moveTo(286, 316); ctx.lineTo(348, 316); ctx.stroke();

  // The angler: hat, coat, boots, and a rod that bends with the fight.
  const ax = 226, ay = 332;
  const lean = state.phase === 'fight' ? -7 : state.phase === 'charging' ? 5 : 0;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.strokeStyle = '#2c2a38';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -62); ctx.lineTo(-16, -4); ctx.stroke();   // legs
  ctx.beginPath(); ctx.moveTo(6, -62); ctx.lineTo(22, -4); ctx.stroke();
  ctx.fillStyle = '#22202e';
  ctx.fillRect(-28, -10, 24, 10); ctx.fillRect(12, -10, 26, 10);            // boots
  ctx.fillStyle = '#b5502e';                                                  // coat
  ctx.beginPath();
  ctx.moveTo(-20 + lean, -128); ctx.lineTo(18 + lean, -128);
  ctx.lineTo(24, -56); ctx.lineTo(-24, -56);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8f3d22';
  ctx.fillRect(-24, -72, 48, 9);                                              // belt
  ctx.fillStyle = '#e8b58a';                                                  // head
  ctx.beginPath(); ctx.arc(lean, -146, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0a83e';                                                  // hat
  ctx.beginPath(); ctx.ellipse(lean, -158, 30, 8, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(lean, -160, 17, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b5502e';                                                // arms to the rod
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(10 + lean, -116); ctx.lineTo(52, -96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6 + lean, -104); ctx.lineTo(38, -84); ctx.stroke();
  ctx.fillStyle = '#e8b58a';
  ctx.beginPath(); ctx.arc(54, -96, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod, bent by tension.
  const bend = state.phase === 'fight' ? state.fight.tension * 46
    : state.phase === 'charging' ? -state.power * 22 : 8;
  ctx.strokeStyle = '#3d2c1e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(268, 252);
  ctx.quadraticCurveTo(330, 196 + bend * 0.4, ROD_TIP.x, ROD_TIP.y + bend);
  ctx.stroke();
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(282, 240, 9, 0, Math.PI * 2); ctx.stroke();      // reel
  return { x: ROD_TIP.x, y: ROD_TIP.y + bend };
}

function drawLineAndBobber(ctx, state, tip) {
  ctx.strokeStyle = 'rgba(255,252,240,0.92)';
  ctx.lineWidth = 2;
  if (state.phase === 'aim' || state.phase === 'charging') {
    const tx = state.phase === 'charging' ? castTarget(state) : SPOTS[state.spot].cast[0] + 90;
    // Dotted aim arc to where the cast will land.
    ctx.save();
    ctx.setLineDash([3, 9]);
    ctx.strokeStyle = 'rgba(255,244,214,0.85)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + tx) / 2, 60, tx, SURFACE_Y);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#ffe9b8';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(tx, SURFACE_Y, 30, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(tx, SURFACE_Y, 15, 5, 0, 0, Math.PI * 2); ctx.stroke();
    return;
  }
  if (!state.bobber && state.phase !== 'fight') return;
  const target = state.phase === 'fight' && state.fight
    ? { x: state.fight.x + 46, y: state.fight.y - 6 }
    : { x: state.bobber.x, y: SURFACE_Y + state.bobber.sink * 26 };
  const sag = state.phase === 'fight' ? 12 - state.fight.tension * 14 : 46;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.min(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();
  if (state.phase === 'fight') return;
  // Bobber: red over white, sinking as the bite comes.
  const by = SURFACE_Y + state.bobber.sink * 22 + Math.sin(state.time * 2.4) * 2.5;
  ctx.fillStyle = '#f6f1e4';
  ctx.beginPath(); ctx.arc(state.bobber.x, by, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = state.phase === 'bite' ? '#ff3b30' : '#d64533';
  ctx.beginPath(); ctx.arc(state.bobber.x, by, 11, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(state.bobber.x - 2, by - 24, 4, 14);
  ctx.beginPath(); ctx.arc(state.bobber.x, by - 26, 5, 0, Math.PI * 2); ctx.fill();
  // The baited hook below, with a worm.
  const hy = by + 74 + state.hookDepth * 120;
  ctx.strokeStyle = 'rgba(255,252,240,0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(state.bobber.x, by + 8); ctx.lineTo(state.bobber.x, hy); ctx.stroke();
  ctx.strokeStyle = '#e8e2d2';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(state.bobber.x + 5, hy + 6, 7, Math.PI * 0.4, Math.PI * 1.7); ctx.stroke();
  ctx.strokeStyle = '#c96f8a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(state.bobber.x - 3, hy - 4);
  ctx.quadraticCurveTo(state.bobber.x + 9, hy + 4, state.bobber.x - 2, hy + 13);
  ctx.stroke();
  if (state.phase === 'bite') {
    ctx.fillStyle = '#ffdf6b';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', state.bobber.x, by - 52 + Math.sin(state.time * 14) * 4);
  }
}

function panel(ctx, x, y, w, h, alpha = 0.92) {
  ctx.fillStyle = `rgba(24,28,42,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.stroke();
}

function drawHud(ctx, state) {
  panel(ctx, 18, 16, 1244, 58, 0.88);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('Copperfin Cove', 38, 54);
  ctx.fillStyle = '#cfe0ee';
  ctx.font = '19px Georgia, serif';
  ctx.fillText(`${clockLabel(state.hour)} · ${dayPhaseName(state.hour)}`, 282, 54);
  ctx.fillText(`${SPOTS[state.spot].name} (A/D)`, 606, 54);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(`Caught ${state.caught.length}`, 838, 54);
  ctx.fillText(`${state.coins} coins`, 968, 54);
  ctx.fillStyle = '#9fd8b4';
  ctx.fillText(`day worth ${dayValue(state)}`, 1086, 38);
  ctx.fillStyle = '#8fa6ba';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`bait: ${BAITS[state.baitIndex].name}`, 1086, 62);

  // Message ribbon.
  if (state.time - state.messageAt < 7 || state.phase !== 'aim') {
    ctx.font = 'italic 21px Georgia, serif';
    const w = Math.min(1120, ctx.measureText(state.message).width + 44);
    panel(ctx, (W - w) / 2, 84, w, 42, 0.82);
    ctx.fillStyle = '#fff2d8';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, W / 2, 112);
  }
}

function meter(ctx, x, y, w, label, value, colour, dangerAt = 1) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(label, x, y - 8);
  ctx.fillStyle = 'rgba(16,20,32,0.85)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 20, 10); ctx.fill();
  const v = Math.max(0, Math.min(1, value));
  ctx.fillStyle = v >= dangerAt ? '#ff5147' : colour;
  if (v > 0.01) { ctx.beginPath(); ctx.roundRect(x + 2, y + 2, (w - 4) * v, 16, 8); ctx.fill(); }
  if (dangerAt < 1) {
    ctx.fillStyle = '#ff5147';
    ctx.fillRect(x + w * dangerAt, y - 4, 3, 28);
  }
}

function drawBottomBar(ctx, state) {
  panel(ctx, 18, 648, 1244, 56, 0.88);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe0ee';
  ctx.font = '17px Georgia, serif';
  if (state.phase === 'fight' && state.fight) {
    const f = state.fight;
    meter(ctx, 42, 678, 340, f.surge > 0 ? 'LINE TENSION — SURGE! EASE OFF' : 'LINE TENSION', f.tension, '#f2b04c', 0.82);
    meter(ctx, 424, 678, 270, `DISTANCE ${Math.max(0, f.distance).toFixed(0)} m`, 1 - f.distance / 70, '#7fc8a9');
    meter(ctx, 736, 678, 220, 'FISH STAMINA', f.stamina, '#9fb8e8');
    ctx.fillStyle = '#ffe9b8';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('HOLD to reel', 988, 690);
  } else if (state.phase === 'charging' || state.phase === 'aim') {
    meter(ctx, 42, 678, 420, 'CAST POWER', state.phase === 'charging' ? state.power : 0, '#f2b04c');
    ctx.fillStyle = '#cfe0ee';
    ctx.font = '17px Georgia, serif';
    ctx.fillText(`Hold & release to cast into the ${SPOTS[state.spot].name} — ${SPOTS[state.spot].note}.  Deeper casts meet deeper fish.`, 496, 690);
  } else if (state.phase === 'waiting' || state.phase === 'bite') {
    ctx.fillStyle = state.phase === 'bite' ? '#ffdf6b' : '#cfe0ee';
    ctx.font = state.phase === 'bite' ? 'bold 24px Georgia, serif' : '19px Georgia, serif';
    ctx.fillText(state.phase === 'bite'
      ? 'BITE! Press Space / click to strike!'
      : 'Waiting… a nibble is not a bite. Strike only when the bobber dives.', 42, 686);
  } else {
    ctx.fillText('L catch log · B dock shop · A/D change spot · 1–3 bait · R new day', 42, 686);
  }
}

function drawCaughtCard(ctx, state) {
  const c = state.lastCatch;
  if (!c) return;
  panel(ctx, 352, 128, 576, 330, 0.95);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`Caught!  #${state.caught.length} today`, 640, 176);
  drawFish(ctx, c.species, 640, 262, 300, 1, state.time, 1);
  ctx.fillStyle = '#fff2d8';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(c.species.name, 640, 356);
  ctx.fillStyle = '#cfe0ee';
  ctx.font = '22px Georgia, serif';
  ctx.fillText(`${c.cm} cm · worth ${c.worth} coins · day total ${dayValue(state)} coins`, 640, 392);
  ctx.fillStyle = '#9fd8b4';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('Space to cast again · L for the log · B to sell at the shop', 640, 428);
}

function drawLogPanel(ctx, state) {
  panel(ctx, 716, 92, 546, 540, 0.96);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('Catch Log', 748, 138);
  ctx.fillStyle = '#cfe0ee';
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`${state.caught.length} fish · ${state.casts} casts · ${state.lost} lost`, 748, 166);
  const rows = logRows(state);
  if (!rows.length) {
    ctx.fillStyle = '#8fa6ba';
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText('Nothing yet. The cove is patient; be patient back.', 748, 220);
  }
  rows.slice(0, 8).forEach((row, i) => {
    const y = 206 + i * 46;
    drawFish(ctx, row.species, 792, y - 6, 74, 1, state.time + i, 1);
    ctx.fillStyle = '#fff2d8';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(row.species.name, 848, y);
    ctx.fillStyle = '#cfe0ee';
    ctx.font = '17px Georgia, serif';
    ctx.fillText(`×${row.count}   best ${row.bestCm} cm`, 1036, y);
    ctx.fillStyle = '#9fd8b4';
    ctx.textAlign = 'right';
    ctx.fillText(`${row.worth}c`, 1232, y);
    ctx.textAlign = 'left';
  });
  const y = 206 + Math.min(8, rows.length) * 46 + 18;
  ctx.strokeStyle = 'rgba(255,205,140,0.4)';
  ctx.beginPath(); ctx.moveTo(748, y - 24); ctx.lineTo(1230, y - 24); ctx.stroke();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`What the day was worth: ${dayValue(state)} coins`, 748, y + 8);
  if (state.best) {
    ctx.fillStyle = '#cfe0ee';
    ctx.font = '18px Georgia, serif';
    ctx.fillText(`Best fish: ${state.best.species.name}, ${state.best.cm} cm (${state.best.worth} coins)`, 748, y + 38);
  }
  ctx.fillStyle = '#8fa6ba';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('L or Esc to close · B for the dock shop', 748, 606);
}

function drawShopPanel(ctx, state) {
  panel(ctx, 716, 92, 546, 540, 0.96);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('Dock Shop', 748, 138);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`${state.coins} coins`, 1110, 138);
  ctx.fillStyle = '#9fd8b4';
  ctx.font = '18px Georgia, serif';
  const owed = dayValue(state) - (state.soldValue || 0);
  ctx.fillText(owed > 0 ? `Sell today's catch: +${owed} coins  (Enter)` : 'Catch sold — the log is settled.', 748, 168);
  shopRows(state).forEach((row, i) => {
    const y = 196 + i * 62;
    ctx.fillStyle = row.active ? 'rgba(242,176,76,0.2)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(740, y - 30, 498, 54, 12); ctx.fill();
    ctx.fillStyle = '#fff2d8';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(`${i + 1}. ${row.name}`, 758, y);
    ctx.fillStyle = '#a9bfd2';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(row.note, 758, y + 20);
    ctx.textAlign = 'right';
    ctx.fillStyle = row.owned ? '#9fd8b4' : state.coins >= row.price ? '#ffe9b8' : '#e08a7a';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(row.label, 1222, y + 4);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#8fa6ba';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Number keys buy / equip · Enter sells the catch · B or Esc closes', 748, 606);
  return shopRows(state).map((row, i) => ({ row, x: 740, y: 196 + i * 62 - 30, w: 498, h: 54 }));
}

function drawDayEnd(ctx, state) {
  panel(ctx, 292, 118, 696, 452, 0.96);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('Dusk settles on Copperfin Cove', 640, 184);
  ctx.fillStyle = '#fff2d8';
  ctx.font = '24px Georgia, serif';
  ctx.fillText(`You caught ${state.caught.length} fish in ${state.casts} casts.`, 640, 240);
  ctx.fillText(`The day was worth ${dayValue(state)} coins.`, 640, 282);
  if (state.best) {
    drawFish(ctx, state.best.species, 640, 368, 280, 1, state.time, 1);
    ctx.fillStyle = '#cfe0ee';
    ctx.font = '21px Georgia, serif';
    ctx.fillText(`Best of the day: ${state.best.species.name}, ${state.best.cm} cm — ${state.best.worth} coins`, 640, 452);
  }
  ctx.fillStyle = '#9fd8b4';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Press R to fish a new day.', 640, 516);
}

export function draw(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate(Math.sin(state.time * 60) * state.shake * 6, Math.cos(state.time * 53) * state.shake * 4);
  }
  drawSky(ctx, state);
  drawWater(ctx, state);
  // Ambient swimmers, dimmer with depth.
  for (const s of state.swimmers) {
    drawFish(ctx, s.species, s.x, s.y, s.length, s.dir, state.time + s.phase, 0.55);
  }
  const tip = drawDockAndAngler(ctx, state);
  drawLineAndBobber(ctx, state, tip);
  if (state.phase === 'fight' && state.fish && state.fight) {
    const f = state.fight;
    const len = 90 + state.fish.cm * 1.5;
    drawFish(ctx, state.fish.species, f.x, f.y, len, -1, state.time * (f.surge > 0 ? 1.8 : 1), 1);
    if (f.surge > 0) {
      ctx.fillStyle = '#ffdf6b';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('SURGE!', f.x, f.y - 66);
      // Splash where the fish breaks toward the surface.
      ctx.strokeStyle = 'rgba(255,244,214,0.9)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        const dx = (i - 3) * 16;
        ctx.beginPath();
        ctx.moveTo(f.x + dx, SURFACE_Y + 4);
        ctx.quadraticCurveTo(f.x + dx * 1.3, SURFACE_Y - 26 - (i % 3) * 7, f.x + dx * 1.9, SURFACE_Y + 3);
        ctx.stroke();
      }
    }
    if (f.perfect && state.time % 1 < 0.7) {
      ctx.fillStyle = '#9fd8b4';
      ctx.font = 'italic 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('perfect strike', f.x, f.y + 58);
    }
  }
  ctx.restore();
  drawHud(ctx, state);
  drawBottomBar(ctx, state);
  if (state.phase === 'caught' && !state.panel) drawCaughtCard(ctx, state);
  if (state.phase === 'dayend') drawDayEnd(ctx, state);
  let shopHits = null;
  if (state.panel === 'log') drawLogPanel(ctx, state);
  if (state.panel === 'shop') shopHits = drawShopPanel(ctx, state);
  return shopHits;
}
