/* BOXER LEAGUE for the Amiga 500 with the G3P V2, made after ../deluxe/amiga.c. The game is in rules.h, draw.h and game.h. GPL-3.0-only. */
#include "base.h"
#define RG(a) (*(volatile u16*)(0xdff000+(a)))
#define RL(a) (*(volatile u32*)(0xdff000+(a)))
#define VIEW0 0x68000L
#define VIEW1 0x70000L
#define PANEL ((u8*)0x78000)                /* four planes of 40 x 55 */
#define COP ((u16*)0x7a800)
/* ---- the card */
register volatile u8 *card __asm__("a5");      /* always there, so that nobody has to fetch it before every byte */
#define STATUS card[0]
#define CONTROL card[4]
#define PROFILE card[6]
#define B(v) (*(volatile u8*)(card+0x20)=(v))
#define W(v) (*(volatile u16*)(card+0x40)=(v))
static void ready(void){while(!(STATUS&1))if(STATUS&128)for(;;)RG(0x180)=0xf00;}
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
static void part(u8 id,u16 at,const u8 *p,u16 n){volatile u32 *q=(volatile u32*)(card+0x20);const u32 *s=(const u32*)p;u16 k=n>>2;ready();B(8);B(n+3);B(id);W(at);while(k--)*q=*s++;p=(const u8*)s;for(k=n&3;k;k--)B(*p++);}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;upload(id,w,h);while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;}}
/* a command with twelve words of a matrix, words turned round by the port */
static void matrix(u8 op,const s16 *m){volatile u32 *q=(volatile u32*)(card+0x40);const u32 *s=(const u32*)m;B(op);B(24);*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s;}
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
static void turn_to(u8 n){u32 a=n?VIEW1:VIEW0;s16 i;const u16 *p=paint[n];for(i=0;i<4;i++,a+=8000){view_planes[i*4+1]=a>>16;view_planes[i*4+3]=a;}for(i=0;i<16;i++)view_colours[i*2+1]=p[i];}
/* ---- sound: the hall or the music on two voices, blows on the third, the referee and the bell on the fourth */
static u16 step,beat,vol[2],left_[4],sway;static u8 playing,murmur,loop_sound,hall_on;
static void voice(u16 n,const s8 *s,u16 len,u16 per,u16 v){u32 a=0xa0+n*16;s16 k;RG(0x96)=1<<n;for(k=0;k<60;k++)(void)RG(6);RL(a)=(u32)s;RG(a+4)=len>>1;RG(a+6)=per;RG(a+8)=v;RG(0x96)=0x8200|1<<n;}
#define TICK_ BLOCK0
static void effect(u8 n,u16 v){
 const struct voice *q=voices+n;u8 c=n<=WHOOSH?2:3;if(n==CLAPS){__asm__ volatile("move.w #0x2700,%sr");left_[1]=0;hall_on|=2;voice(1,samples+q->at,q->size,q->rate,34);__asm__ volatile("move.w #0x2000,%sr");return;}
 __asm__ volatile("move.w #0x2700,%sr");voice(c,samples+q->at,q->size,q->rate,v>64?64:v);left_[c]=divu((u32)divu((u32)q->size*50,1000)*q->rate,3547)+2;__asm__ volatile("move.w #0x2000,%sr");
}
static void quiet(void){RG(0xa8)=RG(0xb8)=0;}
static void quiet_voice(void){hall_on&=~2;RG(0x96)=2;}
static void voices_on(void){if(loop_sound&&!(hall_on&2))effect(loop_sound,34);}
static u8 mood_now(void);
static void hush(void){playing=0;vol[0]=vol[1]=0;RG(0x96)=3;hall_on=0;}
static void music(void){
 s16 i;for(i=2;i<4;i++)if(left_[i]&&!--left_[i])RG(0x96)=1<<i;
 if(murmur&&!playing){if(!(hall_on&1)){hall_on|=1;voice(0,samples+voices[CROWD].at,voices[CROWD].size,voices[CROWD].rate+60,4);}sway+=3;RG(0xa8)=5+mood_now()+(sine[(sway*5)&1023]>>12);return;}
 if(!playing){if(hall_on&1||vol[0]){hall_on&=~1;vol[0]=0;RG(0x96)=1;}return;}hall_on=0;
 if(!beat--){beat=5;if(box_[step]){vol[0]=24;voice(0,waves,32,box_[step],24);}if(!(step&1)&&deep[step>>1]){vol[1]=34;voice(1,waves+32,32,deep[step>>1],34);}step=(step+1)&127;}
 if(!(ticks&1)&&vol[0])RG(0xa8)=--vol[0];if(!(ticks&1)&&vol[1]>9)RG(0xb8)=--vol[1];
}
static volatile u8 stick[2],pause,selected,keys_;
/* a key: twice in the register, upside down. Z guards, space is fire, F2 changes the view, F3 stops the time */
static void keyboard(void){u8 v,k;s16 i;if(!(*(volatile u8*)0xbfed01&8))return;v=~*(volatile u8*)0xbfec01;k=v>>1;*(volatile u8*)0xbfee01|=0x40;for(i=0;i<90;i++)(void)RG(6);*(volatile u8*)0xbfee01&=~0x40;if(v&1){if(k==0x31)keys_&=~32;if(k==0x40)keys_&=~16;}else{if(k==0x31)keys_|=32;if(k==0x40)keys_|=16;if(k==0x51)selected=1;if(k==0x52)pause^=1;}}
static u8 select_hit(void){u8 s=selected;selected=0;return s;}
static void __attribute__((interrupt)) blank(void){
 u8 s;RG(0x9c)=0x20;RG(0x9c)=0x20;
 if(card){s=STATUS;if(moving&&s&4){moving=0;turn_to(shown);CONTROL=2;s&=~4;}
  if(s&8&&!moving){shown^=1;CONTROL=4;moving=1;pending--;}}
 keyboard();{u16 j=RG(0x0c);u8 v=(j&2?8:0)|(j&0x200?4:0)|((j^j>>1)&1?2:0)|((j>>8^j>>9)&1?1:0);if(!(*(volatile u8*)0xbfe001&128))v|=16;if(!(RG(0x16)&0x4000))v|=32;stick[0]=v|keys_;}
 if(pause){RG(0xa8)=RG(0xb8)=0;return;}ticks++;music();
}
static void begin(void){while(pending>=2);ready();B(0x20);B(4);{u32 a=next?VIEW1:VIEW0;W(a);W(a>>16);}}
static void finish(const u16 *p){paint[next]=p;next^=1;ready();B(15);B(0);__asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");}
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last);voices_on();n=ticks-last;last=ticks;return n>5?5:n;}
static void note(s16 y,const char *s){s16 n=0,x,r;while(s[n])n++;for(x=20-(n>>1);*s;s++,x++)for(r=0;r<8;r++)((u8*)VIEW0)[mul(y+r,40)+x]=font8[((*s-32)<<3)+r];}
#define WIDE 320
#define HIGH 200
#define TIMES 2
#define SY(y) (mul(y,267)>>8)
#define PROBE 0x110
#define FRAMES_IN_MEMORY
#define WIDEN(d) (d)
#include "rules.h"
#include "memory.h"
#include "draw.h"
#include "game.h"
#include "setup.h"
static u8 mood_now(void){return mood;}
void __attribute__((section(".text.start"))) start(void){
 s16 i;RG(0x9a)=0x7fff;RG(0x9c)=0x7fff;RG(0x96)=0x7fff;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);card=*(volatile u8**)0x100;
 memset((void*)VIEW0,0,0x12800);*(u32*)0x7a700=0;paint[0]=paint[1]=palette;build_copper();turn_to(0);*(volatile u8*)0xbfe201&=0x3f;*(volatile u32*)0x6c=(u32)blank;RL(0x80)=(u32)COP;RG(0x88)=0;
 for(i=0;i<4;i++)RG(0xa8+i*16)=0;RG(0x9e)=0x00ff;RG(0x34)=0xc000;RG(0x96)=0x83c0;
 if(!card){note(96,"THIS GAME NEEDS THE CARD G3P V2");RG(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");for(;;);}
 CONTROL=1;PROFILE=0x12;CONTROL=0x88;card_ready();shown=1;RG(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");evening();
}
