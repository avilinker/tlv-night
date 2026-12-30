# משמרת לילה

A 3D night-shift delivery game on the real streets of central Tel Aviv, Jerusalem, Haifa, Kfar Saba, Ra'anana, Be'er Sheva, Netanya, Ashdod, Rishon LeZion, Eilat, Petah Tikva, Holon, Ramat Gan and Herzliya. Six vehicles: bicycle, e-bike, kick scooter, scooter, motorcycle, car.

Play: https://avilinker.github.io/tlv-night/ (served from the `gh-pages` branch, which holds the contents of `public/`).

Run: `python3 -m http.server -d public 8000`, then open http://localhost:8000. No build step.
Options: `?q=high|mid|low`, `?webgl` (force WebGL 2), `?webgpu` (force WebGPU on a phone), `?touch`, `?city=tlv|jlm|hfa|ksb|rnn|bsv|nty|asd|rsh|elt|ptk|hol|rmg|hrz`, `?time=day|night|cycle`, `?wx=auto|dry|rain|storm|fog|heat|wind`, `?ride=bike|ebike|kick|scooter|moto|car`.

- `public/js/world.js` city builder, `materials.js` TSL shading and the light map, `traffic.js` cars, signals, people, `player.js` riding physics, `vehicles.js` the garage, `game.js` rules, phone, orders and store, `inside.js` the building interior (code, lift, stairs, doors), `sky.js` clock and weather, `extra.js` levels, missions, fuel, roadworks, address changes and rivals, `radio.js` generated music, `coach.js` first-shift guide, `cine.js` film camera.
- `tools/map/` turned OpenStreetMap's rendered map into footprints and street lines; `tools/cars.mjs`, `tools/peds.mjs` optimise models; `tools/shot.py` drives the game in headless Chrome.

Phone (P or the teal button): pick orders, carry several at once, buy upgrades. Money, upgrades and paint are kept in localStorage (`tlv-save`). Interiors, entry codes and flat numbers are invented; the floor never exceeds the estimated height of the building.


Progression: XP levels unlock vehicles; bikes, e-bikes and kick scooters are open from the start. Fuel and battery stations, roadworks and the rival couriers are invented.

Rendering: windows and doors are recessed in the facade shader with a sun shadow inside the recess; high quality adds screen-space ambient occlusion. Tree species (ficus-like, date palm, cypress) are assigned per street, not surveyed.

Look: grass and fallen leaves are placed by the GPU around the viewer from the city's green-area map (`scatter` in `materials.js`), and the wind moves them. Sunbeams are marched through the baked shadow-height map; street lamps cast visible cones that thicken in fog and rain. The planar reflection is drawn only while the ground is wet. Asphalt has cracks, refilled patches and oil with their own roughness; paving slabs differ in tilt and wear. `Sky.grade()` colour-grades by hour, weather and city. Low quality has no post-processing, lamp cones, grass or leaves.

On foot: about a third of the shops and every mall order are walk-in pickups. Stop at the blue P, walk (left stick or WASD, Shift or the round button to run, drag to look around), collect, and walk back. `foot.js` holds the walker and getting on and off; `mall.js` picks three large buildings per city, builds their entrances and one shared two-storey interior. Mall locations, names, shops and floor plans are invented; no real mall is depicted. `?ride` and test helpers work as before; rider clips come from `tools/clip2.mjs`.

Bicycle paths (`paths.js`): two-way paths on one pavement of the wider streets, up to 2.9 m wide with a dashed centre line, wherever there is room; placement is computed, not surveyed. Bikes, e-bikes and kick scooters are routed along them and are not fined there. Cyclists and scooter riders use the paths, and a quiet strip of pavement elsewhere. Tree trunks, lamp posts and signal poles are solid: above about 20 km/h of impact a two-wheeler falls over and the order is damaged. People outside the camera's view are not drawn.

Radio: four stations composed live in WebAudio; no music recordings or samples.

The default time is the moving cycle (sunset, night, sunrise). Fixed day and night remain. Day and night (menu buttons, `?time=day`, `tlv-time`): by day one sun lights the city. Building and tree shade comes from a shadow-height map swept once at load from the building heights; on mid and high quality a small real-time shadow map around the rider adds vehicles, people and street furniture. Sky and sky lighting are procedural.

