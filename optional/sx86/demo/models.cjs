'use strict';
/* Default characters of the Game ROM: boxes on bones, and their animations as angles per frame. Writes data.s. GPL-3.0-only. */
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
const humanoid=build([
 bone('root',-1,[0,0,0],[[0,62,0,30,44,18,0x7c,1.25],[0,36,0,28,10,16,0xac]]),
 bone('head',0,[0,86,0],[[0,100,0,24,24,22,0xdc,.85]]),
 bone('armL',0,[-23,80,0],[[-27,66,0,11,30,11,0x7c]]),bone('foreL',2,[-27,52,0],[[-27,38,0,9,28,9,0xdc]]),
 bone('armR',0,[23,80,0],[[27,66,0,11,30,11,0x7c]]),bone('foreR',4,[27,52,0],[[27,38,0,9,28,9,0xdc],[27,24,-14,5,5,44,0xbc]]),
 bone('legL',0,[-9,34,0],[[-9,18,0,12,32,13,0xec]]),bone('shinL',6,[-9,4,0],[[-9,-14,0,10,34,11,0xac]]),
 bone('legR',0,[9,34,0],[[9,18,0,12,32,13,0xec]]),bone('shinR',8,[9,4,0],[[9,-14,0,10,34,11,0xac]])],
 (a,id,t,p)=>{const L=id.endsWith('L')?1:-1;
  if(a==='IDLE'){if(id.startsWith('arm'))return [0,0,L*(-5-3*S(p))];if(id==='head')return [0,12*S(p),0];if(id==='root')return [2*S(p),0,0];}
  if(a==='WALK'){if(id.startsWith('leg'))return [32*S(p)*L];if(id.startsWith('shin'))return [-30*Math.max(0,S(p+.25)*L)];if(id.startsWith('arm'))return [-28*S(p)*L];if(id.startsWith('fore'))return [20];if(id==='root')return [0,6*S(p),0];}
  if(a==='ATTACK'){const w=p<.4?p/.4:p<.6?1-(p-.4)/.2*1.7:-.7*(1-(p-.6)/.4);if(id==='armR')return [170*w,0,0];if(id==='foreR')return [40*Math.max(0,w)];if(id==='root')return [0,-25*w,0];if(id==='legL')return [15];if(id==='legR')return [-15];}
  if(a==='HIT'){const h=hit(p);if(id==='root')return [22*h];if(id==='head')return [25*h];if(id.startsWith('arm'))return [30*h,0,L*-40*h];}
  if(a==='DEATH'){const f=fall(t);if(id==='root')return [88*f];if(id.startsWith('arm'))return [40*f,0,L*-70*f];if(id==='head')return [15*f];if(id.startsWith('shin'))return [-20*f];}
 });
const legs4=[['FL',-14,-26],['FR',14,-26],['BL',-14,28],['BR',14,28]];
const beast=build([
 bone('root',-1,[0,0,0],[[0,40,0,32,30,72,0x2a,1]]),
 bone('head',0,[0,48,-34],[[0,58,-48,24,24,24,0x2c],[0,52,-64,13,12,16,0xac],[-9,74,-44,6,12,6,0x29,.3],[9,74,-44,6,12,6,0x29,.3]]),
 bone('tail',0,[0,50,36],[[0,52,52,8,8,34,0x29,1]]),
 ...legs4.flatMap(([n,x,z],i)=>[bone('leg'+n,0,[x,30,z],[[x,18,z,11,28,13,0x28]]),bone('paw'+n,3+i*2,[x,6,z],[[x,-9,z,9,30,10,0xac]])])],
 (a,id,t,p)=>{const diag=/FL|BR/.test(id)?1:-1;
  if(a==='IDLE'){if(id==='tail')return [10*S(p),25*S(p*2)];if(id==='head')return [6*S(p),10*S(p)];}
  if(a==='WALK'){if(id.startsWith('leg'))return [28*S(p)*diag];if(id.startsWith('paw'))return [-26*Math.max(0,S(p+.25)*diag)];if(id==='tail')return [0,20*S(p)];if(id==='head')return [5*S(p*2)];}
  if(a==='ATTACK'){const w=hit(p);if(id==='root')return [22*w];if(id==='head')return [p<.5?25*w:-35*w];if(/legF/.test(id))return [70*w];if(/pawF/.test(id))return [30*w];if(/legB/.test(id))return [-22*w];}
  if(a==='HIT'){const h=hit(p);if(id==='root')return [0,0,14*h];if(id==='head')return [-30*h,20*h];if(id==='tail')return [-40*h];}
  if(a==='DEATH'){const f=fall(t);if(id==='root')return [0,0,90*f];if(id.startsWith('leg'))return [(id.includes('F')?35:-35)*f];if(id==='head')return [-25*f];}
 });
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
const MODELS=[['HUMANOID',humanoid],['BEAST',beast],['SPIDER',spider],['DRAGON',dragon]];
function source(){
 const o=['; generated by models.cjs, do not edit: default characters of the Game ROM'];
 const list=(a,n)=>{for(let i=0;i<a.length;i+=n)o.push(' dc.w '+a.slice(i,i+n).join(','));};
 MODELS.forEach(([name,m],i)=>{
  o.push(`; ${name}: ${m.bones.length} bones, ${m.verts.length} vertices, ${m.faces.length} triangles`);
  o.push(`m${i}_head: dc.w ${m.bones.length},${m.verts.length},${m.faces.length}`,` dc.l m${i}_bones,m${i}_verts,m${i}_faces,m${i}_anim`);
  o.push(`m${i}_bones: ; parent, pivot`);for(const b of m.bones)o.push(` dc.w ${[b.parent,...b.pivot].join(',')}`);
  o.push(`m${i}_verts:`);list(m.verts.flat(),16);o.push(`m${i}_faces:`);list(m.faces.flat(),16);o.push(`m${i}_anim:`);list(m.anims.flat(3),18);
 });
 return o.join('\n')+'\n';
}
module.exports={MODELS,ANIMS,FRAMES,source};
