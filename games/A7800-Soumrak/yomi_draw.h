static void pitDraw(void){
 s16 i,t=145+(y>>4),f=ground?0:vy<0?6:7;
 page[back]=0x86;scenery[back]=7;scoreRequest=6;
 skyline(spire,pit==4?((4-embers)*76+lap)>>1:0,71);
 for(i=11;i<=12;i++)layer(i,lava,1,16,(timer>>(13-i)),5);
 for(i=0;i<5;i++)obj(i+6,keeper[i],10,7,pit==4?1:111);
 if(pit==1){for(i=0;i<3;i++)obj(8+i,torii[0][i],4,5,80);}
 else if(pit<4){
  for(i=0;i<2;i++)obj(9+i,altar[i],10,4,62);
  obj(8,plum[0],3,5,76);
  if(pit==3)shape(firefly[0],1,7,80,113);
 }else obj(10,coal[0],4,5,157-2*lap);
 if(!(hurt&4)){
  shape(fox[f][0],7,5,40,t);shape(fox[f][1],7,5,40,t+16);
  for(i=0;i<tails-1;i++){s16 j=i&3;
   extra(tailpic[j],3,5,37-(i>=4),t+rump[f]-anchor[j]+spread[i]);}
 }
 for(i=0;i<12;i++)extra(firefly[2],1,5,(i*41+(timer>>3))%154,147-((timer+i*23)&127));
}
