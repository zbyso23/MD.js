'use strict';
/* Five more of the Demo: wolf, robber, restless dead, will-o'-the-wisp, guardian of the shrine. 160 x 200 units, 128 x 160 pixels.
 * Each has idle 2, walk 4, windup 2, attack 3, hurt 1, death 3 (the last one lies). GPL-3.0-only. */
const {Canvas,M,mat,hash}=require('./paint.cjs');
M.fur=mat(['#121214','#26262a','#424044','#66625e','#948c82','#c4baa8'],{tex:(x,y)=>(noiseLine(x,y)-.5)*.55});
function noiseLine(x,y){return hash((x+y*.5)/1.3|0,y/3.5|0,41);}
M.pale=mat(['#1c1c1a','#3a3a32','#5e5c4e','#868270','#aea890','#d4ceb4'],{tex:(x,y)=>(hash(x/2|0,y/2|0,42)-.5)*.25});
M.skin=mat(['#2a140e','#4e2a1c','#7c4a32','#a86c4a','#cc9066','#ecb88c']);
M.hair=mat(['#0a0605','#1a100c','#2e1e14','#4a3220'],{tex:(x,y)=>(noiseLine(x,y)-.5)*.6});
M.shroud=mat(['#1e1c1c','#3c3834','#625c52','#8c8476','#b8ae9c','#dcd4c0'],{tex:(x,y)=>Math.sin(x/3.2+Math.sin(y/9)*1.5)*.14});
M.green=mat(['#0e1208','#1e2612','#323c1c','#4a5628','#687438'],{tex:(x,y)=>Math.sin(x/4+y/11)*.12});
M.black=mat(['#050406','#0e0c12','#1a1820','#2a2832','#40404e'],{shine:.3});
M.water=mat(['#06342e','#0c6a58','#18b494','#54f0cc','#c0fff0','#ffffff'],{shine:.8});
M.blood=mat(['#2a0204','#580608','#8e100c','#c02014']);
const W=160,H=200,canvas=()=>new Canvas(W,H,.8);
const add=(a,b)=>a.map((v,i)=>v+(b[i]||0));
const limb=(c,a,b,ra,rb,m)=>{c.capsule(a,b,ra,rb,m);c.ball(b,rb*1.05,rb*1.05,m);};
/* ---- a man: the joints of the skeleton, dressed by 'kind' */
const BASE={head:[80,40,14],chest:[80,72,6],hip:[80,112,0],sr:[60,62,6],er:[40,86,10],hr:[38,66,22],sl:[100,62,6],el:[120,88,16],hl:[118,108,32],kr:[66,150,4],fr:[58,188,0],kl:[96,148,8],fl:[104,188,6],a:-1.8};
const pose=o=>{const p=JSON.parse(JSON.stringify(BASE));for(const [k,v] of Object.entries(o||{}))p[k]=Array.isArray(v)?add(p[k],v):v;return p;};
const b=y=>({head:[0,y],chest:[0,y],hip:[0,y*.5],sr:[0,y],sl:[0,y],er:[0,y],el:[0,y],hr:[0,y],hl:[0,y]});
const MAN={
 idle:[pose(),pose({...b(2),hl:[0,4]})],
 walk:[pose({kr:[-6,-14,12],fr:[-2,-22,16],fl:[4,0,-8],head:[-2,3],chest:[-2,2],hl:[6,-10,6],el:[3,-4],hr:[-2,4]}),pose({...b(-3),fr:[5,2],fl:[-3,-2]}),
  pose({kl:[6,-14,12],fl:[2,-22,16],fr:[-4,0,-8],head:[2,3],chest:[2,2],hl:[-10,6,-8],hr:[3,-4]}),pose({...b(-3),fl:[-5,2],fr:[3,-2]})],
 windup:[pose({er:[-10,-14],hr:[0,-18,-4],a:-2.3,chest:[2,0],hl:[-2,2]}),pose({er:[-8,-30,-6],hr:[6,-32,-10],a:-2.75,head:[5,1],chest:[4,0],hl:[-10,4]})],
 attack:[pose({er:[-6,-24,12],hr:[10,-20,26],a:-1.85,head:[-2,4],chest:[0,3]}),pose({er:[4,6,24],hr:[28,14,46],a:.3,head:[2,12,8],chest:[2,8,6]}),pose({er:[12,26,20],hr:[46,48,34],a:1.15,head:[4,16,8],chest:[4,10,6],hl:[4,-6]})],
 hurt:[pose({head:[12,-4,-8],chest:[7,0,-6],er:[-6,8],hr:[-6,14],a:-2.5,el:[10,-14],hl:[8,-30,-10]})],
 death:[pose({head:[16,22,-4],chest:[8,18],hip:[2,14],sr:[6,18],sl:[10,20],er:[-6,30],el:[6,28],hr:[-6,56],hl:[10,40],kr:[-10,4],kl:[10,6],a:1.9}),
  pose({head:[-6,84],chest:[-4,60],hip:[-2,44],sr:[-6,62],sl:[0,64],er:[-8,76],el:[10,74],hr:[-6,100],hl:[6,76],kr:[-22,20],kl:[22,22],a:2.9})],
};
const dir=(h,a)=>(u,v,z=h[2])=>[h[0]+Math.cos(a)*u-Math.sin(a)*v,h[1]+Math.sin(a)*u+Math.cos(a)*v,z];
const xy=p=>[p[0],p[1]];
function fist(c,h,m){c.ball(h,7,6.5,m);for(let i=0;i<4;i++)c.ball([h[0]-5+i*3.4,h[1]+3,h[2]+4],2.4,3,m);}
function man(kind,p){
 const c=canvas(),{head,chest,hip,sr,er,hr,sl,el,hl,kr,fr,kl,fl}=p,[x,y,z]=head;
 const robber=kind==='robber',dead=kind==='dead',guard=kind==='guardian';
 /* behind: the cloak */
 if(robber||guard){const m=robber?M.red:M.black,pts=[[sr[0]-2,sr[1]-6],[sl[0]+2,sl[1]-6],[sl[0]+14,sl[1]+40]];for(let i=7;i>=0;i--){const X=hip[0]-36+i*10;pts.push([X+5,hip[1]+46+hash(i,1,50)*16],[X,hip[1]+58-hash(i,2,50)*8]);}pts.push([sr[0]-14,sr[1]+40]);c.plate(pts,-8,m,[.1,-.1,1],7);}
 /* legs */
 for(const [k,f,s] of [[kr,fr,-1],[kl,fl,1]]){const h=[hip[0]+s*10,hip[1]+2,hip[2]];
  if(!dead){limb(c,h,k,guard?11:9,guard?8:6.5,guard?M.black:M.leather);limb(c,k,f,guard?8:6.5,guard?6:4.5,guard?M.steel:M.leather);c.capsule([f[0],f[1]+2,f[2]+2],[f[0]+s*11,f[1]+6,f[2]+12],6,4.5,guard?M.black:M.leather);
   if(guard)c.ball([k[0],k[1],k[2]+7],6,7,M.steel);else c.capsule([f[0]-5,f[1]-8,f[2]+5],[f[0]+5,f[1]-8,f[2]+5],2,2,M.wrap);}}
 if(dead){const pts=[[chest[0]-22,chest[1]],[chest[0]+22,chest[1]],[hip[0]+28,hip[1]+30]];for(let i=8;i>=0;i--){const X=hip[0]-30+i*7.4;pts.push([X+3,hip[1]+44+hash(i,3,51)*34],[X,hip[1]+66+hash(i,4,51)*20]);}c.plate(pts,2,M.shroud,[-.1,0,1],6);}
 /* body */
 if(robber){c.capsule([chest[0],chest[1]-6,chest[2]],[hip[0],hip[1],hip[2]],20,16,M.green);c.plate([[sr[0]+2,sr[1]],[sl[0]-2,sl[1]],[hip[0]+18,hip[1]+22],[hip[0]-18,hip[1]+24]],chest[2]+18,M.green,[-.2,-.1,1],6);
  c.capsule([chest[0]-18,chest[1]-14,chest[2]+22],[hip[0]+16,hip[1]-6,hip[2]+22],3.4,3.4,M.leather);c.capsule([hip[0]-18,hip[1]-2,22],[hip[0]+18,hip[1]-4,22],4,4,M.leather);c.ball([hip[0],hip[1]-3,28],5,5,M.gold);c.ball([hip[0]+16,hip[1]+8,24],8,10,M.leather);}
 if(dead){c.capsule([chest[0],chest[1]-6,chest[2]],[hip[0],hip[1],hip[2]],18,13,M.pale);for(let i=0;i<4;i++)for(const s of [-1,1])c.capsule([chest[0]+s*2,chest[1]+i*8,chest[2]+18],[chest[0]+s*15,chest[1]+4+i*8,chest[2]+10],2,1.4,M.pale);
  c.capsule([sr[0],sr[1],16],[hip[0]-6,hip[1],20],9,6,M.shroud);c.capsule([sl[0],sl[1],16],[hip[0]+12,hip[1]-16,18],8,4,M.shroud);}
 if(guard){c.capsule([sr[0]+4,sr[1]+4,2],[sl[0]-4,sl[1]+4,2],14,14,M.black);c.capsule([chest[0],chest[1],chest[2]],[hip[0],hip[1],hip[2]],24,18,M.black);
  c.plate([[chest[0]-22,chest[1]-14],[chest[0],chest[1]-6],[chest[0]+22,chest[1]-14],[chest[0]+16,chest[1]+24],[chest[0],chest[1]+34],[chest[0]-16,chest[1]+24]],chest[2]+25,M.black,[-.4,-.3,.85],9);
  for(const s of [-1,1])c.capsule([chest[0]+s*20,chest[1]-14,32],[chest[0],chest[1]+34,33],1.4,1.4,M.gold);
  c.capsule([chest[0],chest[1]-2,34],[chest[0],chest[1]+20,34],2,2,M.gold);c.capsule([chest[0]-8,chest[1]+5,34],[chest[0]+8,chest[1]+5,34],2,2,M.gold);
  const pts=[[hip[0]-20,hip[1]-2],[hip[0]+20,hip[1]-2]];for(let i=6;i>=0;i--){const X=hip[0]-24+i*8;pts.push([X+4,hip[1]+40+hash(i,5,52)*12],[X,hip[1]+54]);}c.plate(pts,18,M.black,[-.2,0,1],5);c.capsule([hip[0]-20,hip[1]-4,24],[hip[0]+20,hip[1]-4,24],3,3,M.gold);}
 /* arms */
 for(const [s,e,h,side] of [[sr,er,hr,-1],[sl,el,hl,1]]){
  if(dead){limb(c,s,e,7,5,M.pale);limb(c,e,h,5,3,M.pale);c.capsule(s,[e[0],e[1]+6,e[2]-2],10,7,M.shroud);c.plate([[e[0]-6,e[1]],[e[0]+6,e[1]],[e[0]+side*4,e[1]+30],[e[0]-side*3,e[1]+18]],e[2]-3,M.shroud,[0,0,1],3);
   c.ball(h,5,5,M.pale);for(let i=0;i<4;i++){const A=1.2+(i-1.5)*.35,k=[h[0]+Math.cos(A)*10,h[1]+Math.sin(A)*10,h[2]+8];c.capsule(h,k,2.2,1.8,M.pale);c.capsule(k,[k[0]+Math.cos(A+.5)*9,k[1]+Math.sin(A+.5)*9,k[2]+4],1.8,.7,M.pale);}continue;}
  limb(c,s,e,guard?11:9,guard?8:7,guard?M.black:M.green);limb(c,e,h,guard?8:7,guard?6:5,guard?M.steel:M.leather);
  if(guard){c.ball([s[0]+side*3,s[1]-2,s[2]+6],16,13,M.black,side*.4);c.capsule([s[0]-8+side*3,s[1]-7,s[2]+18],[s[0]+10+side*3,s[1]-7,s[2]+18],1.6,1.6,M.gold);c.capsule([s[0]+side*12,s[1]-8,s[2]+6],[s[0]+side*22,s[1]-22,s[2]+4],5,1,M.black);c.ball([e[0],e[1],e[2]+6],7,7,M.steel);}
  fist(c,h,guard?M.black:M.skin);}
 /* head */
 if(robber){c.ball([x,y-2,z-6],18,20,M.red);c.capsule([x,y-18,z-8],[x+12,y-22,z-16],9,2,M.red);c.ball([x,y+2,z+4],12,13,M.skin);c.ball([x,y+11,z+9],11,10,M.hair);c.ball([x,y+6,z+17],3,5,M.skin);c.capsule([x-7,y+9,z+18],[x+7,y+9,z+18],2.6,2.6,M.hair);
  for(const s of [-1,1]){c.ball([x+s*5,y-1,z+15],2.6,1.8,M.dark);c.capsule([x+s*2,y-5,z+17],[x+s*10,y-6+0,z+14],2,1.4,M.hair);}
  c.capsule([x-14,y-8,z+6],[x,y-17,z+13],5,5,M.red);c.capsule([x+14,y-8,z+6],[x,y-17,z+13],5,5,M.red);c.capsule([x-14,y-8,z+6],[x-13,y+18,z+2],5,6,M.red);c.capsule([x+14,y-8,z+6],[x+13,y+18,z+2],5,6,M.red);c.capsule([sr[0]+4,sr[1]-2,18],[sl[0]-4,sl[1]-2,18],8,8,M.red);}
 if(dead){c.ball([x,y-3,z-4],17,19,M.shroud);c.ball([x,y+1,z+5],11,14,M.pale);for(const s of [-1,1]){c.ball([x+s*4.6,y-2,z+15],3.6,3.4,M.dark);c.ball([x+s*4.4,y-1.6,z+19],1,1,M.water);}
  c.ball([x,y+9,z+15],4.4,6,M.dark);for(let i=-1;i<=1;i++)c.capsule([x+i*2.6,y+4.5,z+19],[x+i*2.6,y+7,z+19],1,.8,M.pale);
  c.capsule([x-12,y-9,z+5],[x,y-17,z+12],4,4,M.shroud);c.capsule([x+12,y-9,z+5],[x,y-17,z+12],4,4,M.shroud);for(const s of [-1,1]){c.capsule([x+s*13,y-8,z+6],[x+s*17,y+34,z+8],6,3,M.shroud);c.capsule([x+s*15,y+4,z+13],[x+s*17,y+30,z+13],1.4,1.4,M.blood);}
  for(let i=0;i<14;i++){const X=chest[0]-24+hash(i,6,53)*48,Y=chest[1]+hash(i,7,53)*90;c.capsule([X,Y,32],[X,Y+3+hash(i,8,53)*8,32],.9,1.4,M.water);}}
 if(guard){c.ball([x,y-2,z],15,18,M.black);c.plate([[x-10,y-4],[x+10,y-4],[x+7,y+14],[x,y+19],[x-7,y+14]],z+16,M.black,[-.3,0,.9],5);c.capsule([x-7,y-1,z+18],[x+7,y-1,z+18],2.2,2.2,M.dark);for(const s of [-1,1])c.ball([x+s*4,y-1,z+21],1.4,1,M.gold);c.capsule([x,y+3,z+19],[x,y+15,z+18],1.2,1.2,M.dark);
  for(let i=0;i<20;i++){const A=i*Math.PI/10,r=i&1?26:31;c.capsule([x+Math.cos(A)*21,y-4+Math.sin(A)*21,z-14],[x+Math.cos(A)*r,y-4+Math.sin(A)*r,z-14],1.6,.5,M.gold);c.capsule([x+Math.cos(A)*21,y-4+Math.sin(A)*21,z-13],[x+Math.cos(A+.314)*21,y-4+Math.sin(A+.314)*21,z-13],1.6,1.6,M.gold);}}
 /* the weapon */
 const at=dir(hr,p.a);
 if(robber){c.capsule(at(-8,0,hr[2]+8),at(8,0,hr[2]+8),3,3,M.wrap);c.capsule(at(9,-7,hr[2]+9),at(9,7,hr[2]+9),2,2,M.gold);c.plate([at(10,-3),at(30,-5),at(46,-1),at(54,8),at(42,5),at(28,3),at(10,3)].map(xy),hr[2]+9,M.steel,[-.4,-.4,.8],2);}
 if(guard){c.capsule(at(-18,0),at(42,0),3.6,3.6,M.wood);for(const u of [-16,2,36])c.capsule(at(u,-4,hr[2]+3),at(u,4,hr[2]+3),2.4,2.4,M.gold);const h=at(50,0,hr[2]+4);c.ball(h,12,12,M.black);for(let i=0;i<8;i++){const A=i*Math.PI/4;c.capsule([h[0]+Math.cos(A)*9,h[1]+Math.sin(A)*9,h[2]+6],[h[0]+Math.cos(A)*21,h[1]+Math.sin(A)*21,h[2]+6],3.4,.5,M.steel);}c.capsule([h[0],h[1],h[2]+10],[h[0]-3,h[1]-4,h[2]+22],3,.5,M.steel);}
 return c.image();
}
function corpse(kind){const c=canvas(),G=188,m=kind==='robber'?M.green:kind==='dead'?M.shroud:M.black;
 c.plate([[26,G+3],[44,G-12],[70,G-16],[100,G-20],[132,G-6],[140,G+6],[100,G+10],[56,G+9]],2,kind==='robber'?M.red:m,[0,-.5,1],6);
 c.capsule([52,G-6,12],[104,G-8,12],13,11,m);limb(c,[100,G-6,12],[142,G+2,8],8,5,kind==='dead'?M.shroud:M.leather);limb(c,[58,G-2,16],[32,G+4,20],7,4,kind==='dead'?M.pale:m);
 const h=[42,G-14,18];if(kind==='guardian'){c.ball(h,13,12,M.black);c.capsule([h[0]-6,h[1],32],[h[0]+4,h[1]-2,32],1.6,1.6,M.dark);for(let i=0;i<10;i++)c.capsule([h[0]+Math.cos(i*.63)*18,h[1]-2+Math.sin(i*.63)*9,8],[h[0]+Math.cos(i*.63+.63)*18,h[1]-2+Math.sin(i*.63+.63)*9,8],1.4,1.4,M.gold);c.capsule([78,G+6,26],[130,G+4,26],3,3,M.wood);c.ball([138,G+2,28],10,10,M.black);}
 else{c.ball(h,11,10,kind==='dead'?M.pale:M.skin);c.ball([h[0]-3,h[1]-4,h[2]+2],11,8,kind==='dead'?M.shroud:M.hair);c.ball([h[0]+4,h[1],30],2,2,M.dark);if(kind==='robber'){c.capsule([74,G+6,30],[112,G+2,30],2,1,M.steel);c.ball([80,G-2,28],9,5,M.blood);}}
 return c.image();}
