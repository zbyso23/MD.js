'use strict';
/* SERPENTINE DELUXE for the 8-bit machines: three rings with tricks. A ring is a circle with waves, tricks lift it, turn it round or take the road away (the
 * same rules as the generator of the 16-bit version, ../deluxe/gen.h); the walk is cut into pieces of 5 m. A piece has a few bytes: place, axes, bends, speed,
 * what stands beside it. The processor makes the triangles of the chosen track itself. GPL-3.0-only. */
const T=require('../deluxe/track.cjs'),{add,unit,dot}=T;
const TRACKS=[
 {name:'LOOP MEADOW',R:112,waves:[[2,13,4.5],[3,-7,5.5],[5,4,.4]],tricks:[['loop',61],['humps',209],['jump',325],['hill',538]]},
 {name:'CORK CANYON',R:112,waves:[[2,-19,5.3],[3,8,1.3],[4,11,1.8]],tricks:[['cork',68],['jump',242],['loop',412],['humps',553]]},
 {name:'NIGHT CIRCUS',R:120,waves:[[2,9,2.1],[3,8,3.8],[5,-8,6.1]],tricks:[['loop',52],['loop',162],['jump',272],['cork',456],['hill',603]]}];
const ease=t=>t*t*(3-2*t);
function walk(t){
 const at=a=>{let r=t.R;for(const [k,h,p] of t.waves)r+=h*Math.sin(k*a+p);return [Math.sin(a)*r,Math.cos(a)*r];},fine=[],E=.004;let a=0,m=0;
 while(a<2*Math.PI-1e-6){const [x0,z0]=at(a),p=at(a-E),q=at(a+E),l=Math.hypot(q[0]-p[0],q[1]-p[1]),fx=(q[0]-p[0])/l,fz=(q[1]-p[1])/l;let h=0,o=0,up=null,kind='road',turn=null;
  for(const [k,from] of t.tricks){const u=m-from;
   if(k==='loop'&&u>-40&&u<=40){o=u<=0?-5.7*ease((u+40)/40):5.7*ease((40-u)/40);if(Math.abs(u)<1e-6||Math.abs(u)<.25&&!t.done?.has(from))turn=from;}
   if(u<0)continue;
   if(k==='cork'&&u<=64){const e=u/64,w=(ease(e)*.6+e*.4)*2*Math.PI;h=6.5-6.5*Math.cos(w);o=-6.5*Math.sin(w);up=[Math.sin(w)*fz,-Math.cos(w),-Math.sin(w)*fx];kind='rail';}
   if(k==='jump'&&u<=96){const v=u>48?96-u:u,s=.3;if(v<25)h=v*v*s/50;else if(v<=33)h=s*12.5+(v-25)*s;else{h=s*12.5+8*s+(v-33)*(63-v)*s/30;kind='gap';}}
   if(k==='humps'&&u<=78)h=.66-.66*Math.cos(u/26*2*Math.PI);
   if(k==='hill'&&u<=110)h=4-4*Math.cos(u/110*2*Math.PI);}
  const put=(x,z,H,U,K)=>fine.push({p:[x,-H,z],up:U,kind:K});
  if(turn!==null&&!(t.done??=new Set()).has(turn)){t.done.add(turn);for(let i=0;i<=300;i++){const w=i/300,c=w*2*Math.PI,s=Math.sin(c),C=Math.cos(c),so=-5.7+11.4*ease(w);put(x0+fz*so+fx*s*12,z0-fx*so+fz*s*12,12-12*C,[-s*fx,-C,-s*fz],'loop');}}
  else put(x0+fz*o,z0-fx*o,h,up,kind);
  a+=.25/(l/2/E);m+=.25;}
 return T.cut(fine,at(0));
}
/* what is seen from every place, the farthest first. The road ahead goes in its own order, so that it is one run; other parts of the ring are put in by their distance */
function sight({S,N},most){
 const w=i=>(i%N+N)%N;return S.map((s,i)=>{const eye=add(S[w(i-1)].p,s.d,-2.6),q=S.map((p,k)=>{const v=add(add(p.p,S[w(k+1)].p).map(c=>c/2),eye,-1),z=dot(v,s.f),x=dot(v,s.r),d=Math.hypot(...v);return {k,d,at:w(k-i+2)-2,ok:d<92&&(d<12?z>-4.5:z>Math.abs(x)*.62-5)};});
  const chain=[];for(let a=-1;a<30;a++){const p=q[w(i+a)];if(p.ok||[1,2].some(b=>q[w(i+a+b)].ok&&a+b<30)&&chain.length)chain.push(p);}
  const other=q.filter(p=>p.ok&&!chain.includes(p)&&p.at!==-2&&p.at!==N-2);let all=[...chain,...other].sort((a,b)=>a.d-b.d);const last=all[Math.min(most,all.length)-1].d,C=chain.filter(p=>p.d<=last).reverse();for(const p of other.filter(p=>p.d<=last).sort((a,b)=>b.d-a.d||a.k-b.k)){let at=C.findIndex(c=>c.d<p.d);if(at<0)at=C.length-2;C.splice(Math.max(0,at),0,p);}return C.map(p=>p.k);});
}
/* pieces for the program */
function track(n,most=18){
 const t=walk({...TRACKS[n],done:undefined}),{S,N}=t,w=i=>(i%N+N)%N;if(N>240)throw new Error('dílků '+N);
 const gap=S.map(s=>s.kind==='gap'),kind=S.map((s,i)=>gap[i]?1:s.kind!=='road'||s.high>2.2||S[w(i+1)].high>2.2||Math.abs(s.r[1])>.33?2:0),trick=S.map(s=>s.kind==='loop'||s.kind==='rail');
 const speed=S.map(s=>Math.min(64,Math.sqrt(150/Math.max(.004,Math.abs(s.kl)))));for(let r=0;r<2;r++)for(let i=N-1;i>=0;i--)speed[i]=Math.min(speed[i],Math.sqrt(speed[w(i+1)]**2+200));
 /* over a gap the line is the flight of a car at a certain speed: one bend for the whole gap, without the corners at its ends */
 for(let i=0;i<N;i++)if(gap[i]&&!gap[w(i-1)]){let e=i;while(gap[w(e)])e++;const k=(Math.asin(S[w(i-1)].f[1])-Math.asin(S[w(e+1)].f[1]))/(e-i+1)/t.L;for(let j=i-1;j<=e;j++)S[w(j)].kn=j<i||j===e?Math.min(0,S[w(j)].kn):k;}
 let r=n*991+77;const rnd=m=>{r=r*16807%2147483647;return r%m;},free=(p,d)=>S.every(s=>Math.hypot(s.p[0]-p[0],s.p[2]-p[2])>d);
 /* things: 1 2 a tree left, right (4: farther), 8 16 a patch of another green, 32 posts, 64 an arrow */
 const things=S.map((s,i)=>{let v=0;const R=unit([s.r[0],0,s.r[2]]),spot=(k,d)=>{const p=add(s.p,R,k*d);p[1]=0;return p;};if(gap[i])return 0;
  if(kind[i]===2&&!trick[i]&&s.high>2.4&&i%3===0&&S.every(q=>q===s||q.high>2||Math.abs(q.p[0]-s.p[0])>9||Math.abs(q.p[2]-s.p[2])>7))v|=32;
  if(s.high<3&&!trick[i]){if(kind[i]===0&&Math.abs(s.kl)>.0155&&i%3===0)v|=64;else if(i%2===0){const far=rnd(3)===0,d=far?15:10,k=rnd(2)?1:-1;if(free(spot(k,d),8))v|=(k<0?1:2)|(far?4:0);else if(free(spot(-k,d),8))v|=(k<0?2:1)|(far?4:0);}
   if(i%2)for(const k of [-1,1])if(free(spot(k,11),9))v|=k<0?8:16;}return v;});
 /* places to start again: a run-up of twelve pieces and nothing special around */
 const safe=[5];for(let i=17;i<N-6&&safe.length<15;i++)if(i>=safe[safe.length-1]+12&&[...Array(12)].every((_,k)=>{const q=S[w(i+k-1)];return q.kind==='road'&&q.high<2.6;}))safe.push(i);
 const order=sight(t,most),runs=order.map(o=>{const q=[];for(const k of o){const l=q[q.length-1];if(l&&w(l[0]-l[1])===k)l[1]++;else q.push([k,1]);}return q;});
 return {t,S,N,L:t.L,kind,trick,speed,things,safe,order,runs,name:TRACKS[n].name};
}
module.exports={TRACKS,track,walk,T};
if(require.main===module)for(let n=0;n<3;n++){const q=track(n);console.log(q.name,'dílků',q.N,q.L.toFixed(3),'běhů',q.runs.flat().length,'největší',Math.max(...q.runs.map(r=>r.length)),'vidět',Math.max(...q.order.map(o=>o.length)),'kn',Math.max(...q.S.map(s=>Math.abs(s.kn))).toFixed(3),'kl',Math.max(...q.S.map(s=>Math.abs(s.kl))).toFixed(3),'safe',q.safe.join());console.log(q.S.map((s,i)=>q.kind[i]===1?'g':s.kind==='loop'?'l':s.kind==='rail'?'c':q.kind[i]?'r':'.').join(''));console.log(q.S.map(s=>(s.kl*100).toFixed(0)).join(' '));let bad=0;q.S.forEach((s,i)=>{const b=q.S[(i+1)%q.N];if(T.dot(s.f,b.f)<.8||T.dot(s.d,b.d)<.8)bad++;});console.log('zlomů',bad);}
