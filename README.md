# משמרת לילה

A 3D night-shift delivery game on the real streets of central Tel Aviv, Jerusalem, Haifa, Kfar Saba, Ra'anana and Be'er Sheva. Six vehicles: bicycle, e-bike, kick scooter, scooter, motorcycle, car.

Play: https://avilinker.github.io/tlv-night/ (served from the `gh-pages` branch, which holds the contents of `public/`).

Run: `python3 -m http.server -d public 8000`, then open http://localhost:8000. No build step.
Options: `?q=high|mid|low`, `?webgl` (force WebGL 2), `?webgpu` (force WebGPU on a phone), `?touch`, `?city=tlv|jlm|hfa|ksb|rnn|bsv`, `?time=day|night|cycle`, `?wx=auto|dry|rain`, `?ride=bike|ebike|kick|scooter|moto|car`.

- `public/js/world.js` city builder, `materials.js` TSL shading and the light map, `traffic.js` cars, signals, people, `player.js` riding physics, `vehicles.js` the garage, `game.js` rules, phone, orders and store, `inside.js` the building interior (code, lift, stairs, doors), `sky.js` clock and weather, `extra.js` levels, missions, fuel, roadworks, address changes and rivals, `radio.js` generated music, `coach.js` first-shift guide, `cine.js` film camera.
- `tools/map/` turned OpenStreetMap's rendered map into footprints and street lines; `tools/cars.mjs`, `tools/peds.mjs` optimise models; `tools/shot.py` drives the game in headless Chrome.

Phone (P or the teal button): pick orders, carry several at once, buy upgrades. Money, upgrades and paint are kept in localStorage (`tlv-save`). Interiors, entry codes and flat numbers are invented; the floor never exceeds the estimated height of the building.


Progression: XP levels unlock vehicles; bikes, e-bikes and kick scooters are open from the start. Fuel and battery stations, roadworks and the rival couriers are invented.

Rendering: windows and doors are recessed in the facade shader with a sun shadow inside the recess; high quality adds screen-space ambient occlusion. Tree species (ficus-like, date palm, cypress) are assigned per street, not surveyed.

On foot: about a third of the shops and every mall order are walk-in pickups. Stop at the blue P, walk (left stick or WASD, Shift or the round button to run, drag to look around), collect, and walk back. `foot.js` holds the walker and getting on and off; `mall.js` picks three large buildings per city, builds their entrances and one shared two-storey interior. Mall locations, names, shops and floor plans are invented; no real mall is depicted. `?ride` and test helpers work as before; rider clips come from `tools/clip2.mjs`.

Bicycle paths (`paths.js`): two-way paths on one pavement of the wider streets, wherever 2.5 m or more is free; placement is computed, not surveyed. Bikes, e-bikes and kick scooters are routed along them and are not fined there. Cyclists and scooter riders use the paths, and a quiet strip of pavement elsewhere. Tree trunks, lamp posts and signal poles are solid: above about 20 km/h of impact a two-wheeler falls over and the order is damaged. People outside the camera's view are not drawn.

Radio: four stations composed live in WebAudio; no recordings or samples.

The default time is the moving cycle (sunset, night, sunrise). Fixed day and night remain. Day and night (menu buttons, `?time=day`, `tlv-time`): by day one sun lights the city. Building and tree shade comes from a shadow-height map swept once at load from the building heights; on mid and high quality a small real-time shadow map around the rider adds vehicles, people and street furniture. Sky and sky lighting are procedural.

Streets: traced centre lines are smoothed (up to 0.8 m) so paint and lanes bend evenly; parked cars stand in painted bays, whose positions are invented. Traffic rules: marked lanes (two each way on main roads, two on one-way arterials), lane choice by turn, indicators, stop signs, 28 s signals, people crossing on crossings only. The player is fined for red lights, speeding, pavements, wrong way, oncoming lane and rolling stop signs. Lane counts, stop signs and priorities are estimated from street class, not surveyed.

## What is real and what is estimated
Building footprints, street lines and names, one-way directions, signal and bus-stop positions were traced from openstreetmap.org map views (© OpenStreetMap contributors, ODbL; the derived `public/map-*.json` and `public/sdf-*.webp` are under ODbL too). Accuracy is about half a metre. Terrain: Haifa and Jerusalem have hills (`hills.js`): one smooth polynomial per city, fitted by `tools/map/hills.py`. Haifa follows contour labels read off OpenTopoMap (SRTM / Sonny DEM data, map CC-BY-SA) plus estimates between them; Jerusalem is mostly estimated. Heights are softened to 75% and 90%, and errors of several metres are expected. The other four cities are flat. Jaffa Road, Ben Yehuda and part of King George in Jerusalem are ridable pedestrian streets. Building heights, facades, trees, lamps, parked cars, shop fronts and house numbers are generated. All shops and brands are invented.

## Assets
- Poly Haven, CC0: Night HDRI, bark_brown_02, painted plaster and smooth_concrete_floor textures.
- MakeHuman data, CC0, via ara3d (MIT): people, rider. Motion from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, NSF EIA-0196217).
- Pedestrians: `tools/people.py` + `tools/peds2.mjs` (ara3d, MakeHuman data). Hatchback is reshaped from the saloon at load.
- ara3d (MIT): vehicle bodies. three.js (MIT). Fonts: Heebo, Secular One, Suez One, Karantina, Varela Round (OFL).
- Asphalt, facades, signs, leaves: generated for this project.

## Saved progress
`public/js/store.js` keeps settings, money, level, upgrades and the running shift (position, clock, orders) in the browser and, inside Claude, in the player's private row of the artifact database (`data/users/<id>/save`). The newer copy wins at start.
If the mall interior cannot be built on a device, or the last attempt closed the page, the order is brought out to the door. A lost graphics context or a repeated error shows a "continue" screen that reloads into the same shift.
