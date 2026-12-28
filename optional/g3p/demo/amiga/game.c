/* STINY: a duel in two rooms for the Amiga 500 with the G3P V2. The 68000 keeps the rules, the cameras and the sound, the card turns bones into
 * pictures and copies them over the painted backgrounds. GPL-3.0-only. */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;typedef short s16;typedef signed char s8;typedef long s32;
struct frame_list{u16 first;u8 count,ticks,loop,hit;};struct mask{u8 body;u16 w,h;s16 x,y;u16 size;};struct view{s16 r[9];s16 eye[3];};struct source{const u8 *data;u32 size;};
#include "tables.h"
#define R(a) (*(volatile u16*)(0xdff000+(a)))
#define P(a) (*(volatile u32*)(0xdff000+(a)))
#define VIEW0 0x68000L
#define VIEW1 0x70000L
#define PANEL ((u8*)0x78000)                /* four planes of 40 x 55 */
#define COP ((u16*)0x7a800)
#define STORE ((u8*)0xc00000)               /* everything unpacked */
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
/* ---- the card */
static volatile u8 *card;
#define STATUS card[0]
#define CONTROL card[4]
#define PROFILE card[6]
#define B(v) (*(volatile u8*)(card+0x20)=(v))
#define W(v) (*(volatile u16*)(card+0x40)=(v))
static void ready(void){while(!(STATUS&1))if(STATUS&128)for(;;)R(0x180)=0xf00;}
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
static void part(u8 id,u16 at,const u8 *p,u16 n){volatile u32 *q=(volatile u32*)(card+0x20);const u32 *s=(const u32*)p;u16 k=n>>2;ready();B(8);B(n+3);B(id);W(at);while(k--)*q=*s++;p=(const u8*)s;for(k=n&3;k;k--)B(*p++);}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;upload(id,w,h);while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;}}
static void material(u8 id,u8 kind,u8 a,u8 b,u8 scale){B(2);B(6);B(id);B(kind);B(a);B(b);B(scale);B(0);}
static void rect(s16 x,s16 y,u16 w,u16 h,u8 m){B(3);B(9);W(x);W(y);W(w);W(h);B(m);}
static void blit(u8 id,s16 x,s16 y,u8 key){B(9);B(6);B(id);W(x);W(y);B(key);}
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
 c=cm(c,0xf407,0xfffe);c=cm(c,0x100,0x0200);for(i=0;i<4;i++)c=cp(c,0xe0+i*4,(u32)PANEL+i*2200L);for(i=0;i<16;i++)c=cm(c,0x180+i*2,panel_colours[i]);c=cm(c,0xf507,0xfffe);c=cm(c,0x100,0x4200);c=cm(c,0xffff,0xfffe);
}
static void show(u8 n){u32 a=n?VIEW1:VIEW0;s16 i;const u16 *p=paint[n];for(i=0;i<4;i++,a+=8000){view_planes[i*4+1]=a>>16;view_planes[i*4+3]=a;}for(i=0;i<16;i++)view_colours[i*2+1]=p[i];}
/* ---- sound: a music box on two voices, effects on the other two */
static u16 step,beat,vol[2],rest[2];static u8 playing=1,turn;
static void voice(u16 n,const s8 *s,u16 len,u16 per,u16 v){u32 a=0xa0+n*16;s16 k;R(0x96)=1<<n;for(k=0;k<60;k++)(void)R(6);P(a)=(u32)s;R(a+4)=len>>1;R(a+6)=per;R(a+8)=v;R(0x96)=0x8200|1<<n;}
static void effect(u8 n,u16 v){turn^=1;voice(2+turn,effects+effect_at[n],effect_at[n+1]-effect_at[n],EFFECT_RATE-20+rnd(40),v);rest[turn]=divu((u32)(effect_at[n+1]-effect_at[n])*50,EFFECT_HZ)+1;}
static void music(void){
 s16 i;for(i=0;i<2;i++)if(rest[i]&&!--rest[i])R(0x96)=1<<(2+i);if(!playing){R(0xa8)=R(0xb8)=0;return;}
 if(!beat--){beat=10;if(box[step]){vol[0]=22;voice(0,waves,32,box[step],22);}if(!(step&7)){vol[1]=30;voice(1,waves+32,32,deep[step>>3],30);}step=(step+1)&127;}
 if(!(ticks&3)&&vol[0])R(0xa8)=--vol[0];if(!(ticks&7)&&vol[1]>9)R(0xb8)=--vol[1];
}
static volatile u8 stick[2],key;static u8 mouse;
static void __attribute__((interrupt)) blank(void){
 u8 s;R(0x9c)=0x20;R(0x9c)=0x20;ticks++;
 if(card){s=STATUS;if(moving&&s&4){moving=0;show(shown);CONTROL=2;s&=~4;}
  if(s&8&&!moving){shown^=1;CONTROL=4;moving=1;pending--;}}
 {s16 i;for(i=0;i<2;i++){u16 j=R(i?0x0a:0x0c);u8 v=(j&2?8:0)|(j&0x200?4:0)|((j^j>>1)&1?2:0)|((j>>8^j>>9)&1?1:0);if(!(*(volatile u8*)0xbfe001&(i?64:128)))v|=16;stick[i]=v;}}
 music();
}
/* ---- panel: text and bars */
static void letter(s16 x,s16 y,u8 c,u8 ink,u8 big){const u8 *g=font+((c-32)<<3);s16 r,p;for(r=0;r<(big?16:8);r++){u8 v=g[big?r>>1:r];for(p=0;p<4;p++){u8 *q=PANEL+p*2200+(y+r)*40+x;if(big){u16 w=0;s16 b;for(b=0;b<8;b++)if(v>>b&1)w|=3<<b*2;q[0]=ink>>p&1?w>>8:0;q[1]=ink>>p&1?w:0;}else q[0]=ink>>p&1?v:0;}}}
static void text(s16 x,s16 y,const char *s,u8 ink,u8 big){while(*s){letter(x,y,*s++,ink,big);x+=big?2:1;}}
static void bar(s16 x,s16 y,s16 w,s16 h,u8 c){s16 p,r;for(p=0;p<4;p++)for(r=0;r<h;r++){u8 *q=PANEL+p*2200+(y+r)*40+(x>>3);s16 i=x&7,n=w;u8 m=0;while(n>0){m=0xff>>i;if(n<8-i)m&=0xff<<(8-i-n);if(c>>p&1)*q|=m;else *q&=~m;q++;n-=8-i;i=0;}}}
static void wipe(void){memset(PANEL,0,8800);}
static void centre(s16 y,const char *s,u8 ink,u8 big){s16 n=0;bar(0,y,320,big?16:8,0);while(s[n])n++;text(20-(big?n:n>>1),y,s,ink,big);}
/* ---- unpacking and rooms */
static u8 *unpack(const u8 *s,const u8 *e,u8 *d){while(s<e){u16 n=*s++;if(n<128){do*d++=*s++;while(n--);}else{u16 b=*(const volatile u8*)s++;const u8 *q;b=b<<8|*(const volatile u8*)s++;q=d-b; /* volatile: the compiler would read a word from an odd address */ n-=125;while(n--)*d++=*q++;}}return d;}
static u8 *pictures_at[6],*masks_at[6],*bodies_at[2];static s16 *frames_at[2];static u8 room=9,load_item;static u16 load_at;static u8 loaded;
#define ITEMS 7
/* items of a room: three pictures, three sets of masks, the fighters with the shadow */
static void load_begin(u8 r){room=r;load_item=0;load_at=0;loaded=0;}
static void load_some(s16 pieces){
 while(!loaded&&pieces>0){
  if(load_item<3){u8 id=load_item;if(!load_at)upload(id,320,200);part(id,load_at,pictures_at[room*3+id]+load_at,250);load_at+=250;pieces--;if(load_at==32000){load_at=0;load_item++;}}
  else if(load_item<6){u8 c=room*3+load_item-3;const struct mask *m=masks+mask_from[c];const u8 *p=masks_at[c];u8 id=3+mask_from[c]-mask_from[room*3];s16 n=mask_from[c+1]-mask_from[c];while(n--){whole(id++,m->w,m->h,p);p+=(m->size+1)&~1;m++;pieces-=4;}load_item++;}
  else{s16 i;for(i=0;i<2;i++)whole(40+i,body_size[i]*2,1,bodies_at[i]);whole(42,32,16,shadow);pieces-=60;loaded=1;}
 }
}
/* ---- fighters */
enum{IDLE,WALK,PUNCH,KICK,HEAVY,BLOCK,HIT,FALL,WIN};
struct fighter{s16 x,z,turn,want;s16 hp,shownhp;u8 move,blend,struck,brain,guard,wins;u16 time;s16 vx,vz;u8 think,plan,old;s16 pose[132] __attribute__((aligned(4))),from[132] __attribute__((aligned(4)));};
static struct fighter F[2];
static const struct{u8 hit;s16 reach;u8 harm;s16 push;}blows[3]={{PUNCH_HIT,2300,7,60},{KICK_HIT,2650,10,95},{HEAVY_HIT,2560,16,150}};
static void start_move(struct fighter *f,u8 m){if(f->move==m&&lists[f!=F][m].loop)return;{const u32 *p=(const u32*)f->pose;u32 *q=(u32*)f->from;s16 i=65;do*q++=*p++;while(--i>=0);}f->move=m;f->time=0;f->blend=m==HIT||m==PUNCH?3:7;f->struck=0;}
static u8 finished(struct fighter *f){const struct frame_list *l=&lists[f!=F][f->move];return !l->loop&&f->time>=mul(l->count-1,l->ticks);}
static u8 busy(struct fighter *f){return (f->move>=PUNCH&&f->move<=HEAVY||f->move==HIT)&&!finished(f)||f->move==FALL;}
static void make_pose(struct fighter *f){
 const struct frame_list *l=&lists[f!=F][f->move];u16 n,k;const s16 *a,*b;s16 *o=f->pose;s16 i;u16 t=f->time;if(l->loop)t=modu(t,mul(l->count-1,l->ticks));n=divu(t,l->ticks);k=divu(modu(t,l->ticks)<<2,l->ticks);if(k==3){k=0;n++;}if(n>=l->count-1){n=l->count-1;k=0;}
 a=frames_at[f!=F]+mul(l->first+n,132);b=a+132; /* a half step between two poses is enough for the eye */
 if(k)for(i=131;i>=0;i--)*o++=(*a+++*b++)>>1;else{const u32 *p=(const u32*)a;u32 *q=(u32*)o;for(i=65;i>=0;i--)*q++=*p++;}
 if(f->blend){o=f->pose;a=f->from;if(f->blend>2)for(i=131;i>=0;i--,o++)*o=(*o+*a++)>>1;else for(i=131;i>=0;i--,o++)*o+=(*a++-*o)>>2;}
}
/* ---- space */
static const struct view *cam;static u8 camera_now;static u16 camera_since;static struct view steady; /* the view the stick refers to */
static void to_camera(s16 x,s16 y,s16 z,s16 *o){s16 i;const s16 *r=cam->r;x-=cam->eye[0];y-=cam->eye[1];z-=cam->eye[2];for(i=0;i<3;i++,r+=3)*o++=(mul(r[0],x)+mul(r[1],y)+mul(r[2],z))>>14;}
static u8 in_front(const s16 *o,s16 x,s16 z){const s16 *e=cam->eye;return e[0]<o[0]&&x<o[0]||e[0]>o[2]&&x>o[2]||e[2]<o[1]&&z<o[1]||e[2]>o[3]&&z>o[3];}
static void light_from(s16 x,s16 z,u8 ambient){
 const s16 *l=lamps[room],*r=cam->r;s16 v[3],i,d;v[0]=(l[0]-x)>>8;v[1]=(l[1]+(10<<8))>>8;v[2]=(l[2]-z)>>8;d=root(mul(v[0],v[0])+mul(v[1],v[1])+mul(v[2],v[2]))+1;for(i=0;i<3;i++)v[i]=divs(mul(v[i],126),d);
 B(0x27);B(4);for(i=0;i<3;i++,r+=3)B((mul(r[0],v[0])+mul(r[1],v[1])+mul(r[2],v[2]))>>14);B(ambient);
}
static void draw_one(struct fighter *f,volatile u8 *card){ /* the address of the card in a register */
 s16 c=COS(f->turn),s=SIN(f->turn),V[12] __attribute__((aligned(4))),t[3],i,k,n,z[11];u8 order[11];const s16 *r=cam->r,*m;to_camera(f->x,0,f->z,t);if(t[2]<700)return;
 /* shadow */
 {s16 w=divs(mul(200,8*256),t[2]),h=mul(w,cam->r[7])>>14,x=160+divs(mul(200,t[0]),t[2]),y=100+divs(mul(200,t[1]),t[2]);if(h<2)h=2;if(x>-60&&x<380&&w>0){B(10);B(10);B(42);W(x-(w>>1));W(y-(h>>1));W(w);W(h);B(15);}}
 for(i=0;i<3;i++,r+=3){V[i*4]=(mul(r[0],c)-mul(r[2],s))>>20;V[i*4+1]=r[1]>>6;V[i*4+2]=(mul(r[0],s)+mul(r[2],c))>>20;V[i*4+3]=t[i];}
 light_from(f->x,f->z,1);matrix(0x29,V);
 for(i=0,m=f->pose;i<11;i++,m+=12){const s8 *q=middle[i]; /* centres lie on the axis of the bone */s16 p[3];for(k=0;k<3;k++)p[k]=(mul(m[k*4+1],q[1])>>3)+m[k*4+3];z[i]=(mul(V[8],p[0])+mul(V[9],p[1])+mul(V[10],p[2]))>>8;for(k=i;k>0&&z[order[k-1]]<z[i];k--)order[k]=order[k-1];order[k]=i;}
 for(n=0;n<11;n++){u8 b=order[n],who=f!=F;m=f->pose+mul(b,12);matrix(0x23,m);B(0x26);B(5);B(40+who);W(part_at[who][b]);W(part_at[who][b+1]-part_at[who][b]);}
}
static void draw_fighter(struct fighter *f){draw_one(f,card);}
static void cover(u8 c,const u8 *front){const struct mask *m=masks+mask_from[c];u8 id=3+mask_from[c]-mask_from[room*3];s16 n=mask_from[c+1]-mask_from[c];while(n--){if(!front[m->body])blit(id,m->x,m->y,15);id++;m++;}}
/* the camera that sees both best; the present one has an advantage, so that it does not jump */
static s32 score(u8 c){
 s16 i,t[3];s32 s=0;const struct view *old=cam;cam=&views[room*3+c];for(i=0;i<2;i++){s16 x,top;to_camera(F[i].x,-9*256,F[i].z,t);if(t[2]<14*256){cam=old;return 30000;} /* right under the camera */x=divs(mul(200,t[0]),t[2]);if(x<0)x=-x;top=divs(mul(200,t[1]),t[2]);if(x>112)s+=mul(x-112,120);if(top>40)s+=mul(top-40,120);if(top<-45)s+=mul(-45-top,120);s+=t[2]>>2;
   {const struct mask *m=masks+mask_from[room*3+c],*e=masks+mask_from[room*3+c+1];x=160+divs(mul(200,t[0]),t[2]);top+=100;for(;m<e;m++)if(x>m->x+4&&x<m->x+(s16)m->w-4&&top>m->y&&top<m->y+(s16)m->h&&!in_front(bodies_floor[room]+m->body*4,F[i].x,F[i].z)){s+=2600;break;}}} /* hidden behind the furniture */
 {s16 a[3],b[3];to_camera(F[0].x,-2560,F[0].z,a);to_camera(F[1].x,-2560,F[1].z,b);if(a[2]>1000&&b[2]>1000){s16 g=divs(mul(200,a[0]),a[2])-divs(mul(200,b[0]),b[2]);if(g<0)g=-g;if(g<40)s+=mul(40-g,60);}}
 cam=old;return s;
}
static void choose_camera(u8 now){
 s16 c,b=camera_now;s32 best;if(!now&&((u16)(ticks-camera_since)<70||ticks&7))return;best=score(b);if(!now){if(best<7500)return;best-=1500;}for(c=0;c<3;c++)if(c!=camera_now){s32 s=score(c);if(s<best){best=s;b=c;}}
 if(b!=camera_now||now){camera_now=b;cam=&views[room*3+b];camera_since=ticks;}
}
/* ---- frame */
static void begin(void){while(pending>=2);ready();B(0x20);B(4);{u32 a=next?VIEW1:VIEW0;W(a);W(a>>16);}}
static void end(const u16 *p){paint[next]=p;next^=1;ready();B(15);B(0);__asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");}
static void draw_scene(u8 logo){
 u8 front[2][8],c=room*3+camera_now;s16 i,k,t[2][3],a;const s16 *o=bodies_floor[room];
 begin();blit(camera_now,0,0,255);for(i=0;i<2;i++){make_pose(F+i);to_camera(F[i].x,0,F[i].z,t[i]);for(k=0;k<8;k++)front[i][k]=in_front(o+k*4,F[i].x,F[i].z);}
 a=t[0][2]>=t[1][2]?0:1;draw_fighter(F+a);cover(c,front[a]);ready();draw_fighter(F+(a^1));cover(c,front[a^1]);
 if(logo)blit(43,48,14,15);end(palettes[c]);
 {volatile u8 *q=(volatile u8*)0x110;q[0]=room;q[1]=camera_now;q[2]=F[0].hp;q[3]=F[1].hp;q[4]=F[0].move;q[5]=F[1].move;q[6]=F[0].wins;q[7]=F[1].wins;q[8]=logo;} /* for the tests */
}
/* ---- rules */
static u8 open_floor(s16 x,s16 z){const s16 *o=solids[room];s16 n=solid_count[room];if(x<768||z<768||x>sizes[room][0]-768||z>sizes[room][1]-768)return 0;while(n--){if(x>o[0]-665&&x<o[2]+665&&z>o[1]-665&&z<o[3]+665)return 0;o+=4;}return 1;}
static void go(struct fighter *f,s16 dx,s16 dz){if(open_floor(f->x+dx,f->z))f->x+=dx;if(open_floor(f->x,f->z+dz))f->z+=dz;}
static u16 far_now;static u16 range(void){return far_now;}
static void measure(void){s16 x=(F[1].x-F[0].x)>>4,z=(F[1].z-F[0].z)>>4;far_now=root(mul(x,x)+mul(z,z))<<4;}
static s16 bearing(struct fighter *f){struct fighter *o=F+(f==F);return angle((o->x-f->x)>>4,(o->z-f->z)>>4);}
static void health(u8 i){struct fighter *f=F+i;s16 w=f->hp;if(i){bar(184,16,120-w,8,13);bar(304-w,16,w,8,w>36?9:4);}else{bar(16,16,w,8,w>36?9:4);bar(16+w,16,120-w,8,13);}f->shownhp=w;}
static void strike(struct fighter *f){
 struct fighter *o=F+(f==F);u8 k=f->move-PUNCH;s16 d=(bearing(f)-f->turn)&1023;f->struck=1;if(d>512)d-=1024;if(d<0)d=-d;if(range()>blows[k].reach||d>110||o->move==FALL)return;
 {s16 a=bearing(f),p=blows[k].push;u8 harm=blows[k].harm;s16 face=(bearing(o)-o->turn)&1023;if(face>512)face-=1024;if(face<0)face=-face;
  if(o->move==BLOCK&&face<200){harm=k==2?4:1;p>>=1;effect(2,50);}else{effect(1,64);if(rnd(2))effect(o==F?6:5,44);start_move(o,HIT);}
  o->vx=mul(SIN(a),p)>>14;o->vz=mul(COS(a),p)>>14;o->hp-=harm;if(o->hp<=0){o->hp=0;start_move(o,FALL);effect(4,64);}health(o!=F);}
}
/* d: direction on the floor or -1; fire: held; press: just now */
static void control(struct fighter *f,s16 d,u8 fire,u8 press){
 s16 to=bearing(f),rel=d<0?0:(d-to)&1023,want=to,speed=0;u16 far=range();if(rel>512)rel-=1024;if(busy(f)){if(f->move!=FALL&&f->move!=HIT&&f->time<6)f->turn+=0;return;}
 if(fire&&d>=0&&(rel>300||rel<-300)){start_move(f,BLOCK);}
 else if(press){start_move(f,d<0?PUNCH:rel>-110&&rel<110?HEAVY:KICK);effect(0,f->move==HEAVY?50:36);f->turn=to;return;}
 else if(d>=0){start_move(f,WALK);speed=rel>-128&&rel<128?88:66;if(far>30*256&&(rel>150||rel<-150)){want=d;speed=88;}go(f,mul(SIN(d),speed)>>14,mul(COS(d),speed)>>14);if(f->time&&!modu(f->time,16))effect(3,f==F?20:26);}
 else if(f->move!=WIN)start_move(f,IDLE);
 {s16 e=(want-f->turn)&1023;if(e>512)e-=1024;if(e>28)e=28;if(e<-28)e=-28;f->turn=(f->turn+e)&1023;}
}
static void human(struct fighter *f,u8 s){
 s16 d=-1;u8 dir=s&15;if(!dir)steady=*cam;if(dir){s16 x=0,z=0,q;const s16 *r=steady.r;q=(dir&8?1:0)-(dir&4?1:0);x+=q*(r[0]>>6);z+=q*(r[2]>>6);q=(dir&1?1:0)-(dir&2?1:0);{s16 a=r[6]>>6,b=r[8]>>6,l=root(mul(a,a)+mul(b,b))+1;x+=q*divs((s32)a<<8,l);z+=q*divs((s32)b<<8,l);}if(x|z)d=angle(x,z);}
 control(f,d,s&16,(s&16)&&!(f->old&16));f->old=s;
}
static void computer(struct fighter *f,u8 level){
 struct fighter *o=F+(f==F);u16 far=range();s16 to=bearing(f),d=-1;u8 fire=0,press=0;
 if(o->move>=PUNCH&&o->move<=HEAVY&&o->time<3&&far<12*256&&rnd(100)<16+level*11)f->guard=26+rnd(16);
 if(f->guard){f->guard--;control(f,(to+512)&1023,1,0);return;}
 if(!f->think--){u16 r=rnd(100);f->think=9+rnd(16);f->plan=far>2500?(r<82?1:r<91?2:3):r<44-level*4?0:r<60?2:r<74?3:r<84?4:1;if(far<2500&&!busy(f)&&rnd(100)<34+level*9){press=fire=1;f->plan=rnd(3);if(f->plan==1)d=to;else if(f->plan==2)d=(to+256)&1023;control(f,d,fire,press);f->plan=5;return;}}
 switch(f->plan){case 1:if(far>1900)d=to;break;case 2:d=(to+236)&1023;break;case 3:d=(to-236)&1023;break;case 4:d=(to+512)&1023;break;}control(f,d,0,0);
}
static void physics(void){
 s16 i;measure();for(i=0;i<2;i++){struct fighter *f=F+i;f->time++;if(f->blend)f->blend--;if(f->vx|f->vz){go(f,f->vx,f->vz);f->vx-=f->vx/8+(f->vx>0)-(f->vx<0);f->vz-=f->vz/8+(f->vz>0)-(f->vz<0);}
  if(f->move>=PUNCH&&f->move<=HEAVY&&!f->struck&&f->time>=blows[f->move-PUNCH].hit)strike(f);
  if(f->move>=PUNCH&&f->move<=HEAVY&&f->time<blows[f->move-PUNCH].hit){s16 s=f->move==HEAVY?70:34;if(range()>1750)go(f,mul(SIN(f->turn),s)>>14,mul(COS(f->turn),s)>>14);}
  if(finished(f)&&(f->move>=PUNCH&&f->move<=HEAVY||f->move==HIT))start_move(f,IDLE);}
 if(range()<1720&&F[0].move!=FALL&&F[1].move!=FALL){s16 a=bearing(F);go(F,-(mul(SIN(a),44)>>14),-(mul(COS(a),44)>>14));go(F+1,mul(SIN(a),44)>>14,mul(COS(a),44)>>14);}
}
static void place(void){s16 i;for(i=0;i<2;i++){struct fighter *f=F+i;u8 w=f->wins;memset(f,0,sizeof(*f));f->wins=w;f->x=starts[room][i*2];f->z=starts[room][i*2+1];f->hp=120;f->move=IDLE;f->time=i*17;}measure();F[0].turn=bearing(F);F[1].turn=bearing(F+1);make_pose(F);make_pose(F+1);steady=views[room*3];}
static void panel(u8 r){s16 i;wipe();text(2,4,"VYSETROVATEL",10,0);text(28,4,"PRISERA",14,0);bar(14,14,124,12,2);bar(182,14,124,12,2);bar(16,16,120,8,13);bar(184,16,120,8,13);for(i=0;i<2;i++){s16 k;health(i);for(k=0;k<2;k++)bar(i?290-k*14:18+k*14,30,8,5,k<F[i].wins?8:2);}(void)r;}
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last);n=ticks-last;last=ticks;return n>5?5:n;}
/* the way to the next room: a door opens while the pictures of the room come to the card */
static const s16 leaf[][3]={{0,-21,0},{10,-21,0},{10,0,0},{0,0,0}};
static void plate(s16 x0,s16 y0,s16 x1,s16 y1,s16 z,u8 m){s16 k;const s16 q[4][2]={{x0,y0},{x1,y0},{x1,y1},{x0,y1}};static const u8 t[2][3]={{0,1,2},{0,2,3}};for(k=0;k<2;k++){s16 i;B(0x28);B(22);for(i=0;i<3;i++){W(q[t[k][i]][0]);W(q[t[k][i]][1]);W(z);}B(m);B(0);B(0);B(-127);}}
static void door(u8 to){
 u16 t=0;s16 i;u8 creak=0;(void)leaf;ready();while(pending);B(12);B(0);load_begin(to);playing=0;
 while(t<150||!loaded){s16 a=t<30?0:t<120?(t-30)*2:180,z=t<70?6400:6400-(s16)(t-70)*62,c,s;if(t>30&&!creak){creak=1;effect(7,56);}if(z<900)z=900;
  begin();clear(0);load_some(16);ready();B(0x27);B(4);B(-40);B(-50);B(-100);B(t<120?1:0);c=COS(a);s=SIN(a);
  B(0x29);B(24);W(256);W(0);W(0);W(-5*256);W(0);W(256);W(0);W(9*256);W(0);W(0);W(256);W(z);plate(-900,-24*256,-60,300,0,DOOR_FRAME);plate(10*256+60,-24*256,10*256+900,300,0,DOOR_FRAME);plate(-60,-24*256,10*256+60,-21*256-60,0,DOOR_FRAME);
  B(0x23);B(24);W(c>>6);W(0);W(s>>6);W(0);W(0);W(256);W(0);W(0);W(-(s>>6));W(0);W(c>>6);W(0);plate(0,-21*256,10*256,0,0,DOOR_WOOD);for(i=0;i<2;i++){plate(300,-19*256+i*2400,1160,-19*256+i*2400+1900,-20,DOOR_DARK);plate(1400,-19*256+i*2400,2260,-19*256+i*2400+1900,-20,DOOR_DARK);}plate(2240,-2500,2440,-2300,-60,DOOR_KNOB);
  end(palettes[to*3]);t+=elapsed();}
 playing=1;
}
/* ---- the whole evening */
static u8 two;
static u8 wait_fire(u8 *old){u8 s=stick[0]|stick[1],p=s&16&&!(*old&16);*old=s;return p;}
static void title(void){
 u8 old=16,c=0;u16 n,since=ticks,idle=0;if(room!=0){door(0);}whole(43,224,40,logo);F[0].wins=F[1].wins=0;place();camera_now=0;cam=views;wipe();centre(6,"STINY",10,1);centre(26,two?"  1 HRAC   > 2 HRACI <":"> 1 HRAC <   2 HRACI  ",15,0);centre(38,"JOYSTICK VYBIRA, PALBA ZACINA",12,0);
 for(;;){n=elapsed();while(n--){s16 i;idle++;for(i=0;i<2;i++)F[i].time++;if((stick[0]|stick[1])&12){u8 w=(stick[0]|stick[1])&8?1:0;if(w!=two){two=w;centre(26,two?"  1 HRAC   > 2 HRACI <":"> 1 HRAC <   2 HRACI  ",15,0);effect(2,30);}idle=0;}if(wait_fire(&old)){effect(1,50);return;}}
  if((u16)(ticks-since)>300){since=ticks;c=c==2?0:c+1;camera_now=c;cam=views+c;}draw_scene(1);if(idle>1500){two=2;return;}}
}
static u8 duel(u8 r,u8 demo){ /* returns who won, 9 when somebody ended a demonstration */
 u16 n,phase=0,t=0;u8 old=16;s16 k;place();camera_now=0;cam=&views[room*3];choose_camera(1);panel(r);centre(38,r==0?"KOLO 1":r==1?"KOLO 2":"POSLEDNI KOLO",15,1);
 for(;;){n=elapsed();while(n--){t++;
   if(phase==0){F[0].time++;F[1].time++;if(t>70){phase=1;centre(38,demo?"UKAZKA":"BOJ!",demo?12:4,demo?0:1);t=0;}}
   else if(phase==1){if(t==60&&!demo)centre(38,"",0,1);if(demo){if(wait_fire(&old))return 9;computer(F,2);}else human(F,stick[0]);if(two==1)human(F+1,stick[1]);else computer(F+1,demo?2:r+F[0].wins);physics();if(!F[0].hp||!F[1].hp){phase=2;t=0;centre(38,F[0].hp?"PRISERA PADLA":"VYSETROVATEL PADL",4,1);}}
   else{physics();for(k=0;k<2;k++)if(F[k].hp&&F[k].move!=WIN&&!busy(F+k)){if(t>30)start_move(F+k,WIN);else start_move(F+k,IDLE);}if(t>210)return F[0].hp?0:1;}
   }
  choose_camera(0);draw_scene(0);}
}
static void rest_of_card(void){s16 i,k;CONTROL=1;PROFILE=0x12;CONTROL=8;ready();B(0x21);B(8);W(160);W(100);W(200);W(500);for(i=0;i<RAMPS;i++)for(k=0;k<8;k++){u8 a=ramps[i][k*2],b=ramps[i][k*2+1];if(!(k&7))ready();material(8+i*8+k,a==b?0:1,a,b,1);}}
void __attribute__((section(".text.start"))) start(void){
 s16 i,r;u8 *d=STORE;R(0x9a)=0x7fff;R(0x9c)=0x7fff;R(0x96)=0x7fff;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);card=*(volatile u8**)0x100;
 memset((void*)VIEW0,0,0x12800);*(u32*)0x7a700=0;paint[0]=paint[1]=black;build_copper();show(0);*(volatile u8*)0xbfe201|=0;*(volatile u8*)0xbfe201&=0x3f;*(volatile u32*)0x6c=(u32)blank;P(0x80)=(u32)COP;R(0x88)=0;
 for(i=0;i<4;i++)R(0xa8+i*16)=0;R(0x9e)=0x00ff;R(0x96)=0x83c0;
 if(!card){centre(14,"TAHLE HRA POTREBUJE",15,0);centre(26,"KARTU G3P V2",10,1);R(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");for(;;);}
 centre(12,"STINY",10,1);bar(80,38,160,6,2);
 for(i=0;i<PACKS;i++){u8 *to=unpack(packs[i].data,packs[i].data+packs[i].size,d);if(i<6)pictures_at[i]=d;else if(i<12)masks_at[i-6]=d;else if(i<14)bodies_at[i-12]=d;else frames_at[i-14]=(s16*)d;d=(u8*)(((u32)to+3)&~3);bar(80,38,(i+1)*160/PACKS,6,10);}
 rest_of_card();shown=1;R(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");load_begin(0);while(!loaded)load_some(100);
 for(;;){u8 demo;title();demo=two==2;F[0].wins=F[1].wins=0;
  for(r=0;r<3;r++){u8 w;if((r&1)!=room){wipe();centre(20,r==1?"DO SKLEPA":"ZPATKY NAHORU",12,0);door(r&1);}w=duel(r,demo);if(w==9)break;F[w].wins++;if(demo||F[w].wins==2)break;}
  if(!demo){u8 old=16;wipe();centre(8,F[0].wins==2?"DUM JE ZASE TVUJ":"STINY ZVITEZILY",F[0].wins==2?9:4,1);centre(32,"PALBA = ZNOVU",12,0);{u16 t=0;while(t<600){t+=elapsed();choose_camera(0);{s16 q;for(q=0;q<2;q++)F[q].time++;}draw_scene(0);if(wait_fire(&old))break;}}}
  if(two==2)two=0;}
}
