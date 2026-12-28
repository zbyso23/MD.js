'use strict';
/* G3P V2 Lite in the Atari 7800 Dream: registers for both processors, MARIA shows the card, the trial of STINY keeps 60 pictures a second. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),{Atari7800,Cart7800,COLOURS}=require(O+'a7800/A7800-Machine.js'),{Dream}=require(O+'a7800/Dream.js'),State=require(O+'m68k/Machine-State.js'),V=require(O+'g3p/model/vectors.cjs');
const cart=()=>new Cart7800(new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+'g3p/G3P-Demo-Dream.js'),'base64')))),make=g3p=>{const m=new Atari7800({cart:cart()}),d=new Dream(m,{g3p});m.reset();return m;},run=(m,n,f)=>{for(let i=0;i<n;i++){m.runFrame();m.takeAudio();if(f)f(i);}};
const loop=()=>{const r=new Uint8Array(49152).fill(0xea);r.set([0x4c,0,0xc0],0x8000);r.set([0,0xc0,0,0xc0,0,0xc0],49146);return new Cart7800(r);},idle=g3p=>{const m=make(g3p),d=m.dream;m.load(loop());d.on=true;return {m,d};};
test('registers for the 6502 and the 68000, both word ports, identity, memory of the pool',()=>{
 const {d}=idle(true);assert.deepEqual([28,29,31,27].map(n=>d.register(n,true)),[0x50,2,15,6]);assert.equal(d.read(0x71c),0x50);assert.equal(d.read8(0x200039),0x50);d.on=false;assert.equal(d.read(0x71c),-1,'invisible until Dream is on');d.on=true;
 d.write16(0x200040,0x0101);d.write8(0x200040,3);d.write16(0x200060,0x0403);assert.equal(d.g3p.count,5);const g=d.g3p,at=i=>g.sram[g.L.fifo+i];assert.deepEqual([0,1,2,3,4].map(at),[1,1,3,3,4]);d.write8(0x200035,1);assert.equal(g.count,0);
 const s=(...b)=>{for(const v of b)g.write(1,v);g.run(1e9);};s(7,5,0,0,1,0x41,2);assert.equal(g.code,5);g.write(2,1);s(7,5,0,0,1,0x40,2);assert.equal(g.code,0,'72 KB and not a byte more');s(15,0);assert.equal(g.code,0,'no address needed');assert.ok(g.read(0)&8);
 const e=idle(false).d;assert.equal(e.register(28,true),0);let bus=0;e.cpu.busError=()=>{bus++;};e.write16(0x200040,1);assert.ok(bus>0,'nothing answers without the card');e.setRegister(10,0x40,true);assert.equal(e.maria(0x4000),-1);
});
test('MARIA shows what the card drew, pixel by pixel; the banks change only with COMMIT',()=>{
 const {m,d}=idle(true),g=d.g3p;g.write(2,8);const pal=Array.from({length:16},(_,i)=>i&3?i*16+8:0);let b=V.stream(4,60,'dream',6,[6,6,6,6,2,2,5],50);for(const v of b){g.write(1,v);g.run(1e7);}assert.equal(g.code,0);assert.equal(d.g3p.window(0x4000+2),0,'not yet');g.write(2,4);
 d.setRegister(10,0x40,true);d.setRegister(11,0x87,true);const L=0x1c000,put=(a,...v)=>d.ram.set(v,L+a);let e=0x100;const entry=(f,a)=>{put(e,f,a>>8,a&255);e+=3;};entry(15,0x8000);for(let z=0;z<12;z++){const at=0x4000+Math.floor(z/3)*4096+z%3*80;put(0x200+z*32,...[0,1,2].flatMap(k=>[at+k*32&255,0xc0,at+k*32>>8,k<2?0:16,k*64]),0,0);entry(15,0x8200+z*32);}for(let k=0;k<4;k++)entry(15,0x8000);
 m.poke(0x2c,0x81);m.poke(0x30,0);pal.forEach((c,i)=>{if(i&3)m.poke(0x20+i,c);});m.poke(0x20,0);m.poke(0x3c,0x40);run(m,3);let first=-1;for(let y=0;y<32&&first<0;y++){let ok=true;for(let i=0;i<30720&&ok;i++){const p=g.pixel(i%160,i/160|0);if((m.pixels[(y+(i/160|0))*320+i%160*2]&0xffffff)!==((p&3?COLOURS[pal[p]]:0)&0xffffff))ok=false;}if(ok)first=y;}assert.ok(first>=0,'the picture is on the screen');assert.ok(new Set(m.pixels).size>8);
});
test('the trial cartridge: loads by itself, 60 pictures a second with 950 triangles, no error, the snapshot goes on the same',()=>{
 const m=make(true),d=m.dream;run(m,150);assert.ok(d.running&&d.g3p.stats.frames>10);let f=d.g3p.stats.frames,low=99,seen=new Set();run(m,1200,i=>{if(i%60===59){low=Math.min(low,d.g3p.stats.frames-f);f=d.g3p.stats.frames;for(const v of m.pixels)seen.add(v);}});assert.ok(low>=58,'pictures a second '+low);assert.equal(d.g3p.code,0);assert.equal(d.crash,'');assert.equal(m.overrun,0);assert.ok(seen.size>=10);
 const s=JSON.parse(JSON.stringify(State.save(m))),q=make(true);State.load(q,s);run(m,90);run(q,90);assert.deepEqual(q.pixels,m.pixels);assert.deepEqual(q.dream.g3p.sram,m.dream.g3p.sram);
 const e=make(false);run(e,150);assert.ok(!e.dream.running,'without the card the 68000 stays off');assert.ok(!e.cpu.halted);
});
