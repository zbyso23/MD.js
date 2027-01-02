'use strict';
/* BOXER LEAGUE on the Atari 7800 Dream, ST, STE, Amiga 500 and the Apple IIe: menus, the gym, whole bouts in every view, the replay, codes, the winner. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),path=require('node:path');
/* long playthroughs run only with FULL=1 (node tools/games.cjs test <game> --full): after a large change */
const long=(name,fn)=>test(name,{skip:process.env.FULL?false:'jen s --full'},fn);
const O=path.join(__dirname,'../../optional/'),{Atari7800,Cart7800}=require(O+'a7800/A7800-Machine.js'),{Dream}=require(O+'a7800/Dream.js'),State=require(O+'m68k/Machine-State.js'),{M}=require(O+'g3p/demo/boxer/moves.cjs');
const rom=new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+'g3p/G3P-Boxer-Dream.js'),'base64'))),TITLE=0,SELECT=1,LADDER=2,GYM=3,VERSUS=4,BOUT=5,CORNER=6,WINNER=7,REPLAY=8,CODE=9,ENTER=10,DEMO=12;
function start(g3p=true){
 const m=new Atari7800({cart:new Cart7800(rom)}),d=new Dream(m,{g3p});m.reset();const p=i=>d.ram[0x100+i],loud={v:0,diff:0};
 const run=(n,f)=>{for(let i=0;i<n;i++){m.runFrame();const [a,b]=m.takeAudio();for(let k=0;k<a.length;k++){loud.v=Math.max(loud.v,Math.abs(a[k]),Math.abs(b[k]));loud.diff=Math.max(loud.diff,Math.abs(a[k]-b[k]));}if(g3p){assert.equal(d.g3p.code,0);assert.equal(d.crash,'');}if(f&&f(i))return i;}return n;},tap=(j,n=14)=>{m.joystick(1,j);run(6);m.joystick(1,0);run(n);},until=(f,n=3000)=>{assert.ok(run(n,f)<n,'waiting, state '+p(0));};
 return {m,d,p,run,tap,until,loud};
}
const career=(q,view=0)=>{q.run(120);assert.equal(q.p(0),TITLE);q.tap(128,40);assert.equal(q.p(0),SELECT);q.tap(8,30);q.tap(1);q.tap(128,30);assert.equal(q.p(0),LADDER);assert.equal(q.p(7),10,'the last place');q.tap(1);q.tap(128,60);assert.equal(q.p(0),VERSUS);for(let i=0;i<view;i++)q.tap(8,30);q.tap(128,20);assert.equal(q.p(0),BOUT);};
/* somebody at the stick: goes near, strikes, guards */
/* the referee walks around: he is never between the two and never crosses the line from one to the other */
const referee=(q,k)=>{const s8=i=>q.p(i)<<24>>24;if(q.p(0)!==BOUT||q.p(1)===4){k.side=0;return;}const [rx,rz,ax,az,bx,bz]=[16,17,18,19,20,21].map(s8),lx=bx-ax,lz=bz-az,L=Math.hypot(lx,lz)||1,along=((rx-ax)*lx+(rz-az)*lz)/L,beside=((rx-ax)*lz-(rz-az)*lx)/L;if(along<=0||along>=L){k.side=0;return;}assert.ok(Math.abs(beside)>=3,'the referee is between the boxers');const side=Math.sign(beside);assert.ok(!k.side||side===k.side,'the referee went through');k.side=side;};
const boxer=(q,seed,look)=>{const k={side:0};let s=seed,i=0;const rnd=n=>{s=(s*1103515245+12345)&0x7fffffff;return (s>>8)%n;};q.until(()=>{referee(q,k);if(q.p(0)===WINNER)return true;if(q.p(0)===CORNER){q.m.joystick(1,i%40<6?128:0);}else if(q.p(1)===2)q.m.joystick(1,i%6<3?128:0);else if(i%13===0){const k=rnd(10);q.m.joystick(1,k<3?1:k<7?128|[0,1,4,8,2][rnd(5)]:k<8?rnd(16):0,k===8);}else if(i%13===4)q.m.joystick(1,i%26<13?1:0);if(look)look(i);i++;return false;},25000);q.m.joystick(1,0);return i;};
test('movements: whole, on the floor, punches reach the opponent',()=>{
 for(const [n,m] of Object.entries(M))for(const f of m.frames){assert.equal(f.length,13);for(const b of f){assert.ok(b.every(Number.isFinite),n);for(const c of [0,1,2])assert.ok(Math.abs(Math.hypot(b[c],b[4+c],b[8+c])-1)<.02,n);}const low=Math.max(f[11][7],f[12][7]);assert.ok(low<.9,n+' under the floor '+low);}
 for(const [n,b] of [['jab',4],['cross',6],['lhook',4],['rhook',6],['upper',6]]){const f=M[n].frames[M[n].hit][b],y=f[5]*3.4+f[7],z=f[9]*3.4+f[11];assert.ok(z>4.5&&y<-11&&y>-19,n+' '+z+' '+y);}
});
test('the gym: four exercises, good timing helps, three trainings only; the ladder and the code',()=>{
 const q=start();q.run(120);q.tap(128,40);q.tap(128,30);q.tap(128,60);assert.equal(q.p(0),GYM);const before=[11,12,13,14].map(q.p);
 for(let k=0;k<3;k++){q.tap(128,4);let was=0; /* the needle is white: press when it is in the middle */const g=q.d.g3p;q.until(()=>{const at=[...Array(160).keys()].find(x=>g.pixel(x,154)===15&&g.pixel(x,163)===15);if(was){if(--was===8)q.m.joystick(1,0);}else if(at!==undefined&&at>70&&at<90){q.m.joystick(1,128);was=14;}return q.p(10)===2-k;},4000);q.m.joystick(1,0);q.run(190);assert.equal(q.p(10),2-k);if(k<2)q.tap(8);}
 const after=[11,12,13,14].map(q.p);assert.ok(after.reduce((a,b)=>a+b)>=before.reduce((a,b)=>a+b)+5,before+' -> '+after);assert.equal(after[3],before[3]);q.tap(128,30);assert.equal(q.p(0),LADDER);assert.ok(new Set(q.m.pixels).size>5);
});
for(const [view,name] of [[0,'third person'],[1,'eyes'],[2,'television']])long('a bout, '+name+': every punch, sound, pictures, the winner, the same bout again in the replay',()=>{
 const q=start();career(q,view);const mine=new Set(),his=new Set();let f=q.d.g3p.stats.frames,n=0;n=boxer(q,5+view,()=>{mine.add(q.p(5));his.add(q.p(6));});const fps=(q.d.g3p.stats.frames-f)/n*60;
 for(const m of [2,3,4,5,6])assert.ok(mine.has(m),'my punch '+m);assert.ok([2,3,4,5,6].filter(m=>his.has(m)).length>=2);assert.ok(fps>28,'pictures a second '+fps);assert.ok(q.loud.v>.1&&q.loud.v<=1&&q.loud.diff>.005,'sound');const end=[2,3,4,8].map(q.p);assert.ok(end[3]<2);
 q.run(200);q.tap(128,30);q.tap(2);q.tap(2);q.tap(128,20);assert.equal(q.p(0),REPLAY);q.tap(8);q.tap(1);let last;q.until(()=>{if(q.p(1)===4)last=[2,3,4,8].map(q.p);return q.p(0)!==REPLAY;},20000);assert.deepEqual(last,end,'the replay ends the same');q.run(20);q.tap(128,40);if(!end[3])assert.equal(q.p(7),9,'one place up');assert.ok([LADDER].includes(q.p(0)));
});
test('photographers: no more than three flashes in a second',()=>{
 let was=false;const times=[];
 const r=start();career(r,2);boxer(r,3);let base=0;r.run(60);r.run(900,i=>{let s=0;for(let k=0;k<r.m.pixels.length;k+=7)s+=r.m.pixels[k]>>8&255;const on=base&&s>base*1.1;if(on&&!was)times.push(i);was=on;if(!on)base=s;return false;});assert.ok(times.length>=4,'flashes '+times.length);for(let i=3;i<times.length;i++)assert.ok(times[i]-times[i-3]>=60,'too fast '+times);
});
test('the code brings the boxer back, a wrong one is refused; snapshot; demonstration; without the card',()=>{
 const q=start();q.run(120);q.tap(128,40);q.tap(4,30);q.tap(1);q.tap(128,30);const stat=[11,12,13,14].map(q.p);q.tap(2);q.tap(128,30);assert.equal(q.p(0),CODE);
 const s=JSON.parse(JSON.stringify(State.save(q.m))),c=start();State.load(c.m,s);c.run(40);q.run(40);assert.deepEqual(c.m.pixels,q.m.pixels);
 const code=[...Array(27).keys()].map(i=>q.p(32+i)),write=v=>{const e=start();e.run(120);e.tap(2);e.tap(2);e.tap(128,30);assert.equal(e.p(0),ENTER);v.forEach((n,i)=>{for(let k=0;k<Math.min(n,32-n);k++)e.tap(n<=16?1:2,3);e.tap(128,6);});e.run(40);return e;};
 const good=write(code);assert.equal(good.p(0),LADDER);assert.deepEqual([11,12,13,14].map(good.p),stat);assert.equal(good.p(7),10);const bad=[...code];bad[5]=(bad[5]+1)&31;assert.equal(write(bad).p(0),ENTER,'one wrong letter');
 const d=start();d.run(120);d.tap(2);d.tap(128,60);assert.equal(d.p(0),DEMO);d.run(900);assert.ok(d.p(3)<255);d.tap(128,30);assert.equal(d.p(0),TITLE);
 const x=start(false);x.run(150);assert.ok(!x.d.running);assert.ok(new Set(x.m.pixels).size>=3,'the message');
});
/* ---- the same game on the other machines */
const fs=require('node:fs'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.concat([...fs.readFileSync(O+f,'utf8').matchAll(/'([A-Za-z0-9+/=]{1000,})'/g)].map(m=>Buffer.from(m[1],'base64')))));
const st=ste=>g3p=>{const {STMachine}=require(O+'atari/ST-Machine.js'),m=new STMachine({rom:un(ste?'atari/EmuTOS-256.js':'atari/EmuTOS-192.js'),ste,ram:1024,g3p});m.insert(0,un('g3p/G3P-Boxer-ST.js'),'B.ST');return m;},amiga=g3p=>{const {AmigaMachine}=require(O+'amiga/Amiga-Machine.js'),m=new AmigaMachine({rom:un('amiga/AROS-ROM.js'),ram:1024,g3p});m.insert(0,un('g3p/G3P-Boxer-Amiga.js'),'B.ADF');return m;};
const OTHERS={ST:{make:st(false),ram:m=>m.ram,at:0x600,roms:['atari/EmuTOS-192.js'],view:0,fps:18},STE:{make:st(true),ram:m=>m.ram,at:0x600,roms:['atari/EmuTOS-256.js'],view:1,fps:18},Amiga:{make:amiga,ram:m=>m.chip,at:0x110,roms:['amiga/AROS-ROM.js'],view:2,fps:20},
 Apple:{make:g3p=>{const Apple=require(O+'apple2/Apple2-Machine.js'),m=Apple.create(un('apple2/Apple2-ROM.js'),{dream:g3p});m.insert(0,un('g3p/G3P-Boxer-Apple2.js'),'B.DSK');return m;},ram:m=>m.dream.ram,at:0x7ed00,roms:['apple2/Apple2-ROM.js'],view:0,fps:24,hz:60,boot:6000}};
