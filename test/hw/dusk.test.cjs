'use strict';
/* THE DUSK: its own checks (rules compiled for this computer, colours of the sky, tails, memory, music, sound mixer, MOVIE) and then every chapter in the whole emulator.
 * Checks of the rules need gcc, they are skipped without it. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),cp=require('node:child_process'),path=require('node:path'),O=path.join(__dirname,'../../optional/a7800/');
/* long playthroughs run only with FULL=1 (node tools/games.cjs test <game> --full): after a large change */
const long=(name,fn)=>test(name,{skip:process.env.FULL?false:'jen s --full'},fn);
const {dusk,WARPS,UP,DOWN,LEFT,RIGHT,FIRE}=require('../../tools/games/dusk.cjs'),gcc=cp.spawnSync('gcc',['--version']).status===0;
const node=(f,...a)=>{const r=cp.spawnSync(process.execPath,[O+f,...a],{maxBuffer:1e8});assert.equal(r.status,0,String(r.stderr));return r.stdout;};
for(const [name,f,args,c] of [['story, endings, codes and lists of both roads','soumrak/test.cjs',[],1],['music on the enhanced Dream','soumrak/preview.cjs',['--test'],1],['music without the SID','soumrak/preview.cjs',['--legacy','--test'],1],['sky: one write a line, always in time','soumrak/raster-test.cjs',[]],['memory of the 68000 and the stack','soumrak/layout-test.cjs',[]],['sound mixer of Dream','mixer-test.cjs',[]],['MOVIE on the page','movie-test.cjs',[]]])
 test(name,{skip:c&&!gcc&&'gcc is missing'},()=>assert.match(String(node(f,...args)),/PASS/));
test('every tail is joined to the fox in every pose',()=>assert.equal(node('soumrak/fan-test.cjs').length,8*36*38*4*3));
long('every chapter in the emulator: 60 pictures a second, nothing left out, the stack stays away from the program',()=>{
 let seed=5;const rnd=n=>(seed=Math.imul(seed,1664525)+1013904223>>>0,(seed>>>8)%n);
 for(const [n,name] of WARPS.entries()){const t=dusk(),r=t.d.ram;t.warp(n);r.fill(0xa5,0xb400,0xbf00);const huds=new Set();let slow=54;
  for(let i=0;i<50;i++){t.stick((rnd(3)?FIRE:0)|(rnd(4)?[0,UP,DOWN,RIGHT][rnd(4)]:0));t.run(6);t.stick(rnd(2)?0:RIGHT);slow=Math.min(slow,t.flips(54));huds.add(t.hud());}
  assert.ok(slow>=52,name+': '+slow+' of 54');assert.equal(t.lost(),0,name+': left out');assert.equal(t.m.overrun,0,name);assert.equal(t.d.crash,'');assert.ok(!t.d.cpu.halted&&huds.size>2,name+' stands still');
  assert.ok(r.subarray(0xb400,0xbb00).every(v=>v===0xa5),name+': stack');}
});
