static u8 crossing,passed;
static const char *const wedding[]={
 "KIN: MY SISTER WORE A VEIL LIKE THAT.",
 "BRIDE: SHE STILL DOES.",
 "KIN: LOOK DOWN WHEN THE LANTERNS PASS.",
 "HOLD DOWN AT EACH OF THE THREE LIGHTS."};
static const char *const reedsTalk[]={
 "KIN: THE PLANKS REMEMBER EVERY STEP.",
 "KIN: SOME ARE TIRED OF REMEMBERING.",
 "JUMP THE THREE GAPS. HOLD FIRE."};
static s16 crossX(void){
 return 128*16+(crossing==2?176:crossing==3?384:0)-(s16)(way>>4);
}
static void crossingTick(void){
 s16 x;
 if(!crossing){
  crossing=1;passed=0;ground=1;y=vy=0;hurt=0;wait=60;
  memset(things,0,sizeof(things));
  say(route==1?reedsTalk:wedding,route==1?3:4);return;
 }
 wait=60;
 if(crossing>3)return;
 x=crossX();
 put(HUD,"  0/3    LIFE 0                         ");
 number(HUD+2,crossing,1);number(HUD+14,lives,1);
 put(HUD+18,passed==1?"CLEAR":passed?"MISS":route==1?(x<83?"JUMP NOW!":"WATCH THE PLANKS"):(x<100?"HOLD DOWN!":"THE BRIDE APPROACHES"));
 if(!passed&&x<=42){
  passed=1;
  if(route==1?y> -128:!(stick&2)){passed=2;hurt=0;bite();}
  else{effect(2,10);energy=energy>90?100:energy+10;}
 }
 if(x< -68){crossing++;passed=0;if(crossing==4)panel();}
}
