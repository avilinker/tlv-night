// TSL materials. Street lighting is a top-down light map of the whole city that every surface samples, so
// ~1,500 lamps and ~2,000 shopfronts light the scene without a single real light.
import * as THREE from 'three';
import * as N from 'three/tsl';
import * as HL from './hills.js';
const { Fn, vec2, vec3, vec4, float, uv, attribute, texture, positionWorld, normalWorldGeometry, cameraPosition, cameraViewMatrix, cameraProjectionMatrix, uniform, mix, smoothstep, step, fract, floor, sin, dot, max, min, abs, pow, exp, length, normalize, clamp, reflector, select, time, screenCoordinate, positionGeometry, instanceIndex, varying, normalMap } = N;

const v3u = () => uniform(new THREE.Vector3());
export const U = { pod: uniform(0), pst: uniform(0), day: uniform(0), over: uniform(0), rain: uniform(0), wetS: uniform(1), glow: uniform(0), mixS: uniform(1), top: v3u(), mid: v3u(), hor: v3u(), up: v3u(), dn: v3u(), sun: uniform(new THREE.Vector3(-.42, .85, .31)), sunC: v3u(), field: uniform(1), wet: uniform(1), haze: uniform(1), fog: uniform(0), flash: uniform(0), wind: uniform(0), dust: uniform(1), blow: uniform(new THREE.Vector2()), lit: uniform(1) };
// colour grade: shadow tint, highlight tint, saturation, contrast; the sky sets them by hour and weather
export const G = { sh: v3u(), hi: v3u(), sat: uniform(1), con: uniform(1) };
export let TEX = {}, B0, SZ, Q;
let fieldT, reflNode;
export const refl = () => reflNode;
let CITY = 'tlv';
/* ---------- daylight: one sun, a baked city-wide shadow-height map, and a sky ---------- */
// DAY / NIGHT say which halves of each shader are compiled in; the moving clock needs both and blends by U.day
export let DAY = false, NIGHT = true, FAR = 480; export const setMode = (mode, far) => { DAY = mode != 'night'; NIGHT = mode != 'day'; FAR = far; };
export const SUN = [-.42, .85, .31];
const dn = (night, day) => DAY && NIGHT ? mix(night(), day(), U.day) : DAY ? day() : night();
// 1 in sunlight, 0 in the shade of buildings (any height) or tree crowns (near the ground)
export const sunVis = () => { const p = positionWorld, S = U.sun, k = float(2.2).div(length(S.xz)), q = p.xz.add(S.xz.mul(k)), t = texture(TEX.shade, mapUV(q)), y = p.y.add(S.y.mul(k)), off = S.xz.div(max(S.y, .22)).mul(4.6), g = texture(TEX.canopy, mapUV(p.xz.add(off))).r, dap = texture(TEX.noise, p.xz.mul(.33)).g; return smoothstep(-.7, .7, y.sub(mix(t.r, t.g, U.mixS).mul(80))).mul(float(1).sub(g.mul(smoothstep(.75, .3, dap).mul(.35).add(.65)).mul(smoothstep(4.5, 2, p.y)))); };
// sky light, dimmer deep inside a street canyon where buildings hide part of the sky
const canyon = () => { const y = positionWorld.y, h = texture(TEX.shade, mapUV(positionWorld.xz)).g.mul(80).sub(y); return mix(1, .7, smoothstep(0, 14, h)); };
const skyLight = n => mix(U.dn, U.up, n.y.mul(.5).add(.5)).mul(canyon());
const SKY = { mid: [.24, .46, .82], hor: [.56, .69, .84] };
export function skyEnv() { const W = 128, H = 64, d = new Float32Array(W * H * 4); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const y = Math.sin(((j + .5) / H - .5) * Math.PI), c = Math.sqrt(1 - y * y), a = ((i + .5) / W - .5) * Math.PI * 2, x = Math.cos(a) * c, z = Math.sin(a) * c, g = Math.exp(-Math.max(y, 0) * 4.5), s = Math.max(0, x * SUN[0] + y * SUN[1] + z * SUN[2]), o = (j * W + i) * 4; for (let k = 0; k < 3; k++) d[o + k] = y < 0 ? [.24, .23, .21][k] : SKY.mid[k] + (SKY.hor[k] - SKY.mid[k]) * g + [1, .9, .7][k] * (s ** 24 * 1.2 + s ** 300 * 12); d[o + 3] = 1; } const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.mapping = THREE.EquirectangularReflectionMapping; t.needsUpdate = true; return t; }

export function initMaterials(tex, bounds, quality, city) {
  CITY = city;
  TEX = tex; Q = quality; fieldT = tex.field;
  B0 = vec2(bounds[0], bounds[1]); SZ = vec2(bounds[2] - bounds[0], bounds[3] - bounds[1]);
  if (Q.reflect) { reflNode = reflector({ resolutionScale: Q.reflect, bounces: false, generateMipmaps: true }); reflNode.target.rotateX(-Math.PI / 2); const R = reflNode.reflector, up = R.updateBefore.bind(R); R.updateBefore = f => U.wetS.value > .06 || !R._once ? (R._once = 1, up(f)) : undefined; /* a dry road mirrors nothing, so the second view of the city is not drawn */ }
}
const v3 = a => vec3(...a);
export const mapUV = xz => xz.sub(B0).div(SZ);
export const fieldAt = (xz, lod = 0) => { if (!NIGHT) return vec3(0); const t = texture(fieldT, mapUV(xz)).level(lod).rgb; return t.mul(t).mul(1.38).mul(U.field); };
const hash = p => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));
const hash3 = p => fract(sin(vec3(dot(p, vec2(12.98, 78.23)), dot(p, vec2(39.35, 11.13)), dot(p, vec2(73.15, 52.23)))).mul(43758.54));
// light arriving at a surface point: the map, sampled a little way out along the normal, fading with height
export const cityLight = (n = normalWorldGeometry) => { if (!NIGHT) return skyLight(n);
  const p = positionWorld, f = fieldAt(p.xz.add(n.xz.mul(2.2)), 1), hgt = exp(max(p.y.sub(3.6), 0).mul(-.24));
  return f.mul(hgt).mul(n.y.mul(.28).add(.72)).add(dn(() => vec3(.012, .016, .028).mul(n.y.mul(.5).add(1)), () => skyLight(n)));
};
const toView = nW => cameraViewMatrix.mul(vec4(nW, 0)).xyz;

