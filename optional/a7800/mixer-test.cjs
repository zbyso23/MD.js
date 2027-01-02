'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const CLOCK=7159090,rate=44100;
const ctx=vm.createContext({MDM68K:{M68000:class{busError(){throw Error('bus')}}},MDA7800:{CLOCK}});
for(const f of ['../m6502/POKEY.js','../c64/SID.js','Mixer.js','Dream.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),ctx);
const d=new ctx.MDDream.Dream({cpu:{},sampleRate:rate,audioSync(){}}),w=(a,v)=>d.write8(a,v),r=a=>d.read8(a);
const pan=i=>0x200091+4*i,vol=i=>pan(i)+2,ctrl=0x200085;
function run(n){const k=Math.ceil(n*CLOCK/rate/4);d.audio(4*k,k)}
function peak(x){return Math.max(...x.map(Math.abs))}
assert.equal(r(0x20002f),225);assert.equal(r(0x200081),17);assert.equal(r(0x200083),5);
d.write16(0x200090,231);assert.equal(d.read16(0x200090),231);
w(ctrl,2);
for(const i of [0,1,2,3,4,5,6,7,8,11,12,13,14])for(let n=0;n<256;n++){
 w(pan(i),n);w(vol(i),255-n);assert.equal(r(pan(i)),n);assert.equal(r(vol(i)),255-n);
}
d.reset();
for(const i of [0,1,2,3,4,5,6,7,8,12,13,14]){
 d.reset();w(ctrl,1);w(pan(i),0);
 if(i<8)w(0x200103+32*(i>>2)+4*(i&3),175);
 else if(i===8){d.voice.ram.fill(0x97);d.voice.start(3);}
 else{
  const sid=(a,v)=>w(0x200141+a*2,v),b=(i-12)*7;
  sid(b,69);sid(b+1,29);sid(b+5,0);sid(b+6,240);sid(b+4,33);sid(24,15);
 }
 run(1200);const [l,a]=d.takeAudio(1200);
 assert(peak(l.slice(500))>.0001,'silent '+i);assert.equal(peak(a.slice(500)),0);
 w(ctrl,3);w(pan(i),255);run(500);w(0x200087,1);run(600);
 const [x,y]=d.takeAudio(1100);assert.equal(peak(y.slice(0,480)),0);assert.equal(peak(x.slice(750)),0);assert(peak(y.slice(750))>0);
 const phase=d.mix.sid.voices[0].acc;
 w(ctrl,1);w(vol(i),0);run(500);assert.equal(peak(d.takeAudio(500)[1].slice(250)),0);
 if(i===12)assert.notEqual(phase,d.mix.sid.voices[0].acc);
}
d.reset();w(0x200103,15);run(500);
const mono=d.left.buffer.slice(0,500);const [l,rgt]=d.takeAudio(500);let dc=0;
for(let i=0;i<500;i++){let x=mono[i]*.6;dc+=(x-dc)*.001;assert.equal(l[i],Math.fround(x-dc));assert.equal(rgt[i],Math.fround((x-dc)*.12));}
console.log('PASS: bus, 13 control pairs, 12 sources, stereo, commit timing, mute, SID phase, legacy');
d.reset();w(ctrl,1);w(pan(11),255);w(0x200143,30);w(0x20014d,240);w(0x200149,33);w(0x200171,15);
run(900);const pair=d.takeAudio(900);assert.equal(peak(pair[0].slice(400)),0);assert(peak(pair[1].slice(400))>0);
w(vol(11),0);run(600);assert.equal(peak(d.takeAudio(600)[1].slice(300)),0);
d.reset();d.voice.ram.fill(0x17);w(0x200025,0);w(0x200027,200);w(0x200021,1);run(200);const pos=d.voice.pos;
w(ctrl,1);w(pan(8),0);run(300);assert(d.voice.pos>pos);run(3300);assert.equal(r(0x200021)&1,0);
console.log('PASS: SID bus and ADPCM one-shot');
const {POKEY}=require('../m6502/POKEY.js');
for(const sampleRate of [44100,48000]){
 const m=new POKEY({sampleRate}),t=new POKEY({sampleRate,stereoTaps:true});
 for(let j=0;j<256;j++){
  for(const chip of [m,t]){
   chip.write(8,j);chip.write(15,3);chip.write(14,7);
   for(let h=0;h<8;h++)chip.write(h,(43*j+17*h)&255);
   chip.run(3581+j);
  }
  const [mix,parts]=t.takeSplit();assert.deepEqual(mix,m.take());
  for(let k=0;k<mix.length;k++)assert(Math.abs(mix[k]-parts.reduce((s,p)=>s+p[k],0))<1e-6);
  assert.equal(t.read(10),m.read(10));assert.equal(t.read(14),m.read(14));
 }
}
console.log('PASS: 256 AUDCTL modes at 44.1/48 kHz, output sum, IRQST, RANDOM');
