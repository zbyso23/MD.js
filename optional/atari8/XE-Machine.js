/* MD.js Ultra: Atari 130XE and 65XE (PAL): 6502C, ANTIC, GTIA, POKEY, PIA, 128 KB in banks, programs, cartridges, disk images. Original code, GPL-3.0-only.
 * Disks are served at the SIO call of the system; the serial bus and the drive with its own processor are not emulated. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,{M6502}=node?require('../m6502/M6502-Core.js'):root.MDM6502,{POKEY}=node?require('../m6502/POKEY.js'):root.MDPOKEY,{Video,WIDTH,HEIGHT,CYCLES}=node?require('./ANTIC-GTIA.js'):root.MDANTIC,{G3P}=node?require('../g3p/G3P-Core.js'):root.MDG3P||{};
const CLOCK=1773447,MAGIC=0xd7f0;
class AtariXE{
 constructor({os,basic,ram=128,sampleRate=44100,g3p=false}={}){
  if(!os||os.length!==16384)throw new Error('Atari XE potřebuje systém o 16 KB');this.os=os;this.basicRom=basic;this.big=ram>64;this.width=WIDTH;this.height=HEIGHT;this.ram=new Uint8Array(65536);this.extra=new Uint8Array(65536);this.cart=null;this.g3p=g3p?new G3P({host:'xe',hostClock:CLOCK}):null;this.onFloppy=null;this.joy=[0,0];this.held=[];this.modifiers=0;
  this.pokey=new POKEY({sampleRate,clock:CLOCK,irq:l=>{this.cpu&&(this.cpu.irq=l);},keys:()=>this.skstat()});this.video=new Video({read:a=>this.antic(a&0xffff),nmi:()=>{this.cpu.setNmi(true);this.cpu.setNmi(false);}});this.pixels=this.video.pixels;
  this.cpu=new M6502({read:a=>this.read(a),write:(a,v)=>this.write(a,v)});this.disk=null;this.program=null;this.useBasic=true;this.sio=os[0x2459]===0x4c?os[0x245a]|os[0x245b]<<8:0;this.reset();
 }
 reset(){
  for(let i=0;i<65536;i++)this.ram[i]=i&2?255:0;this.cyc=0;this.halt=false;this.bus=0;this.pokeyAt=0;this.cycles=0;this.video.reset();if(this.g3p)this.g3p.power();this.slot();this.pokey.reset();this.pactl=this.pbctl=0;this.pa=this.pb=0;this.da=this.db=0;this.queue=null;this.optionFor=this.useBasic&&!this.program&&!this.cart?0:60;this.setPort();this.cpu.reset();
 }
 // --- memory
 slot(){this.video.trig[3]=this.cart||this.g3p&&this.g3p.mapped?1:0;} // GTIA sees whether something answers at $A000
 setPort(){const b=this.portb=this.pb|~this.db&255;this.osOn=!!(b&1);this.basicOn=!(b&2);this.selfTest=!(b&128)&&this.osOn;const bank=(b>>2&3)<<14;this.cpuBank=this.big&&!(b&16)?bank:-1;this.anticBank=this.big&&!(b&32)?bank:-1;}
 plain(a,bank){ // memory without the chips
  if(a<0x4000)return this.ram[a];if(a<0x8000){if(this.selfTest&&a>=0x5000&&a<0x5800)return this.os[a-0x4000];return bank>=0?this.extra[bank|a&0x3fff]:this.ram[a];}
  if(a<0xa000)return this.cart&&this.cart.length>8192?this.cart[a-0x8000]:this.ram[a];if(a<0xc000)return this.g3p&&this.g3p.mapped?this.g3p.window(a):this.cart?this.cart[this.cart.length-8192+(a&0x1fff)]:this.basicOn&&this.basicRom?this.basicRom[a-0xa000]:this.ram[a];
  return this.osOn?this.os[a-0xc000]:this.ram[a];
 }
 antic(a){return a>=0xd000&&a<0xd800?this.bus:this.plain(a,this.anticBank);}
 tick(){ // one cycle of the bus
  const v=this.video;this.cycles++;const c=++this.cyc;if(c===CYCLES){v.end();this.cyc=0;v.begin();if(v.line===0)this.newFrame=true;}
  else if(c===8)v.interrupts();else if(c===104)this.halt=false;
 }
 free(){do this.tick();while(this.video.steal[this.cyc]||this.halt);}
 read(a){this.free();return this.bus=a>=0xd000&&a<0xd800?this.io(a):this.plain(a,this.cpuBank);}
 write(a,v){
  do this.tick();while(this.video.steal[this.cyc]);this.bus=v; // ANTIC stops writes too, WSYNC only reads
  if(a>=0xd000&&a<0xd800){this.ioWrite(a,v);return;}
  if(a<0x4000)this.ram[a]=v;else if(a<0x8000){if(this.selfTest&&a>=0x5000&&a<0x5800)return;if(this.cpuBank>=0)this.extra[this.cpuBank|a&0x3fff]=v;else this.ram[a]=v;}
  else if(a<0xa000){if(!(this.cart&&this.cart.length>8192))this.ram[a]=v;}else if(a<0xc000){if(!this.cart&&!(this.g3p&&this.g3p.mapped)&&!(this.basicOn&&this.basicRom))this.ram[a]=v;}else if(!this.osOn)this.ram[a]=v;
 }
 sync(){const n=this.cycles-this.pokeyAt;if(n>0){this.pokeyAt=this.cycles;this.pokey.run(n);}}
 get vcount(){let l=this.video.line;if(this.cyc>=111&&++l===312)l=0;return l>>1;}
 io(a){
  switch(a>>8&7){
   case 0:return this.video.read(a,this.cyc*2+2);case 2:this.sync();return this.pokey.read(a);
   case 3:switch(a&3){case 0:return this.pactl&4?this.sticks()&(this.pa|~this.da&255):this.da;case 1:return this.pbctl&4?this.portb:this.db;case 2:return this.pactl&0x3f;default:return this.pbctl&0x3f;}
   case 4:switch(a&15){case 11:return this.vcount;case 12:case 13:return 0;case 15:return this.video.nmist;}return 0xff;
   case 5:if(this.g3p&&(a&0xff)<8){this.g3p.sync(this.cycles);return this.g3p.read(a);}return 0xff;
  }return 0xff;
 }
 ioWrite(a,v){
  const g=this.video;switch(a>>8&7){
   case 0:g.write(a,v,this.cyc*2+3);return;case 2:this.sync();this.pokey.write(a,v);return;
   case 3:switch(a&3){case 0:if(this.pactl&4)this.pa=v;else this.da=v;return;case 1:if(this.pbctl&4)this.pb=v;else this.db=v;this.setPort();return;case 2:this.pactl=v;return;default:this.pbctl=v;}return;
   case 4:switch(a&15){case 0:g.dmactl=v;return;case 1:g.chactl=v;return;case 2:g.dlist=g.dlist&0xff00|v;return;case 3:g.dlist=g.dlist&255|v<<8;return;case 4:g.hscrol=v;return;case 5:g.vscrol=v;return;case 7:g.pmbase=v;return;case 9:g.chbase=v;return;case 10:this.halt=true;return;case 14:g.nmien=v;return;case 15:g.nmist=0x1f;return;}return;
   case 5:if(this.g3p&&(a&0xff)<8){this.g3p.sync(this.cycles);this.g3p.write(a,v);this.slot();}return;
  }
 }
 // --- keyboard: code | 64 SHIFT | 128 CONTROL; 256 BREAK, 257 START, 258 SELECT, 259 OPTION, 260 RESET, 261 SHIFT, 262 CONTROL
 key(k,down){
  if(k===256){if(down){this.pokey.request(128);}return;}if(k>=257&&k<=259){const b=1<<k-257;if(down)this.video.keysDown&=~b;else this.video.keysDown|=b;return;}
  if(k===260){if(down)this.reset();return;}if(k===261||k===262){const b=k===261?64:128;if(down)this.modifiers|=b;else this.modifiers&=~b;return;}
  if(!down){this.held=this.held.filter(q=>q!==k);return;}this.held.push(k);const code=k&0x200?k&255:(k&255)|this.modifiers;this.pokey.kbcode=code;this.sync();this.pokey.request(64);
 }
 skstat(){return (this.held.length?0xfb:0xff)&(this.modifiers&64||this.held.some(k=>k&64)?0xf7:0xff);}
 sticks(){const f=v=>~((v&1?1:0)|(v&2?2:0)|(v&4?4:0)|(v&8?8:0))&15;return f(this.joy[0])|f(this.joy[1])<<4;}
 joystick(port,bits){port^=1;this.joy[port]=bits;this.video.trig[port]=bits&128?0:1;} // the page calls its first joystick port 1
 // --- media: programs in the binary format of Atari DOS, cartridges, ATR images
 media(data,name=''){
  if(this.g3p&&data&&!(data[0]===0x96&&data[1]===2)&&!(data[0]===255&&data[1]===255))throw new Error('V konektoru sedí karta G3P. Pro cartridge ji nejdřív vyndej.');
  this.cart=null;this.disk=null;this.program=null;if(!data){this.reset();return;}const w=i=>data[i]|data[i+1]<<8;
  if(data[0]===0x96&&data[1]===2)this.disk={data:data.subarray(16),size:w(4)};
  else if(data.length>16&&data[0]===0x43&&data[1]===0x41&&data[2]===0x52&&data[3]===0x54){if(![1,2].includes(data[7]))throw new Error('Cartridge typu '+data[7]+' zatím neumím');this.cart=data.slice(16);}
  else if(data[0]===255&&data[1]===255)this.program=data;else if([8192,16384].includes(data.length))this.cart=data.slice();else throw new Error('Tohle není program, cartridge ani disketa pro Atari');
  this.reset();
 }
 trap(){ // SIO: device, unit, command, buffer and sector from the system table
  const r=this.ram,c=this.cpu;if(this.program&&r[0x300]===0x31){this.program.done=false;this.at=0;this.first=0;this.db|=2;this.pb|=2;this.setPort();r[0x3f8]=1;r[0x2e0]=r[0x2e1]=0;r[0x2e2]=r[0x2e3]=0;r[8]=0;r[9]=1;this.segments();return;}
  let status=0x8a;const d=this.disk,unit=r[0x300]+r[0x301]-1,cmd=r[0x302],buf=r[0x304]|r[0x305]<<8,sector=r[0x30a]|r[0x30b]<<8;
  if(d&&unit===0x31){status=1;if(cmd===0x53){for(const [i,v] of [16|(d.size===256?32:0),255,224,0].entries())this.poke(buf+i,v);}else if(cmd===0x52||cmd===0x50||cmd===0x57){const at=sector<4?(sector-1)*128:384+(sector-4)*d.size,n=sector<4?128:d.size;if(sector<1||at+n>d.data.length)status=0x90;else if(cmd===0x52)for(let i=0;i<n;i++)this.poke(buf+i,d.data[at+i]);else for(let i=0;i<n;i++)d.data[at+i]=this.plain(buf+i,this.cpuBank);}else status=0x8b;}
  r[0x303]=status;c.y=status;c.nz(status);const l=r[0x100|(c.s+1&255)],h=r[0x100|(c.s+2&255)];c.s=c.s+2&255;c.pc=(l|h<<8)+1&0xffff;for(let i=0;i<200;i++)this.tick();
 }
 poke(a,v){if(a>=0xd000&&a<0xd800)this.ioWrite(a,v);else if(a>=0x4000&&a<0x8000&&this.cpuBank>=0)this.extra[this.cpuBank|a&0x3fff]=v;else this.ram[a]=v;}
 segments(){ // load up to the next initialisation routine, run it, come back here through the magic address
  const p=this.program,r=this.ram,c=this.cpu;let i=this.at;const call=v=>{c.s=0xff;for(const b of [MAGIC-1>>8,MAGIC-1&255]){r[0x100|c.s]=b;c.s=c.s-1&255;}c.pc=v;c.p&=~4;};
  while(i+4<=p.length){while(p[i]===255&&p[i+1]===255)i+=2;const from=p[i]|p[i+1]<<8,to=p[i+2]|p[i+3]<<8;i+=4;if(to<from||i>=p.length)break;if(!this.first)this.first=from;for(let a=from;a<=to&&i<p.length;a++)this.poke(a,p[i++]);const init=r[0x2e2]|r[0x2e3]<<8;if(init){r[0x2e2]=r[0x2e3]=0;this.at=i;call(init);return;}}
  this.at=p.length+9;call(r[0x2e0]|r[0x2e1]<<8||this.first);
 }
 runFrame(){
  const c=this.cpu;this.newFrame=false;if(this.optionFor>0){this.optionFor--;this.video.keysDown=this.optionFor?this.video.keysDown&~4:this.video.keysDown|4;}
  while(!this.newFrame){if(c.pc===this.sio&&this.osOn)this.trap();else if(c.pc===MAGIC&&this.program&&this.at<=this.program.length)this.segments();else c.step();}
 }
 takeAudio(){this.sync();const b=this.pokey.take();let d=this.dc||0;for(let i=0;i<b.length;i++){const v=b[i]*0.8;d+=(v-d)*0.001;b[i]=Math.max(-1,Math.min(1,v-d));}this.dc=d;return [b,b];}
}
const api={AtariXE,CLOCK};if(node)module.exports=api;root.MDXE=api;
})(typeof window!=='undefined'?window:globalThis);
