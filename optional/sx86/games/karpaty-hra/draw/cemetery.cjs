'use strict';
/* The cemetery above the village, after assets/mock-cemetery-*.png: the mossy wall, the wooden church, the gate pillar with its lantern,
 * crosses, carved stones, the stone with the star, the old lime, the raven with the key, the opened grave, sunset and moon. GPL-3.0-only. */
const {Canvas,M,mat,hash}=require('./paint.cjs');
require('./mill.cjs');
const noise=(x,y,s,wx=1e9)=>{const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,h=(i,j)=>hash(((X+i)%wx+wx)%wx,Y+j,s),a=h(0,0)+(h(1,0)-h(0,0))*fx,b=h(0,1)+(h(1,1)-h(0,1))*fx;return a+(b-a)*fy;};
const mul=(c,k)=>c.map(v=>Math.max(0,Math.min(255,v*k|0)));
const draw=(w,h,f)=>({w,h,p:Array.from({length:w*h},(_,i)=>f(i%w,i/w|0))});
const LEAF=[[196,88,30],[214,150,36],[156,44,28]];
M.gstone=mat(['#1e1c22','#38363e','#58565c','#7c7876','#a29c92','#cac2b0'],{tex:(x,y)=>noise(x/3,y/3,501)*.34-.17});
M.oldwood=mat(['#120a06','#261812','#402a1c','#5e4028','#86603c','#ac845a'],{tex:(x,y)=>noise(x/1.5,y/9,502)*.5-.25});
M.raven=mat(['#020206','#08080f','#0f1020','#1a1c34','#2e3260','#5a66a0'],{shine:.5,tex:(x,y)=>noise(x/2,y/5,503)*.24-.12});
M.gold2=mat(['#503408','#8c6010','#d09c20','#f8d050','#fff4a8'],{shine:.7});
M.flame=mat(['#a04000','#e07c00','#ffb428','#ffe060','#fff8c8'],{shine:.5});
M.heather=mat(['#280c34','#481860','#70309c','#a058c4','#d090e8']);
/* rough blocks of stone, moss on their tops */
const wall=()=>draw(128,128,(x,y)=>{const r=y/21.34|0,X=(x+hash(r,1,510)*40)%128,i=X/32|0,jx=X%32,jy=y%21.34,edge=jx<2||jy<2||(jx<4&&jy<4);
 if(jy<7+noise(x/5,r,511,26)*6&&noise(x/16,y/16,512,8)>.45)return mul([92,112,40],.6+noise(x/2,y/2,513,64)*.8);
 return mul([112,108,104],edge?.35:.65+hash(i,r,514)*.4+noise(x/4,y/4,515,32)*.3-jy*.008);});
/* the dark boards of the church and its lit window with a cross of lead */
const boards=()=>draw(128,128,(x,y)=>{const i=x/16|0,jx=x%16;return mul([78,56,48],(jx<2?.4:.72+hash(i,1,520)*.35)+noise(x/2,y/14,521,64)*.34-((y%64)<3?.3:0));});
const window_=()=>draw(128,128,(x,y)=>{const inx=x>40&&x<88,iny=y>30&&y<96,arch=Math.hypot(x-64,y-48)<24||y>=48;
 if(inx&&iny&&arch){if(Math.abs(x-64)<3||Math.abs(y-60)<3)return [52,32,20];const d=Math.hypot(x-64,y-64)/40;return [255,214-d*80|0,110-d*70|0];}
 if(x>34&&x<94&&y>22&&y<104&&(Math.hypot(x-64,y-48)<31||y>=48))return [60,40,26];const i=x/16|0;return mul([78,56,48],(x%16<2?.4:.72+hash(i,1,520)*.35)+noise(x/2,y/14,521,64)*.34);});
const cv=()=>new Canvas(128,128);
function grass(c,seed,n=26){for(let i=0;i<n;i++){const x=10+hash(i,1,seed)*108,h=8+hash(i,2,seed)*16;c.capsule([x,128,40],[x+(hash(i,3,seed)-.5)*12,128-h,40],1.6,.4,i%5?M.reed:M.moss);if(i%4===0)c.ball([x+(hash(i,3,seed)-.5)*12,128-h,42],2.4,3.2,M.heather);}}
function leaves(c,y,n,seed){for(let i=0;i<n;i++){const x=16+hash(i,1,seed)*96,Y=y+hash(i,2,seed)*8;c.capsule([x,Y,44],[x+5,Y+2,44],2.6,.6,M.autumn);}}
const cross=()=>{const c=cv();c.capsule([64,126,0],[60,18,0],8,7,M.oldwood);c.capsule([30,50,8],[96,44,8],6.5,6.5,M.oldwood);c.plate([[44,22],[62,6],[80,20],[76,25],[62,15],[48,28]],10,M.oldwood,[0,-.3,1],3);
 for(let i=0;i<4;i++)c.capsule([52,40+i*4,16],[74,50+i*3,16],1.6,1.6,M.reed);grass(c,530);leaves(c,116,12,531);return c.image();};
