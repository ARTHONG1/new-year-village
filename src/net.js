// 다른 방문자와 함께 걷기: 공개 MQTT 중계를 WebSocket으로 직접 쓴다. 가입도 전용 서버도 없다.
// 누구나 엿듣고 보낼 수 있는 중계라서 글자는 보내는 길이 아예 없다. 오가는 것은 아래 여섯 가지뿐이고 전부 숫자다.
//   위치 30바이트: id u32, x y z ry speed f32, look u32, nick u16
//   신호 7바이트: id u32, 번호 u8, a u8, b u8 / 입장 대기 5바이트: id u32, 82 / 퇴장 4바이트: id u32
//   놀이 40바이트: play.js의 pack. 바뀔 때마다, 그리고 1초마다 다시 보내서 늦게 온 사람도 본다 / 놀이 그만 5바이트: id u32, 83
import { SIZE, unpack } from './play.js';
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const LOC = globalThis.location, QUERY = new URLSearchParams(LOC ? LOC.search : '');
const PRE = LOC && ['localhost', '127.0.0.1'].includes(LOC.hostname) && QUERY.has('netTest') ? 'arthong1/nyvtest/' : 'arthong1/nyv1/';
const ROOMS = 60, PROBE = 2300, LOST = 6000, REST = 3500, SIGN_MS = 6000, STEP = 3; // STEP: 1m 걸을 때 늘어나는 걸음 위상(라디안)
export const CAP = 50;  // 한 방의 목표 정원 (본인 포함)
export const MAXR = 60; // 동시에 그리는 다른 사람 수 (동시 입장 여유분)

export const REMOTE = [];
for (let i = 0; i < MAXR; i++) REMOTE.push({ alive: false, id: 0, x: 0, y: 0, z: 0, ry: 0, speed: 0, look: 0, nick: 0, phase: 0, sign: 0, signAt: -Infinity, fresh: false, tx: 0, ty: 0, tz: 0, try: 0, tspeed: 0, seen: 0, shown: false, s0: -Infinity, s1: -Infinity, play: null, playAt: 0, playSeen: 0 });
export const NET = { state: 'off', count: 0, room: 0, id: (Math.random() * 0xffffffff >>> 0) || 1 };

// ── MQTT 3.1.1 패킷 ──
const te = new TextEncoder(), EMPTY = new Uint8Array(0);
const u16 = n => Uint8Array.of(n >> 8 & 255, n & 255);
const str = s => { const b = te.encode(s), o = new Uint8Array(2 + b.length); o.set(u16(b.length)); o.set(b, 2); return o; };
function pkt(type, ...parts) {
  let n = 0; for (const p of parts) n += p.length;
  const L = []; let x = n; do { let d = x % 128; x = Math.floor(x / 128); if (x) d |= 128; L.push(d); } while (x);
  const o = new Uint8Array(1 + L.length + n); o[0] = type; o.set(L, 1);
  let k = 1 + L.length; for (const p of parts) { o.set(p, k); k += p.length; }
  return o;
}
const ID = new Uint8Array(4); new DataView(ID.buffer).setUint32(0, NET.id, true);
const CLAIM = Uint8Array.of(...ID, 82), PING = Uint8Array.of(0xc0, 0), QUIT = Uint8Array.of(0xe0, 0);
const byeTopic = str(PRE + 'bye'); // 갑자기 끊긴 사람의 유언만 온다. 스스로 나갈 때는 방 주제로 알린다

// ── 연결 ──
let ws = null, online = false, running = false, asleep = false, listening = false;
let bi = 0, retry = 1000, retryTimer, connectTimer, rx = EMPTY, skip = 0, pid = 0;
let pingT = 0, heardT = 0, frameT = 0, aloneT = 0, homeWait = 60000;
const nextPid = () => u16(pid = pid % 0x7fff + 1);
const send = b => { if (ws && ws.readyState === 1) ws.send(b); };
const ping = now => { pingT = now; send(PING); };

