/* MD.js ULTRA for the Atari ST and STE: Timer B rasters, YM2149 tune, CPU cube and scroller; the STE adds DMA drums. GPL-3.0-only. */
#include "common.h"
#define B(a) (*(volatile u8*)(a))
#define H(a) (*(volatile u16*)(a))
#define L(a) (*(volatile u32*)(a))
#define S0 0x60000L
#define S1 0x68000L
#define CUBE_Y 84
#define CUBE_H 92
static volatile u16 vbl,raster;static u16 frame,ste;static const u16 *raster_colours;static u16 shades[200];
static void __attribute__((interrupt_handler)) on_vbl(void){vbl++;raster=0;H(0xffff8240)=shades[0];}
static void __attribute__((interrupt_handler)) on_line(void){u16 r=++raster;H(0xffff8240)=shades[r];H(0xffff824e)=raster_colours[(r+r)&255];B(0xfffffa0f)=0xfe;}
static void psg(u8 r,u8 v){B(0xffff8800)=r;B(0xffff8802)=v;}
static u16 vol[3];
static void tone(int n,u8 note,u16 v){u16 p=ym[note];psg(n*2,p);psg(n*2+1,p>>8);vol[n]=v;}
static void drum(void){u32 a=(u32)noise,b=a+NOISE;B(0xffff8901)=0;B(0xffff8903)=a>>16;B(0xffff8905)=a>>8;B(0xffff8907)=a;B(0xffff890f)=b>>16;B(0xffff8911)=b>>8;B(0xffff8913)=b;B(0xffff8921)=0x81;B(0xffff8901)=1;}
static void music(void){
 u16 step=quot(frame,6),sub=mod(frame,6),i;
 if(sub==0){u8 l=lead[step&63];if(l)tone(0,l,13);if((step&1)==0)tone(1,chords[(step>>3&7)*4],13);tone(2,chords[(step>>3&7)*4+1+mod(step,3)]+12,10);
  if((step&3)==2){if(ste)drum();else{psg(6,8);psg(7,0x18);}}}
 if(sub==2)psg(7,0x38);
 for(i=0;i<3;i++){psg(8+i,vol[i]);if(sub&1&&vol[i])vol[i]--;}
}
static u16 mask[16];
static void line(u8 *s,s16 x1,s16 y1,s16 x2,s16 y2){ /* third plane, Bresenham */
 s16 dx=x2-x1,dy=y2-y1,sx=1,e;u16 *p;s16 n,step=160;u16 m;
 if(dy<0){s16 t=x1;x1=x2;x2=t;t=y1;y1=y2;y2=t;dx=-dx;dy=-dy;}
 if(dx<0){dx=-dx;sx=-1;}
 if(y1<CUBE_Y||y2>=CUBE_Y+CUBE_H)return;
 p=(u16*)(s+MUL(y1,160)+((x1>>4)<<3)+6);m=0x8000>>(x1&15);
 if(dx>=dy){e=dx>>1;for(n=dx;n>=0;n--){*p|=m;if(sx>0){m>>=1;if(!m){m=0x8000;p+=4;}}else{m<<=1;if(!m){m=1;p-=4;}}if((e-=dy)<0){e+=dx;p+=step/2;}}}
 else{e=dy>>1;for(n=dy;n>=0;n--){*p|=m;p+=step/2;if((e-=dx)<0){e+=dy;if(sx>0){m>>=1;if(!m){m=0x8000;p+=4;}}else{m<<=1;if(!m){m=1;p-=4;}}}}}
}
static void wipe(u8 *s){int y;for(y=0;y<CUBE_H;y++){u16 *p=(u16*)(s+MUL(y+CUBE_Y,160)+6+5*8);int x;for(x=0;x<10;x++){*p=0;p+=4;}}}
static u16 strip[16][21];static u16 text_at,scroll_step;
static void scroller(u8 *s){
 int y,x;if((scroll_step++&7)==0){u8 ch=message[text_at++];const u8 *g=font+((ch-32)<<3);if(!message[text_at])text_at=0;for(y=0;y<8;y++)strip[y*2][20]=strip[y*2+1][20]=wide[g[y]];}
 for(y=0;y<16;y++){u16 *q=strip[y]+20,c=0,*p;for(x=20;x>=0;x--){u16 v=*q;*q--=v<<2|c;c=v>>14;}q=strip[y];p=(u16*)(s+MUL(y+180,160));for(x=0;x<20;x++){*p=*q++;p+=4;}}
}
void __attribute__((section(".text.start"))) start(void){
 int i,y,x,p;u8 *back=(u8*)S1,*front=(u8*)S0;static const u16 pal[16]={0,0x777,0x467,0x257,0x146,0x025,0x762,0x707,0x747,0x777,0x767,0x757,0x746,0x735,0x764,0x770};
 __asm__ volatile("move.w #0x2700,%sr");
 {u32 c=L(0x5a0);if(c){u32 *j=(u32*)c;for(;*j;j+=2)if(*j==0x5f4d4348&&(j[1]>>16)==1)ste=1;}}
 for(i=0;i<0x10000/4;i++)((u32*)S0)[i]=0;
 for(i=0;i<2;i++){const u8 *q=picture;u8 *s=i?front:back;for(p=0;p<3;p++)for(y=0;y<LOGO_H;y++){for(x=0;x<40;x++)s[MUL(y+4,160)+((x>>1)<<3)+(p<<1)+(x&1)]=*q++;}}
 /* the letters of ULTRA use colour 7; colour 15 keeps the same rainbow under the cube */
 for(i=0;i<16;i++)H(0xffff8240+i*2)=pal[i];
 for(i=0;i<200;i++)shades[i]=0;
 B(0xffff8260)=0;B(0xffff820a)=2;raster_colours=st_rainbow;
 B(0xfffffa07)=1;B(0xfffffa09)=0;B(0xfffffa13)=1;B(0xfffffa15)=0;B(0xfffffa17)=0x48;B(0xfffffa1b)=0;B(0xfffffa21)=1;L(0x70)=(u32)on_vbl;L(0x120)=(u32)on_line;B(0xfffffa1b)=8;
 for(i=0;i<14;i++)psg(i,0);psg(7,0x38);
 B(0xffff8201)=S0>>16;B(0xffff8203)=S0>>8&255;
 __asm__ volatile("move.w #0x2300,%sr");
 for(;;){
  u16 v=vbl;while(vbl==v);
  raster_colours=st_rainbow+((frame*2)&254);music();
  {s16 b1=70+(SIN(frame*2)>>3),b2=130+(COS(frame*2+40)>>3);for(i=0;i<200;i++)shades[i]=st_sky[i];for(i=0;i<16;i++){shades[b1+i]=st_bar1[i];shades[b2+i]=st_bar2[i];}}
  {u8 *t=front;front=back;back=t;}
  wipe(front);cube(frame,160,CUBE_Y+CUBE_H/2,23);for(i=0;i<12;i++)line(front,px[edge[i][0]],py[edge[i][0]],px[edge[i][1]],py[edge[i][1]]);
  scroller(front);frame++;
  {u32 a=(u32)front;B(0xffff8201)=a>>16;B(0xffff8203)=a>>8;} /* the shifter takes it at the next blank */
 }
}
