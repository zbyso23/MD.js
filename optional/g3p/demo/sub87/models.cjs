'use strict';
/* RACE SUB-87: boats, creatures and towers as lists of triangles for the card. A unit is 8 points of the picture; x to the bow, y down, z away. GPL-3.0-only. */
const B=require('../boxer/body.cjs'),{unit}=B,w16=v=>{v=Math.round(v);if(v<-32768||v>32767)throw new Error('16 bitů: '+v);return [v&255,v>>8&255];};
/* rows of eight from shade to light, pairs make a chequer */
const ROW={hull:[9,[9,10],10,[10,11],[10,11],11,11,11],red:[[0,13],[0,13],13,13,13,[13,14],[13,14],14],steel:[0,[0,9],9,[9,10],10,10,[10,11],11],gold:[[0,13],[13,14],[13,14],14,14,14,[14,11],11],glass:[1,2,2,[2,15],15,15,[15,11],11],dark:[0,[0,9],[0,9],9,9,9,[9,10],10],rock:[5,5,[5,6],6,6,[6,7],7,7],night:[0,0,[0,9],[0,9],9,[9,13],[9,13],10],glow:[14,14,14,11,11,11,11,11],flame:[15,15,15,15,11,11,11,11]},NAMES=Object.keys(ROW),mat=n=>{const i=NAMES.indexOf(n);if(i<0)throw new Error('řada '+n);return i*8;};
const tri=(o,a,b,c,inside,m)=>B.tri(o,a,b,c,inside,m);
/* rings along x: {x, r, z radius, cy, cz} of n corners */
function loft(o,rings,n,m,turn=0,open=false){const P=rings.map(r=>Array.from({length:n},(_,i)=>{const a=(i+turn)/n*2*Math.PI;return [r.x,(r.cy||0)+Math.sin(a)*r.r,(r.cz||0)+Math.cos(a)*(r.z??r.r)];})),mt=(k,i)=>typeof m==='function'?m(k,i):m,mid=r=>[r.x,r.cy||0,r.cz||0];
 for(let k=0;k+1<rings.length;k++){const c=mid(rings[k]).map((v,i)=>(v+mid(rings[k+1])[i])/2);for(let i=0;i<n;i++){const j=(i+1)%n;tri(o,P[k][i],P[k][j],P[k+1][j],c,mt(k,i));tri(o,P[k][i],P[k+1][j],P[k+1][i],c,mt(k,i));}}
 if(!open)for(const [k,s] of [[0,1],[rings.length-1,-1]]){const r=rings[k];if(r.r<.06)continue;const d=rings[1].x>rings[0].x?1:-1,c=[r.x+s*d*.4,r.cy||0,r.cz||0];for(let i=1;i+1<n;i++)tri(o,P[k][0],P[k][i],P[k][i+1],c,mt(k?rings.length-2:0,-1));}}
