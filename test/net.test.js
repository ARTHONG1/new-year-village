import test from 'node:test';
import assert from 'node:assert/strict';

// 접속자마다 실제 net.js를 따로 불러온다. 바깥 중계 대신 메모리 안에서 MQTT 패킷을 전한다.
let sequence = 0;
const PRE = 'arthong1/nyvtest/';
function simulate(t, { search = '?netTest', hostname = 'localhost' } = {}) {
  let clock = 0, seed = 123456;
  const clients = [], sockets = [], queue = [], timers = new Set(), sent = { place: 0, sign: 0, all: 0 }, topics = new Set(), dead = new Set();
  const me = { x: 0, y: 0, z: 0, ry: 0, speed: 1, ground: true };
  t.mock.method(performance, 'now', () => clock);
  t.mock.method(Math, 'random', () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32));
  t.mock.method(globalThis, 'setTimeout', (fn, delay) => { const timer = { fn, delay, at: clock + delay }; timers.add(timer); return timer; });
  t.mock.method(globalThis, 'clearTimeout', timer => timers.delete(timer));
  const publish = (from, topic, b) => { topics.add(topic); for (const s of sockets) if (s.url === from.url && s.subs.has(topic)) queue.push([s, b]); };
  class Socket {
    readyState = 0; bufferedAmount = 0; subs = new Set(); will = null; mute = false; log = [];
    constructor(url) { this.url = url; sockets.push(this); }
    send(data) {
      const b = Uint8Array.from(data); if (this.mute) return; // 브라우저처럼 보내는 순간 복사한다
      assert.equal(this.readyState, 1); assert.equal(b[1], b.length - 2, '짧은 패킷만 보낸다'); sent.all++; this.log.push(b);
      const text = at => Buffer.from(b.slice(at + 2, at + 2 + (b[at] << 8 | b[at + 1]))).toString();
      if (b[0] === 0x10) { const id = text(12), w = 14 + id.length, topic = text(w); this.will = [topic, publishPacket(topic, b.slice(-4))]; queue.push([this, Uint8Array.of(0x20, 2, 0, 0)]); }
      else if (b[0] === 0x82) { this.subs.add(text(4)); queue.push([this, Uint8Array.of(0x90, 3, b[2], b[3], 0)]); }
      else if (b[0] === 0xa2) this.subs.delete(text(4));
      else if (b[0] === 0xc0) queue.push([this, Uint8Array.of(0xd0, 0)]);
      else if (b[0] === 0xe0) this.will = null;
      else { assert.equal(b[0], 0x30); const topic = text(2), n = b.length - 4 - topic.length; if (n === 30) sent.place++; if (n === 7) sent.sign++; publish(this, topic, b); }
    }
    close() { if (this.readyState === 3) return; this.readyState = 3; this.subs.clear(); if (this.will) publish(this, ...this.will); this.onclose?.(); }
    get(b) { this.onmessage?.({ data: Uint8Array.from(b).buffer }); }
  }
  let handlers = null;
  const listen = (type, fn) => { (handlers[type] ??= []).push(fn); };
  const mocks = { location: { hostname, search }, document: { hidden: false, addEventListener: listen }, addEventListener: listen, WebSocket: Socket };
  const old = Object.getOwnPropertyDescriptors(globalThis);
  for (const key in mocks) Object.defineProperty(globalThis, key, { value: mocks[key], configurable: true, writable: true });
  t.after(() => { for (const key in mocks) if (old[key]) Object.defineProperty(globalThis, key, old[key]); else delete globalThis[key]; });
  async function enter(n, key = 'home') {
    for (let i = 0; i < n; i++) {
      const c = { ...await import(`../src/net.js?simulation=${sequence++}`) };
      handlers = c.handlers = {}; c.startNet(key); clients.push(c);
      open();
    }
    return clients.slice(-n);
  }
  // 막히지 않은 중계는 바로 열린다
  function open() { for (const s of sockets) if (s.readyState === 0 && !dead.has(s.url)) { s.readyState = 1; s.onopen?.(); } }
  function run(ms, each) {
    const before = sent.place;
    for (let f = 0; f < ms; f += 50) {
      clock += 50;
      for (const timer of [...timers]) if (timer.at <= clock) { timers.delete(timer); timer.fn(); }
      open();
      for (const c of clients) if (!c.frozen) c.netUpdate(.05, clock, c.me || me, c.look || 0, c.nick || 0);
      for (const [s, b] of queue.splice(0)) if (s.readyState === 1 && !s.mute) s.get(b);
      each?.();
    }
    return sent.place - before;
  }
  const rooms = () => { const o = {}; for (const c of clients) o[c.NET.room] = (o[c.NET.room] || 0) + 1; return o; };
  const show = (c, visible) => { document.hidden = !visible; c.frozen = !visible; for (const fn of c.handlers.visibilitychange) fn(); document.hidden = false; };
  return { enter, run, rooms, show, clients, sockets, timers, me, sent, topics, dead };
}
function publishPacket(topic, payload, type = 0x30) { const s = Buffer.from(topic), n = 2 + s.length + payload.length; assert.ok(n < 128); return Uint8Array.of(type, n, s.length >> 8, s.length & 255, ...s, ...payload); }
const idBytes = id => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, id, true); return b; };
function place(id, v = {}) { const b = new Uint8Array(30), d = new DataView(b.buffer), p = { x: 1, y: 2, z: 3, ry: 0, speed: 0, look: 0, nick: 0, ...v }; d.setUint32(0, id, true); [p.x, p.y, p.z, p.ry, p.speed].forEach((n, i) => d.setFloat32(4 + i * 4, n, true)); d.setUint32(24, p.look, true); d.setUint16(28, p.nick, true); return b; }
const sign = (id, kind, a = 0, b = 0) => Uint8Array.of(...idBytes(id), kind, a, b);
const ids = c => c.REMOTE.filter(r => r.alive).map(r => r.id).sort((a, b) => a - b);

