/* MD.js Ultra: ANTIC and GTIA of the Atari XL/XE (PAL). ANTIC takes its cycles one by one, GTIA draws by colour clocks. Original code after the public hardware descriptions, GPL-3.0-only. */
(function(root){'use strict';
const LINES=312,CYCLES=114,WIDTH=336,HEIGHT=240,TOP=8,LEFT=44;
const COLOURS=new Uint32Array(256);
for(let i=0;i<256;i++){const hue=i>>4,y=0.02+(i&15)/15*0.94,t=(165-(hue-1)*25.7)*Math.PI/180,s=hue?0.15+0.03*Math.sin((i&15)/15*Math.PI):0,u=s*Math.cos(t),v=s*Math.sin(t)*1.15,f=x=>Math.max(0,Math.min(255,Math.round(x*255)));COLOURS[i]=(0xff000000|f(i?y+2.03*u:0)<<16|f(i?y-0.395*u-0.581*v:0)<<8|f(i?y+1.14*v:0))>>>0;}
/* rows of a mode line, bytes in the normal width, colour clocks of one pixel (0.5 = hires), bits of a pixel, text */
const MODES=[null,null,{rows:8,bytes:40,text:1},{rows:10,bytes:40,text:1},{rows:8,bytes:40,text:2},{rows:16,bytes:40,text:2,tall:1},{rows:8,bytes:20,text:3},{rows:16,bytes:20,text:3,tall:1},{rows:8,bytes:10,size:4,bits:2},{rows:4,bytes:10,size:2,bits:1},{rows:4,bytes:20,size:2,bits:2},{rows:2,bytes:20,size:1,bits:1},{rows:1,bytes:20,size:1,bits:1},{rows:2,bytes:40,size:1,bits:2},{rows:1,bytes:40,size:1,bits:2},{rows:1,bytes:40,size:0.5,bits:1}];
/* which colour registers are lit: index = priority bits | multicolour<<4, players 0-15, playfield 0 none, 1-4 */
const LIT=new Uint16Array(32*16*5);
for(let p=0;p<32;p++)for(let m=0;m<16;m++)for(let f=0;f<5;f++){
 const b=n=>!!(p>>n&1),multi=b(4),P=[0,1,2,3].map(n=>!!(m>>n&1)),F=[1,2,3,4].map(n=>f===n),p01=P[0]||P[1],p23=P[2]||P[3],f01=F[0]||F[1],f23=F[2]||F[3],r0=b(0),r1=b(1),r2=b(2),r3=b(3);
 const s0=P[0]&&!(f01&&(r2||r3))&&!(r2&&f23),s1=P[1]&&!(f01&&(r2||r3))&&!(r2&&f23)&&(!P[0]||multi),s2=P[2]&&!p01&&!(f23&&(r1||r2))&&!(f01&&!r0),s3=P[3]&&!p01&&!(f23&&(r1||r2))&&!(f01&&!r0)&&(!P[2]||multi);
 const g3=F[3]&&!(p23&&(r0||r3))&&!(p01&&!r2),g0=F[0]&&!(p23&&r0)&&!(p01&&(r0||r1))&&!g3,g1=F[1]&&!(p23&&r0)&&!(p01&&(r0||r1))&&!g3,g2=F[2]&&!(p23&&(r0||r3))&&!(p01&&!r2)&&!g3,back=!p01&&!p23&&!f01&&!f23;
 LIT[(p*16+m)*5+f]=[s0,s1,s2,s3,g0,g1,g2,g3,back].reduce((v,q,i)=>v|(q?1<<i:0),0);
}
class Video{
 /* read(a): memory as ANTIC sees it, nmi() */
 constructor({read,nmi}){this.fetch=read;this.nmi=nmi;this.pixels=new Uint32Array(WIDTH*HEIGHT).fill(0xff000000);this.steal=new Uint8Array(CYCLES);this.names=new Uint8Array(48);this.field=new Uint8Array(CYCLES*2);this.fine=new Uint8Array(CYCLES*2);this.reset();}
 reset(){
  this.line=0;this.frames=0;this.dmactl=0;this.chactl=0;this.dlist=0;this.hscrol=this.vscrol=0;this.pmbase=0;this.chbase=0;this.nmien=0;this.nmist=0x1f;this.scan=0;this.mode=0;this.row=0;this.last=0;this.instruction=0;this.wait=true;this.fresh=true;this.wasScroll=false;
  this.hpos=new Uint8Array(8);this.sizeP=new Uint8Array(4);this.sizeM=0;this.graf=new Uint8Array(5);this.colour=new Uint8Array(9);this.rgb=new Uint32Array(9).fill(COLOURS[0]);this.prior=0;this.vdelay=0;this.gractl=0;this.hits=new Uint8Array(16);this.hires=false;this.drawn=0;this.shift=new Uint8Array(8);this.left=new Uint8Array(8);this.step=new Uint8Array(8);this.trig=[1,1,1,1];this.consol=0;this.keysDown=7;this.any=false;
  this.steal.fill(0);this.field.fill(0);
 }
 // --- start of a line: display list, player graphics, playfield, plan of the bus
 begin(){
  const s=this.steal,d=this.dmactl,l=this.line,on=l>=8&&l<248;s.fill(0);this.drawn=0;this.hires=false;
  if(on&&d&12){
   const single=!!(d&16),y=single?l:l>>1,base=single?(this.pmbase&0xf8)<<8:(this.pmbase&0xfc)<<8,part=single?256:128,at=base+part*3;s[0]=1;const skip=n=>!single&&this.vdelay>>n&1&&!(l&1);
   {const v=this.fetch(at+y);if(this.gractl&1){let keep=0;for(let n=0;n<4;n++)if(skip(n))keep|=3<<n*2;this.graf[4]=this.graf[4]&keep|v&~keep;}}
   if(d&8)for(let n=0;n<4;n++){s[2+n]=1;const v=this.fetch(at+part*(n+1)+y);if(this.gractl&2&&!skip(n+4))this.graf[n]=v;}
  }
  this.field.fill(0);
  if(on){
   if(this.fresh&&!this.wait&&d&32)this.instructionFetch(s);const m=MODES[this.mode];
   if(m&&d&3)this.playfield(m,s,d);
  }
  // memory refresh: nine requests four cycles apart; a request waits for a free cycle, the next one replaces it
  let due=false;for(let c=25;c<107;c++){if(c<58&&!(c-25&3))due=true;if(due&&(!s[c]||c===106)){s[c]=1;due=false;}}
  if(this.lineLoad){let n=0;for(let c=0;c<CYCLES;c++)n+=s[c];this.lineLoad[l]=n;}
 }
 instructionFetch(s){
  const next=()=>{const v=this.fetch(this.dlist);this.dlist=this.dlist&0xfc00|this.dlist+1&0x3ff;return v;};s[1]=1;const i=this.instruction=next(),mode=i&15;this.mode=mode;let first=0;
  if(mode===0){this.last=i>>4&7;this.row=0;this.wasScroll=false;return;}
  if(mode===1){const lo=next(),hi=next();s[6]=s[7]=1;this.dlist=hi<<8|lo;this.last=0;this.row=0;this.wasScroll=false;if(i&64){this.wait=true;}return;}
  if(i&64){const lo=next(),hi=next();s[6]=s[7]=1;this.scan=hi<<8|lo;}
  this.last=MODES[mode].rows-1;const v=!!(i&32);if(v&&!this.wasScroll)first=this.vscrol&15;else if(!v&&this.wasScroll)this.last=this.vscrol&15;this.wasScroll=v;this.row=first;
 }
 playfield(m,s,d){
  const scroll=!!(this.instruction&16),width=d&3,wide=scroll&&width<3?width+1:width,count=m.bytes*(3+wide)/5,shift=scroll?this.hscrol&15:0,start=[0,64,48,32][wide]+shift,gap=80/m.bytes,first=this.fresh,names=this.names,inc=()=>{const v=this.fetch(this.scan);this.scan=this.scan&0xf000|this.scan+1&0xfff;return v;};
  const c0=[0,26,18,10][wide]+(shift>>1),from=[0,64,48,44][width],to=[0,192,208,220][width],F=this.field,B=this.fine,put=(x,v)=>{if(x>=from&&x<to)F[x]=v;};
  if(m.text){
   if(first)for(let i=0;i<count;i++){names[i]=inc();const c=c0+i*gap;if(c<106)s[c]=1;}
   for(let i=0;i<count;i++){const c=c0+3+i*gap;if(c<106)s[c]=1;}
   const r0=m.tall?this.row>>1:this.row,flip=this.chactl&4?7:0;let r=r0;
   if(m.text===1){this.hires=true;const base=(this.chbase&0xfc)<<8;for(let i=0;i<count;i++){const n=names[i],low=(n&0x60)===0x60;let v;r=r0;if(m.rows===10){if(low){if(r<2)r=-1;else if(r>7)r-=8;}else if(r>7)r=-1;}v=r<0?0:this.fetch(base|(n&127)<<3|(r&7)^flip);if(n&128){if(this.chactl&1)v=0;if(this.chactl&2)v^=255;}for(let k=0;k<4;k++){const x=start+i*4+k;if(x>=from&&x<to){F[x]=3;B[x]=v>>6-k*2&3;}}}}
   else if(m.text===2){const base=(this.chbase&0xfc)<<8;for(let i=0;i<count;i++){const n=names[i],v=this.fetch(base|(n&127)<<3|r^flip);for(let k=0;k<4;k++){const q=v>>6-k*2&3;put(start+i*4+k,q===3&&n&128?4:q);}}}
   else{const base=(this.chbase&0xfe)<<8;for(let i=0;i<count;i++){const n=names[i],v=this.fetch(base|(n&63)<<3|r^flip),c=(n>>6)+1;for(let k=0;k<8;k++)put(start+i*8+k,v>>7-k&1?c:0);}}
  }else{
   if(first)for(let i=0;i<count;i++){names[i]=inc();const c=c0+2+i*gap;if(c<106)s[c]=1;}
   if(m.size===0.5){this.hires=true;for(let i=0;i<count;i++){const v=names[i];for(let k=0;k<4;k++){const x=start+i*4+k;if(x>=from&&x<to){F[x]=3;B[x]=v>>6-k*2&3;}}}}
   else{let x=start;const per=8/m.bits,mask=(1<<m.bits)-1;for(let i=0;i<count;i++){const v=names[i];for(let k=1;k<=per;k++){const q=v>>8-k*m.bits&mask;for(let z=0;z<m.size;z++)put(x++,q);}}}
  }
  if(this.hires)for(let x=0;x<F.length;x++)if(F[x]!==3)B[x]=0;
 }
 // cycle 8: is this the last row, and does it ask for an interrupt?
 interrupts(){
  const l=this.line;if(l===248){this.nmist=0x5f;if(this.nmien&0x40)this.nmi();}
  else if(l>=8&&l<248&&this.row===this.last&&this.instruction&128&&!(this.mode===1&&this.instruction&64&&this.jvbDone)){this.nmist=0x9f;if(this.nmien&0x80)this.nmi();}
 }
 end(){
  this.draw(CYCLES*2);const l=this.line;if(l>=8&&l<248){if(this.mode===1&&this.instruction&64)this.jvbDone=true;if(this.row===this.last){this.fresh=true;}else{this.row=this.row+1&15;this.fresh=false;}if(this.wait)this.mode=this.mode===1?1:0;}
  if(++this.line===LINES){this.line=0;this.frames++;}if(this.line===8){this.wait=false;this.fresh=true;this.jvbDone=false;this.wasScroll=false;}else if(this.line===248){this.mode=0;this.instruction=0;}
 }
 // --- GTIA
 write(a,v,x){ // x: colour clock from which the change is seen
  a&=31;this.draw(x);
  if(a<8){this.hpos[a]=v;return;}if(a<12){this.sizeP[a-8]=v&3;return;}if(a===12){this.sizeM=v;return;}if(a<18){this.graf[a-13]=v;return;}
  if(a<27){this.colour[a-18]=v&254;this.rgb[a-18]=COLOURS[v&254];return;}
  switch(a){case 27:this.prior=v;break;case 28:this.vdelay=v;break;case 29:this.gractl=v;if(!(v&4))this.latched=null;break;case 30:this.hits.fill(0);break;case 31:this.consol=v;break;}
 }
 read(a,x){a&=31;if(a<16){this.draw(x);return this.hits[a];}if(a<20)return this.trig[a-16];if(a===20)return 1;if(a===31)return this.keysDown&~this.consol&7;return 15;}
 draw(to){
  let x=this.drawn;if(to>228)to=228;if(to<=x)return;this.drawn=to;const F=this.field,B=this.fine,y=this.line-TOP,seen=y>=0&&y<HEIGHT,out=this.pixels,o=(y*WIDTH)-LEFT*2,rgb=this.rgb,pr=this.prior,g=this.graf,H=this.hits;
  if(x<34)x=Math.min(to,34);
  const gtia=pr>>6,five=!!(pr&16),table=((pr&15)|(pr&32)>>1)*16,busy=g[0]|g[1]|g[2]|g[3]|g[4]|this.left[0]|this.left[1]|this.left[2]|this.left[3]|this.left[4]|this.left[5]|this.left[6]|this.left[7];
  if(this.line<8||this.line>=248)return;
  for(;x<to;x++){
   let f=F[x],pm=0,mi=0;
   if(busy){
    for(let n=0;n<4;n++){
     if(this.hpos[n]===x&&g[n]){this.shift[n]=g[n];this.left[n]=8;this.step[n]=0;}
     if(this.left[n]){if(this.shift[n]&128)pm|=1<<n;const z=this.sizeP[n];if(++this.step[n]>=(z===1?2:z===3?4:1)){this.step[n]=0;this.shift[n]<<=1;this.left[n]--;}}
     const q=n+4;if(this.hpos[q]===x&&g[4]>>n*2&3){this.shift[q]=g[4]>>n*2&3;this.left[q]=2;this.step[q]=0;}
     if(this.left[q]){if(this.shift[q]&2)mi|=1<<n;const z=this.sizeM>>n*2&3;if(++this.step[q]>=(z===1?2:z===3?4:1)){this.step[q]=0;this.shift[q]<<=1;this.left[q]--;}}
    }
    if(pm|mi){const hit=f?this.hires?B[x]?4:0:1<<f-1:0;for(let n=0;n<4;n++){if(mi>>n&1){H[n]|=hit;H[8+n]|=pm;}if(pm>>n&1){H[4+n]|=hit;H[12+n]|=pm&~(1<<n);}}}
   }
   if(!seen||x<LEFT||x>=LEFT+WIDTH/2)continue;
   let who=pm;if(five){if(mi)f=4;}else who|=mi;let c0,c1;
   if(gtia){
    const e=x&~1,nib=B[e]<<2|B[e+1];let c;if(gtia===1)c=COLOURS[this.colour[8]&0xf0|nib];else if(gtia===3)c=COLOURS[nib?nib<<4|this.colour[8]&14:0+(this.colour[8]&0)];else c=rgb[nib<8?nib:nib<12?8:nib-8];
    if(who){const lit=LIT[(table+who)*5];if(lit&15)c=this.mix(lit&15);}c0=c1=c;
   }else{
    const lit=LIT[(table+who)*5+f];c0=lit===256?rgb[8]:lit===64?rgb[6]:lit===16?rgb[4]:lit===32?rgb[5]:this.mix(lit);c1=c0;
    if(this.hires&&f===3&&B[x]){const lum=(lit&15||lit&64)?COLOURS[(this.last8(lit)&0xf0)|this.colour[5]&15]:c0;if(B[x]&2)c0=lum;if(B[x]&1)c1=lum;}
   }
   out[o+x*2]=c0;out[o+x*2+1]=c1;
  }
 }
 last8(lit){let v=0;for(let i=0;i<9;i++)if(lit>>i&1)v|=this.colour[i];return v;}
 mix(lit){return COLOURS[this.last8(lit)];}
}
const api={Video,COLOURS,LINES,CYCLES,WIDTH,HEIGHT,TOP,LEFT,MODES};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDANTIC=api;
})(typeof window!=='undefined'?window:globalThis);
