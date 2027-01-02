'use strict';
/* SuperXT DREAM: copy of optional/g3p/demo/shadows/dog.cjs (commit 5731efd), kept inside sx86. */
/* SHADOWS: the starving dog of one of the keepers, the poker and the chair that moves. The same eleven bones, packets and matrices as the man. GPL-3.0-only. */
const A=require('./actor.cjs'),{mulm,ry,loft,brick}=A;
const RAD=Math.PI/180,at=(x,y,z)=>[1,0,0,x,0,1,0,y,0,0,1,z],rx=a=>{const c=Math.cos(a*RAD),s=Math.sin(a*RAD);return [1,0,0,0,0,c,-s,0,0,s,c,0];},chain=(...m)=>m.reduce(mulm);
/* a loft whose rings follow one another forwards instead of downwards: (x,y,z) becomes (x,-z,y) */
const along=(out,rings,n,m)=>{const t=[],turn=v=>[v[0],-v[2],v[1]];loft(t,rings,n,m,0);for(const q of t)out.push({p:q.p.map(turn),n:turn(q.n),m:q.m});};
/* bones: 0 hindquarters, 1 chest, 2 head, 3 and 4 front left leg, 5 and 6 front right, 7 and 8 hind left, 9 and 10 hind right; ring y is the way forward, ring z points down */
function hound(){
 const B=Array.from({length:11},()=>[]);
 along(B[0],[{y:-3.1,x:.65,z:.75},{y:-2.2,x:1.15,z:1.25},{y:.4,x:.95,z:1.05}],6,'oak');loft(B[0],[{y:-.5,x:.28,cz:-3.1},{y:1.2,x:.2,cz:-4.2},{y:2.6,x:.08,cz:-4.6}],4,'hair');
 along(B[1],[{y:-.5,x:.95,z:1.05},{y:1.3,x:1.3,z:1.5},{y:2.8,x:1,z:1.15}],6,'oak');brick(B[1],-1.08,-.95,2.45,1.08,.55,2.95,'shirt');   /* the collar */
 along(B[2],[{y:-.4,x:.6,z:.7},{y:.8,x:.9,z:.9},{y:1.8,x:.7,z:.72},{y:2,x:.42,z:.45,cz:.2},{y:3.4,x:.3,z:.32,cz:.25}],6,'oak');
 brick(B[2],-.3,.0,3.3,.3,.5,3.65,'dark');brick(B[2],-.62,-.45,1.7,-.24,-.18,1.9,'eye');brick(B[2],.24,-.45,1.7,.62,-.18,1.9,'eye');brick(B[2],-.34,.55,2.2,-.14,.85,3.2,'claw');brick(B[2],.14,.55,2.2,.34,.85,3.2,'claw');
 for(const x of [-.75,.75])loft(B[2],[{y:-2,x:.06,cx:x*1.15,cz:.6},{y:-.7,x:.34,z:.3,cx:x,cz:.8}],4,'hair');
 for(const [u,f] of [[3,4],[5,6],[7,8],[9,10]]){const hind=u>6;loft(B[u],[{y:-.5,x:hind?.62:.5,z:hind?.85:.6},{y:2.2,x:.3}],5,'oak',.5,true);loft(B[f],[{y:-.2,x:.3},{y:2,x:.24}],5,'oak',.5,true);brick(B[f],-.35,1.75,-.25,.35,2.15,.85,'hair');}
 return B;
}
/* y: lower, c: chest pitch, h: head pitch, r: rear pitch; f and g: front legs, k and l: hind legs, each [thigh forward, knee] */
const base={y:0,z:0,c:0,h:0,r:0,f:[4,-8],g:[4,-8],k:[-14,30],l:[-14,30]},q=o=>({...base,...o});
function bones(p){
 const root=chain(at(0,-4.8+p.y,p.z),rx(p.r)),chest=chain(root,rx(p.c-p.r)),head=chain(chest,at(0,-1.2,2.7),rx(p.h));
 const leg=(parent,l,x,y,z)=>{const u=chain(parent,at(x,y,z),rx(l[0]-p.r));return [u,chain(u,at(0,2.2,0),rx(l[1]))];};
 return [root,chest,head,...leg(chest,p.f,-1,.6,1.8),...leg(chest,p.g,1,.6,1.8),...leg(root,p.k,-1,.6,-2.2),...leg(root,p.l,1,.6,-2.2)];
}
const turn=2*Math.PI,growl={y:.9,c:-8,h:-6,r:6,f:[34,-66],g:[26,-54],k:[-34,72],l:[-30,66]};
/* name, ticks of one frame, loop, poses */
const moves=[
 ['stand',9,1,Array.from({length:7},(_,i)=>{const a=Math.sin(i/6*turn);return q({y:.05*a,h:-8+a*5,c:a*2});})],
 ['walk',3,1,Array.from({length:9},(_,i)=>{const k=i/8*turn,a=Math.sin(k),L=Math.max(0,Math.cos(k)),R=Math.max(0,-Math.cos(k));return q({y:.3+Math.abs(a)*.15,h:-14,f:[a*30,-10-L*50],g:[-a*30,-10-R*50],k:[-14-a*28,30+R*44],l:[-14+a*28,30+L*44]});})],
 ['growl',5,1,[q(growl),q({...growl,h:-12,z:-.15}),q(growl),q({...growl,h:0,z:.1}),q(growl)]],
 ['lunge',3,0,[q(growl),q({...growl,y:1.3,z:-.5}),q({y:-.6,z:1.5,c:14,r:-6,h:14,f:[62,-20],g:[54,-30],k:[-52,24],l:[-46,30]}),q({y:-1.4,z:3,c:8,r:-10,h:22,f:[80,-6],g:[72,-14],k:[-66,8],l:[-60,16]}),q({y:-.4,z:3.4,c:-10,r:4,h:6,f:[44,-12],g:[34,-16],k:[-40,44],l:[-36,40]}),q({y:.5,z:1.6,c:-6,h:-8,f:[10,-20],g:[6,-18],k:[-20,44],l:[-18,40]}),q({h:-10})]],
 ['hurt',3,0,[q({}),q({y:.6,z:-1.4,c:12,r:14,h:38,f:[46,-30],g:[10,-16],k:[-44,80],l:[-40,72]}),q({y:.8,z:-1.6,c:-6,h:-24,f:[22,-40],g:[22,-40],k:[-36,74],l:[-36,74]}),q({h:-12})]],
 ['lie',20,1,[0,1].map(i=>q({y:3+i*.08,c:-2,h:-18+i*3,f:[86,-4],g:[82,0],k:[-70,150],l:[-66,146]}))]];
