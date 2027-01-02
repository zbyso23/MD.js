'use strict';
/* Bestiary II of the full game: vodnik (water goblin of the mill), fiend (lesni bes), striga, basilisk. 200 x 200 units, 256 x 256 pixels.
 * Each has idle 2, walk 4, windup 2, attack 3, hurt 1, death 3 (the last one lies). The mock-ups give only the idea. GPL-3.0-only. */
const {Canvas,M,mat,hash}=require('./paint.cjs');
const grain=(x,y,s)=>hash(x|0,y|0,s)-.5;
M.scale=mat(['#0a120a','#17281a','#2a4428','#456638','#6c8c4a','#a0b86c'],{shine:.4,tex:(x,y)=>(((x+((y/3|0)&1)*2)%4<1||y%3<1)?-.2:.04)});
M.weed=mat(['#0a0e04','#1a2408','#324010','#52601c','#7a8230','#a8a84c'],{tex:(x,y)=>grain(x*.9,y/7,61)*.7});
M.cap=mat(['#24040a','#4c0a10','#7c1418','#aa2820','#d04c30'],{tex:(x,y)=>grain(x/2,y/2,62)*.25});
M.pond=mat(['#081426','#12284a','#1e4270','#34649a','#6a9cc4','#c8e4f4'],{shine:.6,tex:(x,y)=>Math.sin(y*1.1+Math.sin(x/7)*2)*.2});
M.bark=mat(['#0e0906','#221610','#3a281a','#58402a','#7c603e','#a4865a'],{tex:(x,y)=>grain(x/1.5,y/9,63)*.6+(Math.sin(x/2.6+y/13)*.1)});
M.moss=mat(['#0c1206','#1c2a0a','#304410','#4c6418','#708a28'],{tex:(x,y)=>grain(x,y/2,64)*.55});
M.skull=mat(['#2c241a','#544632','#867458','#b4a27e','#dccca6','#f6ecd0'],{tex:(x,y)=>grain(x/3,y/3,65)*.18});
M.snowc=mat(['#4c5878','#7c8cac','#acbcd6','#d6e0f0','#f4f8ff']);
M.ember=mat(['#601400','#b43c00','#f47c08','#ffc030','#fff0a0'],{shine:.5});
M.crone=mat(['#1e181c','#3c3238','#62565a','#8c7e7c','#b4a69e','#d8ccc0'],{tex:(x,y)=>grain(x/1.4,y/5,66)*.28});
M.shawl=mat(['#040306','#0c0a10','#181420','#282232','#3c3448'],{tex:(x,y)=>grain(x/2,y/2,67)*.35});
M.rose=mat(['#30040a','#640a14','#9c1420','#d03434','#f06c58']);
M.grey=mat(['#28262a','#4a4850','#76747c','#a4a2a8','#d0ced2','#f4f2f4'],{tex:(x,y)=>grain(x,y/8,68)*.4});
M.wax=mat(['#6a5020','#a88a48','#dcc48c','#f4e4bc','#fff8e0']);
M.plume=mat(['#04140e','#0a2c1e','#124832','#1e6a48','#36926a','#74c49a'],{shine:.35,tex:(x,y)=>(((x+((y/5|0)&1)*3)%6<1.2)?-.22:0)+(y%5<1?-.14:0)});
M.belly=mat(['#3a2808','#664810','#987018','#c89a28','#ecc84c','#fae888'],{tex:(x,y)=>y%6<1.4?-.24:0});
M.comb=mat(['#300206','#64080c','#a01010','#d82c18','#f86038'],{shine:.4});
M.claw=mat(['#120c08','#2c2018','#54402c','#8a7050','#c4a878']);
M.blood=mat(['#2a0204','#580608','#8e100c','#c02014']);
const H=200,canvas=()=>new Canvas(H,H,1.28);
/* ---- one table of moves for all four; l and r are the hands (or wings) from their rest, h the head, f how far it has fallen */
const P=o=>Object.assign({bob:0,lean:0,h:[0,0],l:[0,0],r:[0,0],jaw:2,step:0,f:0,eyes:1,flare:0},o);
const POSES={
 idle:[P({}),P({bob:3,h:[0,1],l:[0,3],r:[0,3],jaw:3})],
 walk:[P({step:1,l:[-6,-10],r:[-2,8],lean:-4}),P({bob:-4,l:[0,0]}),P({step:-1,l:[2,8],r:[6,-10],lean:4}),P({bob:-4})],
 windup:[P({l:[-18,-40],r:[18,-40],h:[0,4],bob:4,jaw:7,flare:1}),P({l:[-22,-70],r:[22,-70],h:[0,8],bob:10,jaw:11,flare:2})],
 attack:[P({l:[-14,-52],r:[14,-52],h:[0,-6],bob:-8,jaw:12,flare:2}),P({l:[30,18],r:[-30,18],h:[0,16],bob:6,jaw:17,flare:3}),P({l:[40,48],r:[-40,48],h:[0,22],bob:12,jaw:9,flare:1})],
 hurt:[P({lean:18,h:[12,-8],l:[-24,-26],r:[22,-8],jaw:13,eyes:.5})],
 death:[P({lean:12,bob:28,h:[16,18],l:[-16,34],r:[14,30],jaw:11,f:.35}),P({lean:18,bob:62,h:[26,42],l:[-30,56],r:[26,52],jaw:7,f:.7,eyes:0}),P({f:1,eyes:0})],
};
const claws=(c,h,n,len,m,spread=.34,down=1.35)=>{for(let i=0;i<n;i++){const a=down+(i-(n-1)/2)*spread,k=[h[0]+Math.cos(a)*len,h[1]+Math.sin(a)*len,h[2]+6];c.capsule(h,k,3.4,2.6,m);c.capsule(k,[k[0]+Math.cos(a+.5)*len*.7,k[1]+Math.sin(a+.5)*len*.7,k[2]+4],2.4,.5,M.claw);}};
const eyes=(c,x,y,z,d,m,p)=>{for(const s of [-1,1]){c.ball([x+s*d,y,z],3.6,3,M.dark);if(p.eyes)c.ball([x+s*d,y,z+4],2.2*p.eyes,1.8*p.eyes,m);}};
/* ---- vodnik: head and arms out of the pond; when he dies only the cap stays on the water */
function ripples(c,y,r){for(let i=0;i<3;i++){const R=r-i*14;for(let a=0;a<32;a++){const A=a*Math.PI/16,B=A+Math.PI/16;c.capsule([100+Math.cos(A)*R,y+Math.sin(A)*R*.17+i*2,30+Math.sin(A)*30],[100+Math.cos(B)*R,y+Math.sin(B)*R*.17+i*2,30+Math.sin(B)*30],3.4-i*.7,3.4-i*.7,M.pond);}}}
function cap(c,x,y,z,tip){c.ball([x,y,z],22,13,M.cap);c.capsule([x,y-4,z],[x+20+tip,y-22,z-2],13,7,M.cap);c.capsule([x+20+tip,y-22,z-2],[x+34+tip,y-12,z],7,3,M.cap);c.ball([x+35+tip,y-9,z+3],4.6,4.6,M.cap);c.capsule([x-20,y+7,z+12],[x+20,y+7,z+12],3.4,3.4,M.weed);}
function vodnik(p){
 const c=canvas(),W=168;
 if(p.f>=1){ripples(c,W+6,78);cap(c,96,W-2,40,6);for(let i=0;i<14;i++){const x=48+hash(i,1,70)*104,y=W+2+hash(i,2,70)*10;c.capsule([x,y,34],[x+14,y+3,34],2.4,1,M.weed);}return c.image();}
 const X=100+p.lean,Y=70+p.bob+p.h[1],hx=X+p.h[0];
 /* the cup of souls: in his left hand, at his mouth while he drinks */
 if(p.drink)p=Object.assign({},p,{l:[46,Y+30-134],h:[p.h[0],p.h[1]]});
 /* back and shoulders */
 c.ball([X,130+p.bob,-6],48,40,M.scale);c.ball([X,108+p.bob,0],36,28,M.scale);
 for(let i=0;i<46;i++){const a=hash(i,1,71),x=X-46+a*92,y=100+p.bob+hash(i,2,71)*34+Math.abs(a-.5)*30;c.capsule([x,y,26],[x+(a-.5)*14,y+22+hash(i,3,71)*26,24],3,1,M.weed);}
 /* arms with webbed hands */
 for(const [s,d] of [[-1,p.l],[1,p.r]]){const sh=[X+s*36,106+p.bob,8],hand=[X+s*66+d[0],134+d[1],40+p.flare*6],el=[(sh[0]+hand[0])/2+s*18,(sh[1]+hand[1])/2-16,20];
  c.capsule(sh,el,13,9,M.scale);c.ball(el,10,10,M.scale);c.capsule(el,hand,9,6.5,M.scale);c.ball(hand,9,8,M.scale);
  const tips=[0,1,2,3].map(i=>{const a=1.5+(i-1.5)*.52-s*.2;return [hand[0]+Math.cos(a)*22,hand[1]+Math.sin(a)*22,hand[2]+4];});
  c.plate([[hand[0],hand[1]-4],...tips.map(t=>[t[0],t[1]-6])],hand[2]-2,M.weed,[0,0,1],3);claws(c,hand,4,15,M.scale,.52,1.5-s*.2);
  for(let i=0;i<8;i++){const t=hash(i,s+2,72),q=[el[0]+(hand[0]-el[0])*t,el[1]+(hand[1]-el[1])*t+6];c.capsule([...q,30],[q[0],q[1]+16,30],2,.6,M.weed);}}
 /* head: ears like fins, the beard of weed, the red cap */
 for(const s of [-1,1]){c.plate([[hx+s*16,Y-6],[hx+s*42,Y-18],[hx+s*34,Y-4],[hx+s*40,Y+6],[hx+s*18,Y+10]],8,M.scale,[s*.4,-.2,.9],3);}
 c.ball([hx,Y,14],22,23,M.scale);
 c.capsule([hx-16,Y-9,34],[hx-2,Y-3,38],4,3,M.scale);c.capsule([hx+16,Y-9,34],[hx+2,Y-3,38],4,3,M.scale);eyes(c,hx,Y,34,8,M.ember,p);
 c.capsule([hx,Y-2,36],[hx,Y+9,46],4,6,M.scale);c.ball([hx,Y+18+p.jaw*.5,36],9,4+p.jaw*.6,M.dark);for(const s of [-1,1])c.capsule([hx+s*6,Y+15,44],[hx+s*5,Y+20,44],1.8,.4,M.skull);
 for(let i=0;i<40;i++){const a=(hash(i,1,73)-.5)*2,x=hx+a*20,y=Y+12+Math.abs(a)*-4+(Math.abs(a)<.35?10+p.jaw:0),l=20+(1-Math.abs(a))*34*hash(i,2,73)+12;c.capsule([x,y,40],[x+a*10+Math.sin(i)*3,y+l,38],3.2,.6,M.weed);}
 for(const s of [-1,1])c.capsule([hx,Y+11,48],[hx+s*22,Y+24,44],3.4,.8,M.weed);
 cap(c,hx,Y-21,22,p.lean*.4);
 {const x=X-66+p.l[0]+(p.drink?4:0),y=134+p.l[1]-(p.drink?2:10),z=72,t=p.drink?6:0;
  c.capsule([x-t,y-9,z],[x+t,y+13,z],13,11,M.skull);c.capsule([x-t-14,y-12,z+8],[x-t+14,y-12+t,z+8],3.6,3.6,M.wax);c.capsule([x-t-9,y+1,z+12],[x+t+9,y+3,z+12],2.6,2.6,M.claw);
  c.capsule([x-12,y-5,z],[x-24,y+2,z],3.6,3.6,M.skull);c.capsule([x-24,y+2,z],[x-10,y+10,z],3.6,3.6,M.skull);
  for(const s of [-1,0,1])c.capsule([x+s*6-4,y+2,z+14],[x+s*6+3,y+6,z+14],2.4,2,M.scale);
  if(!p.drink){c.ball([x,y-20,z],5,5,M.snowc);c.capsule([x,y-20,z],[x+6,y-32,z],3,.6,M.snowc);}}
 ripples(c,W+8,92);
 for(let i=0;i<22;i++){const x=20+hash(i,3,74)*160,y=120+hash(i,4,74)*50;if(p.flare||i<9)c.capsule([x,y,52],[x,y+3+p.flare*2,52],1.4,2,M.pond);}
 return c.image();
}
/* ---- the fiend of the forest: roots and branches, a stag's skull; he falls into a heap of wood with the skull on top */
function antler(c,x,y,s,m){const pt=[[x,y],[x+s*16,y-16],[x+s*36,y-22],[x+s*46,y-38]];for(let i=0;i<3;i++)c.capsule([...pt[i],30],[...pt[i+1],30],4.4-i,3.6-i,m);
 for(const [i,dx,dy] of [[1,-2,-22],[2,6,-20],[2,18,4],[3,-6,-9]])c.capsule([...pt[i],31],[pt[i][0]+s*dx,pt[i][1]+dy,31],2.8,.6,m);}
