'use strict';
/* The dead man of the crypt: mail coif, torn red tabard with a sun, an axe. One figure posed by joints, 160 x 200. GPL-3.0-only. */
const {Canvas,M,hash}=require('./paint.cjs');
const W=160,H=200;
/* joints x,y,z: his right hand (left of the picture) holds the axe, the left one reaches for the hero */
const BASE={head:[80,40,14],chest:[80,72,6],hip:[80,112,0],
 sr:[60,62,6],er:[38,78,8],hr:[34,52,16], sl:[100,62,6],el:[122,86,16],hl:[126,106,34],
 kr:[64,150,4],fr:[56,190,0],kl:[98,148,8],fl:[108,190,6],axe:-1.75,jaw:3,eyes:1};
const pose=(o)=>{const p=JSON.parse(JSON.stringify(BASE));for(const [k,v] of Object.entries(o||{}))p[k]=Array.isArray(v)?p[k].map((a,i)=>a+(v[i]||0)):v;return p;};
const bone=(c,a,b,r)=>{c.capsule(a,b,r*.8,r*.7,M.bone);c.ball(a,r*1.25,r*1.25,M.bone);c.ball(b,r*1.15,r*1.15,M.bone);};
function hand(c,h,dir,open){const [x,y,z]=h;c.ball([x,y,z],5.5,5,M.bone);for(let i=0;i<4;i++){const a=dir+(i-1.5)*(open?.42:.2),k=[x+Math.cos(a)*9,y+Math.sin(a)*9,z+5],t=[k[0]+Math.cos(a+(open?.25:1.5))*8,k[1]+Math.sin(a+(open?.25:1.5))*8,z+(open?10:2)];c.capsule([x,y,z+2],k,2.4,2,M.bone);c.capsule(k,t,2,1,M.bone);}}
function axe(c,h,a){const d=[Math.cos(a),Math.sin(a)],n=[-d[1],d[0]],at=(u,v,z)=>[h[0]+d[0]*u+n[0]*v,h[1]+d[1]*u+n[1]*v,z===undefined?h[2]:z];
 c.capsule(at(-22,0),at(40,0),2.6,2.4,M.wood);
 c.plate([at(26,-2),at(22,-14),at(18,-21),at(30,-23),at(42,-21),at(48,-12),at(40,-7),at(39,-2)].map(p=>[p[0],p[1]]),h[2]+3,M.rust,[-.35,-.3,.9],3);
 c.plate([at(29,2),at(31,12),at(35,2)].map(p=>[p[0],p[1]]),h[2]+3,M.rust,[.3,.2,.9],1.5);c.capsule(at(27,0,h[2]+4),at(39,0,h[2]+4),3.2,3.2,M.rust);}
