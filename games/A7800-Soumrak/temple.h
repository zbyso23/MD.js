/* Chapter IV • The name on the bell */
static u8 temple,act,dawn,grip,hits,underGate;
static const char *const reunion[]={
 "KIN: YOU FOUND MY SISTER.",
 "MIO: SHE FOUND ME. I WAS WALKING",
 "MIO: IN CIRCLES AROUND THE SAME PINE.",
 "KIN: YOU ALWAYS DID THAT IN THE SNOW.",
 "MIO: I WAS FOLLOWING YOUR FOOTPRINTS.",
 "KIN: THEN WHY WERE YOU GOING BACK?",
 "MIO: I THOUGHT YOU MIGHT BE COLD."};
static const char *const crossroads[]={
 "KIN: THE BELL HAS A NAME INSIDE IT.",
 "MIO: SO DOES THE ASH BENEATH IT.",
 "KIN: TAKE THE STEPS TO THE PAGODA...",
 "MIO: OR FOLLOW THE ROOTS INTO THE FIRE."};
static const char *const roof[]={
 "MIO: TWO LIONS. ONE LOOKS AT THE SKY.",
 "KIN: THE OTHER WATCHES YOUR FEET.",
 "MIO: WHEN THEY RUN, JUMP BETWEEN THEM.",
 "KIN: LET THEM MEET THREE TIMES."};
static const char *const ashes[]={
 "MIO: THERE WERE HOUSES HERE.",
 "KIN: EACH NIGHT I COUNTED THE FIRES.",
 "GASHADOKURO: YOU MISSED ONE.",
 "KIN: WHO IS THERE?",
 "GASHADOKURO: THE ONE WHO FED THE FIRE.",
 "MIO: STAY HERE. LET HIS HAND COME.",
 "KIN: HOLD RIGHT. WHEN YOU SEE GO,",
 "KIN: TAP FIRE TO JUMP AND STRIKE.",
 "MIO: OR TAP FIRE ON GO TO JUMP,",
 "MIO: THEN TAP FIRE AGAIN IN THE AIR.",
 "KIN: ONE HIT PER REACH. THREE TO WIN."};
static const char *const silence[]={
 "GASHADOKURO: I KEPT THE BELL WARM.",
 "GASHADOKURO: I FORGOT WHAT IT WAS FOR.",
 "KIN: I REMEMBER.",
 "THE HAND OPENS. A ROOT LEADS TO YOMI."};
static const char *const dawnHint[]={
 "MIO: A BELL ABOVE THE ROOF!",
 "KIN: TWO JUMPS. FADE THROUGH THE WALL.",
 "MIO: THEN DASH TO THE BELL.",
 "FIRE TWICE, HOLD DOWN, TAP RIGHT.",
 "UP SKIPS THE ROOF."};
static const char *const dawnGift[]={"DAWN RINGS ONCE.","A GOLDEN TAIL UNFOLDS IN THE LIGHT."};
static void enterTemple(void){
 temple=act=dawn=grip=hits=underGate=0;lion=hurt=strike=0;
 chapter=4;ground=1;y=vy=0;wanttrack=0;
}
static void finishTemple(void){
 underGate=temple==2;lion=2;chapter=5;ground=1;y=vy=0;wanttrack=0;
 grant(TEMPLES,underGate?0:ZENKO);tails=tailCount(profile);panel();
 say(underGate?silence:talkJ,underGate?4:2);
}
static void templeTick(void){
 u8 airTap=!ground&&fire&&!oldfire;u8 edge=stick&~prevDir;prevDir=stick;
 if(!act){act=1;say(reunion,7);return;}
 if(act==1){act=2;say(crossroads,4);return;}
 if(act==2){
  put(HUD,"     UP PAGODA        DOWN RUINS        ");
  if(!(edge&3))return;
  temple=(edge&1)?1:2;profile.visited|=temple==1?PAGODA:RUINS;
  phase=target=temple==1?2:0;fade=0;light(0);
  if(temple==1&&profile.cycles&&profile.masks==7&&!(profile.awards&SKY_DAWN)){
   act=3;say(dawnHint,5);return;
  }
  act=4;
 }
 if(act==3){
  put(HUD,"   FIRE FIRE DOWN RIGHT     UP SKIP     ");
  if(edge&1){act=4;ground=1;y=0;}
  else if(dawn<2&&fire&&!oldfire){active=ZENKO;dawn++;y=-512*dawn;ground=0;effect(1,9);}
  else if(dawn==2&&(stick&2)){active=JAKO;dawn=3;}
  else if(dawn==3&&(edge&8)){
   active=TENGU;dawn=4;act=4;ground=1;y=0;
   if(secret(&profile,SKY_DAWN)){tails=tailCount(profile);say(dawnGift,2);}
  }
  return;
 }
 if(act==4){
  act=5;lion=1;ld=140;lhp=3;grip=0;tapWindow=0;strike=0;
  hurt=0;wanttrack=1;say(temple==1?roof:ashes,temple==1?4:sizeof ashes/sizeof *ashes);return;
 }
 if(hurt)hurt--;
 if(ground&&fire&&!oldfire){ground=0;vy=-70;effect(1,12);}
 if(!ground){vy+=vy<0&&fire?3:4;y+=vy;if(y>=0){y=vy=0;ground=1;}}
 if(temple==1){
  put(HUD,"  KOMAINU   0       FIRE TO LEAP        ");number(HUD+12,lhp,1);
  ld-=2;
  if(ld<=12){
   if(y< -272){effect(3,18);if(!--lhp){finishTemple();return;}}
   else bite();
   ld=140;
  }
 }else{
  if(strike)strike--;
  if(++grip>=128){grip=0;hits=0;tapWindow=0;}
  if(airTap)tapWindow=14;
  if(grip>=60&&grip<102&&!hits&&!ground&&((stick&8)||tapWindow)){
   hits=1;strike=20;tapWindow=0;effect(3,16);
   if(!--lhp){finishTemple();return;}
  }
  if(tapWindow)tapWindow--;
  if(grip==102&&!hits&&y> -272)bite();
  if(state==RUN)bossBar(1,strike?"HIT! -1 HP":hits?"WAIT FOR GO":grip<60?(stick&8)?"WAIT FOR GO":"HOLD RIGHT":grip<102?ground?"GO! TAP FIRE":"FIRE AGAIN!":"MISS! RETRY");
 }
}
