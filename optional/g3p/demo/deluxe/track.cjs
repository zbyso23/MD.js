'use strict';
/* SERPENTINE DELUXE: the show track. A closed line in space (loop, bridge, corkscrew, jump, banked turn) cut into pieces of the same length; every piece is
 * a stored list of triangles, and for every place of the camera the order of the pieces is known in advance. World: x right, y down, z ahead, metres.
 * Everything is original. GPL-3.0-only. */
const {w16,packet,car}=require('../serpentina/data.cjs');
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);},mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),ease=t=>t*t*(3-2*t);
/* colours: 0 black, 1 sky, 2 dark green, 3 light green, 5 road, 6 grey, 7 white, 9 dark red, 10 red, 11 yellow, 13 dark blue, 14 blue, 15 orange; 4, 8, 12 are free, 4 is the key */
const M={sky:1,ground:2,patch:3,road:4,road2:5,white:6,red:7,black:8,grey:9,post:10,tree:11,leaf:12,trunk:13,yellow:14,blue:15,car:16,car2:24,car3:32,car4:40,glass:48,tyre:56,hill:64,hill2:65,cloud:66,roadside:67,shade:68,border:69};
const MATERIALS=[[1,1,1],[2,3,3],[3,3,2],[4,5,5],[5,5,6],[6,7,7],[7,10,10],[8,0,0],[9,6,6],[10,6,5],[11,2,2],[12,2,3],[13,9,9],[14,11,11],[15,14,14],[64,13,14],[65,2,13],[66,7,7],[67,9,9],[68,0,0],[69,13,13]];
const RAMPS=[[16,[[0,9],[9,9],[9,10],[10,10],[10,10],[10,15],[15,15],[15,11]]],[24,[[0,13],[13,13],[13,13],[13,14],[14,14],[14,14],[14,7],[14,7]]],[32,[[9,15],[9,15],[15,15],[15,11],[11,11],[11,11],[11,7],[11,7]]],[40,[[0,6],[6,6],[6,6],[6,7],[6,7],[7,7],[7,7],[7,7]]],[48,[[0,0],[0,13],[0,13],[13,13],[13,13],[13,14],[13,14],[14,7]]],[56,[[0,0],[0,0],[0,0],[0,0],[0,5],[0,5],[0,5],[5,5]]]];
const PAINTS=[...RAMPS.slice(0,4).map(r=>r[1]),[[0,2],[2,2],[2,2],[2,3],[3,3],[3,3],[3,11],[3,11]],[[0,0],[0,0],[0,5],[0,5],[5,5],[5,6],[5,6],[6,7]],[[9,9],[9,15],[15,15],[15,15],[15,15],[15,11],[15,11],[11,11]],[[0,9],[9,13],[9,13],[13,10],[10,14],[10,14],[10,7],[10,7]]];
const STEP=5,HALF=5.4,LANE=4.7,R_LOOP=12,R_CORK=6.5;
/* ---- the line: [x, height, z] */
/* a number between two points is the slope of a jump: the road ends there, the line goes on as the flight of a car at the right speed */
const LAPA=[[11,0,130],[11,0,137],[11,1.3,149],[11,0,162],[11,1.3,175],[11,0,188],[11,0,200],[24,0,234],[60,0,252],[96,0,234],[108,0,196],[108,0,128],[108,0,118],[108,1.2,108],[108,4.2,98],[108,5.6,93.5],.32,[108,5.6,63.5],[108,4.2,59],[108,1.2,49],[108,0,38],[108,0,12],[98,0,-20],[68,0,-40],[56,0,-42]],
 LAPB=[[-4,0,-42],[-20,0,-42],[-56,0,-32],[-78,1,0],[-72,4.5,38],[-46,7,62],[-34,7.6,64],[-24,9,64],[-14,11.6,64],.28,[14,11.6,64],[24,9,64],[36,7,62],[55,5,44],[58,2.5,12],[46,.6,-12],[24,0,-21],[6,0,-12],[0,0,8],[0,0,30],[0,0,130]];
