/* RACE SUB-87 for the Atari ST and STE with the G3P V2 Lite in the cartridge port and 1 MB, made after ../boxer/st.c. The game is in game.h and view.h, rocks in little memory in rocks.h. GPL-3.0-only. */
#include "base.h"
#define SCREEN0 0xe0000L
#define SCREEN1 0xe8000L
#define FRAME 1280                           /* the picture has 160 lines, under it is the panel */
#define IO8(a) (*(volatile u8*)(0xffff0000L+(a)))
#define IO16(a) (*(volatile u16*)(0xffff0000L+(a)))
/* ---- the card: a read is a write */
#define BYTES 0xfa8000L
#define WORDS 0xfb8000L
#define STATUS (*(volatile u8*)0xfa8600L)
#define CONTROL(v) ((void)*(volatile u8*)(0xfa8200L+2*(v)))
static inline void B(u8 v){s16 a=v;a+=a;__asm__ volatile("tst.b (%0,%1.w)"::"a"(BYTES),"d"(a):"cc");}
static inline void W15(s16 v){v+=v;__asm__ volatile("tst.b (%0,%1.w)"::"a"(WORDS),"d"(v):"cc");}
static inline void W(s16 v){if((u16)(v+0x4000)<0x8000)W15(v);else{B(v);B((u16)v>>8);}}
static volatile u8 *card;
static void stop(void){for(;;)IO16(0x8240)=0x700;}
static void ready(void){while(!(STATUS&1))if(STATUS&128)stop();}
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
static void bytes(const u8 *p,u16 n){u32 port=BYTES;u16 d;n--;__asm__ volatile("1: moveq #0,%2\n\tmove.b (%0)+,%2\n\tadd.w %2,%2\n\ttst.b (%3,%2.w)\n\tdbra %1,1b":"+a"(p),"+d"(n),"=&d"(d):"a"(port):"cc","memory");}
static void part(u8 id,u16 at,const u8 *p,u16 n){ready();B(8);B(n+3);B(id);W(at);bytes(p,n);}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;upload(id,w,h);while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;}}
/* bones and places are never far from the middle, their words go in one read; a view may need whole numbers */
static void matrix(u8 op,const s16 *m){s16 i;B(op);B(24);if(op==0x29)for(i=0;i<12;i++)W(*m++);else{u32 port=WORDS;u32 d;__asm__ volatile(".rept 6\n\tmove.l (%0)+,%1\n\tadd.w %1,%1\n\tswap %1\n\tadd.w %1,%1\n\ttst.b (%2,%1.w)\n\tswap %1\n\ttst.b (%2,%1.w)\n\t.endr":"+a"(m),"=&d"(d):"a"(port):"cc","memory");}}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- sound: lead and bass on two voices of the YM2149, shots and drums on the third. Explosions and voices are samples: by DMA on the STE; on the ST by the volume
 * of the third voice, six thousand times in a second by the timer A, shots and drums wait meanwhile */
