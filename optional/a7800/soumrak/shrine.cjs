'use strict';
// Hand-cut silhouettes on the 2:1 pixel grid. GPL-3.0-only
module.exports=({make})=>{
 const sq=x=>x*x;
 const skull=make(112,128,(x,y)=>{
  const u=Math.abs(x-55.5),d=sq(u/53)+sq((y-53)/53);
  if(y>88&&y<126&&u<30-(y-88)*.15){
   if(y<95)return u>25?1:2;
   if(y<115)return u%6<1||y>109+u*.16?1:u%6<3?2:3;
   return y<122-u*.13?2:1;
  }
  if(d>1&&!(y>58&&y<90&&u<48-(y-58)*.44))return 0;
  if(sq((u-24)/17)+sq((y-58+u*.33)/19)<1)return 1;
  if(y>59&&y<84&&u<1+(y-59)*.36)return 1;
  if(y<39&&Math.abs(u-8-Math.floor(y/7)*3+Math.floor(y/13)*6)<1)return 1;
  if(y>72&&u>16&&u<39&&y<77+u*.23)return 1;
  return d>.93?1:d>.68||y>65||((x*13+y*7)%29===2)?2:3;
 });
 const pagoda=make(64,112,(x,y)=>{
  const u=Math.abs(x-32),t=(y-15)%23,w=19+Math.floor((y-15)/23)*4;
  if(y<15)return u<1+(y%5===1?2:0)?3:0;
  if(t>7-u*u/145&&t<13-u*u/180&&u<w)return t<10-u*u/180?3:1;
  if(u<w-9)return t<13?1:x%6<2?1:t<20?3:2;
  if(y>51&&(x*11+y*7)%41<2)return 2;
  return 0;
 });
 const ruins=make(32,64,(x,y)=>{
  const h=12+((x>>3)*23%40);
  if(y>h)return x%8===2&&y<h+9?3:1;
  if(x%17<2&&y>5+x%11)return 2;
  if(y>8&&Math.abs(y-47+x*.52)<3)return 1;
  return 0;
 });
 const portrait=(flip)=>make(48,64,(x,y)=>{
  if(flip)x=47-x;
  const u=Math.abs(x-21),v=y-32;
  if(y<26&&u>8+y*.12&&u<18+y*.12&&y>Math.abs(u-16)*3)return u<14?1:2;
  if(y>50&&u<10+(y-50)*.8)return x%9===1?1:3;
  if(sq(u/20)+sq(v/19)<=1){
   if(y>28&&y<34&&Math.abs(x-30+(y-31)*1.3)<4)return x===30?3:1;
   if(x<12&&y<40&&flip&&y%6===0)return 1;
   return y>46-u*.46?3:x<8?1:2;
  }
  if(x>30&&y>=32+(x-30)*.5&&y<50-(x-30)*.45)return x>43?1:y<41?2:3;
  return 0;
 });
 const claw=make(32,32,(x,y)=>{
  if(y>17&&Math.abs(x-16)<14-(y-18)*.47)return y>28?1:2;
  if(y>1+Math.abs(x-16)*.65&&x%8<6)return y%8===0?1:x%8<2?2:3;
  return 0;
 });
 const path=make(64,16,(x,y)=>y<14?0:y===14?3:(x+((y>>3)&1)*8)%16===0||y%8===7?1:2);
 const paving=make(32,16,(x,y)=>y%8===7||(x+8*(y>>3))%16===0?1:y<7&&(x+y)%5?2:1);
 return {paving,skull,pagoda,ruins,kinFace:portrait(false),mioFace:portrait(true),claw,path};
};
