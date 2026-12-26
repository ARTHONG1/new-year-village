// 마을의 땅: 높이, 길, 집 자리, 부딪히는 것. three 없이 돌아가므로 따로 시험할 수 있다
export const ORG = [-100, -110], SPAN = 200, CELLS = 200;
export const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const mix = (a, b, k) => a + (b - a) * k;
export const rng = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), a = S(0, 1, x - i), b = S(0, 1, y - j); return mix(mix(h2(i, j), h2(i + 1, j), a), mix(h2(i, j + 1), h2(i + 1, j + 1), a), b); }
export const fbm = (x, y, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 31; a *= .5; } return s; };

export const HEADLAND = { x: 39, z: -45, y: 10.2 }, BELL = { x: -40, z: -2, y: 9 }, SQUARE = { x: 0, z: 4, r: 8 }, TREE = { x: -7, z: -5 }, MEADOW = { x: 25, z: 3, r: 8.5 }, SHORE = { x: -6, z: -32 };
export const SPAWN = { x: 1, z: 70, ry: Math.PI };
/** 해가 뜨는 쪽. 정자에서 바다를 보는 방향과 같다 */
export const EAST = Math.atan2(.57, -.82);

/** 앞면은 자기 +z 쪽 */
export const HOUSES = [
  { x: -13, z: 61, ry: Math.PI / 2, w: 9, d: 5 }, { x: 15, z: 61, ry: -Math.PI / 2, w: 8, d: 5 },
  { x: -15, z: 45, ry: Math.PI / 2, w: 8.4, d: 5 }, { x: 13, z: 45, ry: -Math.PI / 2, w: 9.4, d: 5.2 },
  { x: -15, z: 28, ry: Math.PI / 2, w: 9.4, d: 5.2 }, { x: 15, z: 29, ry: -Math.PI / 2, w: 8.4, d: 5 },
  { x: -15, z: 13, ry: Math.PI / 2, w: 8, d: 5 }, { x: 31, z: 22, ry: -Math.PI * .75, w: 8.6, d: 5 },
  { x: -23, z: -17, ry: Math.PI * .8, w: 8, d: 4.8 }, { x: 31, z: -9, ry: -Math.PI / 2 - .3, w: 8, d: 4.8 }
];

const curve = pts => { const out = [], g = (i, k) => pts[Math.min(pts.length - 1, Math.max(0, i))][k]; for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < 6; s++) { const t = s / 6, q = [0, 1].map(k => { const a = g(i - 1, k), b = g(i, k), c = g(i + 1, k), d = g(i + 2, k); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }); out.push([...q, null]); } out.push([...pts.at(-1), null]); return out; };
export const PATHS = [
  curve([[1, 78], [2, 56], [-3, 40], [3, 22], [0, 4], [7, -12], [20, -21], [30, -29], [36.2, -40.6]]),
  curve([[0, 4], [-12, 5], [-20, -3], [-29, 3], [-36.6, -.4]]),
  curve([[7, -12], [2, -23], [-6, -32]])
];

