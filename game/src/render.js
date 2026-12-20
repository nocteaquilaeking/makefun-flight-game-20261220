// EMBER CANYON POST — canvas rendering: dawn canyon, the biplane, lit instruments,
// hangar board and debrief. One job: draw the state the sim hands it, at 1280x720.
import { CONTRACTS, AIRFRAMES, REFITS, DUST_FRONTS, PARTS, FEATS } from './data.js';
import { planFlight, refitOffers } from './sim.js';

const W = 1280, H = 720;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function panel(c, x, y, w, h, fill = 'rgba(24,14,24,0.82)') {
  c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 14; c.shadowOffsetY = 4;
  rr(c, x, y, w, h, 14); c.fillStyle = fill; c.fill(); c.restore();
  rr(c, x, y, w, h, 14); c.strokeStyle = 'rgba(255,196,110,0.55)'; c.lineWidth = 1.6; c.stroke();
}
function txt(c, s, x, y, size, color = '#ffe9bd', align = 'left', weight = 700, font = 'Arial') {
  c.fillStyle = color; c.font = `${weight} ${size}px ${font}, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
function poly(c, pts, fill) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = fill; c.fill(); }

// ---------- the canyon at dawn ----------
function sky(c, t) {
  const g = c.createLinearGradient(0, 0, 0, 430);
  g.addColorStop(0, '#241238'); g.addColorStop(0.42, '#6d2547'); g.addColorStop(0.72, '#c6532f'); g.addColorStop(1, '#ffb35c');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // fading stars up top
  c.fillStyle = 'rgba(255,240,210,0.8)';
  for (let i = 0; i < 70; i++) { const x = (i * 173) % W, y = (i * 67) % 150; c.globalAlpha = 0.25 + (i % 5) * 0.13; c.fillRect(x, y, 2, 2); }
  c.globalAlpha = 1;
  // sun + glow, low over the far mesas
  const sg = c.createRadialGradient(905, 318, 8, 905, 318, 300);
  sg.addColorStop(0, 'rgba(255,236,170,0.95)'); sg.addColorStop(0.18, 'rgba(255,180,92,0.55)'); sg.addColorStop(1, 'rgba(255,150,70,0)');
  c.fillStyle = sg; c.fillRect(560, 0, 720, 560);
  c.beginPath(); c.arc(905, 318, 42, 0, 7); c.fillStyle = '#ffe9a8'; c.fill();
  // dawn cloud bands
  for (let i = 0; i < 9; i++) {
    const y = 58 + i * 30, x = ((i * 331 + t * (2 + i)) % 1500) - 120, w = 190 + (i % 4) * 90;
    c.fillStyle = i % 2 ? 'rgba(255,150,110,0.30)' : 'rgba(90,40,80,0.35)';
    c.beginPath(); c.ellipse(x, y, w / 2, 9 + (i % 3) * 4, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(x + w * 0.28, y - 7, w / 3.4, 8, 0, 0, 7); c.fill();
  }
  // birds riding the first thermal
  c.strokeStyle = 'rgba(30,16,30,0.85)'; c.lineWidth = 2.4;
  for (let i = 0; i < 7; i++) {
    const x = 250 + i * 46 + Math.sin(t * 0.7 + i) * 8, y = 150 + (i % 3) * 22 + Math.cos(t + i) * 4, f = Math.sin(t * 6 + i * 1.7) * 5;
    c.beginPath(); c.moveTo(x - 11, y + f); c.quadraticCurveTo(x, y - 5, x + 1, y); c.quadraticCurveTo(x + 6, y - 5, x + 13, y + f); c.stroke();
  }
}

function mesaLayer(c, baseY, color, seed, hMax) {
  c.fillStyle = color; c.beginPath(); c.moveTo(-20, baseY);
  let x = -20;
  for (let i = 0; x < W + 40; i++) {
    const wTop = 90 + ((seed * (i + 3) * 37) % 150), h = 34 + ((seed * (i + 5) * 53) % hMax);
    c.lineTo(x + 26, baseY - h); c.lineTo(x + 26 + wTop, baseY - h); c.lineTo(x + 52 + wTop, baseY);
    x += 52 + wTop + 18;
  }
  c.lineTo(W + 20, baseY); c.closePath(); c.fill();
}

function ground(c, f, t) {
  const horizon = 332;
  const g = c.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, '#c97a3d'); g.addColorStop(0.45, '#a8542a'); g.addColorStop(1, '#6e3018');
  c.fillStyle = g; c.fillRect(0, horizon, W, H - horizon);
  // desert speckle + scrub, streaming past
  for (let i = 0; i < 130; i++) {
    const lane = (i * 97) % 100 / 100, speed = 26 + lane * 130;
    const y = horizon + ((i * 61 + t * speed) % (H - horizon));
    const spread = (y - horizon) / (H - horizon);
    const x = W / 2 + (((i * 389) % 1280) - 640) * (0.25 + spread * 1.15);
    c.fillStyle = i % 4 ? 'rgba(70,32,16,0.5)' : 'rgba(90,110,52,0.65)';
    c.beginPath(); c.ellipse(x, y, 2 + spread * 7, 1 + spread * 3, 0, 0, 7); c.fill();
  }
  // river ribbon winding to the horizon
  const sway = f ? -f.lat * 130 : 0;
  c.beginPath();
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const p = i / 24, y = horizon + Math.pow(p, 1.7) * (H - horizon + 40);
    const x = W / 2 + sway * p + Math.sin(p * 5.2 + 0.6) * 150 * p;
    pts.push([x, y, 7 + p * p * 120]);
  }
  c.moveTo(pts[0][0] - pts[0][2], pts[0][1]);
  pts.forEach(p => c.lineTo(p[0] - p[2], p[1]));
  [...pts].reverse().forEach(p => c.lineTo(p[0] + p[2], p[1]));
  c.closePath();
  const rg = c.createLinearGradient(0, horizon, 0, H);
  rg.addColorStop(0, '#7fd4c9'); rg.addColorStop(1, '#1d7a7d');
  c.fillStyle = rg; c.fill();
  c.strokeStyle = 'rgba(255,240,200,0.55)'; c.lineWidth = 2.4;
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0] - p[2] * 0.45, p[1]) : c.moveTo(p[0] - p[2] * 0.45, p[1])); c.stroke();
  // canyon walls, left in shadow, right catching the sun
  const wall = (side, cols) => {
    const s = side; // -1 left, +1 right
    const edge = s < 0 ? 0 : W, innerTop = W / 2 + s * 250, innerBot = W / 2 + s * 560;
    poly(c, [[edge, 250], [innerTop, horizon], [innerBot, H], [edge, H]], cols[0]);
    for (let i = 0; i < 6; i++) { // strata bands
      const p = i / 6, y0 = 300 + p * 380;
      c.strokeStyle = cols[1]; c.lineWidth = 5 + p * 9; c.globalAlpha = 0.5;
      c.beginPath(); c.moveTo(edge, y0);
      c.lineTo(W / 2 + s * (250 + p * 330), horizon + 26 + p * 350); c.stroke(); c.globalAlpha = 1;
    }
    // rim highlight
    c.strokeStyle = 'rgba(255,190,110,0.8)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(edge, 250); c.lineTo(innerTop, horizon); c.stroke();
  };
  wall(-1, ['#5e2a33', '#8a4636']);
  wall(1, ['#8a3d24', '#c96a35']);
}

function thermalColumn(c, x, baseY, t, label) {
  const g = c.createLinearGradient(x - 52, 0, x + 52, 0);
  g.addColorStop(0, 'rgba(150,240,230,0)'); g.addColorStop(0.5, 'rgba(170,245,235,0.30)'); g.addColorStop(1, 'rgba(150,240,230,0)');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(x - 30, baseY); c.quadraticCurveTo(x - 58, baseY - 210, x - 24, baseY - 330);
  c.lineTo(x + 24, baseY - 330); c.quadraticCurveTo(x + 58, baseY - 210, x + 30, baseY); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(210,255,248,0.85)'; c.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const p = ((t * 0.24 + i / 5) % 1), y = baseY - p * 320, w = 34 - p * 12;
    c.globalAlpha = 0.25 + p * 0.65;
    c.beginPath(); c.moveTo(x - w, y + 12); c.quadraticCurveTo(x, y - 14, x + w, y + 12); c.stroke();
  }
  c.globalAlpha = 1;
  if (label) { panel(c, x - 78, baseY - 372, 156, 30, 'rgba(10,50,52,0.78)'); txt(c, label, x, baseY - 356, 16, '#b8fff2', 'center', 800); }
}

function gateRing(c, x, y, r, t, label) {
  const pulse = 1 + Math.sin(t * 3.2) * 0.025;
  c.save(); c.translate(x, y); c.scale(pulse, pulse * 0.94);
  const glow = c.createRadialGradient(0, 0, r * 0.55, 0, 0, r * 1.35);
  glow.addColorStop(0, 'rgba(255,210,90,0)'); glow.addColorStop(0.78, 'rgba(255,200,80,0.34)'); glow.addColorStop(1, 'rgba(255,200,80,0)');
  c.fillStyle = glow; c.beginPath(); c.arc(0, 0, r * 1.35, 0, 7); c.fill();
  c.lineWidth = 15; c.strokeStyle = '#ffcf5e'; c.shadowColor = '#ffb52e'; c.shadowBlur = 26;
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke();
  c.shadowBlur = 0; c.lineWidth = 4; c.strokeStyle = '#fff3cf';
  c.beginPath(); c.arc(0, 0, r - 11, 0, 7); c.stroke();
  c.strokeStyle = '#8a4d16'; c.lineWidth = 5; // chevron studs
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * 0.25;
    c.beginPath(); c.moveTo(Math.cos(a) * (r + 9), Math.sin(a) * (r + 9)); c.lineTo(Math.cos(a) * (r + 20), Math.sin(a) * (r + 20)); c.stroke(); }
  c.restore();
  if (label) { panel(c, x - 86, y - r - 52, 172, 32, 'rgba(70,38,8,0.85)'); txt(c, label, x, y - r - 35, 17, '#ffe29a', 'center', 800); }
}

function mesaStrip(c, t) {
  // flat-topped mesa ahead right, strip on top, beacon + windsock
  poly(c, [[838, 452], [872, 368], [1132, 368], [1178, 452]], '#7c3a22');
  poly(c, [[872, 368], [1132, 368], [1148, 392], [858, 392]], '#a85a2e');
  for (let i = 0; i < 4; i++) { c.strokeStyle = 'rgba(60,26,14,0.55)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(852 + i * 6, 404 + i * 13); c.lineTo(1162 - i * 4, 404 + i * 13); c.stroke(); }
  poly(c, [[928, 392], [1086, 392], [1112, 368], [902, 368]], '#3d3230'); // strip surface
  c.fillStyle = '#ffe9bd';
  for (let i = 0; i < 4; i++) { const p = i / 4; c.fillRect(998 - 4 - p * 10, 388 - p * 18, 8 + p * 6, 3.4); }
  c.fillRect(918, 388, 34, 4); c.fillRect(1062, 388, 34, 4);
  for (let i = 0; i < 6; i++) { const p = i / 5, on = Math.sin(t * 5 - i) > 0;
    c.fillStyle = on ? '#ffd166' : '#8a6a30'; c.beginPath(); c.arc(912 + p * 190, 390 - p * 20, 4, 0, 7); c.fill();
    c.fillStyle = on ? '#ffd166' : '#8a6a30'; c.beginPath(); c.arc(1102 - p * 8, 390 - p * 20, 4, 0, 7); c.fill(); }
  c.strokeStyle = '#2c1c14'; c.lineWidth = 3; c.beginPath(); c.moveTo(884, 392); c.lineTo(884, 348); c.stroke();
  poly(c, [[884, 348], [920 + Math.sin(t * 4) * 4, 355], [884, 362]], '#ff7a3c');
  panel(c, 912, 316, 196, 30, 'rgba(40,22,16,0.82)'); txt(c, 'MESA STRIP AHEAD', 1010, 332, 16, '#ffd9a0', 'center', 800);
}

function dustWall(c, t, big) {
  const x0 = big ? 470 : 1010, w = big ? 810 : 270, top = big ? 96 : 210;
  const g = c.createLinearGradient(x0, 0, x0 + w, 0);
  g.addColorStop(0, 'rgba(216,164,102,0)'); g.addColorStop(0.35, `rgba(216,164,102,${big ? 0.88 : 0.6})`); g.addColorStop(1, 'rgba(176,116,64,0.95)');
  c.fillStyle = g; c.fillRect(x0, top, w, 560);
  for (let i = 0; i < (big ? 46 : 18); i++) {
    const x = x0 + ((i * 149 + t * (30 + i % 5 * 14)) % w), y = top + 24 + (i * 83) % 470, r = 26 + (i % 6) * 17;
    c.fillStyle = i % 2 ? 'rgba(232,186,120,0.35)' : 'rgba(150,94,52,0.35)';
    c.beginPath(); c.ellipse(x, y, r, r * 0.55, 0.4, 0, 7); c.fill();
  }
  c.strokeStyle = 'rgba(255,226,170,0.5)'; c.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const y = top + 50 + i * 66;
    c.beginPath(); c.moveTo(x0 + 40, y); c.quadraticCurveTo(x0 + w * 0.5, y - 34 + Math.sin(t * 2 + i) * 12, x0 + w - 30, y + 8); c.stroke(); }
}

// ---------- the biplane, chase view, built not drawn ----------
export function drawBiplane(c, x, y, scale, roll, color, trim, t, throttle = 0.7) {
  c.save(); c.translate(x, y); c.rotate(roll); c.scale(scale, scale);
  // exhaust puffs trailing from the cowl
  for (let i = 0; i < 6; i++) {
    const p = ((t * 1.6 + i / 6) % 1);
    c.fillStyle = `rgba(240,220,200,${0.34 * (1 - p)})`;
    c.beginPath(); c.ellipse(-46 - p * 70, -58 + p * 96, 9 + p * 26, 7 + p * 17, 0.5, 0, 7); c.fill();
  }
  const wing = (wy, span, chord, shade) => {
    const g = c.createLinearGradient(-span, wy, span, wy);
    g.addColorStop(0, shade); g.addColorStop(0.5, color); g.addColorStop(1, shade);
    c.beginPath();
    c.moveTo(-span, wy + 12); c.quadraticCurveTo(-span + 8, wy - chord * 0.62, -span * 0.72, wy - chord * 0.5);
    c.lineTo(span * 0.72, wy - chord * 0.5); c.quadraticCurveTo(span - 8, wy - chord * 0.62, span, wy + 12);
    c.quadraticCurveTo(span * 0.6, wy + chord * 0.52, 0, wy + chord * 0.46);
    c.quadraticCurveTo(-span * 0.6, wy + chord * 0.52, -span, wy + 12);
    c.closePath(); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(40,14,10,0.65)'; c.lineWidth = 2.4; c.stroke();
    // rib stitching + trim stripe + aileron hinge line
    c.strokeStyle = 'rgba(0,0,0,0.20)'; c.lineWidth = 1.6;
    for (let rx = -span + 26; rx < span - 10; rx += 30) { c.beginPath(); c.moveTo(rx, wy - chord * 0.44); c.lineTo(rx + 4, wy + chord * 0.4); c.stroke(); }
    c.fillStyle = trim; c.fillRect(-span + 14, wy + chord * 0.18, span * 2 - 28, 6);
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.moveTo(-span + 18, wy + chord * 0.34); c.lineTo(span - 18, wy + chord * 0.34); c.stroke();
    // roundels
    for (const sx of [-1, 1]) {
      c.beginPath(); c.arc(sx * span * 0.74, wy, chord * 0.3, 0, 7); c.fillStyle = '#f3e3c2'; c.fill();
      c.beginPath(); c.arc(sx * span * 0.74, wy, chord * 0.19, 0, 7); c.fillStyle = '#274b73'; c.fill();
      c.beginPath(); c.arc(sx * span * 0.74, wy, chord * 0.09, 0, 7); c.fillStyle = '#e8b23a'; c.fill();
    }
  };
  // lower wing first, then fuselage, then upper wing over it
  wing(34, 292, 54, '#7e241c');
  // tailplane + fin (behind, nearest the viewer)
  wing(118, 138, 40, '#7e241c');
  poly(c, [[-7, 66], [9, 58], [16, 128], [-4, 134]], color);
  poly(c, [[9, 58], [16, 128], [6, 130], [2, 72]], trim);
  // fuselage: tapered, nose away toward the horizon
  const fg = c.createLinearGradient(-52, 0, 52, 0);
  fg.addColorStop(0, '#6e1d16'); fg.addColorStop(0.42, color); fg.addColorStop(0.62, '#e0563f'); fg.addColorStop(1, '#6e1d16');
  c.beginPath();
  c.moveTo(-30, -96); c.quadraticCurveTo(0, -112, 30, -96);
  c.quadraticCurveTo(48, -30, 40, 34); c.quadraticCurveTo(30, 96, 10, 132);
  c.lineTo(-12, 132); c.quadraticCurveTo(-32, 92, -40, 30); c.quadraticCurveTo(-48, -32, -30, -96);
  c.closePath(); c.fillStyle = fg; c.fill(); c.strokeStyle = 'rgba(40,14,10,0.7)'; c.lineWidth = 2.4; c.stroke();
  // cowl + prop blur at the far end
  c.beginPath(); c.ellipse(0, -98, 34, 20, 0, 0, 7); c.fillStyle = '#3a2a26'; c.fill();
  c.save(); c.translate(0, -104); c.rotate(Math.sin(t * 40) * 0.12);
  c.beginPath(); c.ellipse(0, 0, 104, 17, 0, 0, 7); c.fillStyle = `rgba(60,40,30,${0.30 + throttle * 0.3})`; c.fill();
  c.beginPath(); c.ellipse(0, 0, 104, 17, 0, 0, 7); c.strokeStyle = 'rgba(255,220,170,0.5)'; c.lineWidth = 2; c.stroke();
  c.restore();
  c.beginPath(); c.arc(0, -104, 9, 0, 7); c.fillStyle = '#d9a441'; c.fill();
  // mail sacks strapped either side of the cockpit
  for (const sx of [-1, 1]) {
    c.save(); c.translate(sx * 56, 44); c.rotate(sx * 0.16);
    rr(c, -24, -30, 48, 62, 17); c.fillStyle = '#c9a86a'; c.fill(); c.strokeStyle = '#7a5c2e'; c.lineWidth = 2.4; c.stroke();
    c.strokeStyle = '#7a5c2e'; c.beginPath(); c.moveTo(-24, -8); c.lineTo(24, -8); c.moveTo(-24, 14); c.lineTo(24, 14); c.stroke();
    txt(c, 'MAIL', 0, 3, 15, '#5e4416', 'center', 900);
    c.restore();
  }
  // cockpit, pilot, lit windscreen
  c.beginPath(); c.ellipse(0, 6, 27, 40, 0, 0, 7); c.fillStyle = '#241418'; c.fill();
  c.beginPath(); c.ellipse(0, -16, 24, 17, 0, 0, 7); c.fillStyle = 'rgba(170,225,255,0.75)'; c.fill();
  c.beginPath(); c.arc(0, 16, 17, 0, 7); c.fillStyle = '#8a5a34'; c.fill();           // leather helmet
  c.beginPath(); c.arc(0, 12, 17, Math.PI, 0); c.fillStyle = '#a06a3c'; c.fill();
  c.fillStyle = '#f3e3c2'; c.fillRect(-17, 14, 34, 6);                                 // scarf band
  c.strokeStyle = '#f7ecd2'; c.lineWidth = 5; c.lineCap = 'round';                     // scarf streaming
  c.beginPath(); c.moveTo(10, 22); c.quadraticCurveTo(38, 44 + Math.sin(t * 7) * 7, 30, 82 + Math.sin(t * 5.3) * 9); c.stroke();
  c.lineCap = 'butt';
  // upper wing over everything, struts + rigging wires
  wing(-46, 348, 62, '#8c2a20');
  c.strokeStyle = '#4a2c1c'; c.lineWidth = 6;
  for (const sx of [-1, 1]) for (const d of [88, 178, 258]) {
    c.beginPath(); c.moveTo(sx * d, -34); c.lineTo(sx * (d - 16), 30); c.stroke();
  }
  c.strokeStyle = 'rgba(30,18,14,0.75)'; c.lineWidth = 1.7;
  for (const sx of [-1, 1]) for (const d of [88, 178, 258]) {
    c.beginPath(); c.moveTo(sx * d, -36); c.lineTo(sx * (d + 74), 28); c.stroke();
    c.beginPath(); c.moveTo(sx * (d + 74), -36); c.lineTo(sx * d, 28); c.stroke();
  }
  txt(c, 'E M B E R   P O S T', 0, -52, 21, trim, 'center', 900);
  // nav lights: red left, green right, white tail — all lit
  const light = (lx, ly, col) => { const g = c.createRadialGradient(lx, ly, 1, lx, ly, 26);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g;
    c.beginPath(); c.arc(lx, ly, 26, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(lx, ly, 4.4, 0, 7); c.fill(); };
  light(-348, -40, 'rgba(255,60,50,0.95)'); light(348, -40, 'rgba(60,255,140,0.95)'); light(0, 134, 'rgba(255,250,230,0.9)');
  c.restore();
}

// ---------- instruments ----------
function gauge(c, x, y, r, frac, label, value, color) {
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#1c1216'; c.fill();
  c.lineWidth = 3; c.strokeStyle = '#c9973f'; c.stroke();
  for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    c.strokeStyle = i % 5 ? '#8a7a5e' : '#ffe9bd'; c.lineWidth = i % 5 ? 1.6 : 2.6;
    c.beginPath(); c.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9)); c.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3)); c.stroke(); }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  c.strokeStyle = color; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13)); c.stroke(); c.lineCap = 'butt';
  c.beginPath(); c.arc(x, y, 5, 0, 7); c.fillStyle = '#d9a441'; c.fill();
  txt(c, label, x, y + r - 20, 12, '#ffd9a0', 'center', 800);
  txt(c, value, x, y + 17, 16, '#ffffff', 'center', 900);
}

function damagePanel(c, f, x, y, w, big) {
  const rowH = big ? 27 : 21, h = 40 + PARTS.length * rowH;
  panel(c, x, y, w, h);
  txt(c, 'AIRFRAME — 7 PARTS', x + 14, y + 20, 16, '#ffd166', 'left', 900);
  PARTS.forEach((p, i) => {
    const ry = y + 44 + i * rowH, d = f.damage[p.id];
    txt(c, p.name, x + 14, ry, big ? 16 : 14.5, '#ffe9bd', 'left', 700);
    const bx = x + w - 118, bw = 74;
    rr(c, bx, ry - 7, bw, 13, 6); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fill();
    rr(c, bx, ry - 7, Math.max(4, bw * (1 - d)), 13, 6);
    c.fillStyle = d < 0.25 ? '#7ed491' : d < 0.55 ? '#ffd166' : '#ff6b57'; c.fill();
    txt(c, `${Math.round((1 - d) * 100)}%`, bx + bw + 6, ry, 13.5, '#ffffff', 'left', 800);
  });
  return h;
}

function topBanner(c, season) {
  panel(c, 18, 14, 760, 62, 'rgba(24,12,20,0.86)');
  txt(c, 'EMBER CANYON POST', 38, 38, 31, '#ffd166', 'left', 900, 'Georgia');
  txt(c, '14 contracts · 4 airframes · 21 refits · 4 dust fronts · 7-part damage · 24 feats', 38, 63, 16.5, '#ffe9bd', 'left', 700);
  txt(c, `$${season.earnings}`, 758, 38, 24, '#7ed491', 'right', 900);
}

function hudNumbers(c, f) {
  const boxes = [['ALT ft', Math.round(f.alt + 3840).toLocaleString('en-US')],
    ['SPD kt', Math.round(f.spd)], ['HDG°', String(Math.round(((f.hdg % 360) + 360) % 360)).padStart(3, '0')]];
  boxes.forEach((b, i) => {
    const x = 800 + i * 156;
    panel(c, x, 14, 146, 82, 'rgba(16,12,22,0.88)');
    txt(c, b[0], x + 73, 34, 16, '#ffb35c', 'center', 900);
    txt(c, b[1], x + 73, 68, 40, '#ffffff', 'center', 900);
  });
}

// ---------- flight scene ----------
function drawFly(c, app) {
  const { season, flight: f, t, shot } = app;
  sky(c, t);
  mesaLayer(c, 338, '#7a3350', 3, 96);
  mesaLayer(c, 344, '#9c4a30', 7, 64);
  ground(c, f, t);
  const contract = f.plan.contract;
  if (contract.front >= 0 && (f.inDust || shot === 'dustfront')) dustWall(c, t, true);
  else if (contract.front >= 0 && f.layout.frontZone && f.dist < f.layout.frontZone.from && f.layout.frontZone.from - f.dist < 2.4) dustWall(c, t, false);
  else if (shot === 'cover') dustWall(c, t, false);
  // thermals: the signature columns, one near each wing when close
  const nearThermals = f.layout.thermals.filter(th => Math.abs(th.dist - f.dist) < 2.4).slice(0, 2);
  if (shot === 'cover') { thermalColumn(c, 418, 575, t, 'THERMAL +680'); thermalColumn(c, 1052, 560, t + 2, 'THERMAL'); }
  else nearThermals.forEach((th, i) => thermalColumn(c, 640 + (th.lat - f.lat) * 560, 575, t + i * 2,
    f.inThermal ? 'SURFING THE THERMAL' : 'THERMAL'));
  mesaStrip(c, t);
  // next gate ring ahead, sized by distance
  const gate = f.layout.gates.find(g => g.hit === null);
  if (shot === 'cover') gateRing(c, 668, 292, 126, t, `GATE ${f.ringsHit + 1} OF ${contract.gates} — THREAD IT`);
  else if (gate && gate.dist - f.dist < 2.6) {
    const d = Math.max(0.12, gate.dist - f.dist);
    gateRing(c, 640 + (gate.lat - f.lat) * 520, 330 - (gate.alt - f.alt) * 0.32, clamp(150 / (0.4 + d), 42, 150), t,
      `GATE ${f.ringsHit + f.ringsMissed + 1} OF ${contract.gates}`);
  }
  // mail drop marker on the ground
  if (!f.dropped && Math.abs(f.layout.drop.dist - f.dist) < 2.2) {
    const mx = 640 + (f.layout.drop.lat - f.lat) * 520, my = 512;
    c.strokeStyle = '#ffe29a'; c.lineWidth = 5; c.beginPath(); c.ellipse(mx, my, 74, 22, 0, 0, 7); c.stroke();
    c.beginPath(); c.ellipse(mx, my, 34, 11, 0, 0, 7); c.stroke();
    panel(c, mx - 92, my - 58, 184, 30, 'rgba(70,38,8,0.85)');
    txt(c, 'MAIL DROP — SPACE', mx, my - 42, 16, '#ffe29a', 'center', 800);
  }
  // the aeroplane, large and banking, low in frame
  const bob = Math.sin(t * 2.1) * 5, px = 600 + f.lat * 90, py = 486 + bob - clamp(f.pitch, -1, 1) * 16;
  c.fillStyle = 'rgba(40,16,10,0.35)';
  c.beginPath(); c.ellipse(px + 26, 648, 240, 26, 0, 0, 7); c.fill(); // ground shadow
  drawBiplane(c, px, py, 0.94, f.roll * 0.62, f.plan.stats.color, f.plan.stats.trim, t, f.throttle);

  topBanner(c, season);
  hudNumbers(c, f);

  // left objective panel
  panel(c, 18, 92, 330, 172);
  txt(c, `CONTRACT ${f.contractIdx + 1}/14`, 36, 116, 15, '#ffb35c', 'left', 900);
  txt(c, contract.name, 36, 142, 20, '#ffffff', 'left', 900);
  const remain = Math.max(0, contract.route - f.dist);
  txt(c, `Rings ${f.ringsHit}/${contract.gates}   Mail ${f.dropped ? f.dropScore + '/100' : 'aboard'}`, 36, 172, 17, '#ffe9bd');
  txt(c, `Strip ${remain.toFixed(1)} nm   Wind ${contract.wind} kt shear`, 36, 198, 17, '#ffe9bd');
  txt(c, f.inThermal ? 'THERMAL LIFT — banked as speed' : f.inDust ? `${DUST_FRONTS[contract.front].name.toUpperCase()} — X TO DIVERT` : 'Surf thermals, thread rings', 36, 224, 16.5,
    f.inThermal ? '#8ff5e4' : f.inDust ? '#ffb59a' : '#cdbfa8', 'left', 800);
  rr(c, 36, 240, 294, 10, 5); c.fillStyle = 'rgba(255,255,255,0.16)'; c.fill();
  rr(c, 36, 240, 294 * clamp(f.dist / contract.route, 0, 1), 10, 5); c.fillStyle = '#ffd166'; c.fill();

  // gauges bottom-left, damage bottom-right
  panel(c, 18, 512, 356, 192);
  gauge(c, 92, 588, 56, f.fuel / f.plan.stats.tank, 'FUEL gal', f.fuel.toFixed(0), f.fuel < 8 ? '#ff6b57' : '#ffd166');
  gauge(c, 208, 588, 56, f.throttle, 'THROTTLE', Math.round(f.throttle * 100) + '%', '#7ed491');
  gauge(c, 318, 588, 50, clamp((f.vspeed + 1500) / 3000, 0, 1), 'VSI', (f.vspeed >= 0 ? '+' : '') + Math.round(f.vspeed), '#8fd0ff');
  txt(c, f.assist ? 'ASSIST ON (T)' : 'ASSIST OFF (T)', 92, 678, 15, f.assist ? '#8ff5e4' : '#cdbfa8', 'center', 800);
  txt(c, 'SHIFT/CTRL throttle', 252, 678, 14.5, '#cdbfa8', 'center', 700);
  damagePanel(c, f, 946, shot === 'dustfront' ? 430 : 496, 316, shot === 'dustfront');

  // message ticker + controls
  if (f.msgT > 0 || shot) {
    panel(c, 392, 640, 500, 40, 'rgba(24,12,20,0.88)');
    txt(c, f.msg, 642, 661, f.msg.length > 58 ? 15 : 17.5, '#ffffff', 'center', 800);
  }
  txt(c, 'Arrows/WASD fly · mouse steers · SPACE drop mail · X divert · P pause · R restart', 642, 700, 15.5, 'rgba(255,233,189,0.92)', 'center', 700);

  if (f.stall) {
    panel(c, 500, 112, 280, 52, 'rgba(120,16,10,0.92)');
    txt(c, '⚠ STALL — NOSE DOWN', 640, 139, 24, '#ffffff', 'center', 900);
  } else if (shot === 'dustfront' || (f.inDust && !f.diverted)) {
    panel(c, 310, 108, 660, 58, 'rgba(96,52,14,0.94)');
    txt(c, `${DUST_FRONTS[contract.front].name.toUpperCase()} — PUSH, OR DIVERT (X) VIA OPEN FLANK`, 640, 138, 19, '#ffe9bd', 'center', 900);
    // divert arrow toward the open flank
    c.strokeStyle = '#8ff5e4'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(430, 250); c.quadraticCurveTo(330, 225, 258, 262); c.stroke();
    poly(c, [[238, 250], [282, 252], [262, 288]], '#8ff5e4'); c.lineCap = 'butt';
    panel(c, 118, 292, 252, 34, 'rgba(10,50,52,0.88)');
    txt(c, 'OPEN FLANK — DIVERT HERE', 244, 310, 16.5, '#b8fff2', 'center', 900);
  }
  if (f.paused) { panel(c, 490, 300, 300, 84); txt(c, 'PAUSED', 640, 332, 34, '#ffd166', 'center', 900); txt(c, 'P to resume', 640, 364, 17, '#ffe9bd', 'center'); }
}

// ---------- hangar: airframes, contract board, fuel planner ----------
function miniPlane(c, x, y, color, trim) {
  c.save(); c.translate(x, y);
  poly(c, [[-46, -14], [46, -14], [38, -4], [-38, -4]], color);       // upper wing
  poly(c, [[-38, 12], [38, 12], [32, 20], [-32, 20]], color);         // lower wing
  c.strokeStyle = '#4a2c1c'; c.lineWidth = 3;
  for (const sx of [-30, 30]) { c.beginPath(); c.moveTo(sx, -6); c.lineTo(sx * 0.82, 14); c.stroke(); }
  c.beginPath(); c.ellipse(0, 2, 13, 22, 0, 0, 7); c.fillStyle = trim; c.fill();
  c.beginPath(); c.arc(0, 6, 7, 0, 7); c.fillStyle = '#8a5a34'; c.fill();
  c.restore();
}

function drawHangar(c, app) {
  const { season, t } = app;
  sky(c, t); mesaLayer(c, 338, '#7a3350', 3, 96); ground(c, null, t);
  c.fillStyle = 'rgba(18,8,20,0.55)'; c.fillRect(0, 0, W, H);
  txt(c, 'EMBER CANYON POST', 640, 52, 46, '#ffd166', 'center', 900, 'Georgia');
  txt(c, 'Dawn mail over the canyon — 14 contracts · 4 airframes · 21 refits · 4 dust fronts · thermal surfing · 7-part damage · 24 feats',
    640, 90, 17.5, '#ffe9bd', 'center', 700);

  // airframes
  panel(c, 22, 112, 336, 470);
  txt(c, 'AIRFRAME (keys 1–4 / click)', 40, 138, 16, '#ffb35c', 'left', 900);
  AIRFRAMES.forEach((a, i) => {
    const y = 156 + i * 104, sel = season.airframeIdx === i;
    rr(c, 36, y, 308, 94, 12); c.fillStyle = sel ? 'rgba(255,190,90,0.24)' : 'rgba(255,255,255,0.06)'; c.fill();
    if (sel) { c.strokeStyle = '#ffd166'; c.lineWidth = 2.4; c.stroke(); }
    miniPlane(c, 92, y + 42, a.color, a.trim);
    txt(c, `${i + 1}. ${a.name}`, 152, y + 22, 19, '#ffffff', 'left', 900);
    txt(c, `${a.cruise} kt · tank ${a.tank} gal · ${a.maxPayload} kg`, 152, y + 46, 15, '#ffe9bd');
    txt(c, a.blurb, 152, y + 68, 13.5, '#cdbfa8');
    app.zones.push({ x: 36, y, w: 308, h: 94, action: 'airframe', data: i });
  });

  // contract board
  panel(c, 374, 112, 500, 470);
  txt(c, 'CONTRACT BOARD — click / ↑↓ to choose', 392, 138, 16, '#ffb35c', 'left', 900);
  CONTRACTS.forEach((ct, i) => {
    const y = 158 + i * 29.4, sel = season.contractIdx === i, grade = season.done[i];
    if (sel) { rr(c, 386, y - 13, 476, 27, 8); c.fillStyle = 'rgba(255,190,90,0.26)'; c.fill(); }
    txt(c, `${String(i + 1).padStart(2, '0')} ${ct.name}`, 396, y + 1, 15, sel ? '#ffffff' : '#e8dcc4', 'left', sel ? 900 : 600);
    txt(c, `${ct.route}nm ${ct.payload}kg $${ct.pay}${ct.front >= 0 ? ' 🌪' : ''}`, 806, y + 1, 14, '#cdbfa8', 'right', 700);
    if (grade) txt(c, grade, 850, y + 1, 17, grade === 'S' ? '#ffd166' : '#7ed491', 'center', 900);
    app.zones.push({ x: 386, y: y - 13, w: 476, h: 27, action: 'contract', data: i });
  });

  // fuel + payload planner
  const plan = planFlight(season), ct = plan.contract;
  panel(c, 890, 112, 368, 470);
  txt(c, 'FUEL + PAYLOAD PLANNER', 908, 138, 16, '#ffb35c', 'left', 900);
  txt(c, ct.name, 908, 166, 19, '#ffffff', 'left', 900);
  txt(c, ct.note, 908, 190, 14, '#cdbfa8');
  const rows = [
    ['Route', `${ct.route} nm · ${ct.gates} rings · ${ct.thermals} thermals`],
    ['Payload', `${plan.payload} kg of ${plan.stats.maxPayload} kg max`],
    ['Wind shear', `${ct.wind} kt cross`],
    ['Dust front', ct.front >= 0 ? `${DUST_FRONTS[ct.front].name} (divert +${DUST_FRONTS[ct.front].divertNm} nm)` : 'none — clean dawn'],
    ['Fuel needed', `${plan.needPush.toFixed(1)} gal push · ${plan.needDivert.toFixed(1)} gal divert`],
    ['Range on load', `${plan.rangeNm.toFixed(1)} nm · ETA ${plan.etaMin} min`],
    ['Gross weight', `${Math.round(plan.grossKg)} kg`],
  ];
  rows.forEach((r, i) => { const y = 222 + i * 30;
    txt(c, r[0], 908, y, 15.5, '#ffb35c', 'left', 800); txt(c, r[1], 1240, y, 15.5, '#ffffff', 'right', 700); });
  txt(c, `FUEL LOAD ${plan.fuel.toFixed(0)} / ${plan.stats.tank} gal  (− / +)`, 908, 446, 16, '#ffd166', 'left', 900);
  rr(c, 908, 462, 332, 18, 9); c.fillStyle = 'rgba(255,255,255,0.15)'; c.fill();
  rr(c, 908, 462, 332 * clamp(plan.fuel / plan.stats.tank, 0, 1), 18, 9); c.fillStyle = '#ffb35c'; c.fill();
  const needX = 908 + 332 * clamp(plan.needPush / plan.stats.tank, 0, 1);
  c.fillStyle = '#ffffff'; c.fillRect(needX - 2, 456, 4, 30);
  txt(c, '▲ needed', needX, 496, 13, '#ffffff', 'center', 700);
  app.zones.push({ x: 908, y: 440, w: 150, h: 56, action: 'fuel', data: -4 });
  app.zones.push({ x: 1090, y: 440, w: 150, h: 56, action: 'fuel', data: 4 });
  panel(c, 908, 512, 332, 44, plan.ok ? 'rgba(24,74,40,0.92)' : 'rgba(110,26,16,0.92)');
  txt(c, plan.verdict, 1074, 535, plan.verdict.length > 36 ? 15 : 16.5, '#ffffff', 'center', 900);

  // launch + season strip
  rr(c, 374, 596, 500, 58, 14); c.fillStyle = plan.ok ? '#c6532f' : '#5e4a3a'; c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 2.4; c.stroke();
  txt(c, plan.ok ? `LAUNCH — ${ct.name.toUpperCase()}  (Enter)` : 'FIX THE LOAD BEFORE LAUNCH', 624, 626, 21, '#ffffff', 'center', 900);
  app.zones.push({ x: 374, y: 596, w: 500, h: 58, action: 'launch' });
  txt(c, `Season: $${season.earnings} earned · ${season.feats.size}/24 feats · refits: ${season.refits.length ? season.refits.map(i => REFITS[i].name).join(', ') : 'none yet'}`,
    640, 682, 16, '#ffe9bd', 'center', 700);
  txt(c, 'Fly: arrows/WASD or mouse · SHIFT/CTRL throttle · SPACE drop mail · X divert · T assist · P pause', 640, 704, 15, '#cdbfa8', 'center', 600);
}

// ---------- debrief: grade, season log, feats, refit choice ----------
function drawDebrief(c, app) {
  const { season, flight: f, t } = app;
  sky(c, t); mesaLayer(c, 338, '#7a3350', 3, 96); ground(c, f, t); mesaStrip(c, t);
  drawBiplane(c, 640, 520, 0.72, 0, f.plan.stats.color, f.plan.stats.trim, t, 0);
  c.fillStyle = 'rgba(18,8,20,0.62)'; c.fillRect(0, 0, W, H);
  txt(c, f.phase === 'landed' ? 'SORTIE DEBRIEF — MESA STRIP' : 'SORTIE DEBRIEF — SALVAGE REPORT', 640, 46, 34, '#ffd166', 'center', 900, 'Georgia');
  txt(c, f.plan.contract.name, 640, 82, 19, '#ffe9bd', 'center', 700);

  // grade stamp + touchdown stats
  panel(c, 24, 104, 330, 470);
  c.beginPath(); c.arc(118, 208, 74, 0, 7);
  c.fillStyle = f.grade === 'S' ? '#e8b23a' : f.grade === 'F' ? '#8a3324' : '#c97a3d'; c.fill();
  c.lineWidth = 5; c.strokeStyle = '#ffe9bd'; c.stroke();
  txt(c, f.grade, 118, 212, 92, '#2c1608', 'center', 900, 'Georgia');
  txt(c, 'LANDING GRADE', 118, 302, 15, '#ffb35c', 'center', 900);
  const td = f.touchdown || {};
  const rows = [
    ['Touchdown speed', `${td.spd ?? '—'} kt`], ['Sink at touchdown', `${td.vspeed ?? '—'} ft/min`],
    ['Centreline offset', `${td.lat ?? '—'}`], ['Rings threaded', `${f.ringsHit}/${f.layout.gates.length}`],
    ['Mail drop', f.dropScore === null ? 'never dropped' : `${f.dropScore}/100`],
    ['Thermal surfing', `${f.thermalTime.toFixed(0)} s`],
    ['Fuel remaining', `${f.fuel.toFixed(1)} gal`],
    ['Dust decision', f.diverted ? 'diverted — wise' : f.pushedDust ? 'pushed through' : 'no front met'],
    ['Sortie pay', `$${f.payEarned}`], ['Season tin', `$${season.earnings}`],
  ];
  rows.forEach((r, i) => { const y = 338 + i * 23.5;
    txt(c, r[0], 42, y, 15, '#cdbfa8'); txt(c, r[1], 336, y, 15.5, '#ffffff', 'right', 800); });
  if (td.why) txt(c, td.why, 189, 128, 15, '#ffb59a', 'center', 700);

  // season log + feats
  panel(c, 370, 104, 470, 470);
  txt(c, 'SEASON LOG', 390, 130, 17, '#ffb35c', 'left', 900);
  season.log.slice(0, 8).forEach((e, i) => { const y = 158 + i * 27;
    txt(c, e.contract, 390, y, 15.5, '#ffe9bd');
    txt(c, `${e.grade} · rings ${e.rings} · mail ${e.drop ?? '—'} · $${e.pay}`, 820, y, 15, '#ffffff', 'right', 700); });
  if (!season.log.length) txt(c, 'No sorties logged yet.', 390, 160, 16, '#cdbfa8');
  const worst = PARTS.map(p => [p.name, f.damage[p.id]]).sort((a, b) => b[1] - a[1])[0];
  txt(c, `Worst wear: ${worst[0]} at ${Math.round((1 - worst[1]) * 100)}% — refit night patches it.`, 390, 362, 15, '#ffb59a');
  txt(c, `FEATS ${season.feats.size}/24`, 390, 392, 17, '#ffb35c', 'left', 900);
  const featList = FEATS.filter(n => season.feats.has(n));
  featList.slice(0, 12).forEach((n, i) => {
    const x = 390 + (i % 2) * 232, y = 416 + Math.floor(i / 2) * 23;
    txt(c, `★ ${n}`, x, y, 13.5, f.newFeats.includes(n) ? '#ffd166' : '#cdbfa8', 'left', f.newFeats.includes(n) ? 900 : 600);
  });
  if (f.newFeats.length) txt(c, `New: ${f.newFeats.join(' · ')}`, 605, 554, 14.5, '#8ff5e4', 'center', 800);

  // refit choice
  panel(c, 856, 104, 400, 470);
  const doneAll = Object.keys(season.done).length >= CONTRACTS.length;
  txt(c, doneAll ? 'SEASON COMPLETE 🏆' : 'CHOOSE A REFIT (keys 1–3 / click)', 876, 130, 17, '#ffb35c', 'left', 900);
  txt(c, doneAll ? `All 14 contracts flown. $${season.earnings} in the tin.` : 'One refit fitted overnight; worst part patched.', 876, 156, 14.5, '#cdbfa8');
  refitOffers(season).forEach((ri, i) => {
    const y = 178 + i * 112;
    rr(c, 874, y, 364, 98, 12); c.fillStyle = 'rgba(255,190,90,0.14)'; c.fill();
    c.strokeStyle = 'rgba(255,209,102,0.7)'; c.lineWidth = 2; c.stroke();
    txt(c, `${i + 1}. ${REFITS[ri].name}`, 892, y + 30, 20, '#ffffff', 'left', 900);
    txt(c, REFITS[ri].desc, 892, y + 60, 16.5, '#8ff5e4');
    txt(c, `of 21 refits in the catalogue`, 892, y + 82, 13, '#cdbfa8');
    app.zones.push({ x: 874, y, w: 364, h: 98, action: 'refit', data: ri });
  });
  txt(c, doneAll ? 'Enter — back to the hangar board' : 'Pick a refit to advance to the next contract', 1056, 542, 15.5, '#ffe9bd', 'center', 700);
  txt(c, 'Enter — hangar (no refit) · R — refly this contract', 640, 690, 16, '#ffe9bd', 'center', 700);
}

export function drawGame(c, app) {
  app.zones = [];
  c.save();
  if (app.screen === 'hangar') drawHangar(c, app);
  else if (app.screen === 'debrief') drawDebrief(c, app);
  else drawFly(c, app);
  c.restore();
}
export const VIEW = { W, H };