function connect() {
  if (!running || asleep || ws) return;
  let s;
  try { s = ws = new WebSocket(BROKERS[bi % BROKERS.length], 'mqtt'); } catch { bi++; return later(); }
  s.binaryType = 'arraybuffer';
  connectTimer = setTimeout(() => drop(), 10000);
  // clean session + 유언
  s.onopen = () => send(pkt(0x10, str('MQTT'), Uint8Array.of(4, 0x06, 0, 30), str('ny' + NET.id.toString(36) + (Math.random() * 1e6 | 0)), byeTopic, Uint8Array.of(0, 4), ID));
  s.onmessage = e => { if (typeof e.data !== 'string') feed(new Uint8Array(e.data)); };
  s.onclose = s.onerror = () => drop();
}
function later() {
  NET.state = 'retry';
  if (asleep) return; // 화면이 돌아오면 바로 잇는다
  clearTimeout(retryTimer); retryTimer = setTimeout(connect, retry * (.75 + Math.random() * .5));
  retry = Math.min(15000, retry * 2);
}
/** 연결을 버린다. 방에 있었거나 화면이 숨은 동안 끊겼으면 같은 중계에 한 번 더 붙어 보고, 아니면 다음 중계로 간다 */
function drop(resume = joined || asleep && online) {
  const s = ws; if (!s) return;
  clearTimeout(connectTimer);
  s.onopen = s.onmessage = s.onclose = s.onerror = null;
  // 접속 도중 화면을 바꾼 경우: 이전 소켓으로 어떤 패킷도 보내지 않고 연결 즉시 닫는다.
  if (s.readyState === 0 && (!running || asleep)) s.onopen = () => s.close();
  else try { s.close(); } catch { /* 이미 닫힘 */ }
  ws = null; online = false; rx = EMPTY; skip = 0; roomTopic = null; back = true; clearRoom();
  if (!running) return;
  if (!resume) bi++;
  later();
}

// 한 프레임에 여러 패킷이 오거나 한 패킷이 잘려 와도 이어 읽는다
function feed(b) {
  heardT = performance.now();
  if (rx.length) { const m = new Uint8Array(rx.length + b.length); m.set(rx); m.set(b, rx.length); b = m; rx = EMPTY; }
  let k = 0; const mine = ws;
  for (;;) {
    if (skip) { const n = Math.min(skip, b.length - k); skip -= n; k += n; }
    if (k + 2 > b.length) break;
    let len = 0, mul = 1, h = k + 1, ok = false;
    for (let i = 0; i < 4 && h < b.length; i++) { const d = b[h++]; len += (d & 127) * mul; mul *= 128; if (!(d & 128)) { ok = true; break; } }
    if (!ok) { if (h - k > 4) return drop(false); break; } // 길이 표시가 4바이트를 넘으면 흐름이 깨진 것
    if (len > 1024) { skip = len; k = h; continue; } // 우리 것일 수 없는 큰 메시지는 쌓아 두지 않고 흘려보낸다
    if (h + len > b.length) break;
    try { onPacket(b[k], b.subarray(h, h + len)); } catch { /* 메시지 하나가 잘못돼도 계속 */ }
    if (ws !== mine) return;
    k = h + len;
  }
  if (k < b.length) rx = b.slice(k);
}
const onTopic = (body, topic) => { if (body.length < topic.length) return false; for (let i = 0; i < topic.length; i++) if (body[i] !== topic[i]) return false; return true; };

function onPacket(type, body) {
  if (type === 0x20) { // CONNACK
    if (body.length !== 2 || body[1]) return drop(false);
    clearTimeout(connectTimer); online = true; NET.state = 'online'; pingT = frameT = aloneT = performance.now();
    send(pkt(0x82, nextPid(), byeTopic, EMPTY1));
    return;
  }
  if (!online) return;
  if (type === 0x90) { // SUBACK: 구독이 닿은 때부터 인원을 센다
    if (body[2] & 128) return drop(false);
    if (roomTopic && !joined && (body[0] << 8 | body[1]) === roomPid) probeT = performance.now();
    return;
  }
  if (type !== 0x30) return; // QoS0만. 예전에 남겨 둔 메시지(retain)는 받지 않는다
  const inRoom = !!roomTopic && onTopic(body, roomTopic);
  if (!inRoom && !onTopic(body, byeTopic)) return;
  const at = inRoom ? roomTopic.length : byeTopic.length, n = body.length - at;
  if (n < 4) return;
  const dv = new DataView(body.buffer, body.byteOffset + at, n), id = dv.getUint32(0, true);
  if (!id || id === NET.id) return;
  if (n === 4) { ahead.delete(id); const r = find(id); if (r) r.alive = false; return; }
  if (!inRoom) return;
  if (n === 5) { if (!joined && dv.getUint8(4) === 82) { heard = true; if (id < NET.id && ahead.size < CAP * ROOMS) ahead.add(id); } else if (dv.getUint8(4) === 83) { const r = find(id); if (r) r.play = null; } return; }
  if (n === 7) return gotSign(id, dv.getUint8(4), dv.getUint8(5), dv.getUint8(6));
  if (n === 30) return gotPlace(id, dv);
  if (n === SIZE) gotPlay(id, body.subarray(at));
}
const EMPTY1 = Uint8Array.of(0); // 구독 QoS 0
function find(id) { for (let i = 0; i < MAXR; i++) if (REMOTE[i].alive && REMOTE[i].id === id) return REMOTE[i]; return null; }

