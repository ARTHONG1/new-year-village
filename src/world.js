// 그리는 판: 화면 크기, 그림자, 화질 단계, 그래픽 끊김
import * as T from 'three';
import { U, live, initShade, bakeLamps } from './shade.js';
import { makeSky, setTime } from './sky.js';
import { makeVillage } from './village.js';

/** 단계가 높을수록 가볍다 */
export const LEVELS = [
  { name: '최고', px: 2, cap: 4.2e6, shadow: 2048, soft: 1, every: 1, rich: 1, far: 1 },
  { name: '높음', px: 1.5, cap: 2.6e6, shadow: 2048, soft: 1, every: 2, rich: 1, far: 1 },
  { name: '보통', px: 1.15, cap: 1.5e6, shadow: 1024, soft: 0, every: 3, rich: 0, far: 1 },
  { name: '가벼움', px: .9, cap: .85e6, shadow: 1024, soft: 0, every: 0, rich: 0, far: .7 },
  { name: '아주 가벼움', px: .66, cap: .46e6, shadow: 0, soft: 0, every: 0, rich: 0, far: .5 }
];
export function makeWorld(host, level = 1) {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { antialias: devicePixelRatio < 2, alpha: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2 없음');
  const renderer = new T.WebGLRenderer({ canvas, context: gl }); renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.autoClear = true; renderer.setClearColor(0x0a1020); renderer.info.autoReset = false; host.replaceChildren(canvas);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(52, 1, .12, 1000); scene.matrixWorldAutoUpdate = true;
  initShade(); const sky = makeSky(scene), village = makeVillage(scene); bakeLamps(village.lamps); setTime(0);
  const shade = new T.Scene(), sun = new T.OrthographicCamera(-34, 34, 34, -34, 1, 190); let map = null, frame = 0, made = '', L = null, w = 1, h = 1;
  const twin = m => { const c = m.isInstancedMesh ? new T.InstancedMesh(m.geometry, m.userData.shadow, 0) : new T.Mesh(m.geometry, m.userData.shadow); if (m.isInstancedMesh) { c.instanceMatrix = m.instanceMatrix; c.count = m.count; c.boundingSphere = m.boundingSphere; c.frustumCulled = m.frustumCulled; } c.matrixAutoUpdate = false; c.matrix = m.matrix; c.matrixWorld = m.matrixWorld; c.matrixWorldAutoUpdate = false; c.userData.of = m; shade.add(c); return c; };
  scene.traverse(m => { if (m.userData.shadow) twin(m); });
  function sized() { const k = Math.min(L.px, devicePixelRatio || 1, Math.sqrt(L.cap / (w * h))); renderer.setPixelRatio(k); renderer.setSize(w, h, false); }
  const api = {
    renderer, scene, camera, village, sky, canvas, focus: new T.Vector3(), lost: null, get level() { return level; }, get L() { return L; }, twin,
    untwin(m) { for (const c of [...shade.children]) if (c.userData.of === m) shade.remove(c); },
    resize(a, b) { w = Math.max(1, a); h = Math.max(1, b); camera.aspect = w / h; camera.fov = w < h ? 62 : 50; camera.updateProjectionMatrix(); sized(); },
    quality(n) {
      level = Math.min(LEVELS.length - 1, Math.max(0, n)); const old = L; L = LEVELS[level]; if (old?.shadow !== L.shadow) { map?.dispose(); map = null; if (L.shadow) { map = new T.WebGLRenderTarget(L.shadow, L.shadow, { depthTexture: new T.DepthTexture(L.shadow, L.shadow, T.UnsignedIntType) }); map.depthTexture.compareFunction = T.LessEqualCompare; map.depthTexture.magFilter = map.depthTexture.minFilter = T.LinearFilter; } U.uShadow.value = map?.depthTexture ?? null; U.uShadowOn.value = map ? 1 : 0; }
      for (const m of live) if (!!m.defines.SOFT !== !!L.soft) { if (L.soft) m.defines.SOFT = 1; else delete m.defines.SOFT; m.needsUpdate = true; } sky.rich(!!L.rich); made = ''; if (w > 1) sized();
    },
    render() {
      frame++; if (map) { // 그림자 범위는 보는 곳을 따라 칸 단위로 움직인다
        const f = api.focus, k = U.uKey.value, key = `${Math.round(f.x / 5)},${Math.round(f.z / 5)},${k.x.toFixed(2)},${k.y.toFixed(2)},${k.z.toFixed(2)}`;
        if (made !== key || L.every && frame % L.every === 0) {
          made = key; const t = 68 / L.shadow; sun.up.set(0, 1, 0); sun.position.copy(f).addScaledVector(k, 95); sun.lookAt(f); sun.updateMatrixWorld(); const inv = sun.matrixWorldInverse.copy(sun.matrixWorld).invert(), c = f.clone().applyMatrix4(inv); void c; const o = new T.Vector3(0, 0, 0).applyMatrix4(inv), dx = o.x - Math.round(o.x / t) * t, dy = o.y - Math.round(o.y / t) * t; sun.position.add(new T.Vector3(dx, dy, 0).applyQuaternion(sun.quaternion)); sun.updateMatrixWorld();
          for (const m of shade.children) { m.visible = m.userData.of.visible; if (m.isInstancedMesh) m.count = m.userData.of.count; } renderer.setRenderTarget(map); renderer.clear(); renderer.render(shade, sun); renderer.setRenderTarget(null); U.uShadowMat.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
        }
      }
      renderer.render(scene, camera); api.calls = renderer.info.render.calls; api.tris = renderer.info.render.triangles; renderer.info.reset();
    },
    end() { map?.dispose(); renderer.dispose(); live.length = 0; canvas.remove(); }
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); api.lost?.(); }); api.quality(level); return api;
}
