'use strict';
/* BOXER LEAGUE, the demo version on all seven machines: a man and a woman, the last places of the ladder, nothing about the others in the data, no codes. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),ZX=path.join(__dirname,'../../zx/'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.concat([...fs.readFileSync(O+f,'utf8').matchAll(/'([A-Za-z0-9+/=]{1000,})'/g)].map(m=>Buffer.from(m[1],'base64')))));
const eight={
 C64:()=>{const {C64}=require(O+'c64/C64-Machine.js'),C=un('c64/C64-ROM.js'),m=new C64({basic:C.subarray(0,8192),kernal:C.subarray(8192,16384),chars:C.subarray(16384),g3p:true});m.media(un('g3p/G3P-Boxer-C64-Demo.js'),'B.PRG');return [m,()=>m.ram,0x2f0,()=>m.g3p];},
 XE:()=>{const {AtariXE}=require(O+'atari8/XE-Machine.js'),X=un('atari8/XE-ROM.js'),m=new AtariXE({os:X.subarray(0,16384),basic:X.subarray(16384),g3p:true});m.media(un('g3p/G3P-Boxer-XE-Demo.js'),'B.XEX');return [m,()=>m.ram,0x600,()=>m.g3p];},
 ZX:()=>{const {Spectrum}=require(O+'studio/ZX-Machine.js'),env=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(ZX+'vendor/Z80-mdzx.js','utf8'),env);const m=new Spectrum({rom:new Uint8Array(fs.readFileSync(ZX+'roms/zx48.rom')),Z80:vm.runInContext('Z80',env),g3p:true});m.media(un('g3p/G3P-Boxer-ZX-Demo.js'),'B.TAP');return [m,()=>m.mem,0x5b00,()=>m.g3p];}};
const sixteen={
 Dream:()=>{const {Atari7800,Cart7800}=require(O+'a7800/A7800-Machine.js'),{Dream}=require(O+'a7800/Dream.js'),m=new Atari7800({cart:new Cart7800(un('g3p/G3P-Boxer-Dream-Demo.js'))});new Dream(m,{g3p:true});m.reset();return [m,()=>m.dream.ram,0x100,()=>m.dream.g3p];},
 ST:()=>{const {STMachine}=require(O+'atari/ST-Machine.js'),m=new STMachine({rom:un('atari/EmuTOS-192.js'),ste:false,ram:1024,g3p:true});m.insert(0,un('g3p/G3P-Boxer-ST-Demo.js'),'B.ST');return [m,()=>m.ram,0x600,()=>m.g3p];},
 Amiga:()=>{const {AmigaMachine}=require(O+'amiga/Amiga-Machine.js'),m=new AmigaMachine({rom:un('amiga/AROS-ROM.js'),ram:1024,g3p:true});m.insert(0,un('g3p/G3P-Boxer-Amiga-Demo.js'),'B.ADF');return [m,()=>m.chip,0x110,()=>m.g3p];},
 Apple:()=>{const Apple=require(O+'apple2/Apple2-Machine.js'),m=Apple.create(un('apple2/Apple2-ROM.js'),{dream:true});m.insert(0,un('g3p/G3P-Boxer-Apple2-Demo.js'),'B.DSK');return [m,()=>m.dream.ram,0x7ed00,()=>m.g3p];}};
const F=128,UP=1,DOWN=2,TITLE=0,SELECT=1,LADDER=2,GYM=3,VERSUS=4,BOUT=5,WINNER=7,CODE=9,ENTER=10;
for(const [name,make] of Object.entries({...sixteen,...eight}))test('BOXER LEAGUE demo '+name+': two boxers, no codes, the ladder ends sooner',()=>{
 const small=name in eight,[m,ram,at,card]=make(),p=i=>ram()[at+i],run=n=>{for(let i=0;i<n;i++){m.runFrame();m.takeAudio();if(card())assert.equal(card().code,0,'the card');}},tap=(j,a=24)=>{m.joystick(1,j);run(7);m.joystick(1,0);run(a);},until=(s,n=1500)=>{let i=0;while(p(0)!==s&&i++<n)run(1);assert.equal(p(0),s);};
 let n=0;while(!(card()&&card().stats.frames>5&&p(7)===(small?5:10))&&n++<6000)run(1);assert.ok(n<6000,'the title');run(60);
 /* three lines only: rounds, the demonstration; nothing leads to the codes */
 tap(DOWN);tap(DOWN);tap(F);assert.equal(p(0),TITLE,'the third line changes rounds');tap(DOWN);tap(F,40);until(SELECT);
 /* a man and a woman: two steps to the side are home again */
 const stat=()=>[11,12,13,14].map(p).join(),first=stat();tap(8,40);const second=stat();assert.notEqual(second,first);tap(8,40);assert.equal(stat(),first);tap(8,40);tap(F,40);until(LADDER);run(20);assert.equal(p(7),small?5:10,'the last place');
 tap(DOWN);tap(DOWN,20);{let k=0;while(k++<3&&p(0)===LADDER)tap(F,40);}assert.ok(p(0)!==CODE&&p(0)!==ENTER);
 assert.ok(new Set(m.pixels).size>=3);
});
test('BOXER LEAGUE demo: what is not in it is not in its data either',()=>{
 for(const f of ['Dream','ST','Amiga']){ /* the Apple disk is packed, its data come from the same builder */const text=x=>Buffer.from(un('g3p/G3P-Boxer-'+f+x+'.js')).toString('latin1'),full=text(''),demo=text('-Demo');for(const w of ['BRUNO','MARCUS','GRACE','DANA','SAVE CODE','ENTER CODE','GAME CODE','ABCDEFGHJKLMNPQRSTUVWXYZ23456789']){assert.ok(full.includes(w),f+' '+w);if(w==='ENTER CODE')continue;assert.ok(!demo.includes(w),f+' demo '+w);}
  for(const w of ['THUNDER JOE','CARMEN','SHADOW KING','STEEL EVA','QUICK JIM'])assert.equal(demo.split(w).length,2,'only the name '+w);
  /* a profile starts with twelve letters of the name; behind a bare name there is another one */
  const at=full.indexOf('THUNDER JOE\0'),profile=full.slice(at+12,at+19);assert.ok(demo.slice(demo.indexOf('THUNDER JOE')+12,demo.indexOf('THUNDER JOE')+19)!==profile);}
 for(const f of ['XE','ZX']){const full=Buffer.from(un('g3p/G3P-Boxer-'+f+'.js')).toString('latin1'),demo=Buffer.from(un('g3p/G3P-Boxer-'+f+'-Demo.js')).toString('latin1');for(const w of ['MARCUS','GRACE','SAVE CODE','GAME CODE']){assert.ok(full.includes(w),f+' '+w);assert.ok(!demo.includes(w),f+' demo '+w);}}
});