/* ---------- fog + in-scattered light: short march through the light map ---------- */
// sunbeams: the same march by day, through the shadow-height map, so light stands in the gaps between buildings
const shafts = (dir, L) => { const n = Q.high ? 8 : 2, far = min(L, 130), j = fract(sin(dot(screenCoordinate.xy, vec2(26.65, 41.33))).mul(43758.5453)), acc = float(0).toVar(); for (let i = 0; i < n; i++) { const t = far.mul(float(i).add(j.mul(.8).add(.1)).div(n)), p = cameraPosition.add(dir.mul(t)), s = texture(TEX.shade, mapUV(p.xz)).level(0); acc.addAssign(smoothstep(-2, 2, abs(p.y).sub(mix(s.r, s.g, U.mixS).mul(80))).mul(exp(abs(p.y).mul(-.018)))); } return acc.div(n).mul(float(1).sub(exp(far.mul(-.014)))); };
export function hazeNode() {
  const dayFog = (d, L) => { const s = pow(max(dot(d.div(max(L, .01)), U.sun), 0), 6); return [U.hor.add(U.sunC.mul(s).mul(.034)), float(1).sub(exp(L.mul(-1.3 / FAR).mul(U.over.mul(1.1).add(1).add(U.fog.mul(FAR / 62))))).mul(smoothstep(mix(float(4), float(1), U.fog), mix(float(60), float(14), U.fog), L))]; };
  const beams = (dir, L) => U.sunC.mul(shafts(dir, L)).mul(pow(max(dot(dir, U.sun), 0), 3).mul(.05).add(.007)).mul(U.dust);
  if (!NIGHT) { const fd = Fn(() => { const d = positionWorld.sub(cameraPosition), L = length(d), [c, f] = dayFog(d, L), g = f.max(.012).toVar(); return vec4(c.mul(f).add(beams(d.div(max(L, .001)), L)).div(g), g); })().toVar(); return N.fog(fd.rgb, fd.a); }
  const HAZE = mix(vec3(.017, .02, .034), vec3(.062, .058, .06), U.fog);
  const fn = Fn(() => {
    const d = positionWorld.sub(cameraPosition), L = length(d), f = float(1).sub(exp(L.mul(-.0036).mul(U.haze.add(U.fog.mul(6.2))))).toVar();
    const far = min(L, mix(float(120), float(38), U.fog)), n = Q.haze, dir = d.div(max(L, .001));
    const j = fract(sin(dot(screenCoordinate.xy, vec2(12.9898, 78.233))).mul(43758.5453));
    const acc = vec3(0).toVar();
    const march = () => { for (let i = 0; i < n; i++) {
      const t = far.mul(float(i).add(j.mul(.7).add(.15)).div(n)), p = cameraPosition.add(dir.mul(t));
      const h = exp(abs(p.y.sub(4.2)).mul(-.22)).mul(step(-.2, p.y).mul(.65).add(.35));
      acc.addAssign(fieldAt(p.xz, 3).mul(h).mul(exp(t.mul(U.fog.mul(-.045).sub(.012)))));
    } }; if (DAY) N.If(U.field.greaterThan(.01), march); else march();
    const ins = acc.mul(far.div(n)).mul(.0046).mul(U.haze).mul(U.fog.mul(.6).add(1));
    const nc = HAZE.add(ins.div(max(f, .02))); if (!DAY) return vec4(nc, f); const [dc, df] = dayFog(d, L), sb = vec3(0).toVar(); N.If(U.sunC.r.greaterThan(.05), () => { sb.assign(beams(dir, L)); }); const dg = df.max(.012); return vec4(mix(nc, dc.mul(df).add(sb).add(ins.mul(.6)).div(dg), U.day), mix(f, dg, U.day));
  })().toVar();
  return N.fog(fn.rgb, fn.a);
}

const std = o => { const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, ...o }); m.envMapIntensity = .5; return m; };

