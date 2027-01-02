/* KARPATY 1476 on the Dream Game Card of sx86: the rules are game.h; here they are drawn with G3P V3 at 640 x 360 in 256 colours:
 * 2.5D by COL.GRID, SPAN and COLUMN with depth, figures as scaled sprites, light and fog by LightCLUT, the HUD by BLIT.
 * Sound on the SID. GPL-3.0-only. */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;typedef short s16;typedef signed char s8;typedef long s32;
static inline s32 mul(s16 a,s16 b){s32 r=a;__asm__("muls.w %1,%0":"+d"(r):"d"(b):"cc");return r;}
static inline s16 divs(s32 a,s16 b){__asm__("divs.w %1,%0":"+d"(a):"d"(b):"cc");return (s16)a;}
/* 32 by 16 with two divu.w; a loop of 32 shifts here took most of the processor's time. b is 1..65535 everywhere */
static inline u32 udiv(u32 a,u16 b){u32 h=a>>16,l;u16 qh;__asm__("divu.w %1,%0":"+d"(h):"d"(b):"cc");qh=h;l=(h&0xffff0000UL)|(a&0xffff);__asm__("divu.w %1,%0":"+d"(l):"d"(b):"cc");return (u32)qh<<16|(u16)l;}
u32 __mulsi3(u32 a,u32 b){u32 r=0;while(b){if(b&1)r+=a;a+=a;b>>=1;}return r;}
u32 __udivsi3(u32 a,u32 b){return udiv(a,b);}
s32 __divsi3(s32 a,s32 b){u32 q=udiv(a<0?-a:a,b<0?-b:b);return (a<0)!=(b<0)?-(s32)q:(s32)q;}
u32 __umodsi3(u32 a,u32 b){return a-__mulsi3(udiv(a,b),b);}
s32 __modsi3(s32 a,s32 b){return a-__mulsi3(__divsi3(a,b),b);}
extern u8 __bss_from,__bss_to;
#include "text.h"
#include "assets.h"
#define SIN(a) sine[(a)&1023]
#include "game.h"
#define IO(a) (*(volatile u16*)(0xf00000L+(a)))
#define SID(n) (*(volatile u8*)(0xf00201L+2*(n)))
#define P(i,v) (IO(0x20+2*(i))=(u16)(v))
#define card(op) (IO(0x10)=(op))
#define F 381            /* focal length: 80 degrees over 640 */
#define VIEW 274         /* lines of the view, the HUD is below */
/* ---- sound: voice 1 blows and steps, voice 2 the bell */
static u8 snd_t,bell_;
static void voice(u16 f,u8 wave,u8 ad,u8 len){SID(4)=0;SID(0)=f;SID(1)=f>>8;SID(5)=ad;SID(6)=0;SID(4)=wave|1;snd_t=len;}
static void sound(u8 n){
 switch(n){case S_SWING:voice(9000,0x80,0x28,8);break;case S_HIT:voice(2400,0x80,0x09,12);break;case S_HURT:voice(900,0x20,0x0a,18);break;case S_BLOCK:voice(5200,0x40,0x08,10);SID(3)=2;break;
 case S_DOOR:voice(420,0x20,0x6a,30);break;case S_STEP:if(!snd_t)voice(G.place?1800:5200,0x80,0x04,3);break;case S_CLICK:voice(6000,0x10,0x04,4);break;
 case S_BELL:SID(11)=0;SID(7)=0x60;SID(8)=0x16;SID(12)=0x0c;SID(13)=0x0c;SID(11)=0x11;bell_=100;break;}
}
static void sound_tick(void){if(snd_t&&!--snd_t)SID(4)&=0xfe;if(bell_){if(!--bell_)SID(11)=0x10;}}
/* ---- the commands of the card */
static void fill(s16 x,s16 y,s16 w,s16 h,u8 c){P(0,x);P(1,y);P(2,w);P(3,h);P(4,c);P(5,0);card(0x19);}
static void light(u8 bank,u8 level){P(0,bank);P(1,level);P(2,0);card(0x14);}
static void blit(u32 at,u16 stride,s16 x,s16 y,s16 w,s16 h,s16 sx,s16 sy,s16 sw,s16 sh){P(0,x);P(1,y);P(2,w);P(3,h);P(4,at>>16);P(5,at);P(6,stride);P(7,sx);P(8,sy);P(9,sw);P(10,sh);P(11,1);card(0x2f);}
static void pic(const struct pic *p,s16 x,s16 y){blit(p->at,p->w,x,y,p->w,p->h,0,0,p->w,p->h);}
static void stretch(const struct pic *p,s16 x,s16 y,s16 w,s16 h){blit(p->at,p->w,x,y,w,h,0,0,p->w,p->h);}
/* ink: 0 white, 1 gold, 2 brown (parchment), 3 red */
/* nothing is written smaller than twice: the font is 5x7, and the 16 MHz clock drops every second pixel */
static s16 width(const u8 *s,s16 k){s16 n=0;while(s[n]!=255)n++;return n*6*(k<2?2:k);}
static void text(const u8 *s,s16 x,s16 y,u8 ink,s16 k){if(k<2)k=2;for(;*s!=255;s++,x+=6*k)if(*s!=SP_)blit(P_font.at+(u32)mul(ink,P_font.w*10),P_font.w,x,y,6*k,10*k,*s*6,0,6,10);}
static void shadowed(const u8 *s,s16 x,s16 y,u8 ink,s16 k){text(s,x+k/2+1,y+k/2+1,4,k);text(s,x,y,ink,k);}
static void centre(const u8 *s,s16 y,u8 ink,s16 k){shadowed(s,320-width(s,k)/2,y,ink,k);}
#define STR(id) TXT[G.lang][id]
static void number(s16 v,s16 x,s16 y,u8 ink,s16 k){u8 b[8],*p=b+7;*p=255;do{u16 q=(u16)v/10;*--p=D0_+(v-q*10);v=q;}while(v);shadowed(p,x,y,ink,k);}
/* a panel of the menus and of talking */
static void panel(s16 x,s16 y,s16 w,s16 h){fill(x,y,w,h,ink_gold);fill(x+2,y+2,w-4,h-4,ink_black);fill(x+4,y+4,w-8,h-8,ink_wood);}
/* ---- the world */
#define TEX_AT(i) (R_tex[i].at)
static void texture(u32 at,u8 ws,u8 hs){P(0,at>>16);P(1,at);P(2,0);P(3,ws);P(4,hs);P(5,0);P(6,0);card(0x13);}
static u16 ray[4];static volatile u16 answer[4];
static s16 hor_;
static u8 bank_(void){return OUTDOOR?2:1;}
static s16 flicker;
static u8 level_at(s16 depth){s16 l;if(OUTDOOR){l=262-(depth>>4);if((G.place==MILL&&G.mill&&!G.frozen)||(G.place==CEMETERY&&G.ceme>=2))l-=l>>2;}else l=(G.torch?300+flicker:190)-(depth>>(G.torch?3:2));return l>255?255:l<24?24:l;}
static void floors(s16 step){
 s16 y,c=SIN(G.a+256),s=SIN(G.a),lx=c+((mul(s,215))>>8),ly=s-((mul(c,215))>>8),dx=(mul(-s,430))>>8,dy=(mul(c,430))>>8;
 texture(OUTDOOR?TEX_AT(TX_SNOW):TEX_AT(TX_FLAG),7,7);
 for(y=hor_+2;y<VIEW;y+=step){s16 d=udiv(78105,y-hor_);s32 u=((s32)G.x+(mul(lx,d)>>8))<<15,v=((s32)G.y+(mul(ly,d)>>8))<<15,du=(mul(dx,d)>>8)*51,dv=(mul(dy,d)>>8)*51;
  P(0,y);P(1,0);P(2,640);P(3,u>>16);P(4,u);P(5,v>>16);P(6,v);P(7,du>>16);P(8,du);P(9,dv>>16);P(10,dv);P(11,level_at(d));P(12,0);P(13,step);card(0x26);}
 if(!OUTDOOR){texture(TEX_AT(TX_VAULT),7,7);
  for(y=hor_-2-step;y>-step;y-=step){s16 d=udiv(68199,hor_-y);s32 u=((s32)G.x+(mul(lx,d)>>8))<<15,v=((s32)G.y+(mul(ly,d)>>8))<<15,du=(mul(dx,d)>>8)*51,dv=(mul(dy,d)>>8)*51;
   P(0,y);P(1,0);P(2,640);P(3,u>>16);P(4,u);P(5,v>>16);P(6,v);P(7,du>>16);P(8,du);P(9,dv>>16);P(10,dv);P(11,level_at(d));P(12,0);P(13,step);card(0x26);}}
}
static void walls(s16 wide){
 s16 sx,c=SIN(G.a+256),s=SIN(G.a);u8 last=255;static const u8 tex_of[]={0,TX_STONE,TX_FRESCO,TX_NICHE,TX_TIMBER,TX_WINDOW,TX_DOOR,TX_FOREST,TX_ARCH};
 ray[0]=G.x;ray[1]=G.y;
 for(sx=0;sx<640;sx+=wide){
  s16 k=divs(mul(sx+(wide>>1)-320,256),F),dx=c-((mul(s,k))>>8),dy=s+((mul(c,k))>>8),depth,y0,y1;u32 t,dv;u8 cell,level,side;
  ray[2]=G.x+dx*16;ray[3]=G.y+dy*16;
  {register u16 *a0 __asm__("a0")=ray;register u8 *a1 __asm__("a1")=grid;register u32 d0 __asm__("d0")=MW|(u32)MH<<16;register u32 d1 __asm__("d1"),d2 __asm__("d2"),d3 __asm__("d3");
   __asm__ volatile(".word 0xa20a":"+d"(d0),"=d"(d1),"=d"(d2),"=d"(d3):"a"(a0),"a"(a1):"memory","cc");
   cell=d0;t=d2;answer[3]=d3;}
  if(!cell)continue;
  depth=t>>4;if(depth<40)depth=40;side=answer[3]>>8;
  y0=hor_-udiv(68199,depth);y1=hor_+udiv(78105,depth);
  level=level_at(depth);if(side&&level>50)level-=26;
  if(cell==C_WINDOW&&level<170)level=170;
  if(cell!=last){texture(TEX_AT(tex_of[cell]),7,7);last=cell;}
  dv=udiv(128UL<<16,y1-y0);
  P(0,sx);P(1,y0);P(2,y1);P(3,(answer[3]&255)>>1);P(4,0);P(5,0);P(6,dv>>16);P(7,dv);P(8,level);P(9,depth);P(10,wide);card(0x27);
 }
}
/* a picture standing on the floor, its height in cells 8.8; drawn behind nearer walls by its depth */
static void figure(const struct pic *p,s16 x,s16 y,s16 high,s16 lift,u8 glow){
 s16 a,r,h,w,X,Y;seen(x,y,&a,&r);if(a<60)return;
 h=udiv(mul(high,F),a);if(h<2||h>1400)return;w=udiv(mul(h,p->w),p->h);
 X=320+divs(mul(r,F),a)-w/2;Y=hor_+udiv(78105,a)-h-udiv(mul(lift,F),a);if(X>640||X+w<0)return;
 light(bank_(),glow==1?255:level_at(a));if(glow==2)light(3,255);
 /* two textured triangles, corners x,y,z,u,v */
 P(0,X);P(1,Y);P(2,a);P(3,0);P(4,0);P(5,X+w);P(6,Y);P(7,a);P(8,p->w);P(9,0);P(10,X+w);P(11,Y+h);P(12,a);P(13,p->w);P(14,p->h);card(0x1d);
 P(5,X+w);P(6,Y+h);P(7,a);P(8,p->w);P(9,p->h);P(10,X);P(11,Y+h);P(12,a);P(13,0);P(14,p->h);card(0x1d);
}
/* ---- what is built of stone is real geometry: textured triangles in the card's depth buffer */
struct corner{s16 x,y,a;};
static u8 corner(struct corner *c,s16 wx,s16 wy,s16 high){s16 a,r;seen(wx,wy,&a,&r);if(a<48)return 0;
 c->a=a;c->x=320+divs(mul(r,F),a);c->y=hor_+udiv(78105,a)-divs(mul(high,F),a);return 1;}
