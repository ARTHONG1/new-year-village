// 대문에 매다는 공방 장식과 내 한복에만 달리는 주머니. 마을과 주머니 앱은 따로 배포한다.
import * as T from 'three';
import { Bag } from './kit.js';
import { HOUSES, yardLevel, S, rng, THREADS, floor } from './land.js';

const TAU = 2 * Math.PI, gold = 0xffcb62;
// 주머니 앱의 plan, art, ram에서 같은 순서의 팔레트와 자수 원본만 가져왔다.
const silk=['#b40f29','#dc3928','#183971','#00625c','#e38095','#57aaa0','#732054','#ebcf98'];
const thread=['#ffcf69','#fff7d7','#fa9286','#9ce7d0','#ee4c32','#58b5f5','#872047','#302355'];
// Original linework, in a 112-unit stamp. Paired curled horns, fleece and muzzle.
const ram='M-18 -21C-31 -46 -57 -21 -45 -2C-39 8 -23 3 -27 -10C-29 -17 -39 -15 -36 -8M18 -21C31 -46 57 -21 45 -2C39 8 23 3 27 -10C29 -17 39 -15 36 -8M-19 -7Q-20 11 -13 21Q0 40 13 21Q20 11 19 -7M-18 0Q-39 1 -38 15Q-25 17 -17 10M18 0Q39 1 38 15Q25 17 17 10M-16 -7C-28 -8 -26 -23 -17 -23C-17 -32 -5 -36 0 -30C6 -36 17 -32 17 -23C26 -23 28 -8 16 -7Q8 0 0 -6Q-8 0 -16 -7ZM-13 4L-9 6M13 4L9 6M-4 17L0 20L4 17M0 20V24';
function tile(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function circle(g,x,y,r,c){g.beginPath();g.arc(x,y,r,0,TAU);if(c){g.fillStyle=c;g.fill()}else g.stroke()}
const shapes=[
'M-31 -35L-22 -26M-41 -18H-17Q-21 -6 -43 13M-30 -2V37M-29 -4L-17 9M-9 -34H39M-4 -23H33V-9H-4ZM-8 2H38V34H-8ZM15 3V34M-6 18H37',
'M-13 -13H13V13H-13ZM0 -42A42 42 0 1 0 .01 -42M0 -34A34 34 0 1 0 .01 -34',
'M-40 6Q-17 12 0 -11Q27 -38 41 -22L26 -21Q9 -28 13 -3Q8 29 -40 6ZM-4 -3Q-16 -39 -43 -36Q-18 -21 -23 6M-4 -1Q10 -40 22 -40M-13 16L-26 38M-4 15L-17 40',
'M-31 8Q-28 -32 3 -24Q22 -22 27 6Q-9 23 -31 8ZM-2 -23V13M-28 -3H24M25 0Q42 -19 43 -4Q43 6 27 8M-18 12L-27 24M15 11L24 25',null,null,
'M0 20Q-24 0 0 -36Q24 0 0 20ZM0 20Q-28 18 -32 -19Q-14 -15 -10 0M0 20Q28 18 32 -19Q14 -15 10 0M-40 3Q-30 39 0 26Q30 39 40 3',
'M0 21V-17L-9 -30M0 -17L9 -30M0 0C-58 -79 -56 10 -14 5C-46 36 -12 50 0 9C12 50 46 36 14 5C56 10 58 -79 0 0Z',
'M-40 37L-16 5Q-4 -37 23 -27L40 -20L23 -17Q27 11 -9 11ZM-19 20L-3 18M-13 -4Q17 -24 0 3',
'M0 -43L-26 -10H-14L-35 10H-18L-40 28H40L18 10H35L14 -10H26ZM0 28V42',null,
'M13 -38A40 40 0 1 0 38 15A32 32 0 0 1 13 -38Z',
'M-43 14H12Q39 14 39 -3C39 -20 16 -21 16 -6C16 4 29 4 28 -5M17 -15C4 -43 -24 -18 -10 -9Q1 -4 1 -15M-39 4H4M-40 -5Q-32 -23 -21 -12',
'M-44 23L-12 -29L20 23ZM7 0L21 -19L44 23H20M-25 -7L-12 -1L-1 -8',
'M-45 4Q-31 -8 -20 4T5 4T30 4L43 0M-41 17Q-29 5 -17 17T7 17T32 17M-35 -8Q-21 -21 -9 -8T16 -8T40 -8',
'M-9 -20Q-44 -10 -26 20Q0 43 26 20Q44 -10 9 -20L15 -35L0 -29L-15 -35ZM-11 2H-8M8 2H11M-2 16H2',
'M33 9C32 43 -34 43 -34 8L-28 -21L-18 -8Q0 -24 -5 -40Q30 -21 33 9ZM16 9A16 16 0 1 0 16 10',
'M0 -42L19 -21L0 0L-19 -21ZM0 0L0 40M-7 6L-14 39M7 6L14 39',
'M36 0A36 36 0 1 0 36 .01M12 0A12 12 0 1 0 12 .01',
'M-34 17Q-20 10 -22 -10Q0 -49 22 -10Q20 10 34 17ZM0 -28V-38M-9 24Q0 38 9 24'
];
function stitch(g,k,col){
 g.save();g.lineJoin=g.lineCap='round';g.strokeStyle=col;g.lineWidth=k===0?6:7;
 if(k===0){g.lineWidth=2.3;circle(g,0,0,53);circle(g,0,0,65);g.lineWidth=1.4;circle(g,0,0,50);
 for(let i=0;i<32;i++){g.rotate(TAU/32);g.stroke(new Path2D('M-6 -54Q-6 -60 0 -63Q6 -60 6 -54M-3 -54Q-3 -58 0 -60Q3 -58 3 -54'));circle(g,0,-56,1.35,col)}
 g.scale(.80,.86);g.lineWidth=7.65;g.lineJoin='miter';g.lineCap='square'}
 if(k===20){g.scale(1.15,1.15);g.lineWidth=6;g.stroke(new Path2D(ram))}else if(shapes[k])g.stroke(new Path2D(shapes[k]));else if(k===10){circle(g,0,0,22,col);g.fillStyle=col;for(let j=0;j<12;j++){g.rotate(TAU/12);g.fillRect(-2,28,4,11)}}else{
 const n=k===4?9:5;for(let i=0;i<n;i++){g.rotate(TAU/n);g.beginPath();g.ellipse(0,24,k===4?10:14,17,0,0,TAU);g.stroke();g.fillStyle=col;g.fillRect(-1,14,2,14)}circle(g,0,0,7,col)}g.restore()
}

function add(parent, obj, name, x=0, y=0, z=0) {
  obj.name=name; obj.position.set(x,y,z); parent.add(obj); return obj;
}
function gradient(g, h, ...colors) {
  const a=g.createLinearGradient(0,0,0,h);
  colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c)); return a;
}
// Canvas RGB values are already display values: world outputs LinearSRGB directly.
function sign(root) {
  const g=tile(1024,256), map=new T.CanvasTexture(g.canvas), text='복주머니 공방';
  const paint=()=>{
    g.fillStyle=gradient(g,256,'#68311d','#2f1719','#191523','#401f1e'); g.fillRect(0,0,1024,256);
    const r=rng(133);
    for(let i=0;i<160;i++){
      const y=r()*256; g.strokeStyle='rgba(255,162,82,.08)'; g.lineWidth=r()*2; g.beginPath();
      g.moveTo(0,y); g.bezierCurveTo(460,y-14*r(),520,y+22*r(),1024,y); g.stroke();
    }
    g.strokeStyle=gradient(g,256,'#ffea98','#cb7834','#ffd079');
    for(const i of [7,19]) {g.lineWidth=i===7?9:3;g.strokeRect(i,i,1024-2*i,256-2*i)}
    for(const x of [51,973]) for(const y of [51,205]) {
      g.save();g.translate(x,y);g.scale(.55,.55);stitch(g,5,'#ffd478');g.restore();
    }
    g.font='700 147px "Gowun Batang",serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=4;
    for(const [y,c] of [[142,'#130910'],[136,'#a24c1e'],[130,gradient(g,240,'#ffcd62','#fffbd6','#ffcb5e')]]){
      g.fillStyle=g.strokeStyle=c;g.strokeText(text,512,y,856);g.fillText(text,512,y,856);
    }
    map.needsUpdate=true;
  };
  paint(); document.fonts?.load(g.font,text).then(paint,()=>{});
  map.anisotropy=4;
  add(root,new T.Mesh(new T.PlaneGeometry(2.16,.54),new T.MeshBasicMaterial({map})),text,0,2.66,1.063);
}