test('120명이 한꺼번에 와도 50, 50, 20명으로 나뉘고 같은 방 사람은 모두 보인다', async t => {
  const sim = simulate(t); await sim.enter(120); sim.run(8000);
  assert.deepEqual(sim.rooms(), { 1: 50, 2: 50, 3: 20 });
  for (const c of sim.clients) assert.deepEqual(ids(c), sim.clients.filter(o => o !== c && o.NET.room === c.NET.room).map(o => o.NET.id).sort((a, b) => a - b));
  // 24명 이상인 두 방은 2.5회, 20명인 방은 5회
  assert.equal(sim.run(2000), 100 * 5 + 20 * 10);
  sim.me.speed = 0; sim.run(1000); assert.equal(sim.run(4000), 120 * 2);
  assert.ok([...sim.topics].every(x => x.startsWith(PRE)));
});

test('늦게 온 사람은 빈자리를 채우고 정원이 차면 다음 방으로 간다', async t => {
  const sim = simulate(t); await sim.enter(20); sim.run(3000); await sim.enter(30); sim.run(3500);
  assert.deepEqual(sim.rooms(), { 1: 50 });
  const [late] = await sim.enter(1); sim.run(6000);
  assert.deepEqual(sim.rooms(), { 1: 50, 2: 1 }); assert.equal(late.NET.count, 0);
});

test('열쇠가 다르면 섞이지 않고 changeKey로 옮기면 만난다', async t => {
  const sim = simulate(t); const [a, b] = await sim.enter(2, 'kim'), [c] = await sim.enter(1, 'lee'); sim.run(3500);
  assert.deepEqual([a, b, c].map(x => x.NET.count), [1, 1, 0]);
  const sockets = sim.sockets.length; assert.equal(b.changeKey('lee'), true); sim.run(100); assert.equal(a.NET.count, 0); sim.run(3500);
  assert.deepEqual([a, b, c].map(x => x.NET.count), [0, 1, 1]); assert.deepEqual(ids(c), [b.NET.id]); assert.equal(b.NET.room, 1);
  assert.equal(sim.sockets.length, sockets, '연결은 그대로');
  for (const bad of ['', 'A', 'a/b', '#', '+', '가족', 'a'.repeat(13), 'a\n', null, 7]) assert.equal(b.changeKey(bad), false);
  sim.run(1000); assert.equal(c.NET.count, 1);
});

