'use strict';
/* People of the valley, first four: kovar (smith), hostinsky (innkeeper), knez (priest), mlynar (miller). Portraits 192 x 288 for talking,
 * each before his own room, two pictures: at rest and speaking. 160 x 240 units. The mock-up gives only the idea. GPL-3.0-only. */
const {Canvas,M,mat,hash}=require('./paint.cjs');
const g=(x,y,s)=>hash(x|0,y|0,s)-.5;
M.flesh=mat(['#3a1a10','#6a3420','#9c5436','#c4784e','#e09a6c','#f4bc90','#ffdcb4'],{tex:(x,y)=>g(x,y,130)*.07});
M.ruddy=mat(['#441a12','#7a3222','#ac4c34','#d06c4c','#ec9070','#f8b494','#ffd8bc'],{tex:(x,y)=>g(x,y,131)*.07});
M.sallow=mat(['#301c12','#5a3a26','#84593c','#a87a54','#c69a70','#e0ba90','#f2d8b0'],{tex:(x,y)=>g(x,y,132)*.07});
M.brownh=mat(['#0e0704','#221208','#3e220e','#5e3616','#845024','#aa6c34'],{tex:(x,y)=>g((x+y*.4),y/4,133)*.7});
M.whiteh=mat(['#4c4a4c','#787478','#a4a0a2','#cac6c6','#e8e4e2','#fffcf8'],{tex:(x,y)=>g((x+y*.4),y/4,134)*.6});
M.greyh=mat(['#1c1a1c','#38343a','#58545a','#7e7a7e','#a6a2a4','#d0ccca'],{tex:(x,y)=>g(x/1.2,y/6,135)*.8});
M.blond=mat(['#5a3404','#8c5a0c','#bc861c','#e0ae38','#f8d264','#fff0a8'],{tex:(x,y)=>g((x+y*.4),y/3,136)*.55});
M.shirt=mat(['#3c3224','#665842','#928266','#bcac8c','#ded0b0','#f6ecd4'],{tex:(x,y)=>Math.sin((x*.7+y*.2)/3+Math.sin(y/7))*.08});
M.apron=mat(['#150a05','#2c160a','#482610','#663818','#864c22'],{shine:.25,tex:(x,y)=>g(x/3,y/3,137)*.3});
M.vest=mat(['#0e0604','#1e0e08','#341a0e','#4c2814','#643820'],{tex:(x,y)=>g(x/2,y/2,138)*.3});
M.cassock=mat(['#040305','#0a090e','#141218','#201d27','#2e2a37'],{tex:(x,y)=>Math.sin(x/5+Math.sin(y/14))*.12});
M.stole=mat(['#180306','#30060c','#4c0a12','#6a1018'],{tex:(x,y)=>((x%7<2)^(y%9<3))?.3:0});
M.wheat=mat(['#4c3406','#7c5a10','#ac8420','#d4ac3c','#f0d068','#fff0a4']);
M.jug=mat(['#2c0c04','#561c08','#86320e','#b44e18','#d87430','#f4a460'],{shine:.8});
M.stonew=mat(['#0c0a0c','#1a171a','#2c282a','#423c3c','#5a5250'],{tex:(x,y)=>(y%22<2||((x+((y/22|0)&1)*17)%34)<2)?-.4:g(x/3,y/3,139)*.35});
M.plank=mat(['#0e0704','#1e1008','#32200f','#483018','#604222'],{tex:(x,y)=>(x%24<2?-.35:0)+g(x/2,y/14,140)*.4});
M.fireg=mat(['#5c1000','#a83000','#e86000','#ffa018','#ffd850','#fff8c0']);
M.icon=mat(['#5c3c04','#946408','#c89018','#e8bc38','#fce078'],{tex:(x,y)=>g(x/2,y/2,141)*.3});
M.leaf=mat(['#06140a','#0e2812','#1a441c','#2c6428','#468838'],{tex:(x,y)=>g(x/3,y/3,142)*.7});
M.foam=mat(['#1c3c5c','#34648c','#5c94bc','#94c4e0','#d4ecf8','#ffffff'],{tex:(x,y)=>Math.sin(x/2+y/9)*.2});
M.iron=mat(['#0c0c10','#1c1e24','#343840','#50565e','#747a84','#a0a6ae'],{shine:.5,tex:(x,y)=>g(x/4,y/4,143)*.25});
M.iris=mat(['#0c1420','#1c3048','#38587c']);M.lip=mat(['#3c100c','#6c2420','#943a30','#b45444']);M.white=mat(['#8c8478','#c4bcb0','#f0e8dc']);
const W=160,H=240,k=1.2;
const box=(c,x0,y0,x1,y1,z,m)=>c.plate([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],z,m,[0,0,1],0);
/* ---- the face, the same bones for all: o says how each differs */
function face(c,x,y,o,say){
 const s=o.skin,w=o.w||1,Z=30;
 for(const d of [-1,1]){c.ball([x+d*27*w,y+2,Z-6],6,10,s);c.ball([x+d*27.5*w,y+3,Z-1],2.6,5,M.lip);}
 c.ball([x,y-6,Z],28*w,34,s);c.ball([x,y+12,Z+2],22*w,(o.jaw||24),s);
 /* brow, eyes with lids and a catch of light, brows */
 for(const d of [-1,1]){const ex=x+d*11*w,ey=y-6;c.ball([ex,ey,Z+25],7,4.6,M.flesh===s?M.sallow:s);c.ball([ex,ey,Z+27],5.6,o.laugh?1.4:3,o.laugh?M.vest:M.white);
  if(!o.laugh){c.ball([ex,ey,Z+30],2.6,2.8,M.iris);c.ball([ex,ey,Z+33],1.2,1.2,M.dark);c.ball([ex-1,ey-1,Z+35],.8,.8,M.white);}
  c.capsule([ex-6,ey-3,Z+30],[ex+6,ey-3,Z+30],1.8,1.8,s);c.capsule([ex-d*6,ey-9-o.worry*2.4,Z+31],[ex+d*7,ey-8+o.worry*1.2,Z+30],o.brow[1],o.brow[1]*.6,o.brow[0]);
  if(o.old){c.capsule([ex-5,ey+5,Z+28],[ex+5,ey+6,Z+28],.8,.8,s);c.capsule([ex+d*7,ey+1,Z+26],[ex+d*11,ey+4,Z+22],.7,.4,M.lip);}}
 /* the nose */
 c.capsule([x,y-8,Z+29],[x,y+9,Z+38],3,4.6*(o.nose||1),s);c.ball([x,y+10,Z+36],6.4*(o.nose||1),5*(o.nose||1),s);for(const d of [-1,1]){c.ball([x+d*5*(o.nose||1),y+11,Z+34],3.4,3,s);c.ball([x+d*3,y+13.6,Z+40],1.4,1,M.vest);}
 /* cheeks and the mouth */
 for(const d of [-1,1]){c.ball([x+d*14*w,y+7,Z+14],7,6,o.cheek||s);if(!o.young)c.capsule([x+d*6,y+12,Z+32],[x+d*12,y+22,Z+26],1,.6,o.cheek||s);}
 const my=y+22;if(say||o.laugh){c.ball([x,my+1,Z+30],9,o.laugh?6:4.4,M.dark);c.capsule([x-6,my-2,Z+35],[x+6,my-2,Z+35],1.6,1.6,M.white);c.capsule([x-7,my+4,Z+33],[x+7,my+4,Z+33],2,2,M.lip);}
 else{c.capsule([x-8,my,Z+32],[x+8,my,Z+32],1.4,1.4,M.lip);c.capsule([x-6,my+3,Z+32],[x+6,my+3,Z+32],2.4,2.4,M.lip);c.capsule([x-8,my-.5,Z+35],[x+8,my-.5,Z+35],.6,.6,M.dark);}
}
const locks=(c,m,n,seed,at,r,len,z)=>{for(let i=0;i<n;i++){const [x,y,dx,dy]=at(hash(i,1,seed),hash(i,2,seed),i);c.capsule([x,y,z+hash(i,3,seed)*4],[x+dx*len,y+dy*len,z],r,r*.25,m);}};
const arm=(c,a,b,d,r,m,m2)=>{c.capsule(a,b,r,r*.82,m);c.ball(b,r*.86,r*.86,m);c.capsule(b,d,r*.74,r*.5,m2);};
function grip(c,x,y,z,m,dir){c.ball([x,y,z],11,10,m);for(let i=0;i<4;i++){const Y=y-8+i*5.4;c.capsule([x-dir*8,Y,z+7],[x+dir*10,Y+1,z+9],3,2.7,m);}c.capsule([x-dir*6,y-9,z+12],[x+dir*6,y-12,z+10],3.4,2.6,m);}
function torso(c,m,wide,y0){c.capsule([80-wide*.55,y0+28,-14],[80+wide*.55,y0+28,-14],24,24,m);c.plate([[80-wide*.72,y0+14],[80+wide*.72,y0+14],[80+wide,y0+42],[80+wide*.86,H+6],[80-wide*.86,H+6],[80-wide,y0+42]],10,m,[0,-.1,1],18);
 for(const d of [-1,1])c.capsule([80+d*wide*.2,y0+50,-2],[80+d*wide*.34,H,-2],13,13,m);}
