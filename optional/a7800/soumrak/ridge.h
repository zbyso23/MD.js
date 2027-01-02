/* Chapter III. The journey stops at the fork until a direction is chosen. */
static u8 blessing,pass,scene,stage,secretStep;
static s16 px,pulse,fall;
static const char *const forkWords[]={
 "KIN: I REMEMBER THE LAST BELL.",
 "KIN: MY SISTER RANG IT TWICE.",
 "KIN: ONCE FOR THOSE COMING HOME.",
 "KIN: ONCE FOR THOSE STILL OUTSIDE.",
 "KIN: WHICH SOUND DID YOU FOLLOW?",
 "UP: WIND CLIFFS. DOWN: SNOW PASS."};
static const char *const sora[]={
 "SORA: PLEASE WATCH YOUR TAIL!",
 "SORA: I JUST LIT THAT ONE.",
 "SORA: I KEEP THE LAMPS FOR THE LOST.",
 "SORA: LAST NIGHT ONE FLEW AWAY.",
 "SORA: IT HAD YOUR PAW PRINT ON IT.",
 "SORA: JUMP WITH FIRE. STEER IN AIR.",
 "SORA: LAND ON THREE GOLD LAMPS."};
static const char *const mio[]={
 "MIO: HOLD STILL. THERE IS A STAR",
 "MIO: CAUGHT IN YOUR WHISKERS.",
 "MIO: WHEN I WAS A CUB, KIN TAUGHT ME",
 "MIO: TO BREATHE ON A FROZEN LIGHT.",
 "MIO: SEE? IT REMEMBERS SUMMER.",
 "MIO: MOVE LEFT OR RIGHT. CATCH FIVE.",
 "MIO: DO NOT LET YOUR PEARL GO DARK."};
static const char *const gale[]={
 "DAITENGU: I BORROWED ONE SMALL FLAME.",
 "DAITENGU: THE WIND WAS AFRAID.",
 "DAITENGU: BRING IT DOWN IF YOU CAN.",
 "SORA: WATCH THE WIND. THEN JUMP."};
static const char *const cold[]={
 "YUKI-ONNA: EACH LIGHT IS A FOOTSTEP.",
 "YUKI-ONNA: I KEEP THEM HERE IN ICE.",
 "MIO: SHE IS WAITING FOR A PAIR",
 "MIO: THAT NEVER CAME BACK."};
static const char *const echoWind[]={
 "SORA: THE LAMP IS RINGING!",
 "DAITENGU: NO. LISTEN BETWEEN GUSTS.",
 "SORA: TWO BELLS. KIN WAS RIGHT."};
static const char *const echoSnow[]={
 "YUKI-ONNA: THAT SECOND STEP...",
 "MIO: THAT IS KIN. MY SISTER LIMPS.",
 "MIO: SHE ALWAYS LANDS ON HER LEFT."};
static const char *const stillAir[]={
 "YOU BOW. THE BELL IN THE LAMP TURNS.",
 "SORA: THE WIND IS HOLDING ITS BREATH.",
 "SORA: GO. I WILL HOLD THE STRING."};
static const char *const stillSnow[]={
 "YOU BOW. TWO PAW PRINTS FILL WITH GOLD.",
 "MIO: KIN USED TO WARM MY PAWS LIKE THAT.",
 "MIO: HERE. LET ME CARRY THE COLD."};
static const char *const warm[]={
 "YUKI-ONNA: AND THE STEPS BESIDE HERS?",
 "YUKI-ONNA: OH. THOSE WERE MINE.",
 "MIO: COME WALK WITH US A LITTLE.",
 "TWO PEARL SHARDS SHINE IN THE DARK."};
static const char *const flight[]={
 "SORA: YOU BROUGHT MY LAMP BACK!",
 "DAITENGU: TAKE MY MASK, LITTLE FOX.",
 "DAITENGU: TAP RIGHT IN MID-AIR.",
 "SORA: LEAVE THE LIGHT ON FOR KIN."};
static const char *const hollow[]={
 "MIO: A SECOND SHADOW UNDER THE ICE.",
 "MIO: FADE WITH JAKO. RISE WITH ZENKO.",
 "HOLD DOWN, THEN PRESS UP."};