test('위치, 모습, 걸음이 이어지고 처음 보이는 사람은 그 자리에 선다', async t => {
  const sim = simulate(t); const [a, b] = await sim.enter(2);
  a.me = { x: 30, y: 9, z: -40, ry: 7, speed: 4, ground: true }; a.look = 0xfffffffe; a.nick = 65535; b.me = { x: 0, y: 0, z: 0, ry: 0, speed: 0, ground: true };
  let fresh = 0, first = null; sim.run(3500, () => { const r = b.REMOTE.find(q => q.alive); if (r && r.fresh && r.shown) { fresh++; first ??= { ...r }; } });
  const r = b.REMOTE.find(q => q.alive);
  assert.equal(fresh, 1); assert.equal(first.x, 30); assert.equal(r.look, 0xfffffffe); assert.equal(r.nick, 65535); assert.ok(Math.abs(r.ry - (7 - Math.PI * 2)) < 1e-5);
  const phase = r.phase; sim.run(1000); assert.ok(Math.abs(r.phase - phase - 12) < .01);
  a.me.x = 32; sim.run(250); assert.ok(r.x > 30 && r.x < 32); sim.run(1500); assert.ok(Math.abs(r.x - 32) < .01);
  a.me.x = -30; sim.run(250); assert.equal(r.x, -30, '멀리 옮기면 미끄러지지 않는다');
  a.me.speed = 0; sim.run(300); assert.equal(r.tspeed, 0, '멈춘 것은 바로 알린다');
});

test('나간 사람은 바로, 말없이 사라진 사람은 6초 뒤, 끊긴 사람은 유언으로 지운다', async t => {
  const sim = simulate(t); const [a, b, c, d] = await sim.enter(4); sim.run(3500); assert.equal(a.NET.count, 3);
  b.stopNet(); sim.run(100); assert.equal(a.NET.count, 2); assert.equal(b.NET.state, 'off'); assert.ok(b.REMOTE.every(r => !r.alive));
  c.frozen = true; sim.run(5500); assert.equal(a.NET.count, 2); sim.run(700); assert.equal(a.NET.count, 1);
  sim.dead.add(sim.sockets[3].url); sim.sockets[3].close(); sim.run(100); assert.equal(a.NET.count, 0); assert.equal(d.NET.state, 'retry');
});

test('끊기면 같은 중계에 한 번, 그다음은 예비 중계로 가고 간격을 늘려 재시도한다', async t => {
  const sim = simulate(t); const [a] = await sim.enter(1); sim.run(3500);
  const [first] = sim.sockets; for (const host of ['emqx', 'hivemq']) sim.dead.add(host === 'emqx' ? first.url : 'wss://broker.hivemq.com:8884/mqtt');
  first.close(); assert.equal(a.NET.state, 'retry'); assert.equal(a.NET.room, 0);
  sim.run(1500); assert.equal(sim.sockets[1].url, first.url);
  const delays = []; for (let i = 1; i < 8; i++) { sim.sockets[i].close(); const [timer] = [...sim.timers]; assert.equal(sim.timers.size, 1); delays.push(timer.delay); sim.run(timer.delay + 100); assert.equal(sim.sockets.length, i + 2); }
  assert.notEqual(sim.sockets[2].url, first.url); assert.equal(sim.sockets[3].url, first.url);
  assert.ok(delays[0] >= 1500 && delays[0] <= 2500, `${delays}`); assert.ok(delays.at(-1) >= 11250 && delays.at(-1) <= 18750, `${delays}`);
  sim.dead.clear(); sim.run(3500); assert.equal(a.NET.state, 'online'); assert.equal(a.NET.room, 1);
  sim.sockets.at(-1).close(); a.stopNet(); assert.equal(sim.timers.size, 0);
});

test('마을 자동 입장 직후 나가거나 중계 접속 중 카드로 바꿔도 예전 방에는 보내지 않는다', async t => {
  const sim = simulate(t); const [a] = await sim.enter(1, 'lobby');
  sim.run(500); a.stopNet(); sim.run(1000); assert.equal(sim.sockets.length, 0);
  sim.dead.add('wss://broker.emqx.io:8084/mqtt');
  a.startNet('lobby'); sim.run(1100); const old = sim.sockets[0]; assert.equal(old.readyState, 0);
  a.stopNet(); a.startNet('card'); sim.dead.clear(); sim.run(4000);
  assert.equal(old.readyState, 3); assert.equal(old.log.length, 0);
  assert.equal(a.NET.state, 'online'); assert.deepEqual([...sim.topics], [PRE + 'card/1']);
});

test('응답 없는 접속은 10초 뒤 예비 중계로 바꾸고, 죽은 연결도 알아챈다', async t => {
  const sim = simulate(t); sim.dead.add('wss://broker.emqx.io:8084/mqtt'); const [a] = await sim.enter(1);
  sim.run(9000); assert.equal(sim.sockets.length, 1); assert.equal(a.NET.state, 'connecting');
  sim.run(6000); assert.equal(a.NET.state, 'online'); assert.match(sim.sockets[1].url, /hivemq/);
  sim.sockets[1].mute = true; sim.run(33000); assert.equal(sim.sockets[1].readyState, 3); assert.equal(sim.sockets.length, 3);
});

