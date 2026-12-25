// 모든 물건이 함께 쓰는 빛. 등불 빛은 위에서 본 지도 한 장에 미리 구워 두어 등이 몇 개든 값이 같다
import * as T from 'three';
import { ORG, SPAN, CELLS, grid, HOUSES, PINES, outside, rng } from './land.js';

/** 되풀이해도 이어지는 잡음. r 구름결, g 돌 사이 틈, b 돌마다 다른 값, a 잔알갱이 */
function noiseTexture() {
  const n = 256, d = new Uint8Array(n * n * 4), r = rng(2027), lat = {}; const val = (x, y, p, s) => { const L = lat[p + '_' + s] ??= Array.from({ length: p * p }, r), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), g = (q, k) => L[(k % p + p) % p * p + (q % p + p) % p]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - w) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * w; };
  const c = 9, pts = Array.from({ length: c * c }, () => [r(), r(), r()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let f = 0, a = .5; for (let p = 4, s = 0; p <= 128; p *= 2, s++) { f += a * val(x / n * p, y / n * p, p, s); a *= .5; }
    const u = x / n * c, w = y / n * c, ci = Math.floor(u), cj = Math.floor(w); let d1 = 9, d2 = 9, id = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = pts[((cj + j) % c + c) % c * c + ((ci + i) % c + c) % c], e = Math.hypot(ci + i + q[0] * .8 + .1 - u, cj + j + q[1] * .8 + .1 - w); if (e < d1) { d2 = d1; d1 = e; id = q[2]; } else if (e < d2) d2 = e; }
    d.set([Math.min(255, Math.max(0, (f - .5) * 1.7 + .5) * 255), Math.min(1, (d2 - d1) * 2.2) * 255, id * 255, r() * 255], (y * n + x) * 4);
  }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function groundTexture() { const n = CELLS + 1, d = new Uint16Array(n * n); for (let i = 0; i < d.length; i++) d[i] = T.DataUtils.toHalfFloat(grid[i]); const t = new T.DataTexture(d, n, n, T.RedFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; }

const LN = 320, lampData = new Uint8Array(LN * LN * 4), lampTex = new T.DataTexture(lampData, LN, LN, T.RGBAFormat); lampTex.magFilter = lampTex.minFilter = T.LinearFilter;
let shade0 = null;
/** 등불 지도를 굽는다. rg 빛이 오는 쪽, b 세기, a 벽 밑의 그늘. 집이 막은 뒤쪽은 어둡다 */
export function bakeLamps(lamps) {
  const cell = SPAN / LN, X = new Float32Array(LN * LN), Z = new Float32Array(LN * LN), I = new Float32Array(LN * LN); const at = i => (i + .5) * cell;
  for (const l of lamps) {
    const r = l.r ?? 9, cx = l.x - ORG[0], cz = l.z - ORG[1], i0 = Math.max(0, (cx - r) / cell | 0), i1 = Math.min(LN - 1, (cx + r) / cell | 0), j0 = Math.max(0, (cz - r) / cell | 0), j1 = Math.min(LN - 1, (cz + r) / cell | 0), walls = HOUSES.filter(o => Math.hypot(o.x - l.x, o.z - l.z) < r + 6 && outside(o, l.x, l.z) > .05);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = cx - at(i), dz = cz - at(j), d = Math.hypot(dx, dz); if (d > r) continue; let k = (l.i ?? 1) * (1 - d / r) ** 2 / (1 + d * d * .09);
      for (const o of walls) for (let s = .1; s < .95; s += .12) if (outside(o, l.x - dx * s, l.z - dz * s) < -.3) { k *= .06; break; }
      const q = j * LN + i; I[q] += k; X[q] += dx / (d + .6) * k; Z[q] += dz / (d + .6) * k;
    }
  }
  if (!shade0) { shade0 = new Uint8Array(LN * LN).fill(255); const dim = (x, z, r, f) => { for (let j = Math.max(0, (z - r - ORG[1]) / cell | 0); j <= Math.min(LN - 1, (z + r - ORG[1]) / cell | 0); j++) for (let i = Math.max(0, (x - r - ORG[0]) / cell | 0); i <= Math.min(LN - 1, (x + r - ORG[0]) / cell | 0); i++) { const q = j * LN + i; shade0[q] = Math.min(shade0[q], f(ORG[0] + at(i), ORG[1] + at(j)) * 255); } }; for (const o of HOUSES) dim(o.x, o.z, 8, (x, z) => .42 + .58 * Math.min(1, Math.max(0, (outside(o, x, z) - .2) / 1.7))); for (const p of PINES) dim(p.x, p.z, 2.4, (x, z) => .55 + .45 * Math.min(1, Math.hypot(x - p.x, z - p.z) / 2.4)); }
  for (let q = 0; q < I.length; q++) { const k = I[q] || 1; lampData[q * 4] = (X[q] / k * .5 + .5) * 255; lampData[q * 4 + 1] = (Z[q] / k * .5 + .5) * 255; lampData[q * 4 + 2] = Math.min(255, Math.sqrt(I[q] / 3) * 255); lampData[q * 4 + 3] = shade0[q]; } lampTex.needsUpdate = true;
}