const spline=(p,first,last)=>{const q=[add(p[1],first,-2*Math.hypot(...add(p[1],p[0],-1))),...p,add(p[p.length-2],last,2*Math.hypot(...add(p[p.length-1],p[p.length-2],-1)))],out=[];for(let i=1;i<q.length-2;i++){const [a,b,c,d]=[q[i-1],q[i],q[i+1],q[i+2]],T=(u,v)=>Math.hypot(...add(v,u,-1))**.5,t0=T(a,b),t1=T(b,c),t2=T(c,d),m1=add(add(add(b,a,-1).map(v=>v/t0),add(c,a,-1).map(v=>v/(t0+t1)),-1),add(c,b,-1).map(v=>v/t1)).map(v=>v*t1),m2=add(add(add(c,b,-1).map(v=>v/t1),add(d,b,-1).map(v=>v/(t1+t2)),-1),add(d,c,-1).map(v=>v/t2)).map(v=>v*t1);for(let k=0;k<60;k++){const t=k/60,h=t*t*t;out.push(b.map((_,j)=>(2*h-3*t*t+1)*b[j]+(h-2*t*t+t)*m1[j]+(-2*h+3*t*t)*c[j]+(h-t*t)*m2[j]));}}out.push(p[p.length-1]);return out;};
function build(){
 const flip=p=>[p[0],-p[1],p[2]],fine=[],push=(p,up,kind)=>fine.push({p,up,kind}),Y=[0,-1,0];
 const road=(list,first,last)=>{const parts=[[]],gaps=[];for(const q of list)if(typeof q==='number'){gaps.push(q);parts.push([]);}else parts[parts.length-1].push(flip(q));
  parts.forEach((p,n)=>{const before=n?parts[n-1]:null,after=parts[n+1],way=(a,b,k)=>{const v=unit([b[0]-a[0],0,b[2]-a[2]]);return unit([v[0],k,v[2]]);};if(before){const a=before[before.length-1],b=p[0],D=Math.hypot(b[0]-a[0],b[2]-a[2]),k=gaps[n-1];for(let i=1;i<80;i++){const t=i/80;push([a[0]+(b[0]-a[0])*t,a[1]-k*t*(1-t)*D,a[2]+(b[2]-a[2])*t],null,'gap');}}
   for(const q of spline(p,before?way(before[before.length-1],p[0],gaps[n-1]):first,after?way(p[p.length-1],after[0],-gaps[n]):last))push(q,null,'road');});};
 road(LAPA,[0,0,1],[-1,0,0]);
 /* corkscrew: a full turn around an axis above the road */
 {const A=flip(LAPA[LAPA.length-1]),E=flip(LAPB[0]);for(let k=1;k<240;k++){const t=k/240,h=ease(t)*.6+t*.4,o=h*2*Math.PI,c=[A[0]+(E[0]-A[0])*t,A[1]-R_CORK,A[2]];push(add(c,[0,Math.cos(o)*R_CORK,-Math.sin(o)*R_CORK]),[0,-Math.cos(o),Math.sin(o)],'rail');}}
 road(LAPB,[-1,0,0],[0,0,1]);
 for(let k=1;k<300;k++){const t=k/300,o=t*2*Math.PI,x=11*ease(t);push([x,-R_LOOP+Math.cos(o)*R_LOOP,130+Math.sin(o)*R_LOOP],[0,-Math.cos(o),-Math.sin(o)],'loop');}
 return cut(fine);
}
/* the same distance between points; the start stands in the straight before the loop; axes, banked turns and bends of the pieces */
function cut(fine,start=[0,22]){
 const Y=[0,-1,0],at=[0];for(let i=1;i<=fine.length;i++)at.push(at[i-1]+Math.hypot(...add(fine[i%fine.length].p,fine[i-1].p,-1)));const total=at[fine.length],N=Math.round(total/STEP),L=total/N,P=[];let j=0;const raw=[];
 for(let i=0;i<N;i++){const s=i*L;while(at[j+1]<=s)j++;const t=(s-at[j])/(at[j+1]-at[j]),a=fine[j],b=fine[(j+1)%fine.length];raw.push({p:mix(a.p,b.p,t),up:a.up&&b.up?unit(mix(a.up,b.up,t)):null,kind:a.kind});}
 const origin=raw.reduce((q,r,i)=>Math.hypot(r.p[0]-start[0],r.p[2]-start[1])+Math.abs(r.p[1])*9<Math.hypot(raw[q].p[0]-start[0],raw[q].p[2]-start[1])+Math.abs(raw[q].p[1])*9?i:q,0),S=raw.map((_,i)=>raw[(i+origin)%N]),n=i=>(i%N+N)%N;
 /* banked turns: the faster the turn the more; the inner edge stays above the ground */
 let bank=S.map((s,i)=>{if(s.up)return 0;const a=unit(add(S[i].p,S[n(i-1)].p,-1)),b=unit(add(S[n(i+1)].p,S[i].p,-1)),k=Math.asin(Math.max(-1,Math.min(1,a[2]*b[0]-a[0]*b[2])))/L;return Math.max(-.62,Math.min(.62,k*22));});for(let r=0;r<5;r++)bank=bank.map((v,i)=>S[i].up?0:(bank[n(i-1)]+2*v+bank[n(i+1)])/4);
 S.forEach((s,i)=>{if(!s.up)s.p=add(s.p,[0,-Math.abs(Math.sin(bank[i]))*HALF,0]);});
 S.forEach((s,i)=>{s.f=unit(add(S[n(i+1)].p,S[n(i-1)].p,-1));const up=s.up||Y,r=unit(cross(up.map(v=>-v),s.f));s.d=cross(s.f,r);s.r=add(r.map(v=>v*Math.cos(bank[i])),s.d,Math.sin(bank[i]));s.d=cross(s.f,s.r);s.high=-s.p[1];});
 /* curvature for the rules: along the normal (the floor pushes up: positive in a loop) and to the right */
 S.forEach((s,i)=>{const c=add(add(S[n(i+1)].p,s.p,-2),S[n(i-1)].p).map(v=>v/L/L);s.kn=-dot(c,s.d);s.kl=dot(c,s.r);});
 for(let r=0;r<2;r++){const k=S.map((s,i)=>(S[n(i-1)].kl+2*s.kl+S[n(i+1)].kl)/4);S.forEach((s,i)=>{s.kl=Math.max(-.042,Math.min(.042,k[i]));});}
 return {S,N,L};
}
/* ---- pieces as packets; corners from the beginning of the piece, the axes are those of the world */
const tri=(o,p,m)=>packet(0x22,...p.flatMap(v=>v.flatMap((c,i)=>w16(Math.round(c*256)-o[i]))),m),quad=(o,a,b,c,d,m)=>[...tri(o,[a,b,c],m),...tri(o,[a,c,d],m)];
function pieces(T){
 const {S,N}=T,n=i=>(i%N+N)%N,q8=p=>p.map(v=>Math.round(v*256)),at=(s,x,h=0)=>add(add(s.p,s.r,x),s.d,-h);let r=77;const rnd=m=>{r=r*16807%2147483647;return r%m;};
 const clear=(p,i,d)=>S.every((s,k)=>Math.abs(s.p[1])>7&&false||Math.hypot(s.p[0]-p[0],s.p[2]-p[2])>d);
 return S.map((s,i)=>{const u=S[n(i+1)],t={...u,p:add(u.p,u.f,s.kind==='gap'||u.kind==='gap'?0:.14)},o=q8(s.p),out=[],floor=[],gap=s.kind==='gap',rail=!gap&&(s.kind!=='road'||s.high>2.2||t.high>2.2||Math.abs(s.r[1])>.33);
  if(!gap){
   if(!rail)for(const k of [-1,1])out.push(...quad(o,at(s,k*HALF),at(t,k*HALF),at(t,k*LANE),at(s,k*LANE),i&1?M.red:M.white));
   if(i===4)for(let y=0;y<2;y++)for(let x=0;x<6;x++){const w=(rail?HALF:LANE)/3,a=mix(s.p,t.p,y/2),b=mix(s.p,t.p,(y+1)/2);out.push(...quad(o,add(a,s.r,x*w-3*w),add(b,s.r,x*w-3*w),add(b,s.r,x*w-2*w),add(a,s.r,x*w-2*w),x+y&1?M.white:M.black));}
   else{const w=rail?HALF:LANE;out.push(...quad(o,at(s,-w),at(t,-w),at(t,w),at(s,w),(s.kind==='loop'||s.kind==='rail')&&i&1?M.road2:M.road));if(i&1)out.push(...quad(o,at(s,-.18),at(t,-.18),at(t,.18),at(s,.18),s.kind==='road'?M.white:M.yellow));}
   if(rail)for(const k of [-1,1])out.push(...quad(o,at(s,k*HALF),at(t,k*HALF),at(t,k*HALF,.8),at(s,k*HALF,.8),i&1?M.red:M.white));
   if(s.kind==='road'&&s.high>2.4&&i%3===0&&S.every(q=>q.high>2||Math.abs(q.p[0]-s.p[0])>9.5||Math.abs(q.p[2]-s.p[2])>7||q===s))for(const k of [-1,1]){const a=at(s,k*3.6);out.push(...quad(o,a,[a[0],0,a[2]],[a[0]+s.f[0]*.9,0,a[2]+s.f[2]*.9],add(a,s.f,.9),M.post));}
   if((s.kind==='loop')&&s.high>10&&s.high<16&&t.p[1]>s.p[1]){for(const k of [-1,1]){const a=at(s,k*HALF);out.push(...quad(o,a,[a[0],0,a[2]],[a[0],0,a[2]+.8],add(a,[0,0,.8]),M.post));}}
  }
  if(i===4)for(const [y0,y1,m] of [[5.4,7,M.red]]){for(const k of [-1,1])out.push(...quad(o,at(s,k*6.2),at(s,k*6.2,7),at(s,k*5.7,7),at(s,k*5.7),M.grey));out.push(...quad(o,at(s,-6.2,y0),at(s,-6.2,y1),at(s,6.2,y1),at(s,6.2,y0),m));for(let x=0;x<6;x+=1)out.push(...quad(o,at(s,-6+x*2,y0+(x&1?.1:.8)),at(s,-6+x*2,y0+(x&1?.8:1.5)),at(s,-5+x*2,y0+(x&1?.8:1.5)),at(s,-5+x*2,y0+(x&1?.1:.8)),M.white));}
  /* arrows before the hairpin and the big turn */
  if(!rail&&!gap&&Math.abs(s.kl)>.022&&i%3===0){const k=s.kl>0?-1:1,x=k*7.4;out.push(...quad(o,at(s,x-1.4,.5),at(s,x-1.4,2.4),at(s,x+1.4,2.4),at(s,x+1.4,.5),M.yellow),...tri(o,[at(s,x+k*.9,.8),at(s,x+k*.9,2.1),at(s,x-k*.9,1.45)],M.black));}
  else if(!gap&&s.high<3)for(const k of rnd(2)?[-1]:[1,-1]){const d=10+rnd(9),p=add(s.p,unit([s.r[0],0,s.r[2]]),k*d);p[1]=0;if(!clear(p,i,8.5))continue;const h=5+rnd(4),w=1.6+rnd(9)/10,R=unit([s.r[0],0,s.r[2]]),e=(x,y)=>[p[0]+R[0]*x,-y,p[2]+R[2]*x];if(rnd(4))out.push(...tri(o,[e(-.3,0),e(0,2.2),e(.3,0)],M.trunk),...tri(o,[e(-w,1.3),e(0,h),e(w,1.3)],M.tree),...tri(o,[e(0,1.3),e(.15,h*.97),e(w*.95,1.3)],M.leaf));else out.push(...tri(o,[e(-1.7,0),e(-.4,1.7),e(1,0)],M.tree),...tri(o,[e(-.4,0),e(.9,1.3),e(1.9,0)],M.leaf));}
  if(i%2===0)for(const k of [-1,1]){const d=9+rnd(22),R=unit([s.r[0],0,s.r[2]]),F=unit([s.f[0],0,s.f[2]]),c=add([s.p[0],0,s.p[2]],R,k*d),w=2+rnd(4),l=2+rnd(4);floor.push(...tri(o,[add(c,R,-w),add(c,F,l),add(c,R,w)],M.patch),...tri(o,[add(c,R,-w),add(c,R,w),add(c,F,-l)],M.patch));}
  return {o,out,floor,gap,rail};});
}
/* a formula car: boxes with a wider and a narrower end, from the nose to the wing behind; every side has its light */
function formula(){
 const o=[],lit=(p,m,c)=>{let [a,b,d]=p;const n=cross(add(b,a,-1),add(d,a,-1)),l=Math.hypot(...n);if(l<1e-7)return;const mid=p.reduce((q,v)=>add(q,v,1/3),[0,0,0]),out=dot(n,add(mid,c,-1))>0?1:-1;if(out>0)[b,d]=[d,b];o.push(...packet(0x28,...[a,b,d].flatMap(v=>v.flatMap(q=>w16(q*256))),m,...n.map(v=>Math.round(v/l*out*127)&255)));};
 /* two ends: [z, left, right, top, bottom] */
 const block=(A,B,m,faces=[1,1,1,1,1])=>{const P=([z,l,r,t,b])=>[[l,t,z],[r,t,z],[r,b,z],[l,b,z]],a=P(A),b=P(B),c=add(a.reduce((q,v)=>add(q,v,.125),[0,0,0]),b.reduce((q,v)=>add(q,v,.125),[0,0,0])),four=(p,q,r,s)=>{lit([p,q,r],m,c);lit([p,r,s],m,c);};if(faces[0])four(...a);for(let i=0;i<4;i++)if(faces[i+1])four(a[i],a[(i+1)%4],b[(i+1)%4],b[i]);};
 const both=f=>{f(-1);f(1);},w=(k,x0,x1)=>k<0?[-x1,-x0]:[x0,x1];
 block([2.15,-.85,.85,-.2,-.1],[2.5,-.8,.8,-.17,-.1],M.car,[1,1,0,0,0]);
 both(k=>{const [l,r]=w(k,.62,.98);block([1.15,l,r,-.62,0],[1.75,l,r,-.62,0],M.tyre,[1,1,1,0,1]);});
 block([.9,-.26,.26,-.55,-.16],[2.45,-.1,.1,-.3,-.14],M.car,[1,1,1,0,1]);
 both(k=>{const [l,r]=w(k,.24,.78);block([-1.05,k<0?-.5:.2,k<0?-.2:.5,-.5,-.1],[.55,l,r,-.52,-.1],M.car,[1,1,1,0,1]);});
 block([-1.7,-.2,.2,-.5,-.12],[.95,-.3,.3,-.6,-.12],M.car,[1,1,1,0,1]);
 block([.02,-.15,.15,-.9,-.58],[.34,-.13,.13,-.86,-.58],M.glass,[1,1,1,0,1]);
 block([-1.35,-.07,.07,-.55,-.4],[0,-.17,.17,-1,-.5],M.car,[1,1,1,0,1]);
 both(k=>{const [l,r]=w(k,.52,.98);block([-1.85,l,r,-.68,0],[-1.15,l,r,-.68,0],M.tyre,[1,1,1,0,1]);});
 block([-2.15,-.3,.3,-.32,-.14],[-1.8,-.3,.3,-.36,-.14],M.tyre,[1,1,0,0,0]);
 both(k=>{const [l,r]=w(k,.7,.76);block([-2.25,l,r,-1.02,-.42],[-1.75,l,r,-1,-.42],M.car,[1,1,1,0,1]);});
 block([-2.2,-.7,.7,-1,-.86],[-1.8,-.7,.7,-.92,-.86],M.car,[1,1,0,1,0]);
 o.push(...packet(0x22,...[[-.08,-.3,-2.17],[.08,-.3,-2.17],[.08,-.18,-2.17]].flatMap(v=>v.flatMap(q=>w16(q*256))),M.red));
 return o;
}
/* the world far away: only directions, 100 m around the eye */
function backdrop(){
 const o=[0,0,0],out=[],W=(a,h,r=100)=>[Math.sin(a)*r,-h,Math.cos(a)*r],K=12,P=2*Math.PI;for(let i=0;i<K;i++)out.push(...tri(o,[W(i/K*P,-.4),W((i+1)/K*P,-.4),[0,100,0]],M.ground));
 const H=[9,14,6,11,16,8,5,12,18,9,7,13,10,6];H.forEach((h,i)=>{const a=(i+.2)/H.length*P,w=.2+(i%3)*.07;out.push(...tri(o,[W(a-w,-1),W(a,h),W(a+w,-1)],i&1?M.hill:M.hill2));});
 for(const [a,h,w] of [[.4,38,.16],[1.7,52,.12],[2.9,44,.2],[4.1,56,.13],[5.2,40,.17]])out.push(...tri(o,[W(a-w,h),W(a-w*.3,h+5),W(a+w*.5,h)],M.cloud),...tri(o,[W(a-w*.4,h),W(a+w*.35,h+7),W(a+w,h)],M.cloud));
 const q=(i,r)=>{const b=i/8*P;return [100*Math.sin(.95)+Math.cos(b)*r*Math.cos(.95),-62-Math.sin(b)*r,100*Math.cos(.95)-Math.cos(b)*r*Math.sin(.95)];};for(let i=1;i<7;i++)out.push(...tri(o,[q(0,8),q(i,8),q(i+1,8)],M.yellow));return out;
}
/* what the camera behind piece i sees, from the farthest */
function order(T,max=40){const {S,N}=T;return S.map((s,i)=>{const b=S[(i-1+N)%N],eye=add(b.p,s.d,-2.6);return S.map((q,k)=>{const c=add(q.p,S[(k+1)%N].p).map(v=>v/2),v=add(c,eye,-1),z=dot(v,s.f),x=dot(v,s.r),d=Math.hypot(...v);return {k,d,ok:d<118&&(d<14?z>-9:z>Math.abs(x)*.62-6)};}).filter(q=>q.ok).sort((a,b)=>a.d-b.d).slice(0,max).reverse().map(q=>q.k);});}
module.exports={cut,M,MATERIALS,RAMPS,PAINTS,STEP,HALF,LANE,build,pieces,backdrop,order,car,formula,packet,w16,add,dot,cross,unit,mix};
if(require.main===module){const T=build(),p=pieces(T),o=order(T);console.log('dílků',T.N,'délka',T.L.toFixed(3),'bajtů',p.reduce((s,q)=>s+q.out.length,0),'zem',p.reduce((s,q)=>s+q.floor.length,0),'pozadí',backdrop().length,'největší',Math.max(...p.map(q=>q.out.length)),'nejvíc vidět',Math.max(...o.map(q=>q.length)),'rozsah',[0,1,2].map(k=>T.S.reduce((a,s)=>[Math.min(a[0],s.p[k]|0),Math.max(a[1],s.p[k]|0)],[0,0]).join('..')).join(' '));console.log('kn',T.S.map(s=>(s.kn*100).toFixed(0)).join(' '));console.log('kl',T.S.map(s=>(s.kl*100).toFixed(0)).join(' '));console.log(T.S.map((s,i)=>s.kind[0]).join(''));}
