# משמרת לילה תל אביב

A 3D night-shift delivery game on the real streets of Tel Aviv (Dizengoff Square to Rothschild Boulevard).

Run: `python3 -m http.server -d public 8000`, then open http://localhost:8000. No build step.
Options: `?q=high|mid|low`, `?webgl` (force WebGL 2), `?webgpu` (force WebGPU on a phone), `?touch`.

- `public/js/world.js` city builder, `materials.js` TSL shading and the light map, `traffic.js` cars, signals, people, `player.js` scooter, `game.js` rules, `cine.js` film camera.
- `tools/map/` turned OpenStreetMap's rendered map into footprints and street lines; `tools/cars.mjs`, `tools/peds.mjs` optimise models; `tools/shot.py` drives the game in headless Chrome.

## What is real and what is estimated
Building footprints, street lines and names, one-way directions, signal and bus-stop positions were traced from openstreetmap.org map views (© OpenStreetMap contributors, ODbL; the derived `public/map.json` and `public/sdf.webp` are under ODbL too). Accuracy is about half a metre. Building heights, facades, trees, lamps, parked cars, shop fronts and house numbers are generated. All shops and brands are invented.

## Assets
- Poly Haven, CC0: Night HDRI, bark_brown_02, painted plaster and smooth_concrete_floor textures.
- MakeHuman data, CC0, via ara3d (MIT): people, rider. Motion from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, NSF EIA-0196217).
- ara3d (MIT): vehicle bodies. three.js (MIT). Fonts: Heebo, Secular One, Suez One, Karantina, Varela Round (OFL).
- Asphalt, facades, signs, leaves: generated for this project.
