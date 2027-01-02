static u8 pit,lap,embers;
static const char *const rootVoice[]={"KIN: I CAN HEAR THE BELL BELOW US.","MIO: THERE IS NO WIND DOWN THERE."};
static const char *const supper[]={"SHIKOME: YOU MUST BE HUNGRY.","SHIKOME: I SAVED THE LAST ONE FOR YOU.","KIN: I KNOW THAT VOICE.","KIN: SHE FED ME ONCE. I HAD THREE TAILS.","EAT TO REFILL LIFE AND LIGHT.","LOSE TWO TAILS AND BOTH PURE ENDINGS."};
static const char *const fed[]={"SHIKOME: YOU LEFT THE STONE.","SHIKOME: I WILL PLANT IT BY YOUR DOOR."};
static const char *const hungry[]={"SHIKOME: TAKE IT HOME TO YOUR SISTER.","MIO: MY SISTER IS HERE."};
static const char *const outPit[]={"KIN: HOW MANY FOOTSTEPS DO YOU HEAR?","MIO: THREE. AT LAST."};
static void leavePit(void){
 pit=underGate=wanttrack=0;ground=1;y=vy=0;hurt=60;wait=60;panel();
}
static void pitTick(void){
 u8 edge=stick&~prevDir;prevDir=stick;
 if(!pit){pit=1;say(rootVoice,2);return;}
 if(pit==1){
  put(HUD,"     UP INARI          DOWN YOMI        ");
  if(edge&1){leavePit();return;}
  if(!(edge&2))return;
  profile.visited|=YOMI;phase=target=1;fade=0;light(0);
  pit=2;say(supper,6);return;
 }
 if(pit==2){
  put(HUD,"    UP REFUSE        DOWN OFFER         ");
  if(edge&2){pit=3;return;}
  if(!(edge&1))return;
 }else if(pit==3){
  put(HUD,"    UP CANCEL        FIRE EAT FOREVER   ");
  if(edge&1){pit=2;return;}
  if(!fire||oldfire)return;
  if(eatFruit(&profile)){energy=100;lives=4+stat[0];tails=tailCount(profile);effect(4,20);}
 }else{
  if(hurt)hurt--;
  if(ground&&fire&&!oldfire){ground=0;vy=-70;effect(1,10);}
  if(!ground){vy+=fire&&vy<0?3:4;y+=vy;if(y>=0){ground=1;y=vy=0;}}
  if(++lap%6==0&&(!energy||!--energy)){bite();if(state!=RUN)return;energy=40;}
  if(lap==56&&y> -224){bite();if(state!=RUN)return;}
  if(lap==76){lap=0;if(!--embers){leavePit();say(outPit,2);return;}}
  put(HUD," FIRE JUMP    ASH 0   LIGHT 000  LIFE 0 ");
  number(HUD+18,embers,1);number(HUD+28,energy,3);number(HUD+38,lives,1);return;
 }
 pit=4;embers=4;lap=hurt=0;wanttrack=1;
 say(profile.fruit?fed:hungry,2);
}
