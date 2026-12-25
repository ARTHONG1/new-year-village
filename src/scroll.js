// 새해 카드: 해가 뜨면 눈앞에서 펼쳐지는 족자
import * as T from 'three';
import { chars } from './link.js';
import { rng, mix, S } from './land.js';

const F = '"Gowun Batang",serif', INK = '#2a1f1a', PI = Math.PI;
/** 글을 폭에 맞춰 끊는다. 낱말을 먼저 지키고, 한 줄보다 긴 낱말만 글자에서 끊는다 */
function wrap(g, text, w) { const out = []; for (const line of text.split('\n')) { let cur = ''; for (const word of line.split(' ')) { const next = cur ? cur + ' ' + word : word; if (g.measureText(next).width <= w) { cur = next; continue; } if (cur) out.push(cur); cur = ''; for (const c of chars(word)) { if (g.measureText(cur + c).width > w && cur) { out.push(cur); cur = ''; } cur += c; } } out.push(cur); } return out; }
/** 해와 산봉우리, 파도, 소나무, 양 */
function paint(g, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); const r = rng(2027), sky = g.createLinearGradient(0, 0, 0, h); [[0, '#2c4a78'], [.42, '#c98d84'], [.62, '#f3b97c'], [.8, '#fbe0a8']].forEach(([k, c]) => sky.addColorStop(k, c)); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const sx = w * .5, sy = h * .43, sr = h * .155, glow = g.createRadialGradient(sx, sy, sr * .6, sx, sy, h * .62); glow.addColorStop(0, '#ffe9b0d0'); glow.addColorStop(1, '#ffd08000'); g.fillStyle = glow; g.fillRect(0, 0, w, h); g.fillStyle = '#d8371f'; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
  // 옅은 구름 띠
  for (const [cx, cy, s] of [[.2, .2, 1], [.8, .27, 1.1], [.64, .12, .7], [.34, .38, .7]]) { g.fillStyle = '#fff3dfb8'; for (const [dx, dy, l] of [[0, 0, 150], [-46, 17, 170], [30, 32, 120]]) { g.beginPath(); g.roundRect(cx * w - l * s / 2 + dx * s, cy * h + dy * s, l * s, 11 * s, 6 * s); g.fill(); } }
  // 다섯 봉우리
  const peak = (cx, top, half, a, b) => { const p = g.createLinearGradient(0, top, 0, h * .84); p.addColorStop(0, a); p.addColorStop(1, b); g.fillStyle = p; g.beginPath(); g.moveTo(cx - half, h * .9); g.bezierCurveTo(cx - half * .62, h * .82, cx - half * .42, top + 4, cx, top); g.bezierCurveTo(cx + half * .42, top + 4, cx + half * .62, h * .82, cx + half, h * .9); g.fill(); g.strokeStyle = '#17302f55'; g.lineWidth = 3; for (let i = 1; i < 5; i++) { const k = i / 5; g.beginPath(); g.moveTo(cx - half * .16 * k, mix(top, h * .8, k * .5)); g.quadraticCurveTo(cx - half * .1 * k, mix(top, h * .8, k), cx - half * .4 * k, h * .86); g.stroke(); g.beginPath(); g.moveTo(cx + half * .13 * k, mix(top, h * .8, k * .45)); g.quadraticCurveTo(cx + half * .2 * k, mix(top, h * .8, k), cx + half * .5 * k, h * .86); g.stroke(); } g.strokeStyle = '#f6e3b0aa'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx - half * .3, mix(top, h * .84, .34)); g.bezierCurveTo(cx - half * .2, top + 8, cx - half * .1, top + 1, cx, top + 1); g.bezierCurveTo(cx + half * .1, top + 1, cx + half * .2, top + 8, cx + half * .3, mix(top, h * .84, .34)); g.stroke(); };
  peak(w * .3, h * .43, w * .2, '#3f7f84', '#8fb59a'); peak(w * .7, h * .43, w * .2, '#3f7f84', '#8fb59a'); peak(w * .11, h * .37, w * .2, '#2c6470', '#6f9f8c'); peak(w * .89, h * .37, w * .2, '#2c6470', '#6f9f8c'); peak(w * .5, h * .6, w * .19, '#4c8a80', '#a5c09a');
  // 물결
  for (let j = 0; j < 7; j++) { const yy = h * (.8 + j * .032), s = 26 + j * 5; for (let i = -1; i < w / s + 1; i++) { const cx = i * s + (j % 2) * s / 2; for (const [k, c] of [[1, j % 2 ? '#1d5570' : '#246884'], [.68, '#f6ecd4'], [.52, '#2b7490'], [.28, '#f6ecd4']]) { g.fillStyle = c; g.beginPath(); g.arc(cx, yy + s * .5, s * .56 * k, PI, 0); g.fill(); } } g.fillStyle = '#1d5570'; g.fillRect(0, yy + s * .5, w, 60); }
  // 소나무
  for (const [px, s, flip] of [[w * .055, 1, 1], [w * .945, 1.05, -1]]) { g.save(); g.translate(px, h * .97); g.scale(flip * s, s); g.strokeStyle = '#7a3a24'; g.lineCap = 'round'; g.lineWidth = 17; g.beginPath(); g.moveTo(-20, 20); g.bezierCurveTo(-30, -70, 34, -90, 6, -190); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(8, -92); g.quadraticCurveTo(50, -108, 84, -104); g.moveTo(8, -140); g.quadraticCurveTo(-34, -150, -50, -166); g.stroke(); for (const [cx, cy, q] of [[6, -204, 1.1], [92, -112, .85], [-54, -174, .9], [46, -158, .8]]) { g.fillStyle = '#1f5a3c'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(cx + (i % 5 - 2) * 15 * q, cy + (i / 5 | 0) * 10 * q - Math.abs(i % 5 - 2) * -4, 18 * q, 11 * q, 0, 0, 7); g.fill(); } g.strokeStyle = '#7fae5e'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { const a = -PI * (.1 + .8 * r()), ox = cx + (r() - .5) * 60 * q, oy = cy + r() * 8; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(a) * 13, oy + Math.sin(a) * 13); g.stroke(); } } g.restore(); }
  // 양 두 마리
  for (const [px, s, flip] of [[w * .4, 1, 1], [w * .575, .72, -1]]) { g.save(); g.translate(px, h * .84); g.scale(flip * s, s); g.fillStyle = '#4a3a34'; for (const q of [-26, -12, 14, 28]) g.fillRect(q - 4, 14, 8, 26); g.fillStyle = '#fffaf0'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(Math.cos(i / 12 * 6.283) * 34, Math.sin(i / 12 * 6.283) * 18, 16, 0, 7); g.fill(); } g.beginPath(); g.ellipse(0, 0, 38, 22, 0, 0, 7); g.fill(); g.fillStyle = '#4a3a34'; g.beginPath(); g.ellipse(50, -20, 14, 17, .35, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; for (const [ax, ay] of [[42, -36], [52, -38], [60, -32]]) { g.beginPath(); g.arc(ax, ay, 8, 0, 7); g.fill(); } g.beginPath(); g.arc(54, -22, 3, 0, 7); g.fill(); g.strokeStyle = '#d9a24e'; g.lineWidth = 6; g.beginPath(); g.arc(41, -22, 9, -1.9, 2.3); g.stroke(); g.restore(); }
  g.restore();
}
/** 족자 바탕의 비단 */
function silk(g, W, H) { g.fillStyle = '#7d1f22'; g.fillRect(0, 0, W, H); g.strokeStyle = '#a8432f'; g.lineWidth = 3; for (let y = 0, j = 0; y < H + 60; y += 44, j++) for (let x = (j % 2) * 44; x < W + 60; x += 88) { g.beginPath(); g.arc(x, y, 17, 0, 7); g.stroke(); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + Math.cos(k * PI / 2) * 9, y + Math.sin(k * PI / 2) * 9, 6, 0, 7); g.stroke(); } } }
export const LINE = '새해 복 많이 받으세요';
export function makeScroll(world) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), tex = new T.CanvasTexture(cv); tex.colorSpace = T.NoColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter;
  const u = { uMap: { value: tex }, uOpen: { value: 0 }, uShine: { value: -1 }, uFade: { value: 0 } }, box = new T.Group(); box.visible = false; world.camera.add(box); world.scene.add(world.camera);
  const opt = { transparent: true, depthTest: false, depthWrite: false, uniforms: u };
  const page = new T.Mesh(new T.PlaneGeometry(1, 1, 1, 40), new T.ShaderMaterial({ ...opt, vertexShader: 'varying vec2 vUv;uniform float uOpen;void main(){vUv=uv;vec3 p=position;float e=1.-uv.y;p.z+=.02*sin(e*3.1416)*uOpen;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: `uniform sampler2D uMap;uniform float uOpen,uShine,uFade;varying vec2 vUv;void main(){float e=1.-vUv.y;if(e>uOpen)discard;vec3 c=texture2D(uMap,vUv).rgb;float roll=exp(-(uOpen-e)*26.);c*=1.-.45*roll*step(.001,1.-uOpen+.02);c*=.97+.05*sin(vUv.x*3.1416);float d=vUv.x*.5+e-uShine;float s=exp(-d*d*70.);c+=vec3(1.,.82,.42)*s*.55+vec3(1.,.95,.8)*exp(-d*d*900.)*.35;gl_FragColor=vec4(c,uFade);}` }));
  const rod = (c1, c2) => { const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 20, 1, true).rotateZ(PI / 2), new T.ShaderMaterial({ ...opt, uniforms: { ...u, uA: { value: new T.Color(c1) }, uB: { value: new T.Color(c2) } }, vertexShader: 'varying vec3 vN;varying float vX;void main(){vN=normalize(normalMatrix*normal);vX=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 uA,uB;uniform float uFade;varying vec3 vN;varying float vX;void main(){float l=max(dot(normalize(vN),normalize(vec3(.1,.75,.65))),0.);vec3 c=mix(uA,uB,step(.462,abs(vX)));gl_FragColor=vec4(sqrt(c*c*(.35+.85*l)+pow(l,18.)*.25),uFade);}' })); return m; };
  const top = rod('#4a2415', '#e0ab4c'), low = rod('#8f2a2a', '#e0ab4c'); page.renderOrder = 100; top.renderOrder = low.renderOrder = 101; for (const m of [page, top, low]) { m.frustumCulled = false; box.add(m); }
  let w = 1, h = 1, card = null, ratio = 0;
  const api = {
    box, u, get card() { return card; }, open: 0,
    /** 화면 모양에 맞춰 족자의 비율과 크기를 정한다 */
    fit(vw, vh, foot = 84) {
      const r = vw >= vh ? .86 : Math.min(.86, Math.max(.6, vw * .9 / Math.max(200, vh * .97 - foot - 26))); if (Math.abs(r - ratio) > .01) { ratio = r; if (card) api.write(card); }
      const D = 2, H = 2 * D * Math.tan(world.camera.fov * PI / 360), px = H / vh; h = (vh - foot - 40) * px; w = h * ratio; const lim = vw * px * .92; if (w > lim) { w = lim; h = w / ratio; } box.position.set(0, (foot / 2 - 4) * px, -D); api.set(api.open);
    },
    /** 0 말려 있음, 1 다 펼침 */
    set(k) { api.open = k; u.uOpen.value = k; page.scale.set(w, h, 1); top.scale.set(w * 1.09, w * .017, w * .017); top.position.set(0, h / 2, .01); const r = w * mix(.05, .022, k); low.scale.set(w * 1.09, r, r); low.position.set(0, h / 2 - h * k, .02); },
    write(c) {
      card = c; const W = 1024, H = Math.round(W / (ratio || .8)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; tex.dispose(); } silk(g, W, H); const m = 58, top = 78, iw = W - m * 2, ih = H - top * 2; g.fillStyle = '#e2b45c'; g.fillRect(m - 7, top - 7, iw + 14, ih + 14); g.fillStyle = '#f8f1e1'; g.fillRect(m, top, iw, ih); const r = rng(9); for (let i = 0; i < 900; i++) { g.fillStyle = r() < .5 ? '#b99b6a22' : '#ffffff55'; g.fillRect(m + r() * iw, top + r() * ih, 1 + r() * 13, 1.4); }
      const ph = Math.round(ih * (H > W * 1.4 ? .33 : .34)); paint(g, m, top, iw, ph); g.fillStyle = '#e2b45c'; g.fillRect(m, top + ph, iw, 6);
      g.textBaseline = 'alphabetic'; g.fillStyle = INK; const x0 = m + 62, tw = iw - 124, y0 = top + ph + 34, y1 = top + ih - 40, names = c.to || c.from; let size = 54, lines, lh, need; for (; size > 25; size--) { g.font = `400 ${size}px ${F}`; lines = wrap(g, c.text || LINE, tw); lh = size * 1.55; need = lines.length * lh + (c.to ? size * 2 : 0) + (c.from ? size * 2 : 0); if (need <= y1 - y0) break; } void names;
      let y = y0 + Math.max(0, (y1 - y0 - need) / 2) + size * 1.05; if (c.to) { g.font = `700 ${size * 1.04}px ${F}`; g.fillText(c.to + '에게', x0, y, tw); y += size * 2; } g.font = `400 ${size}px ${F}`; if (!c.to && !c.from && lines.length < 3) { g.textAlign = 'center'; for (const l of lines) { g.fillText(l, W / 2, y); y += lh; } g.textAlign = 'left'; } else for (const l of lines) { g.fillText(l, x0, y); y += lh; }
      if (c.from) { g.font = `700 ${size * 1.04}px ${F}`; g.textAlign = 'right'; y += size * .45; g.fillText(c.from + ' 드림', W - x0 - 66, y, tw - 70); g.fillStyle = '#c0301f'; g.fillRect(W - x0 - 52, y - 40, 50, 50); g.fillStyle = '#f8f1e1'; g.font = `700 36px ${F}`; g.textAlign = 'center'; g.fillText('福', W - x0 - 27, y - 2); g.textAlign = 'left'; }
      tex.needsUpdate = true;
    },
    /** t는 펼치기 시작한 뒤의 초. 글은 다 쓰인 채로 한 번에 드러난다 */
    play(t, calm) { box.visible = t >= 0; if (t < 0) return; u.uFade.value = calm ? S(0, .5, t) : S(0, .35, t); api.set(calm ? 1 : mix(.012, 1, S(.55, 2.6, t))); u.uShine.value = calm ? -1 : mix(-.3, 1.9, S(2.3, 4.3, t)); box.rotation.x = calm ? 0 : (1 - S(0, .9, t)) * -.35; },
    hide() { box.visible = false; }, end() { tex.dispose(); }
  };
  return api;
}
