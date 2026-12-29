/* SERPENTINA DELUXE for the Amiga 500 with the G3P V2, made after ../amiga/game.c. The race itself is in race.h. GPL-3.0-only. */
#include "base.h"
#define R(a) (*(volatile u16*)(0xdff000+(a)))
#define P(a) (*(volatile u32*)(0xdff000+(a)))
#define VIEW0 0x68000L
#define VIEW1 0x70000L
#define PANEL ((u8*)0x78000)                /* four planes of 40 x 55 */
#define COP ((u16*)0x7a800)
/* ---- the card */
static volatile u8 *card;
#define STATUS card[0]
#define CONTROL card[4]
#define PROFILE card[6]
#define B(v) (*(volatile u8*)(card+0x20)=(v))
#define W(v) (*(volatile u16*)(card+0x40)=(v))
static void ready(void){while(!(STATUS&1))if(STATUS&128)for(;;)R(0x180)=0xf00;}
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
static void part(u8 id,u16 at,const u8 *p,u16 n){volatile u32 *q=(volatile u32*)(card+0x20);const u32 *s=(const u32*)p;u16 k=n>>2;ready();B(8);B(n+3);B(id);W(at);while(k--)*q=*s++;p=(const u8*)s;for(k=n&3;k;k--)B(*p++);}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;upload(id,w,h);while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;}}
/* a command with twelve words of a matrix, words turned round by the port */
static void matrix(u8 op,const s16 *m){volatile u32 *q=(volatile u32*)(card+0x40);const u32 *s=(const u32*)m;B(op);B(24);*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s;}
/* one piece: twelve words of a matrix that only moves */
static void shift(s16 a,s16 b,s16 c){volatile u32 *q=(volatile u32*)(card+0x40);B(0x23);B(24);*q=0x1000000;*q=(u16)a;*q=0x100;*q=(u16)b;*q=0;*q=0x1000000|(u16)c;}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- picture: two buffers, the finished one is shown in the blank, then the card may write the other */
static volatile u16 ticks;static volatile u8 pending,moving,shown;static u8 next;static const u16 *volatile paint[2];static u16 *view_planes,*view_colours;
static u16 *cm(u16 *c,u16 r,u16 v){*c++=r;*c++=v;return c;}
static u16 *cp(u16 *c,u16 r,u32 v){c=cm(c,r,v>>16);return cm(c,r+2,v);}
static void build_copper(void){
 u16 *c=COP;s16 i;for(i=0;i<8;i++)c=cp(c,0x120+i*4,0x7a700);c=cm(c,0x102,0);c=cm(c,0x104,0);c=cm(c,0x108,0);c=cm(c,0x10a,0);c=cm(c,0x8e,0x2c81);c=cm(c,0x90,0x2cc1);c=cm(c,0x92,0x38);c=cm(c,0x94,0xd0);
 c=cm(c,0x2007,0xfffe); /* the blank interrupt changes what follows, the copper must not be faster */
 view_planes=c;for(i=0;i<4;i++)c=cp(c,0xe0+i*4,VIEW0+i*8000L);view_colours=c;for(i=0;i<16;i++)c=cm(c,0x180+i*2,0);c=cm(c,0x100,0x4200);
 c=cm(c,0xf407,0xfffe);c=cm(c,0x100,0x0200);for(i=0;i<4;i++)c=cp(c,0xe0+i*4,(u32)PANEL+i*2200L);for(i=0;i<16;i++)c=cm(c,0x180+i*2,0);c=cm(c,0xf507,0xfffe);c=cm(c,0x100,0x4200);c=cm(c,0xffff,0xfffe);
}
static void show(u8 n){u32 a=n?VIEW1:VIEW0;s16 i;const u16 *p=paint[n];for(i=0;i<4;i++,a+=8000){view_planes[i*4+1]=a>>16;view_planes[i*4+3]=a;}for(i=0;i<16;i++)view_colours[i*2+1]=p[i];}
/* ---- sound: a music box on two voices, effects on the other two */
static u16 step,beat,vol[2],rest[2];static u8 playing=1,side;
static void voice(u16 n,const s8 *s,u16 len,u16 per,u16 v){u32 a=0xa0+n*16;s16 k;R(0x96)=1<<n;for(k=0;k<60;k++)(void)R(6);P(a)=(u32)s;R(a+4)=len>>1;R(a+6)=per;R(a+8)=v;R(0x96)=0x8200|1<<n;}
static void effect(u8 n,u16 v){side^=1;voice(2+side,effects+effect_at[n],effect_at[n+1]-effect_at[n],EFFECT_RATE-20+rnd(40),v);rest[side]=divu((u32)(effect_at[n+1]-effect_at[n])*50,EFFECT_HZ)+1;}
static u8 roar;
static void quiet(void){R(0xa8)=R(0xb8)=0;}
static void engine(u16 speed){if(playing)return;if(!speed){R(0xb8)=0;roar=0;return;}if(!roar){voice(1,motor_wave,32,1000,20);roar=1;}R(0xb6)=divu(3546895L/16,speed);R(0xb8)=22;}
static void music(void){
 s16 i;for(i=0;i<2;i++)if(rest[i]&&!--rest[i])R(0x96)=1<<(2+i);if(!playing){R(0xa8)=0;return;}roar=0;
 if(!beat--){beat=6;if(box[step]){vol[0]=22;voice(0,waves,32,box[step],22);}if(!(step&7)){vol[1]=30;voice(1,waves+32,32,deep[step>>3],30);}step=(step+1)&127;}
 if(!(ticks&3)&&vol[0])R(0xa8)=--vol[0];if(!(ticks&7)&&vol[1]>9)R(0xb8)=--vol[1];
}
static volatile u8 stick[2],key;static u8 mouse;
static void __attribute__((interrupt)) blank(void){
 u8 s;R(0x9c)=0x20;R(0x9c)=0x20;ticks++;
 if(card){s=STATUS;if(moving&&s&4){moving=0;show(shown);CONTROL=2;s&=~4;}
  if(s&8&&!moving){shown^=1;CONTROL=4;moving=1;pending--;}}
 {s16 i;for(i=0;i<2;i++){u16 j=R(i?0x0a:0x0c);u8 v=(j&2?8:0)|(j&0x200?4:0)|((j^j>>1)&1?2:0)|((j>>8^j>>9)&1?1:0);if(!(*(volatile u8*)0xbfe001&(i?64:128)))v|=16;stick[i]=v;}}
 music();
}
static void begin(void){while(pending>=2);ready();B(0x20);B(4);{u32 a=next?VIEW1:VIEW0;W(a);W(a>>16);}}
static void finish(void){paint[next]=palette;next^=1;ready();B(15);B(0);__asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");}
static u8 sticks(void){return stick[0];}
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last);n=ticks-last;last=ticks;return n>5?5:n;}
static void note(s16 y,const char *s){s16 n=0,x,r;while(s[n])n++;for(x=20-(n>>1);*s;s++,x++)for(r=0;r<8;r++)((u8*)VIEW0)[mul(y+r,40)+x]=font8[((*s-32)<<3)+r];}
#define WIDE 320
#define HIGH 200
#define HORIZON 90
#define FOCAL 200
#define LOGO_X 0
#define LOGO_W 320
#define LOGO_H 48
#define PROBE 0x110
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
 s16 i;R(0x9a)=0x7fff;R(0x9c)=0x7fff;R(0x96)=0x7fff;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);card=*(volatile u8**)0x100;
 memset((void*)VIEW0,0,0x12800);*(u32*)0x7a700=0;paint[0]=paint[1]=palette;build_copper();show(0);*(volatile u8*)0xbfe201&=0x3f;*(volatile u32*)0x6c=(u32)blank;P(0x80)=(u32)COP;R(0x88)=0;
 for(i=0;i<4;i++)R(0xa8+i*16)=0;R(0x9e)=0x00ff;R(0x96)=0x83c0;
 if(!card){note(96,"TAHLE HRA POTREBUJE KARTU G3P V2");R(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");for(;;);}
 CONTROL=1;PROFILE=0x12;CONTROL=8;keep(0);card_ready();shown=1;R(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");evening();
}
