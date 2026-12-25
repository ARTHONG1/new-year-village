// 마을에서 벌어지는 일: 종, 소원지, 풍등, 불꽃, 복주머니, 마을 사람, 길 안내
import * as T from 'three';
import { Bag, K } from './kit.js';
import { material, U, SHARED } from './shade.js';
import { bell, striker, inst } from './village.js';
import { shape, HUES } from './decor.js';
import { makeSpark, makeSnow } from './spark.js';
import { pack } from './folk.js';
import { chars } from './link.js';
import * as L from './land.js';

const lin = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(v => v ** 2.2), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), { S, mix } = L, R = Math.random;
const PAPER = [0xd8402c, 0xf0c040, 0x2a8c6a, 0x3a62c0, 0xf4ead8, 0xf08fa6];
const tint = (g, list) => { g.setAttribute('aT1', new T.InstancedBufferAttribute(new Float32Array(list.flatMap(lin)), 3)); g.setAttribute('aT2', new T.InstancedBufferAttribute(new Float32Array(list.length * 3).fill(1), 3)); return g; };
/** 종을 치는 자리. 당목 옆에 선다 */
export const STRIKE = { ...L.place(L.TOWER, 1.75, .62) }; STRIKE.ry = L.TOWER.ry - Math.PI / 2;
/** 종 앞을 뺀 넓은 자리들. 장소 고르기에 나온다 */
export const PLACES = [['마을 입구', L.SPAWN.x, L.SPAWN.z, L.SPAWN.ry], ['광장', 0, 12, Math.PI], ['소원나무', -4.6, -.6, -2.64], ['종각', ...(p => [p.x, p.z])(L.place(L.TOWER, 0, 4.4)), L.TOWER.ry + Math.PI], ['놀이마당', 14.5, 3, Math.PI / 2], ['바닷가', -5, -27, Math.PI], ['해돋이 정자', ...(p => [p.x, p.z])(L.place(L.PAVILION, 0, 5)), L.PAVILION.ry + Math.PI]];

