// 놀이마당: 윷판, 투호 항아리, 제기, 팽이, 연. 내 놀이도 남의 놀이도 받은 기록 하나로 똑같이 그린다
import * as T from 'three';
import { Bag, K } from './kit.js';
import * as L from './land.js';
import { YUT, TUHO, JEGI, TOP, KITE, WAIT, PLAY, END, DUEL, HOST, BOT, ACT, FAR, OFF, OUT, land, pot, walk } from './play.js';

const PI = Math.PI, C1 = .25, WOOD = 0x9a6a3c, CREAM = 0xf1e2c0;
const TONES = [0xd8402c, 0x2f63c0, 0xf0b63a, 0x3f8f4a, 0x8a4fb0, 0xe8739a], SIDE = [0xd8342a, 0x2a5fc4];
export const BOARD = { x: .25, z: 1.2, half: .5 }, STICKS = { x: -.78, z: 1.2 };

// ── 윷판 자리 ── 두는 사람 눈에서 오른쪽 u, 위쪽 v. 몸의 오른쪽은 -x다
const NODE = []; for (let i = 0; i < 5; i++) { NODE[i] = [.5, -.5 + i * .2]; NODE[5 + i] = [.5 - i * .2, .5]; NODE[10 + i] = [-.5, .5 - i * .2]; NODE[15 + i] = [-.5 + i * .2, -.5]; }
[[20, 5, 1], [21, 5, 2], [25, 10, 1], [26, 10, 2]].forEach(([n, a, k]) => { NODE[n] = NODE[a].map(v => v * (1 - k / 3)); }); NODE[22] = [0, 0];
[[23, 15, 1], [24, 15, 2], [27, 0, 1], [28, 0, 2]].forEach(([n, a, k]) => { NODE[n] = NODE[a].map(v => v * k / 3); });
/** 말이 서는 곳 [x, z] (놀이 주인 기준) */
export function seat(at, side, k) {
  const [u, v] = at === OFF ? [-.42 + k * .15, side ? .7 : -.7] : at === OUT ? [.42 - k * .15, side ? .7 : -.7] : NODE[at];
  return [BOARD.x - u, BOARD.z + v];
}

// ── 놀이 자리 ── 눈밭 12칸, 광장 4칸. 모두 마을 쪽을 보고 선다. 마지막 번호는 지금 선 자리
export const HERE = 39, SPOTS = [];
for (const d of [-1.4, 3.6, -6.2]) for (const a of [-2.1, 2.1, -6.3, 6.3]) SPOTS.push({ x: L.MEADOW.x + 2.2 + d, z: L.MEADOW.z + a, ry: -PI / 2 });
for (const [x, z] of [[4.4, 1.6], [4.4, 6.4], [-2.6, 8.4], [-2.6, 3.4]]) SPOTS.push({ x, z, ry: -PI / 2 });
/** 사람 기준 자리를 세계 자리로 */
export const from = (o, x, z) => { const s = Math.sin(o.ry), c = Math.cos(o.ry); return { x: o.x + x * c + z * s, z: o.z - x * s + z * c }; };
/** 짝이 설 자리: 윷은 마주 앉고 나머지는 나란히 선다 */
export const beside = (o, game) => game === YUT ? { ...from(o, 0, BOARD.z * 2), ry: o.ry + PI } : { ...from(o, -1.9, 0), ry: o.ry };
/** 다른 사람과 장식을 피해 빈자리를 고른다 */
export function vacant(others, extra, id) {
  const free = (p, i) => {
    if (others.some(o => o.id !== id && o.play && (o.play.spot === i || Math.hypot(o.x - p.x, o.z - p.z) < 3))) return false;
    return [[0, 0], [-1.9, 0], [0, 1.2], [0, 2.4], [0, FAR], [-1.9, FAR]].every(([x, z]) => { const a = from(p, x, z), b = { ...a }; L.push(b, extra); return Math.hypot(a.x - b.x, a.z - b.z) < .02 && Math.abs(L.floor(a.x, a.z) - L.floor(p.x, p.z)) < .3; });
  };
  return SPOTS.findIndex(free);
}

