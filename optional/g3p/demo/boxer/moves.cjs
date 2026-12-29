'use strict';
/* BOXER LEAGUE: every movement as matrices of thirteen bones. The punches and the guard are recorded (mocap.json), the others are made of the same guard:
 * the feet stay where they are and the knees follow. Angles are in degrees [pitch, yaw, roll]. GPL-3.0-only. */
const C=require('./mocap.json'),RAD=Math.PI/180;
const mm=(A,B)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j])),T=A=>[A[0],A[3],A[6],A[1],A[4],A[7],A[2],A[5],A[8]],mv=(m,v)=>[0,1,2].map(r=>m[r*3]*v[0]+m[r*3+1]*v[1]+m[r*3+2]*v[2]);
const R=(p=0,y=0,r=0)=>{const [a,b,c]=[p,y,r].map(v=>v*RAD),X=[1,0,0,0,Math.cos(a),-Math.sin(a),0,Math.sin(a),Math.cos(a)],Y=[Math.cos(b),0,Math.sin(b),0,1,0,-Math.sin(b),0,Math.cos(b)],Z=[Math.cos(c),-Math.sin(c),0,Math.sin(c),Math.cos(c),0,0,0,1];return mm(Y,mm(X,Z));};
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=v=>Math.hypot(...v),unit=v=>{const l=len(v)||1;return v.map(x=>x/l);};
const rot=b=>[b[0],b[1],b[2],b[4],b[5],b[6],b[8],b[9],b[10]],pos=b=>[b[3],b[7],b[11]],put=(r,t)=>[0,1,2].flatMap(i=>[r[i*3],r[i*3+1],r[i*3+2],t[i]]),axes=(y,x)=>{const X=unit(add(x,y,-dot(x,y))),Z=cross(X,y);return [X[0],y[0],Z[0],X[1],y[1],Z[1],X[2],y[2],Z[2]];};
const THIGH=4.5,SHIN=4.45;
/* a frame of the recording as a pose: rotations inside the parent, ankles on the floor */
function open(b){const q=b.map(m=>{const r=rot(m);return axes(unit([r[1],r[4],r[7]]),[r[0],r[3],r[6]]);});return {t:pos(b[0]),r:q[0],torso:mm(T(q[0]),q[1]),head:mm(T(q[1]),q[2]),arms:[[3,4],[5,6]].map(([u,f])=>[mm(T(q[1]),q[u]),mm(T(q[u]),q[f])]),feet:[[8,11],[10,12]].map(([s,g])=>({at:pos(b[g]),r:q[g],knee:[q[s][2],q[s][5],q[s][8]]}))};}
/* legs from the ankles */
function legs(p){return p.feet.map((f,i)=>{const h=add(p.t,mv(p.r,[i?1:-1,.3,0]));let d=add(f.at,h,-1);const D=Math.min(len(d),(THIGH+SHIN)*.997);d=unit(d);const a=(THIGH**2-SHIN**2+D*D)/(2*D),e=Math.sqrt(Math.max(0,THIGH**2-a*a)),k=unit(add(f.knee,d,-dot(f.knee,d))),K=add(add(h,d,a),k,e),A=add(h,d,D),u=unit(add(K,h,-1)),w=unit(add(A,K,-1)),x=cross(d,k),U=axes(u,x),W=axes(w,x);return [mm(T(p.r),U),mm(T(U),W),mm(T(W),f.r)];});}
function bones(p){
 const o=[],L=p.legs||legs(p);o[0]=put(p.r,p.t);const on=(i,l,r)=>put(mm(rot(o[i]),r),add(pos(o[i]),mv(rot(o[i]),l)));o[1]=on(0,[0,-.6,0],p.torso);o[2]=on(1,[0,-6.2,.1],p.head);
 p.arms.forEach(([u,f],i)=>{o[3+i*2]=on(1,[i?2.3:-2.3,-4.8,0],u);o[4+i*2]=on(3+i*2,[0,3,0],f);});L.forEach(([u,s,g],i)=>{o[7+i*2]=on(0,[i?1:-1,.3,0],u);o[8+i*2]=on(7+i*2,[0,THIGH,0],s);o[11+i]=on(8+i*2,[0,SHIN,0],g);});return o;
}
const arm=(a,s)=>[mm(R(0,-s*(a[3]||0),0),mm(R(0,0,-s*a[1]),R(a[0]))),R(a[2])],leg=(a,s)=>[mm(R(0,0,-s*a[1]),R(a[0])),R(-a[2]),R(a[3]||0)];
/* changes: t moves the pelvis, r torso head turn, la ra arms [forward, out, elbow, yaw], ll lr legs [forward, out, knee, foot], fl fr feet [x, y, z, pitch] */
function pose(b,c={}){
 const p={t:add(b.t,c.t||[0,0,0]),r:c.R?R(...c.R):c.r?mm(R(...c.r),b.r):b.r,torso:c.TORSO?R(...c.TORSO):c.torso?mm(R(...c.torso),b.torso):b.torso,head:c.HEAD?R(...c.HEAD):c.head?mm(R(...c.head),b.head):b.head,arms:[c.la?arm(c.la,-1):c.turnl?[mm(R(...c.turnl),b.arms[0][0]),b.arms[0][1]]:b.arms[0],c.ra?arm(c.ra,1):c.turnr?[mm(R(...c.turnr),b.arms[1][0]),b.arms[1][1]]:b.arms[1]],feet:b.feet.map((f,i)=>{const d=i?c.fr:c.fl;return d?{...f,at:add(f.at,d.slice(0,3)),r:d[3]?mm(f.r,R(d[3])):f.r}:f;})};
 if(c.T)p.t=c.T;if(c.ll)p.legs=[leg(c.ll,-1),leg(c.lr,1)];return p;
}
const near=(a,b,k)=>{const m=a.map((v,i)=>v+(b[i]-v)*k);return axes(unit([m[1],m[4],m[7]]),[m[0],m[3],m[6]]);},mixv=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
function mix(a,b,k){const o={t:mixv(a.t,b.t,k),r:near(a.r,b.r,k),torso:near(a.torso,b.torso,k),head:near(a.head,b.head,k),arms:a.arms.map((x,i)=>x.map((m,j)=>near(m,b.arms[i][j],k))),feet:a.feet.map((f,i)=>({at:mixv(f.at,b.feet[i].at,k),r:near(f.r,b.feet[i].r,k),knee:mixv(f.knee,b.feet[i].knee,k)}))};if(a.legs||b.legs){const x=a.legs||legs(a),y=b.legs||legs(b);o.legs=x.map((l,i)=>l.map((m,j)=>near(m,y[i][j],k)));}return o;}
const ease=k=>k*k*(3-2*k),run=(...keys)=>{const o=[],last=keys[keys.length-1][0];let n=0;for(let f=0;f<=last;f++){while(n+1<keys.length&&keys[n+1][0]<=f)n++;const [a,p]=keys[n],[b,q]=keys[Math.min(n+1,keys.length-1)];o.push(bones(b===a?p:mix(p,q,ease((f-a)/(b-a)))));}return o;},loop=(n,f)=>Array.from({length:n+1},(_,i)=>bones(f(i/n*2*Math.PI,i/n)));
const S=open(C.jab.frames[0]); // the stance of the recorded boxer
/* a relaxed upright stance for everybody outside a fight */
const flat=(x,z,y=0)=>({at:[x,-.52,z],r:R(0,y),knee:[Math.sin(y*RAD),0,Math.cos(y*RAD)]}),UP={t:[0,-9.55,0],r:R(),torso:R(2),head:R(-2),arms:[arm([6,9,16],-1),arm([6,9,16],1)],feet:[flat(-1.25,.1,-10),flat(1.25,-.1,10)]};
const M={},def=(n,ticks,loops,frames,hit=0)=>{M[n]={ticks,loop:loops?1:0,hit,frames};};
/* closing the loop bent the bones a little: straight again, joints together, feet on the floor */
def('guard',C.guard.ticks,1,C.guard.frames.map(f=>bones(open(f))));
def('step',3,1,loop(8,a=>{const s=Math.sin(a),c=Math.cos(a);return pose(S,{t:[0,.15-Math.abs(c)*.3,0],torso:[-1+c*1.5,s*2,0],fl:[0,-Math.max(0,s)*.7,c*.75],fr:[0,-Math.max(0,-s)*.7,-c*.75],turnl:[s*4,0,0],turnr:[-s*4,0,0]});}));
for(const [n,hit] of [['jab',5],['cross',5],['lhook',5],['rhook',3],['upper',4]])def(n,2,0,C[n].frames.map(f=>bones(open(f))),hit); // the fist is at its farthest
const COVER={t:[0,.55,-.15],torso:[-8,-4,0],head:[-10,6,0],la:[70,-4,132,18],ra:[64,-6,136,20]};
def('block',2,0,run([0,S],[3,pose(S,COVER)],[4,pose(S,{...COVER,t:[0,.6,-.15]})]));
def('slipl',2,0,run([0,S],[4,pose(S,{t:[-1.5,1.3,.4],r:[0,0,-6],torso:[-12,-14,-24],head:[6,8,16]})],[6,pose(S,{t:[-1.6,1.4,.4],r:[0,0,-6],torso:[-12,-14,-26],head:[6,8,18]})]));
def('slipr',2,0,run([0,S],[4,pose(S,{t:[1.6,1.3,.2],r:[0,0,6],torso:[-12,16,24],head:[6,-10,-16]})],[6,pose(S,{t:[1.7,1.4,.2],r:[0,0,6],torso:[-12,16,26],head:[6,-10,-18]})]));
def('lean',2,0,run([0,S],[4,pose(S,{t:[0,.7,-2],r:[7,0,0],torso:[17,0,0],head:[-10,0,0]})],[6,pose(S,{t:[0,.8,-2.1],r:[8,0,0],torso:[19,0,0],head:[-12,0,0]})]));
const DROP={la:[34,22,86,6],ra:[26,24,90,6]};
def('hitl',2,0,run([0,S],[1,pose(S,{t:[.5,.3,-.5],torso:[6,26,10],head:[10,44,18],...DROP})],[3,pose(S,{t:[.9,.6,-.9],r:[4,8,4],torso:[9,24,12],head:[12,34,20],la:[26,30,80,0],ra:[14,34,80,0]})],[7,S]));
def('hitr',2,0,run([0,S],[1,pose(S,{t:[-.5,.3,-.5],torso:[6,-26,-10],head:[10,-44,-18],...DROP})],[3,pose(S,{t:[-.9,.6,-.9],r:[4,-8,-4],torso:[9,-24,-12],head:[12,-34,-20],la:[26,30,80,0],ra:[14,34,80,0]})],[7,S]));
def('hitup',2,0,run([0,S],[1,pose(S,{t:[0,-.2,-.7],torso:[14,0,0],head:[40,0,0],...DROP})],[3,pose(S,{t:[0,.3,-1.4],r:[8,0,0],torso:[20,-4,4],head:[34,-6,6],la:[20,40,70,0],ra:[8,44,70,0]})],[8,S]));
def('stun',4,1,loop(8,a=>{const s=Math.sin(a),c=Math.cos(a);return pose(S,{t:[s*.6,1+c*.15,-.5+c*.3],r:[3,s*5,s*3],torso:[-9+c*4,s*8,s*7],head:[-14+c*5,s*12,-s*8],la:[24+s*6,14,54,0],ra:[14-s*6,16,60,0]});}));
const LIE={T:[0,-1.45,-6.2],R:[84,14,0],TORSO:[4,0,0],HEAD:[-12,16,0],la:[-10,64,12],ra:[10,78,30],ll:[8,12,8,-24],lr:[26,14,46,-20]};
def('fall',3,0,run([0,S],[2,pose(S,{t:[0,.4,-1.6],R:[22,10,8],TORSO:[18,-8,0],HEAD:[32,0,0],la:[56,50,30],ra:[36,60,30],ll:[34,8,20],lr:[4,10,30]})],[6,pose(S,{T:[0,-5.6,-4],R:[62,12,4],TORSO:[8,0,0],HEAD:[8,4,0],la:[92,40,20],ra:[78,60,20],ll:[50,8,48],lr:[28,12,62]})],[8,pose(S,{...LIE,HEAD:[10,12,0]})],[10,pose(S,{...LIE,T:[0,-1.9,-6.2],HEAD:[-2,14,0],ll:[17,12,16,-24]})],[12,pose(S,LIE)]));
def('rise',4,0,run([0,pose(S,LIE)],[4,pose(S,{T:[0,-1.5,-5.4],R:[24,14,0],TORSO:[-22,0,0],HEAD:[-10,0,0],la:[-34,20,20],ra:[-30,24,24],ll:[66,14,92],lr:[52,14,66]})],[9,pose(S,{T:[0,-4.6,-2.4],R:[-26,10,0],TORSO:[-26,0,0],HEAD:[20,0,0],la:[40,14,30],ra:[30,14,50],ll:[104,8,120],lr:[34,8,118]})],[14,S]));
def('win',5,1,loop(6,a=>{const s=Math.sin(a),j=Math.max(0,s)*.7;return pose(UP,{t:[0,-j,0],TORSO:[6,s*6,0],HEAD:[8,0,0],la:[16,146+s*8,26],ra:[16,146-s*8,26],fl:[0,-j,0],fr:[0,-j,0]});}));
def('stand',7,1,loop(6,a=>{const s=Math.sin(a);return pose(UP,{t:[s*.06,Math.abs(s)*.03,0],TORSO:[2+s*1.4,0,0],la:[6+s*2,9,16],ra:[6-s*2,9,16]});}));
def('walk',4,1,loop(8,a=>{const s=Math.sin(a),c=Math.cos(a);return pose(UP,{t:[0,.35-Math.abs(c)*.2,0],TORSO:[-3,s*5,0],la:[c*20,8,24],ra:[-c*20,8,24],fl:[0,-Math.max(0,s)*.8,-c*1.7],fr:[0,-Math.max(0,-s)*.8,c*1.7]});}));
def('raise',5,0,run([0,UP],[4,pose(UP,{la:[4,10,18],ra:[14,166,8],HEAD:[4,20,0]})],[5,pose(UP,{la:[4,10,18],ra:[12,169,6],HEAD:[4,20,0]})]));
def('raised',5,0,run([0,UP],[4,pose(UP,{ra:[20,10,60],la:[14,166,8],HEAD:[8,0,0]})],[5,pose(UP,{ra:[24,10,66],la:[12,169,6],HEAD:[10,0,0]})]));
def('lost',5,0,run([0,UP],[4,pose(UP,{TORSO:[-9,0,0],HEAD:[-26,0,0],la:[2,6,8],ra:[2,6,8]})],[5,pose(UP,{TORSO:[-10,0,0],HEAD:[-28,0,0],la:[2,6,8],ra:[2,6,8]})]));
def('count',5,1,loop(8,(a,k)=>{const d=k<.3?ease(k/.3):k<.55?1:1-ease((k-.55)/.45);return pose(UP,{t:[0,2.2+d*.3,-1],R:[-16,0,0],TORSO:[-24-d*6,-10,0],HEAD:[14,0,0],la:[30,20,40],ra:[150-d*100,14,24-d*20],fl:[-.5,0,1.2],fr:[.5,0,-1.2]});}));
def('rope',3,1,loop(8,a=>{const h=Math.max(0,Math.sin(a)),s=Math.sin(a),c=Math.cos(a);return pose(UP,{t:[0,.35-h*1.3,0],TORSO:[-3,0,0],HEAD:[2,0,0],la:[-8+c*5,17+s*4,66+s*7,-34],ra:[-8+c*5,17+s*4,66+s*7,-34],fl:[.45,-h*1.35,0,h*-26],fr:[-.45,-h*1.35,0,h*-26]});}));
def('squat',5,1,loop(10,a=>{const d=(1-Math.cos(a))/2;return pose(UP,{t:[0,d*4.2,-d*2],R:[-d*18,0,0],TORSO:[-7-d*12,0,0],HEAD:[6+d*20,0,0],la:[26,58,146,0],ra:[26,58,146,0],fl:[-.55,0,0],fr:[.55,0,0]});}));
def('speed',2,1,loop(8,a=>{const s=Math.sin(a),c=Math.cos(a);return pose(UP,{t:[0,.25,0],TORSO:[-3,s*5,0],HEAD:[8,0,0],la:[104+s*14,20,78-c*26,16],ra:[104-s*14,20,78+c*26,16],fl:[0,0,.6],fr:[0,0,-.6]});}));
def('sit',7,1,loop(6,a=>{const s=Math.sin(a);return pose(UP,{T:[0,-5.3,0],R:[-4,0,0],TORSO:[-15+s*4,0,0],HEAD:[8-s*3,0,0],la:[34,16,48+s*4,0],ra:[34,16,48+s*4,0],fl:[-.5,0,4.3],fr:[.5,0,4.5]});}));
/* no foot through the canvas while somebody falls or gets up */
for(const n of ['fall','rise'])for(const f of M[n].frames){const low=Math.max(f[11][7],f[12][7])+.05;if(low>0)for(const b of f)b[7]-=low;}
const ORDER=Object.keys(M);
module.exports={M,ORDER,pose,open,bones,UP,S};
if(require.main===module){let n=0;for(const k of ORDER){n+=M[k].frames.length;console.log(k,M[k].frames.length);}console.log('obrázků',n,'bajtů',n*312);}
