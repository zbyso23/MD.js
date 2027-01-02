'use strict';
// Page 6. The top strip of the moon is retained from the cedar page.
module.exports=({make})=>{
 const hill=make(128,64,(x,y)=>{
  const t=25+13*Math.cos(x*Math.PI/32)+6*Math.sin(x*Math.PI/8);
  if(y<t)return 0;
  if(y<t+3+5*Math.sin(x*.73))return 3;
  return (x+Math.floor(y*.43)+Math.floor(Math.sin(y*.6)*2))%18<7?2:1;
 });
 const lamp=make(12,16,(x,y)=>{
  if(y<3||y>12)return x>=3&&x<=8?1:0;
  return ((x-5.5)/5)**2+((y-7.5)/6)**2<1?(x>3&&x<8?3:2):0;
 });
 const tengu=make(32,48,(x,y)=>{
  const u=Math.abs(x-16);
  if(y<8)return u<y*.6?1:0;
  if(y<22&&u<6)return y===13&&(u===2||u===3)?3:2;
  if(y===16&&x>3&&x<14)return 2;
  if(y>19&&u<4+y/13)return (x+y)%8<2?3:1;
  return y>8&&y<39&&u>4&&y>25-u&&y<46-u-(x%3)*3?(y+u)%5?1:3:0;
 });
 const snow=make(20,48,(x,y)=>{
  const u=Math.abs(x-10);
  if(y<18&&u*u+(y-10)**2<45)return y<8||u>=5?1:y===11&&u===2?2:3;
  if(y>=9&&u>=5&&u<=6&&y<34)return 1;
  return y>15&&u<(y-5)/5?(Math.abs(u-(y-16)*.36)<1||y===30?2:3):0;
 });
 const bamboo=make(20,80,(x,y)=>{
  const k=(x+Math.floor(y/15))%10;
  return k<2?(y%15===0?3:1):Math.abs(k-y%17)<2?2:0;
 });
 return {hill,lamp,tengu,snow,bamboo};
};
