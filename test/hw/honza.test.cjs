'use strict';
/* HONZA Z BEROUNA: the packed disk is the one of the sources; the whole game from the title to the end through the joystick. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const O=path.join(__dirname,'../../optional/'),B=require(O+'apple2/honza/build.cjs'),{create}=require(O+'apple2/Apple2-Machine.js'),T=require(O+'studio/Targets.js'),EX=require(O+'studio/Examples.js'),S=n=>B.symbols.get(n),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64'))),rom=un('apple2/Apple2-ROM.js');
test('the packed game and the example of the studio are built from the sources in the repository',()=>{
 assert.deepEqual(un('apple2/Apple2-Honza.js'),B.disk);assert.equal(EX.apple2[2].project.asm,B.game);assert.deepEqual(T.build(T.parse(JSON.parse(JSON.stringify(EX.apple2[2].project)))).file,B.disk);
});
test('from the village to the wedding without losing a life, every screen, fast enough, music plays',()=>{
 // honza-run.txt: what to hold in each room, a letter is two steps of the game; found by a search over the real code
 const code={'.':0,r:8,l:4,u:1,R:9,L:5,d:2,x:128},runs=Object.fromEntries(fs.readFileSync(__dirname+'/honza-run.txt','utf8').trim().split('\n').map(l=>{const [r,s]=l.split(' ');return [r,[...s].map(c=>code[c])];})),m=create(rom),v=n=>m.main[S(n)];m.insert(0,B.disk.slice(),'HONZA.DSK');
 let live=false,over=false,k=0,steps=0,loud=0;const step=Object.getPrototypeOf(m.cpu).step,frame=()=>{m.runFrame();for(const q of m.takeAudio()[0])loud=Math.max(loud,Math.abs(q));};
 // the interrupt of the music may come right here and the same place is then passed twice
 m.cpu.step=function(){const pc=this.pc;if(pc===S('newgame')){m.main[S('seed')]=77;live=true;m.joystick(1,0);}else if(live&&pc===S('input')&&!v('forced')){m.joystick(1,(runs[v('room')]||[])[k>>1]||0);const r=step.call(this);if(this.pc===pc+2){k++;steps++;}return r;}else if(live&&pc===S('load'))k=0;else if(live&&pc===S('ending')){live=false;over=true;m.joystick(1,0);}return step.call(this);};
 for(let i=0;i<650;i++)frame();m.joystick(1,128);for(let i=0;i<12;i++)frame();m.joystick(1,0);let n=0;while(!live&&n++<5000)frame();assert.ok(live,'the game starts');
 const rooms=new Set();n=0;while(live&&n++<9000){frame();rooms.add(v('room'));assert.notEqual(v('st'),S('S_DEAD'),'fell in room '+v('room'));}assert.ok(over,'stuck in room '+v('room'));assert.equal(rooms.size,17);assert.ok(steps/n*60>11,'steps a second '+steps/n*60);assert.ok(loud>0.05&&loud<1);
 for(let i=0;i<5200;i++)frame();assert.equal(v('st'),S('S_JOY'));assert.ok(!m.cpu.halted);
});
test('rooms are fair: no trap a single board wide, no fire next to falling boards, spikes only in dead ends',()=>{
 const maps=[...fs.readFileSync(O+'apple2/honza/rooms.txt','utf8').matchAll(/^(\d+) .*\n((?:.{20}\n){11})/gm)];assert.equal(maps.length,18);
 for(const [,n,text] of maps){const g=text.split('\n').slice(0,11),at=(x,y)=>(g[y]||'')[x]||'#',solid=c=>'#=-GZ'.includes(c);for(let y=0;y<11;y++){
  for(const m of g[y].matchAll(/-+/g))assert.ok(m[0].length>=2,`room ${n}: one board at ${m.index},${y}`);
  for(let x=0;x<20;x++)if(g[y][x]==='^')for(let d=-1;d<=1;d++)assert.notEqual(at(x+d,y+1),'-',`room ${n}: fire at ${x},${y} by the boards`);
  for(const m of g[y].matchAll(/x+/g))assert.ok(solid(at(m.index-1,y))||solid(at(m.index+m[0].length,y)),`room ${n}: spikes in the way at ${m.index},${y}`);}}
});
test('a goose hit from the ground and from a jump lies visible on the ground, then something to eat is left',()=>{
 for(const jump of [false,true]){const m=create(rom),v=n=>m.main[S(n)],run=n=>{for(let i=0;i<n;i++){m.runFrame();m.takeAudio();}};m.insert(0,B.disk.slice(),'H.DSK');run(650);m.joystick(1,128);run(12);m.joystick(1,0);let n=0;while(v('room')!==13&&n++<5000)run(1);run(40);
  m.main[S('impx')]=60;m.main[S('impd')]=1;m.main[S('px')]=40;n=0;while(v('impx')-v('px')>18&&n++<300)run(1);if(jump){m.joystick(1,1);run(14);}m.joystick(1,128);run(14);m.joystick(1,0);let drawn=0;const step=Object.getPrototypeOf(m.cpu).step;m.cpu.step=function(){if(this.pc===S('draw')&&this.a===S('P_GOOSEKO'))drawn++;return step.call(this);};run(90);assert.ok(drawn>=8,'drawn '+drawn);run(60);assert.equal(v('impk'),1);assert.equal(v('energy'),8);assert.match(Buffer.from(m.main.subarray(0x400,0x4dc)).toString('latin1').slice(180,200),/[+sc]/);}
});
