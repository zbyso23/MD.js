/* SERPENTINA DELUXE for the Atari 7800 with Dream and the G3P V2 Lite: the card on the bus of Dream, the picture MARIA reads from it, two POKEYs and the
 * ADPCM voice; made after ../dream/game.c. The race itself is in race.h. GPL-3.0-only. */
#include "../amiga/base.h"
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
/* one piece: twelve words of a matrix that only moves */
static void shift(s16 a,s16 b,s16 c){volatile u32 *q=(volatile u32*)0x200060L;B(0x23);B(24);*q=0x1000000;*q=(u16)a;*q=0x100;*q=(u16)b;*q=0;*q=0x1000000|(u16)c;}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- sound: the music box is a pair of POKEYs a little out of tune, one on each side; steps, blows and voices are ADPCM */
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],echo_at,playing,rank_now;static u8 trail[8];
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void quiet(void){s16 i;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}
/* the ADPCM voice: samples lie in the bank of the cartridge the 68000 sees at 0x108000. In the menu it plays the drums, in the race the body of the engine,
 * a short loop for each of ten speeds; an effect takes the voice and the engine comes back after it */
#define CART ((const u32*)0x108000L)
static volatile u8 stick[2];enum{SILENT,ENGINE,EFFECT,DRUM};static volatile u8 voice_is,busy;static u8 revs;
static void sample(const u32 *s,u16 size,u8 rate,u8 loud,u8 mode){u32 *d=(u32*)0x80000L;s16 k=(size+3)>>2;REG(16)=0;while(--k>=0)*d++=*s++;REG(17)=rate;REG(18)=size>>8;REG(19)=size;REG(22)=loud;REG(16)=mode;}
static void effect(u8 n,u16 v){
 static const u8 rank[6]={3,4,5,1,0,2};if(voice_is==EFFECT&&REG(16)&1&&rank[n]<rank_now)return;rank_now=rank[n];
 busy=1;sample((const u32*)effects_at[n],effect_size[n],1,v>63?63:v,1);voice_is=EFFECT;busy=0;
}
static void growl(u8 level,u8 loud){
 if(voice_is==EFFECT&&REG(16)&1)return;if(voice_is==ENGINE&&level==revs){REG(22)=loud;return;}
 busy=1;revs=level;sample(CART+(growl_at[level]>>2),growl_size[level],1,loud,11);voice_is=ENGINE;busy=0;
}
static void drum(u8 n){if(busy||voice_is==EFFECT&&REG(16)&1)return;sample(CART+(drum_at[n]>>2),drum_size[n],2,n==2?22:44,1);voice_is=DRUM;}
static void music(void){
 u8 e;if(!playing){return;}
 if(!beat--){static const u8 pattern[16]={1,0,3,0,2,0,3,1,1,0,3,1,2,0,3,3};beat=7;if(playing==2&&pattern[step&15])drum(pattern[step&15]-1);if(box[step]){vol[0]=9;tone(&LEFT(0),0,box[step]);tone(&RIGHT(0),0,box[step]+3);}if(!(step&7)&&deep[step>>3]){vol[1]=8;tone(&LEFT(0),1,deep[step>>3]);tone(&RIGHT(0),1,deep[step>>3]+9);}step=(step+1)&127;}
 else{if(!(beat&3)&&vol[0])vol[0]--;if(!(beat%6)&&vol[1]>3)vol[1]--;}
 trail[echo_at&7]=vol[0];echo_at++;e=trail[echo_at&7];level(&LEFT(0),0,vol[0]);level(&RIGHT(0),0,e>1?e-2:0);level(&LEFT(0),1,vol[1]);level(&RIGHT(0),1,vol[1]);
}
/* the old TIA has only thirty two pitches in a voice: good enough for an engine with five gears and for the tyres; the POKEYs keep the music */
#define RACE_MUSIC 1
static void engine(u16 speed){
 static const u8 gears[7]={0,48,84,124,168,214,255};u8 g=0,f;u16 r;if(!speed){CON(0x19)=0;if(voice_is==ENGINE){REG(16)=0;voice_is=SILENT;}return;}speed=divu(speed,1);if(speed>250)speed=250;while(g<5&&speed>=gears[g+1])g++;
 r=divu((u16)(speed-gears[g])*8,gears[g+1]-gears[g]);growl((r>7?7:r)+(g>3?2:g>1?1:0),stick[0]&17?40:26);f=26-divu((u16)(speed-gears[g])*(17-g),gears[g+1]-gears[g])-g;CON(0x15)=3;CON(0x17)=f;CON(0x19)=4;
}
static void brake(u8 on){CON(0x16)=8;CON(0x18)=3+(ticks&1);CON(0x1a)=on?5:0;}
/* ---- blank: the finished picture, its colours, sticks and music. The rules of the game know fifty steps in a second */
static volatile u8 pending,pause,again_;static volatile u8 frames;static u8 sixth,part_now,oldpause;static const u8 *volatile paint[4];static volatile u8 paint_in,paint_out;
void blank(void){
 REG(5)=4;if(STATUS&8){s16 i;const u8 *p=paint[paint_out++&3];CONTROL=4;for(i=1;i<16;i++)if(i&3)CON(0x20+i)=p[i];pending--;}
 {u8 s=~CON(0x280),b=~CON(0x282),p=b&8;stick[0]=s>>4|(CON(0x0c)&0x80?0:16);stick[1]=s&15|(CON(0x0d)&0x80?0:16);if(p&&!oldpause){pause^=1;if(pause){quiet();CON(0x19)=CON(0x1a)=0;REG(16)=0;voice_is=SILENT;}}oldpause=p;if(b&1)again_=1;}
 if(pause)return;music();frames++;sixth+=5;if(sixth>=6){sixth-=6;ticks++;}
}
static void screen(void){
 s16 z,k;u8 *d=LISTS+0x100;memset(LISTS,0,0x600);
#define ENTRY(f,at) {*d++=(f);*d++=(at)>>8;*d++=(at);}
 ENTRY(15,0xb000)ENTRY(6,0xb000)for(z=0;z<12;z++){u16 at=0x4000+(z/3)*0x1000+(z%3)*80;u8 *q=LISTS+0x200+z*32;for(k=0;k<3;k++){*q++=at+k*32;*q++=0xc0;*q++=(at+k*32)>>8;*q++=k<2?0:16;*q++=k*64;}ENTRY(15,0xb200+z*32)}for(k=0;k<3;k++)ENTRY(15,0xb000)
 REG(10)=0x40;REG(11)=0x87;while(REG(5)&0x40);while(!(REG(5)&0x40));CON(0x2c)=0xb1;CON(0x30)=0;CON(0x20)=0;CON(0x3c)=0x40;
}
static void begin(void){while(pending>=2);ready();}
static void finish(void){ready();paint[paint_in++&3]=palette;B(15);B(0);__asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");}
static u8 sticks(void){return stick[0];}
/* models of the show track wait in the cartridge, 16128 bytes in a bank; its tables are in the program, which is there too */
static void load_track(void){u16 at;busy=1;upload(1,2,TRACK_SIZE);for(at=0;at<TRACK_SIZE;at+=252){u16 n=TRACK_SIZE-at>252?252:TRACK_SIZE-at,b=divu(at,16128);CON(0x8000)=TRACK_BANK+b;part(1,at,(const u8*)CART+at-(u32)b*16128,n);}CON(0x8000)=VOICE_BANK;busy=0;}
static void show_track(void){s16 i;busy=1;for(i=0;i<CHANGING;i++){u32 a=(u32)changing[i].at;u16 n=changing[i].size;for(;n;n--,a++){CON(0x8000)=a>>14;*(u8*)a=((const u8*)CART)[a&0x3fff];}}CON(0x8000)=VOICE_BANK;busy=0;}
extern void restart(void);
/* sixty pictures and fifty steps in a second: a picture may come without a step, only later by a part of it */
#define PART (part_now*43)
static u16 elapsed(void){static u16 last;static u8 seen;u16 n;if(again_)restart();while(frames==seen)if(again_)restart();__asm__ volatile("move.w #0x2700,%sr");seen=frames;part_now=sixth;n=ticks-last;last=ticks;__asm__ volatile("move.w #0x2000,%sr");return n>5?5:n;}
/* the picture: a point is twice as wide as high */
#define WIDE 160
#define HIGH 192
#define HORIZON 86
#define FOCAL 144
#define LOGO_X 0
#define LOGO_W 160
#define LOGO_H 40
#define PROBE 0x100
#define SQUARE(v) ((s16)(mul(v,178)>>8))
static s16 widen(s16 d){d=mul(d,368)>>8;return d>127?127:d<-127?-127:d;}
#define WIDEN(d) widen(d)
#include "race.h"
void __attribute__((section(".text.start"))) start(void){
 s16 i;memset(&bss_from,0,&bss_to-&bss_from);for(i=0;i<8;i++)CON(0x2c)=0xb0;CONTROL=1;CONTROL=8;REG(16)=0;CON(0x8000)=VOICE_BANK;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}quiet();
 screen();card_ready();REG(14)=4;__asm__ volatile("move.w #0x2000,%sr");evening();
}
