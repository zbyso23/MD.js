/* SERPENTINE DELUXE demo on the Dream Game Card of sx86. The race is the one of the other machines and speaks in the packets of the G3P V2
 * Lite; here M68000-D turns them into commands of the G3P V3: 640 x 360, 256 colours, the geometry in the card (MESH). The game lays out
 * 320 x 160, a point is 2 dots across and 9/4 down. Sound: engine on the SID, music on two POKEYs, blows and voices on the DAC. Made after
 * st.c. GPL-3.0-only. */
#include "base.h"
#include "colours.h"
#define IO(a) (*(volatile u16*)(0xf00000L+(a)))
#define LEFT(n) (*(volatile u8*)(0xf00101L+2*(n)))
#define RIGHT(n) (*(volatile u8*)(0xf00121L+2*(n)))
#define SID(n) (*(volatile u8*)(0xf00201L+2*(n)))
#define P(i,v) (IO(0x20+2*(i))=(u16)(v))
#define card(op) (IO(0x10)=(op))
#define WIDE 320
#define HIGH 160
#define HORIZON 62
#define FOCAL 200
#define LOGO_X 0
#define LOGO_W 320
#define LOGO_H 40
#define PROBE 0x7ed00
#define SQUARE(v) (v)
#define WIDEN(d) (d)
#define RACE_MUSIC 0
static u8 gpu_=2;                              /* the GPU setting of the menu: 0 plain, 1 fog and speed, 2 also smooth light, sun and heat */
static s16 Y_(s16 y){return mul(y,9)>>2;}
/* ---- packets of the game: op, length, data; run when complete */
static u8 pkt[256];static u16 got;
static void packet(const u8 *p);
static void B(u8 v){pkt[got++]=v;if(got>1&&got>=(u16)pkt[1]+2){got=0;packet(pkt);}}
static void W(s16 v){B(v);B((u16)v>>8);}
static void ready(void){}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- assets */
static u8 asset1[65536],asset2[3200],strip_[5][1280];static u8 *const assets[8]={0,asset1,asset2,strip_[0],strip_[1],strip_[2],strip_[3],strip_[4]};
static u16 wide_[8],high_[8],dirty_;static u8 logo_[160*40],text_[5][160*16];
static void upload(u8 id,u16 w,u16 h){wide_[id]=w;high_[id]=h;}
static void part(u8 id,u16 at,const u8 *p,u16 n){u8 *d=assets[id]+at;while(n--)*d++=*p++;if(id>=2)dirty_|=1<<id;}
static void whole(u8 id,u16 w,u16 h,const u8 *p){upload(id,w,h);part(id,0,p,(u16)mul((w+1)>>1,h));}
/* pictures of 16 colours turned into 256 once they change */
static void bytes_(u8 id,u8 *d){const u8 *s=assets[id];s16 n=mul((wide_[id]+1)>>1,high_[id]);while(n--){u8 v=*s++,a=v>>4,b=v&15;*d++=a==4?0:a?a*17:16;*d++=b==4?0:b?b*17:16;}dirty_&=~(1<<id);}
static u8 matcol[256];
static void material(u8 id,u8 kind,u8 a,u8 b){a&=15;b&=15;if(!kind)b=a;matcol[id]=a<b?a<<4|b:b<<4|a;}
static s16 view_[12],now_[12],light_[3],ambient,cx_=160,cy_=62,focal_=200,near_=160;
static s16 rd(const u8 *d){const volatile u8 *p=d;return (s16)(p[0]|p[1]<<8);}   /* volatile: packets lie at odd addresses */
static void use(const s16 *m){s16 i;for(i=0;i<12;i++)now_[i]=m[i];}
static s16 sat_(s32 v){return v>32767?32767:v<-32768?-32768:v;}
static void matrix(u8 op,const s16 *o){s16 r,c,i,m[12];const s16 *v;
 if(op==0x29){for(i=0;i<12;i++)view_[i]=o[i];use(view_);return;}
 for(r=0,v=view_;r<12;r+=4,v+=4)for(c=0;c<4;c++)m[r+c]=sat_((mul(v[0],o[c])+mul(v[1],o[4+c])+mul(v[2],o[8+c])>>8)+(c==3?v[3]:0));use(m);}
