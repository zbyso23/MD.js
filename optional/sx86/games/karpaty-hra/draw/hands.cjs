'use strict';
/* What the hero holds, seen through his eyes; the canvas is the 640 x 274 view, one pixel to one pixel: the sword (rest, gathering, three cuts) and the shield. GPL-3.0-only. */
const {Canvas,M,hash}=require('./paint.cjs');
/* the sword: g the place of the grip, a the blade's angle, len its length; the arm comes from e */
function sword(g,a,len,e,tilt=0,dx=320){
 const c=new Canvas(640,274,1,dx),d=[Math.cos(a),Math.sin(a)],n=[-d[1],d[0]],at=(u,v)=>[g[0]+d[0]*u+n[0]*v,g[1]+d[1]*u+n[1]*v],z=(p,k)=>[p[0],p[1],k];
 const w=k=>11-k*3.2;
 c.plate([at(22,-w(0)),at(len*.82,-w(.82)),at(len,0),at(len*.82,0),at(22,0)],10,M.steel,[-.55-tilt,-.45,.7],2);
 c.plate([at(22,0),at(len*.82,0),at(len,0),at(len*.82,w(.82)),at(22,w(0))],10,M.steel,[.35-tilt,.3,.85],2);
 c.capsule(z(at(26,0),11),z(at(len*.62,0),11),2.2,1.2,M.steel);
 c.capsule(z(at(18,-27),14),z(at(18,27),14),4,4,M.steel);c.ball(z(at(18,-29),15),5.5,5.5,M.steel);c.ball(z(at(18,29),15),5.5,5.5,M.steel);
 c.capsule(z(at(16,0),12),z(at(-26,0),12),6,6,M.wrap);c.ball(z(at(-33,0),14),9.5,9.5,M.steel);c.ball(z(at(-33,0),22),3.5,3.5,M.gold);
 /* the arm: mail sleeve, laced bracer, the glove */
 const wr=at(-9,19),mid=[wr[0]+(e[0]-wr[0])*.5,wr[1]+(e[1]-wr[1])*.5];
 c.capsule([mid[0],mid[1],18],[e[0],e[1],30],30,44,M.mail);c.capsule([wr[0],wr[1],20],[mid[0],mid[1],19],19,29,M.leather);
 for(const t of [.15,.6,.98]){const q=[wr[0]+(mid[0]-wr[0])*t,wr[1]+(mid[1]-wr[1])*t],vx=mid[0]-wr[0],vy=mid[1]-wr[1],l=Math.hypot(vx,vy),r=19+10*t;c.capsule([q[0]-vy/l*r*.93,q[1]+vx/l*r*.93,30],[q[0]+vy/l*r*.93,q[1]-vx/l*r*.93,30],3.4,3.4,M.leather);c.ball([q[0],q[1],19+r+4],3,3,M.gold);}
 c.ball(z(at(-6,9),19),19,17,M.leather,a);
 /* four fingers round the grip, the thumb along it */
 for(let i=0;i<4;i++){const u=9-i*9.2;c.capsule(z(at(u,14),22),z(at(u+1,-2),30),6.4,5.8,M.leather);c.capsule(z(at(u+1,-2),30),z(at(u,-11),20),5.6,4.6,M.leather);}
 c.capsule(z(at(-18,12),26),z(at(6,8),35),7,5,M.leather);
 return c.image();
}
/* a round shield of planks with an iron rim and boss, its face turned by sq (1 = straight at the eye) */
function shield(cx,cy,rx,ry,turn){
 const c=new Canvas(320,274),co=Math.cos(turn),si=Math.sin(turn),at=(u,v)=>[cx+u*rx*co-v*ry*si,cy+u*rx*si+v*ry*co];
 const ring=(r,k=48)=>Array.from({length:k},(_,i)=>at(Math.cos(i*2*Math.PI/k)*r,Math.sin(i*2*Math.PI/k)*r));
 c.plate(ring(1),4,M.wood,[-.15,-.15,1],0);
 for(let i=-3;i<=3;i++){const u=i*.27,h=Math.sqrt(Math.max(0,1-u*u))*.94;c.capsule([...at(u,-h),5],[...at(u,h),5],1.3,1.3,M.dark);}
 /* the painted cross and its eight arms */
 for(let i=0;i<8;i++){const a=i*Math.PI/4,L_=i&1?.52:.74;c.plate([at(Math.cos(a-.2)*.2,Math.sin(a-.2)*.2),at(Math.cos(a-.09)*L_,Math.sin(a-.09)*L_),at(Math.cos(a)*(L_-.07),Math.sin(a)*(L_-.07)),at(Math.cos(a+.09)*L_,Math.sin(a+.09)*L_),at(Math.cos(a+.2)*.2,Math.sin(a+.2)*.2)],6,M.red,[-.2,-.2,1],1);}
 const edge=ring(.95,40);edge.forEach((p,i)=>c.capsule([...p,9],[...edge[(i+1)%edge.length],9],rx*.06,rx*.06,M.steel));
 edge.forEach((p,i)=>{if(!(i%4))c.ball([...p,17],3.4,3.4,M.rust);});
 c.ball([...at(0,0),9],rx*.24,ry*.24,M.steel,turn);c.ball([...at(0,0),9+rx*.2],rx*.07,ry*.07,M.gold);
 for(let i=0;i<14;i++){const u=(hash(i,1,9)-.5)*1.5,v=(hash(i,2,9)-.5)*1.5;if(u*u+v*v<.7&&u*u+v*v>.09)c.capsule([...at(u,v),7],[...at(u+.09*(hash(i,3,9)-.3),v+.12),7],1,.6,M.leather);}
 return c.image();
}
/* the axe and the arm that holds it, upright, 128 x 256: the wrist (the turning point) is at 64,264/320 of the height */
function axe(){
 const c=new Canvas(128,256),z=(x,y,k)=>[x,y,k];
 c.capsule(z(64,28,10),z(64,236,12),7,8,M.wood);
 c.plate([[58,30],[40,22],[16,8],[6,40],[8,78],[18,104],[30,84],[46,70],[58,66]],14,M.steel,[-.45,-.3,.85],3);
 c.plate([[70,34],[88,40],[96,50],[70,62]],14,M.steel,[.4,-.3,.85],3);
 c.capsule(z(16,12,18),z(9,60,18),2,2,M.steel);c.capsule(z(9,60,18),z(18,100,18),2,2,M.steel);
 for(const y of [30,66]){c.capsule(z(55,y,20),z(73,y,20),4,4,M.steel);c.ball(z(64,y,26),3,3,M.gold);}
 c.capsule(z(64,150,16),z(64,196,16),9,9,M.wrap);c.ball(z(64,240,18),9,8,M.steel);
 c.capsule(z(70,214,20),z(86,256,22),18,27,M.leather);c.capsule(z(82,246,20),z(96,262,20),28,34,M.mail);
 c.ball(z(66,206,26),19,18,M.leather);
 for(let i=0;i<4;i++){const y=190+i*10;c.capsule(z(80,y,30),z(62,y+1,40),6.4,5.8,M.leather);c.capsule(z(62,y+1,40),z(48,y,28),5.6,4.6,M.leather);}
 c.capsule(z(78,222,34),z(56,196,44),7,5,M.leather);
 return c.image();
}
module.exports=()=>({
 axe:axe(),
 'sword-rest':sword([236,222],-1.08,190,[352,300]),
 'sword-charge':sword([268,186],-1.42,176,[360,300],.2),
 'sword-cut-0':sword([232,160],-2.15,180,[352,268],0,300),
 'sword-cut-1':sword([168,188],-2.75,185,[340,262],-.3,220),
 'sword-cut-2':sword([104,244],2.85,170,[290,300],-.45,140),
 'shield-rest':shield(34,262,104,100,-.15),
 'shield-block':shield(112,186,118,122,.04),
});