/* a thin plate seen from both sides */
const plate=(o,p,m)=>{const n=unit((()=>{const u=p[1].map((v,i)=>v-p[0][i]),q=p[2].map((v,i)=>v-p[0][i]);return [u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],u[0]*q[1]-u[1]*q[0]];})()),c=[0,1,2].map(i=>p.reduce((a,v)=>a+v[i],0)/p.length);for(const s of [-1,1])for(let i=1;i+1<p.length;i++)tri(o,p[0],p[i],p[i+1],c.map((v,k)=>v+n[k]*s),m);};
const box=(o,...a)=>B.brick(o,...a);
const boat=(hull,stripe,glass,fin)=>{const o=[];
 loft(o,[{x:2.35,r:.05,z:.05,cy:.1},{x:2,r:.34,z:.36,cy:.08},{x:1.2,r:.68,z:.72},{x:.1,r:.84,z:.86},{x:-1,r:.7,z:.72},{x:-1.75,r:.42,z:.46}],8,(k,i)=>k===2&&i!==6&&i!==5?stripe:k===0?stripe:hull,.5);
 loft(o,[{x:1.25,r:.06,z:.06,cy:-.6},{x:.85,r:.42,z:.42,cy:-.68},{x:.1,r:.5,z:.44,cy:-.78},{x:-.45,r:.1,z:.2,cy:-.72}],6,glass,0);
 plate(o,[[-.3,-.7,0],[-.9,-1.55,0],[-1.45,-1.55,0],[-1.35,-.5,0]],fin);plate(o,[[-.9,.55,0],[-1.35,1.15,0],[-1.75,1.15,0],[-1.6,.35,0]],fin);
 for(const z of [-1,1]){plate(o,[[.45,.25,z*.7],[-.55,.5,z*1.75],[-1.1,.5,z*1.75],[-.95,.2,z*.6]],fin);loft(o,[{x:.05,r:.12,z:.12,cy:.52,cz:z*1.7},{x:-.25,r:.27,z:.27,cy:.52,cz:z*1.7},{x:-1.25,r:.24,z:.24,cy:.52,cz:z*1.7}],5,k=>k?'steel':stripe);}
 loft(o,[{x:-1.75,r:.5,z:.5},{x:-2.1,r:.44,z:.44}],8,'dark');return o;};