export function makeLife(world) {
  const { scene, village } = world, spark = makeSpark(scene), snow = makeSnow(scene), o3 = new T.Object3D(), todo = []; let now = U.uTime.value, wave = -99, rung = 0;
  const later = (sec, f) => todo.push([now + sec, f]);

  // 종과 당목. 당목이 뒤로 물러났다가 친다
  const p = L.TOWER, bg = new T.Mesh(bell(), village.solid), sg = new T.Mesh(striker(), village.solid); bg.userData.shadow = sg.userData.shadow = village.plain; bg.position.set(p.x, p.y + 1.76, p.z); bg.rotation.order = 'YXZ'; bg.rotation.y = p.ry; { const q = L.place(p, 1.05, 0); sg.position.set(q.x, p.y + 2.18, q.z); sg.rotation.y = p.ry + Math.PI / 2; } scene.add(bg, sg); world.twin(bg); world.twin(sg);
  let swing = -99; const home = sg.position.clone(), out = new T.Vector3(Math.sin(sg.rotation.y), 0, Math.cos(sg.rotation.y));
  function strike(done) { swing = now; later(.62, () => { wave = now; rung++; const q = L.place(p, .68, 0); spark.gold(q.x, p.y + 2.2, q.z, 26, .7); done?.(rung); }); }

  // 소원지. 나뭇가지마다 한 장씩 흔들린다
  const pg = new Bag(); pg.sheet(1, 4, (u, v) => [(u - .5) * .13, -v * .62, 0, u, v], 1, { c: 0xffffff, k: K.cloth + .25 }); const pr = L.rng(5), hung = village.tips.filter(t => t.y > 0 && pr() < .5).slice(0, 110);
  const strips = inst(tint(pg.geo(), hung.map((_, i) => PAPER[i % 6])), material({ TINT: 1 }, { side: T.DoubleSide }), hung.map(t => ({ ...t, ry: pr() * 6.28, s: .75 + pr() * .5 }))); scene.add(strips);
  /** 글이 적힌 큰 소원지. 나무 앞 가지에 걸린다 */
  const notes = []; const say = (text, i) => {
    const cv = document.createElement('canvas'); cv.width = 360; cv.height = 640; const g = cv.getContext('2d'); g.fillStyle = i ? '#f7ead0' : '#f3d9a0'; g.fillRect(0, 0, 360, 640); g.strokeStyle = '#a8321f'; g.lineWidth = 7; g.strokeRect(17, 17, 326, 606); g.fillStyle = '#a8321f'; g.beginPath(); g.arc(180, 62, 15, 0, 7); g.fill(); g.fillStyle = '#2a1f1a'; g.textAlign = 'center';
    let size = 62, lines; for (; size > 30; size -= 2) { g.font = `700 ${size}px "Gowun Batang",serif`; lines = []; let cur = ''; for (const w of text.split(' ')) { const next = cur ? cur + ' ' + w : w; if (g.measureText(next).width <= 280) { cur = next; continue; } if (cur) lines.push(cur); cur = ''; for (const c of chars(w)) { if (g.measureText(cur + c).width > 280 && cur) { lines.push(cur); cur = ''; } cur += c; } } if (cur) lines.push(cur); if (lines.length * size * 1.4 < 500) break; }
    lines.forEach((l, k) => g.fillText(l, 180, 355 + (k - (lines.length - 1) / 2) * size * 1.4 + size * .34)); const t = new T.CanvasTexture(cv); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; return t;
  };
  const NM = (map) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...U, uMap: { value: map } }, vertexShader: `${SHARED}varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec3 p=position;float a=uTime*1.3;p.z+=sin(a+uv.y*2.)*.06*(1.-uv.y);p.x+=sin(a*.7)*.03*(1.-uv.y);vec4 q=modelMatrix*vec4(p,1.);vP=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `${SHARED}uniform sampler2D uMap;varying vec2 vUv;varying vec3 vP;void main(){vec3 c=pow(texture2D(uMap,gl_FrontFacing?vUv:vec2(1.-vUv.x,vUv.y)).rgb,vec3(2.2));c*=uUp*1.5+uKeyCol*.25+uGlowCol*.4+uLampCol*.32;gl_FragColor=vec4(tone(fogged(c,vP)),1.);}` });
  const string = new T.Mesh(new T.CylinderGeometry(.008, .008, 1.5, 4), new T.MeshBasicMaterial({ color: 0x1c120c }));
  function note(i, text) {
    let n = notes[i]; if (!text) { if (n) n.g.visible = false; return; } if (!n) { const g = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(.72, 1.28, 1, 8), NM(null)), a = i ? .62 : 1.02, x = L.TREE.x + Math.sin(a) * 2.75, z = L.TREE.z + Math.cos(a) * 2.75, s = string.clone(); m.position.y = -.64; s.position.y = .75; g.add(m, s); g.position.set(x, L.ground(x, z) + 3.0, z); g.rotation.y = a; scene.add(g); n = notes[i] = { g, m, text: '' }; }
    n.g.visible = true; if (n.text !== text) { n.text = text; n.m.material.uniforms.uMap.value?.dispose(); n.m.material.uniforms.uMap.value = say(text, i); }
  }

  // 풍등. 바다 쪽으로 흘러가며 오른다
  const MANY = 44, lg = new Bag(); lg.lathe([[.17, 0], [.27, .08], [.36, .5], [.31, .74], [.14, .86], [0, .88]], 14, { c: 0xffb45c, k: K.glow }); lg.lathe([[.18, -.02], [.18, .02]], 14, { c: 0x4a2a18 }); const lm = new T.InstancedMesh(lg.geo(), village.solid, MANY), fly = Array.from({ length: MANY }, () => ({ at: -999 })); lm.frustumCulled = false; lm.count = 0; lm.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(lm); let li = 0;
  const lantern = (x, y, z, wait = 0) => { fly[li] = { x, y, z, at: now + wait, a: R() * 6.28, v: .75 + R() * .45 }; li = (li + 1) % MANY; };

  // 불꽃. 쏘아 올린 뒤 1초쯤 뒤에 터진다
  const burst = (x, z, hue = R(), kind = R() * 3 | 0, up = 21 + R() * 9, heard) => { const y = Math.max(0, L.ground(x, z)); spark.trail(x, y, z, up, .95); spark.burst(x, y + up, z, hue, kind, 1); later(1, () => heard?.(x, y + up, z)); };

  // 숨은 복주머니
  const pm = new T.InstancedMesh(tint(shape(9), L.POUCHES.map((_, i) => HUES[[0, 1, 2, 3, 4, 0, 1][i]][1])), material({ TINT: 1 }), 7); pm.frustumCulled = false; pm.userData.shadow = village.plain; scene.add(pm); world.twin(pm); const left = L.POUCHES.map(q => ({ ...q, got: -1 }));
  let shine = 0;

  // 마을 사람 다섯
  const TALK = ['새해 복 많이 받으세요!', '올해도 건강하세요.', '종각에서 종을 쳐 보세요.', '소원나무에 소원을 달아 보세요.', '해돋이는 정자에서 제일 잘 보여요.'];
  const crowd = [[2, .28, { top: 2, low: 0, hat: 0, dress: 0 }], [0, .1, { top: 7, low: 6, hat: 2, dress: 1 }], [0, .42, { top: 6, low: 3, hat: 1, dress: 0 }], [1, .6, { top: 1, low: 1, hat: 3, dress: 1 }, .84], [0, .62, { top: 4, low: 4, hat: 4, dress: 1 }, .84]].map(([way, at, look, s], i) => ({ way: L.PATHS[way], at: at * L.PATHS[way].length, dir: i % 2 ? 1 : -1, look: pack(look), id: i + 2, s: s ?? 1.08, speed: 0, phase: 0, ry: 0, sign: 0, signAt: -99, met: -99, rest: 0, off: (i % 2 ? .7 : -.7), x: 0, y: 0, z: 0, talk: TALK[i] }));
  const along = c => { const i = Math.min(c.way.length - 2, Math.max(0, c.at | 0)), k = c.at - i, a = c.way[i], b = c.way[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [mix(a[0], b[0], k) - (b[1] - a[1]) / l * c.off, mix(a[1], b[1], k) + (b[0] - a[0]) / l * c.off, l]; };
  for (const c of crowd) { [c.x, c.z] = along(c); c.y = L.floor(c.x, c.z); }
  /** 다가가면 멈춰 서서 인사한다. said는 말풍선 */
  function walkers(dt, me, extra, said) {
    for (const c of crowd) {
      const d = me ? Math.hypot(me.x - c.x, me.z - c.z) : 99, stop = d < 3.1 && now - c.met < 14; if (d < 2.9 && now - c.met > 26) { c.met = now; c.sign = 3; c.signAt = now + .35; later(.4, () => said(c, c.talk)); }
      let v = 0; if (stop) c.ry += wrap(Math.atan2(me.x - c.x, me.z - c.z) - c.ry) * Math.min(1, dt * 6); else if (now > c.rest) { const x = c.x, z = c.z, l = along(c)[2]; c.at += c.dir * dt * 1.15 / l; if (c.at < 1 || c.at > c.way.length - (c.way === L.PATHS[0] ? 9 : 4)) { c.dir *= -1; c.rest = now + 3 + R() * 5; c.at = Math.min(c.way.length - 4, Math.max(1, c.at)); } const [nx, nz] = along(c), q = { x: mix(x, nx, Math.min(1, dt * 4)), z: mix(z, nz, Math.min(1, dt * 4)) }; L.push(q, extra); c.x = q.x; c.z = q.z; const m = Math.hypot(c.x - x, c.z - z) / Math.max(dt, .001); v = Math.min(2, m); if (m > .15) c.ry += wrap(Math.atan2(c.x - x, c.z - z) - c.ry) * Math.min(1, dt * 5); }
      c.speed += (v - c.speed) * Math.min(1, dt * 6); c.phase += c.speed * dt * 3; c.y += (L.floor(c.x, c.z) - c.y) * Math.min(1, dt * 10);
    }
  }

  // 정자로 이어지는 금빛 길 안내
  let hint = 0; function guide(dt, me) {
    hint -= dt; if (hint > 0) return; hint = .075; const w = L.PATHS[0]; let b = 0, d = 1e9; w.forEach((q, i) => { const e = Math.hypot(q[0] - me.x, q[1] - me.z); if (e < d) { d = e; b = i; } }); if (b > w.length - 3) return;
    let go = 2 + (now * 5.5) % 15, i = b; while (i < w.length - 2) { const l = Math.hypot(w[i + 1][0] - w[i][0], w[i + 1][1] - w[i][1]); if (go < l) break; go -= l; i++; } const l = Math.hypot(w[i + 1][0] - w[i][0], w[i + 1][1] - w[i][1]) || 1, k = Math.min(1, go / l), x = mix(w[i][0], w[i + 1][0], k) + (R() - .5) * .5, z = mix(w[i][1], w[i + 1][1], k) + (R() - .5) * .5; spark.one(x, L.floor(x, z) + .22, z, 0, .32, 0, 1.5, -.03, .1, 1.7, 1.1, .4, .7);
  }

  return {
    spark, snow, strike, note, lantern, burst, later, walkers, guide, crowd, left, bell: bg, get rung() { return rung; }, get swinging() { return now - swing < 1.2; },
    /** 가까이 가면 줍는다. 주운 차례를 돌려준다 */
    pick(me) { for (const q of left) if (q.got < 0 && Math.hypot(q.x - me.x, q.z - me.z) < 1.25 && Math.abs(q.y - me.y) < 1.6) { q.got = now; spark.gold(q.x, q.y + .8, q.z, 60, 1); return left.filter(a => a.got >= 0).length; } return 0; },
    reset() { for (const q of left) q.got = -1; rung = 0; wave = swing = -99; U.uLit.value = 0; for (const f of fly) f.at = -999; todo.length = 0; },
    update(dt, fires) {
      now = U.uTime.value; for (let i = todo.length - 1; i >= 0; i--) if (todo[i][0] <= now) { const [, f] = todo.splice(i, 1)[0]; f(); }
      // 종소리가 퍼지면 등불이 차례로 밝아진다
      const w = now - wave; U.uWave.value.set(L.TOWER.x, L.TOWER.z, w * 21 - 6, w < 14 ? 1 - S(6, 14, w) * .999 : 0); if (rung) U.uLit.value += (1 - U.uLit.value) * Math.min(1, dt * S(3, 9, w) * .8); bg.rotation.x = 0; bg.rotation.z = w < 9 ? Math.sin(w * 4.2) * .05 * Math.exp(-w * .55) : 0;
      const q = now - swing, back = q < 1.6 ? S(0, .42, q) * (1 - S(.44, .62, q)) * .62 - S(.44, .62, q) * (1 - S(.7, 1.6, q)) * .24 : 0; sg.position.copy(home).addScaledVector(out, back);
      let n = 0; for (const f of fly) { const t = now - f.at; if (t < 0 || t > 75) continue; o3.position.set(f.x + Math.sin(t * .4 + f.a) * .5 * Math.min(1, t / 4) + t * .1 + (t > 6 ? (t - 6) * .09 : 0), f.y + t * f.v * Math.min(1, .35 + t * .12), f.z - t * .2 + Math.cos(t * .33 + f.a) * .4 * Math.min(1, t / 4)); o3.rotation.set(Math.sin(t * .7 + f.a) * .07, f.a + t * .1, Math.cos(t * .6) * .07); o3.scale.setScalar(S(0, .7, t) * (1 - S(60, 75, t)) || 1e-4); o3.updateMatrix(); lm.setMatrixAt(n++, o3.matrix); } lm.count = n; lm.visible = n > 0; lm.instanceMatrix.needsUpdate = true;
      left.forEach((f, i) => { const t = f.got < 0 ? 0 : now - f.got, k = f.got < 0 ? 1 : 1 - S(.1, .7, t); o3.position.set(f.x, f.y + .22 + Math.sin(now * 1.8 + i) * .07 + t * 1.6, f.z); o3.rotation.set(0, now * .8 + i + t * 9, 0); o3.scale.setScalar(Math.max(1e-4, k * .62)); o3.updateMatrix(); pm.setMatrixAt(i, o3.matrix); }); pm.instanceMatrix.needsUpdate = true;
      shine += dt; if (shine > .13) { shine = 0; const l = left.filter(f => f.got < 0); if (l.length) { const f = l[R() * l.length | 0], a = R() * 6.28; spark.one(f.x + Math.cos(a) * .4, f.y + .2 + R() * .6, f.z + Math.sin(a) * .4, 0, .7, 0, 1.5, -.1, .07, 1.7, 1.2, .4, 1); } for (const e of fires) spark.ember(e.x, e.y + .7 * e.s, e.z, e.s); }
      spark.flush();
    }
  };
}
