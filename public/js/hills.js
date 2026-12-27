// Terrain. The whole game runs on a flat map; hills are added only when a vertex is projected, by lifting it by the ground
// height under it. One smooth polynomial per city (tools/map/hills.py, from elevation contours) is evaluated on CPU and GPU alike.
import * as THREE from 'three';
import * as N from 'three/tsl';
const { float, vec3, vec4, clamp, uniform, select, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, modelWorldMatrix, positionLocal } = N;
const POLY = {
  hfa: { c: [255.45, 49.15, 711.15], g: .75, k: [35.983, 67.16, 35.892, .15, -.667, 4.957, -38.592, -59.285, -11.235, 8.953, -.127, 35.678, 39.807, -.568, -.693, -11.498, -8.754, -6.871, -6.757, 6.598, -2.105] },
  jlm: { c: [15.2, 47.7, 719.3], g: .9, k: [36.383, -33.474, -17.266, 24.71, -10.239, 5.001, -4.164, 17.945, -22.993, 4.217, -7.415, 7.203, 22.013, 2.569, 4.599, -8.58, 5.201, 2.727, -16.047, -1.528, -3.449] },
};
let P = null; export const on = () => !!P, h0 = uniform(0), K = uniform(1);
export function init(city) { P = POLY[city] || null; }
const D = 5, cl = v => Math.max(-1.02, Math.min(1.02, v));
export function H(x, z) { if (!P) return 0; const u = cl((x - P.c[0]) / P.c[2]), v = cl((z - P.c[1]) / P.c[2]); let s = 0, q = 0, a = 1; for (let i = 0; i <= D; i++) { let b = 0; for (let j = D - i; j >= 0; j--) b = b * v + P.k[q + j]; s += a * b; a *= u; q += D + 1 - i; } return s * P.g; }
const HN = p => { const u = clamp(p.x.sub(P.c[0]).div(P.c[2]), -1.02, 1.02).toVar(), v = clamp(p.y.sub(P.c[1]).div(P.c[2]), -1.02, 1.02).toVar(), R = []; let q = 0; for (let i = 0; i <= D; i++) { let b = float(P.k[q + D - i]); for (let j = D - i - 1; j >= 0; j--) b = b.mul(v).add(P.k[q + j]); R.push(b); q += D + 1 - i; } let s = R[D]; for (let i = D - 1; i >= 0; i--) s = s.mul(u).add(R[i]); return s.mul(P.g); };
// world position -> world position with the hill. The mirrored camera sits below the ground, so its lift is negative.
export const lift = p => P ? vec3(p.x, p.y.add(HN(p.xz).sub(h0).mul(K).mul(select(cameraPosition.y.lessThan(0), float(-1), float(1)))), p.z) : p;
const base = THREE.NodeMaterial.prototype.setupModelViewProjection;
THREE.NodeMaterial.prototype.setupModelViewProjection = function (b) { if (!P || this.isShadowPassMaterial || this.flat) return base.call(this, b); return cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(lift(modelWorldMatrix.mul(vec4(positionLocal, 1)).xyz.toVar()), 1)); };
// after a camera has been aimed on the flat map: stand on the hill and pitch with the slope
const f = new THREE.Vector3();
export function view(cam) { if (!P) return; const x = cam.position.x, z = cam.position.z, a = H(x, z); h0.value = a; cam.getWorldDirection(f); const l = Math.hypot(f.x, f.z) || 1, d = (H(x + f.x / l * 11, z + f.z / l * 11) - a) / 11; cam.rotateX(Math.atan(d) * .92 * Math.min(1, l * 1.5)); }
export const slope = (x, z, dx, dz) => P ? (H(x + dx * 2, z + dz * 2) - H(x - dx * 2, z - dz * 2)) / 4 : 0;
// split triangles until every edge is short enough to follow the ground; A = [[array, itemSize], ...]
export function subdiv(A, I, L) { if (!P) return I; const p = A[0][0], mid = new Map(), m = (a, b) => { const k = a < b ? a * 4194304 + b : b * 4194304 + a; let v = mid.get(k); if (v === undefined) { v = p.length / 3; for (const [q, n] of A) for (let i = 0; i < n; i++) q.push((q[a * n + i] + q[b * n + i]) / 2); mid.set(k, v); } return v; }, len = (a, b) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 2] - p[b * 3 + 2]) > L, st = Array.from(I), O = []; while (st.length) { const c = st.pop(), b = st.pop(), a = st.pop(), x = len(a, b), y = len(b, c), z = len(c, a), n = x + y + z; if (!n) { O.push(a, b, c); continue; } if (n == 3) { const d = m(a, b), e = m(b, c), g = m(c, a); st.push(a, d, g, d, b, e, g, e, c, d, e, g); } else if (n == 2) { const [q, r, s] = !z ? [a, b, c] : !x ? [b, c, a] : [c, a, b], d = m(q, r), e = m(r, s); st.push(d, r, e, q, d, e, q, e, s); } else { const [q, r, s] = x ? [a, b, c] : y ? [b, c, a] : [c, a, b], d = m(q, r); st.push(q, d, s, d, r, s); } } return O; }
