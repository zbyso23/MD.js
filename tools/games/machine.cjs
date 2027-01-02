'use strict';
/* Starts any of our machines without a browser: for pictures, measuring and looking at what the card gets. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),vm=require('vm'),zlib=require('zlib'),R=path.join(__dirname,'../../'),O=R+'optional/';
/* the program inside a published file */
const payload=f=>{const b=fs.readFileSync(path.resolve(R,f)),un=q=>{try{return zlib.gunzipSync(q);}catch(e){return q;}};if(!/\.js$/.test(f))return new Uint8Array(un(b));return new Uint8Array(Buffer.concat([...b.toString().matchAll(/['"`]([A-Za-z0-9+\/=]{1000,})['"`]/g)].map(m=>un(Buffer.from(m[1],'base64')))));};
const kindOf=f=>/Dream|A7800/.test(f)?'a7800':/Amiga|ADF/.test(f)?'amiga':/-ST|\.ST/.test(f)?'st':/-XT|\.IMG/.test(f)?'xt':/C64/.test(f)?'c64':/XE/.test(f)?'xe':/Apple2/.test(f)?'apple2':'zx',EXT={a7800:'.a78',amiga:'.adf',st:'.st',xt:'.img',c64:'.prg',xe:'.xex',apple2:'.dsk',zx:'.tap'};
function open(f,{g3p=/G3P-/.test(f)&&!/LoadingGames/.test(f),kind=kindOf(f)}={}){const u=p=>payload('optional/'+p),game=payload(f);let m,ram,at,card=()=>m.g3p;
 if(kind==='c64'){const {C64}=require(O+'c64/C64-Machine.js'),C=u('c64/C64-ROM.js');m=new C64({basic:C.subarray(0,8192),kernal:C.subarray(8192,16384),chars:C.subarray(16384),g3p});m.media(game,'G.PRG');ram=()=>m.ram;at=0x2f0;}
 if(kind==='xe'){const {AtariXE}=require(O+'atari8/XE-Machine.js'),X=u('atari8/XE-ROM.js');m=new AtariXE({os:X.subarray(0,16384),basic:X.subarray(16384),g3p});m.media(game,'G.XEX');ram=()=>m.ram;at=0x600;}
 if(kind==='zx'){const {Spectrum}=require(O+'studio/ZX-Machine.js'),env=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(R+'zx/vendor/Z80-mdzx.js','utf8'),env);m=new Spectrum({rom:new Uint8Array(fs.readFileSync(R+'zx/roms/zx48.rom')),Z80:vm.runInContext('Z80',env),g3p});m.media(game,'G.TAP');ram=()=>m.mem;at=0x5b00;}
 if(kind==='a7800'){const {Atari7800,Cart7800}=require(O+'a7800/A7800-Machine.js'),{Dream}=require(O+'a7800/Dream.js');m=new Atari7800({cart:new Cart7800(game)});new Dream(m,{g3p});m.reset();ram=()=>m.dream.ram;at=0x100;card=()=>m.dream.g3p;}
 if(kind==='st'){const {STMachine}=require(O+'atari/ST-Machine.js');m=new STMachine({rom:u('atari/EmuTOS-192.js'),ste:false,ram:1024,g3p});m.insert(0,game,'G.ST');ram=()=>m.ram;at=0x600;}
 if(kind==='amiga'){const {AmigaMachine}=require(O+'amiga/Amiga-Machine.js');m=new AmigaMachine({rom:u('amiga/AROS-ROM.js'),ram:1024,g3p});m.insert(0,game,'G.ADF');ram=()=>m.chip;at=0x110;}
 if(kind==='apple2'){const {create}=require(O+'apple2/Apple2-Machine.js');m=create(u('apple2/Apple2-ROM.js'));m.insert(0,game,'G.DSK');ram=()=>m.ram;at=0;}
 if(kind==='xt')return xt(game);
 return {m,kind,card,probe:i=>ram()[at+i],run(n=1){for(let i=0;i<n;i++){m.runFrame();m.takeAudio();const c=card();if(c&&c.code)throw new Error('karta hlásí chybu '+c.code);}},stick(v){if(m.joystick)m.joystick(1,v);},hz:kind==='a7800'?60:50};}
/* a PC/XT with the card; the pictures are made from the video memory, a frame is a fiftieth of a second; the stick is the arrows, space and Enter */
function xt(game,video='vga'){const {PCMachine}=require(O+'pc/PC-Machine.js'),{XTDream}=require(O+'pc/PC-Dream.js'),pc=new PCMachine('xt',{videoAdapter:video}),c=new XTDream(pc);pc.mountDisk(0,game,'G.IMG');pc.run(100);pc.bootFloppy(0);pc.audio.setCapture(true);
 const CODES=[0x48,0x50,0x4b,0x4d,0x39];let held=0;const m={width:320,loud:0,key(code,down){pc.injectKey(code,down,null);},
  get pixels(){const v=pc.video,col=Array.from({length:16},(_,i)=>{const s=v.palette(i);return parseInt(s.slice(5,7),16)<<16|parseInt(s.slice(3,5),16)<<8|parseInt(s.slice(1,3),16);}),o=new Uint32Array(64000);for(let y=0;y<200;y++)for(let x=0;x<320;x++)o[y*320+x]=col[v.getPixel(x,y)||0];return o;}};
 return {m,pc,kind:'xt',card:()=>c.g3p,probe:i=>c.ram[0x7e000+i],hz:50,run(n=1){for(let i=0;i<n;i++){const end=pc.cpu.ticks+95400;while(pc.cpu.ticks<end)pc.run(5000);for(const v of pc.audio.samples)m.loud=Math.max(m.loud,Math.abs(v));pc.audio.samples.length=0;if(c.crash)throw new Error(c.crash);if(c.g3p.code)throw new Error('karta hlásí chybu '+c.g3p.code);}},
  stick(v){CODES.forEach((code,i)=>{const bit=i<4?1<<i:128;if((v^held)&bit)pc.injectKey(code,!!(v&bit),null);});held=v;}};}
function png(shots,w,cols,file){const h=shots[0].length/w,R_=Math.ceil(shots.length/cols),W=w*cols,b=Buffer.alloc((W*3+1)*h*R_);shots.forEach((q,i)=>{for(let k=0;k<w*h;k++){const x=((i/cols|0)*h+(k/w|0))*(W*3+1)+1+((i%cols)*w+k%w)*3;b[x]=q[k]&255;b[x+1]=q[k]>>8&255;b[x+2]=q[k]>>16&255;}});
 const T=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0;}),crc=d=>{let c=~0;for(const v of d)c=T[(c^v)&255]^c>>>8;return ~c>>>0;},ch=(t,d)=>{const l=Buffer.alloc(4),c=Buffer.alloc(4),q=Buffer.concat([Buffer.from(t),d]);l.writeUInt32BE(d.length);c.writeUInt32BE(crc(q));return Buffer.concat([l,q,c]);},I=Buffer.alloc(13);I.writeUInt32BE(W);I.writeUInt32BE(h*R_,4);I[8]=8;I[9]=2;
 fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',I),ch('IDAT',zlib.deflateSync(b)),ch('IEND',Buffer.alloc(0))]));}
module.exports={open,xt,payload,kindOf,EXT,png,R};
