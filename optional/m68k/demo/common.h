/* Shared by the Amiga and Atari ST versions of the MD.js ULTRA demo. GPL-3.0-only. */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;typedef short s16;typedef signed char s8;typedef long s32;
#include "tables.h"
/* All products are 16x16 bit, so the 68000 needs no library. */
#define MUL(a,b) ((s32)(s16)(a)*(s16)(b))
#define SIN(a) sine[(u8)(a)]
#define COS(a) sine[(u8)((a)+64)]
static inline s16 divs(s32 a,s16 b){__asm__("divs.w %1,%0":"+d"(a):"d"(b):"cc");return (s16)a;}
/* helpers gcc asks for; small operands only, which is all the demo needs */
s32 __mulsi3(s32 a,s32 b){u32 r=0,x=a,y=b;while(y){if(y&1)r+=x;x+=x;y>>=1;}return r;}
static s32 udiv(u32 a,u32 b,int rest){u32 q=0,r=0;int i;for(i=0;i<32;i++){r=r<<1|a>>31;a<<=1;q<<=1;if(r>=b){r-=b;q|=1;}}return rest?r:q;}
s32 __divsi3(s32 a,s32 b){s32 q=udiv(a<0?-a:a,b<0?-b:b,0);return (a^b)<0?-q:q;}
s32 __modsi3(s32 a,s32 b){s32 r=udiv(a<0?-a:a,b<0?-b:b,1);return a<0?-r:r;}
u32 __udivsi3(u32 a,u32 b){return udiv(a,b,0);}
u32 __umodsi3(u32 a,u32 b){return udiv(a,b,1);}
static inline u16 mod(u32 a,u16 b){__asm__("divu.w %1,%0\n\tswap %0":"+d"(a):"d"(b):"cc");return a;}
static inline u16 quot(u32 a,u16 b){__asm__("divu.w %1,%0":"+d"(a):"d"(b):"cc");return a;}
static const s8 corner[8][3]={{-1,-1,-1},{1,-1,-1},{1,1,-1},{-1,1,-1},{-1,-1,1},{1,-1,1},{1,1,1},{-1,1,1}};
static const u8 edge[12][2]={{0,1},{1,2},{2,3},{3,0},{4,5},{5,6},{6,7},{7,4},{0,4},{1,5},{2,6},{3,7}};
static s16 px[8],py[8];
static void cube(u16 t,s16 cx,s16 cy,s16 size){
 u8 a=t,b=t+(t>>1),c=t>>1;int i;
 for(i=0;i<8;i++){
  s16 x=corner[i][0]*size,y=corner[i][1]*size,z=corner[i][2]*size,n;
  n=(MUL(x,COS(a))-MUL(y,SIN(a)))>>8;y=(MUL(x,SIN(a))+MUL(y,COS(a)))>>8;x=n;
  n=(MUL(x,COS(b))-MUL(z,SIN(b)))>>8;z=(MUL(x,SIN(b))+MUL(z,COS(b)))>>8;x=n;
  n=(MUL(y,COS(c))-MUL(z,SIN(c)))>>8;z=(MUL(y,SIN(c))+MUL(z,COS(c)))>>8;y=n;
  n=z+240;px[i]=cx+divs(MUL(x,256),n);py[i]=cy+divs(MUL(y,256),n);
 }
}
