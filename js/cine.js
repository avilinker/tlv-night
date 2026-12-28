// Cinematic director: a cycle of film-style shots around the self-riding scooter.
import * as THREE from 'three';
const sm = t => t * t * (3 - 2 * t);
export class Cine {
  constructor(world, player) { this.w = world; this.p = player; this.i = -1; this.t = 0; this.L = new THREE.Vector3(); this.P = new THREE.Vector3(); }
  clear(x, z, m = 1) { return this.w.sample(x, z).bd > m; }
  next(cam) { const p = this.p; this.i = (this.i + 1) % 7; this.t = 0; this.first = true; this.side = -this.side || 1; this.dur = [6.5, 5.5, 6, 5.5, 7, 4.5, 6][this.i]; if (this.i == 2 || this.i == 6) { const q = this.i == 2 ? 26 : 34; for (const o of [3.2, -3.2, 1.6, 0]) { this.S = [p.x + p.fx * q - p.fz * o, p.z + p.fz * q + p.fx * o]; if (this.clear(...this.S, .8) && !p.t.hit(this.S[0], this.S[1], .9)) break; } } }
  update(cam, dt, tall) { const p = this.p; this.t += dt; if (this.i < 0 || this.t > (this.dur ?? 0)) this.next(cam); const t = this.t / this.dur, e = sm(Math.min(1, t)), f = [p.fx, p.fz], r = [-p.fz, p.fx], s = this.side, c = p.sp.cs || 1, at = (a, b, y) => this.P.set(p.x + f[0] * a * c + r[0] * b * c, y * (c > 1 ? 1.2 : 1), p.z + f[1] * a * c + r[1] * b * c), lk = (a, b, y) => this.L.set(p.x + f[0] * a + r[0] * b, y, p.z + f[1] * a + r[1] * b); let fov = 40, k = 5, roll = 0;
    switch (this.i) {
      case 0: at(-4.4 + e * .8, 1.1 * s, .7 + e * .5); lk(6, 0, 1.15); fov = 46; roll = -p.lean * .2; break; // low chase
      case 1: at(1.6 - e * 2.6, 2.7 * s, 1.05); lk(.1, 0, 1.0); fov = 42; break; // tracking alongside
      case 2: this.P.set(this.S[0], .55, this.S[1]); lk(0, 0, 1.0); fov = 30 + e * 8; k = 60; break; // roadside pass-by
      case 3: at(5.4 - e * 1.6, .7 * s, 1.0 + e * .4); lk(-1, 0, 1.2); fov = 38; break; // leading, face on
      case 4: { const a = p.a + Math.PI + (e - .5) * 1.5 * s, R = 17 - e * 4; this.P.set(p.x + Math.sin(a) * R, 11 + (1 - e) * 13, p.z + Math.cos(a) * R); lk(5, 0, 1); fov = 48; break; } // crane
      case 5: at(-2.5 + e * .7, 1.25 * s, .34); lk(1.6, 0, .8); fov = 46; roll = -p.lean * .4; break; // wheel height
      case 6: this.P.set(this.S[0], 1.7 + e * 2.2, this.S[1]); lk(0, 0, 1.2); fov = 24 + e * 6; k = 60; break; // long lens
    }
    if (this.i != 4) { for (let q = 0; q < 6 && !this.clear(this.P.x, this.P.z, .5); q++) { this.P.x += (p.x - this.P.x) * .25; this.P.z += (p.z - this.P.z) * .25; } } if (tall) fov *= 1.22; if (this.first) { cam.position.copy(this.P); this.lk = this.L.clone(); this.first = false; } else { const g = 1 - Math.exp(-dt * k * 1.6); cam.position.lerp(this.P, g); this.lk.lerp(this.L, 1 - Math.exp(-dt * 10)); } const h = Math.sin(performance.now() * .0011) * .012; cam.up.set(0, 1, 0); cam.lookAt(this.lk.x + h, this.lk.y + h * .6, this.lk.z); cam.rotateZ(roll); if (cam.fov != fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
}
