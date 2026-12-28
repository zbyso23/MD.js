/* Library behind the built-in C of MD.js Ultra, one source for the Atari ST/STE and the Amiga. GPL-3.0-only.
 * Position independent: linked at zero, entered through the jump table in table.s. 320x200, 16 colours, two buffers. */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;typedef short s16;typedef signed char s8;typedef long s32;
#include "tables.h"
#define MUL(a,b) ((s32)(s16)(a)*(s16)(b))
#define SCREEN 32000L
extern struct state{
 u8 *front,*back;u32 seed,ticks;s16 double_buffer,mx,my,mb;u16 keycode,joybits,lastx,lasty;
 const s16 *raster;u16 raster_index,shift;u16 pal[16];u16 *cop,*cop_colours;u16 raster_table[202];
 u32 old_vbl,old_line,old_super;u8 old_res,old_hi,old_mid,old_ier,old_imr,old_sync,drum_left,blit;u16 old_pal[16];u16 used,used_back;
} st;
#define S (&st)
static u32 udivmod(u32 a,u32 b,u32 *rest){
 u32 q=0,r=0;int i;if(!b){*rest=a;return 0;}
 if(b<0x10000){u16 bb=b;u32 hi=a>>16;if(hi){__asm__("divu.w %1,%0":"+d"(hi):"d"(bb):"cc");q=(u16)hi;q<<=16;hi>>=16;}{u32 lo=hi<<16|(u16)a;__asm__("divu.w %1,%0":"+d"(lo):"d"(bb):"cc");q|=(u16)lo;r=lo>>16;}*rest=r;return q;}
 for(i=0;i<32;i++){r=r<<1|a>>31;a<<=1;q<<=1;if(r>=b){r-=b;q|=1;}}*rest=r;return q;
}
static inline u32 mulu(u32 a,u16 b){__asm__("mulu.w %1,%0":"+d"(a):"d"(b):"cc");return a;}
extern s32 rt_mul(s32 a,s32 b); /* table.s, the short case; the rest comes here */
s32 long_mul(s32 a,s32 b){return mulu(a,b)+((u32)(u16)(mulu((u32)a>>16,b)+mulu(a,(u32)b>>16))<<16);}
s32 __mulsi3(s32 a,s32 b){return rt_mul(a,b);}
s32 rt_div(s32 a,s32 b){
 u32 r,q,x=a<0?-a:a,y=b<0?-b:b;if(x<0x10000&&y<0x10000&&y){__asm__("divu.w %1,%0":"+d"(x):"d"((u16)y):"cc");q=(u16)x;}else q=udivmod(x,y,&r);return (a^b)<0?-(s32)q:(s32)q;}