// One batch for the carved board, iron hooks, pleated silk lamps, ribs and tassels.
function facade() {
  const b=new Bag(), ink=0x362031;
  b.box(2.2,.58,.16,{y:2.66,z:.98,c:0x702d21,k:3});
  // Bevelled brass edge, carved cedar uprights and pegged collars.
  for(const y of [2.36,2.96])b.box(2.25,.036,.2,{y,z:.98,c:gold});
  for(const s of [-1,1]) {
    const x=s*1.12,z=.38;
    b.box(.264,2.42,.264,{x:s*1.5,y:1.22,c:0x8c3b28,k:3});
    for(const y of [.18,.225,2.13,2.25]){
      b.box(.29,.041,.29,{x:s*1.5,y,c:gold});
      b.ball(.025,.025,.017,8,{x:s*1.5,y,z:.15,c:ink});
    }
    b.box(.26,.18,.123,{x:s*1.5,y:2.19,z:.14,c:0x275346,k:3});
    b.box(.068,.068,.032,{x:s*1.5,y:2.19,z:.21,rz:TAU/8,c:gold});
    b.box(.08,.09,.44,{x:s*.78,y:2.56,z:.75,c:ink});
    b.tube([[x,2.61,z],[x,2.21,z]],.014,5,{c:gold});
    b.at(x,1.94,z);
    const lamp=(line,c)=>b.lathe(line,24,{c,k:2,wave:t=>.024*Math.cos(12*t)});
    lamp([[.11,-.28],[.176,-.22],[.199,-.12],[.2,.07]],0xff542f);
    lamp([[.2,.07],[.19,.21],[.133,.28]],0x4293fd);
    for(const j of [-1,1]){
      const y=j*.29; b.lathe([[0,y-.035],[.14,y-.035],[.14,y+.035],[0,y+.035]],16,{c:ink});
      b.lathe([[.143,y-.014],[.143,y+.014]],16,{c:gold});
    }
    for(const y of [.06,.088])b.lathe([[.207,y],[.207,y+.011]],24,{c:gold});
    for(let i=0;i<12;i++){
      const a=TAU*i/12; b.tube([[.125,-.26],[.196,-.16],[.204,.07],[.192,.21],[.131,.27]].map(([r,y])=>[r*Math.sin(a),y,r*Math.cos(a)]),.005,4,{c:0xffd577});
    }
    b.ball(.042,.06,.042,8,{y:-.36,c:gold});
    b.lathe([[.066,-.62],[.029,-.41],[.035,-.39]],12,{c:0xe7332e,wave:t=>Math.cos(t*6)*.08});
    b.at();
    // Bolts of dyed cloth beneath the inner eaves, visible through the gate.
    for(let i=0;i<4;i++){
      const a=s*(1.02+i*.31);b.box(.295,1.26,.07,{x:a,y:2.13,z:-3.59,c:[0x136a77,0x922343,0xffab55,0x283e6a][i]});
      for(const y of [1.56,1.62,2.66]) b.box(.294,.024,.08,{x:a,y,z:-3.59,c:gold});
    }
  }
  return b.geo();
}

