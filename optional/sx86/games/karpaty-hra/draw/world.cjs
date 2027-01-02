'use strict';
/* The places: textures 128 x 128 of the village and the crypt, the sky all around, the things that stand about. GPL-3.0-only. */
const {Canvas,M,mat}=require('./paint.cjs'),{inside}=require('./png.cjs');
require('./weapons.cjs');
/* ---- drawn by code */
const hash=(x,y,s=0)=>{let n=(x*374761393+y*668265263+s*982451653)|0;n=(n^(n>>>13))*1274126177|0;return ((n^(n>>>16))>>>0)/4294967296;};
const noise=(x,y,s,wx=1e9)=>{const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,h=(i,j)=>hash(((X+i)%wx+wx)%wx,Y+j,s),a=h(0,0)+(h(1,0)-h(0,0))*fx,b=h(0,1)+(h(1,1)-h(0,1))*fx;return a+(b-a)*fy;};
const mul=(c,k)=>c.map(v=>Math.max(0,Math.min(255,v*k|0)));
const draw=(w,h,f)=>({w,h,p:Array.from({length:w*h},(_,i)=>f(i%w,i/w|0))});
/* rows of blocks with joints; every block its own tone */
const blocks=(w,h,bw,bh,col,joint,seed)=>draw(w,h,(x,y)=>{const r=y/bh|0,off=(r&1)*(bw>>1)+(hash(r,7,seed)*bw*.3|0),X=(x+off)%w,i=X/bw|0,jx=X%bw,jy=y%bh;const wob=noise(x/5,y/5,seed)>.62?1:0;
 if(jy<2+wob||jx<2+wob)return mul(joint,.8+noise(x/3,y/3,seed+1)*.4);const t=.72+hash(i,r,seed)*.4+(noise(x/6,y/6,seed+2)-.5)*.35+(noise(x/2,y/2,seed+3)-.5)*.2+(jy<4||jx<4?.18:0)-(jy>bh-3||jx>bw-3?.18:0);return mul(col,t);});
let stoned;const stone=()=>stoned||(stoned=blocks(128,128,42,25,[104,100,104],[46,42,46],3));
const flag=()=>blocks(128,128,32,32,[96,92,94],[40,36,38],11);
const vault=()=>blocks(128,128,64,32,[62,64,80],[26,26,36],17);
const snow=()=>draw(128,128,(x,y)=>{const n=noise(x/16,y/16,5,8)*.6+noise(x/4,y/4,6,32)*.4,mud=noise(x/21.33,y/21.33,9,6);if(mud>.68&&noise(x/4,y/4,10,32)>.4)return mul([92,72,58],.7+n*.6);return mul([200,208,222],.78+n*.34+(hash(x,y,3)>.97?.15:0));});
const timber=lit=>draw(128,128,(x,y)=>{if(y<12){const t=((x+(y>>2)*5)%16<2||y%4===0)?.55:1;return mul([92,62,44],t*(.8+noise(x/3,y/3,21)*.4));}
 if(y>108){return stone().p[(y*128+x)%16384];}const plank=(y-12)/14|0,g=noise(x/22+plank*9,y/2.2,23),gap=(y-12)%14<2;let c=mul([118,80,50],(gap?.4:.75+g*.5+(hash(plank,1,2)-.5)*.2));
 if(x<8||x>119)c=mul([76,50,34],.8+noise(x/2,y/11,25)*.5);
 if(lit&&x>40&&x<88&&y>42&&y<84){if(x<45||x>83||y<47||y>79||Math.abs(x-64)<2||Math.abs(y-63)<2)return mul([70,46,30],.9);return mul([255,188,84],.75+noise(x/9,y/9,27)*.4);}return c;});
