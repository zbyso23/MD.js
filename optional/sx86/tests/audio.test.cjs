'use strict';
const test=require('node:test'),assert=require('node:assert');
const {OPL2}=require('../emu/opl2.js'),{Machine}=require('../emu/machine.js');
const tone=(extra=[])=>{const o=new OPL2(48000),w=(r,v)=>{o.address(r);o.write(v);};
 for(const [r,v] of [[0x20,0x21],[0x23,0x21],[0x40,63],[0x43,0],[0x60,0xf0],[0x63,0xf0],[0x80,0x0f],[0x83,0x0f],[0xc0,0],[0xa0,0x44],[0xb0,0x32],...extra])w(r,v);return {o,w};};
const run=(o,n)=>o.render(new Float32Array(n));
const rising=a=>a.reduce((n,v,i)=>n+(i>0&&a[i-1]<0&&v>=0),0),peak=a=>a.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
test('OPL2: pitch, level, release, waves and drums',()=>{
 const {o,w}=tone(),a=run(o,48000);
 assert.ok(Math.abs(rising(a)-0x244*NATIVE_HZ(4))<=2,'F-number 244h, block 4: '+rising(a));assert.ok(peak(a)>.11&&peak(a)<.13);
 w(0x43,8);assert.ok(Math.abs(peak(run(o,4800))/peak(a)-.5)<.03,'6 dB down');
 w(0xb0,0x12);run(o,48000);assert.equal(peak(run(o,480)),0,'released');
 const half=tone([[1,32],[0xe3,1]]).o;assert.ok(Math.min(...run(half,4800))>-.001,'half sine');
 for(const bit of [16,8,4,2,1]){const d=tone([[0xb0,0x12],[0x30,1],[0x33,1],[0x31,1],[0x34,1],[0x32,5],[0x35,1],[0x70,0xf4],[0x73,0xf4],[0x71,0xf4],[0x74,0xf4],[0x72,0xf4],[0x75,0xf4],
   [0xa6,0x40],[0xb6,0x0a],[0xa7,0x40],[0xb7,0x09],[0xa8,0x80],[0xb8,0x08],[0xbd,32|bit]]).o;assert.ok(peak(run(d,4800))>.05,'drum '+bit);}
});
function NATIVE_HZ(block){return 49716/2**(20-block);}
test('OPL2 answers the AdLib detection on 388h, the mixer pans the chips',()=>{
 const m=new Machine(new Uint8Array([0xf4]),new Uint8Array(0),new Uint8Array(0)),w=(r,v)=>{m.out8(0x388,r);m.out8(0x389,v);};
 w(4,0x60);w(4,0x80);assert.equal(m.in8(0x388)&0xe0,0);w(2,0xff);w(4,0x21);m.cpu.cycles+=33000000*.0001;assert.equal(m.in8(0x388)&0xe0,0xc0);
 const L=new Float32Array(800),R=new Float32Array(800),c=m.card,out=(r,v)=>c.write16(0xf00000+r,v);
 out(0x11e,3);out(0x102,0xaf);out(0x100,40);out(0x702,0xff00);c.audio(L,R);assert.ok(peak(L)>.05&&peak(R)<.001,'POKEY 1 left');
 out(0x102,0);out(0x700,0xffff);for(let i=0;i<5;i++)c.audio(L,R);
 for(const [r,v] of [[0x20,0x21],[0x23,0x21],[0x43,0],[0x63,0xf0],[0xa0,0x44],[0xb0,0x32]])w(r,v);c.audio(L,R);assert.ok(peak(R)>.1&&peak(L)<.01,'OPL2 right');
});
test('the sound demo plays on all five chips',()=>{
 const {sound}=require('../demo/build.cjs'),{host,image,rom}=sound(),m=new Machine(host,image,rom),card=m.card,L=new Float32Array(800),R=new Float32Array(800);let top=0,loud=0;
 for(let i=0;i<300;i++){m.frame();m.audio(L,R);top=Math.max(top,peak(L),peak(R));loud+=peak(L)>.05;}
 assert.equal(card.used,30);assert.ok(card.opl.used&&loud>250&&top<=1);
});