// Gathered mouth, rounded gusset. Keeping the embroidery in local xy rather than
// polar UVs prevents the outer ring from narrowing with the shoulder.
function pouch(small) {
  const b=new Bag(), n=small?32:80, flat=new T.Vector3(1,1,.67);
  const profile=[[0,-.46],[.23,-.45],[.39,-.4],[.49,-.28],[.51,-.12],[.48,.03],[.38,.19],[.256,.287],[.25,.335],[.336,.46],[.365,.495],[.286,.475],[.16,.36],[0,.35]];
  const ripple=(t,h)=>Math.cos(8*t+.6*h)*(.012+.13*S(.33,.77,h))+.023*Math.cos(16*t)*S(.36,.63,h);
  b.lathe(profile,n,{s:flat,k:1,wave:ripple});
  for(const [r,y] of [[.27,.3],[.27,.335],[.368,.49]]){
    b.lathe([[r-.008,y-.018],[r+.026,y],[r+.007,y+.018]],n,{s:flat,c:gold,wave:t=>ripple(t,y>.4?.78:.56)});
  }
  for(const s of [-1,1]) {
    const a=.31*s;
    b.tube([[a,.31,0],[s*.42,.41,.04],[s*.51,.39,.02],[s*.48,.32,0],[s*.3,.3,0],[s*.49,.19,.06],[s*.55,.026,.04]],.019,6,{c:gold});
    b.ball(.047,.055,.047,8,{x:s*.55,y:0,z:.04,c:0x41d8b3});
    b.lathe([[.052,-.21],[.026,-.067],[.044,-.038],[0,-.02]],12,{x:s*.55,z:.04,c:gold});
    if(!small)for(let j=0;j<15;j++){
      const a=TAU*j/15,dx=Math.cos(a),dz=Math.sin(a);
      b.tube([[.55*s+dx*.027,-.075,.04+dz*.027],[.55*s+dx*.048,-.20,.04+dz*.048],
        [.565*s+dx*.064,-.29+.015*Math.sin(5*a),.048+dz*.06]], [.01,.009,.004],4,{c:j%2?0xf8a131:0xffe38a});
    }
  }
  if(small)b.tube([[0,.33,0],[-.22,.64,-.24],[-.48,.68,-.52]],.034,5,{c:gold});
  return b.geo();
}

