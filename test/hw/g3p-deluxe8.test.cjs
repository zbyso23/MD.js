'use strict';
/* SERPENTINE DELUXE for the C64, Atari XE and ZX Spectrum with the G3P V1: tracks, a robot at the wheel, bad driving. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
/* long playthroughs run only with FULL=1 (node tools/games.cjs test <game> --full): after a large change */
const long=(name,fn)=>test(name,{skip:process.env.FULL?false:'jen s --full'},fn);
const O=path.join(__dirname,'../../optional/'),ZX=path.join(__dirname,'../../zx/'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64'))),State=require(O+'m68k/Machine-State.js'),K=require(O+'g3p/demo/deluxe8/track.cjs');
const {C64}=require(O+'c64/C64-Machine.js'),{AtariXE}=require(O+'atari8/XE-Machine.js'),{Spectrum}=require(O+'studio/ZX-Machine.js'),CR=un('c64/C64-ROM.js'),XR=un('atari8/XE-ROM.js'),ZR=new Uint8Array(fs.readFileSync(ZX+'roms/zx48.rom')),env=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(ZX+'vendor/Z80-mdzx.js','utf8'),env);const Z80=vm.runInContext('Z80',env);
const MACHINES={
 C64:{make:g3p=>new C64({basic:CR.subarray(0,8192),kernal:CR.subarray(8192,16384),chars:CR.subarray(16384),g3p}),file:'g3p/G3P-Deluxe-C64.js',name:'D.PRG',ram:m=>m.ram,at:0x2f0,fps:10,roms:[CR]},
 XE:{make:g3p=>new AtariXE({os:XR.subarray(0,16384),basic:XR.subarray(16384),g3p}),file:'g3p/G3P-Deluxe-XE.js',name:'D.XEX',ram:m=>m.ram,at:0x600,fps:15,roms:[XR]},
 ZX:{make:g3p=>new Spectrum({rom:ZR,Z80,g3p}),file:'g3p/G3P-Deluxe-ZX.js',name:'D.TAP',ram:m=>m.mem,at:0x5b00,fps:14,roms:[ZR]}};
const tracks=[0,1,2].map(n=>K.track(n)),s8=v=>v<<24>>24;
test('SERPENTINE DELUXE 8: tracks close, bend gently, have their tricks, places to start again and an order of drawing',()=>{
 tracks.forEach((t,n)=>{const {S,N}=t;assert.ok(N<199);for(let i=0;i<N;i++){const a=S[i],b=S[(i+1)%N];assert.ok(Math.abs(Math.hypot(...K.T.add(b.p,a.p,-1))-5)<.9,'step '+i);assert.ok(K.T.dot(a.f,b.f)>.8&&K.T.dot(a.d,b.d)>.8,'joint '+n+'/'+i);assert.ok(Math.abs(a.kl)<.03);assert.ok(t.order[i].includes((i+1)%N)&&t.order[i].length<=18);}
  const runs=k=>S.filter((s,i)=>s.kind===k&&S[(i-1+N)%N].kind!==k).length;assert.deepEqual([runs('gap'),runs('loop'),runs('rail')],[[1,1,0],[1,1,1],[1,2,1]][n]);assert.ok(t.safe.length>=4);});
});
for(const [name,q] of Object.entries(MACHINES)){
 const start=(g3p=true)=>{const m=q.make(g3p);m.media(un(q.file),q.name);return m;},p=(m,i)=>q.ram(m)[q.at+i],peak={v:0},run=(m,n)=>{for(let i=0;i<n;i++){m.runFrame();const a=m.takeAudio();for(const v of a[0].length?a[0]:a)peak.v=Math.max(peak.v,Math.abs(v));}},title=m=>{let n=0;while(p(m,0)!==9&&n++<2500){run(m,1);assert.equal(m.g3p.code,0);}assert.ok(n<2400,'the title');run(m,40);},press=(m,j)=>{m.joystick(1,j);run(m,10);m.joystick(1,0);run(m,14);};
 for(const n of name==='C64'?[1]:name==='XE'?[2]:[0])test('SERPENTINE DELUXE '+name+': four laps of '+tracks[n].name+' with every trick',()=>{
  const m=start(),g=m.g3p,{S,N,speed}=tracks[n];title(m);for(let i=0;i<n;i++)press(m,8);press(m,128);let w=0;while(p(m,0)!==0&&w++<1500)run(m,1);assert.equal(p(m,0),0,'the grid');assert.equal(p(m,1),n);
  let k=0,air=0,f=g.stats.frames;const old=[],been=new Set();while(p(m,0)<2&&k++<9000){const c=p(m,7),x0=s8(p(m,8))/8,x=x0+Math.max(-3,Math.min(3,(x0-(old[old.length-6]??x0))*2)),v=p(m,4)*.488,l=speed[(c+1)%N]*.92,want=S[(c+3)%N].kl*18;let j=v<l?128:v>l+3?2:0;if(x<want-.4)j|=8;else if(x>want+.4)j|=4;if(p(m,10))j=k&16?128:0;old.push(x0);m.joystick(1,j);run(m,1);assert.equal(g.code,0);air+=p(m,5);been.add(S[c].kind);}
  assert.equal(p(m,0),2,'the finish');assert.equal(p(m,3),5);assert.ok(p(m,6)<=3,'crashes '+p(m,6));assert.ok(p(m,2)<=4,'place '+p(m,2));assert.ok(air>40,'flies '+air);assert.ok(been.has('loop')&&been.has('gap'));const fps=(g.stats.frames-f)/k*50;assert.ok(fps>=q.fps,'pictures a second '+fps);assert.ok(peak.v>.05&&peak.v<=1);
 });
 long('SERPENTINE DELUXE '+name+': too slow for the loop, again or the menu, colours, snapshot, without the card only a message',()=>{
  const m=start(),{S}=tracks[0];title(m);press(m,1);assert.equal(p(m,12),1,'another colour');press(m,128);assert.equal(p(m,0),0);let n=0;while(p(m,6)<1&&n++<4000){const v=p(m,4)*.488,x=s8(p(m,8))/8;m.joystick(1,p(m,0)!==1?0:(v<11?128:v>13?2:0)|(x<-.4?8:x>.4?4:0));run(m,1);}assert.equal(p(m,6),1);const at=p(m,7);assert.equal(S[at].kind,'loop','fell from the loop');
  m.joystick(1,0);n=0;while(!p(m,10)&&n++<300)run(m,1);assert.equal(p(m,10),1,'again or the menu');run(m,40);press(m,128);run(m,20);assert.equal(p(m,9),0);assert.ok(p(m,7)<at,'a new run-up');
  const s=JSON.parse(JSON.stringify(State.save(m,{roms:q.roms}))),c=start();State.load(c,s,{roms:q.roms});m.joystick(1,128);c.joystick(1,128);run(m,40);run(c,40);assert.deepEqual(c.pixels,m.pixels);assert.deepEqual(c.g3p.sram,m.g3p.sram);
  n=0;while(p(m,10)<1&&n++<6000){const v=p(m,4)*.488,x=s8(p(m,8))/8;m.joystick(1,(v<11?128:v>13?2:0)|(x<-.4?8:x>.4?4:0));run(m,1);}m.joystick(1,0);run(m,40);press(m,8);press(m,128);run(m,40);assert.equal(p(m,0),9,'the menu');
  const e=start(false);run(e,700);assert.ok(new Set(e.pixels).size>=2);assert.notEqual(p(e,0),9,'the game does not start');
 });
}
