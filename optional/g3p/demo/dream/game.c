/* STINY for the Atari 7800 with Dream and the G3P V2 Lite. The rules, cameras and fighters are the same as on the Amiga (../amiga/duel.h); here are the
 * card on the bus of Dream, the picture MARIA reads from it, a panel drawn into the same picture, two POKEYs and the ADPCM voice. GPL-3.0-only. */
#include "../amiga/base.h"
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
static void blit(u8 id,s16 x,s16 y,u8 key){B(9);B(6);B(id);W(x);W(y);B(key);}
static void matrix(u8 op,const s16 *m){volatile u32 *q=(volatile u32*)0x200060L;const u32 *s=(const u32*)m;B(op);B(24);*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s;}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- sound: the music box is a pair of POKEYs a little out of tune, one on each side; steps, blows and voices are ADPCM */
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],echo_at,playing,rank_now;static u8 trail[8];
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void quiet(void){s16 i;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}
static void effect(u8 n,u16 v){
 static const u8 rank[8]={1,3,3,0,4,2,2,4};const u32 *s=(const u32*)effects_at[n];u32 *d=(u32*)0x80000L;s16 k=(effect_size[n]+3)>>2;if(REG(16)&1&&rank[n]<rank_now)return;rank_now=rank[n];
 REG(16)=0;while(--k>=0)*d++=*s++;REG(17)=1;REG(18)=effect_size[n]>>8;REG(19)=effect_size[n];REG(22)=v>63?63:v;REG(16)=1;
}
static void music(void){
 u8 e;if(!playing){return;}
 if(!beat--){beat=11;if(box[step]){vol[0]=9;tone(&LEFT(0),0,box[step]);tone(&RIGHT(0),0,box[step]+3);}if(!(step&7)&&deep[step>>3]){vol[1]=8;tone(&LEFT(0),1,deep[step>>3]);tone(&RIGHT(0),1,deep[step>>3]+9);}step=(step+1)&127;}
 else{if(!(beat&3)&&vol[0])vol[0]--;if(!(beat%6)&&vol[1]>3)vol[1]--;}
 trail[echo_at&7]=vol[0];echo_at++;e=trail[echo_at&7];level(&LEFT(0),0,vol[0]);level(&RIGHT(0),0,e>1?e-2:0);level(&LEFT(0),1,vol[1]);level(&RIGHT(0),1,vol[1]);
}
static void hush(void){playing=0;vol[0]=vol[1]=0;quiet();}
/* ---- blank: the finished picture, its colours, sticks and music. The rules of the game know fifty steps in a second */
static volatile u8 pending,stick[2],pause,again;static u8 sixth,oldpause;static const u8 *volatile paint[4];static volatile u8 paint_in,paint_out;
void blank(void){
 REG(5)=4;if(STATUS&8){s16 i;const u8 *p=paint[paint_out++&3];CONTROL=4;for(i=1;i<16;i++)if(i&3)CON(0x20+i)=p[i];pending--;}
 {u8 s=~CON(0x280),b=~CON(0x282),p=b&8;stick[0]=s>>4|(CON(0x0c)&0x80?0:16);stick[1]=s&15|(CON(0x0d)&0x80?0:16);if(p&&!oldpause){pause^=1;if(pause)quiet();}oldpause=p;if(b&1)again=1;}
 if(pause)return;music();if(++sixth==6)sixth=0;else ticks++;
}
static void screen(void){
 s16 z,k;u8 *d=LISTS+0x100;memset(LISTS,0,0x600);
#define ENTRY(f,at) {*d++=(f);*d++=(at)>>8;*d++=(at);}
 ENTRY(15,0xb000)ENTRY(6,0xb000)for(z=0;z<12;z++){u16 at=0x4000+(z/3)*0x1000+(z%3)*80;u8 *q=LISTS+0x200+z*32;for(k=0;k<3;k++){*q++=at+k*32;*q++=0xc0;*q++=(at+k*32)>>8;*q++=k<2?0:16;*q++=k*64;}ENTRY(15,0xb200+z*32)}for(k=0;k<3;k++)ENTRY(15,0xb000)
 REG(10)=0x40;REG(11)=0x87;while(REG(5)&0x40);while(!(REG(5)&0x40));CON(0x2c)=0xb1;CON(0x30)=0;CON(0x20)=0;CON(0x3c)=0x40;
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
/* ---- rooms: every camera has one bank of the cartridge with its picture and masks behind it; the 68000 reads them over the bus of the console */
static u8 room=9,load_item;static u16 load_at;static u8 loaded;
#define ITEMS 7
#define CART ((const u8*)0x108000L)
static void bank(u8 c){CON(0x8000)=ROOM_BANK+c;}
static void load_begin(u8 r){room=r;load_item=0;load_at=0;loaded=0;}
static void load_some(s16 pieces){
 while(!loaded&&pieces>0){
  if(load_item<3){u8 id=load_item;bank(room*3+id);if(!load_at)upload(id,160,144);part(id,load_at,CART+load_at,240);load_at+=240;pieces--;if(load_at==11520){load_at=0;load_item++;}}
  else if(load_item<6){u8 c=room*3+load_item-3;const struct mask *m=masks+mask_from[c];const u8 *p=CART+11520;u8 id=3+mask_from[c]-mask_from[room*3];s16 n=mask_from[c+1]-mask_from[c];bank(c);while(n--){whole(id++,m->w,m->h,p);p+=(m->size+3)&~3;m++;pieces-=4;}load_item++;}
  else{s16 i;for(i=0;i<2;i++)whole(40+i,body_size[i]*2,1,i?body1:body0);whole(42,32,16,shadow);upload(44,160,48);touch(0,48);pieces-=60;loaded=1;}
 }
}
static void begin(void){while(pending>=2);ready();}
static void finish(const u8 *p){ready();if(loaded){flush();ready();blit(44,0,144,255);}else{B(3);B(9);W(0);W(144);W(160);W(48);B(0);}paint[paint_in++&3]=p;B(15);B(0);__asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");}
/* ---- numbers of the picture for the shared part: a pixel is twice as wide as high */
#define FX 100
#define FY 144
#define MIDDLE_X 80
#define MIDDLE_Y 72
#define KEY 4
#define PROBE 0x100
#define SQUARE 178
#define SQUEEZE(v) {s16 q_;for(q_=0;q_<4;q_++)(v)[q_]=mul((v)[q_],178)>>8;}
static s16 widen(s16 d){d=mul(d,368)>>8;return d>127?127:d<-127?-127:d;}
#define WIDEN(d) widen(d)
#define PIXEL_X(x) ((x)>>1)
#define PIXEL_Y(y) (mul(y,184)>>8)
#define LOGO blit(43,24,40,4)
#define TITLE_ASSETS whole(43,112,40,logo)
#define HINT "VYBER A STISKNI PALBU"
extern void restart(void);
static void health(u8 i);static void panel(u8 r);
static u16 elapsed(void){static u16 last;u16 n;if(again)restart();while(ticks==last)if(again)restart();n=ticks-last;last=ticks;return n>5?5:n;}
#include "../amiga/duel.h"
static void health(u8 i){struct fighter *f=F+i;s16 w=(f->hp+1)>>1;if(i){bar(92,11,60-w,5,13);bar(152-w,11,w,5,w>18?14:5);}else{bar(8,11,w,5,w>18?9:5);bar(8+w,11,60-w,5,13);}f->shownhp=w;}
static void panel(u8 r){s16 i;wipe();text(8,1,"VYSETROVATEL",9,0);text(110,1,"PRISERA",14,0);bar(7,10,62,7,2);bar(91,10,62,7,2);bar(8,11,60,5,13);bar(92,11,60,5,13);for(i=0;i<2;i++){s16 k;health(i);for(k=0;k<2;k++)bar(i?147-k*8:8+k*8,20,5,4,k<F[i].wins?15:2);}(void)r;}
void __attribute__((section(".text.start"))) start(void){
 s16 i,k;memset(&bss_from,0,&bss_to-&bss_from);stale=48;for(i=0;i<8;i++)CON(0x2c)=0xb0;cam=views;CONTROL=1;CONTROL=8;REG(16)=0;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}quiet();
 screen();ready();B(0x21);B(8);W(80);W(72);W(144);W(500);
 for(i=0;i<RAMPS;i++){ready();for(k=0;k<8;k++){u8 a=ramps[i][k*2],b=ramps[i][k*2+1];B(2);B(6);B(8+i*8+k);B(a==b?0:1);B(a);B(b);B(1);B(0);}}B(2);B(6);B(0);B(0);B(0);B(0);B(1);B(0);
 frames_at[0]=frames0;frames_at[1]=frames1;REG(14)=4;__asm__ volatile("move.w #0x2000,%sr");playing=1;load_begin(0);while(!loaded)load_some(100);
 evening();
}