const door=()=>draw(128,128,(x,y)=>{if(x<14||x>113||y<14)return stone().p[y*128+x];const plank=(x-14)/20|0,gap=(x-14)%20<2;let c=mul([122,82,48],gap?.35:.7+noise(x/2.5+plank*7,y/26,31)*.6);if((y>32&&y<41)||(y>98&&y<107))c=mul([70,70,78],.8+noise(x/3,y/3,33)*.6+((x%16<3&&y%66>34&&y%66<38)?.8:0));const d=Math.hypot(x-98,y-72);if(d<7&&d>4)c=[168,150,96];return c;});
const forest=()=>draw(128,128,(x,y)=>{let best=null;for(let i=0;i<9;i++){const cx=(i*29+11)%128,top=(hash(i,2,41)*50|0)+(i&1)*14,dx=Math.min(Math.abs(x-cx),128-Math.abs(x-cx)),wide=(y-top)*.26*(0.55+((y-top)%17)/17*.75);if(y>top&&dx<wide){const snowy=((y-top)%17)<3&&noise(x/3,y/3,43+i)>.35;best=snowy?[158,170,190]:mul([30,52,48],.6+(i&1)*.25+noise(x/3,y/3,i)*.6);}}
 if(y>112)return mul([150,160,180],.7+noise(x/8,y/5,44)*.4);return best||mul([20,30,42],.8+noise(x/10,y/10,45)*.5);});
/* the sky all around: 1280 wide is a whole turn; mountains, the ruin of the monastery on its hill, the moon */
const sky=()=>{const W=1280,H=160,ridge=(x,s,a,b)=>a+noise(x/80,0,s,16)*b+noise(x/20,0,s+1,64)*b*.4;
 return draw(W,H,(x,y)=>{const far=ridge(x,51,62,56),near=ridge(x,61,108,30),hill=128-Math.max(0,1-((x-960)/190)**2)*52,mx=x-960;
  if(y>=near){return mul([28,36,52],.85+noise(x/4,y/4,63)*.35);}
  const wall=(mx>-70&&mx<-18&&y>hill-30&&y<=hill+2&&!(noise(mx/6,y/5,71)>.72&&y<hill-18))||(mx>-14&&mx<18&&y>hill-62+Math.abs(mx>2?mx-2:0)*.6&&y<=hill+2)||(mx>18&&mx<72&&y>hill-24+((mx/9|0)&1)*6&&y<=hill+2);
  if(wall){const win=(mx>-4&&mx<8&&y>hill-48&&y<hill-36)||(mx%16===-8&&y>hill-18&&y<hill-9)||(mx>30&&mx<36&&y>hill-14&&y<hill-4);return win?[70,88,118]:mul([22,24,36],1+noise(x/3,y/3,72)*.4);}
  if(y>=hill)return mul([32,40,58],.9+noise(x/5,y/3,73)*.4);
  if(y>=far){const cap=y<far+10+noise(x/7,y/7,53)*14;return cap?mul([140,152,182],.75+noise(x/3,y/6,54)*.4):mul([52,62,90],.85+noise(x/6,y/4,55)*.3);}
  const d=Math.hypot(x-640,y-34);if(d<14)return mul([232,236,244],1-noise(x/5,y/5,56)*.18);
  const t=y/H,c=[26+70*t,32+78*t,62+92*t],cl=noise(x/64,y/14,57,20)*.65+noise(x/16,y/6,58,80)*.35,glow=d<70?(70-d)/70*.35:0;return c.map((v,i)=>Math.min(255,v*(1+glow*1.6)+(cl>.55?(cl-.55)*[90,96,110][i]:0)|0));});};
/* ---- figures drawn from shapes, twice as large and averaged */
function shapes(w,h,list){const N=3,p=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const s=[0,0,0];let n=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=x+(i+.5)/N,Y=y+(j+.5)/N;let c=null;for(const [kind,a,col,rough] of list){const hit=kind==='e'?((X-a[0])/a[2])**2+((Y-a[1])/a[3])**2<=1:inside(a,X,Y);if(hit){let l=1.18-((X/w-.3)*.7)-(Y/h)*.18;c=mul(col,l+(noise(X/3,Y/3,81)-.5)*(rough||.25));}}if(c){s[0]+=c[0];s[1]+=c[1];s[2]+=c[2];n++;}}p.push(n*2>=N*N?s.map(v=>v/n|0):null);}return {w,h,p};}
const tree=()=>{const b=[],limb=(x,y,a,len,wd,d)=>{const X=x+Math.sin(a)*len,Y=y-Math.cos(a)*len,n=[Math.cos(a)*wd,Math.sin(a)*wd];b.push(['p',[[x-n[0],y-n[1]],[x+n[0],y+n[1]],[X+n[0]*.6,Y+n[1]*.6],[X-n[0]*.6,Y-n[1]*.6]],[70,54,46],.7]);if(d){limb(X,Y,a-.55-hash(d,b.length,5)*.3,len*.74,wd*.6,d-1);limb(X,Y,a+.45+hash(d,b.length,6)*.35,len*.7,wd*.58,d-1);if(d>2)limb(X,Y,a+.05,len*.62,wd*.5,d-2);}};limb(64,128,0,40,7,5);return shapes(128,128,b);};
const well=()=>shapes(128,128,[['p',[[26,40],[34,40],[34,100],[26,100]],[92,64,42],.5],['p',[[94,40],[102,40],[102,100],[94,100]],[92,64,42],.5],['p',[[10,44],[64,8],[118,44]],[96,60,44],.6],['p',[[18,40],[64,8],[72,13],[26,42]],[214,222,236]],
 ['p',[[34,50],[94,50],[94,56],[34,56]],[104,74,48]],['p',[[62,56],[66,56],[66,80],[62,80]],[150,130,90]],['p',[[56,78],[72,78],[70,92],[58,92]],[100,70,44]],['p',[[18,90],[110,90],[104,126],[24,126]],[116,110,112],.8],['e',[64,90,46,9],[144,140,142]],['e',[64,90,35,5],[30,40,60]]]);