function draw(p,o={}){
 const CLOTH=o.cloth||M.red,c=new Canvas(W,H,.8),{head,chest,hip,sr,er,hr,sl,el,hl,kr,fr,kl,fl}=p;
 /* legs */
 for(const [k,f,s] of [[kr,fr,-1],[kl,fl,1]]){const h=[hip[0]+s*9,hip[1]+4,hip[2]];bone(c,h,k,4.6);bone(c,k,f,3.6);c.capsule([f[0],f[1],f[2]+2],[f[0]+s*13,f[1]+6,f[2]+12],4,2.6,M.bone);}
 /* spine, ribs, pelvis behind the cloth */
 c.capsule(chest,hip,4,4,M.bone);for(let i=0;i<5;i++){const y=chest[1]-8+i*7,wide=19-i*1.6;for(const s of [-1,1])c.capsule([chest[0],y,chest[2]+6],[chest[0]+s*wide,y+6,chest[2]-2],2.4,1.8,M.bone);}
 c.ball([hip[0],hip[1]+2,hip[2]],15,8,M.bone);
 /* mail shirt over the shoulders */
 c.capsule([sr[0]+4,sr[1]+2,sr[2]-2],[sl[0]-4,sl[1]+2,sl[2]-2],11,11,M.mail);c.plate([[sr[0]-2,sr[1]],[sl[0]+2,sl[1]],[chest[0]+16,chest[1]+18],[chest[0]-16,chest[1]+18]],chest[2]+7,M.mail,[0,-.1,1],6);
 /* the tabard: ragged at the hem */
 {const y0=chest[1]-16,hem=hip[1]+28,pts=[[chest[0]-17,y0],[chest[0]-6,y0+7],[chest[0]+6,y0+7],[chest[0]+17,y0],[chest[0]+19,chest[1]+14],[hip[0]+22,hem-6]];
  for(let i=7;i>=0;i--){const x=hip[0]-22+i*6.3;pts.push([x+3,hem-16*hash(i,3,11)],[x,hem+8*hash(i,4,11)-2]);}
  pts.push([chest[0]-19,chest[1]+14]);c.plate(pts,chest[2]+13,CLOTH,[-.15,-.1,1],5);
  for(const s of [-1,1])c.capsule([chest[0]+s*8,chest[1]+6,chest[2]+6],[hip[0]+s*13,hem-14,hip[2]+9],5,6,CLOTH);
  for(let i=0;i<9;i++){const x=chest[0]-16+hash(i,1,21)*32,y=chest[1]+14+hash(i,2,21)*(hem-chest[1]-26);c.ball([x,y,chest[2]+13.5],1+hash(i,3,21)*2.6,1+hash(i,4,21)*3.4,i<3?M.dark:M.leather);}
  /* the sun */
  const sx=chest[0],sy=chest[1]+8;for(let i=0;i<8;i++){const a=i*Math.PI/4;c.capsule([sx+Math.cos(a)*6,sy+Math.sin(a)*6,chest[2]+15],[sx+Math.cos(a)*11,sy+Math.sin(a)*11,chest[2]+15],1.6,.6,M.gold);}
  c.ball([sx,sy,chest[2]+13],5,5,M.gold);}
 c.capsule([chest[0]-18,hip[1]-6,chest[2]+14],[chest[0]+18,hip[1]-8,chest[2]+14],2.8,2.8,M.leather);
 /* arms: mail to the elbow, bare bone below */
 for(const [s,e,h] of [[sr,er,hr],[sl,el,hl]]){c.capsule(s,e,7.5,5,M.mail);c.ball(s,9,9,M.mail);bone(c,e,h,3.4);c.capsule([e[0]+1,e[1]+3,e[2]-2],[h[0]+2,h[1]+3,h[2]-3],2,1.6,M.bone);}
 /* the coif and the skull in it */
 const [x,y,z]=head;c.ball([x,y-2,z-6],19,21,M.mail);c.capsule([x-7,y+14,z-6],[chest[0]-15,chest[1]-12,chest[2]+4],8,9,M.mail);c.capsule([x+7,y+14,z-6],[chest[0]+15,chest[1]-12,chest[2]+4],8,9,M.mail);
 c.ball([x,y-3,z+6],13,13,M.bone);c.ball([x,y+6,z+9],9,8,M.bone);
 for(const s of [-1,1]){c.ball([x+s*5.5,y-1,z+17],4.4,4,M.dark,s*.25);if(p.eyes)c.ball([x+s*5.2,y-.5,z+22],1.3,1.3,M.gold);c.capsule([x+s*11,y+3,z+12],[x+s*6,y+7,z+15],2,1.6,M.bone);}
 c.plate([[x,y+3],[x-2.6,y+8],[x+2.6,y+8]],z+22,M.dark,[0,0,1],0);
 const j=p.jaw;c.plate([[x-7,y+10],[x+7,y+10],[x+6,y+13+j],[x-6,y+13+j]],z+18,M.dark,[0,0,1],0);
 for(let i=-2;i<=2;i++){c.capsule([x+i*2.6,y+10,z+20],[x+i*2.6,y+12.5,z+20],1,.9,M.bone);c.capsule([x+i*2.4,y+12+j,z+19],[x+i*2.4,y+14+j,z+19],.9,.9,M.bone);}
 c.capsule([x-9,y+9+j,z+8],[x,y+17+j,z+16],2.6,3,M.bone);c.capsule([x+9,y+9+j,z+8],[x,y+17+j,z+16],2.6,3,M.bone);
 c.capsule([x-13,y-9,z+6],[x,y-16,z+12],3.5,3.5,M.mail);c.capsule([x+13,y-9,z+6],[x,y-16,z+12],3.5,3.5,M.mail);
 hand(c,hr,p.axe+1.6,false);(o.weapon||axe)(c,hr,p.axe,p);hand(c,hl,1.25+(p.claw||0),!o.closed);if(o.extra)o.extra(c,p);
 for(let i=0;i<22;i++){const t=hash(i,1,23),[a,e]=i&1?[sr,er]:[sl,el],x=a[0]+(e[0]-a[0])*t+hash(i,2,23)*8-4,y=a[1]+(e[1]-a[1])*t+hash(i,3,23)*8-4;c.ball([x,y,a[2]+(e[2]-a[2])*t+8],1+hash(i,4,23)*1.8,1+hash(i,5,23),M.rust);}
 return c.image();
}
const b=(y)=>({head:[0,y],chest:[0,y],hip:[0,y*.5],sr:[0,y],sl:[0,y],er:[0,y],el:[0,y],hr:[0,y],hl:[0,y]});
/* the cut runs on his right (our left): up and out, over, down across the body; the head is never crossed */
const ANIM={
 idle:[pose(),pose({...b(2),jaw:4,hl:[0,5]})],
 walk:[pose({kr:[-6,-14,12],fr:[-2,-22,16],fl:[4,0,-8],head:[-2,3],chest:[-2,2],hip:[-3,1],hl:[6,-10,6],el:[3,-4],hr:[-2,4],axe:-1.62}),
  pose({...b(-3),fr:[5,2],fl:[-3,-2],hl:[0,2]}),
  pose({kl:[6,-14,12],fl:[2,-22,16],fr:[-4,0,-8],head:[2,3],chest:[2,2],hip:[3,1],hl:[-10,6,-8],hr:[3,-4],er:[1,-2],axe:-1.9}),
  pose({...b(-3),fl:[-5,2],fr:[3,-2],hl:[-2,0]})],
 windup:[pose({er:[-10,-14],hr:[0,-14,-4],axe:-2.3,head:[2,0],chest:[2,0],hl:[-2,2]}),
  pose({er:[-8,-30,-6],hr:[6,-24,-10],axe:-2.75,head:[5,1],chest:[4,0],jaw:6,hl:[-10,4],fl:[3,0]})],
 attack:[pose({er:[-6,-24,12],hr:[10,-18,26],axe:-1.85,jaw:7,head:[-2,4],chest:[0,3]}),
  pose({er:[4,6,24],hr:[26,20,46],axe:.35,jaw:7,head:[2,12,8],chest:[2,8,6]}),
  pose({er:[12,26,20],hr:[46,56,34],axe:1.15,jaw:5,head:[4,16,8],chest:[4,10,6],hl:[4,-6]})],
 hurt:[pose({head:[12,-4,-8],chest:[7,0,-6],er:[-6,8],hr:[-6,14],axe:-2.5,el:[10,-14],hl:[8,-30,-10],jaw:8,claw:-1.4})],
 death:[pose({head:[16,22,-4],chest:[8,18],hip:[2,14],sr:[6,18],sl:[10,20],er:[-6,30],el:[6,28],hr:[-6,56],hl:[10,40],kr:[-10,4],kl:[10,6],axe:1.9,jaw:8,claw:.4}),
  pose({head:[-6,84],chest:[-4,60],hip:[-2,44],sr:[-6,62],sl:[0,64],er:[-8,76],el:[10,74],hr:[-6,112],hl:[6,76],kr:[-22,20],kl:[22,22],axe:2.9,jaw:8,eyes:0,claw:.8})],
};
/* the last frame of death: a heap on the ground */
function heap(){const c=new Canvas(W,H,.8),G=188;
 c.plate([[38,G],[52,G-14],[74,G-9],[92,G-18],[122,G-6],[128,G+4],[96,G+9],[60,G+7]],2,M.red,[0,-.5,1],5);
 for(let i=0;i<16;i++){const x=34+hash(i,1,5)*92,y=G-hash(i,2,5)*14+4,a=hash(i,3,5)*3.14;bone(c,[x,y,6+hash(i,4,5)*8],[x+Math.cos(a)*16,y+Math.sin(a)*4,8],2.2);}
 c.ball([66,G-14,18],12,11,M.bone,-.5);for(const s of [-1,1])c.ball([66+s*4.6-1,G-14+s*-1.8,31],3.6,3.2,M.dark);c.ball([100,G-8,14],15,8,M.mail,.2);
 c.capsule([104,G,20],[146,G+6,20],2.4,2.2,M.wood);c.plate([[136,G+2],[140,G-14],[154,G-10],[150,G+5]],22,M.rust,[-.3,-.5,.8],3);
 return c.image();}
