/* MD.js Ultra: Atari ST / STE machine around the shared 68000 core. Original code, GPL-3.0-only.
 * First iteration: memory controller, shifter (drawn line by line), MFP 68901, keyboard/mouse/joystick ACIA,
 * MIDI ACIA, WD1772 floppies with DMA, YM2149 registers; STE palette, scrolling registers and blitter.
 * The YM2149 is the chip emulation from zx/ZX-AY.js at 2 MHz; the STE adds DMA sound.
 * Not here yet: hard disk, border tricks inside a line, STE volume and tone controls.
 */
(function(root){'use strict';
const {M68000}=typeof module!=='undefined'&&module.exports?require('../m68k/M68K-Core.js'):root.MDM68K;
const {ZXAY}=typeof module!=='undefined'&&module.exports?require('../../zx/ZX-AY.js'):root.ZXAY;
const G=typeof module!=='undefined'&&module.exports?{...require('../g3p/G3P-Core.js'),...require('../g3p/G3P-Hosts.js')}:{...root.MDG3P,...root.MDG3PHosts};
const CPU_HZ=8021248,LINE=512,LINES=313,FIRST=63,MFP_HZ=2457600,PRESCALE=[0,4,10,16,50,64,100,200];

class MFP{
 constructor(){this.reset();}
 reset(){this.gpip=0xff;this.aer=0;this.ddr=0;this.ie=0;this.ip=0;this.is=0;this.im=0;this.vr=0;this.ctl=[0,0,0,0];this.data=[0,0,0,0];this.count=[0,0,0,0];this.left=[0,0,0,0];this.regs=new Uint8Array(24);}
 // Interrupt numbers: 15 is the highest. Timers: A 13, B 8, C 5, D 4.
 request(n){if(this.ie>>n&1)this.ip|=1<<n;}
 setInput(bit,high){const old=this.gpip>>bit&1;if(old===(high?1:0))return;this.gpip^=1<<bit;if((this.aer>>bit&1)===(high?1:0))this.request([0,1,2,3,6,7,14,15][bit]);}
 pending(){const p=this.ip&this.im;if(!p)return -1;const n=31-Math.clz32(p);return this.is>>(n+1)?-1:n;}
 ack(){const n=this.pending();if(n<0)return 24;this.ip&=~(1<<n);if(this.vr&8)this.is|=1<<n;return (this.vr&0xf0)|n;}
 advance(cycles){
  for(let t=0;t<4;t++){const c=this.ctl[t];if(!c||c>7)continue;
   this.left[t]+=cycles*MFP_HZ;const step=PRESCALE[c]*CPU_HZ;
   while(this.left[t]>=step){this.left[t]-=step;this.pulse(t);}
  }
 }
 pulse(t){if(--this.count[t]<=0){this.count[t]=this.data[t]||256;this.request([13,8,5,4][t]);}}
 nextEvent(){let best=1e9;for(let t=0;t<4;t++){const c=this.ctl[t];if(c&&c<8)best=Math.min(best,((this.count[t]*PRESCALE[c])*CPU_HZ-this.left[t])/MFP_HZ);}return best;}
 read(r){
  switch(r){
   case 0:return this.gpip;case 1:return this.aer;case 2:return this.ddr;
   case 3:return this.ie>>8;case 4:return this.ie&255;case 5:return this.ip>>8;case 6:return this.ip&255;
   case 7:return this.is>>8;case 8:return this.is&255;case 9:return this.im>>8;case 10:return this.im&255;case 11:return this.vr;
   case 12:return this.ctl[0];case 13:return this.ctl[1];case 14:return this.ctl[2]<<4|this.ctl[3];
   case 15:case 16:case 17:case 18:return this.count[r-15]&255;
   case 21:return 1;case 22:return 0x80;default:return this.regs[r]||0;
  }
 }
 write(r,v){
  const hi=x=>x&255|v<<8,lo=x=>x&0xff00|v;
  switch(r){
   case 0:this.gpip=this.gpip&~this.ddr|v&this.ddr;break;case 1:this.aer=v;break;case 2:this.ddr=v;break;
   case 3:this.ie=hi(this.ie);this.ip&=this.ie;break;case 4:this.ie=lo(this.ie);this.ip&=this.ie;break;
   case 5:this.ip&=hi(0xff);break;case 6:this.ip&=lo(0xff00);break;
   case 7:this.is&=hi(0xff);break;case 8:this.is&=lo(0xff00);break;
   case 9:this.im=hi(this.im);break;case 10:this.im=lo(this.im);break;
   case 11:this.vr=v;if(!(v&8))this.is=0;break;
   case 12:this.setTimer(0,v&15);break;case 13:this.setTimer(1,v&15);break;case 14:this.setTimer(2,v>>4&7);this.setTimer(3,v&7);break;
   case 15:case 16:case 17:case 18:this.data[r-15]=v;if(!this.ctl[r-15])this.count[r-15]=v||256;break;
   default:this.regs[r]=v;
  }
 }
 setTimer(t,c){if(this.ctl[t]===c)return;this.ctl[t]=c;this.left[t]=0;if(c&&!this.count[t])this.count[t]=this.data[t]||256;}
}
class ACIA{
 constructor(){this.rx=[];this.data=0;this.full=false;this.control=0;this.wait=0;this.onSend=null;}
 get irq(){return this.full&&!!(this.control&0x80);}
 status(){return 2|(this.full?1:0)|(this.irq?0x80:0);}
 tick(cycles){if(this.full||!this.rx.length)return;this.wait-=cycles;if(this.wait<=0){this.data=this.rx.shift();this.full=true;this.wait=10240;}}
 read(){this.full=false;return this.data;}
}
class Floppy{
 constructor(image,name=''){
  this.data=image;this.name=name;const b=image,spt=b[24]|b[25]<<8,sides=b[26]|b[27]<<8,total=image.length/512;
  this.spt=spt>=8&&spt<=13?spt:total%11===0&&total>1700?11:total%10===0&&total%9?10:9;this.sides=sides===1||sides===2?sides:total<=900?1:2;
  if(total%(this.spt*this.sides))throw new RangeError('Neznámý formát diskety ST');
  this.tracks=total/this.spt/this.sides;this.writable=true;this.changed=false;
 }
 offset(track,side,sector){return track<this.tracks&&side<this.sides&&sector>=1&&sector<=this.spt?((track*this.sides+side)*this.spt+sector-1)*512:-1;}
}
class STMachine{
 constructor(options={}){
  const rom=options.rom;if(!rom||(rom.length!==192*1024&&rom.length!==256*1024))throw new RangeError('ROM musí mít 192 nebo 256 KB');
  this.ste=!!options.ste;this.rom=rom;this.romBase=rom.length===192*1024?0xfc0000:0xe00000;
  this.banks=(options.ram||1024)===512?[512,0]:options.ram===2048?[2048,0]:options.ram===4096?[2048,2048]:[512,512];
  this.ram=new Uint8Array((this.banks[0]+this.banks[1])*1024);this.mono=!!options.mono;
  this.width=this.mono?640:640;this.height=this.mono?400:200;this.pixels=new Uint32Array(640*400);
  this.drives=[null,null];this.mfp=new MFP();this.kbd=new ACIA();this.midi=new ACIA();this.midiOut=null;this.psgWrite=null;this.unknown=new Map();this.sampleRate=options.sampleRate||44100;this.audioL=new Float32Array(4096);this.audioR=new Float32Array(4096);this.onFloppy=null;
  this.cart=options.g3p?new G.STPort(new G.G3P({host:'st',hostClock:CPU_HZ})):null;this.g3p=this.cart&&this.cart.card;
  this.cpu=new M68000(this);this.reset();
 }
 reset(){
  this.mmu=0;this.video=0;this.counter=0;this.sync=0;this.res=this.mono?2:0;this.palette=new Uint16Array(16);this.colours=new Uint32Array(16);this.lineOffset=0;this.hscroll=0;
  this.psg=new Uint8Array(16);this.psgSelect=0;this.line=0;this.lineStart=0;this.hbl=false;this.vbl=false;this.frames=0;
  this.fdc={status:0,track:0,sector:1,data:0,head:[0,0],irqAt:0,irq:false,mode:0,count:0,address:0,direction:1,ok:true};
  this.joy=[0,0];this.buttons=0;this.mouseX=this.mouseY=0;this.joystickMode=false;this.ikbdBuffer=[];this.blit=new Uint16Array(32);this.blitJob=null;this.blitAt=0;this.ste8=new Uint8Array(256);this.wireStart=-1e6;
  this.ym=new ZXAY(this.sampleRate,2000000);this.audioAt=0;this.audioLen=0;this.snd={on:false,pos:0,end:0,phase:0,l:0,r:0};this.motor=[false,false];
  this.mfp.reset();this.kbd.rx=[];this.kbd.full=false;this.kbd.control=0;this.midi.rx=[];this.midi.full=false;this.midi.control=0;
  this.mfp.gpip=this.mono?0x7f:0xff;if(this.ste)this.mfp.gpip=this.mono?0xff:0x7f;this.mfp.gpip=this.mono?this.mfp.gpip&0x7f:this.mfp.gpip|0x80;
  if(this.cart)this.cart.power();
  this.cpu.cycles=0;this.lastSync=0;this.overlay=true;this.cpu.reset();this.overlay=false;
 }
 resetLine(){this.video=0;this.sync=0;this.res=this.mono?2:0;const g=this.mfp.gpip;this.mfp.reset();this.mfp.gpip=g;this.kbd.control=this.midi.control=0;} // RESET instruction: chips only, never the CPU or RAM size
 // --- memory controller: the ROM finds out how much RAM there is from address folding
 ramAddress(a){
  const size=n=>[128,512,2048,2048][n&3]*1024,c0=size(this.mmu>>2),bank=a<c0?0:1,conf=bank?size(this.mmu):c0,real=this.banks[bank]*1024;
  let x=bank?a-c0:a;if(x>=conf||!real)return -1;
  if(conf!==real){
   if(this.ste){x%=conf;if(real<conf)x%=real;}
   else{ // the controller sends row and column with conf's width, the chips use only their own lines
    const bits=n=>n===131072?8:n===524288?9:10,cw=bits(conf),rw=bits(real),m=(1<<rw)-1;
    x=(x>>1+cw&m)<<1+rw|(x>>1&(1<<cw)-1&m)<<1|x&1;
   }
  }
  return bank?x+this.banks[0]*1024:x;
 }
 plain(){const n=k=>({0:0,512:1,2048:2})[k];this.fastRam=(this.mmu&15)===(n(this.banks[0])<<2|n(this.banks[1]))||(!this.banks[1]&&(this.mmu>>2&3)===n(this.banks[0]))?this.ram.length:0;}
 berr(a,read,fc){this.cpu.busError(a,read,fc);}
 read16(a,fc){
  if(a<8&&fc!==undefined)return this.rom[a]<<8|this.rom[a+1];
  if(a<this.fastRam)return this.ram[a]<<8|this.ram[a+1];
  if(a<0x400000){const x=this.ramAddress(a);return x<0?0xffff:this.ram[x]<<8|this.ram[x+1];}
  const r=a-this.romBase;if(r>=0&&r<this.rom.length)return this.rom[r]<<8|this.rom[r+1];
  if(a>=0xff8000)return this.io16(a,fc);
  if(a>=0xfa0000&&a<0xfc0000)return this.cart?this.cart.read(a,this.cpu.cycles):0xffff;
  this.berr(a,true,fc);
 }
 read8(a,fc){
  if(a>=8&&a<this.fastRam)return this.ram[a];
  if(a>=0xff8000)return this.io8(a,fc);
  const w=this.read16(a&~1,fc);return a&1?w&255:w>>8;
 }
 write16(a,v,fc){
  if(a>=8&&a<this.fastRam){this.ram[a]=v>>8;this.ram[a+1]=v;return;}
  if(a>=8&&a<0x400000){const x=this.ramAddress(a);if(x>=0){this.ram[x]=v>>8;this.ram[x+1]=v;}return;}
  if(a>=0xff8000)return this.out16(a,v,fc);
  this.berr(a,false,fc);
 }
 write8(a,v,fc){
  if(a>=8&&a<this.fastRam){this.ram[a]=v;return;}
  if(a>=8&&a<0x400000){const x=this.ramAddress(a);if(x>=0)this.ram[x]=v;return;}
  if(a>=0xff8000)return this.out8(a,v,fc);
  this.berr(a,false,fc);
 }
 ack(level){if(level===6)return this.mfp.ack();if(level===4)this.vbl=false;if(level===2)this.hbl=false;return 24+level;}
 // --- hardware registers
 miss(a,read,fc){this.unknown.set(a,(this.unknown.get(a)||0)+1);this.berr(a,read,fc);}
 io16(a,fc){
  if(a>=0xff8240&&a<0xff8260)return this.palette[(a-0xff8240)>>1];
  if(a===0xff8604)return this.fdcRead();
  if(a===0xff8606)return 0xfff0|(this.fdc.ok?1:0)|(this.fdc.count?2:0);
  if(this.ste&&a>=0xff8a00&&a<0xff8a40)return this.blit[(a-0xff8a00)>>1];
  return this.io8(a,fc)<<8|this.io8(a+1,fc);
 }
 out16(a,v,fc){
  if(a>=0xff8240&&a<0xff8260)return this.setPalette((a-0xff8240)>>1,v);
  if(a===0xff8604)return this.fdcWrite(v&255);
  if(a===0xff8606){if((v^this.fdc.mode)&0x100){this.fdc.count=0;this.fdc.ok=true;}this.fdc.mode=v;return;}
  if(this.ste&&a>=0xff8a00&&a<0xff8a40){this.blit[(a-0xff8a00)>>1]=v;if(a<0xff8a3a&&a>=0xff8a20)this.blitJob=null;if(a===0xff8a3c&&v&0x8000)this.blitter();return;}
  if(a===0xff8800){this.psgSelect=v>>8&15;return;}
  this.out8(a,v>>8,fc);this.out8(a+1,v&255,fc);
 }
 io8(a,fc){
  if(a>=0xfffa00&&a<0xfffa40)return a&1?this.mfp.read((a-0xfffa00)>>1):0xff;
  const w=this.palette;
  if(a>=0xff8240&&a<0xff8260){const v=w[(a-0xff8240)>>1];return a&1?v&255:v>>8;}
  if(a>=0xff8800&&a<0xff8900)return a&3?0xff:this.psgSelect===14?this.psg[14]:this.psg[this.psgSelect];
  if(this.ste){
   if(a>=0xff8922&&a<0xff8926){ // microwire: data leaves bit by bit, the mask rotates back to its value
    const n=Math.min(16,(this.cpu.cycles-this.wireStart)>>3),mask=a>0xff8923,v=this.ste8[a&0xfe]<<8|this.ste8[a&0xfe|1],r=(v<<n|(mask?v>>>16-n:0))&0xffff;
    return a&1?r&255:r>>8;
   }
   if(a===0xff8909||a===0xff890b||a===0xff890d){this.audioSync();return this.snd.pos>>(a===0xff8909?16:a===0xff890b?8:0)&255;}
   if(a===0xff8901)return this.ste8[1]&2|(this.snd.on?1:0);
   if(a>=0xff8900&&a<0xff8940)return this.ste8[a&255];
   if(a>=0xff8a00&&a<0xff8a40){const v=this.blit[(a-0xff8a00)>>1];return a&1?v&255:v>>8;}
   if(a>=0xff9200&&a<0xff9224)return a===0xff9201||a===0xff9200?0xff:a<0xff9204?0xff:0;
  }
  switch(a){
   case 0xff8001:return this.mmu;case 0xff8000:case 0xff8002:case 0xff8006:if(a===0xff8006)break;return 0xff;
   case 0xff8200:case 0xff8202:case 0xff8204:case 0xff8206:case 0xff8208:return 0xff;
   case 0xff8201:return this.video>>16&0x3f;case 0xff8203:return this.video>>8&255;case 0xff820d:return this.ste?this.video&255:0xff;case 0xff820c:case 0xff820e:return 0xff;
   case 0xff8205:return this.position()>>16&0x3f;case 0xff8207:return this.position()>>8&255;case 0xff8209:return this.position()&255;
   case 0xff820a:return this.sync|0xfc;case 0xff820b:return 0xff;case 0xff820f:return this.ste?this.lineOffset:0xff;
   case 0xff8260:return this.res;case 0xff8261:return 0xff;case 0xff8264:case 0xff8265:if(this.ste)return a&1?this.hscroll:0;break;
   case 0xff8604:case 0xff8606:return this.io16(a)>>8;case 0xff8605:case 0xff8607:return this.io16(a-1)&255;
   case 0xff8609:return this.fdc.address>>16&255;case 0xff860b:return this.fdc.address>>8&255;case 0xff860d:return this.fdc.address&255;case 0xff8608:case 0xff860a:case 0xff860c:case 0xff860e:case 0xff860f:return 0xff;
   case 0xfffc00:return this.kbd.status();case 0xfffc02:{const v=this.kbd.read();this.acia();return v;}
   case 0xfffc04:return this.midi.status();case 0xfffc06:{const v=this.midi.read();this.acia();return v;}
   case 0xfffc01:case 0xfffc03:case 0xfffc05:case 0xfffc07:return 0xff;
  }
  if(a<0xff8800&&a>=0xff8240&&a<0xff8280)return 0xff;
  this.miss(a,true,fc);
 }
 out8(a,v,fc){
  if(a>=0xfffa00&&a<0xfffa40){if(a&1)this.mfp.write((a-0xfffa00)>>1,v);return;}
  if(a>=0xff8240&&a<0xff8260)return this.setPalette((a-0xff8240)>>1,v<<8|v);
  if(a>=0xff8800&&a<0xff8900){if(a&2){if(!(a&1)){this.audioSync();this.psg[this.psgSelect]=v;if(this.psgSelect<14){this.ym.select(this.psgSelect);this.ym.write(v);}if(this.psgWrite)this.psgWrite(this.psgSelect,v);}}else if(!(a&1))this.psgSelect=v&15;return;}
  if(this.ste){
   if(a>=0xff8900&&a<0xff8940){this.ste8[a&255]=v;if(a===0xff8923)this.wireStart=this.cpu.cycles;else if(a===0xff8901){this.audioSync();const on=!!(v&1);if(on&&!this.snd.on)this.soundStart();this.snd.on=on;this.soundLine(on);}return;}
   if(a>=0xff8a00&&a<0xff8a40){const i=(a-0xff8a00)>>1;this.blit[i]=a&1?this.blit[i]&0xff00|v:this.blit[i]&255|v<<8;if(i>15&&i<29)this.blitJob=null;if(a===0xff8a3c&&v&0x80)this.blitter();return;}
   if(a>=0xff9200&&a<0xff9224)return;
  }
  switch(a){
   case 0xff8001:this.mmu=v;this.plain();return;case 0xff8000:return;
   case 0xff8201:this.video=this.video&0xff00|(v&0x3f)<<16;return;case 0xff8203:this.video=this.video&0xff0000|v<<8;return;
   case 0xff820d:if(this.ste)this.video=this.video&0xffff00|v&0xfe;return;
   case 0xff8205:case 0xff8207:case 0xff8209:if(this.ste){const s=a===0xff8205?16:a===0xff8207?8:0;this.counter=this.counter&~(255<<s)|v<<s;}return;
   case 0xff820a:this.sync=v&3;return;case 0xff820f:if(this.ste)this.lineOffset=v;return;
   case 0xff8260:this.res=v&3;return;case 0xff8261:return;case 0xff8264:case 0xff8265:if(this.ste){if(a&1)this.hscroll=v&15;return;}break;
   case 0xff8609:this.fdc.address=this.fdc.address&0xffff|(v&0x3f)<<16;return;case 0xff860b:this.fdc.address=this.fdc.address&0xff00ff|v<<8;return;case 0xff860d:this.fdc.address=this.fdc.address&0xffff00|v&0xfe;return;
   case 0xff8200:case 0xff8202:case 0xff8204:case 0xff8206:case 0xff8208:case 0xff820b:case 0xff820c:case 0xff820e:case 0xff8608:case 0xff860a:case 0xff860c:case 0xff860e:case 0xff860f:return;
   case 0xfffc00:this.kbd.control=v;if((v&3)===3){this.kbd.full=false;}this.acia();return;case 0xfffc02:this.ikbd(v);return;
   case 0xfffc04:this.midi.control=v;this.acia();return;case 0xfffc06:if(this.midiOut)this.midiOut(v);return;
   case 0xfffc01:case 0xfffc03:case 0xfffc05:case 0xfffc07:return;
  }
  if(a>=0xff8240&&a<0xff8280)return;
  this.miss(a,false,fc);
 }
 setPalette(i,v){
  v&=this.ste?0xfff:0x777;this.palette[i]=v;const c=n=>{const x=v>>n&15;return this.ste?((x&7)<<1|x>>3)*17:Math.round((x&7)*255/7);};
  this.colours[i]=0xff000000|c(0)<<16|c(4)<<8|c(8);
 }
 // --- sound: rendered up to the current cycle before every register change
 soundStart(){const b=this.ste8,s=this.snd;s.pos=(b[3]&63)<<16|b[5]<<8|b[7]&254;s.end=(b[15]&63)<<16|b[17]<<8|b[19]&254;s.phase=1;}
 soundLine(on){if(on){this.mfp.setInput(7,!this.mono);}else{this.mfp.setInput(7,this.mono);if(this.mfp.ctl[0]===8)this.mfp.pulse(0);this.mfp.setInput(7,!this.mono);}}
 audioSync(){
  const want=Math.floor(this.cpu.cycles*this.sampleRate/CPU_HZ),n=Math.min(want-this.audioAt,this.audioL.length-this.audioLen);if(want<=this.audioAt)return;this.audioAt=want;if(n<=0)return;
  const pcm=this.ym.render(n),s=this.snd,mode=this.ste8[0x21],rate=6258*(1<<(mode&3))/this.sampleRate;
  for(let i=0;i<n;i++){
   const v=(pcm[i]-0.0)*0.55;let l=v,r=v;
   if(s.on){
    s.phase+=rate;while(s.phase>=1&&s.on){
     s.phase-=1;const ram=this.ram,m=ram.length-1,a=s.pos;if(mode&0x80){s.l=s.r=ram[a&m]<<24>>24;s.pos++;}else{s.l=ram[a&m]<<24>>24;s.r=ram[a+1&m]<<24>>24;s.pos+=2;}
     if(s.pos>=s.end){this.soundLine(false);if(this.ste8[1]&2)this.soundStart(),s.phase=0;else{s.on=false;this.ste8[1]&=~1;s.l=s.r=0;}}
    }
    l+=s.l/290;r+=s.r/290;
   }
   this.audioL[this.audioLen]=l;this.audioR[this.audioLen++]=r;
  }
 }
 takeAudio(){const n=this.audioLen;this.audioLen=0;return [this.audioL.slice(0,n),this.audioR.slice(0,n)];}
 // --- keyboard processor
 send(...bytes){this.kbd.rx.push(...bytes);}
 ikbd(v){
  const b=this.ikbdBuffer;b.push(v);const need={0x80:2,0x07:2,0x09:5,0x0a:3,0x0b:3,0x0c:3,0x0e:6,0x17:2,0x19:7,0x1b:7,0x20:4,0x22:3}[b[0]]||1;if(b.length<need)return;
  const c=b[0];this.ikbdBuffer=[];
  if(c===0x80&&b[1]===1){this.joystickMode=false;this.mouseOff=false;this.kbd.wait=300000;this.send(0xf1);}
  else if(c===0x08){this.mouseOff=false;this.joystickMode=false;}else if(c===0x12)this.mouseOff=true;else if(c===0x14)this.joystickMode=true;
  else if(c===0x16)this.send(0xfd,this.joy[0],this.joy[1]);
  else if(c===0x1c){const d=new Date(),x=n=>(n/10|0)<<4|n%10;this.send(0xfc,x(d.getFullYear()%100),x(d.getMonth()+1),x(d.getDate()),x(d.getHours()),x(d.getMinutes()),x(d.getSeconds()));}
 }
 key(scan,down){this.send(down?scan:scan|0x80);}
 mouse(dx,dy,buttons){
  if(this.mouseOff)return;
  do{const x=Math.max(-127,Math.min(127,dx)),y=Math.max(-127,Math.min(127,dy));this.send(0xf8|buttons&3,x&255,y&255);dx-=x;dy-=y;}while(dx||dy);
 }
 joystick(port,state){if(this.joy[port]===state)return;this.joy[port]=state;if(port===1||this.joystickMode)this.send(0xfe+port,state);}
 acia(){this.mfp.setInput(4,!(this.kbd.irq||this.midi.irq));}
 // --- WD1772 and DMA
 insert(drive,image,name){this.drives[drive]=image?new Floppy(image,name):null;if(this.onFloppy)this.onFloppy(image?'insert':'eject',drive);}
 drive(){const p=this.psg[14];return !(p&2)?0:!(p&4)?1:-1;}
 fdcRead(){
  const f=this.fdc;if(f.mode&0x10)return f.count;if(f.mode&8)return 0;
  switch(f.mode>>1&3){case 0:{f.irq=false;this.mfp.setInput(5,true);const n=this.drive(),d=n>=0?this.drives[n]:null;let s=f.status;if(f.type1){s&=~6;if(n>=0&&f.head[n]===0)s|=4;if(d&&!d.writable)s|=0x40;}return s|0x80;}
   case 1:return f.track;case 2:return f.sector;default:return f.data;}
 }
 fdcWrite(v){
  const f=this.fdc;if(f.mode&0x10){f.count=v;return;}if(f.mode&8)return;
  switch(f.mode>>1&3){case 0:this.fdcCommand(v);break;case 1:f.track=v;break;case 2:f.sector=v;break;default:f.data=v;}
 }
 fdcDone(status,cycles,type1=false){const f=this.fdc;f.result=status;f.status=1;f.type1=type1;f.irqAt=this.cpu.cycles+cycles;this.mfp.setInput(5,true);}
 spin(){const n=this.drive();this.spinUntil=this.cpu.cycles+CPU_HZ*2;if(n>=0&&!this.motor[n]){this.motor[n]=true;if(this.onFloppy)this.onFloppy('motor-on',n);}}
 fdcCommand(c){
  if((c&0xf0)!==0xd0)this.spin();
  const f=this.fdc,n=this.drive(),d=n>=0?this.drives[n]:null,side=this.psg[14]&1?0:1,rate=[6,12,2,3][c&3]*8000;
  if((c&0xf0)===0xd0){f.irqAt=0;f.status=f.type1===false?f.status&~1:0;f.type1=true;if(c&8){f.irq=true;this.mfp.setInput(5,false);}return;}
  if(!(c&0x80)){
   let steps=0;const move=to=>{if(n>=0){steps=Math.abs(f.head[n]-to);if(this.onFloppy)for(let i=1;i<=Math.min(steps,85);i++)this.onFloppy('step',n,to,false,i*rate/CPU_HZ);f.head[n]=Math.max(0,Math.min(84,to));}};
   if(c<0x10){move(0);f.track=0;}else if(c<0x20){const delta=f.data-f.track;f.direction=delta<0?-1:1;if(n>=0)move(f.head[n]+delta);f.track=f.data;}
   else{if((c&0x60)===0x40)f.direction=1;else if((c&0x60)===0x60)f.direction=-1;if(n>=0)move(f.head[n]+f.direction);if(c&0x10)f.track=f.track+f.direction&255;}
   return this.fdcDone(c&4&&!d?0x10:0x20,4000+steps*rate,true);
  }
  if(!d)return this.fdcDone(0x10,1600000);
  if(c<0xc0){
   const write=!!(c&0x20);let left=c&0x10?f.count:1,done=0;if(write&&!d.writable)return this.fdcDone(0x40,8000);
   while(left-->0&&f.count){
    const o=f.track===f.head[n]?d.offset(f.track,side,f.sector):-1;
    if(o<0)return this.fdcDone(done&&c&0x10?0:0x10,40000+done*180000);
    for(let i=0;i<512;i++){const a=f.address+i;if(a<this.ram.length){if(write)d.data[o+i]=this.ram[a];else this.ram[a]=d.data[o+i];}}
    if(write)d.changed=true;f.address+=512;f.count--;done++;if(c&0x10)f.sector++;
   }
   return this.fdcDone(0,60000+done*130000);
  }
  if(c<0xd0){const id=[f.head[n],side,1,2,0,0];id.forEach((x,i)=>{if(f.address+i<this.ram.length)this.ram[f.address+i]=x;});f.sector=f.head[n];return this.fdcDone(0,60000);}
  if(c>=0xf0){const o=d.offset(f.head[n],side,1);if(o>=0)d.data.fill(0xe5,o,o+d.spt*512);d.changed=true;return this.fdcDone(0,1600000);}
  return this.fdcDone(0,1600000);
 }
 // --- STE blitter: alone on the bus in HOG mode, otherwise 64 accesses, then 64 for the CPU, which may restart it at once
 blitter(){
  if(!this.blitJob)this.blitJob=this.blitWork();if(this.blitJob.next().done)this.blitJob=null;else this.blitAt=this.cpu.cycles+256;
 }
 *blitWork(){
  const b=this.blit,s16=v=>v<<16>>16,sxi=s16(b[16]),syi=s16(b[17]),dxi=s16(b[23]),dyi=s16(b[24]);
  let src=((b[18]&255)<<16|b[19])&0xfffffe,dst=((b[25]&255)<<16|b[26])&0xfffffe,rows=b[28];if(!rows){b[30]&=0x7fff;return;}const width=b[27]||65536;
  const hop=b[29]>>8&3,op=b[29]&15,skew=b[30]&15,nfsr=b[30]&0x40,fxsr=b[30]&0x80,hog=b[30]&0x4000,smudge=b[30]&0x2000;let line=b[30]>>8&15,buf=0,n=0;
  const save=()=>{b[18]=src>>16&255;b[19]=src&0xffff;b[25]=dst>>16&255;b[26]=dst&0xffff;b[28]=rows;b[30]=b[30]&0xf0ff|line<<8;this.cpu.cycles+=n*4;n=0;};
  const rd=a=>{n++;return this.read16(a,5);};
  while(rows){
   const useSource=!!(hop&2||smudge);buf=0;let fresh=false;
   if(fxsr&&useSource){buf=rd(src);src+=sxi;fresh=true;}
   for(let x=0;x<width;x++){
    const last=x===width-1,mask=x===0?b[20]:last?b[22]:b[21];let s=0;
    if(useSource){ // a negative step feeds the shifter from the other side
     const back=sxi<0;if(!back)buf=buf<<16;else if(!fresh)buf=buf>>>16;fresh=false;
     if(last&&nfsr)src-=sxi;else{const w=rd(src);buf|=back?w<<16:w;if(!last)src+=sxi;}
     s=buf>>>skew&0xffff;
    }
    if(hop===0)s=0xffff;else{const h=b[smudge?s&15:line];if(hop===1)s=h;else if(hop===3)s&=h;}
    const needs=mask!==0xffff||(op!==0&&op!==3&&op!==12&&op!==15),d=needs?rd(dst):0;
    let r=0;if(op&1)r|=s&d;if(op&2)r|=s&~d;if(op&4)r|=~s&d;if(op&8)r|=~s&~d;
    n++;this.write16(dst,(r&mask|d&~mask)&0xffff,5);dst+=last?dyi:dxi;
    if(n>=64&&!hog&&!(last&&rows===1)){save();yield;}
   }
   if(useSource)src+=syi;
   line=line+(dyi<0?-1:1)&15;rows--;
  }
  save();b[30]&=0x7fff;this.mfp.setInput(3,false);this.mfp.setInput(3,true);
 }
 // --- picture
 position(){const x=this.cpu.cycles-this.lineStart,l=this.line-FIRST;if(this.mono||l<0||l>=200)return this.counter;return this.counter+(Math.max(0,Math.min(160,(x-56>>1)))&~1);}
 drawLine(y){
  const out=this.pixels,ram=this.ram,mask=this.ram.length-1;let a=this.counter;const w=x=>ram[x&mask]<<8|ram[x+1&mask],c=this.colours;
  if(this.mono){const o=y*640,on=this.palette[0]&1?0xff000000:0xffffffff,off=on^0xffffff;for(let i=0;i<40;i++,a+=2){const v=w(a);for(let b=0;b<16;b++)out[o+i*16+b]=v&0x8000>>b?on:off;}this.counter=a;return;}
  let o=y*640;const skip=this.ste?this.hscroll:0,extra=skip?1:0;
  if(this.res===1){
   let p=o-skip;for(let i=0;i<40+extra;i++,a+=4){const p0=w(a),p1=w(a+2);for(let b=15;b>=0;b--,p++)if(p>=o&&p<o+640)out[p]=c[p0>>b&1|(p1>>b&1)<<1];}
  }else{
   let p=o-skip*2;for(let i=0;i<20+extra;i++,a+=8){const p0=w(a),p1=w(a+2),p2=w(a+4),p3=w(a+6);for(let b=15;b>=0;b--,p+=2)if(p>=o&&p<o+640)out[p]=out[p+1]=c[p0>>b&1|(p1>>b&1)<<1|(p2>>b&1)<<2|(p3>>b&1)<<3];}
  }
  this.counter=a+(this.ste?this.lineOffset*2:0);
 }
 endLine(){
  const l=this.line-FIRST;this.hbl=true;
  if(this.mono){if(l>=0&&l<200){this.drawLine(l*2);this.drawLine(l*2+1);}}else if(l>=0&&l<200)this.drawLine(l);
  if(l>=0&&l<200&&this.mfp.ctl[1]===8)this.mfp.pulse(1);
  this.lineStart+=LINE;this.audioSync();
  if(this.motor[0]||this.motor[1])if(this.cpu.cycles>this.spinUntil)for(const n of [0,1])if(this.motor[n]){this.motor[n]=false;if(this.onFloppy)this.onFloppy('motor-off',n);}
  if(++this.line===LINES){this.line=0;this.frames++;this.vbl=true;this.counter=this.video;}
 }
 catchUp(){
  const c=this.cpu.cycles-this.lastSync;if(!c)return;this.lastSync=this.cpu.cycles;this.mfp.advance(c);
  this.kbd.tick(c);this.midi.tick(c);this.acia();
  const f=this.fdc;if(f.irqAt&&this.cpu.cycles>=f.irqAt){f.irqAt=0;f.irq=true;f.status=f.result;this.mfp.setInput(5,false);}
 }
 runFrame(){
  const cpu=this.cpu,frame=this.frames;
  while(this.frames===frame){
   const end=this.lineStart+LINE;
   while(cpu.cycles<end){
    if(this.blitJob&&this.blit[30]&0x8000&&cpu.cycles>=this.blitAt)this.blitter();
    cpu.irq=this.mfp.pending()>=0?6:this.vbl?4:this.hbl?2:0;
    if(cpu.stopped&&cpu.irq<=cpu.mask)cpu.cycles+=Math.max(4,Math.min(end-cpu.cycles,64));else cpu.step();
    this.catchUp();
   }
   this.endLine();
  }
 }
}
const api={STMachine,Floppy,MFP,CPU_HZ,FRAME_CYCLES:LINE*LINES};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDAtariST=api;
})(typeof window!=='undefined'?window:globalThis);
