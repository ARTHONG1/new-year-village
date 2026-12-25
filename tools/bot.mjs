// 시험용 방문자: node tools/bot.mjs [열쇠=bot] [인원=3, 최대 30] [초=20] [--live]
// 실제 src/net.js를 사람 수만큼 따로 불러 공개 중계에 붙인다. --live가 없으면 시험 접두(arthong1/nyvtest/)만 쓴다.
// 브라우저에서 함께 보려면 localhost 주소에 ?netTest를 붙이고 같은 열쇠로 들어간다.
import { floor, SQUARE } from '../src/land.js';
const live = process.argv.includes('--live'), [key = 'bot', people = 3, seconds = 20] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const N = Math.min(30, Math.max(1, Math.floor(Number(people)) || 1)), SEC = Math.max(5, Number(seconds) || 20);
if (!/^[a-z0-9]{1,12}$/.test(key)) { console.error('열쇠는 영어 소문자와 숫자 1~12자'); process.exit(2); }
globalThis.location = { hostname: 'localhost', search: live ? '' : '?netTest' };
const wait = ms => new Promise(done => setTimeout(done, ms)), t0 = performance.now(), at = () => ((performance.now() - t0) / 1000).toFixed(1) + '초';
const bots = []; let sent = 0, got = 0, last = '', met = null;
console.log(`${live ? '실제' : '시험'} 접두, 열쇠 ${key}, ${N}명, ${SEC}초`);

function frame() {
  const now = performance.now();
  for (const b of bots) {
    const a = (now - t0) / 1000 * .4 + b.i / N * Math.PI * 2, R = 4 + b.i % 5 * 1.1, me = b.me; // 광장을 도는 걸음
    me.x = SQUARE.x + Math.cos(a) * R; me.z = SQUARE.z + Math.sin(a) * R; me.y = floor(me.x, me.z); me.ry = -a; me.speed = R * .4;
    b.net.netUpdate(.05, now, me, b.look, b.i);
    if (now > b.signAt && b.net.sendSign(1 + sent % 6, b.i, sent & 255)) { sent++; b.signAt = now + 5000; }
  }
  const line = bots.map(b => `${b.net.NET.state}/${b.net.NET.room}번 방/${b.net.NET.count}명`).join('  ');
  if (line !== last) { last = line; console.log(at(), line); }
  if (!met && bots.length === N && bots.every(b => bots.every(o => o === b || b.net.REMOTE.some(r => r.alive && r.id === o.net.NET.id)))) { met = at(); console.log(met, '모두 서로 보임'); }
}
const timer = setInterval(frame, 50);
const finish = () => { clearInterval(timer); for (const b of bots) b.net.stopNet(); };
process.on('SIGINT', () => { finish(); setTimeout(() => process.exit(130), 300); });
for (let i = 0; i < N; i++) {
  const net = await import(`../src/net.js?bot=${i}`);
  net.onSign(() => got++); net.startNet(key);
  bots.push({ i, net, look: Math.random() * 2 ** 32 >>> 0, me: { x: 0, y: 0, z: 0, ry: 0, speed: 0, ground: true }, signAt: performance.now() + 6000 + i * 300 });
  await wait(100);
}
await wait(SEC * 1000);
const together = bots.every(b => bots.every(o => o === b || b.net.REMOTE.some(r => r.alive && r.id === o.net.NET.id)));
clearInterval(timer); await wait(500); // 마지막 신호가 닿을 시간
console.log(`끝: ${together ? '모두 서로 보임' : '서로 보이지 않는 사람이 있음'} · 신호 ${sent}회 보냄, ${got}회 받음(기대 ${sent * (N - 1)}회)`);
finish(); setTimeout(() => process.exit(together ? 0 : 1), 500);
