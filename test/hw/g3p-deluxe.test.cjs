'use strict';
/* SERPENTINE DELUXE on the Atari 7800 Dream, ST, STE and Amiga 500: the track, a race with a robot at the wheel, bad driving. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),path=require('node:path');
/* long playthroughs run only with FULL=1 (node tools/games.cjs test <game> --full): after a large change */
const long=(name,fn)=>test(name,{skip:process.env.FULL?false:'jen s --full'},fn);
const O=path.join(__dirname,'../../optional/'),T=require(O+'g3p/demo/deluxe/track.cjs'),State=require(O+'m68k/Machine-State.js'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.concat([...fs.readFileSync(O+f,'utf8').matchAll(/'([A-Za-z0-9+/=]{1000,})'/g)].map(m=>Buffer.from(m[1],'base64')))));
const t=T.build(),{S,N}=t,limit=S.map(s=>Math.min(66,Math.sqrt(150/Math.max(.004,Math.abs(s.kl)))));for(let r=0;r<2;r++)for(let i=N-1;i>=0;i--)limit[i]=Math.min(limit[i],Math.sqrt(limit[(i+1)%N]**2+300));
const dream=(g3p,x='')=>{const {Atari7800,Cart7800}=require(O+'a7800/A7800-Machine.js'),{Dream}=require(O+'a7800/Dream.js'),m=new Atari7800({cart:new Cart7800(un('g3p/G3P-Deluxe-Dream'+x+'.js'))}),d=new Dream(m,{g3p});m.reset();return m;},st=ste=>(g3p,x='')=>{const {STMachine}=require(O+'atari/ST-Machine.js'),m=new STMachine({rom:un(ste?'atari/EmuTOS-256.js':'atari/EmuTOS-192.js'),ste,ram:1024,g3p});m.insert(0,un('g3p/G3P-Deluxe-ST'+x+'.js'),'D.ST');return m;},amiga=(g3p,x='')=>{const {AmigaMachine}=require(O+'amiga/Amiga-Machine.js'),m=new AmigaMachine({rom:un('amiga/AROS-ROM.js'),ram:1024,g3p});m.insert(0,un('g3p/G3P-Deluxe-Amiga'+x+'.js'),'D.ADF');return m;};
const M={Dream:{make:dream,card:m=>m.dream.g3p,ram:m=>m.dream.ram,at:0x100,hz:60,fps:57},ST:{make:st(false),card:m=>m.g3p,ram:m=>m.ram,at:0x600,hz:50,fps:28},STE:{make:st(true),card:m=>m.g3p,ram:m=>m.ram,at:0x600,hz:50,fps:28},Amiga:{make:amiga,card:m=>m.g3p,ram:m=>m.chip,at:0x110,hz:50,fps:29}};
test('the track closes, bends gently, its two jumps, loop and corkscrew are there',()=>{
 assert.ok(N<251);for(let i=0;i<N;i++){const a=S[i],b=S[(i+1)%N];assert.ok(Math.abs(Math.hypot(...T.add(b.p,a.p,-1))-5)<.8,'step '+i);assert.ok(T.dot(a.f,b.f)>.8&&T.dot(a.d,b.d)>.8,'joint '+i);assert.ok(Math.abs(T.dot(a.r,a.d))<1e-6&&Math.abs(T.dot(a.r,a.f))<1e-6);}
 const runs=k=>S.filter((s,i)=>s.kind===k&&S[(i-1+N)%N].kind!==k).length;assert.deepEqual([runs('gap'),runs('loop'),runs('rail')],[2,1,1]);assert.ok(Math.max(...S.map(s=>s.d[1]*-1))>.98,'upside down');assert.ok(T.order(t).every((o,i)=>o.includes((i+1)%N)&&o.length<=40));
});
for(const [name,q] of Object.entries(M)){
 const start=()=>{const m=q.make(true),g=q.card(m);let n=0;while(!(g.stats.frames>4&&q.ram(m)[q.at]===9)&&n++<1500)run(m,1);assert.ok(n<1400,'the title');run(m,40);return m;},run=(m,n,loud)=>{for(let i=0;i<n;i++){m.runFrame();const a=m.takeAudio();if(loud)for(const c of a)for(const v of c)loud.v=Math.max(loud.v,Math.abs(v));}},p=(m,i)=>q.ram(m)[q.at+i],s8=v=>v<<24>>24,go=m=>{m.joystick(1,128);run(m,8);m.joystick(1,0);run(m,20);assert.equal(p(m,0),0,'the grid');};
 long('SERPENTINE DELUXE '+name+': three laps, every trick, past some of the six',()=>{
  const m=start(),g=q.card(m),loud={v:0};go(m);let f=g.stats.frames,n=0,air=0,flights=0,was=0,high=0;const seen=[];
  while(p(m,0)<2&&n++<8000){const k=p(m,3),x0=s8(p(m,5))/8,jump=[1,2,3,4,5,6,7,8].some(d=>S[(k+d)%N].kind==='gap'),x=x0+Math.max(-6,Math.min(6,(x0-(seen[seen.length-6]??x0))*(jump?6:5))), // before a jump the car has to leave the road straight: nothing steers it in the air
   v=p(m,4),l=limit[(k+1)%N]*.9,want=jump?0:S[(k+3)%N].kl*18;let j=v<l?128:v>l+3?2:0;if(x<want-.4)j|=8;else if(x>want+.4)j|=4;if(p(m,10))j=n&16?128:0;seen.push(x0);m.joystick(1,j);run(m,1,loud);const a=p(m,7);if(a&&!was)flights++;was=a;air+=a;high=Math.max(high,s8(p(m,8)));assert.equal(g.code,0);}
  assert.equal(p(m,0),2,'the finish');assert.equal(p(m,2),4);assert.ok(p(m,6)<=2,'crashes '+p(m,6));assert.ok(p(m,1)<=5,'place '+p(m,1));assert.ok(flights>=6&&high>=2,'flights '+flights+' '+high);const fps=(g.stats.frames-f)/n*q.hz;assert.ok(fps>=q.fps,'pictures a second '+fps);assert.ok(loud.v>.05&&loud.v<=1);
 });
 long('SERPENTINE DELUXE '+name+': too slow for the loop, back on the road, snapshot, without the card',()=>{
  const m=start();go(m);let n=0;while(p(m,6)<1&&n++<5000){const v=p(m,4),x=s8(p(m,5))/8;m.joystick(1,p(m,0)!==1?0:(v<12?128:v>14?2:0)|(x<-.4?8:x>.4?4:0));run(m,1);}assert.equal(p(m,6),1);const at=p(m,3);assert.equal(S[at].kind,'loop','fell from the loop');m.joystick(1,0);run(m,q.hz*3);assert.equal(p(m,10),1,'again or the menu');m.joystick(1,128);run(m,8);m.joystick(1,0);run(m,20);assert.equal(p(m,9),0);assert.ok(p(m,3)<at,'a new run-up');
  if(name!=='STE'){const roms=name==='ST'?[un('atari/EmuTOS-192.js')]:name==='Amiga'?[un('amiga/AROS-ROM.js')]:[],s=JSON.parse(JSON.stringify(State.save(m,{roms}))),c=q.make(true);State.load(c,s,{roms});m.joystick(1,128);c.joystick(1,128);run(m,40);run(c,40);assert.deepEqual(c.pixels,m.pixels);assert.deepEqual(q.card(c).sram,q.card(m).sram);}
  const e=q.make(false);run(e,name==='Dream'?150:1100);assert.notEqual(q.ram(e)[q.at],9);assert.ok(new Set(e.pixels).size>=2,'the message');assert.ok(!e.cpu.halted);
 });
 test('SERPENTINE DELUXE '+name+': the garage, a random track, the editor, the show track again',()=>{
  const m=start(),g=q.card(m),tap=(j,n=14)=>{m.joystick(1,j);run(m,8);m.joystick(1,0);run(m,n);},until=(f,n=1500)=>{while(!f()&&n--)run(m,1);assert.ok(f());assert.equal(g.code,0);},models=()=>{const a=g.assets[1];return Buffer.from(g.sram.slice(a.at,a.at+a.size)).toString('latin1');};
  tap(8);tap(128,30);assert.equal(p(m,0),8,'the garage');tap(8);tap(8);tap(1);assert.equal(p(m,12),10,'blue formula');tap(128,30);assert.equal(p(m,0),9);
  const old=models();tap(8);tap(8);tap(128);until(()=>p(m,0)===0);assert.equal(p(m,11),1);assert.notEqual(models(),old,'new models');
  let far=0;const f=g.stats.frames;for(let i=0;i<q.hz*14;i++){m.joystick(1,p(m,10)?0:p(m,4)<30?128:0);run(m,1);far=Math.max(far,p(m,3)<230?p(m,3):0);}assert.ok(far>12&&g.stats.frames-f>14*q.fps*.7,'drives '+far);assert.equal(g.code,0);
  /* too slowly until something goes wrong, then the menu, twice: from the random track and from the edited one */
  const menu=()=>{m.joystick(1,0);until(()=>!p(m,10));until(()=>{const v=p(m,4),x=s8(p(m,5))/8;m.joystick(1,(v<12?128:v>14?2:0)|(x<-.4?8:x>.4?4:0));return p(m,10);},q.hz*150);m.joystick(1,0);run(m,30);tap(8);tap(128);until(()=>p(m,0)===9);run(m,40);};menu();
  const random=models();tap(4);tap(4);tap(128,20);assert.equal(p(m,0),7,'the editor');tap(1);tap(8);tap(1);tap(128);until(()=>p(m,0)===0);assert.equal(p(m,11),1);assert.notEqual(models(),random);menu();
  tap(4);tap(128);until(()=>p(m,0)===0);assert.equal(p(m,11),0);assert.ok(models()===old,'the show track is back');
 });
}
for(const name of ['Dream','ST','Amiga'])test('SERPENTINE DELUXE demo '+name+': one car, its colours, the editor right after the garage',()=>{
 const q=M[name],m=q.make(true,'-Demo'),g=q.card(m),run=n=>{for(let i=0;i<n;i++){m.runFrame();m.takeAudio();}},p=i=>q.ram(m)[q.at+i],press=(j,after)=>{m.joystick(1,j);run(10);m.joystick(1,0);run(after);};
 let n=0;while(!(g.stats.frames>4&&p(0)===9)&&n++<1500)run(1);assert.ok(n<1400,'the title');run(40);
 press(8,30);press(128,100);assert.equal(p(0),8,'the garage');press(2,30);press(8,30);assert.equal(p(12),1,'another colour, the same car');
 press(128,150);assert.equal(p(0),9);press(8,20);press(8,30);press(128,150);assert.equal(p(0),7,'the editor, no random track between');assert.equal(g.code,0);
});
