// 한복 입은 사람들. 모두 한 덩어리로 그리고 팔다리는 그래픽 카드가 움직인다
import { YUT, TUHO, JEGI, TOP, KITE, WAIT, END, LOSE, OUT, ACT } from './play.js';
import { side } from './yard.js';
import * as T from 'three';
import { Bag, K } from './kit.js';
import { material, depthFolk } from './shade.js';

/** 옷 고르기에 나오는 색과 모자. 차례가 곧 신호 번호이므로 뒤에만 덧붙인다 */
export const TOPS = [['다홍', 0xd8402f], ['노랑', 0xf2bd3a], ['연두', 0x8dbb4a], ['옥색', 0x4fb3a6], ['쪽빛', 0x3d63b8], ['연보라', 0xa58ad0], ['분홍', 0xf09aa8], ['흰색', 0xf2ece0]];
export const LOWS = [['남색', 0x27407f], ['다홍', 0xc23a34], ['자주', 0x7c2c55], ['초록', 0x2f7a57], ['회색', 0x8b8f9c], ['분홍', 0xe88fa4], ['먹색', 0x34343f], ['금빛', 0xd59b3a]];
export const HATS = ['댕기머리', '조바위', '갓', '호랑이 모자', '양 모자'], DRESS = ['치마', '바지'];
export const LOOKS = TOPS.length * LOWS.length * HATS.length * DRESS.length;
export const pack = l => l.top + 8 * (l.low + 8 * (l.hat + 5 * l.dress));
export const unpack = n => { n = Math.abs(Math.trunc(n) || 0) % LOOKS; return { top: n % 8, low: (n >> 3) % 8, hat: (n >> 6) % 5, dress: Math.floor((n >> 6) / 5) }; };

