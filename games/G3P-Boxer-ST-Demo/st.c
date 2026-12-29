/* BOXER LEAGUE for the Atari ST and STE with the G3P V2 Lite in the cartridge port, made after ../deluxe/st.c. The game is in rules.h, draw.h and game.h.
 * Needs 1 MB of memory: movements, models and samples stay in it. GPL-3.0-only. */
#include "base.h"
#define SCREEN0 0xe0000L
#define SCREEN1 0xe8000L
#define FRAME 3200                           /* the picture has 160 lines, twenty black ones above and below */
#define IO8(a) (*(volatile u8*)(0xffff0000L+(a)))
#define IO16(a) (*(volatile u16*)(0xffff0000L+(a)))
/* ---- the card: a read is a write */
#define BYTES 0xfa8000L
#define WORDS 0xfb8000L
#define STATUS (*(volatile u8*)0xfa8600L)
#define CONTROL(v) ((void)*(volatile u8*)(0xfa8200L+2*(v)))
static inline void B(u8 v){s16 a=v;a+=a;__asm__ volatile("tst.b (%0,%1.w)"::"a"(BYTES),"d"(a):"cc");}
static inline void W15(s16 v){v+=v;__asm__ volatile("tst.b (%0,%1.w)"::"a"(WORDS),"d"(v):"cc");}
static inline void W(s16 v){if((u16)(v+0x4000)<0x8000)W15(v);else{B(v);B((u16)v>>8);}}
static volatile u8 *card;
static void stop(void){for(;;)IO16(0x8240)=0x700;}
static void ready(void){while(!(STATUS&1))if(STATUS&128)stop();}
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
static void bytes(const u8 *p,u16 n){u32 port=BYTES;u16 d;n--;__asm__ volatile("1: moveq #0,%2\n\tmove.b (%0)+,%2\n\tadd.w %2,%2\n\ttst.b (%3,%2.w)\n\tdbra %1,1b":"+a"(p),"+d"(n),"=&d"(d):"a"(port):"cc","memory");}
static void part(u8 id,u16 at,const u8 *p,u16 n){ready();B(8);B(n+3);B(id);W(at);bytes(p,n);}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;upload(id,w,h);while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;}}
/* bones and places are never far from the middle, their words go in one read; a view may need whole numbers */
static void matrix(u8 op,const s16 *m){s16 i;B(op);B(24);if(op==0x29)for(i=0;i<12;i++)W(*m++);else{u32 port=WORDS;u32 d;__asm__ volatile(".rept 6\n\tmove.l (%0)+,%1\n\tadd.w %1,%1\n\tswap %1\n\tadd.w %1,%1\n\ttst.b (%2,%1.w)\n\tswap %1\n\ttst.b (%2,%1.w)\n\t.endr":"+a"(m),"=&d"(d):"a"(port):"cc","memory");}}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- sound: music and the hall on two voices of the YM2149; blows and voices are samples: by DMA on the STE, on the ST by the volume of the third voice,
 * six thousand times in a second by the timer A */
