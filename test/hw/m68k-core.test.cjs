'use strict';
/* Own small 68000 programs. The million-case comparison is m68k-sst.cjs. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict');
const {M68000}=require('../../optional/m68k/M68K-Core.js');
function boot(words,vectors={}){
 const mem=new Uint8Array(1<<20),w=(a,v)=>{mem[a]=v>>8;mem[a+1]=v&255;},l=(a,v)=>{w(a,v>>>16);w(a+2,v&0xffff);};
 l(0,0x8000);l(4,0x1000);for(const n in vectors)l(n*4,vectors[n]);words.forEach((v,i)=>w(0x1000+i*2,v));
 const c=new M68000({read8:a=>mem[a]|0,read16:a=>mem[a]<<8|mem[a+1],write8(a,v){mem[a]=v;},write16:w});c.reset();
 return {c,mem,w,l,r16:a=>mem[a]<<8|mem[a+1],until(pc,max=1e5){while(c.pc!==pc){assert.ok(max-->0&&!c.halted,'program did not finish');c.step();}}};
}
test('68000: loop, multiplication, division and exact timing',()=>{
 // MOVEQ #0,D0; MOVE.W #99,D1; L: ADD.W D1,D0; DBRA D1,L; MULU #3,D0; DIVU #7,D0
 const m=boot([0x7000,0x323c,99,0xd041,0x51c9,0xfffc,0xc0fc,3,0x80fc,7,0x60fe]),t=m.c.cycles;
 m.until(0x100c);assert.equal(m.c.d[0]&0xffff,4950);assert.equal(m.c.cycles-t,4+8+100*4+99*10+14);
 m.until(0x1014);assert.equal(m.c.d[0],((14850%7)<<16)|Math.floor(14850/7));
});
test('68000: address error frame, double fault stops the CPU',()=>{
 const m=boot([0x207c,0,0x2001,0x3010],{3:0x4000});m.w(0x4000,0x60fe);m.until(0x4000);
 const sp=m.c.a[7];assert.equal(sp,0x8000-14);assert.equal(m.r16(sp)&31,0x15);assert.equal(m.r16(sp+4),0x2001);assert.equal(m.r16(sp+6),0x3010);
 const d=boot([0x207c,0,0x2001,0x3010],{3:0x4001});for(let i=0;i<5;i++)d.c.step();assert.ok(d.c.halted);
});
test('68000: STOP waits for an interrupt, RTE returns, trace and user mode work',()=>{
 const m=boot([0x4e72,0x2300,0x7001,0x60fe],{30:0x5000});m.w(0x5000,0x7402);m.w(0x5002,0x4e73);
 for(let i=0;i<10;i++)m.c.step();assert.ok(m.c.stopped);m.c.irq=3;m.c.step();assert.ok(m.c.stopped,'level 3 is masked');
 m.c.irq=6;m.c.step();assert.equal(m.c.mask,6);m.c.irq=0;m.until(0x1006);assert.equal(m.c.d[2],2);assert.equal(m.c.d[0],1);assert.equal(m.c.sr,0x2300);
 const u=boot([0x46fc,0x0000,0x4e72,0x2700],{8:0x6000});u.w(0x6000,0x60fe);u.until(0x6000);assert.ok(u.c.s);assert.equal(u.mem[0x8000-6]<<8|u.mem[0x8000-5],0);
 const t=boot([0x46fc,0xa700,0x7001,0x7002],{9:0x7000});t.w(0x7000,0x60fe);t.until(0x7000);assert.equal(t.c.d[0],1);
});