test('예비 중계에 혼자 있으면 원래 중계로 돌아가 친구를 만난다', async t => {
  const sim = simulate(t); sim.dead.add('wss://broker.emqx.io:8084/mqtt'); const [a] = await sim.enter(1); sim.run(16000); assert.match(sim.sockets[1].url, /hivemq/);
  sim.dead.clear(); const [b] = await sim.enter(1); sim.run(10000); assert.equal(b.NET.count, 0); sim.run(60000);
  assert.equal(a.NET.count, 1); assert.equal(b.NET.count, 1);
});

test('화면을 숨기면 보내지 않고, 돌아오면 명단을 새로 센다', async t => {
  const sim = simulate(t); const [a, b, c] = await sim.enter(3); sim.run(3500); assert.equal(a.NET.count, 2);
  sim.show(a, false); const n = sim.sockets[0].log.length; sim.run(3000); assert.equal(sim.sockets[0].log.length, n); assert.equal(b.NET.count, 1); assert.ok(a.REMOTE.every(r => !r.alive));
  c.stopNet(); sim.show(a, true); sim.run(4000); assert.deepEqual(ids(a), [b.NET.id]); assert.equal(b.NET.count, 1);
  // 숨은 동안 끊겨도 뒤에서 되풀이해 접속하지 않는다
  sim.show(a, false); sim.sockets[0].close(); const count = sim.sockets.length; sim.run(60000); assert.equal(sim.sockets.length, count); assert.equal(a.NET.state, 'retry');
  sim.show(a, true); sim.run(4000); assert.equal(a.NET.count, 1); assert.equal(sim.sockets.at(-1).url, sim.sockets[0].url);
});

test('잘리거나 합쳐진 패킷을 이어 읽고, 큰 메시지는 흘려보낸다', async t => {
  const sim = simulate(t); const [a] = await sim.enter(1); sim.me.speed = 0; sim.run(3500); const s = sim.sockets[0], topic = PRE + 'home/1';
  const three = [...publishPacket(topic, place(11)), ...publishPacket(topic, place(12)), ...publishPacket(topic, place(13))];
  s.get(three.slice(0, 1)); s.get(three.slice(1, 30)); assert.deepEqual(ids(a), []); s.get(three.slice(30, 100)); s.get(three.slice(100)); assert.deepEqual(ids(a), [11, 12, 13]);
  for (const byte of publishPacket(topic, place(14))) s.get([byte]); assert.deepEqual(ids(a), [11, 12, 13, 14]);
  const tail = publishPacket(topic, place(15)), big = new Uint8Array(4 + 1048576 + tail.length); big.set([0x30, 0x80, 0x80, 0x40]); big.set(tail, 4 + 1048576);
  for (let i = 0; i < big.length; i += 65536) s.get(big.slice(i, i + 65536)); assert.deepEqual(ids(a), [11, 12, 13, 14, 15]);
  s.onmessage({ data: '글자' }); s.get([]); assert.equal(a.NET.state, 'online');
  s.get([0x30, 255, 255, 255, 255, 1]); assert.equal(a.NET.state, 'retry', '길이가 깨지면 다시 잇는다');
});