const F = 11, A1 = 11.25, A2 = 11.5, SKIN = 0xf6d2b8, HAIR = 0x1d1512, WHITE = 0xfaf4ea, STRIPE = [0xd63f35, 0xf3c443, 0x3f8f63, 0x3558a8, 0xf4eee2];
function bodyGeo() {
  const b = new Bag(), bone = [], only = []; const part = (n, o, f) => { f(); while (bone.length < b.p.length / 3) { bone.push(n); only.push(o); } };
  // 저고리
  part(0, 0, () => {
    b.lathe([[.185, .37], [.212, .41], [.205, .52], [.182, .66], [.135, .775], [.075, .815]], 18, { c: 0xffffff, k: A1 });
    for (const s of [-1, 1]) b.tube([[s * .012, .575, .205], [s * .035, .66, .185], [s * .068, .75, .13], [s * .085, .81, .02]], [.013, .016, .018, .018], 5, { c: WHITE, k: F });
    b.box(.05, .035, .02, { x: .02, y: .575, z: .213, c: 0xb92f3f, k: F }); for (const [x, l, r] of [[.0, .2, .1], [.045, .15, -.12]]) b.box(.034, l, .012, { x: x + .01, y: .56 - l / 2, z: .222, rz: r, rx: -.05, c: 0xb92f3f, k: F });
    b.ball(.03, .03, .03, 6, { x: -.1, y: .43, z: .19, c: 0xe9b949, k: F }); b.box(.02, .1, .012, { x: -.1, y: .37, z: .2, c: 0xe9b949, k: F });
  });
  part(6, 10, () => { b.lathe([[.375, .055], [.37, .075], [.335, .2], [.275, .36], [.215, .5], [.185, .56]], 30, { c: 0xffffff, k: A2, wave: (t, h) => Math.sin(t * 15) * .035 * (1 - h) }); b.lathe([[.381, .06], [.372, .1]], 30, { c: 0xf3d27a, k: F, wave: t => Math.sin(t * 15) * .035 }); });
  part(6, 11, () => b.lathe([[.0, .3], [.12, .31], [.18, .37], [.2, .43], [.19, .47]], 16, { c: 0xffffff, k: A2 }));
  for (const [n, s] of [[4, 1], [5, -1]]) {
    part(n, 11, () => { b.lathe([[.055, .07], [.072, .09], [.112, .15], [.118, .25], [.1, .37], [.05, .42]], 12, { x: s * .088, c: 0xffffff, k: A2 }); b.lathe([[.06, .085], [.066, .1], [.06, .115]], 10, { x: s * .088, c: 0xb92f3f, k: F }); });
    part(n, 10, () => b.lathe([[.045, .05], [.05, .2], [.06, .38]], 8, { x: s * .085, c: WHITE, k: F }));
    part(n, 0, () => { b.ball(.066, .05, .105, 10, { x: s * .088, y: .045, z: .03, c: 0xd8483a, k: F }); b.ball(.05, .045, .06, 8, { x: s * .088, y: .078, z: -.005, c: WHITE, k: F }); });
  }
  // 색동 소매
  for (const [n, s] of [[2, 1], [3, -1]]) part(n, 0, () => {
    const x = s * .185, line = [[.05, .765], [.072, .745], [.08, .68], [.084, .6]]; b.lathe(line, 11, { x, c: 0xffffff, k: A1 }); STRIPE.forEach((c, i) => { const y = .6 - i * .034, r = .084 + i * .0018; b.lathe([[r, y], [r + .0018, y - .034]], 11, { x, c, k: F }); }); b.lathe([[.093, .43], [.05, .428], [.0, .44]], 11, { x, c: 0xd8c8b4, k: F }); b.ball(.048, .056, .048, 9, { x, y: .395, c: SKIN, k: F });
  });
  part(1, 0, () => {
    b.lathe([[.062, .79], [.06, .87]], 10, { c: SKIN, k: F }); b.ball(.262, .246, .245, 22, { y: 1.045, c: SKIN, k: F });
    b.ball(.276, .262, .262, 22, { y: 1.058, z: -.012, c: HAIR, k: F, bump: (x, y, z) => { const edge = z - .30 + Math.max(0, y - .28) * -1.35 + Math.abs(x) * -.22; return edge > 0 ? 1 - Math.min(.16, edge * 1.6) : 1; } });
    for (const s of [-1, 1]) {
      b.ball(.024, .034, .014, 9, { x: s * .088, y: 1.035, z: .232, ry: s * .36, c: 0x1a100c, k: F }); b.ball(.008, .010, .006, 5, { x: s * .088 + .009, y: 1.049, z: .247, c: 0xffffff, k: F });
      b.ball(.036, .021, .010, 8, { x: s * .142, y: .985, z: .203, ry: s * .62, c: 0xf0958a, k: F }); b.tube([[s * .062, 1.088, .238], [s * .09, 1.097, .23], [s * .116, 1.09, .216]], .006, 4, { c: 0x3a241a, k: F }); b.ball(.03, .042, .025, 7, { x: s * .262, y: 1.03, z: 0, c: SKIN, k: F });
    }
    b.tube([[-.024, .968, .234], [-.010, .959, .24], [.010, .959, .24], [.024, .968, .234]], .0062, 4, { c: 0xb0483c, k: F }); b.ball(.013, .010, .010, 6, { y: 1.005, z: .246, c: 0xeebba0, k: F });
  });
  // 모자. 고른 것만 보인다
  part(1, 1, () => { b.tube([[0, .98, -.262], [0, .84, -.285], [0, .70, -.28], [0, .58, -.27]], [.045, .042, .036, .026], 7, { c: HAIR, k: F }); for (const s of [-1, 1]) b.box(.075, .12, .012, { x: s * .035, y: .56, z: -.28, rz: s * .28, c: 0xd23a3a, k: F }); b.ball(.032, .03, .025, 7, { x: .16, y: 1.23, z: .15, c: 0xe9b949, k: F }); for (let i = 0; i < 5; i++) b.ball(.022, .022, .014, 6, { x: .16 + Math.cos(i * 1.257) * .036, y: 1.235 + Math.sin(i * 1.257) * .036, z: .15, c: 0xe8566a, k: F }); });
  part(1, 2, () => { b.lathe([[.285, 1.09], [.284, 1.17], [.24, 1.27], [.13, 1.335], [0, 1.35]], 20, { z: -.01, c: 0x7c2034, k: F }); b.lathe([[.283, 1.065], [.305, 1.085], [.3, 1.125], [.282, 1.14]], 20, { z: -.01, c: WHITE, k: K.fur }); b.ball(.032, .032, .032, 8, { y: 1.36, z: -.01, c: 0xe9b949, k: F }); b.ball(.026, .026, .014, 7, { y: 1.18, z: .27, c: 0x54b89a, k: F }); for (const s of [-1, 1]) b.tube([[s * .27, 1.08, .06], [s * .262, .95, .1], [s * .2, .84, .15]], .010, 4, { c: 0xd8402f, k: F }); });
  part(1, 3, () => { b.lathe([[.44, 1.205], [.43, 1.215], [.2, 1.235], [.185, 1.25], [.165, 1.43], [.155, 1.445], [0, 1.45]], 26, { c: 0x17161a, k: F }); b.lathe([[.186, 1.245], [.19, 1.275]], 20, { c: 0x5a3f7a, k: F }); for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const t = i / 8; b.ball(.012, .012, .012, 5, { x: s * (.262 - .16 * t * t), y: 1.18 - .44 * t, z: .11 + .1 * Math.sin(t * 3.1), c: i % 3 ? 0xd98a3a : 0x7a2f1c, k: F }); } } });
  part(1, 4, () => { b.lathe([[.284, 1.07], [.29, 1.15], [.245, 1.27], [.13, 1.335], [0, 1.35]], 20, { z: -.012, c: 0xf0a63c, k: F }); for (const s of [-1, 1]) { b.ball(.066, .07, .036, 9, { x: s * .19, y: 1.31, z: -.01, c: 0xf0a63c, k: F }); b.ball(.038, .04, .02, 7, { x: s * .19, y: 1.31, z: .022, c: 0xf7d9b8, k: F }); b.ball(.026, .03, .014, 7, { x: s * .085, y: 1.205, z: .262, c: WHITE, k: F }); b.ball(.014, .017, .012, 6, { x: s * .085, y: 1.205, z: .273, c: 0x1a1210, k: F }); for (const y of [1.17, 1.22]) b.box(.06, .014, .012, { x: s * .235, y, z: .165, ry: s * .95, c: 0x2a1a14, k: F }); } b.ball(.022, .016, .014, 6, { y: 1.165, z: .28, c: 0x3a1c16, k: F }); for (const [w, y] of [[.1, 1.265], [.07, 1.29], [.04, 1.312]]) b.box(w, .012, .012, { y, z: .235 - (y - 1.265) * 1.2, rx: -.7, c: 0x2a1a14, k: F }); });
  part(1, 5, () => { const n = 26; for (let i = 0; i < n; i++) { const y = 1 - i / (n - 1) * 1.02, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; const X = Math.cos(a) * r, Z = Math.sin(a) * r; if (Z > .5 && y < .5) continue; b.ball(.085, .08, .085, 7, { x: X * .245, y: 1.1 + y * .215, z: Z * .235 - .02, c: 0xfbf3e4, k: K.fur }); } for (const s of [-1, 1]) { b.tube([[s * .2, 1.25, 0], [s * .29, 1.29, -.03], [s * .335, 1.21, -.01], [s * .315, 1.135, .04], [s * .27, 1.15, .07]], [.04, .038, .032, .024, .012], 7, { c: 0xc79a5c, k: F }); b.ball(.055, .026, .03, 7, { x: s * .3, y: 1.07, z: .02, rz: -s * .5, c: 0xe9c3ac, k: F }); } });
  const g = b.geo(); g.setAttribute('aBone', new T.Float32BufferAttribute(bone, 1)); g.setAttribute('aOnly', new T.Float32BufferAttribute(only, 1)); return g;
}

