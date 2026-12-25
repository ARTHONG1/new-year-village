// 놀이 진행: 고르기, 짝 만나기, 누르기, 점수와 결과, 그리고 남의 놀이 구경하기
import * as L from './land.js';
import { YUT, TUHO, JEGI, TOP, KITE, NAMES, WAIT, PLAY, END, DUEL, HOST, BOT, LOSE, ACT, AIMS, POWERS, TOPS, ARROWS, FAR, OFF, OUT, CALL, start, tick, press, release, say as score, swing, slack, toss, step, sticks, value, options, think, winner, walk, newYut, pack, pair, pot, land } from './play.js';
import { HERE, SPOTS, vacant, beside, from, side, lift } from './yard.js';

const RULE = ['', '윷을 던져 말 두 개를 먼저 내보내요. 윷과 모, 잡기는 한 번 더.', '바늘이 가운데일 때 두 번 눌러요. 좌우를 맞추고, 세기를 맞춰요.', '제기가 발에 닿는 순간 눌러요. 갈수록 빨라져요.', '바늘이 가운데일 때 채를 쳐요. 팽이가 멈추면 끝나요.', '누르면 줄이 풀려 높이 올라요. 바람이 세지면 풀어 주세요.'];
const DOES = ['', '윷 던지기', '던지기', '차기', '치기', '줄 풀기'];
const $ = id => document.getElementById(id), put = (el, s) => { if (el.was !== s) { el.was = s; el.textContent = s; } }, on = (el, v) => { if (el.up !== v) { el.up = v; el.classList.toggle('on', v); } };
const GAP = 4; // 짝의 소식이 이만큼(초) 없으면 나간 것으로 본다

