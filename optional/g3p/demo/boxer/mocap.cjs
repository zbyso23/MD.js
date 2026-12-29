'use strict';
/* BOXER LEAGUE: punches of a real boxer. Recordings of the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, free for all uses; created with funding
 * from NSF EIA-0196217) in the BVH version of Bruce Hahne are cut and moved to the thirteen bones of body.cjs. node mocap.cjs <folder with *.bvh>
 * writes mocap.json; the game needs only that file. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),RAD=Math.PI/180;
const rot={X:a=>{const c=Math.cos(a*RAD),s=Math.sin(a*RAD);return [1,0,0,0,c,-s,0,s,c];},Y:a=>{const c=Math.cos(a*RAD),s=Math.sin(a*RAD);return [c,0,s,0,1,0,-s,0,c];},Z:a=>{const c=Math.cos(a*RAD),s=Math.sin(a*RAD);return [c,-s,0,s,c,0,0,0,1];}};
const mm=(a,b)=>[0,1,2].flatMap(r=>[0,1,2].map(c=>a[r*3]*b[c]+a[r*3+1]*b[3+c]+a[r*3+2]*b[6+c])),mv=(m,v)=>[0,1,2].map(r=>m[r*3]*v[0]+m[r*3+1]*v[1]+m[r*3+2]*v[2]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=v=>Math.hypot(...v),unit=v=>{const l=len(v)||1;return v.map(x=>x/l);};
function load(f){
 const L=fs.readFileSync(f,'utf8').split(/\r?\n/),J=[],st=[];let i=0;for(;!/^MOTION/.test(L[i]);i++){const t=L[i].trim().split(/\s+/),top=st[st.length-1];if(t[0]==='ROOT'||t[0]==='JOINT'){J.push({n:t[1],p:st.length?top:-1,ch:[]});st.push(J.length-1);}else if(t[0]==='End'){J.push({n:J[top].n+'End',p:top,ch:[]});st.push(J.length-1);}else if(t[0]==='OFFSET')J[top].o=t.slice(1).map(Number);else if(t[0]==='CHANNELS')J[top].ch=t.slice(2);else if(t[0]==='}')st.pop();}
 const F=[];for(i+=3;i<L.length;i++)if(L[i].trim())F.push(L[i].trim().split(/\s+/).map(Number));
 return {n:F.length,at(k){const v=F[Math.max(0,Math.min(F.length-1,k))],P={},M={};let c=0;for(const j of J){let r=[1,0,0,0,1,0,0,0,1],t=[0,0,0];for(const h of j.ch){const x=v[c++];if(h.endsWith('position'))t['XYZ'.indexOf(h[0])]=x;else r=mm(r,rot[h[0]](x));}const p=j.p<0?null:J[j.p].n;M[j.n]=p?mm(M[p],r):r;P[j.n]=p?add(mv(M[p],j.o),P[p]):t;}return {P,M};}};
}
const G=v=>[-v[0],-v[1],v[2]],GM=m=>m.map((v,i)=>(i===2||i===5||i===6||i===7)?-v:v);
/* one frame: matrices 3 x 4 of the thirteen bones, turned by yaw (forward is z), the lower foot stands on the floor */
function frame(q,yaw,mem){
 const Y=rot.Y(yaw),p={},m={};for(const k in q.P){p[k]=mv(Y,G(q.P[k]));m[k]=mm(Y,GM(q.M[k]));}const root=[0,0,0],put=(R,t)=>[0,1,2].flatMap(r=>[R[r*3],R[r*3+1],R[r*3+2],t[r]]),on=(R,t,o)=>add(mv(R,o),t);
 const limb=(a,b,c,key,knee)=>{const u=unit(sub(b,a)),w=unit(sub(c,b));let x=knee?cross(w,u):cross(u,w);const s=len(x),old=mem[key]||(knee?[m.Hips[0],m.Hips[3],m.Hips[6]]:[m.Spine1[0],m.Spine1[3],m.Spine1[6]]);const k=Math.min(1,s/.45);x=unit(add(unit(x).map(v=>v*k),old,1.0001-k));mem[key]=x;const axes=y=>{const X=unit(add(x,y,-dot(x,y))),Z=cross(X,y);return [X[0],y[0],Z[0],X[1],y[1],Z[1],X[2],y[2],Z[2]];};return [axes(u),axes(w)];};
 const H=m.Hips,T=m.Spine1,out=[];out[0]=put(H,root);const tt=on(H,root,[0,-.6,0]);out[1]=put(T,tt);out[2]=put(m.Head,on(T,tt,[0,-6.2,.1]));
 for(const [s,x,a] of [['Left',-1,3],['Right',1,5]]){const [u,f]=limb(p[s+'Arm'],p[s+'ForeArm'],p[s+'Hand'],s+'a',false),h=on(T,tt,[x*2.3,-4.8,0]),e=on(u,h,[0,3,0]);out[a]=put(u,h);out[a+1]=put(f,e);}
 let low=-99;for(const [s,x,a,g] of [['Left',-1,7,11],['Right',1,9,12]]){const [u,f]=limb(p[s+'UpLeg'],p[s+'Leg'],p[s+'Foot'],s+'l',true),h=on(H,root,[x*1,.3,0]),e=on(u,h,[0,4.5,0]),n=on(f,e,[0,4.45,0]);out[a]=put(u,h);out[a+1]=put(f,e);
  let z=sub(p[s+'ToeBase'],p[s+'Foot']);const tilt=Math.max(0,Math.min(.8,(z[1]/len(z))-.25));z[1]=0;z=unit(z);const y0=unit([z[0]*-tilt,1,z[2]*-tilt]),X=cross(y0,z),Z=cross(X,y0);out[g]=put([X[0],y0[0],Z[0],X[1],y0[1],Z[1],X[2],y0[2],Z[2]],n);for(const c of [[0,.52,1.9],[0,.52,-.7]])low=Math.max(low,on([X[0],y0[0],Z[0],X[1],y0[1],Z[1],X[2],y0[2],Z[2]],n,c)[1]);}
 for(const b of out)b[7]-=low;return {out,root:p.Hips};
}
/* from: first and last frame of the recording (120 a second), step between ours, yaw of the target */
function clip(d,{file,from,to,step,yaw,mirror,drift=1}){
 const f=load(path.join(d,file+'.bvh')),mem={},A=[];for(let i=from-24;i<=to;i++){const q=frame(f.at(i),yaw,mem);if(i>=from&&(i-from)%step===0)A.push(q);}
 const k=.61,o=A[0].root,e=A[A.length-1].root;return A.map((q,i)=>{const t=i/(A.length-1),x=[0,2].map(c=>(q.root[c]-o[c]-(e[c]-o[c])*t*drift)*k);let b=q.out;for(const m of b){m[3]+=x[0];m[11]+=x[1];}
  if(mirror){const flip=[0,1,2,5,6,3,4,9,10,7,8,12,11];b=flip.map(n=>b[n].map((v,j)=>(j===1||j===2||j===3||j===4||j===8)?-v:v));}return b;});
}
module.exports={load,frame,clip,mm,mv,rot,G};
/* ---- the choice: name, file, frame of the hit, frames before and after, yaw to the opponent; five frames of the recording make one of ours */
const CHOICE={jab:['14_01',1834,-22,32,-51],cross:['14_01',1876,-18,42,-49],lhook:['17_10',852,-26,30,-30],rhook:['79_08',320,-20,28,0],upper:['14_02',1800,-20,30,10]};
if(require.main===module){
 const d=process.argv[2],out={};for(const [n,[file,hit,a,b,yaw]] of Object.entries(CHOICE)){out[n]={hit:Math.round(-a/5),frames:clip(d,{file,from:hit+a,to:hit+b,step:5,yaw,drift:1})};}
 /* the guard: a quiet piece of the recording that meets its own beginning */
 const f=load(path.join(d,'14_01.bvh')),A=[],mem={};let best=[1e9];for(let i=1000;i<2900;i+=2)A.push(f.at(i));
 const pose=q=>['Head','LeftHand','RightHand','LeftFoot','RightFoot','LeftForeArm','RightForeArm','LeftLeg','RightLeg'].flatMap(k=>sub(q.P[k],q.P.Hips)),B=A.map(pose),face=i=>{const h=A[i].M.Head,v=G([h[2],h[5],h[8]]);return -Math.atan2(v[0],v[2])/RAD;};
 for(let i=0;i+30<A.length;i++)for(let L=30;L<58&&i+L<A.length;L++){let e=len(sub(B[i],B[i+L]));if(e>4||e>best[0])continue;let far=0,low=0;for(let k=0;k<L;k++){const q=A[i+k];far=Math.max(far,len(sub(B[i+k],B[i])));for(const s of ['Left','Right'])low=Math.max(low,q.P.Head[1]-q.P[s+'Hand'][1]);}if(far>9||low>5.5)continue;if(e+far*.15<best[0])best=[e+far*.15,i,L,far,low];}
 const [,i,L]=best;console.log('kryt',best,1000+i*2,face(i));const yaw=face(i),N=10,raw=[];for(let k=0;k<=N;k++)raw.push(frame(f.at(1000+Math.round((i+k*L/N)*2)),yaw,mem));const o=raw[0].root;
 out.guard={frames:raw.slice(0,N+1).map((q,k)=>{const x=[0,2].map(c=>(q.root[c]-o[c]-(raw[N].root[c]-o[c])*k/N)*.61),t=k/N;return q.out.map((m,b)=>m.map((v,j)=>{v+=(raw[0].out[b][j]-raw[N].out[b][j])*t;return j===3?v+x[0]:j===11?v+x[1]:v;}));}),ticks:Math.round(L*2/120*50/N)};
 for(const c of Object.values(out))c.frames=c.frames.map(f=>f.map(m=>m.map(v=>Math.round(v*1000)/1000)));
 fs.writeFileSync(path.join(__dirname,'mocap.json'),JSON.stringify(out));for(const [n,c] of Object.entries(out))console.log(n,c.frames.length,'hit',c.hit,'dosah',c.hit===undefined?'':c.frames[c.hit].slice(4,7).map(m=>[1,2].map(j=>(m[j*4+1]*3.4+m[j*4+3]).toFixed(1))+'').join(' | '));
}
