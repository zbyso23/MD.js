/* Library behind the built-in C of MD.js Ultra, one source for the Atari ST/STE and the Amiga. GPL-3.0-only.
 * Position independent: linked at zero, entered through the jump table in table.s. 320x200, 16 colours, two buffers. */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;typedef short s16;typedef signed char s8;typedef long s32;
#include "tables.h"
#define MUL(a,b) ((s32)(s16)(a)*(s16)(b))
#define SCREEN 32000L
extern struct state{
 u8 *front,*back;u32 seed,ticks;s16 double_buffer,mx,my,mb;u16 keycode,joybits,lastx,lasty;
 const s16 *raster;u16 raster_index,shift;u16 pal[16];u16 *cop,*cop_colours;u16 raster_table[202];
 u32 old_vbl,old_line,old_super;u8 old_res,old_hi,old_mid,old_ier,old_imr,old_sync,drum_left,pad;u16 old_pal[16];
} st;
#define S (&st)
static u32 udivmod(u32 a,u32 b,u32 *rest){
 u32 q=0,r=0;int i;if(!b){*rest=a;return 0;}
 if(b<0x10000){u16 bb=b;u32 hi=a>>16;if(hi){__asm__("divu.w %1,%0":"+d"(hi):"d"(bb):"cc");q=(u16)hi;q<<=16;hi>>=16;}{u32 lo=hi<<16|(u16)a;__asm__("divu.w %1,%0":"+d"(lo):"d"(bb):"cc");q|=(u16)lo;r=lo>>16;}*rest=r;return q;}
 for(i=0;i<32;i++){r=r<<1|a>>31;a<<=1;q<<=1;if(r>=b){r-=b;q|=1;}}*rest=r;return q;
}
static inline u32 mulu(u32 a,u16 b){__asm__("mulu.w %1,%0":"+d"(a):"d"(b):"cc");return a;}
s32 rt_mul(s32 a,s32 b){return mulu(a,b)+((u32)(u16)(mulu((u32)a>>16,b)+mulu(a,(u32)b>>16))<<16);}
s32 __mulsi3(s32 a,s32 b){return rt_mul(a,b);}
s32 rt_div(s32 a,s32 b){u32 r,q=udivmod(a<0?-a:a,b<0?-b:b,&r);return (a^b)<0?-(s32)q:(s32)q;}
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
static u8 *target(void){return S->double_buffer?S->back:S->front;}
static void fill(u32 *p,u32 n,u32 v){while(n--)*p++=v;}
void rt_cls(s32 c){
 u8 *s=target();int p;
#ifdef ST
 u32 a=(c&1?0xffff0000UL:0)|(c&2?0xffff:0),b=(c&4?0xffff0000UL:0)|(c&8?0xffff:0);u32 *q=(u32*)s;for(p=0;p<4000;p++){*q++=a;*q++=b;}
#else
 for(p=0;p<4;p++)fill((u32*)(s+PLANE(p)),2000,c>>p&1?~0UL:0);
#endif
}
static void dot(u8 *s,s16 x,s16 y,u16 c){
 u8 *a=s+MUL(y,ROW);u8 m=0x80>>(x&7);int p;
#ifdef ST
 a+=(x>>4<<3)+(x>>3&1);
#else
 a+=x>>3;
#endif
 for(p=0;p<4;p++){if(c&1)*a|=m;else *a&=~m;c>>=1;a+=PLANE(1);}
}
void rt_plot(s32 x,s32 y,s32 c){if((u32)x<320&&(u32)y<200)dot(target(),x,y,c);}
s32 rt_point(s32 x,s32 y){
 u8 *a;int p,c=0;if((u32)x>=320||(u32)y>=200)return 0;a=target()+MUL(y,ROW);
#ifdef ST
 a+=((s16)x>>4<<3)+((s16)x>>3&1);
#else
 a+=(s16)x>>3;
#endif
 for(p=0;p<4;p++){if(*a&0x80>>(x&7))c|=1<<p;a+=PLANE(1);}return c;
}
static void span(u8 *s,s16 x,s16 y,s16 w,u16 c){ /* already clipped */
 u16 *a=(u16*)(s+MUL(y,ROW)+(x>>4)*STEP);u16 first=0xffff>>(x&15);s16 e=x+w-1;u16 last=0xffff<<(15-(e&15));s16 n=(e>>4)-(x>>4);int p;
 for(p=0;p<4;p++){u16 *q=(u16*)((u8*)a+PLANE(p));s16 k;
  if(n==0){u16 m=first&last;if(c>>p&1)*q|=m;else *q&=~m;}
  else if(c>>p&1){*q|=first;q+=STEP/2;for(k=1;k<n;k++){*q=0xffff;q+=STEP/2;}*q|=last;}
  else{*q&=~first;q+=STEP/2;for(k=1;k<n;k++){*q=0;q+=STEP/2;}*q&=~last;}}
}
void rt_box(s32 x,s32 y,s32 w,s32 h,s32 c){
 u8 *s=target();if(x<0){w+=x;x=0;}if(y<0){h+=y;y=0;}if(x+w>320)w=320-x;if(y+h>200)h=200-y;if(w<=0||h<=0)return;while(h-->0)span(s,x,y++,w,c);
}
void rt_line(s32 x1,s32 y1,s32 x2,s32 y2,s32 c){
 u8 *s=target();s16 x=x1,y=y1,dx=x2-x1,dy=y2-y1,sx=1,sy=1,e,n;if(dx<0){dx=-dx;sx=-1;}if(dy<0){dy=-dy;sy=-1;}
 if(dy==0){if(sx<0)x=x2;rt_box(x,y,dx+1,1,c);return;}
 n=dx>dy?dx:dy;e=n>>1;
 {int in=(u32)x1<320&&(u32)x2<320&&(u32)y1<200&&(u32)y2<200;
 for(;;){if(in||((u16)x<320&&(u16)y<200))dot(s,x,y,c);if(n--==0)break;if(dx>=dy){x+=sx;if((e-=dy)<0){e+=dx;y+=sy;}}else{y+=sy;if((e-=dx)<0){e+=dy;x+=sx;}}}}
}
void rt_circle(s32 cx,s32 cy,s32 r,s32 c){
 s16 x=r,y=0,e=1-r;while(x>=y){rt_plot(cx+x,cy+y,c);rt_plot(cx-x,cy+y,c);rt_plot(cx+x,cy-y,c);rt_plot(cx-x,cy-y,c);rt_plot(cx+y,cy+x,c);rt_plot(cx-y,cy+x,c);rt_plot(cx+y,cy-x,c);rt_plot(cx-y,cy-x,c);y++;if(e<0)e+=2*y+1;else{x--;e+=2*(y-x)+1;}}
}
void rt_disc(s32 cx,s32 cy,s32 r,s32 c){
 s16 x=r,y=0,e=1-r;while(x>=y){rt_box(cx-x,cy+y,2*x+1,1,c);rt_box(cx-x,cy-y,2*x+1,1,c);if(e<0){y++;e+=2*y+1;}else{rt_box(cx-y,cy+x,2*y+1,1,c);rt_box(cx-y,cy-x,2*y+1,1,c);y++;x--;e+=2*(y-x)+1;}}
}
static void glyph(u8 *s,s16 x,s16 y,u8 ch,u16 c,u16 big){
 const u8 *g=font+((ch-32)<<3);s16 r,b;if(ch<32||ch>127)return;
 for(r=0;r<8;r++){u8 v=*g++;for(b=0;b<8;b++)if(v&0x80>>b){if(big==1){if((u16)(x+b)<320&&(u16)(y+r)<200)dot(s,x+b,y+r,c);}else rt_box(x+MUL(b,big),y+MUL(r,big),big,big,c);}}
}
void rt_big(s32 x,s32 y,const u8 *t,s32 c,s32 size){u8 *s=target();s16 x0=x;if(size<1)size=1;for(;*t;t++){if(*t=='\n'){x=x0;y+=size*8;continue;}glyph(s,x,y,*t,c,size);x+=size*8;}}
void rt_print(s32 x,s32 y,const u8 *t,s32 c){rt_big(x,y,t,c,1);}
void rt_number(s32 x,s32 y,s32 n,s32 c){u8 b[14];int i=13;u32 v=n<0?-n:n,r;b[13]=0;do{v=udivmod(v,10,&r);b[--i]='0'+r;}while(v);if(n<0)b[--i]='-';rt_big(x,y,b+i,c,1);}
s32 rt_rnd(s32 n){u32 x=S->seed,r;x^=x<<13;x^=x>>17;x^=x<<5;S->seed=x;if(n<=0)return 0;udivmod(x>>1,n,&r);return r;}
s32 rt_sinus(s32 a){return sine[(u8)a];}
s32 rt_ticks(void){return S->ticks;}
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
extern void vbl_entry(void),line_entry(void),joy_entry(void);
void rt_vbl(void){
 struct state *s=S;int i;s->ticks++;if(s->drum_left&&--s->drum_left==0){B(0xffff8800)=7;B(0xffff8802)=(B(0xffff8800)&0xc0)|0x38;B(0xffff8800)=10;B(0xffff8802)=0;}
 B(0xfffffa1b)=0;for(i=0;i<16;i++)H(0xffff8240+i*2)=s->pal[i];
 if(s->raster){H(0xffff8240+s->raster_index*2)=s->raster_table[0];s->shift=1;B(0xfffffa21)=1;B(0xfffffa1b)=8;}
}
void rt_start(u8 *mem){
 struct state *s=S;u32 a=((u32)mem+255)&~255UL;int i;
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
void rt_flip(void){struct state *s=S;u8 *b=s->back;if(!s->double_buffer){s->double_buffer=1;rt_vsync();return;}s->back=s->front;s->front=b;B(0xffff8201)=(u32)b>>16;B(0xffff8203)=(u32)b>>8;rt_vsync();}
void rt_color(s32 i,s32 c){S->pal[i&15]=hw(c);if(!S->raster||S->raster_index!=(i&15))H(0xffff8240+(i&15)*2)=hw(c);}
void rt_raster(s32 i,const s16 *t){struct state *s=S;int k;if(t)for(k=0;k<200;k++)s->raster_table[k]=hw(t[k]);s->raster_index=i&15;s->raster=t;}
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
 R(0x9e)=0xff;R(0x96)=0x8380;R(0x9a)=0xc028;__asm__ volatile("move.w #0x2000,%sr");
}
void rt_vsync(void){volatile u32 *t=&S->ticks;u32 v=*t;while(*t==v);}
void rt_flip(void){struct state *s=S;u8 *b=s->back;u32 a;int i;if(!s->double_buffer){s->double_buffer=1;rt_vsync();return;}s->back=s->front;s->front=b;a=(u32)b;for(i=0;i<4;i++){s->cop[i*4+1]=a>>16;s->cop[i*4+3]=a;a+=8000;}rt_vsync();}
void rt_color(s32 i,s32 c){S->pal[i&15]=c;S->cop_colours[(i&15)*2]=c;}
void rt_raster(s32 i,const s16 *t){
 struct state *s=S;int k;int same=s->raster&&t&&s->raster_index==(i&15);if(t)for(k=0;k<200;k++)s->raster_table[k]=t[k];s->raster_index=i&15;s->raster=t;
 if(same){u16 *c=s->cop_colours+32+2;for(k=0;k<200;k++){if(k==256-0x48)c+=2;*c=s->raster_table[k];c+=4;}}else copper();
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
