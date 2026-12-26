import {fromPouch,giftCode} from './bridge.js';
import {makeWorkshop} from './workshop.js';
// 화면 넘기기, 매 장면 그리기, 카드 쓰고 보내기
import * as T from 'three';
import * as L from './land.js';
import { makeWorld, LEVELS } from './world.js';
import { setTime } from './sky.js';
import { U } from './shade.js';
import { makeFolk, TOPS, LOWS, HATS, DRESS, LOOKS, LONG, pack, unpack } from './folk.js';
import { makeDecor, ITEMS, HUES, SCALE } from './decor.js';
import { makeLife, STRIKE, PLACES } from './life.js';
import { makeScroll } from './scroll.js';
import { drawCard, LINE } from './art.js';
import { fill } from './mail.js';
import { PHRASES } from './words.js';
import { makeWalker } from './step.js';
import { sound } from './audio.js';
import { encode, decode, tidy, letter, inked, chars, dear, tidyTown, newKey, toX, toZ, MAX } from './link.js';
import { startNet, stopNet, netUpdate, sendSign, onSign, sharePlay, REMOTE, NET } from './net.js';
import { makeYard } from './yard.js';
import { makeGame } from './game.js';

const $ = id => document.getElementById(id), app = $('app'), host = $('stage'), { S, mix } = L, R = Math.random, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, coarse = matchMedia('(pointer:coarse)').matches; app.classList.toggle('touch', coarse);
addEventListener('touchstart', () => app.classList.add('touch'), { once: true, passive: true });
const keep = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장을 막아 둔 브라우저 */ } }, kept = k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } };
/** 장면에 문제가 생겨도 카드 쓰기와 보내기는 계속된다 */
const safe = f => { try { return f(); } catch (e) { console.info('장면 오류', e?.message); } };
const nap = ms => new Promise(r => setTimeout(r, ms)), painted = () => Promise.race([new Promise(r => requestAnimationFrame(() => setTimeout(r))), nap(150)]);

const NIGHT = .08, HOME = [[0, 4, 9, 3, 6, 0], [1, 1, 5.5, 6.5, 12, 1], [3, 0, 3.4, 9.6, 0, 1], [2, 0, -4.6, 11, 4, 1], [2, 1, 5.2, 12.4, 10, 1], [9, 0, -5.6, 7, 3, 2], [4, 4, 12.5, -3, 0, 1], [7, 0, 26, 6, 0, 1]].map(([k, c, x, z, t, s]) => [k, c, toX(x), toZ(z), t, s]);
const BOONS = ['건강', '웃음', '재물', '용기', '사랑', '행운', '평안'], ADJ = ['설레는', '다정한', '씩씩한', '포근한', '느긋한', '반가운', '명랑한', '든든한', '수줍은', '부지런한', '엉뚱한', '의젓한', '상냥한', '당찬', '차분한', '신난'], WHO = ['까치', '양', '호랑이', '토끼', '다람쥐', '두루미', '거북', '사슴', '곰', '여우', '참새', '고양이', '강아지', '너구리', '부엉이', '수달'];
const title = n => `${ADJ[n & 15]} ${WHO[n >> 4 & 15]}`;

let workshop, world, folk, decor, life, scroll, yard, game = null, flat = false, falls = 0, level = 1;
let ready = false, late = false, pending = null; // 마을이 다 열렸는가, 그 전에 뒤로 갔는가, 열리면 할 일
let screen = '', mode = '', settled = '', got = null, preview = false, link = '', dressed = '', shown = null, day = false;
let draft = { to: '', from: '', text: '', wish: '' }, town = tidyTown(kept('town')), key = kept('key') || newKey(), look = kept('look') ?? pack({ top: R() * 8 | 0, low: R() * 8 | 0, hat: R() * 5 | 0, dress: R() * 2 | 0 }), nick = kept('nick') ?? R() * 256 | 0, myWish = kept('mywish') || '';
keep('key', key); keep('nick', nick); { const s = kept('draft'); if (s) ['to', 'from', 'text', 'wish'].forEach((k, i) => { $(k).value = String(s[i] ?? ''); }); }
const me = makeWalker(host, $('stick')); me.look = look; let tm = NIGHT, now = 0;

// Only this history entry knows which physical pouches have been picked up. Neither
// their coordinates nor any text/identifier belongs in the cross-app fragment.
const gate = L.place(L.HOUSES[4], 0, 7.2), atelier = [gate.x, gate.z, gate.ry + Math.PI];
let souvenir = null, welcomeAt = -99, tree = false, sunrise = false;
const stitches=BOONS.map(()=>{const i=document.createElement('i');$('threadwork').append(i);return i});
let count=0, guideOn=true;
function completion(on){
  $('complete').hidden=!on;
  $('town').classList.toggle('celebrate',on);
}
function progress(){
  const n=count=life.left.filter(q=>q.got>=0).length;
  stitches.forEach((el,i)=>el.classList.toggle('won',i<n));
  guideButton.hidden=n>0;
  $('tally').textContent=`${n}/7`;
  $('gift').title=[...BOONS.slice(0,n),tree?'소원나무':'',sunrise?'해돋이':''].filter(Boolean).join(' · ');
}
function remember(){
  if(flat||!life)return;
  const picked=life.left.reduce((n,q,i)=>n|(q.got>=0?1<<i:0),0);
  try{history.replaceState({...history.state,trail:{picked,tree,sunrise}},'')}catch{}
}
function restoreTrail(){
  const t=history.state?.trail;
  if(!t||!Number.isInteger(t.picked)||t.picked<0||t.picked>127)return;
  life.left.forEach((q,i)=>{if(t.picked>>i&1)q.got=0});
  tree=t.tree===true;sunrise=day||t.sunrise===true;progress();
}
function gift(){
  const root=['localhost','127.0.0.1'].includes(location.hostname)?`http://${location.hostname}:5186/`:'https://arthong1.github.io/new-year-pouch/';
  remember();location.assign(root+giftCode(count,tree,sunrise));
}
for(const id of ['gift','giftAll','giftSun','giftFlat'])$(id).onclick=gift;
$('later').onclick=()=>{completion(false);$('gift').focus()};
function doorway(){me.dist=5;me.put(...atelier);me.pitch=.06;todo()}
function workshopEntry(design){
  const returning=(screen==='read'||screen==='dawn') && JSON.stringify(souvenir)===JSON.stringify(design);
  if(flat){
    home();
    const trail=history.state?.trail;
    if(Number.isInteger(trail?.picked)&&trail.picked>=0&&trail.picked<=127){
      count=L.POUCHES.filter((_,i)=>trail.picked>>i&1).length;tree=trail.tree===true;sunrise=trail.sunrise===true;
    }
    $('lead').textContent='3D 공방 대신 이곳에서 편지를 쓰거나 복주머니를 선물할 수 있어요.';return
  }
  preview=false;got=null;souvenir=design;
  if(!returning)settled='';
  enter('free');
  if(!returning){doorway();welcomeAt=now;tm=.32;}
}

// ── 화면 ──
const show = id => { game?.close(); game?.stop(); screen = id; for (const l of document.querySelectorAll('.layer')) l.classList.toggle('on', l.id === id); app.dataset.at = id; me.on = id === 'town'; if (id !== 'town') { me.halt(); close(); } $('shot').classList.remove('on'); layout(); };
/** 잠깐 어두워진 사이에 자리를 옮긴다 */
let cutting = 0; const cut = f => { if (calm || flat) { f(); return; } const t = ++cutting; $('veil').classList.add('on'); setTimeout(() => { if (t === cutting) { f(); requestAnimationFrame(() => requestAnimationFrame(() => $('veil').classList.remove('on'))); setTimeout(() => $('veil').classList.remove('on'), 400); } }, 230); };
const toast = (s, sec = 3) => { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), sec * 1000); };
const close = () => { for (const [b, p] of [['go', 'where'], ['more', 'moves']]) { $(p).classList.remove('on'); $(b).setAttribute('aria-expanded', false); } if ($('wishbox').classList.contains('on')) { $('wishbox').classList.remove('on'); document.activeElement?.blur?.(); if (screen === 'town') me.on = true; } };
const move = (name, run, hash = '') => { try { if (history.state?.at !== name) history.pushState({ at: name }, '', location.pathname + location.search + hash); } catch { /* 기록을 막아 둔 앱 속 브라우저 */ } run(); };