const brazier=()=>shapes(64,64,[['p',[[14,34],[50,34],[44,46],[20,46]],[78,74,80],.5],['p',[[28,46],[36,46],[40,62],[24,62]],[60,58,64]],['e',[32,26,13,16],[220,96,30],.5],['p',[[20,30],[24,8],[32,22],[38,2],[46,30]],[236,132,36],.4],['e',[32,30,8,10],[255,214,90],.2],['e',[32,33,4,6],[255,246,190],.1]]);

/* ---- the crypt: a painted saint, a niche of bones, the arch of the stair, a tomb, a torch left lying */
M.plaster=mat(['#150c0a','#2c1a14','#4a2c1c','#6c4428','#8e603a'],{tex:(x,y)=>(noise(x/7,y/7,101)-.5)*.5});
M.saint=mat(['#101428','#1c2444','#2c3a66','#42548a','#6478ac']);
const wall=(c,seed)=>{const s=blocks(128,128,32,20,[104,80,62],[44,32,28],seed);return {w:128,h:128,p:c.image(false).p.map((v,i)=>v||s.p[i])};};
const arch=(c,m,x0,x1,top,r)=>{for(let i=0;i<24;i++){const a=Math.PI+i*Math.PI/24,b=a+Math.PI/24,cx=(x0+x1)/2,rx=(x1-x0)/2;c.capsule([cx+Math.cos(a)*rx,top+rx+Math.sin(a)*rx,20],[cx+Math.cos(b)*rx,top+rx+Math.sin(b)*rx,20],r,r,m);}c.capsule([x0,top+(x1-x0)/2,20],[x0,124,20],r,r,m);c.capsule([x1,top+(x1-x0)/2,20],[x1,124,20],r,r,m);};
const apse=(c,x0,x1,top,m)=>{c.ball([(x0+x1)/2,top+(x1-x0)/2,-30],(x1-x0)/2,(x1-x0)/2,m);c.plate([[x0,top+(x1-x0)/2],[x1,top+(x1-x0)/2],[x1,124],[x0,124]],1,m,[0,0,1],0);};
function fresco(){const c=new Canvas(128,128);apse(c,20,108,8,M.saint);
 for(let i=0;i<22;i++){const a=i*.2856;c.capsule([64+Math.cos(a)*15,40+Math.sin(a)*15,2],[64+Math.cos(a+.2856)*15,40+Math.sin(a+.2856)*15,2],2,2,M.gold);}c.ball([64,40,2],14,14,M.gold);
 c.ball([64,42,8],9,11,M.skin||M.bone);for(const s of [-1,1]){c.ball([64+s*3.6,40,19],1.4,1,M.dark);c.capsule([64+s*11,40,6],[64+s*8,56,8],4,5,M.leather);}c.capsule([64,43,18],[64,48,18],1,1.4,M.leather);c.capsule([61,52,17],[67,52,17],1,1,M.red);
 c.plate([[44,58],[84,58],[94,120],[34,120]],6,M.red,[-.2,0,1],8);c.plate([[56,56],[72,56],[76,120],[52,120]],8,M.gold,[-.2,0,1],4);for(let y=66;y<118;y+=13){c.capsule([59,y,10],[69,y,10],1.4,1.4,M.red);c.capsule([64,y-4,10],[64,y+4,10],1.4,1.4,M.red);}
 c.capsule([48,66,10],[58,86,14],6,4,M.red);c.capsule([80,66,10],[70,86,14],6,4,M.red);c.ball([59,88,16],4,5,M.bone);c.ball([69,88,16],4,5,M.bone);c.capsule([92,30,12],[88,116,12],1.6,1.6,M.gold);c.capsule([86,40,12],[99,41,12],1.6,1.6,M.gold);
 arch(c,M.plaster,18,110,6,6);return wall(c,21);}
