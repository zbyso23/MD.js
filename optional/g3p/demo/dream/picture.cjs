'use strict';
/* STINY for the Atari 7800 Dream: the same rooms in 160 x 144, on purpose plain and dim. Five colours for the room, seven for the fighters, so that they stand out. GPL-3.0-only. */
const {COLOURS}=require('../../../a7800/A7800-Machine.js'),{W,H,FOCAL,ROOMS,basis,unit,dot,add,trace,blocked,M}=require('../amiga/scene.cjs'),old=require('../amiga/picture.cjs');
const w=160,h=144,KEY=4,rgb=i=>[COLOURS[i]&255,COLOURS[i]>>8&255,COLOURS[i]>>16&255];
const far=(a,b)=>{const r=a[0]-b[0],g=a[1]-b[1],l=a[2]-b[2],m=(a[0]+b[0])/2;return (2+m/256)*r*r+4*g*g+(2+(255-m)/256)*l*l;},nearest=(p,no=[])=>{let b=1,e=1e9;for(let i=1;i<256;i++){if(no.includes(i))continue;const d=far(p,rgb(i));if(d<e){e=d;b=i;}}return b;};
/* numbers of colours: 0 black, 4 the key; 1 2 3 5 6 room, 7 9 10 11 13 14 15 fighters */
const FIGHTER={brown:7,skin:9,navy:10,blue:11,moss:13,green:14,white:15},SHADES={brown:[150,84,44],skin:[250,196,146],navy:[40,64,140],blue:[104,156,232],moss:[52,104,36],green:[136,214,84],white:[255,250,226]};
const F=FIGHTER,RAMPS={skin:[[0,F.brown],[F.brown,F.brown],[F.brown,F.brown],[F.brown,F.skin],[F.brown,F.skin],[F.skin,F.skin],[F.skin,F.skin],[F.skin,F.skin]],coat:[[0,F.navy],[F.navy,F.navy],[F.navy,F.navy],[F.navy,F.blue],[F.navy,F.blue],[F.blue,F.blue],[F.blue,F.blue],[F.blue,F.blue]],
 cloth:[[0,0],[0,F.navy],[0,F.navy],[F.navy,F.navy],[F.navy,F.navy],[F.navy,F.navy],[F.navy,F.blue],[F.navy,F.blue]],hair:[[0,0],[0,0],[0,F.brown],[0,F.brown],[F.brown,F.brown],[F.brown,F.brown],[F.brown,F.brown],[F.brown,F.brown]],shirt:Array.from({length:8},(_,i)=>i<2?[F.blue,F.white]:[F.white,F.white]),
 flesh:[[0,F.moss],[F.moss,F.moss],[F.moss,F.moss],[F.moss,F.green],[F.moss,F.green],[F.green,F.green],[F.green,F.green],[F.green,F.green]],rags:[[0,0],[0,F.brown],[0,F.brown],[F.brown,F.brown],[F.brown,F.brown],[F.brown,F.brown],[F.brown,F.skin],[F.brown,F.skin]],claw:Array.from({length:8},(_,i)=>i<2?[F.skin,F.white]:[F.white,F.white]),eye:Array(8).fill([F.white,F.white]),dark:Array(8).fill([0,0]),oak:[[0,F.brown],[0,F.brown],[F.brown,F.brown],[F.brown,F.brown],[F.brown,F.brown],[F.brown,F.brown],[F.brown,F.skin],[F.brown,F.skin]]};
/* flat surfaces without textures: a material is a row of colours from shadow to light, a pair is a chequered mixture */
const LOOK=[{pal:{1:0x21,2:0x22,3:0x24,5:0x61,6:0x72},wall:[[0,5],[5,5],[5,6],[6,6]],floor:[[1,1],[1,2],[2,2],[2,3],[3,3]],wood:[[0,0],[0,1],[1,1],[1,2],[2,2]],red:[[1,1],[1,5],[5,5],[5,2],[2,2]],pale:[[5,5],[6,6],[2,3],[3,3]],top:[[0,5],[5,5]]},
 {pal:{1:0xa0,2:0xa1,3:0xa2,5:0x01,6:0x04},wall:[[0,1],[1,1],[1,2],[2,2]],floor:[[5,5],[5,2],[2,2],[2,3],[3,3]],wood:[[0,0],[0,5],[5,5],[5,6],[6,6]],red:[[0,5],[5,5]],pale:[[5,6],[6,6]],top:[[0,1],[1,1]]}];
