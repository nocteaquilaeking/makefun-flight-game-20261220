// EMBER CANYON POST — game shell: screens, loop, actions, deterministic shot scenes.
// One job: wire data + sim + render + input + audio into a playable season.
import { CONTRACTS, FEATS } from './data.js';
import { createSeason, startContract, stepFlight, assistInput, planFlight, refitOffers, applyRefit, dropMail, divert } from './sim.js';
import { drawGame, VIEW } from './render.js';
import { createInput } from './input.js';
import { startAudio, updateAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.W; canvas.height = VIEW.H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const app = { screen: 'hangar', season: createSeason(), flight: null, t: 0, zones: [], shot: null, endTimer: 0 };
app.season.fuelLoad = 42;

function launch() {
  const plan = planFlight(app.season);
  if (!plan.ok) { status.textContent = plan.verdict; return; }
  app.flight = startContract(app.season);
  app.screen = 'fly'; app.endTimer = 0;
  status.textContent = `Launched: ${plan.contract.name}. Thread rings, drop mail with Space, land on the mesa strip.`;
}
function toHangar(advance) {
  if (advance) app.season.contractIdx = Math.min(CONTRACTS.length - 1, app.season.contractIdx + 1);
  app.screen = 'hangar'; app.flight = null;
}

function onAction(a) {
  startAudio();
  if (a && a.click) {
    const [x, y] = a.click;
    const z = app.zones.find(z => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);
    if (z) { sfx.click(); zoneAction(z); }
    return;
  }
  const s = app.season, f = app.flight;
  if (app.screen === 'hangar') {
    if (a.startsWith('digit')) s.airframeIdx = Math.min(3, +a.slice(5) - 1);
    else if (a === 'up') s.contractIdx = Math.max(0, s.contractIdx - 1);
    else if (a === 'down') s.contractIdx = Math.min(CONTRACTS.length - 1, s.contractIdx + 1);
    else if (a === 'fuelUp') s.fuelLoad = Math.min(planFlight(s).stats.tank, s.fuelLoad + 2);
    else if (a === 'fuelDown') s.fuelLoad = Math.max(6, s.fuelLoad - 2);
    else if (a === 'enter') launch();
  } else if (app.screen === 'fly' && f) {
    if (a === 'drop' && dropMail(f) !== null) sfx.drop();
    else if (a === 'divert' && divert(f)) sfx.click();
    else if (a === 'pause') f.paused = !f.paused;
    else if (a === 'assist') { f.assist = !f.assist; f.msg = f.assist ? 'Assist on — she flies the route, you supervise.' : 'Assist off — your hands, pilot.'; f.msgT = 4; }
    else if (a === 'restart') { app.flight = startContract(s); }
  } else if (app.screen === 'debrief' && f) {
    if (a.startsWith('digit')) {
      const offers = refitOffers(s), pick = offers[+a.slice(5) - 1];
      if (pick !== undefined) { applyRefit(s, pick); toHangar(false); }
    } else if (a === 'enter') toHangar(Object.keys(s.done).length < CONTRACTS.length);
    else if (a === 'restart') { // refly: hand back the pay + log line first
      s.earnings -= f.payEarned; if (s.log[0] && s.log[0].contract === f.plan.contract.name) s.log.shift();
      app.flight = startContract(s); app.screen = 'fly'; app.endTimer = 0;
    }
  }
}
function zoneAction(z) {
  const s = app.season;
  if (z.action === 'airframe') s.airframeIdx = z.data;
  else if (z.action === 'contract') s.contractIdx = z.data;
  else if (z.action === 'fuel') s.fuelLoad = Math.max(6, Math.min(planFlight(s).stats.tank, s.fuelLoad + z.data));
  else if (z.action === 'launch') launch();
  else if (z.action === 'refit') { applyRefit(s, z.data); toHangar(false); }
}
const input = createInput(canvas, onAction);

// ---- deterministic screenshot scenes (?shot=cover|hangar|dustfront|debrief) ----
function shotScene(name) {
  const s = app.season;
  s.earnings = 1240; ['First Ring Threaded', 'Thermal Surfer (10s)', 'Mail Delivered'].forEach(n => s.feats.add(n));
  if (name === 'hangar') {
    s.airframeIdx = 3; s.contractIdx = 7; s.fuelLoad = 52; s.refits = [0, 5]; s.earnings = 1485;
    ['S', 'A', 'S', 'B', 'S', 'A', 'S'].forEach((g, i) => s.done[i] = g);
    FEATS.slice(0, 9).forEach(n => s.feats.add(n));
    app.screen = 'hangar';
  } else if (name === 'debrief') {
    s.airframeIdx = 1; s.contractIdx = 5; s.earnings = 1876; s.refits = [0, 5, 3];
    ['S', 'A', 'S', 'B', 'S'].forEach((g, i) => s.done[i] = g); s.done[5] = 'S';
    s.log = [
      { contract: 'Copper Town Pay Packets', grade: 'S', pay: 286, rings: '5/5', drop: 92, fuelLeft: 18.4 },
      { contract: 'Vulture Thermal School', grade: 'S', pay: 210, rings: '4/4', drop: 88, fuelLeft: 21.0 },
      { contract: 'The Ochre Wall', grade: 'B', pay: 164, rings: '4/5', drop: 61, fuelLeft: 9.2 },
      { contract: 'Sister Mesas Parcel Run', grade: 'S', pay: 188, rings: '4/4', drop: 95, fuelLeft: 14.7 },
      { contract: 'Ribbon River Letters', grade: 'A', pay: 152, rings: '3/4', drop: 79, fuelLeft: 17.3 },
      { contract: 'First Light to Coyote Wells', grade: 'S', pay: 141, rings: '3/3', drop: 90, fuelLeft: 19.8 },
    ];
    FEATS.slice(0, 11).forEach(n => s.feats.add(n));
    const f = startContract(s);
    Object.assign(f, { phase: 'landed', grade: 'S', ringsHit: 5, dropScore: 92, dropped: true,
      thermalTime: 24, fuel: 18.4, payEarned: 286, newFeats: ['S-Grade Landing', 'Bullseye Mail Drop'],
      touchdown: { spd: 61, vspeed: -168, lat: 0.03, score: 94, grade: 'S' } });
    app.flight = f; app.screen = 'debrief';
  } else { // cover + dustfront share the flight scene
    const dust = name === 'dustfront';
    s.airframeIdx = dust ? 3 : 0; s.contractIdx = dust ? 9 : 3; s.fuelLoad = 44;
    const f = startContract(s);
    const gate = f.layout.gates[2];
    Object.assign(f, {
      dist: dust ? f.layout.frontZone.from + 0.4 : gate.dist - 0.35,
      alt: dust ? 620 : 760, spd: dust ? 84 : 96, hdg: dust ? 91 : 97,
      roll: dust ? 0.34 : -0.46, pitch: 0.18, throttle: 0.78, vspeed: 420,
      ringsHit: dust ? 3 : 2, fuel: dust ? 27 : 31, inThermal: !dust, inDust: dust,
      pushedDust: dust, thermalTime: 14, msgT: 99,
      msg: dust ? 'Stormglass Roll ahead — push through the grit, or divert via the open flank (X).'
                : 'Thermal lift banked as speed — thread the gate ring, mesa strip beyond.',
      damage: dust
        ? { prop: 0.32, engine: 0.24, upper: 0.38, lower: 0.18, tail: 0.22, gear: 0.12, rack: 0.28 }
        : { prop: 0.06, engine: 0.04, upper: 0.11, lower: 0.08, tail: 0.05, gear: 0.03, rack: 0.07 },
    });
    f.layout.gates.forEach((g, i) => { if (i < f.ringsHit) g.hit = true; });
    app.flight = f; app.screen = 'fly';
  }
  app.shot = name; app.t = 3.7;
  drawGame(ctx, app);
  document.title = `EMBER CANYON POST — ${name}`;
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot && ['cover', 'hangar', 'dustfront', 'debrief'].includes(shot)) {
  shotScene(shot);
} else {
  let last = performance.now(), prevRings = 0, stallBeep = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    app.t += dt;
    if (app.screen === 'fly' && app.flight) {
      const f = app.flight;
      if (f.phase === 'fly') {
        stepFlight(f, f.assist ? assistInput(f) : input.flight(), dt);
        if (f.ringsHit > prevRings) sfx.ring();
        prevRings = f.ringsHit;
        if (f.stall && now - stallBeep > 650) { sfx.stall(); stallBeep = now; }
        if (f.phase !== 'fly') { sfx.thud(); app.endTimer = 1.4; }
      } else if (app.endTimer > 0) {
        app.endTimer -= dt;
        if (app.endTimer <= 0) app.screen = 'debrief';
      }
      updateAudio(f);
    }
    drawGame(ctx, app);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
window.__ember = app;