static void vertex(s16 i,const struct corner *c,s16 u,s16 v){P(i,c->x);P(i+1,c->y);P(i+2,c->a);P(i+3,u);P(i+4,v);}
static void quad(const struct corner *q,s16 u,s16 v,s16 shade){s16 l=level_at((q[0].a+q[1].a)>>1)-shade;light(bank_(),l<24?24:l);
 vertex(0,q,0,0);vertex(5,q+1,u,0);vertex(10,q+2,u,v);card(0x1d);vertex(5,q+2,u,v);vertex(10,q+3,0,v);card(0x1d);}
/* a prism of n sides over the ground plan p (going round clockwise seen from above), from z0 to z1; only the sides turned to the eye */
static void prism(const s16 (*p)[2],s16 n,s16 cx,s16 cy,s16 z0,s16 z1,s16 u,s16 v){
 s16 i;for(i=0;i<n;i++){s16 j=i+1==n?0:i+1,ax=cx+p[i][0],ay=cy+p[i][1],bx=cx+p[j][0],by=cy+p[j][1],nx=by-ay,ny=ax-bx;struct corner q[4];
  if(mul(G.x-ax,nx)+mul(G.y-ay,ny)<=0)continue;
  if(corner(q,ax,ay,z1)&&corner(q+1,bx,by,z1)&&corner(q+2,bx,by,z0)&&corner(q+3,ax,ay,z0))quad(q,u,v,ny<0?-ny>>1:nx>0?28:nx<0?44:(ny>0?0:20));}
}
static void pillar(s16 x,s16 y){
 static const s16 SHAFT[8][2]={{-18,-44},{18,-44},{44,-18},{44,18},{18,44},{-18,44},{-44,18},{-44,-18}},FOOT[4][2]={{-56,-56},{56,-56},{56,56},{-56,56}};
 texture(TEX_AT(TX_STONE),7,7);
 prism(FOOT,4,x,y,0,44,127,40);prism(SHAFT,8,x,y,44,344,48,127);prism(FOOT,4,x,y,344,384,127,40);
}
static void coffin(s16 x,s16 y){
 static const s16 BODY[4][2]={{-56,-104},{56,-104},{56,104},{-56,104}},LID[4][2]={{-66,-114},{66,-114},{66,114},{-66,114}};
 struct corner q[4];
 texture(TEX_AT(TX_STONE),7,7);prism(BODY,4,x,y,0,116,127,56);
 texture(TEX_AT(TX_FLAG),7,7);prism(LID,4,x,y,116,146,127,20);
 if(corner(q,x-66,y-114,146)&&corner(q+1,x+66,y-114,146)&&corner(q+2,x+66,y+114,146)&&corner(q+3,x-66,y+114,146))quad(q,64,127,0);
}
static void chest(s16 x,s16 y){
 static const s16 B[4][2]={{-40,-56},{40,-56},{40,56},{-40,56}};struct corner q[4];
 texture(TEX_AT(TX_TIMBER),7,7);prism(B,4,x,y,0,70,127,40);
 if(corner(q,x-40,y-56,70)&&corner(q+1,x+40,y-56,70)&&corner(q+2,x+40,y+56,70)&&corner(q+3,x-40,y+56,70))quad(q,64,100,0);
}
/* a face given by its four points in the world: x, y, height */
static void face(const s16 (*p)[3],s16 u,s16 v,s16 shade){struct corner q[4];s16 i;for(i=0;i<4;i++)if(!corner(q+i,p[i][0],p[i][1],p[i][2]))return;quad(q,u,v,shade);}
/* a saddle roof over a house x0..x1 by y0..y1 cells, its ridge along x; cut by cells, so that only the piece beside the eye is lost */
static void roof(s16 x0,s16 y0,s16 x1,s16 y1){
 s16 x,ym=(y0+y1)<<7,inside=G.x>x0<<8&&G.x<x1<<8&&G.y>y0<<8&&G.y<y1<<8,south=(y1<<8)+40,north=(y0<<8)-40,g;
 texture(TEX_AT(inside?TX_TIMBER:G.place==MILL||G.place==CEMETERY?TX_VAULT:TX_SNOW),7,7);
 for(x=x0;x<x1;x++){s16 a=(x<<8)-(x==x0?30:0),b=((x+1)<<8)+(x+1==x1?30:0);
  s16 n[4][3]={{a,ym,600},{b,ym,600},{b,north,368},{a,north,368}},so[4][3]={{a,ym,600},{b,ym,600},{b,south,368},{a,south,368}};
  face(n,127,127,30);face(so,127,127,0);}
 texture(TEX_AT(TX_TIMBER),7,7);
 for(g=0;g<2;g++){s16 gx=(g?x1:x0)<<8,e[4][3]={{gx,ym,600},{gx,ym,600},{gx,(y1<<8),384},{gx,(y0<<8),384}};face(e,127,90,24);}
}
static void well(s16 x,s16 y){
 static const s16 RING[8][2]={{-48,-112},{48,-112},{112,-48},{112,48},{48,112},{-48,112},{-112,48},{-112,-48}},POST[4][2]={{-14,-14},{14,-14},{14,14},{-14,14}};
 s16 n[4][3]={{x-128,y,390},{x+128,y,390},{x+128,y-128,270},{x-128,y-128,270}},so[4][3]={{x-128,y,390},{x+128,y,390},{x+128,y+128,270},{x-128,y+128,270}};
 texture(TEX_AT(TX_STONE),7,7);prism(RING,8,x,y,0,112,60,48);
 texture(TEX_AT(TX_TIMBER),7,7);prism(POST,4,x-96,y,112,300,20,127);prism(POST,4,x+96,y,112,300,20,127);
 texture(TEX_AT(TX_SNOW),7,7);face(n,127,80,30);face(so,127,80,0);
}
static void unpack(const u8 *s,u8 *d,u32 len);
/* ---- the Game Disk lies at 400000h: partition, FAT, root directory; KARPATY2.DAT is found and has to be in one piece
 * and of this very build, otherwise the places kept on it stay closed */