test('범위를 벗어난 값, 남겨 둔 메시지, 다른 방 주제는 버린다', async t => {
  const sim = simulate(t); const [a] = await sim.enter(1); sim.run(3500); const s = sim.sockets[0], topic = PRE + 'home/1', heard = []; a.onSign((...x) => heard.push(x));
  const bad = [{ x: 120 }, { z: -120 }, { x: NaN }, { y: -5 }, { y: 60 }, { y: Infinity }, { ry: NaN }, { ry: 1e9 }, { speed: -1 }, { speed: 12.1 }, { speed: NaN }];
  for (const v of bad) s.get(publishPacket(topic, place(21, v)));
  s.get(publishPacket(topic, place(21), 0x31)); s.get(publishPacket(PRE + 'home/2', place(21))); s.get(publishPacket(PRE + 'home/10', place(21))); s.get(publishPacket('arthong1/nyv1/home/1', place(21))); s.get(publishPacket(PRE + 'bye', place(21)));
  s.get(publishPacket(topic, place(a.NET.id))); s.get(publishPacket(topic, place(0)));
  for (let n = 0; n < 45; n++) if (n !== 30) s.get(publishPacket(topic, new Uint8Array(n).fill(33)));
  s.get([0x30, 0]); s.get([0x30, 1, 0]); s.get([0x30, 2, 255, 255]); s.get([0x90, 0]); s.get([0xf0, 3, 1, 2, 3]);
  assert.deepEqual(ids(a), []); assert.deepEqual(heard, []); assert.equal(a.NET.state, 'online');
  s.get(publishPacket(topic, place(21, { x: 119.9, y: 59.9, z: -119.9, speed: 12 }))); assert.deepEqual(ids(a), [21]);
  s.get(publishPacket(topic, idBytes(21), 0x31)); assert.deepEqual(ids(a), [21]); s.get(publishPacket(PRE + 'bye', idBytes(21))); assert.deepEqual(ids(a), []);
  // 자리가 모두 차면 새로 온 쪽을 버린다
  for (let i = 1; i <= 200; i++) s.get(publishPacket(topic, place(1000 + i))); assert.equal(ids(a).length, a.MAXR); assert.equal(ids(a)[0], 1001);
});

test('신호는 스스로 초당 2회까지, 숫자만 간다', async t => {
  const sim = simulate(t); const [a, b] = await sim.enter(2); assert.equal(a.sendSign(1), false); sim.run(3500);
  const heard = []; b.onSign((kind, r, x, y) => heard.push([kind, r.id, x, y])); a.onSign(() => assert.fail('내 신호는 돌아오지 않는다'));
  assert.equal(a.sendSign(6, 200, 7), true); assert.equal(a.sendSign(2), true); assert.equal(a.sendSign(3), false); sim.run(50);
  assert.deepEqual(heard, [[6, a.NET.id, 200, 7], [2, a.NET.id, 0, 0]]); const r = b.REMOTE.find(q => q.alive); assert.equal(r.sign, 2); assert.ok(performance.now() - r.signAt < 60);
  for (const bad of [0, 256, -1, 1.5, '1', NaN, undefined]) { sim.run(1000); assert.equal(a.sendSign(bad), false); }
  sim.run(1000); assert.equal(a.sendSign(1, '소원'), true); sim.run(50); assert.deepEqual(heard.at(-1), [1, a.NET.id, 0, 0]);
  const before = sim.sent.sign; sim.run(10000, () => a.sendSign(1)); assert.ok(sim.sent.sign - before <= 21, `10초에 ${sim.sent.sign - before}회`);
  sim.run(6100); assert.equal(r.sign, 0);
  a.onSign(null); b.onSign(() => { throw Error('화면 쪽 오류'); }); a.sendSign(1); sim.run(1000); assert.equal(b.NET.state, 'online'); assert.equal(b.NET.count, 1);
});

test('받는 신호는 위치를 확인한 사람만, 사람마다 2회, 방 전체 12회까지', async t => {
  const sim = simulate(t); const [a] = await sim.enter(1); sim.me.speed = 0; sim.run(3500); const s = sim.sockets[0], topic = PRE + 'home/1'; let heard = 0; a.onSign(() => heard++);
  s.get(publishPacket(topic, sign(31, 1))); assert.equal(heard, 0);
  for (let i = 0; i < 20; i++) s.get(publishPacket(topic, place(31 + i)));
  s.get(publishPacket(topic, sign(31, 0))); s.get(publishPacket(topic, sign(31, 1), 0x31)); assert.equal(heard, 0);
  for (let i = 0; i < 5; i++) s.get(publishPacket(topic, sign(31, 1))); assert.equal(heard, 2);
  for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) s.get(publishPacket(topic, sign(31 + i, 4))); assert.equal(heard, 12);
  sim.run(1000); s.get(publishPacket(topic, sign(31, 1))); assert.equal(heard, 13);
  a.frozen = true; sim.run(6100); s.get(publishPacket(topic, sign(31, 1))); assert.equal(heard, 13, '오래된 사람의 신호는 버린다');
});

test('밀린 연결에는 위치를 더 쌓지 않는다', async t => {
  const sim = simulate(t); await sim.enter(2); sim.run(3500); sim.sockets[0].bufferedAmount = 10000;
  assert.equal(sim.run(2000), 10); assert.equal(sim.clients[0].sendSign(1), false);
});

