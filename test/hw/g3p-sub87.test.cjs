'use strict';
/* RACE SUB-87 on the Atari 7800 Dream, ST, STE, the Amiga 500 and the Apple IIe with the Dream: maps, guns, the loop with a bomb, the keeper, cheats, snapshot. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),path=require('node:path');
/* long playthroughs run only with FULL=1 (node tools/games.cjs test <game> --full): after a large change */
const long=(name,fn)=>test(name,{skip:process.env.FULL?false:'jen s --full'},fn);
const O=path.join(__dirname,'../../optional/'),{Atari7800,Cart7800}=require(O+'a7800/A7800-Machine.js'),{Dream}=require(O+'a7800/Dream.js'),{AmigaMachine}=require(O+'amiga/Amiga-Machine.js'),State=require(O+'m68k/Machine-State.js'),Maps=require(O+'g3p/demo/sub87/maps.cjs'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.concat([...fs.readFileSync(O+f,'utf8').matchAll(/'([A-Za-z0-9+/=]{1000,})'/g)].map(m=>Buffer.from(m[1],'base64')))));
const ROM=un('amiga/AROS-ROM.js'),MACHINES={Dream:{make(g3p){const m=new Atari7800({cart:new Cart7800(un('g3p/G3P-Sub87-Dream.js'))}),d=new Dream(m,{g3p});m.reset();return m;},card:m=>m.dream.g3p,ram:m=>m.dream.ram,at:0x100,hz:60,fps:48,opt:undefined},Amiga:{make(g3p){const m=new AmigaMachine({rom:ROM,ram:1024,g3p});m.insert(0,un('g3p/G3P-Sub87-Amiga.js'),'S.ADF');return m;},card:m=>m.g3p,ram:m=>m.chip,at:0x110,hz:50,fps:21,opt:{roms:[ROM]}}};
const {STMachine}=require(O+'atari/ST-Machine.js'),st=(ste,file='g3p/G3P-Sub87-ST.js')=>{const rom=un(ste?'atari/EmuTOS-256.js':'atari/EmuTOS-192.js');return {make(g3p){const m=new STMachine({rom,ste,ram:1024,g3p});m.insert(0,un(file),'S.ST');return m;},card:m=>m.g3p,ram:m=>m.ram,at:0x600,hz:50,fps:17,opt:{roms:[rom]}};};MACHINES.ST=st(false);MACHINES.STE=st(true);
const Apple=require(O+'apple2/Apple2-Machine.js'),apple=(file='g3p/G3P-Sub87-Apple2.js')=>({make(g3p){const m=Apple.create(un('apple2/Apple2-ROM.js'),{dream:g3p});m.insert(0,un(file),'S.DSK');return m;},card:m=>m.g3p,ram:m=>m.dream.ram,at:0x7ed00,hz:60,fps:48,opt:undefined});MACHINES.Apple=apple();
const F=128,U=1,D=2,L=4,R=8;
test('RACE SUB-87: every map can be passed',()=>{for(const m of Maps.MISSIONS){const r=Maps.passable(m);assert.ok(r.ok,m.name+' '+r.x);assert.ok(m.tower.length>=3&&m.pod.length>=6);}});
for(const [name,k] of Object.entries(MACHINES)){
 const start=()=>{const m=k.make(true),g=k.card(m),p=i=>k.ram(m)[k.at+i],loud={v:0},run=n=>{for(let i=0;i<n;i++){m.runFrame();for(const c of m.takeAudio())for(const v of c)loud.v=Math.max(loud.v,Math.abs(v));assert.equal(g.code,0,'the card complains');}},tap=(v,a=6,b=8)=>{m.joystick(1,v);run(a);m.joystick(1,0);run(b);};let n=0;while(!(g.stats.frames>5&&p(23)===0x87)&&n++<3000)run(1);assert.ok(n<2900);run(40);return {m,g,p,run,tap,loud};};
 const cheat=(q,n,mission=0)=>{for(const v of [U,U,U,D,D,D])q.tap(v);assert.equal(q.p(24),1,'the line with cheats');for(let i=0;i<n;i++)q.tap(R);assert.equal(q.p(25),n);q.tap(U);q.tap(U);for(let i=0;i<mission;i++)q.tap(R);q.tap(U);q.tap(F);for(let i=0;i<150&&q.p(0)!==1;i++)q.run(1);assert.equal(q.p(0),1);assert.equal(q.p(1),mission);};
 test('RACE SUB-87 '+name+': guns, the bomb of a loop, pictures, sound, snapshot',()=>{
  const q=start(),{m,g,p,run,tap}=q;for(const v of [U,U,D,D,D])tap(v);assert.equal(p(24),0,'twice up is not enough');for(let i=0;i<3;i++)tap(U);for(let i=0;i<3;i++)tap(D);assert.equal(p(24),1);for(let i=0;i<3;i++)tap(R);tap(U);tap(U);tap(U);tap(F);for(let i=0;i<200&&p(0)!==1;i++)run(1);assert.equal(p(0),1);assert.deepEqual([6,7,8,9,10,11,26].map(p),[4,4,4,4,4,4,2]);
  let f=g.stats.frames;for(let i=0;i<300;i++){m.joystick(1,i%16<8?F:0);run(1);}const fps=(g.stats.frames-f)/300*k.hz;assert.ok(fps>=k.fps,'pictures a second '+fps);assert.ok(p(18)*256+p(19)>0,'score');assert.ok(q.loud.v>.05&&q.loud.v<=1);
  while(p(15))run(1);m.joystick(1,0);run(10);m.joystick(1,F);run(40);assert.ok(p(21)>20,'charging');m.joystick(1,F|D);run(4);m.joystick(1,D);let looped=0;for(let i=0;i<14;i++){run(1);looped=Math.max(looped,p(20));}m.joystick(1,0);assert.ok(looped>0,'the loop, charge '+p(21)+' dead '+p(15));run(60);assert.equal(p(20),0);
  const s=JSON.parse(JSON.stringify(State.save(m,k.opt))),c=k.make(true);State.load(c,s,k.opt);run(40);for(let i=0;i<40;i++){c.runFrame();c.takeAudio();}assert.deepEqual(c.pixels,m.pixels);
 });
 long('RACE SUB-87 '+name+': the whole mission, the pearl is hurt only when its eye is open, the end',()=>{
  const q=start(),{m,p,run}=q;cheat(q,2);let i=0,hp=0,opened=0,shut=0,closedHits=0,t=0;while(p(0)===1&&i++<22000){const boss=p(12),y=p(4),want=boss?88:70+30*Math.sin(i/90),fire=i%14<6?F:0;m.joystick(1,fire|(y<want-3?D:y>want+3?U:0));const was=p(14);run(1);if(boss){t++;if(p(14))opened++;else shut++;if(hp&&p(13)<hp&&!p(14)&&!was)closedHits++;hp=p(13);}}
  assert.equal(p(0),2,'the pearl is beaten');assert.ok(opened>40&&shut>150,'open '+opened+' shut '+shut);assert.equal(closedHits,0,'it cannot be hurt when shut');m.joystick(1,0);let n=0;while(p(0)===2&&n++<900)run(1);run(90);assert.deepEqual([p(0),p(1)],[1,1],'the second mission follows');
 });
 long('RACE SUB-87 '+name+': TITAN, the bow opens only when both turbines stand still, the end',()=>{
  const q=start(),{m,p,run}=q;cheat(q,2,1);let i=0,hp=0,bad=0,open=0,was=0;while(p(0)===1&&i++<24000){const boss=p(12),y=p(4),want=!boss?88:!p(28)?50:!p(29)?126:88;m.joystick(1,(i%14<6?F:0)|(y<want-3?D:y>want+3?U:0));run(1);if(boss){if(p(14)&&!was){if(!(p(28)>0&&p(29)>0))run(1);/* the game may be just writing the state */assert.ok(p(28)>0&&p(29)>0,'both turbines stand still');}if(p(14))open++;if(hp&&p(13)<hp&&!p(14)&&!was)bad++;hp=p(13);was=p(14);}}
  assert.equal(p(0),2,'the ship goes down');assert.ok(open>60);assert.equal(bad,0);m.joystick(1,0);let n=0;while(p(0)===2&&n++<900)run(1);run(90);assert.deepEqual([p(0),p(1)],[1,2],'the third mission follows');
 });
 long('RACE SUB-87 '+name+': the dragon, only the glowing ring outside a pipe can be broken, five rings and then the head',()=>{
  const q=start(),{m,p,run}=q;cheat(q,2,2);let i=0,hp=0,bad=0,was=0,f=0,n=0;const pops=new Set();while(p(0)===1&&i++<26000){const boss=p(12),y=p(4),w=boss?p(45)?Math.max(20,Math.min(156,p(47))):88:88;m.joystick(1,(i%14<6?F:0)|(y<w-3?D:y>w+3?U:0)|(boss&&p(3)>15?L:0));const a=q.g.stats.frames;run(1);if(boss){n++;f+=q.g.stats.frames-a;pops.add(p(43));if(hp&&p(13)<hp&&!p(14)&&!was)bad++;hp=p(13);was=p(14);}}
  assert.equal(p(0),2,'the dragon is beaten');assert.equal(pops.size,6);assert.equal(bad,0);assert.ok(f/n*k.hz>=k.fps-1,'pictures a second '+f/n*k.hz);
 });
 long('RACE SUB-87 '+name+': LANTERN can be hurt only after fire bursts its shell',()=>{
  const q=start(),{m,p,run}=q;cheat(q,2,3);let i=0,hp=0,bad=0,was=0,breaks=0;while(p(0)===1&&i++<26000){const boss=p(12),y=p(4),x=p(3)*2,wx=!boss?50:p(48)?60:Math.max(22,Math.min(120,([146,206,266][p(49)]||206)-130));m.joystick(1,(i%14<6?F:0)|(y<85?D:y>91?U:0)|(x<wx-4?R:x>wx+4?L:0));run(1);if(boss){if(p(14)&&!was)breaks++;if(hp&&p(13)<hp&&!p(14)&&!was)bad++;hp=p(13);was=p(14);}}
  assert.equal(p(0),2,'the angler is beaten');assert.ok(breaks>=1);assert.equal(bad,0);
 });
 long('RACE SUB-87 '+name+': the race in the middle, NOVA for the winner, a keeper with three lives, the finale and back to the menu',()=>{
  const q=start(),{m,p,run}=q,s8=v=>v<<24>>24;cheat(q,2,4);let i=0,raced=0,f=0,hp=0,bad=0,was=0,nova=0;const lives=new Set();while(p(0)===1&&i++<26000){if(p(52)){const x=s8(p(56)),y=s8(p(57)),X=s8(p(58)),Y=s8(p(59));m.joystick(1,(X>x+6?R:X<x-6?L:0)|(Y>y+6?D:Y<y-6?U:0)|(i%200<90?F:0));const a=q.g.stats.frames;run(1);raced++;f+=q.g.stats.frames-a;if(!p(52)){assert.equal(p(53),1,'SUB-86 is beaten');nova=p(60);}continue;}
   const boss=p(12),y=p(4),w=boss?Math.max(20,Math.min(156,p(51))):88;m.joystick(1,((p(60)>1?i%130<96:i%14<6)?F:0)|(y<w-3?D:y>w+3?U:0));run(1);if(boss){lives.add(p(61));if(hp&&p(13)<hp&&!p(14)&&!was)bad++;hp=p(13);was=p(14);}}
  assert.equal(p(0),2,'the last keeper is beaten');assert.ok(raced>30*k.hz&&raced<70*k.hz,'the race took '+raced);assert.ok(f/raced*k.hz>=k.fps,'pictures a second '+f/raced*k.hz);assert.equal(nova,2);assert.deepEqual([...lives],[0,1,2]);assert.equal(bad,0);
  m.joystick(1,0);let n=0;while(p(0)===2&&n++<900)run(1);assert.equal(p(0),4,'the finale');q.loud.v=0;run(300);assert.ok(q.loud.v>.05,'the fanfare');q.tap(F);run(60);assert.equal(p(0),0,'the menu');
 });
 for(const [mission,what] of [[0,'the wall has a gap'],[2,'the dragon charges where its line was'],[4,'two lanes are safe']])long('RACE SUB-87 '+name+': the special of a keeper can be dodged, '+what,()=>{
  const q=start(),{m,p,run}=q;cheat(q,1,mission);let i=0,seen=0,steps=0,was=0,want=88,hits=0,dead=0;while(p(0)===1&&seen<2&&i++<20000){
   if(p(52)){m.joystick(1,i%200<90?F:0);run(1);continue;}const boss=p(12),sp=p(63),y=p(4),x=p(3)*2;if(boss&&sp){if(!was){hits=p(15);}steps++;want=mission===0?8+14.5*(p(64)+1.5):mission===2?p(65)>88?p(65)-52:p(65)+52:[0,1,2,3,4].filter(k=>!(p(64)>>k&1)).map(k=>18+35*k).sort((a,b)=>Math.abs(a-y)-Math.abs(b-y))[0];}else want=boss?mission===2?20:88:70+30*Math.sin(i/90);
   m.joystick(1,(i%14<6&&(!boss||mission===2)?F:0)|(y<want-3?D:y>want+3?U:0)|(boss&&x>60?L:0));run(1);if(boss&&sp&&!hits&&p(15))dead++;if(was&&!sp)seen++;was=boss?sp:0;}
  assert.equal(seen,2,'the attack came twice');assert.ok(steps>100);assert.equal(dead,0,'who dodges lives');
 });
 if(name!=='Apple')test('RACE SUB-87 '+name+': without the card only a message',()=>{const m=k.make(false);for(let i=0;i<2000;i++){m.runFrame();m.takeAudio();}assert.notEqual(k.ram(m)[k.at+23],0x87);assert.ok(new Set(m.pixels).size>=2);});
}
for(const [name,k] of [['ST',st(false,'g3p/G3P-Sub87-ST-Demo.js')],['Apple',apple('g3p/G3P-Sub87-Apple2-Demo.js')]])long('RACE SUB-87 '+name+', the demo: two missions, then the end of the demo',()=>{
 if(name==='ST'){const text=f=>Buffer.from(un(f)).toString('latin1'),full=text('g3p/G3P-Sub87-ST.js'),demo=text('g3p/G3P-Sub87-ST-Demo.js');for(const w of ['PIPEWORKS','BLACK SMOKERS','ABYSS FINISH LINE']){assert.ok(full.includes(w),w);assert.ok(!demo.includes(w),w);}assert.ok(demo.includes('HARBOUR 87')&&demo.includes('TITAN GRAVEYARD')&&demo.includes('END OF THE DEMO'));} /* the Apple disk is packed */
 const m=k.make(true),p=i=>k.ram(m)[k.at+i],run=n=>{for(let i=0;i<n;i++){m.runFrame();m.takeAudio();if(m.g3p)assert.equal(m.g3p.code,0);}},tap=v=>{m.joystick(1,v);run(6);m.joystick(1,0);run(8);};let n=0;while(!(m.g3p.stats.frames>5&&p(23)===0x87)&&n++<3000)run(1);run(40);for(const v of [U,U,U,D,D,D])tap(v);tap(R);tap(R);tap(U);tap(U);for(let i=0;i<9;i++)tap(R);
 /* the choice of missions goes round after the second one: nine steps end on it */
 tap(U);tap(F);for(let i=0;i<200&&p(0)!==1;i++)run(1);assert.deepEqual([p(0),p(1)],[1,1]);
 let i=0;while(p(0)===1&&i++<24000){const boss=p(12),y=p(4),want=!boss?88:!p(28)?50:!p(29)?126:88;m.joystick(1,(i%14<6?F:0)|(y<want-3?D:y>want+3?U:0));run(1);}assert.equal(p(0),2,'TITAN is beaten');m.joystick(1,0);n=0;while(p(0)===2&&n++<900)run(1);assert.equal(p(0),4,'the end of the demo and not a third mission');run(400);tap(F);run(60);assert.equal(p(0),0,'the menu');
});