module.exports=()=>{const out={};for(const [name,list] of Object.entries(ANIM))list.forEach((p,i)=>out[`skeleton-${name}-${i}`]=draw(p));out['skeleton-death-2']=heap();return out;};

/* ---- the full game: told apart by colour and weapon. warrior: grey, short sword; brute: rust red, great axe, more bone to him; archer: moss green, bow */
M.ash=require('./paint.cjs').mat(['#141418','#28282e','#42424a','#5e5e66','#808088','#a6a6ac']);
M.moss2=require('./paint.cjs').mat(['#0c1608','#1c2e10','#30481a','#486628','#688a3a','#8cac54']);
M.orange=require('./paint.cjs').mat(['#2a0c04','#581c08','#8c340c','#bc5414','#e07c28','#f8ac50']);
const sword=(c,h,a)=>{const d=[Math.cos(a),Math.sin(a)],n=[-d[1],d[0]],at=(u,v)=>[h[0]+d[0]*u+n[0]*v,h[1]+d[1]*u+n[1]*v];
 c.capsule([...at(-10,0),h[2]],[...at(8,0),h[2]],2.4,2.4,M.wrap);c.capsule([...at(9,-9),h[2]+2],[...at(9,9),h[2]+2],2,2,M.rust);c.plate([at(11,-4),at(48,-3),at(58,0),at(48,3),at(11,4)],h[2]+3,M.steel,[-.4,-.35,.85],1.5);};
