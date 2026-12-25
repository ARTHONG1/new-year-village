// 놀이 다섯 가지의 규칙과, 노는 모습을 남에게 알리는 40바이트 기록. 화면과 three를 모른다
export const YUT = 1, TUHO = 2, JEGI = 3, TOP = 4, KITE = 5;
export const NAMES = ['', '윷놀이', '투호', '제기차기', '팽이치기', '연날리기'];
export const WAIT = 1, PLAY = 2, END = 3; // 짝 기다림, 노는 중, 끝남
export const SIZE = 40, SPOTS = 40;
export const DUEL = 1, HOST = 2, BOT = 4, LOSE = 8; // flags
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), byte = v => clamp(Math.round(v), 0, 255);
// -1..1을 고르게 오가는 바늘
export const swing = (t, period) => { const k = ((t / period) % 1 + 1) % 1; return k < .5 ? k * 4 - 1 : 3 - k * 4; };

// ── 윷 ───────────────────────────────────────────────
// 자리: 0 참먹이, 1~19 바깥길, 20·21·22(방)·23·24는 5에서 15로, 25·26·22·27·28은 10에서 0으로
export const OFF = 255, OUT = 254, THROWS = 5;
export const CALL = { '-1': '빽도', 1: '도', 2: '개', 3: '걸', 4: '윷', 5: '모' };
const ALONG = { 19: 0, 21: 22, 22: 23, 24: 15, 26: 22, 28: 0 }, TURN = { 5: 20, 10: 25, 22: 27 }, BACK = { 0: 19, 20: 5, 25: 10, 22: 21, 27: 22 };
export function walk(from, n) { // 지나는 자리들. 마지막이 도착지
  if (from === OUT) return [];
  if (n < 0) return from === OFF ? [] : [BACK[from] ?? from - 1];
  const path = []; let at = from, before = -1;
  for (let i = 0; i < n; i++) {
    let to;
    if (at === OFF) to = 1; else if (at === 0) { path.push(OUT); break; }
    else if (!i && at in TURN) to = TURN[at];
    else if (at === 22) to = before === 26 ? 27 : 23;
    else to = ALONG[at] ?? at + 1;
    before = at; at = to; path.push(at);
  }
  return path;
}
export const sticks = (rnd = Math.random) => { let b = 0; for (let i = 0; i < 4; i++) if (rnd() < .6) b |= 1 << i; return b; }; // 켜진 비트 = 배가 보임, 0번이 빽도 표시
export const value = b => { const n = (b & 1) + (b >> 1 & 1) + (b >> 2 & 1) + (b >> 3 & 1); return n === 0 ? 5 : n === 1 && b & 1 ? -1 : n; };
export const newYut = (turn = 0) => ({ ply: 0, turn, stage: 0, p: [[OFF, OFF], [OFF, OFF]], q: [], more: 0, bits: 15, by: 0, move: null, left: 20 });
export const winner = y => y.p[0].every(v => v === OUT) ? 0 : y.p[1].every(v => v === OUT) ? 1 : -1;
export function options(y) { // [던진 것, 말, 도착지]. 업힌 말은 하나로 친다
  const out = []; if (y.stage !== 1 || winner(y) >= 0) return out;
  y.q.forEach((n, i) => { if (y.q.indexOf(n) !== i) return; y.p[y.turn].forEach((at, k) => { if (k && at === y.p[y.turn][0]) return; const w = walk(at, n); if (w.length) out.push([i, k, w[w.length - 1]]); }); });
  return out;
}
function settle(y) { // 쓸 것이 없으면 차례를 넘긴다
  if (winner(y) >= 0) { y.stage = 2; return y; }
  if (y.stage === 1 && !options(y).length) { y.q = []; if (y.more) { y.more = 0; y.stage = 0; } else { y.turn ^= 1; y.stage = 0; } }
  return y;
}
export function toss(y, bits) {
  if (y.stage !== 0) return false;
  const n = value(bits); y.q.push(n); y.bits = bits; y.by = y.turn; y.move = null; y.ply++;
  if (n < 4 || y.q.length >= THROWS) y.stage = 1;
  settle(y); return true;
}
export function step(y, i, k) {
  const hit = options(y).find(o => o[0] === y.q.indexOf(y.q[i]) && y.p[y.turn][o[1]] === y.p[y.turn][k]); if (!hit) return false;
  const mine = y.p[y.turn], foe = y.p[y.turn ^ 1], from = mine[k], to = hit[2];
  const n = y.q[i], pair = from !== OFF; let caught = 0;
  mine.forEach((v, j) => { if (j === k || pair && v === from) mine[j] = to; });
  if (to !== OUT) foe.forEach((v, j) => { if (v === to) { foe[j] = OFF; caught = 1; } });
  if (caught) y.more = 1;
  y.q.splice(i, 1); y.move = { side: y.turn, k, from, n, caught }; y.ply++;
  settle(y); return true;
}
export function think(y, rnd = Math.random) { // 마을 사람의 수
  let best = null, top = -1e9;
  for (const o of options(y)) {
    const from = y.p[y.turn][o[1]], to = o[2], foe = y.p[y.turn ^ 1], ally = y.p[y.turn][o[1] ^ 1];
    const s = (to === OUT ? 60 : 0) + (to !== OUT && foe.includes(to) ? 80 : 0) + (to === 5 || to === 10 || to === 22 ? 18 : 0) + (to === ally && to !== OUT ? 14 : 0) + (from === OFF ? 6 : 0) + rnd() * 16;
    if (s > top) { top = s; best = o; }
  }
  return best;
}
const spot = v => v === OFF || v === OUT || v >= 0 && v <= 28;
export const sane = y => spot(y.p[0][0]) && spot(y.p[0][1]) && spot(y.p[1][0]) && spot(y.p[1][1]) && !y.p[0].some(v => v <= 28 && y.p[1].includes(v));

