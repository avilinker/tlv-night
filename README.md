# משמרת לילה

A 3D night-shift delivery game on the real streets of central Tel Aviv, Jerusalem, Haifa and Kfar Saba. Six vehicles: bicycle, e-bike, kick scooter, scooter, motorcycle, car.

Run: `python3 -m http.server -d public 8000`, then open http://localhost:8000. No build step.
Options: `?q=high|mid|low`, `?webgl` (force WebGL 2), `?webgpu` (force WebGPU on a phone), `?touch`, `?city=tlv|jlm|hfa|ksb`, `?ride=bike|ebike|kick|scooter|moto|car`.

- `public/js/world.js` city builder, `materials.js` TSL shading and the light map, `traffic.js` cars, signals, people, `player.js` riding physics, `vehicles.js` the garage, `game.js` rules, phone, orders and store, `inside.js` the building interior (code, lift, stairs, doors), `cine.js` film camera.
- `tools/map/` turned OpenStreetMap's rendered map into footprints and street lines; `tools/cars.mjs`, `tools/peds.mjs` optimise models; `tools/shot.py` drives the game in headless Chrome.

Phone (P or the teal button): pick orders, carry several at once, buy upgrades. Money, upgrades and paint are kept in localStorage (`tlv-save`). Interiors, entry codes and flat numbers are invented; the floor never exceeds the estimated height of the building.

Test mode (menu checkbox, on by default for now, `tlv-admin` in localStorage): no fines, purchases are free, real balance untouched.

Day and night (menu buttons, `?time=day`, `tlv-time`): by day one sun lights the city. Building and tree shade comes from a shadow-height map swept once at load from the building heights; on mid and high quality a small real-time shadow map around the rider adds vehicles, people and street furniture. Sky and sky lighting are procedural.

Streets: traced centre lines are smoothed (up to 0.8 m) so paint and lanes bend evenly; parked cars stand in painted bays, whose positions are invented. Traffic rules: marked lanes (two each way on main roads, two on one-way arterials), lane choice by turn, indicators, stop signs, 28 s signals, people crossing on crossings only. The player is fined for red lights, speeding, pavements, wrong way, oncoming lane and rolling stop signs. Lane counts, stop signs and priorities are estimated from street class, not surveyed.

## What is real and what is estimated
Building footprints, street lines and names, one-way directions, signal and bus-stop positions were traced from openstreetmap.org map views (© OpenStreetMap contributors, ODbL; the derived `public/map-*.json` and `public/sdf-*.webp` are under ODbL too). Accuracy is about half a metre. Terrain is flat: the hills of Jerusalem and Haifa are not modelled. Jaffa Road, Ben Yehuda and part of King George in Jerusalem are ridable pedestrian streets. Building heights, facades, trees, lamps, parked cars, shop fronts and house numbers are generated. All shops and brands are invented.

## Assets
- Poly Haven, CC0: Night HDRI, bark_brown_02, painted plaster and smooth_concrete_floor textures.
- MakeHuman data, CC0, via ara3d (MIT): people, rider. Motion from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, NSF EIA-0196217).
- ara3d (MIT): vehicle bodies. three.js (MIT). Fonts: Heebo, Secular One, Suez One, Karantina, Varela Round (OFL).
- Asphalt, facades, signs, leaves: generated for this project.
