/* MD.js ULTRA for the Atari 7800 Dream: polygons, display lists, sprites and music shared by our programs. GPL-3.0-only. */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;typedef short s16;typedef signed char s8;typedef long s32;
#include "tables.h"
#define CON(a) (*(volatile u8*)(0x100000L+(a)))          /* the whole console, MARIA and TIA included */
#define REG(n) (*(volatile u8*)(0x200001L+2*(n)))
#define LEFT(n) (*(volatile u8*)(0x200101L+2*(n)))
#define RIGHT(n) (*(volatile u8*)(0x200121L+2*(n)))
#define VOICE ((u32*)0x80000L)
#define BANK(n) ((u8*)((n)*0x4000L))
#define MUL(a,b) ((s32)(s16)(a)*(s16)(b))
#define LISTS BANK(4)                                     /* MARIA sees it at $8000 */
static const u8 banks[3]={2,3,5};                         /* one is shown, one waits for the blank, one is drawn */
static volatile u16 frames,flip;static u16 back;static u8 *rows3[3][192],**row;
static inline s16 divs(s32 a,s16 b){__asm__("divs.w %1,%0":"+d"(a):"d"(b):"cc");return a;}
extern void clear(u8 *end,s16 blocks);
void *memset(void *p,int v,unsigned long n){u8 *q=p;while(n--)*q++=v;return p;}
void *memcpy(void *p,const void *s,unsigned long n){u8 *q=p;const u8 *r=s;while(n--)*q++=*r++;return p;}

/* the library of the cross compiler is made for the 68020, so these are ours */
u32 __udivsi3(u32 a,u32 b){u32 q=0,r=0;s16 i;if(b<0x10000){u32 h=a>>16,l;if(h){__asm__("divu.w %1,%0":"+d"(h):"d"((u16)b):"cc");q=(u32)(u16)h<<16;h>>=16;}l=h<<16|(u16)a;__asm__("divu.w %1,%0":"+d"(l):"d"((u16)b):"cc");return q|(u16)l;}for(i=0;i<32;i++){r=r<<1|a>>31;a<<=1;q<<=1;if(r>=b){r-=b;q|=1;}}return q;}
s32 __divsi3(s32 a,s32 b){u32 q=__udivsi3(a<0?-a:a,b<0?-b:b);return (a^b)<0?-(s32)q:(s32)q;}
static inline u32 mulu(u16 a,u16 b){u32 r=a;__asm__("mulu.w %1,%0":"+d"(r):"d"(b):"cc");return r;}
u32 __mulsi3(u32 a,u32 b){return mulu(a,b)+(mulu(a>>16,b)+mulu(a,b>>16)<<16);}
u32 __umodsi3(u32 a,u32 b){return a-__mulsi3(__udivsi3(a,b),b);}
s32 __modsi3(s32 a,s32 b){return a-(s32)__mulsi3(__divsi3(a,b),b);}

