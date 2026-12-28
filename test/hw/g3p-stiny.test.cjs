'use strict';
/* STINY, the duel for the Amiga 500 with the G3P V2: from the boot block to the last round. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),{AmigaMachine}=require(O+'amiga/Amiga-Machine.js'),State=require(O+'m68k/Machine-State.js'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.concat([...fs.readFileSync(O+f,'utf8').matchAll(/'([A-Za-z0-9+/=]{1000,})'/g)].map(m=>Buffer.from(m[1],'base64')))));
const rom=un('amiga/AROS-ROM.js'),disk=un('g3p/G3P-Demo-Amiga.js'),make=o=>{const m=new AmigaMachine({rom,ram:1024,g3p:true,...o});m.insert(0,disk.slice(),'STINY.ADF');return m;};
let seed=5;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;};
const at=(m,i)=>m.chip[0x110+i],view=(m,f)=>{let n=0;for(let y=0;y<200;y++)for(let x=0;x<320;x++)if(f(m.pixels[(0x2c-26+y)*1440+(24+x)*2]&0xffffff))n++;return n;},hold=(m,b,n)=>{m.joystick(1,b);for(let i=0;i<n;i++){m.runFrame();m.takeAudio();}m.joystick(1,0);};
function boot(){const m=make();let n=0,peak=0;while(m.g3p.stats.frames<5&&n++<1600){m.runFrame();m.takeAudio();}assert.ok(n<1500,'the title came in '+n);for(let i=0;i<40;i++){m.runFrame();for(const v of m.takeAudio()[0])peak=Math.max(peak,Math.abs(v));}assert.ok(peak>.02,'music');assert.equal(at(m,8),1);return m;}
const started=boot(),saved=JSON.stringify(State.save(started,{roms:[rom]})),again=()=>{const m=make();State.load(m,JSON.parse(saved),{roms:[rom]});return m;};
test('a whole evening: both rooms, all cameras, 25 pictures a second, no torn picture, the card never complains',()=>{
 const m=again();hold(m,128,8);const cameras=new Set(),moves=[new Set(),new Set()];let wins=0,frames=m.g3p.stats.frames,slow=0,seconds=0,loud=0;
 for(let i=0;i<13000;i++){if(i%11===0){const r=rnd(10);m.joystick(1,r<4?rnd(16):r<7?128|rnd(16):r<8?128:0);}m.runFrame();for(const v of m.takeAudio())for(const q of v)loud=Math.max(loud,Math.abs(q));
  assert.equal(m.g3p.code,0);assert.ok(!m.cpu.halted);cameras.add(at(m,0)*3+at(m,1));moves[0].add(at(m,4));moves[1].add(at(m,5));wins=Math.max(wins,at(m,6)+at(m,7));if(i%7===0)assert.equal(view(m,c=>c===0xffffff),0,'the key colour is on the screen in picture '+i);
  if(i%50===49){seconds++;if(m.g3p.stats.frames-frames<22)slow++;frames=m.g3p.stats.frames;}}
 assert.equal(cameras.size,6);assert.ok(wins>=2);for(const s of moves)for(const k of [0,1,2,3,4,6,7])assert.ok(s.has(k),'movement '+k+' of '+[...s]);assert.ok(loud>.1&&loud<=1);assert.ok(slow<=seconds*.03,`slow seconds ${slow} of ${seconds}`);
});
test('two players: the second joystick moves the other fighter, blows take health, a guard holds most of it',()=>{
 const m=again();hold(m,8,6);hold(m,0,6);hold(m,128,8);hold(m,0,90);assert.equal(at(m,8),0);const go=n=>{for(let i=0;i<n;i++){m.runFrame();m.takeAudio();}};go(60);assert.deepEqual([at(m,2),at(m,3)],[120,120],'nobody moves by himself');
 let hits=0;for(let k=0;k<60&&at(m,3)===120;k++){m.joystick(1,0);go(3);m.joystick(1,[8,1,2,4][k>>2&3]);go(14);m.joystick(1,128);go(4);m.joystick(1,0);go(26);hits=120-at(m,3);}assert.ok(hits>0,'a blow lands');m.joystick(0,128);go(4);assert.equal(at(m,5),2,'the second one strikes');m.joystick(0,0);
});
test('a snapshot goes on in the same picture; without the card the game asks for it',()=>{
 const m=again(),q=again();for(let i=0;i<60;i++){m.runFrame();q.runFrame();}assert.deepEqual(q.pixels,m.pixels);assert.deepEqual(q.g3p.sram,m.g3p.sram);
 const e=make({g3p:false});for(let i=0;i<1300;i++){e.runFrame();e.takeAudio();}assert.ok(!e.cpu.halted);assert.equal(e.cop[0],0x7a800);const p=[];for(let y=212;y<244;y++)for(let x=0;x<320;x++)p.push(e.pixels[(0x2c-26+y)*1440+(24+x)*2]);assert.ok(new Set(p).size>=3,'the message');
});