s32 rt_mod(s32 a,s32 b){u32 r;udivmod(a<0?-a:a,b<0?-b:b,&r);return a<0?-(s32)r:(s32)r;}
u32 rt_udiv(u32 a,u32 b){u32 r;return udivmod(a,b,&r);}
u32 rt_umod(u32 a,u32 b){u32 r;udivmod(a,b,&r);return r;}
#ifdef ST
#define STEP 8       /* bytes to the next 16 pixels of the same plane */
#define PLANE(p) ((p)*2)
#define ROW 160
#define B(a) (*(volatile u8*)(a))
#define H(a) (*(volatile u16*)(a))
#define L(a) (*(volatile u32*)(a))
#else
#define STEP 2
#define PLANE(p) ((p)*8000L)
#define ROW 40
#define R(a) (*(volatile u16*)(0xdff000+(a)))
#define P(a) (*(volatile u32*)(0xdff000+(a)))
#endif
/* Planes where this colour has something to do: its ones, and zeros only over what was drawn there before. */
static u16 work(u16 c){u16 *u=S->double_buffer?&S->used_back:&S->used;return *u|=c&15;}
static void swap_used(void){u16 t=S->used;S->used=S->used_back;S->used_back=t;}
static u8 *aim(void){return S->double_buffer?S->back:S->front;}
#ifdef ST
/* The blitter of the STE and the Mega ST. It shares the bus and is restarted by hand, so that raster interrupts still get through. */
#define BW(r) (*(volatile u16*)(0xffff8a00+(r)))
#define BL(r) (*(volatile u32*)(0xffff8a00+(r)))
#define target aim
static void blit(u8 *a,u16 h,u16 control){
 BL(0x32)=(u32)a;BW(0x38)=h;BW(0x3c)=control;__asm__ volatile("1: bset #7,(%0)\n\tnop\n\tbne.s 1b"::"a"(0xffff8a3cUL):"cc");
}
#else
/* The blitter of the Amiga works beside the processor. Whoever wants to touch the screen waits for it. */
#define FREE() do{if(R(2)&0x4000){R(0x96)=0x8400;while(R(2)&0x4000);R(0x96)=0x400;}}while(0)
static u8 *target(void){(void)R(2);FREE();return aim();}
static void blit_box(u8 *a,s16 words,s16 h,u16 first,u16 last,u16 c){
 int p;u16 plain=(first&last)==0xffff,todo=work(c);(void)R(2);FREE();P(0x44)=(u32)first<<16|last;R(0x74)=0xffff;R(0x42)=0;R(0x60)=R(0x66)=40-words*2;
 for(p=0;p<4;p++,a+=8000,c>>=1,todo>>=1){if(!(todo&1))continue;FREE();R(0x40)=plain?(c&1?0x1ff:0x100):(c&1?0x3fa:0x30a);if(!plain)P(0x48)=(u32)a;P(0x54)=(u32)a;R(0x58)=h<<6|words;}
}
#endif
static void fill(u32 *p,u32 n,u32 v){while(n--)*p++=v;}
extern void fast_fill(u8 *end,s32 blocks,u32 a,u32 b); /* table.s: 48 bytes at a time, downwards */
static void rows(u8 *s,s16 y,s16 h,u16 c){ /* whole lines */
#ifdef ST
 u32 n=MUL(h,ROW);
 u32 a=(c&1?0xffff0000UL:0)|(c&2?0xffff:0),b=(c&4?0xffff0000UL:0)|(c&8?0xffff:0);u8 *q=s+MUL(y,ROW);u16 k=(u16)n/48;
 fast_fill(q+n,k,a,b);n-=mulu(k,48);{u32 *w=(u32*)q;for(;n;n-=8){*w++=a;*w++=b;}}
#else
 blit_box(s+MUL(y,ROW),20,h,0xffff,0xffff,c);
#endif
}
static void box(u8 *s,s16 x,s16 y,s16 w,s16 h,u16 c);
void rt_cls(s32 c){box(aim(),0,0,320,200,c);*(S->double_buffer?&S->used_back:&S->used)=c&15;}
static void dot(u8 *s,s16 x,s16 y,u16 c){
 work(c);
 u8 *a=s+MUL(y,ROW);u8 m=0x80>>(x&7);int p;
#ifdef ST
 a+=(x>>4<<3)+(x>>3&1);
#else
 a+=x>>3;
#endif
 for(p=0;p<4;p++){if(c&1)*a|=m;else *a&=~m;c>>=1;a+=PLANE(1);}
}
s32 rt_point(s32 x,s32 y){
 u8 *a;int p,c=0;if((u32)x>=320||(u32)y>=200)return 0;a=target()+MUL(y,ROW);
#ifdef ST
 a+=((s16)x>>4<<3)+((s16)x>>3&1);
#else
 a+=(s16)x>>3;
#endif
 for(p=0;p<4;p++){if(*a&0x80>>(x&7))c|=1<<p;a+=PLANE(1);}return c;
}
static void box(u8 *s,s16 x,s16 y,s16 w,s16 h,u16 c){ /* already clipped; plane by plane, lines downwards */
 u16 first,last,todo=work(c);s16 e=x+w-1,n=(e>>4)-(x>>4),p;u8 *a;
#ifdef ST
 if(w==320&&(!S->blit||todo==15))
#else
 if(w==320)
#endif
 {rows(s,y,h,c);return;}
 first=0xffff>>(x&15);last=0xffff<<(15-(e&15));a=s+MUL(y,ROW)+(x>>4)*STEP;
#ifdef ST
 if(S->blit&&(n?MUL(n+1,h):h)>=10){
  BW(0x28)=n?first:first&last;BW(0x2a)=0xffff;BW(0x2c)=last;BW(0x2e)=8;BW(0x30)=ROW-n*8;BW(0x36)=n+1;for(p=0;p<4;p++,a+=2,c>>=1,todo>>=1){if(!(todo&1))continue;BW(0x3a)=c&1?15:0;blit(a,h,0x8000);}return;}
#else
 if(MUL(n+1,h)>=6){blit_box(a,n+1,h,first,last,c);return;}FREE();
#endif
 for(p=0;p<4;p++,a+=PLANE(1),c>>=1,todo>>=1){if(!(todo&1))continue;
  u8 *q=a;s16 r=h-1;u16 v=c&1?0xffff:0;
  if(n==0){u16 m=first&last;if(v)do{*(u16*)q|=m;q+=ROW;}while(--r>=0);else{m=~m;do{*(u16*)q&=m;q+=ROW;}while(--r>=0);}continue;}
  if(v)do{*(u16*)q|=first;q+=ROW;}while(--r>=0);else{u16 m=~first;do{*(u16*)q&=m;q+=ROW;}while(--r>=0);}
  q=a+MUL(n,STEP);r=h-1;if(v)do{*(u16*)q|=last;q+=ROW;}while(--r>=0);else{u16 m=~last;do{*(u16*)q&=m;q+=ROW;}while(--r>=0);}
  if(n>1){u8 *l=a+STEP;r=h-1;do{s16 k=n-2;q=l;do{*(u16*)q=v;q+=STEP;}while(--k>=0);l+=ROW;}while(--r>=0);}
 }
}
void rt_box(s32 x,s32 y,s32 w,s32 h,s32 c){
 if(x<0){w+=x;x=0;}if(y<0){h+=y;y=0;}if(x+w>320)w=320-x;if(y+h>200)h=200-y;if(w<=0||h<=0)return;box(aim(),x,y,w,h,c);
}
/* One byte of the screen: the bits of m get colour c. With a constant c this is four instructions. */
#define INLINE static inline __attribute__((always_inline))
INLINE void put(u8 *a,u8 m,u16 c){
 u8 k=~m;if(c&1)*a|=m;else *a&=k;if(c&2)a[PLANE(1)]|=m;else a[PLANE(1)]&=k;if(c&4)a[PLANE(2)]|=m;else a[PLANE(2)]&=k;if(c&8)a[PLANE(3)]|=m;else a[PLANE(3)]&=k;
}
#ifdef ST
#define COLUMN(x) (((x)>>4<<3)+((x)>>3&1))
#define NEXT(a) a+=(u32)a&1?7:1
#else
#define COLUMN(x) ((x)>>3)
#define NEXT(a) a++
#endif
#define COLOURS(f) switch(c&15){case 0:f(0);break;case 1:f(1);break;case 2:f(2);break;case 3:f(3);break;case 4:f(4);break;case 5:f(5);break;case 6:f(6);break;case 7:f(7);break;case 8:f(8);break;case 9:f(9);break;case 10:f(10);break;case 11:f(11);break;case 12:f(12);break;case 13:f(13);break;case 14:f(14);break;case 15:f(15);break;}
void rt_plot(s32 x,s32 y,s32 c){
 u8 *a,m;if((u32)x>=320||(u32)y>=200)return;work(c);a=target()+MUL(y,ROW)+COLUMN((s16)x);m=0x80>>(x&7);
#define DOT(k) put(a,m,k)
 COLOURS(DOT)
}
/* Inside the screen, always from left to right. Flat lines collect the pixels of one byte first. */
INLINE void line_in(u8 *a,u8 m,s16 dx,s16 dy,s16 row,u16 c){
 s16 n,e;
 if(dx>=dy){u8 g=0;n=dx;e=n>>1;for(;;){g|=m;if(--n<0)break;m>>=1;if((e-=dy)<0){e+=dx;put(a,g,c);g=0;a+=row;if(!m){m=0x80;NEXT(a);}}else if(!m){put(a,g,c);g=0;m=0x80;NEXT(a);}}put(a,g,c);}
 else{n=dy;e=n>>1;for(;;){put(a,m,c);if(--n<0)break;a+=row;if((e-=dx)<0){e+=dy;m>>=1;if(!m){m=0x80;NEXT(a);}}}}
}
void rt_line(s32 x1,s32 y1,s32 x2,s32 y2,s32 c){
 u8 *s=target();s16 x,y,dx,dy,sy=1,e,n;if(x1>x2){s32 t=x1;x1=x2;x2=t;t=y1;y1=y2;y2=t;}
 x=x1;y=y1;dx=x2-x1;dy=y2-y1;if(dy==0){rt_box(x1,y1,x2-x1+1,1,c);return;}if(dy<0){dy=-dy;sy=-1;}
 if((u32)x1<320&&(u32)x2<320&&(u32)y1<200&&(u32)y2<200){
  u8 *a=s+MUL(y,ROW)+COLUMN(x),m=0x80>>(x&7);s16 row=sy<0?-ROW:ROW;
#ifdef ST
  work(c);
#define ONE(k) line_in(a,m,dx,dy,row,k)
  COLOURS(ONE) return;
#else
  {s16 big=dx>dy?dx:dy,small=dx>dy?dy:dx,err=4*small-2*big;u16 mode=(dx>=dy?0x11|(sy<0?8:0):1|(sy<0?4:0))|(err<0?0x40:0),con=(x&15)<<12|0xbca;u16 todo=work(c);int p;(void)m;(void)row;
   a=s+MUL(y,ROW)+(x>>4<<1);R(0x40)=con;R(0x42)=mode;P(0x44)=~0UL;R(0x74)=0x8000;R(0x62)=4*small;R(0x64)=4*(small-big);R(0x60)=R(0x66)=40;
   for(p=0;p<4;p++,a+=8000,c>>=1,todo>>=1){if(!(todo&1))continue;FREE();R(0x52)=err;R(0x72)=c&1?0xffff:0;P(0x48)=(u32)a;P(0x54)=(u32)a;R(0x42)=mode;R(0x58)=(big+1)<<6|2;}return;}
#endif
 }
 n=dx>dy?dx:dy;e=n>>1;
 for(;;){if((u16)x<320&&(u16)y<200)dot(s,x,y,c);if(n--==0)break;if(dx>=dy){x++;if((e-=dy)<0){e+=dx;y+=sy;}}else{y+=sy;if((e-=dx)<0){e+=dy;x++;}}}
}
void rt_circle(s32 cx,s32 cy,s32 r,s32 c){
 s16 x=r,y=0,e=1-r;while(x>=y){rt_plot(cx+x,cy+y,c);rt_plot(cx-x,cy+y,c);rt_plot(cx+x,cy-y,c);rt_plot(cx-x,cy-y,c);rt_plot(cx+y,cy+x,c);rt_plot(cx-y,cy+x,c);rt_plot(cx+y,cy-x,c);rt_plot(cx-y,cy-x,c);y++;if(e<0)e+=2*y+1;else{x--;e+=2*(y-x)+1;}}
}
void rt_disc(s32 cx,s32 cy,s32 r,s32 c){
 s16 x=r,y=0,e=1-r;while(x>=y){rt_box(cx-x,cy+y,2*x+1,1,c);rt_box(cx-x,cy-y,2*x+1,1,c);if(e<0){y++;e+=2*y+1;}else{rt_box(cx-y,cy+x,2*y+1,1,c);rt_box(cx-y,cy-x,2*y+1,1,c);y++;x--;e+=2*(y-x)+1;}}
}
/* Small text: up to a screen wide piece is put together in one plane first, then drawn by whole words. */
INLINE void words(u16 *a,const u16 *g,s16 n,s16 h,s16 skip,s16 over,u16 c){
 for(;--h>=0;a=(u16*)((u8*)a+skip),g+=over){s16 k=n;for(;--k>=0;a+=STEP/2){u16 m=*g++,i;if(!m)continue;i=~m;
#define PW(p) if(c>>p&1)*(u16*)((u8*)a+PLANE(p))|=m;else *(u16*)((u8*)a+PLANE(p))&=i
  PW(0);PW(1);PW(2);PW(3);}}
}
static void text(u8 *s,s32 lx,s32 ly,const u8 *t,s16 count,u16 c){
#ifdef ST
 u16 bits[8*22];u8 hard=S->blit;
#else
 u16 *bits=S->cop+1200+416;const u8 hard=1;
#endif
 s16 x,y,first,end,n,h=8,r,shift;const u16 *g=bits;u8 *p;
 if(ly<=-8||ly>=200||lx>=320||lx<-8L*count)return;x=lx;y=ly;
#ifndef ST
 (void)R(2);FREE();
#endif
 while(count&&x<=-8){x+=8;t++;count--;}if(count>(327-x)>>3)count=(327-x)>>3;if(count<=0)return;
 first=x>>4;shift=x&7;end=(x+(count<<3)-1)>>4;n=end-first+1;{u32 *q=(u32*)bits;for(r=11;--r>=0;){*q++=0;*q++=0;*q++=0;*q++=0;*q++=0;*q++=0;*q++=0;*q++=0;}} /* always 22 words per line */
 p=(u8*)bits+((x>>3)-(first<<1));
 while(--count>=0){u8 ch=*t++;if(ch>32&&ch<128){const u8 *f=font+((ch-32)<<3);u8 *q=p;const s16 step=44;if(shift&&!hard){u16 other=8-shift;for(r=8;--r>=0;q+=step){u8 v=*f++,w=v;if(!v)continue;__asm__("lsr.b %1,%0":"+d"(v):"d"(shift):"cc");__asm__("lsl.b %1,%0":"+d"(w):"d"(other):"cc");*q|=v;q[1]=w;}}else{q[0]=*f++;q[44]=*f++;q[88]=*f++;q[132]=*f++;q[176]=*f++;q[220]=*f++;q[264]=*f++;q[308]=*f++;}}p++;}
 if(y<0){g+=MUL(-y,22);h+=y;y=0;}if(y+h>200)h=200-y;
 {u16 todo=work(c);s16 use=n,cut=0;if(first<0){cut=1;g++;use--;first++;}if(end>19)use--;if(use+cut<=0)return;
  {u16 *a=(u16*)(s+MUL(y,ROW)+MUL(first,STEP));s16 skip=ROW-MUL(use,STEP);
#ifdef ST
   if(hard){int p;u16 left=0xffff>>shift; /* one plane of source, shifted by the blitter; the first word of a cut text comes from outside */
    if(cut){g--;a-=4;use++;skip-=8;left=0;}
    BW(0x20)=2;BW(0x22)=(22-use)*2+2;BW(0x28)=left;BW(0x2a)=0xffff;BW(0x2c)=0xffff;BW(0x2e)=8;BW(0x30)=skip+8;BW(0x36)=use;
    for(p=0;p<4;p++,a++,c>>=1,todo>>=1){if(!(todo&1))continue;BL(0x24)=(u32)g;BW(0x3a)=0x200|(c&1?7:4);blit((u8*)a,h,0x8000|shift);}return;}
#else
   {int p;u16 low=(1<<shift)-1,left=0xffff,right=0xffff; /* bits that would show outside the screen are masked before the shift */
    if(cut){g--;a--;use++;left=low;}if(end>19)right=~low;if(use==1)left&=right;
    P(0x44)=(u32)left<<16|right;R(0x42)=0;R(0x64)=(22-use)*2;R(0x60)=R(0x66)=40-use*2;
    for(p=0;p<4;p++,a+=4000,c>>=1,todo>>=1){if(!(todo&1))continue;FREE();R(0x40)=shift<<12|(c&1?0xbfa:0xb0a);P(0x50)=(u32)g;P(0x48)=(u32)a;P(0x54)=(u32)a;R(0x58)=h<<6|use;}return;}
#endif
#define THREE(k) words(a,g,use,h,skip,22-use,k)
   COLOURS(THREE)}}
}
static void glyph(u8 *s,s16 x,s16 y,u8 ch,u16 c,u16 big){
 const u8 *g=font+((ch-32)<<3);s16 r;if(ch<32||ch>127||x>=320||y>=200)return;
 for(r=0;r<8;r++){ /* equal neighbours become one box, equal lines too */
  u8 v=*g++;s16 b=0,h=1;while(r+h<8&&*g==v){g++;h++;}
  while(v){s16 n=0;while(!(v&0x80)){v<<=1;b++;}while(v&0x80){v<<=1;n++;}rt_box(x+MUL(b,big),y+MUL(r,big),MUL(n,big),MUL(h,big),c);b+=n;}r+=h-1;
 }
}
void rt_big(s32 x,s32 y,const u8 *t,s32 c,s32 size){
 u8 *s=target();s16 x0=x;if(size<=1){for(;;){const u8 *p=t;u8 k;while((k=*p++)&&k!='\n');if(p-t>1)text(s,x,y,t,p-t-1,c);if(!k)return;t=p;y+=8;}}
 for(;*t;t++){if(*t=='\n'){x=x0;y+=size*8;continue;}glyph(s,x,y,*t,c,size);x+=size*8;}
}
void rt_print(s32 x,s32 y,const u8 *t,s32 c){rt_big(x,y,t,c,1);}
void rt_number(s32 x,s32 y,s32 n,s32 c){u8 b[14];int i=13;u32 v=n<0?-n:n,r;b[13]=0;do{v=udivmod(v,10,&r);b[--i]='0'+r;}while(v);if(n<0)b[--i]='-';rt_big(x,y,b+i,c,1);}
s32 rt_rnd(s32 n){u32 x=S->seed,r;x^=x<<13;x^=x>>17;x^=x<<5;S->seed=x;if(n<=0)return 0;udivmod(x>>1,n,&r);return r;}
s32 rt_sinus(s32 a){return sine[(u8)a];}
s32 rt_ticks(void){return S->ticks;}
s32 rt_screen(void){return (s32)target();} /* where drawing goes now; on the Amiga after the blitter has finished */
static u16 hw(u16 c){
#ifdef ST
 u16 v=(c>>1&0x777)|(c&0x111)<<3;return v;
#else
 return c;
#endif
}
#ifdef ST
/* -------- Atari: the program is a normal GEMDOS .PRG, TOS keeps running */
static s32 bios(s16 f,s16 d){register s32 r __asm__("d0");__asm__ volatile("move.w %2,-(%%sp)\n\tmove.w %1,-(%%sp)\n\ttrap #13\n\taddq.l #4,%%sp":"=r"(r):"g"(f),"g"(d):"d1","d2","a0","a1","a2","memory");return r;}
static u8 *linea(void){register u8 *a __asm__("a0");__asm__ volatile(".word 0xa000":"=a"(a)::"d0","d1","d2","a1","a2");return a;}
static void psg(u8 r,u8 v){u16 sr;__asm__ volatile("move.w %%sr,%0\n\tori.w #0x700,%%sr":"=d"(sr));B(0xffff8800)=r;B(0xffff8802)=v;__asm__ volatile("move.w %0,%%sr"::"d"(sr));}
extern void raster_reset(u16 *table,s32 index),vbl_entry(void),line_entry(void),joy_entry(void);
void rt_vbl(void){
 struct state *s=S;int i;s->ticks++;if(s->drum_left&&--s->drum_left==0){B(0xffff8800)=7;B(0xffff8802)=(B(0xffff8800)&0xc0)|0x38;B(0xffff8800)=10;B(0xffff8802)=0;}
 B(0xfffffa1b)=0;for(i=0;i<16;i++)H(0xffff8240+i*2)=s->pal[i];
 if(s->raster){H(0xffff8240+s->raster_index*2)=s->raster_table[0];raster_reset(s->raster_table,s->raster_index);B(0xfffffa21)=1;B(0xfffffa1b)=8;}
}
void rt_start(u8 *mem){
 struct state *s=S;u32 a=((u32)mem+255)&~255UL;int i;
 {register s32 r __asm__("d0");__asm__ volatile("move.w #-1,-(%%sp)\n\tmove.w #64,-(%%sp)\n\ttrap #14\n\taddq.l #4,%%sp":"=r"(r)::"d1","d2","a0","a1","a2","memory");s->blit=r!=64&&r&2?1:0;}
 s->front=(u8*)a;s->back=s->front+SCREEN+256;s->back=(u8*)(((u32)s->back)&~255UL);s->seed=0x12345678^L(0x4ba);
 {register s32 r __asm__("d0");__asm__ volatile("clr.l -(%%sp)\n\tmove.w #0x20,-(%%sp)\n\ttrap #1\n\taddq.l #6,%%sp":"=r"(r)::"d1","d2","a0","a1","a2","memory");s->old_super=r;}
 __asm__ volatile(".word 0xa00a":::"d0","d1","d2","a0","a1","a2");
 fill((u32*)s->front,SCREEN/4,0);fill((u32*)s->back,SCREEN/4,0);
 for(i=0;i<16;i++){s->old_pal[i]=H(0xffff8240+i*2);s->pal[i]=hw(palette[i]);}
 s->old_res=B(0xffff8260);s->old_hi=B(0xffff8201);s->old_mid=B(0xffff8203);s->old_ier=B(0xfffffa07);s->old_imr=B(0xfffffa13);
 s->old_vbl=L(0x70);s->old_line=L(0x120);{volatile u32 t=L(0x466);while(L(0x466)==t);}
 B(0xffff8201)=(u32)s->front>>16;B(0xffff8203)=(u32)s->front>>8;B(0xffff8260)=0;
 L(0x120)=(u32)line_entry;L(0x70)=(u32)vbl_entry;B(0xfffffa07)|=1;B(0xfffffa13)|=1;
 {register u32 *k __asm__("d0");__asm__ volatile("move.w #34,-(%%sp)\n\ttrap #14\n\taddq.l #2,%%sp":"=r"(k)::"d1","d2","a0","a1","a2","memory");k[6]=(u32)joy_entry;}
 for(i=0;i<3;i++)psg(8+i,0);psg(7,(0xc0)|0x38);
}
void rt_vsync(void){u32 t=L(0x466);while(L(0x466)==t);}
void rt_flip(void){struct state *s=S;u8 *b=s->back;if(!s->double_buffer){s->double_buffer=1;rt_vsync();return;}s->back=s->front;s->front=b;swap_used();B(0xffff8201)=(u32)b>>16;B(0xffff8203)=(u32)b>>8;rt_vsync();}
void rt_color(s32 i,s32 c){S->pal[i&15]=hw(c);if(!S->raster||S->raster_index!=(i&15))H(0xffff8240+(i&15)*2)=hw(c);}
void rt_raster(s32 i,const s16 *t){struct state *s=S;int k;if(t){u16 *q=s->raster_table;for(k=199;k>=0;k--){u16 v=*t++,w=v&0x111;v>>=1;v&=0x777;w<<=3;*q++=v|w;}}s->raster_index=i&15;s->raster=t;}
s32 rt_key(void){s32 k;if(!bios(1,2))return 0;k=bios(2,2);if((u8)k)return (u8)k;switch((u8)(k>>16)){case 0x48:return 200;case 0x50:return 201;case 0x4b:return 202;case 0x4d:return 203;}return 0;}
s32 rt_joy(void){return S->joybits&0x8f;}
s32 rt_mousex(void){return *(s16*)(linea()-602);}
s32 rt_mousey(void){return *(s16*)(linea()-600);}
s32 rt_mouseb(void){return *(s16*)(linea()-596)&3;}
void rt_sound(s32 ch,s32 hz,s32 vol){u32 p=0,r;if((u32)ch>2)return;if(hz>30){p=udivmod(125000,hz,&r);psg(ch*2,p);psg(ch*2+1,p>>8);}else vol=0;psg(8+ch,vol<0?0:vol>15?15:vol);}
void rt_drum(void){psg(6,12);psg(7,0xc0|0x18);psg(10,14);S->drum_left=4;}
void rt_finish(void){
 struct state *s=S;int i;for(i=0;i<3;i++)psg(8+i,0);__asm__ volatile("move.w #0x2700,%sr");
 L(0x70)=s->old_vbl;L(0x120)=s->old_line;B(0xfffffa1b)=0;B(0xfffffa07)=s->old_ier;B(0xfffffa13)=s->old_imr;__asm__ volatile("move.w #0x2300,%sr");
 rt_vsync();B(0xffff8201)=s->old_hi;B(0xffff8203)=s->old_mid;B(0xffff8260)=s->old_res;for(i=0;i<16;i++)H(0xffff8240+i*2)=s->old_pal[i];
 __asm__ volatile(".word 0xa009":::"d0","d1","d2","a0","a1","a2");
 __asm__ volatile("move.l %0,-(%%sp)\n\tmove.w #0x20,-(%%sp)\n\tmove.l %%sp,%%a0\n\tmove.l %%a0,%%usp\n\ttrap #1\n\taddq.l #6,%%sp"::"d"(s->old_super):"d0","d1","d2","a0","a1","a2","memory");
}
#else
/* -------- Amiga: booted from floppy, the program owns the machine */
extern void vbl_entry(void),key_entry(void);
static u16 *cm(u16 *c,u16 r,u16 v){*c++=r;*c++=v;return c;}
static void copper(void){
 struct state *s=S;u16 *c=s->cop;int i;u32 a=(u32)s->front;
 for(i=0;i<4;i++){c=cm(c,0xe0+i*4,a>>16);c=cm(c,0xe2+i*4,a);a+=8000;}
 c=cm(c,0x100,0x4200);c=cm(c,0x102,0);c=cm(c,0x104,0);c=cm(c,0x108,0);c=cm(c,0x10a,0);c=cm(c,0x8e,0x4881);c=cm(c,0x90,0x10c1);c=cm(c,0x92,0x38);c=cm(c,0x94,0xd0);
 s->cop_colours=c+1;for(i=0;i<16;i++)c=cm(c,0x180+i*2,s->pal[i]);
 if(s->raster)for(i=0;i<200;i++){int v=0x48+i;if(v==256)c=cm(c,0xffdf,0xfffe);c=cm(c,(v&255)<<8|7,0xfffe);c=cm(c,0x180+s->raster_index*2,s->raster_table[i]);}
 cm(c,0xffff,0xfffe);
}
void rt_vbl(void){
 struct state *s=S;u16 m=R(0x0a);s8 dx,dy;R(0x9c)=0x20;R(0x9c)=0x20;s->ticks++;
 dx=(u8)m-(u8)s->lastx;dy=(u8)(m>>8)-(u8)s->lasty;s->lastx=(u8)m;s->lasty=m>>8;s->mx+=dx;s->my+=dy;if(s->mx<0)s->mx=0;if(s->mx>319)s->mx=319;if(s->my<0)s->my=0;if(s->my>199)s->my=199;
 if(s->drum_left&&--s->drum_left==0)R(0x96)=8;
}
void rt_keyboard(void){
 u8 k,i;if(*(volatile u8*)0xbfed01&8){k=~*(volatile u8*)0xbfec01;k=k>>1|k<<7;*(volatile u8*)0xbfee01|=0x40;i=R(6)>>8;{int n=0;u8 l=i;while(n<2){while((u8)(R(6)>>8)==l);l=R(6)>>8;n++;}}*(volatile u8*)0xbfee01&=~0x40;if(k<128)S->keycode=keymap[k];}
 R(0x9c)=8;R(0x9c)=8;
}
void rt_start(u8 *mem){
 struct state *s=S;u32 a=((u32)mem+7)&~7UL;int i;
 R(0x9a)=0x7fff;R(0x9c)=0x7fff;R(0x96)=0x7fff;s->front=(u8*)a;s->back=s->front+SCREEN;s->cop=(u16*)(s->back+SCREEN);s->seed=0x12345678;
 fill((u32*)a,SCREEN/2,0);for(i=0;i<16;i++)s->pal[i]=palette[i];s->mx=160;s->my=100;
 {s8 *w=(s8*)(s->cop+1200);for(i=0;i<32;i++)w[i]=i<16?70:-70;for(i=0;i<800;i++){s->seed=s->seed*1103515245UL+12345;w[32+i]=(s8)(s->seed>>24)>>(i>>8);}}
 copper();P(0x80)=(u32)s->cop;R(0x88)=0;*(volatile u32*)0x6c=(u32)vbl_entry;*(volatile u32*)0x68=(u32)key_entry;*(volatile u8*)0xbfed01=0x7f;*(volatile u8*)0xbfed01=0x88;(void)*(volatile u8*)0xbfed01;
 R(0x9e)=0xff;R(0x96)=0x83c0;R(0x9a)=0xc028;__asm__ volatile("move.w #0x2000,%sr");
}
void rt_vsync(void){volatile u32 *t=&S->ticks;u32 v=*t;while(*t==v);}
void rt_flip(void){struct state *s=S;u8 *b=s->back;u32 a;int i;(void)target();if(!s->double_buffer){s->double_buffer=1;rt_vsync();return;}s->back=s->front;s->front=b;swap_used();a=(u32)b;for(i=0;i<4;i++){s->cop[i*4+1]=a>>16;s->cop[i*4+3]=a;a+=8000;}rt_vsync();}
void rt_color(s32 i,s32 c){S->pal[i&15]=c;S->cop_colours[(i&15)*2]=c;}
void rt_raster(s32 i,const s16 *t){
 struct state *s=S;int k;int same=s->raster&&t&&s->raster_index==(i&15);if(same){u16 *c=s->cop_colours+32+2;for(k=0;k<256-0x48;k++){*c=*t++;c+=4;}c+=2;for(;k<200;k++){*c=*t++;c+=4;}return;}if(t)for(k=0;k<200;k++)s->raster_table[k]=t[k];s->raster_index=i&15;s->raster=t;
 copper();
}
s32 rt_key(void){s32 k=S->keycode;S->keycode=0;return k;}
s32 rt_joy(void){u16 j=R(0x0c);s32 r=0;if((j>>9^j>>8)&1)r|=1;if((j>>1^j)&1)r|=2;if(j&0x200)r|=4;if(j&2)r|=8;if(!(*(volatile u8*)0xbfe001&0x80))r|=128;return r;}
s32 rt_mousex(void){return S->mx;}
s32 rt_mousey(void){return S->my;}
s32 rt_mouseb(void){return (*(volatile u8*)0xbfe001&0x40?0:1)|(R(0x16)&0x400?0:2);}
void rt_sound(s32 ch,s32 hz,s32 vol){
 u32 a,p,r;if((u32)ch>2)return;a=0xa0+ch*16;if(vol<0||hz<30)vol=0;if(vol>15)vol=15;R(a+8)=vol*4;if(!vol){R(0x96)=1<<ch;return;}
 p=udivmod(110840,hz,&r);R(a+6)=p<124?124:p;P(a)=(u32)(S->cop+1200);R(a+4)=16;R(0x96)=0x8200|1<<ch;
}
void rt_drum(void){int i;R(0x96)=8;for(i=0;i<80;i++)(void)R(6);P(0xd0)=(u32)(S->cop+1216);R(0xd4)=400;R(0xd6)=350;R(0xd8)=50;R(0x96)=0x8208;S->drum_left=5;}
void rt_finish(void){R(0x96)=0x0f;for(;;);}
#endif