const carved=()=>{const c=cv();c.plate([[36,126],[34,46],[42,30],[54,20],[64,17],[74,20],[86,30],[94,46],[92,126]],0,M.gstone,[-.15,-.1,1],8);
 c.capsule([64,38,12],[64,86,12],4,4,M.dark);c.capsule([50,52,12],[78,52,12],4,4,M.dark);for(const s of [-1,1]){c.capsule([64,94,12],[64+s*18,80,12],2,1,M.dark);c.capsule([64,106,12],[64+s*20,96,12],2,1,M.dark);}
 for(let i=0;i<14;i++)c.ball([38+hash(i,1,540)*52,28+hash(i,2,540)*14,12],5,3,M.moss);grass(c,541);leaves(c,116,10,542);return c.image();};
const star=()=>{const c=cv();c.plate([[22,126],[20,40],[28,20],[46,12],[82,12],[100,20],[108,40],[106,126]],0,M.gstone,[-.15,-.1,1],9);
 for(let a=0;a<32;a++){const A=a*Math.PI/16,B=A+Math.PI/16;c.capsule([64+Math.cos(A)*30,58+Math.sin(A)*30,12],[64+Math.cos(B)*30,58+Math.sin(B)*30,12],2.4,2.4,M.dark);}
 for(let i=0;i<8;i++){const a=i*Math.PI/4,l=i&1?19:29;c.plate([[64+Math.cos(a)*l,58+Math.sin(a)*l],[64+Math.cos(a+1.2)*7,58+Math.sin(a+1.2)*7],[64,58],[64+Math.cos(a-1.2)*7,58+Math.sin(a-1.2)*7]],16,M.bone,[Math.cos(a)*.5,Math.sin(a)*.5,1],3);}
 for(const s of [-1,1]){c.capsule([64,108,12],[64+s*24,96,12],2.4,1,M.dark);c.capsule([64+s*24,96,12],[64+s*30,106,12],1.6,.6,M.dark);}
 for(let i=0;i<10;i++)c.ball([28+hash(i,1,550)*72,16+hash(i,2,550)*10,12],5,3,M.moss);grass(c,551,20);leaves(c,116,10,552);return c.image();};
const pillar=()=>{const c=cv();c.plate([[38,128],[40,40],[88,40],[90,128]],0,M.gstone,[-.2,0,1],5);for(let y=58;y<128;y+=20){c.capsule([40,y,8],[88,y+1,8],1.4,1.4,M.dark);c.capsule([52+(y%40),y,8],[52+(y%40),y+20,8],1.2,1.2,M.dark);}
 c.plate([[28,42],[50,18],[64,10],[78,18],[100,42]],6,M.oldwood,[0,-.5,1],5);c.ball([64,9,8],5,5,M.gstone);
 c.capsule([40,56,16],[20,56,16],2,2,M.dark);c.capsule([22,56,16],[22,64,16],1.4,1.4,M.dark);c.plate([[14,66],[30,66],[28,88],[16,88]],20,M.flame,[0,0,1],3);c.plate([[11,66],[22,58],[33,66]],24,M.dark,[0,-.4,1],2);c.capsule([22,66,26],[22,88,26],1,1,M.dark);c.capsule([15,88,24],[29,88,24],2.4,2.4,M.dark);
 for(let i=0;i<12;i++){const y=70+i*4.4,x=46+Math.sin(i)*6;c.capsule([x,y,16],[x+7,y-3,16],3.4,.6,M.autumn);}grass(c,560);return c.image();};
const lime=()=>{const c=cv();c.capsule([70,128,0],[74,62,0],22,14,M.oldwood);for(const s of [-1,1])c.capsule([70,104,4],[70+s*44,128,8],10,3,M.oldwood);
 for(const [a,b,r] of [[[72,70],[26,36],9],[[76,66],[60,10],8],[[78,64],[110,28],9],[[50,50],[10,50],5],[[60,40],[34,8],5],[[96,42],[124,8],5],[[40,44],[20,16],4],[[100,36],[126,52],4]])c.capsule([...a,2],[...b,2],r,r*.3,M.oldwood);
 for(let i=0;i<150;i++){const x=4+hash(i,1,570)*120,y=2+hash(i,2,570)*56;c.capsule([x,y,8+hash(i,3,570)*8],[x+3,y+5,10],3,.6,i%3?M.reed:M.autumn);}
 c.ball([92,84,20],8,3,M.bone);c.ball([90,92,22],6,2.4,M.bone);grass(c,571,18);return c.image();};
