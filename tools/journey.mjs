// End-to-end integration suite. Run with both repos side by side, from the village repo.
import {launch,PHONE,DESK,URL0,NOGL} from './pw.mjs';
import {fromPouch,giftCode} from '../src/bridge.js';
import {departure,fromVillage} from '../../새해복주머니/src/bridge.js';
import {edition,tidyRoom} from '../../새해복주머니/src/plan.js';
import {encode,decode} from '../../새해복주머니/src/link.js';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const live=URL0.startsWith('https:'),pouch=live?'https://arthong1.github.io/new-year-pouch/':'http://127.0.0.1:5186/';
const out='.shots/'+(live?'public':'local')+'-journey';mkdirSync(out,{recursive:true});
const note={to:'우리 반',from:'선생님',text:'올해도 마음껏 뛰고 웃자! 공방에서 다시 만나자.',room:edition(2)};
const original=encode(note),wish='별빛나무376',privateDraft='아직 안 보낸 편지735';
for(let n=0;n<=7;n++)for(let a=0;a<4;a++){
 const code=giftCode(n,a&1,a&2),r=fromVillage(code);assert.deepEqual(tidyRoom(r),r);
 assert.equal(fromVillage(code.slice(0,-1)),null);assert.equal(fromPouch(code),null);
 if(n)assert.equal(r.marks.length,2+n);
}
for(let silk=0;silk<8;silk++)for(let i=0;i<21;i++)for(let t=0;t<8;t++){
 const code=departure({silk,marks:[[i,128,90,t,3,0]],wishes:[10,5,2]});
 assert.deepEqual(fromPouch(code),{silk,mark:i,tint:t,wishes:[10,5,2]});
 for(let j=1;j<code.length;j++)assert.equal(fromPouch(code.slice(0,j)),null);
}
for(const s of ['#v1.221hhz','#v1.821pz','#v1.2z7sz','#p1.7f4z','#p1.420z','#v1.221hz?text=x','#p1.000z&text=x','#'+original]){assert(!fromPouch(s));assert(!fromVillage(s))}
console.log('32 gift combinations, 1344 silk/mark/thread combinations and truncation passed',URL0);
const errors=[],leaks=[],forbidden=[original,privateDraft,wish,note.to,note.from,note.text];let packets=0,positions=0;
function inspectFrame(payload){
 const b=Buffer.from(payload);packets++;audit(b);
 if(b[0]!==0x30)return; // MQTT PUBLISH, no QoS or retained messages
 let start=1;while(start<b.length && b[start++]&128){}
 const end=start+2+b.readUInt16BE(start),size=b.length-end;
 if(!/^arthong1\/nyv1\/lobby\/\d+$/.test(b.toString('utf8',start+2,end))||![4,5,7,30].includes(size))errors.push('unexpected room or payload');
 if(size===30)positions++;
}
function audit(data){let s=Buffer.from(data).toString();for(const v of forbidden)if(s.includes(v)||s.includes(encodeURIComponent(v)))leaks.push(v)}
async function page(b,opts){const p=await b.newPage(opts);p.setDefaultTimeout(25000);p.setDefaultNavigationTimeout(60000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/WebSocket/.test(m.text()))errors.push(m.text().slice(0,120))});
 p.on('request',r=>{audit(r.url());audit(JSON.stringify(r.headers()));if(r.postDataBuffer())audit(r.postDataBuffer());if(r.isNavigationRequest()&&r.headers().referer)leaks.push('referrer')});
 p.on('websocket',w=>{audit(w.url());w.on('framesent',f=>inspectFrame(f.payload))});
 await p.addInitScript(()=>Object.defineProperty(navigator,'share',{value:async o=>{window.sharedGift=o}}));return p;
}
const shot=async(p,name)=>{await p.evaluate(()=>document.fonts.ready.then(()=>true));await p.screenshot({path:`${out}/${name}.jpg`,quality:92})};
const see=(p,s)=>p.waitForSelector(s+':visible');
const atTown=p=>p.waitForFunction(()=>window.village?.screen==='town'&&village.world?.calls>0);
async function read(p){await p.waitForFunction(()=>['sealed','read'].includes(window.card?.screen));if(await p.evaluate(()=>card.screen==='sealed'))await p.click('#hit');if(await p.isVisible('#skip'))await p.click('#skip');await see(p,'#read.shown');await p.locator('#village').scrollIntoViewIfNeeded()}
async function place(p,what,action){await p.click('#go');await p.locator('#where button',{hasText:what}).click();await p.waitForFunction(a=>document.querySelector('#act span').textContent===a,action)}
async function arrive(p,id){await atTown(p);await see(p,`canvas[data-blessing="${id}"]`);await p.waitForTimeout(1300);
 const [x,z,data,visible,act,ref]=await p.evaluate(()=>{const s=village.world.scene;return [village.me.x,village.me.z,s.getObjectByName('local hip pouch').userData,['silk workshop','floating silk pouch','local pouch attachment','복주머니 공방'].every(n=>s.getObjectByName(n)?.visible),document.querySelector('#act span').textContent,document.referrer]});
 assert(visible);assert.equal(x,-7.8);assert.equal(z,28);assert.equal(ref,'');assert.equal(act,'복주머니 만들기');
 const {silk,mark,tint}=fromPouch(new URL(p.url()).hash);assert.deepEqual(data,{silk,mark,tint});await shot(p,'welcome-'+id);
}
const b=await launch();try{
 const p=await page(b,{...PHONE,deviceScaleFactor:2});await p.goto(pouch);await p.click('#start');await p.click('#next');await p.fill('#text',privateDraft);
 await p.goto(pouch+'#'+original);await read(p);await p.waitForTimeout(800);await shot(p,'letter');
 await p.click('#reply');await see(p,'#write.on');assert.equal(await p.inputValue('#to'),note.from);assert.equal(await p.inputValue('#text'),'');
 await p.goBack();await read(p);await p.click('#village');await arrive(p,2);assert.equal(p.url(),URL0+'#v1.221hz');
 await p.click('#act');await see(p,'#dress.on');assert.equal(p.url(),pouch);assert.deepEqual(await p.evaluate(()=>card.draft),{to:'',from:'',text:'',room:fromVillage('#p1.000z')});
 assert.equal(await p.evaluate(()=>document.referrer),'');await p.goBack();await atTown(p);
 await place(p,'소원나무','소원 적기');await p.click('#act');await p.fill('#hang',wish);await p.click('#wishbox .main');await p.waitForFunction(()=>history.state?.trail?.tree);
 await place(p,'해돋이 정자','해돋이 보기');await p.click('#act');await p.click('#skip');await see(p,'#after.on');await p.waitForTimeout(710);await shot(p,'dawn');await p.click('#stay');await atTown(p);
 for(let i=0;i<7;i++){
   await p.evaluate(i=>{const q=village.L.POUCHES[i];village.me.put(q.x,q.z,0)},i);
   await p.waitForFunction(n=>document.querySelector('#tally').textContent===`${n}/7`,i+1);
   if(i===1){await p.click('#gift');await see(p,'#dress.on');assert.deepEqual(await p.evaluate(()=>card.draft.room),fromVillage('#p1.033z'));await p.goBack();await atTown(p);assert.equal(await p.textContent('#tally'),'2/7')}
 }
 await see(p,'#complete');assert.equal(await p.textContent('#complete strong'),'일곱 가지 복을 모두 모았어요! 소중한 사람에게 이 복을 나눠 주세요');await p.waitForTimeout(720);await shot(p,'seven');await p.click('#giftAll');await see(p,'#dress.on');await p.waitForTimeout(850);
 const expected=fromVillage('#p1.7f3z');assert.deepEqual(await p.evaluate(()=>card.draft),{to:'',from:'',text:'',room:expected});await shot(p,'gift');
 await p.click('#silk button:nth-child(2)');await p.click('#next');await p.fill('#text','모두 함께 나누자');await p.click('#write .main');await p.click('#share');
 const url=await p.evaluate(()=>sharedGift.url);const gift=decode(url.split('#')[1]);assert.equal(gift.room.silk,1);assert.equal(gift.text,'모두 함께 나누자');assert(!gift.from&&!gift.to);assert(url.startsWith(pouch+'#b'));
 await p.reload();await see(p,'#done.on');assert.equal(await p.inputValue('#link'),url);
 await p.goto('about:blank');await p.goto(pouch);await p.click('#start');await p.click('#next');assert.equal(await p.inputValue('#text'),privateDraft);
 await p.goto(pouch+'#p1.7f3');await see(p,'#home.on');assert.match(await p.textContent('#home p'),/잘렸/);await p.click('#start');await p.click('#next');assert.equal(await p.inputValue('#text'),privateDraft);
 await p.close();console.log('letter/reply → entrance → empty, two, seven gifts · wish · sunrise · edit · share mock · reload · isolated draft PASS');
 for(const id of [5,10]){const q=await page(b,id===5?DESK:PHONE);await q.goto(URL0+departure(edition(id)));await arrive(q,id);await q.close()}
 const q=await page(b,DESK);await q.goto(URL0+'?solo&q=4#v1.221h');await see(q,'#home.on');assert.match(await q.textContent('#lead'),/잘렸/);await q.click('#roam');await atTown(q);await place(q,'공방','복주머니 만들기');await q.waitForTimeout(700);await shot(q,'workshop');assert.equal(await q.evaluate(()=>village.world.level),4);
 await q.keyboard.down('ArrowDown');await q.waitForFunction(()=>document.querySelector('#act span').textContent!=='복주머니 만들기');await q.keyboard.up('ArrowDown');await q.keyboard.down('ArrowUp');await q.waitForFunction(()=>document.querySelector('#act span').textContent==='복주머니 만들기');await q.keyboard.up('ArrowUp');await q.close();
 console.log('3 welcome scenes · low-quality walking · cut link PASS');
}finally{await b.close();console.log('request/WS inspection',packets,'outbound frames;',positions,'position updates; leaks:',leaks.length,'errors:',errors)}
const flat=await launch(NOGL);try{const p=await page(flat,PHONE);await p.goto(pouch+'#'+original);await read(p);await p.click('#village');await see(p,'#giftFlat');await p.click('#giftFlat');await see(p,'#write.on');await p.fill('#text','3D 없이도 편지를 보냅니다');await p.click('#write .main');await see(p,'#done.on');assert(decode((await p.inputValue('#link')).split('#')[1]));console.log('no GL round trip PASS')}finally{await flat.close()}
assert(positions>0,'No outbound position frames to inspect');assert.deepEqual(leaks,[]);assert.deepEqual(errors,[]);console.log('PASS',out);
