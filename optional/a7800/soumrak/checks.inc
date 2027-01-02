#undef CON
static u8 tia[64];
#define CON(a) tia[a]
#include "ambience.h"
static void step(int dir,int button){stick=dir;fire=button;tick();oldfire=fire;}
static void closeText(void){while(talk){age=32;step(0,0);step(0,1);}}
static int bowTest;
static void climb(int dir){
 int k;
 assert(chapter==3);
 step(0,0);draw();closeText();step(0,0);step(dir,0);draw();closeText();step(0,0);
 if(scene==3){closeText();step(2,0);step(1,0);closeText();step(0,0);assert(profile.awards&SKY_SHADOW);}
 assert(scene==5&&!blessing);closeText();lost=0;
 for(k=0;k<1100&&chapter==3;k++){
  if(talk){assert(talk==echoWind||talk==echoSnow);closeText();
   assert(scene==6);int before=pulse;
   step(0,1);assert(scene==6);step(0,0);draw();
   assert(pulse==before);
   if(bowTest){
    step(2,0);assert(blessing&&talk==(dir==1?stillAir:stillSnow));closeText();
    int lightBefore=energy;step(0,0);assert(energy==lightBefore);
   }else{step(0,1);assert(!talk&&!blessing);}
   assert(scene==5);continue;}
  int diff=(dir==1?lampX():sparkX())-px-13;
  step(diff>2?8:diff < -2?4:0,dir==1&&ground&&!oldfire);
  draw();
  for(int z=0;z<13;z++){assert(cursor[z]+1<ZONE(back,z)+80);assert(cost[z]<=431);}
 }
 fprintf(stderr,"pass %d ticks %d lost %u\n",dir,k,lost);
 assert(chapter==4&&upgrade&&(profile.awards&MOUNTAINS)&&!lost);
 if(dir==1)assert(profile.masks&TENGU);
 else assert(shards>=2);
 closeText();step(0,0);step(0,1);step(0,0);
}
static void inspectTemple(int capture){
 draw();assert(page[back]==(underGate&&chapter==5?0x86:0x87));
 for(int z=0;z<13;z++){assert(cursor[z]+1<ZONE(back,z)+80);assert(cost[z]<=most[z]);}
 assert(!lost);
 if(capture&&getenv("DUSK_CAPTURE")){
  FILE *fp=fopen(getenv("DUSK_CAPTURE"),"ab");assert(fp);fwrite(SET(back),1,2048,fp);fclose(fp);
 }
}
static void templeRun(int dir,int hidden,int capture){
 int k;
 assert(chapter==4);lost=0;
 if(!act)step(0,0);
 assert(talk==reunion);inspectTemple(capture);closeText();
 step(0,0);assert(talk==crossroads);closeText();step(0,0);
 step(dir,0);closeText();
 if(!hidden&&act==3){step(0,0);step(1,0);step(0,0);closeText();}
 if(hidden){
  assert(act==3);
  step(0,0);step(0,1);step(0,0);step(0,1);step(2,0);step(8,0);
  assert(profile.awards&SKY_DAWN);closeText();step(0,0);closeText();
 }
 assert(act==5&&lion==1&&lhp==3);
 for(k=0;k<500&&chapter==4;k++){
  if(dir==1)step(0,ld<=52&&ld>=14);
  else step(grip==76||grip==80?8:0,grip>=69&&grip<=93);
  if(chapter==4)inspectTemple(capture&&k==(dir==1?48:80));
 }
 assert(chapter==5&&upgrade&&lion==2&&lives>0);
 assert((profile.awards&TEMPLES)&&underGate==(dir==2));
 assert(profile.visited&(dir==1?PAGODA:RUINS));
 fprintf(stderr,"temple %d ticks %d hidden %d lost %u\n",dir,k,hidden,lost);
}

