'use strict';
const test=require('node:test'),assert=require('node:assert');
const D=require('../emu/dcc.js'),{Machine}=require('../emu/machine.js'),cc=require('../development/cc86.js');
const hex=a=>Buffer.from(a).toString('hex');
let seed=7;const rnd=n=>(seed=(seed*1103515245+12345)>>>0)%n;
test('formats of SPEC and round trips',()=>{
 assert.equal(hex(D.encode(1,Uint8Array.from([0xaa,0xaa,0xaa,0xaa,0xbb,0xcc,0xdd]))),'83aa02bbccdd');
 assert.equal(hex(D.encode(3,Buffer.from('abcabcabc'))),'07'+'616263'+'0230');
 for(let t=0;t<300;t++){const n=rnd(3000)&~1,k=1+rnd(8),src=new Uint8Array(n);for(let i=0;i<n;i++)src[i]=rnd(4)&&i?src[i-1]:rnd(k*30);
  for(const codec of [1,2,3]){assert.deepEqual(D.decode(codec,D.encode(codec,src),n),src);const b=D.pack(codec,src);assert.ok(b.length<=n+16);const h=D.header(b);assert.deepEqual(D.decode(h.codec,b.slice(16),h.raw),src);}}
 const big=new Uint8Array(65536);assert.deepEqual(D.decode(3,D.encode(3,big),65536),big);assert.equal(D.encode(1,big).length,1024);
 for(const [codec,bytes,code] of [[1,[5,1],9],[3,[0,1,0],10]])assert.throws(()=>D.decode(codec,Uint8Array.from(bytes)),e=>e.code===code);
});
const descriptor=(mem,at,o)=>{const v=new DataView(mem.buffer,mem.byteOffset+at,48);v.setUint8(0,o.op);v.setUint8(1,o.codec);v.setUint16(2,o.flags,true);v.setUint16(4,o.from,true);v.setUint16(6,o.to,true);
 [o.src,o.dst,o.size,o.capacity,o.raw||0].forEach((x,i)=>v.setUint32(8+i*4,x,true));v.setUint16(28,o.row||0,true);v.setUint16(30,o.height||0,true);v.setUint32(32,o.stride||0,true);v.setUint16(36,o.key||0,true);};
test('the queue: a transparent 2D sprite into the picture, results and errors',()=>{
 const m=new Machine(new Uint8Array([0xf4]),new Uint8Array(0),new Uint8Array(0)),dcc=m.card.dcc,sprite=Uint8Array.from([0,5,5,0, 5,5,5,5]),packed=D.encode(1,sprite);
 m.mem.set(packed,0x30000);m.card.fb[m.card.back].fill(9);
 descriptor(m.mem,0x31000,{op:2,codec:1,flags:16|8|128,from:0,to:3,src:0x30000,dst:641,size:packed.length,capacity:8,raw:8,row:4,height:2,stride:640});
 const out=(p,v)=>{m.out8(p,v&255);m.out8(p+1,v>>8);};out(0x328,0);out(0x32a,0x1000);out(0x32c,3);out(0x326,1);
 assert.equal(m.in8(0x324),1);assert.equal(m.card.fb[m.card.back][642],9,'not before its time');dcc.run(1000);assert.equal(m.in8(0x324),2);
 assert.deepEqual([...m.card.fb[m.card.back].slice(641,645)],[9,5,5,9]);assert.equal(m.mem[0x31000+40],8);assert.equal(m.mem[0x31000+44],1);
 m.mem[0x31000+20]=4;out(0x326,1);dcc.run(1000);assert.equal(m.in8(0x334),D.ERR.OVERFLOW);
});
test('INT 60h from a program of SX86',()=>{
 const src=`int main(){
   asm("mov ax,0x3000"); asm("mov ds,ax"); asm("xor si,si"); asm("mov ah,0x11"); asm("int 0x60");
   asm("mov bx,0"); asm("adc bx,0"); asm("mov [0x100],ax"); asm("mov [0x102],bx");
   asm("mov byte [1],9"); asm("mov ah,0x11"); asm("int 0x60"); asm("mov bx,0"); asm("adc bx,0"); asm("mov [0x104],ax"); asm("mov [0x106],bx");
   asm("cli"); asm("hlt"); return 0; }`;
 const m=new Machine(cc.compile(src).image,new Uint8Array(0),new Uint8Array(0)),raw=Buffer.from('dreamcodec '.repeat(20)),packed=D.encode(3,raw);
 m.mem.set(packed,0x40000);descriptor(m.mem,0x30000,{op:2,codec:3,flags:0,from:0,to:0,src:0x40000,dst:0x50000,size:packed.length,capacity:1000,raw:raw.length});
 for(let i=0;i<5;i++)m.frame();
 const word=a=>m.mem[0x30000+a]|m.mem[0x30000+a+1]<<8;assert.deepEqual([word(0x100),word(0x102),word(0x104),word(0x106)],[220,0,D.ERR.CODEC,1]);
 assert.equal(Buffer.from(m.mem.subarray(0x50000,0x50000+220)).toString(),raw.toString());
});
