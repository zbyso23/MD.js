/* RACE SUB-87 for the Amiga 500 with the G3P V2 and 1 MB, made after ../boxer/amiga.c. The game is in game.h and view.h. GPL-3.0-only. */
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
/* ---- sound: lead, bass, then shots and drums on the third voice, explosions and voices on the fourth. The arpeggio fills the lead when it is silent */
static const u8 *volatile song_,*volatile song_from,*volatile song_end;static u8 beat,vol[2],rank_now,lead_on;static u16 left_[4];
static void voice(u16 n,const s8 *s,u16 len,u16 per,u16 v){u32 a=0xa0+n*16;s16 k;RG(0x96)=1<<n;for(k=0;k<60;k++)(void)RG(6);RL(a)=(u32)s;RG(a+4)=len>>1;RG(a+6)=per;RG(a+8)=v;RG(0x96)=0x8200|1<<n;}
static const u8 RANKS[]={2,5,4,3,2,3,1,4,9,9,9};
#define LOCK __asm__ volatile("move.w #0x2700,%sr")
#define FREE_ __asm__ volatile("move.w #0x2000,%sr")
static u16 lasts(const struct voice *q){return divu((u32)divu((u32)q->size*50,1000)*q->rate,3547)+2;}
static void sound(u8 n){const struct voice *q=voices+n;if(left_[3]&&RANKS[n]<rank_now)return;LOCK;rank_now=RANKS[n];voice(3,samples+q->at,q->size,q->rate,n==TING?28:n>=V_WARNING?64:56);left_[3]=lasts(q);FREE_;}
static void hit(u8 n,u8 v){const struct voice *q=voices+n;voice(2,samples+q->at,q->size,q->rate,v);left_[2]=lasts(q);}
static void zap(u8 k){LOCK;hit(ZAP0+k,k==4||k==5?34:26);left_[2]|=0x100;FREE_;}
static void music(u8 n){LOCK;song_=0;song_from=songs[n].at;song_end=songs[n].at+songs[n].size;beat=0;song_=song_from;vol[0]=vol[1]=0;lead_on=0;FREE_;}
static void hush(void){LOCK;song_=0;vol[0]=vol[1]=0;RG(0x96)=3;FREE_;}
static void quiet_all(void){hush();}
static void tune(void){
 s16 i;for(i=2;i<4;i++)if(left_[i]&0xff&&!(--left_[i]&0xff)){left_[i]=0;RG(0x96)=1<<i;}if(!song_)return;
 if(!beat--){const u8 *p=song_;beat=4;if(p[0]&&p[0]!=255){vol[0]=40;lead_on=1;voice(0,waves,32,notes[p[0]],40);}else if(!p[0]){lead_on=0;if(p[1]){vol[0]=22;voice(0,waves+64,32,notes[p[1]],22);}}if(p[2]&&p[2]!=255){vol[1]=46;voice(1,waves+32,32,notes[p[2]]*1,46);}if(p[3]&&!(left_[2]&0x100))hit(DRUM_KICK+p[3]-1,p[3]>2?16:34);song_=p+4==song_end?song_from:p+4;}
 else{if(lead_on?vol[0]>26&&beat==2:vol[0]>4){vol[0]-=lead_on?2:4;RG(0xa8)=vol[0];}if(vol[1]>20&&beat==1){vol[1]-=6;RG(0xb8)=vol[1];}}
}
static volatile u8 stick[2],pause,selected,keys_;
/* a key: twice in the register, upside down. Z guards, space is fire, F2 changes the view, F3 stops the time */
static void keyboard(void){u8 v,k;s16 i;if(!(*(volatile u8*)0xbfed01&8))return;v=~*(volatile u8*)0xbfec01;k=v>>1;*(volatile u8*)0xbfee01|=0x40;for(i=0;i<90;i++)(void)RG(6);*(volatile u8*)0xbfee01&=~0x40;if(v&1){if(k==0x31)keys_&=~32;if(k==0x40)keys_&=~16;}else{if(k==0x31)keys_|=32;if(k==0x40)keys_|=16;if(k==0x51)selected=1;if(k==0x52)pause^=1;}}
static void __attribute__((interrupt)) blank(void){
 u8 s;RG(0x9c)=0x20;RG(0x9c)=0x20;
 if(card){s=STATUS;if(moving&&s&4){moving=0;turn_to(shown);CONTROL=2;s&=~4;}
  if(s&8&&!moving){shown^=1;CONTROL=4;moving=1;pending--;}}
 keyboard();{u16 j=RG(0x0c);u8 v=(j&2?8:0)|(j&0x200?4:0)|((j^j>>1)&1?2:0)|((j>>8^j>>9)&1?1:0);if(!(*(volatile u8*)0xbfe001&128))v|=16;if(!(RG(0x16)&0x4000))v|=32;stick[0]=v|keys_;}
 if(pause){RG(0xa8)=RG(0xb8)=0;return;}ticks++;tune();
}
static void begin(void){while(pending>=2);ready();B(0x20);B(4);{u32 a=next?VIEW1:VIEW0;W(a);W(a>>16);}}
static u8 colours_;
static void finish(u8 flash){paint[next]=flash==2?palettes_dark[colours_]:flash?palettes_flash[colours_]:palettes[colours_];next^=1;ready();B(15);B(0);__asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");}
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last);n=ticks-last;last=ticks;return n>5?5:n;}
static void note(s16 y,const char *s){s16 n=0,x,r;while(s[n])n++;for(x=20-(n>>1);*s;s++,x++)for(r=0;r<8;r++)((u8*)VIEW0)[mul(y+r,40)+x]=font8[((*s-32)<<3)+r];}
static u8 sticks(void){return stick[0];}
/* pictures are packed as in ../boxer8/crunch.cjs, unpacked whole and then sent */
static u8 room_[BIGGEST] __attribute__((aligned(4)));
static void load_sheet(const struct sheet *s){const u8 *p=pictures+s->at,*r;u8 *d=room_,c;s16 n;while((c=*p++)){if(c<128){n=c;do *d++=*p++;while(--n);}else{n=(c&63)+2;r=d-*p++;if(c&64)r-=(u16)*p++<<8;do *d++=*r++;while(--n);}}whole(s->id,s->w,s->h,room_);}
#define PROBE 0x110
#define WIDE_ 1
#define WIDE 320
#define HIGH 200
#include "game.h"
#include "view.h"
void __attribute__((section(".text.start"))) start(void){
 s16 i;RG(0x9a)=0x7fff;RG(0x9c)=0x7fff;RG(0x96)=0x7fff;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);card=*(volatile u8**)0x100;
 memset((void*)VIEW0,0,0x12800);*(u32*)0x7a700=0;paint[0]=paint[1]=palettes[0];build_copper();turn_to(0);*(volatile u8*)0xbfe201&=0x3f;*(volatile u32*)0x6c=(u32)blank;RL(0x80)=(u32)COP;RG(0x88)=0;
 for(i=0;i<4;i++)RG(0xa8+i*16)=0;RG(0x9e)=0x00ff;RG(0x34)=0xc000;RG(0x96)=0x83c0;
 if(!card){note(96,"THIS GAME NEEDS THE CARD G3P V2");RG(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");for(;;);}
 CONTROL=1;PROFILE=0x12;CONTROL=0x88;send_all();shown=1;RG(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");evening();
}
