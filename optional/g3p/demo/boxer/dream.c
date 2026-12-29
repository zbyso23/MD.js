/* BOXER LEAGUE for the Atari 7800 with Dream and the G3P V2 Lite: the card on the bus of Dream, the picture MARIA reads from it, two POKEYs and the ADPCM
 * voice; made after ../deluxe/dream.c. The game is in rules.h, draw.h and game.h. Models, movements and samples wait in the cartridge. GPL-3.0-only. */
#include "base.h"
#define CON(a) (*(volatile u8*)(0x100000L+(a)))
#define REG(n) (*(volatile u8*)(0x200001L+2*(n)))
#define LEFT(n) (*(volatile u8*)(0x200101L+2*(n)))
#define RIGHT(n) (*(volatile u8*)(0x200121L+2*(n)))
#define LISTS ((u8*)0x1f000)                 /* MARIA sees it at $B000 */
/* ---- the card */
#define STATUS REG(24)
#define CONTROL REG(26)
#define B(v) (*(volatile u8*)0x200040L=(v))
#define W(v) (*(volatile u16*)0x200060L=(v))
static volatile u8 *card;
static void ready(void){while(!(STATUS&1))if(STATUS&128)for(;;)CON(0x20)=0x46;}
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
static void part(u8 id,u16 at,const u8 *p,u16 n){const u32 *s=(const u32*)p;u16 k;ready();B(8);B(n+3);B(id);W(at);for(k=n>>2;k;k--)*(volatile u32*)0x200040L=*s++;p=(const u8*)s;for(k=n&3;k;k--)B(*p++);}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;upload(id,w,h);while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;}}
static void matrix(u8 op,const s16 *m){volatile u32 *q=(volatile u32*)0x200060L;const u32 *s=(const u32*)m;B(op);B(24);*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s;}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- sound: the music box is a pair of POKEYs a little out of tune, one on each side; steps, blows and voices are ADPCM */
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],echo_at,playing,rank_now;static u8 trail[8];
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void quiet(void){s16 i;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}
static u8 murmur,loop_sound;static u16 sway;
/* ---- the voice. What is less important does not interrupt what is more important */
static volatile u8 stick[2];static volatile u8 busy_;
static u8 rank_of(u8 n){return n==KO?9:n>=N1&&n<=STOP?8:n==KNOCK?7:n==BELL_||n==FALL_?6:n>=HEAVY0&&n<HEAVY0+3?5:n>=LIGHT0&&n<LIGHT0+3?4:n==BLOCK0||n==BLOCK0+1?3:n==WHOOSH?1:n==CLAPS||n==CROWD?0:2;}
static void sample(u8 n,u8 loud,u8 mode){const struct voice *v=voices+n;u32 *d=(u32*)0x80000L;const u32 *s;s16 k=(v->size+3)>>2;busy_=1;CON(0x8000)=VOICE_BANK+v->bank;s=(const u32*)(0x108000L+v->at);REG(16)=0;while(--k>=0)*d++=*s++;REG(17)=v->rate;REG(18)=v->size>>8;REG(19)=v->size;REG(22)=loud>63?63:loud;REG(16)=mode;busy_=0;}
#define TICK_ BLOCK0
static void effect(u8 n,u16 v){if(REG(16)&1&&rank_now!=0&&rank_of(n)<rank_now)return;rank_now=rank_of(n);sample(n,v,n==CLAPS||n==CROWD&&0?11:1);}
static void quiet_voice(void){REG(16)=0;rank_now=0;}
/* applause goes on after another sound */
static void voices_on(void){if(loop_sound&&!(REG(16)&1)){rank_now=0;sample(loop_sound,56,11);}}
static u8 mood_now(void);
static void music(void){
 u8 e;if(murmur){ /* people in the hall: two noises that breathe */
  u8 m=mood_now(),a,b;sway+=3;if(!(sway&3)){a=1+(m>>1)+(sine[(sway*5)&1023]>13000);b=1+(m>>1)+(sine[(sway*7+300)&1023]>12500);if(a>9)a=9;if(b>9)b=9;tone(&LEFT(0),1,420+(sine[sway&1023]>>7)-m*9);tone(&RIGHT(0),1,470+(sine[(sway+400)&1023]>>7)-m*9);LEFT(7)=0x80|a;RIGHT(7)=0x80|b;}if(!playing)return;}
 else if(!playing){LEFT(7)=0xa0;RIGHT(7)=0xa0;return;}
 if(!beat--){beat=6;if(box_[step]){vol[0]=9;tone(&LEFT(0),0,box_[step]);tone(&RIGHT(0),0,box_[step]+3);}if(!(step&1)&&deep[step>>1]){vol[1]=9;tone(&LEFT(0),1,deep[step>>1]);tone(&RIGHT(0),1,deep[step>>1]+7);}step=(step+1)&127;}
 else{if(!(beat&1)&&vol[0])vol[0]--;if(vol[1]>2&&!(beat&1))vol[1]--;}
 trail[echo_at&7]=vol[0];echo_at++;e=trail[echo_at&7];level(&LEFT(0),0,vol[0]);level(&RIGHT(0),0,e>1?e-2:0);level(&LEFT(0),1,vol[1]);level(&RIGHT(0),1,vol[1]);
}
static void hush(void){playing=0;vol[0]=vol[1]=0;quiet();}
/* ---- blank: the finished picture, its colours, sticks with two buttons and music. The rules know fifty steps in a second */
static volatile u8 pending,pause,again_,selected;static u8 sixth,oldpause,oldselect;static const u8 *volatile paint[4];static volatile u8 paint_in,paint_out;
void blank(void){
 REG(5)=4;if(STATUS&8){s16 i;const u8 *p=paint[paint_out++&3];CONTROL=4;for(i=1;i<16;i++)if(i&3)CON(0x20+i)=p[i];pending--;}
 {u8 s=~CON(0x280),b=~CON(0x282),p=b&8;stick[0]=s>>4|(CON(0x09)&0x80||!(CON(0x0c)&0x80)&&!(CON(0x08)&0x80)?16:0)|(CON(0x08)&0x80?32:0);if(p&&!oldpause){pause^=1;if(pause){quiet();REG(16)=0;}}oldpause=p;if(b&2&&!oldselect)selected=1;oldselect=b&2;if(b&1)again_=1;}
 if(pause)return;music();sixth+=5;if(sixth>=6){sixth-=6;ticks++;}
}
static u8 select_hit(void){u8 s=selected;selected=0;return s;}
static void screen(void){
 s16 z,k;u8 *d=LISTS+0x100;memset(LISTS,0,0x600);
#define ENTRY(f,at) {*d++=(f);*d++=(at)>>8;*d++=(at);}
 ENTRY(15,0xb000)ENTRY(6,0xb000)for(z=0;z<12;z++){u16 at=0x4000+(z/3)*0x1000+(z%3)*80;u8 *q=LISTS+0x200+z*32;for(k=0;k<3;k++){*q++=at+k*32;*q++=0xc0;*q++=(at+k*32)>>8;*q++=k<2?0:16;*q++=k*64;}ENTRY(15,0xb200+z*32)}for(k=0;k<3;k++)ENTRY(15,0xb000)
 REG(10)=0x40;REG(11)=0x87;while(REG(5)&0x40);while(!(REG(5)&0x40));CON(0x2c)=0xb1;CON(0x30)=0;CON(0x20)=0;CON(0x3c)=0x40;
}
static void begin(void){while(pending>=2);ready();}
static void finish(const u8 *p){ready();paint[paint_in++&3]=p;B(15);B(0);__asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");}
extern void restart(void);
static u16 elapsed(void){static u16 last;u16 n;if(again_)restart();while(ticks==last)if(again_)restart();voices_on();n=ticks-last;last=ticks;return n>5?5:n;}
/* ---- what waits in the cartridge */
#define CART ((const u8*)0x108000L)
static void frame_at(s16 *q,u16 n){u16 b=divu(n,52);const u32 *s;u32 *d=(u32*)q;s16 i=78;CON(0x8000)=FRAME_BANK+b;s=(const u32*)(CART+mul(n-mul(b,52),312));while(--i>=0)*d++=*s++;}
/* packets of a model go to its place in the card, their materials to the rows of the person */
static u8 BUFFER[240] __attribute__((aligned(4)));
static void send_model(u8 id,u16 to,const struct chunk *c,u8 rows){u16 at;for(at=0;at<c->size;at+=240){u16 n=c->size-at>240?240:c->size-at,i;const u32 *s;u32 *d=(u32*)BUFFER;CON(0x8000)=c->bank;s=(const u32*)(CART+c->at+at);for(i=(n+3)>>2;i;i--)*d++=*s++;if(rows)for(i=20;i<n;i+=24)BUFFER[i]+=rows;part(id,to+at,BUFFER,n);}}
#define HEAD_AT(n) ((n)==2?REF_BODY:BODY_SIZE)
static void load_model(u8 slot,u8 body,u8 head){send_model(1+slot,0,chunks+body,slot<<6);send_model(1+slot,HEAD_AT(slot),chunks+3+(slot==2?0:head),slot<<6);}
static void load_gym(void){send_model(2,0,chunks+CHUNK_GYM,0);}
#define PROBE 0x100
static s16 widen(s16 d){d=mul(d,368)>>8;return d>127?127:d<-127?-127:d;}
#define WIDEN(d) widen(d)
#include "rules.h"
#include "draw.h"
#include "game.h"
static u8 mood_now(void){return mood;}
void __attribute__((section(".text.start"))) start(void){
 s16 i;memset(&bss_from,0,&bss_to-&bss_from);for(i=0;i<8;i++)CON(0x2c)=0xb0;CON(0x283)=CON(0x283)|0x14;CON(0x282)=0;CONTROL=1;CONTROL=8;REG(16)=0;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}quiet();
 screen();ready();upload(1,PERSON_SIZE*2,1);upload(2,PERSON_SIZE*2,1);upload(3,REF_SIZE*2,1);upload(4,HALL_SIZE*2,1);upload(5,354,8);upload(6,354,8);upload(7,354,8);upload(8,472,16);send_model(4,0,chunks+CHUNK_HALL,0);for(i=0;i<4;i++)send_model(5+i,0,chunks+CHUNK_FONT+i,0);
 for(i=0;i<FLATS;i++){ready();B(2);B(6);B(192+i);B(flats[i][0]);B(flats[i][1]);B(flats[i][2]);B(flats[i][3]);B(flats[i][4]);}for(i=0;i<16;i++){ready();B(2);B(6);B(232+i);B(rounds_[i][0]!=rounds_[i][1]);B(rounds_[i][0]);B(rounds_[i][1]);B(1);B(0);}
 REG(14)=4;__asm__ volatile("move.w #0x2000,%sr");evening();
}
