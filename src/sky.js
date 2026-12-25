// 하늘과 바다. 새벽 별밤(0)에서 해가 다 뜬 아침(1)까지 빛을 한 값으로 다룬다
import * as T from 'three';
import { U, SHARED } from './shade.js';
import { EAST, S, mix } from './land.js';

// [때, 위 하늘, 중간, 지평선, 해 쪽 지평선, 열쇠빛, 위에서 드는 빛, 밑에서 드는 빛, 해 쪽 빛, 노출, 별, 등불]
const KEYS = [
  [0, [.0035, .009, .032], [.010, .026, .078], [.030, .055, .115], [.13, .075, .085], [.070, .112, .215], [.019, .034, .076], [.012, .015, .026], [.03, .02, .03], 1.32, 1, 1],
  [.3, [.012, .030, .092], [.045, .080, .185], [.19, .16, .225], [.80, .30, .16], [.105, .140, .25], [.046, .068, .138], [.030, .030, .044], [.26, .105, .075], 1.2, .6, .92],
  [.52, [.040, .092, .235], [.145, .195, .345], [.52, .34, .335], [1.75, .60, .22], [.42, .22, .14], [.115, .150, .255], [.075, .064, .074], [.52, .20, .10], 1.08, .16, .68],
  [.7, [.085, .180, .40], [.27, .345, .52], [.86, .56, .43], [2.3, .92, .32], [2.5, 1.02, .40], [.25, .29, .41], [.155, .115, .105], [.50, .215, .105], .90, 0, .42],
  [1, [.125, .285, .60], [.36, .52, .74], [.88, .74, .62], [1.7, 1.12, .62], [3.3, 2.05, 1.12], [.36, .43, .55], [.22, .185, .16], [.36, .21, .12], .78, 0, .16]
];
const pick = t => { let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); return a.map((v, j) => Array.isArray(v) ? v.map((x, n) => mix(x, b[j][n], k)) : mix(v, b[j], k)); };

export const sunDir = new T.Vector3(), moonDir = new T.Vector3(-.55, .62, .35).normalize();
const V = () => ({ value: new T.Vector3() });
export const SKY = { uTop: V(), uMid: V(), uLow: V(), uHot: V(), uSun: { value: sunDir }, uMoon: { value: moonDir }, uStar: { value: 1 }, uDay: { value: 0 }, uLight: V() };

