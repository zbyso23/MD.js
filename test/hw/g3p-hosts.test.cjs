'use strict';
/* G3P inside the machines: bus, transfer, demo. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64'))),{assemble}=require(O+'m6502/MD-A65.js'),State=require(O+'m68k/Machine-State.js');
const run=(m,n)=>{for(let i=0;i<n;i++){m.runFrame();m.takeAudio();}};
const SCENE=' .byte 1,1,0,2,6,1,1,1,2,4,42,2,6,2,0,3,3,1,0,3,9\n .word 12,12,100,60\n .byte 1,4,7\n .word 64,18,70\n .byte 2,6,13\n .word 34,72,64,26,96,72\n .byte 2,15,0\n';
/* every scene draws, changes, and keeps its speed; the picture the video chip shows is the one the card has */
function demo(m,{frames,scene,floor}){const seen=new Set(),speeds=[];let f=m.g3p.stats.frames,k=0,s0=scene(m);for(let i=0;i<frames;i++){run(m,1);k++;const s=scene(m);if(s!==s0){if(k>300)speeds[s0]=(m.g3p.stats.frames-f)/k*50;f=m.g3p.stats.frames;k=0;s0=s;}seen.add(s);assert.equal(m.g3p.code,0);}
 assert.equal(seen.size,4);for(let s=0;s<4;s++)assert.ok(speeds[s]>=floor[s],`scene ${s}: ${speeds[s]} fps`);return speeds;}
const {C64,CLOCK}=require(O+'c64/C64-Machine.js'),rom=un('c64/C64-ROM.js'),c64=o=>new C64({basic:rom.subarray(0,8192),kernal:rom.subarray(8192,16384),chars:rom.subarray(16384),g3p:true,...o});
const BUS=`*=$c000
 sei
 lda $de04
 sta $c800
 lda #1
 sta $de02
 lda #2
 sta $de03
 ldx #0
s: lda scene,x
 sta $de01
 inx
 cpx #end-scene
 bne s
w: lda $de00
 bmi x
 and #4
 beq w
 inc $c801
x: jmp x
scene:${SCENE}end:`;
test('C64: the scene of the specification comes through the port to the bitmap, only there, and the processor stands meanwhile',()=>{
 const m=c64();run(m,120);m.ram[0xc801]=0;const p=assemble(BUS);m.ram.set(p.image,0xc000);const before=m.ram.slice();m.cpu.pc=0xc000;let longest=0;const c=m.cpu;for(let i=0;i<20000&&!m.ram[0xc801];i++){const t=m.cycles;c.step();longest=Math.max(longest,m.cycles-t);}
 assert.equal(m.ram[0xc800],0x50);assert.equal(m.ram[0xc801],1);assert.ok(longest>=8000&&longest<9200,'cycles '+longest);for(let i=0;i<8000;i++)assert.equal(m.ram[0x2000+i],m.g3p.sram[0x4000+i]);
 for(let a=0x200;a<65536;a++)if(a<0x2000||a>=0x3f40&&(a<0xc800||a>0xc801))assert.equal(m.ram[a],before[a],a.toString(16));assert.equal(m.g3p.stats.bytes,8000);
});
test('C64: the port is empty without the card, a cartridge does not fit beside it, the raster keeps running through a transfer',()=>{
 const n=c64({g3p:false});assert.equal(n.g3p,null);n.bus=0x77;assert.equal(n.ioRead(0xde04),0x77);const m=c64();assert.throws(()=>m.media(new Uint8Array(8192),'x.bin'),/G3P/);run(m,10);const at=()=>m.vic.frames*312*63+m.vic.line*63+m.vic.cycle,a=at(),c=m.cycles;m.g3p.transfer();m.read(0x1000);assert.equal(at()-a,m.cycles-c);assert.ok(m.cycles-c>8000);
});
test('C64: the demo, its four scenes and speed; a snapshot goes on in the same place',()=>{
 const m=c64();m.media(un('g3p/G3P-Demo-C64.js'),'G3P.PRG');run(m,80);const speeds=demo(m,{frames:3700,scene:m=>m.ram[0x83],floor:[45,25,17,25]});assert.ok(new Set(m.pixels).size>=4);
 const s=JSON.parse(JSON.stringify(State.save(m,{roms:[rom]}))),q=c64();q.media(un('g3p/G3P-Demo-C64.js'),'G3P.PRG');State.load(q,s,{roms:[rom]});run(m,30);run(q,30);assert.deepEqual(q.ram,m.ram);assert.deepEqual(q.pixels,m.pixels);assert.deepEqual(q.g3p.sram,m.g3p.sram);
 const e=c64({g3p:false});e.media(un('g3p/G3P-Demo-C64.js'),'G3P.PRG');run(e,120);assert.ok(e.ready(),'without the card it says so and returns to BASIC');assert.equal(e.ram[0x400+12*40+4],11);
});