/* ---------- buildings: facade cells with lit, parallax rooms behind the glass ---------- */
const room = Fn(([p2, dir, size, h, bright]) => { // p2: metres in the cell, dir: ray into the room, size: w,h,d
  const inv = vec3(1).div(max(abs(dir), 1e-3)), pos = vec3(p2, 0);
  const tx = select(dir.x.greaterThan(0), size.x.sub(pos.x), pos.x).mul(inv.x), ty = select(dir.y.greaterThan(0), size.y.sub(pos.y), pos.y).mul(inv.y), tz = size.z.mul(inv.z);
  const t = min(tx, min(ty, tz)), q = pos.add(dir.mul(t));
  const lamp = vec3(size.x.mul(.5), size.y.sub(.5), size.z.mul(.5)), dl = q.sub(lamp), at = float(1).div(dot(dl, dl).mul(.35).add(.6));
  const back = step(tz, min(tx, ty)), flo = step(ty, min(tx, tz)).mul(step(dir.y, 0)), wall = mix(vec3(.82, .76, .66), vec3(.6, .7, .72), h.y);
  const c = mix(wall, vec3(.32, .2, .12), flo).toVar();
  const fx = q.x.div(size.x), pic = step(abs(fx.sub(h.z.mul(.5).add(.25))), .13).mul(step(abs(q.y.div(size.y).sub(.6)), .13)).mul(back);
  c.assign(mix(c, vec3(h.x, h.z, .4).mul(.6), pic));
  const furn = step(q.y, h.x.mul(.6).add(.5)).mul(step(h.z.mul(.4), fx)).mul(step(fx, h.z.mul(.4).add(.5))).mul(back);
  c.assign(mix(c, vec3(.16, .12, .1), furn));
  const w = pos.sub(lamp), b2 = dot(w, normalize(dir)), d2 = dot(w, w).sub(b2.mul(b2)); // visible pendant bulb
  return c.mul(at).add(vec3(1.4).mul(exp(d2.mul(-90)))).mul(bright);
});
export function facadeMaterial() {
  const m = std({}), D = attribute('data', 'vec4'), tint = attribute('color', 'vec3'), GH = float(3.8), FH = float(3.1), BW = float(3.2);
  const seed = floor(D.x.mul(512).add(.5)).div(512).toVar(), type = floor(D.y.add(.5)), flag = floor(D.z.add(.5)), top = D.w, u = uv().x, y = uv().y;
  const nW = normalWorldGeometry, T = vec3(nW.z, 0, nW.x.negate());
  const under = y.lessThan(-.02), ground = step(y, GH), fl = select(y.lessThan(GH), float(0), floor(y.sub(GH).div(FH)).add(1));
  const v = select(y.lessThan(GH), y.div(GH), y.sub(GH).div(FH)), bay = floor(u), cu = fract(u), cv = fract(v);
  const hb = hash3(vec2(bay.add(1.3), seed.mul(91.7))), hc = hash3(vec2(bay.add(seed.mul(57)), fl.add(seed.mul(13.1))));
  const pick = (h, ...a) => { let r = float(a[a.length - 1]); for (let i = a.length - 2; i >= 0; i--) r = select(h.lessThan((i + 1) / a.length), float(a[i]), r); return r; };
  const bauhaus = select(hc.x.lessThan(.3), float(1), pick(hb.x, 0, 19, 3, 0, 18, 2, 7, 3)), later = select(hc.x.lessThan(.35), float(8), pick(hb.x, 8, 6, 17, 3, 1, 19, 2)), ecl = CITY == 'jlm' ? pick(hb.x, 16, 16, 5, 16, 18) : pick(hb.x, 5, 5, 18, 5, 16);
  const street = select(type.greaterThan(2.5), float(9), select(type.greaterThan(1.5), ecl, select(type.greaterThan(.5), later, bauhaus)));
  const side = select(type.greaterThan(2.5), float(9), pick(hb.y, 2, 1, 19, 6, 4, 18, 0)), upper = select(flag.lessThan(.5), float(4), select(flag.lessThan(1.5), side, street));
  const shop = pick(hb.z, 10, 14, 15, 10, 11, 14, 12, 10), low = select(flag.greaterThan(2.5), shop, select(flag.greaterThan(1.5), pick(hb.z, 13, 4, 12, 13, 2, 6), select(flag.greaterThan(.5), pick(hb.z, 4, 2, 4, 6), float(4))));
  const layer = select(y.greaterThan(top.sub(1.05)).or(under), float(4), select(ground.greaterThan(.5), low, upper)).toVar();
  const st = vec2(u, float(1).sub(v));
  const LY = N.int(layer.add(.5)), A0 = texture(TEX.facC, st).depth(LY).toVar(), M0 = texture(TEX.facN, st).depth(LY).toVar(), isOpen = a => smoothstep(.12, .3, a);
  // windows and doors are set back: follow the view ray through the opening to the recessed plane, or hit the reveal
  const V = normalize(positionWorld.sub(cameraPosition)), dir = vec3(dot(V, T), V.y, dot(V, nW).negate().max(.02)), op = isOpen(A0.a).toVar(); let A = A0, M = M0, reveal = float(0), lit = float(1);
  if (Q.post) { const cell = vec2(BW, select(ground.greaterThan(.5), GH, FH)), dep = select(layer.greaterThan(12.5).and(layer.lessThan(13.5)), float(.7), select(layer.greaterThan(9.5).and(layer.lessThan(15.5)), float(.26), float(.17))), near = smoothstep(75, 45, length(positionWorld.sub(cameraPosition)));
    const gx = N.dFdx(st), gy = N.dFdy(st), o2 = vec2(dir.x, dir.y.negate()).div(cell).mul(dep).div(max(dir.z, .16)).mul(near), s2 = st.add(o2), A2 = texture(TEX.facC, s2).depth(LY).grad(gx, gy).toVar(), M2 = texture(TEX.facN, s2).depth(LY).grad(gx, gy), same = isOpen(A2.a), inn = op.mul(same).mul(near).toVar();
    reveal = op.mul(same.oneMinus()).mul(near).toVar(); A = mix(mix(A0, A2, inn), vec4(.8, .79, .76, 0), reveal).toVar(); M = mix(mix(M0, M2, inn), vec4(.5, .5, .85, 0), reveal).toVar();
    if (DAY) { const sN = dot(U.sun, nW), s3 = s2.add(vec2(dot(U.sun, T), U.sun.y.negate()).div(cell).mul(dep).div(max(sN, .12))); lit = mix(mix(float(1), mix(float(.12), 1, isOpen(texture(TEX.facC, s3).depth(LY).grad(gx, gy).a)), inn), .35, reveal).toVar(); } }
  const wuv = vec2(u.mul(BW), y), pl = texture(TEX.plasterC, wuv.mul(.42)).rgb, pn = texture(TEX.plasterN, wuv.mul(.42)).rgb.mul(2).sub(1), big = texture(TEX.noise, wuv.mul(vec2(.021, .017)).add(seed)).rgb, streak = texture(TEX.noise, wuv.mul(vec2(.11, .006)).add(seed.mul(3))).r;
  const own = M.a, glass = smoothstep(.55, .9, A.a);
  // Jerusalem stone: coursed blocks with chiselled faces
  const sr = wuv.y.mul(3.1), sc = wuv.x.mul(1.75).add(floor(sr).mul(.37)), sf = vec2(fract(sc), fract(sr)), sj = min(min(sf.x, sf.x.oneMinus()).mul(1.7), min(sf.y, sf.y.oneMinus())), far = smoothstep(55, 18, length(cameraPosition.sub(positionWorld))), stone = CITY == 'jlm' ? mix(float(.93), smoothstep(.015, .06, sj).mul(.32).add(.68).mul(hash(vec2(floor(sc), floor(sr))).mul(.24).add(.86)), far) : float(1);
  const fine = texture(TEX.noise, wuv.mul(.19).add(seed.mul(5))).rgb, damp = smoothstep(1.5, 0, y.sub(fine.g.mul(1.5))), run = smoothstep(.56, .82, streak).mul(smoothstep(top.sub(5.5), top.sub(.6), y)), redo = smoothstep(.62, .66, texture(TEX.noise, wuv.mul(vec2(.043, .051)).add(seed.mul(9))).g).mul(step(.45, seed));
  const crack = smoothstep(.012, .0, abs(texture(TEX.noise, wuv.mul(.06).add(seed)).r.sub(.5))).mul(smoothstep(.5, .7, fine.b)).mul(far).mul(.3);
  const grime = mix(1, .66, damp).mul(run.mul(-.26).add(1)).mul(big.b.mul(.22).add(.86)).mul(fine.r.mul(.1).add(.95)).mul(crack.oneMinus()).mul(redo.mul(.07).add(1)), warmth = mix(vec3(1.03, 1, .95), vec3(.97, 1, 1.03), big.g);
  const wall = tint.mul(pl.r.mul(.42).add(.66)).mul(grime).mul(warmth).mul(stone), alb = mix(A.rgb.mul(dn(() => wall, () => mix(vec3(dot(wall, vec3(.33))), wall, 1.35))), A.rgb.mul(.9), own).toVar();
  m.colorNode = alb;
  const nT = vec3(M.r.mul(2).sub(1).add(pn.x.mul(.45).mul(own.oneMinus())), M.g.mul(2).sub(1).add(pn.y.mul(.45).mul(own.oneMinus())), 1);
  const nB = normalize(T.mul(nT.x).add(vec3(0, 1, 0).mul(nT.y)).add(nW.mul(nT.z)));
  m.normalNode = normalize(toView(nB));
  m.roughnessNode = mix(M.b.mul(.95), .06, glass);
  // rooms
  const isShop = ground.mul(step(2.5, flag)), on = max(step(hc.y, mix(.4, .3, step(2.5, type))), isShop), ch = hc.z;
  const warm = select(ch.lessThan(.5), vec3(1, .62, .3), select(ch.lessThan(.8), vec3(1, .8, .56), select(ch.lessThan(.93), vec3(.75, .88, 1), vec3(.45, .55, 1))));
  const rm = room(vec2(cu.mul(BW), cv.mul(select(ground.greaterThan(.5), GH, FH))), dir, vec3(BW, 3.1, 4.2), hc, 1.15);
  const cur = sin(u.mul(95)).mul(.12).add(.8).mul(.34), home = select(hc.x.greaterThan(.52), vec3(cur), rm);
  // shop interior: stocked shelves on the back wall, hit by the same view ray
  const sw = GH.mul(.86), tz = float(3.4).div(dir.z), bx = cu.mul(BW).add(dir.x.mul(tz)), by = cv.mul(GH).add(dir.y.mul(tz)), row = by.mul(2.3), it = bx.mul(mix(4, 9, hash(vec2(floor(row), seed)))).add(floor(row).mul(3.7)), ih = hash3(vec2(floor(it), floor(row).add(seed.mul(77)).add(bay.mul(9)))), hasItem = step(fract(row), ih.x.mul(.4).add(.5)).mul(step(.05, fract(it))).mul(step(.14, ih.z));
  const goods = mix(vec3(.09, .06, .04), mix(vec3(.75, .6, .42), ih, .38).mul(.34), hasItem).mul(smoothstep(.1, 1.6, by).mul(smoothstep(sw.add(.2), sw.sub(1), by)).mul(.75).add(.2)), led = smoothstep(.12, 0, abs(by.sub(sw.sub(.1)))).mul(1.6), inB = step(0, by).mul(step(by, sw));
  const front = smoothstep(.95, .8, cv.mul(GH)).mul(step(hash(vec2(floor(cu.mul(BW).mul(2.6).add(dir.x.mul(1.2))), seed.mul(7).add(bay))), .55)).mul(.75);
  const shopIn = mix(rm.mul(.8), goods.add(vec3(1, .85, .6).mul(led)), inB.mul(.85).mul(step(hash(vec2(seed.mul(3.3), floor(bay.div(3)))), .16))).mul(front.oneMinus()).mul(1.55);
  const emis = select(isShop.greaterThan(.5), shopIn, home).mul(warm).mul(on).mul(glass).mul(DAY ? mix(mix(float(.07), .42, isShop), 1, U.lit) : U.lit).mul(mix(.6, 1.25, hash(vec2(seed, fl.add(bay.mul(3))))));
  const occ = mix(float(1), .72, op).mul(reveal.mul(-.3).add(1)); m.colorNode = alb.mul(lit); m.emissiveNode = emis.add(alb.mul(cityLight(nB)).mul(occ).mul(glass.oneMinus()));
  if (DAY) { const R = V.sub(nW.mul(dot(V, nW).mul(2))), F = pow(float(1).sub(dir.z), 4).mul(.75).add(.16), sk = mix(vec3(.2, .19, .17), mix(U.hor, U.mid, smoothstep(.1, .7, R.y)), smoothstep(-.04, .1, R.y.add(hc.y.sub(.5).mul(.05)))); m.emissiveNode = m.emissiveNode.add(sk.mul(F).mul(glass).mul(U.day)); m.colorNode = mix(alb, alb.mul(U.day.mul(-.6).add(1)), glass).mul(lit); }
  return m;
}
// indoor surfaces: vertex colour x atlas, plaster on walls, tiles on floors, real lights
export function interiorMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, side: THREE.DoubleSide, alphaTest: .4 }), c = attribute('color', 'vec4'), t = texture(TEX.props, uv()), p = positionWorld, n = N.normalWorldGeometry, up = smoothstep(.9, .95, n.y), wall = smoothstep(.5, .3, abs(n.y)), w = vec2(p.x.add(p.z), p.y), pl = texture(TEX.plasterC, w.mul(.45)).r.mul(.5).add(.55), f = fract(p.xz.mul(2.5)), j = smoothstep(.0, .03, min(min(f.x, f.x.oneMinus()), min(f.y, f.y.oneMinus()))).mul(.45).add(.55), tl = hash(floor(p.xz.mul(2.5))).mul(.14).add(.9), spk = texture(TEX.noise, p.xz.mul(1.7)).r.mul(.5).add(.72);
  const alb = c.rgb.mul(t.rgb).mul(mix(float(1), pl, wall)).mul(mix(float(1), j.mul(tl).mul(spk), up)); m.colorNode = vec4(alb, t.a); m.roughnessNode = mix(float(.72), .28, up); m.emissiveNode = c.rgb.mul(t.rgb).mul(c.a.oneMinus()).mul(1.5); m.fog = false; return m;
}
// vertex-coloured props with an atlas (balconies, AC units, awnings, benches...)
export function propMaterial(o = {}) {
  const m = std({ alphaTest: o.solid ? 0 : .5, side: THREE.DoubleSide, roughness: .75, ...o.p }), c = attribute('color', 'vec4'), t = texture(TEX.props, uv());
  const pw = positionWorld, wn = abs(N.normalWorld), q = select(wn.y.greaterThan(.7), pw.xz, vec2(select(wn.x.greaterThan(wn.z), pw.z, pw.x), pw.y)), g = texture(TEX.plasterC, q.mul(.42)).r.mul(.4).add(.62).mul(texture(TEX.noise, q.mul(.09)).b.mul(.2).add(.88)).mul(texture(TEX.noise, q.mul(vec2(.13, .03))).r.mul(.16).add(.9)), alb = c.rgb.mul(t.rgb).mul(g);
  m.colorNode = vec4(alb, t.a); m.emissiveNode = alb.mul(cityLight(N.normalWorld).add(o.solid ? fieldAt(positionWorld.xz, 4).mul(.22).add(vec3(.012, .017, .032)) : vec3(0))).add(c.rgb.mul(t.rgb).mul(c.a.oneMinus()).mul(dn(() => float(2.2), () => float(.55)))); return m; // colour alpha 0 = self-lit
}
export function signMaterial() { const m = new THREE.MeshBasicNodeMaterial(), t = texture(TEX.signs, uv()).rgb, fl = attribute('flick', 'float'); const f = select(fl.greaterThan(.93), step(.2, fract(sin(floor(time.mul(11)).add(fl.mul(400))).mul(437.5))), float(1)); m.colorNode = dn(() => t.mul(t).mul(3.2).add(t.mul(.12)).mul(f.mul(.85).add(.15)), () => t.mul(.8).add(vec3(.03, .035, .045)).mul(sunVis().mul(.35).add(.65)).mul(dot(U.up, vec3(.85)))); return m; }
export function cityMat(color, rough = .7, metal = 0, extra) { const m = std({ roughness: rough, metalness: metal }), c = N.color(color); m.colorNode = c; m.emissiveNode = c.mul(cityLight(N.normalWorld)); if (extra) m.emissiveNode = m.emissiveNode.add(extra); return m; }

