/* SERPENTINE DELUXE for the Apple IIe: the whole game runs on the 68000 of the Dream and G3P card, the card writes double hi-res by DMA; the 6502
 * sends the sticks and shows the finished page (../apple/main.a65). Made after dream.c. The race itself is in race.h. GPL-3.0-only. */
#include "../amiga/base.h"
#define REG(n) (*(volatile u8*)(0x200001L+2*(n)))
#define LEFT(n) (*(volatile u8*)(0x200101L+2*(n)))
#define RIGHT(n) (*(volatile u8*)(0x200121L+2*(n)))
#define SID(n) (*(volatile u8*)(0x200141L+2*(n)))
#define MIX(a) (*(volatile u8*)(a))
#define STICKS ((volatile u8*)0x7ee00)       /* written by the 6502 */
/* a colour of the game is not the colour of the same number here */
static const u8 APPLE[16]={0,7,4,12,4,5,10,15,0,8,1,13,0,2,6,9};
#define INK(c) (APPLE[(c)&15])
#define MID 70
#define X_TIME 102
#define X_BEST 64
#define X_BEST_TIME 94
#define GARAGE_HINT "COLOUR < >  CAR UP DOWN"
/* ---- the card */
#define STATUS REG(24)
#define CONTROL REG(26)
#define B(v) (*(volatile u8*)0x200040L=(v))
#define W(v) (*(volatile u16*)0x200060L=(v))
static volatile u8 *card;
static void ready(void){while(!(STATUS&1))if(STATUS&128)for(;;);}
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
static void part(u8 id,u16 at,const u8 *p,u16 n){const u32 *s=(const u32*)p;u16 k;ready();B(8);B(n+3);B(id);W(at);for(k=n>>2;k;k--)*(volatile u32*)0x200040L=*s++;p=(const u8*)s;for(k=n&3;k;k--)B(*p++);}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;upload(id,w,h);while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;}}
static void matrix(u8 op,const s16 *m){volatile u32 *q=(volatile u32*)0x200060L;const u32 *s=(const u32*)m;B(op);B(24);*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s;}
/* one piece: twelve words of a matrix that only moves */
static void shift(s16 a,s16 b,s16 c){volatile u32 *q=(volatile u32*)0x200060L;B(0x23);B(24);*q=0x1000000;*q=(u16)a;*q=0x100;*q=(u16)b;*q=0;*q=0x1000000|(u16)c;}
static void clear(u8 c){B(1);B(1);B(INK(c));}
/* ---- sound: the music box is a pair of POKEYs a little out of tune, one on each side; steps, blows and voices are ADPCM */
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],echo_at,playing,rank_now;static u8 trail[8];
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void quiet(void){s16 i;SID(4)=0x20;SID(18)=0x80;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}
/* the ADPCM voice: the samples lie in the memory of the card. In the menu it plays the drums, in the race the body of the engine, a short loop for each
 * of ten speeds; an effect takes the voice and the engine comes back after it */
#define CART ((const u32*)voices)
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
/* under the samples of the engine the SID holds a low saw, and its noise is the tyres */
#define RACE_MUSIC 1
static void engine(u16 speed){
 static const u8 gears[7]={0,48,84,124,168,214,255};u8 g=0,f;u16 r;if(!speed){SID(4)=0x20;if(voice_is==ENGINE){REG(16)=0;voice_is=SILENT;}return;}if(speed>250)speed=250;while(g<5&&speed>=gears[g+1])g++;
 r=divu((u16)(speed-gears[g])*8,gears[g+1]-gears[g]);growl((r>7?7:r)+(g>3?2:g>1?1:0),stick[0]&17?40:26);{u16 v=700+mul(divu((u16)(speed-gears[g])*64,gears[g+1]-gears[g]),18)+mul(g,140);SID(0)=v;SID(1)=v>>8;SID(4)=0x21;}
}
static void brake(u8 on){SID(14)=0;SID(15)=40+(ticks&1)*8;SID(18)=on?0x81:0x80;}
/* ---- blank: sticks and music. The rules of the game know fifty steps in a second */
static volatile u8 frames;static u8 sixth,part_now,page;
void blank(void){
 REG(5)=4;stick[0]=STICKS[0];stick[1]=STICKS[1];music();frames++;sixth+=5;if(sixth>=6){sixth-=6;ticks++;}
}
/* a picture goes to the hidden page; only when it is there the 6502 is told to show it */
static void begin(void){ready();}
static void finish(void){
 ready();B(0x20);B(4);W(page?0x4000:0x2000);W(0);B(15);B(0);while(!(STATUS&4))if(STATUS&128)for(;;);CONTROL=2;REG(4)=page;page^=1;
}
static u8 sticks(void){return stick[0];}
/* the show track stays aside when a new one is written over it */
static u8 KEEP[34000];static void keep(u8 back_){s16 i;u8 *k=KEEP;for(i=0;i<CHANGING;i++){if(back_)memcpy(changing[i].at,k,changing[i].size);else memcpy(k,changing[i].at,changing[i].size);k+=changing[i].size;}}
static void show_track(void){keep(1);}
static u8 track[TRACK_SIZE+4] __attribute__((aligned(4)));
/* the disk is small: the triangles of the show track lie on it packed */
static void unpack(const u8 *s,u32 n,u8 *d){u8 *e=d+n;while(d<e){u16 c=*s++;if(c<128){c++;while(c--)*d++=*s++;}else{u16 far=((const volatile u8*)s)[0]<<8;far|=((const volatile u8*)s)[1];const u8 *p=d-far;s+=2;c=(c&127)+3;while(c--)*d++=*p++;}}}
static void load_track(void){unpack(track_packed,TRACK_SIZE,track);whole(1,2,TRACK_SIZE,track);}
/* sixty pictures and fifty steps in a second: a picture may come without a step, only later by a part of it */
#define PART (part_now*43)
static u16 elapsed(void){static u16 last;static u8 seen;u16 n;while(frames==seen);__asm__ volatile("move.w #0x2700,%sr");seen=frames;part_now=sixth;n=ticks-last;last=ticks;__asm__ volatile("move.w #0x2000,%sr");return n>5?5:n;}
/* the picture: 140 points across, each almost twice as wide as high */
#define WIDE 140
#define HIGH 192
#define HORIZON 86
#define FOCAL 144
#define LOGO_X 0
#define LOGO_W 140
#define LOGO_H 40
#define PROBE 0x7ed00
#define SQUARE(v) ((s16)(mul(v,156)>>8))
static s16 widen(s16 d){d=mul(d,420)>>8;return d>127?127:d<-127?-127:d;}
#define WIDEN(d) widen(d)
#include "race.h"
void __attribute__((section(".text.start"))) start(void){
 s16 i;memset(&bss_from,0,&bss_to-&bss_from);CONTROL=1;CONTROL=128;REG(16)=0;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}
 for(i=0;i<25;i++)SID(i)=0;SID(5)=0x00;SID(6)=0x90;SID(19)=0x00;SID(20)=0xa0;SID(24)=15;MIX(0x200085)=1;MIX(0x200089)=220;for(i=0;i<8;i++){MIX(0x200091+4*i)=i<4?40:215;MIX(0x200093+4*i)=200;}MIX(0x2000b1)=128;MIX(0x2000b3)=220;MIX(0x2000bd)=128;MIX(0x2000bf)=120;quiet();
 keep(0);card_ready();REG(14)=4;__asm__ volatile("move.w #0x2000,%sr");evening();
}
