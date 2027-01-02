'use strict';
/* KARPATY 1476 (sx86): the menu, the talk with the priest, the way down, the door, the fight and the pack, on the card alone. */
const test=require('node:test'),assert=require('node:assert'),{boot}=require('../../tools/karpaty.cjs');
test('from the language to the fallen dead man',()=>{
 const g=boot(),m=g.card.ram,G=g.G,USE=0x800,mode=()=>m[G],place=()=>m[G+4],door=()=>m[G+5];
 g.run(40);assert.equal(mode(),0,'the language is asked first');assert.ok(new Set(g.shot()).size>40,'it draws');
 g.tap(4);g.tap(USE);assert.deepEqual([mode(),m[G+1]],[1,1],'Czech chosen, the menu');g.tap(USE);assert.equal(mode(),3,'a new game');
 g.put(10.5,13.3,768);g.run(6);g.tap(USE);assert.equal(mode(),4,'the priest talks');g.tap(0x2000);assert.equal(mode(),3);
 g.tap(0x1000);g.run(20);assert.equal(mode(),5,'the pack');g.tap(0x1000);g.run(20);assert.equal(mode(),3);
 g.put(11.5,2.5,768);g.run(6);g.tap(USE);g.run(60);assert.equal(place(),1,'down in the crypt');
 g.put(9.5,11.4,768);g.run(6);g.tap(USE);assert.equal(door(),1,'the door opens');
 g.put(10.5,6.4,768);g.run(140);for(let i=0;i<9;i++){g.tap(1);g.run(30);}
 const shot=g.shot();assert.ok(new Set(shot).size>40);assert.equal(mode(),3,'the hero lives');
 g.tap(USE);g.run(4);assert.equal(mode(),3,'the bones are searched');
 /* the key opens the fresco; behind it the restless dead, then the bundle and the end */
 g.put(14.5,5.5,0);g.run(6);g.tap(USE);g.run(20);
 g.put(15.4,5.5,0);g.run(160);for(let i=0;i<14;i++){g.tap(1);g.run(32);}
 assert.equal(mode(),3,'the hero lives through the second fight');
 g.put(17.5,4.6,0);g.run(8);g.tap(USE);g.run(8);assert.equal(mode(),7,'the end of the demo');
 g.tap(USE);assert.equal(mode(),1,'back to the menu');g.tap(USE);assert.equal(mode(),3,'a new game again');g.run(20);
});

test('the small vault under the west edge of the village: the wisp and the axe',()=>{
 const g=boot(),m=g.card.ram,G=g.G,USE=0x800,mode=()=>m[G],place=()=>m[G+4];
 g.run(40);g.tap(USE);g.tap(USE);assert.equal(mode(),3);
 g.put(1.5,11.5,512);g.run(6);g.tap(USE);g.run(60);assert.equal(place(),2,'down in the vault');
 g.put(9,8.5,512);g.run(60);for(let i=0;i<12;i++){g.tap(1);g.run(30);}assert.equal(mode(),3,'the hero lives');
 g.put(6.9,8.5,512);g.run(8);g.tap(USE);g.run(8);g.card.keys=1;g.run(45);g.card.keys=0;g.run(30);
 g.put(14.4,8.5,0);g.run(6);g.tap(USE);g.run(60);assert.equal(place(),0,'and out again');
 g.put(11.5,2.5,768);g.run(6);g.tap(USE);g.run(60);assert.equal(place(),1,'the crypt still waits with its own dead');
});