const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, bump = (a, b, c, d, t) => S(a, b, t) * (1 - S(c, d, t));
/** 몸짓 길이(초). 1 세배 2 손 흔들기 3 새해 인사 4 종 치기 5 풍등 6 불꽃 */
export const LONG = [0, 3.9, 2, 1.7, 1.3, 2.1, 1.6];
const P = { a: [0, 0, 0, 0], b: [0, 0, 0, 0], c: [0, 0, 0, 0] };
function pose(o, now) {
  const v = o.speed || 0, k = Math.min(1, v / 2.6), run = S(3.4, 5.5, v), s = Math.sin(o.phase || 0), amp = (.62 + .34 * run) * k, idle = (1 - k) * Math.sin(now * 1.7 + (o.id || 0) * 1.3), { a, b, c } = P;
  a[0] = s * amp; a[1] = -s * amp; a[2] = -s * amp * .85 + idle * .03; a[3] = s * amp * .85 + idle * .03; b[0] = .16 + idle * .025 + run * .12; b[1] = b[0]; b[2] = .05 * k + .13 * run; b[3] = -.04 * run + idle * .02; c[0] = -Math.abs(Math.cos(o.phase || 0)) * (.028 + .03 * run) * k; c[1] = idle * .012; c[2] = 0;
  if (o.air > .02) { const q = Math.min(1, o.air); a[0] = mix(a[0], -.5, q); a[1] = mix(a[1], .35, q); b[0] = mix(b[0], .95, q); b[1] = mix(b[1], .95, q); }
  if (o.play && o.play.phase !== WAIT) return playPose(o, now);
  const t = o.signAt != null ? now - o.signAt : 99, n = o.sign | 0; if (t < 0 || !(t < (LONG[n] || 0))) return P;
  if (n === 1) { const up = bump(0, .55, 1.25, 1.7, t), kneel = bump(.7, 1.25, 2.9, 3.6, t), low = bump(1.2, 1.75, 2.45, 3.0, t); a[0] = a[1] = kneel * 1.42; c[0] = kneel * .285; c[1] = kneel * .34; b[2] = kneel * .12 + low * 1.05; b[3] = low * .28; a[2] = a[3] = -(up * 1.95 + low * 2.05 + kneel * .35 * (1 - low)); b[0] = b[1] = .16 - .5 * Math.max(up, low); }
  else if (n === 2) { const u = bump(0, .25, 1.65, 2, t); b[1] = mix(b[1], 2.62 + Math.sin(t * 13) * .32, u); a[3] = mix(a[3], -.12, u); c[2] = 0; b[3] -= u * .08; }
  else if (n === 3) { const u = bump(0, .35, 1.0, 1.6, t); b[2] += u * .66; b[3] += u * .2; a[2] = a[3] = mix(a[2], -.75, u); b[0] = b[1] = mix(b[0], -.32, u); }
  else if (n === 4) { const pull = bump(0, .4, .5, .66, t), hit = bump(.48, .66, .85, 1.25, t); a[2] = a[3] = -1.25 + pull * .75 - hit * .3; b[0] = b[1] = -.12; b[2] = -pull * .2 + hit * .26; }
  else if (n === 5) { const u = bump(0, .7, 1.5, 2.1, t); a[2] = a[3] = mix(a[2], -2.75, u); b[0] = b[1] = mix(b[0], .1, u); b[3] -= u * .42; }
  else if (n === 6) { const u = bump(0, .3, 1.1, 1.6, t); a[3] = mix(a[3], -2.9, u); b[3] -= u * .4; c[0] -= u * .05 * Math.abs(Math.sin(t * 9)); }
  return P;
}
const mix = (a, b, k) => a + (b - a) * k;

