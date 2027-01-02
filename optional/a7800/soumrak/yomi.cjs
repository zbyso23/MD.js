module.exports=({make})=>({
 keeper:make(40,80,(x,y)=>{
  let u=Math.abs(x-19.5),v=y-18;
  if(u<9&&v>=-7&&v<12-u*.6){
   if(v<0&&u<7-v*.3&&u>1)return 1;
   if(v===2&&u>2&&u<7||v===7&&u<2)return 2;
   return 3;
  }
  if(y<34&&u<13+Math.sin(y*.35)*2&&u*u+(y-18)**2<270)return 1;
  if(y>25&&u<Math.min(19,5+(y-24)*.56)&&y<76+3*Math.sin(x)){
   if(Math.abs(x-21+(y-34)*.6)<2&&y<48||y===48)return 3;
   return y>42&&u>13+Math.sin(y*.3)*2?0:(x+(y>>2))%8<3?2:1;
  }return 0;
 }),
 altar:make(40,32,(x,y)=>y<4||y>26?3:y<8||y>22?1:x<6||x>33?0:x%7===0?3:2),
 plum:make(12,16,(x,y)=>y<5?(x===6||y===2&&x>6?3:0):(x-5.5)**2+(y-10)**2<31?(x<5&&y<9?3:2):0),
 lava:make(64,16,(x,y)=>{let r=(x+Math.round(Math.sin(y*.6)*4)+y*2)%16;return r<2?3:r<7?2:1}),
 spire:make(32,64,(x,y)=>{let u=Math.abs(x-16);return u<3+y*.23?(u<2&&y%16>8?3:u<y*.15?1:2):0}),
 coal:make(16,16,(x,y)=>Math.abs(x-8)<(y+3)*.52?y>10?3:2:0)
});
