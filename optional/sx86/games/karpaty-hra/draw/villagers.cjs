'use strict';
/* The people of the valley, and the caravan's cart, standing in the village: 160 x 200 units, 128 x 160 pixels, as every figure of the game. Colours and signs as on their portraits. GPL-3.0-only. */
const {Canvas,M,mat,hash}=require('./paint.cjs');
require('./portraits.cjs');require('./creatures.cjs');require('./bestiary2.cjs');   /* their cloth, hair and skins */
const limb=(c,a,b,r,s,m)=>{c.capsule(a,b,r,s,m);c.ball(b,s*1.05,s*1.05,m);};
const FOLK={
 knez:{skin:M.sallow,top:M.cassock,legs:M.cassock,hair:M.greyh,beard:2,long:1,robe:1},
 kovar:{skin:M.ruddy,top:M.shirt,legs:M.brownw,hair:M.brownh,beard:1,wide:1.25},
 hostinsky:{skin:M.ruddy,top:M.shirt,legs:M.vest,hair:M.whiteh,beard:1,wide:1.35,bald:1,short:8},
 mlynar:{skin:M.flesh,top:M.shirt,legs:M.brownw,hair:M.blond},
 bylinkarka:{skin:M.flesh,top:M.olive,legs:M.wine,hair:M.whiteh,robe:1,short:22},
 lovec:{skin:M.sallow,top:M.brownw,legs:M.olive,hair:M.brownh,beard:1},
 obchodnik:{skin:M.flesh,top:M.wine,legs:M.black2,hair:M.black2,beard:1,robe:.6},
 syn:{skin:M.flesh,top:M.brownw,legs:M.olive,hair:M.brownh,wide:.85,short:34},
 kupec:{skin:M.ruddy,top:M.olive,legs:M.brownw,hair:M.greyh,beard:2,robe:1,wide:1.2},
 marusa:{skin:M.flesh,top:M.shirt,legs:M.wine,hair:M.brownh,robe:1,short:24,wide:.85},
 ondrej:{skin:M.flesh,top:M.wine,legs:M.brownw,hair:M.fur2,short:6},
 dorota:{skin:M.sallow,top:M.brownw,legs:M.fur2,hair:M.greyh,robe:1,short:30},
};
function folk(who,o){
 const c=new Canvas(160,200,.8),w=o.wide||1,d=o.short||0,G=192,hy=34+d,sy=62+d,hip=116+d*.6,X=80;
 const sh=s=>[X+s*22*w,sy,6];
 if(who==='lovec'){for(let i=0;i<4;i++)c.capsule([X-22+i*3,sy+4,-14],[X-36+i*5,sy-28,-14],1.6,1.6,M.wood);c.capsule([X-24,sy-2,-10],[X-12,sy+30,-10],7,7,M.leather);}
 for(const s of [-1,1]){limb(c,[X+s*10*w,hip,0],[X+s*13,(hip+G)/2,4],9*w,7,o.legs);limb(c,[X+s*13,(hip+G)/2,4],[X+s*15,G-6,4],7,5.4,o.legs);c.capsule([X+s*15,G-5,6],[X+s*21,G,16],6.4,5,M.leather);}
 if(o.robe){const b=o.robe<1?G-34:G-8,pts=[[X-20*w,hip-20],[X+20*w,hip-20],[X+30*w,b]];for(let i=6;i>=0;i--){const x=X-30*w+i*10*w;pts.push([x+4,b+hash(i,1,300)*4],[x,b-2]);}c.plate(pts,14,o.robe<1?o.top:o.legs,[-.15,0,1],9);}
 c.capsule([X,sy+4,4],[X,hip,2],21*w,18*w,o.top);c.capsule(sh(-1),sh(1),11,11,o.top);
 c.capsule([X-18*w,hip-6,24],[X+18*w,hip-6,24],3,3,M.leather);c.ball([X,hip-6,28],3.6,3.6,M.gold);
 /* head */
 c.capsule([X,sy-6,8],[X,hy+8,12],7,7,o.skin);c.ball([X,hy,16],14*Math.min(1.1,w),17,o.skin);
 for(const s of [-1,1]){c.ball([X+s*5.4,hy-2,32],2.6,2,M.dark);c.capsule([X+s*2,hy-6,33],[X+s*10,hy-7,31],1.6,1,o.hair);}
 c.capsule([X,hy-2,32],[X,hy+6,35],1.6,3,o.skin);c.capsule([X-5,hy+11,31],[X+5,hy+11,31],1.2,1.2,M.lip);
 if(o.beard){for(const s of [-1,1])c.capsule([X,hy+8,34],[X+s*(who==='kovar'||who==='hostinsky'?13:9),hy+12,29],3,1,o.hair);
  if(who!=='kovar'&&who!=='hostinsky')for(let i=0;i<(o.beard>1?44:18);i++){const a=hash(i,1,301)-.5,x=X+a*20;c.capsule([x,hy+12,30],[x+a*3,hy+16+hash(i,2,301)*(o.beard>1?24:6)-Math.abs(a)*8,32],2.6,.8,o.hair);}}
 for(let i=0;i<(o.bald?30:70);i++){const a=o.bald?(i&1?1:-1)*(1.1+hash(i,3,302)*.9):hash(i,3,302)*3.6-1.8,x=X+Math.sin(a)*15*Math.min(1.1,w),y=hy-2-Math.cos(a)*(16+hash(i,4,302)*3);c.ball([x,y,o.bald?20:24+hash(i,5,302)*5],3.4,3.4,o.hair);if(o.long)c.capsule([x,y,8],[x+Math.sin(a)*5,y+30,8],3,1,o.hair);}
 /* arms: where the hands are depends on what they hold */
 const hands={knez:[[74,104],[92,108]],kovar:[[44,122],[112,100]],hostinsky:[[54,116],[104,108]],mlynar:[[60,114],[136,88]],bylinkarka:[[64,122],[94,116]],lovec:[[46,118],[120,100]],obchodnik:[[60,96],[104,112]],syn:[[44,118],[106,136]],kupec:[[56,116],[112,120]],marusa:[[60,108],[110,134]],ondrej:[[58,110],[102,108]],dorota:[[62,118],[98,118]]}[who];
 [-1,1].forEach((s,i)=>{const a=sh(s),h=[hands[i][0],hands[i][1]+(who==='syn'?6:0),36],e=[(a[0]+h[0])/2+s*12,(a[1]+h[1])/2+8,20];c.capsule(a,e,9*w,7,o.top);c.ball(e,7,7,o.top);c.capsule(e,h,6.5,4.6,who==='kovar'||who==='mlynar'?o.skin:o.top);c.ball(h,6,6,o.skin);for(let k=0;k<3;k++)c.capsule([h[0]-4,h[1]-3+k*3.4,42],[h[0]+4,h[1]-2+k*3.4,42],1.8,1.6,o.skin);});
 const [L,R]=hands;
 if(who==='knez'){c.plate([[70,88],[94,90],[92,118],[68,116]],34,M.leather,[-.2,-.2,1],3);c.capsule([81,96,38],[81,110,38],1.6,1.6,M.red);c.capsule([75,101,38],[87,101,38],1.6,1.6,M.red);c.capsule([X,sy+2,34],[X,sy+22,34],2.4,2.4,M.gold);c.capsule([X-7,sy+9,34],[X+7,sy+9,34],2.4,2.4,M.gold);c.plate([[66,hy-12],[67,hy-30],[93,hy-30],[94,hy-12]],40,M.cassock,[-.2,-.2,1],6);for(const s of [-1,1])c.capsule([X+s*12,sy,30],[X+s*13,G-14,30],3,3,M.stole);}
 if(who==='kovar'){c.plate([[64,sy+16],[96,sy+16],[102,G-40],[58,G-40]],30,M.apron,[-.1,0,1],5);c.capsule([R[0],R[1]+26,46],[R[0]+10,R[1]-34,46],3,3,M.wood);c.plate([[R[0]-2,R[1]-46],[R[0]+28,R[1]-40],[R[0]+24,R[1]-24],[R[0]-6,R[1]-30]],48,M.iron,[-.3,-.4,.85],4);}
 if(who==='hostinsky'){for(const s of [-1,1])c.plate([[X+s*8,sy+4],[X+s*28,sy+6],[X+s*26,hip-8],[X+s*10,hip-8]],30,M.vest,[s*.2,0,1],5);c.plate([[60,hip-4],[100,hip-4],[104,G-34],[56,G-34]],32,M.linen2||M.shirt,[-.1,0,1],4);c.ball([L[0]+4,L[1]-6,46],11,13,M.jug);c.capsule([L[0]+8,L[1]-16,46],[L[0]+18,L[1]-22,46],4,3,M.jug);c.capsule([R[0],R[1]-10,46],[R[0],R[1]+2,46],7,6,M.jug);}
 if(who==='mlynar'){for(const k of [-1,1])c.plate([[X+k*6,sy+2],[X+k*22,sy+4],[X+k*20,hip-4],[X+k*8,hip-4]],30,M.vest,[k*.2,0,1],4);
  /* the sheaf in the crook of his arm, the other hand points to the door */
  for(let i=0;i<46;i++){const a=hash(i,1,303),x=62+a*16,tx=16+a*62,ty=52+hash(i,2,303)*30;c.capsule([x,128,44+a*5],[tx,ty,46],1.2,.9,M.wheat);c.ball([tx,ty,48],2.6,4.6,M.wheat);}
  c.capsule([54,112,52],[80,108,52],2.6,2.6,M.leather);c.ball([L[0]+8,L[1]-2,56],6.4,6,o.skin);c.capsule([R[0]+3,R[1],46],[R[0]+15,R[1]-2,46],2,1.6,o.skin);
  for(let i=0;i<30;i++)c.ball([58+hash(i,3,303)*44,sy+hash(i,4,303)*90,30],1,1,M.white);}
 if(who==='bylinkarka'){c.ball([X,hy-8,22],18,14,M.red);c.plate([[62,hy+2],[66,hy-16],[80,hy-22],[94,hy-16],[98,hy+2],[92,hy-10],[80,hy-13],[68,hy-10]],42,M.red,[0,-.3,1],4);for(const s of [-1,1])for(let i=0;i<9;i++)c.ball([X+s*(15+Math.sin(i/3)*2),hy+10+i*6,34+i],4.4-i*.2,4.6-i*.2,M.whiteh);for(let i=0;i<26;i++){const x=R[0]+hash(i,1,304)*18-6,y=R[1]-6-hash(i,2,304)*30;c.capsule([R[0],R[1]+4,44],[x,y,46],.8,.6,M.leaf);c.ball([x,y,48],2.4,3,i%3?M.lav:M.leaf);}for(let i=0;i<20;i++)c.capsule([52+i*3,sy+10,30],[52+i*3,sy+26+Math.sin(i)*4,31],1.4,.4,M.leaf);c.capsule([L[0]-2,L[1]-8,46],[L[0]-2,L[1]+4,46],8,6,M.jug);}
 if(who==='lovec'){c.ball([X,hy-6,6],20,22,M.olive);c.plate([[62,hy+14],[63,hy-16],[80,hy-26],[97,hy-16],[98,hy+14],[92,hy-6],[80,hy-14],[68,hy-6]],42,M.olive,[0,-.3,1],5);for(let i=0;i<60;i++)c.ball([50+hash(i,1,305)*56,sy-4+hash(i,2,305)*20,22+hash(i,3,305)*10],4,3.6,M.fleece);let q=[122,40];for(let i=1;i<=12;i++){const t=i/12,n=[122+Math.sin(t*3.14)*13,40+t*150];c.capsule([...q,46],[...n,46],1.6+Math.sin(t*3.14)*2.4,1.6+Math.sin(t*3.14)*2.4,M.wood);q=n;}c.capsule([122,42,45],[122,188,45],.7,.7,M.shirt);c.ball([R[0],R[1],52],5.6,6,o.skin);}
 if(who==='obchodnik'){c.ball([X-2,hy-16,26],21,11,M.wine);c.capsule([X-16,hy-11,32],[X+16,hy-12,32],3.6,3.6,M.wine);c.ball([X+14,hy-14,38],3,3,M.gold);for(let i=0;i<10;i++)c.capsule([X+14+i*2,hy-16-Math.sin(i/9*2.6)*12,36],[X+18+i*3,hy-14-Math.sin(i/9*2.6)*9,36],2,.4,M.shirt);for(const s of [-1,1])c.capsule([X+s*11,sy,30],[X+s*17,hip+24,30],5,4,M.fur2);c.ball([L[0],L[1]-8,48],4,4,M.gold);c.ball([R[0]+4,R[1]+6,44],10,11,M.leather);c.ball([R[0]+4,R[1]-4,48],3,3,M.gold);}
 if(who==='syn'){const x=L[0]-2,y=L[1]+24;c.capsule([L[0],L[1]+4,46],[x,y-10,46],1,1,M.iron);c.plate([[x-11,y-6],[x,y-16],[x+11,y-6]],48,M.iron,[0,-.4,1],2);c.plate([[x-8,y-6],[x+8,y-6],[x+8,y+18],[x-8,y+18]],46,M.gold,[0,0,1],1);c.ball([x,y+7,54],3.4,7,M.fireg);for(const k of [-8,8])c.capsule([x+k,y-6,56],[x+k,y+18,56],1.4,1.4,M.iron);c.capsule([x-11,y+19,56],[x+11,y+19,56],2.4,2.4,M.iron);c.capsule([X-8,sy,30],[X,sy+20,32],.7,.7,M.gold);c.capsule([X+8,sy,30],[X,sy+20,32],.7,.7,M.gold);c.ball([X,sy+23,34],3,3,M.gold);}
 if(who==='kupec'){c.ball([X,hy-17,28],19,13,M.fur2);c.capsule([X-14,hy-11,34],[X+14,hy-11,34],5,5,M.fur2);c.ball([X-6,hy-15,46],3,3,M.gold);c.capsule([X-7,hy-18,44],[X-18,hy-34,40],2.6,.8,M.shirt);for(const s of [-1,1])c.capsule([X+s*12,sy,30],[X+s*15,G-16,30],3,3,M.gold);c.capsule([104,94,40],[124,170,40],13,13,M.wine);for(let i=0;i<5;i++)c.capsule([99+i*4,106+i*13,54],[123+i*4,102+i*13,54],2,2,i&1?M.gold:M.shirt);c.ball([R[0],R[1],58],6,6,o.skin);}
 if(who==='marusa'){c.plate([[63,hy+4],[64,hy-14],[80,hy-22],[96,hy-14],[97,hy+4],[90,hy-9],[80,hy-12],[70,hy-9]],42,M.iris,[0,-.3,1],4);for(let i=0;i<9;i++)c.ball([X-16-Math.sin(i/3)*2,hy+10+i*7,36+i],5-i*.25,5-i*.2,M.brownh);c.ball([X-17,hy+74,46],3,3,M.red);for(const s of [-1,1])for(let i=0;i<5;i++)c.ball([X+s*22,sy+6+i*6,30],2,2,M.red);c.plate([[66,hip-4],[94,hip-4],[98,G-40],[62,G-40]],30,M.shirt,[-.1,0,1],4);const x=R[0],y=R[1];c.capsule([x-13,y+12,50],[x,y,50],1.2,1.2,M.iron);c.capsule([x+13,y+12,50],[x,y,50],1.2,1.2,M.iron);c.plate([[x-15,y+12],[x+15,y+12],[x+12,y+36],[x-12,y+36]],48,M.wood,[-.2,0,1],5);for(const k of [16,30])c.capsule([x-14,y+k,58],[x+14,y+k,58],1.6,1.6,M.iron);c.capsule([x-13,y+12,56],[x+13,y+12,56],2,2,M.foam);}
 if(who==='ondrej'){for(let i=0;i<40;i++)c.ball([X-16+hash(i,1,310)*32,hy-22+hash(i,2,310)*14,30],3,3,M.fur2);[[60,120],[74,122],[90,118],[64,108],[80,106],[94,104],[72,94],[88,92]].forEach(([x,y],i)=>{c.capsule([x-14,y+(i%3)*3,46+i*.4],[x+12,y-4,46+i*.4],5.6,5.6,M.wood);c.ball([x+13,y-4,52],5,5,M.shirt);});for(const h of [L,R])c.ball([h[0],h[1]+4,62],6,6,o.skin);c.capsule([108,176,30],[124,184,30],5,5,M.wood);}
 if(who==='dorota'){c.ball([X,hy-10,24],17,13,M.linen2||M.shirt);c.plate([[63,hy+10],[65,hy-14],[80,hy-22],[95,hy-14],[97,hy+10],[91,hy-8],[80,hy-11],[69,hy-8]],42,M.shirt,[0,-.3,1],4);for(let i=0;i<7;i++)c.ball([67+i*4.6,112-(i&1)*4,50],3.6,4.6,M.white);c.plate([[60,114],[100,114],[95,136],[65,136]],52,M.wheat,[-.2,0,1],4);for(let i=0;i<4;i++)c.capsule([62,119+i*5,56],[98,119+i*5,56],.8,.8,M.brownw);let q=[60,114];for(let i=1;i<=8;i++){const a=i/8*3.14,n=[80-Math.cos(a)*20,114-Math.sin(a)*22];c.capsule([...q,54],[...n,54],2,2,M.brownw);q=n;}}
 return c.image();
}
/* the caravan's covered cart with its load */
function wagon(){
 const c=new Canvas(160,200,.8);
 c.plate([[14,132],[16,84],[34,62],[80,54],[126,62],[144,84],[146,132]],0,M.shirt,[-.15,-.3,1],16);for(const x of [34,62,98,126])c.capsule([x,62,20],[x,132,20],1.6,1.6,M.brownw);
 c.plate([[6,128],[154,128],[148,160],[12,160]],24,M.wood,[-.1,0,1],5);for(const y of [136,150])c.capsule([10,y,32],[150,y,32],1.4,1.4,M.brownw);
 for(const [x,m] of [[40,M.wine],[66,M.olive],[96,M.leather],[118,M.wine]]){c.capsule([x,114,30],[x+14,112,30],10,10,m);c.capsule([x+2,104,42],[x+2,124,42],1.4,1.4,M.gold);}
 for(const x of [38,122]){let q=[x,140];for(let i=0;i<=16;i++){const a=i/16*6.283,n=[x+Math.sin(a)*27,165+Math.cos(a)*27];if(i)c.capsule([...q,44],[...n,44],4,4,M.brownw);q=n;if(i%2===0)c.capsule([x,165,42],[...n,42],2,2,M.wood);}c.ball([x,165,50],6,6,M.iron);}
 c.capsule([148,150,20],[153,182,20],3,3,M.wood);
 return c.image();
}
module.exports=()=>Object.assign(Object.fromEntries(Object.entries(FOLK).map(([n,o])=>[`folk-${n}`,folk(n,o)])),{'folk-wagon':wagon()});