function gotPlace(id, dv) {
  const x = dv.getFloat32(4, true), y = dv.getFloat32(8, true), z = dv.getFloat32(12, true), ry = dv.getFloat32(16, true), speed = dv.getFloat32(20, true);
  if (!(Math.abs(x) < 120 && Math.abs(z) < 120 && y > -5 && y < 60 && Math.abs(ry) < 100 && speed >= 0 && speed <= 12)) return; // NaN도 여기서 걸린다
  const now = performance.now();
  ahead.delete(id); // 먼저 들어온 사람을 두 번 세지 않는다
  let r = find(id);
  if (!r) {
    for (let i = 0; i < MAXR; i++) { const q = REMOTE[i]; if (!q.alive) { r = q; break; } if (!r || q.seen < r.seen) r = q; }
    if (r.alive && now - r.seen < 3000) return; // 자리가 없으면 지금 있는 사람을 밀어내지 않는다
    r.id = id; r.alive = r.fresh = true; r.shown = false; r.sign = 0; r.signAt = r.s0 = r.s1 = -Infinity; r.phase = 0; r.play = null;
  }
  r.tx = x; r.ty = y; r.tz = z; r.try = ry; r.tspeed = speed; r.look = dv.getUint32(24, true); r.nick = dv.getUint16(28, true); r.seen = now;
  if (r.fresh || Math.abs(x - r.x) + Math.abs(z - r.z) > 12) { r.x = x; r.y = y; r.z = z; r.ry = ry; r.speed = speed; } // 처음이거나 멀리 옮겨 갔으면 미끄러지지 않는다
}

// ── 놀이 ──
let playMake = null, playT = 0, playNew = false;
function gotPlay(id, b) {
  const r = find(id), v = r && unpack(b), now = performance.now(); if (!v) return; // 어디 있는지 모르는 사람의 놀이는 그릴 수 없다
  const o = r.play;
  if (!o || o.game !== v.game || o.phase !== v.phase || o.seq !== v.seq || o.act !== v.act) r.playAt = now - v.since * 1000; // 같은 동작을 다시 받은 것이면 시계를 흔들지 않는다
  r.play = v; r.playSeen = now;
}
/** 내 놀이를 방에 보인다. make()는 보낼 때마다 불려 지금 모습 40바이트를 준다. 바뀔 때마다 다시 부르고, 끝나면 null */
export function sharePlay(make) {
  if (!make && playMake && joined && pubT && !asleep) send(pkt(0x30, roomTopic, ID, Uint8Array.of(83)));
  playMake = make; playNew = !!make;
}

