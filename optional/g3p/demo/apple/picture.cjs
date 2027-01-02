'use strict';
/* THE SHADOW CASE for the Apple IIe: the rooms in 140 x 144 in dim colours of double hi-res, ordered dither; the fighters get the bright ones. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{W,H,ROOMS}=require('../amiga/scene.cjs'),A=require('../amiga/actor.cjs'),{COLOURS}=require('../../../apple2/Apple2-Machine.js');
const w=140,h=144,KEY=3,rgb=i=>[COLOURS[i]&255,COLOURS[i]>>8&255,COLOURS[i]>>16&255],BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const far=(a,b)=>{const r=a[0]-b[0],g=a[1]-b[1],l=a[2]-b[2],m=(a[0]+b[0])/2;return (2+m/256)*r*r+4*g*g+(2+(255-m)/256)*l*l;};
/* each room in one hue, by light: a flat picture is quiet in double hi-res and the fighters stand out. The house upstairs is blue, the cellar olive. */
const TONES=[[0,2,5,10],[0,8,5,10]],LEVELS=[0,48,120,200];
const tone=(v,x,y,t)=>{let i=0;while(i<2&&v>=LEVELS[i+1])i++;const f=Math.max(0,Math.min(1,(v-LEVELS[i])/(LEVELS[i+1]-LEVELS[i]))),k=f<.25?0:f>.75?1:(x+y)&1;return t[i+k];};
/* ramps of the materials: eight steps from dark to light */
const ramp=(a,b,c,d)=>[[a,a],[a,b],[b,b],[b,b],[b,c],[c,c],[c,d],[d,d]],RAMPS={};
const LOOK={skin:ramp(8,9,11,15),coat:ramp(1,9,9,13),cloth:ramp(0,1,1,9),hair:ramp(0,0,8,9),shirt:ramp(10,11,15,15)};
for(const n of A.NAMES)RAMPS[n]=LOOK[n]||ramp(4,12,12,15); /* whatever is not the investigator belongs to the beast: green */
function rooms(){
 const raw=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'../amiga/rooms.bin.gz'))),size=W*H*4,out=[];
 const {covered,split}=require('../amiga/picture.cjs');
 for(let n=0;n<raw.length/size;n++){
  const src=raw.subarray(n*size,n*size+W*H*3),ids=raw.subarray(n*size+W*H*3,(n+1)*size),pic=new Uint8Array(w*h),id=new Uint8Array(w*h),on=new Uint8Array(w*h),R=ROOMS[n/3|0],cam=R.cameras[n%3],cov=[];
  for(let o=1;o<=R.obstacles.length;o++)cov[o]=covered(R,cam,o);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const x0=x*W/w|0,x1=Math.max(x0+1,(x+1)*W/w|0),y0=y*H/h|0,y1=Math.max(y0+1,(y+1)*H/h|0),p=[0,0,0];let c=0;for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++,c++)for(let k=0;k<3;k++)p[k]+=src[(v*W+u)*3+k];
   pic[y*w+x]=tone((p[0]*3+p[1]*6+p[2])/c/10*1.0,x,y,TONES[n/3|0]);
   const mid=((y0+y1)>>1)*W+((x0+x1)>>1);id[y*w+x]=ids[mid];on[y*w+x]=ids[mid]&&cov[ids[mid]]&&cov[ids[mid]][mid]?1:0;}
  const masks=[];for(let o=1;o<=R.obstacles.length;o++){const is=(x,y)=>id[y*w+x]===o&&on[y*w+x];for(const [x,y,r,b] of split(is,0,0,w-1,h-1,w,h)){const mw=r-x+1,mh=b-y+1;masks.push({id:o,x,y,w:mw,h:mh,p:Uint8Array.from({length:mw*mh},(_,i)=>{const X=x+i%mw,Y=y+(i/mw|0);return is(X,Y)?pic[Y*w+X]:KEY;})});}}
  out.push({pic,masks});}
 return out;
}
module.exports={rooms,RAMPS,KEY,w,h};