/* one piece: a matrix that only moves */
static void shift(s16 a,s16 b,s16 c){s16 m[12];memset(m,0,24);m[0]=m[5]=m[10]=256;m[3]=a;m[7]=b;m[11]=c;matrix(0x23,m);}
/* G3P MESH reads the game's triangles where they lie; fog hides the distance, the sky stays clear */
static void mesh(const u8 *a,u16 len,u8 fog){s16 i;P(0,(u32)a>>16);P(1,(u32)a);P(2,len);P(3,cx_*2);P(4,Y_(cy_));P(5,focal_*2);P(6,Y_(focal_));P(7,near_);for(i=0;i<3;i++)P(8+i,light_[i]);P(11,ambient);
 P(12,(u32)matcol>>16);P(13,(u32)matcol);P(14,(gpu_>1?0x101:0)|(gpu_&&fog?0x2002:0));for(i=0;i<12;i++)P(15+i,now_[i]);P(27,45);P(28,190);P(29,80);card(0x30);}
static void box_dots(s16 x,s16 y,s16 w,s16 h,u8 c){s16 X=x*2,Y=Y_(y);P(0,X);P(1,Y);P(2,(x+w)*2-X);P(3,Y_(y+h)-Y);P(4,c);P(5,0);card(0x19);}
static void blit(s16 x,s16 y,s16 w,s16 h,const u8 *at,s16 stride,s16 sh){P(0,x);P(1,y);P(2,w);P(3,h);P(4,(u32)at>>16);P(5,(u32)at);P(6,stride);P(7,0);P(8,0);P(9,stride);P(10,sh);P(11,1);card(0x2f);}
static void packet(const u8 *p){
 const u8 *d=p+2;s16 i;
 switch(p[0]){
 case 1:box_dots(0,0,320,160,(d[0]&15)*17);break;   /* a colour, not a material */
 case 2:material(d[0],d[1],d[2],d[3]);break;
 case 3:box_dots(rd(d),rd(d+2),rd(d+4),rd(d+6),matcol[d[8]]);break;
 case 10:{u8 id=d[0];s16 x=rd(d+1)*2,y=Y_(rd(d+3)),w=rd(d+5)*2,h=Y_(rd(d+7));
   if(id==2){if(dirty_&4)bytes_(2,logo_);blit(x,y,w,h,logo_,160,40);}
   else{u8 *t=text_[id-3];if(dirty_&(1<<id))bytes_(id,t);blit(x,y,w,h,t,wide_[id],high_[id]);}break;}
 case 0x21:cx_=rd(d);cy_=rd(d+2);focal_=rd(d+4);near_=rd(d+6);break;
 case 0x22:case 0x28:mesh(p,p[1]+2,1);break;
 case 0x23:case 0x29:{s16 m[12];for(i=0;i<12;i++)m[i]=rd(d+i*2);matrix(p[0],m);break;}
 case 0x26:{u8 id=d[0];u16 at=rd(d+1),n=rd(d+3);const u8 *a=assets[id]+at,*e=a+n;
   if(*a==0x22||*a==0x28)mesh(a,n,at!=SKY_AT);else while(a<e){packet(a);a+=a[1]+2;}break;}
 case 0x27:for(i=0;i<3;i++)light_[i]=(s8)d[i];ambient=d[3];break;
 }
}
static void effects_of_the_card(u8 title);
/* ---- sound */
static volatile u16 ticks;static u16 step,beat,motor;static u8 vol[2],playing;
static void tone(volatile u8 *p,u16 ym){u16 n=(mul(ym,1833)>>8)-7;p[0]=n;p[4]=n>>8;}   /* a period of the YM2149 as one of a pair of POKEY channels */
static void level(volatile u8 *p,u8 v){p[6]=0xa0|v;}
static void music(void){
 if(motor){u16 f=motor*17;SID(0)=f;SID(1)=f>>8;SID(24)=9;SID(4)=0x21;}else SID(4)=0x20;
 if(!playing){level(&LEFT(0),0);level(&RIGHT(0),0);return;}
 if(!beat--){beat=6;if(box[step]){vol[0]=9;tone(&LEFT(0),box[step]);}if(!(step&7)){vol[1]=8;tone(&RIGHT(0),deep[step>>3]);}step=(step+1)&127;}
 else{if(!(beat&3)&&vol[0])vol[0]--;if(!(beat&7)&&vol[1]>3)vol[1]--;}
 level(&LEFT(0),vol[0]);level(&RIGHT(0),vol[1]);
}
static void effect(u8 n,u16 v){static const u8 rank[6]={3,4,5,1,0,2};static u8 now;u32 a=(u32)(effects+effect_at[n]),len=effect_at[n+1]-effect_at[n];(void)v;
 if(IO(10)&1&&rank[n]<now)return;now=rank[n];IO(0x8e)=0;IO(0x80)=a>>16;IO(0x82)=a;IO(0x84)=len>>16;IO(0x86)=len;IO(0x88)=6258;IO(0x8a)=220;IO(0x8c)=128;IO(0x8e)=1;}
