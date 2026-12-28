/* MD.js ULTRA for the Amiga 500: dual playfield, copper, blitter lines and scroller, sprites, four Paula voices. GPL-3.0-only. */
#include "common.h"
#define R(a) (*(volatile u16*)(0xdff000+(a)))
#define P(a) (*(volatile u32*)(0xdff000+(a)))
#define W 44
#define PF1 ((u8*)0x50000) /* three planes of 44x256 */
#define PF2 ((u8*)0x5a000) /* three buffers of 44x256 */
#define COP ((u16*)0x64000)
#define SPR ((u16*)0x68000)
#define PLANE (W*256L)
static u16 *copper_colours,frame;
static void blit_wait(void){(void)R(2);while(R(2)&0x4000);}
static void line(u8 *p,s16 x1,s16 y1,s16 x2,s16 y2){
 s16 dx,dy,big,small,t;u16 code;
 if(y1>y2){t=x1;x1=x2;x2=t;t=y1;y1=y2;y2=t;}
 if(y1<0||y2>255||x1<0||x2<0||x1>335||x2>335)return;
 dx=x2-x1;dy=y2-y1;code=0x01;if(dx<0){dx=-dx;code=0x09;}
 if(dx>=dy){code=code==1?0x11:0x15;big=dx;small=dy;}else{big=dy;small=dx;}
 p+=MUL(y1,W)+((x1>>3)&~1);blit_wait();
 R(0x40)=(x1&15)<<12|0x0bca;R(0x42)=code|(2*small-big<0?0x40:0);R(0x44)=R(0x46)=0xffff;
 R(0x60)=R(0x66)=W;R(0x62)=4*small;R(0x64)=4*(small-big);P(0x50)=(u16)(4*small-2*big);P(0x48)=P(0x54)=(u32)p;R(0x74)=0x8000;R(0x72)=0xffff;
 R(0x58)=(big+1)<<6|2;
}
static void clear_rows(u8 *p,u16 rows){blit_wait();R(0x40)=0x0100;R(0x42)=0;R(0x66)=0;P(0x54)=(u32)p;R(0x58)=rows<<6|(W/2);}
static u16 *cm(u16 *c,u16 r,u16 v){*c++=r;*c++=v;return c;}
static u16 *cp(u16 *c,u16 r,u32 v){c=cm(c,r,v>>16);return cm(c,r+2,v);}
static u16 *plane_slots;
static void build(void){
 u16 *c=COP;int i;static const u16 pal[8]={0x001,0xfff,0x8ef,0x4bf,0x28d,0x15a,0xfd4,0xf0f};
 for(i=0;i<8;i++)c=cp(c,0x120+i*4,(u32)(SPR+i*512L));
 c=cm(c,0x100,0x5600);c=cm(c,0x102,0);c=cm(c,0x104,0);c=cm(c,0x108,W-40);c=cm(c,0x10a,W-40);c=cm(c,0x8e,0x2c81);c=cm(c,0x90,0x2cc1);c=cm(c,0x92,0x38);c=cm(c,0x94,0xd0);
 for(i=0;i<3;i++)c=cp(c,0xe0+i*8,(u32)(PF1+i*PLANE));
 plane_slots=c;c=cp(c,0xe4,0);c=cp(c,0xec,0);
 for(i=1;i<8;i++)c=cm(c,0x180+i*2,pal[i]);
 c=cm(c,0x192,0xf6c);c=cm(c,0x194,0x637);c=cm(c,0x196,0xfad);
 for(i=16;i<32;i++){c=cm(c,0x180+i*2,(i&3)==1?0x89b:(i&3)==2?0x557:0xfff);}
 copper_colours=c;
 for(i=0;i<256;i++){int v=0x2c+i;if(v==256)c=cm(c,0xffdf,0xfffe);c=cm(c,(v&255)<<8|0x07,0xfffe);c=cm(c,0x180,0);c=cm(c,0x18e,0);}
 c=cm(c,0xffff,0xfffe);
}
/* stars: each sprite channel is reused many times down the screen */
static u16 star[4][26];
static void stars(void){
 int s,i;for(s=0;s<4;s++){u16 *p=SPR+s*512L;for(i=0;i<26;i++){u16 y=46+i*9+s*2,x;star[s][i]+=s+1;x=128+mod(star[s][i]>>1,320);p[0]=y<<8|x>>1;p[1]=(y+1)<<8|(y&256?4:0)|((y+1)&256?2:0)|(x&1);p[2]=s>1?0x8000:0;p[3]=s!=1&&s<3?0x8000:0;if(s==0)p[2]=0;p+=4;}p[0]=p[1]=0;}
 for(;s<8;s++)SPR[s*512L]=SPR[s*512L+1]=0;
}
/* --- music --- */
#define WAVES ((s8*)0x6c000)
static void voice(int n,u16 note,u16 vol,u16 wave){
 u32 a=0xa0+n*16;R(0x96)=1<<n;{int k;for(k=0;k<70;k++)(void)R(6);} P(a)=(u32)(WAVES+wave*32);R(a+4)=16;R(a+6)=paula[note];R(a+8)=vol;R(0x96)=0x8200|1<<n;
}
static u16 volume[4];
static void music(void){
 u16 step=quot(frame,6),sub=mod(frame,6),i;
 if(sub==0){
  u8 l=lead[step&63],b=chords[(step>>3&7)*4];
  if(l){volume[0]=48;voice(0,l,48,0);volume[3]=22;voice(3,l+12,22,1);}
  if((step&1)==0){volume[1]=52;voice(1,b,52,2);}
  volume[2]=26;voice(2,chords[(step>>3&7)*4+1+mod(step,3)]+12,26,1);
 }
 for(i=0;i<4;i++){if(volume[i]&&(sub&1))volume[i]-=volume[i]>10?2:1;R(0xa8+i*16)=volume[i];}
}
static u16 text_at,scroll_step;
static void scroller(void){ /* two pixels to the left: blitter in descending mode, whole 44-byte rows */
 u8 *row=PF1+W*234L;int y;
 blit_wait();R(0x40)=0x29f0;R(0x42)=2;R(0x44)=R(0x46)=0xffff;R(0x64)=R(0x66)=0;P(0x50)=P(0x54)=(u32)(row+W*16L-2);R(0x58)=16<<6|(W/2);
 if((++scroll_step&7)==0){
  u8 ch=message[text_at++];const u8 *g;if(!message[text_at])text_at=0;g=font+((ch-32)<<3);blit_wait();
  for(y=0;y<8;y++){u16 v=wide[g[y]];*(u16*)(row+42+y*2*W)=v;*(u16*)(row+42+(y*2+1)*W)=v;}
 }
}
void __attribute__((section(".text.start"))) start(void){
 int i,cur=0;R(0x9a)=0x7fff;R(0x9c)=0x7fff;R(0x96)=0x7fff;
 for(i=0;i<0x12000/4;i++)((u32*)PF1)[i]=0;
 for(i=0;i<128;i++)WAVES[i]=wave[i];
 {const u8 *s=picture;int p,y,x;for(p=0;p<3;p++)for(y=0;y<LOGO_H;y++)for(x=0;x<40;x++)PF1[p*PLANE+(y+18)*W+x]=*s++;}
 {u16 r=7;for(i=0;i<104;i++){r=r*25173+13849;((u16*)star)[i]=r>>1;}}
 build();stars();P(0x80)=(u32)COP;R(0x88)=0;R(0x9e)=0x00ff;R(0x96)=0x83e0;
 for(;;){
  while((R(4)&1)==0||(R(6)>>8)<0x2e);
  while((R(4)&1)&&(R(6)>>8)>=0x2e);
  music();
  {u16 *c=copper_colours;int y;s16 b1=60+(SIN(frame*2)>>3),b2=150+(COS(frame*2+40)>>3);
   u32 back=(u32)(PF2+cur*PLANE),old=(u32)(PF2+((cur+2)%3)*PLANE);plane_slots[1]=back>>16;plane_slots[3]=back;plane_slots[5]=old>>16;plane_slots[7]=old;
   for(y=0;y<256;y++){s16 d;u16 v=sky[y];if(y==256-0x2c)c+=2;d=y-b1;if(d>=0&&d<16)v=bar1[d];d=y-b2;if(d>=0&&d<16)v=bar2[d];c[3]=v;c[5]=rainbow[(y*2+frame*2)&255];c+=6;}
  }
  stars();cur=(cur+1)%3;
  {u8 *p=PF2+cur*PLANE;clear_rows(p,256);cube(frame,160+(SIN(frame)>>2),142+(COS(frame+(frame>>1))>>4),52);for(i=0;i<12;i++)line(p,px[edge[i][0]],py[edge[i][0]],px[edge[i][1]],py[edge[i][1]]);}
  scroller();frame++;
 }
}