export function plateMaterial(t) { const m = std({ roughness: .4 }), c = texture(t, uv()).rgb; m.colorNode = c; m.emissiveNode = c.mul(cityLight()).add(c.mul(NIGHT ? .05 : 0)); return m; }
/* ---------- wet ground ---------- */
function wetSurface(m, alb, nxz, puddle, rough, gain) {
  const V = normalize(cameraPosition.sub(positionWorld)), F = pow(float(1).sub(V.y.max(0)), 5).mul(.96).add(.04);
  let e = alb.mul(cityLight(vec3(0, 1, 0)));
  const film = U.wetS.mul(gain); rough = mix(float(.9), rough, U.wetS);
  if (DAY) { const R = V.negate(), sky = mix(U.hor, U.mid, smoothstep(.05, .7, V.y)); e = e.add(sky.mul(F.mul(1.15).add(mix(.02, .1, puddle))).mul(film).mul(reflNode ? .35 : .9).mul(U.day)); if (!NIGHT && !reflNode) { m.emissiveNode = e; m.roughnessNode = rough; return; } }
  if (reflNode) {
    const dist = length(cameraPosition.sub(positionWorld)), off = nxz.mul(mix(.085, .006, puddle)).mul(clamp(float(9).div(dist.add(4)), .25, 1.2)), s = mix(.05, .004, puddle).mul(clamp(dist.div(10), .35, 1.3)), lod = mix(2.4, 0, puddle);
    let r = vec3(0); const taps = Q.taps;
    for (let i = 0; i < taps; i++) { const k = (i / (taps - 1) - .35) * 2; r = r.add(min(reflNode.sample(N.screenUV.flipX().add(off).add(vec2(0, s.mul(-k)))).level(lod).rgb, vec3(3))); }
    e = e.add(r.div(taps).mul(F.mul(1.7).add(mix(.06, .16, puddle))).mul(film));
  } else { // cheap wet look: streaks of the light map towards the viewer
    const dir = normalize(positionWorld.xz.sub(cameraPosition.xz)); let r = vec3(0); for (let i = 1; i < 5; i++) r = r.add(fieldAt(positionWorld.xz.add(dir.mul(i * 5)).add(nxz.mul(3)), 1));
    e = e.add(r.mul(.085).mul(F.mul(1.1).add(.05)).mul(mix(.6, 1.5, puddle)).mul(film));
  }
  m.emissiveNode = e; m.roughnessNode = rough;
}
// rain hitting the surface
const ripple = p => { const a = texture(TEX.noise, p.mul(.9).add(vec2(time.mul(1.7), time.mul(-1.1)))).rg, b = texture(TEX.noise, p.mul(1.3).sub(vec2(time.mul(1.3), time.mul(-1.9)))).gb; return a.sub(b).mul(1.3).mul(U.rain); };
const sdf = () => texture(TEX.sdf, mapUV(positionWorld.xz)).rgb.mul(255).sub(128).div(10);
export function asphaltMaterial() {
  const m = std({}), p = positionWorld.xz, a = texture(TEX.asphalt, p.mul(.31)).rgb, big = texture(TEX.asphalt, p.mul(.023)).b, n = texture(TEX.noise, p.mul(.019)).rgb, n2 = texture(TEX.noise, p.mul(.0063)).b, d = sdf().r.negate();
  const gut = smoothstep(.9, 0, d).mul(.3), pud = smoothstep(.68, .8, n.b.mul(.6).add(n2.mul(.4)).add(gut).add(n.g.mul(.07))).mul(U.wet).toVar();
  // wear: sealed cracks, cut-and-refilled patches, polished wheel tracks and oil, each with its own roughness
  const near = smoothstep(60, 15, length(cameraPosition.sub(positionWorld))), wob = texture(TEX.noise, p.mul(.11)).rg.sub(.5), cr = smoothstep(.02, .004, abs(texture(TEX.noise, p.mul(.043).add(wob.mul(.03))).r.sub(.5))).mul(smoothstep(.52, .66, n.g)).mul(near).toVar(), pc = floor(p.mul(vec2(.115, .16)).add(wob.mul(.12))), pf = fract(p.mul(vec2(.115, .16)).add(wob.mul(.12))), ph = hash(pc), pe = min(min(pf.x.sub(.22), float(.7).sub(pf.x)), min(pf.y.sub(.3), float(.66).sub(pf.y))), pat = smoothstep(0, .012, pe).mul(step(.86, ph)).toVar(), seam = smoothstep(.02, 0, abs(pe)).mul(step(.86, ph)).mul(near), oil = smoothstep(.71, .82, texture(TEX.noise, p.mul(.061)).g).mul(smoothstep(1.2, 2.2, d)).mul(.5);
  const lane = smoothstep(.2, 2.2, d).mul(.12).add(.88); // slightly dirtier towards the kerb
  const alb = mix(vec3(.158, .155, .152), vec3(.074, .077, .084), U.wetS).mul(a.b.mul(.55).add(.68)).mul(big.mul(.11).add(.93)).mul(lane).mul(mix(1, .8, pud)).mul(pat.mul(-.24).add(1)).mul(max(cr, seam).mul(-.55).add(1)).mul(oil.mul(-.45).add(1));
  const nxz = a.rg.mul(2).sub(1).mul(mix(1, .07, pud)).mul(pat.mul(-.35).add(1)).add(ripple(p).mul(pud.mul(.7).add(.25)));
  m.colorNode = alb; m.normalNode = normalize(toView(normalize(vec3(nxz.x, mix(2.6, 1.15, U.wetS), nxz.y)))); wetSurface(m, alb, nxz, pud, mix(.5, .34, pud), 1); m.roughnessNode = mix(m.roughnessNode, float(.66), oil.mul(U.wetS.oneMinus())).sub(a.b.sub(.5).mul(.12)).clamp(.2, .98); return m;
}
export function pavementMaterial() {
  const m = std({}), p = positionWorld.xz, s = sdf(), d = s.r, bd = s.g, gr = s.b.mul(10).add(128).div(255);
  const q = p.mul(2.5), cell = floor(q.add(vec2(step(1, fract(q.y.mul(.5)).mul(2)).mul(.5), 0))), f = fract(q.add(vec2(step(1, fract(q.y.mul(.5)).mul(2)).mul(.5), 0)));
  const jx = smoothstep(0, .05, min(f.x, f.x.oneMinus())), jy = smoothstep(0, .05, min(f.y, f.y.oneMinus())), joint = jx.mul(jy), fade = smoothstep(28, 8, length(cameraPosition.sub(positionWorld)));
  const n = texture(TEX.noise, p.mul(.027)).rgb, c = texture(TEX.concreteC, p.mul(.5)).r, fine = texture(TEX.noise, p.mul(.41)).rgb;
  const yard = smoothstep(5.2, 5.8, d.add(n.b.sub(.5).mul(.4))), tone = hash(cell).mul(.16).add(.9).mul(step(.955, hash(cell.add(19.3))).mul(-.2).add(1));
  const pave = vec3(.46, .44, .4).mul(tone).mul(mix(1, joint.mul(.6).add(.4), fade)), soil = mix(vec3(.27, .255, .23), vec3(.2, .2, .165), smoothstep(.3, .8, n.b)).mul(mix(1, joint.mul(.4).add(.6), fade)), g1 = texture(TEX.noise, p.mul(1.9)).rgb, g2 = texture(TEX.noise, p.mul(vec2(5.3, 4.1))).g, grass = mix(vec3(.05, .072, .022), vec3(.115, .135, .05), g1.g.mul(.6).add(n.b.mul(.4))).mul(g2.mul(.9).mul(fade).add(g1.r.mul(.5)).add(.45)).mul(mix(vec3(1), vec3(1.35, 1.12, .75), smoothstep(.55, .75, n.r)));
  const base = mix(mix(pave, soil, yard), grass, smoothstep(.45, .6, gr)).mul(c.mul(.4).add(.62)).mul(smoothstep(-.4, 1.6, bd).mul(.45).add(.55)).mul(n.r.mul(.12).add(.9));
  const soft = max(yard.mul(.8), smoothstep(.45, .6, gr)), pud = smoothstep(.74, .84, n.b.add(n.g.mul(.08))).mul(soft.oneMinus()).mul(U.wet);
  const alb = base.mul(mix(float(.95), mix(.66, .52, pud), U.wetS)), nx = joint.oneMinus().mul(fade).mul(.35), tilt = vec2(hash(cell.add(3.1)), hash(cell.add(7.7))).sub(.5).mul(.075).mul(fade).mul(yard.oneMinus()), nxz = tilt.add(fine.rg.sub(.5).mul(.35)).add(nx.mul(f.sub(.5))).mul(pud.mul(.9).oneMinus());
  m.colorNode = alb; m.normalNode = normalize(toView(normalize(vec3(nxz.x, 1, nxz.y)))); wetSurface(m, alb, nxz, pud, mix(mix(.5, .9, soft), .34, pud), soft.mul(-.8).add(.8)); m.roughnessNode = m.roughnessNode.sub(hash(cell.add(5.5)).mul(.22).mul(fade).mul(soft.oneMinus()).mul(joint)).clamp(.25, 1); return m;
}
export function pathMaterial() { // coloured asphalt of the bicycle paths
  const m = std({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), p = positionWorld.xz, a = texture(TEX.asphalt, p.mul(.55)).rgb, n = texture(TEX.noise, p.mul(.07)).rgb, c = attribute('color', 'vec3');
  const alb = c.mul(a.b.mul(.5).add(.72)).mul(n.b.mul(.28).add(.86)).mul(mix(1.12, .72, U.wetS)), nxz = a.rg.mul(2).sub(1).mul(.7); m.colorNode = alb; m.normalNode = normalize(toView(normalize(vec3(nxz.x, 1.2, nxz.y)))); wetSurface(m, alb, nxz, n.r.mul(.2), float(.5), .55); return m; }
export function seaMaterial() { // open water: a few travelling waves, sky mirrored at grazing angles
  const m = std({ roughness: .2 }), p = positionWorld.xz, t = time, w = (x, y, k, s) => N.cos(p.x.mul(x).add(p.y.mul(y)).mul(k).add(t.mul(s))), far = N.length(positionWorld.sub(cameraPosition)), soft = smoothstep(260, 20, far).mul(.8).add(.2), gx = w(.8, .6, .55, .9).mul(.05).add(w(-.5, .86, 1.3, 1.6).mul(.05)).add(w(.95, -.3, 3.1, 2.7).mul(.04)), gz = w(.6, .8, .7, 1.1).mul(.05).add(w(.3, -.95, 1.7, 1.9).mul(.05)).add(w(-.7, .7, 2.6, 2.4).mul(.04)), n = normalize(vec3(gx.mul(soft), 1, gz.mul(soft))), V = normalize(cameraPosition.sub(positionWorld)), nv = max(dot(n, V), .02), fr = pow(float(1).sub(nv), 5).mul(.96).add(.04), R = n.mul(dot(V, n).mul(2)).sub(V), up = max(R.y, 0), sky = mix(U.hor, mix(U.mid, U.top, smoothstep(.2, .9, up)), smoothstep(0, .35, up)), sun = pow(max(dot(R, U.sun), 0), 180).mul(3), deep = vec3(.012, .15, .22);
  m.colorNode = vec3(0); m.emissiveNode = deep.mul(cityLight(n)).mul(1.4).add(sky.mul(fr).mul(mix(.22, .7, U.day))).add(U.sunC.mul(sun).mul(U.day)).add(vec3(.004, .007, .012)); return m; }
export function sandMaterial() { const m = std({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 1 }), p = positionWorld.xz, n = texture(TEX.noise, p.mul(.09)).rgb, f = texture(TEX.asphalt, p.mul(.4)).b, a = vec3(.56, .45, .29).mul(n.r.mul(.22).add(f.mul(.3)).add(.68)); m.colorNode = a; m.emissiveNode = a.mul(cityLight(N.normalWorld)); return m; }
export function curbMaterial() { // uv.x = metres along, uv.y = kind: 0 plain, 1 blue/white, 2 red/white
  const m = std({ roughness: .4 }), k = uv().y, s = step(.5, fract(uv().x.mul(.5))), nr = texture(TEX.noise, positionWorld.xz.mul(.2)).rgb;
  const paint = mix(vec3(.62), select(k.greaterThan(1.5), vec3(.42, .04, .03), vec3(.03, .12, .42)), s), alb = select(k.greaterThan(.5), paint, vec3(.33, .32, .3)).mul(nr.b.mul(.7).add(.5)).mul(smoothstep(.25, .5, nr.r.add(nr.g).mul(.5)).mul(.4).add(.6));
  m.colorNode = alb; m.emissiveNode = alb.mul(cityLight(N.normalWorld)); return m;
}
export function markingMaterial() {
  const m = std({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), p = positionWorld.xz, a = texture(TEX.asphalt, p.mul(.31)).rgb, n = texture(TEX.noise, p.mul(.11)).rgb, c = attribute('color', 'vec3');
  const wear = smoothstep(.2, .5, a.b.mul(.6).add(n.b.mul(.5))).mul(.45).add(.5), alb = c.mul(mix(.72, .95, U.wetS));
  m.colorNode = alb; m.opacityNode = wear; wetSurface(m, alb, a.rg.mul(2).sub(1), n.b.mul(.35), float(.35), .75); return m;
}

/* ---------- vegetation ---------- */
// gusts travel across the city; everything on a tree leans together, leaves also flutter
const sway = () => { const p = N.positionLocal, r = N.modelWorldMatrix.mul(vec4(p, 1)).xz, g = sin(time.mul(.55).add(r.x.mul(.045)).add(r.y.mul(.03))).mul(.5).add(.6).add(U.rain.mul(.8)).add(U.wind.mul(2.4)), k = pow(max(p.y.sub(1.4), 0).div(8), 1.5).mul(g); return vec3(sin(time.mul(1.15).add(r.x.mul(.21))).mul(.09).add(.06), 0, sin(time.mul(.93).add(r.y.mul(.23))).mul(.08)).mul(k); };
export function leafMaterial() {
  const m = std({ alphaTest: .4, side: THREE.DoubleSide, roughness: .5 }), t = texture(TEX.leaf, uv()), c = attribute('color', 'vec3'), p = positionWorld, n = N.normalWorld, V = normalize(cameraPosition.sub(p));
  const raw = t.rgb.mul(c), lum = dot(raw, vec3(.3, .6, .1)), alb = mix(vec3(lum), raw, .86).mul(vec3(.8, .72, .62)), f = fieldAt(p.xz, 2).mul(exp(max(p.y.sub(5), 0).mul(-.2))), l = N.positionLocal, inner = c.g.mul(1.1).sub(.12).clamp(.18, 1);
  m.positionNode = l.add(sway()).add(vec3(sin(time.mul(4.3).add(l.y.mul(3.1)).add(l.x.mul(2.3))), sin(time.mul(5.1).add(l.z.mul(2.7))), sin(time.mul(3.7).add(l.x.mul(2.9)))).mul(U.rain.mul(.012).add(.011)));
  const ne = alb.mul(f.mul(n.y.mul(-.3).add(.75)).mul(1.15).add(vec3(.008, .011, .018))); m.colorNode = vec4(alb, t.a); m.emissiveNode = ne;
  if (DAY) { const thru = pow(max(dot(V.negate(), U.sun), 0), 3).mul(.09).add(.028); m.colorNode = vec4(alb.mul(inner), t.a); m.emissiveNode = dn(() => ne, () => alb.mul(skyLight(n).mul(inner).mul(1.05)).add(alb.mul(vec3(1.15, 1.25, .45)).mul(U.sunC).mul(thru).mul(inner).mul(smoothstep(2, 6, p.y)).mul(sunVis()))); }
  m.envMapIntensity = .3; return m;
}
export function barkMaterial() { const m = std({ roughness: .85 }), c = attribute('color', 'vec4'), t = texture(TEX.barkC, uv()).rgb.mul(.8).mul(c.rgb); m.positionNode = N.positionLocal.add(sway()); m.colorNode = t; m.normalNode = normalMap(texture(TEX.barkN, uv())); m.emissiveNode = t.mul(cityLight(N.normalWorld)); return m; }

/* ---------- vehicles: one draw per model; vertex colour alpha*255 = part id ---------- */
// what a polished surface sees: sky above, a sunlit or lamplit street front near the horizon, asphalt below
const streetEnv = R => { const wall = texture(TEX.noise, vec2(N.atan(R.z, R.x).mul(.8).add(positionWorld.x.add(positionWorld.z).mul(.013)), R.y.mul(1.1))).rg, top = wall.r.mul(.3).add(.12);
  const day = () => mix(mix(vec3(.17, .165, .155), mix(vec3(.34, .32, .29), vec3(.12, .13, .15), smoothstep(.25, .8, wall.g)).mul(U.up.y.mul(2.2)), smoothstep(-.03, .03, R.y)), mix(U.hor, U.mid, smoothstep(.15, .85, R.y)).mul(1.15).add(U.sunC.mul(pow(max(dot(R, U.sun), 0), 60)).mul(.25)), smoothstep(top, top.add(.09), R.y));
  const night = () => fieldAt(positionWorld.xz.add(R.xz.mul(7)), 2).mul(smoothstep(-.6, .5, R.y)).mul(smoothstep(.95, .2, R.y).mul(.7).add(.3)).mul(wall.r.mul(.9).add(.55)); return dn(night, day); };
export function vehicleMaterial() {
  const m = std({ side: THREE.DoubleSide }), c = attribute('color', 'vec4'), id = floor(c.a.mul(255).add(.5)), is = (a, b = a) => step(a - .5, id).mul(step(id, b + .5));
  const inst = varying(attribute('itint', 'vec4'));
  { // wheels roll and the front pair steers: offset from the hub, rotated, added along the car's own axes
    const w = attribute('whl', 'vec3'), S = attribute('ispin', 'vec4'), me = step(5, S.y), l = positionGeometry, on = step(.01, abs(w.z)), rear = step(5, abs(w.z)), hx = w.z.sub(N.sign(w.z).mul(10).mul(rear)), ang = S.x.add(U.pod.mul(me)).div(max(w.x, .2)), st = mix(S.y, U.pst, me).mul(rear.oneMinus()), y = l.y.sub(w.x), z = l.z.sub(w.y), x = l.x.sub(hx), ca = N.cos(ang), sa = sin(ang), y1 = y.mul(ca).sub(z.mul(sa)), z1 = y.mul(sa).add(z.mul(ca)), cs = N.cos(st), ss = sin(st), dx = x.mul(cs).sub(z1.mul(ss)).sub(x), dz = z1.mul(cs).add(x.mul(ss)).sub(z);
    m.positionNode = N.positionLocal.add(vec3(S.w.mul(dx).add(S.z.mul(dz)), y1.sub(y), S.w.mul(dz).sub(S.z.mul(dx))).mul(on)); }
  const paint = is(1), glass = is(2), chrome = is(3), head = is(4), tail = is(5), br = is(6), bb = is(7), plate = is(8), sign = is(10), ind = is(11), cabin = is(12), ly = varying(positionGeometry.y);
  const dust = texture(TEX.noise, varying(positionGeometry.zy).mul(.55)).b, grime = smoothstep(.85, .2, ly).mul(dust.mul(.7).add(.2)).mul(paint.mul(.55).add(.1));
  const vc = pow(c.rgb, vec3(2.2)), base = mix(mix(mix(vc, inst.rgb, paint), vec3(.014, .017, .02), glass.add(cabin).min(1)), vec3(.2, .18, .15), grime).toVar();
  const nW = N.normalWorld, V = normalize(cameraPosition.sub(positionWorld)), ndv = max(dot(nW, V), 0), fr = pow(float(1).sub(ndv), 5), R = nW.mul(dot(V, nW).mul(2)).sub(V);
  const flake = paint.mul(smoothstep(.02, .2, dot(inst.rgb, vec3(.33))).oneMinus().mul(.35).add(.65)), cloth = mix(float(1), pow(ndv, 1.4).mul(.35).add(.72), flake); // paint darkens slightly at grazing angles
  const col = mix(base.mul(cloth), vec3(.62, .5, .06), plate); m.colorNode = col; m.metalnessNode = chrome.mul(.85); m.roughnessNode = mix(mix(mix(.8, .24, paint), .05, glass.add(cabin).min(1)), .22, chrome).add(grime.mul(.4));
  const L = inst.a, drive = step(.5, L), fl = step(1.5, L).mul(step(0, sin(time.mul(17)))), fl2 = step(1.5, L).mul(step(sin(time.mul(17)), 0));
  const spec = paint.mul(fr.mul(.85).add(.05)).mul(grime.oneMinus()).add(glass.add(cabin).mul(fr.mul(.8).add(.1))).add(chrome.mul(.55)).add(max(head, tail).mul(.1)), ao = smoothstep(0, .55, ly).mul(.62).add(.38);
  m.emissiveNode = col.mul(chrome.mul(-.7).add(1)).mul(cityLight(nW)).mul(ao).add(streetEnv(R).mul(spec).mul(ao))
    .add(vec3(1, .93, .8).mul(head).mul(dn(() => drive.mul(5), () => drive.mul(.5).add(.12)))).add(vec3(1, .03, .015).mul(tail).mul(dn(() => drive.mul(2.2).add(.03), () => float(.2)))).add(vec3(1, .02, .02).mul(br).mul(fl.mul(9).add(.1))).add(vec3(.05, .15, 1).mul(bb).mul(fl2.mul(10).add(.1))).add(vec3(1, .55, .1).mul(sign).mul(dn(() => float(1.6), () => float(.5)))).add(vec3(.5, .15, 0).mul(ind).mul(.1)).add(vec3(1, .88, .66).mul(cabin).mul(c.r).mul(dn(() => float(.85), () => float(.06))));
  return m;
}
// people: keep the glTF textures but light them like everything else
export const overTint = () => uniform(new THREE.Vector4(0, 0, 0, 0));
export function decalMaterial(t) { const m = std({ roughness: .5, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), c = texture(t, uv()); m.colorNode = c; m.emissiveNode = c.rgb.mul(cityLight(N.normalWorld)); return m; }
export function personMaterial(src, tint, over) {
  const m = std({ roughness: Math.max(.45, src.roughness ?? .8), side: src.side, alphaTest: src.alphaTest || (src.transparent ? .4 : 0) }), b = src.map ? texture(src.map, uv(src.map.channel || 0)) : vec4(1), c = N.color(src.color).mul(tint || 1), a0 = b.rgb.mul(c), alb = over ? mix(a0, over.xyz.mul(dot(a0, vec3(.8)).add(.75)), over.w) : a0;
  m.colorNode = vec4(alb, src.map ? b.a : 1); if (src.normalMap && Q.high) m.normalNode = normalMap(texture(src.normalMap, uv()));
  const V = normalize(cameraPosition.sub(positionWorld)), rim = pow(float(1).sub(max(dot(N.normalWorld, V), 0)), 3); m.emissiveNode = alb.mul(cityLight(N.normalWorld)).mul(1.1).add(fieldAt(positionWorld.xz, 2).mul(rim).mul(.1)); return m;
}

/* ---------- additive light sprites and ground light pools ---------- */
export function glowSprites(cap, { flat, map, size = 1 } = {}) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); for (const a of [A, C]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('ipos', A); g.setAttribute('icol', C); g.instanceCount = 0;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }), P = attribute('ipos', 'vec4'), K = attribute('icol', 'vec4'), t = texture(map, uv()).r;
  let w;
  if (flat) { const s = sin(K.a), c = N.cos(K.a), l = positionGeometry.xy.mul(vec2(P.w, P.w.mul(1.9))), z = l.y.add(P.w.mul(1.9)); w = vec3(P.x.add(l.x.mul(c)).add(z.mul(s)), P.y, P.z.sub(l.x.mul(s)).add(z.mul(c))); m.polygonOffset = true; m.polygonOffsetFactor = -6; m.polygonOffsetUnits = -6; m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(HL.lift(w), 1)); }
  else m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(HL.lift(P.xyz), 1)).add(vec4(positionGeometry.xy.mul(P.w).mul(size), .25, 0)));
  const cw = varying(flat ? w : P.xyz), fade = exp(length(cw.sub(cameraPosition)).mul(-.0065)); m.colorNode = varying(K.rgb).mul(t).mul(fade);
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; let n = 0;
  mesh.begin = () => { n = 0; }; mesh.add1 = (x, y, z, s, r, gg, b, a = 0) => { if (n >= cap) return; A.array.set([x, y, z, s], n * 4); C.array.set([r, gg, b, a], n * 4); n++; }; mesh.end = () => { g.instanceCount = n; mesh.visible = n > 0; A.needsUpdate = C.needsUpdate = true; };
  return mesh;
}
export function skyMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }), d = normalize(positionGeometry), h = max(d.y, 0);
  const night = () => { const n = texture(TEX.noise, d.xz.div(h.add(.18)).mul(.09)).b, n2 = texture(TEX.noise, d.xz.div(h.add(.18)).mul(.27)).g, cloud = smoothstep(.36, .82, n.mul(.75).add(n2.mul(.25))), g = exp(h.mul(-5.5)); return mix(vec3(.007, .01, .022), vec3(.075, .058, .062), g).add(vec3(.03, .024, .028).mul(cloud).mul(exp(h.mul(-1.6)))); };
  const day = () => {
    const q = d.xz.div(h.add(.16)), dr = vec2(time.mul(.0012), 0), w1 = texture(TEX.noise, q.mul(.11).add(dr)).rg.sub(.5).mul(.16), qw = q.add(w1.mul(2)), n = texture(TEX.noise, qw.mul(.06).add(dr)).b, n2 = texture(TEX.noise, qw.mul(.19).add(dr.mul(1.6))).g, n3 = texture(TEX.noise, qw.mul(.53)).b.mul(.6).add(texture(TEX.noise, qw.mul(1.37)).g.mul(.4)), s = max(dot(d, U.sun), 0), az = max(dot(normalize(d.xz.add(1e-4)), normalize(U.sun.xz)), 0);
    const low = exp(h.mul(-6.5)), base = mix(mix(U.mid, U.top, smoothstep(.15, .85, h)), U.hor, low.mul(mix(float(1), az.mul(.75).add(.25), U.glow))), dens = n.mul(.52).add(n2.mul(.28)).add(n3.mul(.24)), cov = U.over.mul(.42), cl = smoothstep(float(.535).sub(cov), float(.8).sub(cov), dens).mul(smoothstep(.02, .16, h)), lit = mix(vec3(1.12, 1.1, 1.06), vec3(1.25, .56, .3), U.glow), shade = mix(lit, U.mid.mul(.55).add(U.up.mul(.95)), max(smoothstep(.6, .86, dens), U.over.mul(.85)));
    return mix(base, shade, cl.mul(.85)).add(vec3(1, .5, .2).mul(pow(s, 5).mul(.55).mul(U.glow))).add(U.sunC.mul(.2).mul(pow(s, 9).mul(.16).add(pow(s, 90).mul(.35)).add(smoothstep(.9994, .9998, s).mul(14)).mul(cl.mul(-.6).add(1))));
  };
  const nF = () => mix(night(), vec3(.07, .066, .068), U.fog.mul(exp(h.mul(-1.2)).mul(.25).add(.72))), dF = () => mix(day(), U.hor, U.fog.mul(.97)); m.flat = true; m.colorNode = dn(nF, dF).add(vec3(.5, .56, .78).mul(U.flash).mul(h.mul(.7).add(.35))); return m;
}

