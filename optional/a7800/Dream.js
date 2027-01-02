/* MD.js Ultra: Atari 7800 Dream, the expansion behind the side door: 68000, 128 KB shared, two POKEYs, ADPCM voice. See DREAM.md. Original code, GPL-3.0-only. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,{M68000}=node?require('../m68k/M68K-Core.js'):root.MDM68K,{POKEY}=node?require('../m6502/POKEY.js'):root.MDPOKEY,{CLOCK,LINE,FIRST,VISIBLE,DMA_AT}=node?require('./A7800-Machine.js'):root.MDA7800,{G3P}=node?require('../g3p/G3P-Core.js'):root.MDG3P||{};
const STEPS=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767],MOVE=[-1,-1,-1,-1,2,4,6,8],DIVIDE=[1193,895,651,447];
const SPEED=2; // the 68000 runs on the crystal of the console: 14.318 MHz, twice MARIA, eight times the 6502
function adpcm(s,code){const step=STEPS[s.index];let d=step>>3;if(code&4)d+=step;if(code&2)d+=step>>1;if(code&1)d+=step>>2;s.value=Math.max(-32768,Math.min(32767,s.value+(code&8?-d:d)));s.index=Math.max(0,Math.min(88,s.index+MOVE[code&7]));return s.value;}
/* encoder for the tools and demos: samples -1 to 1 in, bytes out */
function encode(samples){const s={value:0,index:0},out=new Uint8Array(samples.length+1>>1);samples.forEach((x,i)=>{const step=STEPS[s.index];let d=Math.round(x*32767)-s.value,c=0;if(d<0){c=8;d=-d;}if(d>=step){c|=4;d-=step;}if(d>=step>>1){c|=2;d-=step>>1;}if(d>=step>>2)c|=1;adpcm(s,c);out[i>>1]|=i&1?c<<4:c;});return out;}
class Voice{ // 4 KB of its own -> IMA ADPCM -> 8 bit DAC
 constructor(rate,irq){this.rate=rate/CLOCK;this.irq=irq;this.ram=new Uint8Array(4096);this.buffer=new Float32Array(16384);this.reset();}
 reset(){this.ram.fill(0);this.control=0;this.divider=0;this.size=4096;this.volume=63;this.pos=0;this.wait=0;this.state={value:0,index:0};this.level=0;this.frac=0;this.sum=0;this.length=0;}
 start(v){const on=v&1&&!(this.control&1);this.control=v;if(on){this.pos=0;this.wait=0;this.state={value:0,index:0};}if(!(v&1))this.level=0;}
 step(){
  if(!(this.control&1))return;const b=this.ram[this.pos>>1];adpcm(this.state,this.pos&1?b>>4:b&15);this.level=(this.state.value>>8)*this.volume/63;this.pos++;const half=this.size&~1;
  if(this.pos===half&&this.size>1&&this.control&4)this.irq();if(this.pos>=this.size*2){this.pos=0;if(this.control&8)this.state={value:0,index:0};if(this.control&4)this.irq();if(!(this.control&2)){this.control&=~1;this.level=0;}}
 }
 run(n){const d=DIVIDE[this.divider];while(n>0){const part=Math.min(n,d-this.wait);this.integrate(part);n-=part;if((this.wait+=part)>=d){this.wait=0;this.step();}}}
 integrate(n){while(n>0){const need=(1-this.frac)/this.rate;if(n<need){this.sum+=this.level*n;this.frac+=n*this.rate;return;}this.sum+=this.level*need;n-=need;if(this.length<this.buffer.length)this.buffer[this.length++]=this.sum*this.rate/128;this.sum=0;this.frac=0;}}
 take(){const b=this.buffer.slice(0,this.length);this.length=0;return b;}
}
const {Mixer}=node?require('./Mixer.js'):root.MDDreamMixer;
const {SID}=node?require('../c64/SID.js'):root.MDSID;
class Dream{
 constructor(machine,{g3p=false,ram=131072}={}){
  this.m=machine;machine.dream=this;this.speed=SPEED;const rate=machine.sampleRate;this.ram=new Uint8Array(ram);this.left=new POKEY({stereoTaps:true,sampleRate:rate,clock:CLOCK/4,irq:l=>this.pokeyIrq(0,l)});this.right=new POKEY({stereoTaps:true,sampleRate:rate,clock:CLOCK/4,irq:l=>this.pokeyIrq(1,l)});this.voice=new Voice(rate,()=>this.request(8));
  this.mix=new Mixer(rate,CLOCK,SID);this.cpu=new M68000(this);this.g3p=g3p?new G3P({host:'dream',hostClock:CLOCK}):null;this.reset();
 }
 reset(){this.on=false;this.running=false;this.lock=false;this.to68=0;this.to65=0;this.full=0;this.page=0;this.windows=[0,0,0];this.views=[0,0,0];this.lineAt=0;this.enable=0;this.pending=0;this.pokeyLevel=0;this.idle=0;this.taken=0;this.left.reset();this.right.reset();this.voice.reset();this.mix.reset();this.dcl=this.dcr=0;this.ram.fill(0);this.m.cpu.irq=false;this.crash='';this.held=false;if(this.g3p){this.g3p.power();this.g3p.last=this.m.clock;}}
 /* the card sits on the same bus: registers 24 to 31, two ports for whole words; the 6502 and the 68000 are never quite at the same time */
 card(from68){const g=this.g3p,t=from68?this.cpu.cycles/this.speed:this.m.clock;if(t>g.last)g.sync(t);return g;}
 // --- interrupts of the 68000: 1 mailbox, 2 line, 4 vblank, 8 voice, 16 POKEY
 request(bit){this.pending|=bit;this.level();}
 level(){const p=this.pending&this.enable;this.cpu.irq=p&4?6:p&8?5:p&2?4:p&16?3:p&1?2:0;}
 pokeyIrq(n,l){const b=1<<n;this.pokeyLevel=l?this.pokeyLevel|b:this.pokeyLevel&~b;if(this.pokeyLevel)this.request(16);else{this.pending&=~16;this.level();}}
 onLine(line){if(this.voice.control&1||this.left.enable||this.right.enable)this.m.audioSync();if(line===this.lineAt*2)this.request(2);if(line===(FIRST+VISIBLE))this.request(4);}
 // --- the 68000 follows the clock of the console
 sync(){
  if(!this.running)return;const c=this.cpu,m=this.m;
  while(!this.held&&(c.cycles<m.clock*this.speed||this.lock)){ // held: a debugger stopped the 68000
   if(c.stopped&&c.irq<=c.mask){const n=Math.max(8,m.clock*this.speed-c.cycles);c.cycles+=n;this.idle+=n;if(this.lock)m.pass(n/this.speed);continue;}
   if(c.halted){this.running=false;this.lock=false;this.crash='68000 se zastavil po dvojité chybě';return;}
   c.step();if(this.lock&&c.cycles>m.clock*this.speed)m.pass(Math.ceil((c.cycles/this.speed-m.clock)/4)*4);
  }
 }
 setControl(v,from68){
  if(from68){this.lock=!!(v&2);return;}const on=!!(v&0x80);this.on=on;const run=on&&!!(v&1);if(run&&!this.running){this.running=true;this.cpu.cycles=this.m.clock*this.speed;this.cpu.halted=false;this.cpu.reset();}else if(!run){this.running=false;this.lock=false;}
 }
 register(n,from68){
  if(n>23)return this.g3p?this.card(from68).read(n-24):0;
  switch(n){
   case 23:return 0xe1;case 0:return 68;case 1:return 82;case 2:return (this.on?0x80:0)|(this.running?1:0)|(this.lock?2:0);
   case 3:if(from68){this.full&=~1;this.pending&=~1;this.level();}return this.to68;case 4:if(!from68){this.full&=~2;this.m.cpu.irq=false;}return this.to65;
   case 5:return this.full|this.pending&28|(this.pending&2)<<4|(this.m.vblank?0x40:0)|(this.inDma(from68?this.cpu.cycles/this.speed:this.m.clock)?0x80:0);case 6:return this.page;case 7:case 8:case 9:return this.windows[n-7];case 10:case 11:case 12:return this.views[n-10];
   case 13:return this.m.line>>1;case 14:return this.enable;case 16:this.m.audioSync();return this.voice.control;case 17:return this.voice.divider;case 18:return this.voice.size>>8;case 19:return this.voice.size&255;case 20:this.m.audioSync();return this.voice.pos>>9;case 21:this.m.audioSync();return this.voice.pos>>1&255;case 22:return this.voice.volume;
  }return 0;
 }
 setRegister(n,v,from68){
  if(n>23){if(this.g3p)this.card(from68).write(n-24,v);return;}
  switch(n){
   case 2:this.setControl(v,from68);return;case 3:if(!from68){this.to68=v;this.full|=1;this.request(1);}return;case 4:if(from68){this.to65=v;this.full|=2;this.m.cpu.irq=true;}return;case 5:this.pending&=~(v&28|v>>4&2);this.level();return;
   case 6:this.page=v&63;return;case 7:case 8:case 9:this.windows[n-7]=v&0x87;return;case 10:case 11:case 12:this.views[n-10]=v&(this.g3p?0xc7:0x87);return;case 13:this.lineAt=v;return;case 14:this.enable=v&31;this.level();return;
  }
  if(n<16||n>22||!from68)return;this.m.audioSync();const q=this.voice;
  if(n===16)q.start(v&15);else if(n===17){q.divider=v&3;q.wait%=DIVIDE[q.divider];}else if(n===18)q.size=Math.max(1,Math.min(4096,(v&31)<<8|q.size&255));else if(n===19)q.size=Math.max(1,Math.min(4096,q.size&0x1f00|v));else if(n===22)q.volume=v&63;
 }
 // --- side of the 6502: -1 means that the console answers
 read(a){
  if(a>=0x700&&a<0x720){const n=a&31;return this.on||n<3?this.register(n,false):-1;}if(!this.on)return -1;
  if(a>=0x4000){const w=this.windows[(a>>14)-1];return w&0x80?this.ram[(w&7)<<14|a&0x3fff]:-1;}if(a>=0x800&&a<0x1000)return this.ram[this.page<<11|a&0x7ff];
  if(a>=0x450&&a<0x470){this.m.audioSync();return (a<0x460?this.left:this.right).read(a);}return -1;
 }
 write(a,v){
  if(a>=0x700&&a<0x720){const n=a&31;if(this.on||n===2){this.setRegister(n,v,false);return true;}return false;}if(!this.on)return false;
  if(a>=0x4000){const w=this.windows[(a>>14)-1];if(!(w&0x80))return false;this.ram[(w&7)<<14|a&0x3fff]=v;return true;}if(a>=0x800&&a<0x1000){this.ram[this.page<<11|a&0x7ff]=v;return true;}
  if(a>=0x450&&a<0x470){this.m.audioSync();(a<0x460?this.left:this.right).write(a,v);return true;}return false;
 }
 maria(a){if(!this.on||a<0x4000)return -1;const w=this.views[(a>>14)-1];if(w&0x40)return this.g3p.window(a);return w&0x80?this.ram[(w&7)<<14|a&0x3fff]:-1;}
 // --- side of the 68000
 inDma(t){const m=this.m;return m.didDma&&t>=m.lineStart+DMA_AT&&t<m.dmaEnd;}
 consoleTime(a){ // wait for MARIA and for the next cycle of the 6502, which then stands still
  const c=this.cpu,m=this.m;let t=(c.cycles-4)/this.speed;if(this.inDma(t))t=m.dmaEnd;t=Math.ceil(t/4)*4;const n=m.slow(a);c.cycles=(t+n)*this.speed;if(!this.lock){m.clock+=n;this.taken+=n;}return t;
 }
 consoleRead(a){this.consoleTime(a);if(a>=0x700&&a<0x720)return 0;return this.m.peek(a);}
 consoleWrite(a,v){const t=this.consoleTime(a),m=this.m,keep=m.clock;if(a<0x400){m.clock=Math.min(keep,Math.max(t,m.lineStart));if((a&0xff)===0x24&&a<0x300){m.clock=keep;return;}m.poke(a,v);m.clock=keep;}else m.poke(a,v);}
 read8(a){
  if(a<this.ram.length)return this.ram[a];const r=a>>16;if(r===0x10)return this.consoleRead(a&0xffff);if(a>=0x80000&&a<0x81000)return this.voice.ram[a&0xfff];
  if(a>=0x200080&&a<0x200100)return this.mix.read(a-0x200080);
  if(a>=0x200140&&a<0x200180){if(!(a&1))return 0;this.m.audioSync();return this.mix.sid.read((a-0x200141)>>1);}
  if(a>=0x200000&&a<0x200040)return a&1?this.register(a>>1&31,true):0;if(a>=0x200100&&a<0x200140){if(!(a&1))return 0;this.m.audioSync();return (a&0x20?this.right:this.left).read(a>>1);}if(this.g3p&&a>=0x200040&&a<0x200080)return 0xff;this.cpu.busError(a,true,5);
 }
 read16(a,fc){if(a<this.ram.length)return this.ram[a]<<8|this.ram[a+1];if(a>>16===0x10){const h=this.consoleRead(a&0xffff);this.cpu.cycles+=4;return h<<8|this.consoleRead(a+1&0xffff);}if(a>=0x80000&&a<0x81000||a>=0x200000&&a<0x200180)return this.read8(a)<<8|this.read8(a+1);this.cpu.busError(a,true,fc);}
 write8(a,v){
  if(a<this.ram.length){this.ram[a]=v;return;}if(a>>16===0x10){this.consoleWrite(a&0xffff,v);return;}if(a>=0x80000&&a<0x81000){this.voice.ram[a&0xfff]=v;return;}
  if(a>=0x200080&&a<0x200100){this.m.audioSync();this.mix.write(a-0x200080,v,this.voice.length);return;}
  if(a>=0x200140&&a<0x200180){if(a&1){this.m.audioSync();this.mix.sid.write((a-0x200141)>>1,v);}return;}
  if(a>=0x200000&&a<0x200040){if(a&1)this.setRegister(a>>1&31,v,true);return;}if(a>=0x200100&&a<0x200140){if(a&1){this.m.audioSync();(a&0x20?this.right:this.left).write(a>>1,v);}return;}if(this.g3p&&a>=0x200040&&a<0x200080){this.card(true).write(1,v);return;}this.cpu.busError(a,false,5);
 }
 write16(a,v,fc){if(a<this.ram.length){this.ram[a]=v>>8;this.ram[a+1]=v;return;}if(this.g3p&&a>=0x200040&&a<0x200080){const g=this.card(true),l=v&255,h=v>>8;if(a<0x200060){g.write(1,h);g.write(1,l);}else{g.write(1,l);g.write(1,h);}return;}if(a>>16===0x10){this.consoleWrite(a&0xffff,v>>8);this.cpu.cycles+=4;this.consoleWrite(a+1&0xffff,v&255);return;}if(a>=0x80000&&a<0x81000||a>=0x200000&&a<0x200180){this.write8(a,v>>8);this.write8(a+1,v&255);return;}this.cpu.busError(a,false,fc);}
 // --- sound
 audio(clocks,cycles){this.left.run(cycles);this.right.run(cycles);this.voice.run(clocks);this.mix.run(clocks);}
 takeAudio(n){const [a,la]=this.left.takeSplit(),[b,rb]=this.right.takeSplit(),d=this.voice.take(),l=new Float32Array(n),r=new Float32Array(n);let p=this.dcl||0,q=this.dcr||0;for(let i=0;i<n;i++){const v=(d[i]||0)*0.55,x=(a[i]||0)*0.6,y=(b[i]||0)*0.6;p+=(x-p)*0.001;q+=(y-q)*0.001;l[i]=x-p+(y-q)*0.12+v;r[i]=y-q+(x-p)*0.12+v;}this.dcl=p;this.dcr=q;return this.mix.render([l,r],d,la.concat(rb));}
}
const api={Dream,encode,adpcm,DIVIDE,LINE,SPEED};if(node)module.exports=api;root.MDDream=api;
})(typeof window!=='undefined'?window:globalThis);