Streets: traced centre lines are smoothed (up to 0.8 m) so paint and lanes bend evenly; parked cars stand in painted bays, whose positions are invented. Traffic rules: marked lanes (two each way on main roads, two on one-way arterials), lane choice by turn, indicators, stop signs, 28 s signals, people crossing on crossings only. The player is fined for red lights, speeding, pavements, wrong way, oncoming lane and rolling stop signs. Lane counts, stop signs and priorities are estimated from street class, not surveyed.

Garage, business and customers (`biz.js`, two phone tabs): tyres, brake pads and engine modes change the ride; tyres, brakes and engine wear with distance, braking and crashes, and repairs cost less beside a station. Hired couriers on bought vehicles earn while you play, can take an order from your list, and earn at a tenth of the pace while the game is closed, for up to 8 hours. Customers remember up to 12 addresses per city: good service raises the tip, bad service lowers it or loses them.

Weather (`sky.js`): rain, thunderstorm, fog, heatwave and strong wind. Wind pushes two-wheelers sideways; heat drains batteries and melts ice cream; fog cuts visibility and slows traffic. Lightning flashes are switched off when the device asks for reduced motion.

Street life (`life.js`): cats by the wheeled bins, dogs on a lead (`tools/animals.py` models them), a market in every city, a rubbish truck that stops in the lane, and an ambulance to give way to (blocking it is a fine). Market and bin positions are invented.

Settings (`opts.js`): steering by buttons (default) or by tilting the phone, button size and side, camera shake, a performance meter, full screen and home-screen icon. Motion sensors need permission on iPhones and may be blocked inside embedded pages. Vibration works only where the browser supports `navigator.vibrate` (not on iPhones).

Riding feel (`feel.js`, `player.js`, `audio.js`): skids with tyre marks, kerb hops, an engine voice for each vehicle.

Career and daily challenge (`quest.js`): eleven story chapters; one route a day per city, the same for everyone. There is no server: friends' scores arrive only through share links (`?duel=`) and are not verified.

Photo mode (`photo.js`, F or the camera button). People (`folk.js`): phone calls, benches and café tables.

Light rail (`tram.js`): Jerusalem's line follows Jaffa Road, Holon's follows a line drawn on the map. The Tel Aviv line along Allenby is invented, and so are all stops, barriers and timings.

Special days (`fest.js`, `?fest=purim|indep|friday|none`): by default they follow the Hebrew calendar on the player's device.

Voices: the dispatcher (story, special days, tram and challenge included), customers and market sellers speak synthetic Hebrew (`voice.json`), generated with Blue TTS. No real person's voice is imitated.

## What is real and what is estimated
Building footprints, street lines and names, one-way directions, signal and bus-stop positions were traced from openstreetmap.org map views (© OpenStreetMap contributors, ODbL; the derived `public/map-*.json` and `public/sdf-*.webp` are under ODbL too). Accuracy is about half a metre. Terrain: Haifa and Jerusalem have hills (`hills.js`): one smooth polynomial per city, fitted by `tools/map/hills.py`. Haifa follows contour labels read off OpenTopoMap (SRTM / Sonny DEM data, map CC-BY-SA) plus estimates between them; Jerusalem is mostly estimated. Heights are softened to 75% and 90%, and errors of several metres are expected. The other eight cities are flat. The sea in Netanya, Ashdod and Eilat follows the traced shoreline; it cannot be entered. Jaffa Road, Ben Yehuda and part of King George in Jerusalem are ridable pedestrian streets. Building heights, facades, trees, lamps, parked cars, shop fronts and house numbers are generated. All shops and brands are invented.

## Assets
- Poly Haven, CC0: Night HDRI, bark_brown_02, painted plaster and smooth_concrete_floor textures.
- MakeHuman data, CC0, via ara3d (MIT): people, rider. Motion from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, NSF EIA-0196217).
- Pedestrians: `tools/people.py` + `tools/peds2.mjs` (ara3d, MakeHuman data). Hatchback is reshaped from the saloon at load.
- ara3d (MIT): vehicle bodies. three.js (MIT). Fonts: Heebo, Secular One, Suez One, Karantina, Varela Round (OFL).
- Asphalt, facades, signs, leaves: generated for this project.

## Saved progress
`public/js/store.js` keeps settings, money, level, upgrades and the running shift (position, clock, orders) in the browser and, inside Claude, in the player's private row of the artifact database (`data/users/<id>/save`). The newer copy wins at start.
If the mall interior cannot be built on a device, or the last attempt closed the page, the order is brought out to the door. A lost graphics context or a repeated error shows a "continue" screen that reloads into the same shift.