const great=(c,h,a)=>{const d=[Math.cos(a),Math.sin(a)],n=[-d[1],d[0]],at=(u,v)=>[h[0]+d[0]*u+n[0]*v,h[1]+d[1]*u+n[1]*v];
 c.capsule([...at(-26,0),h[2]],[...at(48,0),h[2]],3.4,3,M.wood);for(const s of [-1,1])c.plate([at(30,s*3),at(22,s*22),at(16,s*30),at(36,s*34),at(56,s*28),at(62,s*16),at(48,s*3)],h[2]+3,M.rust,[-.35,s*.2,.9],3);c.ball([...at(40,0),h[2]+6],6,6,M.rust);c.ball([...at(54,0),h[2]+2],3,3,M.rust);};
const nothing=()=>{};
function bow(c,p){const [x,y,z]=p.hl,drawn=p.draw||0,top=[x-4,y-46],bot=[x-4,y+46],mid=[x+8,y],nock=drawn?[p.hr[0],p.hr[1]]:[x-4,y];
 c.capsule([...top,z],[...mid,z+2],1.6,4,M.wood);c.capsule([...mid,z+2],[...bot,z],4,1.6,M.wood);c.capsule([...top,z+3],[...nock,z+4],.7,.7,M.bone);c.capsule([...nock,z+4],[...bot,z+3],.7,.7,M.bone);
 if(drawn){c.capsule([...nock,z+6],[x+12,y-2,z+14],1.6,1.6,M.wood);c.plate([[x+12,y-9],[x+24,y-2],[x+12,y+5]],z+16,M.steel,[-.3,-.3,.9],1);}
 for(let i=0;i<4;i++)c.capsule([p.sr[0]+4+i*3,p.sr[1]-4,-12],[p.sr[0]-8+i*4,p.sr[1]-30,-14],1.4,1.4,M.wood);}
/* the archer's arms: he lifts the bow and draws it to the jaw */
const AIM={'windup-0':{el:[-12,-8],hl:[-22,-34,8],er:[4,-4],hr:[34,14,8],draw:1},'windup-1':{el:[-18,-14],hl:[-32,-44,12],er:[-6,-6],hr:[40,10,6],draw:1},
 'attack-0':{el:[-18,-14],hl:[-32,-44,12],er:[-8,-6],hr:[36,10,6],draw:1},'attack-1':{el:[-18,-14],hl:[-32,-44,14],er:[-18,0],hr:[12,16]},'attack-2':{el:[-12,-6],hl:[-24,-24,8],er:[-8,4],hr:[4,18]}};
function aim(p,key){const a=AIM[key],q=pose({});Object.assign(q,JSON.parse(JSON.stringify(p)));if(!a)return q;for(const k of ['el','hl','er','hr'])q[k]=BASE[k].map((v,i)=>v+(a[k][i]||0));q.draw=a.draw;return q;}
const KINDS={warrior:{cloth:M.ash,weapon:sword},brute:{cloth:M.orange,weapon:great},archer:{cloth:M.moss2,weapon:nothing,closed:true,extra:bow}};
const base=module.exports;
module.exports=()=>{const out=base();for(const [who,o] of Object.entries(KINDS)){for(const [name,list] of Object.entries(ANIM))list.forEach((p,i)=>out[`${who}-${name}-${i}`]=draw(who==='archer'?aim(p,`${name}-${i}`):p,o));out[`${who}-death-2`]=out['skeleton-death-2'];}return out;};