/** 마을이 있어야 하는 일. 아직 여는 중이면 열리는 대로 한다 */
const when = f => () => { if (ready) return f(); pending = f; toast('마을을 여는 중이에요. 열리면 바로 들어갈게요.', 4); };

const wide = () => app.clientWidth >= app.clientHeight;
/** 글 상자가 가리지 않는 곳에 장면을 놓는다 */
function layout() {
  const a = app.getBoundingClientRect(), W = host.clientWidth, H = host.clientHeight, sheet = document.querySelector(`#${screen || 'home'} .sheet`), r = sheet?.getBoundingClientRect(); app.classList.toggle('full', !!r && !wide() && r.top - a.top < 62);
  $('town').style.setProperty('--bar', screen === 'town' && mode === 'make' ? $('bar').offsetHeight + 'px' : '0px'); if (!world) return;
  const cam = world.camera, top = r ? r.top - a.top : H; if (screen === 'look' || screen === 'done') cam.setViewOffset(W, H, wide() ? (W - r.left) / 2 : 0, wide() ? 0 : (H - top) / 2, W, H); else if (screen === 'write' && wide()) cam.setViewOffset(W, H, (W - r.left) / 2, 0, W, H); else cam.clearViewOffset();
  if (screen === 'write') { if (wide()) scroll.fit(r.left, H, 16); else scroll.fit(W, H, Math.min(H - 170, H - top)); room = wide() || top > 210; } else scroll.fit(W, H, 92);
}
let room = true, across = 0, tall = 0; const typing = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
/** 화면 키보드가 올라오면 보이는 만큼으로 줄인다. 장면은 크기를 그대로 두고 가려지기만 한다 */
const fitView = () => {
  const v = window.visualViewport; if (v && Math.abs(v.scale - 1) < .01) { app.style.height = v.height + 'px'; app.style.transform = v.offsetTop ? `translateY(${v.offsetTop}px)` : ''; }
  const w = app.clientWidth, h = app.clientHeight, t = w === across && typing() ? Math.max(tall, h) : h; app.classList.toggle('short', h < 360); if (t !== tall || w !== across) { tall = t; across = w; host.style.height = t + 'px'; if (world) { world.resize(w, t); pixels(); } } layout();
};
const pixels = () => { const h = world.canvas.height, f = world.camera.fov; life.spark.px(h, f); life.snow.px(h / 2 / Math.tan(f * Math.PI / 360)); };
document.addEventListener('focusout', () => { for (const ms of [60, 400, 900]) setTimeout(fitView, ms); }); window.visualViewport?.addEventListener('resize', fitView); window.visualViewport?.addEventListener('scroll', fitView); addEventListener('resize', fitView);

// ── 마을 차림 ──
let fires = []; const kindle = () => { fires = decor.list.filter(i => ITEMS[i.k].fire).map(i => ({ x: i.x, y: i.y, z: i.z, s: SCALE[i.size] })); };
const flakes = on => life.snow.set(on, LEVELS[world.level].rich); let snowing = false;
/** 같은 차림이면 다시 놓지 않는다 */
function lay(name, t, wish = '') {
  const id = name + JSON.stringify(t); life.note(0, wish); life.note(1, name === 'make' ? '' : myWish); snowing = t.sky === 1; flakes(snowing); if (dressed === id) return; dressed = id; held(null); decor.load(t.items); kindle();
}
let sampled = null; const sample = () => sampled ??= (() => { decor.load([]); for (const q of HOME) decor.put(q); const items = decor.data(); return tidyTown({ sky: 0, items }); })();

function home() { count=0;souvenir=null;welcomeAt=-99;tree=sunrise=false;stopNet(); mode = settled = ''; preview = false; day = false; tm = NIGHT; if (!flat) safe(() => { const t = town.items.length ? town : sample(); lay('home', t, '새해 복 많이 받으세요'); scroll.hide(); }); show('home'); }
/** 꾸미지 않고 보낸 카드의 마을은 비워 두지 않는다 */
const dressy = t => t.items.length ? t : { ...sample(), sky: t.sky };
/** 받은 카드. 글은 3D 없이 바로 보인다 */
function arrive(c) { stopNet(); got = c; day = false; tm = NIGHT; settled = ''; fill(c); $('reply').textContent = preview ? '돌아가기' : '나도 카드 쓰기'; $('enter').hidden = $('rise').hidden = flat; if (screen !== 'mail') $('mail').firstElementChild.scrollTop = 0; if (!flat) safe(() => { life.reset(); lay('visit', dressy(c.town), c.wish); scroll.hide(); put(c); }); show('mail'); }
let after = null; function choose(next) { after = next; day = false; tm = .74; me.put(0, 6, 0); scroll.hide(); robes(); show('look'); }

/** 마을에 들어간다. make 꾸미기, visit 받은 카드, free 둘러보기 */
function enter(m, spot) {
  mode = m; me.look = look; scroll.hide(); $('bar').hidden = m !== 'make'; app.classList.toggle('making', m === 'make'); if (!day) tm = NIGHT;
  if (settled !== m) { settled = m; life.reset(); tree=sunrise=false; completion(false); day = false; tm = NIGHT; me.put(L.SPAWN.x, L.SPAWN.z, L.SPAWN.ry); lead.reset(); tour(); }
  if (spot) me.put(...spot);
  if (m === 'make') { stopNet(); lay('make', town, draft.wish); } else if (m === 'visit') { lay('visit', dressy(got.town), got.wish); startNet(got.key); } else { lay('free', sample(), '새해 복 많이 받으세요'); startNet('lobby'); }
  shelf(false); show('town'); restoreTrail(); remember(); progress(); chip(); todo();
}
const tour = () => setTimeout(() => { if (screen === 'town' && now-welcomeAt>6 && !kept('walked')) { keep('walked', 1); toast(app.classList.contains('touch') ? '왼쪽 막대로 걷고, 화면을 끌어 둘러보세요. 바닥을 누르면 그리로 걸어가요.' : '방향키로 걷고, 끌어서 둘러보세요. 스페이스를 누르면 뛰어요.', 5.5); } }, 900);
function chip() {
  const b = $('jump'); if (mode === 'make') { $('hint').textContent = `장식 ${decor.list.length} / ${MAX.items}`; b.hidden = true; return; }
  const menu = mode==='free'||doing==='atelier';
  const parent=menu?$('where'):$('chip');
  if(b.parentElement!==parent){if(menu)parent.insertBefore(b,guideButton);else parent.append(b)}
  b.hidden = false; $('hint').textContent = souvenir&&!day ? ({2:'건강을 기원하는 두 마리 학',5:'행복을 피우는 매화',10:'도전을 응원하는 첫 해'})[souvenir.wishes[0]] : day ? '해가 떴어요. 마을을 마음껏 둘러보세요.' : mode === 'visit' ? '금빛 길을 따라 정자로 가면 해가 떠요.' : '정자에 오르면 해가 떠요.'; b.textContent = mode === 'free' ? '마을 카드 쓰기' : day ? '카드 다시 보기' : '카드 바로 보기';
}
$('jump').onclick = () => { close(); if (mode === 'free') quick(); else dawn(true); };

