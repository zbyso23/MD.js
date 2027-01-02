'use strict';
/* cpu-8088.json.gz: instructions recorded on a real 8088 (copy of test/hw). A test is
 * [name, bytes, registers, ram, changed registers, changed ram, exception]; registers ax bx cx dx cs ss ds es sp bp si di ip flags. */
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const {SX86}=require('../emu/sx86-core.js'),{assemble}=require('../development/asm.js');
const GPR={0:0,1:3,2:1,3:2,8:4,9:5,10:6,11:7},SEG={4:1,5:2,6:3,7:0};
test('SX86 against the real 8088',()=>{
 const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'cpu-8088.json.gz')))),mem=new Uint8Array(1<<20),cpu=new SX86(mem,{in8:()=>255},{device:1<<20,chip8086:true}),bad={};let n=0;
 for(const [op,{mask,tests}] of Object.entries(data))for(const [name,,regs,ram,wantRegs,wantRam,exc] of tests){
  mem.fill(0xf4);cpu.reset();for(const [a,v] of ram)mem[a]=v;
  for(const k in GPR)cpu.r[GPR[k]]=regs[k];for(const k in SEG)cpu.setSeg(SEG[k],regs[k]);cpu.ip=regs[12];cpu.flags=regs[13];
  cpu.step();n++;
  const want={...regs,...wantRegs},diff=[],defined=0x0fd5&mask;
  for(let k=0;k<14;k++){const got=k===12?cpu.ip:k===13?cpu.flags&defined:k in GPR?cpu.r[GPR[k]]:cpu.s[SEG[k]],w=k===13?want[13]&defined:want[k];if(got!==w)diff.push(k+':'+got.toString(16)+'/'+w.toString(16));}
  const skip=new Set();
  if(exc){skip.add(exc[1]);skip.add(exc[1]+1);}else if(want[8]===((regs[8]-6)&65535)){const a=(regs[5]*16+((regs[8]-2)&65535))&0xfffff;skip.add(a);skip.add((a+1)&0xfffff);}
  for(const [a,v] of wantRam)if(!skip.has(a)&&mem[a]!==v){diff.push('mem');break;}
  if(diff.length)(bad[op]||(bad[op]=[])).push(name+' '+diff.join(' '));
 }
 assert.ok(n>1000);assert.deepStrictEqual(Object.fromEntries(Object.entries(bad).map(([k,v])=>[k,v.length+': '+v[0]])),{});
});
test('a program of our assembler runs',()=>{
 const mem=new Uint8Array(1<<20),out=[],cpu=new SX86(mem,{out8:(p,v)=>out.push(v)});
 const {image}=assemble(`org 100h
  pusha
  enter 4,0
  leave
  popa
  mov si,text
 .next: lodsb
  test al,al
  jz .done
  out 0E9h,al
  jmp .next
 .done: mov ax,7
  imul bx,ax,6
  shl bx,2
  hlt
 text: db 'SX86',0`);
 mem.set(image,0x100);cpu.setSeg(1,0);cpu.ip=0x100;cpu.r[4]=0xfffe;for(let i=0;i<100&&!cpu.halted;i++)cpu.step();
 assert.strictEqual(String.fromCharCode(...out),'SX86');assert.strictEqual(cpu.r[3],168);assert.ok(cpu.halted);
});