// ── 투호 ─────────────────────────────────────────────
export const ARROWS = 10, FAR = 3.2;
export const land = (a, p) => ({ x: (a - 128) / 127 * .95, z: (p - 128) / 127 * 1.5 }); // 항아리 입에서 벗어난 거리(m)
export function pot(a, p) { const { x, z } = land(a, p); return Math.hypot(x, z * .8) < .23 ? 1 : Math.abs(Math.abs(x) - .34) < .11 && Math.abs(z) < .24 ? 2 : 0; }

// ── 노는 사람 한 명의 상태 ─────────────────────────────
// 모두 { game, phase, flags, spot, partner, score, seq, act, ... }. act와 seq가 바뀌면 새 동작이다
export const ACT = { none: 0, kick: 1, best: 2, drop: 3, shot: 4, whip: 5, tangle: 6, stop: 7, snap: 8, done: 9 };
export const LIMIT = 45; // 연 날리는 시간(초)
export function start(game, seed = 1) {
  const s = { game, phase: PLAY, flags: 0, spot: 0, partner: 0, score: 0, seq: 0, act: 0, t: 0, since: 0 };
  if (game === YUT) s.yut = newYut();
  if (game === TUHO) Object.assign(s, { shots: [], aim: 0, stage: 0, clock: 0 });
  if (game === JEGI) Object.assign(s, { T: 1.5, due: 1.5 });
  if (game === TOP) Object.assign(s, { e: 100, rest: 0 });
  if (game === KITE) Object.assign(s, { h: 6, side: 0, pull: 35, wind: .3, hold: false, left: LIMIT, seed: seed % 97 + 1 });
  return s;
}
const event = (s, act) => { s.act = act; s.seq = s.seq + 1 & 65535; s.since = 0; };
const finish = (s, act) => { event(s, act); s.phase = END; };
export const air = n => Math.max(.62, 1.3 - n * .014), slack = n => Math.max(.08, .2 - n * .002);
export const drain = t => 6 + t * .5;
export const TOPS = 1.5, AIMS = 2.5, POWERS = 2.2, REST = .9;
export const gust = (t, k) => clamp(.5 + .28 * Math.sin(t * .9 + k) + .22 * Math.sin(t * 2.1 + k * 2.3) + .1 * Math.sin(t * 4.7 + k), 0, 1);

