/* BOXER LEAGUE demo on the Dream Game Card of sx86. The game is the one of the other machines and speaks in the packets of the G3P V2 Lite; here
 * M68000-D turns them into commands of the G3P V3: 640 x 360, 256 colours, G3P MESH for the geometry. The game lays out 320 x 192, a point is 2 dots
 * across and 15/8 down. Sound as on the XT: two POKEYs, SID, ADPCM. Made after xt.c. GPL-3.0-only. */
#include "base.h"
#define IO(a) (*(volatile u16*)(0xf00000L+(a)))
#define REG8(a) (*(volatile u8*)(0xf00001L+(a)))
#define LEFT(n) (*(volatile u8*)(0xf00101L+2*(n)))
#define RIGHT(n) (*(volatile u8*)(0xf00121L+2*(n)))
#define SID(n) (*(volatile u8*)(0xf00201L+2*(n)))
#define P(i,v) (IO(0x20+2*(i))=(u16)(v))
#define card(op) (IO(0x10)=(op))
#define WIDE 320
#define HIGH 192
#define TIMES 2
#define SY(y) (y)
#define YD(y) (((y)*15)>>3)
#define OWN_TEXT
#define WIDEN(d) (d)
#define PROBE 0x7ed00
#define FRAMES_IN_MEMORY
static u8 gpu_=2;                              /* the GPU setting of the menu: 0 plain, 1 spotlights, 2 also smooth shading */
/* ---- packets of the game: op, length, data; run when complete */
static u8 pkt[48];static u8 got;
static void packet(const u8 *p);
static void B(u8 v){if(got<sizeof pkt)pkt[got]=v;got++;if(got>1&&got>=(u16)pkt[1]+2){packet(pkt);got=0;}}
static void W(u16 v){B(v);B(v>>8);}
static void matrix(u8 op,const s16 *m);
static void ready(void){}
static void clear(u8 c){B(1);B(1);B(c);}
static void upload(u8 id,u16 w,u16 h);
static void part(u8 id,u16 at,const u8 *p,u16 n);
static void beams(void);
#include "colours.h"

/* ---- sound */
static void mus(u8 lead,u8 arp,u8 bass,u8 drum_){}
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],echo_at,playing,rank_now,rumble;static u8 trail[8];
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void quiet(void){s16 i;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}
static u8 murmur,loop_sound;static u16 sway;
static u8 rank_of(u8 n){return n==KO?9:n>=N1&&n<=STOP?8:n==KNOCK?7:n==BELL_||n==FALL_?6:n>=HEAVY0&&n<HEAVY0+3?5:n>=LIGHT0&&n<LIGHT0+3?4:n==BLOCK0||n==BLOCK0+1?3:n==WHOOSH?1:n==CLAPS||n==CROWD?0:2;}
#define TICK_ BLOCK0
static void sample(u8 n,u8 loud,u8 mode){const struct voice *v=voices+n;u32 *d=(u32*)0x80000L;const u32 *s=(const u32*)v->at;s16 k=(v->size+3)>>2;u32 len=(u32)v->size*2;static const u16 rates[]={6000,8000,11000,16000};
 IO(0x8e)=0;while(--k>=0)*d++=*s++;IO(0x80)=8;IO(0x82)=0;IO(0x84)=len>>16;IO(0x86)=len;IO(0x88)=rates[v->rate&3];IO(0x8a)=loud>63?255:loud*4;IO(0x8c)=128;IO(0x8e)=mode&8?7:3;
 if(n==FALL_){SID(0)=0;SID(1)=3;SID(4)=0x81;rumble=20;}}