/* ---- the wolf, coming at us and a little from the side */
const WOLF={idle:[{},{head:[0,2],tail:[0,-3]}],
 walk:[{f1:[-6,-12,10],b2:[4,-8],head:[0,2]},{body:[0,-3],head:[0,-3],f1:[0,0],f2:[2,-2]},{f2:[6,-12,10],b1:[-4,-8],head:[0,2]},{body:[0,-3],head:[0,-3],f1:[-2,-2]}],
 windup:[{body:[0,8],head:[0,14],jaw:6},{body:[0,14],head:[-4,24,-4],jaw:9,tail:[0,-14],b1:[-6,0],b2:[6,0]}],
 attack:[{body:[0,-14],head:[-2,-22,12],jaw:14,f1:[-8,-26,16],f2:[6,-20,16]},{body:[0,-22,10],head:[-4,-18,30],jaw:18,f1:[-14,-30,30],f2:[12,-32,30],b1:[0,-10],b2:[0,-10],s:1.18},{body:[0,2,8],head:[-2,16,20],jaw:8,f1:[-6,0,12],f2:[6,0,12],s:1.08}],
 hurt:[{head:[14,-14,-6],body:[8,-2],jaw:11,f1:[8,-14],tail:[0,16]}],
 death:[{body:[6,18],head:[14,34],jaw:6,f1:[-14,4],f2:[14,2],b1:[-10,2],b2:[10,4]},{body:[10,34],head:[30,56],jaw:4,f1:[-26,0],f2:[10,6],b1:[-8,6],b2:[22,2],eyes:0}]};
