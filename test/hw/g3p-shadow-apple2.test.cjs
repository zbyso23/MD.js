'use strict';
/* THE SHADOW CASE on the Apple IIe with the Dream and G3P card: the disk boots, the program reaches the card whole,
 * pictures arrive at a steady rate, a fight can be started and it makes a sound. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('zlib');
const O='../../optional/',A=require(O+'apple2/Apple2-Machine.js');
const un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64')));
test('the disk boots, the fight runs and sounds',()=>{
 const m=A.create(un('apple2/Apple2-ROM.js'),{dream:true});m.insert(0,un('g3p/G3P-ShadowCase-Apple2.js'),'SHADOW.DSK');let peak=0;
 const run=n=>{for(let i=0;i<n;i++){m.runFrame();for(const v of m.takeAudio()[0])peak=Math.max(peak,Math.abs(v));}},g=m.g3p,probe=()=>Buffer.from(m.dream.ram.subarray(0x7ed00,0x7ed09)).toString('hex');
 run(1200);assert.ok(m.dream.running,'the 68000 runs');assert.equal(m.dream.crash,'');assert.equal(g.code,0);
 const title=g.stats.frames;run(60);assert.ok(g.stats.frames-title>=30,'at least 30 pictures a second: '+(g.stats.frames-title));
 const before=probe();m.key(32,true);run(20);m.key(32,false);run(400);assert.notEqual(probe(),before,'fire starts the game');
 assert.equal(m.dream.crash,'');assert.equal(g.code,0);assert.ok(peak>.05,'sound '+peak);
 assert.ok(m.main.subarray(0x2000,0x4000).some(v=>v)&&m.aux.subarray(0x4000,0x6000).some(v=>v),'both halves of both pages are drawn');
});
