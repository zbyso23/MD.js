/* SuperXT DREAM: scanout unit of the card (SPEC 10-12): eight layers, 256 sprites, Copper. Registers: docs/VIDEO.md.
 * All coordinates are in the 640×360 space, in every clock mode; COMPAT samples every second pixel. GPL-3.0-only. */
(function(root){'use strict';
const BASE=0x300,END=0x500,LAYER=0x400,W=640,H=360,SPRITES=256,BUDGET=64;
class Video{
 constructor(card){
  this.card=card;this.reg=new Uint16Array((END-BASE)/2);this.oam=new Uint8Array(SPRITES*32);this.work=new Uint32Array(256);
  this.line=new Uint8Array(W);this.group=new Uint8Array(W);this.owner=new Int16Array(W);
 }
 get(r){return this.reg[(r-BASE)>>1];}
 set(r,v){this.reg[(r-BASE)>>1]=v;}
 active(){if(this.get(0x300)&1||this.get(0x302)&1)return true;for(let n=0;n<8;n++)if(this.get(LAYER+n*32))return true;return false;}
 /* called 60 times a second: the age of the animated sprites */
 tick(){const o=this.oam;for(let i=0;i<SPRITES*32;i+=32)if(o[i+1]&1){const a=(o[i+30]<<8|o[i+31])+1;if(a<65536){o[i+30]=a>>8;o[i+31]=a;}}}
 /* one texel of a picture width w: RAW8, DTC2, DTC4 */
 texel(fmt,base,w,u,v){
  const m=this.card.ram;if(fmt===0)return m[(base+v*w+u)&0xfffff];
  const bytes=fmt===1?4:6,b=base+((v>>2)*((w+3)>>2)+(u>>2))*bytes,i=(v&3)*4+(u&3),bits=fmt===1?1:2,A=m[b&0xfffff],B=m[(b+1)&0xfffff],sel=m[(b+2+(i*bits>>3))&0xfffff]>>(i*bits&7)&(fmt===1?1:3);
  return sel===0?A:fmt===1||sel===3?B:sel===1?this.card.mixColour(A,B):this.card.mixColour(B,A);
 }
 layer(n,y,w,step,fb){
  const r=this.reg,k=(LAYER-BASE>>1)+n*16,type=r[k];if(!type)return;
  const line=this.line,m=this.card.ram,add=r[k+3]&255,flags=r[k+12];
  if(type===3){for(let x=0,i=y*W;x<w;x++,i++){const c=fb[i];if(c)line[x]=c;}return;}
  const oy=r[k+5]<<16>>16;let sx=r[k+4],sy=oy+y*step;const table=r[k+10]*65536+r[k+11];
  if(table){const a=(table+y*step*2)&0xffffe;sx+=m[a]<<8|m[a+1];}
  const wide=r[k+2]&31,high=r[k+2]>>8&31,data=r[k+6]*65536+r[k+7],gfx=r[k+8]*65536+r[k+9];
  if(type===2){ /* bitmap of 2^wide × 2^high */
   const mx=(1<<wide)-1,my=(1<<high)-1;if(flags&1&&(sy<0||sy>my))return;const row=data+(sy&my)*(mx+1);
   for(let x=0,X=sx<<16>>16;x<w;x++,X+=step){if(flags&2&&(X<0||X>mx))continue;const c=m[(row+(X&mx))&0xfffff];if(c)line[x]=(c+add)&255;}
   return;
  }
  /* tile map of 2^wide × 2^high entries: tile 0..1023, 4000h flip x, 8000h flip y */
  const t=r[k+1]&7,size=1<<t,tm=size-1,mx=(size<<wide)-1,my=(size<<high)-1;
  if(flags&1&&(sy<0||sy>my))return;sy&=my;const row=data+((sy>>t)<<wide)*2,ty=sy&tm;
  let at=-1,entry=0,base=0;
  for(let x=0,X=(sx<<16>>16);x<w;x++,X+=step){
   if(flags&2&&(X<0||X>mx))continue;const px=X&mx,col=px>>t;
   if(col!==at){at=col;const a=(row+col*2)&0xffffe;entry=m[a]<<8|m[a+1];base=gfx+(entry&1023)*size*size+(entry&0x8000?tm-ty:ty)*size;}
   const u=px&tm,c=m[(base+(entry&0x4000?tm-u:u))&0xfffff];if(c)line[x]=(c+add)&255;
  }
 }
 /* the visible sprites with what is needed to walk them line by line */
 sprites(){
  const o=this.oam,list=[];
  for(let n=0;n<SPRITES;n++){const i=n*32,s=j=>o[i+j]<<8|o[i+j+1],flags=s(0);o[i+28]=0;o[i+29]=0;if(!(flags&1))continue;
   const w=Math.min(256,s(6)),h=Math.min(256,s(8));if(!w||!h)continue;
   const frames=s(18)||1,period=s(20);let frame=0;
   if(period&&frames>1){let f=s(30)/period|0;
    if(flags&16){if(f>=frames){if(flags&32)continue;f=frames-1;}}
    else if(flags&8){const p=frames*2-2;f%=p;if(f>=frames)f=p-f;}else f%=frames;frame=f;}
   const fmt=flags>>8&3,stride=fmt===0?w*h:((w+3)>>2)*((h+3)>>2)*(fmt===1?4:6),scale=(s(22)||256)/256,angle=s(24)*Math.PI/32768,cos=Math.cos(angle),sin=Math.sin(angle);
   const hw=w*scale/2,hh=h*scale/2,cx=(s(2)<<16>>16)+hw,cy=(s(4)<<16>>16)+hh,ex=Math.abs(cos)*hw+Math.abs(sin)*hh,ey=Math.abs(sin)*hw+Math.abs(cos)*hh;
   list.push({n,flags,fmt,w,h,cx,cy,x0:cx-ex,x1:cx+ex,y0:cy-ey,y1:cy+ey,du:cos/scale,dv:-sin/scale,eu:sin/scale,ev:cos/scale,data:(s(12)*65536+s(14))+frame*stride,add:s(16)&255,priority:s(10)&15,group:o[i+27],mask:o[i+26]});
  }
  return list.sort((a,b)=>a.priority-b.priority||a.n-b.n);
 }
 sprite(p,y,w,step){
  const Y=(y+.5)*step;if(Y<p.y0||Y>=p.y1)return;
  const from=Math.max(0,Math.ceil(p.x0/step-.5)),to=Math.min(w,Math.ceil(p.x1/step-.5)),o=this.oam,line=this.line;
  const dx=(from+.5)*step-p.cx,dy=Y-p.cy;let u=dx*p.du+dy*p.eu+p.w/2,v=dx*p.dv+dy*p.ev+p.h/2;
  for(let x=from;x<to;x++,u+=p.du*step,v+=p.dv*step){
   if(u<0||v<0||u>=p.w||v>=p.h)continue;let a=u|0,b=v|0;if(p.flags&2)a=p.w-1-a;if(p.flags&4)b=p.h-1-b;
   const c=this.texel(p.fmt,p.data,p.w,a,b);if(!c)continue;line[x]=(c+p.add)&255;
   if(p.group||p.mask){const other=this.group[x];if(other&p.mask)o[p.n*32+29]|=other&p.mask;const q=this.owner[x];if(q>=0&&o[q*32+26]&p.group)o[q*32+29]|=o[q*32+26]&p.group;if(p.group){this.group[x]=p.group;this.owner[x]=p.n;}}
  }
 }
 colour(index,rgb565){
  let r=(rgb565>>11)*255/31|0,g=(rgb565>>5&63)*255/63|0,b=(rgb565&31)*255/31|0;const card=this.card;
  if(card.mono){const t=card.tintColour(),l=(r*3+g*6+b)/2550;r=t[0]*l;g=t[1]*l;b=t[2]*l;}
  this.work[index]=(0xff000000|b<<16|g<<8|r)>>>0;
 }
 compose(m,fb,lut,over,out){
  const step=W/m.w,half=step===2,line=this.line,m8=this.card.ram,work=this.work;work.set(lut);
  const list=this.get(0x300)&1?this.sprites():[];
  let pc=this.get(0x304)*65536+this.get(0x306),wait=0,running=!!(this.get(0x302)&1),loop=0,loopAt=0;
  for(let y=0;y<m.h;y++){
   const beam=y*step;
   for(let budget=BUDGET;running&&wait<=beam&&budget--;){
    const op=m8[pc&0xfffff]<<8|m8[(pc+1)&0xfffff],v=m8[(pc+2)&0xfffff]<<8|m8[(pc+3)&0xfffff],arg=op&0xfff;pc+=4;
    switch(op>>12){
     case 1:wait=arg;break;
     case 2:if(arg>=BASE&&arg<END)this.set(arg,v);break;
     case 3:this.colour(arg&255,v);break;
     case 4:if(loopAt!==pc){loopAt=pc;loop=arg;}if(loop){loop--;pc-=(v+1)*4;}else loopAt=0;break;
     case 5:if(beam>=arg)pc+=v*4;break;
     case 6:this.card.raster=true;break;
     default:running=false;
    }
   }
   line.fill(this.get(0x308)&255,0,m.w);this.group.fill(0,0,m.w);this.owner.fill(-1,0,m.w);
   let s=0;
   for(let n=0;n<8;n++){this.layer(n,y,m.w,step,fb);while(s<list.length&&list[s].priority<=n*2+1)this.sprite(list[s++],y,m.w,step);}
   let o=beam*W;for(let x=0;x<m.w;x++){const c=work[line[x]];out[o++]=c;if(half)out[o++]=c;}
   for(let k=0;k<step;k++){const row=(beam+k)*W;if(k)out.copyWithin(row,row-W,row);if(over)for(let x=0;x<W;x++)if(over[row+x])out[row+x]=work[over[row+x]];}
  }
 }
}
const api={Video,BASE,END,LAYER};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SX86Video=api;
})(typeof globalThis!=='undefined'?globalThis:this);