// ── 동작 신호 ──
let signFn = null, mine0 = -Infinity, mine1 = -Infinity, ringAt = 0;
const ring = new Float64Array(12).fill(-Infinity); // 방 전체의 최근 신호 12번
export function onSign(fn) { signFn = fn; }
function gotSign(id, kind, a, b) {
  const r = find(id), now = performance.now();
  if (!joined || !kind || !r || now - r.seen > LOST || now - r.s0 < 1000 || now - ring[ringAt] < 1000) return;
  r.s0 = r.s1; r.s1 = now; ring[ringAt] = now; ringAt = (ringAt + 1) % 12;
  r.sign = kind; r.signAt = now;
  if (signFn) signFn(kind, r, a, b);
}
/** 보냈으면 true. 아직 방에 들어가지 못했거나 1초에 두 번을 넘으면 false */
export function sendSign(kind, a = 0, b = 0) {
  const now = performance.now();
  if (!joined || !pubT || asleep || !(Number.isInteger(kind) && kind > 0 && kind < 256) || now - mine0 < 1000 || ws.bufferedAmount >= 8192) return false;
  mine0 = mine1; mine1 = now;
  send(pkt(0x30, roomTopic, ID, Uint8Array.of(kind, a, b)));
  return true;
}

// ── 방 찾기 ──
let key = '', room = 1, roomTopic = null, roomPid = 0, joined = false, back = false, heard = false;
let probeT = 0, claims = 0, claimAt = 0, fullRuns = 0;
const ahead = new Set(); // 나보다 순서가 앞선 입장 대기자
let place = EMPTY, placeV = null, pubT = 0, lx = 0, ly = 0, lz = 0, lry = 0, lspeed = 0, llook = 0, lnick = 0;

function clearRoom() {
  joined = heard = false; NET.room = NET.count = claims = pubT = 0; ahead.clear();
  for (const r of REMOTE) r.alive = false;
}
function leave() {
  if (roomTopic) { if (joined || claims) send(pkt(0x30, roomTopic, ID)); send(pkt(0xa2, nextPid(), roomTopic)); }
  roomTopic = null; clearRoom();
}
function joinRoom(n) {
  leave();
  room = n; if (n === 1) fullRuns = 0;
  probeT = performance.now(); claimAt = probeT + 250 + Math.random() * 300;
  roomTopic = str(PRE + key + '/' + n);
  // 위치 패킷은 방마다 한 번 만들어 두고 값만 고쳐 보낸다
  place = pkt(0x30, roomTopic, ID, new Uint8Array(26)); placeV = new DataView(place.buffer, place.length - 30);
  send(pkt(0x82, nextPid(), roomTopic, EMPTY1)); roomPid = pid;
}
function probeRoom(now) {
  if (now - probeT > PROBE + 2000) return joinRoom(room); // 오래 멈췄다면 낡은 명단으로 들어가지 않는다
  if (now - probeT < PROBE || !claims) {
    if (claims < 2 && now >= claimAt) { send(pkt(0x30, roomTopic, CLAIM)); claims++; claimAt = now + 850 + Math.random() * 300; }
    return;
  }
  let occupied = 0; for (let i = 0; i < MAXR; i++) if (REMOTE[i].alive) occupied++;
  const offset = Math.floor((occupied + ahead.size) / CAP);
  if (!offset) {
    if (back && room > 1 && !occupied && !heard) { back = false; return joinRoom(1); } // 돌아와 보니 아무도 없으면 1번 방으로
    joined = true; back = false; NET.room = room; ahead.clear(); retry = 1000;
    return;
  }
  // 한꺼번에 들어오면 한 방씩 돌지 않고 바로 목표 방으로 간다. 찬 방이 이어지면 더 멀리 건너뛴다
  back = false; fullRuns = occupied >= CAP ? fullRuns + 1 : 0;
  if (room < ROOMS) joinRoom(Math.min(ROOMS, room + Math.max(offset, 2 ** Math.min(4, Math.max(0, fullRuns - 2)))));
  else { fullRuns = 0; joinRoom(1 + Math.floor(Math.random() * (ROOMS - 1))); }
}

