/* MD.js Ultra: enhanced Apple IIe, 128 KB, NTSC: 65C02, soft switches, every video mode from the bus cycle by cycle with
 * colours made of the dots as a television does it, speaker, keyboard, paddles, Mockingboard, Disk II in slot 6. Original code, GPL-3.0-only. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,{M65C02}=node?require('../m6502/M65C02-Core.js'):root.MDM65C02,{DiskII,Floppy}=node?require('./Disk-II.js'):root.MDDiskII,{G3P}=node?require('../g3p/G3P-Core.js'):root.MDG3P||{};
const CLOCK=1020484,WIDTH=576,LINES=192,rgb=(r,g,b)=>(0xff000000|b<<16|g<<8|r)>>>0;
const COLOURS=[[0,0,0],[227,30,96],[96,78,189],[255,68,253],[0,163,96],[156,156,156],[20,207,253],[208,195,255],[96,114,3],[255,106,60],[156,156,156],[255,160,208],[20,245,60],[208,221,141],[114,255,208],[255,255,255]].map(c=>rgb(...c));
const DOUBLE=new Uint16Array(256);for(let v=0;v<256;v++){let d=0;for(let i=0;i<7;i++)if(v>>i&1)d|=3<<i*2;DOUBLE[v]=d;} // seven dots at half the speed
const MONO={colour:null,white:rgb(255,255,255),green:rgb(80,255,120),amber:rgb(255,190,60)};
/* 6522 and AY-3-8910, twice: Mockingboard in slot 4 */
class Voice{
 constructor(rate){this.rate=CLOCK/8/rate;this.r=new Uint8Array(16);this.sel=0;this.count=[0,0,0];this.out=[0,0,0];this.noise=1;this.nc=0;this.ec=0;this.es=0;this.eh=false;this.frac=0;this.half=0;}
 write(v){this.r[this.sel&15]=v;if(this.sel===13){this.es=0;this.ec=0;this.eh=false;}}
 tick(){
  const r=this.r;for(let c=0;c<3;c++){const p=Math.max(1,r[c*2]|(r[c*2+1]&15)<<8);if(++this.count[c]>=p){this.count[c]=0;this.out[c]^=1;}}
  if(this.half^=1){if(++this.nc>=Math.max(1,r[6]&31)){this.nc=0;this.noise=this.noise>>1|((this.noise^this.noise>>3)&1)<<16;}if(!this.eh&&++this.ec>=Math.max(1,r[11]|r[12]<<8)){this.ec=0;if(++this.es>=32){const s=r[13]&15;if(s<8||s&1){this.eh=true;this.es=31;}else this.es=0;}}}
 }
 envelope(){const s=this.r[13]&15,n=this.es&15,second=this.es>15;if(s<4)return second||this.eh?0:15-n;if(s<8)return second||this.eh?0:n;const up=!!(s&4),alt=!!(s&2);if(this.eh)return up!==alt?15:0;return (up!==(alt&&second))?n:15-n;}
 sample(){this.frac+=this.rate;let n=0,sum=0;while(this.frac>=1){this.frac-=1;this.tick();n++;const e=this.envelope();for(let c=0;c<3;c++){const m=this.r[7]>>c,on=(this.out[c]|m&1)&(this.noise|m>>3&1)&1,v=this.r[8+c];if(on)sum+=LEVEL[v&16?e:v&15];}}if(n)this.lastOut=sum/n;return this.lastOut||0;}
}
const LEVEL=Array.from({length:16},(_,i)=>i?Math.pow(2,(i-15)/2):0);
class Via{ // as much of the 6522 as the card uses: ports to the AY and both timers with interrupts
 constructor(voice,now){this.voice=voice;this.now=now;this.reset();}
 reset(){this.ora=this.orb=this.ddra=this.ddrb=0;this.acr=this.pcr=this.ifr=this.ier=0;this.t1=0xffff;this.l1=0xffff;this.t2=0xffff;this.l2=0xff;this.start1=this.start2=0;this.end1=this.end2=Infinity;}
 sync(){const n=this.now();if(n>=this.end1){this.ifr|=0x40;if(this.acr&0x40){const p=this.l1+2;while(this.end1<=n)this.end1+=p;}else this.end1=Infinity;}if(n>=this.end2){this.ifr|=0x20;this.end2=Infinity;}}
 get irq(){return !!(this.ifr&this.ier&0x7f);}
 left(start,from){return from-(this.now()-start)&0xffff;}
 read(r){this.sync();switch(r){case 0:return this.orb&this.ddrb|~this.ddrb&255;case 1:case 15:return this.ddra===255?this.ora:this.bus();case 2:return this.ddrb;case 3:return this.ddra;case 4:this.ifr&=~0x40;return this.counter1()&255;case 5:return this.counter1()>>8;case 6:return this.l1&255;case 7:return this.l1>>8;case 8:this.ifr&=~0x20;return this.left(this.start2,this.t2)&255;case 9:return this.left(this.start2,this.t2)>>8;case 11:return this.acr;case 12:return this.pcr;case 13:return this.ifr&0x7f|(this.irq?128:0);case 14:return this.ier|128;}return 0;}
 counter1(){return this.acr&0x40&&this.end1<Infinity?this.end1-this.now()-1&0xffff:this.left(this.start1,this.t1);}
 bus(){return (this.orb&7)===5?this.voice.r[this.voice.sel&15]:255;}
 write(r,v){this.sync();switch(r){
  case 0:{this.orb=v;const c=v&this.ddrb;if(!(c&4)){this.voice.r.fill(0);this.voice.sel=0;}else if((c&3)===3)this.voice.sel=this.ora&15;else if((c&3)===2)this.voice.write(this.ora);break;}
  case 1:case 15:this.ora=v;break;case 2:this.ddrb=v;break;case 3:this.ddra=v;break;case 4:case 6:this.l1=this.l1&0xff00|v;break;case 5:this.l1=this.l1&255|v<<8;this.t1=this.l1;this.start1=this.now();this.end1=this.start1+this.l1+2;this.ifr&=~0x40;break;case 7:this.l1=this.l1&255|v<<8;this.ifr&=~0x40;break;
  case 8:this.l2=v;break;case 9:this.t2=this.l2|v<<8;this.start2=this.now();this.end2=this.start2+this.t2+2;this.ifr&=~0x20;break;case 11:this.acr=v;break;case 12:this.pcr=v;break;case 13:this.ifr&=~v;break;case 14:if(v&128)this.ier|=v&127;else this.ier&=~v;break;}}
}
class Apple2{
 constructor({rom,boot,chars,sampleRate=44100,monitor='colour',g3p=false,dream=false}){
  if(!rom||rom.length!==16384)throw new Error('Apple IIe potřebuje ROM o 16 KB');if(!boot||boot.length!==256)throw new Error('Chybí ROM řadiče disket');
  this.rom=rom;this.boot=boot;this.chars=chars;this.width=WIDTH;this.height=LINES*2;this.pixels=new Uint32Array(WIDTH*LINES*2).fill(0xff000000);this.dots=new Uint8Array(WIDTH+16);this.main=new Uint8Array(65536);this.aux=new Uint8Array(65536);this.monitor=monitor;
  this.clock=0;this.rate=sampleRate/CLOCK;this.audio=[new Float32Array(8192),new Float32Array(8192)];this.length=0;this.frac=0;this.sum=0;this.level=0;this.dc=0;this.smooth=0;this.frames=0;this.line=0;this.h=0;
  const now=()=>this.clock;this.sampleRate=sampleRate;this.dream=null;this.audioAt=0;this.disk=new DiskII(now);this.voices=[new Voice(sampleRate),new Voice(sampleRate)];this.vias=this.voices.map(v=>new Via(v,now));this.mocking=false;
  this.g3p=g3p||dream?new G3P({host:'apple2',hostClock:CLOCK}):null; // registers in slot 7, $C0F0 to $C0F7
  this.stick=0;this.caps=true;this.held=new Set();this.modifiers=0;this.rMap=new Uint8Array(256);this.wMap=new Uint8Array(256);this.cpu=new M65C02(this);/* Dream and the G3P are one card in slot 7; its sound has an output of its own */
  if(dream){const {AppleDream}=node?require('./Apple2-Dream.js'):root.MDAppleDream;this.dream=new AppleDream(this);}
  this.power();
 }
 power(){ // memory comes up in stripes, some programs look at that
  for(const m of [this.main,this.aux])for(let i=0;i<65536;i++)m[i]=i&2?0xff:0;this.booted=false;this.strobe=0;this.repeat=0;this.paddle=[0,0,0,0];this.colourLine=true;if(this.g3p){this.g3p.power();this.g3p.last=this.clock;}this.reset();
 }
 reset(){
  this.store80=this.ramrd=this.ramwrt=this.intcx=this.altzp=this.slotc3=this.intc8=false;this.col80=this.altchar=false;this.text=true;this.mixed=this.page2=this.hires=false;this.an=[false,false,false,true];this.lcRead=false;this.lcWrite=true;this.lcBank2=true;this.lcPre=false;
  this.disk.reset();if(this.g3p){this.g3p.sync(this.clock);this.g3p.reset();}for(const v of this.vias)v.reset();for(const v of this.voices)v.r.fill(0);this.remap();if(this.dream)this.dream.reset();this.cpu.reset();
 }
 // --- memory: a page is 0 main, 1 aux, 2 ROM, 3 nothing; bit 7 moves $D000 to the second bank kept at $C000
 remap(){
  const r=this.rMap,w=this.wMap,z=this.altzp?1:0,rd=this.ramrd?1:0,wr=this.ramwrt?1:0;for(let p=0;p<2;p++)r[p]=w[p]=z;for(let p=2;p<0xc0;p++){r[p]=rd;w[p]=wr;}
  if(this.store80){const x=this.page2?1:0;for(let p=4;p<8;p++)r[p]=w[p]=x;if(this.hires)for(let p=0x20;p<0x40;p++)r[p]=w[p]=x;}
  for(let p=0xc0;p<0xd0;p++)r[p]=w[p]=3;for(let p=0xd0;p<256;p++){const low=p<0xe0&&!this.lcBank2?128:0;r[p]=this.lcRead?z|low:2;w[p]=this.lcWrite?z|low:3;}
 }
 peek(a){a&=65535;const k=this.rMap[a>>8];if(k===3)return this.slotRom(a,true);return k===2?this.rom[a-0xc000]:(k&1?this.aux:this.main)[k&128?a-0x1000:a];}
 read(a){this.tick();const k=this.rMap[a>>8];if(k<2)return (k?this.aux:this.main)[a];if(k===2)return this.rom[a-0xc000];if(k===3)return a<0xc100?this.io(a&255,false,0):this.slotRom(a,false);return (k&1?this.aux:this.main)[a-0x1000];}
 write(a,v){this.tick();const k=this.wMap[a>>8];if(k<2){(k?this.aux:this.main)[a]=v;return;}if(k===3){if(a>=0xc000&&a<0xc100)this.io(a&255,true,v);else if(a>=0xc400&&a<0xc500&&!this.intcx){this.mocking=true;this.vias[a>>7&1].write(a&15,v);}else if(a===0xcfff)this.intc8=false;return;}(k&1?this.aux:this.main)[a-0x1000]=v;}
 slotRom(a,quiet){
  if(a<0xc100)return 0;if(a>=0xc800){const v=this.intcx||this.intc8?this.rom[a-0xc000]:this.floating();if(a===0xcfff&&!quiet)this.intc8=false;return v;}
  const s=a>>8&7;if(s===3&&!this.slotc3&&!quiet)this.intc8=true;if(this.intcx||s===3&&!this.slotc3)return this.rom[a-0xc000];if(s===6&&this.disk.disks[0])return this.boot[a&255];if(s===4&&!quiet)return this.vias[a>>7&1].read(a&15);return this.floating();
 }
 // --- soft switches
 io(r,w,v){
  if(r<0x10){if(w)this.memorySwitch(r);return this.strobe;}
  if(r<0x20){
   if(r===0x10||w){const any=this.held.size?128:0;this.strobe&=127;if(w)return 0;return any|this.strobe;}const b=[0,this.lcBank2,this.lcRead,this.ramrd,this.ramwrt,this.intcx,this.altzp,this.slotc3,this.store80,this.line<192,this.text,this.mixed,this.page2,this.hires,this.altchar,this.col80][r&15];return (b?128:0)|this.strobe&127;
  }
  if(r>=0x30&&r<0x40){this.level^=1;return this.floating();}
  if(r>=0x50&&r<0x60){const on=!!(r&1);switch(r>>1&7){case 0:this.text=on;break;case 1:this.mixed=on;break;case 2:this.page2=on;this.remap();break;case 3:this.hires=on;this.remap();break;default:this.an[(r>>1&7)-4]=on;}return this.floating();}
  if(r>=0x60&&r<0x70){const k=r&7;let b=false;if(k===1)b=this.modifiers&1||this.stick&128;else if(k===2)b=this.modifiers&2||this.stick&256;else if(k===3)b=!(this.modifiers&4);else if(k>=4)b=this.clock<this.paddle[k-4];return (b?128:0)|this.floating()&127;}
  if(r>=0x70&&r<0x80){if(r===0x7f)return this.an[3]?0:128;if(r===0x70)for(let i=0;i<4;i++)if(this.clock>=this.paddle[i])this.paddle[i]=this.clock+6+Math.round(this.axis(i)*11.03);return this.floating();}
  if(r>=0x80&&r<0x90){this.lcBank2=!(r&8);const odd=r&1;this.lcRead=(r&3)===0||(r&3)===3;if(!odd){this.lcWrite=false;this.lcPre=false;}else if(w)this.lcPre=false;else{if(this.lcPre)this.lcWrite=true;this.lcPre=true;}this.remap();return this.floating();}
  if(r>=0xe0&&r<0xf0){const q=this.disk.access(r&15,w,v);if(!this.booted&&this.disk.used)this.booted=true;return q<0?this.floating():q;}
  if(r>=0xf8&&this.dream)return this.dream.io(r&7,w,v);
  if(r>=0xf0&&r<0xf8&&this.g3p){this.g3p.sync(this.clock);if(w){this.g3p.write(r&7,v);return 0;}return this.g3p.read(r&7);}return this.floating();
 }
 /* the card holds /DMA: the processor stands, one byte in every cycle, the video goes on reading in the other half. It switches RAMWRT itself */
 transfer(){
  const g=this.g3p;while(g.dmaLeft){const v=g.dmaByte(),o=g.dmaTo-g.staging;(o<0x2000?this.aux:this.main)[g.staging+(o&0x1fff)]=v;this.tick();}
 }
 memorySwitch(r){const on=!!(r&1);switch(r>>1){case 0:this.store80=on;break;case 1:this.ramrd=on;break;case 2:this.ramwrt=on;break;case 3:this.intcx=on;break;case 4:this.altzp=on;break;case 5:this.slotc3=on;break;case 6:this.col80=on;break;case 7:this.altchar=on;}this.remap();}
 axis(i){const s=this.stick;if(i>1)return 127;const low=i?1:4,high=i?2:8;return s&low?0:s&high?255:127;}
 // --- one cycle: sound, then the picture
 tick(){
  this.clock++;this.sum+=this.level;this.frac+=this.rate;if(this.frac>=1)this.sample();if(this.mocking&&!(this.clock&7)){this.vias[0].sync();this.vias[1].sync();this.cpu.irq=this.vias[0].irq||this.vias[1].irq;}
  if(this.h<40&&this.line<192)this.draw();if(++this.h===65){this.h=0;if(this.line<192)this.finish();if(this.dream)this.dream.onLine(this.line+1);if(++this.line===262){this.line=0;this.frames++;this.newFrame=true;}}
 }
 // where the video circuits read now, also while the beam goes back
 scan(){
  const v=this.line<256?this.line:this.line-6,h=this.h<40?this.h+24:this.h===40?0:this.h-41,s=(13+(h>>3)+(v>>6&3)*5&15)<<3|h&7,p=this.page2&&!this.store80;
  if(this.hires&&!this.text&&!(this.mixed&&v>=160&&(v&32)))return (p?0x4000:0x2000)|(v&7)<<10|(v>>3&7)<<7|s;return (p?0x800:0x400)|(v>>3&7)<<7|s;
 }
 floating(){return this.main[this.scan()];}
 glyph(c,row){
  let n,inverse=true;if(c>=128){n=c&127;if(n<32)n+=64;inverse=false;}else if(this.altchar&&c>=64){if(c<96)return this.chars[(96+c-64)*8+row];n=c;}else{n=c&63;if(n<32)n+=64;inverse=c<64||!(this.frames&16);}
  const g=this.chars[(n-32)*8+row];return inverse?g^127:g;
 }
 draw(){
  const a=this.scan(),m=this.main[a],x=this.aux[a],y=this.line,o=this.h*14,text=this.text||this.mixed&&y>=160,d=this.dots;let bits,at=o+7,n=14;
  if(this.h===0){d.fill(0);this.carry=0;this.burst=!this.text;}
  if(text){if(this.col80){bits=this.glyph(x,y&7)|this.glyph(m,y&7)<<7;at=o;}else bits=DOUBLE[this.glyph(m,y&7)];}
  else if(this.hires){if(this.col80&&!this.an[3]){bits=x&127|(m&127)<<7;at=o;}else{bits=DOUBLE[m&127];if(m&128&&this.an[3]){bits=bits<<1|this.carry;n=15;}this.carry=m>>6&1;}}
  else{const nib=v=>y&4?v>>4:v&15,rep=(v,p)=>{let b=0;for(let i=0;i<14;i++)if(v>>(i+p&3)&1)b|=1<<i;return b;};if(this.col80&&!this.an[3]){const A=nib(x),M=nib(m),p=o;bits=rep((A<<1|A>>3)&15,p+1)&127|(rep(M,p)&127)<<7;at=o;}else bits=rep(nib(m),o);}
  for(let i=0;i<n;i++)d[at+i]=bits>>i&1;
 }
 finish(){ // a line of dots becomes two lines of pixels
  const d=this.dots,out=this.pixels,o=this.line*2*WIDTH,mono=MONO[this.monitor]||(this.burst?null:MONO.white);
  if(mono)for(let i=0;i<WIDTH;i++)out[o+i]=d[i]?mono:0xff000000;
  else for(let i=0;i<WIDTH;i++){ // four dots around are one turn of the colour carrier
   let v=0;for(let k=-1;k<3;k++){const q=i+k;if(q>=0&&d[q])v|=1<<(q+1&3);}out[o+i]=COLOURS[v];}
  out.copyWithin(o+WIDTH,o,o+WIDTH);
 }
 sample(){
  const n=this.sum*this.rate;this.sum=0;this.frac-=1;this.smooth+=(n-this.smooth)*0.5;this.dc+=(this.smooth-this.dc)*0.0015;const s=(this.smooth-this.dc)*0.45;let l=s,r=s;if(this.mocking){l+=this.voices[0].sample()*0.16;r+=this.voices[1].sample()*0.16;}
  if(this.length<8192){this.audio[0][this.length]=Math.max(-1,Math.min(1,l));this.audio[1][this.length++]=Math.max(-1,Math.min(1,r));}
 }
 get vblank(){return this.line>=192;}
 audioSync(){const n=this.clock-this.audioAt;if(n<=0)return;this.audioAt=this.clock;if(this.dream)this.dream.audio(n);}
 takeAudio(){const n=this.length,out=[this.audio[0].slice(0,n),this.audio[1].slice(0,n)];this.length=0;if(this.dream){this.audioSync();const d=this.dream.takeAudio(n);for(let c=0;c<2;c++)for(let i=0;i<n;i++)out[c][i]=Math.max(-1,Math.min(1,out[c][i]+d[c][i]));}return out;}
 // --- keyboard: ASCII; 256 and 257 the apples, 258 CONTROL, 259 SHIFT, 260 CONTROL RESET, 261 CAPS LOCK
 key(k,down){
  if(k===260){if(down)this.reset();return;}if(k===261){if(down)this.caps=!this.caps;return;}if(k>=256){const b=1<<k-256;this.modifiers=down?this.modifiers|b:this.modifiers&~b;return;}
  if(!down){this.held.delete(k);return;}let c=k;if(k>=65&&k<=90){if(this.modifiers&4)c=k&31;else if(!this.caps&&!(this.modifiers&8))c=k+32;}this.held.add(k);this.repeatKey=c;this.repeat=this.frames+32;this.strobe=128|c;
 }
 joystick(port,bits,second){if(port===1)this.stick=bits|(second?256:0);}
 insert(n,data,name=''){
  if(!data){this.disk.insert(n,null);return;}const f=new Floppy(data,name);this.disk.insert(n,f);if(n===0&&!this.booted)this.power();
 }
 runFrame(){
  if(this.held.size&&this.frames>=this.repeat){this.strobe=128|this.repeatKey;this.repeat=this.frames+4;}
  this.newFrame=false;const g=this.g3p;while(!this.newFrame){this.cpu.step();if(this.dream){this.dream.sync();if(this.clock-this.audioAt>4096)this.audioSync();}if(g){if(g.active)g.sync(this.clock);if(g.dmaLeft)this.transfer();}}this.disk.sync();
 }
}
/* pack: firmware, ROM of the disk card and characters in one piece; an own ROM of 16 KB replaces only the firmware */
let ours=null;function create(pack,o={}){if(pack.length===17664)ours=pack;if(!ours)throw new Error('Chybí ROM řadiče disket');return new Apple2({rom:pack.subarray(0,16384),boot:ours.subarray(16384,16640),chars:ours.subarray(16640),...o});}
const HGR=[0,12,3,15,9,6].map(i=>COLOURS[i]); // black, green, violet, white, orange, blue
const api={Apple2,create,HGR,COLOURS,WIDTH,CLOCK};if(node)module.exports=api;root.MDApple2=api;
})(typeof window!=='undefined'?window:globalThis);