static volatile u16 ticks;static u16 step,beat,sway;static u8 vol[2],playing,ste,rank_now,murmur,loop_sound;
/* number of a register and its value in one instruction, the timer may come at any time */
static inline void ym(u8 r,u8 v){u16 d=r<<8|v;__asm__ volatile("movep.w %0,0(%1)"::"d"(d),"a"(0xffff8800L));}
static void tone(u8 c,u16 p){ym(c*2,p);ym(c*2+1,p>>8);}
static volatile u32 dac_at,dac_end,dac_from;static volatile u16 dac_step;
extern void dac(void);
__asm__(".text\n\t.even\n""dac: move.l %a0,-(%sp)\n\tmove.l dac_at,%a0\n\tmove.b #10,0xffff8800.w\n\tmove.b (%a0),0xffff8802.w\n\tadd.w dac_step,%a0\n\tcmp.l dac_end,%a0\n\tbcc.s 1f\n\tmove.l %a0,dac_at\n\tmove.l (%sp)+,%a0\n\trte\n"
"1:\tmove.l dac_from,%a0\n\tmove.l %a0,dac_at\n\tcmp.w #0,%a0\n\tbne.s 2f\n\tclr.b 0xfffffa19.w\n\tmove.b #10,0xffff8800.w\n\tclr.b 0xffff8802.w\n2:\tmove.l (%sp)+,%a0\n\trte");
static u8 sounding(void){return ste?IO8(0x8901)&1:IO8(0xfa19)&15;}
static u8 rank_of(u8 n){return n==KO?9:n>=N1&&n<=STOP?8:n==KNOCK?7:n==BELL_||n==FALL_?6:n>=HEAVY0&&n<HEAVY0+3?5:n>=LIGHT0&&n<LIGHT0+3?4:n==BLOCK0||n==BLOCK0+1?3:n==WHOOSH?1:n==CLAPS||n==CROWD?0:2;}
static void quiet_voice(void){if(ste)IO8(0x8901)=0;else{IO8(0xfa19)=0;ym(10,0);}rank_now=0;}
static void sample(u8 n){
 u32 a=(u32)(samples+voices[n].at),e=a+voices[n].size;u8 again=n==CLAPS;
 if(ste){IO8(0x8901)=0;IO8(0x8903)=a>>16;IO8(0x8905)=a>>8;IO8(0x8907)=a;IO8(0x890f)=e>>16;IO8(0x8911)=e>>8;IO8(0x8913)=e;IO8(0x8921)=0x80|voices[n].rate;IO8(0x8901)=again?3:1;return;}
 IO8(0xfa19)=0;dac_at=a;dac_end=e;dac_from=again?a:0;dac_step=1+voices[n].rate;IO8(0xfa1f)=98;IO8(0xfa19)=1;
}
#define TICK_ BLOCK0
static void effect(u8 n,u16 v){(void)v;if(sounding()&&rank_now&&rank_of(n)<rank_now)return;rank_now=rank_of(n);sample(n);}
static void voices_on(void){if(loop_sound&&!sounding()){rank_now=0;sample(loop_sound);}}
static u8 mood_now(void);
static void music(void){
 if(!playing){if(murmur){u8 m=mood_now(),a;sway+=3;a=5+(m>>1)+(sine[(sway*5)&1023]>13000);ym(7,0xf5);ym(6,26-m);ym(8,a>13?13:a);}else ym(8,0);ym(9,0);return;}
 ym(7,0xfc);if(!beat--){beat=5;if(box_[step]){vol[0]=12;tone(0,box_[step]);}if(!(step&1)&&deep[step>>1]){vol[1]=12;tone(1,deep[step>>1]);}step=(step+1)&127;}
 else{if(!(beat&1)&&vol[0])vol[0]--;if(!(beat&1)&&vol[1]>5)vol[1]--;}
 ym(8,vol[0]);ym(9,vol[1]);
}
static void hush(void){playing=0;vol[0]=vol[1]=0;}
/* ---- picture: two screens. The new address counts from the next blank, only then is the old screen free */
static volatile u8 turning,stick[2],joy_,keys_;static u8 back,waiting,pending;static volatile u8 pause,selected;static const u16 *paint,*volatile paint_next,*volatile paint_now;
#define COLOURS(p) {const u32 *s_=(const u32*)(p);volatile u32 *d_=(volatile u32*)0xffff8240L;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_=*s_;}
static void __attribute__((interrupt)) blank(void){
 if(turning){paint_now=paint_next;turning=0;}COLOURS(paint_now);stick[0]=joy_|keys_;if(pause){ym(8,0);ym(9,0);return;}ticks++;music();
}
/* sticks come as FE or FF and a state; space is fire too, Z guards, F2 changes the view, F3 stops the time */
static void __attribute__((interrupt)) keys(void){
 static u8 expect;while(IO8(0xfc00)&1){u8 v=IO8(0xfc02);if(expect){if(expect==2)joy_=(v&15)|(v&128?16:0);expect=0;}else if(v>=0xfe)expect=v-0xfd;else if(v==0x39)keys_|=16;else if(v==0xb9)keys_&=~16;else if(v==0x2c)keys_|=32;else if(v==0xac)keys_&=~32;else if(v==0x3c)selected=1;else if(v==0x3d)pause^=1;}while(IO8(0xfc04)&1)(void)IO8(0xfc06);
}
static u8 select_hit(void){u8 s=selected;selected=0;return s;}
extern void copy_lines(const void *from,void *to,u32 more); /* 312 bytes at once, one time more than asked */
__asm__(".text\n\t.even\n""copy_lines: movem.l %d2-%d7/%a2-%a6,-(%sp)\n\tmove.l 48(%sp),%a0\n\tmove.l 52(%sp),%a1\n\tmove.l 56(%sp),-(%sp)\n"
"1:\n\t.set at,0\n\t.rept 6\n\tmovem.l (%a0)+,%d0-%d7/%a2-%a6\n\tmovem.l %d0-%d7/%a2-%a6,at(%a1)\n\t.set at,at+52\n\t.endr\n\tlea 312(%a1),%a1\n\tsubq.w #1,2(%sp)\n\tbpl.s 1b\n\taddq.l #4,%sp\n"
"\tmovem.l (%sp)+,%d2-%d7/%a2-%a6\n\trts");
static void fetch(void){ /* the picture the card has finished comes to the hidden screen while the card may draw the next one */
 u8 s;while(!((s=STATUS)&8))if(s&128)stop();while(turning);{u32 to=(back?SCREEN1:SCREEN0)+FRAME;copy_lines((const void*)0xfa0000L,(void*)to,81);copy_lines((const void*)(0xfa0000L+25288),(void*)(to+25288),0);}CONTROL(4);
 __asm__ volatile("move.w #0x2700,%sr");IO8(0x8203)=back?SCREEN1>>8:SCREEN0>>8;paint_next=paint;turning=1;__asm__ volatile("move.w #0x2300,%sr");back^=1;waiting=0;
}
static void begin(void){if(waiting)fetch();ready();}
static const u16 *colours(const u16 *p){return ste?p+32:p;}
static void finish(const u16 *p){ready();B(15);B(0);paint=colours(p);waiting=1;}
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last);voices_on();n=ticks-last;last=ticks;return n>5?5:n;}
static void note(s16 y,const char *s){s16 n=0,x,r;while(s[n])n++;for(x=20-(n>>1);*s;s++,x++)for(r=0;r<8;r++)((u8*)SCREEN0)[mul(y+r,160)+((x>>1)<<3)+(x&1)]=font8[((*s-32)<<3)+r];}
#define WIDE 320
#define HIGH 160
#define TIMES 2
#define SY(y) (mul(y,427)>>9)
#define PROBE 0x600
#define FRAMES_IN_MEMORY
#define WIDEN(d) (d)
#include "rules.h"
#include "memory.h"
#include "draw.h"
#include "game.h"
#include "setup.h"
static u8 mood_now(void){return mood;}
void __attribute__((section(".text.start"))) start(void){
 u32 *jar=*(u32**)0x5a0,i;IO8(0xfa07)=0;IO8(0xfa09)=0;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);for(;jar&&jar[0];jar+=2)if(jar[0]==0x5f4d4348&&jar[1]>>16==1)ste=1;
 memset((void*)SCREEN0,0,32000);memset((void*)SCREEN1,0,32000);IO8(0x8260)=0;IO8(0x8201)=SCREEN0>>16;IO8(0x8203)=0;if(ste)IO8(0x820d)=0;paint_now=paint_next=paint=colours(palette);back=1;
 if(!ste)for(i=0;i<sizeof samples;i++)samples[i]=steps[(u8)(samples[i]+128)]; /* sixteen steps of the volume instead of a sample */
 ym(14,7);ym(7,0xfc);ym(8,0);ym(9,0);ym(10,0);*(volatile u32*)0x70=(u32)blank;*(volatile u32*)0x118=(u32)keys;*(volatile u32*)0x134=(u32)dac;IO8(0xfa17)=0x40;IO8(0xfa19)=0;IO8(0xfa1b)=0;IO8(0xfa07)=0x20;IO8(0xfa13)=0x20;IO8(0xfa09)=0x40;IO8(0xfa15)=0x40;
 IO8(0xfc00)=0x96;while(!(IO8(0xfc00)&2));IO8(0xfc02)=0x14;(void)IO8(0xfc02);__asm__ volatile("move.w #0x2300,%sr");
 if(*(volatile u16*)0xfa8602L!=0x5003){note(90,"THIS GAME NEEDS THE CARD G3P V2 LITE");for(;;);}
 CONTROL(1);card_ready();evening();
}