// ── 옷 ──
const press = (box, i) => [...$(box).children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
function robes() { const l = unpack(look); press('tops', l.top); press('lows', l.low); press('hats', l.hat); press('cuts', l.dress); }
const wear = o => { look = pack({ ...unpack(look), ...o }); me.look = look; keep('look', look); robes(); };
const hex = c => '#' + c.toString(16).padStart(6, '0'), dot = (name, c, run) => { const b = document.createElement('button'), i = document.createElement('i'); b.type = 'button'; b.setAttribute('aria-label', name); i.style.background = hex(c); b.append(i); b.onclick = run; return b; }, word = (name, run) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.onclick = run; return b; };
TOPS.forEach(([n, c], i) => $('tops').append(dot(n, c, () => wear({ top: i })))); LOWS.forEach(([n, c], i) => $('lows').append(dot(n, c, () => wear({ low: i })))); HATS.forEach((n, i) => $('hats').append(word(n, () => wear({ hat: i })))); DRESS.forEach((n, i) => $('cuts').append(word(n, () => wear({ dress: i }))));
$('any').onclick = () => { look = R() * LOOKS | 0; wear({}); me.sign = 2; me.signAt = now; }; $('wear').onclick = () => after?.();
{ let x = null; host.addEventListener('pointerdown', e => { if (screen === 'look') x = e.clientX; }); host.addEventListener('pointermove', e => { if (x === null || screen !== 'look') return; me.ry += (e.clientX - x) * .012; x = e.clientX; }); for (const t of ['pointerup', 'pointercancel']) host.addEventListener(t, () => { x = null; }); }

// ── 꾸미기 ──
let sel = null, carry = false; const save = () => { town = tidyTown({ sky: town.sky, items: decor.data() }); dressed = 'make' + JSON.stringify(town); keep('town', town); kindle(); chip(); for (const b of $('shelf').querySelectorAll('[data-item]')) b.disabled = decor.list.length >= MAX.items; };
function held(i) {
  if (carry && i !== sel) setdown(true); sel = i; app.classList.toggle('holding', !!i); if (!i) return; $('name').textContent = carry ? ITEMS[i.k].name + ' 들고 있음' : ITEMS[i.k].name; $('big').textContent = `크기 ${Math.round(SCALE[i.size] * 100)}%`; $('less').disabled = !i.size; $('plus').disabled = i.size > SCALE.length - 2; $('move').textContent = carry ? '놓기' : '옮기기'; press('hues', i.tone);
}
const front = (d, a = 0) => [me.x + Math.sin(me.ry + a) * d, me.z + Math.cos(me.ry + a) * d], facing = (x, z) => (Math.round(Math.atan2(me.x - x, me.z - z) / Math.PI * 8) + 16) % 16;
/** 앞쪽 빈자리에 놓는다. 막혀 있으면 조금씩 옆을 찾는다 */
function place(k) {
  held(null); if (decor.list.length >= MAX.items) return toast(`장식은 ${MAX.items}개까지 놓을 수 있어요.`); const tone = tones[k] ?? ITEMS[k].tone;
  for (const d of [2, 2.6, 3.3, 1.6, 4.2]) for (const a of [0, .5, -.5, 1, -1, 1.7, -1.7, 2.6, -2.6]) { const [x, z] = front(d + ITEMS[k].r, a), i = decor.put([k, tone, toX(x), toZ(z), facing(x, z), 1]); if (i) { life.spark.gold(i.x, i.y + .5, i.z, 26, .7); sound.lantern(); held(i); save(); return; } } toast('여기는 자리가 좁아요. 조금 넓은 곳으로 가 보세요.');
}
const tones = {};
/** 들고 걷다가 놓는다. force면 놓을 수 없는 자리일 때 원래 자리로 돌려놓는다 */
function setdown(force) { const i = decor.settle(force); if (!i) return toast('여기에는 놓을 수 없어요.'); carry = false; sel = i; save(); return i; }
$('move').onclick = () => { if (carry) { if (setdown(false)) { sound.land(); held(sel); } } else if (sel) { carry = true; decor.hold(sel); held(sel); toast('들고 걸어가서 놓기를 누르세요.'); } };
$('turn').onclick = () => { if (sel) { sel.turn = (sel.turn + 2) % 16; sel.ry = sel.turn / 8 * Math.PI; decor.draw(); if (!carry) save(); } };
$('drop').onclick = () => { if (!sel) return; const i = carry ? decor.settle(true) : sel; carry = false; decor.drop(i); sel = null; held(null); save(); sound.paper(); };
for (const [id, by] of [['less', -1], ['plus', 1]]) $(id).onclick = () => { if (sel) { decor.scale(sel, by); held(sel); if (!carry) save(); } };
HUES.forEach(([n, c], i) => $('hues').append(dot(n, c, () => { if (sel) { decor.paint(sel, i); tones[sel.k] = i; held(sel); if (!carry) save(); } })));
function shelf(on) { $('shelf').classList.toggle('on', on); $('deco').setAttribute('aria-expanded', on); layout(); }
function stock() {
  const box = $('shelf'), pics = decor.thumbs(144); box.replaceChildren(); ITEMS.forEach((it, k) => { const b = word('', () => place(k)); b.dataset.item = k; b.append(pics[k], it.name); box.append(b); });
  const b = word('', () => { town.sky = town.sky ? 0 : 1; snowing = !!town.sky; flakes(snowing); b.setAttribute('aria-pressed', snowing); save(); }); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/></svg>눈 내리기'; b.setAttribute('aria-pressed', town.sky === 1); box.append(b);
}
$('deco').onclick = () => shelf(!$('shelf').classList.contains('on')); $('card').onclick = () => { held(null); move('write', write); };

// ── 몸짓과 하는 일 ──
const busy = () => now - me.signAt < (LONG[me.sign] || 0), far = (x, z) => Math.hypot(x - me.x, z - me.z), ear = (x, z) => Math.hypot(x - world.camera.position.x, z - world.camera.position.z);
/** 카메라가 보는 쪽 먼 하늘에 쏜다 */
function shoot(from, ry, hue, kind) { const d = 52, x = from.x + Math.sin(ry) * d, z = from.z + Math.cos(ry) * d; life.burst(x, z, hue / 256, kind, 20 + (hue % 7), (a, _, c) => sound.firework(ear(a, c))); }
let gaze = -99; function sign(k) {
  if (busy() || !me.ground) return false; me.sign = k; me.signAt = now; const hue = R() * 256 | 0, kind = R() * 3 | 0;
  if (k === 1) { sound.bow(); say(me, LINE + '!', 1.5); } else if (k === 2) sound.greet(); else if (k === 3) sound.greet(); else if (k === 5) { const a = me.ry; life.later(1, () => { life.lantern(me.x + Math.sin(a) * .5, me.y + 2, me.z + Math.cos(a) * .5); sound.lantern(); }); gaze = now; } else if (k === 6) { const ry = me.yaw + Math.PI; me.ry = wrap(ry); shoot(me, ry, hue, kind); gaze = now; }
  const turn = k === 6 ? Math.round((wrap(me.ry) + Math.PI) / Math.PI / 2 * 63) & 63 : 0; sendSign(k, k === 6 ? hue : 0, k === 6 ? kind | turn << 2 : 0); return true;
}
onSign((k, r, a, b) => { if (!life || screen !== 'town' && screen !== 'dawn' && screen !== 'read') return; if (k === 1 || k === 3) say(r, LINE + '!', 1); else if (k === 4) { life.strike(() => sound.bell(ear(L.TOWER.x, L.TOWER.z))); } else if (k === 5) life.later(1, () => life.lantern(r.x, r.y + 2, r.z)); else if (k === 6) shoot(r, (b >> 2) / 63 * Math.PI * 2 - Math.PI, a, (b & 3) % 3); });
[['세배하기', 1], ['손 흔들기', 2], ['풍등 날리기', 5], ['불꽃 쏘기', 6]].forEach(([n, k]) => $('moves').append(word(n, () => { close(); sign(k); })));
$('moves').append(word('한복 바꾸기', () => { close(); held(null); const at = [me.x, me.z, me.ry], m = mode, was = [day, tm]; cut(() => choose(() => cut(() => { [day, tm] = was; enter(m, at); }))); }));
$('where').append(word('복주머니 공방',()=>{close();cut(doorway)}));
const guideButton=word('첫 복 금실 끄기',()=>{
  guideOn=!guideOn;
  guideButton.textContent=guideOn?'첫 복 금실 끄기':'첫 복 금실 켜기';
  close();
});
$('where').append(guideButton);
PLACES.forEach(([n, x, z, ry]) => $('where').append(word(n, () => { close(); cut(() => me.put(x, z, ry)); }))); $('where').append(word('처음 화면', () => { close(); try { history.pushState({ at: 'home' }, '', location.pathname + location.search); } catch { /* 위와 같다 */ } cut(home); }));
for (const [b, p] of [['go', 'where'], ['more', 'moves']]) $(b).onclick = () => { const on = !$(p).classList.contains('on'); close(); $(p).classList.toggle('on', on); $(b).setAttribute('aria-expanded', on); };

