static void templeDraw(void){
 s16 i,z,f,x,top=145+(y>>4);
 u8 intro=act<3&&!temple;
 page[back]=0x87;scenery[back]=temple==2?7:6;scoreRequest=temple==2?6:5;
 layer(10,path,1,16,0,4);
 for(i=11;i<=12;i++)layer(i,paving,1,8,0,4);
 if(chapter==5&&stair<4){
  for(i=0;i<7;i++)obj(i+1,pagoda[i],16,3,7);
  for(i=0;i<3;i++)obj(i+2,torii[0][i],4,5,63);
  for(i=1;i<=3;i++){
   s16 sx=shelf(i);
   obj(10-2*i,path[0],8,i==3&&clockStep>=152?6:7,sx-2);
   if(i==stair)shape(firefly[0],1,7,sx+14,171-32*i);
  }
  top=145+(y>>4);
 }else if(chapter==5){
  for(i=0;i<7;i++)obj(i+1,pagoda[i],16,ending==NINE?7:3,48);
  for(i=0;i<3;i++)obj(i+8,torii[0][i],4,5,72);
  if(!ending){
   for(i=0;i<2;i++)shape(rival[(timer>>4)%6][i],5,6,109,145+i*16);
   for(i=0;i<9;i++)extra(firefly[0],1,7,119+(SIN(timer+28*i)>>4),145+(SIN(timer+64+28*i)>>3));
  }
 }else if(intro){
  for(i=0;i<7;i++)obj(i+2,pagoda[i],16,3,48);
  for(i=0;i<4;i++){
   obj(i+5,kinFace[i],12,5,7+((talk==reunion&&line%2==0)?2:0));
   obj(i+5,mioFace[i],12,7,105-((talk==reunion&&line%2)?2:0));
  }
  for(i=0;i<3;i++)obj(i+7,torii[0][i],4,5,72);
 }else if(temple==1){
  for(i=0;i<7;i++)obj(i+2,pagoda[i],16,3,73);
  if(act==3||talk==dawnGift){
   obj(4,heart[0],2,7,106);
   for(i=0;i<2;i++)obj(9-2*i,path[0],8,4,50+14*i);
  }
  if(act==5&&!talk){
   shape(stoneCats[0],4,5,FOXX+9+ld,160);
   obj(9,stoneCats[1],4,6,FOXX+9-ld);
  }
 }else{
  s16 reach=grip<60?0:grip<102?(grip-60)*2:84-(grip-102)*3;
  skyline(ruins,timer>>5,181);
  for(i=0;i<8;i++)obj(i+1,skull[i],28,strike>13?5:7,24+(SIN(timer)>>7));
  for(i=0;i<2;i++)shape(firefly[(timer>>3)&1],1,5,54+48*i,59);
  for(i=0;i<2;i++){
   obj(i+8,claw[i],8,7,119-reach);
   obj(i+8,claw[i],8,7,1+(reach>>2));
  }
  if(strike)shape(firefly[0],1,7,68+20-strike,top);
 }
 x=chapter==5?stair<4?(stair?px:15):ending?65:25:act==3?40+14*dawn:talk==dawnGift?103:FOXX;
 if(chapter==4&&temple==2&&strike)x+=3*(strike>10?20-strike:strike);
 f=ground?0:vy<0?6:7;
 if(!(hurt&4)){
  shape(fox[f][0],7,ending==NINE?7:5,x,top);shape(fox[f][1],7,ending==NINE?7:5,x,top+16);
  for(i=0;i<tails-1;i++){s16 j=i&3;
   extra(tailpic[j],3,ending==NINE?7:5,x-3-(i>=4),top+rump[f]-anchor[j]+spread[i]);}
 }
 for(i=0;i<14;i++){
  z=(i*35+(temple==2?-(s16)(timer>>1):(timer>>1)))&127;
  extra(temple==2?firefly[2]:leafs[i&3],1,temple==2?5:7,(i*49+(timer>>2))%155,16+z);
 }
}