const PEOPLE={
 kovar(c,say){
  box(c,0,0,W,H,-90,M.stonew);c.plate([[4,150],[4,92],[14,72],[34,66],[50,80],[54,150]],-70,M.vest,[0,0,1],3);
  for(let i=0;i<60;i++){const x=10+hash(i,1,150)*38,y=148-hash(i,2,150)*hash(i,3,150)*66;c.capsule([x,y,-60+i*.1],[x+g(i,4,150)*8,y-6-hash(i,5,150)*14,-60],5,1,M.fireg);}
  for(let i=0;i<20;i++)c.ball([8+hash(i,6,150)*70,20+hash(i,7,150)*120,-40],.8,.8,M.fireg);
  for(let i=0;i<=10;i++){const a=.5+i/10*5.3;c.ball([134+Math.sin(a)*13,44+Math.cos(a)*15,-70],3.6,3.6,M.iron);}
  torso(c,M.shirt,62,108);
  c.plate([[56,150],[104,150],[116,H],[44,H]],28,M.apron,[-.1,-.1,1],6);for(const d of [-1,1])c.capsule([80+d*22,150,30],[80+d*36,122,24],3.4,3.4,M.apron);
  c.capsule([80,100,6],[80,128,14],18,20,M.ruddy);c.capsule([66,124,30],[80,154,30],3,3,M.shirt);c.capsule([94,124,30],[80,154,30],3,3,M.shirt);
  for(let i=0;i<=8;i++){const a=-.6+i/8*4.4;c.ball([80+Math.cos(a)*7,170+Math.sin(a)*8,40],2,2,M.gold);}c.capsule([68,128,34],[76,164,36],.9,.9,M.gold);c.capsule([92,128,34],[84,164,36],.9,.9,M.gold);
  for(let i=0;i<30;i++)c.ball([30+hash(i,1,151)*100,140+hash(i,2,151)*90,18],1+hash(i,3,151)*3,1+hash(i,3,151)*2,M.vest);
  face(c,80,74,{skin:M.ruddy,brow:[M.brownh,3],worry:1.6,jaw:28,w:1.04},say);
  locks(c,M.brownh,170,152,(a,b)=>{const t=(a-.5)*3.5,x=80+Math.sin(t)*31,y=66-Math.cos(t)*30-b*9;return [x,y,Math.sin(t+b*3)*.8,Math.cos(t*3+b*5)*.6-.2];},3.6,10,44);
  locks(c,M.whiteh,16,153,(a,b)=>[84+a*18,36+b*10,.7,.5],3,12,60);
  for(const d of [-1,1]){c.capsule([80,89,72],[80+d*14,93,68],5,4,M.brownh);c.capsule([80+d*14,93,68],[80+d*22,103,56],4,1,M.brownh);locks(c,M.brownh,26,154+d,(a,b)=>[80+d*(20+a*9),70+b*36,-d*.2,.9],2,6,52);}
  /* the hammer over the shoulder, both fists on the haft */
  c.capsule([150,150,30],[60,226,44],6,6,M.wood);c.plate([[122,128],[142,112],[166,142],[146,158]],46,M.iron,[-.3,-.4,.85],5);c.plate([[142,112],[152,106],[176,136],[166,142]],45,M.iron,[.4,-.6,.6],2);
  arm(c,[128,140,16],[142,200,30],[104,196,48],19,M.shirt,M.ruddy);grip(c,100,196,52,M.ruddy,-1);
  arm(c,[32,140,16],[18,204,28],[62,222,46],19,M.shirt,M.ruddy);grip(c,66,222,52,M.ruddy,1);
 },
 hostinsky(c,say){
  box(c,0,0,W,H,-90,M.plank);box(c,0,26,W,36,-80,M.wood);for(const x of [14,148])box(c,x-6,0,x+6,H,-78,M.wood);
  for(const [x,y] of [[34,60],[62,52],[122,60],[144,52]]){c.capsule([x,y,-50],[x,y+12,-50],2.4,2.4,M.white);c.ball([x,y-5,-48],2.6,4.6,M.fireg);}c.capsule([28,72,-55],[68,72,-55],2,2,M.gold);c.capsule([116,72,-55],[150,72,-55],2,2,M.gold);
  for(const [x,y] of [[20,122],[44,132],[138,126]]){c.ball([x,y,-40],10,12,M.vest);c.ball([x,y+24,-42],18,16,M.cassock);}
  torso(c,M.shirt,68,110);
  for(const d of [-1,1]){c.plate([[80+d*18,130],[80+d*56,138],[80+d*58,H],[80+d*22,H]],26,M.vest,[d*.2,-.1,1],6);for(let i=0;i<9;i++)c.ball([80+d*20,140+i*11,32],2,2,M.red);}
  for(let i=0;i<7;i++){c.ball([74,134+i*8,30],2,2,M.red);c.ball([86,134+i*8,30],2,2,M.red);}
  c.capsule([80,108,8],[80,126,14],17,18,M.ruddy);
  face(c,80,82,{skin:M.ruddy,brow:[M.whiteh,3],worry:-1,old:1,laugh:1,nose:1.4,w:1.14,jaw:28,cheek:M.ruddy},say);
  locks(c,M.whiteh,80,160,(a,b,i)=>{const d=i&1?1:-1;return [80+d*(28+a*6),66+b*28,d*.8,(b-.4)];},3.6,13,34);
  for(const d of [-1,1]){c.capsule([80,96,74],[80+d*16,101,68],5.4,4,M.whiteh);c.capsule([80+d*16,101,68],[80+d*28,94,54],3.6,1,M.whiteh);locks(c,M.whiteh,34,161+d,(a,b)=>[80+d*(20+a*11),82+b*36,d*(.5-b*.4),.8],2.8,9,48);}
  /* the table: a loaf and a candle; he pours */
  box(c,0,214,W,H,50,M.shirt);for(let i=0;i<20;i++)c.capsule([4+i*8,220,52],[8+i*8,226,52],1.4,1.4,M.red);
  c.ball([112,210,58],26,16,M.bread);for(let i=0;i<3;i++)c.capsule([98+i*11,200,76],[106+i*11,214,76],1.6,1,M.shirt);
  c.capsule([20,214,60],[20,192,60],4,4,M.white);c.ball([20,184,64],3.4,7,M.fireg);c.capsule([12,216,60],[28,216,60],3,3,M.gold);
  arm(c,[30,148,16],[16,196,30],[38,168,48],17,M.shirt,M.ruddy);
  c.ball([58,158,58],20,22,M.jug);c.capsule([66,146,58],[84,136,60],11,6,M.jug);c.ball([84,136,62],7,4,M.vest);for(let i=0;i<7;i++)c.ball([45+i*4.4,162+Math.sin(i*1.4)*4,79],1.8,1.8,M.shirt);grip(c,40,164,70,M.ruddy,1);
  c.capsule([86,137,66],[94,160,66],1.8,2.4,M.red);
  c.capsule([94,166,56],[94,190,56],13,12,M.jug);c.ball([94,166,66],11,4,M.red);c.capsule([106,170,56],[112,182,56],3,3,M.jug);
  arm(c,[130,148,16],[146,200,30],[118,184,52],17,M.shirt,M.ruddy);grip(c,110,180,68,M.ruddy,-1);
 },
 knez(c,say){
  box(c,0,0,W,H,-90,M.stonew);box(c,104,20,158,150,-70,M.gold);box(c,108,24,154,146,-68,M.icon);
  c.ball([131,62,-52],17,17,M.gold);c.ball([131,64,-40],9,12,M.flesh);c.capsule([122,60,-34],[140,60,-34],3,3,M.brownh);c.plate([[112,146],[118,84],[144,84],[150,146]],-50,M.red,[0,0,1],4);for(const d of [-1,1])c.ball([131+d*4,62,-28],1.4,1,M.dark);c.capsule([126,72,-30],[136,72,-30],3,3,M.brownh);
  c.capsule([24,0,-40],[24,60,-40],.8,.8,M.gold);c.ball([24,74,-40],10,12,M.gold);c.ball([24,58,-34],3,6,M.fireg);
  torso(c,M.cassock,60,112);
  for(const d of [-1,1]){c.plate([[80+d*14,132],[80+d*28,130],[80+d*30,H],[80+d*16,H]],28,M.stole,[d*.2,0,1],3);for(let i=0;i<9;i++)c.ball([80+d*22,140+i*12,34],1.8,1.8,M.gold);}
  face(c,80,80,{skin:M.sallow,brow:[M.greyh,2.4],worry:1.2,old:1,nose:1.05,w:.9,jaw:26},say);
  /* long hair, the beard, the tall cap */
  locks(c,M.greyh,90,170,(a,b,i)=>{const d=i&1?1:-1;return [80+d*(24+a*5),54+b*40,d*(.1+b*.2),1];},3.4,34,26);
  for(const d of [-1,1]){c.capsule([80,94,70],[80+d*13,100,64],3.4,2,M.greyh);c.capsule([80+d*13,100,64],[80+d*18,120,58],2,.6,M.greyh);}
  locks(c,M.greyh,150,171,(a,b)=>{const x=80+(a-.5)*46*(1-b*.5);return [x,(say?110:107)+b*40-Math.abs(a-.5)*22,(a-.5)*.3,1];},3,14,48);
  c.plate([[54,58],[55,18],[62,10],[98,10],[105,18],[106,58]],62,M.cassock,[-.15,-.2,1],10);c.capsule([54,56,66],[106,56,66],3.4,3.4,M.cassock);
  /* the cross on its chain and the book */
  c.capsule([64,130,44],[62,178,50],1,1,M.gold);c.capsule([96,130,44],[64,180,50],1,1,M.gold);c.capsule([62,180,56],[62,212,56],3.6,3.6,M.gold);c.capsule([52,190,56],[72,190,56],3.6,3.6,M.gold);c.ball([62,190,62],2.4,2.4,M.red);
  c.plate([[88,154],[136,164],[126,228],[78,218]],52,M.leather,[-.2,-.2,1],4);c.plate([[136,164],[143,168],[133,231],[126,228]],51,M.shirt,[.6,0,.6],2);
  c.capsule([108,176,56],[104,206,56],2.6,2.6,M.red);c.capsule([98,186,56],[118,190,56],2.6,2.6,M.red);for(const [x,y] of [[91,158],[131,167],[83,214],[123,222]])c.ball([x,y,56],3.4,3.4,M.gold);
  arm(c,[132,140,16],[150,202,28],[126,210,50],16,M.cassock,M.sallow);grip(c,122,208,62,M.sallow,-1);
  arm(c,[28,140,16],[20,214,28],[66,228,48],16,M.cassock,M.sallow);grip(c,82,218,62,M.sallow,1);
 },
 mlynar(c,say){
  box(c,0,0,W,H,-95,M.foam);for(let i=0;i<70;i++){const x=hash(i,1,180)*70,y=30+hash(i,2,180)*110;c.ball([x,y,-80+hash(i,3,180)*6],7+hash(i,4,180)*9,8,M.leaf);}
  c.plate([[88,40],[126,6],[166,40]],-60,M.plank,[0,-.5,1],4);box(c,96,40,160,150,-64,M.plank);
  for(let i=0;i<12;i++){const a=i*Math.PI/6,e=[130+Math.cos(a)*38,86+Math.sin(a)*38];c.capsule([130,86,-40],[...e,-40],2.6,2.6,M.wood);const b=a+Math.PI/6;c.capsule([...e,-38],[130+Math.cos(b)*38,86+Math.sin(b)*38,-38],4,4,M.wood);}c.ball([130,86,-34],7,7,M.iron);
  for(let i=0;i<26;i++){const x=90+hash(i,5,180)*14,y=80+hash(i,6,180)*60;c.capsule([x,y,-30],[x+2,y+18,-30],2,1,M.foam);}
  for(let i=0;i<40;i++)c.ball([hash(i,7,180)*W,146+hash(i,8,180)*24,-50],6+hash(i,9,180)*8,6,M.foam);
  torso(c,M.shirt,52,112);
  for(const d of [-1,1])c.plate([[80+d*16,132],[80+d*44,140],[80+d*46,H],[80+d*24,H]],26,M.vest,[d*.2,-.1,1],6);
  c.capsule([80,104,6],[80,130,14],13,15,M.flesh);c.capsule([68,126,30],[80,154,30],3,3,M.shirt);c.capsule([92,126,30],[80,154,30],3,3,M.shirt);
  face(c,80,78,{skin:M.flesh,brow:[M.blond,2],young:1,worry:-.4,nose:.9,w:.92,jaw:25},say);
  if(!say){c.capsule([86,100,66],[92,97,62],1.2,.8,M.lip);}
  for(let i=0;i<16;i++)c.ball([66+hash(i,1,181)*28,82+hash(i,2,181)*8,70],.7,.7,M.lip);
  locks(c,M.blond,190,182,(a,b)=>{const t=(a-.5)*3.8,x=80+Math.sin(t)*29,y=66-Math.cos(t)*28-b*10+(b<.3?6:0);return [x,y,Math.sin(t*2+b*9)*.9,Math.cos(t*4+b*7)*.5+.2];},3.4,10,48);
  /* the sheaf in his arms */
  for(let i=0;i<70;i++){const a=hash(i,1,183),x=100+a*18,y=222+hash(i,2,183)*8,tx=96+a*66+g(i,3,183)*14,ty=128+hash(i,4,183)*40;c.capsule([x,y,44+a*6],[tx,ty,52],1.3,1.1,M.wheat);for(let j=0;j<5;j++){const t=j*.07,qx=tx+(tx-x)*t,qy=ty+(ty-y)*t;c.ball([qx+(j&1?3:-3),qy,56],2.2,3.4,M.wheat);c.capsule([qx,qy,57],[qx+(j&1?9:-9),qy-9,57],.6,.3,M.wheat);}}
  for(let i=0;i<24;i++){const a=hash(i,5,183);c.capsule([102+a*18,224,54],[94+a*40,250,50],1.3,1.3,M.wheat);}
  c.capsule([96,214,66],[128,212,66],3.4,3.4,M.leather);
  arm(c,[36,142,16],[34,212,34],[92,206,66],15,M.shirt,M.flesh);grip(c,98,204,74,M.flesh,1);
  arm(c,[124,142,16],[150,196,30],[134,222,62],14,M.shirt,M.flesh);grip(c,126,224,72,M.flesh,-1);
  for(let i=0;i<40;i++)c.ball([30+hash(i,1,184)*90,120+hash(i,2,184)*100,40],.9,.9,M.white);
 },
};
M.bread=mat(['#2c1406','#54280c','#864816','#b46e26','#d89c48','#f0c47c'],{tex:(x,y)=>g(x/3,y/3,144)*.25});
M.sun=mat(['#6c4800','#b48400','#ecbc24','#ffe068','#fff8c8']);M.night=mat(['#0e0824','#1e1044','#34206c','#503898','#7c60c4']);M.snowc=mat(['#4c5878','#7c8cac','#acbcd6','#d6e0f0','#f4f8ff']);
M.olive=mat(['#0a0c04','#181c0a','#2a3012','#40481c','#5a622a'],{tex:(x,y)=>g(x/2,y/2,190)*.4});
M.fleece=mat(['#3a3024','#625440','#8e7c60','#b8a684','#dccca8','#f4e8c8'],{tex:(x,y)=>g(x/2.2,y/2.2,191)*.7});
M.wine=mat(['#1c0408','#38080e','#5a0e18','#801824','#a82c34'],{shine:.3,tex:(x,y)=>(((x+Math.sin(y/3)*4)%11<2&&y%13<7)?.35:0)+g(x,y,192)*.08});
M.fur2=mat(['#0e0806','#22120a','#3a2010','#58341c','#764a2a'],{tex:(x,y)=>g(x,y/3,193)*.8});
M.brownw=mat(['#140c06','#28180c','#402814','#5a3a1e','#76502c'],{tex:(x,y)=>g(x/1.5,y/1.5,194)*.55});
M.black2=mat(['#050304','#0e090a','#1a1214','#2a1e1e'],{tex:(x,y)=>g(x,y/3,195)*.8});
M.lav=mat(['#1c0c34','#38186c','#5c34a4','#8860cc','#b494ec']);M.yell=mat(['#5c4400','#94700a','#c89c18','#ecc83c']);
const curls=(c,m,x,y,rx,ry,n,seed,z,r)=>{for(let i=0;i<n;i++){const a=hash(i,1,seed)*3.5-1.75,b=hash(i,2,seed);c.ball([x+Math.sin(a)*rx*(.75+b*.3),y-Math.cos(a)*ry*(.75+b*.35),z+hash(i,3,seed)*8],r+hash(i,4,seed)*2,r+hash(i,5,seed)*2,m);}};
Object.assign(PEOPLE,{
 bylinkarka(c,say){
  box(c,0,0,W,H,-90,M.plank);box(c,6,20,52,112,-82,M.wood);box(c,10,24,48,108,-80,M.sun);for(const x of [28,30])box(c,x-1,24,x+1,108,-78,M.wood);box(c,10,64,48,68,-77,M.wood);
  for(const [x,m] of [[62,M.yell],[82,M.leaf],[108,M.lav],[130,M.yell],[150,M.leaf]]){c.capsule([x,0,-50],[x,16,-50],1,1,M.wrap);for(let i=0;i<34;i++){const dx=g(i,x,196)*22,dy=hash(i,x,197)*38;c.capsule([x,14,-48],[x+dx*.6,18+dy,-46],.8,.8,M.leaf);c.ball([x+dx*.6,18+dy,-44],2.6,3,m);}}
  box(c,112,108,W,114,-60,M.wood);for(const [x,m] of [[122,M.jug],[138,M.icon],[153,M.jug]])c.capsule([x,94,-55],[x,104,-55],7,7,m);
  torso(c,M.olive,54,118);for(const d of [-1,1]){c.capsule([80+d*30,140,24],[80+d*12,196,40],9,6,M.olive);for(let i=0;i<16;i++){const t=i/15,x=80+d*(44-t*36),y=156+t*46;c.capsule([x,y,46],[x+d*3,y+12,46],1.2,.4,M.leaf);}}
  c.plate([[58,188],[102,188],[110,H],[50,H]],40,M.wine,[0,0,1],4);for(let i=0;i<9;i++)c.ball([56+i*6,142+Math.sin(i/8*3.14)*16,50],3.4,3.4,M.red);c.ball([80,170,52],6,6,M.gold);
  face(c,80,90,{skin:M.flesh,brow:[M.greyh,1.6],worry:-1,old:1,w:.94,jaw:23,cheek:M.ruddy,nose:1.05},say);
  if(!say){c.capsule([72,111,68],[80,115,70],1.4,1.4,M.lip);c.capsule([80,115,70],[88,111,68],1.4,1.4,M.lip);}
  /* the kerchief and two grey braids */
  c.ball([80,66,28],33,30,M.red);c.plate([[50,80],[54,48],[80,34],[106,48],[110,80],[102,66],[80,56],[58,66]],66,M.red,[0,-.3,1],6);c.capsule([104,62,40],[124,96,10],9,3,M.red);for(let i=0;i<14;i++)c.ball([58+i*3.4,56-Math.sin(i/13*3.14)*10,70],1.4,1.4,M.shirt);
  for(const d of [-1,1]){c.capsule([80+d*10,60,66],[80+d*27,80,60],6,6,M.whiteh);for(let i=0;i<13;i++){const y=86+i*8,x=80+d*(28+Math.sin(i/4)*3-i*.5);c.ball([x+(i&1?2.4:-2.4),y,50+i],6-i*.18,6.4-i*.18,M.whiteh);}c.ball([80+d*22,191,64],4,3,M.red);c.ball([80+d*29,102,40],2.4,3.4,M.gold);}
  /* mortar, pestle and lavender */
  for(let i=0;i<26;i++){const x=110+g(i,1,198)*44,y=128+hash(i,2,198)*50;c.capsule([114,204,50],[x,y,56],1,.8,M.leaf);for(let j=0;j<4;j++)c.ball([x+g(j,i,199)*4,y-j*4,58],2.4,2.6,i%3?M.lav:M.leaf);}
  c.capsule([108,204,60],[108,220,60],16,11,M.jug);c.ball([108,200,66],17,6,M.vest);c.capsule([92,178,74],[106,204,70],3.4,4,M.wood);
  arm(c,[38,146,16],[28,206,30],[80,192,52],15,M.shirt,M.flesh);grip(c,93,182,72,M.flesh,1);for(let i=0;i<7;i++)c.ball([34+i*4,196+(i&1)*5,56],1.8,1.8,M.red);
  arm(c,[122,146,16],[142,212,30],[122,220,56],15,M.shirt,M.flesh);grip(c,110,218,74,M.flesh,-1);
 },
 lovec(c,say){
  box(c,0,0,W,H,-95,M.sun);box(c,0,0,W,46,-92,M.night);c.ball([112,48,-80],13,13,M.icon);c.plate([[0,120],[40,76],[74,104],[118,66],[160,108],[160,150],[0,150]],-75,M.iris,[0,-.3,1],6);box(c,0,140,W,H,-70,M.snowc);
  for(const [x,h,z] of [[12,90,-50],[34,60,-60],[128,70,-55],[150,104,-48],[108,46,-65]]){for(let i=0;i<5;i++){const y=160-h+i*h/6,w=6+i*5;c.plate([[x,y-14],[x+w,y+14],[x-w,y+14]],z+i,M.leaf,[0,-.4,1],2);c.capsule([x-w*.6,y+6,z+i+1],[x,y-8,z+i+1],1.4,1,M.snowc);}}
  for(let i=0;i<40;i++)c.ball([hash(i,1,200)*W,hash(i,2,200)*H,-30],.8,.8,M.snowc);
  for(let i=0;i<5;i++){c.capsule([26+i*5,118,-20],[14+i*6,68+i*3,-20],1.6,1.6,M.wood);c.plate([[14+i*6,66+i*3],[9+i*6,80+i*3],[17+i*6,82+i*3]],-18,M.shirt,[0,0,1],1);}c.capsule([30,104,-14],[50,140,-14],10,10,M.leather);
  torso(c,M.brownw,56,116);c.capsule([50,150,40],[104,222,44],4,4,M.leather);c.capsule([56,226,42],[106,220,42],5,5,M.leather);c.ball([80,192,50],7,7,M.gold);
  c.ball([80,62,14],36,38,M.olive);
  face(c,80,80,{skin:M.sallow,brow:[M.brownh,2.8],worry:1.2,w:.96,jaw:27},say);
  locks(c,M.brownh,120,201,(a,b)=>[80+(a-.5)*46,(say?110:106)+b*14-Math.abs(a-.5)*30,(a-.5)*.5,1],2.6,9,62);for(const d of [-1,1]){c.capsule([80,97,72],[80+d*14,104,66],2.8,1.4,M.brownh);locks(c,M.brownh,18,202+d,(a,b)=>[80+d*(20+a*7),76+b*28,-d*.2,1],2.2,7,50);locks(c,M.brownh,14,204+d,(a,b)=>[80+d*(6+a*20),52+b*8,d*.8,.6],2.4,10,58);}
  /* the hood round the face and the sheepskin */
  c.plate([[48,112],[46,64],[58,36],[80,24],[102,36],[114,64],[112,112],[104,80],[98,54],[80,46],[62,54],[56,80]],70,M.olive,[0,-.3,1],9);
  for(let i=0;i<170;i++){const a=hash(i,1,205),x=24+a*74,y=122+hash(i,2,205)*42+Math.abs(a-.45)*26;c.ball([x,y,44+hash(i,3,205)*10],5,4.4,M.fleece);}
  for(let i=0;i<50;i++)c.ball([104+hash(i,4,205)*30,126+hash(i,5,205)*18,34+hash(i,6,205)*6],4.4,4,M.fleece);
  /* the bow upright in his fist */
  {let q=[136,26];for(let i=1;i<=16;i++){const t=i/16,n=[136+Math.sin(t*3.14)*14-Math.sin(t*6.28)*3,26+t*214];c.capsule([...q,60],[...n,60],2+Math.sin(t*3.14)*3.4,2+Math.sin(t*3.14+.2)*3.4,M.wood);q=n;}c.capsule([136,28,58],[136,238,58],.8,.8,M.shirt);c.capsule([150,128,62],[149,156,62],5.6,5.6,M.wrap);}
  arm(c,[118,140,16],[138,208,36],[144,154,54],16,M.olive,M.leather);grip(c,147,146,72,M.sallow,-1);
  arm(c,[40,140,16],[26,216,30],[60,234,48],16,M.brownw,M.leather);grip(c,70,232,60,M.sallow,1);
 },
 obchodnik(c,say){
  box(c,0,0,W,H,-95,M.foam);c.plate([[0,60],[26,30],[54,60]],-80,M.red,[0,-.3,1],3);box(c,4,60,50,150,-82,M.shirt);box(c,60,36,76,110,-84,M.shirt);c.plate([[58,36],[68,12],[78,36]],-82,M.vest,[0,0,1],2);
  for(let i=0;i<6;i++)c.plate([[100+i*11,30],[111+i*11,30],[114+i*11,56],[103+i*11,56]],-60,i&1?M.red:M.shirt,[0,-.4,1],2);box(c,0,140,W,H,-72,M.wood);
  for(const [x,y,m] of [[18,104,M.red],[34,112,M.stole],[142,96,M.olive],[154,110,M.red]]){c.capsule([x,y,-55],[x,y+44,-55],9,9,m);for(let j=0;j<4;j++)c.capsule([x-8,y+8+j*10,-45],[x+8,y+8+j*10,-45],1.6,1.6,M.gold);}
  for(let i=0;i<8;i++){const a=i*.785;c.capsule([20,170,-50],[20+Math.cos(a)*22,170+Math.sin(a)*22,-50],2,2,M.wood);}
  torso(c,M.wine,60,114);c.plate([[68,124],[92,124],[86,170],[80,180],[74,170]],34,M.shirt,[0,0,1],3);for(const d of [-1,1]){c.capsule([80+d*14,122,40],[80+d*30,200,46],9,8,M.fur2);c.capsule([80+d*10,124,44],[80+d*16,170,48],1.2,1.2,M.gold);}
  c.capsule([80,104,6],[80,128,14],13,15,M.flesh);
  face(c,80,80,{skin:M.flesh,brow:[M.black2,2.4],worry:1,w:.94,jaw:26},say);
  if(!say){c.capsule([80,102,70],[91,99,68],1.4,1,M.lip);}
  for(const d of [-1,1]){c.capsule([80,97,72],[80+d*11,99,70],2.6,2,M.black2);c.capsule([80+d*11,99,70],[80+d*17,94,64],1.8,.5,M.black2);}
  locks(c,M.black2,70,210,(a,b)=>[80+(a-.5)*30*(1-b*.4),(say?112:108)+b*10-Math.abs(a-.5)*14,(a-.5)*.4,1],2,7,62);
  for(const d of [-1,1])curls(c,M.black2,80+d*26,78,9,22,44,211+d,40,4);curls(c,M.black2,80,62,27,18,40,214,50,3.6);
  /* the red cap with its brooch and feather */
  c.ball([76,42,58],36,18,M.wine);c.capsule([48,54,66],[108,52,66],6,6,M.wine);c.ball([104,46,74],6.4,6.4,M.gold);for(let i=0;i<14;i++){const t=i/13;c.capsule([106+t*20,44-Math.sin(t*2.6)*26,70],[112+t*26,48-Math.sin(t*2.6)*20,70],3,.5,M.shirt);}
  /* the counter: coins, a casket, the scales */
  box(c,0,208,W,H,50,M.wine);box(c,8,196,40,214,56,M.wood);for(const x of [8,24,40])c.capsule([x,196,60],[x,214,60],1.6,1.6,M.iron);
  for(const [x,n] of [[120,5],[132,8],[146,6]])for(let i=0;i<n;i++){c.capsule([x-5,222-i*3.6,66],[x+5,222-i*3.6,66],2.2,2.2,M.gold);}for(let i=0;i<22;i++)c.ball([44+hash(i,1,215)*70,222+hash(i,2,215)*14,70],3.4,2,M.gold);
  c.capsule([84,168,70],[84,218,70],2.4,2.4,M.gold);c.ball([84,220,72],13,5,M.gold);c.capsule([60,174,72],[110,170,72],1.8,1.8,M.gold);c.ball([84,168,76],3.4,3.4,M.gold);
  for(const [x,y] of [[60,174],[110,170]]){for(const d of [-1,1])c.capsule([x,y,73],[x+d*10,y+26,73],.6,.6,M.gold);c.capsule([x-10,y+28,75],[x+10,y+28,75],2.4,2.4,M.gold);for(let i=0;i<3;i++)c.ball([x-5+i*5,y+24,77],3,2.4,M.gold);}
  arm(c,[34,144,16],[22,190,34],[46,162,56],16,M.wine,M.wine);c.capsule([46,164,56],[54,156,60],7,5,M.shirt);grip(c,56,150,66,M.flesh,1);c.ball([68,147,84],6,6,M.gold);c.ball([58,152,82],2.6,2.6,M.red);
  arm(c,[126,144,16],[148,200,34],[126,196,54],16,M.wine,M.wine);grip(c,116,196,62,M.flesh,-1);
 },
 syn(c,say){
  box(c,0,0,W,H,-95,M.stonew);c.plate([[86,196],[86,66],[98,42],[120,30],[142,42],[154,66],[154,196]],-70,M.cassock,[0,0,1],3);
  for(let i=0;i<=12;i++){const a=3.14+i/12*3.14;c.ball([120+Math.cos(a)*38,70+Math.sin(a)*40,-60],6,6,M.iron);}for(let i=0;i<6;i++)box(c,90+i*2,196-i*12,150-i*2,202-i*12,-60+i,M.iron);
  c.capsule([120,86,-50],[120,114,-50],2.4,2.4,M.gold);c.capsule([110,94,-50],[130,94,-50],2.4,2.4,M.gold);
  torso(c,M.brownw,48,126);c.capsule([50,156,30],[110,156,30],15,15,M.brownw);for(let i=0;i<4;i++)c.ball([80,166+i*14,48],2.6,2.6,M.leather);c.capsule([46,222,40],[114,222,40],4,4,M.leather);
  c.capsule([80,112,6],[80,134,14],11,12,M.flesh);
  face(c,84,90,{skin:M.flesh,brow:[M.brownh,1.8],young:1,worry:-1.6,w:.92,jaw:22,nose:.85,cheek:M.ruddy},say);
  for(let i=0;i<20;i++)c.ball([68+hash(i,1,220)*32,94+hash(i,2,220)*9,72],.7,.7,M.lip);
  curls(c,M.brownh,84,74,30,30,170,221,50,4.2);for(const d of [-1,1])curls(c,M.brownh,84+d*25,84,6,16,20,222+d,40,4);
  c.capsule([64,140,46],[84,182,50],.9,.9,M.gold);c.capsule([100,140,46],[92,182,50],.9,.9,M.gold);for(let i=0;i<=8;i++){const a=-.5+i/8*4.1;c.ball([88+Math.cos(a)*6,188+Math.sin(a)*7,54],1.8,1.8,M.gold);}
  /* the lantern held up, its light on him */
  {const x=34,y=186;for(let i=0;i<14;i++){const a=i*.45;c.capsule([x,y-38,62],[x+Math.cos(a)*11,y-38+Math.sin(a)*8,62],1,1,M.iron);}c.plate([[x-18,y-16],[x,y-32],[x+18,y-16]],66,M.iron,[0,-.4,1],3);box(c,x-14,y-16,x+14,y+26,64,M.gold);c.ball([x,y+8,80],6,11,M.fireg);for(const d of [-14,-5,5,14])c.capsule([x+d,y-16,82],[x+d,y+26,82],1.8,1.8,M.iron);box(c,x-18,y+26,x+18,y+34,84,M.iron);
   for(let i=0;i<30;i++){const a=hash(i,1,223)*6.28,r=22+hash(i,2,223)*18;c.ball([x+Math.cos(a)*r,y+6+Math.sin(a)*r,58],.8,.8,M.fireg);}
   arm(c,[50,152,16],[10,190,30],[26,156,56],14,M.brownw,M.brownw);grip(c,34,146,74,M.flesh,1);}
  arm(c,[116,152,16],[132,208,30],[122,238,44],14,M.brownw,M.brownw);grip(c,122,240,56,M.flesh,-1);
 },
});
Object.assign(PEOPLE,{
 kupec(c,say){
  box(c,0,0,W,H,-95,M.foam);c.plate([[0,150],[40,84],[80,112],[120,70],[160,108],[160,240],[0,240]],-75,M.olive,[0,-.3,1],6);c.plate([[104,130],[110,92],[132,82],[154,92],[158,130]],-60,M.shirt,[0,-.3,1],8);box(c,100,126,160,148,-55,M.wood);
  torso(c,M.olive,62,114);for(const d of [-1,1])c.capsule([80+d*18,122,40],[80+d*26,240,44],4,4,M.gold);for(const d of [-1,1])c.capsule([80+d*46,136,20],[80+d*30,122,30],12,8,M.wine);
  face(c,80,84,{skin:M.ruddy,brow:[M.greyh,2.6],worry:.6,w:1,jaw:26,old:1,laugh:1},say);
  locks(c,M.greyh,150,230,(a,b)=>[80+(a-.5)*48,112+b*18-Math.abs(a-.5)*30,(a-.5)*.4,1],2.8,16,62);for(const d of [-1,1]){c.capsule([80,99,72],[80+d*20,102,66],4,1.4,M.whiteh);c.ball([80+d*5,162,66],3,3,M.gold);}
  c.ball([80,46,40],38,28,M.fur2);c.capsule([46,58,66],[114,58,66],9,9,M.fur2);c.ball([68,50,80],6,6,M.gold);c.ball([68,50,86],2.4,2.4,M.red);for(let i=0;i<14;i++){const t=i/13;c.capsule([66-t*14,46-t*36,70],[60-t*18,40-t*36,70],3.4,.6,M.shirt);}
  /* the rolled carpet and the open hand */
  c.capsule([128,152,60],[112,236,60],20,20,M.wine);for(let i=0;i<7;i++)c.capsule([110-i*1.6+4,162+i*11,82],[144-i*2.4,166+i*11,82],2.4,2.4,i&1?M.gold:M.shirt);grip(c,118,212,90,M.flesh,-1);
  arm(c,[36,146,16],[20,202,34],[46,196,66],15,M.olive,M.wine);grip(c,50,190,74,M.flesh,1);
 },
 marusa(c,say){
  box(c,0,0,W,H,-95,M.sun);box(c,0,150,W,H,-80,M.leaf);box(c,108,96,150,240,-70,M.stonew);for(const x of [112,146])box(c,x-3,40,x+3,96,-65,M.wood);c.plate([[100,44],[129,22],[158,44]],-60,M.vest,[0,-.3,1],3);
  torso(c,M.shirt,46,126);c.plate([[62,156],[98,156],[106,240],[54,240]],30,M.cassock,[0,0,1],5);for(const d of [-1,1])for(let i=0;i<9;i++)c.ball([80+d*(30+(i%3)*3),146+i*5,38],1.8,1.8,M.red);
  c.capsule([80,112,6],[80,134,14],10,11,M.flesh);
  face(c,80,88,{skin:M.flesh,brow:[M.brownh,1.6],young:1,worry:.5,w:.9,jaw:21,nose:.8,cheek:M.ruddy},say);
  if(!say){c.capsule([71,108,68],[80,113,70],1.6,1.6,M.lip);c.capsule([80,113,70],[89,108,68],1.6,1.6,M.lip);}
  c.ball([80,64,20],32,28,M.iris);c.plate([[52,84],[54,50],[80,36],[106,50],[108,84],[100,66],[80,56],[60,66]],66,M.iris,[0,-.3,1],6);c.capsule([104,66,40],[122,100,10],9,3,M.iris);locks(c,M.brownh,40,240,(a,b)=>[62+a*36,58+b*4,(a-.5),.5],2,7,64);
  for(let i=0;i<14;i++){const y=100+i*9,x=50+Math.sin(i/4)*4;c.ball([x+(i&1?3:-3),y,56+i],7-i*.2,7-i*.2,M.brownh);}c.ball([48,228,74],5,4,M.red);
  /* the full bucket */
  c.capsule([98,182,66],[118,166,66],1.6,1.6,M.iron);c.capsule([138,182,66],[118,166,66],1.6,1.6,M.iron);c.plate([[94,182],[142,182],[136,238],[100,238]],60,M.wood,[-.2,0,1],8);for(const y of [192,222])c.capsule([97,y,74],[139,y,74],2.4,2.4,M.iron);c.capsule([97,183,72],[139,183,72],3,3,M.foam);
  arm(c,[118,148,16],[142,190,30],[118,168,66],13,M.shirt,M.flesh);grip(c,118,166,76,M.flesh,-1);
  arm(c,[42,148,16],[22,196,34],[26,140,56],13,M.shirt,M.flesh);grip(c,26,130,60,M.flesh,1);
 },
 ondrej(c,say){
  box(c,0,0,W,H,-95,M.plank);box(c,96,30,150,100,-80,M.wood);box(c,102,36,144,94,-78,M.sun);c.ball([123,64,-70],10,12,M.jug);
  torso(c,M.wine,56,118);
  c.capsule([80,108,6],[80,130,14],11,12,M.flesh);
  face(c,80,82,{skin:M.flesh,brow:[M.fur2,2.4],young:1,worry:2.6,w:.94,jaw:23,nose:1},1);
  curls(c,M.fur2,80,66,30,30,180,250,50,4.4);for(const d of [-1,1])curls(c,M.ruddy===M.flesh?M.fur2:M.fur2,80+d*25,78,7,18,24,251+d,40,4);
  /* more firewood than he can hold, one log going */
  [[52,214],[90,218],[122,210],[66,190],[104,186],[84,164],[118,162],[60,160]].forEach(([x,y],i)=>{c.capsule([x-24,y+(i%3)*4,50+i],[x+20,y-8,50+i],11,11,M.wood);c.ball([x+22,y-8,58+i],10,10,M.shirt);});
  arm(c,[36,146,16],[20,214,40],[58,222,70],15,M.wine,M.flesh);grip(c,64,222,84,M.flesh,1);arm(c,[124,146,16],[146,206,40],[112,190,70],15,M.wine,M.flesh);grip(c,106,190,84,M.flesh,-1);
  c.capsule([130,226,60],[156,236,60],8,8,M.wood);
  if(say)for(let i=0;i<3;i++)c.ball([36+i*3,60+i*14,60],2,3.4,M.foam);
 },
 dorota(c,say){
  box(c,0,0,W,H,-95,M.sun);box(c,0,150,W,H,-85,M.leaf);box(c,92,64,160,150,-75,M.shirt);c.plate([[84,68],[126,26],[168,68]],-70,M.wheat,[0,-.3,1],6);box(c,108,90,132,114,-68,M.wood);for(let x=4;x<70;x+=16)box(c,x,130,x+7,220,-60,M.wood);
  c.ball([26,118,-40],13,12,M.ruddy);c.ball([34,102,-36],7,8,M.ruddy);c.ball([36,93,-34],4,3,M.red);c.capsule([42,102,-34],[50,105,-34],2,.6,M.gold);
  torso(c,M.brownw,54,126);c.capsule([44,154,20],[116,154,20],16,16,M.fur2);
  face(c,80,94,{skin:M.sallow,brow:[M.greyh,1.8],worry:1,old:1,w:.94,jaw:22,nose:1.15,cheek:M.ruddy},say);
  if(!say){c.capsule([71,115,68],[80,119,70],1.6,1.6,M.lip);c.capsule([80,119,70],[89,115,68],1.6,1.6,M.lip);}
  c.ball([80,70,28],32,29,M.shirt);c.plate([[50,90],[54,52],[80,38],[106,52],[110,90],[102,70],[80,60],[58,70]],66,M.shirt,[0,-.3,1],6);c.capsule([52,84,40],[38,120,20],9,3,M.shirt);locks(c,M.greyh,50,260,(a,b)=>[60+a*40,64+b*5,(a-.5)*1.4,.6],2,8,66);
  /* the basket of eggs */
  {let q=[48,204];for(let i=1;i<=10;i++){const a=i/10*3.14,n=[84-Math.cos(a)*36,204-Math.sin(a)*40];c.capsule([...q,70],[...n,70],3,3,M.brownw);q=n;}}
  for(let i=0;i<9;i++)c.ball([58+i*6.4,204-(i%3)*5,74],6,8,i&1?M.white:M.bread);c.plate([[46,208],[122,208],[112,238],[56,238]],78,M.wheat,[-.2,0,1],8);for(let i=0;i<4;i++)c.capsule([50+i,214+i*7,88],[118-i,214+i*7,88],1.4,1.4,M.brownw);
  arm(c,[40,148,16],[26,204,34],[52,206,70],14,M.brownw,M.brownw);grip(c,54,208,90,M.sallow,1);arm(c,[120,148,16],[138,210,34],[116,222,70],14,M.brownw,M.brownw);grip(c,114,224,90,M.sallow,-1);
 },
});
module.exports=()=>{const out={};for(const [who,f] of Object.entries(PEOPLE))for(const say of [0,1]){const c=new Canvas(W,H,k);f(c,say);out[`portrait-${who}-${say}`]=c.image();}return out;};