static void effect(u8 n,u16 v){u8 loop=n==CLAPS;if(IO(10)&1&&rank_now!=0&&rank_of(n)<rank_now)return;rank_now=rank_of(n);sample(n,v,loop?11:1);}
static void quiet_voice(void){IO(0x8e)=0;rank_now=0;}
static void voices_on(void){if(loop_sound&&!(IO(10)&1)){rank_now=0;sample(loop_sound,56,11);}}
static u8 mood_now(void);
static void music(void){
 u8 e;if(rumble&&!--rumble)SID(4)=0x80;if(murmur){u8 m=mood_now(),a,b;sway+=3;if(!(sway&3)){a=1+(m>>1)+(sine[(sway*5)&1023]>13000);b=1+(m>>1)+(sine[(sway*7+300)&1023]>12500);if(a>9)a=9;if(b>9)b=9;tone(&LEFT(0),1,420+(sine[sway&1023]>>7)-m*9);tone(&RIGHT(0),1,470+(sine[(sway+400)&1023]>>7)-m*9);LEFT(7)=0x80|a;RIGHT(7)=0x80|b;}if(!playing)return;}
 else if(!playing){LEFT(7)=0xa0;RIGHT(7)=0xa0;return;}
 if(!beat--){beat=6;mus(box_[step]?fm_lead[step]:255,255,!(step&1)&&deep[step>>1]?fm_low[step>>1]:255,0);if(box_[step]){vol[0]=9;tone(&LEFT(0),0,box_[step]);tone(&RIGHT(0),0,box_[step]+3);}if(!(step&1)&&deep[step>>1]){vol[1]=9;tone(&LEFT(0),1,deep[step>>1]);tone(&RIGHT(0),1,deep[step>>1]+7);}step=(step+1)&127;}
 else{if(!(beat&1)&&vol[0])vol[0]--;if(vol[1]>2&&!(beat&1))vol[1]--;}
 trail[echo_at&7]=vol[0];echo_at++;e=trail[echo_at&7];level(&LEFT(0),0,vol[0]);level(&RIGHT(0),0,e>1?e-2:0);level(&LEFT(0),1,vol[1]);level(&RIGHT(0),1,vol[1]);
}
static void hush(void){mus(0,0,0,0);playing=0;vol[0]=vol[1]=0;quiet();}
/* ---- the picture of the card: sticks from the keys, music and the clock by the 60 Hz counter. W changes the view */
static volatile u8 stick[2];static volatile u8 selected;static u8 sixth,oldview;
void blank(void){static u16 last;u16 f=IO(6),n=f-last;u8 k=IO(8);last=f;if(n>4)n=4;
 stick[0]=(k&32?1:0)|(k&4?2:0)|(k&8?4:0)|(k&16?8:0)|(k&1?16:0)|(k&2?32:0);if(k&64&&!oldview)selected=1;oldview=k&64;
 while(n--){music();sixth+=5;if(sixth>=6){sixth-=6;ticks++;}}}
static u8 select_hit(void){u8 s=selected;selected=0;return s;}
static void begin(void){}
static const u8 palette[1],palette_flash[1];
static void finish(const u8 *p){u16 f;P(0,0xffff);P(1,p==palette_flash?96:0);card(0x2b);f=IO(6);card(0x2d);while(IO(6)==f);}
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last)__asm__ volatile("stop #0x2000");voices_on();n=ticks-last;last=ticks;return n>5?5:n;}
#include "rules.h"
#include "memory.h"
#include "draw.h"
/* ---- letters: 6 x 8 and 8 x 16 from the strips of the game, turned into pictures of 256 colours once */
static u8 glyphs[4][472*16];
static void letters(void);
static void text(s16 x,s16 y,const char *s,u8 c){s16 w=c==LARGE_?8:6,h=c==LARGE_?16:8;u32 at=(u32)glyphs[c];
 for(;*s;s++,x+=w){s16 X=x*4,Y=YD(y);if(*s==' ')continue;P(0,X);P(1,Y);P(2,w*4);P(3,YD(y+h)-Y);P(4,at>>16);P(5,at);P(6,59*w);P(7,(*s-32)*w);P(8,0);P(9,w);P(10,h);P(11,1);card(0x2f);}}
static void centre(s16 y,const char *s,u8 c){text((160-mul(width(s),c==LARGE_?8:6))>>1,y,s,c);}
#include "game.h"
#include "setup.h"
static u8 mood_now(void){return mood;}
/* ---- the card: assets, materials, transforms, triangles */
static u8 asset1[2*PERSON_SIZE],asset2[2*PERSON_SIZE],asset3[2*REF_SIZE],asset4[2*HALL_SIZE],strip_[3][1416],strip3[3776];
static u8 *const assets[9]={0,asset1,asset2,asset3,asset4,strip_[0],strip_[1],strip_[2],strip3};
static void upload(u8 id,u16 w,u16 h){}
static void part(u8 id,u16 at,const u8 *p,u16 n){u8 *d=assets[id]+at;while(n--)*d++=*p++;}
static void letters(void){s16 c,i;for(c=0;c<4;c++){const u8 *s=assets[5+c];u8 *d=glyphs[c];s16 n=c==3?3776:1416;for(i=0;i<n;i++){u8 v=s[i],a=v>>4,b=v&15;*d++=a==4?0:a?a*17:16;*d++=b==4?0:b?b*17:16;}}}
static u8 matcol[256];
static void material(u8 id,u8 kind,u8 a,u8 b){a&=15;b&=15;if(!kind)b=a;matcol[id]=a<b?a<<4|b:b<<4|a;}
static s16 view_[12],now_[12],light_[3],ambient,cx_=160,cy_=88,focal_=160,focaly_=300,near_=160;
static s16 rd(const u8 *d){const volatile u8 *p=d;return (s16)(p[0]|p[1]<<8);}   /* volatile: packets lie at odd addresses */
static void use(const s16 *m){s16 i;for(i=0;i<12;i++)now_[i]=m[i];}
static s16 sat_(s32 v){return v>32767?32767:v<-32768?-32768:v;}
/* the geometry is the card's: G3P MESH reads the game's triangles where they lie, moves, cuts, projects, culls and lights them */
static void mesh(const u8 *a,u16 len){s16 i;P(0,(u32)a>>16);P(1,(u32)a);P(2,len);P(3,cx_*2);P(4,YD(cy_));P(5,focal_*2);P(6,focaly_);P(7,near_);for(i=0;i<3;i++)P(8+i,light_[i]);P(11,ambient);
 P(12,(u32)matcol>>16);P(13,(u32)matcol);P(14,gpu_>1?0x101:0);for(i=0;i<12;i++)P(15+i,now_[i]);card(0x30);}
