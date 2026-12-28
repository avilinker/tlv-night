// Clock, sun, street-light switching and weather. Drives the uniforms that every material shares.
import * as THREE from 'three';
import * as N from 'three/tsl';
import * as M from './materials.js';
const { vec3, vec4, float, attribute, uv, fract, time, cameraPosition, cameraViewMatrix, cameraProjectionMatrix, positionGeometry, varying, normalize, smoothstep } = N;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const DAYC = { top: [.085, .235, .6], mid: [.24, .46, .82], hor: [.56, .69, .84], up: [.34, .385, .46], dn: [.19, .17, .145] }, DUSK = { top: [.07, .13, .34], mid: [.36, .3, .42], hor: [.98, .5, .24], up: [.25, .22, .28], dn: [.16, .11, .085] }, GREY = { top: [.17, .195, .23], mid: [.25, .28, .32], hor: [.35, .385, .42], up: [.245, .265, .29], dn: [.13, .125, .115] };
export class Sky {
  constructor(mode, wx, Q, scene, world, player, sun, bloom) {
    Object.assign(this, { mode, wx, Q, scene, w: world, p: player, sun, bloom }); this.rain = 0; this.wet = mode == 'day' ? 0 : 1; this.wt = wx == 'rain' ? 1e9 : 70 + Math.random() * 60; this.on = wx == 'rain'; if (this.on) { this.rain = 1; this.wet = 1; }
    this.mesh = this.drops(Q.high ? 2200 : 900); scene.add(this.mesh);
  }
  drops(n) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }), s = attribute('seed', 'vec4'), B = vec3(26, 15, 26), v = vec3(-1.2, s.w.mul(4).add(11).negate(), .8), q = fract(s.xyz.add(v.mul(time).div(B)).sub(cameraPosition.div(B))).sub(.5).mul(B).add(cameraPosition), view = normalize(q.sub(cameraPosition)), side = normalize(N.cross(v, view)), w = q.add(side.mul(positionGeometry.x).mul(.011)).add(normalize(v).mul(positionGeometry.y).mul(-.62)); m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(w, 1)); const c = varying(M.fieldAt(q.xz, 2).mul(.9).add(vec3(.055, .06, .08)).add(M.U.up.mul(M.U.day).mul(1.5))), d = varying(N.length(q.sub(cameraPosition))); m.colorNode = c; m.opacityNode = float(.46).mul(uv().y.oneMinus()).mul(smoothstep(.6, 2.2, d)).mul(M.U.rain); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; o.layers.set(1); o.visible = false; return o; }
  // hour of day → sun, sky, lamps
  setClock(h) {
    const U = M.U, cyc = this.mode == 'cycle', hh = this.mode == 'day' ? 0 : ((h % 24) + 24) % 24; let S, el, day, lamp;
    if (this.mode == 'day') { S = [-.46, .92, .34]; const l = Math.hypot(...S); S = S.map(v => v / l); el = 58; day = 1; lamp = 0; }
    else if (!cyc) { S = [0, 1, .01]; el = -30; day = 0; lamp = 1; }
    else { const a = Math.PI * (hh - 6) / 12; el = 62 * Math.sin(a); const e = Math.max(el, 2.5) * Math.PI / 180, c = Math.cos(e); S = [Math.cos(a) * c, Math.sin(e), Math.max(.06, Math.abs(Math.sin(a))) * c]; const l = Math.hypot(...S); S = S.map(v => v / l); day = ss(-8, 7, el); lamp = 1 - ss(-1, 7, el); }
    this.el = el; this.day = day; this.lamp = lamp; const ov = this.rain, k = ss(3, 26, el), P = {}; for (const n of ['top', 'mid', 'hor', 'up', 'dn']) P[n] = mix(mix(DUSK[n], DAYC[n], k), GREY[n].map(v => v * (.45 + .55 * k)), ov * .85);
    U.top.value.set(...P.top); U.mid.value.set(...P.mid); U.hor.value.set(...P.hor); U.up.value.set(...P.up); U.dn.value.set(...P.dn); U.day.value = day; U.field.value = U.lit.value = lamp; U.over.value = ov; U.sun.value.set(...S); M.SUN.splice(0, 3, ...S);
    const I = el > -30 ? 4.9 * ss(-1, 10, el) * (1 - ov * .88) : 0, C = mix([1, .42, .14], [1, .925, .8], ss(2, 24, el)); U.sunC.value.set(C[0] * I, C[1] * I, C[2] * I); U.glow.value = cyc ? ss(-9, 1, el) * (1 - ss(6, 24, el)) * (1 - ov * .7) : 0;
    if (M.DAY) this.scene.environmentIntensity = .04 + .26 * day * (1 - ov * .3); if (this.bloom) { this.bloom.strength.value = .42 + (.16 - .42) * day; this.bloom.threshold.value = .85 + (1.5 - .85) * day; } if (cyc) { this.p.light.intensity = this.p.sp.light * lamp; }
  }
  update(dt, h, cam) {
    if (this.wx == 'auto') { this.wt -= dt; if (this.wt < 0) { this.on = !this.on; this.wt = this.on ? 70 + Math.random() * 60 : 110 + Math.random() * 130; this.changed?.(this.on); } } else this.on = this.wx == 'rain';
    this.rain += Math.max(-dt / 14, Math.min(dt / 9, (this.on ? 1 : 0) - this.rain)); const base = (this.lamp ?? 1) * .92, tg = Math.max(base, this.rain); this.wet += Math.max(-dt / 70, Math.min(dt / 14, tg - this.wet)); M.U.wetS.value = this.wet; M.U.wet.value = this.wet; M.U.rain.value = this.rain; this.mesh.visible = this.rain > .02;
    this.setClock(h); if (this.mode == 'cycle' && this.el > -2) this.w.stepShade(dt);
  }
}
