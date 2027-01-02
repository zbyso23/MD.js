'use strict';
const test=require('node:test'),assert=require('node:assert');
const {Machine}=require('../emu/machine.js'),{SX86}=require('../emu/sx86-core.js');
const make=()=>{const m=new Machine(new Uint8Array([0xf4]),new Uint8Array(0),new Uint8Array(0)),d=m.card.dma;
 const start=(ch,op,from,to,sa,da,len,extra={})=>{const r=ch*32,w=(i,v)=>{m.out8(0x400+r+i,v&255);m.out8(0x400+r+i+1,v>>8&255);},l=(i,v)=>{w(i,v&65535);w(i+2,v>>>16);};
  w(4,from|to<<8);l(6,sa);l(10,da);l(14,len);for(const [i,v] of Object.entries(extra))w(+i,v);w(0,op|0x8000);};
 return {m,d,start,status:ch=>m.in8(0x402+ch*32)};};
test('copy, 2D, fill, swap and errors from the host ports',()=>{
 const {m,d,start,status}=make(),ram=m.card.ram;for(let i=0;i<256;i++)m.mem[0x30000+i]=i;
 start(0,0,0,2,0x30000,0x100,100,{26:7});assert.equal(status(0),1);d.run(1000);assert.equal(status(0),0);assert.equal(m.in8(0x41c),7);assert.deepEqual([ram[0x100],ram[0x163],ram[0x164]],[0,99,0]);
 start(1,4,2,2,0x100,0x2000,4,{18:3,20:16,22:8});d.run(1000);assert.deepEqual([...ram.slice(0x2000,0x2018)].filter((v,i)=>i%8<4),[0,1,2,3,16,17,18,19,32,33,34,35]);
 start(2,5,0,12,0x30000,0,4);d.run(100);assert.deepEqual([...m.card.video.oam.slice(0,4)],[1,0,3,2]);
 start(2,1,2,2,0x100,0x102,100);d.run(1000);assert.equal(ram[0x102+99],99);assert.equal(ram[0x104],2);
 start(3,2,0,2,0,0xffff0,32);assert.equal(status(3),2,'past the end');start(3,0,0,7,0,0,4);assert.equal(status(3),2,'ROM');
});
test('burst time and priority',()=>{
 const {d,start,status}=make();start(0,3,0,2,0,0,3200);let clocks=0;while(status(0)){d.run(1);clocks++;}
 assert.ok(Math.abs(clocks-100*18)<=18,'18 clocks a burst, got '+clocks);
 start(0,3,0,2,0,0,640);start(6,3,0,2,0,0x8000,640);d.run(18*8);assert.equal(status(6),1);assert.equal(d.last,6,'audio first');d.run(18);assert.equal(d.last,0,'then the other gets a turn');
});
test('block instructions of SX86 copy and take burst time',()=>{
 const run=code=>{const mem=new Uint8Array(1<<20),c=new SX86(mem);mem.set(code,0x100);c.setSeg(1,0);c.ip=0x100;c.setSeg(3,0x1000);c.setSeg(0,0x2000);c.r[1]=320;c.r[6]=0;c.r[7]=0;for(let i=0;i<320;i++)mem[0x10000+i]=i&255;const t=c.cycles;c.step();return {c,mem,took:c.cycles-t};};
 for(const code of [[0x0f,0x00],[0xf3,0xa4]]){const {c,mem,took}=run(code);assert.deepEqual([mem[0x20000+319],c.r[1],c.r[7]],[63,0,320]);assert.ok(took>=720&&took<740,'2 directions × 10 bursts × 36, got '+took);}
 const z=run([0x0f,0x03]);assert.equal(z.mem[0x20000+5],0);assert.ok(z.took<380);
});