/* ---------- procedural instancing: thousands of blades and leaves placed by the GPU around the viewer ---------- */
// every instance owns one spot in a square that repeats across the city; the vertex shader decides from the map what grows there
export function scatter(kind, n, R, lift) {
  const g = new THREE.InstancedBufferGeometry(), P = [], C = [], I = [], grass = kind == 'grass'; if (grass) for (let b = 0; b < 5; b++) { const a = b * 2.4, r = .02 + b * .017, x = Math.cos(a) * r, z = Math.sin(a) * r, dx = Math.cos(a + 1.3), dz = Math.sin(a + 1.3), lx = Math.cos(a) * .07, lz = Math.sin(a) * .07, o = P.length / 3, h = .7 + (b * 37 % 10) / 22; for (const [w, y, l] of [[.009, 0, 0], [.007, .5, .35], [0, 1, 1]]) for (const s of w ? [-1, 1] : [0]) { P.push(x + dx * w * s + lx * l, y * h, z + dz * w * s + lz * l); C.push(y); } I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4); }
  else { for (const [x, z, y] of [[0, -.045, 0], [.022, -.01, .008], [.018, .02, .006], [0, .05, .002], [-.018, .02, .009], [-.022, -.01, .005]]) { P.push(x, y, z); C.push(.5); } I.push(0, 1, 5, 1, 2, 5, 2, 4, 5, 2, 3, 4); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I); const S = new Float32Array(n * 4); for (let i = 0; i < S.length; i++) S[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(S, 4)); g.instanceCount = n;
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), s = attribute('seed', 'vec4'), tip = attribute('tip', 'float'), D = R * 2, drift = grass ? vec2(0) : U.blow.mul(s.w.mul(.7).add(.3)), base = s.xy.mul(D).add(drift), xz = fract(base.sub(cameraPosition.xz).div(D)).sub(.5).mul(D).add(cameraPosition.xz), d = texture(TEX.sdf, mapUV(xz)).level(0).rgb, green = d.b, pd = d.r.mul(255).sub(128).div(10), bd = d.g.mul(255).sub(128).div(10), n1 = texture(TEX.noise, xz.mul(.021)).level(0).rgb;
  const here = grass ? step(.6, green).mul(step(.4, bd)) : step(.25, bd).mul(step(hash(vec2(s.z, 7)), n1.r.mul(.9).add(smoothstep(1.4, 0, abs(pd)).mul(.7)))), dist = length(xz.sub(cameraPosition.xz)), fade = smoothstep(R, R * .7, dist), k = here.mul(fade), a = s.z.mul(6.283).add(grass ? float(0) : time.mul(U.wind).mul(s.w.mul(3))), ca = N.cos(a), sa = sin(a), l = positionGeometry, h = grass ? s.w.mul(.1).add(.075).mul(n1.g.mul(.7).add(.65)) : float(1), sz = grass ? s.w.mul(.5).add(1.1) : s.w.mul(.7).add(.75);
  const hop = grass ? float(0) : abs(sin(time.mul(s.w.mul(2).add(1.5)).add(s.z.mul(40)))).mul(U.wind).mul(s.w).mul(.55), gust = sin(time.mul(1.7).add(xz.x.mul(.5)).add(xz.y.mul(.35))).mul(.5).add(.6), bend = grass ? gust.mul(tip).mul(tip).mul(U.wind.mul(.075).add(.018)) : float(0), y0 = grass ? float(.135) : mix(float(.022), .155, step(0, pd)), w = vec3(xz.x.add(l.x.mul(ca).sub(l.z.mul(sa)).mul(sz).mul(k)).add(bend), y0.add(l.y.mul(h).mul(k)).add(hop), xz.y.add(l.x.mul(sa).add(l.z.mul(ca)).mul(sz).mul(k)));
  m.vertexNode = select(k.lessThan(.02), vec4(0, 0, -2, 1), cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(lift(w), 1)));
  const col = varying(grass ? mix(vec3(.035, .055, .016), mix(vec3(.13, .17, .05), vec3(.2, .17, .07), n1.b.mul(s.w)), tip) : mix(vec3(.2, .11, .035), mix(vec3(.28, .2, .05), vec3(.1, .13, .035), s.w), s.z)), wv = varying(w), sh = DAY ? (() => { const t = texture(TEX.shade, mapUV(wv.xz)); const c = texture(TEX.canopy, mapUV(wv.xz.add(U.sun.xz.div(max(U.sun.y, .22)).mul(4.6)))).r; return smoothstep(-.7, .7, wv.y.sub(mix(t.r, t.g, U.mixS).mul(80))).mul(c.mul(-.75).add(1)); })() : float(0);
  m.colorNode = col.mul(dn(() => fieldAt(wv.xz, 1).mul(1.1).add(vec3(.012, .016, .026)), () => U.up.mul(.95).add(U.sunC.mul(sh).mul(max(U.sun.y, 0).mul(.22).add(.06))))).mul(U.wetS.mul(-.22).add(1)); m.fog = false;
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(1); o.renderOrder = 1; return o;
}
/* ---------- light cones under the street lamps ---------- */
export function lampCones(cap) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), K = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); g.setAttribute('ipos', A); g.setAttribute('icol', K); g.instanceCount = 0;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }), P = attribute('ipos', 'vec4'), l = positionGeometry, e = P.xz.sub(cameraPosition.xz), D = length(e), r = vec2(e.y.negate(), e.x).div(max(D, .01)), wd = mix(float(3.4), .22, l.y), w = vec3(P.x.add(r.x.mul(l.x).mul(wd)), l.y.mul(P.y), P.z.add(r.y.mul(l.x).mul(wd))), near = varying(smoothstep(2.5, 9, D).mul(exp(D.mul(-.012)))); m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(HL.lift(w), 1));
  const q = varying(vec2(l.x.mul(wd), l.y)), wv = varying(w), hw = mix(float(3.4), .22, q.y), x = abs(q.x).div(hw), body = pow(max(float(1).sub(x.mul(x)), 0), 1.6), fall = pow(q.y, 1.7).mul(.85).add(.05).mul(smoothstep(0, .14, q.y)), dust = texture(TEX.noise, wv.xz.add(wv.zy.mul(.5)).mul(.11).add(vec2(time.mul(.012), time.mul(.008)))).b.mul(.7).add(.55);
  m.colorNode = varying(attribute('icol', 'vec3')).mul(body).mul(fall).mul(dust).mul(near).mul(U.field).mul(U.fog.mul(1.5).add(U.rain.mul(.9)).add(.62)); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; o.layers.set(1); o.visible = false;
  o.set = L => { let n = 0; for (const [x, z, h, c] of L) { if (n >= cap) break; A.array.set([x, h, z, 0], n * 4); K.array.set(c, n * 3); n++; } g.instanceCount = n; o.visible = n > 0; A.needsUpdate = K.needsUpdate = true; }; return o;
}
