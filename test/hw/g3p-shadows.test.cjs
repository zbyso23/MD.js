'use strict';
/* SHADOWS for the Amiga 500 with the G3P V2: the language, the beginning of the case, the study, the door, the hall, the first clue. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const M=require('../../tools/games/machine.cjs'),State=require(M.R+'optional/m68k/Machine-State.js');
test('from the language to the broken heel: the card never complains, the key colour never shows',()=>{
 const q=M.open('optional/g3p/G3P-Shadows-Amiga.js'),rom=M.payload('optional/amiga/AROS-ROM.js');
 const P=()=>Array.from({length:8},(_,i)=>q.probe(i)),run=n=>q.run(n),tap=v=>{q.stick(v);run(6);q.stick(0);run(16);},until=(f,n,what)=>{for(let i=0;i<n&&!f();i+=10)run(10);assert.ok(f(),what);};
 /* walk: try every direction for a moment, keep the one that brings him nearer */
 const go=(x,z)=>{const room=P()[0],far=()=>{const p=P();return Math.hypot(p[2]-x,p[3]-z);};for(let k=0;k<250&&P()[0]===room&&far()>=4;k++){let best=0,d=far();for(const j of [8,4,2,1,9,5,10,6]){const s=State.save(q.m,{roms:[rom]});q.stick(j);run(8);if(far()<d){d=far();best=j;}State.load(q.m,s,{roms:[rom]});}q.stick(best||[8,4,2,1][k&3]);run(12);}q.stick(0);run(30);assert.ok(far()<8,'he reached '+x+','+z+': '+P());};
 until(()=>q.probe(6)===4,3000,'the language');tap(2);tap(128);assert.equal(q.probe(7),1,'Czech');assert.equal(q.probe(6),2,'the menu');tap(128);run(40);for(let i=0;i<6;i++){tap(128);run(20);}run(200);
 assert.deepEqual([P()[0],P()[6]],[0,0],'in the study');
 go(62,23);tap(128);run(20);assert.equal(P()[4],2,'the magnifier is his');
 go(74,29);run(200);tap(128);run(300);assert.equal(P()[0],1,'in the hall');
 go(35,40);tap(128);run(20);assert.equal(P()[5],1,'the broken heel');
 let lit=0;for(const c of q.m.pixels)if((c&0xffffff)===0xffffff)lit++;assert.ok(lit<q.m.pixels.length/20);assert.equal(q.card().code,0);
});
