/* RACE SUB-87 for a PC/XT with the Dream and G3P card: the whole game runs on the 68000 of the card, the system DMA of the computer carries the picture to
 * VGA, CGA or Hercules, the 8088 sends the keys and sets the colours of the scene (../xt/boot.asm). The picture is the one of the 7800, 160 points
 * across; pictures, models and samples are in the program. Made after dream.c and apple.c. GPL-3.0-only. */
#include "base.h"
#define REG(n) (*(volatile u8*)(0x200001L+2*(n)))
#define LEFT(n) (*(volatile u8*)(0x200101L+2*(n)))
#define RIGHT(n) (*(volatile u8*)(0x200121L+2*(n)))
#define SID(n) (*(volatile u8*)(0x200141L+2*(n)))
#define MIX(a) (*(volatile u8*)(a))
#define STICKS ((volatile u8*)0x7ee00)       /* written by the 6502 */
/* ---- the card */
#define STATUS REG(24)
#define CONTROL REG(26)
#define B(v) (*(volatile u8*)0x200040L=(v))
#define W(v) (*(volatile u16*)0x200060L=(v))
#include "../xt/sound.h"
static volatile u8 *card;
static void ready(void){while(!(STATUS&1))if(STATUS&128)for(;;);}
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
static void part(u8 id,u16 at,const u8 *p,u16 n){const u32 *s=(const u32*)p;u16 k;ready();B(8);B(n+3);B(id);W(at);for(k=n>>2;k;k--)*(volatile u32*)0x200040L=*s++;p=(const u8*)s;for(k=n&3;k;k--)B(*p++);}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;upload(id,w,h);while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;}}
static void matrix(u8 op,const s16 *m){volatile u32 *q=(volatile u32*)0x200060L;const u32 *s=(const u32*)m;B(op);B(24);*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s;}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- sound, as with the Dream of the 7800: left POKEY lead and bass, right arpeggio, drums and shots by turns; explosions and voices are ADPCM; the
 * SID adds a low rumble under a big explosion */
