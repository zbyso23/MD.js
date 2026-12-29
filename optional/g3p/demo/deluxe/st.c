/* SERPENTINA DELUXE for the Atari ST and STE with the G3P V2 Lite in the cartridge port, made after ../st/game.c. The race itself is in race.h.
 * GPL-3.0-only. */
#include "../amiga/base.h"
#define SCREEN0 0x60000L
#define SCREEN1 0x68000L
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
static void material(u8 id,u8 a,u8 b){B(2);B(6);B(id);B(a==b?0:1);B(a);B(b);B(1);B(0);}
static void matrix(u8 op,const s16 *m){s16 i;B(op);B(24);if(op==0x23)for(i=0;i<12;i++)W(*m++);else{u32 port=WORDS;u16 d,n=2;__asm__ volatile("1:\n\t.rept 4\n\tmove.w (%0)+,%2\n\tadd.w %2,%2\n\ttst.b (%3,%2.w)\n\t.endr\n\tdbra %1,1b":"+a"(m),"+d"(n),"=&d"(d):"a"(port):"cc","memory");}}
/* one piece: twelve words of a matrix that only moves */
static void shift(s16 a,s16 b,s16 c){B(0x23);B(24);W15(256);W15(0);W15(0);W(a);W15(0);W15(256);W15(0);W(b);W15(0);W15(0);W15(256);W(c);}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- sound: a music box on two voices of the YM2149; blows and voices are samples on the STE and noise on the ST */
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],playing,ste;static u8 rank_now,left;static s16 pitch,slide;static u16 loud;static u8 fade;
static u16 motor;
static void ym(u8 r,u8 v){IO8(0x8800)=r;IO8(0x8802)=v;}
static void tone(u8 c,u16 p){ym(c*2,p);ym(c*2+1,p>>8);}
static const struct{u8 rank,length;s16 pitch,slide;u8 loud,fade,mix;}noises[6]={{3,9,0x11c,0,12,14,0xf8},{4,20,0x8e,0,12,9,0xf8},{5,42,0x380,40,15,5,0xd8},{1,10,0xa0,3,8,10,0xf8},{0,6,0x700,60,11,24,0xdc},{2,16,0x500,70,15,14,0xd8}};
static void effect(u8 n,u16 v){
 __asm__ volatile("move.w #0x2700,%sr");(void)v;
 if(ste){if(!(IO8(0x8901)&1)||noises[n].rank>=rank_now){u32 a=(u32)(effects+effect_at[n]),e=(u32)(effects+effect_at[n+1]);rank_now=noises[n].rank;IO8(0x8901)=0;IO8(0x8903)=a>>16;IO8(0x8905)=a>>8;IO8(0x8907)=a;IO8(0x890f)=e>>16;IO8(0x8911)=e>>8;IO8(0x8913)=e;IO8(0x8921)=0x80;IO8(0x8901)=1;}}
 else if(!left||noises[n].rank>=rank_now){rank_now=noises[n].rank;left=noises[n].length;pitch=noises[n].pitch;slide=noises[n].slide;loud=noises[n].loud<<4;fade=noises[n].fade;ym(7,noises[n].mix);}
 __asm__ volatile("move.w #0x2300,%sr");
}
static void music(void){
 if(left){left--;pitch+=slide;tone(2,pitch);ym(6,(pitch>>6)&31);loud=loud>fade?loud-fade:0;ym(10,left?loud>>4:0);}
 if(!playing){ym(8,0);if(motor)tone(1,motor);ym(9,motor?10:0);return;}
 if(!beat--){beat=6;if(box[step]){vol[0]=12;tone(0,box[step]);}if(!(step&7)){vol[1]=11;tone(1,deep[step>>3]);}step=(step+1)&127;}
 else{if(!(beat&3)&&vol[0])vol[0]--;if(!(beat&7)&&vol[1]>4)vol[1]--;}
 ym(8,vol[0]);ym(9,vol[1]);
}
static void quiet(void){}
static void engine(u16 speed){motor=speed?divu(125000L,speed):0;}
/* ---- picture: two screens. The new address counts from the next blank, only then is the old screen free */
static volatile u8 turning,stick[2];static u8 back,waiting,pending;static const u16 *paint,*volatile paint_next,*volatile paint_now;
#define COLOURS(p) {const u32 *s_=(const u32*)(p);volatile u32 *d_=(volatile u32*)0xffff8240L;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_=*s_;}
static void __attribute__((interrupt)) blank(void){
 if(turning){paint_now=paint_next;turning=0;}COLOURS(paint_now);ticks++;music();
}
static void __attribute__((interrupt)) keys(void){ /* sticks come as FE or FF and a state */
 static u8 expect;while(IO8(0xfc00)&1){u8 v=IO8(0xfc02);if(expect){stick[expect==2?0:1]=(v&15)|(v&128?16:0);expect=0;}else if(v>=0xfe)expect=v-0xfd;else if(v==0x39)stick[0]|=16;else if(v==0xb9)stick[0]&=~16;}while(IO8(0xfc04)&1)(void)IO8(0xfc06);
}
extern void copy(const void *from,void *to,u32 more); /* 312 bytes at once, one time more than asked */
__asm__(".text\n\t.even\n""copy: movem.l %d2-%d7/%a2-%a6,-(%sp)\n\tmove.l 48(%sp),%a0\n\tmove.l 52(%sp),%a1\n\tmove.l 56(%sp),-(%sp)\n"
"1:\n\t.set at,0\n\t.rept 6\n\tmovem.l (%a0)+,%d0-%d7/%a2-%a6\n\tmovem.l %d0-%d7/%a2-%a6,at(%a1)\n\t.set at,at+52\n\t.endr\n\tlea 312(%a1),%a1\n\tsubq.w #1,2(%sp)\n\tbpl.s 1b\n\taddq.l #4,%sp\n"
"\tmovem.l (%sp)+,%d2-%d7/%a2-%a6\n\trts");
static void fetch(void){ /* the picture the card has finished comes to the hidden screen while the card may draw the next one */
 u8 s;while(!((s=STATUS)&8))if(s&128)stop();while(turning);{u32 to=(back?SCREEN1:SCREEN0)+FRAME;static u8 whole_;if(whole_<4){whole_++;copy((const void*)0xfa0000L,(void*)to,81);copy((const void*)(0xfa0000L+25288),(void*)(to+25288),0);}else copy((const void*)(0xfa0000L+960),(void*)(to+960),75);} /* the frame above and below stays, lines 6 to 153 change */
 CONTROL(4);
 __asm__ volatile("move.w #0x2700,%sr");IO8(0x8203)=back?SCREEN1>>8:SCREEN0>>8;paint_next=paint;turning=1;__asm__ volatile("move.w #0x2300,%sr");back^=1;waiting=0;
}
static void begin(void){if(waiting)fetch();ready();}
static void finish(void){ready();B(15);B(0);waiting=1;}
static u8 sticks(void){return stick[0];}
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last);n=ticks-last;last=ticks;return n>5?5:n;}
static void note(s16 y,const char *s){s16 n=0,x,r;while(s[n])n++;for(x=20-(n>>1);*s;s++,x++)for(r=0;r<8;r++)((u8*)SCREEN0)[mul(y+r,160)+((x>>1)<<3)+(x&1)]=font8[((*s-32)<<3)+r];}
#define WIDE 320
#define HIGH 160
#define HORIZON 62
#define FOCAL 200
#define LOGO_X 0
#define LOGO_W 320
#define LOGO_H 40
#define PROBE 0x600
#define SQUARE(v) (v)
#define WIDEN(d) (d)
/* the show track stays aside when a new one is written over it */
static u8 KEEP[34000];static void keep(u8 back_){s16 i;u8 *k=KEEP;for(i=0;i<CHANGING;i++){if(back_)memcpy(changing[i].at,k,changing[i].size);else memcpy(k,changing[i].at,changing[i].size);k+=changing[i].size;}}
static void show_track(void){keep(1);}
static void load_track(void){whole(1,2,TRACK_SIZE,track);}
#define RACE_MUSIC 0
static void brake(u8 on){static u8 n;if(on&&!(++n&3))effect(3,30);}
#include "race.h"
void __attribute__((section(".text.start"))) start(void){
 s16 i;u32 *jar=*(u32**)0x5a0;IO8(0xfa07)=0;IO8(0xfa09)=0;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);for(;jar&&jar[0];jar+=2)if(jar[0]==0x5f4d4348&&jar[1]>>16==1)ste=1;
 memset((void*)SCREEN0,0,32000);memset((void*)SCREEN1,0,32000);IO8(0x8260)=0;IO8(0x8201)=SCREEN0>>16;IO8(0x8203)=0;if(ste)IO8(0x820d)=0;paint_now=paint_next=paint=ste?palette_ste:palette;back=1;
 ym(14,7);ym(7,0xfc);ym(8,0);ym(9,0);ym(10,0);ym(11,0);*(volatile u32*)0x70=(u32)blank;*(volatile u32*)0x118=(u32)keys;IO8(0xfa17)=0x40;IO8(0xfa1b)=0;IO8(0xfa09)=0x40;IO8(0xfa15)=0x40;
 IO8(0xfc00)=0x96;while(!(IO8(0xfc00)&2));IO8(0xfc02)=0x14;(void)IO8(0xfc02);__asm__ volatile("move.w #0x2300,%sr");
 if(*(volatile u16*)0xfa8602L!=0x5003){note(90,"TAHLE HRA POTREBUJE KARTU G3P V2 LITE");for(;;);}
 CONTROL(1);keep(0);card_ready();(void)i;evening();
}
