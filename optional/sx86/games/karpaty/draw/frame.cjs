'use strict';
/* The one thing taken from the author's mock-ups: the frames. Borders, panel and slot frames, the title plate and the compass are copied;
 * everything inside them is wiped (filled with plain dark wood or slot ground drawn here). GPL-3.0-only. */
const path=require('path'),{png,cut}=require('./png.cjs'),{noise}=require('./paint.cjs');
const asset=f=>path.join(__dirname,'../assets',f),K=640/1672,r=v=>Math.round(v*K);
const dark=(x,y,k=1)=>[24,17,14].map(v=>v*(.75+noise(x/2,y/2,95)*.5)*k|0),wood=(x,y)=>[52,27,20].map(v=>v*(.7+noise(x/14,y/1.6,96)*.65)|0);
const fill=(p,x0,y0,x1,y1,f)=>{for(let y=Math.max(0,y0);y<Math.min(p.h,y1);y++)for(let x=Math.max(0,x0);x<Math.min(p.w,x1);x++)p.p[y*p.w+x]=f(x,y);};
const piece=(p,x0,y0,w,h)=>({w,h,p:Array.from({length:w*h},(_,i)=>p.p[(y0+(i/w|0))*p.w+x0+i%w])});
const paste=(d,s,X,Y)=>s.p.forEach((c,i)=>{if(c)d.p[(Y+(i/s.w|0))*d.w+X+i%s.w]=c;});
module.exports=()=>{
 const v=png(asset('mock-view.png')),whole=cut(v,[0,0,v.w,v.h],640,360),hud=piece(whole,0,274,640,86);
 const hole=(x0,y0,x1,y1,f=dark)=>fill(hud,r(x0),r(y0)-274,r(x1),r(y1)-274,f);
 hole(32,745,204,915);for(const y of [768,820,872])hole(240,y,464,y+25,(x,y)=>dark(x,y,.6));
 for(const x of [529,631,731,831,932,1033,1134,1234])hole(x,780,x+88,894);
 for(const [x,y] of [[1380,748],[1524,748],[1380,842],[1524,842]]){hole(x-2,y+24,x+110,y+66);hole(x-2,y-2,x+78,y+24);}
 const title=cut(v,[690,0,984,36],Math.round(294*K),Math.round(36*K)),compass=cut(v,[1362,4,1600,42],r(238),r(38));
 const i=png(asset('mock-inventory.png')),scr=cut(i,[0,40,1671,716],640,259),at=(x,y)=>[r(x),Math.round((y-40)*K)],box=(x0,y0,x1,y1,f)=>fill(scr,...at(x0,y0),...at(x1,y1),f);
 /* an empty cell and a wearing slot as they are in the mock-up, its thing wiped */
 const cell=piece(scr,...at(869,529),30,35);
 const worn=piece(scr,...at(50,125),39,37);fill(worn,5,5,34,32,dark);
 for(const [x0,x1] of [[70,500],[555,1180],[1225,1605]])box(x0,52,x1,108,wood);
 box(44,112,510,694,wood);box(1090,318,1190,436,wood);box(912,628,992,688,dark);
 /* the niche the hero stands in */
 box(155,115,410,690,(x,y)=>{const j=(x+((y/11|0)&1)*9)%18<1||y%11<1;return [58,56,62].map(c=>c*(j?.5:.8+noise(x/3,y/3,97)*.45)*(1-Math.min(.6,Math.abs(x-r(282))/90))|0);});
 for(const x of [50,414])for(const y of [125,232,340,449,560])paste(scr,worn,...at(x,y));
 for(const y of [127,228,329,429,529])for(const x of [552,632,710,789,869,949,1029,1109])paste(scr,cell,...at(x,y));
 box(566,634,880,682,dark);box(990,634,1158,682,dark);
 /* the parchment */
 const pw=r(1612)-r(1216),ph=Math.round((694-116)*K);
 box(1216,116,1612,694,(x,y)=>{const X=x-r(1216),Y=y-Math.round(76*K),edge=Math.min(X,Y,pw-1-X,ph-1-Y)+noise(x/5,y/5,98)*5-2.5,n=noise(x/18,y/18,99)*.5+noise(x/4,y/4,100)*.25;
  if(edge<0)return wood(x,y);const k=(.86+n*.24)*(edge<7?.68+edge*.045:1);return [226,196,140].map(c=>Math.min(255,c*k|0));});
 return {'frame-hud':hud,'frame-title':title,'frame-compass':compass,'frame-inventory':scr};
};