static volatile u16 ticks;static const u8 *volatile song_,*volatile song_from,*volatile song_end;static u8 beat,vol[3],drum,drum_t,zap_k,zap_t,rank_now;static u16 bass_;static u8 rumble;
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void quiet(void){s16 i;SID(4)=0x80;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}
static const u8 RANKS[]={2,5,4,3,2,3,1,4,9,9,9};
static void sound(u8 n){const struct voice *v=voices+n;u32 *d=(u32*)0x80000L;const u32 *s;s16 k=(v->size+3)>>2;if(!SB&&REG(16)&1&&RANKS[n]<rank_now)return;rank_now=RANKS[n];if(SB){sfx(n,RANKS[n]);if(n==BOOM_BIG){SID(0)=0x00;SID(1)=0x04;SID(4)=0x81;rumble=30;}return;}s=(const u32*)v->at;REG(16)=0;while(--k>=0)*d++=*s++;REG(17)=v->rate;REG(18)=v->size>>8;REG(19)=v->size;REG(22)=n>=V_WARNING?63:n==TING?30:54;REG(16)=1;if(n==BOOM_BIG){SID(0)=0x00;SID(1)=0x04;SID(4)=0x81;rumble=30;}}
static void zap(u8 k){zap_k=k;zap_t=k==5?16:k==2?7:9;}
static void hush(void);static void music(u8 n){hush();beat=0;song_from=songs[n].at;song_end=songs[n].at+songs[n].size;song_=song_from;}
static void hush(void){mus(0,0,0,0);song_=0;vol[0]=vol[1]=vol[2]=0;quiet();}
static void quiet_all(void){hush();}
static void tune(void){ /* sixty times in a second; a step takes a twelfth of a second */
 if(rumble&&!--rumble)SID(4)=0x80;
 if(song_){if(!beat--){const u8 *p=song_;beat=5;mus(p[0],p[1]?p[1]:255,p[2],p[3]);if(p[0]&&p[0]!=255){vol[0]=11;tone(&LEFT(0),0,notes[p[0]]);}else if(!p[0]&&vol[0]>4)vol[0]=4;if(p[1]){vol[1]=8;tone(&RIGHT(0),0,notes[p[1]]);}if(p[2]&&p[2]!=255){vol[2]=11;bass_=notes[p[2]];tone(&LEFT(0),1,bass_);}else if(!p[2])vol[2]=vol[2]>3?3:vol[2];if(p[3]){drum=p[3];drum_t=0;}song_=p+4==song_end?song_from:p+4;}
  else{if(beat==2&&vol[0]>6)vol[0]--;if(vol[1]&&beat&1)vol[1]-=vol[1]>2?2:1;if(vol[2]>5&&beat==1)vol[2]--;}level(&LEFT(0),0,vol[0]);level(&LEFT(0),1,vol[2]);level(&RIGHT(0),0,vol[1]);}
 if(zap_t){static const u16 from[]={260,420,120,300,1500,2600},plus[]={90,60,26,120,190,(u16)-120};u8 a=zap_k==4||zap_k==5?0x80:0xa0;tone(&RIGHT(0),1,from[zap_k]+(9-zap_t)*plus[zap_k]);RIGHT(7)=a|(zap_t>6?7:zap_t);if(!--zap_t)RIGHT(7)=0xa0;return;}
 if(drum){u8 t=drum_t++;if(drum==1){tone(&RIGHT(0),1,2200+t*2600);RIGHT(7)=t<7?0xa0|(12-t):0xa0;if(t>7)drum=0;}else if(drum==2){tone(&RIGHT(0),1,t?150:900);RIGHT(7)=t<8?0x80|(11-t):0xa0;if(t>8)drum=0;}else{tone(&RIGHT(0),1,12);RIGHT(7)=t<(drum==4?7:2)?0x80|(drum==4?7-t:5):0xa0;if(t>7)drum=0;}}
}
/* ---- blank: sticks and music. The rules know fifty steps in a second. Z (or G of the second player) takes the next weapon */
static volatile u8 stick;static volatile u8 frames;static u8 sixth;
void blank(void){u8 b=STICKS[1];REG(5)=4;stick=STICKS[0]|(b&15)|(b&16?32:0);tune();frames++;sixth+=5;if(sixth>=6){sixth-=6;ticks++;}}
static void begin(void){ready();}
static u8 colours_;
/* the number of the set of colours goes to the 8088; the card says when the DMA has taken the picture */
static u8 sent;                           /* a picture is on its way: the next one is drawn while the DMA carries it */
static void finish(u8 flash){if(sent){while(!(STATUS&4))if(STATUS&128)for(;;);CONTROL=2;}sent=1;ready();REG(4)=colours_*3+(flash==2?2:flash?1:0);B(15);B(0);}
static u16 elapsed(void){static u16 last;static u8 seen;u16 n;while(frames==seen);seen=frames;n=ticks-last;last=ticks;return n>5?5:n;}
static u8 sticks(void){return stick;}
static void load_sheet(const struct sheet *s){u16 at=0;if(!s->from)upload(s->id,s->w,s->h);while(at<s->size){u16 n=s->size-at>240?240:s->size-at;part(s->id,s->from+at,pictures+s->at+at,n);at+=n;}}
#define PROBE 0x7ed00
#define WIDE_ 0
#define WIDE 160
#define HIGH 192
#define DEMO_LINE "DEMO - TWO MISSIONS"
#include "game.h"
#include "view.h"
void __attribute__((section(".text.start"))) start(void){
 s16 i;memset(&bss_from,0,&bss_to-&bss_from);CONTROL=1;CONTROL=128;REG(16)=0;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}
 for(i=0;i<25;i++)SID(i)=0;SID(5)=0x0a;SID(6)=0x00;SID(24)=15;MIX(0x200085)=1;MIX(0x200089)=220;for(i=0;i<8;i++){MIX(0x200091+4*i)=i<4?40:215;MIX(0x200093+4*i)=200;}MIX(0x2000b1)=128;MIX(0x2000b3)=220;MIX(0x2000bd)=128;MIX(0x2000bf)=120;quiet();
 send_all();REG(14)=4;__asm__ volatile("move.w #0x2000,%sr");evening();
}
