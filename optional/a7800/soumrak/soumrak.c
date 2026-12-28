/* SOUMRAK for the Atari 7800 Dream, the 68000 side: seven layers, animals, light of the day and the orchestra. GPL-3.0-only. */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;typedef short s16;typedef signed char s8;typedef long s32;
#include "tables.h"
#define CON(a) (*(volatile u8*)(0x100000L+(a)))
#define REG(n) (*(volatile u8*)(0x200001L+2*(n)))
#define LEFT(n) (*(volatile u8*)(0x200101L+2*(n)))
#define RIGHT(n) (*(volatile u8*)(0x200121L+2*(n)))
#define VOICE ((u8*)0x80000L)
#define LISTS ((u8*)0xd000L)                              /* bank 3, MARIA sees it at $9000 */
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
static volatile u16 frames,flip;static u16 back;static u32 seed=0x2468ace1;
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

/* ---- the orchestra: 38 seconds of ADPCM straight from the cartridge; its position leads POKEY and TIA */
static u32 songbase,loadat;static u16 lasthalf,free256,fillat,laststep;static u8 volume[4],basslevel,soft;
static void feed(void){ /* 256 bytes, called in the blank, when nothing holds the bus */
 u16 a=0x8000|(loadat&0x3fff);const volatile u16 *s=(const volatile u16*)(0x100000L+a);u16 *d=(u16*)(VOICE+fillat);s16 n=31;CON(0x8000)=loadat>>14;
 do{*d++=*s++;*d++=*s++;*d++=*s++;*d++=*s++;}while(--n>=0);loadat+=256;if(loadat>=SONG)loadat=0;fillat=(fillat+256)&4095;
}
static void tone(s16 v,u16 n){volatile u8 *p=v&2?&RIGHT(0):&LEFT(0);v=(v&1)*4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(s16 v,u8 l){volatile u8 *p=v&2?&RIGHT(0):&LEFT(0);p[(v&1)*8+6]=0xa0|l;}
static void music(void){
 u16 p,h,step;s16 i;p=REG(20)<<8;p|=REG(21);if((p>>8)!=REG(20)){p=REG(20)<<8;}h=p>>11;if(h!=lasthalf){lasthalf=h;songbase+=2048;if(songbase>=SONG)songbase-=SONG;free256+=8;}
 for(i=0;i<2&&free256;i++){feed();free256--;}
 {u32 at=songbase+(p&2047);if(at>=SONG)at-=SONG;step=divu(at,STEPBYTES);}
 for(i=0;i<4;i++)if(volume[i]&&!(frames&3))level(i,--volume[i]);if(basslevel&&!(frames&1))CON(0x19)=--basslevel;
 if(step==laststep)return;laststep=step;
 if(step>=32){u8 l=step&2?4:5;tone(0,spark[step]);level(0,volume[0]=l);tone(3,spark[(step-3)&255]);level(3,volume[3]=l-1);
  if(step>=128&&!(step&7)){tone(1,spark[step]*2);level(1,volume[1]=3);tone(2,spark[(step+2)&255]*2);level(2,volume[2]=3);}}
 if(bass[step][0]){CON(0x15)=bass[step][0];CON(0x17)=bass[step][1];CON(0x19)=basslevel=11;}
}
static u8 fx,fxtime;static void effect(u8 n,u8 t){fx=n;fxtime=t;}
static void sounds(void){
 if(!fxtime){CON(0x1a)=0;return;}fxtime--;
 switch(fx){case 1:CON(0x16)=12;CON(0x18)=8+(fxtime>>1);CON(0x1a)=3+(fxtime>>1);break; /* jump */
  case 2:CON(0x16)=4;CON(0x18)=fxtime>4?11:8;CON(0x1a)=5;break;                          /* firefly */
  case 3:CON(0x16)=8;CON(0x18)=12+(fxtime&3);CON(0x1a)=fxtime>>1;break;                   /* hit */
  default:CON(0x16)=4;CON(0x18)=6+(fxtime&12);CON(0x1a)=6;}                               /* heart */
}
/* ---- light: colours move slowly from one part of the day to the next */
static u8 now[24],phase,target,fade;
static u8 mix(u8 a,u8 b,u8 k){s16 l=a&15;l+=(muls((b&15)-l,k)+8)>>4;return (k<8?a:b)&0xf0|l;}
static void light(u8 k){s16 i;const u8 *a=daycolours[phase],*b=daycolours[target];for(i=0;i<24;i++)now[i]=mix(a[i],b[i],k);a=daysky[phase];b=daysky[target];for(i=0;i<160;i++)SKY[i]=mix(a[i],b[i],k);}
static void paint(void){s16 i,r=1;for(i=0;i<24;i++,r++){CON(0x20+r)=now[i];if((r&3)==3)r++;}}

/* ---- display lists */
/* Clocks of DMA in a line. MARIA stops at 422, in the upper zones the 6502 paints the sky and needs its share.
 * Animals and the fox always fit: spare says what the landscape leaves for them, and what would not fit is not born at all.
 * Leaves, butterflies and fireflies in the grass only get what the animals do not need. */
static const s16 most[13]={384,384,384,384,384,384,422,422,422,422,422,422,422},spare[13]={0,0,0,0,0,0,195,48,195,195,42,170,170};
static u8 *cursor[13];static s16 cost[13],hold[13];static u16 lost;
static void obj(s16 z,u16 at,s16 w,u8 pal,s16 x){u8 *q=cursor[z];cost[z]+=8+w*3;*q++=at;*q++=pal<<5|(32-w);*q++=at>>8;*q++=x;cursor[z]=q;}
static void layer(s16 z,const u16 *at,s16 n,s16 loop,u16 scroll,u8 pal){ /* a repeating strip over the whole width, n zones */
 s16 off=(scroll>>2)&(loop-1),x=-(scroll&3),rest=scroll&3?41:40;while(rest>0){s16 w=loop-off,k;if(w>31)w=31;if(w>rest)w=rest;for(k=0;k<n;k++)obj(z+k,at[k]+off,w,pal,x);x+=w*4;off=(off+w)&(loop-1);rest-=w;}
}
static void shape(u16 at,s16 w,u8 pal,s16 x,s16 y){ /* 16 lines anywhere; the holes of MARIA cut the rest */
 s16 z=y>>4,d=y&15;if(x<=-w*4||x>=160||y<=-16||y>=208)return;if(z>=0){if(cost[z]+8+w*3<=431)obj(z,at+(d<<8),w,pal,x);else lost++;}if(d&&z<12){if(cost[z+1]+8+w*3<=431)obj(z+1,at+((d-16)<<8),w,pal,x);else lost++;}
}
static s16 extra(u16 at,s16 w,u8 pal,s16 x,s16 y){ /* decoration: 0 when there is no room */
 s16 z=y>>4,c=8+w*3;if(x<=-w*4||x>=160||y<=-16||y>=208)return 1;if(z>=0&&cost[z]+hold[z]+c>most[z])return 0;if(y&15&&z<12&&cost[z+1]+hold[z+1]+c>most[z+1])return 0;shape(at,w,pal,x,y);return 1;
}
/* ---- the game */
enum{TITLE,RUN,OVER};enum{NONE,HEDGEHOG,BRAMBLE,CROW,FLY,HEART};
static const u8 clocks[]={0,17,20,20,11,14},sway[]={0,0,0,2,0,4}; /* price of a kind and how far it moves up and down */
struct thing{u8 kind,age;s16 x,y,move;};                  /* x in sixteenths of a cell */
struct mote{s16 x,y;u8 age,kind;};
static struct thing things[10];static struct mote leaves[6],flock[5],glows[7];
static u8 state,stick,fire,oldfire,lives,hurt,ground,paused,oldpause;static u16 flies,best,bestway,wait,timer,speed,stride;static s16 y,vy;static volatile u32 way; /* volatile: the compiler would read its middle from an odd address */
static void put(u8 *p,const char *s){while(*s)*p++=glyphs[(u8)*s++-32];}
static void number(u8 *p,u16 v,s16 n){while(--n>=0){u32 r=divu(v,10);p[n]=glyphs['0'-32+(r>>16)];v=r;}}
static void panel(void){
 if(state==TITLE){put(HUD,"PALBA = START    REKORD 000   CESTA 0000");number(HUD+24,best,3);number(HUD+36,bestway,4);return;}
 put(HUD,state==OVER?"KONEC. SVETLUSKY 000          CESTA 0000":"SVETLUSKY 000     ZIVOTY ...  CESTA 0000");number(HUD+(state==OVER?17:10),flies,3);number(HUD+36,(u16)(way>>8),4);if(state==RUN){s16 i;for(i=0;i<lives&&i<4;i++)HUD[25+i]=glyphs['*'-32];}
}
static void load(s16 *n){ /* what the animals need in every zone, wherever they are */
 s16 i,z;for(i=0;i<10;i++){const struct thing *t=things+i;if(t->kind)for(z=(t->y-sway[t->kind])>>4;z<=(t->y+sway[t->kind]+15)>>4;z++)n[z]+=clocks[t->kind];}
}
static struct thing *place(u8 kind,s16 x,s16 ty,s16 move){s16 i,z,n[13];memset(n,0,sizeof(n));load(n);for(z=(ty-sway[kind])>>4;z<=(ty+sway[kind]+15)>>4;z++)if(n[z]+clocks[kind]>spare[z])return 0;for(i=0;i<10;i++)if(!things[i].kind){struct thing *t=things+i;t->kind=kind;t->age=rnd(64);t->x=x<<4;t->y=ty;t->move=move;return t;}return 0;}
static void arc(s16 x,s16 top,s16 n){s16 i;for(i=0;i<n;i++){s16 k=2*i-n+1;place(FLY,x+k*7,top+(top<130?k*k*2:0),0);}} /* low ones fly in a row, above the zone where the animals stand */
static void spawn(void){
 struct thing *t=(void*)1;u16 r=rnd(100),hard=way>>16;if(hard>4)hard=4;wait=78-hard*7+rnd(40);
 if(r<26){t=place(HEDGEHOG,172,160,5+hard);if(t&&rnd(2))arc(170,108,3);}else if(r<48){t=place(BRAMBLE,172,161,0);if(t)arc(180,112,3);}
 else if(r<62){t=place(CROW,172,152,13+hard*2);}else if(r<76){t=place(CROW,172,113+rnd(11),12);arc(190,143,3);}
 else if(r<92){s16 i;for(i=0;i<4;i++)place(FLY,172+i*13,138-((SIN(i*40)*26)>>8),0);}
 else if(lives<4)place(HEART,172,120,0);else arc(176,120,4);
 if(!t)wait=12; /* no room for another animal yet, try again soon */
}
static void start(void){memset(things,0,sizeof(things));state=RUN;lives=3;flies=0;way=0;y=0;vy=0;ground=1;hurt=60;wait=50;speed=20;fade=0;if(phase){target=0;fade=1;}panel();effect(4,20);}
static void leaf(struct mote *m){m->x=rnd(170)<<4;m->y=(8+rnd(30))<<4;m->age=rnd(256);m->kind=rnd(4);}
static void tick(void){
 s16 i;struct thing *t;timer++;
 if(state==RUN){
  s16 want=20+((stick&8)?11:0)-((stick&4)?8:0)+(way>>15>6?6:way>>15);if(speed<want&&!(timer&1))speed++;else if(speed>want&&!(timer&1))speed--;
  if(fire&&!oldfire&&ground){vy=-70;ground=0;effect(1,14);}if(!ground){vy+=vy<0&&fire?3:vy<0?6:4;if(vy>72)vy=72;y+=vy;if(y>=0){y=0;vy=0;ground=1;}}
  way+=speed;if(!(timer&15))number(HUD+36,(u16)(way>>8),4);if(hurt)hurt--;if(wait)wait--;else spawn();
  if(!fade&&((way>>16)&3)!=phase){target=(way>>16)&3;fade=1;}
 }else{speed=speed>14?speed-1:14;way+=speed;}
 stride+=speed;
 for(i=0,t=things;i<10;i++,t++){
  s16 x,top,fx1=FOXX+7,fx2=FOXX+25,feet=FLOOR+(y>>4),w,h;if(!t->kind)continue;t->age++;t->x-=speed+t->move;x=t->x>>4;if(x<-20){t->kind=NONE;continue;}
  if(state!=RUN)continue;w=t->kind==CROW?14:t->kind==FLY?4:t->kind==HEART?8:t->kind==BRAMBLE?15:11;h=t->kind==FLY?14:t->kind==CROW?9:13;top=t->y+(t->kind==CROW?4:3);
  if(x+w-2<fx1||x+2>fx2||feet<top+2||feet-19>top+h)continue;
  if(t->kind==FLY){t->kind=NONE;if(flies<999)flies++;effect(2,8);number(HUD+10,flies,3);if(flies%50==0&&lives<4){lives++;effect(4,24);panel();}}
  else if(t->kind==HEART){t->kind=NONE;if(lives<4)lives++;effect(4,24);panel();}
  else if(!hurt){hurt=100;effect(3,26);lives--;speed=10;panel();if(!lives){state=OVER;timer=0;if(flies>best)best=flies;if((u16)(way>>8)>bestway)bestway=way>>8;panel();}}
 }
 for(i=0;i<6;i++){struct mote *m=leaves+i;m->age++;m->x-=speed+6+(SIN(m->age*3)>>5);m->y+=5+(SIN(m->age*2+i*40)>>6);if(m->x<-64||m->y>168*16){leaf(m);m->x=(150+rnd(60))<<4;}}
 for(i=0;i<5;i++){struct mote *m=flock+i;m->age++;m->x-=(speed>>2)+4;if(m->x<-200)m->x+=3600+(i?0:rnd(400));}
 for(i=0;i<7;i++){struct mote *m=glows+i;m->age++;m->x-=(speed*13>>4)-(SIN(m->age+i*50)>>6);m->y+=SIN(m->age*2+i*30)>>7;if(m->x<-64){m->x+=2700+rnd(300);m->y=(118+rnd(26))<<4;}}
 if(fade&&!(timer&15)){light(fade);if(++fade>16){fade=0;phase=target;}}
}
static void draw(void){
 u8 *base=SET(back);u16 cells=way>>4,anim=stride>>6;s16 i,n,z;for(z=0;z<13;z++){cursor[z]=ZONE(back,z);cost[z]=26;}
 for(i=0;i<3;i++)obj(i,moon[i],6,7,112-((way>>14)&63)/8);
 if(phase==1||target==1)for(i=0;i<9;i++)if((SIN(timer+i*37)>>5)>-3)obj(i%3,firefly[2]+(((i*5+3)&7)<<8),1,7,(i*53+11)%156);
 layer(0,cloudA,2,64,(way>>7)+(timer>>4),0);layer(2,cloudB,1,64,(way>>6)+(timer>>3),0);
 if(state==TITLE)for(i=0;i<2;i++)obj(3+i,logo[i],28,7,24);
 for(i=0;i<5;i++){struct mote *m=flock+i;if(state!=TITLE)shape(bird[(m->age>>3)+i&3],2,2,m->x>>4,22+(i>2?(i-2)*7:i*7)+(SIN(m->age)>>6));}
 layer(3,peaks,3,128,cells*5>>4,1);layer(5,forest,3,128,cells*9>>4,2);layer(7,meadow,4,64,cells*13>>4,3);
 for(n=(cells+20)/230-1;n<(cells+20)/230+2;n++)if(n>=0){s16 x=(s16)(n*230+(n*97&63)+60-cells);if(x>-40&&x<160)for(z=0;z<11;z++){const u8 *q=n&1?trimB[z]:trimA[z];obj(z,(n&1?treeB[z]:treeA[z])+q[0],q[1],4,x+q[0]*4);}}
 memset(hold,0,sizeof(hold));load(hold);for(z=(FLOOR-30+(y>>4))>>4,i=0;i<3&&z+i<13;i++)hold[z+i]+=37;hold[10]+=147;
 for(i=0;i<7;i++){struct mote *m=glows+i;if(phase==2||phase==3){if(i<3&&!extra(butterfly[(m->age>>2)&1],1,i&1?0:5,m->x>>4,(m->y>>4)-8))m->x=-64;}else{s16 k=SIN(m->age*3)>>6;if(k>-3&&!extra(firefly[k>1?0:k>-1?1:2],1,7,m->x>>4,(m->y>>4)-8))m->x=-64;}}
 layer(10,groundstrip,3,64,cells,4);
 for(i=0;i<10;i++){const struct thing *t=things+i;s16 x=t->x>>4;switch(t->kind){case HEDGEHOG:shape(hedgehog[(t->age>>3)&1],3,6,x,t->y);break;case BRAMBLE:shape(bramble[0],4,6,x,t->y);break;case CROW:shape(crow[(t->age>>2)&3],4,6,x,t->y+(SIN(t->age*3)>>7));break;case FLY:shape(firefly[(t->age>>3)&1],1,7,x,t->y);break;case HEART:shape(heart[0],2,5,x,t->y+(SIN(t->age*4)>>6));break;}}
 if(!(hurt&&hurt<100&&hurt&4)){s16 f=!ground?(vy<0?6:7):divu(anim,6)>>16,top=FLOOR-30+(y>>4);shape(fox[f][0],7,5,FOXX,top);if(top&15)cost[(top>>4)+1]-=21; /* the halves meet in one zone, a line has data of one of them only */
  shape(fox[f][1],7,5,FOXX,top+16);}
 memset(hold,0,sizeof(hold));hold[11]=hold[12]=76;
 for(i=0;i<6;i++){struct mote *m=leaves+i;if(!extra(leafs[(m->age>>4)+m->kind&3],1,i&1?5:0,m->x>>4,m->y>>4))m->x=-64;}
 {u16 far=cells+(cells>>1);for(n=far/170-1;n<far/170+2;n++)if(n>=0){s16 x=(s16)(n*170+(n*61&47)+90-far);if(x>-40&&x<160)for(z=0;z<2;z++)obj(11+z,fern[z],10,2,x);}}
 for(z=0;z<13;z++)cursor[z][1]=0;
 *(u16*)(LISTS+0x8e0)=lost; /* for the tests: animals that did not fit, always zero */
}
/* ---- interrupts */
void vblank(void){
 frames++;if(flip){u16 a=VIEW(SET(flip-1));CON(0x2c)=a>>8;CON(0x30)=a;flip=0;paint();}music();sounds();
 {u8 s=~CON(0x280);stick=s>>4;fire=!(CON(0x0c)&0x80);}{u8 b=~CON(0x282),p=b&8;if(p&&!oldpause&&state==RUN)paused^=1;oldpause=p;if(b&1&&state!=TITLE){state=TITLE;paused=0;memset(things,0,sizeof(things));panel();}}
}
static u8 *entry(u8 *d,u8 flags,u16 at){*d++=flags;*d++=at>>8;*d++=at;return d;}
int main(void){
 s16 i,b,z;u16 last;memset(LISTS,0,0x1000);memset(SET(1),0,0x800);
 for(b=0;b<2;b++){u8 *d=SET(b);d=entry(d,7,VIEW(LISTS+0x8f0));for(z=0;z<13;z++)d=entry(d,z?0x4f:0xcf,VIEW(ZONE(b,z)));d=entry(d,0x8f,VIEW(HUDLIST));entry(d,0x89,VIEW(LISTS+0x8f0));}
 {u8 *q=HUDLIST;u16 a=VIEW(HUD);for(i=0;i<2;i++,a+=20){*q++=a;*q++=0x60;*q++=a>>8;*q++=0xec;*q++=i*80;}*q=q[1]=0;}
 REG(10)=0x82;REG(11)=0x83;REG(12)=0x84;REG(6)=(u32)SKY>>11;CON(0x34)=FONTPAGE;
 for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}
 for(i=0;i<6;i++)leaf(leaves+i);for(i=0;i<5;i++){flock[i].x=(170+(i>2?i-2:i)*9)<<4;flock[i].age=i*9;}for(i=0;i<7;i++){glows[i].x=(i*25)<<4;glows[i].y=(118+rnd(26))<<4;glows[i].age=i*37;}
 state=TITLE;speed=14;ground=1;panel();light(0);for(i=0;i<16;i++)feed();laststep=999;
 back=0;draw();flip=1;REG(17)=2;REG(18)=16;REG(19)=0;REG(22)=52;REG(16)=3;vblank();back=1;REG(14)=4;__asm__ volatile("move.w #0x2300,%sr");REG(4)=1;last=frames;
 for(;;){u16 n;while(frames==last);n=frames-last;last=frames;if(n>4)n=4;
  if(!paused){while(n--){tick();oldfire=fire;if(state!=RUN&&fire&&timer>50){if(state==OVER&&timer<90)break;start();}}if(state==OVER&&timer>900){state=TITLE;panel();}
   draw();while(flip);flip=back+1;back^=1;}}
}
