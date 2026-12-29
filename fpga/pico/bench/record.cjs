'use strict';
/* Records measuring scenes from our games in the emulators: what the processor of the host really sends to the card. node record.cjs [name ...]. GPL-3.0-only.
 * scenes/<name>.bin: "G3PS", host, profile, frames (16 bits), bytes of the setup (32 bits), for every frame bytes, CRC-32 of the canvas and clocks of the emulated card (3 x 32 bits), the setup, the frames. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),vm=require('vm'),R=path.join(__dirname,'../../../'),O=R+'optional/',{G3P}=require(O+'g3p/G3P-Core.js');
const un=f=>new Uint8Array(zlib.gunzipSync(Buffer.concat([...fs.readFileSync(O+f,'utf8').matchAll(/['"`]([A-Za-z0-9+/=]{1000,})['"`]/g)].map(m=>Buffer.from(m[1],'base64')))));
const NAMES=['zx','c64','xe','a500','dream','st'],F=128,UP=1,DOWN=2,FRAMES=60;
const MAKE={
 c64(f){const {C64}=require(O+'c64/C64-Machine.js'),r=un('c64/C64-ROM.js'),m=new C64({basic:r.subarray(0,8192),kernal:r.subarray(8192,16384),chars:r.subarray(16384),g3p:true});m.media(un(f),'B.PRG');return m;},
 xe(f){const {AtariXE}=require(O+'atari8/XE-Machine.js'),r=un('atari8/XE-ROM.js'),m=new AtariXE({os:r.subarray(0,16384),basic:r.subarray(16384),g3p:true});m.media(un(f),'B.XEX');return m;},
 zx(f){const {Spectrum}=require(O+'studio/ZX-Machine.js'),env=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(R+'zx/vendor/Z80-mdzx.js','utf8'),env);const m=new Spectrum({rom:new Uint8Array(fs.readFileSync(R+'zx/roms/zx48.rom')),Z80:vm.runInContext('Z80',env),g3p:true});m.media(un(f),'B.TAP');return m;},
 dream(f){const {Atari7800,Cart7800}=require(O+'a7800/A7800-Machine.js'),{Dream}=require(O+'a7800/Dream.js'),m=new Atari7800({cart:new Cart7800(un(f))});new Dream(m,{g3p:true});m.reset();return m;},
 a500(f){const {AmigaMachine}=require(O+'amiga/Amiga-Machine.js'),m=new AmigaMachine({rom:un('amiga/AROS-ROM.js'),ram:1024,g3p:true});m.insert(0,un(f),'B.ADF');return m;}
};
const RAM={c64:[m=>m.ram,0x2f0],xe:[m=>m.ram,0x600],zx:[m=>m.mem,0x5b00],dream:[m=>m.dream.ram,0x100],a500:[m=>m.chip,0x110]};
class Player{
 constructor(host,file){this.host=host;this.m=MAKE[host](file);this.g=this.m.g3p||this.m.dream.g3p;}
 p(i){const [ram,at]=RAM[this.host];return ram(this.m)[at+i];}
 run(n){for(let i=0;i<n;i++){this.m.runFrame();this.m.takeAudio();if(this.g.code)throw new Error('karta hlásí chybu '+this.g.code);}}
 press(v,a=7,b=20){this.m.joystick(1,v);this.run(a);this.m.joystick(1,0);this.run(b);}
 until(f,n=4000){while(!f()){if(!n--)throw new Error('čekání, stav '+this.p(0));this.run(1);}}
}
let seed=11;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;},stick=(q,i)=>{if(i%8===0)q.m.joystick(1,rnd(10)<6?F|[0,1,4,8,2][rnd(5)]:UP);};
function bout8(q){q.until(()=>q.g.stats.frames>=4);q.run(60);q.press(F);q.until(()=>q.p(0)===1);q.run(30);q.press(F);q.until(()=>q.p(0)===2);q.run(20);q.press(UP);q.press(F);q.until(()=>q.p(0)===4);q.run(40);q.press(F);q.until(()=>q.p(0)===5&&q.p(1)===1);for(let i=0;i<150;i++){stick(q,i);q.run(1);}}
function bout16(q){q.until(()=>q.g.stats.frames>5&&q.p(7)===10);q.run(60);q.press(F,6,40);q.press(8,6,30);q.press(UP,6,14);q.press(F,6,30);if(q.p(0)!==2)throw new Error('žebříček, stav '+q.p(0));q.press(UP,6,14);q.press(F,6,60);q.press(F,6,20);q.until(()=>q.p(0)===5&&q.p(1)===1);for(let i=0;i<150;i++){stick(q,i);q.run(1);}}
function sub(q){q.until(()=>q.g.stats.frames>5&&q.p(23)===0x87);q.run(40);for(const v of [1,1,1,2,2,2])q.press(v,6,8);for(let i=0;i<3;i++)q.press(8,6,8);for(const v of [1,1,1,F])q.press(v,6,8);q.until(()=>q.p(0)===1);for(let i=0;i<600;i++){q.m.joystick(1,i%16<8?F:0);q.run(1);}}
const shoot=(q,i)=>q.m.joystick(1,i%16<8?F:0),SCENES={'boxer-xe':['xe','g3p/G3P-Boxer-XE.js',bout8,stick],'boxer-c64':['c64','g3p/G3P-Boxer-C64.js',bout8,stick],'boxer-zx':['zx','g3p/G3P-Boxer-ZX.js',bout8,stick],'boxer-dream':['dream','g3p/G3P-Boxer-Dream.js',bout16,stick],'sub87-dream':['dream','g3p/G3P-Sub87-Dream.js',sub,shoot],'boxer-amiga':['a500','g3p/G3P-Boxer-Amiga.js',bout16,stick]};
const w=(...v)=>v.flatMap(x=>[x&255,x>>8&255]);
/* the state of the card as commands */
function setup(g){
 const o=[12,0];if(g.v2&&!g.lite)o.push(0x20,4,...w(g.target&65535,g.target>>16));const order=g.assets.map((a,id)=>a&&{...a,id}).filter(Boolean).sort((a,b)=>a.at-b.at);
 for(const a of order){o.push(7,5,a.id,...w(a.w,a.h));for(let i=0;i<a.size;i+=252){const d=g.sram.subarray(a.at+i,a.at+Math.min(a.size,i+252));let z=true;for(const v of d)if(v){z=false;break;}if(!z||d.length<4)o.push(8,3+d.length,a.id,...w(i),...d);}}
 for(let i=0;i<256;i++){const m=g.materials.subarray(i*5,i*5+5);if(m[3])o.push(2,6,i,...m);}
 o.push(0x21,8,...w(g.cx,g.cy,g.focal,g.near),0x29,24,...w(...g.view),0x27,4,...g.light.map(v=>v&255));return o;
}
const pieces=(b,f)=>{let at=0;while(at<b.length){const n=b[at+1]+2;f(b.slice(at,at+n));at+=n;}};
const player=(host,profile)=>{const g=new G3P({host,hostClock:1e6});g.write(3,profile);return g;};
const feed=(g,packet)=>{for(const v of packet)g.write(1,v);g.run(1e9);if(g.code)throw new Error('přehrání: chyba '+g.code+' u příkazu '+packet[0]);if(packet[0]===15){g.staged=false;g.dmaLeft=0;}};
function record(name){
 const [host,file,go,play]=SCENES[name],q=new Player(host,file);go(q);const g=q.g,log=[],write=g.write,execute=g.execute;let first=null,canvas,profile;
 /* the record starts behind a PRESENT: the state of the card at that moment and what still waits in its queue */
 g.execute=function(op,n,from=-1){const r=execute.call(this,op,n,from);if(op===15&&!first){first=setup(this);canvas=this.sram.slice(0,this.stride*this.height);profile=this.profile;for(let i=2;i<this.count;i++)log.push(this.peek(i));}return r;};
 g.write=function(r,v){if(first){if((r&7)===1)log.push(v);if((r&7)===3||(r&7)===2&&v&1)throw new Error('změna profilu během záznamu');}return write.call(this,r,v);};
 for(let i=0,from=g.stats.frames;g.stats.frames<from+FRAMES+4&&i<4000;i++){play(q,i);q.run(1);}
 /* the same again on a card of our own: hashes and clocks */
 const c=player(host,profile);pieces(first,p=>feed(c,p));c.sram.set(canvas);let warm=[...first],now=[],k=0;/* the canvas is not in the scene, so a frame has to draw all of it */const frames=[];
 pieces(log,p=>{if(p.length<p[1]+2||frames.length===FRAMES)return;now.push(...p);const before=c.stats.clocks;feed(c,p);frames.clock=(frames.clock||0)+c.stats.clocks-before;if(p[0]===15){frames.push({bytes:now,crc:zlib.crc32(c.sram.subarray(0,c.stride*c.height)),clocks:frames.clock});k++;now=[];frames.clock=0;}});
 if(frames.length<FRAMES)throw new Error('jen '+frames.length+' obrazů');
 const head=Buffer.alloc(12+frames.length*12);head.write('G3PS',0,'latin1');head[4]=NAMES.indexOf(host);head[5]=profile;head.writeUInt16LE(frames.length,6);head.writeUInt32LE(warm.length,8);frames.forEach((f,i)=>{head.writeUInt32LE(f.bytes.length,12+i*12);head.writeUInt32LE(f.crc,16+i*12);head.writeUInt32LE(Math.round(f.clocks),20+i*12);});
 const out=Buffer.concat([head,Buffer.from(warm),...frames.map(f=>Buffer.from(f.bytes))]);fs.writeFileSync(path.join(__dirname,'scenes',name+'.bin'),out);const mean=f=>frames.reduce((a,x)=>a+f(x),0)/frames.length;
 console.log(`${name}: profil ${profile}, ${frames.length} obrazů, příprava ${warm.length} B, obraz průměrně ${mean(f=>f.bytes.length).toFixed(0)} B, karta 25 MHz ${(mean(f=>f.clocks)/25000).toFixed(1)} ms, nejvíc ${(Math.max(...frames.map(f=>f.clocks))/25000).toFixed(1)} ms`);
}
for(const n of process.argv.slice(2).length?process.argv.slice(2):Object.keys(SCENES))try{record(n);}catch(e){console.log(n+': '+e.message);process.exitCode=1;}
