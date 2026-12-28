'use strict';
/* STINY for the ZX Spectrum, C64 and Atari XE: everything the card keeps as ready packets (bodies, poses, furniture in front) and small tables for the
 * processor. The rooms, fighters and rules come from the Amiga version. GPL-3.0-only. */
const {ROOMS,W,H,FOCAL,basis,unit,dot,add,trace,blocked,M}=require('../amiga/scene.cjs'),A=require('../amiga/actor.cjs'),Pic=require('../amiga/picture.cjs');
const w16=v=>{v=Math.max(-32768,Math.min(32767,Math.round(v)));return [v&255,v>>8&255];},packet=(op,...d)=>[op,d.length,...d];
/* ---- fighters. Every original frame of a movement points to one of the kept ones */
/* RICH has more of them, for the C64 and the Spectrum, whose card has 8 KB more room */
const RICH={idle:[1,3,5],walk:[0,1,2,3,4,5,6,7],punch:[1,2,3,5,6],kick:[1,2,4,6,7,8],heavy:[2,4,5,6,8,10],block:[1,2],hit:[1,2,4,6],fall:[1,3,5,7,9,14],win:[0,2,4]},KEEP={idle:[1,5],walk:[0,1,2,3,4,5,6,7],punch:[1,2,3,6],kick:[1,2,4,7,8],heavy:[2,4,6,8,10],block:[1,2],hit:[1,2,5],fall:[1,5,7,9,14],win:[0,2,4]};
function fighters(ramps,rich){ // ramps: name -> eight pairs of colours
 const names=A.NAMES,used=[],bodies=A.lite(()=>[A.human(),A.ghoul()]),baked=[A.bake(false),A.bake(true)],at=[],mesh=[];
 for(const b of bodies){const p=[0],o=[];for(const part of b){o.push(...A.packets(part));p.push(o.length);}at.push(p);mesh.push(o);}
 const list=baked[0].list,frames=[0],index=[0],seq=[],moves=[];for(const l of list){const keep=(rich?RICH:KEEP)[l.name],from=seq.length;const first=frames.length;for(const k of keep)frames.push(l.first+k);const n=l.loop?l.count-1:l.count;for(let f=0;f<n;f++){const end=!l.loop&&(f===0||f===l.count-1)&&!['fall','block'].includes(l.name);let b=0,e=99;if(!rich&&l.name==='idle'&&[0,3].includes(f)){seq.push(0);continue;}keep.forEach((k,i)=>{let d=Math.abs(k-f);if(l.loop)d=Math.min(d,n-d);if(d<e){e=d;b=i;}});seq.push(end?0:first+b);}moves.push({from,count:n,ticks:l.ticks,loop:l.loop,hit:l.hit,name:l.name});}
 void index;void used;void names;
 const poses=baked.map(b=>frames.map(f=>b.frames[f])),matrices=poses.map(p=>p.flatMap(f=>f.flatMap(m=>packet(0x23,...m.flatMap(v=>w16(v*256))))));
 /* order of the bones from the farthest, for eight directions of the fighter against the camera; the camera looks 30 degrees down */
 const order=poses.map(p=>p.map(f=>Array.from({length:8},(_,d)=>{const a=d/8*2*Math.PI,pitch=.5,z=f.map((m,i)=>{const c=A.CENTRE[i],P=[0,1,2].map(r=>m[r*4]*c[0]+m[r*4+1]*c[1]+m[r*4+2]*c[2]+m[r*4+3]);return (P[0]*Math.sin(a)+P[2]*Math.cos(a))*Math.cos(pitch)+P[1]*Math.sin(pitch);});return [...Array(11).keys()].sort((x,y)=>z[y]-z[x]);})));
 return {mesh,at,seq,moves,frames:frames.length,matrices,order,materials:A.NAMES.map(n=>ramps[n])};
}
/* ---- rooms as flat surfaces; tone(kind,level,room,pixel) gives a pair of colours for a material and light 0 to 1 */
const KIND={planks:'floor',flags:'floor',paper:'wall',stone:'wall',plaster:'wall',books:'wood',oak:'wood',dark:'wood',crate:'wood',barrel:'wood',rack:'wood',leather:'red',rug:'red',marble:'pale',paperwhite:'pale',globe:'pale',brass:'pale',fire:'fire',lamp:'lamp',shade:'lamp',night:'night',soot:'black',iron:'black',water:'water'},NAME=new Map(Object.entries(M).map(([k,v])=>[v,k]));
function room(n,w,h,tone){
 const R=ROOMS[Math.floor(n/3)],cam=R.cameras[n%3],{r,d,f}=basis(cam),pic=new Uint8Array(w*h),ids=new Uint8Array(w*h),kinds=new Array(w*h),lamp=n<3?[44,-24,30]:[36,-20.5,30];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const v=unit(add(add(f,r,((x+.5)*W/w-W/2)/FOCAL),d,((y+.5)*H/h-H/2)/FOCAL)),q=trace(R,cam.eye,v),i=y*w+x;if(!q){kinds[i]='black';continue;}const p=add(cam.eye,v,q.t),name=NAME.get(q.m||q.b.m);let kind=KIND[name]||'wood';ids[i]=q.b?q.b.id:0;
  const l=add(lamp,p,-1),D=Math.hypot(...l),u=unit(l),a=add(p,q.n,.05);let k=Math.max(0,dot(q.n,u))*(1-Math.min(1,D/62));if(!blocked(R,a,u,D-2.5))k*=1;else k*=.35;k=q.n[1]<-.7&&!q.b?.12+k*1.5:.2+k*1.35;
  if(q.n[1]>.7&&!q.b)k*=.4;if(kind==='night'&&(((p[0]-40)%4+4)%4<.6||((-p[1]-9)%5+5)%5<.7))kind='black';if(name==='books'&&Math.abs(q.n[1])<.5){const e=-p[1]-Math.floor(-p[1]/5.2)*5.2;if(e<.8)kind='black';}
  kinds[i]=kind;const c=tone(kind,Math.max(0,Math.min(.999,k)),Math.floor(n/3),x,y);pic[i]=Array.isArray(c)?c[x+y&1]:c;
 }
 return {pic,ids,kinds};
}
/* furniture that can hide a fighter: rectangles copied from the picture itself, one list of packets for every body */
function covers(n,w,h,ids){
 const old=OLD[n],lists=[];for(const id of [...new Set(old.masks.map(m=>m.id))]){
  const on=new Uint8Array(w*h);for(const m of old.masks)if(m.id===id)for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=Math.floor((x+.5)*W/w)-m.x,Y=Math.floor((y+.5)*H/h)-m.y;if(X>=0&&X<m.w&&Y>=0&&Y<m.h&&m.p[Y*m.w+X]!==Pic.KEY)on[y*w+x]=1;}
  void ids;const out=[];let left=on.reduce((a,b)=>a+b,0),box=[w,h,0,0];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(on[y*w+x]){box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x+1),Math.max(box[3],y+1)];}
  const done=new Uint8Array(w*h);while(left>0&&out.length<26*16){ // the rectangle with the most new pixels, inside the shape
   let best=null;const run=new Int16Array(w);for(let y=0;y<h;y++){for(let x=0;x<w;x++)run[x]=on[y*w+x]?run[x]+1:0;for(let x=0;x<w;x++){let m=run[x];if(!m)continue;for(let q=x;q>=0&&run[q];q--){m=Math.min(m,run[q]);if((x-q+1)*m<=(best?best.a:0))continue;let a=0;for(let Y=y-m+1;Y<=y;Y++)for(let X=q;X<=x;X++)if(!done[Y*w+X])a++;if(!best||a>best.a)best={a,x:q,y:y-m+1,w:x-q+1,h:m};}}}
   if(!best||best.a<5)break;for(let Y=best.y;Y<best.y+best.h;Y++)done.fill(1,Y*w+best.x,Y*w+best.x+best.w);left-=best.a;out.push(...packet(0x0b,n%3,...w16(best.x),...w16(best.y),...w16(best.w),...w16(best.h),...w16(best.x),...w16(best.y),255));}
  if(out.length)lists.push({id,box,data:out,missing:left});}
 return lists;
}
const OLD=Pic.rooms();
const rle=p=>{const o=[];for(let i=0;i<p.length;){let n=1;while(n<255&&p[i+n]===p[i])n++;o.push(n,p[i]);i+=n;}return [...o,0];};
module.exports={ROOMS,W,H,FOCAL,basis,A,fighters,room,covers,rle,packet,w16,pack4:Pic.pack4,free:Pic.free,inFront:Pic.inFront};
if(require.main===module){
 const {COLOURS}=require('../../../a7800/A7800-Machine.js');void COLOURS;const F=fighters({});console.log('trojúhelníků',F.mesh.map(m=>m.length/24),'póz',F.frames,'modely',F.mesh.map(m=>m.length),'matice',F.matrices.map(m=>m.length),'pořadí',F.frames*2*8*6);
 let sum=0;for(let n=0;n<6;n++){const q=room(n,160,72,(k,l)=>k==='black'?0:l>.5?1:l>.25?[0,1]:0),c=covers(n,160,72,q.ids);const r=rle(Pic.pack4(q.pic,160));sum+=r.length;console.log(n,'rle',r.length,'lz',Pic.squeeze(Pic.pack4(q.pic,160)).length,'zákryty',c.map(l=>l.id+':'+l.data.length/16+(l.missing?'-'+l.missing:'')).join(' '),c.reduce((s,l)=>s+l.data.length,0));}console.log(sum);
}