// The village renderer works in display values. Light in local space so that
// turning the camera moves the silk glints but never moves a lantern's pool.
function finish(map) {
  return new T.ShaderMaterial({uniforms:{cloth:{value:map}},side:T.DoubleSide,
    vertexShader:`attribute vec4 aCol; attribute float aKind;
      varying vec3 col,n,p,view; varying float kind;
      void main(){col=aCol.rgb;kind=aKind;n=normal;p=position;
        vec4 v=modelViewMatrix*vec4(position,1.);
        view=(-v.xyz)*mat3(modelViewMatrix);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`uniform sampler2D cloth; varying vec3 col,n,p,view; varying float kind;
      float shine(vec3 N,vec3 H,float width){return pow(clamp(dot(N,H),0.,1.),width);}
      void main(){
        vec3 N=normalize(n),V=normalize(view),L=normalize(vec3(-.48,.7,.64));
        vec3 H=normalize(V+L),warm=vec3(1.,.66,.31),cool=vec3(.61,.79,1.);
        float rim=1.-min(1.,abs(dot(N,V)));
        float key=max(dot(N,L),0.);
        vec3 toLamp=vec3(1.12-abs(p.x),1.94-p.y,.38-p.z);
        float falloff=1./(1.+5.*dot(toLamp,toLamp));
        vec3 color;
        if(kind>2.5){
          float u=p.y*9.+sin(p.x*3.);
          float grain=sin(278.*p.x+1.4*sin(u)+.55*cos(1.8*u));
          color=col*(.42+.26*key+.08*grain)+warm*falloff*.6;
        }else if(kind>1.5){
          // Lamp silk darkens at each iron rib and where the caps overlap.
          float rib=pow(.5+.5*cos(12.*atan(toLamp.x,toLamp.z)),10.);
          float flame=exp(-17.*toLamp.y*toLamp.y)*(1.-.48*rim);
          color=col*(.56+.65*flame)+warm*flame*.61-vec3(.11*rib);
        }else if(kind>.5){
          vec2 st=vec2(p.x*sign(p.z),p.y)+.5;
          vec3 silk=texture2D(cloth,st).rgb;
          float a=atan(p.x,p.z+.0001),gather=smoothstep(-.12,.32,p.y);
          float crease=cos(8.*a+.33);
          N=normalize(N+vec3(cos(a),0.,-sin(a))*sin(8.*a+.33)*(.05+.49*gather));
          float ao=1.-.26*gather*(1.-crease)-.32*exp(-680.*(p.y-.268)*(p.y-.268));
          vec3 tangent=normalize(vec3(N.z,.001,-N.x));
          float band=exp(-15.*pow(abs(dot(tangent,H)),2.))*shine(N,H,5.);
          float light=max(0.,dot(N,L));
          vec3 side=normalize(vec3(sign(p.x),.2,.47));
          color=silk*(.55+.5*light+.15*max(dot(N,side),0.))*ao;
          color+=warm*(.23*band+.17*shine(N,H,33.))+.26*cool*rim*rim;
        }else{
          // Polished brass, tiny jade drops and lamp wire.
          float strip=shine(N,H,42.)+.58*shine(N,normalize(V+vec3(.93,.1,.36)),78.);
          color=col*(.52+.57*key+.22*rim+.28*falloff)+vec3(1.,.91,.64)*strip;
        }
        gl_FragColor=vec4(color,1.);
      }`});
}
function embroidery(size) {
  const g=tile(size),map=new T.CanvasTexture(g.canvas);
  function paint(s,m,t,count=0,tree=false,rise=false) {
    g.save();g.scale(size/256,size/256);g.fillStyle=silk[s];g.fillRect(0,0,256,256);
    // Bake the loom pattern once per design. Mipmaps filter it at walking distance.
    g.fillStyle='#fff6dd13';
    for(let i=0;i<256;i+=2){g.fillRect(i,0,.5,256);g.fillRect(0,i,256,.5)}
    g.translate(128,151);g.lineWidth=2;g.strokeStyle='#ffce74';
    for(const y of [-118,-111,72,77])g.strokeRect(-135,y,270,1);
    for(const x of [-93,93]) for(const y of [-45,3,49]) {
      g.save();g.translate(x,y);g.scale(.40,.40);stitch(g,4,'#ffd58f');g.restore();
    }
    const k=m===0?1:1.39;
    if(m!==0) {circle(g,0,0,68);circle(g,0,0,65)}
    g.save();g.scale(k,k);g.shadowColor='#351229';g.shadowBlur=3;g.shadowOffsetY=2;
    stitch(g,m,thread[t]);g.restore();
    // A graduated arc of cloisonné stitches. Only count and the two boolean
    // keepsakes change these marks. Never pass letter or wish text to the loom.
    for(let i=0;i<count;i++){
      const a=(i-3)*.384,x=87*Math.sin(a),y=78*Math.cos(a)-1;
      g.save();g.translate(x,y);g.rotate(-a);circle(g,0,0,14,'#521728');
      g.lineWidth=2;circle(g,0,0,13);g.scale(.23,.23);
      stitch(g,[2,7,1,16,5,17,6][i],'#ffeca4');g.restore();
    }
    for(const [x,on,shape] of [[-47,tree,5],[47,rise,10]])if(on){
      g.save();g.translate(x,-78);circle(g,0,0,18,'#7a1930');circle(g,0,0,17);
      g.scale(.34,.34);stitch(g,shape,'#ffedb9');g.restore();
    }
    g.restore();map.needsUpdate=true;
  }
  paint(0,0,0);return {map,paint};
}

// Both lantern blooms and all floating sparks use one transparent batch.
function lights(root) {
  const n=38, geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  const data=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('lamp',data);geo.instanceCount=n;
  for(let i=0;i<2;i++)data.setXYZW(i,i?1.12:-1.12,1.94,.62,1.22);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec4 lamp; varying vec2 v; varying float glow;
      void main(){v=position.xy*2.;glow=step(.5,lamp.w);
        vec4 p=modelViewMatrix*vec4(lamp.xyz,1.);p.xy+=position.xy*lamp.w;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 v;varying float glow;
      void main(){vec2 p=abs(v);float a=max(0.,1.-length(v));
        float star=a*a+a*max(0.,1.-min(p.x,p.y)*9.);
        gl_FragColor=vec4(1.,.67,.21,mix(star,.47*a*a,glow));}`});
  const mesh=add(root,new T.Mesh(geo,mat),'cheongsa glow & gold sparks');mesh.frustumCulled=false;
  return (t,low)=>{
    geo.instanceCount=low?16:n;
    for(let i=2;i<geo.instanceCount;i++){
      const h=(i*.618+t*.32)%1,a=i*2.4+t*.67;
      data.setXYZW(i,.42+.74*Math.cos(a),1.21+h*1.22,-.74+.54*Math.sin(a),(.05+.11*(i%4)/3)*Math.sin(h*Math.PI));
    }
    data.needsUpdate=true;
  };
}

