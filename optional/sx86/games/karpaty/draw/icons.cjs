'use strict';
/* Things in the slots: drawn in 64 x 80 units. quick-* the eight of the bar (34 x 44), item-* the backpack (26 x 34), wear-* the equipment,
 * button-* the four by the bar, big-ring the parchment. GPL-3.0-only. */
const {Canvas,M,mat,hash}=require('./paint.cjs');
require('./weapons.cjs');   /* the flame and the cloth */
M.blue=mat(['#08143c','#10307c','#1c58c0','#3c90e8','#9cd0ff','#ffffff'],{shine:.9});
M.green2=mat(['#16260a','#304c14','#527a22','#7ea83a','#aed464'],{shine:.4});
M.clay=mat(['#24100a','#48220f','#743a1a','#a0582a','#c88048'],{shine:.4,tex:(x,y)=>(y%14<2?-.2:0)});
M.linen=mat(['#4a3c28','#7c6a4c','#aa9670','#d0bf96','#eee0bc'],{tex:(x,y)=>((x+y*2)%7<1.5?-.16:0)});
M.bread=mat(['#2c1406','#54280c','#864816','#b46e26','#d89c48','#f0c47c'],{tex:(x,y)=>(hash(x/3|0,y/3|0,81)-.5)*.2});
M.apple=mat(['#2a0406','#5c0a0e','#941418','#c82a22','#ee5a3c','#ffb08c'],{shine:.8});
M.paper=mat(['#6a4a22','#9c7840','#c8a868','#e4ca90','#f6e4b8']);
const ring=(c,pts,r,z,m)=>pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];c.capsule([...p,z],[...q,z],r,r,m);});
const oval=(cx,cy,rx,ry,n=24)=>Array.from({length:n},(_,i)=>[cx+Math.cos(i*6.2832/n)*rx,cy+Math.sin(i*6.2832/n)*ry]);
const D={
 sword(c){c.plate([[46,8],[55,6],[54,17],[25,50],[18,43]],10,M.steel,[-.5,-.5,.7],3);c.capsule([50,11,12],[24,45,12],1.4,1.4,M.steel);c.capsule([12,36,14],[32,56,14],3.4,3.4,M.gold);c.capsule([20,48,12],[10,60,12],4,4,M.wrap);c.ball([8,64,14],6,6,M.gold);},
 axe(c){c.capsule([12,72,10],[40,18,12],3.4,3.4,M.wood);c.plate([[34,14],[50,6],[60,22],[58,44],[50,34],[40,30],[32,26]],14,M.steel,[-.4,-.4,.8],3);c.capsule([16,64,16],[24,50,16],4.4,4.4,M.wrap);},
 bow(c){const p=[[14,8],[26,10],[36,22],[40,38],[37,52],[27,66],[15,72]];for(let i=0;i+1<p.length;i++)c.capsule([...p[i],12],[...p[i+1],12],3,3,M.wood);c.capsule([14,8,8],[15,72,8],.9,.9,M.linen);c.capsule([39,32,14],[40,44,14],4.4,4.4,M.wrap);
  for(const k of [0,7]){c.capsule([20+k,66,16],[50+k,16,16],1.5,1.5,M.leather);c.plate([[47+k,18],[54+k,7],[55+k,21]],18,M.steel,[-.4,-.4,.8],1);c.plate([[19+k,62],[15+k,74],[26+k,72]],18,M.red,[0,0,1],1);}},
 shield(c){c.plate([[12,12],[52,12],[52,36],[44,58],[32,72],[20,58],[12,36]],8,M.red,[-.25,-.2,1],6);ring(c,[[12,12],[52,12],[52,36],[44,58],[32,72],[20,58],[12,36]],2.6,14,M.steel);for(const [a,b] of [[[32,20],[32,60]],[[18,32],[46,32]],[[22,22],[42,44]],[[42,22],[22,44]]])c.capsule([...a,12],[...b,12],2,2,M.linen);c.ball([32,32,12],5,5,M.steel);},
 torch(c){c.capsule([16,72,10],[36,36,12],4,5,M.wood);c.capsule([32,43,14],[40,29,14],7,8,M.wrap);for(let i=0;i<16;i++){const t=hash(i,1,82),x=42+(hash(i,2,82)-.5)*18*(1-t)+t*8,y=28-t*22;c.ball([x,y,18+t*3],(1-t)*7+2,(1-t)*8+2.5,M.flame);}},
 band(c){c.capsule([16,50,10],[44,30,10],13,13,M.linen);c.ball([46,29,16],11,13,M.paper,.6);c.ball([46,29,27],5,6,M.linen,.6);c.capsule([22,39,25],[32,51,25],2.6,2.6,M.red);c.capsule([33,40,25],[21,50,25],2.6,2.6,M.red);},
 salve(c){c.capsule([32,40,6],[32,56,6],17,17,M.clay);c.ball([32,34,16],18,7,M.clay);c.ball([32,29,20],13,6,M.green2);for(let i=0;i<5;i++)c.ball([24+i*4,28-(i&1)*2,27],3,2.6,M.green2);c.ball([14,62,24],7,7,M.green2);},
 water(c){c.ball([32,52,12],19,19,M.blue);c.capsule([32,30,12],[32,18,12],7,6,M.blue);c.capsule([25,18,18],[39,18,18],2.6,2.6,M.linen);c.capsule([32,16,14],[32,9,14],5,4.4,M.wood);c.ball([24,45,33],3.4,6,M.linen,.5);},
 picks(c){for(const [x,h] of [[14,0],[27,1],[40,2]]){c.capsule([x,70,10],[x+12,24,10],2,2,M.steel);if(h===0){c.capsule([x+12,24,10],[x+20,18,10],2,1.4,M.steel);}if(h===1){c.capsule([x+12,24,10],[x+11,14,10],2,2,M.steel);c.capsule([x+11,14,10],[x+19,13,10],2,1.4,M.steel);}if(h===2)ring(c,oval(x+14,17,6,6,10),1.8,10,M.steel);c.ball([x,70,12],4,4,M.steel);}},
 ring(c){ring(c,oval(32,50,20,14),4.6,10,M.steel);ring(c,oval(32,50,20,14).slice(0,12),1.2,16,M.linen);c.ball([32,31,18],13,11,M.steel);c.ball([32,30,26],9,8,M.blue);},
 bread(c){c.ball([32,46,10],27,19,M.bread);for(const [a,b] of [[[18,38],[30,52]],[[30,33],[42,48]],[[43,34],[50,44]]])c.capsule([...a,30],[...b,30],1.8,1.2,M.linen);},
 keys(c){ring(c,oval(22,22,12,12,16),3,10,M.gold);for(const [x,y] of [[54,56],[34,70]]){c.capsule([30,30,14],[x,y,14],2.6,2.6,M.gold);c.capsule([x,y,14],[x-9,y+3,14],2.4,2.4,M.gold);c.capsule([x-5,y-8,14],[x-12,y-5,14],2.2,2.2,M.gold);}},
 apple(c){c.ball([26,48,8],17,19,M.apple);c.ball([39,48,8],16,18,M.apple);c.capsule([32,32,20],[36,16,20],1.8,1.4,M.wood);c.ball([45,20,22],9,4.4,M.green2,-.5);},
 /* ---- worn */
 helmet(c){c.ball([32,34,8],19,24,M.steel);c.plate([[10,40],[54,40],[52,52],[42,49],[32,60],[22,49],[12,52]],24,M.steel,[-.2,.1,1],4);c.capsule([32,10,30],[32,58,32],2.4,2.4,M.steel);for(let i=0;i<5;i++)c.ball([16+i*8,44,32],1.6,1.6,M.gold);c.ball([32,9,14],3,3,M.steel);},
 mail(c){c.plate([[16,14],[26,10],[38,10],[48,14],[60,30],[50,38],[46,32],[48,70],[16,70],[18,32],[14,38],[4,30]],10,M.mail,[-.2,-.15,1],9);c.ball([32,11,12],8,5,M.dark);},
 belt(c){ring(c,oval(32,42,27,14),5.4,10,M.leather);c.plate([[24,46],[42,46],[42,64],[24,64]],22,M.gold,[-.3,-.3,.9],3);c.plate([[28,50],[38,50],[38,60],[28,60]],24,M.dark,[0,0,1],0);c.capsule([30,55,26],[44,55,26],1.8,1.8,M.steel);},
 boots(c){for(const x of [8,34]){c.capsule([x+12,16,10],[x+12,56,10],9,8,M.leather);c.capsule([x+12,58,14],[x+23,64,18],8,6,M.leather);c.capsule([x+4,18,20],[x+20,18,20],3,3,M.wrap);c.capsule([x+4,40,19],[x+20,40,19],2,2,M.wrap);}},
 cross(c){c.capsule([16,6,8],[32,28,8],1.4,1.4,M.gold);c.capsule([48,6,8],[32,28,8],1.4,1.4,M.gold);c.capsule([32,28,12],[32,68,12],4.4,4.4,M.gold);c.capsule([18,41,12],[46,41,12],4.4,4.4,M.gold);for(const p of [[32,28],[32,68],[18,41],[46,41],[32,41]])c.ball([...p,18],3.6,3.6,M.apple);},
 gloves(c){for(const [x,a] of [[18,-.25],[44,.25]]){c.capsule([x,66,8],[x,46,10],9,11,M.leather);c.ball([x,40,12],12,12,M.leather);for(let i=0;i<4;i++)c.capsule([x-9+i*6,36,14],[x-10+i*6+a*20,14+(i%3)*2,14],3.4,2.8,M.leather);c.capsule([x-10,56,20],[x+10,56,20],3,3,M.steel);}},
 pouch(c){c.ball([32,48,8],23,21,M.leather);c.plate([[14,28],[50,28],[46,46],[32,52],[18,46]],30,M.leather,[-.2,-.4,.9],4);c.capsule([20,28,20],[44,28,20],4,4,M.wrap);c.ball([32,48,34],3.6,3.6,M.gold);},
 ruby(c){ring(c,oval(32,50,18,13),4.6,10,M.gold);c.ball([32,33,18],11,10,M.gold);c.ball([32,32,26],7.4,6.6,M.apple);},
 emerald(c){ring(c,oval(32,50,18,13),4.6,10,M.gold);c.ball([32,33,18],11,10,M.gold);c.ball([32,32,26],7.4,6.6,M.green2);},
 /* ---- the four buttons */
 pack(c){c.capsule([22,34,8],[22,56,8],13,14,M.leather);c.capsule([42,34,8],[42,56,8],13,14,M.leather);c.plate([[10,26],[54,26],[52,44],[32,49],[12,44]],26,M.leather,[-.2,-.5,.85],5);c.capsule([20,14,10],[44,14,10],3,3,M.leather);for(const x of [22,42]){c.capsule([x,30,30],[x,54,30],2.4,2.4,M.wrap);c.ball([x,50,34],2.4,2.4,M.gold);}},
 head(c){c.ball([34,28,10],15,19,M.linen);c.ball([24,33,18],4,5,M.linen);c.capsule([36,42,8],[36,60,8],8,10,M.linen);c.capsule([14,68,8],[54,68,8],7,7,M.linen);c.ball([27,25,27],2,1.4,M.dark);c.capsule([24,40,26],[31,40,26],1,1,M.dark);},
 map(c){c.plate([[6,18],[24,12],[42,20],[58,14],[58,62],[42,68],[24,60],[6,66]],10,M.paper,[-.2,-.2,1],3);c.capsule([24,14,11],[24,59,11],1,1,M.wrap);c.capsule([42,21,11],[42,66,11],1,1,M.wrap);const p=[[14,54],[22,40],[34,46],[40,32],[50,28]];for(let i=0;i+1<p.length;i++)c.capsule([...p[i],14],[...p[i+1],14],1.4,1.4,M.red);for(const [x,y] of [[15,30],[33,30],[49,50]])c.plate([[x-6,y+6],[x,y-6],[x+6,y+6]],13,M.green2,[-.4,0,1],2);},
 book(c){c.plate([[4,22],[30,16],[32,22],[34,16],[60,22],[60,62],[34,58],[32,64],[30,58],[4,62]],8,M.leather,[0,0,1],3);for(const s of [-1,1]){c.plate([[32+s*2,22],[32+s*24,24],[32+s*24,56],[32+s*2,58]],12,M.paper,[s*.25,-.2,1],3);for(let i=0;i<5;i++)c.capsule([32+s*6,30+i*5.5,14],[32+s*20,30+i*5.5,14],.8,.8,M.wrap);}c.capsule([32,22,14],[32,58,14],1.4,1.4,M.red);},
};
const icon=(name,w,h)=>{const c=new Canvas(64,80,Math.min(w/64,h/80));D[name](c);return c.image();};
module.exports=()=>{const out={};
 for(const n of ['sword','bow','shield','torch','band','salve','water','picks'])out['quick-'+n]=icon(n,34,43);
 out['quick-axe']=icon('axe',34,43);
 for(const n of ['ring','bread','keys','apple','water','band','sword','shield','torch'])out['item-'+n]=icon(n,27,34);
 for(const n of ['helmet','mail','belt','boots','ruby','cross','gloves','pouch','emerald','ring'])out['wear-'+n]=icon(n,27,34);
 for(const n of ['pack','head','map','book'])out['button-'+n]=icon(n,30,23);
 const c=new Canvas(96,80);ring(c,oval(48,50,34,22,36),8,10,M.steel);for(let i=0;i<36;i+=3){const [x,y]=oval(48,50,34,22,36)[i];c.ball([x,y,19],2.4,2.4,M.linen);}c.ball([44,27,22],23,18,M.steel,-.2);c.ball([44,25,34],16,12,M.blue,-.2);c.ball([38,20,48],4,3,M.linen);for(let i=0;i<10;i++)c.ball([44+Math.cos(i*.63)*20,27+Math.sin(i*.63)*15,40],2,2,M.linen);out['big-ring']=c.image();
 return out;};