export function makeGame(io) { // io: me, app, stage, net{NET, REMOTE, sharePlay}, sound, toast, say, title, extra(), life(), cut, now(), sign, best(점수 기록)
  const { me, net, sound } = io, id = net.NET.id; let S = null, hold = 0, gone = 0, sure = false, avoid = new Set(), foe = null, over = false, told = 0, heard = -1, sent = 0, bot = 0, menu = false, eye = null, spin = 0, drag = null, fresh = true, callT = 0;
  const others = () => net.REMOTE.filter(r => r.alive), friend = () => net.REMOTE.find(r => r.alive && r.id === S.partner), share = () => net.sharePlay(() => S && pack(S, id)), mine = () => S.yut.turn === side({ play: S });

  // ── 고르기 ──
  const rows = [YUT, TUHO, JEGI, TOP, KITE].map(g => { const li = document.createElement('li'), t = document.createElement('div'), b = document.createElement('b'), p = document.createElement('p'), k = document.createElement('div'); b.textContent = NAMES[g]; p.textContent = RULE[g]; t.append(b, p); for (const [n, duo] of [[g === YUT ? '마을 사람과' : '혼자', false], ['함께', true]]) { const e = document.createElement('button'); e.type = 'button'; e.textContent = n; e.setAttribute('aria-label', `${NAMES[g]} ${n}`); e.dataset.play = g + (duo ? 'd' : 's'); e.onclick = () => begin(g, duo); k.append(e); } li.append(t, k); return li; }); $('glist').append(...rows);
  function open() { stop(); menu = true; me.halt(); me.on = false; list(); $('games').classList.add('on'); }
  function close() { if (!menu) return false; menu = false; $('games').classList.remove('on'); if (io.app.dataset.at === 'town') me.on = true; return true; }
  let listed = ''; function list() { // 지금 노는 사람들
    const now = others().filter(r => r.play), key = now.map(r => `${r.id}.${r.play.game}.${r.play.phase === WAIT}`).join(); if (key === listed && $('gnow').childElementCount) return; listed = key; $('gnow').replaceChildren(...(now.length ? now.slice(0, 12).map(r => { const b = document.createElement('button'), w = r.play.phase === WAIT; b.type = 'button'; b.className = 'line'; b.textContent = `${io.title(r.nick)} · ${NAMES[r.play.game]} ${w ? '함께 하기' : '구경하기'}`; b.onclick = () => w ? begin(r.play.game, true) : watch(r); return b; }) : [Object.assign(document.createElement('p'), { textContent: '지금은 노는 사람이 없어요. 먼저 시작하면 마을 사람들이 구경할 수 있어요.' })]));
  }
  $('gshut').onclick = close; $('games').onclick = e => { if (e.target === $('games')) close(); };

  // ── 시작과 끝 ──
  function settle(spot) { const p = SPOTS[spot]; if (p) me.put(p.x, p.z, p.ry); else spot = HERE; S.spot = spot; }
  function begin(game, duo) {
    close(); stop(); S = start(game, Math.random() * 97 | 0); S.age = 0; put($('pquit'), '그만하기'); $('needle').hot = false; $('needle').classList.remove('hot'); hold = 0; gone = 0; sure = false; over = false; foe = null; told = 0; heard = 0; fresh = true; avoid = new Set(); me.halt(); me.on = false; me.speed = 0;
    if (duo) S.phase = WAIT; else ready(game === YUT ? BOT : 0);
    io.cut(() => { if (!S) return; settle(vacant(others(), io.extra())); fresh = true; share(); }); io.app.classList.add('playing'); $('pend').classList.remove('on'); $('gauge').key = ''; tell('');
  }
  function ready(flags) { S.phase = PLAY; S.flags = flags; S.t = 0; S.since = 0; bot = 0; hold = S.game === YUT || S.game === TUHO ? 0 : 3; if (S.game === YUT) S.yut = newYut(0); }
  /** 놀이나 구경을 그만두고 다시 걷는다 */
  function stop() { const was = S || eye; if (S) { S = null; net.sharePlay(null); } eye = null; io.app.classList.remove('playing', 'watching'); $('pend').classList.remove('on'); on($('pcall'), false); if (was && io.app.dataset.at === 'town') { me.on = true; me.yaw = me.ry + Math.PI; } return !!was; }
  const event = act => { S.act = act; S.seq = S.seq + 1 & 65535; S.since = 0; };
  function tell(s, sec = 1.5) { put($('pcall'), s); on($('pcall'), !!s); callT = s ? sec : 0; }

  // ── 짝 ──
  function match(dt) {
    const r = S.partner && friend(), p = pair({ game: S.game, phase: S.phase, partner: S.partner }, id, others(), avoid);
    if (p.gone) { gone += dt; if (gone > GAP) { avoid.add(S.partner); alone(); } return; } gone = 0;
    if (S.phase === PLAY) { if (r?.play?.partner === id) sure = true; else if (!p.partner) alone(); return; }
    if (p.partner !== S.partner) { S.partner = p.partner; share(); }
    if (!p.ready) return;
    const o = friend(); if (!o) return; ready(DUEL | (id < o.id ? HOST : 0)); sure = o.play?.partner === id; foe = { score: 0, done: false, name: io.title(o.nick) }; share(); sound.greet(); tell(`${foe.name}님과 함께해요`, 2);
    if (id > o.id) io.cut(() => { if (!S || S.partner !== o.id) return; const at = beside({ x: o.tx, z: o.tz, ry: o.try }, S.game); me.put(at.x, at.z, at.ry); S.spot = HERE; fresh = true; share(); });
  }
  function alone() { S.partner = 0; S.phase = WAIT; S.flags = 0; hold = gone = 0; sure = false; foe = null; if (S.spot === HERE) settle(vacant(others(), io.extra())); share(); }
  function rival(dt) { // 짝의 점수와 수를 받는다
    const r = friend(), p = r?.play, here = p && p.partner === id && p.game === S.game; if (!here) { if (!foe.done) { gone += dt; if (gone > 2.5) { foe.done = foe.left = true; if (S.phase === PLAY && S.game === YUT) { event(ACT.done); S.phase = END; } } } return; }
    gone = 0; foe.score = p.score; if (p.phase === END) foe.done = true;
    if (S.game === YUT && p.yut && p.yut.ply > S.yut.ply) { S.yut = { ...p.yut, left: 20 }; event(p.act); S.since = Math.min(p.since, .3); if (S.yut.stage === 2) S.phase = END; share(); }
  }

  // ── 누르기 ──
  function throwIt() { const y = S.yut; if (!toss(y, sticks())) return; y.left = 20; event(ACT.shot); share(); }
  function carry(i, k) { const y = S.yut; if (!step(y, i, k)) return; y.left = 20; event(ACT.kick); if (y.stage === 2) S.phase = END; share(); }
  const calm = () => { const y = S.yut, m = y.move; return S.since > (m ? .25 + walk(m.from, m.n).length * .2 : y.ply ? 1.15 : 0); };
  function hit() {
    if (!S || S.phase !== PLAY || hold > 0) return;
    if (S.game === YUT) { if (!mine() || !calm()) return; if (S.yut.stage === 0) throwIt(); else { const o = options(S.yut)[0]; if (o) carry(o[0], o[1]); } return; }
    const was = S.stage; press(S); if (S.game === TUHO && S.stage !== was) sound.tick?.(); if (S.game === KITE) share();
  }
  const let_go = () => { if (S && S.game === KITE && S.hold) { release(S); share(); } };
  const go = $('pgo'); go.addEventListener('pointerdown', e => { e.preventDefault(); try { go.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } hit(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) go.addEventListener(t, let_go); go.onclick = e => { if (!e.detail) { hit(); setTimeout(let_go, 400); } }; go.oncontextmenu = e => e.preventDefault();
  io.stage.addEventListener('pointerdown', e => { if (S) { if (S.game !== YUT) hit(); } else if (eye) drag = [e.pointerId, e.clientX]; }); io.stage.addEventListener('pointermove', e => { if (drag && drag[0] === e.pointerId) { spin -= (e.clientX - drag[1]) * .008; drag[1] = e.clientX; } }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { drag = null; let_go(); });
  const KEY = new Set(['Space', 'KeyE', 'Enter']); addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (close()) return; if (S || eye) stop(); return; } if (!S || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^Digit[1-9]$/.test(e.code) && S.game === YUT) { $('ppick').children[+e.code[5] - 1]?.click(); return; }
    if (!KEY.has(e.code) || e.target.closest?.('button:not(#pgo)')) return; e.preventDefault(); if (!e.repeat) hit();
  }); addEventListener('keyup', e => { if (KEY.has(e.code)) let_go(); }); addEventListener('blur', let_go);
  $('pquit').onclick = () => stop(); $('pshut').onclick = () => stop(); $('pother').onclick = open; $('pagain').onclick = () => { if (S) begin(S.game, !!(S.flags & DUEL)); }; $('psolo').onclick = () => { if (S) begin(S.game, false); }; $('pcheer').onclick = () => { io.sign(2); io.say(me, '잘한다!'); };
  $('pnext').onclick = () => { const l = others().filter(r => r.play), i = l.indexOf(eye); if (l.length) watch(l[(i + 1) % l.length]); };

  // ── 매 프레임 ──
  function update(dt) {
    if (callT > 0 && (callT -= dt) <= 0) on($('pcall'), false);
    if (menu) { sent += dt; if (sent > .5) { sent = 0; list(); } }
    for (const r of net.REMOTE) { const p = r.alive && r.play; if (!p) { r.heard = null; continue; } const k = p.seq * 16 + p.act; if (r.heard == null) r.heard = k; else if (r.heard !== k) { r.heard = k; if (!(S && S.game === YUT && r.id === S.partner)) flash(r, p); } }
    if (!S) { if (eye) seeing(); return; } S.age += dt;
    if (S.phase === WAIT || S.phase === PLAY && S.flags & DUEL && !sure) match(dt); else if (S.flags & DUEL && !over) rival(dt);
    if (S.age < 5 && S.spot < HERE && others().some(r => r.id < id && r.play && r.play.spot === S.spot)) { settle(vacant(others(), io.extra())); fresh = true; share(); } // 같은 자리를 동시에 골랐다
    if (hold > 0 && S.phase === PLAY) { const n = Math.ceil(hold); hold -= dt; S.since += dt; if (n !== told) { told = n; tell(String(n), .9); sound.tick?.(); } if (hold <= 0) { event(ACT.none); tell('시작!', .7); } }
    else {
      tick(S, dt); if (S.phase === PLAY && S.game === YUT) yut(dt); if (S.phase === PLAY && S.game === TUHO && S.flags & DUEL && S.clock > 12) hit();
      if (S.game === KITE && S.phase === PLAY && (sent += dt) > .3) { sent = 0; share(); }
    }
    if (heard !== S.seq) { heard = S.seq; if (S.act) flash(me, S, true); share(); }
    if (S.phase === END && !over && (!(S.flags & DUEL) || foe.done)) finish();
    hud();
  }
  function yut(dt) {
    const y = S.yut; if (mine()) { if (calm() && (y.left -= dt) <= 0) hit(); return; } if (!(S.flags & BOT) || !calm()) return;
    if ((bot += dt) < 1) return; bot = 0; if (y.stage === 0) throwIt(); else { const o = think(y); if (o) carry(o[0], o[1]); }
  }
  function finish() {
    over = true; const duel = S.flags & DUEL; let head, text = '';
    if (S.game === YUT) { const w = winner(S.yut), won = w < 0 ? true : w === side({ play: S }); head = won ? '이겼어요!' : '졌어요'; text = foe?.left ? `${foe.name}님이 먼저 일어났어요.` : won ? '말 두 개를 먼저 내보냈어요.' : `${foe ? foe.name + '님' : '마을 사람'}이 먼저 들어왔어요.`; if (!won) S.flags |= LOSE; }
    else { const s = score(S.game, S.score), b = io.best(S.game, S.score); head = s; text = S.act === ACT.snap ? `줄이 끊어졌어요. 가장 높이 ${s}까지 올랐어요.` : b.first || b.fresh ? '지금까지 가장 좋은 기록이에요.' : `가장 좋은 기록은 ${score(S.game, b.top)}예요.`; if (duel) { const d = S.score - foe.score; head = foe.left || d > 0 ? '이겼어요!' : d < 0 ? '졌어요' : '비겼어요'; text = foe.left ? `${foe.name}님이 먼저 일어났어요. 내 기록 ${s}` : `나 ${s}, ${foe.name}님 ${score(S.game, foe.score)}`; if (d < 0 && !foe.left) S.flags |= LOSE; } }
    share(); const lost = S.flags & LOSE, me0 = S; io.life().later(S.game === YUT ? 1.4 : .9, () => { if (S !== me0) return; put($('phead'), head); put($('ptext'), text); $('pend').classList.add('on'); if (lost) sound.sigh?.(); else { sound.win?.(); io.life().spark.gold(me.x, me.y + 1.9, me.z, 46, 1); } });
  }
  /** 소리와 반짝임. 노는 사람과 보는 사람이 같은 것을 듣고 본다 */
  function flash(o, p, own) {
    const d = own || o === eye ? 0 : Math.hypot(o.x - me.x, o.z - me.z); if (d > 24) return; const v = own || o === eye ? 1 : .8 - d / 32, life = io.life(), later = (t, f) => life.later(t, f), spark = (x, y, z, n, s) => { const a = from(o, x, z); life.spark.gold(a.x, o.y + y, a.z, n, s); };
    if (p.game === YUT && p.yut) { const y = p.yut, me1 = side({ play: p }), solo = p.flags & BOT; if (y.move ? y.move.side !== me1 && !own && !solo : y.by !== me1 && !own && !solo) return; if (y.move) { const n = walk(y.move.from, y.move.n).length; for (let i = 0; i < n; i++) later(.2 + i * .2, () => sound.piece?.(v)); if (y.move.caught) later(n * .2 + .1, () => { sound.win?.(v * .5); if (own) tell('잡았어요! 한 번 더', 1.6); }); return; } later(.72, () => { sound.sticks?.(v); const n = value(y.bits), more = n > 3 ? '! 한 번 더' : '', who = y.by === me1 ? o === me ? me : io.ghost(o) : solo ? (own ? me.foe : io.ghost(o)?.foe) : own ? io.ghost(friend()) : null; if (who) io.say(who, CALL[n] + '!'); if (own || o === eye) tell(CALL[n] + more, 1.3); if (n > 3) spark(0, .5, 1.2, 26, .8); }); }
    if (p.game === TUHO && p.act === ACT.shot) { const a = p.shots?.[p.shots.length - 1]; if (!a) return; const n = pot(...a), l = land(...a); sound.throwing?.(v); later(.72, () => { sound.thunk?.(v, n); if (n) spark(n === 2 ? -Math.sign(l.x) * .34 : 0, .75, FAR, 16 + n * 14, .5); if (own || o === eye) tell(n === 2 ? '귀에 쏙! 2점' : n ? '들어갔어요!' : '빗나갔어요', 1); }); }
    if (p.game === JEGI) { if (p.act === ACT.drop) sound.thunk?.(v * .7, 0); else if (p.act) { sound.kick?.(v, p.act === ACT.best); if (p.act === ACT.best) spark(-.14, .5, .42, 7, .4); if ((own || o === eye) && p.score % 10 === 0) tell(p.score + '개!', 1); } }
    if (p.game === TOP) { if (p.act === ACT.stop) sound.thunk?.(v * .6, 0); else if (p.act) { sound.whip?.(v, p.act); if (p.act === ACT.best) spark(-.05, .3, 1.05, 10, .45); if (own && p.act === ACT.tangle) tell('빗맞았어요', .7); } }
    if (p.game === KITE) { if (p.act === ACT.snap) { sound.snap?.(v); if (own) tell('줄이 끊어졌어요', 1.6); } }
  }

  // ── 화면 글과 바늘 ──
  const marks = (key, list) => { const g = $('gauge'); if (g.key === key) return; g.key = key; $('zones').replaceChildren(...list.map(([a, b, c]) => { const i = document.createElement('i'); i.className = c; i.style.left = (a + 1) * 50 + '%'; i.style.width = (b - a) * 50 + '%'; return i; })); };
  const needle = x => { $('needle').style.transform = `translateX(${((Math.min(1, Math.max(-1, x)) + 1) / 2 * ($('zones').wide ||= $('zones').offsetWidth)).toFixed(1)}px)`; };
  addEventListener('resize', () => { $('zones').wide = 0; });
  let picks = ''; function hud() {
    const g = S.game, live = S.phase === PLAY && hold <= 0, y = S.yut, duel = S.flags & DUEL; let mid = '', note = '', bar = live, name = DOES[g], can = live;
    put($('pname'), NAMES[g]); put($('pscore'), g === YUT ? '' : score(g, S.score) || '0'); put($('pfoe'), foe && !foe.left && g !== YUT && S.phase !== WAIT ? `${foe.name} ${score(g, foe.score) || 0}` : '');
    if (S.phase === WAIT) { note = S.partner ? '짝을 만났어요. 잠깐만요.' : '함께할 사람을 기다려요. 마을에 있는 사람에게 보여요.'; bar = can = false; }
    else if (g === YUT) { bar = false; can = live && mine() && y.stage === 0 && calm(); note = S.phase === END ? '' : !mine() ? `${foe ? foe.name + '님' : '마을 사람'} 차례예요` : y.stage === 0 ? `내 차례예요${y.left < 10 ? ` ${Math.ceil(y.left)}초` : ''}` : `옮길 말을 고르세요${y.left < 10 ? ` ${Math.ceil(y.left)}초` : ''}`; const mineOut = y.p[side({ play: S })].filter(v => v === OUT).length, their = y.p[side({ play: S }) ^ 1].filter(v => v === OUT).length; put($('pscore'), `나 ${mineOut} : ${their}`); }
    else if (g === TUHO) { const n = Math.min(ARROWS, S.shots.length + 1); note = `${n}번째 화살, ${S.stage ? '세기를 맞춰요' : '좌우를 맞춰요'}`; can = live && S.shots.length < ARROWS; if (!S.stage) { marks('aim', [[-.474, -.242, 'mild'], [-.242, .242, 'good'], [.242, .474, 'mild']]); needle(swing(S.clock + AIMS / 4, AIMS)); } else { marks('pow', [[-.19, .19, 'good']]); needle(swing(S.clock, POWERS)); } }
    else if (g === JEGI) { const w = slack(S.score), k = (S.t - S.due) / S.T, z = w / S.T * 1.6; marks('jegi' + S.seq, [[.6 - z, Math.min(1, .6 + z), 'mild'], [.6 - z * .42, .6 + z * .42, 'good']]); needle(.6 + k * 1.6); note = S.score ? '' : '바늘이 초록에 오면 차세요'; }
    else if (g === TOP) { marks('top', [[-.6, -.28, 'mild'], [-.28, .28, 'good'], [.28, .6, 'mild']]); needle(swing(S.t, TOPS)); note = `힘 ${Math.ceil(S.e)}%`; }
    else if (g === KITE) { marks('kite', [[-1, -.64, 'bad'], [-.64, .5, 'good'], [.5, 1, 'bad']]); needle(S.pull / 50 - 1); note = `${Math.ceil(S.left)}초 남음, ${S.pull > 75 ? '줄이 팽팽해요. 누르세요!' : S.pull < 22 ? '줄이 느슨해요. 떼세요' : S.wind > .62 ? '바람이 세요' : '잘 날고 있어요'}`; name = S.hold ? '푸는 중' : '누르고 있기'; }
    if (hold > 0) note = RULE[g]; if (S.phase === END) { bar = can = false; note = !over && duel ? `${foe.name}님이 끝나기를 기다려요` : ''; }
    on($('gauge'), bar); put($('pnote'), note + mid); put(go, name); if (go.disabled === can) go.disabled = !can; const show = S.phase === PLAY && !(g === YUT && y.stage === 1 && mine()); on(go, show); on($('psolo'), S.phase === WAIT); if ($('needle').hot !== S.pull > 75 && g === KITE) $('needle').classList.toggle('hot', $('needle').hot = S.pull > 75);
    const opts = g === YUT && live && mine() && y.stage === 1 && calm() ? options(y) : [], key = opts.length ? y.ply + opts.join('/') : ''; if (key !== picks) { picks = key; $('ppick').replaceChildren(...opts.map(([i, k, to]) => { const b = document.createElement('button'); b.type = 'button'; const at = y.p[y.turn][k], a2 = y.p[y.turn][k ^ 1], foe2 = y.p[y.turn ^ 1], two = at !== OFF && a2 < 30 && a2 !== at, what = to === OUT ? '나기' : foe2.includes(to) ? '잡기' : to === a2 && at !== a2 ? '업기' : to === 5 || to === 10 || to === 22 ? '지름길로' : ''; b.textContent = `${CALL[y.q[i]]}, ${at === OFF ? '새 말' : two ? left(at) < left(a2) ? '앞선 말' : '뒤쪽 말' : a2 === at ? '업은 말' : '나온 말'}${what && ` (${what})`}`; b.dataset.what = what; b.onclick = () => { if (S && S.game === YUT && S.phase === PLAY && mine()) carry(i, k); }; return b; })); }
  }
  const left = at => { let n = 0; while (at !== OUT && n < 40) { at = walk(at, 1)[0]; n++; } return n; };

  // ── 구경 ──
  function watch(r) { close(); if (S) stop(); if (!r?.play) return; if (Math.hypot(r.x - me.x, r.z - me.z) > 9) { const a = from(r, 2.5 + Math.random(), -.2 + Math.random() * 1.8), p = { x: a.x, z: a.z }; L.push(p, io.extra()); me.put(p.x, p.z, Math.atan2(r.x - p.x, r.z - p.z)); } me.halt(); me.on = false; eye = r; spin = .7; fresh = true; put($('pquit'), '그만 보기'); io.app.classList.add('playing', 'watching'); on($('gauge'), false); on(go, false); on($('psolo'), false); picks = ''; $('ppick').replaceChildren(); $('pend').classList.remove('on'); put($('pfoe'), ''); seeing(); }
  function seeing() {
    if (!eye.alive || !eye.play) { const l = others().filter(r => r.play); io.toast('놀이가 끝났어요.'); return l.length ? watch(l[0]) : void stop(); } const p = eye.play, o = p.partner && net.REMOTE.find(r => r.alive && r.id === p.partner && r.play);
    put($('pname'), `${io.title(eye.nick)}님의 ${NAMES[p.game]}`); put($('pscore'), p.game === YUT && p.yut ? `${p.yut.p[0].filter(v => v === OUT).length} : ${p.yut.p[1].filter(v => v === OUT).length}` : score(p.game, p.score) || '0'); put($('pfoe'), o ? `${io.title(o.nick)} ${score(p.game, o.play.score)}`.trim() : ''); put($('pnote'), p.phase === WAIT ? '함께할 사람을 기다리고 있어요.' : p.phase === END ? '놀이를 마쳤어요.' : p.game === TUHO ? `화살 ${p.shots.length} / ${ARROWS}` : p.game === TOP ? `힘 ${Math.ceil(p.e)}%` : p.game === KITE ? `지금 ${Math.round(p.h)}m, ${Math.ceil(p.left)}초 남음` : p.game === YUT ? p.yut.q.length ? `던진 윷: ${p.yut.q.map(n => CALL[n]).join(', ')}` : '윷을 던질 차례예요.' : '');
  }

  // ── 카메라 ── 노는 사람 기준 [카메라 x y z], [보는 곳 x y z]
  const VIEW = { [YUT]: [[0, 2.75, -.75], [0, 0, 1.18]], [TUHO]: [[-.95, 2.05, -2.3], [.05, .72, 2.5]], [JEGI]: [[1.1, 1.55, 4.3], [0, 1.45, 0]], [TOP]: [[2.1, 1.9, 2.9], [-.1, .55, .55]] }, W = { x: 0, y: 0, z: 0 }, V = { x: 0, y: 0, z: 0 };
  function view(P, Q, dt) {
    const o = S ? me : eye, p = o.play || S; if (!p) return; const tall = io.app.clientHeight > io.app.clientWidth, far = tall ? 1.18 : 1; let a, b;
    if (p.game === KITE) { const h = o.memo?.h ?? p.h ?? 6, sd = o.memo?.side ?? 0, el = L.mix(.55, .92, L.S(4, 90, h)) * .52, w = -sd * .22 + (S ? 0 : spin * .4); a = [.55 - Math.sin(w) * 4.4, 1.05, -4.4 * Math.cos(w)]; b = [Math.sin(w) * 9, 1.05 + Math.sin(el) * 12, 8]; }
    else if (S) { const [c, t] = VIEW[p.game]; a = [t[0] + (c[0] - t[0]) * far, t[1] + (c[1] - t[1]) * far, t[2] + (c[2] - t[2]) * far]; b = t; }
    else { spin += dt * .07; const z = p.game === YUT ? 1.2 : p.game === TUHO ? FAR * .5 : p.game === TOP ? .6 : 0, r = (p.game === TUHO ? 5 : p.game === JEGI ? 4.4 : 3.7) * far; a = [Math.sin(spin) * r, p.game === JEGI ? 1.9 : 2.5, z + Math.cos(spin) * r]; b = [0, p.game === JEGI ? 1.35 : .55, z]; }
    const c = from(o, a[0], a[2]), t = from(o, b[0], b[2]); W.x = c.x; W.z = c.z; W.y = Math.max(o.y + a[1], L.floor(c.x, c.z) + .45); V.x = t.x; V.z = t.z; V.y = o.y + b[1]; const k = fresh ? 1 : 1 - Math.exp(-dt * 5); fresh = false; for (const n of ['x', 'y', 'z']) { P[n] += (W[n] - P[n]) * k; Q[n] += (V[n] - Q[n]) * k; }
  }
  return {
    open, close, begin, stop, watch, update, view, hit, let_go,
    get play() { return S; }, get eye() { return eye; }, get menu() { return menu; }, get on() { return !!(S || eye); }, get over() { return over; }, get foe() { return foe; },
    /** 나와 두는 짝의 판은 내 것으로 그려서 어긋나 보이지 않는다 */
    ghost(r) { return S && S.game === YUT && S.flags & DUEL && S.phase !== WAIT && r.id === S.partner && r.play ? { ...r.play, yut: S.yut, phase: S.phase } : r.play; },
    label(r) { const p = r.play; return p.phase === WAIT ? `${NAMES[p.game]} 함께 할 사람 구해요` : `${NAMES[p.game]} ${p.game === YUT ? '' : score(p.game, p.score)}`.trim(); }
  };
}