// 학 한 쌍: 두 날개의 원근과 깃 끝의 시차를 각각 그린다.
function crane(g,x,y,scale,t) {
  g.save();g.translate(x,y);g.scale(scale,scale);g.rotate(-.11+.06*Math.cos(t));
  const ink='#1e2134';
  function shape(path,color,edge=ink,w=1) {
    const p=new Path2D(path);g.lineWidth=w;g.strokeStyle=edge;g.stroke(p);g.fillStyle=color;g.fill(p);
  }
  function wing(back) {
    const a=Math.sin(t+(back?.42:0));
    g.save();g.translate(back?4:-1,0);g.transform(back?.81:1,0,(back?-.18:.12)+.12*a,(back?.55:.3)+.64*a,0,0);
    shape('M-13 2 Q-36 -12 -51 -41 L-22 -58 Q-12 -62 4 -28 Q11 -10 10 1Z',back?'#b4c7d5':'#fffdf5');
    for(let i=0;i<8;i++){
      g.save();g.translate(-17-i*4,-49+i*2.8);g.rotate(-.73-i*.058+.1*Math.cos(t-.12*i));
      shape('M-5 2 Q-5 -19 0 -33 Q6 -10 4 4Z',i<5?ink:'#454557','#eee8d7',.65);g.restore();
    }
    for(let i=0;i<5;i++){
      g.save();g.translate(-8-i*4,-31+i*2.2);g.rotate(-.52-.13*i);
      shape('M-4 5 Q-7 -9 0 -21 Q7 -6 3 3',back?'#b4c7d5':'#fffcf1','#b4bec9',.8);g.restore();
    }
    g.restore();
  }
  wing(true);
  g.lineWidth=1.75;g.strokeStyle=ink;g.stroke(new Path2D('M-8 4L-68 12L-76 11M-8 5L-64 16L-73 18'));
  shape('M-38 8Q-9 -12 11 -7Q19 -3 33 -12Q47 -22 57 -17L56 -10Q48 -12 36 -5Q13 16 -15 9Z','#fffdf4');
  shape('M19 4Q34 -2 45 -9Q54 -8 61 -13L57 -16Q47 -17 38 -10Z',ink);
  shape('M58 -16L83 -17L59 -12Z','#d99643');
  shape('M45 -17Q51 -25 59 -17L58 -15Z','#e6292d');circle(g,55,-14,1.3,'#ffd177');
  wing(false);g.restore();
}
function sunrise(g,x,y,r) {
  g.save();g.translate(x,y);g.scale(r,r);
  const halo=g.createRadialGradient(0,0,.8,0,0,3.6);
  halo.addColorStop(0,'#fff6a6dc');halo.addColorStop(.35,'#ffab3b65');halo.addColorStop(1,'#ffab3b00');
  circle(g,0,0,3.6,halo);
  g.save();g.fillStyle='#ffec946b';
  for(let i=0;i<48;i++) {
    g.rotate(TAU/48);g.beginPath();g.moveTo(-.032,1.14);g.lineTo(0,i%3?1.72:2.65);g.lineTo(.032,1.14);g.fill();
  }
  g.restore();const disk=g.createLinearGradient(0,-1,0,1);disk.addColorStop(0,'#fffddd');disk.addColorStop(.58,'#ffdc59');disk.addColorStop(1,'#ff7036');
  circle(g,0,0,1,disk);g.strokeStyle='#fff6b8';g.lineWidth=.022;circle(g,0,0,1.085);
  for(let j=0;j<3;j++){
    g.save();g.translate(j===1?.58:-.35,.48+j*.24);g.scale(j===1?-1:1,1);
    g.fillStyle='#fff8d8';g.fill(new Path2D('M-1.5 0Q-1.05 -.04 -.38 -.04L1.35 0Q-.25 .08 -1.5 0'));g.restore();
  }
  g.restore();
}
function welcome(world,calm) {
  const r=rng(241),seed=Array.from({length:84},()=>[r(),r(),r(),r()]);
  let g, last=-1, wish, w, h;
  return (primary,elapsed,low)=>{
    const end=calm?2.6:5.6;
    if(!(elapsed>=0&&elapsed<end)) {
      if(g){g.canvas.remove();g=null;last=-1}return;
    }
    if(!g){
      w=h=0;wish=null;last=-1;
      g=tile(1);g.canvas.style.cssText='position:absolute;inset:0;pointer-events:none';
      g.canvas.setAttribute('aria-hidden','true');world.canvas.parentElement.append(g.canvas);
    }
    // Use drawing buffer size rather than triggering layout during animation.
    const k=Math.min(1,Math.sqrt((low?420000:1400000)/(world.canvas.width*world.canvas.height)));
    const W=Math.round(world.canvas.width*k),H=Math.round(world.canvas.height*k);
    if(w!==W||h!==H){g.canvas.width=w=W;g.canvas.height=h=H;last=-1}
    if(primary!==wish){wish=primary;g.canvas.dataset.blessing=String(wish);last=-1}
    if(elapsed>=last&&elapsed-last<1/(low?24:45))return;
    last=elapsed;g.clearRect(0,0,w,h);
    const u=Math.min(w,h),alpha=S(0,.48,elapsed)*S(end,end-.94,elapsed),t=calm?2.1:elapsed;
    g.globalAlpha=alpha;
    if(wish===10)sunrise(g,w*.5,h*(.255-.092*S(0,3.9,t)),u*.094);
    for(let i=0;i<(low?42:seed.length);i++){
      const [a,b,c,d]=seed[i],plum=wish===5;
      const f=(b+t*(.13+.12*d))%1;
      const x=w*a+Math.sin(t*1.6+c*14)*u*.11,y=h*(plum?f:1-f)*.86;
      const opacity=alpha*S(0,.13,f)*S(1,.79,f);
      if(plum&&i%5){
        g.save();g.globalAlpha=opacity;g.translate(x,y);g.rotate(t*(1+c)+b*14);
        const s=u*(.009+.022*d);g.scale(s*(.66+.33*Math.sin(c*8+t*3)),s);
        g.fillStyle=i%3?'#ffc0cf':'#fff2df';g.strokeStyle='#e27088';g.lineWidth=.065;
        if(i%7===1){
          for(let j=0;j<5;j++){g.rotate(TAU/5);circle(g,0,-.65,.5,g.fillStyle);g.stroke()}
          circle(g,0,0,.32,'#ec6579');circle(g,0,0,.16,'#ffdf77');
        }else{
          g.beginPath();g.moveTo(0,.83);g.bezierCurveTo(-1.3,-.2,-.55,-1.24,0,-.66);g.bezierCurveTo(.55,-1.2,1,-.1,0,.83);g.fill();g.stroke();
          circle(g,0,.43,.14,'#ff849e');
        }
        g.restore();
      }else{
        g.globalAlpha=opacity*(.55+.45*Math.sin(7*t+i));const size=(.002+.004*c)*u;
        circle(g,x,y,size,'#ffdd76');g.fillStyle='#fff9cc';g.fillRect(x-size*.2,y-size*2,size*.4,size*4);g.fillRect(x-size*2,y-size*.2,size*4,size*.4);
      }
    }
    if(wish===2){
      g.globalAlpha=alpha;const f=S(-1.8,7,t),scale=u*.0021;
      crane(g,w*(.16+.44*f),h*(.33-.12*f)+u*.018*Math.cos(t*3),scale,t*3.6);
      crane(g,w*(.49+.44*f),h*(.24-.095*f)+u*.015*Math.cos(t*3+1),scale*.83,t*3.6+1.15);
    }
  };
}

