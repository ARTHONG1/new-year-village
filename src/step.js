// 걷기와 카메라. 키보드, 화면 막대, 바닥 누르기, 끌어서 둘러보기
import * as L from './land.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), STEP = 3, ROOFS = [L.DECKS[0], L.DECKS[3]];
const DIR = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
/** 지붕 밑에서는 카메라가 지붕을 뚫지 않는다 */
function room(x, y, z, dx, dy, dz, far) {
  far = L.clear(x, y, z, dx, dy, dz, far); for (let t = .4; t < far; t += .25) { const a = x + dx * t, b = y + dy * t, c = z + dz * t; for (const o of ROOFS) if (b > o.y + 2.75 && b < o.y + 6.4 && L.outside(o, a, c) < 1.5 - Math.max(0, b - o.y - 3.6) * .8) return Math.max(.9, t - .3); } return far;
}
export function makeWalker(stage, stick) {
  const keys = new Set(), touch = new Map(), push = { x: 0, y: 0 }; let vy = 0, dragged = -9, goal = null, stuck = 0, pinch = 0, foot = 0, clock = 0, near = 5;
  const me = {
    x: 0, y: 0, z: 0, ry: 0, speed: 0, phase: 0, air: 0, ground: true, id: 0, sign: 0, signAt: -99, look: 0, s: 1.08,
    yaw: 0, pitch: .24, dist: 5, still: false, on: false, step() {}, jumped() {}, landed() {}, tapped() {}, moved: 0,
    get goal() { return goal; }, get dist2() { return near; },
    /** 자리로 옮긴다. 카메라는 등 뒤에 놓는다 */
    put(x, z, ry) { me.x = x; me.z = z; me.y = L.floor(x, z); me.ry = ry; me.yaw = ry + Math.PI; me.pitch = .2; me.speed = vy = me.air = 0; me.ground = true; goal = null; near = me.dist; },
    halt() { keys.clear(); goal = null; push.x = push.y = 0; stick.firstElementChild.style.transform = ''; },
    hop() { if (!me.on || me.still || !me.ground) return; vy = 4.7; me.ground = false; me.jumped(); },
    update(dt, extra) {
      clock += dt; let ix = push.x, iy = push.y, fast = false; for (const k of keys) { const d = DIR[k]; if (d) { ix += d[0]; iy += d[1]; } else if (k.startsWith('Shift')) fast = true; }
      let m = Math.hypot(ix, iy), want = 0, ang = me.ry; if (m > .12) { goal = null; m = Math.min(1, m); want = (fast ? 6.6 : 4.9) * m; ang = Math.atan2(-Math.sin(me.yaw) * iy + Math.cos(me.yaw) * ix, -Math.cos(me.yaw) * iy - Math.sin(me.yaw) * ix); }
      else if (goal) { const dx = goal.x - me.x, dz = goal.z - me.z, d = Math.hypot(dx, dz); if (d < .25) goal = null; else { ang = Math.atan2(dx, dz); want = Math.min(4.9, 1 + d * 2.2); } }
      if (me.still || !me.on) want = 0; me.speed += (want - me.speed) * Math.min(1, dt * (want > me.speed ? 9 : 13)); if (me.speed < .05) me.speed = 0;
      if (want) me.ry += wrap(ang - me.ry) * Math.min(1, dt * 12);
      if (me.speed) { const x = me.x, z = me.z; L.stride(me, Math.sin(want ? ang : me.ry) * me.speed, Math.cos(want ? ang : me.ry) * me.speed, dt, extra); const real = Math.hypot(me.x - x, me.z - z); me.moved += real; me.phase += real * STEP; if (goal) { stuck = real < me.speed * dt * .3 ? stuck + dt : 0; if (stuck > .35) { goal = null; stuck = 0; } } const f = Math.floor(me.phase / Math.PI); if (f !== foot && me.ground) me.step(); foot = f; }
      const g = L.floor(me.x, me.z); if (me.ground) { if (g < me.y - .6) me.ground = false; else me.y += (g - me.y) * Math.min(1, dt * 16); } if (!me.ground) { vy -= 12.5 * dt; me.y += vy * dt; if (me.y <= g && vy <= 0) { me.y = g; me.ground = true; vy = 0; me.landed(); } }
      me.air += ((me.ground ? 0 : 1) - me.air) * Math.min(1, dt * 12);
      // 걷는 쪽으로 천천히 따라 돈다. 직접 둘러보는 동안에는 건드리지 않는다
      if (want && !goal && clock - dragged > 1.4) { const d = wrap(me.ry + Math.PI - me.yaw); if (Math.abs(d) < 2.3) me.yaw += d * Math.min(1, dt * .95); }
    },
    /** 등 뒤에서 보는 자리와 보는 점 */
    view(pos, look, dt) {
      const x = me.x, y = me.y + 1.5, z = me.z, c = Math.cos(me.pitch), dx = Math.sin(me.yaw) * c, dy = Math.sin(me.pitch), dz = Math.cos(me.yaw) * c, far = room(x, y, z, dx, dy, dz, me.dist); near = far < near ? far : near + (far - near) * Math.min(1, dt * 3); pos.set(x + dx * near, y + dy * near, z + dz * near); look.set(x, y, z);
    }
  };
  const typing = e => /^(INPUT|TEXTAREA)$/.test(e.target?.tagName);
  addEventListener('keydown', e => { if (!me.on || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return; if (DIR[e.code] || e.code.startsWith('Shift')) { keys.add(e.code); if (DIR[e.code]) e.preventDefault(); } if (e.code === 'Space' && e.target?.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) me.hop(); } });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear()); document.addEventListener('visibilitychange', () => me.halt());
  // 장면을 끌면 둘러보고, 두 손가락이나 휠로 다가가고, 톡 누르면 그리로 걸어간다
  stage.addEventListener('pointerdown', e => { if (e.button > 0) return; touch.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), far: touch.size > 0 }); if (touch.size === 2) for (const q of touch.values()) q.far = true; pinch = 0; try { stage.setPointerCapture(e.pointerId); } catch { /* 이미 놓은 손가락 */ } });
  stage.addEventListener('pointermove', e => {
    const q = touch.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; if (!q.far && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < 8) return; q.far = true; q.x = e.clientX; q.y = e.clientY; if (!me.on) return;
    if (touch.size > 1) { const [a, b] = [...touch.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) me.zoom(pinch / Math.max(20, d)); pinch = d; dragged = clock; return; }
    const k = 4.4 / Math.min(900, Math.max(360, Math.min(innerWidth, innerHeight * 1.4))); me.yaw = wrap(me.yaw - dx * k); me.pitch = Math.min(1.25, Math.max(-.62, me.pitch + dy * k * .75)); dragged = clock;
  });
  const up = e => { const q = touch.get(e.pointerId); touch.delete(e.pointerId); pinch = 0; if (q && !q.far && e.type === 'pointerup' && performance.now() - q.t < 450) me.tapped(e.clientX, e.clientY); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', e => { if (!me.on) return; e.preventDefault(); me.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0035)); }, { passive: false });
  me.zoom = k => { me.dist = Math.min(11, Math.max(2.2, me.dist * k)); };
  me.walkTo = (x, z) => { goal = { x, z }; stuck = 0; };
  // 화면 막대
  let held = null; const lean = e => { const r = stick.getBoundingClientRect(), R = r.width / 2, dx = e.clientX - r.left - R, dy = e.clientY - r.top - R, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / (R * .8)); push.x = dx / d * k; push.y = -dy / d * k; stick.firstElementChild.style.transform = `translate(${dx / d * k * R * .55}px,${dy / d * k * R * .55}px)`; };
  stick.addEventListener('pointerdown', e => { held = e.pointerId; try { stick.setPointerCapture(held); } catch { /* 위와 같다 */ } lean(e); e.preventDefault(); }); stick.addEventListener('pointermove', e => { if (e.pointerId === held) lean(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(t, e => { if (e.pointerId !== held) return; held = null; push.x = push.y = 0; stick.firstElementChild.style.transform = ''; });
  return me;
}
