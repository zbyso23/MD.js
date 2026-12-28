'use strict';
/* STINY for the C64, Atari XE and ZX Spectrum with the G3P V1: a whole evening on every machine. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),ZX=path.join(__dirname,'../../zx/'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64'))),State=require(O+'m68k/Machine-State.js');
const {C64}=require(O+'c64/C64-Machine.js'),{AtariXE}=require(O+'atari8/XE-Machine.js'),{Spectrum}=require(O+'studio/ZX-Machine.js'),CR=un('c64/C64-ROM.js'),XR=un('atari8/XE-ROM.js'),ZR=new Uint8Array(fs.readFileSync(ZX+'roms/zx48.rom')),env=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(ZX+'vendor/Z80-mdzx.js','utf8'),env);const Z80=vm.runInContext('Z80',env);
const MACHINES={
 C64:{make:g3p=>new C64({basic:CR.subarray(0,8192),kernal:CR.subarray(8192,16384),chars:CR.subarray(16384),g3p}),file:'g3p/G3P-Stiny-C64.js',name:'S.PRG',ram:m=>m.ram,at:0x2f0,fps:18,roms:[CR]},
 XE:{make:g3p=>new AtariXE({os:XR.subarray(0,16384),basic:XR.subarray(16384),g3p}),file:'g3p/G3P-Stiny-XE.js',name:'S.XEX',ram:m=>m.ram,at:0x600,fps:30,roms:[XR]},
 ZX:{make:g3p=>new Spectrum({rom:ZR,Z80,g3p}),file:'g3p/G3P-Stiny-ZX.js',name:'S.TAP',ram:m=>m.mem,at:0x5b00,fps:30,roms:[ZR]}};
for(const [name,q] of Object.entries(MACHINES)){
 const start=(g3p=true)=>{const m=q.make(g3p);m.media(un(q.file),q.name);return m;},p=(m,i)=>q.ram(m)[q.at+i],run=(m,n,f)=>{for(let i=0;i<n;i++){if(f)f(i);m.runFrame();const a=m.takeAudio();if(f&&f.loud)for(const v of a[0].length?a[0]:a)f.loud(Math.abs(v));}};
 test('STINY '+name+': both rooms, every movement, all the time a whole picture, nothing complains',()=>{
  const m=start(),g=m.g3p;let n=0;while(g.stats.frames<4&&n++<1200)run(m,1);assert.ok(n<900,'the title in '+n);run(m,60);assert.equal(p(m,8),1);m.joystick(1,128);run(m,10);m.joystick(1,0);run(m,40);assert.equal(p(m,8),0);
  let seed=5,peak=0,f=g.stats.frames,sum=0,k=0,wins=0,angle=0,angles=0;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;},cameras=new Set(),moves=[new Set(),new Set()];
  const step=i=>{if(i%13===0){const r=rnd(10);m.joystick(1,r<4?rnd(16):r<7?128|rnd(16):r<8?128:0);}assert.equal(g.code,0);cameras.add(p(m,0)*3+p(m,1));{const x=p(m,10)<<24>>24,z=p(m,11)<<24>>24,a=Math.round(Math.atan2(x,z)/2/Math.PI*256)&255;if(!p(m,8)&&Math.abs(x)+Math.abs(z)>9){const e=Math.abs(((p(m,9)-a+384)&255)-128);angle+=e;angles++;}}moves[0].add(p(m,4));moves[1].add(p(m,5));wins=Math.max(wins,p(m,6)+p(m,7));if(i%50===49){sum+=g.stats.frames-f;f=g.stats.frames;k++;}};step.loud=v=>{peak=Math.max(peak,v);};
  run(m,5000,step);assert.ok([...cameras].some(c=>c<3)&&[...cameras].some(c=>c>2)&&cameras.size>=4,[...cameras].join());for(const v of [0,1,2,3,4,5,6,7])assert.ok(moves[0].has(v)||moves[1].has(v),'movement '+v);assert.ok(angles>500&&angle/angles<4,'direction to the other fighter '+angle/angles);assert.ok(wins>=1);assert.ok(sum/k>=q.fps,'pictures a second '+sum/k);assert.ok(peak>.1&&peak<=1,'sound '+peak);
 });
 test('STINY '+name+': two players, snapshot, without the card only a message',()=>{
  const m=start();let n=0;while(m.g3p.stats.frames<4&&n++<1200)run(m,1);run(m,30);const s=JSON.parse(JSON.stringify(State.save(m,{roms:q.roms}))),c=start();State.load(c,s,{roms:q.roms});run(m,40);run(c,40);assert.deepEqual(c.pixels,m.pixels);assert.deepEqual(c.g3p.sram,m.g3p.sram);
  m.joystick(1,8);run(m,8);m.joystick(1,0);run(m,8);m.joystick(1,128);run(m,8);m.joystick(1,0);run(m,150);assert.deepEqual([p(m,8),p(m,2),p(m,3)],[0,120,120]);assert.equal(p(m,5),0,'the second one waits for his player');
  if(name!=='ZX'){m.joystick(0,128);run(m,8);assert.equal(p(m,5),2,'and strikes when told');}
  const e=start(false);run(e,700);assert.ok(new Set(e.pixels).size>=2);assert.equal(p(e,2)===120&&p(e,3)===120,false,'the game does not start');
 });
}