/* the raven looks straight at the hero, a key on a ring in his bill */
const raven=()=>{const c=cv();c.capsule([76,66,0],[120,104,0],14,3,M.raven);c.ball([66,68,10],28,30,M.raven);
 for(let i=0;i<9;i++)c.capsule([70+i*3,52+i*2,26],[104+i*2,84+i*3,20],5,1,M.raven);
 for(const s of [-1,1]){const x=58+s*13;c.capsule([x,92,14],[x,110,20],3,2.4,M.dark);for(const d of [-1,0,1])c.capsule([x,110,22],[x+d*10,118,28],2.4,.6,M.dark);}
 c.ball([52,36,24],19,18,M.raven);for(const s of [-1,1]){c.ball([52+s*8,32,42],3.6,3.4,M.steel);c.ball([52+s*8,32,45],1.6,1.6,M.dark);}
 for(const s of [-1,1])c.capsule([52+s*15,24,46],[52+s*3,31,48],2.6,1.6,M.raven);
 c.plate([[45,37],[59,37],[52,62]],48,M.dark,[-.3,-.2,1],4);c.capsule([52,39,52],[52,58,52],1,1,M.steel);
 for(let a=0;a<16;a++){const A=a*Math.PI/8,B=A+Math.PI/8;c.capsule([52+Math.cos(A)*6,66+Math.sin(A)*6,56],[52+Math.cos(B)*6,66+Math.sin(B)*6,56],1.8,1.8,M.gold2);}
 c.capsule([52,72,56],[52,96,56],2.4,2.4,M.gold2);c.capsule([52,90,56],[60,90,56],2,2,M.gold2);c.capsule([52,96,56],[59,96,56],2,2,M.gold2);return c.image();};
/* seen from above: the dug earth, the broken slab and the stairs going down into the blue dark */
const pit=()=>draw(128,128,(x,y)=>{const e=noise(x/4,y/4,580,32)*8;if(x<10+e||x>118-e||y<8+e||y>120-e)return x<3+e/2||x>125-e/2||y<2+e/2||y>126-e/2?null:mul([96,58,32],.6+noise(x/3,y/3,581,43)*.8);
 if(x>42&&x<90){const step=(y/14|0),k=Math.max(.12,(step+1)/9);return mul(y%14<3?[150,180,200]:[70,110,140],k);}
 const slab=x<42&&y>30&&y<110&&x+y*.3>30;if(slab){const s=Math.hypot(x-27,y-66);return mul([140,134,122],(Math.abs(s-9)<1.6||Math.abs(s-16)<1.2||Math.abs(x-27-(y-66)*.4)<1)?.5:.8+noise(x/3,y/3,582,43)*.35);}
 return mul([60,34,22],.5+noise(x/5,y/5,583,26)*.9);});
const sky=night=>{const W=1280,H=160,ridge=(x,s,a,b)=>a+noise(x/80,0,s,16)*b+noise(x/20,0,s+1,64)*b*.4;
 return draw(W,H,(x,y)=>{const far=ridge(x,601,64,46),mid=ridge(x,611,100,28),near=ridge(x,621,126,18),tree=near-((x*7)%23<12?((x*7)%23<6?(x*7)%23:12-(x*7)%23)*2.4:0)*hash(x*7/23|0,1,622);
  const dim=c=>night?[c[0]*.28|0,c[1]*.34+6|0,c[2]*.55+22|0]:c;
  if(y>=tree)return dim([26,30,40]);
  if(y>=mid){if(Math.abs(x-700)<60&&y>mid+8&&y<mid+14&&hash(x/3|0,y/3|0,623)>.8)return [255,196,96];return dim(mul([74,84,132],.9+noise(x/6,y/3,624)*.25));}
  if(y>=far)return dim(y<far+7+noise(x/5,0,625)*8&&far<86?[240,196,196]:mul([112,94,150],.9+noise(x/6,y/4,626)*.25));
  if(night){const d=Math.hypot(x-600,y-30);if(d<17)return mul([236,240,250],noise(x/5,y/5,627)>.6?.82:1);if(hash(x,y,628)>.996)return [220,226,240];const cl=noise(x/50,y/10,629,26);const g=d<80?(80-d)/80:0;return [16+g*60+(cl>.6?30:0),22+g*66+(cl>.6?34:0),52+g*90+(cl>.6?46:0)].map(v=>Math.min(255,v|0));}
  const d=Math.hypot(x-660,y-62);if(d<11)return [255,240,180];const t=y/H,cl=noise(x/48,y/9,630,27)*.65+noise(x/12,y/5,631,107)*.35,glow=d<170?(170-d)/170:0;
  return [70+230*t+glow*60,60+130*t+glow*30,140+30*t-glow*40].map((v,i)=>Math.max(0,Math.min(255,v+(cl>.55?(cl-.55)*[300,130,90][i]:0)|0)));});};
module.exports=()=>({'tex-cem-wall':wall(),'tex-cem-boards':boards(),'tex-cem-window':window_(),'tex-cem-pit':pit(),'prop-cross':cross(),'prop-carved':carved(),'prop-star':star(),'prop-gatepillar':pillar(),'prop-lime':lime(),'prop-raven':raven(),'sky-cem':sky(false),'sky-moon':sky(true)});