function begin(k){const m=k.make(true),g=m.g3p,p=i=>k.ram(m)[k.at+i],loud={v:0};const run=(n,f)=>{for(let i=0;i<n;i++){m.runFrame();for(const c of m.takeAudio())for(const v of c)loud.v=Math.max(loud.v,Math.abs(v));assert.equal(g.code,0);assert.ok(!m.cpu.halted);if(f&&f(i))return i;}return n;},tap=(j,n=14)=>{m.joystick(1,j);run(6);m.joystick(1,0);run(n);},until=(f,n=3000)=>{assert.ok(run(n,f)<n,'waiting, state '+p(0));};until(()=>g.stats.frames>5&&p(7)===10,k.boot||3000);run(60);return {m,d:{g3p:g},p,run,tap,until,loud};}
for(const [name,k] of Object.entries(OTHERS))long('BOXER LEAGUE '+name+': the gym, a code, a bout, sound, pictures, the same bout again in the replay, snapshot, without the card',()=>{
 const q=begin(k);q.tap(128,40);assert.equal(q.p(0),SELECT);q.tap(4,30);q.tap(1);q.tap(128,30);assert.equal(q.p(0),LADDER);const stat=[11,12,13,14].map(q.p);q.tap(2);q.tap(128,30);assert.equal(q.p(0),CODE);const code=[...Array(27).keys()].map(i=>q.p(32+i));
 /* a boxer from this machine goes on with the cartridge of the 7800 */
 const e=start();e.run(120);e.tap(2);e.tap(2);e.tap(128,30);assert.equal(e.p(0),ENTER);code.forEach(n=>{for(let i=0;i<Math.min(n,32-n);i++)e.tap(n<=16?1:2,3);e.tap(128,6);});e.run(40);assert.equal(e.p(0),LADDER);assert.deepEqual([11,12,13,14].map(e.p),stat);
 q.tap(128,30);assert.equal(q.p(0),LADDER);q.tap(128,60);assert.equal(q.p(0),GYM);for(let i=0;i<3;i++)q.tap(8,40);q.tap(2,30);assert.equal(q.p(0),LADDER);q.tap(1);q.tap(128,60);assert.equal(q.p(0),VERSUS);for(let i=0;i<k.view;i++)q.tap(8,30);q.tap(128,20);assert.equal(q.p(0),BOUT);
 const roms=k.roms.map(un),s=JSON.parse(JSON.stringify(State.save(q.m,{roms}))),c=k.make(true);State.load(c,s,{roms});for(const m of [q.m,c]){m.joystick(1,128);for(let i=0;i<30;i++){m.runFrame();m.takeAudio();}}assert.deepEqual(c.pixels,q.m.pixels);
 let f=q.d.g3p.stats.frames;q.loud.v=0;const mine=new Set(),n=boxer(q,7,()=>mine.add(q.p(5))),fps=(q.d.g3p.stats.frames-f)/n*(k.hz||50);assert.ok([2,3,4,5,6].every(m=>mine.has(m)));assert.ok(fps>=k.fps,'pictures a second '+fps);assert.ok(q.loud.v>.1&&q.loud.v<=1);
 const end=[2,3,4,8].map(q.p);q.run(200);q.tap(128,30);q.tap(2);q.tap(2);q.tap(128,20);assert.equal(q.p(0),REPLAY);q.tap(1);let last;q.until(()=>{if(q.p(1)===4)last=[2,3,4,8].map(q.p);return q.p(0)!==REPLAY;},20000);assert.deepEqual(last,end,'the replay ends the same');
 if(name==='Apple')return;const x=k.make(false);for(let i=0;i<1300;i++){x.runFrame();x.takeAudio();}assert.ok(!x.cpu.halted);assert.ok(new Set(x.pixels).size>=2,'the message');assert.equal(k.ram(x)[k.at+7]===10&&k.ram(x)[k.at]===0&&k.ram(x)[k.at+11]>0,false);
});
