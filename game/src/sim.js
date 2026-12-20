// EMBER CANYON POST — flight simulation. Pure logic, no DOM: the browser game and
// the Node logic test fly the exact same code. Units: nm, ft AGL, kt, gal, kg.
import { CONTRACTS, AIRFRAMES, REFITS, DUST_FRONTS, PARTS, FEATS } from './data.js';

const DIST_RATE = 6; // canyon miles compressed: a sortie plays in about a minute
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
// Deterministic per-contract layout so rings/thermals sit in the same place every try.
function rng(seed) { let s = seed * 2654435761 >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function createSeason() {
  return {
    contractIdx: 0, airframeIdx: 1, fuelLoad: 40, refits: [], done: {}, log: [],
    feats: new Set(), earnings: 0, damage: Object.fromEntries(PARTS.map(p => [p.id, 0])),
  };
}

export function effectiveStats(season) {
  const base = { ...AIRFRAMES[season.airframeIdx] };
  const st = { cruise: base.cruise, climb: base.climb, tank: base.tank, maxPayload: base.maxPayload,
    stall: base.stall, tough: base.tough, burn: 1, roll: 1, pitch: 1, thermal: 1, dust: 1,
    gear: 0, drop: 1, drift: 1, pay: 1, mend: 0, light: 0, beacon: 0, cool: 0, engineCap: 1 };
  for (const i of season.refits) {
    const m = REFITS[i].mods;
    if (m.cruise) st.cruise += m.cruise;
    if (m.tank) st.tank += m.tank;
    if (m.stall) st.stall += m.stall;
    if (m.payload) st.maxPayload += m.payload;
    if (m.climb) st.climb += m.climb;
    if (m.burn) st.burn *= m.burn;
    if (m.roll) st.roll *= m.roll;
    if (m.pitch) st.pitch *= m.pitch;
    if (m.thermal) st.thermal *= m.thermal;
    if (m.dust) st.dust *= m.dust;
    if (m.gear) st.gear += m.gear;
    if (m.drop) st.drop *= m.drop;
    if (m.drift) st.drift *= m.drift;
    if (m.pay) st.pay *= m.pay;
    if (m.mend) st.mend += m.mend;
    if (m.light) st.light += m.light;
    if (m.beacon) st.beacon = 1;
    if (m.cool) st.cool = 1;
    if (m.engineCap) st.engineCap = Math.min(st.engineCap, m.engineCap);
    if (m.tough) st.tough = clamp(st.tough + m.tough, 0, 0.95);
  }
  st.color = base.color; st.trim = base.trim; st.name = base.name; st.blurb = base.blurb;
  return st;
}

// Fuel + payload planner: the verdict the hangar shows before launch.
export function planFlight(season, contractIdx = season.contractIdx) {
  const c = CONTRACTS[contractIdx], st = effectiveStats(season);
  const payload = Math.max(0, c.payload - st.light);
  const burnPerNm = 1.55 * st.burn * (1 + payload / 420) * (st.cruise / 90);
  const divertNm = c.front >= 0 ? DUST_FRONTS[c.front].divertNm : 0;
  const needPush = c.route * burnPerNm + 4;              // + reserve
  const needDivert = (c.route + divertNm) * burnPerNm + 4;
  const fuel = clamp(season.fuelLoad, 6, st.tank);
  const overweight = payload > st.maxPayload;
  const verdict = overweight ? 'OVERWEIGHT — bigger airframe needed'
    : fuel >= needDivert ? 'GO — divert flank + reserve covered'
    : fuel >= needPush ? 'TIGHT — push dust or surf thermals'
    : 'NO-GO — load more fuel first';
  return { contract: c, stats: st, payload, burnPerNm, needPush, needDivert, fuel,
    rangeNm: fuel / burnPerNm, etaMin: Math.round(c.route / st.cruise * 60),
    grossKg: 640 + payload + fuel * 2.7, overweight, verdict,
    ok: !overweight && fuel >= needPush };
}

export function layoutFor(contractIdx) {
  const c = CONTRACTS[contractIdx], r = rng(contractIdx + 7);
  const gates = Array.from({ length: c.gates }, (_, i) => ({
    dist: c.route * (0.16 + 0.62 * (c.gates === 1 ? 0.5 : i / (c.gates - 1))),
    lat: (r() * 2 - 1) * 0.55, alt: 380 + r() * 400, hit: null,
  }));
  const thermals = Array.from({ length: c.thermals }, (_, i) => ({
    dist: Math.min(c.route * 0.7, c.route * (0.12 + 0.55 * (c.thermals === 1 ? 0.5 : i / (c.thermals - 1))) + r() * 0.8),
    lat: (r() * 2 - 1) * 0.6, strength: 480 + r() * 520,
  }));
  return { gates, thermals,
    drop: { dist: c.route * 0.68, lat: (r() * 2 - 1) * 0.35 },
    frontZone: c.front >= 0 ? { from: c.route * 0.42, to: c.route * 0.58 } : null };
}

export function startContract(season) {
  const plan = planFlight(season), c = plan.contract;
  return {
    season, contractIdx: season.contractIdx, plan, layout: layoutFor(season.contractIdx),
    t: 0, dist: 0, lat: 0, alt: 600, spd: plan.stats.cruise * 0.82, hdg: 84, roll: 0, pitch: 0,
    throttle: 0.72, vspeed: 0, fuel: plan.fuel, phase: 'fly', // fly | landed | crashed
    ringsHit: 0, ringsMissed: 0, thermalTime: 0, inThermal: false, stall: false, stallRecovered: false,
    dropped: false, dropScore: null, diverted: false, pushedDust: false, inDust: false,
    shear: 0, events: [], touchdown: null, grade: null, payEarned: 0, newFeats: [],
    damage: { ...season.damage }, assist: false, paused: false, msg: 'Thread the glowing rings. Surf the thermal columns.',
    msgT: 6,
  };
}

function hurt(f, part, amount) {
  const st = f.plan.stats;
  let a = amount * (1 - st.tough * 0.55);
  if (part === 'engine') f.damage.engine = Math.min(st.engineCap, f.damage.engine + a);
  else f.damage[part] = clamp(f.damage[part] + a, 0, 1);
}
function say(f, msg) { f.msg = msg; f.msgT = 5; f.events.push(msg); }

export function dropMail(f) {
  if (f.dropped || f.phase !== 'fly') return null;
  f.dropped = true;
  const d = f.layout.drop;
  const errNm = Math.hypot(f.dist - d.dist, (f.lat - d.lat) * 0.55) / f.plan.stats.drop;
  const rack = 1 - f.damage.rack * 0.6;
  f.dropScore = clamp(Math.round(100 * Math.exp(-errNm * 2.6) * rack), 0, 100);
  say(f, f.dropScore >= 85 ? `Bullseye! Mail sacks on the marker (${f.dropScore}).`
    : f.dropScore >= 45 ? `Mail delivered, sacks scattered (${f.dropScore}).`
    : `Mail lost in the rocks (${f.dropScore}). The rack crew will hear of this.`);
  return f.dropScore;
}

export function divert(f) {
  const c = f.plan.contract;
  if (c.front < 0 || f.diverted || f.phase !== 'fly') return false;
  f.diverted = true;
  f.dist = Math.max(0, f.dist - DUST_FRONTS[c.front].divertNm * 0.35); // swinging wide costs miles
  f.fuel = Math.max(0, f.fuel - DUST_FRONTS[c.front].divertNm * f.plan.burnPerNm * 0.65);
  say(f, `Diverting around the open flank of ${DUST_FRONTS[c.front].name}. Extra miles, clean air.`);
  return true;
}

// input: {roll:-1..1, pitch:-1..1 (up positive), throttle:-1..1 delta, drop, divert}
export function stepFlight(f, input, dt) {
  if (f.phase !== 'fly' || f.paused) return f;
  const st = f.plan.stats, c = f.plan.contract;
  f.t += dt; f.msgT = Math.max(0, f.msgT - dt);

  // Throttle + engine health. Fuel starvation kills power, not the glide.
  f.throttle = clamp(f.throttle + (input.throttle || 0) * dt * 0.55, 0, 1);
  const power = f.fuel > 0 ? (1 - f.damage.prop * 0.45) * (1 - f.damage.engine * 0.55) : 0;
  const targetSpd = lerp(st.stall * 0.8, st.cruise * 1.22, f.throttle) * (0.55 + 0.45 * power);
  f.spd += clamp(targetSpd - f.spd, -22 * dt, 14 * dt);
  f.fuel = Math.max(0, f.fuel - dt * DIST_RATE * (0.45 + 0.75 * f.throttle) * f.plan.burnPerNm * f.spd / 3600 * (1 + f.damage.engine * 0.5));
  if (f.throttle > 0.92 && !st.cool) hurt(f, 'engine', dt * 0.004);

  // Roll / pitch, dulled by wing + tail damage. Mouse and keys both land here.
  const rollAuthority = st.roll * (1 - f.damage.upper * 0.5) * clamp(f.spd / st.cruise, 0.35, 1.15);
  f.roll = lerp(f.roll, clamp(input.roll || 0, -1, 1) * 0.85, clamp(dt * 3.2 * rollAuthority, 0, 1));
  const pitchAuthority = st.pitch * (1 - f.damage.tail * 0.45);
  f.pitch = lerp(f.pitch, clamp(input.pitch || 0, -1, 1), clamp(dt * 2.6 * pitchAuthority, 0, 1));

  // Stall: below stall speed the nose drops and she sinks, whatever you ask.
  const wasStall = f.stall;
  f.stall = f.spd < st.stall;
  if (f.stall && !wasStall) say(f, 'STALL — nose down, throttle up, let her breathe.');
  if (!f.stall && wasStall) { f.stallRecovered = true; say(f, 'Stall recovered. Wings flying again.'); }

  // Vertical: pitch trades speed for height; thermals give height for free.
  const liftHealth = 1 - f.damage.lower * 0.4;
  let climb = (f.pitch >= 0 ? f.pitch * st.climb : f.pitch * 3600) * liftHealth * clamp((f.spd - st.stall * 0.7) / 40, 0, 1.2);
  f.spd -= f.pitch * dt * 9;                       // climbing costs speed
  if (f.stall) climb = -720;
  f.inThermal = false;
  for (const th of f.layout.thermals) {
    if (f.dist < c.route - 1.4 && Math.abs(f.dist - th.dist) < 0.55 && Math.abs(f.lat - th.lat) < 0.42) {
      f.inThermal = true;
      climb += th.strength * st.thermal;
      f.spd = Math.min(st.cruise * 1.25, f.spd + dt * 3.2); // surf: height banked as speed
      f.thermalTime += dt;
    }
  }
  f.vspeed = lerp(f.vspeed, climb, clamp(dt * 2.2, 0, 1));
  f.alt += f.vspeed * dt / 60;
  f.alt = Math.min(f.alt, 4200);

  // Crosswind + shear push her sideways; bank turns her back.
  f.shear = c.wind * (0.6 + 0.4 * Math.sin(f.t * 0.7 + f.dist));
  f.lat += (f.roll * 0.34 * clamp(f.spd / st.cruise, 0.4, 1.2) + f.shear * 0.0035 * st.drift) * dt;
  f.hdg = 84 + f.roll * 38 + f.shear * 0.4;
  if (Math.abs(f.lat) > 1) { // canyon wall scrape
    f.lat = clamp(f.lat, -1, 1);
    hurt(f, f.lat > 0 ? 'upper' : 'lower', dt * 0.05);
    if (f.msgT <= 0) say(f, 'Wall scrape! The canyon always wins that argument.');
  }
  f.dist += f.spd / 3600 * DIST_RATE * dt;

  // Dust front: push through (turbulence + grit damage) or divert around the flank.
  const z = f.layout.frontZone;
  f.inDust = !!(z && !f.diverted && f.dist >= z.from && f.dist <= z.to);
  if (f.inDust) {
    const sev = DUST_FRONTS[c.front].severity * st.dust;
    f.pushedDust = true;
    f.roll += Math.sin(f.t * 9) * 0.012 * sev;
    f.alt += Math.sin(f.t * 7.3) * 26 * sev * dt;
    hurt(f, 'prop', dt * 0.012 * sev); hurt(f, 'engine', dt * 0.008 * sev);
    hurt(f, 'upper', dt * 0.005 * sev); hurt(f, 'rack', dt * 0.004 * sev);
    if (f.msgT <= 0) say(f, `${DUST_FRONTS[c.front].name}: grit on the windscreen. X diverts via the open flank.`);
  }

  // Gate rings.
  for (const g of f.layout.gates) {
    if (g.hit === null && f.dist >= g.dist) {
      g.hit = Math.abs(f.lat - g.lat) < 0.34 && Math.abs(f.alt - g.alt) < 420;
      if (g.hit) { f.ringsHit++; say(f, `Ring threaded clean (${f.ringsHit}/${f.layout.gates.length}). Chime for the logbook.`); }
      else { f.ringsMissed++; say(f, 'Ring missed — the canyon keeps that one.'); }
    }
  }
  if (input.drop) dropMail(f);
  if (input.divert) divert(f);

  // Ground: mesa strip at route end, canyon floor everywhere else.
  const onFinal = f.dist >= c.route - 0.9;
  if (f.alt <= 10 && onFinal && Math.abs(f.lat) < 0.4 && f.vspeed > -650) land(f);
  else if (f.alt <= 0) {
    crash(f, onFinal ? 'Off the strip edge, into the scree.' : 'Canyon floor. The mail walks from here.');
  } else if (f.dist >= c.route + 1.8) {
    crash(f, 'Overflew the mesa strip and ran out of canyon.');
  }
  return f;
}

export function gradeTouchdown(f) {
  const st = f.plan.stats;
  let score = 100;
  score -= Math.abs(f.spd - st.stall * 1.18) * 1.1;            // fast or hanging
  score -= Math.max(0, -f.vspeed - 160) * 0.09;                // slam
  score -= Math.abs(f.lat) * 42;                               // off centreline
  score -= Math.abs(f.roll) * 26;                              // wing down
  score -= f.damage.gear * 34 * (1 - st.gear);                 // bent gear
  score = clamp(Math.round(score), 0, 100);
  const grade = score >= 88 ? 'S' : score >= 76 ? 'A' : score >= 62 ? 'B' : score >= 48 ? 'C' : score >= 34 ? 'D' : 'F';
  return { score, grade };
}

function land(f) {
  f.phase = 'landed'; f.alt = 0;
  const g = gradeTouchdown(f);
  f.touchdown = { spd: Math.round(f.spd), vspeed: Math.round(f.vspeed), lat: +f.lat.toFixed(2), ...g };
  f.grade = g.grade;
  finishSortie(f);
}
function crash(f, why) {
  f.phase = 'crashed'; f.alt = Math.max(0, f.alt); f.grade = 'F';
  f.touchdown = { spd: Math.round(f.spd), vspeed: Math.round(f.vspeed), lat: +f.lat.toFixed(2), score: 8, grade: 'F', why };
  hurt(f, 'gear', 0.35); hurt(f, 'prop', 0.3); hurt(f, 'lower', 0.25);
  finishSortie(f);
}

function finishSortie(f) {
  const s = f.season, c = f.plan.contract, st = f.plan.stats;
  const ringPay = f.ringsHit * 12, dropPay = Math.round((f.dropScore || 0) * 0.5);
  const gradePay = { S: 60, A: 45, B: 30, C: 18, D: 8, F: 0 }[f.grade];
  f.payEarned = f.phase === 'landed' ? Math.round((c.pay + ringPay + dropPay + gradePay) * st.pay) : Math.round(dropPay * 0.5);
  s.earnings += f.payEarned;
  s.done[f.contractIdx] = f.grade;
  s.damage = { ...f.damage };
  if (st.mend) { s.damage.upper *= 1 - st.mend; s.damage.lower *= 1 - st.mend; }
  const doneCount = Object.keys(s.done).length;
  const earn = (name, cond) => { if (cond && !s.feats.has(name)) { s.feats.add(name); f.newFeats.push(name); } };
  earn(FEATS[0], f.ringsHit >= 1); earn(FEATS[1], f.ringsHit >= 3);
  earn(FEATS[2], f.ringsHit === f.layout.gates.length && f.layout.gates.length > 0);
  earn(FEATS[3], f.thermalTime >= 10); earn(FEATS[4], f.thermalTime >= 30);
  earn(FEATS[5], (f.dropScore || 0) >= 85); earn(FEATS[6], (f.dropScore || 0) >= 45);
  earn(FEATS[7], f.phase === 'landed' && f.touchdown.vspeed > -180);
  earn(FEATS[8], f.grade === 'S'); earn(FEATS[9], f.grade === 'A' || f.grade === 'S');
  earn(FEATS[10], f.pushedDust && f.phase === 'landed'); earn(FEATS[11], f.diverted && f.phase === 'landed');
  earn(FEATS[12], f.phase === 'landed' && f.fuel >= f.plan.fuel / 2);
  earn(FEATS[13], c.payload >= 130 && f.phase === 'landed');
  earn(FEATS[14], f.stallRecovered); earn(FEATS[15], c.wind >= 13 && f.phase === 'landed');
  earn(FEATS[16], f.phase === 'landed' && PARTS.every(p => f.damage[p.id] < 0.02));
  earn(FEATS[17], f.payEarned > 0); earn(FEATS[18], doneCount >= 5); earn(FEATS[19], doneCount >= 10);
  earn(FEATS[20], doneCount >= CONTRACTS.length);
  earn(FEATS[21], AIRFRAMES[s.airframeIdx].name === 'Dawn Dart' && f.phase === 'landed');
  earn(FEATS[22], AIRFRAMES[s.airframeIdx].name === 'Canyon Matriarch' && f.pushedDust && f.phase === 'landed');
  earn(FEATS[23], f.contractIdx === CONTRACTS.length - 1 && f.grade === 'S');
  s.log.unshift({ contract: c.name, grade: f.grade, pay: f.payEarned, rings: `${f.ringsHit}/${f.layout.gates.length}`,
    drop: f.dropScore, fuelLeft: +f.fuel.toFixed(1) });
  say(f, f.phase === 'landed' ? `Touchdown graded ${f.grade}. $${f.payEarned} for the season tin.` : 'Sortie over. Salvage crew dispatched.');
}

// Three refits offered between contracts, rotating through the catalogue.
export function refitOffers(season) {
  const start = (Object.keys(season.done).length * 3) % REFITS.length;
  return [0, 1, 2].map(k => (start + k * 7) % REFITS.length).filter(i => !season.refits.includes(i));
}
export function applyRefit(season, refitIdx) {
  if (!season.refits.includes(refitIdx)) season.refits.push(refitIdx);
  // A refit night also patches the worst part a little: the season stays winnable.
  const worst = PARTS.map(p => p.id).sort((a, b) => season.damage[b] - season.damage[a])[0];
  season.damage[worst] = Math.max(0, season.damage[worst] - 0.18);
  season.contractIdx = Math.min(CONTRACTS.length - 1, season.contractIdx + 1);
  return season;
}

// Assist autopilot: steers gate to gate, rides thermals, flares onto the strip.
// The same input shape a human produces, so assist proves the sortie is completable.
export function assistInput(f) {
  const c = f.plan.contract, st = f.plan.stats;
  const nextGate = f.layout.gates.find(g => g.hit === null);
  const remain = c.route - f.dist;
  let wantLat = 0, wantAlt = 620, wantSpd = st.cruise * 0.95;
  if (remain < 3.6) { // final: centreline, profile flattening into a flare over the strip
    wantLat = 0; wantAlt = 470 * Math.pow(Math.max(0, remain) / 3.6, 1.3); wantSpd = st.stall * 1.18;
  } else if (!f.dropped && Math.abs(f.dist - f.layout.drop.dist) < 1.5 && !(nextGate && nextGate.dist - f.dist < 0.8)) {
    wantLat = f.layout.drop.lat; wantAlt = 560;
  } else if (nextGate && nextGate.dist - f.dist < 2.2) { wantLat = nextGate.lat; wantAlt = nextGate.alt; }
  else {
    const th = f.layout.thermals.find(t => t.dist - f.dist > -0.4 && t.dist - f.dist < 1.4);
    if (th && f.alt < 950) { wantLat = th.lat; wantAlt = 900; }
  }
  let wantV = clamp((wantAlt - f.alt) * 3.2 - (remain < 3.6 ? 1280 * Math.pow(Math.max(0, remain) / 3.6, 0.35) : 0), -1550, 620); // ft/min the profile asks for
  if (remain < 0.9 && f.alt < 90) wantV = f.alt < 30 ? -270 : -440;              // flare: kiss the mesa strip
  return {
    roll: clamp((wantLat - f.lat) * 2.4 - f.shear * 0.012, -1, 1),
    pitch: clamp((wantV - f.vspeed) / 420, -0.95, 0.85),
    throttle: clamp((wantSpd - f.spd) / 26, -1, 1) * 0.9,
    drop: !f.dropped && f.dist >= f.layout.drop.dist - 0.03 && f.dist <= f.layout.drop.dist + 0.1,
    divert: false,
  };
}

export const COUNTS = { contracts: CONTRACTS.length, airframes: AIRFRAMES.length, refits: REFITS.length,
  feats: FEATS.length, parts: PARTS.length, fronts: DUST_FRONTS.length };