/* the poker in his right hand: it belongs to the bone of the right forearm */
const poker=()=>{const out=[];brick(out,-.18,3.25,-.5,.18,3.6,5.6,'shirt');brick(out,-.18,2.4,4.9,.18,3.3,5.4,'shirt');brick(out,-.3,3.15,-1.1,.3,3.7,-.5,'dark');return out;};
/* the fourth chair, its back away from the table (+x) */
const chair=()=>{const out=[];brick(out,-2.6,-5.2,-2.6,2.6,-4.4,2.6,'oak');for(const [x,z] of [[-2.4,-2.4],[1.8,-2.4],[-2.4,1.8],[1.8,1.8]])brick(out,x,-4.4,z,x+.6,0,z+.6,'hair');brick(out,2.2,-12,-2.6,3,-9,2.6,'oak');for(const z of [-2.4,1.8])brick(out,2.3,-9,z,2.9,-5,z+.6,'hair');return out;};
/* the door between two rooms, as in STINY: the frame and the leaf hinged on the left */
const door=()=>{const f=[],l=[];brick(f,-3.5,-24,0,-.25,1.2,.6,'hair');brick(f,10.25,-24,0,13.5,1.2,.6,'hair');brick(f,-.25,-24,0,10.25,-21.25,.6,'hair');
 brick(l,0,-21,0,10,0,.5,'oak');for(const y of [-19,-9.6])for(const x of [1.2,5.5])brick(l,x,y,-.2,x+3.3,y+7.4,0,'hair');brick(l,8.5,-10,-.6,9.5,-9,-.2,'claw');return [f,l];};
/* the man nobody sees for long: the detective's own shape, all dark */
const stranger=()=>A.human().map(b=>b.map(t=>({...t,m:'dark'})));
/* the Watcher on the top floor: a long sailor's coat, no face under the hood, a short hook in the right hand.
   His own few-sided shape: the man's mesh over again did not fit on the card next to the lens masks. */
const watcher=()=>{const B=Array.from({length:11},()=>[]);
 loft(B[0],[{y:-1.1,x:1.65,z:1.15},{y:4.4,x:2.5,z:1.9}],6,'rags',0);
 loft(B[1],[{y:.6,x:1.65,z:1.1},{y:-4.6,x:2.4,z:1.4},{y:-6.1,x:1.2,z:.9}],6,'rags',0);
 loft(B[2],[{y:.1,x:.8,z:.9},{y:-2.4,x:1.25,z:1.35},{y:-3.4,x:.3,z:.5,cz:-.5}],4,(k,i)=>i===0&&k===0?'dark':'rags',0);
 for(const [u,f] of [[3,4],[5,6]]){loft(B[u],[{y:-.6,x:.8},{y:3.1,x:.6}],4,'rags',.5,true);loft(B[f],[{y:-.3,x:.6},{y:2.7,x:.55}],4,'rags',.5,true);}
 for(const [t,k] of [[7,8],[9,10]]){loft(B[t],[{y:-.2,x:.9},{y:4.6,x:.66}],4,'dark',.5,true);loft(B[k],[{y:-.3,x:.66},{y:4.3,x:.5}],4,'dark',.5,true);}
 brick(B[6],-.16,3.3,-.2,.16,3.65,3.4,'shirt');brick(B[6],-.16,2.1,2,.16,3.5,3.4,'shirt');return B;};
module.exports={watcher,door,stranger,hound,poker,chair,frames:()=>{const frames=[],lists=moves.map(([name,ticks,loop,poses])=>{const first=frames.length;frames.push(...poses.map(bones));return {name,first,count:poses.length,ticks,loop};});frames.push(frames[frames.length-1]);return {frames,lists};},
 CENTRE:[[0,0,-1.5],[0,0,1.2],[0,0,1.5],[0,1,0],[0,1,0],[0,1,0],[0,1,0],[0,1,0],[0,1,0],[0,1,0],[0,1,0]]};
