'use strict';
/* The water mill at dusk in autumn, after assets/mock-mill.png: ground of fallen leaves, the coloured wood, water, shingles, the sky, the rowan, reeds and a mossy rock. GPL-3.0-only. */
const {Canvas,M,mat,hash}=require('./paint.cjs');
require('./weapons.cjs');require('./creatures.cjs');require('./bestiary2.cjs');require('./portraits.cjs');
const noise=(x,y,s,wx=1e9)=>{const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,h=(i,j)=>hash(((X+i)%wx+wx)%wx,Y+j,s),a=h(0,0)+(h(1,0)-h(0,0))*fx,b=h(0,1)+(h(1,1)-h(0,1))*fx;return a+(b-a)*fy;};
const mul=(c,k)=>c.map(v=>Math.max(0,Math.min(255,v*k|0)));
const draw=(w,h,f)=>({w,h,p:Array.from({length:w*h},(_,i)=>f(i%w,i/w|0))});
const LEAF=[[196,88,30],[214,140,36],[156,44,28],[120,84,40]];
const ground=()=>{const base=draw(128,128,(x,y)=>mul(noise(x/21.33,y/21.33,301,6)>.52?[104,76,52]:[94,88,46],.75+noise(x/4,y/4,302,32)*.5));
 for(let i=0;i<520;i++){const cx=hash(i,1,303)*128|0,cy=hash(i,2,303)*128|0,c=mul(LEAF[i%4],.75+hash(i,3,303)*.45),r=1+(i%3);for(let j=-r;j<=r;j++)for(let k=-2;k<=2;k++)if(Math.abs(k)+Math.abs(j)<=r+1)base.p[((cy+j)&127)*128+((cx+k)&127)]=c;}return base;};
const wood=()=>draw(128,128,(x,y)=>{let best=null;for(let i=0;i<11;i++){const cx=(i*47+9)%128,cy=26+hash(i,2,310)*56,r=13+hash(i,3,310)*12,dx=Math.min(Math.abs(x-cx),128-Math.abs(x-cx)),d=Math.hypot(dx,(y-cy)*1.15)/r+(noise(x/4,y/4,311+i,32)-.5)*.5;
  if(d<1){best=mul(LEAF[i%4],.5+noise(x/2,y/2,320,64)*.6+(y<cy?.15:-.1));}else if(dx<2&&y>cy&&!best)best=[54,36,26];}
 if(y>112)return mul([104,80,42],.6+noise(x/3,y/9,312,43)*.7);return best||mul([50,34,52],.8+noise(x/16,y/16,313,8)*.5);});
const water=()=>draw(128,128,(x,y)=>{const w=noise(x/32,y/6,330,4)*.6+noise(x/8,y/4,331,16)*.4;if(w>.66)return mul([232,168,110],.8+w*.4);if(w>.57)return [120,132,180];return mul([36,58,98],.7+w*.8);});
const shingle=()=>draw(128,128,(x,y)=>{const r=y/16|0,X=(x+(r&1)*8)%128,i=X/16|0,jy=y%16,jx=X%16,edge=jy>12-Math.abs(jx-8)*.4||jx<1;const moss=noise(x/21.33,y/21.33,340,6)>.64&&noise(x/3,y/3,341,43)>.45;
 return moss?mul([92,110,44],.7+noise(x/2,y/2,342,64)*.6):mul([116,76,52],edge?.4:.75+hash(i,r,343)*.4+jy*.012);});
/* 1280 wide is a whole turn: the sunset over the hills, the church of the valley far off */
const sky=()=>{const W=1280,H=160,ridge=(x,s,a,b)=>a+noise(x/80,0,s,16)*b+noise(x/20,0,s+1,64)*b*.4;
 return draw(W,H,(x,y)=>{const far=ridge(x,351,66,50),near=ridge(x,361,112,26),mx=x-520;
  if(y>=near)return mul(noise(x/9,y/9,362)>.55?[150,70,30]:[92,52,34],.7+noise(x/3,y/3,363)*.6);
  if((Math.abs(mx)<5&&y>86&&y<near)||(mx>5&&mx<34&&y>102&&y<near)||(Math.abs(mx)<6-(86-y)*.5&&y<=86&&y>74))return (mx>12&&mx<18&&y>108&&y<116)?[255,196,96]:[214,196,176];
  if(y>=far){const t=(y-far)/50;return mul([104,66,110],.9+noise(x/6,y/4,355)*.25+t*.25);}
  const d=Math.hypot(x-640,y-64);if(d<13)return [255,238,170];
  const t=y/H,c=[56+250*t,50+130*t,120+20*t],cl=noise(x/64,y/14,357,20)*.65+noise(x/16,y/6,358,80)*.35,glow=d<130?(130-d)/130*.5:0;
  return c.map((v,i)=>Math.max(0,Math.min(255,v*(1+glow*[.9,.6,.1][i])+(cl>.56?(cl-.56)*[260,90,60][i]:0)|0)));});};
