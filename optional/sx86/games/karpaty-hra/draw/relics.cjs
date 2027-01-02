'use strict';
/* The weapons of the full game, through the hero's eyes (640 x 274): swords of ice, of fire and of the stars (rest, gathering, three cuts), the mace,
 * the bow of the stag, the crowned staff and the shield of light. GPL-3.0-only. */
const {Canvas,M,mat,hash}=require('./paint.cjs');
const W=require('./weapons.cjs');
M.ice=mat(['#0c2a5c','#1a52a0','#2c88d8','#68c0f4','#b4e8ff','#ffffff'],{shine:.9,tex:(x,y)=>(hash((x+y)/7|0,(x-y)/5|0,111)-.5)*.3});
M.fire=mat(['#6c1400','#b43200','#ec6400','#ffa014','#ffd648','#fff6c0'],{tex:(x,y)=>(hash(x/3|0,y/4|0,112)-.5)*.5+.18});
M.night=mat(['#0e0824','#1e1044','#34206c','#503898','#7c60c4','#b49cec'],{shine:.8});
M.star=mat(['#6c30c0','#a868f0','#d8b0ff','#ffffff'],{shine:.6});
M.silver=mat(['#262c3c','#4c566c','#7c889c','#b0bcce','#e0e8f4','#ffffff'],{shine:.7});
M.light=mat(['#0a5448','#14907c','#30d0b0','#8cf8e0','#e8fff8'],{shine:.5});
M.sun=mat(['#6c4800','#b48400','#ecbc24','#ffe068','#fff8c8'],{shine:.6});
M.hide=mat(['#2a120a','#4c2414','#743c20','#9c5830','#c47c48','#e4a470']);
M.gem=mat(['#08185c','#1438b4','#3c74f4','#b0d0ff'],{shine:1});
M.ruby2=mat(['#48040c','#94101c','#e0303c','#ffa0a8'],{shine:1});
const KIND={ice:{blade:M.ice,core:M.silver,guard:M.silver,gem:M.gem},fire:{blade:M.rust,core:M.fire,guard:M.gold,gem:M.ruby2},magic:{blade:M.silver,core:M.night,guard:M.gold,gem:M.star}};
function arm(c,wr,e){const mid=[wr[0]+(e[0]-wr[0])*.5,wr[1]+(e[1]-wr[1])*.5];
 c.capsule([mid[0],mid[1],18],[e[0],e[1],30],30,44,M.mail);c.capsule([wr[0],wr[1],20],[mid[0],mid[1],19],19,29,M.leather);
 for(const t of [.15,.6,.98]){const q=[wr[0]+(mid[0]-wr[0])*t,wr[1]+(mid[1]-wr[1])*t],vx=mid[0]-wr[0],vy=mid[1]-wr[1],l=Math.hypot(vx,vy),r=19+10*t;c.capsule([q[0]-vy/l*r*.93,q[1]+vx/l*r*.93,30],[q[0]+vy/l*r*.93,q[1]-vx/l*r*.93,30],3.4,3.4,M.leather);c.ball([q[0],q[1],19+r+4],3,3,M.gold);}}
