import test from 'node:test';
import assert from 'node:assert/strict';
import { player, score, brew, NAMES, PARTS, RATE, TOP } from '../src/song.js';

const sheet = score(), total = Math.round(sheet.length * RATE), more = 20 * RATE;
/** 한 바퀴를 돌고 20초 더. 실제로 트는 것처럼 반 초씩 받는다 */
const song = (() => { const p = player(), out = [0, 1, 2, 3].map(() => new Float32Array(total + more)); for (let i = 0; i < total + more; i += RATE / 2) p.take(Math.min(RATE / 2, total + more - i)).forEach((d, c) => out[c].set(d, i)); return out; })();
const night = song.slice(0, 2), dawn = song.slice(2), full = [0, 1].map(c => night[c].map((v, i) => v + dawn[c][i]));
const peak = (o, a = 0, b = o[0].length) => { let p = 0; for (const c of o) for (let i = a; i < b; i++) p = Math.max(p, Math.abs(c[i])); return p; };
const db = (o, a = 0, b = o[0].length) => { let e = 0; for (const c of o) for (let i = a; i < b; i++) e += c[i] * c[i]; return 10 * Math.log10(e / (b - a) / o.length + 1e-15); };
const jump = (o, a, b) => { let m = 0; for (const c of o) for (let i = Math.max(1, a); i < b; i++) m = Math.max(m, Math.abs(c[i] - c[i - 1])); return m; };
const bad = o => o.reduce((s, c) => s + c.reduce((n, v) => n + !Number.isFinite(v), 0), 0);

test('악보: 2~3분이고 마디마다 박자가 맞으며 선율은 다섯 음만 쓴다', () => {
  assert.ok(sheet.length > 120 && sheet.length < 180, `${sheet.length}초`);
  for (const p of PARTS) {
    const bars = p.tune.split('|'), chords = p.chords.split('|'); assert.equal(bars.length, chords.length, p.name);
    bars.forEach((b, i) => assert.equal(b.trim().split(/\s+/).filter(x => x !== '/').reduce((s, x) => s + +x.match(/[\d.]+$/)[0], 0), 4, `${p.name} ${i + 1}마디`));
    chords.forEach((b, i) => assert.equal(b.trim().split(/\s+/).reduce((s, x) => s + +(x.split(':')[1] || 4), 0), 4, `${p.name} ${i + 1}마디 화음`));
  }
  const used = new Set(sheet.melody.map(n => (n.m - 5) % 12)); assert.deepEqual([...used].sort((a, b) => a - b), [0, 2, 4, 7, 9]);
});
test('노래: 깨진 값이 없고 최댓값이 1보다 작다', () => {
  assert.equal(bad(song), 0); assert.ok(peak(night) <= TOP[0] + 1e-6); assert.ok(peak(dawn) <= TOP[1] + 1e-6); assert.ok(peak(full) < 1, `${peak(full)}`); assert.ok(peak(night) > .2);
});
test('이음매: 되풀이되는 곳과 조각 사이에서 튀지 않는다', () => {
  assert.ok(jump(full, total - 2000, total + 2000) <= jump(full, 1, total - 2000)); assert.ok(jump(full, total - 200, total + 200) < .05);
  const p = player(), cut = [997, 22050, 4410, 1024, 100000].map(n => p.take(n)); // 어떻게 잘라 받아도 이어 붙이면 뛰는 곳이 없다
  cut.slice(1).forEach((d, i) => d.forEach((c, k) => assert.ok(Math.abs(c[0] - cut[i][k][cut[i][k].length - 1]) < .08)));
});
test('음량: 4초마다 재도 고르고, 되풀이된 첫머리도 같은 크기다', () => {
  const all = []; for (let i = 0; i + 4 * RATE <= total; i += 4 * RATE) all.push(db(night, i, i + 4 * RATE)); const sorted = all.slice().sort((a, b) => a - b), mid = sorted[all.length >> 1];
  for (const [i, v] of all.entries()) assert.ok(Math.abs(v - mid) < 6.5, `${i * 4}초: ${v.toFixed(1)}dB, 가운데 ${mid.toFixed(1)}dB`);
  assert.ok(Math.abs(db(night, 4 * RATE, 16 * RATE) - db(night, total + 4 * RATE, total + 16 * RATE)) < 2);
  assert.ok(db(dawn) < db(night) && db(dawn) > db(night) - 16, '해돋이 갈래는 밑소리보다 작지만 들릴 만큼은 된다');
});
test('선율: 가야금과 대금이 악보의 음높이를 낸다', () => {
  const at = (o, a, n, f) => { const p = l => { let x = 0, y = 0, z = 0; for (let i = a; i < a + n; i++) { x += o[i] * o[i + l]; y += o[i] ** 2; z += o[i + l] ** 2; } return x / Math.sqrt(y * z + 1e-20); }, P = RATE / f; let best = -2, k = 0; for (let l = Math.floor(P * .92); l <= Math.ceil(P * 1.08); l++) { const v = p(l); if (v > best) { best = v; k = l; } } return Math.abs(1200 * Math.log2(P / k)); };
  for (const kind of ['gaya', 'daegeum']) for (const m of [55, 60, 65, 70, 74]) { const e = { kind, m, at: 0, len: 1.5, v: .8, pan: 0, notes: [{ t: 0, d: 1.5, m, v: .9 }] }, o = player({ ...sheet, list: [e] }).take(RATE)[0], f = 440 * 2 ** ((m - 69) / 12); assert.ok(at(o, RATE * .15 | 0, RATE * .25 | 0, f) < 25, `${kind} ${m}`); }
});
test('효과음: 모두 깨끗하고, 끝이 조용하고, 종은 8초 넘게 남는다', () => {
  for (const name of NAMES) {
    const b = brew(name); let d; while (!(d = b.step())); assert.equal(bad(d), 0, name); assert.ok(peak(d) < 1 && peak(d) > .1, name); const n = d[0].length;
    if (name === 'sea') assert.ok(Math.abs(d[0][0] - d[0][n - 1]) < .1, '파도가 이어지는 곳'); else assert.ok(peak(d, n - 40) < .01 && peak(d, 0, 2) < .1, name);
    if (name === 'bell') { assert.ok(db(d, 8 * RATE, 9 * RATE) > db(d, RATE, 2 * RATE) - 30, '여운'); const e = []; for (let t = 1; t < 7; t += .1) e.push(db(d, t * RATE | 0, (t + .1) * RATE | 0)); const ups = e.filter((v, i) => i && i < e.length - 1 && v > e[i - 1] && v >= e[i + 1]).length; assert.ok(ups >= 2, `맥놀이 ${ups}번`); }
  }
});
