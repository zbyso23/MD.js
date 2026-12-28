/* Library of the C for Atari 7800 Dream: sprites and text through display lists of MARIA, sound of both POKEYs. GPL-3.0-only.
 * Position independent, entered through the jump table in table.s. RAM: 0 vectors and program, $10000 and $14000 two sets of
 * display lists (one is shown, one is written), $18000 graphics as MARIA sees it at $8000-$BFFF; sprites lie at $A000, the pages below and above are holes. */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;typedef short s16;typedef long s32;
#include "tables.h"
#define ZONES 14
#define REG(n) (*(volatile u8*)(0x200001+2*(n)))
#define CONSOLE(a) (*(volatile u8*)(0x100000+(a)))
#define POKEY(side,r) (*(volatile u8*)(0x200101+0x20*(side)+2*(r)))
extern struct state{u32 seed,ticks;volatile u16 ready;u16 back,used,count[ZONES];u8 control[2];} st;
#define S (&st)
#define LISTS(b) ((u8*)(0x10000+(u32)(b)*0x4000))
#define GRAPHICS ((u8*)0x1a000)
static u32 udivmod(u32 a,u32 b,u32 *rest){
 u32 q=0,r=0;int i;if(!b){*rest=a;return 0;}
 if(b<0x10000){u16 bb=b;u32 hi=a>>16;if(hi){__asm__("divu.w %1,%0":"+d"(hi):"d"(bb):"cc");q=(u16)hi;q<<=16;hi>>=16;}{u32 lo=hi<<16|(u16)a;__asm__("divu.w %1,%0":"+d"(lo):"d"(bb):"cc");q|=(u16)lo;r=lo>>16;}*rest=r;return q;}
 for(i=0;i<32;i++){r=r<<1|a>>31;a<<=1;q<<=1;if(r>=b){r-=b;q|=1;}}*rest=r;return q;
}
static inline u32 mulu(u32 a,u16 b){__asm__("mulu.w %1,%0":"+d"(a):"d"(b):"cc");return a;}
s32 long_mul(s32 a,s32 b){return mulu(a,b)+((u32)(u16)(mulu((u32)a>>16,b)+mulu(a,(u32)b>>16))<<16);}
s32 rt_div(s32 a,s32 b){u32 r,q=udivmod(a<0?-a:a,b<0?-b:b,&r);return (a^b)<0?-(s32)q:(s32)q;}
s32 rt_mod(s32 a,s32 b){u32 r;udivmod(a<0?-a:a,b<0?-b:b,&r);return a<0?-(s32)r:(s32)r;}
u32 rt_udiv(u32 a,u32 b){u32 r;return udivmod(a,b,&r);}
u32 rt_umod(u32 a,u32 b){u32 r;udivmod(a,b,&r);return r;}
static void begin(void){s16 z;for(z=0;z<ZONES;z++)S->count[z]=0;}
extern void vbl_entry(void);
void rt_start(u32 memory){
 s16 b,i,k,r;S->seed=0x2a6d365a;
 for(b=0;b<2;b++){u8 *p=LISTS(b);*p++=8;*p++=0x4f;*p++=0x80;for(i=0;i<ZONES;i++){*p++=0x40|15;*p++=0x41+i;*p++=0;}*p++=8;*p++=0x4f;*p++=0x80;}
 for(i=0;i<64;i++)for(r=0;r<16;r++){u16 v=0,shade=r<5?0xffff:r<10?0xaaaa:0x5555;u8 g=font[i*8+(r>>1)];u8 *p=GRAPHICS+(15-r)*256+i*2;for(k=0;k<8;k++){v<<=2;if(g&0x80)v|=3;g<<=1;}v&=shade;p[0]=v>>8;p[1]=v;}
 S->used=128;S->back=1;begin();
 *(void(**)(void))0x78=vbl_entry;
 REG(10)=0x84;REG(11)=0x86;REG(14)=4;CONSOLE(0x2c)=0x40;CONSOLE(0x30)=0;CONSOLE(0x34)=0xa0;
 for(b=0;b<2;b++){POKEY(b,15)=0;POKEY(b,15)=3;POKEY(b,8)=0;for(i=0;i<8;i++)POKEY(b,i)=0;}
 __asm__ volatile("move.w #0x2000,%%sr":::"cc");
 while(!S->ticks);CONSOLE(0x3c)=0x40;
}
void rt_finish(void){}
void rt_vbl(void){REG(5)=4;S->ticks++;if(S->ready){REG(10)=0x84|S->back;S->back^=1;S->ready=0;}}
void rt_vsync(void){s16 z;u8 *l=LISTS(S->back)+0x101;for(z=0;z<ZONES;z++,l+=256)l[S->count[z]]=0;S->ready=1;while(S->ready);begin();}
/* a picture of up to 16 lines goes to the graphics; the number says where it is and how wide */
s32 rt_shape(u8 *d,s32 bytes,s32 h){
 s16 x,y;u16 at=S->used;u8 *g=GRAPHICS+at;if(bytes<1||bytes>31||at+bytes>256||h>16)return 0;S->used+=bytes;
 for(y=0;y<h;y++)for(x=0;x<bytes;x++)g[(15-y)*256L+x]=*d++;return bytes<<8|at;
}
static void put(s16 z,u16 shape,u8 page,u8 x,u8 pal){u8 *l;u16 n;if((u16)z>=ZONES)return;n=S->count[z];if(n>=248)return;S->count[z]=n+4;l=LISTS(S->back)+0x100+z*256+n;*l++=shape;*l++=pal<<5|(32-(shape>>8)&31);*l++=page;*l=x;}
void rt_sprite(s32 shape,s32 x,s32 y,s32 pal){s16 z=y>>4,d=y&15;if(!shape||x<-124||x>159)return;put(z,shape,0xa0+d,x,pal);if(d)put(z+1,shape,0x90+d,x,pal);}
void rt_print(s32 x,s32 y,char *t,s32 pal){for(;*t;t++,x+=8){u8 c=*t;if(c>95)c-=32;if(c>32&&c<96)rt_sprite(0x200|(c-32)*2,x,y,pal);}}
void rt_number(s32 x,s32 y,s32 n,s32 pal){char b[12],*p=b+11;u32 v=n<0?-n:n,r;*p=0;do{v=udivmod(v,10,&r);*--p='0'+r;}while(v);if(n<0)*--p='-';rt_print(x,y,p,pal);}
void rt_color(s32 i,s32 v){if((u32)i<32&&((i&3)||!i))CONSOLE(0x20+i)=v;}
s32 rt_joy(void){u8 v=~CONSOLE(0x280)>>4;return (v&15)|(CONSOLE(0x0c)&0x80?0:0x80);}
s32 rt_rnd(s32 n){u32 x=S->seed,r;x^=x<<13;x^=x>>17;x^=x<<5;S->seed=x;if(n<=0)return 0;udivmod(x>>1,n,&r);return r;}
s32 rt_sinus(s32 a){return sine[(u8)a];}
s32 rt_ticks(void){return S->ticks;}
void rt_sound(s32 ch,s32 hz,s32 vol){u32 r,f;s16 side=(ch>>2)&1,c=(ch&3)*2;if(hz>0){f=udivmod(31960,hz,&r);if(f)f--;if(f>255)f=255;POKEY(side,c)=f;}POKEY(side,c+1)=0xa0|(vol&15);}
void rt_tell(s32 v){REG(4)=v;}