// ── 도구 모양 ──
const MAKE = {
  mat(b) { // 멍석과 윷판
    b.box(2.7, .03, 2.7, { y: .015, z: BOARD.z, c: 0xc9a262, k: K.cloth }); for (const s of [-1, 1]) { b.box(2.74, .035, .06, { y: .017, z: BOARD.z + s * 1.34, c: 0x8a6232 }); b.box(.06, .035, 2.74, { x: s * 1.34, y: .017, z: BOARD.z, c: 0x8a6232 }); }
    b.box(1.2, .012, 1.2, { x: BOARD.x, y: .036, z: BOARD.z, c: 0xf4ead2 }); const at = i => [BOARD.x - NODE[i][0], BOARD.z + NODE[i][1]];
    const bar = (i, j) => { const [x, z] = at(i), [X, Z] = at(j); b.box(Math.hypot(X - x, Z - z), .004, .01, { x: (x + X) / 2, y: .044, z: (z + Z) / 2, ry: -Math.atan2(Z - z, X - x), c: 0x6a4a34 }); };
    for (const [i, j] of [[0, 5], [5, 10], [10, 15], [15, 0], [5, 15], [10, 0]]) bar(i, j);
    NODE.forEach((_, i) => { const [x, z] = at(i), big = i === 22 || i < 20 && i % 5 === 0; b.lathe([[big ? .066 : .044, .044], [big ? .066 : .044, .05], [0, .05]], 18, { x, z, c: 0x4a3226 }); b.lathe([[big ? .054 : .033, .051], [0, .052]], 18, { x, z, c: i === 0 ? 0xf0b63a : big ? 0xe9d0a0 : 0xfffaf0 }); });
  },
  stick(b) { b.tube([[-.17, 0, 0], [-.15, 0, 0], [0, 0, 0], [.15, 0, 0], [.17, 0, 0]], [.018, .033, .036, .033, .018], 10, { c: 0x5a3620, k: K.wood }); b.box(.32, .02, .066, { y: .024, c: CREAM }); for (const x of [-.06, 0, .06]) for (const s of [-1, 1]) b.box(.012, .004, .04, { x, y: -.0345, ry: s * .7, c: CREAM }); b.box(.04, .003, .04, { x: .1, y: .0355, ry: PI / 4, k: C1 }); },
  piece(b) { b.lathe([[.036, 0], [.046, .006], [.046, .022], [.034, .034], [.016, .044], [.016, .056], [.024, .068], [.016, .082], [0, .086]], 16, { k: K.plain + C1 }); },
  jar(b) {
    b.lathe([[0, .01], [.13, 0], [.15, .02], [.19, .16], [.185, .27], [.12, .38], [.085, .44], [.085, .6], [.115, .66], [.105, .665], [.07, .6], [.07, .5]], 24, { c: 0x2f5a52, k: K.tile });
    b.lathe([[.187, .2], [.193, .22], [.187, .24]], 24, { c: 0xe9b949 }); b.lathe([[.087, .5], [.093, .515], [.087, .53]], 20, { c: 0xe9b949 });
    for (const s of [-1, 1]) { b.tube([[s * .08, .46, 0], [s * .22, .45, 0], [s * .32, .5, 0], [s * .34, .56, 0]], [.02, .022, .026, .03], 8, { c: 0x2f5a52 }); b.lathe([[.05, .54], [.07, .55], [.074, .7], [.066, .71], [.055, .7], [.05, .6]], 16, { x: s * .34, c: 0x2f5a52 }); b.lathe([[.07, .64], [.078, .655], [.07, .67]], 16, { x: s * .34, c: 0xe9b949 }); }
  },
  arrow(b) { b.tube([[0, 0, 0], [0, .8, 0]], .0115, 6, { c: 0xc89a5a, k: K.wood }); b.lathe([[0, -.03], [.02, .0], [.02, .05], [.012, .06]], 8, { c: 0x5a3a24 }); for (let i = 0; i < 3; i++) b.box(.07, .17, .008, { x: Math.sin(i * PI * 2 / 3) * .035, z: Math.cos(i * PI * 2 / 3) * .035, y: .68, ry: i * PI * 2 / 3 + PI / 2, k: C1 }); },
  jegi(b) { b.lathe([[0, -.012], [.035, -.012], [.038, 0], [.035, .014], [0, .016]], 14, { c: 0xd8b25a }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .02 + (i % 3) * .022; b.tube([[0, .01, 0], [Math.cos(a) * r * .8, .09, Math.sin(a) * r * .8], [Math.cos(a) * r * 1.9, .19, Math.sin(a) * r * 1.9]], [.006, .013, .008], 4, { c: i % 3 ? 0xffffff : 0xfff3dd, k: i % 3 ? C1 : 0 }); } },
  top(b) { b.lathe([[0, 0], [.012, .012], [.022, .03], [.085, .13], [.095, .16], [.095, .215], [.085, .225], [0, .225]], 20, { c: 0xb98348, k: K.wood }); for (const [r, y, c] of [[.082, .228, 0], [.056, .231, 0xfff4dc], [.03, .234, 0]]) b.lathe([[r, y], [0, y + .001]], 20, { c: c || 0xffffff, k: c ? 0 : C1 }); b.box(.1, .004, .022, { x: .04, y: .237, c: 0x2a1a14 }); b.lathe([[.0955, .18], [.0985, .19], [.0955, .2]], 20, { k: C1 }); },
  grip(b) { b.tube([[0, 0, 0], [0, .46, 0]], [.017, .011], 8, { c: 0x7a4e2a, k: K.wood }); b.lathe([[.019, .0], [.021, .06], [.019, .12]], 8, { k: C1 }); },
  kite(b) {
    b.box(1, 1.3, .014, { c: 0xfbf5e6, k: K.paper }); b.box(1, .32, .018, { y: .49, k: C1 }); b.box(1, .17, .018, { y: -.565, k: C1 });
    for (const s of [1, -1]) { b.lathe([[.21, .012], [0, .013]], 24, { rx: s * PI / 2, c: 0x2a3a66 }); b.lathe([[.15, .015], [0, .016]], 24, { rx: s * PI / 2, c: 0xf4f7ff }); b.lathe([[.085, .018], [0, .019]], 20, { rx: s * PI / 2, k: C1 }); }
    for (const s of [-1, 1]) b.box(.012, 1.62, .012, { rz: s * .655, z: .013, c: 0x8a6232 });
    for (const s of [-1, 0, 1]) b.box(.055, .95, .006, { x: s * .4, y: -1.1, rz: s * .05, c: s ? 0xffffff : 0xf0b63a, k: s ? C1 : 0 });
  },
  reel(b) { b.tube([[-.17, 0, 0], [.17, 0, 0]], .014, 7, { c: 0x7a4e2a }); for (let i = 0; i < 4; i++) { const a = i * PI / 2; b.tube([[-.075, Math.sin(a) * .07, Math.cos(a) * .07], [.075, Math.sin(a) * .07, Math.cos(a) * .07]], .01, 5, { c: WOOD }); for (const s of [-1, 1]) b.box(.012, .016, .07, { x: s * .075, y: Math.sin(a) * .035, z: Math.cos(a) * .035, rx: -a, c: WOOD }); } b.lathe([[.052, -.06], [.06, 0], [.052, .06]], 12, { rz: PI / 2, k: C1 }); },
  line(b) { b.tube([[0, 0, 0], [0, .5, 0], [0, 1, 0]], 1, 5, { k: C1 }); }
};
const ROOM = { mat: 30, stick: 120, piece: 120, jar: 60, arrow: 620, jegi: 62, top: 62, grip: 62, kite: 62, reel: 62, line: 700 };
const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
/** 기록에서 이 사람이 윷의 몇째 편인지 */
export const side = o => o.side ?? (o.play.flags & DUEL && !(o.play.flags & HOST) ? 1 : 0);
/** 높이 나는 연도 마을에서 보이게 줄여 그린다 */
export const lift = h => 5 + 44 * (1 - Math.exp(-h / 120));