const vec = () => ({ value: new T.Vector3() }), num = v => ({ value: v });
export const U = { uTime: num(0), uKey: vec(), uKeyCol: vec(), uUp: vec(), uDown: vec(), uGlow: vec(), uGlowCol: vec(), uFogCool: vec(), uFogWarm: vec(), uFog: num(.0042), uExpo: num(1), uLampTex: num(lampTex), uGround: num(null), uNoise: num(null), uLampCol: { value: new T.Vector3(1.9, .86, .32) }, uWave: { value: new T.Vector4(0, 0, -20, 0) }, uLit: num(0), uShadow: num(null), uShadowMat: { value: new T.Matrix4() }, uShadowOn: num(0), uWind: num(1) };
export function initShade() { U.uNoise.value ??= noiseTexture(); U.uGround.value ??= groundTexture(); }

const SHARED = /* glsl */`
uniform float uTime,uFog,uExpo,uShadowOn,uWind,uLit;uniform vec3 uKey,uKeyCol,uUp,uDown,uGlow,uGlowCol,uFogCool,uFogWarm,uLampCol;uniform vec4 uWave;
uniform sampler2D uLampTex,uGround,uNoise;uniform mat4 uShadowMat;
/* 종소리가 지나간 곳은 불빛이 밝아진다 */
float wave(vec2 p){float d=uWave.z-distance(p,uWave.xy);return .62+.5*max(uLit,uWave.w*smoothstep(0.,7.,d))+uWave.w*exp(-d*d*.02)*1.3;}
vec3 fogged(vec3 c,vec3 p){vec3 v=p-cameraPosition;float d=length(v),f=1.-exp(-pow(d*uFog,1.35));f*=exp(-max(p.y,0.)*.006);vec2 h=v.xz/max(length(v.xz),1e-3);float w=pow(max(dot(h,normalize(uGlow.xz))*.5+.5,0.),3.);return mix(c,mix(uFogCool,uFogWarm,w),clamp(f,0.,1.));}
vec3 tone(vec3 c){c*=uExpo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);float l=dot(c,vec3(.3,.6,.1));c=clamp(mix(vec3(l),c,1.12),0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
`;
export { SHARED };
/* 사람의 팔다리. 관절마다 돌린 뒤 허리를 숙인다 */
const POSE = /* glsl */`
attribute float aBone,aOnly;attribute vec4 aPa,aPb,aPc;
vec3 rx(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c);}
vec3 rz(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c-v.y*s,v.x*s+v.y*c,v.z);}
vec3 ry(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c+v.z*s,v.y,-v.x*s+v.z*c);}
bool posed(inout vec3 p,inout vec3 n){
  float low=floor(aPc.w/16.+.01),hat=aPc.w-low*16.;if(aOnly>.5&&abs(aOnly-(aOnly>9.?low:hat))>.5)return false;
  if(aBone==1.){vec3 o=vec3(0.,.82,0.);p=ry(rx(p-o,aPb.w),aPc.z)+o;n=ry(rx(n,aPb.w),aPc.z);}
  else if(aBone==2.){vec3 o=vec3(.15,.735,0.);p=rx(rz(p-o,aPb.x),aPa.z)+o;n=rx(rz(n,aPb.x),aPa.z);}
  else if(aBone==3.){vec3 o=vec3(-.15,.735,0.);p=rx(rz(p-o,-aPb.y),aPa.w)+o;n=rx(rz(n,-aPb.y),aPa.w);}
  else if(aBone==4.||aBone==5.){vec3 o=vec3(0.,.39,0.);float a=aBone==4.?aPa.x:aPa.y;p=rx(p-o,a)+o;n=rx(n,a);}
  else if(aBone==6.){float k=clamp((.56-p.y)/.5,0.,1.);p.z+=k*k*(aPa.x-aPa.y)*.045;p.xz*=1.+aPc.y*.75*k;p.y=max(p.y,aPc.x+.03);}
  if(aBone<4.){vec3 o=vec3(0.,.42,0.);p=rx(p-o,aPb.z)+o;n=rx(n,aPb.z);}
  p.y-=aPc.x;return true;
}
`;
const VERT = /* glsl */`
${SHARED}
attribute vec4 aCol;attribute float aKind;
#ifdef TINT
attribute vec3 aT1,aT2;
#endif
#ifdef TERRAIN
attribute vec4 aMask;varying vec4 vMask;
#endif
#ifdef FOLK
${POSE}
#endif
varying vec3 vP,vN;varying vec4 vC;varying float vK;varying vec2 vUv;
void main(){
  vec4 p=vec4(position,1.);vec3 n=normal;float k=floor(aKind+.01),z=fract(aKind);
  #ifdef FOLK
  if(!posed(p.xyz,n)){gl_Position=vec4(2.,2.,2.,1.);return;}
  #endif
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
  #endif
  p=modelMatrix*p;n=mat3(modelMatrix)*n;
  #ifdef SWAY
  {float a=uTime*1.1+p.x*.35+p.z*.27;p.xz+=vec2(sin(a),cos(a*.83))*(uv.y>=0.?SWAY*uv.y:0.)*uWind;}
  #endif
  if(k==7.){float a=uTime*2.1+p.x*3.1+p.z*2.7;p.xz+=vec2(sin(a),cos(a*.7))*.13*uv.y*uWind;}
  vC=vec4(pow(aCol.rgb,vec3(2.2)),aCol.a);
  #ifdef TINT
  if(z>.1)vC.rgb*=z<.4?aT1:aT2;
  #endif
  #ifdef TERRAIN
  vMask=aMask;
  #endif
  vP=p.xyz;vN=n;vK=k;vUv=uv;gl_Position=projectionMatrix*viewMatrix*p;
}`;
const FRAG = /* glsl */`
${SHARED}
uniform highp sampler2DShadow uShadow;
varying vec3 vP,vN;varying vec4 vC;varying float vK;varying vec2 vUv;
#ifdef TERRAIN
varying vec4 vMask;
#endif
#ifdef CARD
uniform sampler2D uCard;
#endif
float shadow(vec3 p,vec3 n){
  if(uShadowOn<.5)return 1.;vec4 s=uShadowMat*vec4(p+n*.09+uKey*.12,1.);vec3 q=s.xyz*.5+.5;if(q.x<.01||q.x>.99||q.y<.01||q.y>.99||q.z>1.)return 1.;
  #ifdef SOFT
  float t=.00035,a=0.;a+=texture(uShadow,q+vec3(-t,-t*.6,0.));a+=texture(uShadow,q+vec3(t*.6,-t,0.));a+=texture(uShadow,q+vec3(t,t*.6,0.));a+=texture(uShadow,q+vec3(-t*.6,t,0.));return a*.25;
  #else
  return texture(uShadow,q);
  #endif
}
void main(){
  vec3 n=normalize(vN),alb=vC.rgb,em=vec3(0.);float ao=1.,wrap=.12,lampK=1.,back=0.,cover=0.;vec3 view=normalize(cameraPosition-vP);
  float dist=distance(cameraPosition,vP);
  #ifdef CARD
  vec4 tx=texture2D(uCard,vUv);
  #ifdef SOLIDCARD
  if(tx.a<.5)discard;
  #else
  float al=clamp((tx.a-.42)/max(fwidth(tx.a),.0001)+.5,0.,1.);if(al<.02)discard;
  #endif
  alb*=tx.rgb;wrap=.45;back=.5;if(dot(n,view)<0.&&vK<1.)n=n;
  #else
  if(!gl_FrontFacing)n=-n;
  #endif
  #ifdef TERRAIN
  {
    vec4 a=texture2D(uNoise,vP.xz*.017),b=texture2D(uNoise,vP.xz*.11),c=texture2D(uNoise,vP.xz*.63);float det=b.r*.6+c.r*.4,steep=1.-n.y;
    vec3 soil=mix(vec3(.075,.052,.032),vec3(.17,.13,.075),det);soil=mix(soil,vec3(.2,.165,.085),smoothstep(.42,.7,a.r)*.7);
    vec3 far=mix(vec3(.022,.034,.028),vec3(.05,.058,.04),c.r);soil=mix(soil,far,vMask.w);
    vec3 rock=mix(vec3(.07,.066,.064),vec3(.2,.185,.17),b.r*.7+texture2D(uNoise,vP.xy*.2).r*.5);
    float rk=smoothstep(.3,.62,vMask.z+steep*1.3+(b.r-.5)*.5)*(1.-vMask.w*.5);alb=mix(soil,rock,rk);
    float wet=smoothstep(.75,.05,vP.y+(b.r-.5)*.25);vec3 sand=mix(vec3(.30,.235,.16),vec3(.38,.31,.22),c.r)*mix(1.,.45,wet);alb=mix(alb,sand,smoothstep(.35,.65,vMask.y+(b.r-.5)*.5));
    float line=a.r*.75+b.r*.5+c.r*.12-steep*mix(1.5,.8,vMask.w)-vMask.y*.9-rk*.18;cover=smoothstep(.36,.52,line)*(1.-smoothstep(.2,.55,vMask.y));
    vec4 st=texture2D(uNoise,vP.xz*.135+.3);float pv=smoothstep(.36,.6,vMask.x+(b.r-.5)*.42);float gap=smoothstep(.05,.24,st.g);
    vec3 slab=mix(vec3(.15,.14,.13),vec3(.27,.25,.225),st.b*.7+c.r*.3)*mix(.42,1.,gap);alb=mix(alb,slab,pv);cover*=1.-pv*(.72+.28*gap);cover=max(cover,pv*(1.-gap)*.55*smoothstep(.4,.6,a.r));
    n=normalize(n+vec3(c.r-.5,0.,texture2D(uNoise,vP.zx*.63+.37).r-.5)*mix(.55,.16,cover));
  }
  #else
  float k=floor(vK+.1);vec4 w=texture2D(uNoise,(abs(vN.y)>.7?vP.xz:abs(vN.x)>abs(vN.z)?vP.zy:vP.xy)*.31);
  #ifndef CARD
  if(k==0.)alb*=.86+.28*w.r;
  else if(k==1.){vec4 g=texture2D(uNoise,vec2(vUv.x*.9+vP.y*.05,vUv.y*.07+vP.x*.03));alb*=.62+.75*g.r;}
  else if(k==2.){ /* 기와. 골과 이음매를 결로만 새긴다 */
    float f=1.-smoothstep(14.,60.,dist),x=vUv.x*6.2832/.34,row=fract(vUv.y/.36);vec3 t=normalize(cross(vec3(0.,1.,0.),n)+1e-4);vec3 t2=normalize(abs(vN.x)>abs(vN.z)*1.4?vec3(0.,0.,1.):vec3(1.,0.,0.));
    n=normalize(n+t2*sin(x)*.75*f);float valley=.5+.5*cos(x);alb*=mix(.8,.42+.75*valley,f)*(.75+.5*w.r)*mix(1.,.72+.28*smoothstep(0.,.16,row),f);
    float s=texture2D(uNoise,vUv*.05+vP.zx*.013).r;cover=smoothstep(.47,.58,s+.13*(1.-valley)*f+(w.r-.5)*.12)*vC.a;if(cover>.5)n=normalize(mix(n,normalize(vN),.7));
  }
  else if(k==3.){vec4 s=texture2D(uNoise,vUv*.24+vP.xz*.003);float gap=smoothstep(.04,.26,s.g);alb*=mix(vec3(.42),vec3(.72+.6*s.b),gap)*(.8+.4*w.r);n=normalize(n+vec3(w.r-.5,0.,w.b-.5)*.35);ao*=mix(.6,1.,gap);}
  else if(k==4.){ /* 창호지. 살 사이로 방 불빛이 비친다 */
    vec2 g=abs(fract(vUv/vec2(.17,.17))-.5);float bar=smoothstep(.40,.44,max(g.x,g.y*.98)),l=wave(vP.xz);alb=mix(vec3(.55,.46,.33),vec3(.055,.03,.018),bar);float flick=.92+.08*sin(uTime*2.3+vP.x*3.+vP.z*5.);em=mix(vec3(1.5,.72,.26),vec3(.06,.02,.005),bar)*(.35+.75*(l-.4))*flick*(.75+.5*w.r)*uLampCol.x/1.9;}
  else if(k==5.){float l=wave(vP.xz),f=.93+.07*sin(uTime*3.1+vP.x*7.+vP.z*4.);float rim=pow(max(dot(n,view),0.),.7);em=alb*(1.1+1.9*rim)*(.45+.65*l)*f*uLampCol.x/1.9;alb*=.5;}
  else if(k==6.){ /* 단청 */
    float x=fract(vUv.x/.42),b=step(.12,x)*step(x,.88);vec3 g=vec3(.025,.17,.135),r=vec3(.33,.045,.025),y=vec3(.52,.33,.06);float d=length(vec2((x-.5)*.42,vUv.y));alb=mix(r,g,b);alb=mix(alb,y,smoothstep(.075,.068,d));alb=mix(alb,r,smoothstep(.05,.043,d));alb=mix(alb,vec3(.6),smoothstep(.02,.014,d));alb*=.7+.5*w.r;}
  else if(k==7.){back=.5;alb*=.9+.2*w.r;}
  else if(k==8.){vec4 r=texture2D(uNoise,vP.zy*.17+vP.x*.05);alb*=.5+.95*(w.r*.5+r.r*.5);n=normalize(n+vec3(w.r-.5,w.b*.2,r.r-.5)*.9);}
  else if(k==9.){float x=fract(vUv.x/.36);float r=smoothstep(.18,.26,abs(x-.5));alb=mix(alb,vec3(.40,.34,.25),r)*(.8+.3*w.r);ao=.75;}
  else if(k==10.){alb*=.8+.4*texture2D(uNoise,vUv*vec2(3.,2.)).r;wrap=.4;back=.25;}
  else if(k==11.){wrap=.38;back=.12;}
  if(k!=2.)cover=max(cover,vC.a*smoothstep(.52,.74,n.y+(w.r-.5)*.5));
  #else
  cover=vC.a*smoothstep(.45,.85,w.r+tx.r*.35);
  #endif
  #endif
  vec3 snow=vec3(.74,.79,.88);alb=mix(alb,snow,cover);if(cover>.5){wrap=max(wrap,.25);}
  vec2 guv=(vP.xz-vec2(${ORG[0].toFixed(1)},${ORG[1].toFixed(1)}))/${SPAN.toFixed(1)};vec4 L=texture2D(uLampTex,guv);float high=vP.y-texture2D(uGround,guv).r;vec2 e=step(vec2(0.),guv)*step(guv,vec2(1.));float in1=e.x*e.y;
  #ifdef TERRAIN
  ao*=mix(1.,L.a,in1);
  #else
  ao*=mix(1.,mix(L.a*.75+.12,1.,smoothstep(0.,1.6,high)),in1*.8);
  #endif
  float raw=dot(n,uKey),nl=max((raw+wrap)/(1.+wrap),0.),sh=nl>0.?shadow(vP,normalize(vN)):0.;
  vec3 c=uKeyCol*(nl*sh+back*max(-raw,0.)*sh);
  c+=mix(uDown,uUp,n.y*.5+.5)*ao;float g=dot(n,uGlow)*.5+.5;c+=uGlowCol*g*g*ao;
  float lt=L.b*L.b*3.*wave(vP.xz)*in1*exp(-max(high-2.4,0.)*.6);vec3 ld=normalize(vec3(L.r*2.-1.,.45,L.g*2.-1.));c+=uLampCol*lt*.62*(.3+.7*max(dot(n,ld)*.65+.35,0.))*mix(1.,ao,.6);
  vec3 col=alb*c+em;
  float sp=pow(max(dot(reflect(-uKey,n),view),0.),24.)*sh*step(0.,raw);col+=uKeyCol*sp*mix(.035,.09,cover);
  if(cover>.4&&dist<16.){float gl=texture2D(uNoise,vP.xz*2.7+view.xz*.35).a;col+=(uKeyCol*sh*.5+uLampCol*lt*.35+uUp)*smoothstep(.985,1.,gl)*(1.-dist/16.)*1.3;}
  gl_FragColor=vec4(tone(fogged(col,vP)),1.);
  #if defined(CARD)&&!defined(SOLIDCARD)
  gl_FragColor.a=al;
  #endif
}`;
export const live = []; // 화질을 바꿀 때 함께 고칠 재질
export function material(defines = {}, more = {}) { const { uniforms, ...rest } = more, m = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, ...uniforms }, defines, ...rest }); live.push(m); return m; }
/** 그림자만 그리는 재질 */
export const depth = (card, sway) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...(card ? { uCard: { value: card } } : {}) }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*viewMatrix*modelMatrix*p;}', fragmentShader: card ? 'uniform sampler2D uCard;varying vec2 vUv;void main(){if(texture2D(uCard,vUv).a<.4)discard;gl_FragColor=vec4(1.);}' : 'void main(){gl_FragColor=vec4(1.);}' });

export const depthFolk = () => new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: `${POSE}void main(){vec4 p=vec4(position,1.);vec3 n=normal;if(!posed(p.xyz,n)){gl_Position=vec4(2.,2.,2.,1.);return;}gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*p;}`, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