// ── 매 프레임. now는 performance.now()와 같은 시계(밀리초) ──
export function netUpdate(dt, now, me, look, nick) {
  if (online && !asleep) {
    if (now - frameT > 2000 || now - pingT > 20000) ping(now);
    else if (heardT < pingT && now - pingT > 10000) drop(true); // 열린 척하는 죽은 연결
    // 예비 중계에 혼자 남았으면 가끔 원래 중계로 돌아가 본다. 갈수록 뜸하게
    if (!joined || NET.count || !(bi % BROKERS.length)) aloneT = now;
    else if (now - aloneT > homeWait) { homeWait *= 2; bi++; drop(true); }
  }
  frameT = now;
  if (online && !asleep) {
    if (!roomTopic) joinRoom(room);
    if (!joined) probeRoom(now);
    if (joined) {
      const moved = me.speed > .1 || lspeed > .1 || !me.ground || Math.abs(me.x - lx) + Math.abs(me.y - ly) + Math.abs(me.z - lz) + Math.abs(me.ry - lry) > .05 || look !== llook || nick !== lnick;
      if ((!pubT || now - pubT >= (!moved ? 2000 : NET.count >= 23 ? 400 : 200)) && ws.bufferedAmount < 8192) {
        pubT = now; lx = me.x; ly = me.y; lz = me.z; lry = me.ry; lspeed = me.speed; llook = look; lnick = nick;
        placeV.setFloat32(4, me.x, true); placeV.setFloat32(8, me.y, true); placeV.setFloat32(12, me.z, true);
        placeV.setFloat32(16, me.ry % (Math.PI * 2), true); placeV.setFloat32(20, Math.min(12, Math.max(0, me.speed)), true);
        placeV.setUint32(24, look, true); placeV.setUint16(28, nick, true);
        send(place);
      }
      if (playMake && pubT && now - playT >= (!playNew ? 1000 : NET.count >= 23 ? 250 : 120) && ws.bufferedAmount < 8192) {
        const b = playMake(); playT = now; playNew = false;
        if (b) send(pkt(0x30, roomTopic, b));
      }
    }
  }
  const k = Math.min(1, dt * 7); let n = 0;
  for (let i = 0; i < MAXR; i++) {
    const r = REMOTE[i]; if (!r.alive) continue;
    if (now - r.seen > LOST) { r.alive = false; continue; }
    if (r.fresh) { if (r.shown) r.fresh = false; r.shown = true; } // 처음 보이는 한 프레임 동안만 true
    if (r.sign && now - r.signAt > SIGN_MS) r.sign = 0;
    if (r.play && now - r.playSeen > REST) r.play = null;
    r.x += (r.tx - r.x) * k; r.y += (r.ty - r.y) * k; r.z += (r.tz - r.z) * k;
    const d = r.try - r.ry; r.ry += Math.atan2(Math.sin(d), Math.cos(d)) * k;
    r.speed += (r.tspeed - r.speed) * k; r.phase += dt * r.speed * STEP;
    n++;
  }
  NET.count = n;
}

// ── 시작과 끝 ──
const goodKey = k => typeof k === 'string' && /^[a-z0-9]{1,12}$/.test(k);
/** 화면이 숨겨지면 방에서 나와 조용히 있고, 돌아오면 있던 방의 명단을 새로 확인한다 */
function seen() {
  asleep = !!globalThis.document && document.hidden;
  if (!running) return;
  if (asleep) { clearTimeout(retryTimer); if (roomTopic) back = true; leave(); }
  else if (!ws) { retry = 1000; clearTimeout(retryTimer); connect(); }
  else if (online) ping(performance.now());
}
export function startNet(roomKey) {
  if (!goodKey(roomKey) || QUERY.has('solo')) return false;
  if (running) return changeKey(roomKey);
  key = roomKey; room = 1; back = false; running = true; retry = 1000; NET.state = 'connecting';
  asleep = !!globalThis.document && document.hidden;
  if (!listening && globalThis.document) {
    listening = true;
    document.addEventListener('visibilitychange', seen); addEventListener('pageshow', seen);
    addEventListener('pagehide', () => { if (!running) return; asleep = true; back = true; leave(); send(QUIT); drop(true); });
  }
  // 자동 입장 직후 카드 쓰기나 새로고침으로 나가는 경우 불필요한 중계 접속을 피한다.
  if (roomKey === 'lobby' && !asleep) retryTimer = setTimeout(connect, 900);
  else connect();
  return true;
}
export function changeKey(roomKey) {
  if (!goodKey(roomKey)) return false;
  if (roomKey === key) return true;
  leave(); key = roomKey; room = 1; back = false; fullRuns = 0; // 다음 프레임에 새 열쇠의 1번 방을 찾는다
  return true;
}
export function stopNet() {
  running = false; clearTimeout(retryTimer);
  leave(); send(QUIT); drop(true); NET.state = 'off';
}
