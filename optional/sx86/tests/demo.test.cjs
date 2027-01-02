'use strict';
const test=require('node:test'),assert=require('node:assert');
const {program}=require('../demo/build.cjs'),{Machine}=require('../emu/machine.js');
test('SX86 starts the card and drives it through all three clock modes',()=>{
 const {host,image,rom}=program(),m=new Machine(host,image,rom),card=m.card,L=new Float32Array(800),R=new Float32Array(800);
 for(const [mode,flips] of [[0,30],[1,30],[2,60]]){
  m.wantMode=mode;for(let i=0;i<40;i++)m.frame();assert.strictEqual(card.mode,mode);assert.ok(card.running);const from=card.flips;let peak=0;
  for(let i=0;i<60;i++){m.frame();m.audio(L,R);for(const v of L)peak=Math.max(peak,Math.abs(v));}
  assert.strictEqual(card.flips-from,flips,'mode '+mode);assert.ok(card.tris>200&&peak>.05&&new Set(card.pixels).size>30);
 }
});
test('a key goes from the host to the program in the card',()=>{
 const {host,image,rom}=program(),m=new Machine(host,image,rom),ram=m.card.ram;for(let i=0;i<60;i++)m.frame();
 const timer=()=>ram[0x52006]<<8|ram[0x52007];const before=timer();m.keys=1;m.frame();m.frame();m.frame();m.frame();m.keys=0;assert.ok(timer()<before,'space jumps to the next animation');assert.ok(m.cpu.halted,'the host waits between pictures');
});
