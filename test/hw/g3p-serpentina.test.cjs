'use strict';
/* SERPENTINA for the C64, Atari XE and ZX Spectrum with the G3P V1: a robot drives by what the program tells about itself. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
/* long playthroughs run only with FULL=1 (node tools/games.cjs test <game> --full): after a large change */
const long=(name,fn)=>test(name,{skip:process.env.FULL?false:'jen s --full'},fn);
const O=path.join(__dirname,'../../optional/'),ZX=path.join(__dirname,'../../zx/'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64'))),State=require(O+'m68k/Machine-State.js'),D=require(O+'g3p/demo/serpentina/data.cjs');
const {C64}=require(O+'c64/C64-Machine.js'),{AtariXE}=require(O+'atari8/XE-Machine.js'),{Spectrum}=require(O+'studio/ZX-Machine.js'),CR=un('c64/C64-ROM.js'),XR=un('atari8/XE-ROM.js'),ZR=new Uint8Array(fs.readFileSync(ZX+'roms/zx48.rom')),env=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(ZX+'vendor/Z80-mdzx.js','utf8'),env);const Z80=vm.runInContext('Z80',env);
const MACHINES={
 C64:{make:g3p=>new C64({basic:CR.subarray(0,8192),kernal:CR.subarray(8192,16384),chars:CR.subarray(16384),g3p}),file:'g3p/G3P-Serpentina-C64.js',name:'S.PRG',ram:m=>m.ram,at:0x2f0,fps:13,roms:[CR]},
 XE:{make:g3p=>new AtariXE({os:XR.subarray(0,16384),basic:XR.subarray(16384),g3p}),file:'g3p/G3P-Serpentina-XE.js',name:'S.XEX',ram:m=>m.ram,at:0x600,fps:20,roms:[XR]},
 ZX:{make:g3p=>new Spectrum({rom:ZR,Z80,g3p}),file:'g3p/G3P-Serpentina-ZX.js',name:'S.TAP',ram:m=>m.mem,at:0x5b00,fps:15,roms:[ZR]}};
test('SERPENTINA tracks: whole laps, gentle joins, scenery beside the road',()=>{
 for(let n=0;n<4;n++){const t=D.track(n);assert.equal(t.curve.length,240);for(let i=0;i<240;i++){assert.ok(Math.abs(t.curve[i])<=17&&Math.abs(t.slope[i])<=60);assert.ok(Math.abs(t.curve[i]-t.curve[(i+1)%240])<=9,'curve '+n+'/'+i);assert.ok(t.things[i]<D.SCENERY.length);}assert.equal(t.things[2],D.T.gate);assert.ok(Math.abs(t.curve[0])<4);}
 for(let i=2;i<D.SCENERY.length;i++)assert.ok(Math.abs(D.WHERE[i])>5.3);
});
for(const [name,q] of Object.entries(MACHINES)){
 const start=(g3p=true)=>{const m=q.make(g3p);m.media(un(q.file),q.name);return m;},p=(m,i)=>q.ram(m)[q.at+i],peak={v:0},run=(m,n,f)=>{for(let i=0;i<n;i++){if(f)f(i);m.runFrame();const a=m.takeAudio();for(const v of a[0].length?a[0]:a)peak.v=Math.max(peak.v,Math.abs(v));}},title=m=>{let n=0;while(m.g3p.stats.frames<4&&n++<900)run(m,1);assert.ok(n<700,'the title in '+n);run(m,40);assert.equal(p(m,0),9);},press=(m,j)=>{m.joystick(1,j);run(m,12);m.joystick(1,0);run(m,30);};
 test('SERPENTINA '+name+': four laps with a robot at the wheel',()=>{
  const m=start(),g=m.g3p;title(m);press(m,128);assert.equal(p(m,0),0);const T=D.track(0);let f=g.stats.frames,first=0,top=0,away=0,k=0,bad=0,laps=new Set(),before=null;
  while(p(m,0)<2&&k<7000){const x=(p(m,8)<<24>>24)/8,c=T.curve[(p(m,7)+3)%240],want=c*.12;let j=128;if(x<want-.4)j|=8;else if(x>want+.4)j|=4;if(Math.abs(c)>11&&p(m,4)>104)j=j&~128|2;m.joystick(1,j);run(m,1);assert.equal(g.code,0);if(p(m,0)===1&&!first)first=k;top=Math.max(top,p(m,4));away+=p(m,5);laps.add(p(m,3));k++;
   if(k%60===0){let same=0;const a=m.pixels;if(before)for(let i=0;i<a.length;i+=7)if(a[i]===before[i])same++;if(before&&same<a.length/7*.3)bad++;before=a.slice();}}
  assert.equal(p(m,0),2,'the finish');assert.ok(first>100&&first<400);assert.ok(k<6500);assert.deepEqual([...laps],[0,1,2,3,4,5]);assert.ok(top>110&&top<=118,'speed '+top);assert.equal(away,0,'the robot stays on the road');assert.ok(p(m,2)<=7,'place '+p(m,2));assert.equal(bad,0,'the picture never jumps');
  const fps=(g.stats.frames-f)/k*50;assert.ok(fps>=q.fps,'pictures a second '+fps);assert.ok(peak.v>.05&&peak.v<=1,'sound '+peak.v);
 });
 long('SERPENTINA '+name+': other tracks, the grass, snapshot, without the card only a message',()=>{
  const m=start();title(m);press(m,4);press(m,128);assert.deepEqual([p(m,0),p(m,1)],[0,3],'the night is the last one');m.joystick(1,128);let n=0;while(p(m,0)<1&&n++<400)run(m,1);run(m,150);assert.ok(p(m,4)>50);const s=JSON.parse(JSON.stringify(State.save(m,{roms:q.roms}))),c=start();State.load(c,s,{roms:q.roms});m.joystick(1,128);c.joystick(1,128);run(m,40);run(c,40);assert.deepEqual(c.pixels,m.pixels);assert.deepEqual(c.g3p.sram,m.g3p.sram);
  m.joystick(1,136);let off=0,speed=0;for(let i=0;i<250;i++){run(m,1);if(p(m,5))off++;speed=p(m,4);assert.equal(m.g3p.code,0);}assert.ok(off>50,'on the grass '+off);assert.ok(speed<60,'and slow '+speed);
  const e=start(false);run(e,700);assert.ok(new Set(e.pixels).size>=2);assert.notEqual(p(e,0),9,'the game does not start');
 });
}