const shore = x => -42 + 3.5 * Math.sin(x * .05 + 1) + 1.6 * Math.sin(x * .13) + Math.max(0, Math.abs(x) - 66) * .5;
function base(x, z) {
  const d = z - shore(x); let h = d < 0 ? Math.max(-9, d * .13) : Math.min(d, 20) * .065 + S(14, 34, d) * 1.4 + Math.max(0, d - 26) * .032;
  h += (fbm(x * .06, z * .06) - .47) * 1.3 * S(12, 32, d);
  // 뒷산과 옆산
  const out = Math.max(z - 76, (Math.abs(x) - 60) * .9, 0) + Math.max(0, Math.min(z - 66, Math.abs(x) - 50)) * .4, inland = S(0, 50, d + 8);
  if (out > 0) h += inland * (S(0, 26, out) * 7 + S(10, 190, out) * (28 + 74 * fbm(x * .011 + 5, z * .011 + 9, 5)) * (.65 + .7 * noise(x * .021 + 40, z * .021)));
  const w = Math.hypot(x - BELL.x, z - BELL.z); h = mix(h, BELL.y + (noise(x * .2, z * .2) - .5) * .5 * S(4, 9, w), S(25, 5.5, w));
  const e = Math.hypot(x - HEADLAND.x, z - HEADLAND.z) + (noise(x * .16, z * .16) - .5) * 5 * S(7, 12, Math.hypot(x - HEADLAND.x, z - HEADLAND.z)); h = mix(h, HEADLAND.y, S(20, 7, e));
  return h;
}
const level = new Map(HOUSES.map(o => [o, base(o.x, o.z)]));
/** 네모 자리 바깥으로 얼마나 떨어졌나. 안쪽은 0 이하 */
export const outside = (o, x, z) => { const c = Math.cos(o.ry), s = Math.sin(o.ry), dx = x - o.x, dz = z - o.z, a = Math.abs(dx * c - dz * s) - o.w / 2, b = Math.abs(dx * s + dz * c) - o.d / 2; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); };
function yard(x, z) { let h = base(x, z); for (const o of HOUSES) if (Math.abs(x - o.x) < 13 && Math.abs(z - o.z) < 13) h = mix(h, level.get(o), S(6, 1.2, outside(o, x, z))); const m = Math.hypot(x - MEADOW.x, z - MEADOW.z); return mix(h, 2.6, S(14, 8, m) * .8); }
for (const p of PATHS) p.forEach(q => { q[2] = yard(q[0], q[1]); });
{ // 정자로 오르는 길은 고르게 올라간다
  const p = PATHS[0], from = p.findIndex(q => q[0] > 17 && q[1] < -18), ys = p[from][2]; let len = 0; const at = p.map((q, i) => i > from ? len += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0);
  p.forEach((q, i) => { if (i > from) q[2] = mix(ys, HEADLAND.y, at[i] / len); }); const w = PATHS[1], n = w.length - 1; w.forEach((q, i) => { if (i > 7) q[2] = mix(w[7][2], BELL.y, (i - 7) / (n - 7)); });
  for (const b of [PATHS[1], PATHS[2]]) { const j = p.reduce((m, q, i) => Math.hypot(q[0] - b[0][0], q[1] - b[0][1]) < Math.hypot(p[m][0] - b[0][0], p[m][1] - b[0][1]) ? i : m, 0); b[0][2] = p[j][2]; }
}
const near = { d: 0, y: 0 };
/** 가장 가까운 길까지의 거리와 그 자리의 길 높이 */
export function path(x, z) {
  let best = 1e9, y = 0; for (const p of PATHS) for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], ex = b[0] - a[0], ez = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez))), dx = x - a[0] - ex * t, dz = z - a[1] - ez * t, d = dx * dx + dz * dz; if (d < best) { best = d; y = mix(a[2], b[2], t); } }
  near.d = Math.sqrt(best); near.y = y; return near;
}
export function raw(x, z) { const h = yard(x, z); if (Math.abs(x) > 70 || z > 90 || z < -60) return h; const p = path(x, z); return mix(h, p.y, S(5, 1.7, p.d)); }

/** 1m 간격으로 미리 재 둔 높이. 움직일 때는 이 표만 읽는다 */
const N = CELLS + 1, grid = new Float32Array(N * N), step = SPAN / CELLS; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) grid[j * N + i] = raw(ORG[0] + i * step, ORG[1] + j * step);
export { grid };
export function ground(x, z) { const u = Math.min(CELLS - .001, Math.max(0, (x - ORG[0]) / step)), v = Math.min(CELLS - .001, Math.max(0, (z - ORG[1]) / step)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i; return a + b < 1 ? grid[k] + (grid[k + 1] - grid[k]) * a + (grid[k + N] - grid[k]) * b : grid[k + N + 1] + (grid[k + N] - grid[k + N + 1]) * (1 - a) + (grid[k + 1] - grid[k + N + 1]) * (1 - b); }

const place = (o, x, z) => ({ x: o.x + x * Math.cos(o.ry) + z * Math.sin(o.ry), z: o.z - x * Math.sin(o.ry) + z * Math.cos(o.ry), ry: o.ry });
export { place };
export const PAVILION = { ...HEADLAND, ry: Math.atan2(-.57, .82), y: HEADLAND.y, deck: HEADLAND.y + .72, size: 6.4 }, TOWER = { ...BELL, ry: 1.25, deck: BELL.y + .45, size: 4.8 };
/** 올라설 수 있는 마루와 계단 */
export const DECKS = [
  { ...place(PAVILION, 0, 0), w: 6.4, d: 6.4, y: PAVILION.deck }, { ...place(PAVILION, 0, 3.5), w: 2.6, d: .7, y: HEADLAND.y + .48 }, { ...place(PAVILION, 0, 4.1), w: 2.6, d: .7, y: HEADLAND.y + .24 },
  { ...place(TOWER, 0, 0), w: 4.8, d: 4.8, y: TOWER.deck }, { ...place(TOWER, 0, 2.7), w: 2.4, d: .7, y: BELL.y + .22 }
];
export function floor(x, z) { let h = ground(x, z); for (const o of DECKS) if (o.y > h && outside(o, x, z) <= 0) h = o.y; return h; }

/** 부딪히는 것. 네모는 w,d,ry, 동그라미는 r. top은 카메라를 가리는 높이 */
export const SOLID = [], WALLS = [];
const add = o => { SOLID.push(o); return o; };
for (const o of HOUSES) add({ ...o, w: o.w + .5, d: o.d + .7, top: 5 });
HOUSES.slice(0, 7).forEach((o, i) => { const front = o.d / 2 + 3.9; for (const s of [-1, 1]) WALLS.push(add({ ...place(o, s * 4.3, front), w: 5, d: .55, top: 1.5 }), add({ ...place(o, s * 6.55, front - 1.7), w: .55, d: 3.4, top: 1.5, back: 1 })); });
for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { add({ ...place(PAVILION, x * 2.75, z * 2.75), r: .2 }); add({ ...place(TOWER, x * 2, z * 2), r: .2 }); }
for (const s of [-1, 1]) { add({ ...place(PAVILION, s * 3.05, 0), w: .14, d: 5.8, low: 1 }); add({ ...place(PAVILION, s * 2.15, 3.05), w: 1.7, d: .14, low: 1 }); } add({ ...place(PAVILION, 0, -3.05), w: 5.8, d: .14, low: 1 });
add({ x: BELL.x, z: BELL.z, r: .85 }); add({ x: TREE.x, z: TREE.z, r: 1.15 });

/** 길을 따라 선 등 */
export const LAMPS = []; { const put = (x, z, side) => { LAMPS.push({ x, z, y: ground(x, z), side }); add({ x, z, r: .14 }); };
  PATHS.forEach((p, n) => { let left = n ? 7 : 3, flip = n; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], l = Math.hypot(bx - ax, bz - az); left -= l; if (left <= 0) { left += 7; const s = flip++ % 2 ? 1 : -1, x = bx - (bz - az) / l * 2.15 * s, z = bz + (bx - ax) / l * 2.15 * s; if (path(x, z).d > 1.75 && Math.hypot(x - SQUARE.x, z - SQUARE.z) > 6 && !DECKS.some(o => outside(o, x, z) < .7)) put(x, z, Math.atan2(bx - x, bz - z)); } } });
}
/** 광장을 가로지르는 등줄이 걸린 기둥 */
export const POLES = [[7.5, 9.5], [9, 0], [-9, 9.5], [1.5, -8]].map(([x, z]) => { add({ x, z, r: .14 }); return { x, z, y: ground(x, z) }; });

