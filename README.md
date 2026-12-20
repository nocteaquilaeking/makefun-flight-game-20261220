# EMBER CANYON POST

![make.fun competition](https://make.fun/badge/best-flight-game-20261220-1200.svg)
![rank](https://make.fun/badge/best-flight-game-20261220-1200/nocteaquilaeking/makefun-flight-game-20261220/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261220-1200/nocteaquilaeking/makefun-flight-game-20261220/reward.svg)

A dawn desert-canyon mail biplane game. You fly the post down a river-cut canyon
at first light: layered mesas, glowing gate rings, thermal columns to surf, dust
fronts to push through or divert around, and a mesa-top strip waiting at the far
end of every contract.

**Countable depth:** 14 named contracts · 4 airframes · 21 refits · 4 dust fronts
(push-or-divert) · 7-part damage · fuel + payload planner · graded mesa-strip
landings (S/A/B/C/D/F) · 24 feats · a season log that fills as you fly.

## How to fly

- **Hangar:** pick an airframe (keys 1–4 or click), pick a contract on the board,
  set the fuel load (− / +) and read the planner verdict — it prices the push
  through dust against the divert around the open flank, reserve included.
  Enter launches.
- **In the air:** arrow keys / WASD pitch and roll, or steer with the mouse.
  Shift / Ctrl (or mouse wheel) works the throttle. Thread the glowing rings,
  ride the thermal columns to bank height as speed, and drop the mail sacks with
  **Space** over the ground marker.
- **Dust fronts:** grit eats the propeller and engine and shakes her apart.
  Push through if fuel is tight, or press **X** to divert via the open flank.
- **Damage:** propeller, engine, upper wing, lower wing, tailplane, landing gear
  and mail rack each wear separately and each changes how she flies, lands or
  drops. Watch the panel, nurse the weak part home.
- **Landing:** slow to near the stall, centre the strip, flare, and kiss the
  mesa. Touchdown speed, sink, centreline and gear state set the grade.
- **Between contracts:** choose 1 of 3 refits from the 21-refit catalogue; the
  worst-worn part gets patched overnight. Finish all 14 contracts to complete
  the season.
- **T** toggles the assist autopilot, **P** pauses, **R** restarts the sortie.

Stall warning, crosswind shear, fuel burn, engine heat at full throttle and
WebAudio engine/wind/ring-chime sound are all in. Keyboard and mouse, no network,
no build step: serve `game/` statically and open `index.html`.
`?shot=cover|hangar|dustfront|debrief` renders the deterministic screenshot scenes.

## Structure

- `game/index.html` — page shell
- `game/src/data.js` — contracts, airframes, refits, dust fronts, parts, feats
- `game/src/sim.js` — pure flight simulation (planner, thermals, dust, damage, grading, assist)
- `game/src/render.js` — canyon, biplane, lit instruments, hangar and debrief screens
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — WebAudio engine, wind and chimes
- `game/src/main.js` — screens, loop, actions, screenshot scenes
- `main.ts` — make.fun hand-in: copies `game/` + `screenshots/` out and writes `dossier.json`

MIT licensed.