/** 지금 자리에서 할 수 있는 일 */
const DO = {
  atelier:['복주머니 만들기',gift],
  sun: ['해돋이 보기', () => dawn(false)], card: ['카드 다시 보기', () => dawn(true)], bell: ['종 치기', ring], wish: ['소원 적기', wishing], play: ['놀이하기', () => game.open()], see: ['구경하기', () => game.watch(near)], join: ['함께 놀기', () => near?.play && game.begin(near.play.game, true)], bow: ['세배하기', () => sign(1)], put: ['내려놓기', () => $('move').click()]
}; let doing = '', near = null;
function todo() { near = mode === 'make' ? null : REMOTE.find(r => r.alive && r.play && far(r.x, r.z) < 4.6) ?? null; const d = carry ? 'put' : far(gate.x,gate.z)<4.8 ? 'atelier' : L.outside(L.DECKS.find(o => Math.hypot(o.x - L.PAVILION.x, o.z - L.PAVILION.z) < 1), me.x, me.z) < 4 ? day ? 'card' : 'sun' : far(L.TOWER.x, L.TOWER.z) < 5.4 ? 'bell' : far(L.TREE.x, L.TREE.z) < 5.6 ? 'wish' : near ? near.play.phase === 1 ? 'join' : 'see' : mode !== 'make' && far(L.MEADOW.x, L.MEADOW.z) < 11 ? 'play' : 'bow'; if (d !== doing) { doing = d; $('town').classList.toggle('atelier', d==='atelier'); chip(); $('act').firstElementChild.textContent = DO[d][0]; $('act').classList.toggle('hot', d !== 'bow' && d !== 'atelier'); } }
const act = () => { close(); DO[doing]?.[1](); }; $('act').onclick = act; $('hop').onclick = () => me.hop();
addEventListener('keydown', e => { if (e.key === 'Escape') { close(); held(null); completion(false); } if (me.on && !e.repeat && e.code === 'KeyE' && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA)$/.test(e.target?.tagName)) act(); });
// 누른 단추에 초점이 남아 있으면 스페이스로 뛸 때 또 눌린다
$('town').addEventListener('click', e => { if (e.detail) e.target.closest?.('button')?.blur(); });

let ringing = null; function ring() { if (life.swinging || ringing) return; ringing = now; me.walkTo(STRIKE.x, STRIKE.z); }
function rung() { if (!ringing) return; const d = far(STRIKE.x, STRIKE.z); if (d > .3 && now - ringing < 2.4) { if (!me.goal && d < 7) me.walkTo(STRIKE.x, STRIKE.z); return; } ringing = null; me.put(STRIKE.x, STRIKE.z, STRIKE.ry); me.pitch = .1; me.yaw = STRIKE.ry + Math.PI * .72; me.sign = 4; me.signAt = now; sendSign(4); life.strike(n => { sound.bell(3); if (n === 1) toast('종소리를 따라 마을 등불이 밝아져요.'); }); }
function wishing() { me.halt(); me.on = false; const s = mode === 'visit' && got?.wish; $('ws').textContent = mode === 'make' ? '받는 사람이 마을에 오면 이 나무에서 읽어요.' : s ? `나무에 걸린 소원: ${got.wish}` : '적은 소원은 이 기기에서만 보여요.'; $('hang').value = mode === 'make' ? $('wish').value : myWish; $('wishbox').classList.add('on'); if (!coarse) $('hang').focus(); }
$('wishbox').firstElementChild.onsubmit = e => { e.preventDefault(); const w = tidy($('hang').value, MAX.wish); if (mode === 'make') { $('wish').value = w; typed(); life.note(0, inked(w) ? w : ''); } else { myWish = inked(w) ? w : ''; keep('mywish', myWish); life.note(1, myWish); } close(); tree=inked(w); progress(); remember(); if (!tree) return; me.on = true; const a = mode === 'make' ? 1.02 : .62, x = L.TREE.x + Math.sin(a) * 2.75, z = L.TREE.z + Math.cos(a) * 2.75; me.put(L.TREE.x + Math.sin(a) * 5, L.TREE.z + Math.cos(a) * 5, a + Math.PI); me.pitch = .02; life.spark.gold(x, L.ground(x, z) + 2.4, z, 46, .9); sound.wish(); toast('소원을 나무에 걸었어요. 선물에 매화 장식이 더해져요.'); };
$('shut').onclick = close; $('wishbox').onclick = e => { if (e.target === $('wishbox')) close(); };

const ray = new T.Vector3(), hit = new T.Vector3();
/** 누른 자리의 땅을 찾는다 */
function ground(cx, cy) { const r = host.getBoundingClientRect(), c = world.camera, o = c.position; ray.set((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2, .5).unproject(c).sub(o).normalize(); for (let t = .8; t < 60; t += .2) { hit.copy(o).addScaledVector(ray, t); const g = L.floor(hit.x, hit.z); if (hit.y <= g) { hit.y = g; return hit; } } return null; }
me.tapped = (x, y) => {
  if (!me.on || $('where').classList.contains('on') || $('moves').classList.contains('on')) return close(); const g = ground(x, y);
  if (mode === 'make' && !carry && g) { const i = decor.near(g.x, g.z, .55); if (i) return held(i); if (sel) held(null); }
  const pal = people.find(o => o !== me && (screenAt(o, .8), spot.ok) && Math.hypot(spot.x - x, spot.y - y) < 46 && far(o.x, o.z) < (o.r?.play ? 45 : 12)); if (pal?.r?.play) return game.watch(pal.r); if (pal) { me.ry = Math.atan2(pal.x - me.x, pal.z - me.z); if (sign(3)) say(me, LINE + '!', .3); return; }
  if (g) { me.walkTo(g.x, g.z); life.spark.gold(g.x, g.y + .1, g.z, 7, .35); }
};
me.step = () => sound.step(L.DECKS.some(o => L.outside(o, me.x, me.z) <= 0) ? 'wood' : L.path(me.x, me.z).d < 1.6 ? 'stone' : 'snow'); me.jumped = () => sound.jump(); me.landed = () => { sound.land(); if (LEVELS[world.level].rich) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; life.spark.one(me.x + Math.cos(a) * .2, me.y + .06, me.z + Math.sin(a) * .2, Math.cos(a) * 1.1, .5, Math.sin(a) * 1.1, .5, 1.6, .09, .34, .36, .42, 0); } };