const roomy = (x, z, gap) => path(x, z).d > gap && HOUSES.every(o => outside(o, x, z) > gap - .4) && WALLS.every(o => outside(o, x, z) > 1) && Math.hypot(x - SQUARE.x, z - SQUARE.z) > SQUARE.r + 2.5 && Math.hypot(x - TREE.x, z - TREE.z) > 7 && Math.hypot(x - MEADOW.x, z - MEADOW.z) > MEADOW.r + 2 && DECKS.every(o => outside(o, x, z) > 2.2);
export const PINES = [], ROCKS = [], REEDS = []; {
  const r = rng(27), try_ = (n, f) => { for (let k = 0, i = 0; k < n && i < n * 60; i++) if (f()) k++; };
  const pine = (x, z, s) => { if (!roomy(x, z, 3.4) || ground(x, z) < 1.5 || PINES.some(p => Math.hypot(p.x - x, p.z - z) < 3.2)) return false; PINES.push({ x, z, y: ground(x, z) - .12, s, ry: r() * 6.28 }); add({ x, z, r: .32 * s }); return true; };
  try_(20, () => { const a = r() * 6.28, d = 5 + r() * 19; return pine(BELL.x + Math.cos(a) * d, BELL.z + Math.sin(a) * d, .8 + r() * .5); });
  try_(6, () => { const a = r() * 6.28, d = 6.5 + r() * 7; return ground(HEADLAND.x + Math.cos(a) * d, HEADLAND.z + Math.sin(a) * d) > 4 && Math.cos(a - Math.atan2(-.82, .57)) < .25 && pine(HEADLAND.x + Math.cos(a) * d, HEADLAND.z + Math.sin(a) * d, .75 + r() * .4); });
  try_(30, () => { const s = r() < .5 ? -1 : 1; return pine(s * (24 + r() * 42), -8 + r() * 86, .85 + r() * .6); }); try_(10, () => pine(-24 + r() * 48, 72 + r() * 12, .9 + r() * .5));
  try_(34, () => { const a = r() * 6.28, d = 10 + r() * 11, x = HEADLAND.x + Math.cos(a) * d, z = HEADLAND.z + Math.sin(a) * d; if (path(x, z).d < 3.2 || ground(x, z) < -3) return false; const s = .7 + r() * 1.9; ROCKS.push({ x, z, y: ground(x, z) - s * .25, s, ry: r() * 6.28 }); add({ x, z, r: s * .8 }); return true; });
  try_(16, () => { const x = -60 + r() * 84, z = -44 + r() * 14; if (path(x, z).d < 3 || ground(x, z) < -1.2) return false; const s = .3 + r() * .8; ROCKS.push({ x, z, y: ground(x, z) - s * .3, s, ry: r() * 6.28 }); add({ x, z, r: s * .8 }); return true; });
  try_(300, () => { const c = r() * 6.28, k = r() * 6, [ax, az] = [[-22, -27], [14, -30], [-44, -26], [20, -14], [-1, -18], [48, -22], [26, -36], [-58, -20]][r() * 8 | 0], x = ax + Math.cos(c) * k, z = az + Math.sin(c) * k * .7; if (path(x, z).d < 2.1 || ground(x, z) < .5 || HOUSES.some(o => outside(o, x, z) < 1)) return false; REEDS.push({ x, z, y: ground(x, z) - .05, s: .7 + r() * .7, ry: r() * 6.28 }); return true; });
}
/** 숨은 복주머니 일곱 개 */
export const POUCHES = [[-5.5, 66], [19.5, 45], [-19.5, 28.5], [16.5, 6.5], [-44.5, -4.5], [-14, -34], [43.5, -41.5]].map(([x, z]) => ({ x, z, y: floor(x, z) }));