M.autumn=mat(['#3c0e06','#6c200a','#a43c10','#d46a18','#f0a030','#ffd860'],{tex:(x,y)=>noise(x/2,y/2,370)*.3-.15});
M.reed=mat(['#3c2c08','#6c5410','#a48420','#d0ac38','#f0d468'],{tex:(x,y)=>noise(x,y/3,371)*.2});
M.moss=mat(['#0e1404','#22300a','#3c5012','#5c7420','#84982c'],{tex:(x,y)=>noise(x/2,y/2,372)*.4-.2});
M.rock=mat(['#2a282c','#48444a','#6a666a','#8e8a8a','#b8b4b0'],{tex:(x,y)=>noise(x/3,y/3,373)*.4-.2});
const rowan=()=>{const c=new Canvas(128,128);c.capsule([60,128,0],[66,66,0],8,5,M.wood);for(const [a,b,r] of [[[66,70,0],[32,42,0],4],[[64,80,0],[100,48,0],4],[[66,66,0],[70,24,0],4]])c.capsule(a,b,r,r*.4,M.wood);
 for(let i=0;i<190;i++){const a=hash(i,1,380)*6.28,r=Math.sqrt(hash(i,2,380)),x=64+Math.cos(a)*56*r,y=42+Math.sin(a)*36*r,d=hash(i,3,380)*6.28;c.capsule([x,y,6+hash(i,4,380)*10],[x+Math.cos(d)*8,y+Math.sin(d)*8,8],3,.6,M.autumn);}
 for(let i=0;i<9;i++){const x=26+hash(i,1,381)*76,y=22+hash(i,2,381)*48;for(let k=0;k<7;k++)c.ball([x+hash(k,i,382)*9,y+hash(k,i,383)*8,22],2.4,2.4,M.red);}return c.image();};
const reeds=()=>{const c=new Canvas(128,128);for(let i=0;i<46;i++){const x=20+hash(i,1,390)*88,tx=x+(hash(i,2,390)-.5)*52,ty=16+hash(i,3,390)*66;c.capsule([x,127,hash(i,4,390)*10],[(x+tx)/2+(x-tx)*.2,(127+ty)/2,8],1.6,1.3,M.reed);c.capsule([(x+tx)/2+(x-tx)*.2,(127+ty)/2,8],[tx,ty,8],1.3,.5,M.reed);if(i%4===0)c.ball([tx,ty+4,12],2.4,8,M.reed);}return c.image();};
const rock=()=>{const c=new Canvas(128,128,.5);c.ball([56,104,0],46,26,M.rock);c.ball([92,114,10],30,16,M.rock);c.ball([52,90,14],34,14,M.moss);c.ball([92,104,18],18,8,M.moss);for(let i=0;i<14;i++){const x=18+hash(i,1,395)*92,y=82+hash(i,2,395)*40;c.capsule([x,y,46],[x+6,y+2,46],2.6,.6,M.autumn);}return c.image();};
/* the vodnik only looking out of the reeds: his red cap, the eyes under it, a ring on the water */
const peek=()=>{const c=new Canvas(128,128,.5);c.ball([64,96,10],30,26,M.scale);c.ball([64,70,20],34,18,M.cap);c.capsule([64,64,20],[100,40,18],18,9,M.cap);c.ball([104,42,22],7,7,M.cap);c.capsule([34,80,34],[94,80,34],5,5,M.weed);
 for(const s of [-1,1]){c.ball([64+s*13,94,38],7,5,M.yell);c.ball([64+s*13,94,44],2,3,M.dark);}for(let i=0;i<22;i++)c.capsule([16+i*4.4,116+(i%3)*3,40],[26+i*4.4,118+(i%3)*3,40],3,1.4,M.pond);return c.image();};
/* the same place after midnight, and after the frost blade: the autumn pictures gone over in blue, and in ice and snow */
const each=(s,f)=>({w:s.w,h:s.h,p:s.p.map((v,i)=>v&&f(v,i%s.w,i/s.w|0))}),lum=v=>v[0]*.3+v[1]*.55+v[2]*.15;
const frost=(s,snow=.52)=>each(s,(v,x,y)=>{const l=lum(v),n=noise(x/7,y/7,400);if(n>snow)return mul([214,226,248],.7+l/420);return [Math.min(255,l*.55+30),Math.min(255,l*.7+48),Math.min(255,l*.9+92)];});
const ice=()=>draw(128,128,(x,y)=>{const n=noise(x/21.33,y/21.33,410,6),k=Math.abs(noise(x/10.67,y/10.67,411,12)-.5);if(k<.018)return [200,226,255];return mul([56,100,168],.8+n*.55+(hash(x,y,412)>.98?.5:0));});
const nightSky=(frozen)=>{const s=sky();return each(s,(v,x,y)=>{const d=Math.hypot(x-640,y-34),l=lum(v);if(d<14)return [232,236,246];if(hash(x,y,420)>.996&&y<60)return [220,226,240];return frozen?[l*.26,l*.36+14,l*.62+46].map(k=>Math.min(255,k|0)):[l*.16,l*.22+8,l*.44+28].map(k=>Math.min(255,k|0));});};
module.exports=()=>({'prop-peek':peek(),'sky-night':nightSky(false),'sky-ice':nightSky(true),'tex-ice':ice(),'tex-ice-ground':frost(ground(),.4),'tex-ice-wood':frost(wood(),.6),'tex-ice-shingle':frost(shingle(),.42),
 'prop-ice-rowan':frost(rowan(),.58),'prop-ice-reeds':frost(reeds(),.62),'prop-ice-rock':frost(rock(),.45),'tex-leaves':ground(),'tex-autumn':wood(),'tex-water':water(),'tex-shingle':shingle(),'sky-mill':sky(),'prop-rowan':rowan(),'prop-reeds':reeds(),'prop-rock':rock()});
