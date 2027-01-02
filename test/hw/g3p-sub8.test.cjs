'use strict';
/* RACE SUB-87 for 8 bits with the G3P V1: all five missions to their ends, special attacks, cheats, snapshot. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
/* long playthroughs run only with FULL=1 (node tools/games.cjs test <game> --full): after a large change */
const long=(name,fn)=>test(name,{skip:process.env.FULL?false:'jen s --full'},fn);
const O=path.join(__dirname,'../../optional/'),ZX=path.join(__dirname,'../../zx/'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.concat([...fs.readFileSync(O+f,'utf8').matchAll(/'([A-Za-z0-9+/=]{1000,})'/g)].map(m=>Buffer.from(m[1],'base64'))))),State=require(O+'m68k/Machine-State.js');
const {Spectrum}=require(O+'studio/ZX-Machine.js'),env=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(ZX+'vendor/Z80-mdzx.js','utf8'),env);const ZR=new Uint8Array(fs.readFileSync(ZX+'roms/zx48.rom')),Z80=vm.runInContext('Z80',env);
const {C64}=require(O+'c64/C64-Machine.js'),{AtariXE}=require(O+'atari8/XE-Machine.js'),CR=un('c64/C64-ROM.js'),XR=un('atari8/XE-ROM.js');
const MACHINES={
 C64:{make:g3p=>{const m=new C64({basic:CR.subarray(0,8192),kernal:CR.subarray(8192,16384),chars:CR.subarray(16384),g3p});m.media(un('g3p/G3P-Sub87-C64.js'),'S.PRG');return m;},ram:m=>m.ram,at:0x2f0,fps:9,roms:[CR]},
 XE:{make:g3p=>{const m=new AtariXE({os:XR.subarray(0,16384),basic:XR.subarray(16384),g3p});m.media(un('g3p/G3P-Sub87-XE.js'),'S.XEX');return m;},ram:m=>m.ram,at:0x600,fps:12,roms:[XR]},
 ZX:{make:g3p=>{const m=new Spectrum({rom:ZR,Z80,g3p});m.media(un('g3p/G3P-Sub87-ZX.js'),'S.TAP');return m;},ram:m=>m.mem,at:0x5b00,fps:22,roms:[ZR]}};
