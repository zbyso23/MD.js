'use strict';
/* The colours of a camera on the 7800: MARIA gives twelve and black (every fourth number is the background). The fighters keep seven of them, the room
 * gets six of its own from the 256 of the console, dim to light; the picture is dithered again from the colours of the ray tracer. GPL-3.0-only. */
const {COLOURS}=require('../../../../a7800/A7800-Machine.js');
const rgb=i=>[COLOURS[i]&255,COLOURS[i]>>8&255,COLOURS[i]>>16&255],BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const far=(a,b)=>{const r=a[0]-b[0],g=a[1]-b[1],l=a[2]-b[2],m=(a[0]+b[0])/2;return (2+m/256)*r*r+4*g*g+(2+(255-m)/256)*l*l;},light=c=>.3*c[0]+.59*c[1]+.11*c[2];
const nearest=p=>{let b=0,e=1e12;for(let i=0;i<256;i++){const d=far(p,rgb(i));if(d<e){e=d;b=i;}}return b;};
const ROOM=[1,2,3,5,6,13],FIXED={0:[0,0,0],7:[150,84,44],9:[250,196,146],10:[40,64,140],11:[104,156,232],14:[136,214,84],15:[255,255,255]},KEY=4;
/* colour of the Amiga -> number here: its nine colours of the room go from dim to light, as ours do */
const OF_AMIGA=Array.from({length:16},(_,i)=>i>=1&&i<=9?ROOM[(i-1)*6/9|0]:[0,0,0,0,0,0,0,0,0,0,9,7,11,10,14,15][i]);
function camera(px,W,H){
 const fixed=Object.entries(FIXED).map(([i,c])=>[+i,rgb(nearest(c))]),all=[];for(let i=0;i<px.length;i+=3*3)all.push([px[i],px[i+1],px[i+2]]);
 const sorted=[...all].sort((a,b)=>light(a)-light(b));let c=ROOM.map((_,i)=>sorted[Math.floor((i+.7)/ROOM.length*(sorted.length-1))]);
 for(let k=0;k<20;k++){const s=c.map(()=>[0,0,0,0]);for(const p of all){let b=-1,e=1e12;c.forEach((q,i)=>{const d=far(p,q);if(d<e){e=d;b=i;}});if(fixed.some(([,q])=>far(p,q)<e*.6))continue;for(let j=0;j<3;j++)s[b][j]+=p[j];s[b][3]++;}c=c.map((q,i)=>s[i][3]?s[i].slice(0,3).map(v=>v/s[i][3]):q);}
 const maria=new Array(16).fill(0);c.map(q=>nearest(q)).sort((a,b)=>light(rgb(a))-light(rgb(b))).forEach((v,i)=>{maria[ROOM[i]]=v;});for(const [i] of fixed)maria[i]=nearest(FIXED[i]);
 const usable=[0,...ROOM,7,9,10,11,14,15],col=maria.map(rgb),cache=new Map(),pic=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*3,p=[px[i]&252,px[i+1]&252,px[i+2]&252],k=p[0]<<16|p[1]<<8|p[2];let q=cache.get(k);
  if(!q){let e=1e12;for(const a of usable)for(const b of usable){if(b<a)continue;const spread=far(col[a],col[b]);if(b>a&&spread>30000)continue;for(let t=0;t<=(a===b?0:8);t++){const m=col[a].map((v,j)=>v+(col[b][j]-v)*t/8),d=far(p,m)+spread*.035*(t&&t<8?1:0);if(d<e){e=d;q=[a,b,t*2];}}}cache.set(k,q);}
  pic[y*W+x]=BAYER[(y&3)*4+(x&3)]<q[2]?q[1]:q[0];}
 const pal=maria.map(v=>rgb(v).reduce((a,q)=>a<<4|Math.round(q/17),0));return {pic,maria,pal};
}
module.exports={camera,OF_AMIGA,KEY,COLOURS,rgb};
