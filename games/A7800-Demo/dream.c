/* MD.js ULTRA for the Atari 7800 Dream, the 68000 side of the demo. GPL-3.0-only. */
#include "engine.h"
static const struct model models[]={{TORUS_P,TORUS_F,torus_at,torus_face,torus_normal},{GEM_P,GEM_F,gem_at,gem_face,gem_normal},{STAR_P,STAR_F,star_at,star_face,star_normal}};
static void balls(u16 t){
 s16 i;sprites_begin();for(i=0;i<20;i++){u8 a=i*13+t*2;s16 r=60+(SIN(t+i*9)>>4);sprite(74+(MUL(SIN(a+64),r+10)>>8),88+(MUL(SIN(a+i*29),84)>>8),0,3,4+i%3);}sprites_end();
}
int main(void){
 s16 i,textat=0,fine=0;u16 last=0,pictures=0,second=0,busy=0,which=0,since=0;u16 model=0;
 setup();put(stats,"68000 000%   OBLOHU MALUJE 6502   00 FPS");colours(palettes[0],0,32);first();
 for(;;){
  u16 t=frames,from=clock2(),used,z;s16 k;
  begin();
  since=t-which;if(since>=700){which=t;since=0;model=(model+1)%3;colours(palettes[model],0,16);}
  z=since<64?1100-since*12:since>640?332+(since-640)*13:332;
  solid(&models[model],t,t*3>>1,t>>1,z,80+(SIN(t)>>4),96+(SIN(t*3>>1)>>5));
  balls(t);
  /* text moves by two points a frame, whatever the drawing speed */
  fine+=t-last;last=t;while(fine>=4){fine-=4;textat++;if(textat>=sizeof(message)-44)textat=0;}for(k=0;k<42;k++)scroller[k]=message[textat+k];
  {u8 *q=LISTS+0x1f10;q[4]=-fine;q[9]=84-fine;}
  pictures++;used=clock2()-from;busy+=used;
  if(t-second>=60){u16 n=t-second;digits(stats+6,busy/(n*131/100)>100?100:busy/(n*131/100));{u16 f=(pictures*60+n/2)/n;stats[34]=glyph('0'+f/10);stats[35]=glyph('0'+f%10);}pictures=0;busy=0;second=t;}
  show();
 }
}
