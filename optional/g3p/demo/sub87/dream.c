/* RACE SUB-87 for the Atari 7800 with Dream and the G3P V2 Lite: the card, the picture MARIA reads from it, two POKEYs and the ADPCM voice; made after ../boxer/dream.c.
 * The game is in game.h and view.h; pictures, models and samples wait in the cartridge. GPL-3.0-only. */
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
/* ---- sound. Left POKEY: lead and bass; right: arpeggio, drums and shots by turns. Explosions and voices are ADPCM; what is less important does not interrupt the rest */
static volatile u16 ticks;static const u8 *volatile song_,*volatile song_from,*volatile song_end;static u8 beat,vol[3],drum,drum_t,zap_k,zap_t,rank_now;static u16 bass_;
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void quiet(void){s16 i;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}
static const u8 RANKS[]={2,5,4,3,2,3,1,4,9,9,9};
static void sound(u8 n){const struct voice *v=voices+n;u32 *d=(u32*)0x80000L;const u32 *s;s16 k=(v->size+3)>>2;if(REG(16)&1&&RANKS[n]<rank_now)return;rank_now=RANKS[n];CON(0x8000)=v->bank;s=(const u32*)(0x108000L+v->at);REG(16)=0;while(--k>=0)*d++=*s++;REG(17)=v->rate;REG(18)=v->size>>8;REG(19)=v->size;REG(22)=n>=V_WARNING?63:n==TING?30:54;REG(16)=1;}
static void zap(u8 k){zap_k=k;zap_t=k==5?16:k==2?7:9;}
static void music(u8 n){const u8 *p=(const u8*)(0x108000L+songs[n].at);s16 i,k=songs[n].size;song_=0;CON(0x8000)=songs[n].bank;for(i=0;i<k;i++)song_room[i]=p[i];song_from=song_room;song_end=song_room+k;beat=0;vol[0]=vol[1]=vol[2]=0;song_=song_from;}
static void hush(void){song_=0;vol[0]=vol[1]=vol[2]=0;quiet();}
static void quiet_all(void){hush();}
static u8 sixths;
static void tune(void){ /* sixty times in a second; a step takes a twelfth of a second here and on the Amiga: six of sixty, five of fifty */
 if(song_){if(!beat--){const u8 *p=song_;beat=5;if(p[0]&&p[0]!=255){vol[0]=11;tone(&LEFT(0),0,notes[p[0]]);}else if(!p[0]&&vol[0]>4)vol[0]=4;if(p[1]){vol[1]=8;tone(&RIGHT(0),0,notes[p[1]]);}if(p[2]&&p[2]!=255){vol[2]=11;bass_=notes[p[2]];tone(&LEFT(0),1,bass_);}else if(!p[2])vol[2]=vol[2]>3?3:vol[2];if(p[3]){drum=p[3];drum_t=0;}song_=p+4==song_end?song_from:p+4;}
  else{if(beat==2&&vol[0]>6)vol[0]--;if(vol[1]&&beat&1)vol[1]-=vol[1]>2?2:1;if(vol[2]>5&&beat==1)vol[2]--;}level(&LEFT(0),0,vol[0]);level(&LEFT(0),1,vol[2]);level(&RIGHT(0),0,vol[1]);}
 if(zap_t){static const u16 from[]={260,420,120,300,1500,2600},plus[]={90,60,26,120,190,(u16)-120};u8 a=zap_k==4||zap_k==5?0x80:0xa0;tone(&RIGHT(0),1,from[zap_k]+(9-zap_t)*plus[zap_k]);RIGHT(7)=a|(zap_t>6?7:zap_t);if(!--zap_t)RIGHT(7)=0xa0;return;}
 if(drum){u8 t=drum_t++;if(drum==1){tone(&RIGHT(0),1,2200+t*2600);RIGHT(7)=t<7?0xa0|(12-t):0xa0;if(t>7)drum=0;}else if(drum==2){tone(&RIGHT(0),1,t?150:900);RIGHT(7)=t<8?0x80|(11-t):0xa0;if(t>8)drum=0;}else{tone(&RIGHT(0),1,12);RIGHT(7)=t<(drum==4?7:2)?0x80|(drum==4?7-t:5):0xa0;if(t>7)drum=0;}}
}
/* ---- blank: the finished picture, its colours, sticks with two buttons and music. The rules know fifty steps in a second */
static volatile u8 stick[2];static volatile u8 pending,pause,again_,selected;static u8 sixth,oldpause,oldselect;static const u8 *volatile paint[4];static volatile u8 paint_in,paint_out;
void blank(void){
 REG(5)=4;if(STATUS&8){s16 i;const u8 *p=paint[paint_out++&3];CONTROL=4;for(i=1;i<16;i++)if(i&3)CON(0x20+i)=p[i];CON(0x20)=p[0];pending--;}
 {u8 s=~CON(0x280),b=~CON(0x282),p=b&8;stick[0]=s>>4|(CON(0x09)&0x80||!(CON(0x0c)&0x80)&&!(CON(0x08)&0x80)?16:0)|(CON(0x08)&0x80?32:0);if(p&&!oldpause){pause^=1;if(pause){quiet();REG(16)=0;}}oldpause=p;if(b&2&&!oldselect)selected=1;oldselect=b&2;if(b&1)again_=1;}
 if(pause)return;tune();sixth+=5;if(sixth>=6){sixth-=6;ticks++;}
}
static void screen(void){
 s16 z,k;u8 *d=LISTS+0x100;memset(LISTS,0,0x600);
#define ENTRY(f,at) {*d++=(f);*d++=(at)>>8;*d++=(at);}
 ENTRY(15,0xb000)ENTRY(6,0xb000)for(z=0;z<12;z++){u16 at=0x4000+(z/3)*0x1000+(z%3)*80;u8 *q=LISTS+0x200+z*32;for(k=0;k<3;k++){*q++=at+k*32;*q++=0xc0;*q++=(at+k*32)>>8;*q++=k<2?0:16;*q++=k*64;}ENTRY(15,0xb200+z*32)}for(k=0;k<3;k++)ENTRY(15,0xb000)
 REG(10)=0x40;REG(11)=0x87;while(REG(5)&0x40);while(!(REG(5)&0x40));CON(0x2c)=0xb1;CON(0x30)=0;CON(0x20)=0;CON(0x3c)=0x40;
}
static void begin(void){while(pending>=2);ready();}
static u8 colours_;
static void finish(u8 flash){ready();paint[paint_in++&3]=flash==2?palettes_dark[colours_]:flash?palettes_flash[colours_]:palettes[colours_];B(15);B(0);__asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");}
extern void restart(void);
static u16 elapsed(void){static u16 last;u16 n;if(again_)restart();while(ticks==last)if(again_)restart();n=ticks-last;last=ticks;return n>5?5:n;}
/* ---- what waits in the cartridge */
#define CART ((const u8*)0x108000L)
static u8 sticks(void){return stick[0];}
static void load_sheet(const struct sheet *s){u16 at=0;if(!s->from)upload(s->id,s->w,s->h);CON(0x8000)=s->bank;while(at<s->size){u16 n=s->size-at>240?240:s->size-at;part(s->id,s->from+at,CART+s->at+at,n);at+=n;}}
#define PROBE 0x100
#define WIDE_ 0
#define WIDE 160
#define HIGH 192
#include "game.h"
#include "view.h"
void __attribute__((section(".text.start"))) start(void){
 s16 i;memset(&bss_from,0,&bss_to-&bss_from);for(i=0;i<8;i++)CON(0x2c)=0xb0;CON(0x283)=CON(0x283)|0x14;CON(0x282)=0;CONTROL=1;CONTROL=8;REG(16)=0;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}quiet();
 screen();send_all();
 REG(14)=4;__asm__ volatile("move.w #0x2000,%sr");evening();
}