function stag(c,x,y,p){
 antler(c,x-9,y-14,-1,M.claw);antler(c,x+9,y-14,1,M.claw);
 c.ball([x,y-4,32],15,16,M.skull);c.capsule([x,y+4,40],[x,y+30,50],10,5,M.skull);c.capsule([x,y+20+p.jaw*.4,36],[x,y+34+p.jaw,44],5,2.6,M.skull);
 for(const s of [-1,1]){c.ball([x+s*8,y-2,46],4.6,5,M.dark);if(p.eyes)c.ball([x+s*8,y-1,51],2.6*p.eyes,2.6*p.eyes,M.ember);c.capsule([x+s*3,y+8,50],[x+s*2,y+24,55],.9,.9,M.dark);c.ball([x+s*3,y+29,54],1.6,2.2,M.dark);}
 c.capsule([x-1,y-18,48],[x+1,y-2,49],.9,.9,M.dark);
}
function moss(c,x,y,rx,n,seed,z){for(let i=0;i<n;i++){const X=x+(hash(i,1,seed)-.5)*rx*2,Y=y+(hash(i,2,seed)-.5)*rx*.5;c.ball([X,Y,z],3+hash(i,3,seed)*4,3,M.moss);c.capsule([X,Y,z+1],[X,Y+7+hash(i,4,seed)*13,z+1],2,.5,M.moss);if(i%4===0)c.ball([X,Y-3,z+3],3,1.8,M.snowc);}}
function fiend(p){
 const c=canvas(),G=190;
 if(p.f>=1){for(let i=0;i<22;i++){const x=34+hash(i,1,80)*132,y=G-4-hash(i,2,80)*26*(1-Math.abs(x-100)/90);c.capsule([x-18,y+(hash(i,3,80)-.5)*18,10+i],[x+20,y+(hash(i,4,80)-.5)*18,10+i],6,3,M.bark);}moss(c,100,G-18,52,30,81,36);stag(c,104,G-34,p);return c.image();}
 const X=100+p.lean,Y=p.bob;
 /* legs of roots */
 for(const s of [-1,1]){const hip=[X+s*16,128+Y*.5,0],kn=[100+s*36+p.step*s*6,156+(p.step===s?-10:0),8],ft=[100+s*30+p.step*s*9,G-2+(p.step===s?-14:0),14];
  c.capsule(hip,kn,15,11,M.bark);c.capsule(kn,ft,11,9,M.bark);for(const d of [-1,0,1])c.capsule(ft,[ft[0]+d*15+s*4,ft[1]+8,ft[2]+8],6,1,M.bark);}
 /* the trunk, twisted */
 c.capsule([X,132+Y*.5,0],[X,84+Y,4],20,34,M.bark);
 for(let i=0;i<14;i++){const a=(hash(i,1,82)-.5),b=(hash(i,2,82)-.5);c.capsule([X+a*56,72+Y+hash(i,3,82)*10,28],[X+b*30,130+Y*.5,24],5,3,M.bark);}
 /* long arms to the claws */
 for(const [s,d] of [[-1,p.l],[1,p.r]]){const sh=[X+s*34,74+Y,8],hand=[100+s*72+d[0],142+d[1],34+p.flare*6],el=[(sh[0]+hand[0])/2+s*20,(sh[1]+hand[1])/2-10,18];
  c.ball(sh,19,16,M.bark);c.capsule(sh,el,14,8,M.bark);c.capsule([sh[0]+s*4,sh[1]-4,14],[el[0]+s*5,el[1],22],5,4,M.bark);c.ball(el,10,10,M.bark);c.capsule(el,hand,9,8,M.bark);c.ball(hand,11,10,M.bark);claws(c,hand,4,19,M.bark,.4,1.5-s*.25);
  moss(c,el[0],el[1]-2,14,9,83+s,30);c.capsule([el[0],el[1],10],[el[0]+s*14,el[1]-20,6],4,.6,M.bark);}
 moss(c,X-34,66+Y,22,18,85,34);moss(c,X+34,66+Y,22,18,86,34);
 for(const [x,y] of [[-40,60],[-30,55],[-22,64]]){c.capsule([X+x,y+Y,40],[X+x,y+8+Y,40],2,2.4,M.skull);c.ball([X+x,y+Y,43],6,3.4,M.leather);}
 moss(c,X,78+Y,18,16,87,38);
 stag(c,X+p.h[0],58+Y+p.h[1]*.8,p);
 return c.image();
}
/* ---- striga: a bent old woman in a black shawl with roses, three candles in one hand, claws on the other */
function roses(c,pts,z){for(const [x,y] of pts){for(let i=0;i<5;i++){const a=i*1.2566;c.ball([x+Math.cos(a)*3.6,y+Math.sin(a)*3.6,z],3,3,M.rose);}c.ball([x,y,z+3],2,2,M.belly);c.ball([x+7,y+3,z],3,1.6,M.moss);}}
function candles(c,h,lit){for(let i=-1;i<=1;i++){const x=h[0]+i*6,top=h[1]-22-(i===0?6:0);c.capsule([x,h[1]+6,h[2]+6],[x,top,h[2]+6],2.8,2.6,M.wax);c.capsule([x+2,top,h[2]+9],[x+2,top+7,h[2]+9],1.2,1.6,M.wax);if(lit){c.ball([x,top-7,h[2]+8],3,5.5,M.ember);c.ball([x,top-7,h[2]+12],1.4,2.8,M.wax);}}}
function striga(p){
 const c=canvas(),G=192;
 if(p.f>=1){c.plate([[30,G+2],[52,G-16],[84,G-24],[124,G-20],[158,G-8],[172,G+2],[130,G+7],[70,G+6]],4,M.shawl,[0,-.5,1],8);for(let i=0;i<30;i++){const x=34+hash(i,1,90)*132;c.capsule([x,G-6,12],[x+(hash(i,2,90)-.5)*18,G+6,12],2.4,.8,M.rose);}
  roses(c,[[82,G-14],[116,G-10],[140,G-2]],30);c.ball([60,G-14,24],13,11,M.crone);for(let i=0;i<16;i++)c.capsule([62,G-20,30],[24+hash(i,3,90)*40,G-16+hash(i,4,90)*20,30],1.2,.5,M.grey);c.capsule([150,G+2,34],[170,G+4,34],3,3,M.wax);c.capsule([144,G+7,34],[160,G+9,34],3,3,M.wax);return c.image();}
 const X=104+p.lean,Y=p.bob,hx=86+p.lean+p.h[0],hy=62+Y+p.h[1];
 /* skirt in rags down to the ground */
 {const pts=[[X-22,108+Y*.5],[X+26,106+Y*.5],[X+44+p.step*4,G-18]];for(let i=10;i>=0;i--){const x=X-44+i*8.8+p.step*4;pts.push([x+4,G-14+hash(i,1,91)*18],[x,G-26+hash(i,2,91)*10]);}c.plate(pts,-2,M.shawl,[-.2,0,1],9);}
 for(const s of [-1,1])c.capsule([X+s*14+p.step*s*6,G-14,4],[X+s*18+p.step*s*8,G+2,14],5,4,M.crone);
 c.capsule([X,120+Y*.5,0],[X-6,84+Y,8],24,26,M.shawl);c.ball([X+12,78+Y,-2],28,26,M.shawl);
 /* the fringe of the shawl */
 for(let i=0;i<22;i++){const x=X-38+i*3.7,y=108+Y+Math.sin(i/21*3.14)*16;c.capsule([x,y-8,26],[x+(hash(i,3,91)-.5)*6,y+14+hash(i,4,91)*10,27],2,.7,M.rose);}
 c.capsule([X-26,116+Y*.5,24],[X+22,122+Y*.5,24],3.4,3.4,M.leather);c.capsule([X-10,118+Y*.5,28],[X-14,146+Y*.5,28],1.6,1.6,M.leather);c.ball([X-14,150+Y*.5,30],5,5,M.gold);
 roses(c,[[X+14,66+Y],[X+30,84+Y],[X+8,96+Y],[X-22,100+Y]],28);
 /* the right hand holds the candles, the left one reaches */
 {const sh=[X+16,80+Y,6],hand=[140+p.r[0]*.6,104+p.r[1]*.6,24],el=[(sh[0]+hand[0])/2+16,(sh[1]+hand[1])/2+16,14];c.capsule(sh,el,13,10,M.shawl);c.capsule(el,hand,9,4,M.shawl);c.capsule([el[0]+(hand[0]-el[0])*.5,el[1]+(hand[1]-el[1])*.5,18],hand,4,3.4,M.crone);candles(c,hand,p.f<.5);c.ball([hand[0],hand[1]+2,hand[2]+10],6,6,M.crone);for(let i=0;i<3;i++)c.capsule([hand[0]+5,hand[1]-3+i*4,hand[2]+12],[hand[0]-7,hand[1]-2+i*4,hand[2]+14],2.2,1.8,M.crone);}
 {const sh=[X-22,82+Y,20],hand=[48+p.l[0],128+p.l[1],46+p.flare*6],el=[(sh[0]+hand[0])/2-8,(sh[1]+hand[1])/2+12,32];c.capsule(sh,el,12,8,M.shawl);c.plate([[el[0]-6,el[1]],[el[0]+8,el[1]+2],[el[0]+4,el[1]+30],[el[0]-4,el[1]+18]],el[2]-2,M.grey,[0,0,1],3);c.capsule(el,hand,5,3.6,M.crone);c.ball(hand,6,6,M.crone);
  for(let i=0;i<4;i++){const a=2+(i-1.5)*.42,k=[hand[0]+Math.cos(a)*13,hand[1]+Math.sin(a)*13,hand[2]+6];c.capsule(hand,k,2.6,2,M.crone);c.capsule(k,[k[0]+Math.cos(a-.6)*11,k[1]+Math.sin(a-.6)*11,k[2]+4],2,.4,M.claw);}}
 /* head under the kerchief, white hair in the wind */
 c.ball([hx+6,hy-4,14],23,24,M.shawl);
 for(let i=0;i<26;i++){const s=i&1?1:-1,y=hy-10+hash(i,1,92)*26,w=hash(i,2,92);c.capsule([hx+s*9,y,30],[hx+s*(18+w*18)+p.lean,y+8+w*30-p.flare*(s>0?9:4),28],1.6,.4,M.grey);}
 c.ball([hx,hy+2,30],14,17,M.crone);c.capsule([hx-13,hy-7,40],[hx-2,hy-2,45],3.4,2.4,M.crone);c.capsule([hx+13,hy-7,40],[hx+2,hy-2,45],3.4,2.4,M.crone);eyes(c,hx,hy,40,6,M.wax,p);
 c.capsule([hx,hy-1,44],[hx-2,hy+9,52],2.4,3.6,M.crone);c.ball([hx,hy+15+p.jaw*.4,42],7,2+p.jaw*.7,M.dark);for(const s of [-1,1]){c.capsule([hx+s*4,hy+13,50],[hx+s*3.4,hy+18,50],1.6,.3,M.skull);c.capsule([hx+s*3,hy+17+p.jaw,49],[hx+s*3,hy+13+p.jaw,49],1.2,.3,M.skull);}
 c.capsule([hx-18,hy-8,34],[hx,hy-19,40],7,7,M.shawl);c.capsule([hx+18,hy-8,34],[hx,hy-19,40],7,7,M.shawl);c.capsule([hx-18,hy-8,34],[hx-17,hy+22,30],7,5,M.shawl);c.capsule([hx+18,hy-8,34],[hx+19,hy+24,30],7,6,M.shawl);
 roses(c,[[hx-9,hy-20],[hx+14,hy-14]],47);
 return c.image();
}
/* ---- basilisk: a cock's head and claws, a feathered serpent's body, wings; l and r move the wings */
function wing(c,x,y,s,d,fold){const tip=[x+s*(66-fold*26)+d[0]*s*-.3,y-40+d[1]*.75+fold*80];
 for(let i=8;i>=0;i--){const t=i/8,bx=x+(tip[0]-x)*t,by=y+(tip[1]-y)*t-Math.sin(t*3.14)*18,len=30+t*22;c.capsule([bx,by,-12-i],[bx+s*(6+t*12),by+len,-14-i],7,1.4,M.plume);}
 for(let i=0;i<8;i++){const t=i/8,u=(i+1)/8,P=t=>[x+(tip[0]-x)*t,y+(tip[1]-y)*t-Math.sin(t*3.14)*18,-2];c.capsule(P(t),P(u),9-t*5,9-u*5,M.plume);c.capsule([P(t)[0],P(t)[1]+8,-6],[P(t)[0]+s*4,P(t)[1]+30,-8],6,2,M.plume);}
 c.capsule([...tip,0],[tip[0]+s*8,tip[1]-6,0],2.6,.4,M.claw);}
