/* STINY: types and arithmetic, shared by the Amiga and the Atari 7800 Dream. The 68000 has 16 x 16 only. GPL-3.0-only. */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;typedef short s16;typedef signed char s8;typedef long s32;
struct frame_list{u16 first;u8 count,ticks,loop,hit;};struct mask{u8 body;u16 w,h;s16 x,y;u16 size;};struct view{s16 r[9];s16 eye[3];};struct source{const u8 *data;u32 size;};
#include "tables.h"
/* ---- arithmetic: the 68000 has 16 x 16 only */
static inline s32 mul(s16 a,s16 b){s32 r=a;__asm__("muls.w %1,%0":"+d"(r):"d"(b):"cc");return r;}
static inline s16 divs(s32 a,s16 b){__asm__("divs.w %1,%0":"+d"(a):"d"(b):"cc");return (s16)a;}
static inline u16 modu(u32 a,u16 b){__asm__("divu.w %1,%0\n\tswap %0":"+d"(a):"d"(b):"cc");return a;}
static inline u16 divu(u32 a,u16 b){__asm__("divu.w %1,%0":"+d"(a):"d"(b):"cc");return a;}
u32 __mulsi3(u32 a,u32 b){u32 r=0;while(b){if(b&1)r+=a;a+=a;b>>=1;}return r;}
u32 __udivsi3(u32 a,u32 b){return divu(a,b);}u32 __umodsi3(u32 a,u32 b){return modu(a,b);}s32 __divsi3(s32 a,s32 b){return divs(a,b);}s32 __modsi3(s32 a,s32 b){return a<0?-(s32)modu(-a,b):modu(a,b);}
void *memset(void *p,int v,unsigned long n){u8 *q=p;while(n--)*q++=v;return p;}void *memcpy(void *p,const void *s,unsigned long n){u8 *q=p;const u8 *r=s;while(n--)*q++=*r++;return p;}
static u32 seed=0x1d872b41;static u16 rnd(u16 n){seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;{u32 v=(u16)seed;__asm__("mulu.w %1,%0":"+d"(v):"d"(n):"cc");return v>>16;}}
#define SIN(a) sine[(a)&1023]
#define COS(a) sine[((a)+256)&1023]
static u16 root(u32 v){u32 r=0,b=1L<<28;while(b>v)b>>=2;while(b){u32 t=r+b;r>>=1;if(v>=t){v-=t;r+=b;}b>>=2;}return r;}
static s16 angle(s16 x,s16 z){ /* direction (x,z) as a turn, 0 is away, 256 is to the right */
 u16 a=x<0?-x:x,b=z<0?-z:z;s16 t;while((a|b)>127){a>>=1;b>>=1;}if(!(a|b))return 0;t=a<=b?arc[divu((u32)a<<6,b)]:256-arc[divu((u32)b<<6,a)];if(z<0)t=512-t;return (x<0?-t:t)&1023;
}