const KIND={planks:'floor',flags:'floor',paper:'wall',stone:'wall',plaster:'wall',books:'wood',oak:'wood',dark:'wood',crate:'wood',barrel:'wood',rack:'wood',leather:'red',rug:'red',marble:'pale',paperwhite:'pale',globe:'pale',brass:'pale'},NAME=new Map(Object.entries(M).map(([k,v])=>[v,k]));
function paint(n){
 const R=ROOMS[Math.floor(n/3)],cam=R.cameras[n%3],L=LOOK[Math.floor(n/3)],{r,d,f}=basis(cam),out=new Uint8Array(w*h),lamp=n<3?[44,-24,30]:[36,-20.5,30];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const v=unit(add(add(f,r,((x+.5)*2-W/2)/FOCAL),d,((y+.5)*H/h-H/2)/FOCAL)),q=trace(R,cam.eye,v);if(!q)continue;const p=add(cam.eye,v,q.t),name=NAME.get(q.m||q.b.m),up=q.n[1]>.7&&!q.b;let pair;
  if(name==='fire')pair=p[1]>-4?[F.skin,F.white]:[F.brown,F.skin];else if(name==='lamp'||name==='shade')pair=[F.skin,F.skin];else if(name==='night')pair=((p[0]-40)%4+4)%4<.5||((-p[1]-9)%5+5)%5<.5?[0,0]:[F.navy,F.navy];else if(name==='soot'||name==='iron')pair=[0,0];else if(name==='water')pair=[L.wall[2][0],L.wall[2][1]];
  else{const l=add(lamp,p,-1),D=Math.hypot(...l),u=unit(l),a=add(p,q.n,.05);let k=Math.max(0,dot(q.n,u))*(1-Math.min(1,D/62));const flat=q.n[1]<-.7;if(blocked(R,a,u,D-2.5))k*=.35;k=flat&&!q.b?.12+k*1.5:.2+k*1.35;
   if(name==='books'){const e=-p[1]-Math.floor(-p[1]/5.2)*5.2;if(e<.7&&Math.abs(q.n[1])<.5){out[y*w+x]=0;continue;}}
   if(name==='paper'&&p[1]>-9.5&&p[1]<-9)k=0;const ramp=up?L.top:L[KIND[name]||'wood'];pair=ramp[Math.max(0,Math.min(ramp.length-1,Math.floor(k*ramp.length)))];}
  out[y*w+x]=pair[x+y&1];
 }
 const pal=new Array(16).fill(0);for(const [i,c] of Object.entries(L.pal))pal[i]=c;for(const [k,i] of Object.entries(FIGHTER))pal[i]=nearest(SHADES[k]);return {pic:out,pal};
}
function rooms(){
 return old.rooms().map((R,n)=>{const {pal,pic}=paint(n);const masks=R.masks.map(m=>{const x=m.x>>1,y=Math.floor(m.y*h/H),x1=Math.min(w,m.x+m.w+1>>1),y1=Math.min(h,Math.ceil((m.y+m.h)*h/H)),W2=x1-x,H2=y1-y;return {id:m.id,x,y,w:W2,h:H2,p:Uint8Array.from({length:W2*H2},(_,i)=>{const X=x+i%W2,Y=y+Math.floor(i/W2),a=X*2-m.x,b=Math.floor((Y+.5)*H/h)-m.y;return a>=0&&a<m.w&&b>=0&&b<m.h&&m.p[b*m.w+a]!==old.KEY?pic[Y*w+X]:KEY;})};});return {pal,pic,masks};});
}
module.exports={rooms,RAMPS,KEY,FIGHTER,rgb,w,h};