// 두 출발점에서만 보이는 짧은 금실. 공방 담장 안쪽으로 돌아 집 뒤까지 이어진다.
export const THREADS = [
  curve([[SPAWN.x, SPAWN.z], [.4, 68.8], [-2, 67.9], [POUCHES[0].x, POUCHES[0].z]]),
  curve([[-7.8,28],[-9.6,27.8],[-10.35,26.6],[-10.5,23.4],[-11,22.55],[-12,22.4],
         [-14.5,22.34],[-17.9,22.28],[-19.25,22.95],[-19.6,25.7],[POUCHES[2].x,POUCHES[2].z]])
];

const R = .34;
/** 막힌 곳에서 밀어낸다. extra는 직접 놓은 장식 */
export function push(p, extra = []) {
  for (let turn = 0; turn < 2; turn++) for (const list of [SOLID, extra]) for (const o of list) {
    const dx = p.x - o.x, dz = p.z - o.z;
    if (o.r) { const d = Math.hypot(dx, dz), m = o.r + R; if (d < m) { if (d < 1e-4) { p.x += m; continue; } p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; } continue; }
    if (Math.abs(dx) + Math.abs(dz) > o.w + o.d) continue; const c = Math.cos(o.ry), s = Math.sin(o.ry), a = dx * c - dz * s, b = dx * s + dz * c, u = o.w / 2 + R - Math.abs(a), v = o.d / 2 + R - Math.abs(b); if (u <= 0 || v <= 0) continue;
    const na = u < v ? a + Math.sign(a || 1) * u : a, nb = u < v ? b : b + Math.sign(b || 1) * v; p.x = o.x + na * c + nb * s; p.z = o.z - na * s + nb * c;
  }
}
const open = (x, z, y, fx, fz) => { if (Math.abs(x) > 64 || z > 80 || z < -70) return false; const g = floor(x, z); if (g < -.45) return false; const up = g - y, run = Math.hypot(x - fx, z - fz); return up < .12 || up < .42 && floor(x, z) > ground(x, z) + .02 || up / Math.max(run, 1e-3) < 1.15; };
const spot = { x: 0, z: 0 };
/** 한 걸음. 막히면 미끄러진다. 새 자리는 p에 적는다 */
export function stride(p, vx, vz, dt, extra) {
  const n = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / .2)), d = dt / n;
  for (let i = 0; i < n; i++) { const y = Math.max(p.y, floor(p.x, p.z)); let ok = false; for (const [a, b] of [[1, 1], [1, 0], [0, 1]]) { spot.x = p.x + vx * d * a; spot.z = p.z + vz * d * b; push(spot, extra); if (open(spot.x, spot.z, y, p.x, p.z)) { p.x = spot.x; p.z = spot.z; ok = true; break; } } if (!ok) return; }
}
/** 카메라가 집 안으로 들어가지 않게 거리를 줄인다 */
export function clear(x, y, z, dx, dy, dz, far) {
  for (let t = .5; t < far; t += .3) { const a = x + dx * t, b = y + dy * t, c = z + dz * t; if (b < ground(a, c) + .3) return Math.max(.9, t - .35); for (const o of HOUSES) if (Math.abs(a - o.x) < 8 && Math.abs(c - o.z) < 8 && outside(o, a, c) < .9 && b < level.get(o) + 4.6) return Math.max(.9, t - .3); }
  return far;
}
export const yardLevel = o => level.get(o);
