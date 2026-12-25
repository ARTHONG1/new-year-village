// 새해 카드: 해가 뜨면 눈앞에서 펼쳐지는 족자
import * as T from 'three';
import { mix, S } from './land.js';
import { drawCard } from './art.js';

const PI = Math.PI;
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
      card = c; const W = 1024, H = Math.round(W / (ratio || .8)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; tex.dispose(); } drawCard(g, W, H, c);
      tex.needsUpdate = true;
    },
    /** t는 펼치기 시작한 뒤의 초. 글은 다 쓰인 채로 한 번에 드러난다 */
    play(t, calm) { box.visible = t >= 0; if (t < 0) return; u.uFade.value = calm ? S(0, .5, t) : S(0, .35, t); api.set(calm ? 1 : mix(.012, 1, S(.55, 2.6, t))); u.uShine.value = calm ? -1 : mix(-.3, 1.9, S(2.3, 4.3, t)); box.rotation.x = calm ? 0 : (1 - S(0, .9, t)) * -.35; },
    hide() { box.visible = false; }, end() { tex.dispose(); }
  };
  return api;
}