static volatile u16 ticks;static u8 ste,rank_now,beat,vol[2],lead_on,drum,drum_t,zap_k,zap_t;static const u8 *volatile song_,*volatile song_from,*volatile song_end;
/* number of a register and its value in one instruction, the timer may come at any time */
static inline void ym(u8 r,u8 v){u16 d=r<<8|v;__asm__ volatile("movep.w %0,0(%1)"::"d"(d),"a"(0xffff8800L));}
static void tone(u8 c,u16 p){ym(c*2,p);ym(c*2+1,p>>8);}
static volatile u32 dac_at,dac_end,dac_from;static volatile u16 dac_step;
extern void dac(void);
__asm__(".text\n\t.even\n""dac: move.l %a0,-(%sp)\n\tmove.l dac_at,%a0\n\tmove.b #10,0xffff8800.w\n\tmove.b (%a0),0xffff8802.w\n\tadd.w dac_step,%a0\n\tcmp.l dac_end,%a0\n\tbcc.s 1f\n\tmove.l %a0,dac_at\n\tmove.l (%sp)+,%a0\n\trte\n"
"1:\tmove.l dac_from,%a0\n\tmove.l %a0,dac_at\n\tcmp.w #0,%a0\n\tbne.s 2f\n\tclr.b 0xfffffa19.w\n\tmove.b #10,0xffff8800.w\n\tclr.b 0xffff8802.w\n2:\tmove.l (%sp)+,%a0\n\trte");
static u8 sounding(void){return ste?IO8(0x8901)&1:IO8(0xfa19)&15;}
static const u8 RANKS[]={2,5,4,3,2,3,1,4,9,9,9};
static void sound(u8 n){
 u32 a=(u32)(samples+voices[n].at),e=a+voices[n].size;if(sounding()&&RANKS[n]<rank_now)return;rank_now=RANKS[n];
 if(ste){IO8(0x8901)=0;IO8(0x8903)=a>>16;IO8(0x8905)=a>>8;IO8(0x8907)=a;IO8(0x890f)=e>>16;IO8(0x8911)=e>>8;IO8(0x8913)=e;IO8(0x8921)=0x80|voices[n].rate;IO8(0x8901)=1;return;}
 IO8(0xfa19)=0;ym(7,0xfc);dac_at=a;dac_end=e;dac_from=0;dac_step=1+voices[n].rate;IO8(0xfa1f)=98;IO8(0xfa19)=1;
}
static void zap(u8 k){zap_k=k;zap_t=k==5?14:k==2?6:8;}
static void music(u8 n){song_=0;song_from=songs[n].at;song_end=songs[n].at+songs[n].size;beat=0;vol[0]=vol[1]=0;lead_on=0;drum=0;song_=song_from;}
static void hush(void){song_=0;vol[0]=vol[1]=drum=0;ym(8,0);ym(9,0);}
static void quiet_all(void){hush();}
/* fifty times in a second, a step takes five */
static void third(u8 noise,u16 p,u8 v){if(noise){ym(6,p);ym(7,0xdc);}else{tone(2,p);ym(7,0xf8);}ym(10,v);}
static void tune(void){
 if(song_){if(!beat--){const u8 *p=song_;beat=4;if(p[0]&&p[0]!=255){vol[0]=13;lead_on=1;tone(0,notes[p[0]]);}else if(!p[0]){lead_on=0;if(p[1]){vol[0]=10;tone(0,notes[p[1]]);}}if(p[2]&&p[2]!=255){vol[1]=13;tone(1,notes[p[2]]);}if(p[3]){drum=p[3];drum_t=0;}song_=p+4==song_end?song_from:p+4;}
  else{if(lead_on?vol[0]>10&&beat==2:vol[0]>2)vol[0]-=lead_on?1:2;if(vol[1]>8&&beat==1)vol[1]-=2;}ym(8,vol[0]);ym(9,vol[1]);}
 if(!ste&&sounding()){drum=0;if(zap_t)zap_t--;return;}
 if(zap_t){static const u16 from[]={38,60,18,44,14,30},plus[]={14,10,5,18,2,(u16)-2};u16 p=from[zap_k]+(9-zap_t)*plus[zap_k];third(zap_k>3,p&(zap_k>3?31:4095),zap_t>5?13:zap_t+7);if(!--zap_t)ym(10,0);return;}
 if(drum){u8 t=drum_t++;if(drum==1)third(0,500+t*500,t<5?14-t:0);else if(drum==2)third(1,t?9:16,t<6?13-t:0);else third(1,1,t<(drum==4?5:1)?10-t:0);if(t>6)drum=0;}else ym(10,0);
}
/* ---- picture: two screens. The new address counts from the next blank, only then is the old screen free */
static volatile u8 turning,stick[2],joy_,keys_;static u8 back,waiting;static volatile u8 pause,selected;static const u16 *paint,*volatile paint_next,*volatile paint_now;
#define COLOURS(p) {const u32 *s_=(const u32*)(p);volatile u32 *d_=(volatile u32*)0xffff8240L;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_=*s_;}
static void __attribute__((interrupt)) blank(void){
 if(turning){paint_now=paint_next;turning=0;}COLOURS(paint_now);stick[0]=joy_|keys_;if(pause){ym(8,0);ym(9,0);if(ste||!sounding())ym(10,0);return;}ticks++;tune();
}
/* sticks come as FE or FF and a state; space is fire too, Z guards, F2 changes the view, F3 stops the time */
static void __attribute__((interrupt)) keys(void){
 static u8 expect;while(IO8(0xfc00)&1){u8 v=IO8(0xfc02);if(expect){if(expect==2)joy_=(v&15)|(v&128?16:0);expect=0;}else if(v>=0xfe)expect=v-0xfd;else if(v==0x39)keys_|=16;else if(v==0xb9)keys_&=~16;else if(v==0x2c)keys_|=32;else if(v==0xac)keys_&=~32;else if(v==0x3c)selected=1;else if(v==0x3d)pause^=1;}while(IO8(0xfc04)&1)(void)IO8(0xfc06);
}
extern void copy_lines(const void *from,void *to,u32 more); /* 312 bytes at once, one time more than asked */
__asm__(".text\n\t.even\n""copy_lines: movem.l %d2-%d7/%a2-%a6,-(%sp)\n\tmove.l 48(%sp),%a0\n\tmove.l 52(%sp),%a1\n\tmove.l 56(%sp),-(%sp)\n"
"1:\n\t.set at,0\n\t.rept 6\n\tmovem.l (%a0)+,%d0-%d7/%a2-%a6\n\tmovem.l %d0-%d7/%a2-%a6,at(%a1)\n\t.set at,at+52\n\t.endr\n\tlea 312(%a1),%a1\n\tsubq.w #1,2(%sp)\n\tbpl.s 1b\n\taddq.l #4,%sp\n"
"\tmovem.l (%sp)+,%d2-%d7/%a2-%a6\n\trts");
static void fetch(void){ /* the picture the card has finished comes to the hidden screen while the card may draw the next one */
 u8 s;while(!((s=STATUS)&8))if(s&128)stop();while(turning);{u32 to=(back?SCREEN1:SCREEN0)+FRAME;copy_lines((const void*)0xfa0000L,(void*)to,81);copy_lines((const void*)(0xfa0000L+25288),(void*)(to+25288),0);}CONTROL(4);
 __asm__ volatile("move.w #0x2700,%sr");IO8(0x8203)=back?SCREEN1>>8:SCREEN0>>8;paint_next=paint;turning=1;__asm__ volatile("move.w #0x2300,%sr");back^=1;waiting=0;
}
static void begin(void){if(waiting)fetch();ready();}
static u8 colours_;
static void finish(u8 flash){ready();B(15);B(0);paint=(flash==2?paints2:flash?paints1:paints0)[colours_+(ste?5:0)];waiting=1;}
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last);n=ticks-last;last=ticks;return n>5?5:n;}
static void note(s16 y,const char *s){s16 n=0,x,r;while(s[n])n++;for(x=20-(n>>1);*s;s++,x++)for(r=0;r<8;r++)((u8*)SCREEN0)[mul(y+r,160)+((x>>1)<<3)+(x&1)]=font8[((*s-32)<<3)+r];}
static u8 sticks(void){return stick[0];}
static u8 room_[BIGGEST] __attribute__((aligned(4)));
static void load_sheet(const struct sheet *s){const u8 *p=pictures+s->at,*r;u8 *d=room_,c;s16 n;while((c=*p++)){if(c<128){n=c;do *d++=*p++;while(--n);}else{n=(c&63)+2;r=d-*p++;if(c&64)r-=(u16)*p++<<8;do *d++=*r++;while(--n);}}whole(s->id,s->w,s->h,room_);}
/* ---- the panel under the picture belongs to the processor: a row of forty cells, only what changes is written. Below 9 a cell is a part of a bar, 9 is a boat */
static char cells[40],shown_[40];static u8 inks[40],inked[40];
static void put_cells(u8 x,const char *s,u8 ink){for(;*s&&x<40;s++,x++){cells[x]=*s;inks[x]=ink;}}
static void flush(void){
 static const u8 boat_[8]={0,8,24,126,255,126,0,0};s16 x,y,k;for(x=0;x<40;x++)if(cells[x]!=shown_[x]||inks[x]!=inked[x]){u8 c=cells[x],i=inks[x];u32 at=184L*160+((x>>1)<<3)+(x&1);shown_[x]=c;inked[x]=i;
  for(y=0;y<8;y++,at+=160){u8 g=c>31?font8[((c-32)<<3)+y]:c==9?boat_[y]:y&&y<7?0xff00>>(c-1):0,b=c<9&&(y==0||y==7)?255:0;for(k=0;k<4;k++){u8 v=(i>>k&1?g:0)|(9>>k&1?b:0);((u8*)SCREEN0)[at+k*2]=v;((u8*)SCREEN1)[at+k*2]=v;}}}
}
static void bar(u8 x,u8 n,s16 v,u8 ink){for(;n--;x++,v-=8){cells[x]=1+(v<0?0:v>7?8:v);if(cells[x]==9)cells[x]=8;inks[x]=ink;}}
static void words(const char *s){s16 i,n=0;for(i=0;i<40;i++){cells[i]=' ';inks[i]=0;}while(s[n])n++;put_cells(20-(n>>1),s,10);flush();}
static void status(void);static void race_status(void);
#define PROBE 0x600
#define WIDE_ 1
#define WIDE 320
#define HIGH 160
#define SMALL_
#include "game.h"
#include "view.h"
static void clean(void){s16 i;for(i=0;i<40;i++){cells[i]=' ';inks[i]=0;}}
static void status(void){
 static const char l[]="PSLBRT";char c[3];s16 i;c[2]=0;clean();put_cells(0,digits(score,5),11);put_cells(5,"0",11);for(i=0;i<4&&i<lives;i++){cells[7+i]=9;inks[7+i]=15;}
 for(i=0;i<6;i++)if(lv[i]){c[0]=l[i];c[1]='0'+lv[i];put_cells(12+i*3,c,i==gun?14:10);}if(nova)put_cells(30,"N",clock_&16||nova<2?14:13);bar(32,8,divu(mul(charge,56),100),charge>=70?(clock_&2?11:14):charge>=26?15:10);flush();
}
static void race_status(void){clean();put_cells(0,race.s>=race.rs?"1ST":"2ND",race.s>=race.rs?14:11);put_cells(4,"87",15);bar(6,9,divu(race.s,556),15);put_cells(16,"86",13);bar(18,9,divu(race.rs,556),13);put_cells(28,digits(race.sp>>1,3),11);put_cells(31,"KT",11);bar(34,6,divu(mul(race.turbo,42),120),race.turbo>30?14:13);flush();}
void __attribute__((section(".text.start"))) start(void){
 u32 *jar=*(u32**)0x5a0,i;IO8(0xfa07)=0;IO8(0xfa09)=0;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);for(;jar&&jar[0];jar+=2)if(jar[0]==0x5f4d4348&&jar[1]>>16==1)ste=1;
 memset((void*)SCREEN0,0,32000);memset((void*)SCREEN1,0,32000);IO8(0x8260)=0;IO8(0x8201)=SCREEN0>>16;IO8(0x8203)=0;if(ste)IO8(0x820d)=0;paint_now=paint_next=paint=paints0[ste?5:0];back=1;
 if(!ste)for(i=0;i<sizeof samples;i++)samples[i]=steps[(u8)(samples[i]+128)]; /* sixteen steps of the volume instead of a sample */
 ym(14,7);ym(7,0xf8);ym(8,0);ym(9,0);ym(10,0);*(volatile u32*)0x70=(u32)blank;*(volatile u32*)0x118=(u32)keys;*(volatile u32*)0x134=(u32)dac;IO8(0xfa17)=0x40;IO8(0xfa19)=0;IO8(0xfa1b)=0;IO8(0xfa07)=0x20;IO8(0xfa13)=0x20;IO8(0xfa09)=0x40;IO8(0xfa15)=0x40;
 IO8(0xfc00)=0x96;while(!(IO8(0xfc00)&2));IO8(0xfc02)=0x14;(void)IO8(0xfc02);__asm__ volatile("move.w #0x2300,%sr");
 if(*(volatile u16*)0xfa8602L!=0x5003){note(90,"THIS GAME NEEDS THE CARD G3P V2 LITE");for(;;);}
 CONTROL(1);send_all();evening();
}
