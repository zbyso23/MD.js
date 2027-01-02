'use strict';
/* SHADOWS for the Amiga 500 with the G3P V2: the language, the beginning of the case, the study, the door, the hall, the first clue. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const M=require('../../tools/games/machine.cjs'),State=require(M.R+'optional/m68k/Machine-State.js');
test('from the language to the three letters: the door, the dog, the key; the card never complains',()=>{
 const q=M.open('optional/g3p/G3P-Shadows-Amiga.js'),rom=M.payload('optional/amiga/AROS-ROM.js'),shot=n=>process.env.SHOTS&&M.png([q.m.pixels.slice()],q.m.width,1,process.env.SHOTS+'/'+n+'.png');
 const P=()=>Array.from({length:13},(_,i)=>q.probe(i)),run=n=>q.run(n),tap=v=>{q.stick(v);run(6);q.stick(0);run(16);},until=(f,n,what)=>{for(let i=0;i<n&&!f();i+=10)run(10);assert.ok(f(),what+' '+P());},taken=()=>(q.probe(4)|q.probe(8)<<8|q.probe(12)<<16)>>>0;
 /* walk: try every direction for a moment, keep the one that brings him nearer */
 const go=(x,z)=>{const room=P()[0],far=()=>{const p=P();return Math.hypot(p[2]-x,p[3]-z);};for(let k=0;k<250&&P()[0]===room&&far()>=3;k++){let best=0,d=far();for(const j of [8,4,2,1,9,5,10,6]){const s=State.save(q.m,{roms:[rom]});q.stick(j);run(8);if(far()<d){d=far();best=j;}State.load(q.m,s,{roms:[rom]});}q.stick(best||[8,4,2,1][k&3]);run(12);}q.stick(0);run(30);assert.ok(far()<6,'he reached '+x+','+z+': '+P());};
 const use=()=>{q.stick(128);run(8);q.stick(0);run(40);},door=room=>{tap(128);until(()=>q.probe(0)===room,600,'through the door');run(150);};
 until(()=>q.probe(6)===4,3000,'the language');tap(2);tap(128);assert.equal(q.probe(7),1,'Czech');assert.equal(q.probe(6),2,'the menu');tap(128);run(40);for(let i=0;i<6;i++){tap(128);run(20);}run(200);
 assert.deepEqual([P()[0],P()[6]],[0,0],'in the study');
 go(62,23);run(200);use();shot('mag2');assert.equal(taken(),2,'the magnifier is his '+P());
 go(74,29);run(200);door(1);
 go(35,40);use();assert.equal(P()[5],1,'the broken heel');
 go(52,20);use();assert.ok(taken()&16,'the poker');
 until(()=>q.probe(11)===1,900,'the dog');run(150);shot('dog');
 for(let i=0;i<400&&q.probe(11)===1;i++){q.stick(i%5===0?128:i%5<3?1:2);run(i%5===0?6:10);if(i===20)shot('fight');}q.stick(0);
 assert.equal(q.probe(11),2,'the dog gave up: '+P());assert.ok(q.probe(9)>=20);run(250);shot('dogdone');
 go(60,40);go(67,45);door(2);shot('dining');
 go(22,18);go(28,18);use();assert.ok(taken()&32,'the knife');
 go(49,18);use();assert.ok(q.probe(5)&2,'the initials');run(300);shot('chair');
 go(30,18);go(16,19);go(16,45);go(40,45);go(57,45);use();assert.ok(taken()&64,'the meat');
 go(50,43);use();assert.ok(taken()&128,'the key');
 go(33,43);tap(128);run(80);shot('letter2');tap(128);run(80);assert.ok(taken()&1024,'the second letter');
 go(16,45);go(16,28);go(5,26);door(1);
 go(30,26);go(5,26);door(0);
 go(53,23);q.m.key(0x44,true);run(8);q.m.key(0x44,false);run(80);shot('letter3');tap(128);run(80);shot('opened');assert.ok(taken()&2048,'the third letter');
 /* the book of wrecks, the bedroom, the chest */
 go(53,30);go(70,37);tap(128);run(80);shot('book');tap(8);tap(8);run(30);shot('eleanor');q.m.key(0x44,true);run(8);q.m.key(0x44,false);run(80);assert.ok(taken()&4,'the book of wrecks');
 go(72,29);door(1);go(5,37);door(3);shot('bedroom');
 go(15,37);tap(128);run(80);tap(128);run(80);assert.ok(taken()&1<<17,'letter IV');
 go(35,37);use();assert.ok(q.probe(5)&32,'salt and blood');
 go(55,34);go(58,21);tap(128);run(60);shot('lock');const digit=n=>{for(let i=0;i<n;i++)tap(1);};tap(128);run(90);assert.equal(taken()&1<<13,0,'0000 does not open');
 digit(1);tap(8);digit(7);tap(8);digit(1);tap(8);digit(1);shot('code');tap(128);run(120);shot('letter5');tap(128);run(90);assert.equal(taken()>>13&63,63,'the chest gave everything: '+taken().toString(2));
 go(58,34);shot('ghost');run(300);
 go(66,51);use();shot('stairs');
 let lit=0;for(const c of q.m.pixels)if((c&0xffffff)===0xffffff)lit++;assert.ok(lit<q.m.pixels.length/20);assert.equal(q.card().code,0);
});
