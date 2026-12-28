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
/* --- ZX Spectrum, both cores */
const fs=require('node:fs'),vm=require('node:vm'),ZX=path.join(__dirname,'../../zx/'),ROM=new Uint8Array(fs.readFileSync(ZX+'roms/zx48.rom')),{Spectrum}=require(O+'studio/ZX-Machine.js'),AZ=require(O+'m6502/MD-AZ80.js'),H=require(O+'g3p/G3P-Hosts.js'),{G3P}=require(O+'g3p/G3P-Core.js');
const zenv=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(ZX+'vendor/Z80-mdzx.js','utf8'),zenv);const Z80=vm.runInContext('Z80',zenv),zx=o=>new Spectrum({rom:ROM,Z80,g3p:true,...o});
const ZBUS=`        org $8000
        di
        ld bc,$d4bf
        in a,(c)
        ld ($9000),a
        ld bc,$d2bf
        ld a,1
        out (c),a
        ld hl,scene
        ld bc,(end-scene)*256+$7f
        otir
        ei
w:      ld bc,$d0bf
        in a,(c)
        and 4
        jr z,w
        di
        halt
scene:${SCENE}end:`;
const expected=m=>{const g=new G3P({host:'zx',hostClock:1e6});for(const b of AZ.assemble(ZBUS).image.slice(-56))g.write(1,b);g.run(1e9);return g.sram.subarray(0x4000,0x5b00);};
test('ZX in the studio: OTIR feeds the card, the transfer fills the screen, holds the bus only for a while and loses no interrupt',()=>{
 const m=zx();for(let i=0;i<150;i++)m.runFrame();const p=AZ.assemble(ZBUS);m.mem.set(p.image,0x8000);const s=m.core.getState();s.pc=0x8000;s.sp=0x7f00;s.halted=false;m.core.setState(s);const clock=()=>m.frames*69888+m.t;let max=0,irq=0;const intr=m.core.interrupt;m.core.interrupt=(...a)=>{irq++;return intr.apply(m.core,a);};const f0=m.frames;
 for(let i=0;i<200000&&!m.core.is_halted();i++){const t=clock();m.cpu.step();max=Math.max(max,clock()-t);}assert.ok(m.core.is_halted());assert.equal(m.mem[0x9000],0x50);assert.deepEqual(m.mem.slice(0x4000,0x5b00),expected());assert.ok(max<1536*3*2.2,'longest hold '+max);assert.equal(irq,m.frames-f0);
 const n=zx({g3p:false});assert.equal(n.input(0xd4bf),255);
});
test('ZX: a transfer started by the interrupt is done before the beam needs it',()=>{const g=new G3P({host:'zx',hostClock:3500000});g.transfer();let t=300,late=0;for(let k=0;k<200&&g.dmaLeft;k++){t=H.zxTransfer(g,0,t,(a,v,t)=>{const row=a<0x5800?(a>>8&0x18|a>>5&7):a-0x5800>>5;if(t>(64+row*8)*224)late++;});t+=50;}assert.equal(g.dmaLeft,0);assert.equal(late,0);assert.ok(t<34000,'T '+t);});
test('ZX in the studio: the demo, its scenes and speed',()=>{const m=zx();m.media(un('g3p/G3P-Demo-ZX.js'));run(m,260);assert.ok(m.g3p.stats.frames>5);const at=require(O+'g3p/demo/build.cjs').zx().symbols.get('scene');demo(m,{frames:3700,scene:m=>m.mem[at],floor:[45,30,24,30]});assert.ok(new Set(m.pixels).size>=6);});
test('MinZX of the ZX page: the same picture through the same port, the card can be unplugged, its state survives',()=>{
 const node=()=>({connect(){},disconnect(){},frequency:{setValueAtTime(){}},Q:{}}),ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>o[k]??(()=>{}),set:()=>true}),canvas={width:0,height:0,getContext:()=>ctx,addEventListener(){}};class AudioContext{constructor(){this.sampleRate=44100;}createScriptProcessor(){return node();}createBiquadFilter(){return node();}resume(){}}
 const window={AudioContext},g=vm.createContext({window,document:{getElementById:()=>canvas},console:{log(){},warn(){}},requestAnimationFrame:()=>1,Uint8Array,Uint8ClampedArray,Uint32Array,Float32Array,setTimeout});for(const f of ['Z80-mdzx.js','utils.js','MinZX-mdzx.js','ZXScreen.js','ZXKeyboard.js','ZXSound.js'])vm.runInContext(fs.readFileSync(ZX+'vendor/'+f,'utf8'),g);
 const m=vm.runInContext('new MinZX("c")',g);m._mdzxRomBytes=ROM;require(ZX+'ZX-ULA.js').attach(m);const port=H.attachMinZX(m);m.start();m._accumtime=0;const go=()=>{m.mem.set(AZ.assemble(ZBUS).image,0x8000);const s=m.cpu.getState();Object.assign(s,{pc:0x8000,sp:0x7f00,halted:false});m.cpu.setState(s);for(let i=0;i<8;i++)m._onDrawFrame(0,20);};
 for(let i=0;i<120;i++)m._onDrawFrame(0,20);go();assert.notEqual(m.mem[0x9000],0x50);port.plug(new G3P({host:'zx',hostClock:3500000}));go();assert.equal(m.mem[0x9000],0x50);assert.deepEqual(m.mem.slice(0x4000,0x5b00),expected());
 const s=port.card.state(),c=new G3P({host:'zx',hostClock:3500000});c.restore(JSON.parse(JSON.stringify(s),(k,v)=>k==='sram'?Uint8Array.from(Object.values(v)):v));assert.deepEqual(c.state(),s);for(const bad of [{...s,count:5000},{...s,sram:new Uint8Array(3)},{...s,budget:'x'},{...s,assets:[]},null])assert.throws(()=>c.restore(bad));
});
/* --- Atari XE */
const {AtariXE}=require(O+'atari8/XE-Machine.js'),{COLOURS}=require(O+'atari8/ANTIC-GTIA.js'),XR=un('atari8/XE-ROM.js'),xe=o=>new AtariXE({os:XR.subarray(0,16384),basic:XR.subarray(16384),g3p:true,...o});
test('Atari: the window opens on request, TRIG3 tells the system, ANTIC shows the bank of the card',()=>{
 const m=xe();m.useBasic=false;m.reset();run(m,60);assert.equal(m.io(0xd013),0);const under=m.plain(0xa123,-1);m.ioWrite(0xd502,1);m.ioWrite(0xd503,4);m.ioWrite(0xd502,32);assert.equal(m.io(0xd013),1);assert.equal(m.io(0xd504),0x50);assert.equal(m.io(0xd508),0xff);assert.notEqual(m.plain(0xa123,-1),undefined);
 for(const b of [1,1,0,...[1,2,3].flatMap(c=>[2,6,c,0,c,0,1,0]),...Array.from({length:40},(_,i)=>[3,9,i*37%150,0,i*53%180,0,5+i,0,3+i,0,1+i%3]).flat(),15,0])m.ioWrite(0xd501,b);run(m,1);assert.equal(m.io(0xd500)&8,8);m.write(0xa000,0x77);assert.equal(m.plain(0xa000,-1),0,'nothing before the commit, writes go nowhere');m.ioWrite(0xd502,4);
 m.ram.set([0x70,0x70,0x70,0x4e,0,0xa0,...Array(99).fill(0x0e),0x4e,0,0xb0,...Array(91).fill(0x0e),0x41,0,0x60],0x6000);m.ram[0x230]=0;m.ram[0x231]=0x60;m.ram[0x22f]=0x22;[0x84,0x98,0x0e].forEach((v,i)=>{m.ram[0x2c4+i]=v;});m.ram[0x2c8]=0;run(m,3);
 const pal=[0,0x84,0x98,0x0e].map(c=>COLOURS[c]);for(let y=0;y<192;y++)for(let x=0;x<160;x++)assert.equal(m.pixels[(y+24)*336+8+x*2],pal[m.g3p.pixel(x,y)],x+','+y);
 m.ioWrite(0xd502,64);assert.equal(m.io(0xd013),0);assert.equal(m.plain(0xa123,-1),under);assert.throws(()=>m.media(new Uint8Array(8192),'x.bin'),/G3P/);const n=xe({g3p:false});assert.equal(n.io(0xd504),0xff);n.media(new Uint8Array(8192),'x.bin');assert.equal(n.io(0xd013),1);
});
test('Atari: the demo, its scenes and speed, the joystick walks in the dungeon; a snapshot goes on in the same place',()=>{
 const m=xe();m.media(un('g3p/G3P-Demo-XE.js'),'G3P.XEX');run(m,80);assert.equal(m.ram[0x3fa],1);demo(m,{frames:3700,scene:m=>m.ram[0x83],floor:[45,45,26,45]});assert.ok(new Set(m.pixels).size>6);
 for(let i=0;i<2000&&m.ram[0x83]!==2;i++)run(m,1);const sym=require(O+'g3p/demo/build.cjs').xe().symbols,at=n=>m.ram[sym.get(n)]|m.ram[sym.get(n)+1]<<8;run(m,5);const a=at('ang');m.joystick(1,8);run(m,20);m.joystick(1,0);assert.notEqual(at('ang'),a);assert.equal(m.ram[sym.get('auto')],0);for(let k=0;k<8;k++){m.joystick(1,1|(k&1?8:0));run(m,40);const x=at('px')>>8,y=at('py')>>8;assert.equal(m.ram[sym.get('map')+y*16+x],0,'never inside a wall');}
 const s=JSON.parse(JSON.stringify(State.save(m,{roms:[XR]}))),q=xe();q.media(un('g3p/G3P-Demo-XE.js'),'G3P.XEX');State.load(q,s,{roms:[XR]});run(m,30);run(q,30);assert.deepEqual(q.ram,m.ram);assert.deepEqual(q.pixels,m.pixels);
});
