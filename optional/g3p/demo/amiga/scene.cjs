'use strict';
/* STINY: two rooms as solid bodies, their cameras and a small path tracer that paints the backgrounds. node scene.cjs renders rooms.bin.gz.
 * The game uses the same numbers for collisions and cameras, so the fighters stand exactly where the picture has its floor. Units are 10 cm,
 * x to the right, y down, z away. Everything is original. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const W=320,H=200,FOCAL=200;
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=v=>{const l=Math.hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l];},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const basis=c=>{const f=unit(add(c.at,c.eye,-1)),r=unit([f[2],0,-f[0]]),d=cross(f,r);return {r,d,f};};
const hash=(x,y,z=0)=>{let v=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(z|0,1440662683)|0;v=Math.imul(v^v>>>13,1274126177);return ((v^v>>>16)>>>0)/4294967296;};
const smooth=(x,y,s=0)=>{const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=u*u*(3-2*u),b=v*v*(3-2*v);return (hash(X,Y,s)*(1-a)+hash(X+1,Y,s)*a)*(1-b)+(hash(X,Y+1,s)*(1-a)+hash(X+1,Y+1,s)*a)*b;};
const mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],mixc=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
/* two coordinates on a surface from its normal */
const uv=(p,n)=>Math.abs(n[1])>.7?[p[0],p[2]]:Math.abs(n[0])>.7?[p[2],p[1]]:[p[0],p[1]];
const wood=(c,sx=.25,sy=2.4)=>(p,n)=>{const [u,v]=uv(p,n);return mul(c,.72+.5*smooth(u*sy,v*sx,3)+.12*smooth(u*sy*4,v*sx*3,5));};
const TEX={
 planks:(p,n)=>{const [u,v]=uv(p,n),i=Math.floor(u/3.2),e=u/3.2-i,l=Math.floor((v+hash(i,1)*30)/22),j=(v+hash(i,1)*30)/22-l;if(e<.05||j<.012)return [.03,.018,.01];return mul([.3,.17,.085],.65+.45*hash(i,l,7)+.35*smooth(u*2.5,v*.22,i));},
 paper:(p,n)=>{const [u,v]=uv(p,n);if(v>-9.5){const e=((u%8)+8)%8;return v>-9||v>-1.2||e<.5||e>7.5||Math.abs(v+8.2)<.3?mul([.2,.105,.05],.8+.4*smooth(u*2,v*.5)):mul([.26,.14,.07],.75+.4*smooth(u*.4,v*2.4));}const a=((u+(Math.floor(v/5)&1)*2.5)%5+5)%5-2.5,b=((v%5)+5)%5-2.5,d=Math.abs(a)+Math.abs(b);return mul(d<.9||Math.abs(d-1.7)<.22?[.27,.24,.12]:[.085,.15,.11],.85+.25*smooth(u*.3,v*.3));},
 books:(p,n)=>{const [u,v]=uv(p,n),row=Math.floor(-v/5.2),h=-v-row*5.2;if(h<.55||h>5.05)return mul([.22,.115,.05],.9);let i=Math.floor(u/.85+hash(row,9)*7),e=(u/.85+hash(row,9)*7)-i;const top=3+hash(i,row,4)*1.7;if(h>top||hash(i,row,8)<.05)return [.015,.01,.008];const C=[[.36,.07,.05],[.08,.17,.1],[.1,.12,.27],[.36,.24,.09],[.22,.1,.05],[.3,.27,.2],[.17,.05,.1]][Math.floor(hash(i,row,2)*7)];return mul(C,(e<.12||e>.9?.35:1)*(Math.abs(h-top*.75)<.13||Math.abs(h-1.2)<.1?1.9:1)*(.8+.4*hash(i,row,6)));},
 rug:(p)=>{const u=(p[0]-41)/16,v=(p[2]-31)/11,m=Math.max(Math.abs(u),Math.abs(v)),q=Math.hypot(u*1.2,v*1.2),t=.85+.3*hash(Math.floor(p[0]*3),Math.floor(p[2]*3));if(m>.93)return mul([.3,.22,.1],t);if(m>.8)return mul([.12,.04,.04],t);if(m>.74)return mul([.36,.27,.12],t);if(q<.32||Math.abs(q-.55)<.05)return mul([.36,.26,.11],t);const s=Math.sin(u*14)*Math.sin(v*10);return mul(s>.45?[.33,.2,.09]:[.27,.045,.04],t);},
 stone:(p,n)=>{const [u,v]=uv(p,n),r=Math.floor(v/4.2),x=u+(r&1)*3.6+hash(r,3)*1.5,i=Math.floor(x/7.2),e=x-i*7.2,h=v-r*4.2;if(e<.28||h<.28)return [.045,.043,.045];return mul([.23,.215,.2],.55+.45*hash(i,r,1)+.45*smooth(u*1.3,v*1.3,2)+.2*smooth(u*4,v*4,4));},
 flags:(p,n)=>{const r=Math.floor(p[2]/7.5),x=p[0]+hash(r,5)*8,i=Math.floor(x/9),e=x-i*9,h=p[2]-r*7.5;if(e<.3||h<.3)return [.035,.034,.036];return mul([.19,.18,.175],.6+.45*hash(i,r,11)+.4*smooth(p[0]*.9,p[2]*.9,12)+.2*smooth(p[0]*4,p[2]*4,13));},
 barrel:(p,n,o)=>{const a=Math.atan2(p[2]-o.z,p[0]-o.x)*o.r,h=-p[1];if(n[1]<-.5){const e=((p[0]%2)+2)%2;return e<.12?[.04,.02,.01]:mul([.27,.15,.07],.8+.4*smooth(p[0],p[2]*3));}if(Math.abs(h-2)<.45||Math.abs(h-9.3)<.45||Math.abs(h-5.7)<.35)return [.09,.09,.1];const e=((a/1.7)%1+1)%1;return e<.1?[.05,.025,.012]:mul([.3,.165,.075],.75+.4*smooth(a*3,h*.4));},
 crate:(p,n)=>{const [u,v]=uv(p,n),e=((v%2.5)+2.5)%2.5;return e<.2?[.05,.03,.015]:mul([.33,.21,.1],.7+.5*smooth(u*.5,v*3)+.15*hash(Math.floor(v/2.5),1));},
 rack:(p,n)=>{const [u,v]=uv(p,n),a=((u%3)+3)%3-1.5,b=((v%3)+3)%3-1.5,d=Math.hypot(a,b);if(Math.abs(a)>1.32||Math.abs(b)>1.32)return [.2,.11,.05];const k=hash(Math.floor(u/3),Math.floor(v/3),3);return d<.95&&k<.75?(d<.35?[.3,.2,.12]:k<.3?[.03,.1,.05]:[.14,.03,.035]):[.012,.01,.01];},
 plaster:(p,n)=>{const [u,v]=uv(p,n);return mul([.17,.155,.135],.8+.4*smooth(u*.4,v*.4,9));}
};
const M={planks:{c:TEX.planks},paper:{c:TEX.paper},books:{c:TEX.books},rug:{c:TEX.rug},stone:{c:TEX.stone},flags:{c:TEX.flags},barrel:{c:TEX.barrel},crate:{c:TEX.crate},rack:{c:TEX.rack},plaster:{c:TEX.plaster},
 oak:{c:wood([.26,.135,.06])},dark:{c:wood([.15,.075,.035])},leather:{c:(p,n)=>mul([.3,.075,.05],.8+.35*smooth(p[0]*1.5,p[1]*1.5+p[2]*1.5,2))},brass:{c:()=>[.42,.3,.1]},iron:{c:()=>[.07,.07,.08]},soot:{c:()=>[.02,.016,.014]},marble:{c:(p,n)=>{const [u,v]=uv(p,n);return mul([.42,.4,.37],.65+.5*smooth(u*.7+2*smooth(u*.3,v*.3),v*.7,8));}},globe:{c:(p,n)=>smooth(n[0]*3+9,n[1]*3+n[2]*2+9,6)>.5?[.3,.25,.12]:[.07,.13,.2]},paperwhite:{c:()=>[.55,.5,.4]},
 fire:{glow:[4.2,1.6,.35],c:(p)=>[1,1,1],fn:p=>{const h=-p[1]-1,k=Math.max(0,1-h/(4.5+3*smooth(p[2]*1.1,3,5)));return k>.55?[5,3.2,1]:k>.2?[4,1.4,.25]:[.6,.12,.03];}},lamp:{glow:[3.6,2.8,1.5]},shade:{glow:[.5,1.1,.55]},night:{fn:p=>{const u=((p[0]-40)%4+4)%4,v=((-p[1]-9)%5+5)%5;if(u<.35||v<.35)return [.02,.02,.03];const m=Math.hypot(p[0]-49,p[1]+20);return m<1.6?[2,2.1,2.2]:[.16,.24,.42];},glow:[.2,.3,.5]},water:{c:()=>[.02,.025,.03],mirror:.55}};