// A fine gold cord with a travelling glint; no markers, forced motion or
// gameplay collision. Only the near route draws, and both retire on pickup.
function spunGold(scene) {
  const time={value:0},mat=new T.ShaderMaterial({uniforms:{time},side:T.DoubleSide,
    vertexShader:`varying vec2 thread;
      void main(){thread=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time;varying vec2 thread;
      void main(){float wave=fract(thread.y*.24-time*.43);
        float flash=smoothstep(.74,1.,wave);float twist=.09*sin(18.*thread.y+thread.x*6.28);
        gl_FragColor=vec4(vec3(1.,.71,.22)+vec3(flash*.5+twist),1.);}`});
  const routes=THREADS.map(path=>{
    const b=new Bag();
    b.tube(path.map(([x,z],i)=>[x,floor(x,z)+.115+.024*Math.cos(.6*i),z]),.027,6);
    return add(scene,new T.Mesh(b.geo(),mat),'first blessing thread');
  });
  return (me,t,on)=>{
    time.value=t;
    for(const m of routes){const sphere=m.geometry.boundingSphere;m.visible=on&&sphere.center.distanceTo(me)<sphere.radius+7}
  };
}

// Feathered patches laid on the actual snow surface, not a full-screen effect.
function lamplight(scene,x,z){
  const b=new Bag();
  b.sheet(20,16,(u,v)=>{
    const a=x+5*(v-.5),c=z+5*(u-.5);
    return [a,floor(a,c)+.023,c,u,v];
  },1);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 st;
      void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;
      void main(){vec2 d=vec2(abs(st.x)-.224,st.y-.076);
        float pools=exp(-35.*dot(d,d));float shade=exp(-130.*dot(st,st));
        gl_FragColor=vec4(mix(vec3(1.,.55,.17),vec3(.12,.04,.11),shade),.47*pools+.38*shade);}`});
  return add(scene,new T.Mesh(b.geo(),mat),'lantern reflections in snow');
}

export function makeWorkshop(world,calm) {
  const o=HOUSES[4],gate=o.d/2+3.9;
  const root=add(world.scene,new T.Group(),'silk workshop',o.x+Math.sin(o.ry)*gate,yardLevel(o),o.z+Math.cos(o.ry)*gate);
  root.rotation.y=o.ry;
  const custom=embroidery(512),fixed=finish(custom.map);
  const groundLight=lamplight(world.scene,root.position.x,root.position.z),guide=spunGold(world.scene);
  add(root,new T.Mesh(facade(),fixed),'cheongsa lantern pair & silk bolts');sign(root);
  const show=add(root,new T.Mesh(pouch(false),fixed),'floating silk pouch',.42,1.86,-.74);
  show.scale.setScalar(1.25);
  const sparkle=lights(root),greet=welcome(world,calm);
  // The local walker is first in the folk batch. Read its actual vertical pose
  // (including bows and jumps) without adding anything to the shared player state.
  const pose=world.scene.children.find(m=>m.geometry?.attributes.aPc)?.geometry.attributes.aPc;
  const self=add(world.scene,new T.Group(),'local pouch attachment');self.visible=false;
  const hip=add(self,new T.Mesh(pouch(true),fixed),'local hip pouch');
  hip.scale.setScalar(.38);
  let key=-1;
  function update(me,now,active,design,elapsed,count,tree,rise,guideOn) {
    const low=world.level>=3,t=calm?0:now,dist=world.camera.position.distanceToSquared(root.position);
    root.visible=dist<(low?20*20:42*42);
    groundLight.visible=root.visible&&dist<18*18;
    guide(me,t,active&&guideOn&&!count);
    if(root.visible){
      show.position.y=1.86+.055*Math.sin(t*1.85);show.rotation.y=.29*Math.sin(t*.83);
      show.rotation.z=.044*Math.sin(t*1.32);const dots=root.getObjectByName('cheongsa glow & gold sparks');
      dots.visible=dist<(low?12*12:22*22);if(dots.visible)sparkle(t,low);
    }
    self.visible=!!(active&&(design||count||tree||rise));
    greet(design?.wishes?.[0]??5,active&&design?elapsed:99,low);
    const {silk:s=0,mark:m=0,tint:c=0}=design||{};
    const id=(s*256+m*8+c)*32+count+(tree?8:0)+(rise?16:0);
    if(key!==id){
      key=id;custom.paint(s,m,c,count,tree,rise);hip.userData={silk:s,mark:m,tint:c};
    }
    if(!self.visible)return;
    self.position.set(me.x,me.y,me.z);self.rotation.y=me.ry;self.scale.setScalar(me.s??1.08);
    const step=calm?0:Math.min(1,me.speed/4)*Math.sin(me.phase),bend=pose?.getX(0)??0;
    hip.position.set(-.307,Math.max(.18,.35-bend),-.235+.026*step);
    hip.rotation.set(-.13,-2.85,.12*step,'YXZ');
  }
  return {update};
}