static void quiet(void){motor=0;SID(4)=0x20;level(&LEFT(0),0);level(&RIGHT(0),0);}
static void engine(u16 speed){motor=speed;}
static void brake(u8 on){static u8 n;if(on&&!(++n&3))effect(3,30);}
/* ---- the picture of the card: sticks from the keys, music and the clock by the 60 Hz counter */
static volatile u8 stick;static u8 sixth;
void blank(void){static u16 last;u16 f=IO(6),n=f-last;u8 k=IO(8);last=f;if(n>4)n=4;
 stick=(k&32?1:0)|(k&6?2:0)|(k&8?4:0)|(k&16?8:0)|(k&1?16:0);while(n--){music();sixth+=5;if(sixth>=6){sixth-=6;ticks++;}}}
static void begin(void){}
static void finish(void){u16 f=IO(6);card(0x2d);while(IO(6)==f);}
static u8 sticks(void){return stick;}
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last)__asm__ volatile("stop #0x2000");n=ticks-last;last=ticks;return n>5?5:n;}
/* the show track stays aside when a new one is written over it */
static u8 KEEP[34000];static void keep(u8 back_){s16 i;u8 *k=KEEP;for(i=0;i<CHANGING;i++){if(back_)memcpy(changing[i].at,k,changing[i].size);else memcpy(k,changing[i].at,changing[i].size);k+=changing[i].size;}}
static void show_track(void){keep(1);}
static void load_track(void){whole(1,2,TRACK_SIZE,track);}
#include "race.h"
/* ---- what only this card does */
static void triangle(s16 x0,s16 y0,s16 x1,s16 y1,s16 x2,s16 y2,u8 c){P(0,x0);P(1,y0);P(2,0);P(3,x1);P(4,y1);P(5,0);P(6,x2);P(7,y2);P(8,0);P(9,c);card(0x1b);}
/* MED: streaks of speed, mixed into the picture by BlendCLUT. HIGH: also the sun with its glow over the sky and the air shimmering on the horizon */
static void effects_of_the_card(u8 title){
 s16 i,v=C[driver].v>>8,f=IO(6);if(!gpu_)return;
 if(gpu_>1){P(0,0);P(1,124);P(2,640);P(3,34);P(4,2);P(5,18);P(6,f&63);card(0x28);
   P(0,2);card(0x15);{static const s16 r[8][2]={{0,-34},{24,-24},{34,0},{24,24},{0,34},{-24,24},{-34,0},{-24,-24}};for(i=0;i<8;i++){const s16 *a=r[i],*b=r[(i+1)&7];triangle(548,56,548+a[0],56+a[1],548+b[0],56+b[1],1);triangle(548,56,548+a[0]/2,56+a[1]/2,548+b[0]/2,56+b[1]/2,3);}}P(0,0);card(0x15);}
 if(v>28&&!title){P(0,2);card(0x15);for(i=0;i<(v-28)>>2&&i<14;i++){u16 a=(mul(i,673)+mul(f,37))&1023;s16 c=COS(a)>>6,s=SIN(a)>>6,r=190+((mul(f,23)+mul(i,91))&127),x=320+(mul(c,r)>>8),y=150+(mul(s,r)>>9),x2=320+(mul(c,r+70)>>8),y2=150+(mul(s,r+70)>>9);
     triangle(x,y,x2,y2-2,x2,y2+2,2);}P(0,0);card(0x15);}
}
void __attribute__((section(".text.start"))) start(void){
 s16 i;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);
 for(i=0;i<25;i++)SID(i)=0;SID(5)=0x08;SID(6)=0x90;SID(2)=0;SID(3)=8;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}
 for(i=0;i<256;i++){P(0,i);P(1,colours_[i]);card(0x2a);}
 {volatile u8 *lit=(u8*)0x181000L,*fog=(u8*)0x182000L,*glow=(u8*)0x190100L;for(i=0;i<4096;i++){lit[i]=lit_[i];fog[i]=fog_[i];}for(i=0;i<768;i++)glow[i]=glow_[i];}
 P(0,0);card(0x16);P(0,0);P(1,255);P(2,1);card(0x14);
 __asm__ volatile("move.w #0x2000,%sr");keep(0);card_ready();evening();
}
