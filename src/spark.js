// 불꽃, 금가루, 불티, 눈. 처음 값만 적어 두면 그래픽 카드가 움직인다
import * as T from 'three';
import { U, SHARED } from './shade.js';

const N = 2600, V = () => new T.Vector3();
export function makeSpark(scene) {
  const g = new T.BufferGeometry(), at = (n, k) => { const a = new T.BufferAttribute(new Float32Array(N * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const P = at('position', 3), D = at('aVel', 3), A = at('aLife', 4), C = at('aCol', 4); A.array.fill(-1e4); const uPx = { value: 800 };
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, uPx }, vertexShader: `uniform float uTime,uPx;attribute vec3 aVel;attribute vec4 aLife,aCol;varying vec4 vC;
void main(){float t=uTime-aLife.x,k=t/aLife.y;if(t<0.||k>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
float d=1.35;vec3 p=position+aVel*(1.-exp(-d*t))/d;p.y-=aLife.z*t*t*.5;p.xz+=vec2(sin(t*2.+position.x*9.),cos(t*1.7+position.z*9.))*.04*step(aLife.z,.5)*t;
float f=(1.-k)*(1.-k*k*.3)*smoothstep(0.,.05,t);f*=mix(1.,.45+.55*step(.45,fract(t*11.+position.x*7.+aVel.y*3.)),aCol.a*smoothstep(.4,.7,k));vC=vec4(aCol.rgb*f,1.);
vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(aLife.w*uPx/-q.z*(.5+.5*(1.-k)),1.,90.);}`, fragmentShader: 'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,2.2);gl_FragColor=vec4(vC.rgb*(a+smoothstep(.35,0.,d)*.7),1.);}' }));
  m.frustumCulled = false; m.renderOrder = 80; scene.add(m); let head = 0, dirty = 0;
  const one = (x, y, z, vx, vy, vz, life, grav, size, r, gg, b, twinkle, wait = 0) => { const i = head; head = (head + 1) % N; dirty++; P.setXYZ(i, x, y, z); D.setXYZ(i, vx, vy, vz); A.setXYZW(i, U.uTime.value + wait, life, grav, size); C.setXYZW(i, r, gg, b, twinkle); };
  const R = Math.random, c = new T.Color();
  return {
    px(h, fov) { uPx.value = h / 2 / Math.tan(fov * Math.PI / 360); }, one,
    flush() { if (dirty) { for (const a of [P, D, A, C]) a.needsUpdate = true; dirty = 0; } m.visible = true; },
    /** 하늘 불꽃. 국화, 고리, 버들 세 모양 */
    burst(x, y, z, hue, kind = 0, wait = 0) {
      const n = kind === 1 ? 70 : 130, v = V(); for (let i = 0; i < n; i++) { if (kind === 1) { const a = i / n * Math.PI * 2; v.set(Math.cos(a), Math.sin(a) * .5, Math.sin(a) * .85); } else v.set(R() - .5, R() - .5, R() - .5).normalize(); const s = (kind === 2 ? 9 : 13) * (kind === 1 ? 1.05 : .78 + R() * .3); c.setHSL((hue + (R() - .5) * .05 + 1) % 1, .85, .6); if (kind === 2) c.setHSL(.11, .9, .58); one(x, y, z, v.x * s, v.y * s + (kind === 2 ? 3 : 1), v.z * s, (kind === 2 ? 2.9 : 1.9) * (.8 + R() * .4), kind === 2 ? 2.4 : 1.7, .5, c.r * 1.5, c.g * 1.5, c.b * 1.5, 1, wait); }
      for (let i = 0; i < 26; i++) { v.set(R() - .5, R() - .5, R() - .5).normalize(); one(x, y, z, v.x * 4, v.y * 4, v.z * 4, .9, 1, .8, 1.4, 1.2, .8, 0, wait); }
    },
    /** 쏘아 올리는 꼬리 */
    trail(x, y, z, h, sec) { for (let i = 0; i < 26; i++) { const k = i / 26; one(x + Math.sin(k * 9) * .15, y + h * (1 - (1 - k) ** 2), z, 0, -.6, 0, .55, .6, .3, 1.3, .8, .35, 0, k * sec); } },
    /** 금가루가 퍼진다 */
    gold(x, y, z, n = 30, s = 1) { for (let i = 0; i < n; i++) { const a = R() * 6.28, u = R(), v = (1 + R() * 2) * s; one(x, y, z, Math.cos(a) * v * (1 - u * .5), (.8 + u * 2.2) * s, Math.sin(a) * v * (1 - u * .5), 1 + R() * 1.1, 1.3, .055 + R() * .05, 1.5, 1.05 + R() * .25, .42, .6); } },
    ember(x, y, z, s = 1) { one(x + (R() - .5) * .3 * s, y, z + (R() - .5) * .3 * s, (R() - .5) * .4, .8 + R() * .9, (R() - .5) * .4, .9 + R(), -.2, .045, 1.6, .6, .15, .4); }
  };
}
/** 보는 곳을 따라다니며 끝없이 내리는 눈 */
export function makeSnow(scene) {
  const n = 1500, p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const uPx = { value: 800 };
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uPx }, vertexShader: `${SHARED}uniform float uPx;varying float vA;void main(){vec3 b=vec3(34.,18.,34.),s=position;vec3 p=s*b+vec3(sin(uTime*.5+s.y*20.)*.7+uTime*.35,-uTime*(1.+s.x*.7),cos(uTime*.4+s.x*20.)*.7);p=mod(p-cameraPosition,b)-b*.5;float d=length(p);vec4 q=viewMatrix*vec4(p+cameraPosition,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp((.05+s.z*.05)*uPx/-q.z,1.,14.);vA=smoothstep(17.,9.,d)*smoothstep(.6,2.2,d);}`, fragmentShader: `${SHARED}varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;vec3 c=vec3(.8)*(uUp*2.6+uKeyCol*.35+uGlowCol*.5+uLampCol*.05);gl_FragColor=vec4(tone(c),vA*.85*smoothstep(1.,.35,d));}` }));
  m.frustumCulled = false; m.renderOrder = 78; m.visible = false; scene.add(m); return { m, px: v => { uPx.value = v; }, set(on, rich) { m.visible = on; g.setDrawRange(0, rich ? n : n >> 1); } };
}
