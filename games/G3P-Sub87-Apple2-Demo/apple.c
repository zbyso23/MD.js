/* RACE SUB-87 for the Apple IIe: the whole game runs on the 68000 of the Dream and G3P card, the card writes double hi-res by DMA; the 6502 sends the
 * sticks and shows the finished page (../apple/main.a65). The picture has 140 points across and sixteen colours that never change, so every scene has
 * a table from the colours of the game to those. Made after dream.c and ../deluxe/apple.c. GPL-3.0-only. */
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
static volatile u8 *card;
static void ready(void){while(!(STATUS&1))if(STATUS&128)for(;;);}
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
/* pictures get the colours of the scene on the way to the card, models do not */
static u8 xlat[256],raw;static u8 piece[256] __attribute__((aligned(4)));
static void part(u8 id,u16 at,const u8 *p,u16 n){u16 k;const u32 *s;const u8 *q;if(!raw){for(k=0;k<n;k++)piece[k]=xlat[p[k]];p=piece;}s=(const u32*)p;ready();B(8);B(n+3);B(id);W(at);for(k=n>>2;k;k--)*(volatile u32*)0x200040L=*s++;q=(const u8*)s;for(k=n&3;k;k--)B(*q++);}
static void matrix(u8 op,const s16 *m){volatile u32 *q=(volatile u32*)0x200060L;const u32 *s=(const u32*)m;B(op);B(24);*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s;}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- sound, as with the Dream of the 7800: left POKEY lead and bass, right arpeggio, drums and shots by turns; explosions and voices are ADPCM; the
 * SID adds a low rumble under a big explosion */