const MODELS={};const put=(n,f)=>{const o=[];const r=f(o);MODELS[n]=r||o;};
put('SUB',()=>boat('hull','red','glass','red'));
put('DART',o=>{loft(o,[{x:-1.5,r:.05},{x:-.7,r:.42},{x:.5,r:.5},{x:1.1,r:.3}],6,k=>k===0?'gold':'red');plate(o,[[.4,-.4,0],[1.3,-1.1,0],[1.4,-.2,0]],'dark');plate(o,[[.4,.4,0],[1.3,1.1,0],[1.4,.2,0]],'dark');plate(o,[[.3,0,-.4],[1.3,0,-1.2],[1.3,0,-.2]],'dark');plate(o,[[.3,0,.4],[1.3,0,1.2],[1.3,0,.2]],'dark');});
put('DRONE',o=>{const e=[[0,-1.1,0],[0,1.1,0]],n=6,p=i=>[Math.cos(i/n*2*Math.PI)*1.15,0,Math.sin(i/n*2*Math.PI)*1.15];for(let i=0;i<n;i++)for(const [k,q] of e.entries())tri(o,q,p(i),p((i+1)%n),[0,0,0],k?(i&1?'dark':'steel'):i&1?'gold':'red');});
put('MANTA',o=>{const s=[[-1.6,0,0],[-.3,-.42,0],[1.2,0,0],[-.3,.3,0]];for(const z of [-1,1]){const w=[.5,-.1,z*2.6],w2=[1,.1,z*1.1];for(const [a,b,c] of [[s[0],s[1],w],[s[1],w2,w],[s[1],s[2],w2]])tri(o,a,b,c,[0,.2,z*.6],'night');for(const [a,b,c] of [[s[0],s[3],w],[s[3],w2,w],[s[3],s[2],w2]])tri(o,a,b,c,[0,-.2,z*.6],'red');}plate(o,[[1.1,0,0],[2.6,-.15,0],[1.1,.15,0]],'gold');for(const z of [-.45,.45])loft(o,[{x:-1.1,r:.05,cy:-.25,cz:z},{x:-.85,r:.18,cy:-.27,cz:z},{x:-.6,r:.05,cy:-.27,cz:z}],4,'glow');});
put('CRAB',o=>{loft(o,[{x:-1.2,r:.1,z:.3,cy:.05},{x:-.7,r:.6,z:.9},{x:.5,r:.65,z:1},{x:1.1,r:.15,z:.4,cy:.05}],6,k=>k===1?'red':'gold');for(const x of [-.9,-.2,.6])plate(o,[[x,.2,-.9],[x-.35,.35,-1.5],[x-.2,1.1,-1.6],[x+.05,.5,-1]],'dark');for(const s of [-.35,.25])box(o,-.95+s*.3,-1.05,s-.1,-.75+s*.3,-.45,s+.1,'glow');});
put('TURRET',o=>{loft(o,[{x:-1,r:.05,cy:.45},{x:-.8,r:.5,z:.8,cy:.4},{x:0,r:.95,z:1.05,cy:.45},{x:.8,r:.5,z:.8,cy:.4},{x:1,r:.05,cy:.45}],6,k=>k===1||k===2?'steel':'dark');});
put('BARREL_',o=>{loft(o,[{x:.4,r:.3},{x:1.5,r:.2},{x:1.55,r:.32},{x:1.85,r:.3}],5,k=>k>1?'gold':'dark');});
/* towers: a mast 6 units high, on top of it a head that turns after the boat */
put('MAST',o=>{const ring=(y0,r0,y1,r1,m)=>{const n=6,p=(y,r,i)=>[Math.cos((i+.5)/n*2*Math.PI)*r,y,Math.sin((i+.5)/n*2*Math.PI)*r];for(let i=0;i<n;i++){const c=[0,(y0+y1)/2,0];tri(o,p(y0,r0,i),p(y0,r0,i+1),p(y1,r1,i+1),c,typeof m==='function'?m(i):m);tri(o,p(y0,r0,i),p(y1,r1,i+1),p(y1,r1,i),c,typeof m==='function'?m(i):m);}};ring(0,1.5,-.7,1.2,'dark');ring(-.7,.85,-2.3,.72,'hull');ring(-2.3,.72,-3.3,.68,'red');ring(-3.3,.68,-4.5,.6,'hull');ring(-4.5,.7,-5,1.25,'dark');const top=(y,r,m)=>{for(let i=1;i<5;i++){const p=k=>[Math.cos((k+.5)/6*2*Math.PI)*r,y,Math.sin((k+.5)/6*2*Math.PI)*r];tri(o,p(0),p(i),p(i+1),[0,y+1,0],m);}};top(-5,1.25,'steel');});
put('HEAD_GUN',o=>{loft(o,[{x:-.9,r:.4,z:.5},{x:-.5,r:.8,z:.9},{x:.6,r:.75,z:.85},{x:.9,r:.4,z:.5}],6,k=>k===1?'gold':'red');for(const z of [-.35,.35])loft(o,[{x:.6,r:.17,cz:z},{x:2.2,r:.14,cz:z},{x:2.25,r:.24,cz:z},{x:2.5,r:.22,cz:z}],4,'steel',.5);});
put('ARM',o=>{for(const s of [-1,1]){plate(o,[[0,s*.3,.3],[1.4,s*1.2,.3],[3,s*.8,.3],[1.7,s*.4,.3]],'steel');}});
delete MODELS.ARM;
/* TITAN, the second keeper: a warship whose bow is a door. The bow looks to the left */
const TITAN={};{const put2=(n,f)=>{const o=[];f(o);TITAN[n]=o;};
put2('HULL',o=>{loft(o,[{x:-6.6,r:1.75,z:1.5},{x:-4.6,r:2.35,z:2.1},{x:0,r:2.6,z:2.5},{x:5,r:2.45,z:2.4},{x:9,r:1.7,z:1.7},{x:11,r:.7,z:.9}],8,(k,i)=>i>=4?(k===1||k===2?'steel':'dark'):k===2&&(i===1||i===3)?'red':'rock',0);
 box(o,-1.5,-3.5,-1.3,5.5,-2.1,1.3,'steel');box(o,.2,-4.7,-1,3.2,-3.5,1,'hull');box(o,-.1,-4.4,-.8,.25,-3.9,.8,'glow');
 for(const [x,h] of [[3.9,1.9],[5.6,1.4]]){const n=6,p=(y,r,i)=>[x+Math.cos((i+.5)/n*2*Math.PI)*r+(-3.4-y)*.2,y,Math.sin((i+.5)/n*2*Math.PI)*r];for(const [a,b,c] of [[-3.4,-3.4-h*.7,'red'],[-3.4-h*.7,-3.4-h,'dark']])for(let i=0;i<n;i++){const q=[x,(a+b)/2,0];tri(o,p(a,.62,i),p(a,.62,i+1),p(b,.58,i+1),q,c);tri(o,p(a,.62,i),p(b,.58,i+1),p(b,.58,i),q,c);}}
 for(const s of [-1,1]){plate(o,[[-5,s*2.2,0],[-3,s*2.4,0],[-3.2,s*4,0],[-4.6,s*4,0]],'dark');plate(o,[[8,s*1,0],[10.6,s*3.2,0],[11.6,s*3.2,0],[10.8,s*.5,0]],'red');}});
put2('NACELLE',o=>{loft(o,[{x:-1.7,r:1.55},{x:-1.3,r:1.75},{x:.6,r:1.55},{x:2,r:.8},{x:2.6,r:.2}],6,k=>k===0?'gold':k===1?'steel':'dark',.5);});
put2('BLADES',o=>{for(let i=0;i<5;i++){const a=i/5*2*Math.PI,p=(r,b,x)=>[x,Math.sin(a+b)*r,Math.cos(a+b)*r];tri(o,p(.25,-.3,-1.95),p(1.4,-.05,-1.75),p(1.4,.5,-1.95),[0,0,0],'hull');}});
put2('DOOR',o=>{loft(o,[{x:-7.6,r:.5,z:.4},{x:-7.1,r:1.35,z:1.15},{x:-6.5,r:1.75,z:1.5}],8,(k,i)=>i&1?'gold':'dark',.5);});}
/* the dragon: a head that looks to the right, its lower jaw, and a mouth of a pipe that looks up */
const DRAGON={};{const put3=(n,f)=>{const o=[];f(o);DRAGON[n]=o;};
put3('SKULL',o=>{loft(o,[{x:-1.9,r:1.2,z:1.25},{x:-.6,r:1.5,z:1.55,cy:-.15},{x:.7,r:1.05,z:1.15,cy:-.4},{x:2.2,r:.62,z:.78,cy:-.45},{x:3.2,r:.45,z:.55,cy:-.5}],7,(k,i)=>k===1?'glass':k===0?'steel':i===5||i===4?'glass':'steel',.25);
 for(const s of [-1,1]){const p=[[-.4,-1.2,s*.8],[-3,-2.6,s*1.7],[-1.3,-.9,s*1.1]];plate(o,p,'gold');plate(o,[[-1.2,.2,s*1.3],[-3.1,.1,s*2.5],[-1.9,.9,s*1]],'red');loft(o,[{x:.35,r:.1,z:.1,cy:-1.05,cz:s*.72},{x:.7,r:.32,z:.26,cy:-1.05,cz:s*.72},{x:1.15,r:.08,z:.08,cy:-1,cz:s*.66}],4,'glow');for(const x of [1.4,2.1,2.8])tri(o,[x,-.05,s*.55],[x+.35,-.05,s*.5],[x+.2,.5,s*.5],[x,.1,0],'hull');}
 plate(o,[[-.2,-1.5,0],[-1.6,-2.9,0],[-1.5,-1.3,0]],'red');});
put3('JAW',o=>{loft(o,[{x:-.8,r:.35,z:.9,cy:.2},{x:.6,r:.4,z:.85,cy:.25},{x:2.7,r:.2,z:.45,cy:.1}],6,'steel',.5);for(const s of [-1,1])for(const x of [1.3,2.2])tri(o,[x,0,s*.5],[x+.35,0,s*.45],[x+.2,-.5,s*.45],[x,0,0],'hull');});
put3('PIPE',o=>{const n=8,ring=(y0,r0,y1,r1,m)=>{const p=(y,r,i)=>[Math.cos((i+.5)/n*2*Math.PI)*r,y,Math.sin((i+.5)/n*2*Math.PI)*r];for(let i=0;i<n;i++){const c=[0,(y0+y1)/2,0];tri(o,p(y0,r0,i),p(y0,r0,i+1),p(y1,r1,i+1),c,m);tri(o,p(y0,r0,i),p(y1,r1,i+1),p(y1,r1,i),c,m);}};ring(3,2,-.4,2,'steel');ring(-.4,2.5,-1.2,2.5,'gold');});}
/* LANTERN, a deep sea angler that looks to the left. Its shell is the row of rock: when it bursts the row turns to fire */
const LANTERN={};{const put4=(n,f)=>{const o=[];f(o);LANTERN[n]=o;};
put4('FISH',o=>{loft(o,[{x:-3.9,r:1.5,z:1.9,cy:-.75},{x:-2.6,r:2.45,z:2.6,cy:-.35},{x:-.4,r:2.95,z:2.7},{x:1.9,r:2.2,z:1.9,cy:.05},{x:3.7,r:1.05,z:.9,cy:.05},{x:4.9,r:.55,z:.4}],9,(k,i)=>k===4?'dark':'rock',.25);
 for(const s of [-1,1]){loft(o,[{x:-3.5,r:.12,z:.12,cy:-1.75,cz:s*1.45},{x:-3.05,r:.6,z:.5,cy:-1.7,cz:s*1.55},{x:-2.4,r:.2,z:.2,cy:-1.6,cz:s*1.6}],5,'glow');plate(o,[[.1,.6,s*2.5],[2.2,1.5,s*4],[2.4,.3,s*3.6],[1.3,-.1,s*2.2]],'red');}
 for(let i=0;i<5;i++){const x=-1.7+i*1.15,y=-2.75+Math.abs(i-1)*.36;plate(o,[[x-.35,y+.35,0],[x+.45,y-1.15,0],[x+.75,y+.4,0]],'gold');}
 plate(o,[[4.5,0,0],[6.9,-2.3,0],[6.2,0,0]],'red');plate(o,[[4.5,0,0],[6.2,0,0],[6.9,2.2,0]],'red');
 for(let i=0;i<7;i++){const a=(i+.5)/7*Math.PI,z=Math.cos(a)*1.75,q=-.65-Math.sin(a)*.35;tri(o,[-3.95,q,z-.24],[-3.95,q,z+.24],[-4.15,q+1.05,z*.95],[-3,q+.3,z],'hull');}});
put4('CHIN',o=>{loft(o,[{x:.2,r:.5,z:2.2,cy:.2},{x:-1.6,r:.75,z:2.15,cy:.1},{x:-3.1,r:.45,z:1.5,cy:-.15},{x:-3.7,r:.15,z:.7,cy:-.25}],7,k=>k===2?'dark':'rock',.5);for(let i=0;i<6;i++){const a=(i+.5)/6*Math.PI,z=Math.cos(a)*1.5,x=-2.4-Math.sin(a)*1.2;tri(o,[x,-.3,z-.22],[x,-.3,z+.22],[x-.05,-1.35,z*.95],[x+.8,-.3,z],'hull');}});}
/* the finish: two pieces of a tunnel seen from inside, a ring to fly through (from behind), and a third of a ring around the heart */
const FINISH={};{const put5=(n,f)=>{const o=[];f(o);FINISH[n]=o;},R=9,at=(i,r=R)=>[Math.sin((i+.5)/8*2*Math.PI)*r,Math.cos((i+.5)/8*2*Math.PI)*r];
for(const [n,odd] of [['TUBE_A',0],['TUBE_B',1]])put5(n,o=>{for(let i=0;i<8;i++){const [a,b]=at(i),[c,d]=at(i+1),m=(i+odd)&1?'steel':'rock',far=[.5,(a+c)*2,(b+d)*2];tri(o,[0,a,b],[0,c,d],[1,c,d],far,i===(odd?1:5)?'glass':m);tri(o,[0,a,b],[1,c,d],[1,a,b],far,m);}});
put5('GATE_RING',o=>{const n=10;for(let i=0;i<n;i++){const p=(k,r,x=0)=>[x,Math.sin(k/n*2*Math.PI)*r,Math.cos(k/n*2*Math.PI)*r],m=i&1?'glow':'red';tri(o,p(i,3),p(i+1,3),p(i+1,3.8),[1,0,0],m);tri(o,p(i,3),p(i+1,3.8),p(i,3.8),[1,0,0],m);const f=p(i+.5,9,.4);tri(o,p(i,3),p(i+1,3),p(i+1,3,.8),f,i&1?'gold':'red');tri(o,p(i,3),p(i+1,3,.8),p(i,3,.8),f,i&1?'gold':'red');}});
/* sixty degrees at a distance of four units, thick to the viewer */
put5('ARC',o=>{const n=3,p=(k,r,z)=>{const a=(k/n-.5)*Math.PI/3;return [Math.cos(a)*r,Math.sin(a)*r,z];};for(let i=0;i<n;i++){const c=p(i+.5,4,0),quad=(a,b,d,e,m)=>{tri(o,a,b,d,c,m);tri(o,a,d,e,c,m);};quad(p(i,3.62,-.4),p(i+1,3.62,-.4),p(i+1,4.38,-.4),p(i,4.38,-.4),i===1?'gold':'rock');quad(p(i,4.38,-.4),p(i+1,4.38,-.4),p(i+1,4.38,.4),p(i,4.38,.4),'hull');quad(p(i,3.62,-.4),p(i+1,3.62,-.4),p(i+1,3.62,.4),p(i,3.62,.4),'dark');}});}
const packets=(l)=>l.flatMap(t=>[0x28,22,...t.p.flatMap(v=>v.flatMap(c=>w16(c*256))),mat(t.m),...t.n.map(v=>Math.round(v*127)&255)]);
const parts=[],blob=[];for(const n in MODELS){const q=packets(MODELS[n]);parts.push([n,blob.length,q.length]);blob.push(...q);}
const KEEPER=[],keepers=[TITAN,DRAGON,LANTERN,FINISH].map(M=>{const all=[];for(const n in M){const q=packets(M[n]);KEEPER.push([n,all.length,q.length]);all.push(...q);}return all;}),keeper=keepers[0];
const materials=[];NAMES.forEach((n,r)=>ROW[n].forEach((c,i)=>{const [a,b]=Array.isArray(c)?c:[c,c];materials.push([r*8+i,a===b?0:1,a,b,1,0]);}));const FLAT=128;for(let i=0;i<16;i++)materials.push([FLAT+i,0,i,i,1,0]);
const MIX={DIM:[0,9],HEAT:[13,14],BEAM:[15,11],WARN:[0,13],SEA:[1,2]};Object.entries(MIX).forEach(([,[a,b]],i)=>materials.push([FLAT+16+i,1,a,b,1,0]));
/* the rival is the same boat in other colours: three rows for the time he is drawn */
const DRESS=[['hull','night'],['red','gold'],['glass','red']].map(([to,from])=>ROW[from].map((c,i)=>{const [a,b]=Array.isArray(c)?c:[c,c],[d,e]=Array.isArray(ROW[to][i])?ROW[to][i]:[ROW[to][i],ROW[to][i]];return [mat(to)+i,a,b,d,e];})).flat();
module.exports={NAMES,KEEPER,keepers,DRESS,parts,blob,materials,FLAT,MIX,MODELS};
if(require.main===module)console.log(parts.map(p=>p[0]+' '+p[2]/24).join(', '),'celkem',blob.length,materials.length,'TITAN',KEEPER.map(p=>p[0]+' '+p[2]/24).join(' '),keepers.map(k=>k.length).join(' '));
