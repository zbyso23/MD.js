/* SOUMRAK for the Atari 7800 Dream, the 68000 side: seven layers, animals, light of the day and the orchestra. GPL-3.0-only. */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;typedef short s16;typedef signed char s8;typedef long s32;
#include "tables.h"
#define CON(a) (*(volatile u8*)(0x100000L+(a)))
#define REG(n) (*(volatile u8*)(0x200001L+2*(n)))
#define LEFT(n) (*(volatile u8*)(0x200101L+2*(n)))
#define RIGHT(n) (*(volatile u8*)(0x200121L+2*(n)))
#define VOICE ((u8*)0x80000L)
#define LISTS ((u8*)0xd000L)                              /* bank 3, MARIA sees it at $9000 */
#define TRACE(n) (*(volatile u8*)(LISTS+0x8e4)=(n))
#define VIEW(p) ((u16)((u32)(p)-0xd000L+0x9000))
#define SET(b) (LISTS+(b)*0x2000)                         /* the second one at $B000 */
#define ZONE(b,z) (SET(b)+0x40+(z)*0x50)
#define HUDLIST (LISTS+0x900)
#define HUD (LISTS+0xa00)
#define SKY (LISTS+0x800)
#define ABS(a) ((a)<0?-(a):(a))
#define SIN(a) sine[(u8)(a)]
#define FLOOR 175                                         /* line of the scene where the feet are */
#define FOXX 40
static volatile u16 frames,flip;static u8 page[2]={0x85,0x85};static u16 back;static u32 seed=0x2468ace1;
void *memset(void *p,int v,unsigned long n){u8 *q=p;while(n--)*q++=v;return p;}
void *memcpy(void *p,const void *s,unsigned long n){u8 *q=p;const u8 *r=s;while(n--)*q++=*r++;return p;}
static inline u32 mulu(u16 a,u16 b){u32 r=a;__asm__("mulu.w %1,%0":"+d"(r):"d"(b):"cc");return r;}
static inline s32 muls(s16 a,s16 b){s32 r=a;__asm__("muls.w %1,%0":"+d"(r):"d"(b):"cc");return r;}
static inline u32 divu(u32 a,u16 b){__asm__("divu.w %1,%0":"+d"(a):"d"(b):"cc");return a;} /* rest above, result below */
/* the library of the cross compiler is made for the 68020 */
u32 __mulsi3(u32 a,u32 b){return mulu(a,b)+(mulu(a>>16,b)+mulu(a,b>>16)<<16);}
u32 __udivsi3(u32 a,u32 b){return (u16)divu(a,b);}
s32 __divsi3(s32 a,s32 b){return a<0?-(s32)(u16)divu(-a,b):(u16)divu(a,b);} /* small results only, that is all the game needs */
u32 __umodsi3(u32 a,u32 b){return divu(a,b)>>16;}
s32 __modsi3(s32 a,s32 b){return a<0?-(s32)(divu(-a,b)>>16):divu(a,b)>>16;}
static u16 rnd(u16 n){seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;return mulu((u16)seed,n)>>16;}

