'use strict';
/* Default characters of the Game ROM: the detective and the dog of SHADOWS, a spider and a dragon of boxes. Every frame of an
 * animation is one matrix 3x4 (16.16) a bone. Writes data.s. GPL-3.0-only. */
const A=require('../rom/characters/actor.cjs'),D=require('../rom/characters/dog.cjs'),man=require('../rom/characters/man.cjs');
const FRAMES=16,ANIMS=['IDLE','WALK','ATTACK','HIT','DEATH'];
const deg=d=>Math.round(d*65536/360)&0xffff,S=p=>Math.sin(p*Math.PI*2);
function build(bones,pose){
 const verts=[],faces=[];
 bones.forEach((b,bone)=>{for(const [cx,cy,cz,sx,sy,sz,colour,taper=1] of b.boxes){
  const base=verts.length;
  for(let i=0;i<8;i++){const t=i&2?taper:1;verts.push([Math.round(cx+(i&1?1:-1)*sx*t/2),Math.round(cy+(i&2?1:-1)*sy/2),Math.round(cz+(i&4?1:-1)*sz*t/2),bone]);}
  for(const q of [[0,2,3,1],[5,7,6,4],[4,6,2,0],[1,3,7,5],[2,6,7,3],[4,0,1,5]]){
   /* the card draws a face whose screen area is negative: keep the outward normal towards the viewer */
   let [a,b2,c,d]=q.map(i=>base+i);const P=i=>verts[i],u=[0,1,2].map(k=>P(b2)[k]-P(a)[k]),v=[0,1,2].map(k=>P(c)[k]-P(a)[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],mid=[a,b2,c,d].reduce((s,i)=>s.map((x,k)=>x+P(i)[k]/4),[0,0,0]);
   if(n[0]*(mid[0]-cx)+n[1]*(mid[1]-cy)+n[2]*(mid[2]-cz)<0)[b2,d]=[d,b2];
   faces.push([a,b2,c,colour],[a,c,d,colour]);}
 }});
 const anims=ANIMS.map(name=>Array.from({length:FRAMES},(_,f)=>bones.map(b=>{const t=name==='DEATH'?Math.min(1,f/(FRAMES*.6)):f/FRAMES,[rx=0,ry=0,rz=0]=pose(name,b.id,t,f/FRAMES)||[];return [deg(rx),deg(ry),deg(rz)];})));
 return {bones,verts,faces,anims};
}
const bone=(id,parent,pivot,boxes)=>({id,parent,pivot,boxes});
const hit=p=>Math.max(0,S(p/2));
const fall=t=>t*t;
const legs8=[];for(const [side,x] of [['L',-1],['R',1]])for(let i=0;i<4;i++)legs8.push([side+i,x,-24+i*15,i]);
const spider=build([
 bone('root',-1,[0,0,0],[[0,26,-4,30,18,30,0x96],[0,32,28,40,32,38,0x94,.6]]),
 bone('head',0,[0,26,-18],[[0,28,-28,20,16,18,0x98],[-6,32,-38,5,5,4,0x1f],[6,32,-38,5,5,4,0x1f],[-5,18,-36,4,12,4,0x0c,.3],[5,18,-36,4,12,4,0x0c,.3]]),
 ...legs8.flatMap(([n,x,z],i)=>[bone('leg'+n,0,[x*14,28,z],[[x*30,30,z,36,6,6,0x95]]),bone('tip'+n,2+i*2,[x*48,30,z],[[x*52,8,z,6,46,6,0x92,1.5]])])],
 (a,id,t,p)=>{const m=/([LR])(\d)/.exec(id),x=m?(m[1]==='L'?-1:1):0,i=m?+m[2]:0,ph=(i+(x>0?1:0))%2/2,spread=(i-1.5)*18*x;
  if(id.startsWith('leg')){
   if(a==='IDLE')return [0,spread+3*S(p+i/4),x*(8+3*S(p))];
   if(a==='WALK')return [0,spread+18*S(p+ph)*x,x*(8+16*Math.max(0,S(p+ph+.25)))];
   if(a==='ATTACK')return [0,spread,x*(8+(i===0?65*hit(p):0))];
   if(a==='HIT')return [0,spread,x*(8-18*hit(p))];
   return [0,spread,x*(8+65*fall(t))];}
  if(id.startsWith('tip'))return a==='DEATH'?[0,0,-x*60*fall(t)]:a==='ATTACK'&&i===0?[0,0,x*35*hit(p)]:[];
  if(id==='root'){if(a==='ATTACK')return [24*hit(p)];if(a==='HIT')return [-18*hit(p)];if(a==='DEATH')return [0,0,165*fall(t)];if(a==='IDLE')return [2*S(p)];}
  if(id==='head'&&a==='ATTACK')return [-30*hit(p)];
 });
const dragon=build([
 bone('root',-1,[0,0,0],[[0,46,0,28,26,54,0x4a],[0,36,0,20,10,44,0x3d]]),
 bone('neck',0,[0,50,-24],[[0,64,-34,13,32,13,0x4b,.8]]),
 bone('head',1,[0,76,-36],[[0,82,-46,22,18,30,0x4c,.7],[0,76,-64,14,9,18,0x49],[-8,97,-38,5,16,5,0x3f,.2],[8,97,-38,5,16,5,0x3f,.2]]),
 bone('tail',0,[0,46,26],[[0,44,46,14,13,40,0x49]]),bone('tail2',3,[0,44,64],[[0,42,82,8,8,36,0x48],[0,42,104,22,4,16,0xf9]]),
 bone('wingL',0,[-14,56,-6],[[-42,56,-2,56,4,40,0x59]]),bone('farL',5,[-68,56,-6],[[-94,56,2,54,3,28,0x5b,.5]]),
 bone('wingR',0,[14,56,-6],[[42,56,-2,56,4,40,0x59]]),bone('farR',7,[68,56,-6],[[94,56,2,54,3,28,0x5b,.5]]),
 bone('legL',0,[-10,34,8],[[-10,20,8,9,28,11,0x47],[-10,6,2,11,5,22,0x3f]]),bone('legR',0,[10,34,8],[[10,20,8,9,28,11,0x47],[10,6,2,11,5,22,0x3f]])],
 (a,id,t,p)=>{const x=id.endsWith('L')?-1:1,wing=(amp,lag,s=p)=>amp*S(s+lag);
  if(a==='DEATH'){const f=fall(t);if(id.startsWith('wing'))return [0,0,x*-38*f];if(id.startsWith('far'))return [0,0,x*-30*f];if(id==='neck')return [-75*f];if(id==='head')return [20*f];if(id==='root')return [-12*f,0,35*f];if(id.startsWith('tail'))return [15*f];return;}
  const amp=a==='WALK'?42:a==='ATTACK'?18:26,speed=a==='WALK'?2:1;
  if(id.startsWith('wing'))return [0,a==='HIT'?x*25*hit(p):0,x*wing(amp,0,p*speed)];
  if(id.startsWith('far'))return [0,0,x*wing(amp,-.18,p*speed)];
  if(id==='tail')return [8*S(p),14*S(p)];if(id==='tail2')return [8*S(p-.2),20*S(p-.2)];
  if(id==='neck')return a==='ATTACK'?[p<.4?35*p/.4:-55*hit((p-.4)/.6)+35*Math.max(0,1-(p-.4)/.2)]:a==='HIT'?[40*hit(p)]:[5*S(p),8*S(p)];
  if(id==='head')return a==='ATTACK'?[-20*hit(p)]:[];
  if(id.startsWith('leg'))return [a==='WALK'?-35:10*S(p)];
  if(id==='root'&&a==='HIT')return [20*hit(p),0,18*hit(p)];
 });
/* ---- boxes on bones into the common form: vertices in the space of their bone, matrices a frame */
const RAD=Math.PI/180,move=(x,y,z)=>[1,0,0,x,0,1,0,y,0,0,1,z],rot=(x,y,z)=>{const r=[x,y,z].map(v=>(v<<16>>16)*Math.PI/32768),c=r.map(Math.cos),s=r.map(Math.sin);
 return A.mulm([c[2],-s[2],0,0,s[2],c[2],0,0,0,0,1,0],A.mulm([c[1],0,s[1],0,0,1,0,0,-s[1],0,c[1],0],[1,0,0,0,0,c[0],-s[0],0,0,s[0],c[0],0]));};
function boxed(m){
 const anims=m.anims.map(frames=>frames.map(angles=>{const done=[];m.bones.forEach((b,i)=>{const [px,py,pz]=b.pivot,own=A.mulm(move(px,py,pz),A.mulm(rot(...angles[i]),move(-px,-py,-pz)));done.push(b.parent<0?own:A.mulm(done[b.parent],own));});return done;}));
 return {bones:m.bones.length,verts:m.verts,faces:m.faces,anims};
}
/* ---- a body of SHADOWS: triangles of 11 bones, y down, about 20 units tall; here y up and SCALE times larger */
const GROUND=-30,FLAT=0x100;
const COLOUR={skin:0xd0,coat:0x70,cloth:0xe0,hair:0xa0,shirt:0x00,flesh:0xc0,rags:0xe0,claw:0x00,eye:FLAT|0x3f,dark:FLAT|0x02,oak:0x20};
function shadows(body,anims,SCALE=7){
 const verts=[],faces=[],seen=new Map();
 body.forEach((tris,bone)=>{for(const t of tris){const [a,b,c]=t.p.map(p=>{const v=[...p.map(x=>Math.round(x*SCALE)),bone],k=v.join();if(!seen.has(k)){seen.set(k,verts.length);verts.push(v);}return seen.get(k);});faces.push([a,b,c,COLOUR[t.m]]);}});
 const world=m=>m.map((v,i)=>{const row=i>>2,t=i%4===3?v*SCALE:v;return (row===1?-t:t)+(i===7?GROUND:0);});
 return {bones:body.length,verts,faces,anims:anims.map(frames=>frames.map(f=>f.map(world)))};
}
const detective=()=>{const own=man(),fight=A.bake(false),of=(set,n)=>{const l=(set.list||set.lists).find(a=>a.name===n);return set.frames.slice(l.first,l.first+l.count);};
 return shadows(A.human(),[of(own,'idle'),of(own,'walk'),of(own,'strike'),of(own,'hurt'),of(fight,'fall')]);};
const dog=()=>{const set=D.frames(),of=n=>{const l=set.lists.find(a=>a.name===n);return set.frames.slice(l.first,l.first+l.count);};
 return shadows(D.hound(),[of('stand'),of('walk'),of('lunge'),of('hurt'),[...of('hurt'),...of('lie')]],10);};
const MODELS=[['DETECTIVE',detective()],['DOG',dog()],['SPIDER',boxed(spider)],['DRAGON',boxed(dragon)]];
function source(){
 const o=['; generated by models.cjs, do not edit: default characters of the Game ROM'];
 const list=(a,n,k='w')=>{for(let i=0;i<a.length;i+=n)o.push(` dc.${k} `+a.slice(i,i+n).join(','));};
 MODELS.forEach(([name,m],i)=>{
  o.push(`; ${name}: ${m.bones} bones, ${m.verts.length} vertices, ${m.faces.length} triangles`);
  o.push(`m${i}_head: dc.w ${m.bones},${m.verts.length},${m.faces.length}`,` dc.l m${i}_verts,m${i}_faces`);
  m.anims.forEach((a,k)=>o.push(` dc.w ${a.length}`,` dc.l m${i}_anim${k}`));
  o.push(`m${i}_verts:`);list(m.verts.flat(),16);o.push(`m${i}_faces:`);list(m.faces.flat(),16);
  m.anims.forEach((a,k)=>{o.push(`m${i}_anim${k}:`);list(a.flat(2).map(v=>Math.round(v*65536)),12,'l');});
 });
 return o.join('\n')+'\n';
}
module.exports={MODELS,ANIMS,FRAMES,source};