export function makeYard(world, mat) {
  const kinds = {}, lin = h => { const f = v => (v / 255) ** 4.84; return [f(h >> 16 & 255), f(h >> 8 & 255), f(h & 255)]; }, hue = new Map();
  for (const name in MAKE) {
    const b = new Bag(); MAKE[name](b); const g = b.geo(), n = ROOM[name], at = v => { const a = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(v), 3); a.setUsage(T.DynamicDrawUsage); return a; };
    const C = at(1); g.setAttribute('aT1', C); g.setAttribute('aT2', at(1)); const m = new T.InstancedMesh(g, mat, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count = 0; m.visible = m.frustumCulled = false; m.userData.shadow = world.village.plain; world.scene.add(m); world.twin(m).frustumCulled = false; kinds[name] = { m, C, n };
  }
  const base = new T.Matrix4(), M = new T.Matrix4(), v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), UP = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1);
  const paint = (k, i, c) => { let a = hue.get(c); if (!a) hue.set(c, a = lin(c)); k.C.array.set(a, i * 3); };
  function put(name, x, y, z, rx = 0, ry = 0, rz = 0, s = 1, c = 0xffffff) { const k = kinds[name]; if (k.m.count >= k.n) return; const i = k.m.count++; M.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), sc.setScalar(s)).premultiply(base).toArray(k.m.instanceMatrix.array, i * 16); paint(k, i, c); }
  function line(ax, ay, az, bx, by, bz, r, c = 0xf3ead6) { const k = kinds.line; if (k.m.count >= k.n) return; v.set(ax, ay, az); w.set(bx - ax, by - ay, bz - az); const len = w.length(); if (len < 1e-4) return; const i = k.m.count++; M.compose(v, q.setFromUnitVectors(UP, w.divideScalar(len)), sc.set(r, len, r)).toArray(k.m.instanceMatrix.array, i * 16); paint(k, i, c); }
  const at = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(base);

  const DRAW = {
    [YUT](o, p, t) {
      if (side(o) === 1 && p.phase !== WAIT) return; // 판은 한 벌만 그린다
      const y = p.yut; put('mat', 0, 0, 0); if (!y) return; const m = y.move, path = m ? walk(m.from, m.n) : [];
      y.p.forEach((two, s) => two.forEach((at, k) => {
        let [x, z] = seat(at, s, k), up = k && at === two[0] && at < 30 ? .07 : 0;
        if (m && m.side === s && (k === m.k || at === two[m.k] && m.from !== OFF && at !== OFF) && t < path.length * .2) { const i = Math.floor(t / .2), f = t / .2 - i, a = seat(i ? path[i - 1] : m.from, s, k), b = seat(path[i], s, k); x = mix(a[0], b[0], f); z = mix(a[1], b[1], f); up += Math.sin(f * PI) * .12; }
        put('piece', x, .05 + up, z, 0, 0, 0, 1.15, SIDE[s]);
      }));
      const fly = y.ply && !m ? Math.min(1, t / .85) : 1, from = y.by ? 2.1 : .35;
      for (let i = 0; i < 4; i++) { // 던진 뒤 엎어지고 젖혀진 대로 떨어진다
        const n = y.ply && m ? 0 : y.ply, belly = y.bits >> i & 1, r = rnd(i * 7.3 + n), x = STICKS.x + (rnd(i + n * 3.1) - .5) * .1, z = STICKS.z + (i - 1.5) * .17 + (r - .5) * .06, k = S(0, 1, fly), high = Math.sin(fly * PI) * 1.35;
        put('stick', mix(-.3, x, k), .065 + high, mix(from, z, k), (belly ? 0 : PI) + (1 - k) * (9 + i * 2), (r - .5) * .6 + (1 - k) * 4, (1 - k) * 3, 1, i ? CREAM : 0xd8342a);
      }
    },
    [TUHO](o, p, t, tone) {
      const j = from(o, 0, FAR), y = L.floor(j.x, j.z) - o.y; put('jar', 0, y, FAR); const shots = p.shots || [], last = shots.length - 1;
      shots.forEach(([a, b], i) => {
        const l = land(a, b), n = pot(a, b), r = rnd(i * 3.7 + a), x = -l.x, z = FAR + l.z, end = n === 1 ? [(r - .5) * .06, y + .26, FAR + (rnd(i + b) - .5) * .06, (r - .5) * .3, 0, (rnd(b) - .5) * .3] : n === 2 ? [Math.sign(x) * .34, y + .56, FAR, (r - .5) * .14, 0, -Math.sign(x) * .12] : [x, y + .02, z, r < .5 ? 1.35 : -.85, r * 6, 0];
        const f = i === last ? Math.min(1, t / .75) : 1; if (f >= 1) return put('arrow', ...end, 1, tone);
        const px = mix(-.24, end[0], f), pz = mix(.45, end[2], f), py = mix(1.15, end[1], f) + Math.sin(f * PI) * 1.05, down = Math.cos(f * PI) * 1.05 / (FAR / PI) * PI / 3 + (end[1] - 1.15) / FAR; put('arrow', px, py, pz, -PI / 2 - Math.atan(down), 0, 0, 1, tone);
      });
      if (p.phase === PLAY && (t > .6 || !shots.length) && shots.length < 10) put('arrow', -.24, 1.17, .02, PI / 2, 0, 0, 1, tone);
    },
    [JEGI](o, p, t, tone) {
      if (p.phase === WAIT) return put('jegi', -.21, .82, .3, 0, 0, 0, 1.25, tone);
      if (p.phase === END) { const f = Math.min(1, t / .3); return put('jegi', -.15 - f * .12, mix(.35, .03, f * f), .42 + f * .2, f * 1.4, t < .3 ? t * 9 : 2.7, 0, 1.25, tone); }
      const f = Math.min(1, t / p.T), high = 4 * f * (1 - f) * (.55 + p.T * p.T * .85), n = p.seq; put('jegi', -.14 + (rnd(n) - .5) * .16 * Math.sin(f * PI), .42 + high + (n ? 0 : (1 - f) * .5), .42 + (rnd(n + 9) - .5) * .2 * Math.sin(f * PI), Math.sin(f * 9 + n) * .3, f * 7, 0, 1.25, tone);
    },
    [TOP](o, p, t, tone, now, m) {
      const live = p.phase === PLAY, k = p.phase === WAIT ? 0 : live ? (m.e += (p.e - m.e) * .12) / 100 : 0, lean = p.phase === END ? S(0, .5, t) * 1.32 : k ? (1 - k) * .34 : 0, a = now * (2 + k * 3); m.turn = (m.turn + (.08 + k * .5) * (live || p.phase === END && t < .5)) % (PI * 2);
      const x = -.05 + Math.sin(now * .7 + m.id) * .12 * (live ? 1 : 0), z = 1.05 + Math.cos(now * .53 + m.id) * .1 * (live ? 1 : 0); put('top', x, live ? .01 : .01 + lean * .05, z, Math.sin(p.phase === END ? 1 : a) * lean, m.turn, Math.cos(p.phase === END ? 1 : a) * lean, 1.35, tone);
      const hit = p.act === ACT.whip || p.act === ACT.best || p.act === ACT.tangle ? 1 - S(.05, .42, t) : 0; put('grip', -.27, .86 + (1 - hit) * .12, .34, .5 + hit * 1.1, 0, 0, 1, tone);
      const r = .5 + hit * 1.1, h = at(-.27, .86 + (1 - hit) * .12 + Math.cos(r) * .46, .34 + Math.sin(r) * .46), end = hit > .05 ? at(x - .1, .2, z) : at(-.42, .06, .92), mid = h.clone().lerp(end, .5); mid.y += hit > .05 ? .12 : -.14; line(h.x, h.y, h.z, mid.x, mid.y, mid.z, .009, 0xe8dcc0); line(mid.x, mid.y, mid.z, end.x, end.y, end.z, .007, 0xe8dcc0);
    },
    [KITE](o, p, t, tone, now, m) {
      const wait = p.phase === WAIT; m.h += ((wait ? 2 : p.h) - m.h) * .06; m.side += ((wait ? 0 : p.side) - m.side) * .04; m.pull += ((p.pull ?? 40) - m.pull) * .1;
      const cut = p.phase === END && p.act === ACT.snap, away = cut ? t : 0; put('reel', 0, .84, .4, now * (p.hold && !cut ? -9 : 0), 0, 0, 1.1, tone); if (cut && t > 9) return;
      const far = lift(m.h), el = mix(.55, .92, S(4, 90, m.h)), a = m.side * .5 + Math.sin(now * .8 + m.id) * .03, y = .9 + Math.sin(el) * far + Math.sin(now * 1.7 + m.id) * .12 + away * 1.6, z = Math.cos(el) * far + away * 3.2, x = -Math.sin(a) * z, s = .8 + far * .034;
      put('kite', x, y, Math.cos(a) * z, -.5 + Math.sin(now * 2.3) * .07, PI - a * .5 + PI, Math.sin(now * 1.3 + m.id) * .12 - a * .5 + away * .9, s, tone);
      const p0 = at(0, .86, .42), p1 = at(x, y, Math.cos(a) * z), sag = (1 - m.pull / 100) * far * .13 + (cut ? 2 + t : 0); let b = p0; const reach = cut ? .55 : 1;
      for (let i = 1; i <= 9; i++) { const f = i / 9 * reach, n = p0.clone().lerp(p1, f); n.y -= Math.sin(f * PI) * sag; const d = world.camera.position.distanceTo(n); line(b.x, b.y, b.z, n.x, n.y, n.z, Math.max(.004, d * .00055), 0xf7efdc); b = n; }
    }
  };
  const api = {
    kinds,
    /** 놀이하는 사람들의 도구. people: folk.draw에 넘기는 목록과 같다 */
    draw(people, now) {
      for (const k in kinds) kinds[k].m.count = 0;
      for (const o of people) {
        const p = o.play; if (!p) { o.memo = null; continue; }
        if (!o.memo || o.memo.game !== p.game) o.memo = { game: p.game, h: p.h || 2, side: p.side || 0, pull: 40, e: p.e ?? 100, turn: 0, id: (o.look || 0) % 7 };
        if (o.bot) continue; base.compose(v.set(o.x, o.y, o.z), q.setFromAxisAngle(UP, o.ry), one);
        DRAW[p.game](o, p, Math.max(0, now - o.playAt), TONES[(o.look || 0) % 6], now, o.memo);
      }
      for (const k in kinds) { const { m, C } = kinds[k]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; C.needsUpdate = true; } }
    },
    /** 구경하는 사람도 볼 수 있는 마을 사람 상대. 놀이 주인의 기록으로 만든다 */
    rival(o) { const g = o.foe ??= { bot: true, side: 1, id: 7, s: 1.08, speed: 0, phase: 0, air: 0, sign: 0, signAt: -99 }, b = beside(o, YUT); g.x = b.x; g.z = b.z; g.ry = b.ry; g.y = L.floor(b.x, b.z); g.look = Math.imul((o.look || 0) + 77, 2654435761) >>> 0; g.play = o.play; g.playAt = o.playAt; return g; },
    hasRival: o => !!o.play && o.play.game === YUT && !!(o.play.flags & BOT) && o.play.phase !== WAIT
  };
  return api;
}