/* spotlights of the hall over the ring */
static void beams(void){s16 i,f=IO(6);if(!gpu_)return;P(0,2);card(0x15);
 for(i=0;i<4;i++){s16 x=100+i*147,to=x+(SIN(f*4+i*256)>>8);P(9,1+(i&1));
  P(0,x-7);P(1,0);P(2,0);P(3,x+7);P(4,0);P(5,0);P(6,to+60);P(7,300);P(8,0);card(0x1b);
  P(0,x-7);P(1,0);P(3,to+60);P(4,300);P(6,to-60);P(7,300);card(0x1b);}
 P(0,0);card(0x15);}
static void box_dots(s16 x,s16 y,s16 w,s16 h,u8 c){s16 X=x*2,Y=YD(y);P(0,X);P(1,Y);P(2,(x+w)*2-X);P(3,YD(y+h)-Y);P(4,c);P(5,0);card(0x19);}
/* the view (29h) and the matrix of a part, view x object (23h): straight from the game's words */
static s32 view32[12];
static void matmul(s32 *out,const s32 *a,const s32 *b){ /* D.MATMUL: 3 x 4, 16.16 */
 register s32 *a0 __asm__("a0")=out;register const s32 *a1 __asm__("a1")=a;register const s32 *a2 __asm__("a2")=b;
 __asm__ volatile(".word 0xa001"::"a"(a0),"a"(a1),"a"(a2):"memory");
}
static void matrix(u8 op,const s16 *o){s16 i,m[12];static s32 part_[12],out[12];
 if(op==0x29){for(i=0;i<12;i++){view_[i]=o[i];view32[i]=(s32)o[i]<<8;}use(view_);return;}
 for(i=0;i<12;i++)part_[i]=(s32)o[i]<<8;matmul(out,view32,part_);for(i=0;i<12;i++)m[i]=sat_(out[i]>>8);use(m);}
static void packet(const u8 *p){
 const u8 *d=p+2;s16 i;
 switch(p[0]){
 case 1:box_dots(0,0,320,192,matcol[192+(d[0]&15)]);break;
 case 2:material(d[0],d[1],d[2],d[3]);break;
 case 3:box_dots(rd(d),rd(d+2),rd(d+4),rd(d+6),matcol[d[8]]);break;
 case 0x21:cx_=rd(d);cy_=rd(d+2);focal_=rd(d+4);focaly_=(focal_*15)>>3;near_=rd(d+6);break;
 case 0x22:case 0x28:mesh(p,p[1]+2);break;
 case 0x26:mesh(assets[d[0]]+(u16)rd(d+1),rd(d+3));break;
 case 0x27:for(i=0;i<3;i++)light_[i]=(s8)d[i];ambient=d[3];break;
 }
}
void __attribute__((section(".text.start"))) start(void){
 s16 i;memset(&__bss_from,0,&__bss_to-&__bss_from);for(i=0;i<25;i++)SID(i)=0;SID(5)=0x0a;SID(6)=0;SID(24)=15;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}quiet();
 for(i=0;i<256;i++){P(0,i);P(1,palette_[i]);card(0x2a);matcol[i]=0;}
 {volatile u8 *lit=(u8*)0x181000L,*ray=(u8*)0x190100L;for(i=0;i<4096;i++)lit[i]=lit_[i];for(i=0;i<512;i++)ray[i]=rays_[i];}
 P(0,0);card(0x16);P(0,0);P(1,255);P(2,1);card(0x14);
 card_ready();letters();__asm__ volatile("move.w #0x2000,%sr");evening();
}
