/* A turn at the mirror. No deadline while the player reads the cue. */
static u8 lastAct,ending,roundNo,seal,answer;
static const char *const mirror[]={
 "TAMAMO: I KNOW EVERY STEP YOU TOOK.",
 "KIN: SHE LEARNED THEM FROM YOUR SHADOW.",
 "MIO: GIVE HER A STEP YOU NEVER TOOK.",
 "ANSWER UP WITH DOWN. LEFT WITH RIGHT.",
 "CHOOSE A DIRECTION. FIRE TO COMMIT."};
static const char *const epilogue[][4]={
 {"ASHES","THE LAST PLUM STONE SPLITS.","A TREE GROWS WHERE YOUR SHADOW FELL.","EACH DUSK IT CALLS YOU BY YOUR NAME."},
 {"SOVEREIGN OF YOMI","THE ROOTS BEND LIKE KNEELING COURTIERS.","SHIKOME LEAVES A BOWL AT YOUR THRONE.","THIS TIME YOU SET A PLACE FOR HER."},
 {"THE TRAVELLER","THE PEARL HOLDS UNTIL MORNING.","KIN: WILL YOU KNOW US NEXT WINTER?","YOU LEAVE TWO PAW PRINTS IN THE SNOW."},
 {"NINE TAILS","NINE GOLDEN TAILS UNFOLD AT DAWN.","INARI: WHAT NAME SHALL I GIVE YOU?","BELOW, TWO SISTERS CALL. YOU TURN."}};
static const char *const dirs[]={"UP   ","DOWN ","LEFT ","RIGHT"};
static void inariTick(void){
 u8 edge=stick&~prevDir,i;
 prevDir=stick;
 if(!lastAct){
  lastAct=1;roundNo=ending=hurt=0;act=0;temple=1;ground=1;y=vy=0;
  wanttrack=1;say(mirror,5);return;
 }
 if(ending){
  put(HUD," CODE          UP NG+       FIRE TITLE  ");put(HUD+6,password);
  if(edge&1){loading=1;menu=0;start();}
  else if(fire&&!oldfire){state=TITLE;timer=0;panel();}
  return;
 }
 if(lastAct==1){
  phase=target=roundNo==0?3:roundNo==1?0:1;fade=0;light(0);
  seal=(scatter[(u8)(profile.visited+roundNo+profile.cycles)]^profile.masks)&3;
  answer=4;lastAct=2;
 }
 for(i=0;i<4;i++)if(edge==(1<<i))answer=i;
 put(HUD," TAMAMO       YOU        LIFE 0    FIRE ");
 put(HUD+8,dirs[seal]);if(answer<4)put(HUD+18,dirs[answer]);number(HUD+30,lives,1);
 if(!fire||oldfire||answer==4)return;
 if(answer!=(seal^1)){
  hurt=0;bite();hurt=0;answer=4;return;
 }
 effect(2,12);lastAct=1;
 if(++roundNo<(profile.cycles&&tails==9?3:2))return;
 ending=finishRun(&profile);tails=tailCount(profile);encodeProfile(profile,password);
 phase=target=ending==NINE?2:ending==TRAVELLER?3:ending==ASH?1:0;light(0);
 wanttrack=0;say(epilogue[ending-1],4);
}