static const char *const found[]={"THE ICE OPENS. THE SHADOW TAIL STIRS."};
static void enterPass(void){
 chapter=3;blessing=pass=scene=stage=secretStep=0;px=40;fall=0;pulse=0;
 memset(things,0,sizeof(things));y=vy=0;ground=1;dash=0;
}
static void leavePass(void){
 enterTemple();grant(MOUNTAINS,pass==1?TENGU:0);
 if(pass==2){energy=100;shards=shards>=3?5:shards+2;}
 tails=tailCount(profile);way=210UL<<8;wait=75;ground=1;y=vy=0;
 wanttrack=0;panel();say(pass==1?flight:warm,4);
}
static s16 lampX(void){return stage==0?72:stage==1?39:73;}
static s16 sparkX(void){return 18+((stage*37+21)%110);}
static void ridgeTick(void){
 u8 edge=stick&~prevDir;prevDir=stick;
 if(!scene){scene=1;say(forkWords,6);return;}
 if(scene==1){
  put(HUD,"       UP WIND       DOWN SNOW          ");
  if(!(edge&3))return;
  pass=edge&1?1:2;profile.visited|=pass==1?WIND:SNOW;
  phase=target=pass==1?3:1;fade=0;light(0);
  scene=2;say(pass==1?sora:mio,7);return;
 }
 if(scene==2){
  if(pass==2&&profile.cycles&&(profile.masks&3)==3&&!(profile.awards&SKY_SHADOW)){
   scene=3;say(hollow,3);return;
  }
  scene=4;
 }
 if(scene==3){
  put(HUD,"    DOWN THEN UP     FIRE TO PASS       ");
  if(stick&2){secretStep=1;active=JAKO;}
  if(secretStep&&(edge&1)){active=ZENKO;if(secret(&profile,SKY_SHADOW)){tails=tailCount(profile);say(found,1);}scene=4;return;}
  if(fire&&!oldfire)scene=4;
  return;
 }
 if(scene==4){
  wanttrack=1;scene=5;energy=100;hurt=0;panel();say(pass==1?gale:cold,4);return;
 }
 if(scene==6){
  put(HUD,"     DOWN BOW          FIRE GO ON       ");
  if(edge&2){
   blessing=1;scene=5;effect(2,12);
   say(pass==1?stillAir:stillSnow,3);
  }else if(fire&&!oldfire){scene=5;panel();}
  return;
 }
 pulse++;if(hurt)hurt--;
 if(pass==2||!ground){
 if(stick&4)px-=2;
 if(stick&8)px+=2;
 }
 if(pass==1&&!blessing&&!ground&&!(pulse&1))px+=(pulse&64)?-1:1;
 if(px<4)px=4;if(px>128)px=128;
 if(pass==1){
  s16 floor=-stage*512,old=y;
  put(HUD,"  LAMPS 0/3        WIND                 ");
  number(HUD+8,stage,1);put(HUD+24,blessing?"CALM":(pulse&64)?"LEFT":"RIGHT");
  if(ground&&fire&&!oldfire){ground=0;vy=-78;effect(1,12);}
  if(!ground){
   vy+=4;y+=vy;
   if(vy>0&&old<=floor-512&&y>=floor-512&&ABS(px+13-lampX())<=13){
    stage++;ground=1;y=floor-512;vy=0;effect(2,12);
    if(stage==2){scene=6;say(echoWind,3);}else if(stage==3)leavePass();
   }else if(y>=floor){y=floor;ground=1;vy=0;}
  }
 }else{
  put(HUD,"  LIGHT 000       SPARKS 0/5            ");
  number(HUD+8,energy,3);number(HUD+25,stage,1);
  if(blessing)put(HUD+32,"WARM");
  fall+=2;
  if(fall>=144&&ABS(px+13-sparkX())<=14){
   stage++;energy=energy>75?100:energy+25;fall=0;effect(2,12);
   if(stage==3){scene=6;say(echoSnow,3);return;}
   if(stage==5){leavePass();return;}
  }
  if(fall>178)fall=0;
  if(!blessing&&!(pulse&3)&&energy&&!--energy){bite();energy=80;}
 }
}
