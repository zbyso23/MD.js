/* BOXER LEAGUE: types and arithmetic. The 68000 has 16 x 16 only; with HOST the same rules run on a PC, where the network of the opponents is trained. GPL-3.0-only. */
#ifdef HOST
#include <stdint.h>
#include <string.h>
typedef uint8_t u8;typedef uint16_t u16;typedef uint32_t u32;typedef int16_t s16;typedef int8_t s8;typedef int32_t s32;
static inline s32 mul(s16 a,s16 b){return (s32)a*b;}static inline s16 divs(s32 a,s16 b){return a/b;}static inline u16 modu(u32 a,u16 b){return a%b;}static inline u16 divu(u32 a,u16 b){return a/b;}
#else
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;typedef short s16;typedef signed char s8;typedef long s32;
static inline s32 mul(s16 a,s16 b){s32 r=a;__asm__("muls.w %1,%0":"+d"(r):"d"(b):"cc");return r;}
static inline s16 divs(s32 a,s16 b){__asm__("divs.w %1,%0":"+d"(a):"d"(b):"cc");return (s16)a;}
static inline u16 modu(u32 a,u16 b){__asm__("divu.w %1,%0\n\tswap %0":"+d"(a):"d"(b):"cc");return a;}
static inline u16 divu(u32 a,u16 b){__asm__("divu.w %1,%0":"+d"(a):"d"(b):"cc");return a;}
u32 __mulsi3(u32 a,u32 b){u32 r=0;while(b){if(b&1)r+=a;a+=a;b>>=1;}return r;}
u32 __udivsi3(u32 a,u32 b){u32 q=0,r=0;s16 i;if(b<65536&&a>>16<b)return divu(a,b);for(i=31;i>=0;i--){r=r<<1|(a>>i&1);if(r>=b){r-=b;q|=1UL<<i;}}return q;}
u32 __umodsi3(u32 a,u32 b){if(b<65536&&a>>16<b)return modu(a,b);return a-__mulsi3(__udivsi3(a,b),b);}
s32 __divsi3(s32 a,s32 b){u32 q=__udivsi3(a<0?-a:a,b<0?-b:b);return (a<0)!=(b<0)?-(s32)q:q;}s32 __modsi3(s32 a,s32 b){return a-__mulsi3(__divsi3(a,b),b);}
void *memset(void *p,int v,unsigned long n){u8 *q=p;while(n--)*q++=v;return p;}void *memcpy(void *p,const void *s,unsigned long n){u8 *q=p;const u8 *r=s;while(n--)*q++=*r++;return p;}
#endif
#include "tables.h"
#define SIN(a) sine[(a)&1023]
#define COS(a) sine[((a)+256)&1023]
static u16 root(u32 v){u32 r=0,b=1UL<<28;while(b>v)b>>=2;while(b){u32 t=r+b;r>>=1;if(v>=t){v-=t;r+=b;}b>>=2;}return r;}
static s16 angle(s16 x,s16 z){ /* direction (x,z) as a turn, 0 is away, 256 is to the right */
 u16 a=x<0?-x:x,b=z<0?-z:z;s16 t;while((a|b)>127){a>>=1;b>>=1;}if(!(a|b))return 0;t=a<=b?arc[divu((u32)a<<6,b)]:256-arc[divu((u32)b<<6,a)];if(z<0)t=512-t;return (x<0?-t:t)&1023;
}