function wolf(o){
 const c=canvas(),v=k=>o[k]||[0,0,0],s=o.s||1,P=(x,y,z,k)=>add([80+(x-80)*s,190+(y-190)*s,z],v(k||''));
 const chest=P(80,122,16,'body'),hips=P(104,112,-18,'body'),head=P(68,104,40,'head'),jaw=o.jaw===undefined?3:o.jaw;
 const leg=(a,knee,foot,r)=>{limb(c,a,knee,r*s,r*.7*s,M.fur);limb(c,knee,foot,r*.65*s,r*.5*s,M.fur);c.ball([foot[0],foot[1]+3,foot[2]+4],9*s,6*s,M.fur);for(let i=-1;i<=1;i++)c.capsule([foot[0]+i*5,foot[1]+5,foot[2]+8],[foot[0]+i*6.5,foot[1]+9,foot[2]+12],1.6,.5,M.bone);};
 leg(add(hips,[-14,4]),P(82,152,-14,'b1'),P(86,184,-10,'b1'),10);leg(add(hips,[14,2]),P(132,148,-12,'b2'),P(128,182,-8,'b2'),11);
 const tail=add(hips,[34,-6,-6]);c.capsule(add(hips,[10,-8]),tail,11*s,8*s,M.fur);c.capsule(tail,add(add(tail,[14,18,-4]),v('tail')),8*s,2,M.fur);
 c.capsule(hips,chest,23*s,32*s,M.fur);c.ball(add(chest,[2,-16,0]),30*s,24*s,M.fur);
 for(let i=0;i<18;i++){const t=hash(i,1,60),a=add(chest,[-28+hash(i,2,60)*56+t*20,-34+hash(i,3,60)*22,24]);c.capsule(a,add(a,[4,-4-hash(i,4,60)*4,-6]),3.4,1,M.fur);}
 leg(add(chest,[-22,8]),P(48,156,26,'f1'),P(52,186,34,'f1'),13);leg(add(chest,[22,8]),P(112,158,22,'f2'),P(110,188,30,'f2'),13);
 const [x,y,z]=head;c.ball(add(head,[4,-2,-12]),24*s,22*s,M.fur);c.ball(head,19*s,17*s,M.fur);
 for(const d of [-1,1]){c.plate([[x+d*7,y-12],[x+d*22,y-30],[x+d*19,y-6]],z-2,M.fur,[d*.3,-.3,.9],4);c.plate([[x+d*11,y-13],[x+d*19,y-24],[x+d*17,y-10]],z,M.dark,[0,0,1],0);}
 c.capsule([x,y-2,z+8],[x,y+10,z+30],11*s,7*s,M.fur);c.ball([x,y+7,z+38],6*s,4.5*s,M.dark);
 c.plate([[x-9,y+12],[x+9,y+12],[x+6,y+15+jaw],[x,y+18+jaw],[x-6,y+15+jaw]],z+26,M.blood,[0,0,1],3);
 for(const d of [-1,1]){c.capsule([x+d*6,y+12,z+34],[x+d*5,y+17+jaw*.3,z+34],2,.4,M.bone);c.capsule([x+d*4,y+14+jaw,z+33],[x+d*4,y+10+jaw,z+33],1.6,.4,M.bone);}for(let i=-1;i<=1;i++){c.capsule([x+i*2.6,y+12,z+35],[x+i*2.6,y+14.5,z+35],1,.6,M.bone);}
 c.capsule([x-8,y+12+jaw*.5,z+14],[x,y+19+jaw,z+28],5,4,M.fur);c.capsule([x+8,y+12+jaw*.5,z+14],[x,y+19+jaw,z+28],5,4,M.fur);
 for(const d of [-1,1]){c.ball([x+d*8,y-4,z+18],3.6,2.8,M.dark,d*.5);if(o.eyes!==0){c.ball([x+d*8,y-3.6,z+21],2.2,1.6,M.gold,d*.5);c.ball([x+d*8,y-3.6,z+23],.8,1.4,M.dark);}c.capsule([x+d*15,y-10,z+14],[x+d*3,y-5,z+22],3,2,M.fur);}
 return c.image();
}
/* ---- the wisp: a light with a tail that wavers */
function wisp(cx,cy,r,t,flare,fade=0){const c=canvas();
 for(let s=0;s<3;s++){let p=[cx,cy];for(let i=1;i<14;i++){const u=i/14;if(u>1-fade)break;const q=[cx+Math.sin(u*7+t+s*2.1)*u*24+(s-1)*u*20,cy-u*(62+s*9)+Math.cos(u*5+t)*5];c.capsule([p[0],p[1],-i],[q[0],q[1],-i],r*.62*(1-u)+1,r*.62*(1-u-1/14)+.6,M.water);p=q;}}
 if(r>3){c.ball([cx,cy,20],r,r*1.08,M.water);c.ball([cx-r*.18,cy-r*.2,20+r],r*.5,r*.5,M.water);}
 for(let i=0;i<flare*14+6;i++){const a=hash(i,1,t*10|0)*6.28,d=r+5+hash(i,2,t*10|0)*(18+flare*30);c.ball([cx+Math.cos(a)*d,cy+Math.sin(a)*d*.8,30],1+hash(i,3,70)*2.4,1+hash(i,3,70)*2.4,M.water);}
 if(flare>1)for(let i=0;i<10;i++){const a=i*.63+t;c.capsule([cx,cy,40],[cx+Math.cos(a)*r*2.4,cy+Math.sin(a)*r*2.4,40],3,.4,M.water);}
 return c.image(false);}