/** 노는 몸짓. 기록의 마지막 동작과 지난 시간만으로 정해지므로 보는 사람마다 같다 */
function playPose(o, now) {
  const p = o.play, t = Math.max(0, now - o.playAt), { a, b, c } = P, end = p.phase === END, sway = Math.sin(now * 1.9 + (o.id || 0)); c[0] = c[1] = c[2] = 0; b[0] = b[1] = .16; b[2] = b[3] = 0; a[0] = a[1] = 0; a[2] = a[3] = sway * .03;
  const lose = end && (p.game === YUT ? p.yut && (p.yut.p[side(o)].some(v => v !== OUT)) : p.flags & LOSE || p.act === ACT.drop || p.act === ACT.snap), happy = end && !lose ? S(.25, .6, t) : 0;
  if (p.game === YUT) {
    const y = p.yut, me = side(o), mine = y && y.turn === me && !end; a[0] = a[1] = 1.42; c[0] = .285; c[1] = .34; a[2] = a[3] = -.42 + sway * .02; b[2] = .1; b[3] = .1;
    if (mine && y.stage === 0) { const shake = Math.sin(now * 9) * .1; a[2] = a[3] = -.85 + shake; b[0] = b[1] = -.2; }
    if (y && y.ply && !y.move && y.by === me && t < 1) { const up = bump(0, .22, .4, .95, t); a[2] = a[3] = mix(-.5, -2.1, up); b[0] = b[1] = mix(-.15, .35, up); b[3] -= up * .3; }
    if (y && y.move && y.move.side === me && t < 1.1) { const r = bump(0, .2, .7, 1.1, t); a[3] = mix(a[3], -1.25, r); b[2] += r * .42; }
    if (y && t < 1.6 && t > .8 && !y.move && (y.bits === 0 || y.bits === 15) && y.by === me) { a[2] = a[3] = -2.7; b[0] = b[1] = .35 + Math.sin(now * 16) * .12; }
  } else if (p.game === TUHO) {
    const n = p.shots ? p.shots.length : 0, thrown = n ? bump(0, .1, .25, .6, t) : 0; a[3] = -1.5 - (n ? 1 - S(.5, .9, t) : 0) * .1 + sway * .03; a[3] = mix(a[3], -.95, thrown); b[2] = .04 + thrown * .2; a[0] = -.16; a[1] = .2; b[0] = .3;
  } else if (p.game === JEGI) {
    const k = Math.max(bump(p.T - .24, p.T - .03, p.T, p.T + .16, t), p.seq ? 1 - S(0, .24, t) : 0), f = Math.min(1, t / p.T); a[1] = -1.12 * k; a[0] = .06 * k; b[0] = b[1] = .62 + k * .3 + sway * .05; b[2] = k * .12; b[3] = .16 - Math.sin(f * 3.14) * .5; c[0] = -.03 * k;
  } else if (p.game === TOP) {
    const hit = [ACT.whip, ACT.best, ACT.tangle].includes(p.act) ? bump(0, .07, .2, .45, t) : 0; b[2] = .34 + hit * .2; b[3] = .12; a[3] = -1.05 - (1 - hit) * .35; b[1] = .12; a[0] = -.22; a[1] = .24; c[0] = .02;
  } else if (p.game === KITE) {
    const go = p.hold && !end ? Math.sin(now * 15) * .14 : Math.sin(now * 2) * .04; a[2] = -1.05 + go; a[3] = -1.05 - go; b[0] = b[1] = -.18; b[2] = -.08; b[3] = -.42; c[2] = p.side ? -p.side * .2 : 0;
  }
  if (happy) { a[2] = a[3] = mix(a[2], -2.75 + Math.sin(now * 8) * .16, happy); b[0] = b[1] = mix(b[0], .4, happy); b[3] = mix(b[3], -.15, happy); if (p.game !== YUT) c[0] = -Math.abs(Math.sin(now * 6)) * .1 * happy * (t < 4 ? 1 : 0); }
  else if (lose) { const k = S(.3, .9, t); b[3] = mix(b[3], .34, k); b[2] = mix(b[2], .14, k); if (p.game !== YUT) a[2] = a[3] = mix(a[2], .02, k); }
  return P;
}

