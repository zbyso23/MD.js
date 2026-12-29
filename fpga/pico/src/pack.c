/* G3P in C: the canvas in the format of the host, TECH_SPEC chapter 9. Whole words where it helps; the canvas starts at an address divisible by four. GPL-3.0-only. */
#include "g3p.h"
typedef uint8_t u8;typedef uint16_t u16;typedef uint32_t u32;
/* eight pixels -> two bytes of two bits a pixel */
#define TWO(w) u32 t=((w)>>2&0x0c0c0c0c)|((w)&0x03030303);t=t<<4|t>>8;                /* byte 0 = pixels 0-3, byte 2 = pixels 4-7 */
static G3P_HOT void line2(const u8*from,u8*to){const u32*s=(const u32*)from;for(int i=0;i<20;i++){TWO(s[i]);*to++=t;*to++=t>>16;}}
static G3P_HOT u32 c64(u8*to,int twice){
 for(int y=0;y<200;y++){const u32*s=(const u32*)(g3p_ram+(twice?y>>1:y)*80);u8*d=to+(y>>3)*320+(y&7);for(int i=0;i<20;i++,d+=16){TWO(s[i]);d[0]=t;d[8]=t>>16;}}return 8000;
}
static inline u8*xe_line(u8*to,int y){return to+(y<100?y*40:0x1000+(y-100)*40);}
static G3P_HOT u32 xe(u8*to,int twice){for(int y=0;y<192;y++)line2(g3p_ram+(twice?y>>1:y)*80,xe_line(to,y));return 0x1000+92*40;}
static G3P_HOT u32 xe_low(u8*to){for(int y=0;y<192;y++){const u8*s=g3p_ram+(y>>1)*40;u8*d=xe_line(to,y);for(int c=0;c<40;c++){u32 v=*s++;*d++=(v>>4&3)*0x50|(v&3)*5;}}return 0x1000+92*40;}
/* ZX: a cell is four lines of two bytes. Most cells have one colour, those are done at once. */
static G3P_HOT u32 zx(u8*to){
 static __attribute__((section(".data"))) u8 ones[8]={0,1,1,2,1,2,2,3};
 for(int r=0;r<24;r++)for(int c=0;c<32;c++){
  const u8*s=g3p_ram+r*256+c*2;u8*d=to+((r&24)<<8|(r&7)<<5|c),*at=to+6144+r*32+c;u32 a=s[0]|s[1]<<8|s[64]<<16|(u32)s[65]<<24,b=s[128]|s[129]<<8|s[192]<<16|(u32)s[193]<<24,q=a&15;
  if(a==b&&a==q*0x11111111u){if(q==8)q=0;*at=(q&8)<<3|(q&7)<<3|(q&7);for(int y=0;y<8;y++)d[y<<8]=0;continue;}
  u8 count[16];for(int i=0;i<16;i++)count[i]=0;for(int k=0;k<32;k+=4){count[a>>k&15]++;count[b>>k&15]++;}count[0]+=count[8];count[8]=0;
  int paper=0,ink=-1;for(int i=1;i<16;i++)if(count[i]>count[paper])paper=i;for(int i=0;i<16;i++)if(i!=paper&&count[i]&&(ink<0||count[i]>count[ink]))ink=i;if(ink<0)ink=paper;
  u32 p=paper&7,k=ink&7,to_ink=0;*at=((p?paper:ink)&8)<<3|p<<3|k;if(p!=k)for(u32 i=0;i<8;i++)if(ones[i^k]<ones[i^p])to_ink|=0x101u<<i;
  for(int y=0;y<4;y++,s+=64){u32 v=0;v=(to_ink>>(s[0]>>4)&1)*0xc0|(to_ink>>(s[0]&15)&1)*0x30|(to_ink>>(s[1]>>4)&1)*12|(to_ink>>(s[1]&15)&1)*3;d[y<<9]=d[(y<<9)+256]=v;}
 }return 6912;
}
/* eight pixels -> one byte of each of four planes, plane 0 in the lowest byte of the result */
static inline __attribute__((always_inline)) u32 planes(u32 w){
 u32 t;w=__builtin_bswap32(w);                                                        /* pixel 0 on the left: abcd of every pixel, a = plane 3 */
t=(w^w>>3)&0x0a0a0a0a;w^=t^t<<3;t=(w^w>>6)&0x00cc00cc;w^=t^t<<6;t=(w^w>>8)&0x0000ff00;w^=t^t<<8;t=(w^w>>4)&0x00f000f0;w^=t^t<<4;return w;
}
static G3P_HOT u32 amiga(u8*to){
 int row=g3p.width>>3,n=row*g3p.height;const u32*s=(const u32*)g3p_ram;u8*p0=to,*p1=to+n,*p2=p1+n,*p3=p2+n;while(n-->0){u32 v=planes(*s++);*p0++=v;*p1++=v>>8;*p2++=v>>16;*p3++=v>>24;}return g3p.width*g3p.height>>1;
}
static G3P_HOT u32 st(u8*to){                                                             /* 16 pixels: two bytes of plane 0, two of plane 1 ... */
 const u32*s=(const u32*)g3p_ram;for(int n=g3p.width*g3p.height>>4;n>0;n--,to+=8){u32 a=planes(*s++),b=planes(*s++);to[0]=a;to[1]=b;to[2]=a>>8;to[3]=b>>8;to[4]=a>>16;to[5]=b>>16;to[6]=a>>24;to[7]=b>>24;}return g3p.width*g3p.height>>1;
}
static G3P_HOT u32 maria(u8*to){                                                          /* four bytes at a time, addresses divisible by four */
 const u32*s=(const u32*)g3p_ram;for(int y=0;y<192;y++){int z=y>>4;u32*d=(u32*)(to+z/3*4096+(15-(y&15))*256+z%3*80);for(int i=0;i<20;i++){u32 v=*s++;*d++=(v&0x30303030)<<2|(v&0x03030303)<<4|(v>>4&0x0c0c0c0c)|(v>>2&0x03030303);}}return 16384;
}
uint32_t g3p_pack(uint8_t*to){
 switch(g3p.host){case G3P_ZX:return zx(to);case G3P_C64:return c64(to,g3p.profile==2);case G3P_XE:return g3p.profile==3?xe_low(to):xe(to,g3p.profile==7);case G3P_A500:return amiga(to);case G3P_ST:return st(to);default:return maria(to);}
}