static volatile u16 ticks;static const u8 *volatile song_,*volatile song_from,*volatile song_end;static u8 beat,vol[3],drum,drum_t,zap_k,zap_t,rank_now;static u16 bass_;static u8 rumble;
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void quiet(void){s16 i;SID(4)=0x80;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}
static const u8 RANKS[]={2,5,4,3,2,3,1,4,9,9,9};
static void sound(u8 n){const struct voice *v=voices+n;u32 *d=(u32*)0x80000L;const u32 *s;s16 k=(v->size+3)>>2;if(REG(16)&1&&RANKS[n]<rank_now)return;rank_now=RANKS[n];s=(const u32*)v->at;REG(16)=0;while(--k>=0)*d++=*s++;REG(17)=v->rate;REG(18)=v->size>>8;REG(19)=v->size;REG(22)=n>=V_WARNING?63:n==TING?30:54;REG(16)=1;if(n==BOOM_BIG){SID(0)=0x00;SID(1)=0x04;SID(4)=0x81;rumble=30;}}
static void zap(u8 k){zap_k=k;zap_t=k==5?16:k==2?7:9;}
static void hush(void);static void music(u8 n){hush();beat=0;song_from=songs[n].at;song_end=songs[n].at+songs[n].size;song_=song_from;}
static void hush(void){song_=0;vol[0]=vol[1]=vol[2]=0;quiet();}
static void quiet_all(void){hush();}
static void tune(void){ /* sixty times in a second; a step takes a twelfth of a second */
 if(rumble&&!--rumble)SID(4)=0x80;
 if(song_){if(!beat--){const u8 *p=song_;beat=5;if(p[0]&&p[0]!=255){vol[0]=11;tone(&LEFT(0),0,notes[p[0]]);}else if(!p[0]&&vol[0]>4)vol[0]=4;if(p[1]){vol[1]=8;tone(&RIGHT(0),0,notes[p[1]]);}if(p[2]&&p[2]!=255){vol[2]=11;bass_=notes[p[2]];tone(&LEFT(0),1,bass_);}else if(!p[2])vol[2]=vol[2]>3?3:vol[2];if(p[3]){drum=p[3];drum_t=0;}song_=p+4==song_end?song_from:p+4;}
  else{if(beat==2&&vol[0]>6)vol[0]--;if(vol[1]&&beat&1)vol[1]-=vol[1]>2?2:1;if(vol[2]>5&&beat==1)vol[2]--;}level(&LEFT(0),0,vol[0]);level(&LEFT(0),1,vol[2]);level(&RIGHT(0),0,vol[1]);}
 if(zap_t){static const u16 from[]={260,420,120,300,1500,2600},plus[]={90,60,26,120,190,(u16)-120};u8 a=zap_k==4||zap_k==5?0x80:0xa0;tone(&RIGHT(0),1,from[zap_k]+(9-zap_t)*plus[zap_k]);RIGHT(7)=a|(zap_t>6?7:zap_t);if(!--zap_t)RIGHT(7)=0xa0;return;}
 if(drum){u8 t=drum_t++;if(drum==1){tone(&RIGHT(0),1,2200+t*2600);RIGHT(7)=t<7?0xa0|(12-t):0xa0;if(t>7)drum=0;}else if(drum==2){tone(&RIGHT(0),1,t?150:900);RIGHT(7)=t<8?0x80|(11-t):0xa0;if(t>8)drum=0;}else{tone(&RIGHT(0),1,12);RIGHT(7)=t<(drum==4?7:2)?0x80|(drum==4?7-t:5):0xa0;if(t>7)drum=0;}}
}
/* ---- blank: sticks and music. The rules know fifty steps in a second. G of the second player takes the next weapon, as its button two */
static volatile u8 stick;static volatile u8 frames;static u8 sixth,page;
void blank(void){u8 b=STICKS[1];REG(5)=4;stick=STICKS[0]|(b&15)|(b&16?32:0);tune();frames++;sixth+=5;if(sixth>=6){sixth-=6;ticks++;}}
/* a picture goes to the hidden page; only when it is there the 6502 is told to show it */
static void begin(void){ready();}
static u8 colours_;
static void finish(u8 flash){(void)flash;ready();B(0x20);B(4);W(page?0x4000:0x2000);W(0);B(15);B(0);while(!(STATUS&4))if(STATUS&128)for(;;);CONTROL=2;REG(4)=page;page^=1;}
static u16 elapsed(void){static u16 last;static u8 seen;u16 n;while(frames==seen);seen=frames;n=ticks-last;last=ticks;return n>5?5:n;}
static u8 sticks(void){return stick;}
/* ---- the pictures lie packed in the program and are unpacked one at a time */
static u8 sheet_room[BIGGEST] __attribute__((aligned(4)));
static void unpack(const u8 *s,u32 n,u8 *d){u8 *e=d+n;while(d<e){u16 c=*s++;if(c<128){c++;while(c--)*d++=*s++;}else{u16 far=((const volatile u8*)s)[0]<<8;far|=((const volatile u8*)s)[1];const u8 *p=d-far;s+=2;c=(c&127)+3;while(c--)*d++=*p++;}}}
static void load_sheet(const struct sheet *s){u16 at=0;unpack(pictures+s->at,s->size,sheet_room);if(!s->from)upload(s->id,s->w,s->h);raw=s->model;while(at<s->size){u16 n=s->size-at>240?240:s->size-at;part(s->id,s->from+at,sheet_room+at,n);at+=n;}raw=0;}
static void send_all(void);
static void scene_inks(void){s16 i;const u8 *p=inks[colours_];for(i=0;i<256;i++)xlat[i]=p[i>>4]<<4|p[i&15];send_all();}
#define PROBE 0x7ed00
#define WIDE_ 0
#define WIDE 140
#define HIGH 192
/* 320 units are 140 points: seven of sixteen */
#define DX(x) ((s16)(mul((x),7)>>4))
#define TEXT_X(x) ((s16)(mul((x),7)>>3))
#define CENTRE_X(n) (80-((n)*7>>1))
#define AFTER(x) ((x)+5)
#define LIVES_X 92
#define LIVES_STEP 9
#define NARROW(v) ((s16)(mul((v),7)>>4))
#define INK(c) (inks[colours_][c])
#define PIX 7
#define STRIDE 4
#define COL_X(i) (divu((u16)(i)<<4,7))
#define PT(u) (mul((u),7)>>4)
#define SCENE_INKS() scene_inks()
#define MISSION_MSG (line+11)
#define PULL_MSG "THE TURBINES PULL!"
#define DEMO_LINE "DEMO - TWO MISSIONS"
#include "game.h"
#include "view.h"
void __attribute__((section(".text.start"))) start(void){
 s16 i;memset(&bss_from,0,&bss_to-&bss_from);CONTROL=1;CONTROL=128;REG(16)=0;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}
 for(i=0;i<25;i++)SID(i)=0;SID(5)=0x0a;SID(6)=0x00;SID(24)=15;MIX(0x200085)=1;MIX(0x200089)=220;for(i=0;i<8;i++){MIX(0x200091+4*i)=i<4?40:215;MIX(0x200093+4*i)=200;}MIX(0x2000b1)=128;MIX(0x2000b3)=220;MIX(0x2000bd)=128;MIX(0x2000bf)=120;quiet();
 scene_inks();REG(14)=4;__asm__ volatile("move.w #0x2000,%sr");evening();
}
