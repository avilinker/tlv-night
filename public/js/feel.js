// Traces of the ride: rubber on the asphalt, and the knock of a kerb.
import * as THREE from 'three';
export class Feel {
  constructor(P, scene, snd, OP) {
    const n = this.n = 170, c = document.createElement('canvas'); c.width = 32; c.height = 8; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.3, 'rgba(0,0,0,.9)'); g.addColorStop(.7, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 8);
    const m = this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), n); m.frustumCulled = false; m.count = 0; m.layers.set(1); m.renderOrder = 1; scene.add(m); this.i = 0; this.last = null; this.M = new THREE.Matrix4();
    P.onSkid = (k, sp) => { snd.skid(k); const X = P.x - P.fx * sp.b * 1.6, Z = P.z - P.fz * sp.b * 1.6, L = this.last; if (!L || Math.hypot(X - L[0], Z - L[1]) > 2) { this.last = [X, Z]; return; } const dx = X - L[0], dz = Z - L[1], l = Math.hypot(dx, dz); if (l < .3) return; for (const s of sp.car ? [-.72, .72] : [0]) this.put((X + L[0]) / 2 + dz / l * s, (Z + L[1]) / 2 - dx / l * s, dx / l, dz / l, l + .06, sp.car ? .21 : sp.lite ? .075 : .12); this.last = [X, Z]; };
    P.onCurb = up => { snd.thud(Math.min(1, .3 + Math.abs(P.v) / 16)); OP.buzz(up ? 22 : 14); };
  }
  put(x, z, dx, dz, l, w) { this.M.set(dz * w, 0, dx * l, x, 0, 1, 0, .012, -dx * w, 0, dz * l, z, 0, 0, 0, 1); this.m.setMatrixAt(this.i, this.M); this.i = (this.i + 1) % this.n; this.m.count = Math.min(this.n, Math.max(this.m.count, this.i || this.n)); this.m.instanceMatrix.needsUpdate = true; }
}
