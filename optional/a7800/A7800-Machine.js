/* MD.js Ultra: Atari 7800 (NTSC): SALLY, MARIA with display lists and bus stealing, TIA sound, RIOT, cartridges. Original code, GPL-3.0-only.
 * Time is counted in MARIA clocks: 7.159 MHz, 454 per line; one 6502 cycle is 4, or 6 when TIA or RIOT is addressed. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,{M6502}=node?require('../m6502/M6502-Core.js'):root.MDM6502,{POKEY}=node?require('../m6502/POKEY.js'):root.MDPOKEY;
const CLOCK=7159090,LINE=454,LINES=262,FIRST=16,VISIBLE=242,DMA_AT=28,WIDTH=320,SHOWN=224,TOP=25,X0=134;
const COLOURS=new Uint32Array(256);
for(let i=0;i<256;i++){ // hue is the phase of the NTSC colour signal, 1 is gold, 4 red, 8 blue, 12 green
 const hue=i>>4,y=0.03+(i&15)/15*0.93,t=(165-(hue-1)*25.7)*Math.PI/180,s=hue?0.15+0.03*Math.sin((i&15)/15*Math.PI):0,u=s*Math.cos(t),v=s*Math.sin(t)*1.15,f=x=>Math.max(0,Math.min(255,Math.round(x*255)));
 COLOURS[i]=(0xff000000|f(i?y+2.03*u:0)<<16|f(i?y-0.395*u-0.581*v:0)<<8|f(i?y+1.14*v:0))>>>0;
}
/* --- TIA, sound only: two channels, two steps per line */
const poly=(bits,tap)=>{const n=(1<<bits)-1,a=new Uint8Array(n);let r=n;for(let i=0;i<n;i++){a[i]=r&1;r=r>>1|((r^r>>tap)&1)<<bits-1;}return a;},P4=poly(4,1),P5=poly(5,2),P9=poly(9,4);
class TIASound{
 constructor(rate){this.rate=rate/CLOCK;this.buffer=new Float32Array(16384);this.reset();}
 reset(){this.c=[0,1].map(()=>({control:0,freq:0,volume:0,count:0,p4:0,p5:0,p9:0,div:0,out:0}));this.clocks=0;this.frac=0;this.sum=0;this.length=0;this.level=0;}
 write(a,v){const c=this.c[a&1];if(a<0x17)c.control=v&15;else if(a<0x19)c.freq=v&31;else c.volume=v&15;}
 step(c){
  if(c.count>0){c.count--;return;}c.count=c.freq;const k=c.control;c.p5=(c.p5+1)%31;
  if(k===0||k===11){c.out=1;return;}
  // the clock of the second stage: every step, once in 31 with two pulses, or by the 5 bit noise; three times slower for 12 to 15
  if(k>=12&&(c.div=(c.div+1)%3))return;
  let go=true;const low=k&3;if(low===2)go=c.p5===0||c.p5===18;else if(low===3)go=!!P5[c.p5];if(k===15)go=!!P5[c.p5];if(k===14)go=c.p5===0||c.p5===18;
  if(k===9){c.out=P5[c.p5];return;}if(!go)return;
  if(k===8){c.p9=(c.p9+1)%511;c.out=P9[c.p9];}else if(k<4){c.p4=(c.p4+1)%15;c.out=P4[c.p4];}else c.out^=1;
 }
 run(n){
  while(n>0){const part=Math.min(n,227-this.clocks);this.integrate(part);n-=part;if((this.clocks+=part)===227){this.clocks=0;this.step(this.c[0]);this.step(this.c[1]);this.level=(this.c[0].out?this.c[0].volume:0)+(this.c[1].out?this.c[1].volume:0);}}
 }
 integrate(n){while(n>0){const need=(1-this.frac)/this.rate;if(n<need){this.sum+=this.level*n;this.frac+=n*this.rate;return;}this.sum+=this.level*need;n-=need;if(this.length<this.buffer.length)this.buffer[this.length++]=this.sum*this.rate/30;this.sum=0;this.frac=0;}}
 take(){const b=this.buffer.slice(0,this.length);this.length=0;return b;}
}
/* --- cartridge: .a78 with a header or a plain image */
class Cart7800{
 constructor(d,name=''){
  this.name=name;this.type=0;this.dream=false;if(d.length>128&&String.fromCharCode(...d.subarray(1,10))==='ATARI7800'){this.type=d[53]<<8|d[54];this.title=String.fromCharCode(...d.subarray(17,49)).replace(/\0.*$/s,'').trim();this.dream=!!(d[63]&1);d=d.slice(128);}
  if(d.length<4096||d.length>1048576)throw new Error('Tohle není cartridge pro Atari 7800');this.rom=d;this.banked=!!(this.type&2)||d.length>49152;this.banks=Math.ceil(d.length/16384);this.ram=this.type&4||this.type&0x80?new Uint8Array(16384):null;this.absolute=!!(this.type&0x200);this.activision=!!(this.type&0x100);
  this.pokey=this.type&1?0x4000:this.type&0x40?0x450:this.type&0x400?0x440:this.type&0x8000?0x800:0;this.reset();
 }
 reset(){this.bank=0;this.page=0;}
 read(a){
  const r=this.rom,n=r.length;if(!this.banked){const at=a-(65536-n);return at>=0?r[at]:this.ram&&a<0x8000?this.ram[a&0x3fff]:0;}
  if(this.activision){if(a<0x6000)return r[0x1a000+(a&0x1fff)];if(a<0x8000)return r[0x1c000+(a&0x1fff)];if(a<0xa000)return r[0x1e000+(a&0x1fff)];if(a<0xe000)return r[this.bank*0x4000+(a-0xa000)];return r[0x1e000+(a&0x1fff)-0x2000+0x2000];}
  if(this.absolute)return a<0x8000?r[(this.bank&1)*0x4000+(a&0x3fff)]:r[a-0x8000+n-0x8000];
  if(a>=0xc000)return r[n-0x4000+(a&0x3fff)];if(a>=0x8000)return r[(this.bank%this.banks)*0x4000+(a&0x3fff)];
  if(this.ram)return this.ram[a&0x3fff];const low=this.type&8?0:this.banks-2;return r[low*0x4000+(a&0x3fff)];
 }
 write(a,v){if(this.ram&&a<0x8000){this.ram[a&0x3fff]=v;return;}if(!this.banked)return;if(this.activision){if(a>=0xff80&&a<0xff88)this.bank=a&7;}else if(this.absolute){if(a>=0x8000&&a<0xc000)this.bank=v===2?1:0;}else if(a>=0x8000&&a<0xc000)this.bank=v&63;}
}
class Atari7800{
 constructor({cart=null,sampleRate=44100}={}){
  this.width=WIDTH;this.height=SHOWN;this.pixels=new Uint32Array(WIDTH*SHOWN);this.ram=new Uint8Array(4096);this.riotRam=new Uint8Array(128);this.sampleRate=sampleRate;this.cart=cart;this.tia=new TIASound(sampleRate);this.pokey=new POKEY({sampleRate,clock:CLOCK/4});this.dream=null;this.onFloppy=null;
  this.cells=[new Uint8Array(160),new Uint8Array(160)];this.maria=new Uint8Array(32);this.rgb=new Uint32Array(32);this.sticks=[0,0];this.second=[false,false];this.switches={reset:false,select:false,pause:false};
  this.cpu=new M6502({read:a=>this.read(a),write:(a,v)=>this.write(a,v)});this.reset();
 }
 reset(){
  this.ram.fill(0);this.riotRam.fill(0);this.maria.fill(0);this.rgb.fill(COLOURS[0]);this.clock=0;this.lineStart=0;this.line=0;this.frames=0;this.didDma=false;this.dma=0;this.dmaEnd=0;this.waitLine=false;this.drawn=0;this.zone=0;this.dll=0;this.dl=0;this.holey=0;this.active=false;this.offset=0;this.kill=false;this.control=0;this.charbase=0;this.audioAt=0;this.bus=0;
  this.pra=0;this.ddra=0;this.prb=0;this.ddrb=0;this.timer=1024*255;this.timerAt=0;this.shift=1024;this.twoButton=[false,false];for(const c of this.cells)c.fill(0);this.tia.reset();this.pokey.reset();if(this.cart)this.cart.reset();if(this.dream)this.dream.reset();this.maxDma=0;this.overrun=0;this.stolen=0;this.cpu.reset();
 }
 load(cart){this.cart=cart;this.reset();}
 insert(n,data,name){this.load(data?new Cart7800(data,name):null);}
 // --- time
 pass(n){this.clock+=n;let x=this.clock-this.lineStart;
  if(!this.didDma&&x>=DMA_AT){this.didDma=true;const c=this.buildLine();this.dma=c;if(this.lineLoad)this.lineLoad[this.line]=c;this.dmaEnd=this.lineStart+DMA_AT+c;if(c>this.maxDma)this.maxDma=c;this.clock+=c+3&~3;x=this.clock-this.lineStart;}
  if(x>=LINE)this.endLine();}
 endLine(){this.draw(LINE);this.lineStart+=LINE;this.didDma=false;this.drawn=0;if(++this.line===LINES){this.line=0;this.frames++;this.audioSync();}
  if(this.line===FIRST){if((this.control&0x60)===0x40){this.active=true;this.dll=this.maria[0x0c]<<8|this.maria[0x10];this.zone=0;this.nextZone();}else this.active=false;}
  if(this.line===FIRST+VISIBLE)this.active=false;if(this.dream)this.dream.onLine(this.line);if(this.clock-this.lineStart>=DMA_AT)this.pass(0);}
 get vblank(){return this.line<FIRST||this.line>=FIRST+VISIBLE;}
 // --- MARIA: display list list, display lists, line memory
 fetch(a){if(this.dream){const v=this.dream.maria(a);if(v>=0)return v;}return this.peek(a);}
 nextZone(){const b=this.fetch(this.dll),hi=this.fetch(this.dll+1&0xffff),lo=this.fetch(this.dll+2&0xffff);this.dll=this.dll+3&0xffff;this.dl=hi<<8|lo;this.offset=b&15;this.holey=b>>5&3;if(b&0x80){this.cpu.setNmi(true);this.cpu.setNmi(false);}}
 buildLine(){
  const back=this.line&1,cell=this.cells[back];cell.fill(0);if(!this.active)return 0;
  if((this.control&0x60)!==0x40)return 0;
  let cost=16,p=this.dl;const solid=!!(this.control&4),wide=!!(this.control&16),limit=LINE-DMA_AT-4;
  for(let guard=0;guard<64&&cost<limit;guard++){
   const lo=this.fetch(p),b1=this.fetch(p+1&0xffff);if(!(b1&0x5f)){break;}const hi=this.fetch(p+2&0xffff);let pal,width,x,wm=0,ind=false;
   if(b1&31){pal=b1>>5;width=32-(b1&31);x=this.fetch(p+3&0xffff);p=p+4&0xffff;cost+=8;wm=this.writeMode;}
   else{wm=this.writeMode=b1>>7;ind=!!(b1&32);const b3=this.fetch(p+3&0xffff);pal=b3>>5;width=32-(b3&31);x=this.fetch(p+4&0xffff);p=p+5&0xffff;cost+=10;}
   for(let i=0;i<width&&cost<limit;i++){
    if(ind){const c=this.fetch((hi<<8|lo)+i&0xffff);cost+=3;let a=(this.charbase+this.offset&255)<<8|c;for(let k=wide?2:1;k>0;k--){const d=this.graphic(a);if(d>=0){cost+=3;x=this.plot(cell,x,d,pal,wm,solid);}else x=x+(wm?2:4)&255;a=a+1&0xffff;}}
    else{const d=this.graphic(((hi+this.offset&255)<<8|lo)+i&0xffff);if(d>=0){cost+=3;x=this.plot(cell,x,d,pal,wm,solid);}else x=x+(wm?2:4)&255;}
   }
  }
  if(cost>=limit)this.overrun++; // the line ended before the list: objects at its end are missing
  if(--this.offset<0){cost+=10;this.nextZone();}else cost+=4;return Math.min(cost,limit);
 }
 graphic(a){if(a&0x8000&&(this.holey&2&&a&0x1000||this.holey&1&&a&0x0800))return -1;return this.fetch(a);}
 // The line memory keeps palette*4+colour for 160 cells; colour 0 is not written unless the Kangaroo bit is set. The read mode decides at display time.
 plot(cell,x,d,pal,wm,solid){
  const put=(p,c)=>{if(x<160&&(c||solid))cell[x]=p<<2|c;x=x+1&255;};
  if(!wm)for(let i=6;i>=0;i-=2)put(pal,d>>i&3);else{put(pal&4|d>>2&3,d>>6);put(pal&4|d&3,d>>4&3);}return x;
 }
 draw(x){ // up to clock x of this line, from the memory filled during the previous one
  const y=this.line-TOP;x=Math.min(x,X0+WIDTH);let i=Math.max(this.drawn,X0);if(y>=0&&y<SHOWN&&x>i){
   const o=y*WIDTH-X0,b=~this.line&1,cell=this.cells[b],P=this.rgb,out=this.pixels,mode=this.control&3;
   if(mode<2)for(;i<x;i++){const v=cell[i-X0>>1];out[o+i]=P[v&3?v:0];}
   else for(;i<x;i++){const n=i-X0,v=cell[n>>1],bit=~n&1;if(mode===3)out[o+i]=P[v>>bit&1?v&28|2:0];else{const c=(v>>bit&1)<<1|v>>2+bit&1;out[o+i]=P[c?v&16|c:0];}}
  }this.drawn=Math.max(this.drawn,x);
 }
 mariaWrite(r,v){
  if(r===4){this.waitLine=true;return;}this.maria[r]=v;
  if(r===0x0c||r===0x10||r===8)return;if(r===0x14){this.charbase=v;return;}if(r===0x1c){this.draw(this.clock-this.lineStart);this.control=v;for(let i=0;i<32;i++)this.colour(i);return;}if(r===0x18)return;
  this.draw(this.clock-this.lineStart);this.colour(r);
 }
 colour(r){if(r&3){const v=this.maria[r];this.rgb[r]=COLOURS[this.control&128?v&15:v];}else if(r===0){this.rgb[0]=COLOURS[this.control&128?this.maria[0]&15:this.maria[0]];}}
 // --- memory
 peek(a){
  if(a>=0x4000){if(this.cart){if(this.cart.pokey===0x4000&&a<0x8000)return this.pokey.read(a);return this.cart.read(a);}return 0xff;}
  if(a>=0x1800&&a<0x2800)return this.ram[a-0x1800];if(a>=0x2800)return this.ram[a-0x2800&0xfff];
  if(a<0x400){const r=a&255;if(a>=0x280)return this.riotRead(a);if(r>=0x40)return this.ram[0x800+(a&0x1ff)];if(r>=0x20)return (r&31)===8?this.vblank?0x80:0:this.bus;return this.tiaRead(r&15);}
  if(a>=0x480&&a<0x500)return this.riotRam[a&127];if(this.cart&&this.cart.pokey&&a>=this.cart.pokey&&a<this.cart.pokey+16){this.audioSync();return this.pokey.read(a);}return this.bus;
 }
 slow(a){return a<0x20||a>=0x100&&a<0x120||a>=0x200&&a<0x220||a>=0x280&&a<0x320||a>=0x480&&a<0x500?6:4;}
 before(){if(this.waitLine){this.waitLine=false;if(!this.didDma){this.clock=this.lineStart+DMA_AT;this.pass(0);} /* the wait does not cancel the DMA of the line */this.clock=this.lineStart+LINE;this.endLine();}if(this.dream)this.dream.sync();}
 read(a){this.before();const v=this.dream?this.dream.read(a):-1;this.bus=v>=0?v:this.peek(a);this.pass(this.slow(a));return this.bus;}
 write(a,v){this.before();this.pass(this.slow(a));this.bus=v;if(this.dream&&this.dream.write(a,v))return;this.poke(a,v);}
 poke(a,v){
  if(a>=0x4000){if(this.cart){if(this.cart.pokey===0x4000&&a<0x8000){this.audioSync();this.pokey.write(a,v);return;}this.cart.write(a,v);}return;}
  if(a>=0x1800&&a<0x2800){this.ram[a-0x1800]=v;return;}if(a>=0x2800){this.ram[a-0x2800&0xfff]=v;return;}
  if(a<0x400){const r=a&255;if(a>=0x280){this.riotWrite(a,v);return;}if(r>=0x40){this.ram[0x800+(a&0x1ff)]=v;return;}if(r>=0x20){this.mariaWrite(r&31,v);return;}if(r>=0x15&&r<=0x1a){this.audioSync();this.tia.write(r,v);}return;}
  if(a>=0x480&&a<0x500){this.riotRam[a&127]=v;return;}if(this.cart&&this.cart.pokey&&a>=this.cart.pokey&&a<this.cart.pokey+16){this.audioSync();this.pokey.write(a,v);}
 }
 // --- joysticks: bits 1 up 2 down 4 left 8 right 128 fire
 joystick(port,bits,second){port^=1;this.sticks[port]=bits;this.second[port]=!!second;} // the page calls its first joystick port 1
 tiaRead(r){const two=n=>!(this.prb&this.ddrb&(n?0x10:4))&&!!(this.ddrb&(n?0x10:4)),s=this.sticks,z=this.second[0]||this.extra;
  switch(r){case 8:return two(0)&&z?0x80:0;case 9:return two(0)&&s[0]&128?0x80:0;case 10:return two(1)&&this.second[1]?0x80:0;case 11:return two(1)&&s[1]&128?0x80:0;case 12:return s[0]&128||z?0:0x80;case 13:return s[1]&128||this.second[1]?0:0x80;}return 0;}
 stickBits(){const f=v=>~((v&1?1:0)|(v&2?2:0)|(v&4?4:0)|(v&8?8:0))&15;return f(this.sticks[0])<<4|f(this.sticks[1]);}
 riotRead(a){
  if(a&4){const left=this.timer-(this.clock-this.timerAt)/6;if(a&1)return left<0?0x80:0;return left<0?Math.ceil(left)&255:Math.floor(left/this.shift)&255;}
  switch(a&3){case 0:{const s=this.stickBits(),n=(s>>4&1)<<4|(s>>5&1)<<5|(s>>6&1)<<6|(s>>7&1)<<7|s&15;return (this.pra|~this.ddra)&n&255;}case 1:return this.ddra;case 2:return (this.prb|~this.ddrb)&~((this.switches.reset?1:0)|(this.switches.select?2:0)|(this.switches.pause?8:0))&255;default:return this.ddrb;}
 }
 riotWrite(a,v){if(a&4){if(a&16){this.shift=[1,8,64,1024][a&3];this.timer=v*this.shift+this.shift-1;this.timerAt=this.clock;}return;}switch(a&3){case 0:this.pra=v;break;case 1:this.ddra=v;break;case 2:this.prb=v;break;default:this.ddrb=v;}}
 key(k,down){if(k==='second'){this.extra=down;}else if(k==='reset'||k==='select'||k==='pause')this.switches[k]=down;}
 // --- sound
 audioSync(){const n=this.clock-this.audioAt;if(n<=0)return;this.audioAt=this.clock;this.tia.run(n);this.audioRest=(this.audioRest||0)+n;const q=this.audioRest>>2;this.audioRest&=3;this.pokey.run(q);if(this.dream)this.dream.audio(n,q);}
 takeAudio(){this.audioSync();const t=this.tia.take(),p=this.pokey.take(),n=t.length,l=new Float32Array(n),r=new Float32Array(n),d=this.dream?this.dream.takeAudio(n):null;for(let i=0;i<n;i++){const m=t[i]*0.5+(this.cart&&this.cart.pokey?(p[i]||0)*0.6:0);let a=m,b=m;if(d){a+=d[0][i];b+=d[1][i];}this.dc=(this.dc||0)+(m-(this.dc||0))*0.001;l[i]=Math.max(-1,Math.min(1,a-this.dc));r[i]=Math.max(-1,Math.min(1,b-this.dc));}return [l,r];}
 runFrame(){const f=this.frames;while(this.frames===f)this.cpu.step();}
}
const api={Atari7800,Cart7800,TIASound,COLOURS,CLOCK,LINE,LINES,FIRST,VISIBLE,WIDTH,SHOWN,TOP,X0,DMA_AT};if(node)module.exports=api;root.MDA7800=api;
})(typeof window!=='undefined'?window:globalThis);