#define DISK 0x400000UL
static u32 dat;
static u16 le16(u32 a){const volatile u8 *p=(const volatile u8*)a;return p[0]|(u16)p[1]<<8;}
static u32 le32(u32 a){return le16(a)|(u32)le16(a+2)<<16;}
static void find_disk(void){
 u32 b,table,dir,data,e;u16 spc,spf,roots,i,k,first,n;static const char NAME[]="KARPATY2DAT";
 no_disk=1;dat=0;if(le16(DISK+510)!=0xaa55)return;b=DISK+(le32(DISK+454)<<9);
 spc=*(volatile u8*)(b+13);spf=le16(b+22);roots=le16(b+17);if(!spc||!spf)return;
 table=b+((u32)le16(b+14)<<9);dir=table+((u32)spf<<10);data=dir+((u32)roots<<5);
 for(i=0;i<roots;i++){e=dir+((u32)i<<5);for(k=0;k<11&&*(volatile u8*)(e+k)==NAME[k];k++);if(k==11)break;}
 if(i==roots)return;first=le16(e+26);if(first<2)return;
 {u32 size=le32(e+28),left=size,step=(u32)spc<<9;u16 c=first;
  while(left>step){u32 at=table+c+(c>>1);n=c&1?le16(at)>>4:le16(at)&0xfff;if(n!=c+1)return;c=n;left-=step;}}
 {u32 at=data;u16 c;for(c=2;c<first;c++)at+=(u32)spc<<9;
  if(le32(at)!=0x5441444bUL)return;if(*(volatile u32*)(at+4)!=DAT_CHECK)return;dat=at;no_disk=0;}
}
/* the mill's pictures lie over the village's in Fast RAM and are taken back on the way out */
static u8 themed;
static void place_pictures(void){u8 want=G.place==CEMETERY?3:G.place!=MILL?0:G.frozen?2:1;s16 i;if(themed==want)return;themed=want;for(i=0;i<THEME_N;i++)unpack((const u8*)THEME[want][i].from,(u8*)THEME[want][i].to,THEME[want][i].len);}
/* a flat piece of one cell at a height, its picture slid along by v */
static void sheet_at(s16 x0,s16 y0,s16 x1,s16 y1,s16 z,s16 v,s16 shade){struct corner q[4];s16 l;
 if(!(corner(q,x0,y0,z)&&corner(q+1,x1,y0,z)&&corner(q+2,x1,y1,z)&&corner(q+3,x0,y1,z)))return;
 l=level_at((q[0].a+q[2].a)>>1)-shade;light(bank_(),l<24?24:l);
 vertex(0,q,0,v);vertex(5,q+1,127,v);vertex(10,q+2,127,v+127);card(0x1d);vertex(5,q+2,127,v+127);vertex(10,q+3,0,v+127);card(0x1d);}