// ── 앞장서는 사람: 카드를 보낸 이가 정자까지 데려간다 ──
const lead = (() => {
  const w = L.PATHS[0], at = [0]; for (let i = 1; i < w.length; i++) at.push(at[i - 1] + Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1])); const end = at.at(-1) - 1.2, o = { x: 0, y: 0, z: 0, ry: 0, speed: 0, phase: 0, look: 0, sign: 0, signAt: -99, id: 77, on: false }; let s = 0, told = 0;
  const on = p => { let i = 1; while (i < at.length - 1 && at[i] < p) i++; const k = Math.min(1, Math.max(0, (p - at[i - 1]) / (at[i] - at[i - 1] || 1))); return [mix(w[i - 1][0], w[i][0], k), mix(w[i - 1][1], w[i][1], k)]; }, nearest = () => { let b = 0, d = 1e9; w.forEach((q, i) => { const e = far(q[0], q[1]); if (e < d) { d = e; b = i; } }); return at[b]; };
  o.reset = () => { s = 11; told = 0; [o.x, o.z] = on(s); o.x += .9; o.y = L.floor(o.x, o.z); o.ry = 0; o.speed = 0; o.sign = 0; };
  o.update = dt => {
    o.on = !!got && mode === 'visit' && (screen === 'town' || screen === 'dawn' || screen === 'read'); if (!o.on) return; o.look = got.look; if (screen !== 'town') { o.speed = 0; return; } const d = far(o.x, o.z), p = nearest();
    if (!told && d < 9) { told = 1; o.sign = 2; o.signAt = now; say(o, got.from ? `${got.to ? got.to + '님, ' : ''}어서 와요!` : '어서 와요!', .3); life.later(3.4, () => { if (mode === 'visit' && !day) say(o, '정자까지 같이 가요.', 0); }); }
    let v = 0; const goal = Math.min(end, p + 6.5); if (!day && now - o.signAt > 2.2 && d < 11 && goal - s > .8) v = Math.min(5.2, 1.6 + (goal - s) * 1.1); if (p - s > 14) s = Math.min(end, p + 3);
    const x = o.x, z = o.z; s = Math.min(end, s + v * dt); const q = on(s), k = Math.min(1, dt * 7), n = { x: mix(x, q[0] + .9, k), z: mix(z, q[1] + .3, k) }; L.push(n, decor.extra); o.x = n.x; o.z = n.z; const real = Math.hypot(o.x - x, o.z - z) / Math.max(dt, .001);
    o.speed += (Math.min(5.5, real) - o.speed) * Math.min(1, dt * 8); if (o.speed < .06) o.speed = 0; o.phase += o.speed * dt * 3; o.y += (L.floor(o.x, o.z) - o.y) * Math.min(1, dt * 12); const a = real > .5 ? Math.atan2(o.x - x, o.z - z) : Math.atan2(me.x - o.x, me.z - o.z); if (real > .5 || d < 14) o.ry += wrap(a - o.ry) * Math.min(1, dt * 7);
    if (told === 1 && s >= end - .5 && d < 8) { told = 2; o.sign = 3; o.signAt = now; say(o, '다 왔어요. 곧 해가 떠요!', .2); }
  }; return o;
})();

// ── 말풍선과 이름표 ──
const spot = { x: 0, y: 0, ok: false }, v3 = new T.Vector3(); function screenAt(o, up) { v3.set(o.x, o.y + up, o.z).project(world.camera); spot.ok = v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1; spot.x = (v3.x + 1) / 2 * host.clientWidth; spot.y = (1 - v3.y) / 2 * host.clientHeight; return spot; }
const pool = (n, cls) => Array.from({ length: n }, () => { const el = document.createElement('div'); el.className = cls; $('over').append(el); return { el, o: null, until: 0, from: 0, w: 0 }; }), talks = pool(6, 'say'), tags = pool(8, 'tag');
function say(o, text, wait = 0) { const t = talks.find(q => q.o === o) ?? talks.find(q => !q.o) ?? talks[0]; t.o = o; t.el.textContent = text; t.w = t.el.offsetWidth; t.from = now + wait; t.until = now + wait + 2.8; }
const hide = q => { if (q.vis) { q.vis = false; q.el.style.visibility = 'hidden'; } }, pin = (q, x, y) => { x = Math.min(host.clientWidth - q.w / 2 - 6, Math.max(q.w / 2 + 6, x)); q.el.style.transform = `translate(${Math.round(x - q.w / 2)}px,${Math.round(y)}px)`; if (!q.vis) { q.vis = true; q.el.style.visibility = 'visible'; } };
function overlay() {
  const on = screen === 'town'; for (const q of talks) { if (q.o && (now > q.until || !on)) q.o = null; if (!q.o || now < q.from || far(q.o.x, q.o.z) > 22 || !screenAt(q.o, 1.78).ok) { hide(q); continue; } pin(q, spot.x, spot.y - 34); }
  let n = 0; if (on) for (const r of REMOTE) { if (n >= tags.length) break; if (!r.alive || r === game.eye || far(r.x, r.z) > (r.play ? 48 : 15) || talks.some(q => q.o === r || q.o && q.o.r === r) || !screenAt(r, 1.72).ok) continue; const q = tags[n++], s = r.play ? `${title(r.nick)} · ${game.label(r)}` : title(r.nick); if (q.text !== s) { q.el.textContent = q.text = s; q.w = q.el.offsetWidth; } pin(q, spot.x, spot.y - 18); } for (; n < tags.length; n++) hide(tags[n]);
}

// ── 해돋이와 카드 ──
let D = null; const deck = (a, b) => L.place(L.PAVILION, a, b);
function dawn(quick) {
  held(null); const c = mode === 'visit' ? got : { ...(inked(draft.text) && mode === 'make' ? draft : { to: '', from: '', text: `${LINE}.` }) }; put(c); settled = mode;
  const go = () => { const a = deck(-.8, -1.7), b = deck(.8, -1.7); me.put(a.x, a.z, L.EAST); me.y = L.floor(a.x, a.z); lead.x = b.x; lead.z = b.z; lead.y = L.floor(b.x, b.z); lead.ry = L.EAST; lead.speed = me.speed = 0; me.sign = lead.sign = 0; D = { at: now, from: day ? .2 : tm, cues: [[5.2, () => { for (let i = 0; i < 16; i++) { const x = 30 + R() * 34, z = -62 - R() * 24; life.lantern(x, 1 + R() * 3, z, i * .32); } }], [7.4, () => sound.chime()], [8.4, () => { for (const [x, z, w] of [[62, -112, 0], [28, -118, .7], [80, -92, 1.3]]) life.later(w, () => life.burst(x, z, R(), R() * 3 | 0, 24 + R() * 8, () => sound.firework(70))); }]] }; if (quick || calm) { D.at = now - 10; D.cues.length = 0; } $('after').classList.remove('on'); show('dawn'); };
  const run = () => far(L.PAVILION.x, L.PAVILION.z) < 9 && !quick ? go() : cut(go); try { if (history.state?.at !== 'card') history.pushState({ at: 'card', trail:history.state?.trail }, '', location.href); } catch { /* 위와 같다 */ } run();
}
$('skip').onclick = () => { if (D) { D.at = Math.min(D.at, now - 10.9); D.cues.length = 0; } };
function open() { sunrise=true;progress();remember();D.read = now; day = true; sound.paper(); show('read'); $('spoken').textContent = [shown.to && shown.to + dear(shown.to), shown.text, shown.from && shown.from + ' 드림'].filter(Boolean).join('\n'); $('mine').textContent = preview || mode === 'make' ? '돌아가기' : '나도 쓰기'; const at = D; life.later(calm ? .6 : 3.2, () => { if (screen === 'read' && D === at) $('after').classList.add('on'); }); if (mode === 'visit') { lead.sign = 3; lead.signAt = now + .4; } }
const back = () => { try { if (history.state?.at === 'card') return history.back(); } catch { /* 위와 같다 */ } enter(mode || 'free'); };
$('again').onclick = () => { $('after').classList.remove('on'); cut(() => { tm = .2; D = { at: now, from: .2, cues: [] }; scroll.hide(); show('dawn'); }); }; $('stay').onclick = back; $('mine').onclick = () => preview ? move('done', done) : mode === 'make' ? back() : quick();
/** 카드에 글을 앉힌다. 쓰인 글자의 글꼴 조각이 도착하면 다시 그린다 */
async function put(c) {
  shown = c; if (flat) return; const s = [c.to, c.from, c.text, c.wish, '에게께드림'].join(''), need = ['400 40px "Gowun Batang"', '700 40px "Gowun Batang"'].filter(f => !document.fonts.check(f, s)); safe(() => scroll.write(c)); if (!need.length) return;
  await Promise.race([Promise.allSettled(need.map(f => document.fonts.load(f, s))), nap(6000)]); if (shown === c) safe(() => { scroll.write(c); if (c === got && c.wish) { life.note(0, ''); life.note(0, c.wish); } });
}

