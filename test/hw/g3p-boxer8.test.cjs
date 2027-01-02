'use strict';
/* BOXER LEAGUE for the C64, Atari XE and ZX Spectrum with the G3P V1: a career with a robot on the stick, the replay, the winner, the code. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
/* long playthroughs run only with FULL=1 (node tools/games.cjs test <game> --full): after a large change */
const long=(name,fn)=>test(name,{skip:process.env.FULL?false:'jen s --full'},fn);
const O=path.join(__dirname,'../../optional/'),ZX=path.join(__dirname,'../../zx/'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64'))),State=require(O+'m68k/Machine-State.js');
const {C64}=require(O+'c64/C64-Machine.js'),{AtariXE}=require(O+'atari8/XE-Machine.js'),{Spectrum}=require(O+'studio/ZX-Machine.js'),CR=un('c64/C64-ROM.js'),XR=un('atari8/XE-ROM.js'),ZR=new Uint8Array(fs.readFileSync(ZX+'roms/zx48.rom')),env=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(ZX+'vendor/Z80-mdzx.js','utf8'),env);const Z80=vm.runInContext('Z80',env);
const MACHINES={
 C64:{make:g3p=>new C64({basic:CR.subarray(0,8192),kernal:CR.subarray(8192,16384),chars:CR.subarray(16384),g3p}),file:'g3p/G3P-Boxer-C64.js',name:'B.PRG',ram:m=>m.ram,at:0x2f0,fps:10,roms:[CR]},
 XE:{make:g3p=>new AtariXE({os:XR.subarray(0,16384),basic:XR.subarray(16384),g3p}),file:'g3p/G3P-Boxer-XE.js',name:'B.XEX',ram:m=>m.ram,at:0x600,fps:16,roms:[XR]},
 ZX:{make:g3p=>new Spectrum({rom:ZR,Z80,g3p}),file:'g3p/G3P-Boxer-ZX.js',name:'B.TAP',ram:m=>m.mem,at:0x5b00,fps:17,roms:[ZR]}};
