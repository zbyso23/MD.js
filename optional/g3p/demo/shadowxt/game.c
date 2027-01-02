/* THE SHADOW CASE for a PC/XT with the Dream and G3P card: the rules, cameras and fighters are shared (../amiga/duel.h), the picture is the one of the
 * Atari 7800 version, 160 across with its own sixteen colours for every camera, the English words and the sound are those of the Apple version. The
 * 68000 does everything, the system DMA carries the picture to the screen of the PC, the 8088 sends the keys and sets the colours of the camera
 * (../xt/boot.asm). GPL-3.0-only. */
#include "../amiga/base.h"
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
static void part(u8 id,u16 at,const u8 *p,u16 n){const u32 *s=(const u32*)p;u16 k;ready();B(8);B(n+3);B(id);W(at);for(k=n>>2;k;k--)*(volatile u32*)0x200040L=*s++;p=(const u8*)s;for(k=n&3;k;k--)B(*p++);}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;upload(id,w,h);while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;}}
static void blit(u8 id,s16 x,s16 y,u8 key){B(9);B(6);B(id);W(x);W(y);B(key);}
static void matrix(u8 op,const s16 *m){volatile u32 *q=(volatile u32*)0x200060L;const u32 *s=(const u32*)m;B(op);B(24);*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s;}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- sound: the music box is a pair of POKEYs a little out of tune, one on each side; steps, blows and voices are ADPCM */
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],echo_at,playing,rank_now;static u8 trail[8];
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void pad(u16 f){SID(0)=f;SID(1)=f>>8;SID(4)=0x20;SID(4)=0x21;}
static void quiet(void){s16 i;SID(4)=0x20;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}
static void effect(u8 n,u16 v){
 static const u8 rank[8]={1,3,3,0,4,2,2,4};const u32 *s=(const u32*)effects_at[n];u32 *d=(u32*)0x80000L;s16 k=(effect_size[n]+3)>>2;if(REG(16)&1&&rank[n]<rank_now)return;rank_now=rank[n];
 REG(16)=0;while(--k>=0)*d++=*s++;REG(17)=1;REG(18)=effect_size[n]>>8;REG(19)=effect_size[n];REG(22)=v>63?63:v;REG(16)=1;
}
static void music(void){
 u8 e;if(!playing){return;}
 if(!beat--){beat=11;if(box[step]){vol[0]=9;tone(&LEFT(0),0,box[step]);tone(&RIGHT(0),0,box[step]+3);}if(!(step&7)&&deep[step>>3]){pad(sid_bass[step>>3]);vol[1]=8;tone(&LEFT(0),1,deep[step>>3]);tone(&RIGHT(0),1,deep[step>>3]+9);}step=(step+1)&127;}
 else{if(!(beat&3)&&vol[0])vol[0]--;if(!(beat%6)&&vol[1]>3)vol[1]--;}
 trail[echo_at&7]=vol[0];echo_at++;e=trail[echo_at&7];level(&LEFT(0),0,vol[0]);level(&RIGHT(0),0,e>1?e-2:0);level(&LEFT(0),1,vol[1]);level(&RIGHT(0),1,vol[1]);
}
static void hush(void){playing=0;vol[0]=vol[1]=0;quiet();}
/* ---- blank: sticks and music. The rules of the game know fifty steps in a second */
static volatile u8 stick[2],again;static u8 sixth;
void blank(void){
 REG(5)=4;stick[0]=STICKS[0];stick[1]=STICKS[1];music();if(++sixth==6)sixth=0;else ticks++;
}
/* ---- panel: 160 x 48 at the bottom of the picture, kept here and sent when it changes */
static u8 PANEL[3840] __attribute__((aligned(4)));static s16 stale=48,fresh; /* rows from stale to fresh - 1 wait for the card */
static const u8 ink[16]={0,15,10,0,15,7,0,0,0,9,9,11,11,0,14,15}; /* colours of the shared part -> of this picture */
static void touch(s16 a,s16 b){if(a<stale)stale=a;if(b>fresh)fresh=b;}
static void bar(s16 x,s16 y,s16 w,s16 h,u8 c){s16 i;c=ink[c];touch(y,y+h);for(;h;h--,y++){u8 *q=PANEL+mul(y,80);for(i=x;i<x+w;i++)q[i>>1]=i&1?q[i>>1]&0xf0|c:q[i>>1]&15|c<<4;}}
static void text(s16 x,s16 y,const char *s,u8 c,u8 big){s16 r,i;c=ink[c];touch(y,y+(big?14:7));for(;*s;s++,x+=6){const u8 *g=font+mul(*s-32,7);for(r=0;r<(big?14:7);r++){u8 *q=PANEL+mul(y+r,80),v=g[big?r>>1:r];for(i=0;i<5;i++)if(v>>(4-i)&1){s16 a=x+i;q[a>>1]=a&1?q[a>>1]&0xf0|c:q[a>>1]&15|c<<4;}}}}
static void wipe(void){memset(PANEL,0,3840);touch(0,48);}
static void centre(s16 y,const char *s,u8 c,u8 big){s16 n=0;y=mul(y,46)/54;bar(0,y,160,big?15:8,0);while(s[n])n++;text(80-mul(n,3),y,s,c,big);}
static void flush(void){while(stale<fresh){s16 n=fresh-stale>3?3:fresh-stale;part(44,mul(stale,80),PANEL+mul(stale,80),mul(n,80));stale+=n;}stale=48;fresh=0;}
/* ---- rooms: packed in the memory of the card, unpacked one piece at a time */
static u8 room=9,load_item,loaded;static u16 load_at;
static u8 WORK[12288] __attribute__((aligned(4)));
static void unpack(const u8 *s,u32 n,u8 *d){u8 *e=d+n;while(d<e){u16 c=*s++;if(c<128){c++;while(c--)*d++=*s++;}else{u16 far=((const volatile u8*)s)[0]<<8;far|=((const volatile u8*)s)[1];const u8 *p=d-far;s+=2;c=(c&127)+3;while(c--)*d++=*p++;}}}
static void load_begin(u8 r){room=r;load_item=0;load_at=0;loaded=0;}
static void load_some(s16 pieces){
 while(!loaded&&pieces>0){
  if(load_item<3){u8 id=load_item;if(!load_at){unpack(pictures[room*3+id],11520,WORK);upload(id,160,144);pieces-=8;}part(id,load_at,WORK+load_at,240);load_at+=240;pieces--;if(load_at==11520){load_at=0;load_item++;}}
  else if(load_item<6){u8 c=room*3+load_item-3;const struct mask *m=masks+mask_from[c];u8 id=3+mask_from[c]-mask_from[room*3];s16 n=mask_from[c+1]-mask_from[c];while(n--){unpack(mask_data[m-masks],m->size,WORK);whole(id++,m->w,m->h,WORK);m++;pieces-=4;}load_item++;}
  else{s16 i;for(i=0;i<2;i++){unpack(i?body_packed1:body_packed0,body_size[i],WORK);whole(40+i,body_size[i]*2,1,WORK);}whole(42,32,16,shadow);upload(44,160,48);touch(0,48);pieces-=60;loaded=1;}
 }
}
#define pending 0                            /* finish() waits for the picture itself */
static void begin(void){ready();}
/* the number of the camera goes to the 8088 as the set of colours; DONE comes when the DMA has taken the whole picture */
static void finish(u8 set){
 ready();if(loaded){flush();ready();blit(44,0,144,255);}else{B(3);B(9);W(0);W(144);W(160);W(48);B(0);}
 ready();REG(4)=set;B(15);B(0);while(!(STATUS&4))if(STATUS&128)for(;;);CONTROL=2;
}
/* ---- numbers of the picture for the shared part: a pixel is twice as wide as high */
#define FX 100
#define FY 144
#define MIDDLE_X 80
#define MIDDLE_Y 72
#define KEY 4
#define PROBE 0x7ed00
#define SQUARE 178
#define SQUEEZE(v) {s16 q_;for(q_=0;q_<4;q_++)(v)[q_]=mul((v)[q_],178)>>8;}
static s16 widen(s16 d){d=mul(d,368)>>8;return d>127?127:d<-127?-127:d;}
#define WIDEN(d) widen(d)
#define PIXEL_X(x) ((x)>>1)
#define PIXEL_Y(y) (mul(y,184)>>8)
#define LOGO blit(43,14,30,4)
#define TITLE_ASSETS (unpack(logo,2680,WORK),whole(43,134,40,WORK))
#define HINT "PICK AND PRESS FIRE"
#define PAL(c) (c)
#define T_NAME "THE SHADOW CASE"
#define T_ONE "> 1 PLAYER <  2 PLAYERS"
#define T_TWO "  1 PLAYER  > 2 PLAYERS"
#define T_R1 "ROUND 1"
#define T_R2 "ROUND 2"
#define T_R3 "LAST ROUND"
#define T_DEMO "DEMO"
#define T_FIGHT "FIGHT!"
#define T_BEAST "THE BEAST FALLS"
#define T_MAN "INVESTIGATOR DOWN"
#define T_DOWN "TO THE CELLAR"
#define T_UP "BACK UPSTAIRS"
#define T_WON "THE HOUSE IS YOURS"
#define T_LOST "THE SHADOWS WON"
#define T_AGAIN "FIRE = AGAIN"
extern void restart(void);
static void health(u8 i);static void panel(u8 r);
static u16 elapsed(void){static u16 last;u16 n;if(again)restart();while(ticks==last)if(again)restart();n=ticks-last;last=ticks;return n>5?5:n;}
#include "../amiga/duel.h"
static void health(u8 i){struct fighter *f=F+i;s16 w=(f->hp+1)>>1;if(i){bar(92,11,60-w,5,13);bar(152-w,11,w,5,w>18?14:5);}else{bar(8,11,w,5,w>18?9:5);bar(8+w,11,60-w,5,13);}f->shownhp=w;}
static void panel(u8 r){s16 i;wipe();text(8,1,"INVESTIGATOR",9,0);text(124,1,"BEAST",14,0);bar(7,10,62,7,2);bar(91,10,62,7,2);bar(8,11,60,5,13);bar(92,11,60,5,13);for(i=0;i<2;i++){s16 k;health(i);for(k=0;k<2;k++)bar(i?147-k*8:8+k*8,20,5,4,k<F[i].wins?15:2);}(void)r;}
void __attribute__((section(".text.start"))) start(void){
 s16 i,k;memset(&bss_from,0,&bss_to-&bss_from);stale=48;cam=views;CONTROL=1;CONTROL=128;REG(16)=0;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}
 for(i=0;i<25;i++)SID(i)=0;SID(5)=0x8a;SID(6)=0xa9;SID(24)=15;MIX(0x200085)=1;MIX(0x200089)=220;for(i=0;i<8;i++){MIX(0x200091+4*i)=i<4?40:215;MIX(0x200093+4*i)=200;}MIX(0x2000b1)=128;MIX(0x2000b3)=220;MIX(0x2000bd)=128;MIX(0x2000bf)=120;quiet();
 ready();B(0x21);B(8);W(80);W(72);W(144);W(500);
 for(i=0;i<RAMPS;i++){ready();for(k=0;k<8;k++){u8 a=ramps[i][k*2],b=ramps[i][k*2+1];B(2);B(6);B(8+i*8+k);B(a==b?0:1);B(a);B(b);B(1);B(0);}}B(2);B(6);B(0);B(0);B(0);B(0);B(1);B(0);
 frames_at[0]=frames0;frames_at[1]=frames1;REG(4)=0;REG(14)=4;__asm__ volatile("move.w #0x2000,%sr");playing=1;load_begin(0);while(!loaded)load_some(100);
 evening();
}