const box=(x0,y0,z0,x1,y1,z1,m,id=0)=>({k:'box',lo:[x0,y0,z0],hi:[x1,y1,z1],m:M[m],id}),cyl=(x,z,r,y0,y1,m,id=0)=>({k:'cyl',x,z,r,y0,y1,m:M[m],id}),ball=(x,y,z,r,m,id=0)=>({k:'ball',o:[x,y,z],r,m:M[m],id});
/* obstacles: x0,z0,x1,z1 of the furniture, ids of its bodies count from one in the same order; solid: where nobody can walk */
const ROOMS=[
 {name:'KNIHOVNA',size:[80,60],height:30,walls:'paper',floor:'planks',start:[[30,30],[52,32]],lamp:[6,-7,30],
  solid:[[0,52,80,60],[0,0,11,60],[55,0,80,19],[0,0,26,16],[37.5,11,42.5,16],[63,40.5,69,46.5],[0,19,7,41]],
  obstacles:[[3,53,35,60],[57,53,79,60],[55,7,75,19],[14,5,26,16],[37.5,11,42.5,16],[63,40.5,69,46.5],[0,19,7,41]],
  bodies:[box(3,-26,54,35,0,60,'books',1),box(2.4,-27.2,53.4,35.6,-26,60,'oak',1),box(2.4,-26,53.6,3.4,0,60,'oak',1),box(34.6,-26,53.6,35.6,0,60,'oak',1),box(57,-26,54,79,0,60,'books',2),box(56.4,-27.2,53.4,79.6,-26,60,'oak',2),box(56.4,-26,53.6,57.4,0,60,'oak',2),
   box(39,-25.5,59.2,53,-24.6,60,'oak'),box(39,-8.9,58.4,53,-8,60,'oak'),box(39,-25,59.3,40,-8.5,60,'oak'),box(52,-25,59.3,53,-8.5,60,'oak'),box(40,-24.6,59.7,52,-8.9,60,'night'),
   box(36.2,-26,58.8,39.2,-3,59.8,'leather'),box(52.8,-26,58.8,55.8,-3,59.8,'leather'),
   box(55,-8,7,75,-7,19,'oak',3),box(56,-7,8,60.5,0,18,'dark',3),box(69.5,-7,8,74,0,18,'dark',3),box(63,-8.25,10,68,-8,14,'paperwhite',3),box(57,-8.6,14.5,60,-8,17.5,'leather',3),box(57.4,-9.1,14.8,59.8,-8.6,17.2,'brass',3),cyl(71.5,15.5,.5,-11.4,-8,'brass',3),cyl(71.5,15.5,1.2,-8.4,-8,'brass',3),ball(71.5,-12.2,15.5,1.9,'shade',3),
   box(14,-4.6,6,26,-1,16,'leather',4),box(14,-11.5,5,26,-1,7.6,'leather',4),box(14,-7,6,16.4,-1,16,'leather',4),box(23.6,-7,6,26,-1,16,'leather',4),box(14.5,-1,6.5,15.5,0,15.5,'dark',4),box(24.5,-1,6.5,25.5,0,15.5,'dark',4),
   box(38,-30,11.5,42,0,15.5,'dark',5),box(37.5,-1.6,11,42.5,0,16,'dark',5),box(37.5,-30,11,42.5,-28.2,16,'dark',5),
   cyl(66,43.5,.6,-6,0,'brass',6),cyl(66,43.5,2.6,-.7,0,'dark',6),ball(66,-9.2,43.5,3.3,'globe',6),
   box(0,-12,19,5,0,24.5,'marble',7),box(0,-12,35.5,5,0,41,'marble',7),box(0,-14.5,18,6.4,-12,42,'marble',7),box(0,-30,22,3.6,-14.5,38,'plaster',7),box(0,-12,24.5,.6,0,35.5,'soot',7),box(1,-7.4,26,1.6,-.6,34,'fire',7),box(1.6,-1.6,26,3.4,-.6,34,'dark',7),box(4.6,-3.6,25,5,-.4,35,'iron',7),
   box(79,-21.5,23,80,0,34,'dark'),box(78.7,-20.5,24,79.4,0,33,'oak'),ball(78.3,-9.5,25.2,.55,'brass'),box(25,-.12,20,57,0,42,'rug'),
   box(79.2,-22,5,79.8,-13,16,'brass'),box(79,-21.2,5.8,79.7,-13.8,15.2,'globe'),box(0,-24,46,.6,-15,55,'brass'),box(.3,-23.2,46.8,.8,-15.8,54.2,'leather')],
  lights:[{o:[4.4,-4.5,30],r:1.8,i:[520,215,62]},{o:[71.5,-13.4,15.5],r:1.2,i:[300,275,150]},{o:[46,-17,56],r:3.5,i:[70,105,175]},{o:[44,-27,30],r:2.5,i:[330,250,150]}],ambient:[.016,.018,.026],
  cameras:[{eye:[75,-26,3],at:[33,-1,35]},{eye:[5,-23,48],at:[50,-3,24]},{eye:[10,-20.5,1.5],at:[43,-4,34]}]},
 {name:'SKLEP',size:[72,60],height:30,walls:'stone',floor:'flags',start:[[26,34],[46,26]],lamp:[36,-21,30],
  solid:[[21,15,28,22],[45,39,52,46],[0,38,26,60],[54,0,72,17],[66,22,72,60],[0,0,18,12],[26,55,72,60]],
  obstacles:[[21,15,28,22],[45,39,52,46],[2,38,26,60],[56,3,69,17],[66,24,72,48],[8,3,18,11]],
  bodies:[box(22,-30,16,27,0,21,'stone',1),box(21,-2.4,15,28,0,22,'stone',1),box(21,-30,15,28,-27,22,'stone',1),box(46,-30,40,51,0,45,'stone',2),box(45,-2.4,39,52,0,46,'stone',2),box(45,-30,39,52,-27,46,'stone',2),
   cyl(8,54,4.6,-11.5,0,'barrel',3),cyl(18,54.5,4.6,-11.5,0,'barrel',3),cyl(8,44,4.6,-11.5,0,'barrel',3),cyl(20,45,3.8,-9.5,0,'barrel',3),cyl(12.5,50,4.4,-23,-11.5,'barrel',3),
   box(57,-10,4,68,0,15,'crate',4),box(59,-17,6,66,-10,13,'crate',4),box(56,-5,11,61,0,17,'crate',4),box(67,-22,24,72,0,48,'rack',5),box(66.6,-23,23.5,72,-22,48.5,'oak',5),
   box(8,-6.4,3,18,-5.6,11,'oak',6),box(8.6,-5.6,3.6,9.8,0,10.4,'dark',6),box(16.2,-5.6,3.6,17.4,0,10.4,'dark',6),cyl(12,7,.55,-8.6,-6.4,'paperwhite',6),ball(12,-9.1,7,.5,'lamp',6),cyl(15,8,.8,-9.4,-6.4,'soot',6),
   cyl(36,30,.12,-30,-22.6,'iron'),box(34.6,-22.8,28.6,37.4,-22.2,31.4,'iron'),box(34.6,-18.8,28.6,37.4,-18.4,31.4,'iron'),ball(36,-20.5,30,1.1,'lamp'),box(34.6,-22.4,28.6,34.9,-18.4,28.9,'iron'),box(37.1,-22.4,28.6,37.4,-18.4,28.9,'iron'),box(34.6,-22.4,31.1,34.9,-18.4,31.4,'iron'),box(37.1,-22.4,31.1,37.4,-18.4,31.4,'iron'),
   box(30,-3,56,42,0,60,'stone'),box(31,-22,59,41,-3,60,'dark'),box(33,-9.5,58.6,34,-8.5,59.2,'brass'),box(28.6,-24.4,58.7,43.4,-22,60,'stone'),
   box(38,-.06,10,52,0,20,'iron'),...Array.from({length:7},(_,i)=>box(38.7+i*1.9,-.1,10.6,39.7+i*1.9,.0,19.4,'soot')),{k:'pool',x:24,z:31,a:8,b:4.2,m:M.water,id:0},
   box(0,-20,27,1.2,-19,29,'iron'),box(0,-30,9,72,-27,12,'stone'),box(0,-30,48,72,-27,51,'stone')],
  lights:[{o:[36,-20.5,30],r:1.4,i:[620,430,190]},{o:[12,-10,7],r:.8,i:[120,82,34]},{o:[36,-17,56],r:3,i:[26,52,72]}],ambient:[.012,.017,.021],
  cameras:[{eye:[64,-26,20],at:[27,-1,36]},{eye:[3,-25,29],at:[44,-1,26]},{eye:[40,-10.5,2],at:[33,-7,40]}]}
];
/* ---- rays */
function hitBox(o,d,b,best){let t0=1e-3,t1=best,a=-1;for(let i=0;i<3;i++){const v=1/d[i];let p=(b.lo[i]-o[i])*v,q=(b.hi[i]-o[i])*v;if(p>q){const s=p;p=q;q=s;}if(p>t0){t0=p;a=i;}if(q<t1)t1=q;if(t0>t1)return null;}if(a<0)return null;const n=[0,0,0];n[a]=d[a]>0?-1:1;return {t:t0,n};}
function hitCyl(o,d,c,best){let r=null;const ox=o[0]-c.x,oz=o[2]-c.z,A=d[0]*d[0]+d[2]*d[2],B=ox*d[0]+oz*d[2],C=ox*ox+oz*oz-c.r*c.r,D=B*B-A*C;if(D>0&&A>1e-9){const t=(-B-Math.sqrt(D))/A,y=o[1]+t*d[1];if(t>1e-3&&t<best&&y>c.y0&&y<c.y1){best=t;r={t,n:[(ox+t*d[0])/c.r,0,(oz+t*d[2])/c.r]};}}for(const y of [c.y0,c.y1]){const t=(y-o[1])/d[1];if(t>1e-3&&t<best&&(ox+t*d[0])**2+(oz+t*d[2])**2<c.r*c.r){best=t;r={t,n:[0,d[1]>0?-1:1,0]};}}return r;}
function trace(R,o,d,far=1e9){
 let best=far,h=null;
 for(const b of R.bodies){let q=null;if(b.k==='box')q=hitBox(o,d,b,best);else if(b.k==='cyl')q=hitCyl(o,d,b,best);else if(b.k==='ball'){const v=add(o,b.o,-1),B=dot(v,d),D=B*B-dot(v,v)+b.r*b.r;if(D>0){const t=-B-Math.sqrt(D);if(t>1e-3&&t<best)q={t,n:mul(add(v,d,t),1/b.r)};}}else{const t=(-.03-o[1])/d[1];if(t>1e-3&&t<best&&d[1]>0){const x=(o[0]+t*d[0]-b.x)/b.a,z=(o[2]+t*d[2]-b.z)/b.b;if(x*x+z*z<1+.35*(smooth(x*2+5,z*2+5,4)-.5))q={t,n:[0,-1,0]};}}if(q&&q.t<best){best=q.t;h={t:q.t,n:q.n,b,m:b.m};}}
 const S=[R.size[0],0,R.size[1]];for(const [i,at,n,m] of [[1,0,[0,-1,0],M[R.floor]],[1,-R.height,[0,1,0],M.plaster],[0,0,[1,0,0],M[R.walls]],[0,S[0],[-1,0,0],M[R.walls]],[2,0,[0,0,1],M[R.walls]],[2,S[2],[0,0,-1],M[R.walls]]]){if(dot(n,d)>=0)continue;const t=(at-o[i])/d[i];if(t>1e-3&&t<best){best=t;h={t,n,b:null,m};}}
 return h;
}
const blocked=(R,o,d,far)=>{for(const b of R.bodies){if(b.m.glow||b.k==='pool')continue;let q=null;if(b.k==='box')q=hitBox(o,d,b,far);else if(b.k==='cyl')q=hitCyl(o,d,b,far);else{const v=add(o,b.o,-1),B=dot(v,d),D=B*B-dot(v,v)+b.r*b.r;if(D>0){const t=-B-Math.sqrt(D);if(t>1e-3&&t<far)return true;}}if(q)return true;}return false;};
let rs=1;const rand=()=>{rs^=rs<<13;rs^=rs>>>17;rs^=rs<<5;return (rs>>>0)/4294967296;};
const ballpoint=()=>{for(;;){const v=[rand()*2-1,rand()*2-1,rand()*2-1];if(dot(v,v)<1)return v;}};
function direct(R,p,n){let c=[0,0,0];for(const l of R.lights){const v=add(add(l.o,ballpoint(),l.r),p,-1),d2=dot(v,v),d=Math.sqrt(d2),u=mul(v,1/d),k=dot(n,u);if(k<=0||blocked(R,p,u,d-l.r))continue;c=add(c,l.i,k/(d2+12));}return c;}
function radiance(R,o,d,depth){
 const h=trace(R,o,d);if(!h)return [[0,0,0],0,1e9];const p=add(o,d,h.t),id=h.b?h.b.id:0;if(h.m.glow)return [h.m.fn?h.m.fn(p):h.m.glow,id,h.t];
 const c=h.m.c(p,h.n,h.b),q=add(p,h.n,.02);let e=add(direct(R,q,h.n),R.ambient);
 if(depth<2){const g=unit(add(h.n,ballpoint(),.999)),z=radiance(R,q,g,depth+1)[0];e=add(e,[Math.min(z[0],3),Math.min(z[1],3),Math.min(z[2],3)],.9);}
 let out=[c[0]*e[0],c[1]*e[1],c[2]*e[2]];if(h.m.mirror&&depth<2){const r=add(d,h.n,-2*dot(d,h.n));out=add(out,radiance(R,q,r,depth+1)[0],h.m.mirror);}
 return [out,id,h.t];
}
/* one picture: linear colour, which body is in front, distance */
function render(R,cam,spp){
 const {r,d,f}=basis(cam),rgb=new Float32Array(W*H*3),ids=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){rs=(y*W+x+1)*2654435761|1;const votes=new Uint16Array(16),i=y*W+x;const side=Math.sqrt(spp)|0;for(let s=0;s<side*side;s++){const X=(x+((s%side)+rand())/side-W/2)/FOCAL,Y=(y+(Math.floor(s/side)+rand())/side-H/2)/FOCAL,v=unit(add(add(f,r,X),d,Y)),[c,id]=radiance(R,cam.eye,v,0);votes[id]++;for(let k=0;k<3;k++)rgb[i*3+k]+=Math.min(c[k],6)/(side*side);}let b=0;for(let k=1;k<16;k++)if(votes[k]>votes[b])b=k;ids[i]=b;}
 return {rgb,ids};
}
module.exports={ROOMS,W,H,FOCAL,basis,render,unit,dot,add,cross,trace,blocked,M};
if(require.main===module){
 const {Worker,isMainThread,workerData,parentPort}=require('worker_threads');const spp=+process.argv[2]||64,only=process.argv[3];const jobs=ROOMS.flatMap((R,a)=>R.cameras.map((_,b)=>[a,b])).filter(([a,b])=>!only||only===a+''+b);
 const out=[];let run=0;const next=()=>{if(!jobs.length){if(!run)done();return;}const [a,b]=jobs.shift();run++;const w=new Worker(`const {parentPort,workerData}=require('worker_threads'),S=require(${JSON.stringify(__filename)});const q=S.render(S.ROOMS[workerData[0]],S.ROOMS[workerData[0]].cameras[workerData[1]],workerData[2]);parentPort.postMessage(q);`,{eval:true,workerData:[a,b,spp]});w.on('message',q=>{out.push([a,b,q]);run--;console.log('hotovo',a,b);next();});w.on('error',e=>{throw e;});};
 function done(){ // colours with gamma in 8 bits, then the ids
  out.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);const parts=[];for(const [,,q] of out){const c=Buffer.alloc(W*H*3);for(let i=0;i<c.length;i++){const v=q.rgb[i]*1.45;c[i]=Math.round(255*Math.min(1,(v*v/(v+.06)/(1+v*.45)*1.06))**(1/2.2));}parts.push(c,Buffer.from(q.ids));}fs.writeFileSync(only?'/tmp/room'+only+'.bin':path.join(__dirname,'rooms.bin.gz'),only?Buffer.concat(parts):zlib.gzipSync(Buffer.concat(parts),{level:9}));}
 next();next();
}
