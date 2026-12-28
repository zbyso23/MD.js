/* STINY for the Atari ST and STE with the G3P V2 Lite in the cartridge port. Rules, cameras and fighters are the same as on the Amiga (../amiga/duel.h).
 * The port can only be read, so every command is an address; the card lays the finished picture out like the screen and the 68000 copies it. The card has
 * room for one background, a new camera brings its own. GPL-3.0-only. */
#include "../amiga/base.h"
#define SCREEN0 0xf0000L
#define SCREEN1 0xf8000L
#define STORE ((u8*)0x78000)                 /* everything unpacked */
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
static void material(u8 id,u8 a,u8 b){B(2);B(6);B(id);B(a==b?0:1);B(a);B(b);B(1);B(0);}
static void copy_asset(u8 id,s16 x,s16 y,u8 key){B(9);B(6);B(id);W(x);W(y);B(key);}
static void matrix(u8 op,const s16 *m){s16 i;B(op);B(24);if(op==0x29)for(i=0;i<12;i++)W(*m++);else{u32 port=WORDS;u16 d,n=2;__asm__ volatile("1:\n\t.rept 4\n\tmove.w (%0)+,%2\n\tadd.w %2,%2\n\ttst.b (%3,%2.w)\n\t.endr\n\tdbra %1,1b":"+a"(m),"+d"(n),"=&d"(d):"a"(port):"cc","memory");}}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- a picture of a camera waits in the memory as addresses for the card: fifteen bits of it in every word */
static u16 *packed_at[6];static u8 inside=255,last_bytes[6][16];static u8 room=9;
static u16 *pack(const u8 *s,u16 *d){u32 acc=0;s16 n=0;u16 k=PICTURE;while(k--){acc=acc<<8|*s++;n+=8;if(n>=15){n-=15;*d++=((u16)(acc>>n)<<1)^0x8000;acc&=(1L<<n)-1;}}while(n>0){*d++=((u16)(acc<<(15-n))<<1)^0x8000;n=0;}return d;}
static void middle_of(s16 y){B(0x21);B(8);W(160);W(y);W(200);W(500);}
static void background(u8 c){
 const u16 *p=packed_at[c];u16 at=0;if(inside==c)return;inside=c;ready();middle_of(100-top_of[c]);
 while(at<PICTURE){u16 n=PICTURE-at>240?240:PICTURE-at,k;ready();B(8);B(n+3);B(0);W(at);CONTROL(32);
  if(n==240){k=7;__asm__ volatile("1:\n\t.rept 16\n\tmove.w (%0)+,%%d0\n\ttst.b (%2,%%d0.w)\n\t.endr\n\tdbra %1,1b":"+a"(p),"+d"(k):"a"(WORDS):"d0","cc","memory");}
  else{for(k=n/15;k;k--){u16 j;for(j=0;j<8;j++){s16 v=*p++;__asm__ volatile("tst.b (%0,%1.w)"::"a"(WORDS),"d"(v):"cc");}}CONTROL(64);{const u8 *rest=last_bytes[c];for(k=n%15;k;k--)B(*rest++);}}
  CONTROL(64);at+=n;}
}
static void blit(u8 id,s16 x,s16 y,u8 key){if(id<3){background(room*3+id);ready();id=0;}copy_asset(id,x,y,key);}
/* ---- sound: a music box on two voices of the YM2149; blows and voices are samples on the STE and noise on the ST */
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],playing,ste;static u8 rank_now,left;static s16 pitch,slide;static u16 loud;static u8 fade;
static void ym(u8 r,u8 v){IO8(0x8800)=r;IO8(0x8802)=v;}
static void tone(u8 c,u16 p){ym(c*2,p);ym(c*2+1,p>>8);}
static const struct{u8 rank,length;s16 pitch,slide;u8 loud,fade,mix;}noises[8]={{1,10,0x120,18,11,17,0xdc},{3,13,0x380,56,15,19,0xd8},{3,10,0x200,9,13,21,0xf8},{0,4,0x280,72,7,28,0xdc},{4,28,0x480,45,15,8,0xd8},{2,28,0x5a0,11,12,6,0xd8},{2,18,0x480,34,11,9,0xf8},{4,50,0x7e0,-26,11,3,0xf8}};
static void effect(u8 n,u16 v){
 __asm__ volatile("move.w #0x2700,%sr");(void)v;
 if(ste){if(!(IO8(0x8901)&1)||noises[n].rank>=rank_now){u32 a=(u32)(effects+effect_at[n]),e=(u32)(effects+effect_at[n+1]);rank_now=noises[n].rank;IO8(0x8901)=0;IO8(0x8903)=a>>16;IO8(0x8905)=a>>8;IO8(0x8907)=a;IO8(0x890f)=e>>16;IO8(0x8911)=e>>8;IO8(0x8913)=e;IO8(0x8921)=0x80;IO8(0x8901)=1;}}
 else if(!left||noises[n].rank>=rank_now){rank_now=noises[n].rank;left=noises[n].length;pitch=noises[n].pitch;slide=noises[n].slide;loud=noises[n].loud<<4;fade=noises[n].fade;ym(7,noises[n].mix);}
 __asm__ volatile("move.w #0x2300,%sr");
}
static void music(void){
 if(left){left--;pitch+=slide;tone(2,pitch);ym(6,(pitch>>6)&31);loud=loud>fade?loud-fade:0;ym(10,left?loud>>4:0);}
 if(!playing){if(vol[0]|vol[1]){vol[0]=vol[1]=0;ym(8,0);ym(9,0);}return;}
 if(!beat--){beat=10;if(box[step]){vol[0]=12;tone(0,box[step]);}if(!(step&7)){vol[1]=11;tone(1,deep[step>>3]);}step=(step+1)&127;}
 else{if(!(beat&3)&&vol[0])vol[0]--;if(!(beat&7)&&vol[1]>4)vol[1]--;}
 ym(8,vol[0]);ym(9,vol[1]);
}
/* ---- picture: two screens. The new address counts from the next blank, only then is the old screen free */
static volatile u8 turning,stick[2];static u8 back,waiting,pending;static const u16 *paint,*volatile paint_next,*volatile paint_now;
#define COLOURS(p) {const u32 *s_=(const u32*)(p);volatile u32 *d_=(volatile u32*)0xffff8240L;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_=*s_;}
static void __attribute__((interrupt)) blank(void){
 if(turning){paint_now=paint_next;turning=0;}COLOURS(paint_now);IO8(0xfa1b)=0;IO8(0xfa21)=VIEW;IO8(0xfa1b)=8;ticks++;music();
}
static void __attribute__((interrupt)) lower(void){COLOURS(panel_colours);IO8(0xfa1b)=0;} /* line 160: colours of the panel */
static void __attribute__((interrupt)) keys(void){ /* sticks come as FE or FF and a state */
 static u8 expect;while(IO8(0xfc00)&1){u8 v=IO8(0xfc02);if(expect){stick[expect==2?0:1]=(v&15)|(v&128?16:0);expect=0;}else if(v>=0xfe)expect=v-0xfd;else if(v==0x39)stick[0]|=16;else if(v==0xb9)stick[0]&=~16;}while(IO8(0xfc04)&1)(void)IO8(0xfc06);
}
extern void copy(const void *from,void *to);
__asm__(".text\n\t.even\n""copy: movem.l %d2-%d7/%a2-%a6,-(%sp)\n\tmove.l 48(%sp),%a0\n\tmove.l 52(%sp),%a1\n\tmove.w #81,-(%sp)\n"
"1:\n\t.set at,0\n\t.rept 6\n\tmovem.l (%a0)+,%d0-%d7/%a2-%a6\n\tmovem.l %d0-%d7/%a2-%a6,at(%a1)\n\t.set at,at+52\n\t.endr\n\tlea 312(%a1),%a1\n\tsubq.w #1,(%sp)\n\tbpl.s 1b\n\taddq.l #2,%sp\n" /* 82 x 312 = 25584 */
"\tmovem.l (%a0)+,%d0-%d3\n\tmovem.l %d0-%d3,(%a1)\n\tmovem.l (%sp)+,%d2-%d7/%a2-%a6\n\trts");
static void fetch(void){ /* the picture the card has finished comes to the hidden screen while the card may draw the next one */
 u8 s;while(!((s=STATUS)&8))if(s&128)stop();while(turning);copy((const void*)0xfa0000L,(void*)(back?SCREEN1:SCREEN0));CONTROL(4);
 __asm__ volatile("move.w #0x2700,%sr");IO8(0x8203)=back?SCREEN1>>8:SCREEN0>>8;paint_next=paint;turning=1;__asm__ volatile("move.w #0x2300,%sr");back^=1;waiting=0;
}
static void begin(void){if(waiting)fetch();ready();}
static void finish(const u16 *p){ready();B(15);B(0);paint=p;waiting=1;}
/* ---- panel: forty lines under the picture, the same on both screens */
#define LINE_AT(y) (25600L+mul(y,160))
static s16 low(s16 y,u8 big){y=mul(y-4,28)>>5;return big&&y>24?24:y<0?0:y;}
static void letter(s16 x,s16 y,u8 c,u8 ink,u8 big){const u8 *g=font+((c-32)<<3);s16 r,p,n;for(r=0;r<(big?16:8);r++){u8 v=g[big?r>>1:r];u16 w=0;if(big){s16 b;for(b=0;b<8;b++)if(v>>b&1)w|=3<<b*2;}for(n=0;n<2;n++){u8 *q=(u8*)(n?SCREEN1:SCREEN0)+LINE_AT(y+r);for(p=0;p<4;p++,q+=2){u8 on=ink>>p&1;if(big){q[((x>>1)<<3)+(x&1)]=on?w>>8:0;q[(((x+1)>>1)<<3)+((x+1)&1)]=on?w:0;}else q[((x>>1)<<3)+(x&1)]=on?v:0;}}}}
static void write(s16 x,s16 y,const char *s,u8 ink,u8 big){while(*s){letter(x,y,*s++,ink,big);x+=big?2:1;}}
static void bar(s16 x,s16 y,s16 w,s16 h,u8 c){s16 p,r,k;for(k=0;k<2;k++)for(r=0;r<h;r++)for(p=0;p<4;p++){u8 *q=(u8*)(k?SCREEN1:SCREEN0)+LINE_AT(y+r)+p*2;s16 a=x>>3,i=x&7,n=w;while(n>0){u8 m=0xff>>i,*b=q+((a>>1)<<3)+(a&1);if(n<8-i)m&=0xff<<(8-i-n);if(c>>p&1)*b|=m;else *b&=~m;a++;n-=8-i;i=0;}}}
static void wipe(void){memset((void*)(SCREEN0+25600L),0,6400);memset((void*)(SCREEN1+25600L),0,6400);}
static void centre(s16 y,const char *s,u8 ink,u8 big){s16 n=0;y=low(y,big);bar(0,y,320,big?16:8,0);while(s[n])n++;write(20-(big?n:n>>1),y,s,ink,big);}
/* ---- unpacking and rooms */
static u8 *unpack(const u8 *s,const u8 *e,u8 *d){while(s<e){u16 n=*s++;if(n<128){do*d++=*s++;while(n--);}else{u16 b=*(const volatile u8*)s++;const u8 *q;b=b<<8|*(const volatile u8*)s++;q=d-b;n-=125;while(n--)*d++=*q++;}}return d;}
static u8 *masks_at[6],*bodies_at[2];static s16 *frames_at[2];static u8 load_item,loaded;
#define ITEMS 5
static void load_begin(u8 r){room=r;load_item=0;loaded=0;inside=255;upload(0,320,VIEW);middle_of(80);}
static void load_some(s16 pieces){
 while(!loaded&&pieces>0){
  if(load_item<3){u8 c=room*3+load_item;const struct mask *m=masks+mask_from[c];const u8 *p=masks_at[c];u8 id=3+mask_from[c]-mask_from[room*3];s16 n=mask_from[c+1]-mask_from[c];while(n--){whole(id++,m->w,m->h,p);p+=(m->size+1)&~1;m++;}load_item++;pieces-=16;}
  else{if(load_item<5){whole(40+load_item-3,body_size[load_item-3]*2,1,bodies_at[load_item-3]);load_item++;pieces-=16;}else{whole(42,32,16,shadow);loaded=1;}}
 }
}
/* ---- numbers of the picture for the shared part: 160 lines of the pictures of the Amiga, every camera its own */
#define FX 200
#define FY 200
#define MIDDLE_X 160
#define MIDDLE_Y (100-top_of[room*3+camera_now])
#define SEE_HIGH(c) (top_of[room*3+(c)]-45)
#define SEE_LOW(c) top_of[room*3+(c)]
#define KEY 15
#define PROBE 0x600
#define SQUARE 256
#define SQUEEZE(v)
#define WIDEN(d) d
#define PIXEL_X(x) (x)
#define PIXEL_Y(y) ((y)-top_of[room*3+c]) /* c: the camera in question */
#define LOGO copy_asset(43,48,6,15)
#define TITLE_ASSETS whole(43,224,40,logo)
#define HINT "JOYSTICK VYBIRA, PALBA ZACINA"
static void health(u8 i);static void panel(u8 r);
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last);n=ticks-last;last=ticks;return n>5?5:n;}
#include "../amiga/duel.h"
static void health(u8 i){struct fighter *f=F+i;s16 w=f->hp;if(i){bar(184,12,120-w,6,13);bar(304-w,12,w,6,w>36?9:4);}else{bar(16,12,w,6,w>36?9:4);bar(16+w,12,120-w,6,13);}f->shownhp=w;}
static void panel(u8 r){s16 i;wipe();write(2,2,"VYSETROVATEL",10,0);write(28,2,"PRISERA",14,0);bar(14,11,124,8,2);bar(182,11,124,8,2);bar(16,12,120,6,13);bar(184,12,120,6,13);for(i=0;i<2;i++){s16 k;health(i);for(k=0;k<2;k++)bar(i?290-k*14:18+k*14,20,8,3,k<F[i].wins?8:2);}(void)r;}
void __attribute__((section(".text.start"))) start(void){
 s16 i,k;u8 *d=STORE;u32 *jar=*(u32**)0x5a0;IO8(0xfa07)=0;IO8(0xfa09)=0;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);
 for(;jar&&jar[0];jar+=2)if(jar[0]==0x5f4d4348&&jar[1]>>16==1)ste=1;
 memset((void*)SCREEN0,0,32000);memset((void*)SCREEN1,0,32000);for(i=0;i<16;i++){black[i]=0;if(ste){panel_colours[i]=panel_ste[i];for(k=0;k<6;k++)palettes[k][i]=palettes_ste[k][i];}}
 IO8(0x8260)=0;IO8(0x8201)=SCREEN0>>16;IO8(0x8203)=0;if(ste)IO8(0x820d)=0;paint_now=paint_next=paint=black;back=1;
 ym(14,7);ym(7,0xfc);ym(8,0);ym(9,0);ym(10,0);ym(11,0);
 *(volatile u32*)0x70=(u32)blank;*(volatile u32*)0x120=(u32)lower;*(volatile u32*)0x118=(u32)keys;IO8(0xfa17)=0x40;IO8(0xfa1b)=0;IO8(0xfa07)=1;IO8(0xfa09)=0x40;IO8(0xfa13)=1;IO8(0xfa15)=0x40;
 IO8(0xfc00)=0x96;while(!(IO8(0xfc00)&2));IO8(0xfc02)=0x14;(void)IO8(0xfc02);__asm__ volatile("move.w #0x2300,%sr");
 if(*(volatile u16*)0xfa8602L!=0x5003){centre(8,"TAHLE HRA POTREBUJE",15,0);centre(24,"KARTU G3P V2 LITE",10,1);for(;;);}
 centre(8,"STINY",10,1);bar(80,30,160,5,2);
 for(i=0;i<PACKS;i++){u8 *to;if(i<6){u8 *t=(u8*)(SCREEN1-PICTURE-16);const u8 *q=t+PICTURE/15*15;unpack(packs[i].data,packs[i].data+packs[i].size,t);for(k=0;k<PICTURE%15;k++)last_bytes[i][k]=*q++;packed_at[i]=(u16*)d;to=(u8*)pack(t,(u16*)d);}
  else{to=unpack(packs[i].data,packs[i].data+packs[i].size,d);if(i<12)masks_at[i-6]=d;else if(i<14)bodies_at[i-12]=d;else frames_at[i-14]=(s16*)d;}d=(u8*)(((u32)to+3)&~3);bar(80,30,(i+1)*160/PACKS,5,10);}
 CONTROL(1);for(i=0;i<RAMPS;i++){ready();for(k=0;k<8;k++)material(8+i*8+k,ramps[i][k*2],ramps[i][k*2+1]);}
 playing=1;load_begin(0);while(!loaded)load_some(100);evening();
}
