// 모양을 깎는 도구. 여러 조각을 한 덩어리로 모아 그리는 횟수를 줄인다
import * as T from 'three';
const v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1), n3 = new T.Matrix3(), M = new T.Matrix4();
const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
/** 재질 번호. .25를 더하면 첫째 색, .5를 더하면 둘째 색이 입혀진다 */
export const K = { plain: 0, wood: 1, tile: 2, stone: 3, paper: 4, glow: 5, dan: 6, cloth: 7, rock: 8, rafter: 9, fur: 10 };
export class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.u = []; this.i = []; this.base = new T.Matrix4(); }
  /** 이 뒤에 넣는 조각이 놓일 자리 */
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.base.compose(v.set(x, y, z), q.setFromEuler(e.set(0, ry, 0)), new T.Vector3(s, s, s)); return this; }
  put(P, N, UV, I, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = one, c = 0xffffff, k = 0, snow = 0 } = {}) {
    M.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), typeof s === 'number' ? new T.Vector3(s, s, s) : s).premultiply(this.base); n3.getNormalMatrix(M); const at = this.p.length / 3, m = P.length / 3, r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255;
    for (let i = 0; i < m; i++) { v.fromArray(P, i * 3).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromArray(N, i * 3).applyMatrix3(n3).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(r, g, b, snow * 255); this.k.push(k); this.u.push(UV[i * 2], UV[i * 2 + 1]); }
    for (let i = 0; i < I.length; i += 3) { // 감는 방향을 법선에 맞춘다
      const a = I[i] + at, b1 = I[i + 1] + at, c1 = I[i + 2] + at; A.fromArray(this.p, a * 3); B.fromArray(this.p, b1 * 3).sub(A); C.fromArray(this.p, c1 * 3).sub(A); B.cross(C); if (B.lengthSq() < 1e-14) continue; v.fromArray(this.n, a * 3); C.fromArray(this.n, b1 * 3); v.add(C); C.fromArray(this.n, c1 * 3); v.add(C); if (B.dot(v) >= 0) this.i.push(a, b1, c1); else this.i.push(a, c1, b1);
    }
    return this;
  }
  /** 상자. 무늬 좌표는 미터 */
  box(w, h, d, o) {
    const P = [], N = [], U = [], I = [], f = (n, a, b, la, lb, off) => { const k = P.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...[0, 1, 2].map(i => n[i] * off + a[i] * s * la / 2 + b[i] * t * lb / 2)); N.push(...n); U.push(s * la / 2, t * lb / 2); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    for (const s of [1, -1]) { f([0, 0, s], [1, 0, 0], [0, 1, 0], w, h, d / 2); f([s, 0, 0], [0, 0, 1], [0, 1, 0], d, h, w / 2); f([0, s, 0], [1, 0, 0], [0, 0, 1], w, d, h / 2); } return this.put(P, N, U, I, o);
  }
  /** 돌려 깎은 모양. 옆선은 [반지름, 높이], wave로 둘레를 흔든다 */
  lathe(line, seg, o = {}) {
    const P = [], N = [], U = [], I = [], m = line.length; for (let j = 0; j < m; j++) { const [r, y] = line[j], a = line[Math.max(0, j - 1)], b = line[Math.min(m - 1, j + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, w = o.wave ? 1 + o.wave(t, j / (m - 1)) : 1; P.push(Math.sin(t) * r * w, y, Math.cos(t) * r * w); N.push(Math.sin(t) * dy / l, -dr / l, Math.cos(t) * dy / l); U.push(i / seg, j / (m - 1)); } }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; I.push(a, a + 1, b + 1, a, b + 1, b); } if (line[0][1] > line[m - 1][1]) for (let i = 0; i < N.length; i++) N[i] *= -1; return this.put(P, N, U, I, o);
  }
  ball(rx, ry, rz, seg, o = {}) {
    const P = [], N = [], U = [], I = [], h = Math.max(4, seg * .6 | 0); for (let j = 0; j <= h; j++) for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, f = j / h * Math.PI, x = Math.sin(t) * Math.sin(f), y = Math.cos(f), z = Math.cos(t) * Math.sin(f), w = o.bump ? o.bump(x, y, z) : 1; P.push(x * rx * w, y * ry * w, z * rz * w); v.set(x / rx, y / ry, z / rz).normalize(); N.push(v.x, v.y, v.z); U.push(i / seg, j / h); }
    for (let j = 0; j < h; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; I.push(a, a + 1, b + 1, a, b + 1, b); } if (o.bump) soften(P, N, I, seg, h); return this.put(P, N, U, I, o);
  }
  /** 점을 잇는 둥근 줄기 */
  tube(pts, radii, sides, o = {}) {
    const P = [], N = [], U = [], I = [], X = new T.Vector3(), Y = new T.Vector3(), D = new T.Vector3(), up = new T.Vector3(); let len = 0;
    pts.forEach((p, j) => { A.fromArray(pts[Math.max(0, j - 1)]); B.fromArray(pts[Math.min(pts.length - 1, j + 1)]); D.subVectors(B, A).normalize(); if (!j) up.set(Math.abs(D.y) > .9 ? 1 : 0, Math.abs(D.y) > .9 ? 0 : 1, 0); X.crossVectors(up, D).normalize(); Y.crossVectors(D, X); up.copy(Y); const r = Array.isArray(radii) ? radii[j] : radii; if (j) len += Math.hypot(p[0] - pts[j - 1][0], p[1] - pts[j - 1][1], p[2] - pts[j - 1][2]); for (let i = 0; i <= sides; i++) { const t = i / sides * Math.PI * 2; v.set(0, 0, 0).addScaledVector(X, Math.cos(t)).addScaledVector(Y, Math.sin(t)); P.push(p[0] + v.x * r, p[1] + v.y * r, p[2] + v.z * r); N.push(v.x, v.y, v.z); U.push(i / sides, len); } });
    for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < sides; i++) { const a = j * (sides + 1) + i, b = a + sides + 1; I.push(a, a + 1, b + 1, a, b + 1, b); } return this.put(P, N, U, I, o);
  }
  /** 휘어진 면. f(u,v) → [x,y,z,무늬u,무늬v], face는 위(1)인지 아래(-1)인지 */
  sheet(nu, nv, f, face, o) {
    const P = [], N = [], U = [], I = [], h = 1e-3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu, b = j / nv, p = f(a, b); P.push(p[0], p[1], p[2]); U.push(p[3] ?? a, p[4] ?? b); const b2 = Math.max(b, .02), x0 = f(a - h, b2), x1 = f(a + h, b2), y0 = f(a, b2 - h), y1 = f(a, b2 + h); A.set(x1[0] - x0[0], x1[1] - x0[1], x1[2] - x0[2]); B.set(y1[0] - y0[0], y1[1] - y0[1], y1[2] - y0[2]); C.crossVectors(A, B).normalize(); if (C.y * face < 0) C.negate(); N.push(C.x, C.y, C.z); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b + 1, a, b + 1, b); } return this.put(P, N, U, I, o);
  }
  geo() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('aCol', new T.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('aKind', new T.Float32BufferAttribute(this.k, 1));
    g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g;
  }
}
/** 울퉁불퉁한 공의 법선을 다시 잰다 */
function soften(P, N, I, seg, h) { N.fill(0); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; A.fromArray(P, a); B.fromArray(P, b).sub(A); C.fromArray(P, c).sub(A); B.cross(C); if (B.dot(A) < 0) B.negate(); for (const k of [a, b, c]) { N[k] += B.x; N[k + 1] += B.y; N[k + 2] += B.z; } } for (let j = 0; j <= h; j++) { const a = j * (seg + 1) * 3, b = a + seg * 3; for (let k = 0; k < 3; k++) N[a + k] = N[b + k] = N[a + k] + N[b + k]; } for (let i = 0; i < N.length; i += 3) { v.fromArray(N, i); if (v.lengthSq() < 1e-12) v.fromArray(P, i); v.normalize().toArray(N, i); } }