const F=128,UP=1,DOWN=2,TITLE=0,SELECT=1,LADDER=2,GYM=3,VERSUS=4,BOUT=5,CORNER=6,WINNER=7,REPLAY=8,CODE=9;let shared=null;
for(const [name,q] of Object.entries(MACHINES)){
 const start=(g3p=true)=>{const m=q.make(g3p);m.media(un(q.file),q.name);return m;},p=(m,i)=>q.ram(m)[q.at+i],peak={v:0},run=(m,n)=>{for(let i=0;i<n;i++){m.runFrame();const a=m.takeAudio();for(const v of a[0].length?a[0]:a)peak.v=Math.max(peak.v,Math.abs(v));if(m.g3p)assert.equal(m.g3p.code,0,'the card complains');}},press=(m,v,n=7)=>{m.joystick(1,v);run(m,n);m.joystick(1,0);run(m,n);},until=(m,s,n=900)=>{let i=0;while(p(m,0)!==s&&i++<n)run(m,1);assert.equal(p(m,0),s);},title=m=>{let n=0;while(m.g3p.stats.frames<4&&n++<1500)run(m,1);assert.ok(n<1200,'the title in '+n);run(m,40);};
 long('BOXER LEAGUE '+name+': gym, bouts, the referee, a replay, the winner and a code',()=>{
  const m=start(),g=m.g3p;let seed=7;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;};title(m);press(m,F);until(m,SELECT);press(m,8);run(m,20);press(m,F);until(m,LADDER);run(m,20);press(m,F);until(m,GYM);run(m,40);
  const before=[11,12,13,14].reduce((a,i)=>a+p(m,i),0);press(m,F);for(let i=0;i<6;i++){run(m,14);press(m,F);}run(m,130);assert.equal(p(m,10),1,'one training is gone');press(m,DOWN);until(m,LADDER);run(m,20);assert.ok([11,12,13,14].reduce((a,i)=>a+p(m,i),0)>=before);
  let replay=0,won=0,moves=new Set(),bouts=0,pictures=0,frames=0;const phases=new Set(),again=new Set();press(m,UP);
  for(;bouts<4&&!(replay&&won);bouts++){press(m,F);until(m,VERSUS);run(m,40);press(m,F);until(m,BOUT);let i=0;while(p(m,0)!==WINNER&&i++<16000){const s=p(m,0);if(s===BOUT){if(p(m,1)===1){const f=g.stats.frames;run(m,1);pictures+=g.stats.frames-f;frames++;}else run(m,1);phases.add(p(m,1));moves.add(p(m,5)).add(p(m,6));if(i%8===0)m.joystick(1,p(m,1)===2?(i&8?F:0):rnd(10)<6?F|[0,1,4,8,2][rnd(5)]:UP);}else if(s===CORNER)press(m,i&1?F:0);else if(s===REPLAY){m.joystick(1,0);again.add(p(m,1));run(m,1);}else run(m,1);}
   assert.equal(p(m,0),WINNER);if(again.has(2)&&again.has(4))replay=1;m.joystick(1,0);won|=p(m,8)===0;let flashes=0,last=0;for(let i=0;i<250;i++){run(m,1);const c=m.pixels[name==='C64'?m.width*45+50:200]&0xffffff,on=c!==0;if(on&&!last)flashes++;last=on;}assert.ok(flashes>=3&&flashes<=15,'flashes in five seconds '+flashes);press(m,F);until(m,LADDER);run(m,20);if(p(m,10)===2){press(m,UP);}}
  assert.ok(won,'a win');assert.ok(replay,'the replay shows the fall');assert.equal(p(m,7)<5,true,'up the ladder');assert.ok(phases.has(2)&&moves.size>=12,'movements '+moves.size);const fps=pictures/frames*50;assert.ok(fps>=q.fps,'pictures a second '+fps);assert.ok(peak.v>.05&&peak.v<=1,'sound '+peak.v);
  press(m,DOWN);press(m,DOWN);press(m,F);until(m,CODE);const code=Array.from({length:11},(_,i)=>p(m,32+i));shared=shared||{code,rank:p(m,7),stats:[11,12,13,14].map(i=>p(m,i))};
 });
 test('BOXER LEAGUE '+name+': a code from another machine, snapshot, without the card only a message',()=>{
  const m=start();title(m);press(m,DOWN);press(m,DOWN);press(m,F);until(m,10);for(const [i,c] of (shared||{code:[]}).code.entries()){for(let k=0;k<Math.min(c,32-c);k++)press(m,c<=16?UP:DOWN,5);press(m,F,5);void i;}if(shared){until(m,LADDER);run(m,10);assert.equal(p(m,7),shared.rank);assert.deepEqual([11,12,13,14].map(i=>p(m,i)),shared.stats);}
  const s=JSON.parse(JSON.stringify(State.save(m,{roms:q.roms}))),c=start();State.load(c,s,{roms:q.roms});run(m,40);run(c,40);assert.deepEqual(c.pixels,m.pixels);assert.deepEqual(c.g3p.sram,m.g3p.sram);
  const e=start(false);run(e,900);assert.ok(new Set(e.pixels).size>=2);assert.notEqual(p(e,14),2,'the game does not start');
 });
}
test('BOXER LEAGUE ZX: the loading picture grows from the centre, colours come from the edges',()=>{
 const q=MACHINES.ZX,m=q.make(true);m.media(un(q.file),q.name);const M=m.mem,cell=(r,c)=>{let v=0;for(let y=0;y<8;y++)v|=M[0x4000|(r&24)<<8|y<<8|(r&7)<<5|c];return v;},attr=(r,c)=>M[0x5800+r*32+c];let centre=-1,edge=-1,colourEdge=-1,colourCentre=-1;
 for(let i=0;i<700;i++){m.runFrame();m.takeAudio();if(M[0x5800]!==7&&colourEdge<0&&centre<0)continue;if(centre<0&&cell(11,16)&&attr(11,16)===7)centre=i;if(centre>=0&&edge<0&&cell(23,2))edge=i;if(edge>=0&&colourEdge<0&&attr(23,1)!==7)colourEdge=i;if(edge>=0&&colourCentre<0&&attr(11,16)!==7)colourCentre=i;if(colourCentre>=0)break;}
 assert.ok(centre>0&&centre+20<edge&&edge<colourEdge&&colourEdge+20<colourCentre,[centre,edge,colourEdge,colourCentre].join());
});
