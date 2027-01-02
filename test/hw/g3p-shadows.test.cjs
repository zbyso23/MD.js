'use strict';
/* SHADOWS for the Amiga 500 (G3P V2) the Atari ST, the PC/XT, the Atari 7800 and the Apple IIe with Dream (G3P V2 Lite): the language, the beginning of the case, the study, the door, the hall, the clues, the lantern room and the true ending. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const M=require('../../tools/games/machine.cjs'),State=require(M.R+'optional/m68k/Machine-State.js');
for(const [name,file,romFile,ENTER] of [['Amiga','optional/g3p/G3P-Shadows-Amiga.js','optional/amiga/AROS-ROM.js',0x44],['Atari ST','optional/g3p/G3P-Shadows-ST.js','optional/atari/EmuTOS-192.js',0x1c],['PC XT','optional/g3p/G3P-Shadows-XT.js',null,0x1c],['A7800','optional/g3p/G3P-Shadows-Dream.js',null,0x1c],['Apple IIe','optional/g3p/G3P-Shadows-Apple2.js',null,0x1c]])
test(name+': from the language to the true ending: the door, the dog, the chest, the lantern; the card never complains',()=>{
 const q=M.open(file),boot=name==='Apple IIe'?1500:0,rom=romFile&&M.payload(romFile),shot=n=>process.env.SHOTS&&M.png([q.m.pixels.slice()],q.m.width,1,process.env.SHOTS+'/'+name[0]+n+'.png');
 const P=()=>Array.from({length:13},(_,i)=>q.probe(i)),run=n=>q.run(n),tap=v=>{q.stick(v);run(boot?12:6);q.stick(0);run(boot?30:16);},until=(f,n,what)=>{for(let i=0;i<n&&!f();i+=10)run(10);assert.ok(f(),what+' '+P());},taken=()=>(q.probe(4)|q.probe(8)<<8|q.probe(12)<<16)>>>0;
 /* walk: try every direction for a moment, keep the one that brings him nearer */
 const go=(x,z)=>{const room=P()[0],far=()=>{const p=P();return Math.hypot(p[2]-x,p[3]-z);};
  if(!rom){const walk=n=>run(boot?n*2:n);/* a PC cannot be put back to an earlier moment here: every direction is tried for a moment and the best one is held while it helps */
   let best=0;for(let k=0;k<300&&P()[0]===room&&far()>=3;k++){const d=far();if(best){q.stick(best);walk(6);if(far()<d-.5)continue;}
    const gain=[8,4,2,1,9,5,10,6].map(j=>{q.stick(0);walk(2);const a=far();q.stick(j);walk(5);return [a-far()+(j===best?-.5:0),j];}).sort((a,b)=>b[0]-a[0]);
    best=gain[0][0]>.2?gain[0][1]:gain[k%3+1][1];q.stick(0);walk(2);q.stick(best);walk(gain[0][0]>.2?6:18);}
   q.stick(0);walk(30);assert.ok(far()<6,'he reached '+x+','+z+': '+P());return;}for(let k=0;k<250&&P()[0]===room&&far()>=3;k++){let best=0,d=far();for(const j of [8,4,2,1,9,5,10,6]){const s=State.save(q.m,{roms:[rom]});q.stick(j);run(8);if(far()<d){d=far();best=j;}State.load(q.m,s,{roms:[rom]});}q.stick(best||[8,4,2,1][k&3]);run(12);}q.stick(0);run(30);assert.ok(far()<6,'he reached '+x+','+z+': '+P());};
 const use=()=>{q.stick(128);run(8);q.stick(0);run(40);},door=room=>{tap(128);until(()=>q.probe(0)===room,600,'through the door');run(150);};
 run(boot);until(()=>q.probe(6)===4,3000,'the language');if(boot)run(100);tap(2);tap(128);assert.equal(q.probe(7),1,'Czech');assert.equal(q.probe(6),2,'the menu');tap(128);run(40);for(let i=0;i<6;i++){tap(128);run(20);}run(200);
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
 go(53,23);q.m.key(ENTER,true);run(8);q.m.key(ENTER,false);run(80);shot('letter3');tap(128);run(80);shot('opened');assert.ok(taken()&2048,'the third letter');
 /* the book of wrecks, the bedroom, the chest */
 go(53,30);go(rom?70:73,37); /* the clock stands a step to the left */ tap(128);run(80);shot('book');tap(8);tap(8);run(30);shot('eleanor');q.m.key(ENTER,true);run(8);q.m.key(ENTER,false);run(80);assert.ok(taken()&4,'the book of wrecks');
 go(72,29);door(1);go(5,37);door(3);shot('bedroom');
 go(15,37);tap(128);run(80);tap(128);run(80);assert.ok(taken()&1<<17,'letter IV');
 go(35,37);use();assert.ok(q.probe(5)&32,'salt and blood');
 go(55,34);go(58,21);tap(128);run(60);shot('lock');const digit=n=>{for(let i=0;i<n;i++)tap(1);};tap(128);run(90);assert.equal(taken()&1<<13,0,'0000 does not open');
 digit(1);tap(8);digit(7);tap(8);digit(1);tap(8);digit(1);shot('code');tap(128);run(120);shot('letter5');tap(128);run(90);assert.equal(taken()>>13&63,63,'the chest gave everything: '+taken().toString(2));
 go(58,34);shot('ghost');run(300);
 go(66,51);use();shot('stairs');
 let lit=0;for(const c of q.m.pixels)if((c&0xffffff)===0xffffff)lit++;assert.ok(lit<q.m.pixels.length/20);assert.equal(q.card().code,0);
 /* the lantern room: the Watcher, the light, the box, the review, the last page */
 const flags=()=>q.probe(13)|q.probe(14)<<8,enter=()=>{q.m.key(ENTER,true);run(50);q.m.key(ENTER,false);run(50);};
 const ring=[[36,16],[46,22],[53,36],[50,50],[36,56],[22,50],[17,36],[22,22]],near=(x,z)=>ring.map((p,i)=>[Math.hypot(p[0]-x,p[1]-z),i]).sort((a,b)=>a[0]-b[0])[0][1];
 const to=(x,z)=>{let i=near(P()[2],P()[3]),j=near(x,z);while(i!==j){const d=(j-i+8)%8;i=(i+(d<=4?1:7))%8;go(...ring[i]);}go(x,z);};
  tap(128);run(60);until(()=>q.probe(0)===4,900,'up the stairs');shot('lantern');until(()=>q.probe(10)===100,1500,'the Watcher');
  let n=0;for(;n<1500&&!(flags()&64);n++){const ph=q.probe(11);if(q.probe(9)===0)break;if(ph===1||ph===2){q.stick(2);run(6);}else if(ph===3||ph===6){q.stick(n%4<2?128:1);run(5);}else{q.stick(n%9===0?128:n%9<3?1:0);run(5);}if(n===8)shot('watcher1');if(n===40)shot('watcher2');if(n===5){q.m.key(ENTER,true);run(6);q.m.key(ENTER,false);run(30);shot('blind');}}
  q.stick(0);assert.ok(flags()&64,'he beat the Watcher');run(100);shot('boot');run(900);
 const bits=v=>v.toString(2).split('1').length-1,down=n=>{for(let i=0;i<n;i++)tap(2);},up=n=>{for(let i=0;i<n;i++)tap(1);};
 run(20);
 to(24,27);use();run(60);shot('slot1');assert.ok(flags()&8,'the locket fits');
 to(54,33);use();run(60);assert.ok(flags()&1,'gear');
 to(48,36);use();run(60);assert.ok(flags()&2,'filter');
 to(36,22);use();run(60);shot('dial');tap(4);run(30);shot('dial315');tap(128);run(80);
 to(47,48);use();run(60);shot('signal');tap(4);tap(4);tap(4);tap(8);run(20);shot('code4');tap(128);run(200);shot('flash');run(700);shot('answer');run(700);shot('boxopen');assert.ok(flags()&4,'someone answered');assert.ok(flags()&16,'the box is open');
 to(24,27);use();run(80);shot('secret');assert.ok(taken()&1<<19,'the ledger');
 run(300);
enter();down(40);shot('notebook');up(2);tap(128);run(80);shot('who');tap(2);tap(128);run(80);shot('what');tap(2);tap(128);run(80);shot('right');tap(128);run(120);assert.ok(flags()&32,'the review');
 enter();down(40);up(2+bits(q.probe(5)));tap(128);run(80);shot('negative');tap(128);run(80);enter();run(40);assert.ok(flags()&128,'negative seen');
 enter();down(40);up(1);tap(128);run(80);shot('endq');tap(128);run(100);for(let i=0;i<14&&!q.probe(15);i++){shot('end'+i);tap(128);run(150);}run(200);assert.equal(q.probe(15),3,'the true ending');assert.equal(q.card().code,0);shot('final');
});
