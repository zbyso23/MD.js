/* SuperXT DREAM: SuperDMA (SPEC 14), eight channels, burst transfers. Registers: docs/DMA.md. GPL-3.0-only. */
(function(root){'use strict';
const CHANNELS=8,BURST=32,ORDER=[6,7,4,5,2,3,0,1],FAIR=8;
const SPACE={HOST:0,EMS:1,FAST:2,VRAM:3,ROM:7,GAME:8,FDD:9,HDD:10,OAM:12},OP={COPY:0,MOVE:1,FILL:2,ZERO:3,COPY2D:4,SWAP16:5,SWAP32:6};
/* bus clocks of one burst: the first word 3, every other 1 */
const cost=bytes=>2+((bytes+1)>>1);
class DMA{
 constructor(card){this.card=card;this.reg=new Uint8Array(CHANNELS*32);this.job=new Array(CHANNELS).fill(null);this.credit=0;this.last=-1;this.row=0;}
 in8(a){return this.reg[a&255];}
 out8(a,v){a&=255;const at=a&31;if(at===2||at===3||at===28||at===29)return;this.reg[a]=v;if(at===1&&v&128)this.start(a>>5);}
 w(c,i){return this.reg[c*32+i]|this.reg[c*32+i+1]<<8;}
 long(c,i){return this.w(c,i)+this.w(c,i+2)*65536;}
 set(c,i,v){this.reg[c*32+i]=v;this.reg[c*32+i+1]=v>>8;}
 /* the bytes of a space, or null */
 space(id){
  const c=this.card,h=c.host;
  switch(id){case SPACE.HOST:return h?h.mem:null;case SPACE.FAST:return c.ram;case SPACE.VRAM:return c.fb[c.back];case SPACE.ROM:return c.rom;case SPACE.EMS:return h?h.ems:null;case SPACE.GAME:return h?h.game:null;case SPACE.FDD:return h?h.floppy:null;case SPACE.HDD:return h?h.hard:null;case SPACE.OAM:return c.video.oam;}
  return null;
 }
 start(n){
  this.reg[n*32+1]&=127;
  const op=this.reg[n*32],from=this.reg[n*32+4],to=this.reg[n*32+5],fills=op===OP.FILL||op===OP.ZERO,src=fills?null:this.space(from),dst=this.space(to);
  const length=this.long(n,14),rows=op===OP.COPY2D?this.w(n,18):1,sa=this.long(n,6),da=this.long(n,10),ss=op===OP.COPY2D?this.w(n,20):0,ds=op===OP.COPY2D?this.w(n,22):0;
  const fits=(m,a,stride)=>m&&a+stride*(rows-1)+length<=m.length,unit=op===OP.SWAP32?4:op===OP.SWAP16?2:1;
  this.job[n]=null;
  /* nothing writes the ROM or the host firmware */
  if(op>6||!fits(dst,da,ds)||(!fills&&!fits(src,sa,ss))||to===SPACE.ROM||(to===SPACE.HOST&&da+ds*(rows-1)+length>0xf0000)||length%unit)return this.set(n,2,2);
  if(!length||!rows)return this.finish(n);
  this.job[n]={op,src,dst,sa,da,ss,ds,length,rows,row:0,done:0,value:op===OP.ZERO?0:this.reg[n*32+24],back:op===OP.MOVE&&src===dst&&da>sa};
  this.set(n,2,1);
 }
 finish(n){this.job[n]=null;this.set(n,2,0);this.set(n,28,this.w(n,26));}
 /* the channel of the next burst: by priority, but after FAIR bursts in a row another waiting one gets a turn */
 pick(){
  let first=-1;
  for(const n of ORDER){if(!this.job[n])continue;if(first<0)first=n;if(n!==this.last||this.row<FAIR)return n;}
  return first;
 }
 burst(n){
  const j=this.job[n],size=Math.min(BURST,j.length-j.done),at=j.back?j.length-j.done-size:j.done,d=j.da+j.row*j.ds+at;
  if(!j.src)j.dst.fill(j.value,d,d+size);
  else{const s=j.sa+j.row*j.ss+at,part=j.src.slice(s,s+size),k=j.op===OP.SWAP16?1:j.op===OP.SWAP32?3:0;
   if(k)for(let i=0;i<size;i++)j.dst[d+i]=part[i^k];else j.dst.set(part,d);}
  j.done+=size;if(j.done>=j.length){j.done=0;if(++j.row>=j.rows)this.finish(n);}
  return cost(size);
 }
 busy(){return this.job.some(Boolean);}
 /* clocks of the bus; an idle controller saves nothing */
 run(clocks){
  this.credit+=clocks;
  while(this.credit>0){const n=this.pick();if(n<0){this.credit=0;return;}if(n===this.last&&this.row<FAIR)this.row++;else{this.last=n;this.row=1;}this.credit-=this.burst(n);}
 }
}
const api={DMA,SPACE,OP,cost};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SX86DMA=api;
})(typeof globalThis!=='undefined'?globalThis:this);
