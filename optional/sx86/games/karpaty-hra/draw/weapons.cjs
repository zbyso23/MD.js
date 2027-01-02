'use strict';
/* The bow, the staff of the green stone and the torch, through the hero's eyes (320 x 274 units, shown twice as large). GPL-3.0-only. */
const {Canvas,M,mat,hash}=require('./paint.cjs');
M.glow=mat(['#06342e','#0c6a58','#18b494','#54f0cc','#c0fff0','#ffffff'],{shine:.8});
M.horn=mat(['#3a2c1c','#6e5a3c','#a89068','#d8c498','#f4e8c8'],{shine:.5});
M.flame=mat(['#8a2404','#d85408','#f89418','#ffd040','#fff4b0']);
M.cloth=mat(['#200606','#400c0c','#641414','#86201a','#a8342a'],{tex:(x,y)=>Math.sin((x+y*.6)/4)*.12});
/* arm from the corner e to the wrist w: red cloth, mail, laced bracer */
function arm(c,w,e,z=20){const at=t=>[w[0]+(e[0]-w[0])*t,w[1]+(e[1]-w[1])*t,z+t*10],vx=e[0]-w[0],vy=e[1]-w[1],l=Math.hypot(vx,vy),n=[-vy/l,vx/l];
 c.capsule(at(.72),at(1.1),30,40,M.cloth);c.capsule(at(.46),at(.74),24,29,M.mail);c.capsule(at(0),at(.48),14,23,M.leather);
 for(const t of [.06,.24,.44]){const q=at(t),r=14+18*t;c.capsule([q[0]+n[0]*r*.9,q[1]+n[1]*r*.9,q[2]+14],[q[0]-n[0]*r*.9,q[1]-n[1]*r*.9,q[2]+14],3,3,M.leather);c.ball([q[0],q[1],q[2]+r+1],2.6,2.6,M.gold);}}
/* a fist round a shaft that runs in direction a through g; knuckles towards side */
function fist(c,g,a,side=1,z=30){const d=[Math.cos(a),Math.sin(a)],n=[-d[1]*side,d[0]*side],at=(u,v,k)=>[g[0]+d[0]*u+n[0]*v,g[1]+d[1]*u+n[1]*v,k];
 c.ball(at(-2,12,z-6),18,16,M.leather,a);for(let i=0;i<4;i++){const u=13-i*9;c.capsule(at(u,13,z),at(u,-6,z+8),6.2,5.6,M.leather);c.capsule(at(u,-6,z+8),at(u,-12,z-4),5.4,4.4,M.leather);}
 c.capsule(at(-18,10,z+2),at(6,6,z+10),6.5,5,M.leather);}
const curve=(c,pts,r,z,m)=>{for(let i=0;i+1<pts.length;i++)c.capsule([pts[i][0],pts[i][1],z],[pts[i+1][0],pts[i+1][1],z],r(i/(pts.length-1)),r((i+1)/(pts.length-1)),m);};
const bez=(a,b,d,n=24)=>Array.from({length:n+1},(_,i)=>{const t=i/n;return [(1-t)**2*a[0]+2*t*(1-t)*b[0]+t*t*d[0],(1-t)**2*a[1]+2*t*(1-t)*b[1]+t*t*d[1]];});
/* the bow held across and low: rest */
function bowRest(){const c=new Canvas(640,274,1,160);
 const limb=[...bez([26,104],[20,176],[92,198]),...bez([92,198],[170,226],[196,262],12),...bez([196,262],[214,276],[236,258],8)];
 curve(c,bez([30,108],[60,214],[232,262],40),()=>.8,6,M.horn);
 curve(c,limb,t=>3+7*Math.sin(Math.PI*t),12,M.wood);curve(c,bez([26,104],[23,88],[40,82],8),t=>4-3*t,13,M.horn);curve(c,bez([236,258],[250,244],[262,244],6),t=>4-3*t,13,M.horn);
 for(const [a,b] of [[[30,126],[36,144]],[[196,260],[208,268]],[[86,194],[112,204]]])c.capsule([...a,20],[...b,20],6.5,6.5,M.wrap);
 arm(c,[106,212],[-10,300]);fist(c,[116,204],.36,1);return c.image();}
/* drawn: the bow upright before the eye, the arrow running into the picture; pull 0..1; loosed: no arrow, the string straight */
function bowDrawn(pull,loosed){const c=new Canvas(640,274,1,160),x=192-pull*6,grip=[x+4,212-pull*8];
 const upper=bez([x-14,6],[x+30+pull*14,72],[grip[0],grip[1]-20],30),lower=bez([grip[0],grip[1]+20],[x+22+pull*10,262],[x-6,300],16);
 curve(c,upper,t=>3.5+5*t,10,M.wood);curve(c,lower,t=>8.5-4*t,10,M.wood);c.capsule([grip[0],grip[1]-24,14],[grip[0],grip[1]+22,14],9.5,9.5,M.wrap);
 const nock=loosed?[x-10,150]:[172-pull*8,300];curve(c,[[x-14,6],nock],()=>.7,4,M.horn);curve(c,[nock,[x-6,300]],()=>.7,4,M.horn);
 arm(c,[grip[0]-24,grip[1]+14],[10,300],18);fist(c,[grip[0]-2,grip[1]+2],1.57,1,28);
 if(!loosed){const tip=[164,168+pull*10];c.capsule([178,290,44],[tip[0],tip[1],30],5.5,2.4,M.wood);c.plate([[tip[0]-7,tip[1]+6],[tip[0],tip[1]-16],[tip[0]+7,tip[1]+6],[tip[0],tip[1]+1]],50,M.steel,[-.3,-.4,.9],2);}
 return c.image();}
