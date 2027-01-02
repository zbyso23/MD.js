'use strict';
/* the 32-bit instructions and the own ones of both processors; asm386-vectors.json: source and the bytes of NASM 2.16 */
const test=require('node:test'),assert=require('node:assert');
const {assemble}=require('../development/asm.js'),a68=require('../development/asm68k.js'),{SX86}=require('../emu/sx86-core.js'),{Card}=require('../emu/card.js');
test('32-bit forms equal NASM',()=>{
 const wrong=[];for(const [src,hex] of require('./asm386-vectors.json')){let got;try{got=Buffer.from(assemble(src).image).toString('hex');}catch(e){got=e.message;}if(got!==hex)wrong.push(src+' '+got+' / '+hex);}
 assert.deepStrictEqual(wrong.slice(0,10),[]);
});
const run=src=>{const mem=new Uint8Array(1<<20),cpu=new SX86(mem),r=assemble('org 100h\n'+src+'\nhlt');mem.set(r.image,0x100);cpu.setSeg(1,0);cpu.ip=0x100;cpu.r[4]=0xfffe;for(let i=0;i<10000&&!cpu.halted;i++)cpu.step();assert.ok(cpu.halted,src);return {cpu,mem,e:i=>cpu.g32(i)};};
test('SX86 32-bit arithmetic against whole numbers',()=>{
 let seed=12345;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;},u=x=>Number(BigInt.asUintN(32,x)),S=x=>BigInt.asIntN(32,BigInt(x));
 for(let i=0;i<200;i++){const a=rnd(),b=rnd()>>>(i%24)||1;
  let m=run(`mov eax,${a}\nmov ebx,${b}\nimul ebx\nmov ecx,edx\nmov esi,eax\nmov eax,${a}\nmul ebx`);const sp=S(a)*S(b),up=BigInt(a)*BigInt(b);
  assert.deepStrictEqual([m.e(6),m.e(1),m.e(0),m.e(2)],[u(sp),u(sp>>32n),u(up),u(up>>32n)]);
  m=run(`mov eax,${a}\ncdq\nmov ebx,${b}\nidiv ebx\nmov esi,eax\nmov edi,edx\nmov eax,${a}\nxor edx,edx\ndiv ebx`);const q=S(a)/S(b);
  if(q<=0x7fffffffn&&q>=-0x80000000n){assert.deepStrictEqual([m.e(6),m.e(7)],[u(q),u(S(a)%S(b))]);assert.deepStrictEqual([m.e(0),m.e(2)],[a/b>>>0,a%b]);}
  m=run(`mov eax,${a}\nmov edx,${b}\nmov ecx,eax\nshld eax,edx,12\nshrd ecx,edx,12\nmov ebx,edx\nadd ebx,${a}`);
  assert.deepStrictEqual([m.e(0),m.e(1),m.e(3)],[(a<<12|b>>>20)>>>0,(a>>>12|b<<20)>>>0,(a+b)>>>0]);}
});
test('SX86 bits, packed bytes, vectors',()=>{
 let m=run('mov eax,0x00100100\nbsf bx,ax\nbsf ebx,eax\nbsr ecx,eax\nbts word [seen],35\nbt word [seen],35\njc near yes\nhlt\nyes: mov dx,1\nhlt\nseen: times 8 db 0');
 assert.deepStrictEqual([m.e(3),m.e(1),m.cpu.r[2]],[8,20,1]);
 m=run('mov eax,0x01FF7F02\nmov ebx,0x02027F03\nxor edx,edx\nxdot4\nmov esi,edx\nxaddus4\nmov edi,eax\nxrelu4');
 assert.strictEqual(m.e(6),(2-2+127*127+6)>>>0);assert.strictEqual(m.e(7),0x03fffe05);assert.strictEqual(m.e(0),0x03000005);
 m=run('mov ax,10\nmov dx,-5\nmov bx,3\nmov cx,5\nxmanh');assert.strictEqual(m.cpu.r[0],17);
 m=run('push ds\npop es\nmov si,a\nmov di,b\nmov cx,4\nxor edx,edx\nxdotv\nmov ebx,edx\nmov si,a\nmov cx,4\nxargmax\nhlt\na: db 1,-2,90,4\nb: db 5,6,7,-8');
 assert.deepStrictEqual([m.e(3)|0,m.cpu.r[0],m.cpu.r[2]],[5-12+630-32,2,90]);
});
test('M68000-D long multiply and divide, fixed point, TPU',()=>{
 const card=new Card(a68.assemble(` dc.l $80000,start
 ds.b $400-8
start: move.l #100000,d0
 move.l #-3000,d1
 muls.l d1,d0
 move.l d0,$20000
 move.l #-1000007,d2
 divsl.l #100,d3:d2
 move.l d2,$20004
 move.l d3,$20008
 move.l #$18000,d0
 move.l #-$28000,d1
 d.fmul
 move.l d0,$2000c
 lea a(pc),a0
 lea b(pc),a1
 move.w #4,d0
 moveq #0,d2
 d.dotv
 move.l d2,$20010
@stop: bra.s @stop
a: dc.b 1,-2,90,4
b: dc.b 5,6,7,-8`).image,new Uint8Array(0));
 for(let i=0;i<60;i++)card.cpu.step();const v=a=>card.read16(a)<<16|card.read16(a+2);
 assert.deepStrictEqual([0x20000,0x20004,0x20008,0x2000c,0x20010].map(v),[-300000000,-10000,-7,-0x3c000,5-12+630-32]);
});
