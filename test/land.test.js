import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/land.js';

/** 목표를 향해 실제 걸음 함수로 걷는다. 남은 거리를 돌려준다 */
function walk(p, x, z, sec = 12) {
  for (let t = 0; t < sec; t += 1 / 30) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < .4) return d; L.stride(p, dx / d * 3.6, dz / d * 3.6, 1 / 30); p.y = L.floor(p.x, p.z); }
  return Math.hypot(x - p.x, z - p.z);
}
const start = () => ({ x: L.SPAWN.x, z: L.SPAWN.z, y: L.floor(L.SPAWN.x, L.SPAWN.z) });

/** 걸음 함수로 갈 수 있는 1m 칸을 모두 찾는다 */
function reach() {
  const s = start(), key = (x, z) => Math.round(x) + ',' + Math.round(z), seen = new Map([[key(s.x, s.z), s]]), queue = [s];
  while (queue.length) { const a = queue.shift(); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = Math.round(a.x) + dx, z = Math.round(a.z) + dz, k = key(x, z); if (seen.has(k)) continue; const p = { ...a }; if (walk(p, x, z, .8) < .45) { seen.set(k, p); queue.push(p); } } }
  return seen;
}

test('시작한 곳에서 길을 따라 정자, 종, 바닷가까지 걸어간다', () => {
  for (const [i, path] of L.PATHS.entries()) {
    const p = i ? { x: path[0][0], z: path[0][1], y: L.floor(path[0][0], path[0][1]) } : start();
    for (const q of path) { const left = walk(p, q[0], q[1]); assert.ok(left < 1.8, `길 ${i}의 (${q[0].toFixed(1)}, ${q[1].toFixed(1)}) 앞에서 막힘: ${left.toFixed(2)}m`); }
  }
});

test('정자와 종각 마루에 올라선다', () => {
  const p = { x: 36.2, z: -40.6 }; p.y = L.floor(p.x, p.z); const step = L.place(L.PAVILION, 0, 5); walk(p, step.x, step.z);
  assert.ok(walk(p, L.PAVILION.x, L.PAVILION.z) < .5); assert.ok(Math.abs(p.y - L.PAVILION.deck) < .01, `높이 ${p.y}`);
});

test('복주머니, 소원나무, 양 목장에 모두 닿을 수 있다', () => {
  const seen = [...reach().values()], close = (x, z) => Math.min(...seen.map(p => Math.hypot(p.x - x, p.z - z)));
  for (const [i, o] of L.POUCHES.entries()) assert.ok(close(o.x, o.z) < 1.3, `복주머니 ${i}: ${close(o.x, o.z).toFixed(2)}m`);
  assert.ok(close(L.TREE.x, L.TREE.z) < 2.6); assert.ok(close(L.MEADOW.x, L.MEADOW.z) < 1.3); assert.ok(close(L.BELL.x, L.BELL.z) < 2.6);
  for (const p of seen) assert.ok(p.y > -.5 && L.HOUSES.every(o => L.outside(o, p.x, p.z) > 0), `들어가면 안 되는 곳 (${p.x}, ${p.z})`);
});

test('땅의 값이 모두 정상이고 길은 물 위에 있다', () => {
  assert.ok(L.grid.every(Number.isFinite));
  for (const p of L.PATHS) for (const q of p) assert.ok(q[2] > .2, `물에 잠긴 길 (${q})`);
  assert.ok(L.LAMPS.length > 15 && L.PINES.length > 40 && L.ROCKS.length > 25, `등 ${L.LAMPS.length}, 소나무 ${L.PINES.length}, 바위 ${L.ROCKS.length}`);
});

test('금실은 담장과 집을 피해 첫 복에 닿는다', () => {
  for (const path of L.THREADS) {
    const [[x,z]] = path, p = { x,z,y:L.floor(x,z) };
    for (const [a,b] of path) {
      const point={x:a,z:b}; L.push(point);
      assert.ok(Math.hypot(point.x-a,point.z-b)<.001,`막힌 길 ${a},${b}`);
      assert.ok(walk(p,a,b)<.5);
    }
    assert.ok(L.POUCHES.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<1.25));
  }
});
