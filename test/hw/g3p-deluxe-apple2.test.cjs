'use strict';
/* SERPENTINE DELUXE and its demo on the Apple IIe with the Dream and G3P card. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('zlib');
const O='../../optional/',A=require(O+'apple2/Apple2-Machine.js');
const un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64')));
function start(file){
 const m=A.create(un('apple2/Apple2-ROM.js'),{dream:true});m.insert(0,un('g3p/'+file),'D.DSK');const t={m,peak:0};
 t.run=n=>{for(let i=0;i<n;i++){m.runFrame();for(const v of m.takeAudio()[0])t.peak=Math.max(t.peak,Math.abs(v));}};
 t.p=i=>m.dream.ram[0x7ed00+i];t.press=(k,n=10,after=10)=>{m.key(k,true);t.run(n);m.key(k,false);t.run(after);};
 t.run(1900);assert.equal(m.dream.crash,'');assert.equal(m.g3p.code,0);assert.equal(t.p(0),9,'the menu');return t;
}
const RIGHT=149,UP=139,DOWN=138,FIRE=32;
test('the full game: pictures, a race, sound',()=>{
 const t=start('G3P-Deluxe-Apple2.js'),g=t.m.g3p,f=g.stats.frames;t.run(120);assert.ok(g.stats.frames-f>=80,'pictures in two seconds: '+(g.stats.frames-f));
 t.press(FIRE,10,200);assert.equal(t.p(0),0,'the grid');t.run(100);t.press(UP,400,0);assert.equal(t.p(0),1,'racing');assert.ok(t.p(4)>20,'speed '+t.p(4));assert.equal(g.code,0);assert.equal(t.m.dream.crash,'');assert.ok(t.peak>.05,'sound');
});
test('the demo: one car, its colours, an editor with three shapes, no random track',()=>{
 const t=start('G3P-Deluxe-Apple2-Demo.js');
 t.press(RIGHT,10,30);t.press(FIRE,10,120);assert.equal(t.p(0),8,'the garage');t.press(DOWN,10,30);t.press(RIGHT,10,30);assert.equal(t.p(12),1,'another colour, the same car');
 t.press(FIRE,10,150);assert.equal(t.p(0),9);t.press(RIGHT,10,20);t.press(RIGHT,10,30);t.press(FIRE,10,150);assert.equal(t.p(0),7,'the editor comes right after the garage');
 for(let i=0;i<3;i++)t.press(DOWN,10,20);t.press(FIRE,10,900);assert.equal(t.m.dream.crash,'');assert.equal(t.m.g3p.code,0);assert.ok(t.p(11),'the new track is built');assert.ok(t.p(0)<3,'and raced on');
});