test('?solo면 접속하지 않는다', async t => {
  const solo = simulate(t, { search: '?solo' }); const [a] = await solo.enter(1); solo.run(1000); assert.equal(solo.sockets.length, 0); assert.equal(a.NET.state, 'off');
});
test('잘못된 열쇠는 접속하지 않고, 실제 주소에서는 netTest가 있어도 실제 접두를 쓴다', async t => {
  const sim = simulate(t, { hostname: 'arthong1.github.io' }); const [a] = await sim.enter(1, 'BAD!'); assert.equal(sim.sockets.length, 0);
  a.startNet('home'); sim.run(3500); assert.deepEqual([...sim.topics], ['arthong1/nyv1/home/1']);
  a.stopNet(); a.startNet('again'); sim.run(3500); assert.equal(a.NET.state, 'online'); assert.ok(sim.topics.has('arthong1/nyv1/again/1'));
});

// ── 놀이 ──
const { start, press, tick, pack, swing, TUHO, JEGI, AIMS, PLAY } = await import('../src/play.js');
const seenBy = (c, o) => c.REMOTE.find(r => r.alive && r.id === o.NET.id);
test('놀이하는 모습이 같은 방 모두에게, 늦게 온 사람에게도 보이고 그만두면 사라진다', async t => {
  const sim = simulate(t); const [a, b] = await sim.enter(2); sim.run(3500);
  const s = start(TUHO, 7); s.phase = PLAY; const make = () => pack(s, a.NET.id); a.sharePlay(make); sim.run(200);
  assert.equal(seenBy(b, a).play.game, TUHO); assert.equal(seenBy(b, a).play.shots.length, 0);
  press(s); tick(s, .4); press(s); a.sharePlay(make); sim.run(200);
  assert.deepEqual(seenBy(b, a).play.shots, s.shots); assert.equal(seenBy(b, a).play.score, s.score);
  const [late] = await sim.enter(1); sim.run(6000); assert.deepEqual(seenBy(late, a).play.shots, s.shots, '늦게 온 사람');
  a.sharePlay(null); sim.run(100); assert.equal(seenBy(b, a).play, null); assert.equal(seenBy(late, a).play, null); assert.equal(b.NET.count, 2, '사람은 남는다');
});
test('놀이 전송은 바뀌어도 초당 9번을 넘지 않고, 그대로면 1초에 한 번', async t => {
  const sim = simulate(t); const [a, b] = await sim.enter(2); sim.me.speed = 0; sim.run(3500);
  const s = start(JEGI, 1), make = () => pack(s, a.NET.id), count = () => sim.sockets[0].log.filter(x => x[0] === 0x30 && x.length - 4 - (PRE + 'home/1').length === 40).length;
  a.sharePlay(make); sim.run(1000); let n = count(); sim.run(5000); assert.ok(count() - n <= 5);
  n = count(); sim.run(5000, () => a.sharePlay(make)); assert.ok(count() - n <= 45, `${count() - n}`);
  sim.sockets[0].bufferedAmount = 9000; n = count(); sim.run(2000); assert.equal(count(), n, '밀리면 쌓지 않는다'); assert.ok(b);
});
test('엉터리 놀이와 위치를 모르는 사람의 놀이는 버리고, 소식이 끊기면 지운다', async t => {
  const sim = simulate(t); const [a] = await sim.enter(1); sim.run(3500); const s = sim.sockets[0], topic = PRE + 'home/1', good = pack(start(JEGI, 1), 31);
  s.get(publishPacket(topic, good)); assert.equal(a.NET.count, 0);
  s.get(publishPacket(topic, place(31))); const r = a.REMOTE.find(x => x.alive); assert.equal(r.play, null);
  for (let i = 0; i < 300; i++) { const b = Uint8Array.from(good, (v, k) => k < 4 ? v : Math.random() * 256); s.get(publishPacket(topic, b)); }
  const bad = good.slice(); bad[4] = 9; r.play = null; s.get(publishPacket(topic, bad)); assert.equal(r.play, null);
  s.get(publishPacket(topic, good)); assert.equal(r.play.game, JEGI); sim.run(3700); assert.ok(r.alive); assert.equal(r.play, null);
  s.get(publishPacket(topic, good)); s.get(publishPacket(topic, idBytes(31))); assert.equal(r.alive, false);
  s.get(publishPacket(topic, place(31))); assert.equal(r.play, null, '다시 온 사람은 새로 시작한다');
});
