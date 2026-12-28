/* MD.js Ultra: ZX Spectrum 48K for the studio: Z80 core, beam renderer and AY shared with the ZX page, beeper, tape, Kempston joystick. GPL-3.0-only. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,{ZXULA}=node?require('../../zx/ZX-ULA.js'):root.ZXULA,{ZXAY}=node?require('../../zx/ZX-AY.js'):root.ZXAY,{G3P}=node?require('../g3p/G3P-Core.js'):root.MDG3P||{},{zxRegister,zxTransfer}=node?require('../g3p/G3P-Hosts.js'):root.MDG3PHosts||{};
const FRAME=69888,CLOCK=3500000,LD_BYTES=0x556;
function tape(d){const out=[];let i=0;while(i+2<=d.length){const n=d[i]|d[i+1]<<8;i+=2;if(n<2||i+n>d.length)throw new Error('Kazeta je poškozená');out.push({flag:d[i],data:d.slice(i+1,i+n-1)});i+=n;}if(!out.length)throw new Error('Kazeta je prázdná');return out;}
class Spectrum{
 constructor({rom,Z80,sampleRate=44100,g3p=false}){
  if(!rom||rom.length!==16384)throw new Error('Spectrum potřebuje ROM o 16 KB');this.width=320;this.height=240;this.rom=rom;this.mem=new Uint8Array(65536);this.ula=new ZXULA(this.mem);this.pixels=this.ula.pixels;this.ay=new ZXAY(sampleRate);this.rate=sampleRate/CLOCK;this.audio=new Float32Array(8192);
  this.onFetch=null;this.first=false;this.now=0; // onFetch(pc) runs before every instruction and may throw; the processor then stands before it
  this.core=new Z80({mem_read:a=>{a&=65535;if(this.first){this.first=false;if(this.onFetch)this.onFetch(a);this.last=a;if(a===LD_BYTES&&this.blocks){this.load=true;return 0;}}return this.mem[a];},mem_write:(a,v)=>{a&=65535;if(a<0x4000)return;if(a<0x5b00&&this.mem[a]!==v)this.ula.runTo(this.t+6);this.mem[a]=v;},io_read:p=>this.input(p&65535),io_write:(p,v)=>this.output(p&65535,v)});
  const m=this;this.cpu={halted:false,get pc(){return m.core.getState().pc;},step(){m.step();}};this.g3p=g3p?new G3P({host:'zx',hostClock:CLOCK}):null;this.blocks=null;this.keysDown=new Set();this.stick=0;this.reset();
 }
 reset(){this.mem.fill(0);this.mem.set(this.rom);this.t=0;this.frames=0;this.level=0;this.sound=0;this.frac=0;this.sum=0;this.length=0;this.at=0;this.ayAt=0;this.ayOwed=0;this.typed=[];this.queue=null;this.ay.reset();if(this.g3p)this.g3p.power();this.core.reset();this.ula.t=0;if(this.blocks)this.start();}
 saveExtra(){return this.core.getState();}
 loadExtra(s){this.core.setState(s);}
 // --- one instruction
 step(){
  this.first=true;const n=this.core.run_instruction();this.first=false;this.t+=this.core.is_halted()?Math.max(4,n):n;if(this.load){this.load=false;this.loadBytes();}
  if(this.g3p)this.g3pBus();
  if(this.t>=FRAME){this.soundTo(FRAME);this.ula.endFrame();this.t-=FRAME;this.sound=0;this.frames++;this.ula.flash=!!(this.frames&16);this.ayTo(1);this.ayAt=0;this.core.interrupt(false,255);}
 }
 g3pBus(){const g=this.g3p;if(g.active)g.sync(this.frames*FRAME+this.t);if(g.dmaLeft&&this.t<FRAME)this.t=zxTransfer(g,this.frames,this.t,(a,v,t)=>{if(this.mem[a]!==v)this.ula.runTo(t);this.mem[a]=v;});}
 /* a stop thrown from onFetch would lose the delayed EI of the previous instruction */
 stopped(){if(this.mem[this.last]===0xfb){const s=this.core.getState();s.do_delayed_ei=true;this.core.setState(s);}this.first=false;}
 // --- ports
 input(p){
  if(this.g3p){const r=zxRegister(p);if(r>=0){this.g3p.sync(this.frames*FRAME+this.t);return this.g3p.read(r);}}
  if((p&0xc002)===0xc000)return this.ay.read();if(!(p&1)){let v=0xbf;for(let r=0;r<8;r++)if(!(p>>8+r&1))for(const k of this.keysDown){if((k>>3&7)===r)v&=~(1<<(k&7));if(k&64&&r===0)v&=~1;if(k&128&&r===7)v&=~2;}return v;}
  if(!(p&0xe0)){const s=this.stick;return (s&8?1:0)|(s&4?2:0)|(s&2?4:0)|(s&1?8:0)|(s&128?16:0);}return 255;
 }
 output(p,v){if(this.g3p){const r=zxRegister(p);if(r>=0){this.g3p.sync(this.frames*FRAME+this.t);this.g3p.write(r,v);return;}}if((p&0xc002)===0xc000)this.ay.select(v);else if((p&0xc002)===0x8000){this.ayTo(this.t/FRAME);this.ay.write(v);}if(!(p&1)){if((v&7)!==this.ula.border){this.ula.runTo(this.t+8);this.ula.border=v&7;}const l=v&16?1:0;if(l!==this.level){this.soundTo(this.t);this.level=l;}}}
 // --- sound: the beeper is added up into samples, the AY renders its share of the frame
 soundTo(t){let n=t-this.sound;this.sound=t;while(n>0){const need=(1-this.frac)/this.rate;if(n<need){this.sum+=this.level*n;this.frac+=n*this.rate;return;}this.sum+=this.level*need;n-=need;if(this.length<this.audio.length)this.audio[this.length++]=this.sum*this.rate;this.sum=0;this.frac=0;}}
 ayTo(part){const whole=this.rate*FRAME;const want=Math.floor((this.ayTotal||0)+whole*part)-(this.ayDone||0);if(want>0){const b=this.ay.render(want);(this.ayParts=this.ayParts||[]).push(b);this.ayDone=(this.ayDone||0)+want;}if(part===1)this.ayTotal=(this.ayTotal||0)+whole;}
 takeAudio(){const n=this.length,out=new Float32Array(n);this.ayRest=this.ayRest||[];for(const b of this.ayParts||[])for(const v of b)this.ayRest.push(v);this.ayParts=[];let d=this.dc||0;for(let i=0;i<n;i++){const v=this.audio[i]*0.35;d+=(v-d)*0.002;out[i]=v-d+(this.ayRest[i]||0)*0.5;}this.dc=d;this.ayRest.splice(0,n);if(this.ayRest.length>4000)this.ayRest.length=0;this.length=0;return [out,out];}
 // --- keys are row*8+bit, +64 with CAPS SHIFT, +128 with SYMBOL SHIFT
 key(k,down){if(down)this.keysDown.add(k);else this.keysDown.delete(k);}
 joystick(port,bits){if(port===1)this.stick=bits;}
 // --- tape: the ROM loads it, the blocks are handed over at its LD-BYTES routine
 media(data){this.blocks=data?tape(data):null;this.reset();}
 start(){this.block=0;this.queue=[49,41,8,10,56,128|40,128|40,48];} // LOAD "" and ENTER
 loadBytes(){
  const s=this.core.getState(),n=s.d<<8|s.e;let b=null;while(this.block<this.blocks.length){const q=this.blocks[this.block++];if(q.flag===(s.a&255)){b=q;break;}}
  const ok=!!b&&b.data.length>=n;if(ok&&s.flags.C)for(let i=0;i<n;i++){const a=s.ix+i&65535;if(a>=0x4000)this.mem[a]=b.data[i];}if(ok){s.ix=s.ix+n&65535;s.d=s.e=0;}s.flags.C=ok?1:0;s.pc=this.mem[s.sp]|this.mem[s.sp+1&65535]<<8;s.sp=s.sp+2&65535;this.core.setState(s);
 }
 runFrame(){
  if(this.queue&&this.frames>110){const i=(this.frames-111)/8|0,on=(this.frames-111)%8<4;this.keysDown.clear();if(i>=this.queue.length)this.queue=null;else if(on)this.keysDown.add(this.queue[i]);}
  const f=this.frames;while(this.frames===f)this.cpu.step();
 }
}
/* BASIC line for a tape: CLEAR below the program, LOAD "" CODE, RANDOMIZE USR start */
function makeTape(name,origin,code,start){
 const block=(flag,d)=>{const b=[flag,...d];b.push(b.reduce((a,v)=>a^v,0));return [b.length&255,b.length>>8,...b];},num=n=>[0xb0,34,...[...String(n)].map(c=>c.charCodeAt(0)),34],line=[0xfd,...num(origin-1),58,0xef,34,34,0xaf,58,0xf9,0xc0,...num(start),13],basic=[0,10,line.length&255,line.length>>8,...line];
 const head=(type,len,p1,p2)=>block(0,[type,...[...name.slice(0,10).padEnd(10)].map(c=>c.charCodeAt(0)&127),len&255,len>>8,p1&255,p1>>8,p2&255,p2>>8]);
 return Uint8Array.from([...head(0,basic.length,10,basic.length),...block(255,basic),...head(3,code.length,origin,32768),...block(255,code)]);
}
const ROW=['shift z x c v','a s d f g','q w e r t','1 2 3 4 5','0 9 8 7 6','p o i u y','enter l k j h','space symbol m n b'],AT={};ROW.forEach((r,i)=>r.split(' ').forEach((k,j)=>{AT[k]=i*8+j;}));
const KEYS={Enter:AT.enter,NumpadEnter:AT.enter,Space:AT.space,ShiftLeft:AT.shift,ShiftRight:AT.shift,ControlLeft:AT.symbol,Backspace:AT[0]|64,ArrowLeft:AT[5]|64,ArrowDown:AT[6]|64,ArrowUp:AT[7]|64,ArrowRight:AT[8]|64,Escape:AT.space|64};for(const c of 'abcdefghijklmnopqrstuvwxyz')KEYS['Key'+c.toUpperCase()]=AT[c];for(const c of '0123456789')KEYS['Digit'+c]=AT[c];
const SYMBOLS={};for(const [t,k] of Object.entries({'!':1,'@':2,'#':3,$:4,'%':5,'&':6,"'":7,'(':8,')':9,_:0,'<':'r','>':'t',';':'o','"':'p','-':'j','+':'k','=':'l',':':'z','?':'c','/':'v','*':'b',',':'n','.':'m'}))SYMBOLS[t]=AT[k]|128;for(const c of '0123456789')SYMBOLS[c]=AT[c];for(const c of 'abcdefghijklmnopqrstuvwxyz')SYMBOLS[c.toUpperCase()]=AT[c];
const api={Spectrum,makeTape,KEYS,SYMBOLS,AT};if(node)module.exports=api;root.MDZXMachine=api;
})(typeof window!=='undefined'?window:globalThis);
