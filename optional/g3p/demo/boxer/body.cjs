'use strict';
/* BOXER LEAGUE: one human body in several shapes. Thirteen bones, rings joined into triangles, everything turned into packets of the G3P. GPL-3.0-only.
 * Units are 10 cm, x to the right hand, y down, z forward. Bones: 0 pelvis, 1 torso, 2 head, 3 upper and 4 lower left arm, 5 and 6 right arm,
 * 7 thigh, 8 shin left, 9 and 10 right, 11 left and 12 right foot. */
const cross=(a,b,c)=>{const u=b.map((v,i)=>v-a[i]),q=c.map((v,i)=>v-a[i]);return [u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],u[0]*q[1]-u[1]*q[0]];},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);},add=(a,b)=>a.map((v,i)=>v+b[i]);
/* rows of eight shades; every person has its own eight rows */
const ROWS=['skin','shirt','shorts','glove','hair','leg','boot','face'],mat=n=>ROWS.indexOf(n)*8;
function tri(out,a,b,c,inside,m){let n=cross(a,b,c);if(Math.hypot(...n)<1e-4)return;const mid=[0,1,2].map(i=>(a[i]+b[i]+c[i])/3-inside[i]);if(dot(n,mid)>0)[b,c]=[c,b];else n=n.map(v=>-v);out.push({p:[a,b,c],n:unit(n),m});}
/* rings {y,x,z,cx,cz} of n corners, joined and closed; m: a row or a function of (ring, side) */
function loft_(out,rings,n,m,turn=.5,hidden=false){
 const pts=rings.map(r=>Array.from({length:n},(_,i)=>{const a=(i+turn)/n*2*Math.PI;return [(r.cx||0)+Math.cos(a)*r.x,r.y,(r.cz||0)+Math.sin(a)*(r.z??r.x)];})),mid=r=>[r.cx||0,r.y,r.cz||0],mt=(k,i)=>typeof m==='function'?m(k,i):m;
 for(let k=0;k+1<rings.length;k++){const c=[0,1,2].map(i=>(mid(rings[k])[i]+mid(rings[k+1])[i])/2);for(let i=0;i<n;i++){const j=(i+1)%n;tri(out,pts[k][i],pts[k][j],pts[k+1][j],c,mt(k,i));tri(out,pts[k][i],pts[k+1][j],pts[k+1][i],c,mt(k,i));}}
 for(const [k,s] of [[0,1],[rings.length-1,-1]]){const r=rings[k];if(r.x<.05||hidden)continue;const c=add(mid(r),[0,s*.5*(rings[1].y>rings[0].y?1:-1),0]);for(let i=1;i+1<n;i++)tri(out,pts[k][0],pts[k][i],pts[k][i+1],c,mt(k?rings.length-2:0,-1));}
}
const brick=(out,x0,y0,z0,x1,y1,z1,m)=>{const c=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],P=i=>[i&1?x1:x0,i&2?y1:y0,i&4?z1:z0];for(const f of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]]){tri(out,P(f[0]),P(f[1]),P(f[2]),c,m);tri(out,P(f[0]),P(f[2]),P(f[3]),c,m);}};
/* f: a woman; hands: bare hands of the referee */
function body(f,hands){ // the referee has fewer triangles
 const B=Array.from({length:13},()=>[]),k=f?.86:1,n=hands?5:6;
 /* shorts with a light belt */
 loft(B[0],[{y:-1.5,x:f?1.32:1.62,z:f?.95:1.12},{y:-.95,x:f?1.42:1.68,z:f?1:1.15}],6,'glove',0,true);loft(B[0],[{y:-1,x:f?1.45:1.7,z:f?1.02:1.18},{y:.5,x:f?1.95:1.92,z:f?1.35:1.3},{y:1.3,x:f?1.8:1.8,z:1.2}],6,'shorts',0,true);
 /* torso: a shirt without sleeves, the neck and the shoulders are bare */
 if(f)loft(B[1],[{y:-.6,x:1.25,z:.88},{y:-2,x:1.22,z:.9},{y:-3.5,x:1.66,z:1.42,cz:.14},{y:-4.7,x:1.85,z:1.12},{y:-5.55,x:1.1,z:.75}],6,r=>r===0?'skin':'shirt',0,true);
 else loft(B[1],[{y:-.6,x:1.55,z:1.05},{y:-2,x:1.72,z:1.15},{y:-3.8,x:2.3,z:1.5,cz:.1},{y:-4.9,x:2.3,z:1.25},{y:-5.7,x:1.25,z:.85}],hands?6:8,'shirt',0,true);
 loft(B[1],[{y:-5.3,x:.62*k,z:.66*k},{y:-6.6,x:.58*k,z:.6*k,cz:.15}],5,'skin',0,true);{const y=-5.55,r=f?[1.1,.75]:[1.25,.85];for(let i=0;i<4;i++){const p=j=>{const a=j/4*2*Math.PI;return [Math.cos(a)*r[0],y,Math.sin(a)*r[1]];};tri(B[1],[0,y-.12,0],p(i),p(i+1),[0,0,0],'shirt');}}
 for(const [u,l,s] of [[3,4,-1],[5,6,1]]){
  loft(B[u],[{y:-.75,x:.5*k,z:.56*k},{y:-.1,x:.88*k,z:.92*k},{y:1.3,x:.74*k,z:.8*k},{y:3.05,x:.5*k}],5,'skin',.5,true);for(let i=0;i<3;i++){const p=j=>{const a=j/3*2*Math.PI;return [Math.cos(a)*.5*k,-.75,Math.sin(a)*.56*k];};tri(B[u],[0,-.8,0],p(i),p(i+1),[0,0,0],'skin');}
  if(hands){loft(B[l],[{y:-.35,x:.5},{y:2.2,x:.42},{y:2.7,x:.5,z:.4},{y:3.6,x:.34,z:.26}],5,'skin');}
  else{loft(B[l],[{y:-.35,x:.5*k},{y:.7,x:.62*k},{y:1.9,x:.46*k},{y:1.95,x:.62,z:.64},{y:2.5,x:.62,z:.64}],5,q=>q>1?'face':'skin',.5,true);loft(B[l],[{y:2.35,x:.72,z:.8},{y:2.95,x:1.02,z:1.12,cz:.08},{y:3.75,x:1.06,z:1.12,cz:.12},{y:4.35,x:.6,z:.72,cz:.1}],7,'glove');loft(B[l],[{y:2.6,x:.26,z:.4,cx:-s*1.18,cz:.4},{y:3.6,x:.26,z:.32,cx:-s*1.22,cz:.45}],4,'glove');}
 }
 for(const [t,s,g] of [[7,8,11],[9,10,12]]){
  loft(B[t],[{y:-.3,x:1.02,z:1.12},{y:2.5,x:1.12*(f?.96:1),z:1.2}],n,'shorts',.5,true);loft(B[t],[{y:2.3,x:.78*k,z:.86*k},{y:4.65,x:.58*k,z:.62*k}],5,'leg',.5,true);
  loft(B[s],[{y:-.3,x:.6*k,z:.64*k},{y:1.3,x:.68*k,z:.76*k,cz:-.16},{y:2.5,x:.5*k},{y:2.52,x:.6,z:.64},{y:4.3,x:.5,z:.55}],5,q=>q>1?'boot':'leg',.5,true);
  loft(B[g],[{y:-.35,x:.5,z:.7,cz:.05},{y:.2,x:.58,z:1.28,cz:.55},{y:.52,x:.6,z:1.36,cz:.6}],5,'boot',.25,true);{const p=(x,z)=>[x,-.36,z];tri(B[g],p(-.4,-.4),p(.4,-.4),p(0,.7),[0,.2,0],'boot');}
 }
 return B;
}
/* heads: 0 short hair, 1 bald with a beard, 2 mohawk, 3 pony tail, 4 bob, 5 bun, 6 referee */
function head(n){
 const loft=loft_,plate=(o,x0,y0,x1,y1,z,m)=>{const c=[(x0+x1)/2,(y0+y1)/2,z-1];tri(o,[x0,y0,z],[x1,y0,z],[x1,y1,z],c,m);tri(o,[x0,y0,z],[x1,y1,z],[x0,y1,z],c,m);};
 const o=[],f=n>2&&n<6,k=f?.92:1,hairy=(r,i)=>n===1?(r===0&&(i<=3)?'hair':'skin'):n===2?'skin':r>=2&&(i>=3||r===3)?'hair':(i>=4&&i<=6&&r>=1)?'hair':'skin';
 loft(o,[{y:.35,x:.5*k,z:.55*k,cz:.32},{y:-.35,x:.86*k,z:.95*k,cz:.16},{y:-1.2,x:.98*k,z:1.12*k,cz:.03},{y:-1.95,x:.9*k,z:1.06*k,cz:-.03},{y:-2.45,x:.5*k,z:.62*k,cz:-.05}],8,hairy,0);
 brick(o,-.15,-1.15,1*k,.15,-.6,1.38*k,'skin');for(const s of [-1,1]){plate(o,s*.42-.22,-1.38,s*.42+.22,-1.12,1.13*k,'face');plate(o,s*.42-.1,-1.38,s*.42+.1,-1.12,1.16*k,'boot');}plate(o,-.28,-.32,.28,-.14,1.12*k,'boot');
 if(n===2)loft(o,[{y:-1.5,x:.16,z:1.2,cz:-.1},{y:-2.5,x:.16,z:1.15,cz:-.1},{y:-3.15,x:.1,z:.8,cz:-.15}],4,'hair',.5);
 if(n===3){loft(o,[{y:-2.1,x:.35,z:.35,cz:-1.1},{y:-1.7,x:.5,z:.45,cz:-1.5},{y:.4,x:.4,z:.3,cz:-1.65},{y:1.6,x:.08,z:.08,cz:-1.5}],5,'hair');}
 if(n===4){loft(o,[{y:.2,x:1.02,z:.62,cz:-.62},{y:-1.2,x:1.12,z:.85,cz:-.45},{y:-2.2,x:.98,z:1.02,cz:-.08},{y:-2.65,x:.5,z:.6,cz:-.1}],7,'hair');}
 if(n===5){loft(o,[{y:-2.2,x:.45,z:.45,cz:-.35},{y:-2.75,x:.6,z:.6,cz:-.4},{y:-3.25,x:.25,z:.25,cz:-.4}],6,'hair');loft(o,[{y:-1.62,x:.98,z:1.12},{y:-1.9,x:.95,z:1.09}],8,'glove',0,true);}
 return o;
}
const w16=v=>{v=Math.max(-32768,Math.min(32767,Math.round(v)));return [v&255,v>>8&255];},packets=(T,base=0)=>T.flatMap(t=>[0x28,22,...t.p.flatMap(p=>p.flatMap(v=>w16(v*256))),base+mat(t.m),...t.n.map(v=>Math.round(v*127)&255)]);
/* a middle of every bone, for sorting far to near */
const CENTRE=[[0,0,0],[0,-3,0],[0,-1.2,0],[0,1.4,0],[0,2.6,0],[0,1.4,0],[0,2.6,0],[0,2.2,0],[0,2.2,0],[0,2.2,0],[0,2.2,0],[0,0,.4],[0,0,.4]];
const loft=loft_;
module.exports={ROWS,mat,body,head,packets,w16,CENTRE,brick,loft,tri,unit,dot,add};