function serpent(c,pts,r0,r1){for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1],t=i/(pts.length-1),u=(i+1)/(pts.length-1),ra=r0+(r1-r0)*t,rb=r0+(r1-r0)*u;c.capsule(a,b,ra,rb,M.plume);c.capsule([a[0],a[1]+ra*.45,a[2]+ra*.75],[b[0],b[1]+rb*.45,b[2]+rb*.75],ra*.45,rb*.45,M.belly);}}
function comb(c,x,y,z){for(const [dx,h,r] of [[-9,16,5],[-2,25,6],[7,22,5.6],[15,14,4.6]]){c.capsule([x+dx*.6,y,z],[x+dx,y-h,z-2],r,3,M.comb);c.ball([x+dx,y-h,z-2],r*.75,r*.75,M.comb);}}
function basilisk(p){
 const c=canvas(),G=192;
 if(p.f>=1){for(const s of [-1,1])c.plate([[100+s*10,G-8],[100+s*92,G-22],[100+s*86,G+2],[100+s*40,G+7]],-4,M.plume,[0,-.5,1],7);
  serpent(c,[[70,G-14,16],[104,G-10,14],[140,G-14,12],[164,G-30,10],[150,G-44,8],[134,G-34,8]],18,3);comb(c,48,G-14,24);c.ball([52,G-8,28],16,11,M.plume);c.capsule([40,G-6,34],[18,G+4,40],7,1,M.belly);c.capsule([50,G-10,45],[60,G-9,45],1.4,1.4,M.dark);return c.image();}
 const X=100+p.lean,Y=p.bob,hx=X+p.h[0],hy=66+Y+p.h[1]*1.3,fold=p.f;
 wing(c,X-22,92+Y,-1,p.l,fold);wing(c,X+22,92+Y,1,p.r,fold);
 /* the tail curls up behind */
 serpent(c,[[X,140+Y*.5,-4],[X+32,168,-10],[X+62,158,-12],[X+74,132+p.step*4,-12],[X+68,108+p.step*6,-12],[X+52,104+p.step*6,-10],[X+52,116+p.step*6,-8]],20,3);
 c.ball([X,124+Y*.6,0],30,34,M.plume);
 /* legs with three claws */
 for(const s of [-1,1]){const kn=[100+s*30+p.step*s*5,158+(p.step===s?-8:0),24],ft=[100+s*34+p.step*s*8,G-6+(p.step===s?-14:0),34];c.capsule([X+s*18,140+Y*.5,8],kn,12,6,M.plume);c.capsule(kn,ft,6,4.6,M.belly);claws(c,ft,3,14,M.belly,.75,1.57);}
 for(let i=0;i<6;i++)c.capsule([X-14+i*.6,110+i*9+Y*.6,30],[X+14-i*.6,110+i*9+Y*.6,30],6-i*.3,6-i*.3,M.belly);
 serpent(c,[[X,116+Y*.6,8],[X+6,94+Y,14],[hx+2,hy+12,22]],22,15);
 /* the head: comb, hooked beak, forked tongue, wattles */
 for(let i=0;i<14;i++){const s=i&1?1:-1;c.capsule([hx+s*8,hy+hash(i,1,95)*20,24],[hx+s*(20+hash(i,2,95)*14),hy+14+hash(i,3,95)*22,22],4,.7,M.plume);}
 c.ball([hx,hy,30],20,19,M.plume);comb(c,hx,hy-13,30);
 for(const s of [-1,1]){c.capsule([hx+s*18,hy-10,46],[hx+s*3,hy-3,52],3.4,2.6,M.comb);c.ball([hx+s*9,hy-1,46],6,5,M.dark);if(p.eyes){c.ball([hx+s*9,hy-1,51],4.4*p.eyes,3.6*p.eyes,M.ember);c.ball([hx+s*9,hy-1,55],.9,2.8*p.eyes,M.dark);}}
 c.ball([hx,hy+14+p.jaw*.5,48],9,3+p.jaw*.7,M.blood);
 c.plate([[hx-11,hy+4],[hx+11,hy+4],[hx+5,hy+15],[hx,hy+21],[hx-5,hy+15]],58,M.belly,[-.3,-.2,1],6);c.capsule([hx,hy+5,60],[hx,hy+16,64],3.4,1.6,M.belly);
 c.plate([[hx-8,hy+16+p.jaw],[hx+8,hy+16+p.jaw],[hx,hy+27+p.jaw]],52,M.belly,[0,.5,1],4);
 if(p.jaw>5){c.capsule([hx,hy+18,56],[hx,hy+22+p.jaw,62],2,1.6,M.comb);for(const s of [-1,1])c.capsule([hx,hy+22+p.jaw,62],[hx+s*5,hy+29+p.jaw,64],1.4,.4,M.comb);}
 for(const s of [-1,1])c.ball([hx+s*9,hy+24,40],4.4,8,M.comb);
 return c.image();
}
const ALL={vodnik,fiend,striga,basilisk};
module.exports=()=>{const out={};for(const [who,f] of Object.entries(ALL))for(const [k,list] of Object.entries(POSES))list.forEach((p,i)=>out[`${who}-${k}-${i}`]=f(who==='vodnik'&&k==='walk'&&i===3?P({drink:1,jaw:12,h:[-4,-4]}):p));return out;};
/* ---- the lesser ones around the great: utopenec (drowned man), skritek (moss imp), havran (raven), hade (young basilisk) */
M.drown=mat(['#101c24','#1e343c','#345058','#54767a','#80a09c','#b4ccc4'],{tex:(x,y)=>grain(x/3,y/3,101)*.3});
M.rag=mat(['#120e0a','#261e14','#423422','#625034','#84704c'],{tex:(x,y)=>grain(x/1.5,y/6,102)*.4});
function utopenec(p){
 const c=canvas(),G=192;
 if(p.f>=1){c.plate([[46,G+2],[70,G-12],[120,G-14],[156,G-2],[150,G+6],[60,G+7]],4,M.rag,[0,-.5,1],7);c.ball([52,G-8,24],13,11,M.drown);c.capsule([150,G,10],[176,G+4,10],6,3,M.drown);ripples(c,G+2,80);return c.image();}
 const X=100+p.lean,Y=p.bob,hx=X+p.h[0]*1.4,hy=76+Y+p.h[1];
 for(const s of [-1,1]){const kn=[100+s*20+p.step*s*5,158+(p.step===s?-10:0),6],ft=[100+s*22+p.step*s*8,G+(p.step===s?-12:0),12];c.capsule([X+s*10,130+Y*.5,0],kn,10,7,M.rag);c.capsule(kn,ft,6,5,M.drown);c.capsule(ft,[ft[0]+s*10,ft[1]+3,ft[2]+8],5,3,M.drown);}
 c.capsule([X,132+Y*.5,0],[X,98+Y,6],16,22,M.drown);
 c.plate([[X-22,94+Y],[X+22,94+Y],[X+19,132+Y*.5],[X+8,124+Y*.5],[X+2,142+Y*.5],[X-9,128+Y*.5],[X-18,140+Y*.5]],26,M.rag,[-.2,-.1,1],6);
 for(const [s,d] of [[-1,p.l],[1,p.r]]){const sh=[X+s*22,98+Y,10],hand=[X+s*40+d[0]*.7,140+d[1]*.8,36],el=[(sh[0]+hand[0])/2+s*10,(sh[1]+hand[1])/2,20];c.capsule(sh,el,8,6,M.drown);c.capsule(el,hand,6,4.4,M.drown);claws(c,hand,4,10,M.drown,.4,1.5);
  for(let i=0;i<4;i++)c.capsule([el[0]-s*i*3,el[1],28],[el[0]-s*i*3,el[1]+14+i*3,28],1.6,.4,M.weed);}
 c.ball([hx,hy,16],16,18,M.drown);eyes(c,hx,hy-2,30,6,M.wax,p);c.ball([hx,hy+10+p.jaw*.5,30],6,2.6+p.jaw*.6,M.dark);
 for(let i=0;i<22;i++){const a=(hash(i,1,103)-.5)*2;c.capsule([hx+a*15,hy-14+Math.abs(a)*6,32],[hx+a*22,hy+6+hash(i,2,103)*30,30],2,.4,M.weed);}
 for(let i=0;i<8;i++){const x=X-34+hash(i,3,103)*68,y=110+Y+hash(i,4,103)*70;c.capsule([x,y,50],[x,y+5,50],1,1.6,M.pond);}
 return c.image();
}
function skritek(p){
 const c=canvas(),G=192;
 if(p.f>=1){for(let i=0;i<12;i++){const x=70+hash(i,1,104)*60,y=G-hash(i,2,104)*14;c.capsule([x-9,y+(hash(i,3,104)-.5)*10,6+i],[x+10,y+(hash(i,4,104)-.5)*10,6+i],4,2,M.bark);}moss(c,100,G-12,30,16,105,24);c.ball([112,G-16,34],10,9,M.moss);return c.image();}
 const X=100+p.lean,Y=p.bob*.6,hx=X+p.h[0],hy=124+Y+p.h[1]*.6;
 for(const s of [-1,1]){const ft=[100+s*18+p.step*s*7,G+(p.step===s?-12:0),14];c.capsule([X+s*8,166+Y*.5,2],ft,7,4.4,M.bark);for(const d of [-1,1])c.capsule(ft,[ft[0]+d*8+s*3,ft[1]+4,ft[2]+7],2.6,.6,M.bark);}
 c.ball([X,156+Y,4],19,22,M.bark);moss(c,X,146+Y,18,14,106,28);
 for(const [s,d] of [[-1,p.l],[1,p.r]]){const sh=[X+s*15,148+Y,10],hand=[X+s*34+d[0]*.6,170+d[1]*.7,30],el=[(sh[0]+hand[0])/2+s*8,(sh[1]+hand[1])/2-4,18];c.capsule(sh,el,6,4,M.bark);c.capsule(el,hand,4,3.4,M.bark);claws(c,hand,3,8,M.bark,.5,1.4);if(s>0){c.capsule([hand[0]-4,hand[1]+14,34],[hand[0]+9,hand[1]-44,34],3,2.6,M.claw);c.ball([hand[0]+10,hand[1]-47,34],7,8,M.bark);}}
 for(const s of [-1,1]){c.plate([[hx+s*10,hy-6],[hx+s*36,hy-22],[hx+s*16,hy+8]],12,M.bark,[s*.4,-.2,.9],3);c.capsule([hx+s*7,hy-14,20],[hx+s*17,hy-32,18],3,.6,M.claw);}
 c.ball([hx,hy,18],17,16,M.bark);moss(c,hx,hy-14,14,12,107,34);eyes(c,hx,hy-1,33,7,M.ember,p);c.capsule([hx,hy,34],[hx,hy+8,46],3,2,M.bark);c.ball([hx,hy+12,30],9,2+p.jaw*.5,M.dark);for(let i=-2;i<=2;i++)c.capsule([hx+i*3.4,hy+10,38],[hx+i*3.4,hy+14,38],1.2,.3,M.skull);
 return c.image();
}
function havran(p){
 const c=canvas();
 if(p.f>=1){c.ball([100,182,14],30,13,M.shawl);c.ball([72,180,22],13,11,M.shawl);c.capsule([62,182,28],[46,188,28],4,1,M.claw);for(let i=0;i<14;i++){const x=70+hash(i,1,108)*70,y=170+hash(i,2,108)*22;c.capsule([x,y,30],[x+14,y+6,30],3,.5,M.shawl);}c.capsule([70,177,36],[75,178,36],1.4,1.4,M.skull);return c.image();}
 const X=100+p.lean,Y=96+p.bob+(p.step?p.step*3:0)+(p.flare>2?26:0),up=p.l[1]<-20?-1:p.step>0?-.6:p.step<0?.9:p.bob>0?.5:-.2;
 for(const s of [-1,1]){const el=[X+s*38,Y-6+up*30,2],tip=[X+s*80,Y+up*52,-4];c.capsule([X+s*10,Y,6],el,12,8,M.shawl);c.capsule(el,tip,8,3,M.shawl);
  for(let i=0;i<9;i++){const t=i/8,q=t<.5?[X+s*10+(el[0]-X-s*10)*t*2,Y+(el[1]-Y)*t*2]:[el[0]+(tip[0]-el[0])*(t*2-1),el[1]+(tip[1]-el[1])*(t*2-1)];c.capsule([...q,-6-i],[q[0]+s*t*18,q[1]+18+t*16,-8-i],4.4,.8,M.shawl);}}
 for(let i=-2;i<=2;i++)c.capsule([X+i*3,Y+16,-2],[X+i*10,Y+46,-6],5,1,M.shawl);
 c.ball([X,Y+4,10],17,22,M.shawl);for(const s of [-1,1]){const ft=[X+s*9,Y+34+(p.flare?6:0),22];c.capsule([X+s*7,Y+20,18],ft,3,2.4,M.claw);claws(c,ft,3,7,M.claw,.6,1.57);}
 const hx=X+p.h[0],hy=Y-20+p.h[1]*.5;c.ball([hx,hy,22],14,13,M.shawl);for(const s of [-1,1]){c.ball([hx+s*6,hy-2,33],3,2.6,M.comb);if(p.eyes)c.ball([hx+s*6,hy-2,36],1.4,1.4,M.ember);}
 c.plate([[hx-6,hy+2],[hx+6,hy+2],[hx,hy+19]],42,M.claw,[-.3,-.2,1],3);if(p.jaw>4)c.plate([[hx-4,hy+12+p.jaw*.6],[hx+4,hy+12+p.jaw*.6],[hx,hy+22+p.jaw*.9]],40,M.claw,[0,.5,1],2);
 return c.image();
}
function hade(p){
 const c=canvas(),G=190;
 if(p.f>=1){serpent(c,[[52,G,6],[80,G-8,10],[108,G+2,8],[136,G-6,10],[158,G,6]],11,3);c.ball([46,G-2,20],13,9,M.plume);c.capsule([40,G-4,32],[46,G-3,32],1.2,1.2,M.dark);return c.image();}
 const X=100+p.lean,Y=p.bob*.5,hx=X+p.h[0]+p.step*8,hy=128+Y+p.h[1]*1.2;
 serpent(c,[[X+56,G-6,-10],[X+34,G+2,-6],[X+8,G-2,0],[X-28,G-8,2],[X-34,G-20,-2],[X-10,G-26,0]],5,15);
 serpent(c,[[X-10,G-26,0],[X+22,G-30,4],[X+24,G-46,6],[X+2,G-54+Y,10],[X-6,hy+30,14],[hx,hy+6,20]],15,10);
 c.ball([hx,hy,26],15,13,M.plume);comb(c,hx,hy-9,26);eyes(c,hx,hy-2,38,7,M.ember,p);
 c.ball([hx,hy+9+p.jaw*.4,36],8,2+p.jaw*.7,M.blood);c.plate([[hx-8,hy+3],[hx+8,hy+3],[hx,hy+13]],46,M.belly,[-.3,-.2,1],4);
 if(p.jaw>4){for(const s of [-1,1]){c.capsule([hx+s*5,hy+9,48],[hx+s*4,hy+16,48],1.4,.3,M.skull);c.capsule([hx,hy+13+p.jaw,50],[hx+s*5,hy+22+p.jaw,52],1.2,.3,M.comb);}}
 return c.image();
}
Object.assign(ALL,{utopenec,skritek,havran,hade});
/* ---- polednice (the noon wraith): a woman in white that floats, a sickle; and vlkodlak, the great werewolf of the pass */
M.linen2=mat(['#4c4434','#7c725c','#aca288','#d4ccb4','#f0ecdc','#fffcf0'],{tex:(x,y)=>Math.sin(x/3+Math.sin(y/8)*1.6)*.14});
M.straw=mat(['#4a3008','#7c5410','#b4841c','#e0b438','#f8dc70'],{tex:(x,y)=>grain(x,y/6,120)*.4});
M.pelt=mat(['#0e0e12','#1e1e26','#36363e','#54525a','#7a7678','#a8a2a0'],{tex:(x,y)=>grain((x+y*.5)/1.3,y/4,121)*.6});
function polednice(p){
 const c=canvas(),G=190;
 if(p.f>=1){c.plate([[40,G+2],[66,G-10],[110,G-14],[150,G-6],[168,G+3],[120,G+7],[64,G+6]],4,M.linen2,[0,-.5,1],7);for(let i=0;i<50;i++){const x=50+hash(i,1,122)*100,y=G-4-hash(i,2,122)*10;c.capsule([x,y,16],[x+14*(hash(i,3,122)-.5),y+5,16],1.4,.5,M.straw);}c.capsule([128,G-2,30],[150,G+2,30],3,3,M.wood);c.plate([[148,G-2],[164,G-14],[182,G-10],[166,G-8],[156,G+3]],32,M.steel,[-.3,-.4,.9],1.5);return c.image();}
 const X=100+p.lean,Y=p.bob*1.4-8,hx=X+p.h[0],hy=52+Y+p.h[1];
 for(let i=11;i>=0;i--){const x=X-40+i*7.4,sway=Math.sin(i*1.3+p.step*1.8+p.bob/3)*8;c.capsule([X-18+i*3.2,100+Y,2],[x+sway,156+Y+hash(i,1,123)*20,0],10,2,M.linen2);}
 c.capsule([X,108+Y,6],[X,80+Y,10],15,20,M.linen2);c.capsule([X-17,102+Y,26],[X+17,104+Y,26],3,3,M.rose);
 for(let i=0;i<30;i++){const s=i&1?1:-1,y=hy+hash(i,1,124)*10;c.capsule([hx+s*9,y,-2],[hx+s*(20+hash(i,2,124)*30),y+24+hash(i,3,124)*44-p.flare*10,-4],3,.5,M.straw);}
 for(const [s,d] of [[-1,p.l],[1,p.r]]){const sh=[X+s*20,78+Y,14],hand=[X+s*46+d[0]*.8,112+d[1]*.9+Y*.3,36],el=[(sh[0]+hand[0])/2+s*10,(sh[1]+hand[1])/2+4,24];c.capsule(sh,el,9,8,M.linen2);c.capsule(el,hand,7,3,M.linen2);c.plate([[el[0]-5,el[1]],[el[0]+7,el[1]],[el[0]+s*9,el[1]+34],[el[0]-s*3,el[1]+22]],el[2]-2,M.linen2,[0,0,1],3);c.ball(hand,5,5,M.crone);
  if(s>0){claws(c,hand,4,9,M.crone,.36,1.5);}else{c.capsule([hand[0],hand[1]+10,40],[hand[0]-3,hand[1]-22,40],2.8,2.4,M.wood);const q=[hand[0]-3,hand[1]-22];let a=q;for(let i=1;i<=9;i++){const t=i/9*3.9-.2,b=[q[0]+24-Math.cos(t)*24,q[1]-Math.sin(t)*22];c.capsule([...a,42],[...b,42],4.4-i*.38,4.4-i*.42,M.steel);a=b;}}}
 c.ball([hx,hy,22],13,16,M.crone);eyes(c,hx,hy-2,34,5.6,M.ember,p);c.capsule([hx,hy,36],[hx,hy+6,40],1.4,2,M.crone);c.ball([hx,hy+10+p.jaw*.4,34],5,2+p.jaw*.7,M.dark);
 c.capsule([hx-13,hy-8,34],[hx+13,hy-8,34],4,4,M.straw);for(let i=0;i<9;i++){const a=(i-4)*.32;c.capsule([hx+Math.sin(a)*12,hy-10-Math.cos(a)*4,36],[hx+Math.sin(a)*26,hy-12-Math.cos(a)*18,36],1.4,.6,M.straw);c.ball([hx+Math.sin(a)*26,hy-12-Math.cos(a)*18,37],2.4,3.4,M.straw);}
 for(let i=0;i<14;i++){const x=30+hash(i,4,125)*140,y=30+hash(i,5,125)*140;c.ball([x,y+p.bob,48],1+hash(i,6,125),1+hash(i,6,125),M.straw);}
 return c.image();
}
function vlkodlak(p){
 const c=canvas(),G=190;
 if(p.f>=1){c.capsule([66,G-12,10],[138,G-10,10],22,15,M.pelt);c.ball([54,G-14,26],20,15,M.pelt);c.capsule([44,G-8,36],[22,G-2,44],9,5,M.pelt);c.ball([20,G-1,48],4,3.4,M.dark);for(const s of [0,1])c.plate([[54+s*12,G-24],[60+s*14,G-44],[68+s*12,G-22]],30+s,M.pelt,[0,-.3,1],3);
  c.capsule([130,G-8,8],[178,G+4,6],9,3,M.pelt);claws(c,[76,G-2,40],3,16,M.pelt,.4,2.6);claws(c,[104,G,40],3,14,M.pelt,.4,2.2);c.capsule([52,G-16,45],[60,G-15,45],1.4,1.4,M.dark);return c.image();}
 const X=100+p.lean,Y=p.bob,hx=X+p.h[0],hy=58+Y+p.h[1]*1.4;
 for(const s of [-1,1]){const hip=[X+s*18,128+Y*.5,0],kn=[100+s*40+p.step*s*6,148+(p.step===s?-12:0),22],an=[100+s*32+p.step*s*8,172+(p.step===s?-12:0),-2],ft=[100+s*40+p.step*s*9,G-2+(p.step===s?-12:0),18];c.capsule(hip,kn,17,11,M.pelt);c.capsule(kn,an,10,6,M.pelt);c.capsule(an,ft,6,6,M.pelt);claws(c,ft,3,11,M.pelt,.6,1.57);}
 c.capsule([X+p.step*6,150+Y*.5,-14],[X+58,176,-18],11,2,M.pelt);
 c.capsule([X,130+Y*.5,0],[X,88+Y,8],21,36,M.pelt);c.ball([X,76+Y,0],46,28,M.pelt);
 for(let i=0;i<40;i++){const a=(hash(i,1,126)-.5),x=X+a*92,y=62+Y+hash(i,2,126)*34+Math.abs(a)*16;c.capsule([x,y,30],[x+a*16,y+9+hash(i,3,126)*10,30],4,.6,M.pelt);}
 for(const [s,d] of [[-1,p.l],[1,p.r]]){const sh=[X+s*38,80+Y,10],hand=[100+s*68+d[0],134+d[1],44+p.flare*8],el=[(sh[0]+hand[0])/2+s*18,(sh[1]+hand[1])/2-6,24];c.ball(sh,18,17,M.pelt);c.capsule(sh,el,15,10,M.pelt);c.capsule(el,hand,10,9,M.pelt);c.ball(hand,11,10,M.pelt);claws(c,hand,4,18,M.pelt,.42,1.5-s*.25);
  for(let i=0;i<9;i++){const t=hash(i,s+2,127),q=[el[0]+(hand[0]-el[0])*t*.7,el[1]+(hand[1]-el[1])*t*.7];c.capsule([...q,30],[q[0]+s*10,q[1]-7,28],3,.5,M.pelt);}}
 for(let i=0;i<3;i++)c.capsule([X-22+i*6,90+Y+i*5,45],[X-4+i*6,112+Y+i*5,45],1.6,.6,M.blood);
 /* the head: ears, mane, the long muzzle and the teeth */
 for(let i=0;i<18;i++){const a=-3.3+i*.39;c.capsule([hx+Math.cos(a)*14,hy+Math.sin(a)*13,34],[hx+Math.cos(a)*30,hy+Math.sin(a)*27,32],6,.6,M.pelt);}
 for(const s of [-1,1])c.plate([[hx+s*6,hy-12],[hx+s*24,hy-34-(p.eyes<1?-10:0)],[hx+s*20,hy-4]],38,M.pelt,[s*.3,-.3,.9],4);
 c.ball([hx,hy,42],19,17,M.pelt);for(const s of [-1,1])c.capsule([hx+s*17,hy-10,56],[hx+s*3,hy-3,64],4,3,M.pelt);eyes(c,hx,hy-2,56,8,M.sun2,p);
 c.capsule([hx,hy+1,58],[hx,hy+13,74],10,8,M.pelt);c.ball([hx,hy+11,82],6,4.6,M.dark);
 c.plate([[hx-11,hy+17],[hx+11,hy+17],[hx+8,hy+21+p.jaw],[hx,hy+25+p.jaw],[hx-8,hy+21+p.jaw]],68,M.blood,[0,0,1],3);
 for(const s of [-1,1]){c.capsule([hx+s*7,hy+17,76],[hx+s*6,hy+25+p.jaw*.3,76],2.4,.4,M.skull);c.capsule([hx+s*5,hy+20+p.jaw,74],[hx+s*5,hy+14+p.jaw,74],2,.4,M.skull);}for(let i=-1;i<=1;i++)c.capsule([hx+i*3.2,hy+17,77],[hx+i*3.2,hy+20,77],1.2,.5,M.skull);
 c.capsule([hx-8,hy+20+p.jaw,62],[hx,hy+27+p.jaw,70],5,4,M.pelt);c.capsule([hx+8,hy+20+p.jaw,62],[hx,hy+27+p.jaw,70],5,4,M.pelt);
 return c.image();
}
M.sun2=mat(['#7c4c00','#c48c00','#ffc820','#fff080'],{shine:.8});
Object.assign(ALL,{polednice,vlkodlak});