const WISP={idle:[[80,90,20,0,0],[80,96,19,1.6,0]],walk:[[74,90,20,.8,0],[80,82,20,2.4,0],[86,90,20,4,0],[80,100,20,5.6,0]],windup:[[80,80,25,1,1],[80,72,31,2,1.4]],
 attack:[[80,90,36,3,1.6],[80,108,50,4,2],[80,96,30,5,1]],hurt:[[96,82,13,7,.5]],death:[[80,104,12,8,1,.35],[80,140,6,9,2,.6],[80,182,3,10,.4,.85]]};
const name=(who,o)=>Object.entries(o).flatMap(([k,list])=>list.map((v,i)=>[`${who}-${k}-${i}`,v]));
module.exports=()=>{const out={};
 for(const who of ['robber','dead','guardian']){for(const [k,p] of name(who,MAN))out[k]=man(who,p);out[who+'-death-2']=corpse(who);}
 for(const [k,o] of name('wolf',WOLF))out[k]=wolf(o);
 const c=canvas(),G=184;{c.capsule([44,G,10],[110,G-2,10],13,9,M.fur);c.ball([64,G-8,8],24,14,M.fur);c.ball([36,G-2,22],14,11,M.fur);c.capsule([30,G,26],[16,G+6,34],8,5,M.fur);c.ball([14,G+6,38],4,3,M.dark);c.plate([[38,G-10],[46,G-24],[50,G-6]],26,M.fur,[.3,-.3,.9],3);
  c.capsule([34,G-4,36],[42,G-4,36],1.4,1.4,M.dark);for(const [a,b] of [[[70,G+4],[54,G+10]],[[86,G+3],[72,G+11]],[[104,G+2],[120,G+10]]])c.capsule([...a,22],[...b,26],5,3.4,M.fur);c.capsule([110,G-2,8],[148,G+8,6],8,2,M.fur);c.ball([52,G+8,6],26,5,M.blood);}out['wolf-death-2']=c.image();
 for(const [k,v] of name('wisp',WISP))out[k]=wisp(...v);
 return out;};