/* ---- flat polygon, 12 shades; a byte holds two pixels, colour bits 7-4, palette bits 3-0 */
static s16 left[192],right[192],inverse[256];             /* 65536/n */
extern void run_edge(s16 *side,s32 count,s32 x,s32 step),spans(u8 **rows,const s16 *from,const s16 *to,s32 count,u32 pattern); /* start.s */
static void edge(s16 x1,s16 y1,s16 x2,s16 y2,s16 *side){
 s16 n=y2-y1;s32 x,d;if(n<=0||y1>=192||y2<=0)return;d=x2-x1;d=n==1?0:n<256?MUL(d,inverse[n]):__divsi3(d<<16,n);x=((s32)x1<<16)+0x8000;if(y1<0){x+=__mulsi3(d,-y1);y1=0;}if(y2>192)y2=192;run_edge(side+y1,y2-y1,x,d);
}
static void face(const s16 (*p)[2],s16 count,u8 shade){
 s16 i,j,top=32767,low=-32768,west=32767,east=-32768;u16 w;
 for(i=0;i<count;i++){s16 x=p[i][0],y=p[i][1];if(y<top)top=y;if(y>low)low=y;if(x<west)west=x;if(x>east)east=x;}if(top>=192||low<=0||top==low||west>=160||east<=0)return;
 for(i=0;i<count;i++){j=i+1==count?0:i+1;if(p[i][1]<p[j][1])edge(p[i][0],p[i][1],p[j][0],p[j][1],left);else edge(p[j][0],p[j][1],p[i][0],p[i][1],right);} /* the winding tells the side */
 if(top<0)top=0;if(low>192)low=192;w=fills[shade];w|=w<<8;
 if(west<0||east>160)for(i=top;i<low;i++){if(left[i]<0)left[i]=0;if(right[i]>160)right[i]=160;}
 spans(row+top,left+top,right+top,low-top,(u32)w<<16|w);
}
/* ---- models */
struct model{u16 points,faces;const s8 (*at)[3];const u8 (*face)[4];const s8 (*normal)[3];};
static u8 tint,tintshift; /* first shade and how many of the 12 levels fall into one */
static s16 screen[128][2],depth[128];static s16 bucket[128],chain[128],order_shade[128];
static void solid(const struct model *m,u8 ax,u8 ay,u8 az,s16 distance,s16 cx,s16 cy){
 s16 sa=SIN(ax),ca=SIN(ax+64),sb=SIN(ay),cb=SIN(ay+64),sc=SIN(az),cc=SIN(az+64),i,m00,m01,m02,m10,m11,m12,m20,m21,m22;
 s16 t=MUL(sa,sb)>>8,u=MUL(ca,sb)>>8;m00=MUL(cb,cc)>>8;m01=(MUL(t,cc)-MUL(ca,sc))>>8;m02=(MUL(u,cc)+MUL(sa,sc))>>8;m10=MUL(cb,sc)>>8;m11=(MUL(t,sc)+MUL(ca,cc))>>8;m12=(MUL(u,sc)-MUL(sa,cc))>>8;m20=-sb;m21=MUL(sa,cb)>>8;m22=MUL(ca,cb)>>8;
 for(i=0;i<m->points;i++){const s8 *p=m->at[i];s16 x=p[0],y=p[1],z=p[2];s16 px=(MUL(x,m00)+MUL(y,m01)+MUL(z,m02))>>8,py=(MUL(x,m10)+MUL(y,m11)+MUL(z,m12))>>8,pz=(MUL(x,m20)+MUL(y,m21)+MUL(z,m22))>>8,d=pz+distance;if(d<60)d=60;screen[i][0]=cx+divs(MUL(px,138),d);screen[i][1]=cy+divs((s32)MUL(py,250),d);depth[i]=pz;}
 for(i=0;i<128;i++)bucket[i]=-1;
 for(i=0;i<m->faces;i++){
  const u8 *f=m->face[i];const s16 *a=screen[f[0]],*b=screen[f[1]],*c=screen[f[2]];if(MUL(b[0]-a[0],c[1]-a[1])-MUL(b[1]-a[1],c[0]-a[0])>=0)continue;
  {const s8 *n=m->normal[i];s16 nx=(MUL(n[0],m00)+MUL(n[1],m01)+MUL(n[2],m02))>>8,ny=(MUL(n[0],m10)+MUL(n[1],m11)+MUL(n[2],m12))>>8,nz=(MUL(n[0],m20)+MUL(n[1],m21)+MUL(n[2],m22))>>8,l=(-nx*5-ny*8-nz*10)>>7,z=(depth[f[0]]+depth[f[2]]+256)>>2;if(l<0)l=0;if(l>11)l=11;if(z<0)z=0;if(z>127)z=127;order_shade[i]=tint+(l>>tintshift);chain[i]=bucket[z];bucket[z]=i;}
 }
 for(i=127;i>=0;i--){s16 k;for(k=bucket[i];k>=0;k=chain[k]){const u8 *f=m->face[k];s16 p[4][2],n=f[3]==f[2]?3:4,j;for(j=0;j<n;j++){p[j][0]=screen[f[j]][0];p[j][1]=screen[f[j]][1];}face((const s16(*)[2])p,n,order_shade[k]);}}
}
/* ---- display lists: two sets, 12 scene zones of 16 lines */
#define SET(b) (LISTS+(b)*0x800)
#define VIEW(p) ((u16)((u8*)(p)-LISTS+0x8000))
static u8 *cursor[12];static u8 *scroller,*stats;
static u8 *entry(u8 *d,u8 flags,u16 at){*d++=flags;*d++=at>>8;*d++=at;return d;}
static void row2(u8 *q,u16 at,u8 n){s16 k;for(k=0;k<2;k++,at+=n){*q++=at;*q++=0x60;*q++=at>>8;*q++=0xe0|(32-n);*q++=k*n*4;}*q++=0;*q++=0;}
static void lists(void){
 s16 b,z;scroller=LISTS+0x1800;stats=LISTS+0x1840;
 for(b=0;b<3;b++){u8 *d=SET(b),*zone=d+0x80;
  d=entry(d,7,0x9f00);d=entry(d,0x8f|0x40,0x9f10);
  for(z=0;z<12;z++,zone+=0x60){u16 at=0x4000+(z/3)*0x1000+(z%3)*80;u8 *q=zone;s16 k;for(k=0;k<3;k++){*q++=at+k*32;*q++=0xc0;*q++=(at+k*32)>>8;*q++=k<2?0:16;*q++=k*64;}*q++=0;*q++=0;d=entry(d,(z?0x4f:0xcf),VIEW(zone));}
  d=entry(d,0xcf,0x9f20);d=entry(d,0x89,0x9f00);
 }
 {u8 *q=LISTS+0x1f00;q[0]=q[1]=0;row2(LISTS+0x1f10,0x9800,21);row2(LISTS+0x1f20,0x9840,20);}
}
/* sprites: k is the shape (first byte column), w its width in bytes, up to five in a zone */
static void sprites_begin(void){u8 *base=SET(back)+0x80;s16 z;for(z=0;z<12;z++)cursor[z]=base+z*0x60+15;}
static void sprite(s16 x,s16 y,u8 shape,u8 w,u8 pal){
 u8 *base=SET(back)+0x80;s16 z=y>>4,d=y&15,k;if(x<=-16||x>=160||y<=-16||y>=192)return;pal=pal<<5|(32-w);
 for(k=0;k<2;k++){if((u16)z<12){u8 *q=cursor[z];s16 used=q-base-z*0x60;if(used<15+5+4*4){*q++=shape;if(used==15)*q++=0x40;else *q++=pal;*q++=0xa0+d;if(used==15)*q++=pal;*q++=x;cursor[z]=q;}}if(!d)break;z++;d-=16;}
}
static void sprites_end(void){s16 z;for(z=0;z<12;z++)cursor[z][0]=cursor[z][1]=0;}
/* ---- music: two exact voices on each POKEY, bass on the TIA, drums from the ADPCM voice */
#ifndef TEMPO
#define TEMPO 6
#endif
static u8 soundlock; /* a louder sample than the drums is playing */
static u8 volume[4];static u16 songpos;static u8 songtick,basslevel;
static void tone(s16 v,u16 n){volatile u8 *p=v&2?&RIGHT(0):&LEFT(0);v=(v&1)*4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(s16 v,u8 l){volatile u8 *p=v&2?&RIGHT(0):&LEFT(0);p[(v&1)*8+6]=0xa0|l;}
static void drum(const u8 *data,u16 size){const u32 *s=(const u32*)data;u32 *d=VOICE;s16 n=size>>2;REG(16)=0;while(--n>=0)*d++=*s++;REG(17)=3;REG(18)=size>>8;REG(19)=size;REG(22)=63;REG(16)=1;}
static void music(void){
 s16 i;for(i=0;i<4;i++)if(volume[i]&&(frames&(i==1||i==2?3:1))==0)level(i,--volume[i]);
 if(basslevel&&(frames&1))CON(0x19)=--basslevel;
 if(songtick--)return;songtick=TEMPO;
 {u16 p=songpos,bar=p>>4&7,s=p&15;const u8 *c=chords[bar];songpos=p+1;
  if(p>=32||s<8){u8 n=c[arps[p&31]&3]+12*(arps[p&31]>>2);tone(0,pokeynote[n]);volume[0]=8;level(0,8);}
  if(p>=16){u8 n=c[arps[(p-3)&31]&3]+12*(arps[(p-3)&31]>>2);tone(3,pokeynote[n]);volume[3]=6;level(3,6);} /* echo on the other side */
  if(p>=64&&lead[p&127]){u8 n=lead[p&127];tone(1,pokeynote[n]);tone(2,pokeynote[n]+2);volume[1]=volume[2]=10;level(1,10);level(2,10);}
  if(bassline[s]){const u8 *b=bassnote[bar][bassline[s]-1];CON(0x15)=b[0];CON(0x17)=b[1];basslevel=13;CON(0x19)=13;}
  if(soundlock)soundlock--;else if(p>=32)switch(drums[p&31]){case 1:drum(kick,sizeof(kick));break;case 2:drum(snare,sizeof(snare));break;case 3:drum(hat,sizeof(hat));break;}}
}
/* ---- interrupts */
void vblank(void){
 frames++;if(flip){u16 b=flip-1,a=VIEW(SET(b));REG(10)=0x80|banks[b];CON(0x2c)=a>>8;CON(0x30)=a;flip=0;}
 music();
#ifdef TICK
 TICK();
#endif
}
/* ---- text */
static u8 glyph(char c){u8 i;for(i=0;letters[i];i++)if(letters[i]==c)return 64+i;return 64;}
static void digits(u8 *p,u16 v){p[2]=glyph('0'+v%10);v/=10;p[1]=glyph('0'+v%10);v/=10;p[0]=glyph('0'+v%10);}
static void put(u8 *p,const char *s){while(*s)*p++=glyph(*s++);}
static u16 clock2(void){u16 f,l;do{f=frames;l=REG(13);}while(f!=frames);return f*131+(l>=129?l-129:l+2);} /* in pairs of lines, a new picture starts at line 258 */
/* rows of the picture and everything MARIA needs once */
static void setup(void){
 s16 i,b;for(b=0;b<3;b++)for(i=0;i<192;i++){s16 z=i>>4;rows3[b][i]=BANK(banks[b])+(z/3)*0x1000L+(15-(i&15))*256+(z%3)*80;}inverse[0]=inverse[1]=inverse[2]=32767;for(i=3;i<256;i++)inverse[i]=65536/i;
 memset(LISTS,0,0x4000);for(i=0;i<16;i++){u8 *p=LISTS+0x2000+i*256;s16 k;for(k=0;k<sizeof(shapes)/16;k++)p[k]=shapes[(15-i)*(sizeof(shapes)/16)+k];for(k=0;k<sizeof(font)/8;k++)p[64+k]=font[k*8+(15-i>>1)];}
 lists();for(i=0;i<64;i++)LISTS[0x1800+i]=LISTS[0x1840+i]=64;
 REG(10)=0x82;REG(11)=0x84;CON(0x34)=0xa0;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}
}
static void colours(const u8 *p,s16 from,s16 to){for(;from<to;from++)if(from&3)CON(0x20+from)=p[from];}
static void begin(void){u8 *b=BANK(banks[back]);u32 *q=(u32*)b;row=rows3[back];clear(b+0x4000,341);q[0]=q[1]=q[2]=q[3]=0;} /* an empty picture in the free buffer */
static void show(void){while(flip);flip=back+1;if(++back==3)back=0;} /* waits only when it is two pictures ahead */
static void first(void){for(back=0;back<3;back++)begin();back=0;show();vblank();REG(14)=4;__asm__ volatile("move.w #0x2300,%sr");REG(4)=1;}
