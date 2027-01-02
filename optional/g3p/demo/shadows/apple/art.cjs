'use strict';
/* The cameras on the Apple: 320 dots of the ray tracer become 140, in the sixteen colours of double hi-res (3 is kept out, it is the see-through one). The places of the masks stay in dots of 320. GPL-3.0-only. */
const {COLOURS}=require('../../../../apple2/Apple2-Machine.js');
const rgb=i=>[COLOURS[i]&255,COLOURS[i]>>8&255,COLOURS[i]>>16&255],W=140,KEY=3,SEE=15;
/* colour of the Amiga -> colour of the Apple: nine of the room from dim to light, then skin, brown, blue, dark blue, green and white of the people */
const OF_AMIGA=[0,0,8,8,5,5,9,10,13,15,11,8,6,2,12,15];
/* a camera is drawn by its light in one family of colours of its room, dim to light: quiet and readable, and the people stand out */
const WARM=[0,8,5,9,13],COLD=[0,2,5,10,15],NIGHT=[0,2,6,7,15],OF_ROOM=[WARM,COLD,WARM,WARM,NIGHT],ROOM=require('../scene.cjs').ROOMS.flatMap((r,i)=>r.cameras.map(()=>i));
const light=(r,i)=>.3*r[i]+.59*r[i+1]+.11*r[i+2];
const room=VIEW=>(r,n)=>{
 const pic=new Uint8Array(W*VIEW),from=X=>X*320/W|0,t=OF_ROOM[ROOM[n]],all=[];for(let i=0;i<r.px.length;i+=3*7)all.push(light(r.px,i));all.sort((a,b)=>a-b);const lo=all[all.length*.02|0],hi=all[all.length*.985|0];
 for(let y=0;y<VIEW;y++)for(let x=0;x<W;x++){let v=0;const a=from(x),b=Math.max(a+1,from(x+1));for(let u=a;u<b;u++)v+=light(r.px,(y*320+u)*3);
  const f=Math.pow(Math.max(0,Math.min(1,(v/(b-a)-lo)/(hi-lo))),t===NIGHT?2:1.35)*(t.length-1),k=Math.min(t.length-2,f|0),q=f-k;pic[y*W+x]=t[q<.25?k:q>.75?k+1:k+((x+y)&1)];}
 const masks=r.masks.map(m=>{const x0=m.x*7>>4,x1=Math.min(W,(m.x+m.w)*7+15>>4),w=(x1-x0+1)&~1;return {id:m.id,x:Math.ceil(x0*16/7),y:m.y,w,h:m.h,p:Uint8Array.from({length:w*m.h},(_,i)=>{const X=x0+i%w,y=i/w|0;if(X>=W)return KEY;for(let u=from(X);u<Math.max(from(X)+1,from(X+1));u++){const c=u-m.x;if(c>=0&&c<m.w&&m.p[y*m.w+c]!==SEE)return pic[(m.y+y)*W+X];}return KEY;})};});
 return {pal:r.pal,pic,masks};
};
module.exports={room,OF_AMIGA,KEY,rgb};