int main(void){
 int peak7=0;
 Profile p={0},q={0};char s[9];int i,j;u32 x;
 assert(crc8((const u8*)"123456789",9)==244);
 for(i=0;i<16;i++)for(j=0;j<8;j++){
  p=(Profile){i,j,63,0,0};
  encodeProfile(p,s);assert(decodeProfile(s,&q)&&!memcmp(&q,&p,sizeof(p)));
 }
 for(i=0;i<256;i++)for(j=0;j<2;j++){
  p=(Profile){i|16,7,127,1,j};
  encodeProfile(p,s);assert(decodeProfile(s,&q)&&!memcmp(&q,&p,sizeof(p)));
 }
 p=(Profile){15,7,127,0,0};assert(finishRun(&p)==TRAVELLER);
 encodeProfile(p,s);printf("6 tails, 3 masks: %s\n",s);
 for(i=0;i<8;i++){char c=s[i];for(j=0;j<32;j++){s[i]=alphabet[j];if(c!=s[i])assert(!decodeProfile(s,&q));}s[i]=c;}
 assert(secret(&p,32)&&secret(&p,64)&&secret(&p,128)&&!secret(&p,128));
 assert(finishRun(&p)==NINE);assert(eatFruit(&p)&&finishRun(&p)==UNDERWORLD);
 p=(Profile){15,0,64,0,0};assert(eatFruit(&p)&&finishRun(&p)==ASH);
 state=TITLE;step(4,0);assert(menu==2);memcpy(password,s,9);step(0,1);
 assert(state==RUN&&tails==6&&chapter==1&&abilities()==7);
 met=2;way=70UL<<8;step(0,0);assert(boss);closeText();
 hp=1;bx=50;timer=64;ground=0;y=-100;vy=5;step(0,0);assert(!boss&&upgrade&&tails==6);
 closeText();step(0,0);step(0,1);assert(stat[0]==1&&lives==4);
 way=120UL<<8;step(0,0);closeText();step(1,0);assert(route==1);
 way=160UL<<8;step(0,0);closeText();x=way;
 for(i=0;i<600;i++)step(0,0);
 assert(arena()&&way==x&&khp==3&&lives==4);
 step(2,0);for(i=0;i<25;i++)step(0,0);assert(khp==2&&wave);
 for(i=0;i<30;i++)step(8,0);assert(!choice);
 step(0,0);step(8,0);step(0,0);step(8,0);
 for(i=0;i<25;i++)step(0,0);assert(khp==1&&!wave);
 step(2,0);for(i=0;i<24;i++)step(0,0);
 assert(kap==2&&upgrade);closeText();step(8,0);step(0,1);assert(stat[1]);
 climb(1);
 templeRun(1,0,1);
 closeText();step(4,0);step(0,1);assert(stat[2]);
 paused=1;pausePanel();paused=0;pausePanel();
 start();assert(!stat[0]&&!stat[1]&&!stat[2]&&tails==1);
 met=3;chapter=2;route=2;way=160UL<<8;step(0,0);assert(kap==1);closeText();
 khp=1;timer=99;nx=50;y=-100;vy=5;ground=0;
 /* Force a last stomp during the eye glow, allowing for the moving target. */
 for(i=91;i<199&&kap==1;i++){timer=i-1;ground=0;y=-100;vy=5;step(0,0);}
 assert(kap==2&&profile.masks==JAKO&&upgrade);
 closeText();step(0,0);step(0,1);climb(2);
 for(bowTest=1;bowTest>=0;bowTest--)for(int branch=1;branch<=2;branch++){warp=4;start();assert(!profile.masks);climb(branch);}
 bowTest=0;warp=4;start();profile.cycles=1;profile.masks=7;climb(2);warp=0;
 templeRun(1,1,0);
 warp=6;start();templeRun(2,0,1);
 closeText();step(0,0);step(0,1);step(0,0);closeText();step(1,0);assert(!underGate&&!(profile.visited&YOMI));
 for(int eat=0;eat<2;eat++){warp=7;start();step(0,0);closeText();step(2,0);assert(talk==supper);inspectTemple(!eat);closeText();step(2,0);assert(!profile.fruit);
 if(eat){step(0,1);assert(lives==4&&tails==3);}else{step(1,0);step(0,0);step(1,0);assert(tails==5);}
 assert(pit==4&&profile.fruit==eat);closeText();step(0,0);int hp0=lives;
 for(int n=0;n<310&&underGate;n++){step(0,lap>=36&&lap<60);if(underGate)inspectTemple(!eat&&embers==4&&lap==52);}
 assert(!underGate&&talk==outPit&&lives==hp0);encodeProfile(profile,s);assert(decodeProfile(s,&q)&&q.fruit==eat);}
 warp=6;start();profile.masks=0;templeRun(1,0,0);
 warp=0;start();puts("DUSK.10 PASS");
 state=TITLE;prev=menu=codePos=0;step(0,0);
 for(i=0;i<6;i++){step(i<3?1:2,0);step(0,0);}
 assert(!menu&&unlocked&&mainChoice==3);step(0,1);step(0,0);assert(menu==1&&item==0);
 for(i=0;i<3;i++){step(2,0);step(0,0);}
 step(0,1);step(0,0);assert(movie&&state==RUN&&active==ZENKO);
 while((way>>8)<39)step(0,0);
 for(i=0;i<16;i++)step(0,1);
 step(0,0);step(0,1);step(1,1);step(8,1);
 assert(active==TENGU&&dash&&energy<=92);
 for(i=0;i<140&&!high;i++)step(0,1);
 assert(high);
 while((way>>8)<57)step(0,0);
 assert(wind&&!high&&lives==3&&tails==2);
 while(!boss)step(0,0);
 closeText();assert(boss&&!screenEnd);
 hp=1;bx=50;timer=64;ground=0;y=-100;vy=5;step(0,0);closeText();
 assert(screenEnd&&movie);x=way;
 for(i=0;i<600;i++)step(0,0);
 assert(way==x);step(0,1);assert(!movie&&state==TITLE);
 puts("MOVIE GAME PASS");
 for(j=0;j<3;j++){int on=0;for(i=0;i<3600;i++){ambience(j,0);assert(tia[25]+tia[26]<=1);on+=tia[25]+tia[26];}assert(on>0&&on<1200);printf("TIA %d: %d/3600 frames\n",j,on);ambience(j,1);assert(!tia[25]&&!tia[26]);}
 for(route=1;route<=2;route++){
  state=RUN;chapter=2;kap=0;lion=boss=0;ground=1;tails=2;hurt=0;
  memset(things,0,sizeof(things));lost=0;
  for(i=0;i<4096;i++){
   timer=i;way=(120UL<<8)+i*7;back=i&1;y=-(i%50)*16;
   draw();assert(scoreRequest==route&&page[back]==0x86);
   if(cost[7]>peak7)peak7=cost[7];
   for(j=0;j<13;j++){assert(cursor[j]+1<ZONE(back,j)+80);assert(cost[j]<=431);}
  }
  printf("branch %d lost %u\n",route,lost);assert(lost==0);
 }
 warp=0;start();lost=0;
 met=3;wait=65535;hurt=0;phase=target=fade=0;stride=0;
 for(i=0;i<6;i++)leaf(leaves+i);for(i=0;i<5;i++){flock[i].x=(170+(i>2?i-2:i)*9)<<4;flock[i].age=i*9;}for(i=0;i<7;i++){glows[i].x=(i*25)<<4;glows[i].y=(118+rnd(26))<<4;glows[i].age=rnd(256);}
 FILE *run=getenv("ROAD")?fopen(getenv("ROAD"),"wb"):NULL;
 for(i=0;i<8192;i++){
  if(i<960)step(0,(i%220)>=152&&(i%220)<174);else{way=i*24;timer=i;stride=i*24;}back=i&1;
  draw();
  for(j=0;j<13;j++){
   assert(cursor[j]+1<ZONE(back,j)+80);
   if(cost[j]>431){fprintf(stderr,"zone %d cost %d frame %d\n",j,cost[j],i);abort();}
  }
  if(run&&i<960)fwrite(SET(back),1,2048,run);
 }
 if(run)fclose(run);
 printf("Road lost %d\n",lost);assert(!lost);

 for(i=0;i<4;i++){
  state=TITLE;timer=75;stick=menu=movie=warp=oldfire=0;fire=1;
  advanceGame(i+1);draw();assert(state==RUN&&timer==0&&way==0&&tails==1);
  for(j=0;j<48;j++){fire=j<12;advanceGame(1);draw();}
  assert(way>0&&state==RUN&&ground);
 }
 puts("FIRE from title PASS");
 printf("Wetland zone 7 peak %d\n",peak7);assert(peak7<=405);
 for(int e=1;e<=4;e++){
  warp=8;god=movie=0;start();assert(chapter==5&&!underGate);
  if(e<3){profile.visited|=YOMI;assert(eatFruit(&profile));}
  if(e==2||e==4){profile.awards=255;profile.masks=7;profile.cycles=1;}
  tails=tailCount(profile);lost=0;
  step(0,0);assert(talk==mirror);inspectTemple(0);closeText();
  step(0,0);step(1<<seal,0);step(0,1);assert(lives==2&&!roundNo);
  for(int n=0;n<3&&!ending;n++){
   step(0,0);inspectTemple(0);step(1<<(seal^1),0);step(0,1);
  }
  assert(ending==e&&talk==epilogue[e-1]);assert(roundNo==(e==4?3:2));
  inspectTemple(0);closeText();step(0,0);assert(decodeProfile(password,&q));
  assert(q.cycles==profile.cycles&&q.awards==profile.awards&&q.fruit==profile.fruit);
  fprintf(stderr,"ending %d %s\n",e,password);
  if(e==3){step(0,1);assert(state==TITLE);step(0,0);step(4,0);assert(menu==2);encodeProfile(q,password);step(0,1);}
  else step(1,0);
  assert(state==RUN&&chapter==1&&profile.cycles==q.cycles&&tails==tailCount(q));
 }
 puts("INARI four endings + NG+ PASS");
 state=TITLE;menu=mainChoice=unlocked=prev=codePos=oldfire=0;timer=120;
 step(0,0);assert(HUD[0]==glyphs['*'-32]&&HUD[33]==glyphs[0]);
 step(1,0);step(0,0);assert(mainChoice==2);
 fire=1;advanceGame(4);assert(menu==3&&state==TITLE);
 for(i=0;i<60;i++)advanceGame(1);
 assert(menu==3&&HUD[3]==glyphs['Z'-32]);
 fire=0;advanceGame(1);fire=1;advanceGame(4);assert(!menu&&state==TITLE);
 step(0,0);step(1,0);step(0,0);step(0,1);assert(menu==2);
 step(0,0);step(4,0);step(0,0);assert(!menu&&mainChoice==1);
 step(0,1);step(0,0);step(8,0);step(0,0);step(1,0);step(0,0);
 assert(pos==1&&password[1]=='B');
 step(0,1);step(0,1);assert(bad==1&&menu==2);
 step(8,0);assert(bad==2);step(4,0);step(0,1);
 assert(!bad&&menu==2&&pos==1&&password[1]=='B');
 step(0,0);step(0,1);step(2,0);step(0,1);step(0,1);step(0,0);
 assert(!bad&&!menu&&mainChoice==1&&state==TITLE);
 puts("INVALID CODE retry and menu PASS");
 for(i=0;i<6;i++)step(1,0);
 assert(codePos==1&&!unlocked);step(0,0);step(8,0);step(0,0);
 for(i=0;i<6;i++){step(i<3?1:2,0);step(0,0);}
 assert(unlocked&&!menu&&mainChoice==3&&HUD[32]==glyphs['*'-32]);
 step(0,1);step(0,0);assert(menu==1&&item==0);
 i=god;step(0,1);step(0,0);assert(god!=i);step(4,0);step(0,0);
 assert(!menu&&!mainChoice&&unlocked&&HUD[33]==glyphs['C'-32]);
 step(0,1);assert(state==RUN);
 puts("MAIN MENU, CREDITS, CODE, CHEAT PASS");
 god=movie=maskOverride=0;warp=9;start();lost=0;
 step(0,0);assert(talk==bells);closeText();
 for(i=0;i<350&&stair<4;i++){
  int dx=shelf(stair)-px;
  step(dx>1?8:dx<-1?4:0,ground&&!oldfire&&(stair!=3||clockStep<55||clockStep>200));
  inspectTemple(0);
 }
 assert(stair==4&&state==RUN&&lives==3);step(0,0);assert(talk==mirror);
 closeText();step(0,0);lives=1;step(1<<seal,0);fire=1;advanceGame(4);
 assert(state==OVER&&retryCode&&decodeProfile(password,&q)&&q.awards==15&&q.cycles==0);
 for(i=0;i<8;i++)assert(HUD[18+i]==glyphs[password[i]-32]);
 for(i=0;i<1050;i++)advanceGame(1);
 assert(state==OVER);fire=stick=0;advanceGame(2);assert(state==OVER);
 fire=1;advanceGame(4);assert(state==TITLE&&!menu&&!mainChoice);
 fire=0;advanceGame(1);stick=2;advanceGame(1);stick=0;fire=1;advanceGame(1);
 assert(menu==2);fire=0;advanceGame(1);fire=1;advanceGame(1);
 assert(state==RUN&&chapter==1&&tails==5);
 warp=0;start();hurt=0;lives=1;stick=fire=0;
 things[0]=(struct thing){ROCK,0,54*16,160,0};advanceGame(1);
 assert(state==OVER&&decodeProfile(password,&q)&&!q.awards);
 puts("STEPS, boss and road GAME OVER, held FIRE, MENU and CODE reload PASS");
 warp=1;start();way=70UL<<8;step(0,0);closeText();step(0,0);
 assert(boss&&hp==5&&HUD[17]==glyphs['*'-32]);
 for(i=5;i>0;i--){
  timer=64;bx=50;ground=0;y=-100;vy=5;step(0,0);
  assert(hp==i-1&&stomp==26);
  if(i>1)assert(HUD[12+i]==glyphs['.'-32]&&HUD[27]==glyphs['H'-32]);
 }
 assert(!boss&&chapter==2);puts("OMUKADE 5 hits + HUD PASS");
 for(int mode=0;mode<2;mode++){
  warp=2;start();way=120UL<<8;step(0,0);closeText();step(1,0);assert(route==1);
  way=160UL<<8;step(0,0);closeText();
  step(2,0);for(i=0;i<25;i++)step(0,0);
  step(8,0);step(0,0);step(8,0);
  for(i=0;i<25;i++)step(0,0);
  step(2,0);for(i=0;i<24;i++)step(0,0);
  assert(kap==2&&upgrade);closeText();step(0,0);step(0,1);climb(2);
  step(0,0);closeText();step(0,0);closeText();step(0,0);step(2,0);closeText();
  assert(temple==2&&lhp==3&&act==5);
  for(i=0;i<450&&chapter==4;i++){
   step(mode?0:8,grip==60||(mode&&grip==66));
   if(chapter==4){inspectTemple(0);if(strike==20)assert(HUD[27]==glyphs['H'-32]);
    if(grip==60)assert(HUD[27]==glyphs['G'-32]);
    if(grip==61)assert(mode?(!hits&&HUD[27]==glyphs['F'-32]):hits);
    if(grip==67)assert(hits);}
  }
  assert(chapter==5&&underGate&&lhp==0&&upgrade);
  assert((profile.visited&(REEDS|SNOW|RUINS))==(REEDS|SNOW|RUINS));
  printf("LIGHT SNOW RUINS mode %d PASS in %d ticks\n",mode,i);
 }
 FILE *film=getenv("WEDDING")?fopen(getenv("WEDDING"),"wb"):NULL;
 for(int branch=1;branch<=2;branch++){
  warp=2;start();way=120UL<<8;step(0,0);closeText();step(branch,0);
  lost=0;
  for(int n=0;n<800&&!kap;n++){
   if(talk)closeText();
   int x=crossX();
   step(branch==2&&x<94?2:0,branch==1&&x<80&&x>43);
   draw();
   for(int z=0;z<13;z++){assert(cost[z]<=431);assert(cursor[z]+1<ZONE(back,z)+80);}
   if(film&&branch==2&&n<480)fwrite(SET(back),1,2048,film);
  }
  fprintf(stderr,"crossing %d stairs %d lives %d lost %d\n",branch,crossing,lives,lost);
  assert(kap==1&&crossing==4&&lives==3&&!lost);
 }
 if(film){
  warp=5;start();step(0,0);closeText();
  for(i=0;i<420;i++){
   step(grip==75&&i>120?8:0,grip>=69&&grip<91);draw();fwrite(SET(back),1,2048,film);
  }
  fclose(film);
 }
 state=TITLE;menu=movie=timer=0;stick=fire=oldfire=0;LISTS[0x8eb]=0x91;
 for(i=0;i<89;i++)step(0,0);
 assert(state==TITLE);step(0,0);
 assert(movie&&state==RUN&&!LISTS[0x8eb]);
 puts("MOVIE RECORD START PASS");
}