/* ---- the orchestra: SID, POKEY and ADPCM accents */
static void tone(s16 v,u16 n){volatile u8 *p=v&2?&RIGHT(0):&LEFT(0);v=(v&1)*4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(s16 v,u8 l){volatile u8 *p=v&2?&RIGHT(0):&LEFT(0);p[(v&1)*8+6]=0xa0|l;}
#include "orchestra.h"
static u8 fx,fxtime;static void effect(u8 n,u8 t){fx=n;fxtime=t;}
static void sounds(void){ /* third voice of the pair: right POKEY */
 u16 f;u8 v,c=0xa0;if(!fxtime){level(2,0);return;}fxtime--;
 switch(fx){case 1:f=900+fxtime*90;v=3+(fxtime>>1);break;            /* jump */
  case 2:f=fxtime>4?700:520;v=6;break;                                /* firefly */
  case 3:f=3000+(rnd(2500));v=fxtime>>1;c=0x80;break;                 /* hit: noise */
  default:f=500+(fxtime&12)*60;v=7;}                                  /* heart */
 if(v>15)v=15;tone(2,f);RIGHT(2)=c|v;
}
/* ---- light: colours move slowly from one part of the day to the next */
static volatile u8 scenery[2];static u8 shown;
static u8 now[24],phase,target,fade;
static u8 mix(u8 a,u8 b,u8 k){s16 l=a&15;l+=(muls((b&15)-l,k)+8)>>4;return (k<8?a:b)&0xf0|l;}
static void light(u8 k){s16 i;const u8 *a=daycolours[phase],*b=daycolours[target];for(i=0;i<24;i++)now[i]=mix(a[i],b[i],k);a=daysky[phase];b=daysky[target];for(i=0;i<160;i++)SKY[i]=mix(a[i],b[i],k);}
/* The palette follows the same buffer as the display list. */
static void paint(void){
 static const u8 wet[7][6]={{0x91,0x98,0x1e,0x21,0x35,0x1c},{0x80,0x84,0x9a,0x70,0xa3,0xa8},{0x71,0x86,0x0d,0x21,0x27,0x1e},{0x80,0x98,0x0e,0x71,0x95,0x0f},{0x80,0x98,0x0e,0x71,0x95,0x0f},{0x71,0x43,0x39,0x22,0x25,0x1a},{0x40,0x42,0x38,0x10,0x33,0x46}};
 s16 i,r=1;
 for(i=0;i<24;i++,r++){
  CON(0x20+r)=shown&&i>=9&&i<15?wet[shown-1][i-9]:now[i];
  if((r&3)==3)r++;
 }
}

/* ---- display lists */
/* Clocks of DMA in a line. MARIA stops at 422, in the upper zones the 6502 paints the sky and needs its share.
 * Animals and the fox always fit: spare says what the landscape leaves for them, and what would not fit is not born at all.
 * Leaves, butterflies and fireflies in the grass only get what the animals do not need. */
static const s16 most[13]={384,384,384,384,384,384,384,384,384,384,422,422,422},spare[13]={0,0,0,0,0,0,195,48,195,195,42,170,170};
static u8 *cursor[13];static s16 cost[13],hold[13];static u16 lost;
static void obj(s16 z,u16 at,s16 w,u8 pal,s16 x){u8 *q=cursor[z];cost[z]+=8+w*3;*q++=at;*q++=pal<<5|(32-w);*q++=at>>8;*q++=x;cursor[z]=q;}
static void layer(s16 z,const u16 *at,s16 n,s16 loop,u16 scroll,u8 pal){ /* a repeating strip over the whole width, n zones */
 s16 off=(scroll>>2)&(loop-1),x=-(scroll&3),rest=scroll&3?41:40;while(rest>0){s16 w=loop-off,k;if(w>31)w=31;if(w>rest)w=rest;for(k=0;k<n;k++)obj(z+k,at[k]+off,w,pal,x);x+=w*4;off=(off+w)&(loop-1);rest-=w;}
}
/* Each 64/128 px panel has common edges. Pick by world coordinate. */
static void vista(s16 z,const u16 *at,s16 n,u16 pos,u8 pal){
 s16 x=-(pos&3),rest=x?41:40,len=pal==2?32:16;
 u16 panel=pal==2?pos>>7:pos>>6;
 s16 off=(pos>>2)&(len-1);
 while(rest){
  s16 w=len-off,k,base;
  u8 q=scatter[(u8)((panel>>1)+pal*61)];
  base=(((panel&1)<<1)|((q>>(panel&1))&1))*len;
  if(w>31)w=31;if(w>rest)w=rest;
  for(k=0;k<n;k++)obj(z+k,at[k]+base+off,w,pal,x);
  x+=w*4;rest-=w;off+=w;if(off==len){panel++;off=0;}
 }
}
static void shape(u16 at,s16 w,u8 pal,s16 x,s16 y){ /* 16 lines anywhere; the holes of MARIA cut the rest */
 s16 z=y>>4,d=y&15;if(x<=-w*4||x>=160||y<=-16||y>=208)return;if(z>=0){if(cost[z]+8+w*3<=431)obj(z,at+(d<<8),w,pal,x);else lost++;}if(d&&z<12){if(cost[z+1]+8+w*3<=431)obj(z+1,at+((d-16)*256),w,pal,x);else lost++;}
}
static s16 extra(u16 at,s16 w,u8 pal,s16 x,s16 y){ /* decoration: 0 when there is no room */
 s16 z=y>>4,c=8+w*3;if(x<=-w*4||x>=160||y<=-16||y>=208)return 1;if(z>=0&&cost[z]+hold[z]+c>most[z])return 0;if(y&15&&z<12&&cost[z+1]+hold[z+1]+c>most[z+1])return 0;shape(at,w,pal,x,y);return 1;
}
/* ---- the game */
enum{TITLE,RUN,OVER};enum{NONE,HEDGEHOG,BRAMBLE,CROW,FLY,HEART,ROCK};
static const u8 clocks[]={0,17,20,20,11,14,17},sway[]={0,0,0,2,0,4,0}; /* price of a kind and how far it moves up and down */
struct thing{u8 kind,age;s16 x,y,move;};                  /* x in sixteenths of a cell */
struct mote{s16 x,y;u8 age,kind;};
static struct thing things[10];static struct mote leaves[6],flock[5],glows[7];
static volatile u8 state,stick,fire,paused;static u8 oldfire,lives,hurt,ground,oldpause;static u16 flies,best,bestway,wait,timer,speed,stride;static s16 y,vy;static volatile u32 way; /* volatile: the compiler would read its middle from an odd address */
static void put(u8 *p,const char *s){while(*s)*p++=glyphs[(u8)*s++-32];}
static void number(u8 *p,u16 v,s16 n){while(--n>=0){u32 r=divu(v,10);p[n]=glyphs['0'-32+(r>>16)];v=r;}}
#include "progress.h"
static Profile profile __attribute__((aligned(2)));
static u8 chapter,loading;
static u8 stat[3],upgrade,selected,lastDir,jumpAge;
static void grant(u8 bit,u8 mask){
 award(&profile,bit,mask);upgrade=1;selected=0;lastDir=stick;
}
static u8 tails,god,menu,item,warp,codePos,prev,maskOverride;
static u8 movie,screenEnd,active,prevDir,dash,dashed,high,wind,energy,shards;
static u16 drain;
static u8 inventory(void){return movie?7:maskOverride?maskOverride:profile.masks;}
static void meter(void){
 put(HUD,"P   ");number(HUD+1,energy,3);
 put(HUD+5,active==ZENKO?"ZEN ":active==TENGU?"TEN ":active==JAKO?"JAK ":"--- ");
}
static u8 mainChoice,unlocked;
static void mainMenu(void){
 static const u8 mark[]={0,10,22,32};
 put(HUD," NEW GAME  ENTER CODE  CREDITS          ");
 if(unlocked)put(HUD+33,"CHEAT");
 HUD[mark[mainChoice]]=glyphs['*'-32];
}
static void panel(void){
 if(state==TITLE){mainMenu();return;}
 put(HUD,state==OVER?"THE END. FIREFLY 000           PATH 0000":"FIREFLY 000        LIVES ...   PATH 0000");number(HUD+(state==OVER?17:10),flies,3);number(HUD+36,(u16)(way>>8),4);if(state==RUN){s16 i;for(i=0;i<lives&&i<4;i++)HUD[25+i]=glyphs['*'-32];put(HUD+12,"TAIL");if(lives>4){put(HUD+25,"X   ");number(HUD+26,lives,1);}meter();HUD[17]=glyphs['0'-32+tails];}
}
static void load(s16 *n){ /* what the animals need in every zone, wherever they are */
 s16 i,z;for(i=0;i<10;i++){const struct thing *t=things+i;if(t->kind)for(z=(t->y-sway[t->kind])>>4;z<=(t->y+sway[t->kind]+15)>>4;z++)n[z]+=clocks[t->kind];}
}
static struct thing *place(u8 kind,s16 x,s16 ty,s16 move){s16 i,z,n[13];memset(n,0,sizeof(n));load(n);for(z=(ty-sway[kind])>>4;z<=(ty+sway[kind]+15)>>4;z++)if(n[z]+clocks[kind]>spare[z])return 0;for(i=0;i<10;i++)if(!things[i].kind){struct thing *t=things+i;t->kind=kind;t->age=rnd(64);t->x=x<<4;t->y=ty;t->move=move;return t;}return 0;}
static void arc(s16 x,s16 top,s16 n){s16 i;for(i=0;i<n;i++){s16 k=2*i-n+1;place(FLY,x+k*7,top+(top<130?k*k*2:0),0);}} /* low ones fly in a row, above the zone where the animals stand */
static void spawn(void){
 struct thing *t=(void*)1;u16 r=rnd(100),hard=way>>16;if(hard>4)hard=4;wait=78-hard*7+rnd(40);
 if(r<10){t=place(ROCK,172,160,0);if(t&&rnd(2))arc(178,110,3);}else if(r<26){t=place(HEDGEHOG,172,160,5+hard);if(t&&rnd(2))arc(170,108,3);}else if(r<48){t=place(BRAMBLE,172,161,0);if(t)arc(180,112,3);}
 else if(r<62){t=place(CROW,172,152,13+hard*2);}else if(r<76){t=place(CROW,172,113+rnd(11),12);arc(190,143,3);}
 else if(r<92){s16 i;for(i=0;i<4;i++)place(FLY,172+i*13,138-((SIN(i*40)*26)>>8),0);}
 else if(lives<4+stat[0])place(HEART,172,120,0);else arc(176,120,4);
 if(!t)wait=12; /* no room for another animal yet, try again soon */
}
/* ---- story: rival fox, dialogue box, Omukade */
static const char *const talkA[]={"KIN: THE CEDARS KNOW YOUR NAME.","KIN: THE PEARL LIES IN PIECES.","KIN: SOMETHING CRAWLS AHEAD. BE SWIFT."},
 *const talkB[]={"OMUKADE STIRS IN THE CEDARS...","STOMP HER BACK ON STOMP NOW!"},*const talkC[]={"OMUKADE FALLS. THE GATE OPENS."},
 *const talkD[]={"KAPPA NO O: NONE PASS MY MARSH!","KIN: BOW WHEN HE NODS.","TAP RIGHT TWICE TO STRIKE THE WAVE."},*const talkE[]={"HE BOWS: ZENKO MASK. JUMP TWICE!","THE MASK AWAKENS."};
static u8 route,kap,khp,bowed,oldstick;static s16 wx;
static const char *const *talk;static u8 lines,line,met,boss,hp,stomp;static u16 age;static s16 rx,bx;
static void say(const char *const *t,u8 n){talk=t;lines=n;line=0;age=0;}
static void dialogue(void){ /* the box opens from the middle, then the words are typed */
 s16 i,w;const char *p=talk[line];age++;
 if(age<=20){for(i=0;i<40;i++)HUD[i]=glyphs[(ABS(i*2-39)<age*2?'=':' ')-32];}
 else{w=(age-20)>>1;for(i=0;i<40;i++){u8 c=' ';if(*p&&i<w)c=*p++;HUD[i]=glyphs[c-32];}}
 if(fire&&!oldfire&&age>30){if(++line<lines)age=20;else{talk=0;panel();}}
}
static void bite(void){if(!hurt&&!god&&!movie){hurt=100+20*stat[1];effect(3,26);lives--;panel();if(!lives){state=OVER;timer=0;panel();}}}
static void enterTemple(void);
#include "ridge.h"
static const char *const talkF[]={"TWO GATES STAND BEFORE YOU.","PULL UP: LIGHT.  PULL DOWN: SHADOW."},
 *const talkG[]={"NURE-ONNA RISES FROM THE BLACK WATER.","STOMP HER WHEN HER EYES GLOW!"},*const talkH[]={"JAKO MASK: HOLD DOWN TO FADE.","THE MASK AWAKENS."};
static s16 nx;
static void nurefight(void){
 s16 feet=FLOOR+(y>>4),ph=timer&255;u8 glow=ph>90&&ph<200;
 wait=60;nx=ph<128?110-(ph*5>>3):110-((255-ph)*5>>3);
 if(nx+14>FOXX+7&&nx<FOXX+25&&feet>=146){if(!ground&&vy>0&&glow){jumpAge=99;vy=-60;hurt=30;effect(2,14);if(!--khp){kap=2;enterPass();grant(WETLANDS,JAKO);tails=tailCount(profile);say(talkH,2);}}else if(feet>=160)bite();}
}
static u8 tapWindow,rightHeld,strike,turnTime,wave,choice;
static u8 arena(void){return state==RUN&&route==1&&kap==1;}
static void strikeInput(void){
 u8 r=stick&8;
 if(strike)strike--;

 if(r&&!rightHeld&&ground){
  if(tapWindow){strike=24;tapWindow=0;effect(1,8);}
  else tapWindow=16;
 }else if(tapWindow)tapWindow--;
 rightHeld=r;
}
static void weakenKappa(void){
 effect(4,24);panel();
 if(!--khp){
  kap=2;enterPass();
  grant(WETLANDS,ZENKO);tails=tailCount(profile);say(talkE,2);
 }
}
#include "crossing.h"
static void kappafight(void){
 u8 down=stick&2;
 if(!route){if(chapter==2&&(way>>8)>=120){wait=60;
   if(!talk&&!bowed){bowed=1;say(talkF,2);}
   else if(!talk){put(HUD,(timer&16)?"   UP = LIGHT        DOWN = SHADOW    ":"                                        ");if(stick&3){route=(stick&1)?1:2;profile.visited|=route==1?REEDS:MARSH;target=route==1?3:1;fade=1;bowed=0;effect(4,24);panel();}}}
  return;}
 if(chapter==2&&!kap&&(way>>8)>=122&&(way>>8)<160){crossingTick();return;}
 if(route==2){if(!kap){if((way>>8)>=160){kap=1;khp=3;memset(things,0,sizeof(things));say(talkG,2);target=1;fade=1;}}else if(kap==1)nurefight();return;}
 if(!kap){if(chapter==2&&(way>>8)>=160){kap=1;khp=3;wx=-99;wave=choice=strike=turnTime=tapWindow=0;ground=1;y=vy=0;rightHeld=stick&8;memset(things,0,sizeof(things));say(talkD,3);}return;}
 if(kap!=1)return;
 wait=60;
 if(turnTime){
  turnTime--;
  if(strike)strike--;
  if(wave)wx=choice==2&&turnTime<12?104-turnTime*3:104-(24-turnTime)*3;
  if(turnTime)return;
  wx=-99;strike=0;
  if(choice==(wave?2:1))weakenKappa();
  else if(choice!=3){hurt=0;bite();}
  if(kap!=1||state!=RUN)return;
  wave^=1;choice=0;rightHeld=stick&8;panel();
  return;
 }
 strikeInput();
 put(HUD,"                                        ");
 put(HUD,wave?"WAVE":"BOW");number(HUD+5,khp,1);
 put(HUD+7,tapWindow?"RIGHT AGAIN!":"DOWN BOW  RR HIT  FIRE DODGE");
 wx=wave?98:-99;
 if(fire&&!oldfire)choice=3;
 else if(down&&!oldstick)choice=1;
 else if(strike)choice=2;
 if(choice){
  tapWindow=0;turnTime=24;
  put(HUD,"                                        ");
  put(HUD,choice==3?"DODGE":choice==(wave?2:1)?(wave?"WAVE RETURNED!":"KAPPA BOWS BACK!"):"COUNTER!");
 }
}
static const char *const talkI[]={"THE KOMAINU WAKE FROM STONE.","LEAP HIGH AND LET THEM COLLIDE!"},
 *const talkJ[]={"THE LIONS FALL. ZENKO SHINES.","THE TRAVELLER'S ROAD GOES ON..."};
static u8 lion,lhp,dbl,fadeleft;static s16 ld;
static void bossBar(u8,const char *);
#include "temple.h"
#include "yomi.h"
static void bossBar(u8 skullFight,const char *cue){
 u8 life=skullFight?lhp:hp,i;
 put(HUD,skullFight?" SKULL    HP ...    LIFE 0              ":" OMUKADE  HP .....  LIFE 0              ");
 for(i=0;i<life;i++)HUD[13+i]=glyphs['*'-32];
 number(HUD+25,lives,1);put(HUD+27,cue);
}
static void story(void){
 u16 d=way>>8;
 if(!met&&d>=20){met=1;rx=172;age=0;}
 if(met==1){wait=60;age++;if(age<500){if(rx>100)rx--;}else rx+=2;
  if(rx<=110&&age<500){if(!(age&31))put(HUD,(age&32)?"        *** PULL DOWN TO TALK ***       ":"            PULL DOWN TO TALK           ");if(stick&2){met=2;say(talkA,3);}}
  if(rx>172){met=2;panel();}}
 if(met==2&&!boss&&d>=70){met=3;boss=1;hp=5;stomp=0;bx=200;memset(things,0,sizeof(things));say(talkB,2);if(phase){target=0;fade=1;}}
 if(boss){s16 feet=FLOOR+(y>>4),i,on=0;if(stomp)stomp--;wait=60;bx-=2;if(bx<-44)bx=200;
  for(i=0;i<4;i++){s16 x=bx+i*10;if(x+10>FOXX+7&&x<FOXX+25)on=1;}
  if(on&&feet>=164){if(!ground&&vy>0&&(timer&64)){jumpAge=99;vy=-60;hurt=30;stomp=26;effect(2,14);if(!--hp){boss=0;chapter=2;grant(CEDARS,0);tails=tailCount(profile)+(movie&&wind);say(talkC,1);}}
   else bite();}
  if(boss&&!talk&&state==RUN)bossBar(0,stomp?"HIT! -1 HP":(timer&64)?"STOMP NOW!":"ARMORED");}
 kappafight();wanttrack=boss||kap==1||lion==1;
 if(!boss&&kap==1&&route==2&&!talk&&(timer&255)==200){if(rnd(2))place(ROCK,172,160,4);else place(CROW,172,152,12);}oldstick=stick&2;
}
/* Only override abilities. Route and tail count drive story progression. */
static u8 abilities(void){
 return inventory();
}
static char password[9];static u8 retryCode;
static u8 pos,bad;
static void start(void);
#include "inari.h"
#include "steps.h"
static void showCode(void){
 put(HUD,"                                        ");
 put(HUD,"CODE ");put(HUD+5,password);
 put(HUD+15,"UP/DN EDIT  FIRE LOAD");
 put(HUD+37,"*");number(HUD+38,pos+1,1);
}
static void editCode(u8 hit){
 u8 k=0;
 if(bad){
  if(hit&5)bad=1;
  else if(hit&10)bad=2;
  if(fire&&!oldfire){
   if(bad==2){bad=menu=0;mainMenu();return;}
   bad=0;showCode();return;
  }
  goto invalidCode;
 }
 if(hit==4&&!pos){menu=0;timer=0;panel();return;}
 if(hit==4)pos--;
 if(hit==8)pos=(pos+1)&7;
 if(hit&3){
  while(k<31&&alphabet[k]!=password[pos])k++;
  password[pos]=alphabet[(k+(hit==1?1:31))&31];bad=0;
 }
 if(fire&&!oldfire){
  if(decodeProfile(password,&profile)){
   loading=1;menu=0;start();return;
  }
  bad=1;effect(3,8);
invalidCode:
  put(HUD,bad==1?" INVALID CODE   *RETRY    MENU    FIRE  "
                :" INVALID CODE    RETRY   *MENU    FIRE  ");
  return;
 }
 showCode();
 if(timer&16)HUD[5+pos]=glyphs[0];
}
static void playMovie(void){loading=0;movie=1;menu=0;start();}
static void credits(void){put(HUD,"   ZBYSO AND GAABA 2026     FIRE BACK   ");}
static void cheats(void){
 if(*(volatile u8*)(LISTS+0x8eb)==0x91&&timer>=90){*(volatile u8*)(LISTS+0x8eb)=0;playMovie();return;}
 static const u8 code[]={1,1,1,2,2,2};
 static const char *const names[]={"ROAD","CENTIPEDE","TORII","PAGODA","MOUNTAINS","RUINS","TEMPLES","YOMI","INARI","STEPS"};
 static const char *const masks[]={"STORY","ZENKO (DOUBLE JUMP)","JAKO (HOLD DOWN)","BOTH"};
 u8 st=stick&15,hit=st&~prev;prev=st;
 if(menu==2){editCode(hit);return;}
 if(menu==3){
  if(hit==4||(fire&&!oldfire)){menu=0;mainMenu();return;}
  credits();
  return;
 }
 if(!menu){
  u8 last=unlocked?3:2;
  if(hit&&!unlocked){
   if(st==code[codePos])codePos++;
   else codePos=st==1?(codePos==3?3:1):0;
   if(codePos==6){unlocked=1;codePos=0;mainChoice=3;effect(4,24);mainMenu();return;}
  }
  if(hit==1)mainChoice=mainChoice?mainChoice-1:last;
  if(hit==2||hit==8)mainChoice=mainChoice==last?0:mainChoice+1;
  if(hit==4&&!fire)mainChoice=1;
  if((fire&&!oldfire)||(hit==4&&!fire)){
   codePos=0;
   if(!mainChoice){start();return;}
   if(mainChoice==1){pos=bad=0;menu=2;if(!retryCode)memcpy(password,"AAAAAAAA",9);showCode();return;}
   if(mainChoice==2){menu=3;credits();return;}
   menu=1;item=0;
  }else mainMenu();
  return;
 }else{
  if(hit==4){menu=0;mainChoice=0;mainMenu();return;}
  if(hit==1)item=item?item-1:4;
  if(hit==2)item=item==4?0:item+1;
  if(fire&&!oldfire){
   effect(2,8);
   if(item==0)god^=1;
   else if(item==1)maskOverride=(maskOverride+1)&3;
   else if(item==2)warp=warp==9?0:warp+1;
   else if(item==3){playMovie();return;}
   else{menu=0;mainChoice=0;timer=0;panel();return;}
  }
 }
 put(HUD,"                                        ");
 put(HUD," CHEAT * ");
 if(item==0)put(HUD+9,god?"GOD MODE: ON":"GOD MODE: OFF");
 else if(item==1){put(HUD+9,"MASK: ");put(HUD+15,masks[maskOverride]);}
 else if(item==2){put(HUD+9,"START AT: ");put(HUD+19,names[warp]);}
 else if(item==3)put(HUD+9,"MOVIE GAME - FIRE TO PLAY");
 else put(HUD+9,"BACK TO MAIN MENU");
}
static void start(void){TRACE(2);u8 skip=loading||movie?0:warp;
 crossing=passed=0;stair=skip==8?4:0;retryCode=0;mainChoice=lastAct=ending=underGate=pit=lap=screenEnd=active=prevDir=dash=dashed=high=wind=shards=drain=0;energy=100;
 if(!loading)memset(&profile,0,sizeof(profile));
 memset(stat,0,sizeof(stat));upgrade=jumpAge=0;loading=0;chapter=1;codePos=0;timer=0;
 talk=0;lion=dbl=0;fadeleft=60;met=boss=kap=bowed=0;route=0;TRACE(3);tails=tailCount(profile);TRACE(4);memset(things,0,sizeof(things));state=RUN;lives=3;flies=0;way=0;y=0;vy=0;ground=1;hurt=60;wait=50;speed=20;if(phase){target=0;fade=1;}else{target=0;fade=0;light(0);}panel();
 if(skip>=7){met=3;kap=2;route=1;chapter=5;underGate=skip==7;award(&profile,15,0);tails=5;profile.visited=RUINS;hurt=0;}
 if(skip==4){met=3;kap=2;route=1;award(&profile,CEDARS|WETLANDS,0);tails=3;way=180UL<<8;enterPass();}
 if(skip==1){met=2;way=65L<<8;}if(skip==2){met=3;chapter=2;award(&profile,CEDARS,0);tails=2;way=115L<<8;}if(skip==3||skip==5||skip==6){
  met=3;kap=2;route=1;award(&profile,CEDARS|WETLANDS|MOUNTAINS,ZENKO);tails=4;way=210UL<<8;enterTemple();
  if(skip!=6){act=4;temple=skip==3?1:2;profile.visited|=temple==1?PAGODA:RUINS;phase=target=temple==1?2:0;fade=0;light(0);}
 }
 TRACE(5);active=inventory()&ZENKO?ZENKO:inventory()&TENGU?TENGU:inventory()&JAKO;
 panel();effect(4,20);TRACE(6);}
static void leaf(struct mote *m){m->x=rnd(170)<<4;m->y=(8+rnd(30))<<4;m->age=rnd(256);m->kind=rnd(4);}
static void chooseStat(void){
 static const char *const labels[]={"HEART +1 LIFE","GUARD +20 TICKS","LEAP HOLD FIRE"};
 u8 hit=stick&~lastDir;lastDir=stick;
 if(hit&5)selected=selected?selected-1:2;
 if(hit&10)selected=selected==2?0:selected+1;
 if(fire&&!oldfire){
  stat[selected]++;if(!selected)lives++;
  upgrade=0;effect(4,20);panel();return;
 }
 put(HUD,"LEVEL UP   -                  +  FIRE   ");
 put(HUD+13,labels[selected]);number(HUD+28,stat[selected],1);
}
/* Wind bridge runs from PATH 40 to 56. Scenery and collision use the same origin. */
static s16 bridgeX(void){return 48+640-(s16)(way>>4);}
static u8 bridge(void){return chapter==1&&!boss&&(movie||profile.cycles)&&way>=(32UL<<8)&&way<(61UL<<8);}
static void pearl(void){
 u8 rising=stick&~prevDir,owned=inventory();prevDir=stick;
 if(arena()||kap==1||(!route&&chapter==2&&(way>>8)>=120))return;
 if(!active&&owned)active=owned&1?1:owned&4?4:2;
 if((rising&1)&&owned){
  do{active=active==ZENKO?TENGU:active==TENGU?JAKO:ZENKO;}while(!(owned&active));
  effect(2,7);
 }
 if(ground)dashed=0;
 if(dash)dash--;
 if(!ground&&active==TENGU&&(rising&8)&&!dashed&&energy>=8){
  dash=10;dashed=1;energy-=8;vy=0;effect(1,10);
 }
 if(phase==1&&energy){
  drain+=active==ZENKO?7:active==TENGU?12:10;
  if(drain>=300){drain-=300;energy--;}
 }
 if(!boss&&met!=1)meter();
}
static void tick(void){
 s16 i;struct thing *t;timer++;
 if(state==OVER){
  if(fire&&!oldfire){
   state=TITLE;menu=mainChoice=codePos=0;prev=stick;timer=0;
   boss=kap=lion=0;hurt=0;ground=1;y=vy=0;talk=0;
   memset(things,0,sizeof(things));panel();
  }
  return;
 }
 if(state==TITLE){cheats();if(state==RUN)return;}
 if(state!=RUN)wanttrack=0;
 if(state==RUN&&screenEnd){
  if(fire&&!oldfire){state=TITLE;movie=screenEnd=0;timer=0;panel();}
  return;
 }
 if(state==RUN&&talk){
  dialogue();if(chapter==3||chapter==5)prevDir=stick;
  if(!talk&&movie&&chapter==2){
   screenEnd=1;upgrade=0;wanttrack=0;hurt=0;ground=1;y=vy=0;
   put(HUD,"     THE DUSK   *   HAPPY 2027!         ");
  }
  return;
 }
 if(state==RUN&&upgrade){chooseStat();return;}
 if(state==RUN&&chapter==3){ridgeTick();return;}
 if(state==RUN&&chapter==5){if(underGate)pitTick();else if(stair<4)stairTick();else inariTick();return;}
 if(state==RUN&&chapter==4){templeTick();return;}
 if(state==RUN){
  s16 oldY=y;pearl();
  s16 want=arena()?20:20+((stick&8)?11:0)-((stick&4)?8:0)+(way>>15>6?6:way>>15);if(active==ZENKO)want-=1;else if(active==JAKO&&phase==3)want=want*17/20;if(speed<want&&!(timer&1))speed++;else if(speed>want&&!(timer&1))speed--;
  if(ground)dbl=0;if(!arena()&&fire&&!oldfire&&ground){jumpAge=0;vy=-70;ground=0;effect(1,14);}else if(!arena()&&fire&&!oldfire&&(active==ZENKO)&&!dbl){jumpAge=99;vy=-60;dbl=1;effect(1,14);}if(!ground&&!dash){if(++jumpAge==7&&fire&&vy<0)vy-=stat[2]*3;vy+=vy<0&&fire?3:vy<0?6:4;if(vy>72)vy=72;y+=vy;if(y>=0){y=0;vy=0;ground=1;}}
  if(!arena())way+=speed+(dash?48:0);
  if(high&&(!bridge()||bridgeX()<-199)){high=0;if(ground)ground=0;}
  if(bridge()&&bridgeX()<=56&&bridgeX()>=-199&&oldY<=-512&&y>=-512&&vy>=0&&dbl&&dashed){
   high=1;y=-512;vy=0;ground=1;
  }
  if(high&&ground)y=-512;
  if(high&&!wind&&(way>>8)>=50){
   wind=1;energy=100;
   if(movie)tails=2;else if(secret(&profile,SKY_WIND))tails=tailCount(profile);
   effect(4,24);panel();
  }
  if(bridge()&&!talk){
   if(high)put(HUD+12,wind?"WIND TAIL      ":"WIND SHRINE    ");
   else put(HUD+12,"JUMP X2 UP R   ");
  }else if(chapter==1&&!boss&&(way>>8)==61)panel();
  if(!arena()&&!(timer&15))number(HUD+36,(u16)(way>>8),4);if(hurt)hurt--;if(!arena()&&(active==JAKO)){if((stick&2)&&fadeleft){fadeleft--;if(hurt<8)hurt=(timer&2)?6:2;}else if(!(stick&2)&&fadeleft<60&&!(timer&3))fadeleft++;}story();if(wait)wait--;else spawn();
  if(!fade&&!boss&&!(chapter==2&&route)&&((way>>16)&3)!=phase){target=(way>>16)&3;fade=1;}
 }else{speed=speed>14?speed-1:14;way+=speed;}
 if(!arena())stride+=speed+(dash?48:0);
 for(i=0,t=things;i<10;i++,t++){
  s16 x,top,fx1=FOXX+7,fx2=FOXX+25,feet=FLOOR+(y>>4),w,h;if(!t->kind)continue;t->age++;t->x-=speed+t->move+(dash?48:0);x=t->x>>4;if(x<-20){t->kind=NONE;continue;}
  if(state!=RUN)continue;w=t->kind==CROW?14:t->kind==FLY?4:t->kind==HEART?8:t->kind==BRAMBLE?15:t->kind==ROCK?10:11;h=t->kind==FLY?14:t->kind==CROW?9:13;top=t->y+(t->kind==CROW?4:3);
  if(t->kind==FLY&&active==TENGU&&ABS(x-54)<32&&ABS(top-feet+10)<40){
   t->x+=(54-x)*3;t->y+=(feet-10-top)/4;
  }
  if(x+w-2<fx1||x+2>fx2||feet<top+2||feet-19>top+h)continue;
  if(t->kind==FLY){t->kind=NONE;if(flies<999)flies++;energy=energy>88?100:energy+12;if(shards<5&&flies%3==0)shards++;effect(2,8);number(HUD+10,flies,3);if(flies%50==0&&lives<4+stat[0]){lives++;effect(4,24);panel();}}
  else if(t->kind==HEART){t->kind=NONE;if(lives<4+stat[0])lives++;effect(4,24);panel();}
  else if(!hurt&&!god&&!movie){hurt=100+20*stat[1];effect(3,26);lives--;speed=10;panel();if(!lives){state=OVER;timer=0;if(flies>best)best=flies;if((u16)(way>>8)>bestway)bestway=way>>8;panel();}}
 }
 for(i=0;i<6;i++){struct mote *m=leaves+i;m->age++;m->x-=speed+6+(SIN(m->age*3)>>5);m->y+=5+(SIN(m->age*2+i*40)>>6);if(m->x<-64||m->y>168*16){leaf(m);m->x=(150+rnd(60))<<4;}}
 for(i=0;i<5;i++){struct mote *m=flock+i;m->age++;m->x-=(speed>>2)+4;if(m->x<-200)m->x+=3600+(i?0:rnd(400));}
 for(i=0;i<7;i++){struct mote *m=glows+i;m->age++;m->x-=(speed*13>>4)-(SIN(m->age+i*50)>>6);m->y+=SIN(m->age*2+i*30)>>7;if(m->x<-64){m->x+=2700+rnd(300);m->y=(118+rnd(26))<<4;}}
 if(fade&&!(timer&15)){light(fade);if(++fade>16){fade=0;phase=target;}}
}
/* Fragments of the old city: their bases stay on one horizon. */
static void skyline(const u16 *tiles,u16 scroll,u8 salt){
 s16 j,k;
 for(j=-1;j<4;j++){
  u8 q=scatter[(u8)((scroll>>6)+salt+j)];
  s16 x=j*64-(scroll&63)+(q&31),drop=(q>>5)%3;
  if(x<=-32||x>=160)continue;
  for(k=drop;k<4;k++)obj(6+k,tiles[k-drop],8,3,x);
 }
}
#include "temple_draw.h"
#include "yomi_draw.h"
static void draw(void){
 u8 *base=SET(back);u16 cells=way>>4,anim=stride>>6;s16 i,n,z;for(z=0;z<13;z++){cursor[z]=ZONE(back,z);cost[z]=26;}
 if(state==RUN&&(chapter==4||chapter==5)){
  memset(hold,0,sizeof(hold));if(chapter==5&&underGate)pitDraw();else templeDraw();
  for(z=0;z<13;z++)cursor[z][1]=0;
  *(u16*)(LISTS+0x8e0)=lost;return;
 }
 u8 wet=state==RUN&&chapter==2&&route&&kap!=2?route:0;
 u8 mountain=state==RUN&&chapter==3;
 s16 fxpos=mountain?px:FOXX;
 scenery[back]=mountain?2+pass:wet;scoreRequest=mountain&&pass?2+pass:wet;
 page[back]=(mountain||boss||lion==1||wet)?0x86:0x85;
 for(i=0;i<3;i++)obj(i,moon[i],6,7,112-(SIN(way>>12)>>5));
 if(!mountain&&(phase==1||target==1))for(i=0;i<9;i++)if((SIN(timer+i*37)>>5)>-3)obj(i%3,firefly[2]+(((i*5+3)&7)<<8),1,7,(i*53+11)%156);
 layer(0,cloudA,2,64,(way>>7)+(timer>>4),0);layer(2,cloudB,1,64,(way>>6)+(timer>>3),0);
 for(i=0;i<5;i++){struct mote *m=flock+i;if(state!=TITLE&&!mountain)shape(bird[(m->age>>3)+i&3],2,2,m->x>>4,22+(i>2?(i-2)*7:i*7)+(SIN(m->age)>>6));}
 layer(3,peaks,3,128,cells*5>>4,1);vista(5,forest,3,cells*9>>4,2);if(mountain)layer(6,hill,4,32,timer>>5,3);else if(!wet)vista(7,meadow,boss?3:4,cells*13>>4,3);
 else{
  s16 x,j;
  /* Split the reflections into three independently moving strips. */
  for(j=0;j<3;j++)layer(7+j,water+j,1,32,((cells*(10+j))>>4)+(SIN((timer>>1)+j*57)>>6),3);
  for(n=-1;n<=1;n++){
   u8 key=(cells>>8)+n+wet*31;
   x=n*256+58+(scatter[key]>>2)-(cells&255);
   if(x>-32&&x<160)for(j=0;j<(wet==2?6:3);j++)obj((wet==2?4:7)+j,wet==2?willow[j]:reed[j],8,4,x);
  }
  if(wet==2){

   for(j=0;j<3;j++){
    s16 mx=160-((timer/3+j*83)%248);
    if(mx>-64&&mx<160&&cost[6]+56+37<=most[6])obj(6,mist[0],16,3,mx);
   }
  }
 }
 /* Full 120-pixel title in front of peaks, behind passing trees. */
 if(state==TITLE)for(i=0;i<2;i++)obj(3+i,logo[i],30,7,20);
 if(!mountain&&!wet&&!boss&&lion!=1)for(n=-1;n<=1;n++){
  u8 key=(cells>>8)+n,kind=scatter[key];
  s16 x=n*256+30+(kind>>1)-(cells&255);
  if(x>-40&&x<160)for(z=0;z<11;z++){
   const u8 *q=kind&1?trimB[z]:trimA[z];
   obj(z,((kind&1)?treeB[z]:treeA[z])+q[0],q[1],4,x+q[0]*4);
  }
 }
 memset(hold,0,sizeof(hold));load(hold);for(z=(FLOOR-30+(y>>4))>>4,i=0;i<3&&z+i<13;i++)hold[z+i]+=37;hold[10]+=147;
 if(state==RUN&&met==1)for(i=9;i<12;i++)hold[i]+=23; /* the rival fox comes after the decorations, she needs her share too */
 if(wet==2&&!kap&&crossing&&crossing<=3){
  s16 xx=crossX()+12;
  for(i=0;i<3;i++){
   s16 xw=xx+(i-1)*32;
   for(s16 jw=0;jw<2;jw++)extra(rival[(i+(timer>>3))%6][jw],5,i==1?7:6,xw,128+jw*16);
  }
  extra(heart[0],2,5,xx,113);
  for(i=0;i<15;i++)extra(firefly[2],1,7,((u16)(i*37-(timer>>2)))%155,26+(((u16)(i*31+timer*2))%96));
 }
 if(!mountain)for(i=0;i<7;i++){struct mote *m=glows+i;if(phase==2||phase==3){if(i<3&&!extra(butterfly[(m->age>>2)&1],1,i&1?0:5,m->x>>4,(m->y>>4)-8))m->x=-64;}else{s16 k=SIN(m->age*3)>>6;if(k>-3&&!extra(firefly[k>1?0:k>-1?1:2],1,7,m->x>>4,(m->y>>4)-8))m->x=-64;}}
 if(wet==1){
  if(crossing&&crossing<=3&&!kap){
   s16 gap=crossX();
   for(s16 xdock=-4;xdock<=7;xdock++){s16 xx=gap+32*xdock;if(xx> -32&&xx<160)obj(10,xdock?dock[0]:water[2],8,xdock?4:3,xx);}
  }else layer(10,dock,1,8,cells,4);
  layer(11,groundstrip+1,2,64,cells,4);
 }else layer(10,groundstrip,3,64,cells,4);
 for(i=0;i<10;i++){const struct thing *t=things+i;s16 x=t->x>>4;switch(t->kind){case HEDGEHOG:shape(hedgehog[(t->age>>3)&1],3,6,x,t->y);break;case BRAMBLE:shape(bramble[0],4,6,x,t->y);break;case CROW:shape(crow[(t->age>>2)&3],4,6,x,t->y+(SIN(t->age*3)>>7));break;case FLY:shape(firefly[(t->age>>3)&1],1,7,x,t->y);break;case ROCK:shape(rock[0],3,6,x,t->y);break;case HEART:shape(heart[0],2,5,x,t->y+(SIN(t->age*4)>>6));break;}}
 if(state==RUN&&bridge()){
  s16 x=bridgeX();
  for(i=0;i<8;i++,x+=32)if(x>-32&&x<160&&cost[8]+32+37<=most[8])
   obj(8,groundstrip[0],8,7,x);
  x=bridgeX()+160;
  if(!wind&&x>=0&&x<160)extra(heart[0],2,7,x,108);
 }
 if(mountain){
  if(pass==2){
   for(i=0;i<5;i++)obj(5+i,bamboo[i],5,4,6);
  }
  if(scene<5){
   for(i=0;i<2;i++)shape(rival[(timer>>4)%6][i],5,pass==1?5:7,99,145+i*16);
   if(!pass)for(i=0;i<3;i++)obj(7+i,torii[0][i],4,5,72);
   else if(pass==1)obj(8,lamp[0],3,7,85);
   else shape(firefly[0],1,7,89,137);
  }else if(pass==1){
   for(i=0;i<3;i++)obj(4+i,tengu[i],8,5,118);
   for(i=0;i<3;i++)obj(9-i*2,lamp[0],3,i==stage?7:4,i==1?33:66);
  }else{
   for(i=0;i<3;i++)obj(4+i,snow[i],5,7,128);
   if(!talk&&scene==5)shape(firefly[0],1,7,sparkX()-2,fall);
  }
 }
 if(state==RUN&&met==1){s16 f=divu(anim,6)>>16;/* lines 144 and 160 are borders of zones: one line lower she would be paid for twice and push out the legs of the fox */shape(rival[f][0],5,6,rx,FLOOR-31);shape(rival[f][1],5,6,rx,FLOOR-15);if(rx<=110&&(timer&16))shape(heart[0],2,5,rx+8,132);}
 
 if(state==RUN&&boss){u8 pal=stomp>16?7:(timer&64)?5:6;for(i=3;i>0;i--)shape(oseg[((timer>>3)+i)&1],3,pal,bx+i*10,160);for(i=0;i<2;i++)shape(ohead[i],4,pal,bx-4,FLOOR-31+i*16);}
 if(state==RUN&&chapter==2&&!route&&(way>>8)>=120)for(i=0;i<3;i++){shape(torii[0][i],4,5,100,128+i*16);}
 if(state==RUN&&kap==1&&route==2){s16 g=(timer&255)>90&&(timer&255)<200;for(i=0;i<2;i++)shape(nure[g][i],4,g?5:6,nx,FLOOR-30+i*16);}
 if(state==RUN&&kap==1&&route==1){s16 b=!wave;shape(kappa[b][0],4,6,104,FLOOR-30);shape(kappa[b][1],4,6,104,FLOOR-14);if(strike&&ground)shape(firefly[2],1,7,FOXX+26+(strike>12?24-strike:strike),162);if(wx>-20&&wx<104)shape(firefly[0],1,3,wx,162);}
 if(mountain&&pass==2)for(i=0;i<12;i++)extra(firefly[2],1,7,(i*47+(timer>>2))%156,42+((i*37+timer)%110));
 if(!(hurt&&(hurt&4))){s16 f=!ground?(vy<0?6:7):arena()?(strike?6:0):divu(anim,6)>>16,top=FLOOR-30+(y>>4);if(arena()&&turnTime){s16 arc=turnTime<12?turnTime:24-turnTime;if(choice==3)top-=arc*2;else if(choice==1)top+=arc>>2;}/* Reserve both body strips before decorating. Draw plumes behind the body. */
  if(state==RUN&&tails>1){
   s16 z0=top>>4;memset(hold,0,sizeof(hold));
   hold[z0]+=29;hold[z0+1]+=37;if((top&15)&&z0+2<13)hold[z0+2]+=29;
   for(i=0;i<tails-1;i++){
    s16 j=i&3;
    extra(tailpic[j],3,5,fxpos-3-(i>=4?1:0),top+rump[f]-anchor[j]+spread[i]);
   }
  }
  shape(fox[f][0],7,5,fxpos,top);if(top&15)cost[(top>>4)+1]-=21;
  shape(fox[f][1],7,5,fxpos,top+16);}
 memset(hold,0,sizeof(hold));
 if(state==RUN&&energy&&!screenEnd){
  s16 cy=FLOOR+(y>>4)-22,radius=24+8*shards;
  extra(firefly[(timer>>3)&1],1,7,fxpos+25,cy-12+(SIN(timer*4)>>7));
  if(phase==1||dash)for(i=0;i<6;i++){
   s16 a=timer+i*43;
   extra(firefly[2],1,7,fxpos+12+(muls(SIN(a),radius)>>9),cy+(muls(SIN(a+64),radius)>>8));
  }
 }
 hold[11]=hold[12]=76;
 for(i=0;i<6;i++){struct mote *m=leaves+i;if(!extra(leafs[(m->age>>4)+m->kind&3],1,i&1?5:0,m->x>>4,m->y>>4))m->x=-64;}
 {u16 nearX=cells+(cells>>1);
  for(n=-1;n<=2;n++){
   u8 v=scatter[(u8)((nearX>>7)+n+101)];
   s16 x=n*128+14+(v>>2)-(nearX&127);
   if(v>58&&x>-40&&x<160)for(z=0;z<2;z++)obj(11+z,fern[z],10,2,x);
  }
 }
 for(z=0;z<13;z++)cursor[z][1]=0;
 *(u16*)(LISTS+0x8e0)=lost; /* for the tests: animals that did not fit, always zero */
}
static void advanceGame(u16 n){
 while(n--){
  u8 before=state;TRACE(1);tick();oldfire=fire;if(before==TITLE&&state==RUN)break;
  if(before==RUN&&state==OVER){
   wanttrack=0;retryCode=1;encodeProfile(profile,password);
   put(HUD," GAME OVER   CODE           FIRE MENU   ");put(HUD+18,password);
   break;
  }
 }
 (*(volatile u8*)(LISTS+0x8e7))++;TRACE(7);
}
/* ---- interrupts */
#ifdef DUSK_TIA
#include "ambience.h"
#endif
void vblank(void){
 frames++;*(volatile u8*)(LISTS+0x8e5)=frames;if(flip){u16 a=VIEW(SET(flip-1));CON(0x2c)=a>>8;CON(0x30)=a;REG(10)=page[flip-1];shown=scenery[flip-1];flip=0;paint();}*(volatile u8*)(LISTS+0x8e6)=1;music();*(volatile u8*)(LISTS+0x8e6)=2;sounds();*(volatile u8*)(LISTS+0x8e6)=0;
#ifdef DUSK_TIA
 ambience(shown,state!=RUN||paused||talk||upgrade||screenEnd||(chapter!=3&&(wanttrack||track)));
#endif
 {u8 s=~CON(0x280);stick=s>>4;fire=!(CON(0x0c)&0x80);}{u8 b=~CON(0x282),p=b&8;if(p&&!oldpause&&state==RUN)paused^=1;oldpause=p;if(b&1&&state!=TITLE){state=TITLE;movie=screenEnd=0;paused=0;menu=0;memset(things,0,sizeof(things));panel();}}
}
static u8 *entry(u8 *d,u8 flags,u16 at){*d++=flags;*d++=at>>8;*d++=at;return d;}
static u8 savedHud[40],showing;
static void pausePanel(void){
 if(paused&&!showing){
  char code[9];memcpy(savedHud,HUD,40);showing=1;
  if(movie){put(HUD,"  MOVIE GAME   *   THE CEDAR FOREST     ");return;}
  encodeProfile(profile,code);
  put(HUD,"PAUSE  CODE          MASK ---  TAIL 0   ");
  put(HUD+12,code);
  if(profile.masks&ZENKO)put(HUD+26,"Z");
  if(profile.masks&JAKO)put(HUD+27,"J");
  if(profile.masks&TENGU)put(HUD+28,"T");
  number(HUD+36,tails,1);
 }else if(!paused&&showing){
  if(state==RUN)memcpy(HUD,savedHud,40);
  showing=0;
 }
}
int main(void){
 s16 i,b,z;u16 last;memset(LISTS,0,0x1000);memset(SET(1),0,0x800);
 for(b=0;b<2;b++){u8 *d=SET(b);d=entry(d,7,VIEW(LISTS+0x8f0));for(z=0;z<13;z++)d=entry(d,z?0x4f:0xcf,VIEW(ZONE(b,z)));d=entry(d,0x8f,VIEW(HUDLIST));entry(d,0x89,VIEW(LISTS+0x8f0));}
 {u8 *q=HUDLIST;u16 a=VIEW(HUD);for(i=0;i<2;i++,a+=20){*q++=a;*q++=0x60;*q++=a>>8;*q++=0xec;*q++=i*80;}*q=q[1]=0;}
 REG(10)=0x85;REG(11)=0x83;REG(12)=0x84;REG(6)=(u32)SKY>>11;CON(0x34)=FONTPAGE;
 for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}
 for(i=0;i<6;i++)leaf(leaves+i);for(i=0;i<5;i++){flock[i].x=(170+(i>2?i-2:i)*9)<<4;flock[i].age=i*9;}for(i=0;i<7;i++){glows[i].x=(i*25)<<4;glows[i].y=(118+rnd(26))<<4;glows[i].age=i*37;}
 state=TITLE;speed=14;ground=1;panel();light(0);
 /* Base page 5. Cache both overlays in the two unused MARIA holes. */
 memcpy((void*)0x18000L,(void*)0x14000L,0x4000);CON(0x8000)=19;
 for(i=0;i<4096;i++){((u8*)0x11000L)[i]=CON(0x8000+i);((u8*)0x13000L)[i]=CON(0x9000+i);}
 for(i=0;i<2048;i++)((u8*)0xf800L)[i]=CON(0xa000+i);
 memcpy((void*)0x18000L,(void*)0x11000L,4096);
 CON(0x8000)=1;for(i=0;i<8192;i++)((u8*)0x1c000L)[i]=CON(0x8000+i);
 *(volatile u8*)(LISTS+0x8e3)=0xdc;
 *(volatile u8*)(LISTS+0x8e2)=0x67;
 *(volatile u8*)(LISTS+0x8ec)=0x91;
 soundInit();
 back=0;draw();flip=1;vblank();back=1;REG(14)=4;__asm__ volatile("move.w #0x2300,%sr");REG(4)=1;last=frames;
 for(;;){u16 n;while(frames==last);n=frames-last;last=frames;if(n>4)n=4;
  pausePanel();if(!paused){advanceGame(n);
   {static u8 overlay=1;u8 next=underGate?3:chapter==3?2:1;
    if(state==RUN&&next!=overlay&&(next!=1||boss||chapter==2)){if(next==3){for(i=0;i<16;i++)memcpy((void*)(0x18000L+i*256),(void*)(0xf800L+i*128),128);}else memcpy((void*)0x18000L,(void*)(next==2?0x13000L:0x11000L),4096);overlay=next;}}
   TRACE(9);if(flip){(*(volatile u16*)(LISTS+0x8e8))++;while(flip){}}
   __asm__ volatile("":::"memory");TRACE(8);draw();__asm__ volatile("":::"memory");flip=back+1;TRACE(10);back^=1;}}
}