const SKYFN = /* glsl */`
uniform vec3 uTop,uMid,uLow,uHot,uSun,uMoon,uLight;uniform float uStar,uDay;
vec3 heaven(vec3 d){float h=max(d.y,0.);vec2 s=normalize(uSun.xz);float a=max(dot(normalize(d.xz+1e-5),s)*.5+.5,0.);vec3 low=mix(uLow,uHot,pow(a,5.)*exp(-h*5.5));vec3 c=mix(low,uMid,smoothstep(0.,.30,h));c=mix(c,uTop,smoothstep(.16,.85,h));float g=max(dot(d,uSun),0.);c+=uHot*(pow(g,10.)*.16+pow(g,90.)*.38)*smoothstep(-.12,.03,uSun.y);return c;}
`;
const DOME = /* glsl */`
${SHARED}${SKYFN}
varying vec3 vD;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
#ifdef RICH
float cl(vec2 p){return texture2D(uNoise,p).r*.62+texture2D(uNoise,p*2.7+.17).r*.38;}
#else
float cl(vec2 p){return texture2D(uNoise,p).r;}
#endif
void main(){
  vec3 d=normalize(vD),c=heaven(d);
  if(uStar>.01&&d.y>-.02){ /* 별: 정육면체 칸마다 하나 */
    vec3 a=abs(d);vec3 q=a.x>a.y&&a.x>a.z?vec3(d.yz/a.x,1.+step(0.,d.x)):a.y>a.z?vec3(d.xz/a.y,3.+step(0.,d.y)):vec3(d.xy/a.z,5.+step(0.,d.z));
    float band=exp(-pow(dot(d,normalize(vec3(.5,.42,.75))),2.)*14.);
    for(int i=0;i<2;i++){float n=i==0?46.:104.;vec2 g=q.xy*n,f=fract(g)-.5,id=floor(g)+q.z*37.+float(i)*91.;float r=h21(id),b=h21(id+7.1);vec2 o=(vec2(h21(id+1.7),h21(id+3.3))-.5)*.7;float keep=step(i==0?.80:.80-band*.32,r),m=length(f-o);float tw=.72+.28*sin(uTime*(1.2+b*3.)+r*60.);float px=n*.0011;c+=mix(vec3(.62,.76,1.),vec3(1.,.83,.62),b*b)*keep*smoothstep(px*2.+.055*b,0.,m)*(i==0?.95:.42)*(.25+b)*tw*uStar*smoothstep(.0,.22,d.y);}
    c+=vec3(.030,.036,.060)*band*texture2D(uNoise,d.xz*.4+d.y*.2).r*uStar;
  }
  { /* 그믐달 */ vec3 m=uMoon;float r=.026;vec3 w=d-m*dot(d,m);float l=length(w);if(dot(d,m)>0.&&l<r*8.){vec3 x=normalize(cross(vec3(0.,1.,0.),m)),y=cross(m,x);vec2 p=vec2(dot(w,x),dot(w,y))/r;float disk=smoothstep(1.,.96,length(p)),cut=smoothstep(.98,1.06,length(p-vec2(-.42,.16)));c+=vec3(1.5,1.38,1.1)*disk*cut*(1.-uDay*.8);c+=vec3(.12,.15,.22)*exp(-l/r*.7)*(1.-uDay);}}
  if(d.y>.005){ /* 구름: 수평선에 눌린 띠 */
    vec2 p=d.xz/(d.y+.16);p+=vec2(uTime*.0016,0.);float n=cl(p*vec2(.055,.055)),n2=cl(p*.055+normalize(uSun.xz)*.018);float cov=smoothstep(.48,.76,n+.06*exp(-d.y*6.));float lit=clamp((n-n2)*3.2+.42,0.,1.);
    vec2 s=normalize(uSun.xz);float a=max(dot(normalize(d.xz),s)*.5+.5,0.);vec3 under=mix(uLow*.55+uMid*.3,uHot*1.15,pow(a,3.)*(1.-smoothstep(.0,.6,d.y)*.6)),cc=mix(mix(uTop,uMid,.6)*.75,under,lit);
    float fade=smoothstep(.005,.07,d.y)*(1.-smoothstep(.55,1.,d.y)*.6);c=mix(c,cc,cov*fade*mix(.42,.82,uDay));
  }
  float g=dot(d,uSun);if(g>.99){float r=acos(min(g,1.));float disk=smoothstep(.0305,.0288,r);c=mix(c,uLight*(3.2+1.2*smoothstep(.03,.0,r)),disk);c+=uHot*exp(-r*30.)*.75*smoothstep(-.06,.02,uSun.y);}
  c=mix(c,mix(uFogCool,uFogWarm,pow(max(dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5,0.),3.)),smoothstep(.035,-.03,d.y)*.75);
  c+=(h21(gl_FragCoord.xy+fract(uTime))-.5)*.0025;gl_FragColor=vec4(tone(c),1.);
}`;
const SEA = /* glsl */`
${SHARED}${SKYFN}
varying vec3 vP;
void main(){
  vec3 v=vP-cameraPosition;float dist=length(v);v/=dist;vec2 p=vP.xz;float t=uTime;
  vec2 q=(p-vec2(-100.,-110.))/200.;float in1=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.),bed=mix(-9.,texture2D(uGround,clamp(q,0.,1.)).r,in1),dep=max(vP.y-bed,0.);
  vec4 a=texture2D(uNoise,p*.021+vec2(t*.006,t*.011)),b=texture2D(uNoise,p*.067+vec2(-t*.013,t*.008)),c=texture2D(uNoise,p*.23+vec2(t*.02,-t*.027));
  vec4 a2=texture2D(uNoise,p*.021+vec2(t*.006,t*.011)+.004),b2=texture2D(uNoise,p*.067+vec2(-t*.013,t*.008)+.006),c2=texture2D(uNoise,p*.23+vec2(t*.02,-t*.027)+.011);
  float near=exp(-dist*.011);vec2 s=vec2(a.r-a2.r+(b.r-b2.r)*.9,a.r-a2.r-(b.r-b2.r)*.9)*1.35+vec2(c.r-c2.r,c2.r-c.r)*.75*near;s*=mix(.55,1.,near);
  vec3 n=normalize(vec3(s.x,1.,s.y));vec3 r=reflect(v,n);r.y=abs(r.y)+.015;r=normalize(r);
  float f=.02+.98*pow(1.-max(dot(-v,n),0.),5.);f=min(f,.86);
  vec3 deep=mix(vec3(.006,.022,.040),vec3(.012,.085,.115),uDay),shoal=mix(vec3(.022,.060,.072),vec3(.075,.24,.235),uDay);vec3 body=mix(shoal,deep,smoothstep(.1,3.4,dep))*(.55+1.2*(uUp.g+uKeyCol.g*.22));
  vec3 col=mix(body,heaven(r)*.94,f);
  /* 물 위의 햇길과 달길 */
  vec3 l=uSun;float up=smoothstep(-.035,.03,l.y);vec2 sd=normalize(l.xz),vd=normalize(v.xz);float side=dot(vec2(-sd.y,sd.x),vd),ahead=step(0.,dot(sd,vd));float gl=pow(max(dot(r,normalize(l+vec3(0.,.02,0.))),0.),420.)*2.6+pow(max(dot(r,l),0.),60.)*.20;float lane=exp(-side*side*mix(260.,70.,near))*ahead*smoothstep(.40,.72,b.r*.5+c.r*.5+a.r*.18);col+=uLight*(gl*1.3+lane*.95)*up;
  col+=vec3(.5,.58,.75)*pow(max(dot(r,uMoon),0.),160.)*.35*(1.-uDay);
  /* 물가의 거품: 밀려왔다 빠진다 */
  float w=dep*1.25-t*.42+b.r*2.2,ring=pow(max(sin(w*3.1416)*.5+.5,0.),9.)*exp(-dep*1.7);float edge=exp(-dep*9.)*(.55+.45*sin(t*.9+p.x*.2+b.r*6.));float foam=clamp((ring*1.1+edge*.9)*smoothstep(.32,.62,c.r*.6+b.r*.5),0.,1.);foam=max(foam,smoothstep(.765,.83,b.r*.62+a.r*.40)*.35*near);
  col=mix(col,vec3(.72,.77,.83)*(uUp*1.5+uKeyCol*.32+uGlowCol*.55),foam*.85);
  gl_FragColor=vec4(tone(fogged(col,vP)),clamp(smoothstep(0.,.22,dep)*.72+smoothstep(.2,1.6,dep)*.28+foam,0.,1.));
}`;
export function makeSky(scene) {
  const dome = new T.Mesh(new T.SphereGeometry(900, 32, 20), new T.ShaderMaterial({ uniforms: { ...U, ...SKY }, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: DOME, side: T.BackSide, depthWrite: false, depthFunc: T.LessEqualDepth }));
  dome.frustumCulled = false; dome.renderOrder = 50; scene.add(dome); // 다른 것을 다 그린 뒤 남은 자리만 칠한다
  const g = new T.PlaneGeometry(1700, 1200, 1, 1).rotateX(-Math.PI / 2); g.translate(0, 0, -640);
  const sea = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...U, ...SKY }, vertexShader: 'varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: SEA, transparent: true, depthWrite: false })); sea.frustumCulled = false; sea.renderOrder = 60; scene.add(sea);
  const rich = on => { const m = dome.material; if (!!m.defines.RICH === on) return; if (on) m.defines.RICH = 1; else delete m.defines.RICH; m.needsUpdate = true; };
  return { dome, sea, rich };
}
const set = (u, a, k = 1) => u.value.set(a[0] * k, a[1] * k, a[2] * k);
let glow = 1;
/** 때를 정한다. 0 별밤, .55 해 뜨기 직전, .7 해가 올라온 때, 1 아침 */
export function setTime(t) {
  const [, top, mid, low, hot, key, up, down, gl, expo, star, lamp] = pick(t), e = t < .55 ? mix(-.30, -.045, S(0, .55, t)) : mix(-.045, .26, (t - .55) / .45); sunDir.set(Math.sin(EAST) * Math.cos(e), Math.sin(e), Math.cos(EAST) * Math.cos(e)).normalize();
  set(SKY.uTop, top); set(SKY.uMid, mid); set(SKY.uLow, low); set(SKY.uHot, hot); SKY.uStar.value = star; SKY.uDay.value = S(.3, .85, t); set(SKY.uLight, [2.6, mix(.75, 1.75, S(.6, 1, t)), mix(.16, .85, S(.6, 1, t))]);
  // 해가 떠오르기 전에는 달빛, 뒤에는 햇빛이 그림자를 만든다
  const sun = S(.52, .60, t), dim = Math.abs(sun - .5) * 2; if (sun > .5) U.uKey.value.set(sunDir.x, Math.max(sunDir.y, .10) + .05, sunDir.z).normalize(); else U.uKey.value.copy(moonDir); set(U.uKeyCol, key, .15 + .85 * dim);
  set(U.uUp, up); set(U.uDown, down); set(U.uGlowCol, gl); U.uGlow.value.set(sunDir.x, .18, sunDir.z).normalize(); set(U.uFogCool, low.map((v, i) => mix(v, mid[i], .45))); set(U.uFogWarm, low.map((v, i) => mix(v, hot[i], .5))); U.uExpo.value = expo; glow = lamp; U.uLampCol.value.set(1.9 * lamp, .86 * lamp, .32 * lamp); U.uFog.value = mix(.0046, .0034, t);
}