export function tick(s, dt) {
  if (s.phase !== PLAY) { s.since += dt; return s; }
  s.t += dt; s.since += dt;
  if (s.game === TUHO) { s.clock += dt; if (s.shots.length >= ARROWS && s.since > 1.3) finish(s, ACT.done); }
  if (s.game === JEGI && s.t > s.due + slack(s.score)) finish(s, ACT.drop);
  if (s.game === TOP) {
    s.e -= drain(s.t) * dt; s.rest = Math.max(0, s.rest - dt); s.score = Math.min(65535, Math.floor(s.t * 10));
    if (s.e <= 0) { s.e = 0; finish(s, ACT.stop); }
  }
  if (s.game === KITE) {
    s.wind = gust(s.t, s.seed); s.left = Math.max(0, LIMIT - s.t); s.side = Math.sin(s.t * .37 + s.seed) * .7 + Math.sin(s.t * .83) * .3;
    if (s.hold) { s.pull -= 48 * dt; if (s.pull > 18) s.h += (7 + 9 * s.wind) * dt; } else s.pull += (16 + 40 * s.wind) * Math.min(1, .3 + s.t / 14) * dt; // 처음에는 바람이 순하다
    if (s.pull < 18) s.h = Math.max(3, s.h - 9 * dt);
    s.pull = Math.max(0, s.pull); s.score = Math.max(s.score, Math.round(s.h));
    if (s.pull >= 100) { s.pull = 100; finish(s, ACT.snap); } else if (!s.left) finish(s, ACT.done);
  }
  return s;
}
export function press(s) { // 단추를 누름. 벌어진 일을 돌려준다
  if (s.phase !== PLAY) return 0;
  if (s.game === TUHO) {
    if (s.shots.length >= ARROWS || s.shots.length && s.since < REST && !s.stage) return 0;
    if (!s.stage) { s.aim = byte(128 + swing(s.clock + AIMS / 4, AIMS) * 127); s.stage = 1; s.clock = 0; return 0; }
    const p = byte(128 + swing(s.clock, POWERS) * 127), n = pot(s.aim, p); s.shots.push([s.aim, p]); s.score += n; s.stage = 0; s.clock = 0; event(s, ACT.shot); return n ? ACT.best : ACT.shot;
  }
  if (s.game === JEGI) {
    const off = s.t - s.due, w = slack(s.score); if (off < -Math.max(.3, w * 1.8)) return 0; // 아직 높이 있을 때는 봐 준다
    if (Math.abs(off) > w) { finish(s, ACT.drop); return ACT.drop; }
    s.score++; s.T = air(s.score); s.due = s.t + s.T; event(s, Math.abs(off) < w * .42 ? ACT.best : ACT.kick); return s.act;
  }
  if (s.game === TOP) {
    if (s.rest > 0) return 0;
    const q = 1 - Math.abs(swing(s.t, TOPS)); s.rest = .45;
    if (q > .72) s.e = Math.min(100, s.e + 24); else if (q > .4) s.e = Math.min(100, s.e + 11); else s.e = Math.max(1, s.e - 7);
    event(s, q > .72 ? ACT.best : q > .4 ? ACT.whip : ACT.tangle); return s.act;
  }
  if (s.game === KITE) s.hold = true;
  return 0;
}
export const release = s => { if (s.game === KITE) s.hold = false; };
export const say = (game, score) => game === TOP ? (score / 10).toFixed(1) + '초' : game === TUHO ? score + '점' : game === JEGI ? score + '개' : game === KITE ? score + 'm' : '';

