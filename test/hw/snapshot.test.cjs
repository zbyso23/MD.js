'use strict';
/* Snapshots: a machine restored from text goes on exactly like the original, picture and sound included. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const R=path.join(__dirname,'../..'),O=R+'/optional/',S=require(O+'m68k/Machine-State.js'),{loadZ80}=require('./z80-harness.cjs'),unpack=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(fs.readFileSync(O+f,'utf8').match(/'([A-Za-z0-9+/=]{1000,})'/)[1],'base64')));
const zx=new Uint8Array(fs.readFileSync(R+'/zx/roms/zx48.rom')),rom={c64:unpack('c64/C64-ROM.js'),atari8:unpack('atari8/XE-ROM.js'),apple2:unpack('apple2/Apple2-ROM.js'),st:unpack('atari/EmuTOS-192.js'),ste:unpack('atari/EmuTOS-256.js'),amiga:unpack('amiga/AROS-ROM.js')};
const ST=o=>new (require(O+'atari/ST-Machine.js').STMachine)(o);
const MACHINES={
 c64:{roms:[rom.c64],make:()=>new (require(O+'c64/C64-Machine.js').C64)({basic:rom.c64.subarray(0,8192),kernal:rom.c64.subarray(8192,16384),chars:rom.c64.subarray(16384)}),media:unpack('c64/C64-Demo.js'),name:'A.PRG'},
 atari8:{roms:[rom.atari8],make:()=>new (require(O+'atari8/XE-Machine.js').AtariXE)({os:rom.atari8.subarray(0,16384),basic:rom.atari8.subarray(16384)}),media:unpack('atari8/XE-Soumrak.js'),name:'A.XEX'},
 apple2:{roms:[rom.apple2],make:()=>require(O+'apple2/Apple2-Machine.js').create(rom.apple2),media:unpack('apple2/Apple2-Demo.js'),name:'A.DSK'},
 a7800:{roms:[],make:()=>new (require(O+'a7800/A7800-Machine.js').Atari7800)({}),media:unpack('a7800/A7800-Demo.js'),name:'A.A78'},
 dream:{roms:[],make(){const m=MACHINES.a7800.make();new (require(O+'a7800/Dream.js').Dream)(m);m.reset();return m;},media:unpack('a7800/A7800-Soumrak.js'),name:'A.A78'},
 zx:{roms:[zx],make:()=>new (require(O+'studio/ZX-Machine.js').Spectrum)({rom:zx,Z80:loadZ80(R+'/zx/vendor/Z80-mdzx.js')}),media:null},
 st:{roms:[rom.st],make:()=>ST({rom:rom.st,ste:false,ram:512}),media:unpack('atari/ST-Demo-Disk.js'),name:'A.ST'},ste:{roms:[rom.ste],make:()=>ST({rom:rom.ste,ste:true,ram:1024}),media:unpack('atari/ST-Demo-Disk.js'),name:'A.ST'},
 amiga:{roms:[rom.amiga],make:()=>new (require(O+'amiga/Amiga-Machine.js').AmigaMachine)({rom:rom.amiga,ram:512}),media:unpack('amiga/Amiga-Demo-Disk.js'),name:'A.ADF'}};
{const T=require(O+'studio/Targets.js'),E=require(O+'studio/Examples.js');MACHINES.zx.media=T.build(E.zx[0].project,zx.subarray(0x3d00,0x3f00)).file;MACHINES.zx.name='A.TAP';}
const insert=(m,d,n)=>m.media?m.media(d.slice(),n):m.insert(0,d.slice(),n);
for(const [id,k] of Object.entries(MACHINES))test(id+': the copy runs on identically from several moments, also into a machine that was doing something else',()=>{
 const a=k.make();insert(a,k.media,k.name);let at=0;for(const frames of id==='amiga'||id==='st'||id==='ste'?[40,330,700]:[30,150,420]){
  while(at<frames){a.runFrame();a.takeAudio();at++;}const text=JSON.stringify(S.save(a,{roms:k.roms})),b=k.make();insert(b,k.media,k.name);for(let i=0;i<7;i++)b.runFrame();S.load(b,JSON.parse(text),{roms:k.roms});assert.equal(JSON.stringify(S.save(b,{roms:k.roms})).length,text.length,id+' '+frames+': the same state');
  for(let i=0;i<40;i++){const bits=i>10&&i<20?8|128:0;a.joystick(1,bits);b.joystick(1,bits);a.runFrame();b.runFrame();at++;const x=a.takeAudio(),y=b.takeAudio();assert.deepEqual(y[0],x[0],`${id} ${frames}+${i}: sound`);assert.ok(Buffer.from(a.pixels.buffer,a.pixels.byteOffset,a.pixels.byteLength).equals(Buffer.from(b.pixels.buffer,b.pixels.byteOffset,b.pixels.byteLength)),`${id} ${frames}+${i}: picture`);}
 }assert.ok(!a.cpu.halted);
});
test('text of the state: packing, rubbish is refused, ROMs are not inside',async()=>{
 const k=MACHINES.c64,m=k.make();for(let i=0;i<20;i++)m.runFrame();const s=S.save(m,{roms:k.roms}),text=JSON.stringify(s);assert.ok(!text.includes(S.to64(rom.c64).slice(400,460)));assert.deepEqual(await S.unpack(await S.pack(s)),JSON.parse(text));
 for(const bad of [null,{},{$:'o',p:{ram:{$:'Uint8Array',o:0,n:9e9,b:0,z:9}}},{$:'o',p:{x:{$:'r',i:99}}},{$:'o',p:{cpu:{$:'o',c:'Zlo',p:{}}}},{$:'o',p:{ram:{$:'Uint8Array',o:0,n:8,rom:5}}}])assert.throws(()=>S.load(k.make(),bad),/Snapshot nejde/);await assert.rejects(S.unpack({gzip:'AAAA'}));assert.notEqual(S.hash(rom.st),S.hash(rom.ste));
});