const F=128,U=1,D=2,R=8;
for(const [name,k] of Object.entries(MACHINES)){
 const start=()=>{const m=k.make(true),g=m.g3p,p=i=>k.ram(m)[k.at+i],loud={v:0},run=n=>{for(let i=0;i<n;i++){m.runFrame();for(const c of m.takeAudio())if(c.length)for(const v of c)loud.v=Math.max(loud.v,Math.abs(v));else loud.v=Math.max(loud.v,Math.abs(c));assert.equal(g.code,0,'the card complains');}},tap=(v,a=6,b=12)=>{m.joystick(1,v);run(a);m.joystick(1,0);run(b);};let n=0;while(p(23)!==0x87&&n++<2500)run(1);assert.ok(n<2400,'the title');run(40);return {m,g,p,run,tap,loud};};
 const cheat=(q,n,mission)=>{for(const v of [U,U,U,D,D,D])q.tap(v);assert.equal(q.p(21),1,'the line with cheats');for(let i=0;i<n;i++)q.tap(R);assert.equal(q.p(22),n);q.tap(U);q.tap(U);for(let i=0;i<mission;i++)q.tap(R);q.tap(U);q.tap(F);let i=0;while(q.p(0)!==1&&i++<1500)q.run(1);assert.deepEqual([q.p(0),q.p(1)],[1,mission]);};
 long('RACE SUB-87 '+name+': title, guns, the loop with a bomb, sound, snapshot',()=>{
  const q=start(),{m,p,run,tap}=q;for(const v of [U,U,D,D,D])tap(v);assert.equal(p(21),0,'twice up is not enough');cheat(q,3,0);assert.equal(p(29),4,'all weapons');let f=q.g.stats.frames;for(let i=0;i<400;i++){m.joystick(1,i%16<8?F:0);run(1);}const fps=(q.g.stats.frames-f)/8;assert.ok(fps>=k.fps,'pictures a second '+fps);assert.ok(q.loud.v>.03&&q.loud.v<=1,'sound '+q.loud.v);
  while(p(9))run(1);m.joystick(1,F);run(60);assert.ok(p(19)>20,'charging');m.joystick(1,F|D);run(6);m.joystick(1,D);let looped=0;for(let i=0;i<16;i++){run(1);looped=Math.max(looped,p(20));}m.joystick(1,0);assert.ok(looped>0,'the loop');run(80);assert.equal(p(20),0);
  const s=JSON.parse(JSON.stringify(State.save(m,{roms:k.roms}))),c=k.make(true);State.load(c,s,{roms:k.roms});run(40);for(let i=0;i<40;i++){c.runFrame();c.takeAudio();}assert.deepEqual(c.pixels,m.pixels);
 });
 for(const [M,boss] of ['the pearl','TITAN','the dragon','LANTERN','SUB-86 and the core'].entries())long('RACE SUB-87 '+name+': mission '+(M+1)+', '+boss+' with a special attack is beaten, it is hurt only when it can be',()=>{
  const q=start(),{m,p,run}=q;cheat(q,2,M);let i=0,t=0,f=0,special=0,bad=0,hp=0,was=1,last=0;while(p(0)===1&&i++<16000){const b=p(6),y=p(4);let w=75+30*Math.sin(i/80);if(b){w=88;if(M===1)w=!p(17)?50:!p(18)?126:88;if(M===2)w=p(26)||88;if(M===4)w=p(27);}m.joystick(1,(i%14<6?F:0)|(y<w-4?D:y>w+4?U:0));const a=q.g.stats.frames;run(1);
   if(b&&p(6)){t++;f+=q.g.stats.frames-a;if(p(14)&&!last)special++;last=p(14);if(hp&&p(7)<hp&&!p(8)&&!was)bad++;hp=p(7);was=p(8);}}
  assert.equal(p(0),2,'the keeper is beaten');assert.ok(special>=1,'the special attack');assert.ok(bad<=2,'hurt when closed '+bad);assert.ok(f/t*50>=k.fps-2,'pictures a second '+f/t*50);m.joystick(1,0);let n=0;while(p(0)===2&&n++<900)run(1);
  if(M<4){n=0;while(!(p(0)===1&&p(1)===M+1)&&n++<900)run(1);assert.deepEqual([p(0),p(1)],[1,M+1],'the next mission');}else{assert.equal(p(0),4,'the finale');run(200);q.tap(F);run(60);assert.equal(p(0),0,'the menu');}
 });
 test('RACE SUB-87 '+name+': without the card only a message',()=>{const m=k.make(false);for(let i=0;i<900;i++){m.runFrame();m.takeAudio();}assert.notEqual(k.ram(m)[k.at+23],0x87);assert.ok(new Set(m.pixels).size>=2);});
}
test('loading pictures of the Spectrum: white from the centre, colours from the edges; five pictures on the tape LoadingGames',()=>{
 const load=(f,n)=>{const m=new Spectrum({rom:ZR,Z80,g3p:false});m.media(un('g3p/'+f),'S.TAP');const seen=[];for(let i=0;i<n;i++){m.runFrame();m.takeAudio();seen.push([m.mem[0x5800+11*32+15],m.mem[0x5800],m.mem.subarray(0x4000,0x5800).reduce((a,v)=>a+(v?1:0),0),m.mem.subarray(0x5800,0x5b00).filter(v=>v!==7).length]);}return seen;};
 const one=load('G3P-Sub87-ZX.js',800),black=one.findIndex(q=>q[2]>2000&&q[3]===0),edge=one.findIndex((q,i)=>i>black&&q[1]!==7),centre=one.findIndex((q,i)=>i>black&&q[0]!==7);assert.ok(black>0&&edge>black&&centre-edge>250,[black,edge,centre].join());
 const all=load('G3P-LoadingGames-ZX.js',4200);let full=0,was=0;for(const q of all){const now=q[2]>2500&&q[3]>300;if(now&&!was)full++;was=now;}assert.equal(full,5);
});
