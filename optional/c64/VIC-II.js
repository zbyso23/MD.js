/* MD.js Ultra: MOS 6569 (PAL VIC-II), one call per clock cycle. Original code after the public description of the chip, GPL-3.0-only.
 * Bad lines, sprite DMA with bus stealing, border flip-flops, idle state and the invalid modes follow from the same rules as in the chip. */
(function(root){'use strict';
const LINES=312,CYCLES=63,WIDTH=384,HEIGHT=272,TOP=16;
const PALETTE=[0x000000,0xffffff,0x813338,0x75cec8,0x8e3c97,0x56ac4d,0x2e2c9b,0xedf171,0x8e5029,0x553800,0xc46c71,0x4a4a4a,0x7b7b7b,0xa9ff9f,0x706deb,0xb2b2b2].map(c=>(0xff000000|(c&255)<<16|c&0xff00|c>>16)>>>0);
class VIC{
 /* read(a): 14 bit address as the chip sees it, colour(a): 4 bit colour memory, irq(level) */
 constructor({read,colour,irq}){this.fetch=read;this.colourAt=colour;this.setIrq=irq;this.pixels=new Uint32Array(WIDTH*HEIGHT).fill(0xff000000);this.reset();}
 reset(){
  this.r=new Uint8Array(64);this.line=0;this.cycle=0;this.frames=0;this.vc=0;this.vcbase=0;this.rc=7;this.vmli=0;this.display=false;this.bad=false;this.den=false;this.main=true;this.vertical=true;this.ba=false;this.baFor=0;
  this.chars=new Uint8Array(40);this.inks=new Uint8Array(40);this.irqs=0;this.mask=0;this.compare=0;this.hits=0;this.touch=0;this.lpx=0;this.lpy=0;this.matched=false;
  this.g=0;this.c=0;this.k=0;this.shown=0;this.gNext=0;this.cNext=0;this.kNext=0;this.idleNext=true;
  this.sprites=[...Array(8)].map((_,i)=>({bit:1<<i,x:0,y:0,dma:false,on:false,mc:0,base:0,flip:true,data:0,left:0,pix:0,twice:false,pair:false,pointer:0}));this.dmaMask=0;this.onMask=0;
  this.cell=new Uint32Array(8);this.old=new Uint32Array(8);this.cellFront=new Uint8Array(8);this.oldFront=new Uint8Array(8);this.front=new Uint8Array(8);this.out=new Uint32Array(8);this.under=new Uint8Array(8);
 }
 updateIrq(){this.setIrq(!!(this.irqs&this.mask));}
 raise(bit){this.irqs|=bit;this.updateIrq();}
 checkRaster(){const m=this.line===this.compare;if(m&&!this.matched)this.raise(1);this.matched=m;}
 checkBad(){this.bad=this.den&&this.line>=0x30&&this.line<=0xf7&&(this.line&7)===(this.r[0x11]&7);if(this.bad)this.display=true;}
 read(a){
  a&=63;
  switch(a){
   case 0x11:return this.r[0x11]&0x7f|(this.line&256)>>1;case 0x12:return this.line&255;case 0x13:return this.lpx;case 0x14:return this.lpy;case 0x16:return this.r[a]|0xc0;case 0x18:return this.r[a]|1;
   case 0x19:return this.irqs|0x70|(this.irqs&this.mask?0x80:0);case 0x1a:return this.mask|0xf0;case 0x1e:{const v=this.hits;this.hits=0;return v;}case 0x1f:{const v=this.touch;this.touch=0;return v;}
  }
  return a>=0x2f?0xff:a>=0x20?this.r[a]|0xf0:this.r[a];
 }
 write(a,v){
  a&=63;if(a>=0x2f)return;
  switch(a){
   case 0x11:this.r[a]=v;this.compare=this.compare&255|(v&128)<<1;if(this.line===0x30&&v&16)this.den=true;this.checkBad();this.checkRaster();return;
   case 0x12:this.r[a]=v;this.compare=this.compare&256|v;this.checkRaster();return;
   case 0x17:for(const s of this.sprites)if(!(v&s.bit)&&!s.flip){s.flip=true;}this.r[a]=v;return;
   case 0x19:this.irqs&=~v&15;this.updateIrq();return;case 0x1a:this.mask=v&15;this.updateIrq();return;case 0x1e:case 0x1f:return;
  }
  this.r[a]=v;if(a<16){const s=this.sprites[a>>1];if(a&1)s.y=v;else s.x=s.x&256|v;}else if(a===16)for(const s of this.sprites)s.x=s.x&255|(v&s.bit?256:0);
 }
 penDown(x,y){this.lpx=x>>1&255;this.lpy=y&255;this.raise(8);}
 // --- one cycle: memory first, then eight pixels; afterwards the processor gets its half
 step(){
  if(++this.cycle>CYCLES){this.cycle=1;if(++this.line===LINES){this.line=0;this.frames++;}if(this.line===0)this.vcbase=0;if(this.line===0x30)this.den=!!(this.r[0x11]&16);this.checkBad();if(this.line)this.checkRaster();}
  const c=this.cycle,r=this.r;if(c===2&&this.line===0)this.checkRaster();
  if(c===14){this.vc=this.vcbase;this.vmli=0;if(this.bad)this.rc=0;}
  else if(c===16){if(this.dmaMask)for(const s of this.sprites)if(s.dma&&s.flip){s.base=s.mc;if(s.base===63){s.dma=false;this.dmaMask&=~s.bit;}}}
  else if(c===55){for(const s of this.sprites)if(r[0x17]&s.bit&&s.dma)s.flip=!s.flip;this.spritesStart();}
  else if(c===56)this.spritesStart();
  else if(c===58){
   for(const s of this.sprites){s.mc=s.base;if(s.dma){if(s.y===(this.line&255)){s.on=true;this.onMask|=s.bit;}}else{s.on=false;this.onMask&=~s.bit;}}
   if(this.rc===7){this.vcbase=this.vc;if(!this.bad)this.display=false;}if(this.display)this.rc=this.rc+1&7;
  }
  // bus: BA goes low three cycles ahead
  let low=this.bad&&c>=12&&c<=54;if(!low&&this.dmaMask){const d=this.dmaMask;low=BUS[c]&d?true:false;}
  this.ba=low;this.baFor=low?this.baFor+1:0;
  // sprite data
  if(this.dmaMask||c>=58||c<=10)this.spriteFetch(c);
  // graphics
  this.g=this.gNext;this.c=this.cNext;this.k=this.kNext;this.shown=c>=17&&c<=56;
  if(c>=15&&c<=54&&this.bad){const a=(r[0x18]&0xf0)<<6|this.vc;this.pending=a;}
  if(c>=16&&c<=55){
   let a;const mode=r[0x11];
   if(this.display){const i=this.vmli;this.cNext=this.chars[i];this.kNext=this.inks[i];a=mode&0x20?(r[0x18]&8)<<10|this.vc<<3|this.rc:(r[0x18]&14)<<10|this.cNext<<3|this.rc;this.vc=this.vc+1&1023;this.vmli=i+1;}
   else{a=0x3fff;this.cNext=0;this.kNext=0;}
   if(mode&0x40)a&=0x39ff;this.gNext=this.fetch(a);
  }
  if(c>=15&&c<=54&&this.bad){const i=this.vmli;if(this.baFor>3){this.chars[i]=this.fetch((r[0x18]&0xf0)<<6|this.vc);this.inks[i]=this.colourAt(this.vc);}else{this.chars[i]=0xff;this.inks[i]=this.openBus?this.openBus()&15:0;}}
  this.draw(c);
 }
 spritesStart(){const e=this.r[0x15];for(const s of this.sprites)if(e&s.bit&&s.y===(this.line&255)&&!s.dma){s.dma=true;this.dmaMask|=s.bit;s.base=0;if(this.r[0x17]&s.bit)s.flip=false;}}
 spriteFetch(c){
  const slot=c>=58?c-58:c+5;if(slot>15)return;const s=this.sprites[slot>>1];
  if(!(slot&1)){s.pointer=this.fetch((this.r[0x18]&0xf0)<<6|0x3f8|slot>>1)<<6;s.running=false;if(s.dma){s.data=this.fetch(s.pointer|s.mc)<<16;s.mc=s.mc+1&63;}}
  else if(s.dma){s.data|=this.fetch(s.pointer|s.mc)<<8;s.mc=s.mc+1&63;s.data|=this.fetch(s.pointer|s.mc);s.mc=s.mc+1&63;s.left=24;s.fresh=true;s.running=false;}
 }
 paintCell(){
  const {r,g,c,k}=this,out=this.cell,front=this.cellFront,mode=(r[0x11]&0x60|r[0x16]&16)>>4,P=PALETTE,b0=P[r[0x21]&15];
  let two=false,c0,c1,c2,c3;
  switch(mode){
   case 0:c0=b0;c1=P[k];break;
   case 1:if(k&8){two=true;c0=b0;c1=P[r[0x22]&15];c2=P[r[0x23]&15];c3=P[k&7];}else{c0=b0;c1=P[k];}break;
   case 2:c0=P[c&15];c1=P[c>>4];break;
   case 3:two=true;c0=b0;c1=P[c>>4];c2=P[c&15];c3=P[k];break;
   case 4:c0=P[r[0x21+(c>>6)]&15];c1=P[k];break;
   default:two=mode===7||mode===5&&!!(k&8);c0=c1=c2=c3=P[0];
  }
  if(two)for(let i=0;i<8;i+=2){const v=g>>6-i&3;out[i]=out[i+1]=v===0?c0:v===1?c1:v===2?c2:c3;front[i]=front[i+1]=v>>1;}
  else for(let i=0;i<8;i++){const v=g>>7-i&1;out[i]=v?c1:c0;front[i]=v;}
 }
 draw(c){
  const y=this.line-TOP,r=this.r,x0=c>=14?(c-14)*8:(c-14)*8+504,column=c-13; // column 0 starts at x = -8
  // border, compared at x 24/31 and 335/344
  const wide=r[0x16]&8,rows=r[0x11]&8,top=rows?51:55,bottom=rows?251:247;let border=this.main,change=8,after=border;
  if(c===17){this.verticalCheck(top,bottom);change=wide?0:7;if(!this.vertical)after=false;}
  else if(c===(wide?57:55)){change=wide?0:7;after=true;}
  else if(c===63){if(this.line===bottom)this.vertical=true;else if(this.line===top&&r[0x11]&16)this.vertical=false;}
  const seen=y>=0&&y<HEIGHT&&column>=0&&column<48,sprites=this.onMask;
  if(!seen&&!sprites){this.main=after;return;}
  const out=this.out,front=this.front,scroll=r[0x16]&7;
  if(this.shown){
   [this.cell,this.old]=[this.old,this.cell];[this.cellFront,this.oldFront]=[this.oldFront,this.cellFront];this.paintCell();
   const a=this.cell,b=this.old,f=this.cellFront,q=this.oldFront;for(let i=0;i<8;i++)if(i>=scroll){out[i]=a[i-scroll];front[i]=f[i-scroll];}else{out[i]=b[8-scroll+i];front[i]=q[8-scroll+i];}
   if(c===17)for(let i=0;i<scroll;i++){out[i]=this.background();front[i]=0;}
  }else{const b=this.background();out.fill(b);front.fill(0);if(c===57&&scroll)for(let i=0;i<scroll;i++){out[i]=this.cell[8-scroll+i];front[i]=this.cellFront[8-scroll+i];}}
  if(this.vertical)front.fill(0);
  if(sprites)this.drawSprites(x0);
  if(border||change<8){const e=PALETTE[r[0x20]&15];for(let i=0;i<8;i++)if(i<change?border:after)out[i]=e;}
  this.main=after;if(seen)this.pixels.set(out,y*WIDTH+column*8);
 }
 background(){const r=this.r,mode=(r[0x11]&0x60|r[0x16]&16)>>4;return mode>4?PALETTE[0]:mode===2?PALETTE[0]:PALETTE[r[0x21]&15];}
 verticalCheck(top,bottom){if(this.line===bottom)this.vertical=true;else if(this.line===top&&this.r[0x11]&16)this.vertical=false;}
 drawSprites(x0){
  const r=this.r,under=this.under,front=this.front,out=this.out;let hit=0,touch=0;under.fill(0);
  for(let n=7;n>=0;n--){
   const s=this.sprites[n];if(!s.on)continue;
   if(s.fresh&&!s.running){const d=s.x-x0;if(d<0||d>7)continue;s.fresh=false;s.running=true;s.start=d;s.twice=false;s.pair=false;s.pix=0;}
   if(!s.running)continue;const wide=!!(r[0x1d]&s.bit),multi=!!(r[0x1c]&s.bit),behind=!!(r[0x1b]&s.bit),own=PALETTE[r[0x27+n]&15];
   for(let i=s.start;i<8;i++){
    if(!s.twice){ // next bit of the shift register
     if(!s.left){s.running=false;break;}
     if(multi){if(!s.pair)s.pix=s.data>>22&3;s.pair=!s.pair;}else{s.pix=s.data>>22&2;s.pair=false;}
     s.data=s.data<<1&0xffffff;s.left--;
    }
    s.twice=wide&&!s.twice;const v=s.pix;if(!v)continue;
    if(under[i])hit|=under[i]|s.bit;under[i]|=s.bit;if(front[i])touch|=s.bit;
    this.mixed=v;if(!(behind&&front[i]))this.layer(i,v===2?own:PALETTE[r[v===1?0x25:0x26]&15]);else this.layer(i,0);
   }
   s.start=0;
  }
  for(let i=0;i<8;i++)if(under[i]){if(this.top[i])out[i]=this.top[i];this.top[i]=0;}
  if(hit){const first=!this.hits;this.hits|=hit;if(first)this.raise(4);}if(touch){const first=!this.touch;this.touch|=touch;if(first)this.raise(2);}
 }
 // the sprite with the lowest number decides, also when it hides behind the picture
 layer(i,colour){this.top[i]=colour;}
}
VIC.prototype.top=null;
const make=VIC.prototype.reset;VIC.prototype.reset=function(){make.call(this);this.top=new Uint32Array(8);};
// cycles where BA is low for the DMA of each sprite: from three before its pointer to its last byte
const BUS=new Uint8Array(64);for(let n=0;n<8;n++)for(let i=0;i<5;i++)BUS[(55+2*n+i-1)%63+1]|=1<<n;
const api={VIC,PALETTE,WIDTH,HEIGHT,LINES,CYCLES,TOP};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDVIC=api;
})(typeof window!=='undefined'?window:globalThis);