// ── 카드 쓰기와 보내기 ──
let own = ''; const read = () => ({ to: tidy($('to').value), from: tidy($('from').value), text: letter($('text').value), wish: tidy($('wish').value, MAX.wish) });
function typed() { draft = read(); keep('draft', ['to', 'from', 'text', 'wish'].map(k => $(k).value)); const n = chars($('text').value.trim()).length; PHRASES.forEach((p, i) => $('hints').children[i]?.setAttribute('aria-pressed', p[1] === $('text').value)); $('count').textContent = `${Math.min(n, MAX.text)} / ${MAX.text}`; if (inked(draft.text)) $('warn').textContent = ''; clearTimeout(typed.t); if (screen === 'write') typed.t = setTimeout(() => put(inked(draft.text) || draft.to || draft.from ? draft : { to: '', from: '', text: `${LINE}.` }), 60); }
function limit(el, max) { const trim = () => { if (chars(el.value).length > max) el.value = chars(el.value).slice(0, max).join(''); }; el.addEventListener('input', e => { if (!e.isComposing) trim(); typed(); }); el.addEventListener('compositionend', () => { trim(); typed(); }); }
limit($('to'), MAX.name); limit($('from'), MAX.name); limit($('text'), MAX.text); limit($('wish'), MAX.wish); draft = read(); { const el = $('hang'), trim = () => { if (chars(el.value).length > MAX.wish) el.value = chars(el.value).slice(0, MAX.wish).join(''); }; el.addEventListener('input', e => { if (!e.isComposing) trim(); }); el.addEventListener('compositionend', trim); }
for (const [a, b] of [['to', 'from'], ['from', 'text']]) $(a).onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); $(b).focus(); } };
function write() { pending = null; stopNet(); preview = false; day = false; tm = NIGHT; if (!flat) safe(() => lay('make', town, draft.wish)); show('write'); typed(); if (!coarse && !typing()) $(draft.to || draft.text ? 'text' : 'to').focus(); }
$('write').firstElementChild.onsubmit = e => { e.preventDefault(); draft = read(); if (!inked(draft.text)) { $('warn').textContent = '메시지를 적어 주세요.'; $('text').focus(); return; } document.activeElement?.blur(); move('done', done); };
function done() { stopNet(); preview = false; settled = ''; day = false; tm = NIGHT; const wish = inked(draft.wish) ? draft.wish : ''; link = location.origin + location.pathname + '#' + encode({ ...draft, wish, look, town, key }); $('said').textContent = SHARE ? '보내기를 누르고 카카오톡을 고르세요.' : '복사한 링크를 카톡에 붙여 넣으세요.'; $('link').hidden = true; snap(); if (!flat) { safe(() => { lay('make', town, wish); scroll.hide(); }); me.put(0, 6, 0); me.look = look; me.sign = 1; me.signAt = now + .5; } show('done'); }
const start = () => { preview = false; got = null; move('look', () => cut(() => choose(() => move('make', () => cut(() => enter('make')))))); };
const LEAD = '한마디 적어 링크로 보내세요.<br>받은 사람은 누르면 바로 볼 수 있어요.';
/** 한복과 마을은 건너뛰고 글부터 쓴다 */
const quick = () => { preview = false; got = null; move('write', write); };
$('quick').onclick = quick; $('start').onclick = when(start); $('folk').onclick = when(() => move('free', () => cut(() => { enter('free'); me.put(...YARD); game.open(); }))); $('fun').onclick = () => { close(); game.open(); }; $('reply').onclick = () => preview ? move('done', done) : quick(); $('roam').onclick = when(() => move('free', () => cut(() => enter('free'))));
$('edit').onclick = () => move('write', write); $('redo').onclick = when(() => move('make', () => cut(() => enter('make'))));
$('peek').onclick = () => move('peek', peek); function peek() { preview = true; arrive({ ...draft, wish: inked(draft.wish) ? draft.wish : '', look, town, key }); }
const visit = then => when(() => move('visit', () => cut(() => { enter('visit'); then?.(); }), preview ? '' : location.hash)); $('enter').onclick = visit(); $('rise').onclick = visit(() => dawn(false));
// 휴대폰에서는 공유 창을, 공유 창이 없는 곳(컴퓨터, 앱 속 브라우저)에서는 복사를 쓴다
const SHARE = coarse && !!navigator.share; $('share').textContent = SHARE ? '카드 보내기' : '링크 복사하기'; $('copy').hidden = !SHARE;
async function copy() {
  let ok = false; try { await Promise.race([navigator.clipboard.writeText(link), new Promise((_, no) => setTimeout(no, 1500))]); ok = true; } catch { try { const a = document.createElement('textarea'); a.value = link; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; document.body.append(a); a.select(); a.setSelectionRange(0, link.length); ok = document.execCommand('copy'); a.remove(); } catch { ok = false; } }
  $('said').textContent = ok ? '링크를 복사했어요. 채팅방에 붙여 넣으세요.' : '이 앱에서는 자동 복사가 안 돼요. 아래 주소를 길게 눌러 복사하세요.'; $('link').hidden = ok; $('link').value = link; layout();
}
$('copy').onclick = copy;
/** 주소만 넘긴다. 글을 함께 넘기면 글만 받고 주소를 버리는 앱이 있다 */
$('share').onclick = async () => { if (!SHARE) return copy(); try { await navigator.share({ url: link }); $('said').textContent = '공유 창을 닫았어요. 필요하면 링크를 복사할 수 있어요.'; } catch (e) { if (e.name !== 'AbortError') copy(); } };
// 카드 한 장을 그림으로. 채팅방에서 누르지 않아도 보인다
let pic = null; const PHOTO = (() => { try { return coarse && navigator.canShare({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] }); } catch { return false; } })(); $('photo').textContent = coarse ? '사진으로 보내기' : '사진으로 저장';
/** 누르자마자 공유 창이 뜨도록 미리 그려 둔다 */
function snap() {
  const c = draft; return pic = (async () => { const s = [c.to, c.from, c.text, LINE, '에게께드림福'].join(''); await Promise.race([Promise.allSettled(['400 40px "Gowun Batang"', '700 40px "Gowun Batang"'].map(f => document.fonts.load(f, s))), nap(6000)]); const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; drawCard(cv.getContext('2d'), 1080, 1350, c); const url = cv.toDataURL('image/jpeg', .9), b = atob(url.split(',')[1]); return { url, file: new File([Uint8Array.from(b, x => x.charCodeAt(0))], 'new-year-card.jpg', { type: 'image/jpeg' }) }; })().catch(() => null);
}
$('photo').onclick = async () => {
  const p = await pic; if (!p) { snap(); $('said').textContent = '사진을 만들지 못했어요. 링크로 보내 주세요.'; return; }
  if (PHOTO) { try { await navigator.share({ files: [p.file] }); $('said').textContent = '그림에는 편지 링크가 포함되지 않아요.'; return; } catch (e) { if (e.name === 'AbortError') return; } }
  if (!coarse) { const a = document.createElement('a'); a.href = URL.createObjectURL(p.file); a.download = p.file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); $('said').textContent = '사진을 저장했어요. 채팅방에 끌어다 놓으세요.'; return; }
  $('shotpic').src = p.url; $('shot').classList.add('on');
};
$('shotoff').onclick = () => $('shot').classList.remove('on');
$('mute').onclick = () => sound.toggle(); sound.changed = () => { $('mute').setAttribute('aria-label', sound.playing ? '소리 끄기' : '소리 켜기'); app.classList.toggle('singing', sound.playing); }; sound.changed();
{ const d = Math.ceil((Date.parse('2027-01-01T00:00:00+09:00') - Date.now()) / 864e5); $('till').textContent = d > 0 ? `2027년까지 ${d}일` : '2027년 양의 해'; }

