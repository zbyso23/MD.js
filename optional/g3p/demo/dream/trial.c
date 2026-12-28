/* STINY on the Atari 7800 Dream with the G3P V2 Lite: a trial of one room, three cameras and both fighters. The 68000 sends matrices, the card draws,
 * MARIA shows the picture straight from the card. GPL-3.0-only. */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;typedef short s16;typedef signed char s8;typedef long s32;
struct frame_list{u16 first;u8 count,ticks,loop,hit;};struct mask{u8 body;u16 w,h;s16 x,y;u16 size;};struct view{s16 r[9];s16 eye[3];};
#include "tables.h"
#define CON(a) (*(volatile u8*)(0x100000L+(a)))
#define REG(n) (*(volatile u8*)(0x200001L+2*(n)))
#define LISTS ((u8*)0x1c000)                 /* MARIA sees it at $8000 */
static inline s32 mul(s16 a,s16 b){s32 r=a;__asm__("muls.w %1,%0":"+d"(r):"d"(b):"cc");return r;}
static inline s16 divs(s32 a,s16 b){__asm__("divs.w %1,%0":"+d"(a):"d"(b):"cc");return (s16)a;}
static inline u16 divu(u32 a,u16 b){__asm__("divu.w %1,%0":"+d"(a):"d"(b):"cc");return a;}
static inline u16 modu(u32 a,u16 b){__asm__("divu.w %1,%0\n\tswap %0":"+d"(a):"d"(b):"cc");return a;}
void *memset(void *p,int v,unsigned long n){u8 *q=p;while(n--)*q++=v;return p;}
static u16 root(u32 v){u32 r=0,b=1L<<28;while(b>v)b>>=2;while(b){u32 t=r+b;r>>=1;if(v>=t){v-=t;r+=b;}b>>=2;}return r;}
#define SIN(a) sine[(a)&1023]
#define COS(a) sine[((a)+256)&1023]
/* ---- the card: registers 24 to 31 of Dream, words at $200040 as they lie and at $200060 turned round */
#define STATUS REG(24)
#define CONTROL REG(26)
#define B(v) (*(volatile u8*)0x200040L=(v))
#define W(v) (*(volatile u16*)0x200060L=(v))
static void ready(void){while(!(STATUS&1))if(STATUS&128)for(;;)CON(0x20)=0x46;}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;ready();B(7);B(5);B(id);W(w);W(h);while(at<size){u16 n=size-at>252?252:size-at,k;const u32 *s=(const u32*)(p+at);ready();B(8);B(n+3);B(id);W(at);for(k=n>>2;k;k--)*(volatile u32*)0x200040L=*s++;for(k=n&3;k;k--)B(p[at+n-k]);at+=n;}}
static void blit(u8 id,s16 x,s16 y,u8 key){B(9);B(6);B(id);W(x);W(y);B(key);}
static void matrix(u8 op,const s16 *m){volatile u32 *q=(volatile u32*)0x200060L;const u32 *s=(const u32*)m;s16 i=6;B(op);B(24);do*q=*s++;while(--i);}
static volatile u16 ticks;static volatile u8 pending;static const u8 *volatile paint[4];static volatile u8 paint_in,paint_out;
void blank(void){ticks++;REG(5)=4;if(STATUS&8){s16 i;const u8 *p=paint[paint_out++&3];CONTROL=4;for(i=1;i<16;i++)if(i&3)CON(0x20+i)=p[i];pending--;}}
static const struct view *cam;
static void to_camera(s16 x,s16 y,s16 z,s16 *o){s16 i;const s16 *r=cam->r;x-=cam->eye[0];y-=cam->eye[1];z-=cam->eye[2];for(i=0;i<3;i++,r+=3)*o++=(mul(r[0],x)+mul(r[1],y)+mul(r[2],z))>>14;}
static u8 in_front(const s16 *o,s16 x,s16 z){const s16 *e=cam->eye;return e[0]<o[0]&&x<o[0]||e[0]>o[2]&&x>o[2]||e[2]<o[1]&&z<o[1]||e[2]>o[3]&&z>o[3];}
struct fighter{s16 x,z,turn;u8 move;u16 time;s16 pose[132] __attribute__((aligned(4)));};static struct fighter F[2];
static void make_pose(struct fighter *f){
 const struct frame_list *l=&lists[f->move];u16 n,k;const s16 *a,*b;s16 *o=f->pose,i;u16 t=f->time;if(l->loop)t=modu(t,mul(l->count-1,l->ticks));n=divu(t,l->ticks);k=divu(modu(t,l->ticks)<<1,l->ticks);if(n>=l->count-1){n=l->count-1;k=0;}
 a=frames[f!=F]+mul(l->first+n,132);b=a+132;if(k)for(i=131;i>=0;i--)*o++=(*a+++*b++)>>1;else for(i=131;i>=0;i--)*o++=*a++;
}
/* a pixel is twice as wide as high, the projection has one focal length: the first row of the view is shorter (178/256), the light gets it back */
static void draw(struct fighter *f){
 s16 c=COS(f->turn),s=SIN(f->turn),V[12] __attribute__((aligned(4))),t[3],i,k,n,z[11];u8 order[11];const s16 *r=cam->r,*m;to_camera(f->x,0,f->z,t);if(t[2]<700)return;
 {s16 w=divs(mul(100,8*256),t[2]),h=mul(divs(mul(144,8*256),t[2]),cam->r[7])>>14,x=80+divs(mul(100,t[0]),t[2]),y=72+divs(mul(144,t[1]),t[2]);if(h<2)h=2;if(x>-40&&x<200){B(10);B(10);B(42);W(x-(w>>1));W(y-(h>>1));W(w);W(h);B(4);}}
 for(i=0;i<3;i++,r+=3){V[i*4]=(mul(r[0],c)-mul(r[2],s))>>20;V[i*4+1]=r[1]>>6;V[i*4+2]=(mul(r[0],s)+mul(r[2],c))>>20;V[i*4+3]=t[i];}for(i=0;i<4;i++)V[i]=mul(V[i],178)>>8;
 {s16 v[3],d,q;const s16 *l=lamp;v[0]=(l[0]-f->x)>>8;v[1]=(l[1]+2560)>>8;v[2]=(l[2]-f->z)>>8;d=root(mul(v[0],v[0])+mul(v[1],v[1])+mul(v[2],v[2]))+1;for(i=0;i<3;i++)v[i]=divs(mul(v[i],126),d);B(0x27);B(4);r=cam->r;for(i=0;i<3;i++,r+=3){q=(mul(r[0],v[0])+mul(r[1],v[1])+mul(r[2],v[2]))>>14;if(!i){q=mul(q,368)>>8;if(q>127)q=127;if(q<-127)q=-127;}B(q);}B(2);}
 matrix(0x29,V);
 for(i=0,m=f->pose;i<11;i++,m+=12){const s8 *q=middle[i];s16 p[3];for(k=0;k<3;k++)p[k]=(mul(m[k*4+1],q[1])>>3)+m[k*4+3];z[i]=(mul(V[8],p[0])+mul(V[9],p[1])+mul(V[10],p[2]))>>8;for(k=i;k>0&&z[order[k-1]]<z[i];k--)order[k]=order[k-1];order[k]=i;}
 for(n=0;n<11;n++){u8 b=order[n],who=f!=F;matrix(0x23,f->pose+mul(b,12));B(0x26);B(5);B(40+who);W(part_at[who][b]);W(part_at[who][b+1]-part_at[who][b]);}
}
static void cover(u8 c,const u8 *front){const struct mask *m=masks+mask_from[c];u8 id=3+mask_from[c];s16 n=mask_from[c+1]-mask_from[c];while(n--){if(!front[m->body])blit(id,m->x,m->y,4);id++;m++;}}
static void screen(void){ /* one picture list for ever, the card changes the banks by itself */
 s16 z,k;u8 *d=LISTS+0x100;memset(LISTS,0,0x1000);
#define ENTRY(f,at) {*d++=(f);*d++=(at)>>8;*d++=(at);}
 ENTRY(15,0x8000)ENTRY(15,0x8000)for(z=0;z<9;z++){u16 at=0x4000+(z/3)*0x1000+(z%3)*80;u8 *q=LISTS+0x200+z*32;for(k=0;k<3;k++){*q++=at+k*32;*q++=0xc0;*q++=(at+k*32)>>8;*q++=k<2?0:16;*q++=k*64;}ENTRY(15,0x8200+z*32)}for(k=0;k<5;k++)ENTRY(15,0x8000)
 REG(10)=0x40;REG(11)=0x87;while(REG(5)&0x40);while(!(REG(5)&0x40));CON(0x2c)=0x81;CON(0x30)=0;CON(0x20)=0;CON(0x3c)=0x40;
}
extern u8 bss_from,bss_to;
void __attribute__((section(".text.start"))) start(void){
 s16 i,k;u16 last,step=0,since=0;u8 c=0;const u8 *q;memset(&bss_from,0,&bss_to-&bss_from);cam=views;CONTROL=1;CONTROL=8;screen();ready();B(0x21);B(8);W(80);W(72);W(144);W(500);
 for(i=0;i<RAMPS;i++){ready();for(k=0;k<8;k++){u8 a=ramps[i][k*2],b=ramps[i][k*2+1];B(2);B(6);B(8+i*8+k);B(a==b?0:1);B(a);B(b);B(1);B(0);}}
 for(i=0;i<3;i++)whole(i,160,144,pictures+mul(i,11520));q=mask_data;for(i=0;i<mask_from[3];i++){whole(3+i,masks[i].w,masks[i].h,q);q+=(masks[i].size+3)&~3;}whole(40,body_size[0]*2,1,body0);whole(41,body_size[1]*2,1,body1);whole(42,32,16,shadow);
 F[0].x=30*256;F[0].z=30*256;F[1].x=41*256;F[1].z=32*256;REG(14)=4;__asm__ volatile("move.w #0x2000,%sr");last=ticks;
 for(;;){u8 front[2][8];s16 t[2][3],a;u16 n;while(ticks==last);n=ticks-last;last=ticks;since+=n;
  for(i=0;i<2;i++){struct fighter *f=F+i;f->time+=n;if(f->time>=mul(lists[f->move].count-1,lists[f->move].ticks)&&!lists[f->move].loop||f->time>90){f->time=0;f->move=script[(step+++i*5)&15];}f->turn=(i?768:256)+(SIN(ticks*3+i*300)>>9);}
  F[0].x=30*256+(SIN(ticks*2)>>4);F[1].z=32*256+(COS(ticks*3)>>5);
  if(since>200){since=0;c=c==2?0:c+1;cam=views+c;}
  while(pending>=2);ready();blit(c,0,0,255);for(i=0;i<2;i++){make_pose(F+i);to_camera(F[i].x,0,F[i].z,t[i]);for(k=0;k<8;k++)front[i][k]=in_front(bodies_floor+k*4,F[i].x,F[i].z);}
  a=t[0][2]>=t[1][2]?0:1;ready();draw(F+a);cover(c,front[a]);ready();draw(F+(a^1));cover(c,front[a^1]);ready();paint[paint_in++&3]=palettes[c];B(15);B(0);
  __asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");
 }
}