// ── 40바이트 ─────────────────────────────────────────
// 0 id · 4 놀이 · 5 단계 · 6 flags · 7 자리 · 8 짝 · 12 점수 · 14 seq · 16 동작 · 17 지난 시간(1/20초) · 18~39 놀이마다
export function pack(s, id) {
  const b = new Uint8Array(SIZE), d = new DataView(b.buffer);
  d.setUint32(0, id >>> 0, true); b[4] = s.game; b[5] = s.phase; b[6] = s.flags; b[7] = s.spot; d.setUint32(8, s.partner >>> 0);
  d.setUint16(12, clamp(s.score, 0, 65535)); d.setUint16(14, s.seq); b[16] = s.act; b[17] = byte(s.since * 20);
  if (s.game === YUT && s.yut) {
    const y = s.yut, m = y.move; d.setUint16(18, y.ply); b[20] = y.turn | y.stage << 1 | y.more << 3 | y.by << 4 | (m ? 32 | m.side << 6 | m.k << 7 : 0);
    b.set([...y.p[0], ...y.p[1]], 21); b[25] = y.bits; b[26] = y.q.length; y.q.forEach((n, i) => b[27 + i] = n + 1); if (m) { b[32] = m.from; b[33] = m.n + 1; b[34] = m.caught; } b[35] = byte(y.left);
  }
  if (s.game === TUHO) { b[18] = s.shots.length | s.stage << 4; b[19] = s.aim; s.shots.forEach((v, i) => b.set(v, 20 + i * 2)); }
  if (s.game === JEGI) b[18] = byte(s.T * 100);
  if (s.game === TOP) b[18] = byte(s.e * 2.5);
  if (s.game === KITE) { d.setUint16(18, clamp(Math.round(s.h * 10), 0, 65535)); d.setInt8(20, Math.round(s.side * 100)); b[21] = byte(s.pull * 2.5); b[22] = byte(s.wind * 250); b[23] = byte(s.left * 5); b[24] = s.hold ? 1 : 0; }
  return b;
}
export function unpack(b) { // 말이 안 되는 기록은 null
  if (b.length !== SIZE) return null;
  const d = new DataView(b.buffer, b.byteOffset, SIZE), s = { id: d.getUint32(0, true), game: b[4], phase: b[5], flags: b[6], spot: b[7], partner: d.getUint32(8), score: d.getUint16(12), seq: d.getUint16(14), act: b[16], since: b[17] / 20 };
  if (!s.id || s.game < 1 || s.game > 5 || s.phase < 1 || s.phase > 3 || s.flags > 15 || s.spot >= SPOTS || s.act > 9 || s.partner === s.id) return null;
  if (s.game === YUT) {
    const f = b[20], n = b[26], y = { ply: d.getUint16(18), turn: f & 1, stage: f >> 1 & 3, more: f >> 3 & 1, by: f >> 4 & 1, p: [[b[21], b[22]], [b[23], b[24]]], bits: b[25], q: [], move: null, left: b[35] };
    if (n > THROWS || y.bits > 15 || y.stage > 2 || y.left > 60 || !sane(y)) return null;
    for (let i = 0; i < n; i++) { const v = b[27 + i] - 1; if (!(v in CALL)) return null; y.q.push(v); }
    if (f & 32) { y.move = { side: f >> 6 & 1, k: f >> 7, from: b[32], n: b[33] - 1, caught: b[34] ? 1 : 0 }; if (!spot(y.move.from) || !(y.move.n in CALL)) return null; }
    if (y.stage === 2 !== winner(y) >= 0) return null;
    s.yut = y;
  }
  if (s.game === TUHO) { const n = b[18] & 15; if (n > ARROWS || b[18] > 31) return null; s.stage = b[18] >> 4; s.aim = b[19]; s.shots = []; s.score = 0; for (let i = 0; i < n; i++) { s.shots.push([b[20 + i * 2], b[21 + i * 2]]); s.score += pot(...s.shots[i]); } }
  if (s.game === JEGI) { s.T = b[18] / 100; if (s.T < .5 || s.T > 1.6) return null; }
  if (s.game === TOP) { s.e = b[18] / 2.5; if (s.e > 100) return null; }
  if (s.game === KITE) { s.h = d.getUint16(18) / 10; s.side = d.getInt8(20) / 100; s.pull = b[21] / 2.5; s.wind = b[22] / 250; s.left = b[23] / 5; s.hold = b[24] === 1; if (s.h > 900 || Math.abs(s.side) > 1.01 || s.pull > 100 || s.wind > 1 || s.left > LIMIT + 1) return null; s.score = Math.min(s.score, 900); }
  return s;
}

// ── 짝 찾기 ──────────────────────────────────────────
// id가 큰 쪽이 가장 작은 id의 빈 대기자에게 신청한다. 신청 중인 사람은 받지 않으므로 고리가 생기지 않는다. 진행은 id가 작은 쪽이 맡는다
export function pair(me, id, others, avoid = new Set()) { // me: {game, phase, partner}, others: [{id, play}]. 돌려줌: {partner, ready}
  const same = others.filter(o => o.play && o.play.game === me.game && o.play.phase !== END && !avoid.has(o.id));
  if (me.partner) {
    const o = same.find(v => v.id === me.partner); if (!o) return { partner: me.partner, ready: false, gone: true };
    if (o.play.partner === id) return { partner: o.id, ready: true };
    if (o.play.partner || o.play.phase !== WAIT) return { partner: 0, ready: false }; // 그사이 다른 짝이 생겼다
    return { partner: o.id, ready: me.phase === PLAY };
  }
  const ask = same.filter(o => o.play.partner === id).sort((a, b) => b.play.phase - a.play.phase || a.id - b.id)[0];
  if (ask) return { partner: ask.id, ready: true };
  const low = same.filter(o => o.play.phase === WAIT && !o.play.partner && o.id < id).sort((a, b) => a.id - b.id)[0];
  return { partner: low ? low.id : 0, ready: false };
}
