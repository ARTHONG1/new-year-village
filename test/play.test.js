import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/play.js';

const seeded = n => () => (n = (n * 1103515245 + 12345) % 2147483648) / 2147483648;
const run = (s, sec, f) => { for (let t = 0; t < sec && s.phase === P.PLAY; t += 1 / 60) { P.tick(s, 1 / 60); f && f(s); } return s; };

test('윷 이름: 등만 보이면 모, 배 하나가 표시한 가락이면 빽도', () => {
  assert.deepEqual([0, 1, 2, 3, 7, 15].map(P.value), [5, -1, 1, 2, 3, 4]);
});
test('윷판: 모서리에 멈추면 지름길, 지나치면 바깥길', () => {
  assert.deepEqual(P.walk(P.OFF, 5), [1, 2, 3, 4, 5]);
  assert.deepEqual(P.walk(5, 3), [20, 21, 22]); assert.deepEqual(P.walk(4, 3), [5, 6, 7]);
  assert.deepEqual(P.walk(10, 5), [25, 26, 22, 27, 28]); assert.deepEqual(P.walk(21, 4), [22, 23, 24, 15]);
  assert.deepEqual(P.walk(22, 3), [27, 28, 0]); assert.deepEqual(P.walk(18, 2), [19, 0]); assert.deepEqual(P.walk(18, 5), [19, 0, P.OUT]);
  assert.deepEqual(P.walk(0, 1), [P.OUT]); assert.deepEqual(P.walk(1, -1), [0]); assert.deepEqual(P.walk(20, -1), [5]); assert.deepEqual(P.walk(P.OFF, -1), []);
});
test('윷: 윷과 모는 한 번 더, 도는 차례가 끝난다', () => {
  const y = P.newYut(); P.toss(y, 15); assert.equal(y.stage, 0); P.toss(y, 2); assert.equal(y.stage, 1); assert.deepEqual(y.q, [4, 1]);
  assert.ok(P.step(y, 0, 0)); assert.equal(y.turn, 0); assert.ok(P.step(y, 0, 1)); assert.equal(y.turn, 1); assert.deepEqual(y.p[0], [4, 1]);
});
test('윷: 잡으면 돌려보내고 한 번 더, 업으면 함께 간다', () => {
  const y = P.newYut(); y.p = [[3, 3], [4, P.OFF]]; P.toss(y, 2); assert.equal(P.options(y).length, 1); P.step(y, 0, 1);
  assert.deepEqual(y.p, [[4, 4], [P.OFF, P.OFF]]); assert.equal(y.turn, 0); assert.equal(y.stage, 0); assert.equal(y.more, 0);
});
test('윷: 판에 말이 없으면 빽도는 그냥 넘어간다', () => { const y = P.newYut(); P.toss(y, 1); assert.equal(y.turn, 1); assert.equal(y.stage, 0); assert.deepEqual(y.q, []); });
test('윷: 마을 사람끼리 두면 300판 모두 끝난다', () => {
  const r = seeded(7); let wins = 0, plies = 0;
  for (let g = 0; g < 300; g++) {
    const y = P.newYut(g & 1); let n = 0;
    while (P.winner(y) < 0) { assert.ok(++n < 600); if (y.stage === 0) assert.ok(P.toss(y, P.sticks(r))); else { const o = P.think(y, r); assert.ok(o); assert.ok(P.step(y, o[0], o[1])); } assert.ok(P.sane(y)); const s = P.start(P.YUT); s.yut = y; assert.deepEqual(P.unpack(P.pack(s, 9)).yut, y); }
    assert.equal(y.stage, 2); wins += P.winner(y); plies += y.ply;
  }
  assert.ok(wins > 110 && wins < 190); assert.ok(plies / 300 < 70);
});
test('투호: 가운데는 1점, 귀는 2점, 멀면 0점. 열 번 던지면 끝', () => {
  assert.equal(P.pot(128, 128), 1); assert.equal(P.pot(128 + 45, 128), 2); assert.equal(P.pot(128 - 45, 128), 2); assert.equal(P.pot(250, 128), 0); assert.equal(P.pot(128, 240), 0);
  const s = run(P.start(P.TUHO), 90, s => { const k = s.stage ? P.swing(s.clock, P.POWERS) : P.swing(s.clock + P.AIMS / 4, P.AIMS); if (Math.abs(k) < .04) P.press(s); });
  assert.equal(s.phase, P.END); assert.equal(s.shots.length, 10); assert.equal(s.score, 10);
});
test('제기: 때맞춰 차면 이어지고 놓치면 끝', () => {
  const s = run(P.start(P.JEGI), 40, s => { if (s.score < 30 && s.t >= s.due - .01) P.press(s); });
  assert.equal(s.phase, P.END); assert.equal(s.score, 30); assert.equal(s.act, P.ACT.drop);
  const e = P.start(P.JEGI); P.tick(e, .2); assert.equal(P.press(e), 0); assert.equal(e.phase, P.PLAY); // 너무 이른 헛발은 봐 준다
});
test('팽이: 가만두면 금방 서고, 잘 치면 오래 돈다', () => {
  const idle = run(P.start(P.TOP), 300), good = run(P.start(P.TOP), 300, s => { if (Math.abs(P.swing(s.t, P.TOPS)) < .1) P.press(s); });
  assert.ok(idle.score > 90 && idle.score < 160, idle.score); assert.ok(good.score > 500 && good.score < 1000, good.score); assert.equal(good.phase, P.END);
});
test('연: 안 풀면 줄이 끊기고, 계속 풀면 못 오르고, 번갈아 하면 높이 난다', () => {
  const never = run(P.start(P.KITE, 5), 60); assert.equal(never.act, P.ACT.snap);
  const all = P.start(P.KITE, 5); P.press(all); run(all, 60);
  const s = run(P.start(P.KITE, 5), 60, s => { if (s.pull > 70) P.press(s); if (s.pull < 25) P.release(s); });
  assert.equal(s.act, P.ACT.done); assert.ok(s.score > all.score * 4, s.score + '/' + all.score); assert.ok(s.score > 120 && s.score < 900);
});
test('기록은 다섯 놀이 모두 넣은 그대로 나온다', () => {
  for (let g = 1; g <= 5; g++) {
    const s = P.start(g, 3); s.spot = 7; s.partner = 77; s.flags = P.DUEL | P.HOST; run(s, 1.4, s => { if (g !== P.JEGI && s.t > .5) P.press(s); });
    const b = P.pack(s, 4000000000); assert.equal(b.length, 40); const v = P.unpack(b);
    for (const k of ['game', 'phase', 'flags', 'spot', 'partner', 'score', 'seq', 'act']) assert.equal(v[k], s[k], g + k);
    if (s.shots) assert.deepEqual(v.shots, s.shots); if (g === P.KITE) assert.ok(Math.abs(v.h - s.h) < .06);
  }
});
test('엉터리 기록은 버리고 절대 터지지 않는다', () => {
  for (const f of [0, 33, 255]) assert.equal(P.unpack(new Uint8Array(40).fill(f)), null);
  const r = seeded(3); for (let i = 0; i < 20000; i++) { const b = Uint8Array.from({ length: 40 }, () => r() * 256); b[4] = 1 + r() * 5; b[5] = 1 + r() * 3; b[6] &= 15; b[7] %= 40; b[16] %= 10; const v = P.unpack(b); if (v) for (const k of ['score', 'since', 'h', 'e', 'T']) if (k in v) assert.ok(Number.isFinite(v[k])); }
});
test('투호 점수는 던진 자리로 다시 셈해서 속일 수 없다', () => { const s = P.start(P.TUHO); s.shots = [[128, 128], [250, 250]]; s.score = 999; assert.equal(P.unpack(P.pack(s, 5)).score, 1); });
test('짝 찾기: 몇 명이 어떤 순서로 와도 둘씩 짝이 되고 고리가 없다', () => {
  const r = seeded(11);
  for (let round = 0; round < 200; round++) {
    const n = 2 + Math.floor(r() * 9), all = Array.from({ length: n }, () => ({ id: 1 + Math.floor(r() * 4e9), play: { game: 3, phase: P.WAIT, partner: 0 }, seen: new Map() }));
    for (let k = 0; k < 3000; k++) { // 소식이 늦게, 섞여서 간다
      const a = all[Math.floor(r() * n)], from = all[Math.floor(r() * n)]; if (from !== a) a.seen.set(from.id, { id: from.id, play: { ...from.play } });
      const got = P.pair(a.play, a.id, [...a.seen.values()]); a.play.partner = got.partner; a.play.phase = got.ready ? P.PLAY : P.WAIT;
    }
    const left = all.filter(a => { const b = all.find(v => v.id === a.play.partner); return !(b && b.play.partner === a.id); });
    assert.ok(left.length === n % 2, `${n}명 중 ${left.length}명 남음`);
    for (const a of all) if (a.play.phase === P.PLAY) assert.equal(all.find(v => v.id === a.play.partner).play.partner, a.id);
  }
});
