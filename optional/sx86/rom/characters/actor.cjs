'use strict';
/* SuperXT DREAM: copy of optional/g3p/demo/amiga/actor.cjs (commit 5731efd), kept inside sx86. */
/* STINY: the two fighters. Eleven bones, bodies made of rings, movements between key poses, everything turned into the packets and matrices of the G3P. GPL-3.0-only. */
const RAD=Math.PI/180,mulm=(a,b)=>{const o=new Array(12);for(let r=0;r<3;r++)for(let c=0;c<4;c++)o[r*4+c]=a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c]+(c===3?a[r*4+3]:0);return o;};
const at=(x,y,z)=>[1,0,0,x,0,1,0,y,0,0,1,z],rx=a=>{const c=Math.cos(a*RAD),s=Math.sin(a*RAD);return [1,0,0,0,0,c,-s,0,0,s,c,0];},ry=a=>{const c=Math.cos(a*RAD),s=Math.sin(a*RAD);return [c,0,s,0,0,1,0,0,-s,0,c,0];},rz=a=>{const c=Math.cos(a*RAD),s=Math.sin(a*RAD);return [c,-s,0,0,s,c,0,0,0,0,1,0];},chain=(...m)=>m.reduce(mulm);
/* ---- materials: ramps of eight, dark to light, from pairs of palette colours mixed by a fine chessboard. 0 is black, 10 to 14 belong to the fighters, 15 is the key of the masks */
const RAMPS={skin:[[0,11],[11,11],[11,11],[11,10],[11,10],[10,10],[10,10],[10,10]],coat:[[0,0],[0,13],[13,13],[13,13],[13,12],[13,12],[12,12],[12,12]],cloth:[[0,0],[0,0],[0,13],[0,13],[13,13],[13,13],[13,12],[13,12]],hair:[[0,0],[0,0],[0,11],[0,11],[0,11],[11,11],[11,11],[11,11]],shirt:[[13,13],[12,12],[12,10],[12,10],[10,10],[10,10],[10,10],[10,10]],
 flesh:[[0,13],[0,14],[13,14],[14,14],[14,14],[14,14],[14,14],[14,14]],rags:[[0,0],[0,0],[0,11],[0,11],[11,11],[11,13],[11,13],[11,14]],claw:[[11,11],[11,10],[10,10],[10,10],[10,10],[10,10],[10,10],[10,10]],eye:Array(8).fill([10,10]),dark:Array(8).fill([0,0]),oak:[[0,11],[0,11],[11,11],[11,11],[11,11],[11,11],[11,10],[11,10]]};