/* the staff: g the hand, h the head; power 0..2 makes the stone burn; bolt: lightning to the middle of the view */
function staff(g,h,power,bolt,seed=1){const c=new Canvas(640,274,1,160),vx=h[0]-g[0],vy=h[1]-g[1],l=Math.hypot(vx,vy),d=[vx/l,vy/l],n=[-d[1],d[0]],at=(u,v,z=12)=>[g[0]+d[0]*u+n[0]*v,g[1]+d[1]*u+n[1]*v,z];
 /* twisted wood */
 for(const [ph,r,m] of [[0,7,M.wood],[3.14,5,M.leather]])for(let u=-70;u<l-14;u+=6)c.capsule(at(u,Math.sin(u/17+ph)*3.5,12+Math.cos(u/17+ph)*4),at(u+6,Math.sin((u+6)/17+ph)*3.5,12+Math.cos((u+6)/17+ph)*4),r,r,m);
 for(const u of [34,l-26,-46]){c.capsule(at(u,-9,20),at(u,9,20),4.5,4.5,M.gold);c.capsule(at(u+7,-8,18),at(u+7,8,18),2,2,M.gold);}
 /* the roots that hold the stone */
 for(const [s,k] of [[-1,1],[1,1],[-1,.5],[1,.55]])curve(c,bez(at(l-18,s*4),at(l+4,s*30*k),at(l+30*k+4,s*10*k),12),t=>4.5-3.5*t,14+k*4,M.wood);
 const [sx,sy]=h,R=9+power*2;
 c.plate([[sx,sy-R*1.7],[sx+R,sy-R*.5],[sx+R*.7,sy+R],[sx-R*.7,sy+R],[sx-R,sy-R*.5]],26,M.glow,[-.4,-.5,.75],5);c.plate([[sx,sy-R*1.4],[sx+R*.3,sy],[sx,sy+R*.8],[sx-R*.6,sy-R*.3]],28,M.glow,[-.7,-.6,.4],2);
 for(let i=0;i<power*9;i++){const a=hash(i,1,seed)*6.28,r=R+4+hash(i,2,seed)*18*power;c.ball([sx+Math.cos(a)*r,sy+Math.sin(a)*r,30],1+hash(i,3,seed)*1.6,1+hash(i,3,seed)*1.6,M.glow);}
 arm(c,at(-22,16),[340,300],22);fist(c,g,Math.atan2(d[1],d[0]),-1,30);
 if(bolt){const to=[160,132];const path=(a,b,j,s,w)=>{let p=a;for(let i=1;i<=j;i++){const t=i/j,q=i===j?b:[a[0]+(b[0]-a[0])*t+(hash(i,s,seed)-.5)*26,a[1]+(b[1]-a[1])*t+(hash(i,s+1,seed)-.5)*26];c.capsule([p[0],p[1],60],[q[0],q[1],60],w*(1-t*.4),w*(1-(i+1)/(j+1)*.4),M.glow);p=q;}};
  path([sx,sy-6],to,9,3,3.6);path([sx,sy-6],to,7,7,1.6);for(let k=0;k<4;k++){const t=.25+k*.2,a=[sx+(to[0]-sx)*t,sy+(to[1]-sy)*t];path(a,[a[0]+(hash(k,11,seed)-.5)*90,a[1]+(hash(k,12,seed)-.5)*90],4,13+k,1.1);}
  c.ball([...to,64],11,11,M.glow);for(let i=0;i<9;i++){const a=i*.7+seed;c.capsule([...to,63],[to[0]+Math.cos(a)*(20+hash(i,9,seed)*20),to[1]+Math.sin(a)*(20+hash(i,9,seed)*20),62],2.6,.5,M.glow);}}
 return c.image();}
function torch(k){const c=new Canvas(320,274),g=[62,226],top=[84,160];
 c.capsule([44,282,12],[...top,14],6,8,M.wood);c.capsule([78,176,18],[...top,18],11,12,M.wrap);
 for(let i=0;i<26;i++){const t=hash(i,1,k+30),x=top[0]+(hash(i,2,k+30)-.5)*30*(1-t),y=top[1]-4-t*58,r=(1-t)*11+2;c.ball([x+Math.sin(t*7+k*2)*8*t,y,20+(1-Math.abs(x-top[0])/20)*6+t*2],r*.75,r,M.flame,(hash(i,3,k)-.5));}
 arm(c,[46,246],[-20,306]);fist(c,g,-1.28,-1,30);return c.image();}
module.exports=()=>({
 'bow-rest':bowRest(),'bow-draw-0':bowDrawn(0),'bow-draw-1':bowDrawn(1),'bow-loose':bowDrawn(.15,true),
 'staff-rest':staff([262,214],[290,50],0),'staff-cast-0':staff([266,222],[268,66],1,false,3),'staff-cast-1':staff([262,218],[222,108],2,true,5),'staff-cast-2':staff([262,218],[224,106],2,true,9),
 'torch-0':torch(0),'torch-1':torch(1),'torch-2':torch(2),
});
Object.assign(module.exports,{bowRest,bowDrawn,staff});
