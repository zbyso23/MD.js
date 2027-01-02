'use strict';
const test=require('node:test'),assert=require('node:assert');
const {program}=require('../demo/build.cjs'),{Card}=require('../emu/card.js');
test('demo runs on the card in all three clock modes',()=>{
 const {image,rom}=program(),card=new Card(image,rom),L=new Float32Array(800),R=new Float32Array(800);
 for(const [mode,flips] of [[0,30],[1,30],[2,60]]){
  card.nextMode=mode;for(let i=0;i<40;i++)card.frame();const from=card.flips;let peak=0;
  for(let i=0;i<60;i++){card.frame();card.audio(L,R);for(const v of L)peak=Math.max(peak,Math.abs(v));}
  assert.strictEqual(card.flips-from,flips,'mode '+mode);assert.ok(card.tris>200&&peak>.05&&new Set(card.pixels).size>30);
 }
});