/* the stream in its bed, the planks of the bridge and its two rails */
static void river(void){
 s16 x,y,v=G.frozen?0:(G.t>>1)&127;static const s16 RAIL[4][2]={{-12,-384},{12,-384},{12,384},{-12,384}},POST[4][2]={{-18,-18},{18,-18},{18,18},{-18,18}};
 texture(TEX_AT(TX_FLAG),7,7);
 for(y=8;y<11;y++)for(x=0;x<19;x++)if(MAPS[MILL][y][x]=='~')sheet_at(x<<8,y<<8,(x+1)<<8,(y+1)<<8,2,v,0);
 texture(TEX_AT(TX_TIMBER),7,7);
 for(y=8;y<11;y++)for(x=9;x<11;x++)sheet_at(x<<8,y<<8,(x+1)<<8,(y+1)<<8,8,0,0);
 for(x=0;x<2;x++){s16 rx=x?AT(11):AT(9);prism(RAIL,4,rx,AT(9.5),96,118,127,24);
  for(y=0;y<4;y++)prism(POST,4,rx,AT(8)+y*256,0,136,30,127);}
}
/* the water wheel: eight felloes and eight spokes turning in a plane beside the house, and the fall from the trough */
static void wheel(s16 x,s16 y){
 s16 i,a=G.frozen?40:(G.t*3)&1023,cz=250;
 texture(TEX_AT(TX_TIMBER),7,7);
 for(i=0;i<8;i++){s16 b=a+i*128,c=b+128,s0=SIN(b),c0=SIN(b+256),s1=SIN(c),c1=SIN(c+256),k;
  for(k=0;k<2;k++){s16 wx=x+(k?56:-56),p[4][3]={{wx,y+c0,cz+s0},{wx,y+c1,cz+s1},{wx,y+((c1*13)>>4),cz+((s1*13)>>4)},{wx,y+((c0*13)>>4),cz+((s0*13)>>4)}},
    sp[4][3]={{wx,y+(c0>>6)-((s0*18)>>8),cz+(s0>>6)+((c0*18)>>8)},{wx,y+c0-((s0*18)>>8),cz+s0+((c0*18)>>8)},{wx,y+c0+((s0*18)>>8),cz+s0-((c0*18)>>8)},{wx,y+(c0>>6)+((s0*18)>>8),cz+(s0>>6)-((c0*18)>>8)}};
   face(p,127,30,k?0:20);face(sp,127,24,k?10:30);}
  {s16 pad[4][3]={{x-56,y+c0,cz+s0},{x+56,y+c0,cz+s0},{x+56,y+((c0*13)>>4),cz+((s0*13)>>4)},{x-56,y+((c0*13)>>4),cz+((s0*13)>>4)}};face(pad,127,40,28);}}
 {s16 tr[4][3]={{x-40,y-560,560},{x+40,y-560,560},{x+40,y-180,520},{x-40,y-180,520}};face(tr,127,127,0);}
 texture(TEX_AT(TX_FLAG),7,7);
 {struct corner q[4];if(corner(q,x-34,y-200,520)&&corner(q+1,x+34,y-200,520)&&corner(q+2,x+34,y-250,0)&&corner(q+3,x-34,y-250,0)){s16 v=G.frozen?0:127-((G.t*5)&127);light(bank_(),255);
   vertex(0,q,0,v);vertex(5,q+1,48,v);vertex(10,q+2,48,v+255);card(0x1d);vertex(5,q+2,48,v+255);vertex(10,q+3,0,v+255);card(0x1d);}}
}
/* which picture of the dead man goes with what he does */
static u8 phase(void){
 if(G.foe==FOE_DEAD)return SKEL_DEATH+(G.kind?G.ft>=16:G.ft<12?0:G.ft<26?1:2);
 if(G.fhurt>5)return SKEL_HURT;
 switch(G.foe){case FOE_CHASE:{u8 w=G.fanim>>3&3;return SKEL_WALK+(G.kind==K_VODNIK&&w==3?1:w);}case FOE_WINDUP:return SKEL_WINDUP+(G.ft>=22);case FOE_STRIKE:return SKEL_ATTACK+(G.ft<5?0:G.ft<10?1:2);
 case FOE_REST:if(G.ft<14&&G.ft>=0)return SKEL_ATTACK+2;break;
 case FOE_BACK:case FOE_SIDE:{u8 w=G.fanim>>3&3;return SKEL_WALK+(G.kind==K_VODNIK&&w==3?1:w);}
 case FOE_DRINK:return SKEL_WALK+3;}
 return SKEL_IDLE+(G.t>>5&1);
}
static void sprite_tex(const struct pic *p){u8 ws=0,hs=0;while((1<<ws)<p->w)ws++;while((1<<hs)<p->h)hs++;texture(p->at,ws,hs);}
/* the opened grave lies flat before the stone with the star */
static void pit_(void){texture(TEX_AT(TX_NICHE),7,7);sheet_at(AT(11.7),AT(5.9),AT(13.3),AT(7.5),3,0,0);}
/* the tower of the wooden church: a shaft above the ridge, a pointed cap and a cross */
static void tower(s16 x,s16 y){
 static const s16 S_[4][2]={{-80,-80},{80,-80},{80,80},{-80,80}};s16 i;
 texture(TEX_AT(TX_TIMBER),7,7);prism(S_,4,x,y,520,820,127,100);
 texture(TEX_AT(TX_VAULT),7,7);
 for(i=0;i<4;i++){s16 j=(i+1)&3,p[4][3]={{x,y,1080},{x,y,1080},{x+S_[j][0]*5/4,y+S_[j][1]*5/4,800},{x+S_[i][0]*5/4,y+S_[i][1]*5/4,800}};
  if(mul(G.x-x,S_[i][0]+S_[j][0])+mul(G.y-y,S_[i][1]+S_[j][1])>0)face(p,127,90,i*10);}
 texture(TEX_AT(TX_TIMBER),7,7);
 {s16 v[4][3]={{x-7,y,1190},{x+7,y,1190},{x+7,y,1070},{x-7,y,1070}},h[4][3]={{x-34,y,1160},{x+34,y,1160},{x+34,y,1142},{x-34,y,1142}};face(v,16,64,0);face(h,64,16,0);}
}
static void things(void){
 s16 i,j,n=0,far_[THINGS_N+2];u8 order[THINGS_N+2];
 for(i=0;i<THINGS_N+1+(G.place==CRYPT&&G.kind==K_RISEN);i++){s16 x,y,a,r;if(i==THINGS_N+1){x=G.rx;y=G.ry;if(G.place!=CRYPT)continue;}else if(i<THINGS_N){if(THINGS[i].place!=G.place)continue;thing_at(THINGS+i,&x,&y);}else{if(!FOE_HERE||G.foe==FOE_DIVE)continue;x=G.fx;y=G.fy;}
  seen(x,y,&a,&r);for(j=n;j>0&&far_[j-1]<a;j--){far_[j]=far_[j-1];order[j]=order[j-1];}far_[j]=a;order[j]=i;n++;}
 P(0,1);card(0x15);
 if(G.place==SURFACE){roof(3,5,7,9);roof(12,7,17,11);}
 if(G.place==MILL){river();roof(9,2,16,6);}
 if(G.place==CEMETERY){roof(3,3,8,6);tower(AT(4.2),AT(4.5));if(G.ceme>=2)pit_();}
 for(i=0;i<n;i++){
  if(order[i]<THINGS_N&&G.place==MILL&&THINGS[order[i]].kind==O_TORCH)continue;
  if(order[i]<THINGS_N&&G.place==MILL&&G.mill&&(THINGS[order[i]].kind>O_FOLK||THINGS[order[i]].kind==O_PEEK))continue;
  if(order[i]==THINGS_N+1){const struct pic *p=&R_skel[SKEL_DEATH+2];sprite_tex(p);figure(p,G.rx,G.ry,370,0,0);}
  else if(order[i]==THINGS_N){const struct pic *p=&R_skel[phase()];s16 x=G.fx,y=G.fy;
   if(G.foe==FOE_STRIKE){x+=(SIN(G.a+512+256)*(16-G.ft))>>9;y+=(SIN(G.a+512)*(16-G.ft))>>9;}
   sprite_tex(p);figure(p,x,y,G.kind==K_WISP?240:370,G.kind==K_WISP?80:0,G.fhurt>10?2:G.kind==K_WISP);}
  else{const struct thing *t=THINGS+order[i];
   if(t->kind==O_WHEEL){wheel(t->x,t->y);continue;}if(t->kind==O_WELL){well(t->x,t->y);continue;}if(t->kind==O_PILLAR){pillar(t->x,t->y);continue;}if(t->kind==O_CHEST){chest(t->x,t->y);continue;}if(t->kind==O_TOMB){coffin(t->x,t->y);continue;}
   if(t->kind==O_PIT)continue;
   if(t->kind==O_CROSS||t->kind==O_CARVED||t->kind==O_STAR||t->kind==O_GATE||t->kind==O_LIME||t->kind==O_RAVEN){
    const struct pic *p;s16 high=t->high,lift=0,x=t->x,y=t->y;
    p=t->kind==O_CROSS?&R_tree:t->kind==O_CARVED?&R_tex[TX_FLAG]:t->kind==O_STAR?&R_tomb:t->kind==O_LIME?&R_tex[TX_FRESCO]:t->kind==O_GATE?&R_tex[TX_DOOR]:&R_torch;
    if(t->kind==O_RAVEN){if(G.ceme)continue;lift=270;}
    sprite_tex(p);figure(p,x,y,high,lift,0);continue;}
   const struct pic *p=t->kind==O_TREE?&R_tree:t->kind==O_BUSH?&R_tomb:t->kind==O_PEEK?&R_torch:t->kind==O_ROCK?&R_brazier:t->kind==O_FIRE?&R_brazier:t->kind==O_TORCH?&R_torch:&R_skel[t->kind==O_PRIEST?0:t->kind-O_FOLK];
   sprite_tex(p);{s16 x,y;thing_at(t,&x,&y);figure(p,x,y,t->kind==O_PRIEST?270:t->high,t->kind==O_FIRE&&(G.t&8)?2:0,t->kind==O_FIRE||t->kind==O_TORCH);}}
 }
 light(0,255);
}
static u8 swapped;   /* what the shared buffer holds: 1 the sky, 2 the pack */
static void unpack(const u8 *s,u8 *d,u32 len);
#define SWAP_IN(what,from,len) unpack((const u8*)(from),(u8*)SWAP_AT,len)
static void swap(u8 what){static const u32 P_[8][2]={{0,0},{SWAP_SKY},{SWAP_SCREEN},{SWAP_SKY_MILL},{SWAP_SKY_NIGHT},{SWAP_SKY_ICE},{SWAP_SKY_CEM},{SWAP_SKY_MOON}};if(swapped==what)return;swapped=what;SWAP_IN(what,P_[what][0],P_[what][1]);}
static void outdoors(void){
 swap(G.place==CEMETERY?(G.ceme>=2?7:6):G.place!=MILL?1:G.frozen?5:G.mill?4:3);
 s16 u=(mul(G.a,5)>>2)%1280,first=1280-u,y=hor_-146;
 if(first>=640)blit(P_sky.at,1280,0,y,640,160,u,0,640,160);else{blit(P_sky.at,1280,0,y,first,160,u,0,first,160);blit(P_sky.at,1280,first,y,640-first,160,0,0,640-first,160);}
 if(y>0)fill(0,0,640,y,ink_sky);
}
static void snowfall(void){
 s16 i,n=G.gpu==2?110:G.gpu?60:24;
 for(i=0;i<n;i++){s16 near_=i&3,x=(s16)((mul(i,2719)+(mul(G.t,1+(i&1)))+(SIN(G.t*3+i*97)>>6)-mul(G.a,5>>0))&1023),y=(s16)((mul(i,977)+mul(G.t,2+near_)/2)&511);
  if(x<640&&y<VIEW)fill(x,y,near_?2:3,near_?2:3,ink_snow);}
}
static void world(void){
 s16 wide=G.gpu?2:4,step=G.gpu==2?2:G.gpu?3:5;
 hor_=132+G.look+((G.mode==M_PLAY)?(SIN(G.bob)>>6):0)+(G.shake?((G.shake&2)?3:-3):0);
 flicker=(SIN(G.t*37)>>5)+(SIN(G.t*91)>>6);
 P(0,0);P(1,0);P(2,640);P(3,VIEW);card(0x12);
 card(0x18);P(0,0);card(0x16);P(0,0);card(0x15);
 place_pictures();light(0,255);if(OUTDOOR)outdoors();else fill(0,0,640,VIEW,ink_black);
 light(bank_(),255);floors(step);
 P(0,1);card(0x16);walls(wide);
 things();
 P(0,0);card(0x16);
 if(G.place==SURFACE)snowfall();
 P(0,0);P(1,0);P(2,640);P(3,360);card(0x12);
}
/* ---- hands, HUD */
/* a hand is drawn in half the units of the screen */
static void held(const struct hand *q,s16 dx,s16 dy){u16 i;for(i=0;i<q->n;i++){const struct part *p=q->part+i;blit(p->at,p->w,q->x+dx+p->x,q->y+dy+p->y,p->w,p->h,0,0,p->w,p->h);}}
/* the axe is one picture that the card turns about the wrist: two textured triangles, so that the swing is smooth and costs one texture */
static void axe(s16 bx,s16 by){
 static const s16 C[4][2]={{-80,-264},{80,-264},{80,56},{-80,56}},UV[4][2]={{0,0},{128,0},{128,256},{0,256}};
 static const u8 T_[6]={0,1,2,0,2,3};
 s16 w=G.swing,px=486+bx,py=282+by,a=-70,i,c,s;s16 X[4],Y[4];
 if(w){if(w<5){a=90+w*6;px+=20;py-=20;}else if(w<13){a=114-(w-5)*52;px-=(w-5)*30;py+=(w-5)*3;}else{a=-302+(w-13)*29;px-=240-(w-13)*30;py+=24-(w-13)*3;}}
 else if(G.charge>8){i=G.charge>30?22:G.charge-8;a=-70+i*8;px+=i;py-=i;}
 s=SIN(a);c=SIN(a+256);
 for(i=0;i<4;i++){X[i]=px+((mul(C[i][0],c)-mul(C[i][1],s))>>8);Y[i]=py+((mul(C[i][0],s)+mul(C[i][1],c))>>8);}
 light(0,255);texture(R_axe.at,7,8);P(0,1);card(0x15);
 for(i=0;i<6;i++){s16 k=T_[i],r=(i%3)*5;P(r,X[k]);P(r+1,Y[k]);P(r+2,256);P(r+3,UV[k][0]);P(r+4,UV[k][1]);if(i%3==2)card(0x1d);}
 P(0,0);card(0x15);
}
static const struct hand *const SWORD[3][5]={{&H_sword_rest,&H_sword_charge,&H_sword_cut_0,&H_sword_cut_1,&H_sword_cut_2},{&H_icesword_rest,&H_icesword_charge,&H_icesword_cut_0,&H_icesword_cut_1,&H_icesword_cut_2},{&H_magicsword_rest,&H_magicsword_charge,&H_magicsword_cut_0,&H_magicsword_cut_1,&H_magicsword_cut_2}};
static void hands(void){
 s16 bx=SIN(G.bob>>1)>>6,by=(SIN(G.bob)>>6);u8 block=stick_&K_BLOCK;
 P(0,0);P(1,0);P(2,640);P(3,VIEW);card(0x12);
 if(G.bow){const struct hand *q=G.loose?&H_bow_loose:G.charge>18?&H_bow_draw_1:G.charge?&H_bow_draw_0:&H_bow_rest;held(q,bx,by+6);}
 else{
  if(G.shield)held(block?&H_shield_block:&H_shield_rest,bx,by+(block?0:8));
  else if(G.torch)held((G.t&16)?&H_torch_1:(G.t&8)?&H_torch_2:&H_torch_0,bx,by+6);
  if(G.sword&&G.axe)axe(bx,by);
  else if(G.sword){const struct hand *const *f=SWORD[G.magic?2:G.ice];s16 w=G.swing;const struct hand *q=f[0];
   if(G.charge>8)q=f[1];if(w)q=w<6?f[2]:w<11?f[3]:w<17?f[4]:f[0];
   held(q,(G.swing_kind==1?40:0)+bx,by+8);}
 }
 P(0,0);P(1,0);P(2,640);P(3,360);card(0x12);
}
static void bar(s16 y,s16 v,s16 max,u8 c){s16 w=udiv(mul(v,86),max);fill(91,y,86,8,ink_black);fill(91,y,w,8,c);fill(91,y,w,2,ink_snow);}
static void hud(void){
 s16 i;pic(&P_hud,0,274);if(G.magic){fill(202,300,P_quick_magic.w,P_quick_magic.h,ink_black);pic(&P_quick_magic,202,300);}else if(G.ice){fill(202,300,P_quick_ice.w,P_quick_ice.h,ink_black);pic(&P_quick_ice,202,300);}pic(&P_title,264,0);pic(&P_compass,521,1);
 /* the needle: where north, east, south and west are now */
 fill(526,3,228-140,10,ink_black);
 for(i=0;i<4;i++){static const u8 *const L_[4]={L_N,L_E,L_S,L_W};s16 d=(s16)(((i*256+768-G.a+512)&1023)-512),x=567+(d>>3);if(x>526&&x<606)text(L_[i],x,3,i?0:1,1);}
 bar(294,G.hp,105,ink_red);bar(314,G.sta,120,ink_green);bar(334,G.res,65,ink_blue);
 {static const s16 SX_[8]={202,241,280,318,357,396,435,473};u8 used[8];used[0]=!G.sword;used[1]=0;used[2]=!G.shield;used[3]=!G.torch;used[4]=!G.band;used[5]=!G.salve;used[6]=!G.water;used[7]=0;
  if(G.axe){fill(SX_[0],284,34,43,ink_black);pic(&P_quick_axe,SX_[0],284);}
  for(i=0;i<8;i++)if(used[i])fill(SX_[i]+2,327,30,3,ink_red);}
}
static void bag(void){
 u8 list[12],n=pack(list),i,it;static const u16 IT[B_KINDS][2]={{T_I_RING,T_D_RING},{T_I_BREAD,T_D_BREAD},{T_I_KEYS,T_D_KEYS},{T_I_APPLE,T_D_APPLE},{T_I_WATER,T_D_WATER},{T_I_BAND,T_D_BAND},{T_I_SWORD,T_D_SWORD},{T_I_SHIELD,T_D_SHIELD},{T_I_TORCH,T_D_TORCH}};
 static const s16 CX_[8]={211,242,272,302,333,364,394,425},CY_[5]={49,87,126,164,203};
 swap(2);pic(&P_screen,0,16);
 shadowed(STR(T_EQUIP),100-width(STR(T_EQUIP),2)/2,21,1,2);shadowed(STR(T_PACK),335-width(STR(T_PACK),2)/2,21,1,2);shadowed(STR(T_ITEM),550-width(STR(T_ITEM),2)/2,21,1,2);
 for(i=0;i<n;i++)pic(P_icon[list[i]],CX_[i&7],CY_[i>>3]);
 if(G.ring)pic(P_icon[B_RING],165,CY_[0]+133);
 number(18,238,244,0,1);text(STR(T_KG),256,244,0,1);number(G.coins,382,244,1,1);
 if(n){s16 x=CX_[G.bag_at&7]-1,y=CY_[G.bag_at>>3]-1;fill(x,y,27,2,ink_gold);fill(x,y+34,27,2,ink_gold);fill(x,y,2,36,ink_gold);fill(x+26,y,2,36,ink_gold);
  it=list[G.bag_at];
  stretch(P_icon[it],530,44,40,50);
  /* the name; where letters are big, a long one goes on two lines */
  {const u8 *s=STR(IT[it][0]);
   {s16 len,cut,j,y=width(s,2)>150?98:108;u8 line[26];while(*s!=255){for(len=0;len<12&&s[len]!=255;len++);cut=len;if(s[len]!=255)while(cut&&s[cut]!=SP_)cut--;if(!cut)cut=len;for(j=0;j<cut;j++)line[j]=s[j];line[cut]=255;text(line,548-cut*6,y,2,2);y+=20;s+=cut;while(*s==SP_)s++;}}}
  /* the description, broken at spaces into lines of 24 letters */
  {const u8 *s=STR(IT[it][1]);s16 y=142,wrap=12,len,cut,j;u8 line[26];while(*s!=255){for(len=0;len<wrap&&s[len]!=255;len++);cut=len;if(s[len]!=255)while(cut&&s[cut]!=SP_)cut--;if(!cut)cut=len;for(j=0;j<cut;j++)line[j]=s[j];line[cut]=255;text(line,548-cut*6,y,2,1);y+=18;s+=cut;while(*s==SP_)s++;}}
  if(it==B_RING)text(STR(T_WILL),548-width(STR(T_WILL),1)/2,210,3,1);
  if(it==B_RING||it==B_BREAD||it==B_APPLE||it==B_BAND||it>=B_SWORD){const u8 *s=STR(it==B_RING?(G.ring?T_TAKEOFF:T_WEAR):it>=B_SWORD?T_WEAR:T_USE);panel(476,232,146,24);text(s,549-width(s,1)/2,239,0,1);}
 }
}
static void talk(void){
 u8 list[5],n=topics(list),i;s16 y;
 s16 top=88,step=20;
 panel(16,top,608,272-top);
 fill(28,162,64,90,ink_black);blit(R_skel[0].at,128,28,162,64,90,40,8,48,68);
 shadowed(STR(T_PRIEST),30,254,1,1);
 {const u8 *s=STR(ANSWER_[G.asked]);s16 len,cut,j,yy=top+10;u8 line[44];while(*s!=255){for(len=0;len<42&&s[len]!=255;len++);cut=len;if(s[len]!=255)while(cut&&s[cut]!=SP_)cut--;if(!cut)cut=len;for(j=0;j<cut;j++)line[j]=s[j];line[cut]=255;shadowed(line,104,yy,0,2);yy+=20;s+=cut;while(*s==SP_)s++;}}
 for(i=0,y=264-n*step;i<n;i++,y+=step){if(i==G.choice)fill(104,y-2,420,step-1,ink_black);text(STR(QUESTION[list[i]]),112,y,i==G.choice?1:0,1);}
}
static void menu(void){
 s16 i,n;static const u8 title[]={L_KARPATY};
 panel(146,14,348,68);centre(title,22,1,3);centre(STR(T_SUB),56,0,1);
 if(G.mode==M_LANG){panel(190,96,260,90);centre(STR(T_LANG_TITLE),106,0,1);for(i=0;i<2;i++){const u8 *s=i?L_CS:L_EN;if(i==G.choice)fill(210,124+i*26,220,22,ink_black);centre(s,126+i*26,i==G.choice?1:0,2);}}
 else if(G.mode==M_HELP){panel(100,84,440,188);for(i=0;i<10;i++)shadowed(STR(T_H1+i),104,87+i*18,0,1);}
 else{static const s16 items[5]={T_CONT,T_NEW,T_LANG,T_GPU0,T_HELP};n=G.started?5:4;panel(170,92,300,n*26+16);
  for(i=0;i<n;i++){s16 it=i+(G.started?0:1),id=items[it];if(it==3)id=T_GPU0+G.gpu;if(i==G.choice)fill(182,100+i*26,276,22,ink_black);centre(STR(id),102+i*26,i==G.choice?1:0,2);}
  centre(STR(T_MENUKEYS),250,0,1);}
 if(G.mode==M_LANG)centre(L_BY,240,1,1);
}
static void prompt(void){
 u8 f=focus();const u8 *name=0,*what=0;
 if(f>10&&f<30){name=STR(T_N1+f-11);what=STR(T_TALK);}else if(f==1){name=STR(T_PRIEST);what=STR(T_TALK);}else if(f==2){name=STR(T_DOOR);what=STR(G.door_open?T_CLOSE:T_OPEN);}else if(f==9)what=STR(G.place==CEMETERY?T_TO_VILLAGE:T_TO_CEM);else if(f==30){name=STR(T_RAVEN);what=STR(T_TAKE_KEY);}else if(f==31){name=STR(T_STARSTONE);what=STR(T_UNLOCK);}else if(f==8)what=STR(G.place==MILL?T_TO_VILLAGE:T_TO_MILL);else if(f==3)what=STR(G.place==SURFACE?T_DOWN:T_UP);else if(f==4){name=STR(T_BONES);what=STR(T_SEARCH);}else if(f==5){name=STR(T_FRESCO);what=STR(T_PUSH);}else if(f==6){name=STR(T_BUNDLE);what=STR(T_LOOK);}else if(f==7){name=STR(T_CHEST);what=STR(T_OPEN_);}
 fill(319,hor_-6,2,12,ink_snow);fill(314,hor_-1,12,2,ink_snow);
 if(name)centre(name,hor_+14,1,1);if(what)centre(what,hor_+36,0,1);
}
static u8 loaded;   /* whose pictures are in the skeleton's places */
static void picture(void){
 s16 i_;
 {u8 want=G.place==MILL&&G.mill?G.kind+1:G.place==CEMETERY&&G.ceme>=2?G.kind+1:OUTDOOR?3:G.kind;if(loaded!=want){loaded=want;for(i_=0;i_<FOES_N;i_++)unpack((const u8*)FOES[loaded][i_].from,(u8*)FOES[loaded][i_].to,FOES[loaded][i_].len);}}
 if(G.mode!=M_BAG)world();
 if(G.mode==M_LANG||G.mode==M_MENU||G.mode==M_HELP){menu();if(G.mode!=M_LANG||1){}hud();return;}
 if(G.mode==M_END){panel(70,56,500,180);centre(STR(T_END_TITLE),68,1,3);for(i_=0;i_<3;i_++)centre(STR(T_END1+i_),118+i_*24,0,2);centre(STR(T_END_KEY),204,1,2);hud();return;}
 /* the souls rising from the vodnik's full cup: at his left hand, or at his mouth while he drinks */
 if(G.mode==M_PLAY&&G.kind==K_VODNIK&&G.cup&&G.place==MILL&&G.frozen&&G.foe!=FOE_DEAD&&G.foe!=FOE_DIVE){s16 a,r;seen(G.fx,G.fy,&a,&r);if(a>60){s16 h=udiv(mul(370,F),a),X=320+divs(mul(r,F),a),Y=hor_+udiv(78105,a)-h,i;u8 drink=G.foe==FOE_DRINK;
   for(i=0;i<(drink?7:4);i++){s16 t=(G.t+i*23)&63,x=X+(drink?-h/16:-h*7/32)+((SIN((t*24+i*200)&1023)*(h>>4))>>8),y=Y+(drink?h*7/16:h*11/16)-((t*(h>>2))>>6),w=t<40?4:2;if(x>0&&x<630&&y>16&&y<VIEW-8){fill(x,y,w,w+1,ink_snow);fill(x+1,y+w+1,w-2,3,ink_snow);}}}}
 if(G.mode==M_BAG){light(0,255);fill(0,0,640,16,ink_black);bag();hud();}
 else{hands();if(G.mode==M_PLAY)prompt();hud();if(G.mode==M_TALK)talk();}
 if(FOE_HERE&&G.foe!=FOE_DEAD&&G.fhp<foe_life()&&G.mode==M_PLAY){centre(STR(G.kind==K_STRIGA?T_STRIGA:G.kind==K_VODNIK?T_VODNIK:G.kind==K_UTOPENEC?T_UTOP:G.kind==K_WISP?T_WISP:G.kind?T_RISEN:T_SKEL),18,0,1);fill(270,40,100,4,ink_black);fill(270,40,udiv(mul(G.fhp,100),foe_life()),4,ink_red);}
 if(G.msg_t&&G.mode==M_PLAY)centre(STR(G.msg),254,0,width(STR(G.msg),2)>620?1:2);
 if(G.flash){fill(0,0,640,4,ink_red);fill(0,270,640,4,ink_red);fill(0,0,4,VIEW,ink_red);fill(636,0,4,VIEW,ink_red);}
 if(G.mode==M_DEAD){panel(180,100,280,80);centre(STR(T_DEAD1),112,3,3);centre(STR(T_DEAD2),152,0,1);}
}
/* LZ: a byte of flags, 1 = a byte as it is, 0 = two bytes: how far back (12 bits) and how many - 3 */
static void unpack(const u8 *s,u8 *d,u32 len){u8 *end=d+len;u16 flags=0,left=0;
 if((u32)s>=DISK){if(!dat)return;s=(const u8*)(dat+((u32)s-DISK));}
 while(d<end){if(!left){flags=*s++;left=8;}if(flags&1)*d++=*s++;else{u16 a=*s++,b=*s++;const u8 *q=d-(a|(u16)(b&0xf0)<<4);s16 n=(b&15)+3;while(n--)*d++=*q++;}flags>>=1;left--;}
}
void __attribute__((section(".text.start"))) start(void){
 u32 i;u16 last,before=0,digits=0;
 {u8 *p=&__bss_from;while(p<&__bss_to)*p++=0;}
 find_disk();
 for(i=0;i<25;i++)SID(i)=0;SID(24)=15;SID(3)=8;
 for(i=0;i<256;i++){P(0,i);P(1,palette_[i]);card(0x2a);}
 /* the textures, packed in Game ROM, into Fast RAM where the card samples them */
 for(i=0;i<PACKS_N;i++)unpack((const u8*)PACKS[i].from,(u8*)PACKS[i].to,PACKS[i].len);
 {volatile u8 *l=(u8*)0x181000L;const u8 *s=(const u8*)P_light.at;for(i=0;i<12288;i++)l[i]=s[i];}
 G.seed=1;new_game();G.mode=M_LANG;G.started=0;G.gpu=2;G.msg_t=0;
 __asm__ volatile("move.w #0x2000,%sr");last=IO(6);
 while(1){
  u16 now,n,k,d,hit;__asm__ volatile("stop #0x2000");now=IO(6);n=now-last;if(!n)continue;last=now;if(n>6)n=6;
  d=IO(14)&255;k=IO(8)&~(d&0xf8);stick_=k;  /* pages also give 4-8 the low bits of the SOUND demo */
  hit=k&~before;before=k;
  {u16 h=d&~digits;digits=d;for(i=0;i<8;i++)if(h&1<<i)quick(i);}
  while(n--){tick(k,hit);hit=0;sound_tick();}
  picture();card(0x2d);
 }
}
