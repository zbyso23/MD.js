/* MD.js Ultra: Dream and the G3P V2 Lite as one 8-bit ISA card of a PC/XT: 68000 at 14.318 MHz, 512 KB, two POKEYs, SID, ADPCM, the graphics coprocessor.
 * The 68000 runs the game; the 8088 loads it, sends the keys and lets the system DMA (channel 3) carry the picture to CGA, Hercules or VGA/MCGA.
 * Ports: 300h 'D', 301h 'R', 302h CONTROL (81h starts the 68000), 303h TO68K, 304h TO8088, 305h FLAGS, 306h address (three writes, the lowest first),
 * 307h data (the address goes up by itself); 308h bit 0: a picture waits for DMA, bit 1: DMA runs; 309h/30Ah where it starts in the screen; 30Bh/30Ch its
 * length minus one; 30Dh the profile (11 VGA, 12 CGA, 13 Hercules); 30Eh write: go; 30Fh the 32 bytes of the colour tables for CGA and Hercules. The card makes its own 60 Hz blank. The DMA takes one byte in six clocks
 * of the processor (IBM's technical reference gives five for the transfer, one more is our guess for handing the bus over); the processor goes on
 * meanwhile and wait states of a video card are not counted: an estimate, not a model of the bus. GPL-3.0-only. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,{Dream}=node?require('../a7800/Dream.js'):root.MDDream,{G3P}=node?require('../g3p/G3P-Core.js'):root.MDG3P;
const CRYSTAL=14318180,AUDIO=7159090,CHANNEL=3,BYTE=6; // the clock of the host is the one of the computer: 4.77 MHz, or 8 in turbo
class XTDream extends Dream{
 constructor(pc){
  const shim={clock:pc.cpu.ticks,sampleRate:pc.audio.sampleRate,cpu:{irq:false},audioSync(){},pass(){},line:0};
  super(shim,{ram:524288});this.pc=pc;this.host=pc.cpuHz;this.speed=CRYSTAL/this.host;this.g3p=new G3P({host:'pc',hostClock:this.host});this.g3p.last=shim.clock;
  this.pointer=0;this.table=0;this.going=false;this.budget=0;this.frame=0;this.left8088=0;this.rest=0;this.quarter=0;this.made=0;this.queue=[];this.at=0;this.busy=false;pc.dream=this;pc.audio.dream=this;
 }
 // the card follows the clock of the computer, in small steps
 sync(){
  if(this.busy||!this.pc)return;let d=this.pc.cpu.ticks-this.m.clock;if(d<=0)return;this.busy=true;
  while(d>0){const n=Math.min(d,256);d-=n;this.m.clock+=n;super.sync();if(this.g3p.active)this.g3p.sync(this.m.clock);this.sound(n);this.transfer(n);if((this.frame+=n)>=this.host/60){this.frame-=this.host/60;this.request(4);}}
  this.busy=false;
 }
 sound(cycles){
  this.rest+=cycles*AUDIO/this.host;const n=Math.floor(this.rest);this.rest-=n;this.quarter+=n;const q=this.quarter>>2;this.quarter&=3;this.audio(n,q);
  this.made+=cycles*this.pc.audio.sampleRate/this.host;const k=Math.floor(this.made);
  if(k>=64){this.made-=k;const [l,r]=this.takeAudio(k);if(this.queue.length-this.at>32768){this.queue.length=0;this.at=0;}for(let i=0;i<k;i++)this.queue.push((l[i]+r[i])/2);}
 }
 sample(){if(this.at>=this.queue.length){this.queue.length=0;this.at=0;return 0;}return this.queue[this.at++];}
 transfer(cycles){
  const g=this.g3p,d=this.pc.dma;if(!this.going||d.mask&1<<CHANNEL||(d.mode[CHANNEL]&0x0c)!==0x04){this.budget=0;return;}
  this.budget+=cycles;
  while(this.budget>=BYTE&&g.dmaLeft){this.budget-=BYTE;const v=g.dmaByte();this.pc.write8(d.page[CHANNEL]<<16|d.addr[CHANNEL],v);d.addr[CHANNEL]++;
   if(d.count[CHANNEL]--===0){d.status|=1<<CHANNEL;d.mask|=1<<CHANNEL;break;}}
  if(!g.dmaLeft||d.mask&1<<CHANNEL)this.going=false;
 }
 port(n,v){
  const g=this.g3p,w=v!==undefined;
  switch(n){
   case 0:return 68;case 1:return 82;case 2:if(w)this.setControl(v,false);return this.register(2,false);
   case 3:if(w)this.setRegister(3,v,false);return 0;case 4:return this.register(4,false);case 5:return this.register(5,false);
   case 6:if(w)this.pointer=(this.pointer>>>8|v<<16)&0xffffff;return 0;
   case 7:{const a=this.pointer++&0x7ffff;if(w){this.ram[a]=v;return 0;}return this.ram[a];}
   case 8:return (g.dmaLeft&&!this.going?1:0)|(this.going?2:0);case 9:return g.dmaAt&255;case 10:return g.dmaAt>>8&255;case 11:return g.dmaLeft-1&255;case 12:return g.dmaLeft-1>>8&255;
   case 13:if(w)g.write(3,v);return g.profile;case 14:if(w)this.going=true;return 0;case 15:if(w){g.tables[this.table]=v;this.table=(this.table+1)&31;}return 0;
  }return 0xff;
 }
 onLine(){}
 consoleRead(){this.cpu.busError(0x100000,true,5);return 0;}
 consoleWrite(){this.cpu.busError(0x100000,false,5);}
}
const api={XTDream};if(node)module.exports=api;root.MDXTDream=api;
})(typeof window!=='undefined'?window:globalThis);