const NAMES=Object.keys(RAMPS),mat=n=>8+NAMES.indexOf(n)*8;
/* ---- bodies: rings {y,x,z,cx,cz} with n corners, joined and closed */
const cross=(a,b,c)=>{const u=b.map((v,i)=>v-a[i]),q=c.map((v,i)=>v-a[i]);return [u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],u[0]*q[1]-u[1]*q[0]];},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
function tri(out,a,b,c,inside,m){let n=cross(a,b,c);if(Math.hypot(...n)<1e-4)return;const mid=[0,1,2].map(i=>(a[i]+b[i]+c[i])/3-inside[i]);if(dot(n,mid)>0){[b,c]=[c,b];}else n=n.map(v=>-v);out.push({p:[a,b,c],n:unit(n),m});}
let LITE=false; // fewer triangles for the small pictures of the 8-bit machines
function loft(out,rings,n,m,turn=.5,hidden=false){ // hidden: the ends are inside another part
 if(LITE){if(n===3&&rings[0].cx)return;if(n===5&&typeof m!=='function'){n=4;turn=0;}if(n===8)n=6;if(hidden&&rings.length===3&&typeof m!=='function')rings=[rings[0],rings[2]];}
 const pts=rings.map(r=>Array.from({length:n},(_,i)=>{const a=(i+turn)/n*2*Math.PI;return [(r.cx||0)+Math.cos(a)*r.x,r.y,(r.cz||0)+Math.sin(a)*(r.z??r.x)];})),mid=r=>[r.cx||0,r.y,r.cz||0],mt=(k,i)=>typeof m==='function'?m(k,i):m;
 for(let k=0;k+1<rings.length;k++){const c=[0,1,2].map(i=>(mid(rings[k])[i]+mid(rings[k+1])[i])/2);for(let i=0;i<n;i++){const j=(i+1)%n;tri(out,pts[k][i],pts[k][j],pts[k+1][j],c,mt(k,i));tri(out,pts[k][i],pts[k+1][j],pts[k+1][i],c,mt(k,i));}}
 for(const [k,s] of [[0,1],[rings.length-1,-1]]){const r=rings[k];if(r.x<.05||hidden)continue;const c=add(mid(r),[0,s*.5*(rings[1].y>rings[0].y?1:-1),0]);for(let i=1;i+1<n;i++)tri(out,pts[k][0],pts[k][i],pts[k][i+1],c,mt(k?rings.length-2:0,-1));}
}
const add=(a,b)=>a.map((v,i)=>v+b[i]),brick=(out,x0,y0,z0,x1,y1,z1,m)=>{const c=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],P=(i)=>[i&1?x1:x0,i&2?y1:y0,i&4?z1:z0];for(const f of LITE&&y0<3?[[4,5,7,6]]:[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]]){tri(out,P(f[0]),P(f[1]),P(f[2]),c,m);tri(out,P(f[0]),P(f[2]),P(f[3]),c,m);}};
/* bones: 0 pelvis, 1 torso, 2 head, 3 upper and 4 lower left arm, 5 and 6 right arm, 7 thigh and 8 shin left, 9 and 10 right */
function human(){
 const B=Array.from({length:11},()=>[]),front=(a,b)=>(k,i)=>i===1?b:a; // side 1 of 6 looks forward
 loft(B[0],[{y:-1.1,x:1.55,z:1.05},{y:.4,x:1.8,z:1.2},{y:3.4,x:2.15,z:1.6,cz:-.1}],6,'coat',0);
 loft(B[1],[{y:.6,x:1.6,z:1.05},{y:-2,x:1.75,z:1.15,cz:.1},{y:-4.6,x:2.35,z:1.3,cz:.1},{y:-5.9,x:1.5,z:.9}],6,(k,i)=>i===1&&k>0?'shirt':'coat',0);loft(B[1],[{y:-5.6,x:.6},{y:-6.7,x:.55}],5,'skin',.5,true);brick(B[1],-.22,-5.4,1.2,.22,-2.4,1.5,'dark');
 loft(B[2],[{y:.1,x:.55,z:.6,cz:.25},{y:-.7,x:.85,z:.95,cz:.15},{y:-1.7,x:.95,z:1.1},{y:-2.2,x:.9,z:1.05}],6,(k,i)=>i===4||i===3||i===5&&k>1?'hair':'skin',0);brick(B[2],-.16,-1.35,.85,.16,-.75,1.3,'skin');brick(B[2],-.62,-1.6,.8,-.24,-1.42,1.02,'dark');brick(B[2],.24,-1.6,.8,.62,-1.42,1.02,'dark');
 loft(B[2],[{y:-1.95,x:1.75,z:1.95},{y:-2.1,x:1.7,z:1.9}],8,'cloth');loft(B[2],[{y:-2.05,x:1.08,z:1.2},{y:-3.1,x:.85,z:1.05},{y:-3.2,x:.5,z:.7}],6,'cloth',0);
 for(const [u,f] of [[3,4],[5,6]]){loft(B[u],[{y:-.6,x:.72,z:.75},{y:.2,x:.85},{y:3.1,x:.6}],5,'coat',.5,true);loft(B[f],[{y:-.3,x:.6},{y:2.7,x:.52}],5,'coat',.5,true);loft(B[f],[{y:2.6,x:.4},{y:3.1,x:.58,z:.62},{y:3.8,x:.5,z:.55},{y:4,x:.25}],5,'skin');}
 for(const [t,s] of [[7,8],[9,10]]){loft(B[t],[{y:-.2,x:.95,z:1},{y:4.6,x:.66}],5,'cloth',.5,true);loft(B[s],[{y:-.3,x:.66},{y:1.4,x:.68,cz:-.1},{y:4.3,x:.45}],5,'cloth',.5,true);brick(B[s],-.5,3.9,-.7,.5,4.85,1.75,'dark');}
 return B;
}
function ghoul(){
 const B=Array.from({length:11},()=>[]);
 loft(B[0],[{y:-1.1,x:1.3,z:.95},{y:.5,x:1.65,z:1.15},{y:2.4,x:1.9,z:1.35}],6,'rags',0);
 loft(B[1],[{y:.6,x:1.25,z:.9},{y:-2,x:1.5,z:1.1},{y:-4.7,x:2.6,z:1.5,cz:-.25},{y:-6,x:1.7,z:1.2,cz:-.4}],6,(k,i)=>k===0||i===1?'flesh':'rags',0);
 for(let i=0;i<3;i++)brick(B[1],-.9+i*.05,-4+i*1,1.05-i*.12,.9-i*.05,-3.75+i*1,1.35-i*.12,'claw');loft(B[1],[{y:-5.6,x:.65,cz:.1},{y:-6.7,x:.6,cz:.3}],5,'flesh',.5,true);
 loft(B[2],[{y:.55,x:.45,z:.5,cz:.75},{y:-.4,x:.8,z:.95,cz:.4},{y:-1.7,x:1.02,z:1.2,cz:.05},{y:-2.7,x:.75,z:.95,cz:-.15},{y:-3,x:.3,z:.4,cz:-.2}],6,'flesh',0);brick(B[2],-.68,-1.45,1,-.2,-1.12,1.24,'eye');brick(B[2],.2,-1.45,1,.68,-1.12,1.24,'eye');brick(B[2],-.42,-.35,1.05,.42,.1,1.42,'dark');brick(B[2],-.34,-.38,1.4,-.12,-.1,1.5,'claw');brick(B[2],.12,-.38,1.4,.34,-.1,1.5,'claw');
 loft(B[2],[{y:-1.1,x:.12,z:.45,cx:-1.05},{y:-2.3,x:.1,z:.2,cx:-1.55,cz:-.3}],4,'flesh');loft(B[2],[{y:-1.1,x:.12,z:.45,cx:1.05},{y:-2.3,x:.1,z:.2,cx:1.55,cz:-.3}],4,'flesh');
 for(const [u,f] of [[3,4],[5,6]]){loft(B[u],[{y:-.6,x:.8},{y:.3,x:.85},{y:3.2,x:.48}],5,(k)=>k<1?'rags':'flesh',.5,true);loft(B[f],[{y:-.3,x:.5},{y:.8,x:.62},{y:3.1,x:.38},{y:3.6,x:.62,z:.55}],5,'flesh',.5,true);for(const x of [-.42,0,.42])loft(B[f],[{y:3.5,x:.17,cx:x,cz:.1},{y:5,x:.03,cx:x*1.3,cz:.5}],3,'claw');}
 for(const [t,s] of [[7,8],[9,10]]){loft(B[t],[{y:-.2,x:.95},{y:4.6,x:.58}],5,'rags',.5,true);loft(B[s],[{y:-.3,x:.6},{y:1.5,x:.62,cz:-.15},{y:4.3,x:.36}],5,(k)=>k?'flesh':'rags',.5,true);loft(B[s],[{y:4,x:.45,z:.5},{y:4.8,x:.62,z:1.4,cz:.6}],5,'flesh');}
 return B;
}
/* ---- poses in degrees: p pelvis, t torso, h head [pitch, yaw, roll]; arms [forward, out, elbow, yaw]; legs [forward, out, knee] */
const BASE={x:0,y:0,z:0,p:[0,0,0],t:[0,0,0],h:[0,0,0],al:[0,8,10,0],ar:[0,8,10,0],ll:[0,3,0],lr:[0,3,0]},pose=(...o)=>{const q=JSON.parse(JSON.stringify(BASE));for(const s of o)for(const k in s)q[k]=Array.isArray(s[k])?[...s[k],...q[k].slice(s[k].length)]:s[k];return q;};
const lerp=(a,b,k)=>{const o={};for(const q in a)o[q]=Array.isArray(a[q])?a[q].map((v,i)=>v+(b[q][i]-v)*k):a[q]+(b[q]-a[q])*k;return o;},ease=k=>k*k*(3-2*k);
function bones(q,ghoulish){
 const S=ghoulish?{t:-24,h:26,arms:16,out:8,y:.55,knee:14}:{t:0,h:0,arms:0,out:0,y:0,knee:0},root=chain(at(q.x,-9.6+q.y+S.y,q.z),ry(q.p[1]),rx(q.p[0]),rz(q.p[2])),torso=chain(root,at(0,-.6,0),ry(q.t[1]),rx(q.t[0]+S.t),rz(q.t[2])),head=chain(torso,at(0,-6.2,0),ry(q.h[1]),rx(q.h[0]+S.h),rz(q.h[2]));
 const arm=(a,s)=>{const u=chain(torso,at(s*2.35,-4.9,0),ry(-s*a[3]),rz(-s*(a[1]+S.out)),rx(a[0]+S.arms));return [u,chain(u,at(0,3,0),rx(a[2]+S.arms*.6))];},leg=(l,s)=>{const u=chain(root,at(s*1,.3,0),rz(-s*l[1]),rx(l[0]+S.knee));return [u,chain(u,at(0,4.5,0),rx(-l[2]-S.knee*2))];};
 return [root,torso,head,...arm(q.al,-1),...arm(q.ar,1),...leg(q.ll,-1),...leg(q.lr,1)];
}
const GUARD={y:.35,p:[0,18,0],t:[-7,8,0],h:[4,-22,0],al:[52,12,82,10],ar:[34,12,104,14],ll:[20,7,20],lr:[-14,9,18]};
const CLAWS={y:.3,p:[0,10,0],t:[-4,0,0],h:[0,-8,0],al:[34,16,46,8],ar:[24,18,50,8],ll:[16,8,16],lr:[-12,9,14]};
/* [ticks of one frame, loop, frame that hits, [frame, pose]...] */
function moves(G){
 const g=G?CLAWS:GUARD,s=(...o)=>pose(g,...o),walk=k=>{const a=Math.sin(k),b=Math.cos(k),L=Math.max(0,b),R=Math.max(0,-b);return s({y:.3+Math.abs(a)*.28,p:[0,g.p[1]*.4+a*7,0],t:[-8,-a*9,0],ll:[a*27,4,10+L*42],lr:[-a*27,4,10+R*42],al:G?[30-a*20,16,40,6]:[36-a*24,10,58,6],ar:G?[30+a*20,16,40,6]:[36+a*24,10,58,6]});};
 const lie={y:8.1,z:-6.5,p:[84,14,0],t:[4,0,0],h:[-14,14,0],al:[-10,64,12,0],ar:[10,78,30,0],ll:[8,10,6],lr:[24,14,44]};
 return {
  idle:[7,1,0,...Array.from({length:7},(_,i)=>[i,s({y:g.y+Math.sin(i/6*2*Math.PI)*.16,t:[g.t[0]+Math.sin(i/6*2*Math.PI)*2.5,g.t[1],0],al:[g.al[0]+Math.sin(i/6*2*Math.PI+1)*4,g.al[1],g.al[2],g.al[3]],ar:[g.ar[0]+Math.sin(i/6*2*Math.PI+1.6)*4,g.ar[1],g.ar[2],g.ar[3]]})])],
  walk:[4,1,0,...Array.from({length:9},(_,i)=>[i,walk(i/8*2*Math.PI)])],
  punch:[3,0,3,[0,s()],[1,s({p:[0,26,0],t:[-2,20,0],ar:[10,20,125,0]})],[3,s({z:1.4,p:[0,-12,0],t:[-14,-34,0],h:[8,38,0],ar:G?[96,8,14,-6]:[88,4,2,-14],al:[40,14,100,14],ll:[34,6,34],lr:[-26,8,6]})],[4,s({z:1.4,p:[0,-12,0],t:[-14,-32,0],h:[8,36,0],ar:G?[88,8,20,-6]:[84,5,10,-14],al:[40,14,100,14],ll:[34,6,34],lr:[-26,8,6]})],[7,s()]],
  kick:[3,0,4,[0,s()],[2,s({p:[6,30,0],t:[-8,10,0],lr:[62,6,104],ll:[4,4,12],al:[40,24,80,0],ar:[20,30,70,0]})],[4,s({y:.1,z:1,p:[20,34,0],t:[-26,-6,0],h:[14,-24,0],lr:[92,4,4],ll:[-14,4,8],al:[44,30,70,0],ar:[-20,34,50,0]})],[5,s({y:.1,z:1,p:[18,34,0],t:[-24,-6,0],h:[14,-24,0],lr:[84,4,16],ll:[-14,4,8],al:[44,30,70,0],ar:[-20,34,50,0]})],[7,s({p:[4,26,0],lr:[48,6,84],ll:[4,4,12]})],[9,s()]],
  heavy:[3,0,6,[0,s()],[4,s({y:.5,z:-.8,p:[0,40,0],t:[10,34,0],h:[0,-60,0],ar:[-46,46,70,0],al:[62,10,60,0],ll:[26,8,24],lr:[-24,10,30]})],[6,s({y:1,z:2.6,p:[0,-26,0],t:[-26,-40,0],h:[18,50,0],ar:G?[104,14,18,-10]:[96,16,26,-22],al:[-20,24,80,0],ll:[46,6,56],lr:[-40,8,8]})],[8,s({y:1.1,z:2.6,p:[0,-34,0],t:[-32,-48,0],h:[20,60,0],ar:[70,-14,44,-22],al:[-24,26,80,0],ll:[46,6,56],lr:[-40,8,8]})],[12,s()]],
  block:[3,0,0,[0,s()],[2,s({y:.9,t:[-14,0,0],h:[-14,0,0],p:[0,6,0],al:[82,-6,118,18],ar:[78,-8,122,18],ll:[24,9,34],lr:[-16,10,32]})],[3,s({y:.95,t:[-15,0,0],h:[-15,0,0],p:[0,6,0],al:[84,-6,118,18],ar:[80,-8,122,18],ll:[24,9,35],lr:[-16,10,33]})]],
  hit:[3,0,0,[0,s()],[2,s({y:.5,z:-1.2,p:[14,-10,6],t:[18,-22,8],h:[26,-26,0],al:[4,40,50,0],ar:[-14,44,40,0],ll:[30,8,30],lr:[-6,10,34]})],[7,s()]],
  fall:[3,0,0,[0,s()],[3,s({y:.4,z:-1.5,p:[26,0,8],t:[22,-10,0],h:[30,0,0],al:[60,50,30,0],ar:[40,60,30,0],ll:[34,8,20],lr:[10,10,40]})],[7,s({y:5,z:-4.5,p:[66,8,4],t:[10,0,0],h:[-6,6,0],al:[96,40,20,0],ar:[80,60,20,0],ll:[52,8,50],lr:[30,12,66]})],[9,s({...lie,y:8.2,h:[6,14,0]})],[11,s({...lie,y:7.6,ll:[18,10,18]})],[14,s(lie)]],
  win:[5,1,0,...Array.from({length:7},(_,i)=>{const k=Math.sin(i/6*2*Math.PI);return [i,G?s({t:[16+k*3,0,0],h:[22,k*12,0],al:[120,50+k*6,40,0],ar:[120,50-k*6,40,0],ll:[8,10,8],lr:[-8,10,8]}):pose({y:.1,p:[0,0,0],t:[4,0,0],h:[2,0,0],al:[8,14,24,0],ar:[150+k*8,16,36+k*10,0],ll:[4,6,2],lr:[-4,6,2]})];})]
 };
}
const ORDER=['idle','walk','punch','kick','heavy','block','hit','fall','win'],FACTOR=.38;
function bake(G){const M=moves(G),frames=[],list=[];for(const n of ORDER){const [ticks,loop,hit,...keys]=M[n],last=keys[keys.length-1][0];list.push({name:n,first:frames.length,count:last+1,ticks,loop,hit});let k=0;for(let f=0;f<=last;f++){while(k+1<keys.length&&keys[k+1][0]<=f)k++;const a=keys[k],b=keys[Math.min(k+1,keys.length-1)];frames.push(bones(b===a?a[1]:lerp(a[1],b[1],loop?(f-a[0])/(b[0]-a[0]):ease((f-a[0])/(b[0]-a[0]))),G));}}return {list,frames};}
const w16=v=>{v=Math.max(-32768,Math.min(32767,Math.round(v)));return [v&255,v>>8&255];},packets=T=>T.flatMap(t=>[0x28,22,...t.p.flatMap(p=>p.flatMap(v=>w16(v*256))),mat(t.m),...t.n.map(v=>Math.round(v*127)&255)]);
/* centre of a bone, for sorting far to near */
const CENTRE=[[0,.5,0],[0,-3,0],[0,-1.2,0],[0,1.4,0],[0,2,0],[0,1.4,0],[0,2,0],[0,2.2,0],[0,2.4,0],[0,2.2,0],[0,2.4,0]];
const PALETTE=[0xfc9,0xa53,0x57a,0x235,0x7a5]; // 10 to 14: light skin, brown, blue, dark blue, green
module.exports={lite:f=>{LITE=true;try{return f();}finally{LITE=false;}},human,ghoul,bake,packets,RAMPS,NAMES,mat,ORDER,CENTRE,PALETTE,mulm,ry,w16,pose,bones,loft,brick,tri};
