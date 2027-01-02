/* BOXER LEAGUE for the Apple IIe: the whole game runs on the 68000 of the Dream and G3P card, the card writes double hi-res by DMA; the 6502 sends the
 * sticks and shows the finished page (../apple/main.a65). 140 points across, sixteen colours that never change: the builder turns the colours of the game
 * into those. Sound as with the Dream of the 7800 (dream.c). The game is in rules.h, draw.h and game.h. GPL-3.0-only. */
#include "base.h"
#define REG(n) (*(volatile u8*)(0x200001L+2*(n)))
#define LEFT(n) (*(volatile u8*)(0x200101L+2*(n)))
#define RIGHT(n) (*(volatile u8*)(0x200121L+2*(n)))
#define SID(n) (*(volatile u8*)(0x200141L+2*(n)))
#define MIX(a) (*(volatile u8*)(a))
#define STICKS ((volatile u8*)0x7ee00)       /* written by the 6502 */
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
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- sound: a pair of POKEYs a little out of tune for the music and the hall, ADPCM for steps, blows and voices, the SID adds the thud of a knockdown */
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],echo_at,playing,rank_now,rumble;static u8 trail[8];
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void quiet(void){s16 i;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}
static u8 murmur,loop_sound;static u16 sway;
static u8 rank_of(u8 n){return n==KO?9:n>=N1&&n<=STOP?8:n==KNOCK?7:n==BELL_||n==FALL_?6:n>=HEAVY0&&n<HEAVY0+3?5:n>=LIGHT0&&n<LIGHT0+3?4:n==BLOCK0||n==BLOCK0+1?3:n==WHOOSH?1:n==CLAPS||n==CROWD?0:2;}
static void sample(u8 n,u8 loud,u8 mode){const struct voice *v=voices+n;u32 *d=(u32*)0x80000L;const u32 *s=(const u32*)v->at;s16 k=(v->size+3)>>2;REG(16)=0;while(--k>=0)*d++=*s++;REG(17)=v->rate;REG(18)=v->size>>8;REG(19)=v->size;REG(22)=loud>63?63:loud;REG(16)=mode;if(n==FALL_){SID(0)=0;SID(1)=3;SID(4)=0x81;rumble=20;}}
#define TICK_ BLOCK0
static void effect(u8 n,u16 v){if(REG(16)&1&&rank_now!=0&&rank_of(n)<rank_now)return;rank_now=rank_of(n);sample(n,v,n==CLAPS||n==CROWD&&0?11:1);}
static void quiet_voice(void){REG(16)=0;rank_now=0;}
static void voices_on(void){if(loop_sound&&!(REG(16)&1)){rank_now=0;sample(loop_sound,56,11);}}
static u8 mood_now(void);
static void music(void){
 u8 e;if(rumble&&!--rumble)SID(4)=0x80;if(murmur){u8 m=mood_now(),a,b;sway+=3;if(!(sway&3)){a=1+(m>>1)+(sine[(sway*5)&1023]>13000);b=1+(m>>1)+(sine[(sway*7+300)&1023]>12500);if(a>9)a=9;if(b>9)b=9;tone(&LEFT(0),1,420+(sine[sway&1023]>>7)-m*9);tone(&RIGHT(0),1,470+(sine[(sway+400)&1023]>>7)-m*9);LEFT(7)=0x80|a;RIGHT(7)=0x80|b;}if(!playing)return;}
 else if(!playing){LEFT(7)=0xa0;RIGHT(7)=0xa0;return;}
 if(!beat--){beat=6;if(box_[step]){vol[0]=9;tone(&LEFT(0),0,box_[step]);tone(&RIGHT(0),0,box_[step]+3);}if(!(step&1)&&deep[step>>1]){vol[1]=9;tone(&LEFT(0),1,deep[step>>1]);tone(&RIGHT(0),1,deep[step>>1]+7);}step=(step+1)&127;}
 else{if(!(beat&1)&&vol[0])vol[0]--;if(vol[1]>2&&!(beat&1))vol[1]--;}
 trail[echo_at&7]=vol[0];echo_at++;e=trail[echo_at&7];level(&LEFT(0),0,vol[0]);level(&RIGHT(0),0,e>1?e-2:0);level(&LEFT(0),1,vol[1]);level(&RIGHT(0),1,vol[1]);
}
static void hush(void){playing=0;vol[0]=vol[1]=0;quiet();}
/* ---- blank: sticks and music. The rules know fifty steps in a second. the second button (or G on the keyboard) guards, W changes the view */
static volatile u8 stick[2];static volatile u8 frames,selected;static u8 sixth,page,oldup;
void blank(void){u8 b=STICKS[1],s=STICKS[0];REG(5)=4;if(s&64)s=(s&15)|32;stick[0]=s|(b&16?32:0);if(b&1&&!oldup)selected=1;oldup=b&1;music();frames++;sixth+=5;if(sixth>=6){sixth-=6;ticks++;}}
static u8 select_hit(void){u8 s=selected;selected=0;return s;}
static void begin(void){ready();}
static void finish(const u8 *p){(void)p;ready();B(0x20);B(4);W(page?0x4000:0x2000);W(0);B(15);B(0);while(!(STATUS&4))if(STATUS&128)for(;;);CONTROL=2;REG(4)=page;page^=1;}
static u16 elapsed(void){static u16 last;static u8 seen;u16 n;while(frames==seen);seen=frames;voices_on();n=ticks-last;last=ticks;return n>5?5:n;}
static const u8 palette[1],palette_flash[1];
#define WIDE 140
#define HIGH 192
#define TIMES 1
#define SY(y) (y)
/* 160 columns of the layout are 140 points: seven of eight */
#define SX(x) ((s16)(mul((x),7)>>3))
#define SW(x,w) (SX((x)+(w))-SX(x))
#define OWN_TEXT
#define PROBE 0x7ed00
#define FRAMES_IN_MEMORY
#define WIDEN(d) (d)
#include "rules.h"
#include "memory.h"
static void box(s16 x,s16 y,s16 w,s16 h,u8 m);
static s16 width(const char *s);
static void text(s16 x,s16 y,const char *s,u8 c);
static void centre(s16 y,const char *s,u8 c);
#include "draw.h"
/* A letter has six points, and five when the line would not fit; a line that would end outside the picture moves left */
static void glyphs(s16 x,s16 y,const char *s,u8 c,s16 pitch){u8 k=0;s16 w=c==LARGE_?8:6,h=c==LARGE_?16:8;for(;*s;s++,x+=pitch){if(*s==' ')continue;if(!(k++&7))ready();B(11);B(14);B(A_FONT+c);W(x);W(y);W(pitch<w?pitch:w);W(h);W(mul(*s-32,w));W(0);B(4);}}
static void text(s16 x,s16 y,const char *s,u8 c){s16 n=width(s),w=c==LARGE_?8:6;if(mul(n,w)>140)w--;x=SX(x);if(x+mul(n,w)>140)x=140-mul(n,w);glyphs(x,y,s,c,w);}
static void centre(s16 y,const char *s,u8 c){s16 n=width(s),w=c==LARGE_?8:6;if(mul(n,w)>140)w--;glyphs((140-mul(n,w))>>1,y,s,c,w);}
#include "game.h"
#include "setup.h"
static u8 mood_now(void){return mood;}
static void unpack_motion(void){const u8 *h=motion,*l=motion+FRAMES*156;s16 c,i;for(c=0;c<156;c++){s16 *o=frames_+c,was=0;for(i=0;i<FRAMES;i++,o+=156){u16 z=*h++<<8|*l++;was+=(z>>1)^-(z&1);*o=was;}}}
void __attribute__((section(".text.start"))) start(void){
 s16 i;memset(&__bss_from,0,&__bss_to-&__bss_from);CONTROL=1;CONTROL=128;REG(16)=0;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}
 for(i=0;i<25;i++)SID(i)=0;SID(5)=0x0a;SID(6)=0x00;SID(24)=15;MIX(0x200085)=1;MIX(0x200089)=220;for(i=0;i<8;i++){MIX(0x200091+4*i)=i<4?40:215;MIX(0x200093+4*i)=200;}MIX(0x2000b1)=128;MIX(0x2000b3)=220;MIX(0x2000bd)=128;MIX(0x2000bf)=120;quiet();
 unpack_motion();card_ready();REG(14)=4;__asm__ volatile("move.w #0x2000,%sr");evening();
}