PHRASES.forEach(([n, s]) => $('hints').append(word(n, () => { const v = $('text').value, same = v === s; if (!PHRASES.some(p => p[1] === v)) own = v; $('text').value = same ? own : s; typed(); if (!same && inked(own)) toast('쓰던 글은 같은 단추를 다시 누르면 돌아와요.'); })));

function route() {
  const at = history.state?.at; $('lead').innerHTML = LEAD;
  const arrival=fromPouch(location.hash);
  if(arrival)return workshopEntry(arrival);
  souvenir=null;welcomeAt=-99;
  if (location.hash.length > 1) { const c = decode(location.hash); if (c) { preview = false; if (at === 'visit' && !flat) { got = c; return enter('visit'); } return arrive(c); } home(); $('lead').textContent = '받은 링크가 잘렸어요. 원래 대화방에서 다시 열어 주세요.'; return; }
  if (flat) { if (at === 'write') write(); else if (at === 'done' && inked(draft.text)) done(); else home(); return; }
  if (at === 'look') choose(() => move('make', () => cut(() => enter('make')))); else if (at === 'make') enter('make'); else if (at === 'write') write(); else if (at === 'done' && inked(draft.text)) done(); else if (at === 'free') enter('free'); else if (at === 'peek' && inked(draft.text)) peek(); else if (at === 'visit' && inked(draft.text)) { if (!got) { preview = true; got = { ...draft, look, town, key }; } enter('visit'); } else if (at === 'card' && mode) enter(mode); else home();
}
let routed = 0; const reroute = () => { if (!ready) { late = true; return; } clearTimeout(routed); routed = setTimeout(route); }; addEventListener('popstate', reroute); addEventListener('hashchange', reroute);

// ── 매 장면 ──
const P = new T.Vector3(), Q = new T.Vector3(), from = new T.Vector3(), fromQ = new T.Vector3(), look3 = new T.Vector3(); let blend = 0, last = 0, was = '', people = [], alone = true;
const ghosts = REMOTE.map((r, i) => ({ id: i, r }));
function aim(dt) {
  const w = now * (calm ? 0 : .12); if (screen !== was) { if (screen === 'dawn' && was === 'town') { from.copy(world.camera.position); fromQ.copy(look3); blend = 1; } else blend = 0; was = screen; }
  if (screen === 'town') game.on ? game.view(P, Q, dt) : me.view(P, Q, dt);
  else if (screen === 'look' || screen === 'done') { const g = L.floor(0, 6), d = wide() ? 3.9 : screen === 'done' ? 4.4 : 3.7; P.set(0, g + 1.25, 6 + d); Q.set(0, g + .74, 6); }
  else if (screen === 'dawn' || screen === 'read') { const e = Math.min(16, now - D.at), a = deck(0, mix(2.1, .9, S(0, 12, e))), y = L.PAVILION.deck + 1.62; P.set(a.x, y, a.z); Q.set(a.x + Math.sin(L.EAST) * 10, y + .55, a.z + Math.cos(L.EAST) * 10); }
  else if (screen === 'mail') { P.set(1 + Math.sin(w) * .8, L.ground(1, 74) + 2.3, 74); Q.set(0, L.ground(0, 50) + 3.4, 50); }
  else { P.set(9 + Math.sin(w) * 1.6, L.ground(9, 18) + 3.2 + Math.sin(w * .7) * .3, 18); Q.set(-5, L.ground(-5, -4) + 5.2, -4); }
  if (blend > 0) { blend = Math.max(0, blend - dt / 2.2); const k = S(0, 1, blend); P.lerp(from, k); Q.lerp(fromQ, k); } world.camera.position.copy(P); look3.copy(Q); world.camera.lookAt(Q);
}
/** 느리면 화질을 한 단계씩 낮추고, 넉넉하면 한 번만 올려 본다 */
const G = { sum: 0, n: 0, bad: 0, good: 0, rest: 2, tried: false, ms: 0 };
function grade(raw) {
  if (raw > .25) { G.sum = G.n = 0; return; } if ((G.rest -= raw) > 0) return; G.sum += raw; if (++G.n < 45) return; const ms = G.ms = G.sum / G.n * 1000; G.sum = G.n = 0;
  if (ms > 23) { G.good = 0; if (++G.bad > (ms > 40 ? 0 : 1) && world.level < LEVELS.length - 1) { G.bad = 0; G.rest = 1.5; G.tried = true; set(world.level + 1); } } else { G.bad = 0; if (ms < 17.6 && !G.tried && world.level > 0 && ++G.good > 12) { G.good = 0; G.rest = 2; G.tried = true; set(world.level - 1); } }
}
const set = n => { world.quality(n); level = world.level; pixels(); flakes(snowing); layout(); };
let ambient = 9, resting = 0; function frame(t) {
  requestAnimationFrame(frame); if (!world || world.dead || !ready || document.hidden) return; if (screen === 'mail' && ++resting % 3) return; /* 글을 읽는 동안은 뒤 장면을 드문드문 그린다 */ const raw = Math.min(1, (t - last) / 1000 || 0); last = t; if (screen !== 'mail') grade(raw); const dt = Math.min(.05, raw); now = U.uTime.value += dt;
  try { tick(dt, t); world.render(); } catch (e) { if (!frame.told) { frame.told = 1; console.error(e); } }
}
function tick(dt, t) {
  me.still = me.sign !== 2 && me.sign !== 3 && busy(); me.update(dt, decor.extra); game.update(dt); me.play = game.play; if (me.play) me.playAt = now - me.play.since;
  if (screen === 'town') {
    todo(); rung(); if (day && tm < 1) tm = Math.min(1, tm + dt * .05); if (carry) { const [x, z] = front(1.5 + ITEMS[sel.k].r * SCALE[sel.size]); decor.carry(x, z, me.y + .25); }
    const n = life.pick(me); if (n) { sound.pouch(); progress();remember();
      if(n===7){completion(true);$('toast').classList.remove('on')}
      else toast(`허리 주머니에 ${BOONS[n - 1]}의 복을 수놓았어요.`,3.4); me.sign = 2; me.signAt = now; if (n === 7) for (let i = 0; i < 6; i++) life.later(.4 + i * .55, () => shoot(me, me.yaw + Math.PI + (R() - .5), R() * 256 | 0, i % 3)); }
    if (now - gaze < 3.4) me.pitch += (-.1 - me.pitch) * Math.min(1, dt * 2.4); else if (now - gaze < 6 && me.pitch < .1) me.pitch += (.16 - me.pitch) * Math.min(1, dt * 1.6);
    if (mode === 'visit' && !day) life.guide(dt, me);
    if (!day && (ambient -= dt) < 0) { ambient = 14 + R() * 18; const x = -70 + R() * 150; for (let i = 0; i < 2; i++) life.later(i * .9, () => life.burst(x + R() * 26, -104 - R() * 12, R(), R() * 3 | 0, 26 + R() * 10, (a, _, c) => sound.firework(ear(a, c)))); }
  }
  if (screen === 'dawn' && D) { const e = now - D.at; tm = e < 4 ? mix(D.from, .52, S(0, 4, e)) : mix(.52, .72, S(4, 11.4, e)); while (D.cues.length && D.cues[0][0] < e) D.cues.shift()[1](); if (e > 11.4) open(); }
  else if (screen === 'read' && D) { tm = Math.min(.8, tm + dt * .01); scroll.play(now - D.read, calm); }
  else if (screen === 'write') { if (room) scroll.play(9, true); else scroll.hide(); }
  lead.update(dt); life.walkers(dt, screen === 'town' ? me : null, decor.extra, (c, s) => say(c, s)); if (mode && mode !== 'make' && !flat) netUpdate(dt, t, me, look, nick);
  people.length = 0; if (screen !== 'home' && screen !== 'mail' && screen !== 'write') people.push(me); if (lead.on) people.push(lead); if (screen !== 'look' && screen !== 'done') people.push(...life.crowd);
  if (mode === 'visit' || mode === 'free') for (const g of ghosts) { const r = g.r; if (!r.alive) continue; g.x = r.x; g.y = r.y; g.z = r.z; g.ry = r.ry; g.speed = r.speed; g.phase = r.phase; g.look = r.look; g.sign = r.sign; g.signAt = now - (performance.now() - r.signAt) / 1000; g.play = game.ghost(r); g.playAt = g.play === r.play ? now - (performance.now() - r.playAt) / 1000 : me.playAt; r.memo = g.memo; people.push(g); if (r.fresh && screen === 'town' && NET.count) hello(r); }
  let busyN = 0; for (const r of REMOTE) if (r.alive && r.play) busyN++; const n = NET.count, key = n * 100 + busyN; if (key !== tick.n) { tick.n = key; $('people').textContent = n ? `함께 걷는 사람 ${n}명${busyN ? `, 노는 사람 ${busyN}명` : ''}` : ''; }
  for (let i = people.length; i--;) if (yard.hasRival(people[i])) people.push(yard.rival(people[i])); // 마을 사람과 두는 윷
  folk.draw(people, now); yard.draw(people, now); setTime(tm); aim(dt); world.focus.set(mix(P.x, Q.x, .5), P.y, mix(P.z, Q.z, .5)); if (screen === 'town') { const o = game.eye ?? (game.on ? me : null); o ? world.focus.set(o.x, o.y, o.z) : world.focus.set(me.x - Math.sin(me.yaw) * 6, me.y, me.z - Math.cos(me.yaw) * 6); } life.update(dt, fires); overlay();
  workshop.update(me, now, screen==='town'&&!game.on, souvenir, now-welcomeAt, count, tree, sunrise, guideOn);
  sound.place({ sea: S(62, 6, P.z + 42), sunrise: S(.42, .74, tm) });
}
const hello = r => { if (now - (hello.at ?? -99) < 6) return; hello.at = now; toast(`${title(r.nick)}님이 함께 걷고 있어요.`); };