function niche(){const c=new Canvas(128,128);
 for(const [y0,h] of [[10,48],[68,48]]){for(const [x0,x1] of [[8,60],[68,120]]){c.plate([[x0,y0+18],[x0+8,y0+4],[(x0+x1)/2,y0],[x1-8,y0+4],[x1,y0+18],[x1,y0+h],[x0,y0+h]],1,M.dark,[0,0,1],0);
   for(let k=0;k<3;k++){const x=x0+12+k*13+hash(k,x0,y0)*4,y=y0+h-11-(k===1?9:0);c.ball([x,y,8+k],7.5,7,M.bone);c.ball([x,y+5,10+k],4.4,3.6,M.bone);for(const s of [-1,1])c.ball([x+s*2.8,y,17+k],2,1.8,M.dark);}
   for(let k=0;k<5;k++){const x=x0+6+hash(k,y0,x0)*(x1-x0-20);c.capsule([x,y0+h-4+hash(k,1,x0)*3,4],[x+15,y0+h-5,5],2.2,2.2,M.bone);}
   c.capsule([x0-2,y0+h+2,14],[x1+2,y0+h+2,14],4,4,M.plaster);}}
 return wall(c,23);}
function archway(){const c=new Canvas(128,128);c.plate([[20,60],[30,30],[64,14],[98,30],[108,60],[108,127],[20,127]],1,M.dark,[0,0,1],0);
 for(let i=0;i<7;i++){const y=122-i*9,w=42-i*4;c.plate([[64-w,y],[64+w,y],[64+w,y+5],[64-w,y+5]],3,M.plaster,[0,-.8,.6+i*.05],1);}
 arch(c,M.bone,20,108,12,7);for(let i=0;i<9;i++){const a=Math.PI+i*Math.PI/8;c.capsule([64+Math.cos(a)*40,56+Math.sin(a)*40,28],[64+Math.cos(a)*50,56+Math.sin(a)*50,28],1,1,M.dark);}
 c.capsule([64,16,30],[64,34,30],2.4,2.4,M.gold);c.capsule([57,23,30],[71,23,30],2.4,2.4,M.gold);return wall(c,25);}
function tomb(){const c=new Canvas(128,128);c.plate([[10,74],[118,74],[118,124],[10,124]],4,M.steel,[-.3,0,.9],5);c.plate([[4,56],[116,50],[126,74],[12,80]],8,M.steel,[-.2,-.8,.5],4);
 c.capsule([28,62,16],[96,58,16],9,7,M.mail);c.ball([24,60,20],9,8,M.steel);c.capsule([52,60,26],[84,58,26],2,2,M.gold);c.capsule([62,52,26],[63,68,26],2,2,M.gold);
 for(let x=20;x<112;x+=23){c.capsule([x,88,8],[x,114,8],1.8,1.8,M.dark);c.capsule([x-6,96,8],[x+6,96,8],1.8,1.8,M.dark);}return c.image();}
function lying(){const c=new Canvas(64,64);c.capsule([8,54,6],[46,46,6],3.4,4,M.wood);for(let i=0;i<14;i++){const t=hash(i,1,103);c.ball([46+(hash(i,2,103)-.5)*14*(1-t),44-t*26,10+t],(1-t)*5+1.6,(1-t)*6+2,M.flame);}return c.image();}
module.exports=()=>({'tex-stone':stone(),'tex-flag':flag(),'tex-vault':vault(),'tex-snow':snow(),'tex-timber':timber(false),'tex-window':timber(true),'tex-door':door(),'tex-forest':forest(),
 'tex-fresco':fresco(),'tex-niche':niche(),'tex-arch':archway(),sky:sky(),'prop-tree':tree(),'prop-well':well(),'prop-brazier':brazier(),'prop-tomb':tomb(),'prop-torch':lying()});
