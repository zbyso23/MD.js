static u8 stair,clockStep;
static const char *const bells[]={
 "KIN: I TIED A BELL TO EACH STEP.",
 "MIO: EVEN THE ONE THAT ISN'T THERE?",
 "KIN: ESPECIALLY THAT ONE.",
 "FIRE TO JUMP. STEER IN THE AIR.",
 "LAND WHEN THE LAST STEP SHINES."};
static s16 shelf(u8 n){
 if(n==1)return 65;
 if(n==2)return 103+(SIN(clockStep)>>4);
 return 54;
}
static void stairTick(void){
 s16 level;
 if(!stair){
  stair=1;clockStep=hurt=act=0;px=15;y=vy=0;ground=1;temple=1;
  phase=target=3;fade=0;light(0);say(bells,5);return;
 }
 clockStep+=2;
 put(HUD,stair==3?"  BELL 0/3    LAND ON THE GOLD STEP     ":"  BELL 0/3    FIRE JUMP    L/R STEER    ");
 number(HUD+7,stair,1);
 if(ground){
  if(stair>1)px=shelf(stair-1);
  if(!fire||oldfire)return;
  ground=0;vy=-72;effect(1,10);
 }
 if((stick&4)&&px>3)px-=2;
 if((stick&8)&&px<129)px+=2;
 level=-(s16)stair*512;
 vy+=3;y+=vy;
 if(vy>0&&y>=level&&y-vy<level&&ABS(px-shelf(stair))<=12&&
    (stair<3||clockStep<152)){
  y=level;px=shelf(stair);ground=1;vy=0;effect(4,14);
  if(++stair==4){y=0;return;}
  phase=target=stair==2?0:1;light(0);
 }else if(vy>0&&y>=level+512){
  y=level+512;px=stair==1?15:shelf(stair-1);ground=1;vy=0;
  hurt=0;bite();hurt=0;
 }
}