// ── 놀이 ──
const YARD = PLACES.find(p => p[0] === '놀이마당').slice(1);
/** 가장 좋은 기록은 이 기기에만 둔다 */
function best(g, score) { let all = {}; try { all = JSON.parse(localStorage.getItem('nyv-best')) || {}; } catch { /* 저장을 막아 둔 브라우저 */ } all = { ...best.now, ...all }; const top = +all[g] || 0, first = !(g in all), fresh = score > top; all[g] = Math.max(top, score); best.now = all; try { localStorage.setItem('nyv-best', JSON.stringify(all)); } catch { /* 위와 같다 */ } return { top: all[g], first, fresh }; }
game = makeGame({ me, app, stage: host, net: { NET, REMOTE, sharePlay }, sound, toast, say, title, extra: () => decor.extra, life: () => life, cut, now: () => now, sign, best, ghost: r => ghosts.find(g => g.r === r) });

// ── 켜기 ──
function build(n) { level = n; world = makeWorld(host, n); folk = makeFolk(world); decor = makeDecor(world); life = makeLife(world); scroll = makeScroll(world); yard = makeYard(world, decor.mat); workshop=makeWorkshop(world,calm); world.lost = lost; sampled = null; dressed = ''; sel = null; carry = false; tall = 0; }
/** 처음 쓸 때 멈칫하지 않게 모든 재질을 미리 한 번 그린다 */
function warm() { scroll.write({ to: '', from: '', text: LINE }); scroll.play(9, true); life.snow.set(true, 1); life.note(1, '복'); life.lantern(0, 5, 0); setTime(tm); aim(.016); folk.draw([me], now); for (const k in yard.kinds) { const m = yard.kinds[k].m; m.count = 1; m.visible = true; } life.update(.016, []); world.render(); yard.draw([], now); scroll.hide(); life.snow.set(snowing, 1); life.note(1, ''); life.reset(); }
/** 3D 없이 쓰기와 보내기, 읽기만 하는 화면 */
function flatten() { safe(() => world?.end()); world = null; host.replaceChildren(); flat = true; app.classList.add('flat'); $('giftFlat').hidden=false; $('redo').hidden = $('folk').hidden = $('roam').hidden = $('start').hidden = true; }
/** 그래픽이 끊기면(메모리 부족, 오래 다른 앱에 다녀옴) 쓰던 글과 마을을 그대로 두고 새로 만든다 */
async function lost() {
  if (world?.dead) return; if(screen==='town')remember(); game.close(); game.stop(); world.dead = true; falls++; const at = { x: me.x, z: me.z, ry: me.ry, screen, mode, day, tm }; await nap(500); while (document.hidden) await nap(500);
  try { if (falls > 3) throw new Error('그래픽이 거듭 끊김'); world.end(); build(Math.min(LEVELS.length - 1, level + 1)); fitView(); stock(); warm(); screen = at.screen; if (at.screen === 'town') { settled = at.mode; day = at.day; enter(at.mode, [at.x, at.z, at.ry]); tm = at.tm; } else if (at.screen === 'dawn' || at.screen === 'read') { settled = at.mode; lay(at.mode, at.mode === 'visit' ? dressy(got.town) : at.mode === 'make' ? town : sample(), at.mode === 'visit' ? got.wish : ''); put(shown); show(at.screen); } else route(); } catch (e) { console.info('3D를 쓸 수 없음', e?.message); flatten(); if (at.screen === 'write') show('write'); else if (got) arrive(got); else route(); }
}
(async () => {
  app.dataset.ok = 1; const fonts = Promise.race([document.fonts.load('400 40px "Gowun Batang"', LINE).catch(() => {}), nap(3000)]), q = new URLSearchParams(location.search).get('q'); fitView(); await painted();
  try { build(q !== null ? Math.min(4, Math.max(0, q | 0)) : (navigator.deviceMemory||8)<=2 || (navigator.hardwareConcurrency||8)<=4 ? 3 : coarse || (navigator.hardwareConcurrency || 8) < 6 ? 2 : 1); if (q !== null) G.tried = true, G.rest = 1e9; await fonts; fitView(); stock(); await painted(); warm(); } catch (e) { console.info('3D를 쓸 수 없음', e?.message); flatten(); }
  ready = true; const stay = !late && { write, done }[screen], next = pending; stay ? stay() : route(); if (next && !flat) next();
  last = performance.now(); requestAnimationFrame(frame); await painted(); host.classList.add('on'); $('wait').classList.add('off'); app.classList.remove('soon'); safe(() => sound.prepare());
  window.village = { get world() { return world; }, get decor() { return decor; }, get life() { return life; }, get screen() { return screen; }, get mode() { return mode; }, get tm() { return tm; }, set tm(v) { tm = v; }, get got() { return got; }, get link() { return link; }, me, lead, sound, NET, REMOTE, G, encode, decode, L, set, get game() { return game; }, get yard() { return yard; }, get people() { return people; } };
})();