function hand(c,at,z,a){c.ball(z(at(-6,9),19),19,17,M.leather,a);for(let i=0;i<4;i++){const u=9-i*9.2;c.capsule(z(at(u,14),22),z(at(u+1,-2),30),6.4,5.8,M.leather);c.capsule(z(at(u+1,-2),30),z(at(u,-11),20),5.6,4.6,M.leather);}c.capsule(z(at(-18,12),26),z(at(6,8),35),7,5,M.leather);}
const frame=(g,a)=>{const d=[Math.cos(a),Math.sin(a)],n=[-d[1],d[0]];return [(u,v)=>[g[0]+d[0]*u+n[0]*v,g[1]+d[1]*u+n[1]*v],(p,k)=>[p[0],p[1],k]];};
function sword(kind,g,a,len,e,tilt,dx,phase){
 const c=new Canvas(640,274,1,dx),[at,z]=frame(g,a),k=KIND[kind],w=t=>17-t*6;
 c.plate([at(22,-w(0)),at(len*.8,-w(.8)),at(len,0),at(len*.8,0),at(22,0)],10,k.blade,[-.55-tilt,-.45,.7],3);
 c.plate([at(22,0),at(len*.8,0),at(len,0),at(len*.8,w(.8)),at(22,w(0))],10,k.blade,[.35-tilt,.3,.85],3);
 if(kind==='ice'){for(let i=1;i<6;i++){const u=26+i*(len-50)/6;for(const s of [-1,1])c.capsule(z(at(u,0),16),z(at(u+13,s*9),16),1.5,.5,M.silver);}c.capsule(z(at(24,0),15),z(at(len*.8,0),15),1.8,1,M.silver);
  for(let i=0;i<26;i++)c.ball(z(at(30+hash(i,phase,113)*len,(hash(i,phase+1,113)-.5)*66),24),1+hash(i,3,113)*1.8,1+hash(i,3,113)*1.8,M.ice);}
 if(kind==='fire'){c.capsule(z(at(28,0),14),z(at(len*.72,0),14),3,1,M.fire);for(let i=1;i<7;i++){const u=24+i*(len-40)/7;c.capsule(z(at(u,0),15),z(at(u+12,(i&1?7:-7)),15),1.8,.7,M.fire);}
  for(let i=0;i<34;i++){const t=hash(i,1,114),s=i&1?1:-1,u=26+t*(len-26),o=s*w(t*.9),f=10+hash(i,phase,115)*22;c.capsule(z(at(u,o),9),z(at(u+f,o+s*f*.5*hash(i,phase+2,115)),9),4.4,.5,M.fire);}}
 if(kind==='magic'){c.plate([at(26,-6),at(len*.76,-4),at(len*.86,0),at(len*.76,4),at(26,6)],14,M.night,[-.1,-.1,1],2);let prev;for(let i=0;i<7;i++){const p=at(38+i*(len*.72-38)/6,(i&1?3.4:-3.4));if(prev)c.capsule(z(prev,17),z(p,17),.8,.8,M.star);c.ball(z(p,19),2.8,2.8,M.star);prev=p;}
  for(let i=0;i<12;i++)c.ball(z(at(40+hash(i,phase,116)*len,(hash(i,phase+1,116)-.5)*60),24),1+hash(i,2,116),1+hash(i,2,116),M.star);}
 /* the guard of each: frost's branches, a dragon's wings, a crescent */
 if(kind==='ice')for(const s of [-1,1]){c.capsule(z(at(16,0),15),z(at(22,s*40),15),5,2,k.guard);for(const [v,u] of [[16,38],[28,40],[38,36]])c.capsule(z(at(20,s*v*.9),15),z(at(u,s*(v+6)),15),2.6,.6,k.guard);c.capsule(z(at(18,s*24),15),z(at(4,s*34),15),2.6,.6,k.guard);}
 if(kind==='fire')for(const s of [-1,1]){c.plate([at(12,s*4),at(34,s*34),at(30,s*52),at(20,s*36),at(8,s*44),at(8,s*24),at(-2,s*28),at(6,s*6)],15,k.guard,[-.3,-.4,.85],3);c.capsule(z(at(12,s*6),18),z(at(30,s*50),18),3,1,k.guard);}
 if(kind==='magic')for(const s of [-1,1]){c.capsule(z(at(14,0),15),z(at(18,s*22),15),6,5,k.guard);c.capsule(z(at(18,s*22),15),z(at(30,s*34),15),5,3,k.guard);c.capsule(z(at(30,s*34),15),z(at(46,s*32),15),3,.6,k.guard);}
 c.ball(z(at(15,0),22),9,9,k.gem);
 c.capsule(z(at(12,0),12),z(at(-26,0),12),6,6,M.wrap);c.ball(z(at(-33,0),14),9.5,9.5,k.guard);c.ball(z(at(-33,0),22),4,4,k.gem);
 arm(c,at(-9,19),e);hand(c,at,z,a);return c.image();
}
const POSE={rest:[[206,226],-1.14,190,[330,300],0,320],charge:[[246,190],-1.42,176,[360,300],.2,320],'cut-0':[[232,160],-2.15,180,[352,268],0,300],'cut-1':[[168,188],-2.75,185,[340,262],-.3,220],'cut-2':[[104,244],2.85,170,[290,300],-.45,140]};
function mace([g,a,len,e,,dx]){
 const c=new Canvas(640,274,1,dx),[at,z]=frame(g,a),L=len*.86,h=at(L,0);
 c.capsule(z(at(-34,0),12),z(at(L-20,0),12),7,8,M.wood);
 for(const u of [-30,34,L-30]){c.capsule(z(at(u,-9),20),z(at(u,9),20),4,4,M.gold);}
 for(let i=0;i<8;i++){const A=a+i*Math.PI/4,tip=[h[0]+Math.cos(A)*36,h[1]+Math.sin(A)*36],l=[h[0]+Math.cos(A-.38)*19,h[1]+Math.sin(A-.38)*19],r=[h[0]+Math.cos(A+.38)*19,h[1]+Math.sin(A+.38)*19];c.plate([h,l,tip,r],16,M.rust,[Math.cos(A)*.6,Math.sin(A)*.6,.65],3);}
 c.ball(z(h,18),18,18,M.steel);c.ball(z(h,36),6,6,M.gold);
 for(let i=0;i<7;i++)c.capsule(z(at(L-34,8),24),z([at(L-34,14)[0]+(i-3)*3,at(L-34,14)[1]+30],24),1.6,.7,M.red);
 arm(c,at(-9,19),e);hand(c,at,z,a);return c.image();
}
/* the bow of the stag: the plain bow in green and gold, the arrow of light over it */
function stagBow(draw,pull,loosed){
 const keep=[M.wood,M.horn,M.steel];M.wood=M.plume||mat(['#04140e','#0a3020','#125038','#1e7450','#3ca070'],{shine:.6});M.horn=M.sun;M.steel=M.light;
 const img=draw==='rest'?W.bowRest():W.bowDrawn(pull,loosed);[M.wood,M.horn,M.steel]=keep;
 const c=new Canvas(640,274,1,160);
 if(draw!=='rest'&&!loosed){const tip=[164,168+pull*10];c.capsule([178,290,46],[tip[0],tip[1],32],3.4,2,M.light);c.plate([[tip[0]-9,tip[1]+10],[tip[0],tip[1]-18],[tip[0]+9,tip[1]+10],[tip[0],tip[1]+3]],52,M.light,[-.3,-.4,.9],2);
  for(const s of [-1,1])c.plate([[175,262],[178+s*18,286],[176,282]],52,M.light,[0,0,1],1);for(let i=0;i<24;i++){const t=hash(i,1,117);c.ball([164+t*14+(hash(i,2,117)-.5)*44,tip[1]+t*110,56],1+hash(i,3,117)*1.8,1+hash(i,3,117)*1.8,i&1?M.light:M.sun);}}
 const over=c.image(false);over.p.forEach((q,i)=>{if(q)img.p[i]=q;});return img;
}
/* the shield of light, cast by the left hand: rings, rays and a sun; phase turns it */
function ward(phase){
 const c=new Canvas(640,274,1,0),cx=170,cy=140,R=104;
 const ring=(r,w,m,z)=>{for(let i=0;i<60;i++){const a=i*Math.PI/30,b=a+Math.PI/30;c.capsule([cx+Math.cos(a)*r,cy+Math.sin(a)*r,z],[cx+Math.cos(b)*r,cy+Math.sin(b)*r,z],w,w,m);}};
 ring(R,3,M.light,4);ring(R-9,1.4,M.light,4);ring(R*.62,1.8,M.light,4);ring(R*.3,2.4,M.sun,6);
 for(let i=0;i<4;i++){const a=i*Math.PI/2+phase*.2,tip=[cx+Math.cos(a)*(R-4),cy+Math.sin(a)*(R-4)],n=[-Math.sin(a)*9,Math.cos(a)*9];c.plate([[cx+n[0],cy+n[1]],tip,[cx-n[0],cy-n[1]]],7,M.sun,[-.3,-.4,.9],2);}
 for(let i=0;i<12;i++){const a=i*Math.PI/6-phase*.25;c.capsule([cx+Math.cos(a)*R*.32,cy+Math.sin(a)*R*.32,6],[cx+Math.cos(a)*R*.5,cy+Math.sin(a)*R*.5,6],2,.4,M.sun);const s=[cx+Math.cos(a+.26)*R*.78,cy+Math.sin(a+.26)*R*.78,8];c.ball(s,2.6,2.6,M.sun);for(let k=0;k<4;k++){const b=k*Math.PI/2;c.capsule(s,[s[0]+Math.cos(b)*7,s[1]+Math.sin(b)*7,8],1.2,.3,M.light);}}
 c.ball([cx,cy,10],13,13,M.sun);
 /* the open hand before it, from below left */
 const wr=[108,222];arm(c,wr,[10,300]);c.ball([wr[0]+16,wr[1]-16,30],21,23,M.hide,.6);
 const finger=(a,b,d,r)=>{c.capsule([...a,32],[...b,30],r,r*.86,M.hide);c.capsule([...b,30],[...d,28],r*.86,r*.64,M.hide);};
 finger([112,196],[104,166],[102,142],7.6);finger([125,192],[128,156],[132,130],8);finger([138,198],[150,168],[161,148],7.6);finger([146,210],[164,192],[178,180],6.4);finger([132,222],[158,226],[180,218],8);
 return c.image();
}
module.exports=()=>{const out={};
 for(const kind of Object.keys(KIND))Object.entries(POSE).forEach(([n,p],i)=>out[`${kind}sword-${n}`]=sword(kind,...p,i+1));
 for(const [n,p] of Object.entries(POSE))out['mace-'+n]=mace(p);
 out['stagbow-rest']=stagBow('rest');out['stagbow-draw-0']=stagBow('d',0);out['stagbow-draw-1']=stagBow('d',1);out['stagbow-loose']=stagBow('d',.15,true);
 out['crownstaff-rest']=W.staff([262,214],[290,50],1,false,2);out['crownstaff-cast-0']=W.staff([266,222],[268,66],2,false,3);out['crownstaff-cast-1']=W.staff([262,218],[222,108],2,true,15);out['crownstaff-cast-2']=W.staff([262,218],[224,106],2,true,19);
 out['ward-0']=ward(0);out['ward-1']=ward(1);
 return out;};