export function makeFolk(world, max = 110) {
  const geo = bodyGeo(), mat = material({ FOLK: 1, TINT: 1 }), mesh = new T.InstancedMesh(geo, mat, max), at = (n, s) => { const a = new T.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(T.DynamicDrawUsage); geo.setAttribute(n, a); return a; };
  const A = at('aPa', 4), B = at('aPb', 4), C = at('aPc', 4), T1 = at('aT1', 3), T2 = at('aT2', 3), all = [A, B, C, T1, T2]; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; mesh.userData.shadow = depthFolk(); world.scene.add(mesh); world.twin(mesh);
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), col = new T.Color(), lin = (arr, i, hex) => { col.setHex(hex, T.LinearSRGBColorSpace); arr[i * 3] = col.r ** 2.2; arr[i * 3 + 1] = col.g ** 2.2; arr[i * 3 + 2] = col.b ** 2.2; };
  return {
    mesh, max,
    /** list: {x,y,z,ry,speed,phase,look,air,sign,signAt,s} */
    draw(list, now) {
      let n = 0; for (const o of list) { if (n >= max) break; const L = unpack(o.look), p = pose(o, now); m.compose(v.set(o.x, o.y, o.z), q.setFromEuler(e.set(0, o.ry, 0)), one.setScalar(o.s ?? 1.08)); m.toArray(mesh.instanceMatrix.array, n * 16); A.array.set(p.a, n * 4); B.array.set(p.b, n * 4); p.c[3] = L.hat + 1 + 16 * (10 + L.dress); C.array.set(p.c, n * 4); lin(T1.array, n, TOPS[L.top][1]); lin(T2.array, n, LOWS[L.low][1]); n++; }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; for (const a of all) a.needsUpdate = true;
    }
  };
}
