/* SHADOWS for the Atari ST and STE with 1 MB and the G3P V2 Lite in the cartridge port: the card, the screens, the sound and the stick. The case itself
 * is ../story.h, the same as on the Amiga. The port and the sound come from STINY (../../st). GPL-3.0-only. */
#include "../../amiga/base.h"
#define SCREEN0 0xf0000L
#define SCREEN1 0xf8000L
#define PAGE ((u8*)0xe8000L)                 /* a document: the third screen */
#define KEY 15
#define PROBE ((volatile u8*)0x600)
#define IO8(a) (*(volatile u8*)(0xffff0000L+(a)))
#define IO16(a) (*(volatile u16*)(0xffff0000L+(a)))
extern u8 __bss_to;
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
static void door_tick(void);static u8 opening,extra_from;
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
static void bytes(const u8 *p,u16 n){u32 port=BYTES;u16 d;n--;__asm__ volatile("1: moveq #0,%2\n\tmove.b (%0)+,%2\n\tadd.w %2,%2\n\ttst.b (%3,%2.w)\n\tdbra %1,1b":"+a"(p),"+d"(n),"=&d"(d):"a"(port):"cc","memory");}
static void part(u8 id,u16 at,const u8 *p,u16 n){ready();B(8);B(n+3);B(id);W(at);bytes(p,n);}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;upload(id,w,h);while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;if(opening&&id<40)door_tick();}}
static void material(u8 id,u8 a,u8 b){B(2);B(6);B(id);B(a==b?0:1);B(a);B(b);B(1);B(0);}
static void copy_asset(u8 id,s16 x,s16 y,u8 key){B(9);B(6);B(id);W(x);W(y);B(key);}
static void matrix(u8 op,const s16 *m){s16 i;B(op);B(24);if(op==0x29)for(i=0;i<12;i++)W(*m++);else{u32 port=WORDS;u16 d,n=2;__asm__ volatile("1:\n\t.rept 4\n\tmove.w (%0)+,%2\n\tadd.w %2,%2\n\ttst.b (%3,%2.w)\n\t.endr\n\tdbra %1,1b":"+a"(m),"+d"(n),"=&d"(d):"a"(port):"cc","memory");}}
static void clear(u8 c){B(1);B(1);B(c);}
static void rect(s16 x,s16 y,u16 w,u16 h,u8 m){B(3);B(9);W(x);W(y);W(w);W(h);B(m);}
/* ---- a picture of a camera waits in the memory as addresses for the card: fifteen bits of it in every word */
static u16 *packed_at[CAMERAS];static u8 inside=255,last_bytes[CAMERAS][16];static u8 room,camera;static u16 camera_since;
static u16 *pack(const u8 *s,u16 *d){u32 acc=0;s16 n=0;u16 k=PICTURE;while(k--){acc=acc<<8|*s++;n+=8;if(n>=15){n-=15;*d++=((u16)(acc>>n)<<1)^0x8000;acc&=(1L<<n)-1;}}while(n>0){*d++=((u16)(acc<<(15-n))<<1)^0x8000;n=0;}return d;}
static void middle_of(s16 y){B(0x21);B(8);W(160);W(y);W(200);W(500);}
static void background(u8 c){
 const u16 *p=packed_at[c];u16 at=0;if(inside==c)return;inside=c;ready();middle_of(100-top_of[c]);
 while(at<PICTURE){u16 n=PICTURE-at>240?240:PICTURE-at,k;ready();B(8);B(n+3);B(0);W(at);CONTROL(32);
  if(n==240){k=7;__asm__ volatile("1:\n\t.rept 16\n\tmove.w (%0)+,%%d0\n\ttst.b (%2,%%d0.w)\n\t.endr\n\tdbra %1,1b":"+a"(p),"+d"(k):"a"(WORDS):"d0","cc","memory");}
  else{for(k=n/15;k;k--){u16 j;for(j=0;j<8;j++){s16 v=*p++;__asm__ volatile("tst.b (%0,%1.w)"::"a"(WORDS),"d"(v):"cc");}}CONTROL(64);{const u8 *rest=last_bytes[c];for(k=n%15;k;k--)B(*rest++);}}
  CONTROL(64);at+=n;}
}
static void blit(u8 id,s16 x,s16 y,u8 key){if(id<3){background(cam0[room]+id);ready();id=0;}copy_asset(id,x,y,key);}
/* ---- sound: a music box on two voices of the YM2149; blows and voices are samples on the STE and noise on the ST */
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],playing,ste;static u8 rank_now,left;static s16 pitch,bend;static u16 loud;static u8 fade;
static void ym(u8 r,u8 v){IO8(0x8800)=r;IO8(0x8802)=v;}
static void tone(u8 c,u16 p){ym(c*2,p);ym(c*2+1,p>>8);}
static const struct{u8 rank,length;s16 pitch,slide;u8 loud,fade,mix;}noises[8]={{1,10,0x120,18,11,17,0xdc},{3,13,0x380,56,15,19,0xd8},{3,10,0x200,9,13,21,0xf8},{0,4,0x280,72,7,28,0xdc},{4,28,0x480,45,15,8,0xd8},{2,28,0x5a0,11,12,6,0xd8},{2,18,0x480,34,11,9,0xf8},{4,50,0x7e0,-26,11,3,0xf8}};
static void effect(u8 n,u16 v){
 __asm__ volatile("move.w #0x2700,%sr");(void)v;
 if(ste){if(!(IO8(0x8901)&1)||noises[n].rank>=rank_now){u32 a=(u32)(effects+effect_at[n]),e=(u32)(effects+effect_at[n+1]);rank_now=noises[n].rank;IO8(0x8901)=0;IO8(0x8903)=a>>16;IO8(0x8905)=a>>8;IO8(0x8907)=a;IO8(0x890f)=e>>16;IO8(0x8911)=e>>8;IO8(0x8913)=e;IO8(0x8921)=0x80;IO8(0x8901)=1;}}
 else if(!left||noises[n].rank>=rank_now){rank_now=noises[n].rank;left=noises[n].length;pitch=noises[n].pitch;bend=noises[n].slide;loud=noises[n].loud<<4;fade=noises[n].fade;ym(7,noises[n].mix);}
 __asm__ volatile("move.w #0x2300,%sr");
}
static void music(void){
 if(left){left--;pitch+=bend;tone(2,pitch);ym(6,(pitch>>6)&31);loud=loud>fade?loud-fade:0;ym(10,left?loud>>4:0);}
 if(!playing){if(vol[0]|vol[1]){vol[0]=vol[1]=0;ym(8,0);ym(9,0);}return;}
 if(!beat--){beat=10;if(box[step]){vol[0]=12;tone(0,box[step]);}if(!(step&7)){vol[1]=11;tone(1,deep[step>>3]);}step=(step+1)&127;}
 else{if(!(beat&3)&&vol[0])vol[0]--;if(!(beat&7)&&vol[1]>4)vol[1]--;}
 ym(8,vol[0]);ym(9,vol[1]);
}
/* ---- picture: two screens and a page. The new address counts from the next blank, only then is the old screen free */
static volatile u8 turning,stick,full;static u8 back,waiting,onpage;static const u16 *paint,*volatile paint_next,*volatile paint_now;
static u16 shades[3][16] __attribute__((aligned(4))),panel_now[16] __attribute__((aligned(4)));static u8 shade_at;
/* the case counts its colours in twelve bits; three a gun on the ST, four on the STE with the lowest one on the top */
static void colours(const u16 *from,u16 *to){s16 i;for(i=0;i<16;i++){u16 c=from[i],v=0;s16 k;for(k=8;k>=0;k-=4){u16 q=c>>k&15;v=v<<4|(ste?(q&1)<<3|q>>1:q>>1);}to[i]=v;}}
#define COLOURS(p) {const u32 *s_=(const u32*)(p);volatile u32 *d_=(volatile u32*)0xffff8240L;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_++=*s_++;*d_=*s_;}
static void __attribute__((interrupt)) blank(void){
 if(turning){paint_now=paint_next;turning=0;}COLOURS(paint_now);IO8(0xfa1b)=0;if(!full){IO8(0xfa21)=VIEW;IO8(0xfa1b)=8;}ticks++;music();
}
static void __attribute__((interrupt)) lower(void){COLOURS(panel_now);IO8(0xfa1b)=0;} /* line 160: colours of the panel */
static void __attribute__((interrupt)) keys(void){ /* the stick comes as FF and a state; Return and Enter are the second button */
 static u8 expect,enter,fire,held;while(IO8(0xfc00)&1){u8 v=IO8(0xfc02);if(expect){if(expect==3){fire=(v&128?16:0);held=v&15;}expect=0;}else if(v>=0xfe)expect=v-0xfd+1;
  else if((v&0x7f)==0x1c||(v&0x7f)==0x72)enter=v&128?0:32;else if((v&0x7f)==0x39)stick=v&128?stick&~16:stick|16;}
 stick=held|fire|enter|(stick&16&&!fire?0:0);while(IO8(0xfc04)&1)(void)IO8(0xfc06);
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
static void finish(const u16 *p){ready();B(15);B(0);while(turning);shade_at=shade_at==2?0:shade_at+1;colours(p,shades[shade_at]);paint=shades[shade_at];waiting=1;}
static void settle(void){if(waiting)fetch();ready();while(turning);}
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last);n=ticks-last;last=ticks;return n>5?5:n;}
/* fire: a press counts when the button goes down; a held button never skips two screens */
static u8 before=48;
static u8 pressed(void){u8 s=stick,p=s&48&&!(before&48);before=s;return p;}
/* ---- text. The panel is forty lines under the picture, on both screens; over a page it is the foot of the page. The case counts on a panel of
 * fifty lines, so the lines move closer. */
static u8 lang;
#define S(id) text_of[lang][id]
static void glyphs(u8 *screen,s16 x,s16 y,const char *s,s16 n,u8 ink,u8 big,s16 end){ /* x in bytes of forty; big: 16 x 16 */
 while(n--){const u8 *g=font+((*s++-32)<<3);s16 r,p;for(r=0;r<(big?16:8)&&y+r<end;r++){u8 v=g[big?r>>1:r];u16 w=0;s16 b;u8 *q=screen+mul(y+r,160);if(big)for(b=0;b<8;b++)if(v>>b&1)w|=3<<b*2;
   for(p=0;p<4;p++,q+=2){u8 on=ink>>p&1;q[((x>>1)<<3)+(x&1)]=on?(big?w>>8:v):0;if(big)q[(((x+1)>>1)<<3)+((x+1)&1)]=on?w:0;}}x+=big?2:1;}
}
static void panel_text(s16 x,s16 y,const char *s,s16 n,u8 ink,u8 big){y=mul(y,4)>>2;y=divu(mul(y,4),5);
 if(onpage)glyphs(PAGE+25600L,x,y,s,n,ink,big,40);else{glyphs((u8*)SCREEN0+25600L,x,y,s,n,ink,big,40);glyphs((u8*)SCREEN1+25600L,x,y,s,n,ink,big,40);}}
static void panel_clear(s16 y,s16 h){if(onpage)memset(PAGE+25600L+mul(y,160),0,mul(h,160));else{memset((u8*)SCREEN0+25600L+mul(y,160),0,mul(h,160));memset((u8*)SCREEN1+25600L+mul(y,160),0,mul(h,160));}}
#define page_text(x,y,s,n,ink,big) glyphs(PAGE,x,y,s,n,ink,big,200)
static void wipe(void){panel_clear(0,40);}
static s16 length(const char *s){s16 n=0;while(s[n]&&s[n]!='|')n++;return n;}
static void say_at(s16 y,const char *s,u8 ink){for(;;){s16 n=length(s);panel_text(20-(n>>1),y,s,n,ink,0);if(!s[n])return;s+=n+1;y+=12;}}
/* the page takes the whole screen: no split, its own colours */
static void page_show(void){while(turning);colours(page_colours,shades[0]);if(!page_colours[0])shades[0][10]=panel_now[10]; /* the help at the foot of a dark page */shade_at=0;__asm__ volatile("move.w #0x2700,%sr");full=1;IO8(0x8201)=(u32)PAGE>>16;IO8(0x8203)=(u32)PAGE>>8;paint_next=shades[0];turning=1;__asm__ volatile("move.w #0x2300,%sr");}
static void page_clear(void){onpage=1;memset(PAGE,0,32000);}
static void leave_page(void){u32 a=back?SCREEN0:SCREEN1;while(turning);__asm__ volatile("move.w #0x2700,%sr");full=0;onpage=0;IO8(0x8201)=a>>16;IO8(0x8203)=a>>8;paint_next=paint;turning=1;__asm__ volatile("move.w #0x2300,%sr");PROBE[6]=0;}
/* a whole screen of text: the intro on black, a letter on paper */
static void page(const char *s,u8 paper){
 s16 i,y,lines=1;const char *q;settle();page_clear();
 for(q=s;*q;q++)if(*q=='|')lines++;y=100-lines*9;
 for(;;){s16 n=length(s);page_text(paper?2:20-n,y,s,n,1,1);if(!s[n])break;s+=n+1;y+=18;}
 for(i=0;i<16;i++)page_colours[i]=0;page_colours[0]=paper?0xdc9:0;page_colours[1]=paper?0x421:0xcba;
 wipe();page_show();PROBE[6]=paper?3:1;
}
static void wait_press(u16 limit){u16 t=0;while(t<limit){t+=elapsed();if(pressed())break;}effect(2,24);}
/* ---- unpacking and rooms */
static u8 *unpack(const u8 *s,const u8 *e,u8 *d){while(s<e){u16 n=*s++;if(n<128){do*d++=*s++;while(n--);}else{u16 b=*(const volatile u8*)s++;const u8 *q;b=b<<8|*(const volatile u8*)s++;q=d-b;n-=125;while(n--)*d++=*q++;}}return d;}
static u8 *body_at,*extra_at[4],*roombuf;static s16 *frames_at;static s16 depth_row[3];
static const u8 *packed(u8 i){return packs[i].data;}
static u8 *expand(u8 i,u8 *d){const u8 *p=packed(i);u8 *to=unpack(p,p+packs[i].size,d);return (u8*)(((u32)to+3)&~3);}
static void load_room(u8 r){ /* the body and the masks go to the card; the pictures wait packed for the port, the card holds one at a time */
 u8 k,id=3,*d=roombuf;room=r;inside=255;ready();B(12);B(0);upload(0,320,VIEW);whole(40,body_size*2,1,body_at);whole(42,32,16,shadow);middle_of(80);
 if(r){u8 end=r==1?25:r==2?26:r==3?37:48;extra_from=r==1?14:r==2?25:r==3?26:37;whole(41,part_at[end]-part_at[extra_from]<<1,1,extra_at[r-1]);}
 for(k=0;k<ncam[r];k++){u8 c=cam0[r]+k,*t=d+PICTURE+64;const u8 *q=t+PICTURE/15*15;s16 i;expand(c,t);if(opening)door_tick();for(i=0;i<PICTURE%15;i++)last_bytes[c][i]=*q++;packed_at[c]=(u16*)d;d=(u8*)(((u32)pack(t,(u16*)d)+3)&~3);if(opening)door_tick();}
 for(k=0;k<ncam[r];k++){u8 c=cam0[r]+k;const struct mask *m=masks+mask_from[c];u8 *p=d;s16 n=mask_from[c+1]-mask_from[c];if(n){expand(CAMERAS+c,d);if(opening)door_tick();}while(n--){whole(id++,m->w,m->h,p);p+=(m->size+1)&~1;m++;}}
}
#define CLEAR_FIGHT_LINE(p,y) panel_clear(24,9)
#define CLEAR_BARS(i) panel_clear(11,8)
#define MIDDLE_Y(c) (100-top_of[c])
#define MIDDLE_LOW (VIEW-4)
#include "../story.h"
/* ---- start: the card, the screens, the interrupts, then the evening */
void __attribute__((section(".text.start"))) start(void){
 s16 i,k;u8 *d;u32 *jar=*(u32**)0x5a0;IO8(0xfa07)=0;IO8(0xfa09)=0;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);
 for(;jar&&jar[0];jar+=2)if(jar[0]==0x5f4d4348&&jar[1]>>16==1)ste=1;
 memset((void*)SCREEN0,0,32000);memset((void*)SCREEN1,0,32000);colours(panel_colours,panel_now);
 IO8(0x8260)=0;IO8(0x8201)=SCREEN0>>16;IO8(0x8203)=0;if(ste)IO8(0x820d)=0;paint_now=paint_next=paint=black;back=1;
 ym(14,7);ym(7,0xfc);ym(8,0);ym(9,0);ym(10,0);ym(11,0);
 *(volatile u32*)0x70=(u32)blank;*(volatile u32*)0x120=(u32)lower;*(volatile u32*)0x118=(u32)keys;IO8(0xfa17)=0x40;IO8(0xfa1b)=0;IO8(0xfa07)=1;IO8(0xfa09)=0x40;IO8(0xfa13)=1;IO8(0xfa15)=0x40;
 IO8(0xfc00)=0x96;while(!(IO8(0xfc00)&2));IO8(0xfc02)=0x14;(void)IO8(0xfc02);__asm__ volatile("move.w #0x2300,%sr");
 if(*(volatile u16*)0xfa8602L!=0x5003){say_at(14,"SHADOWS NEEDS THE G3P V2 LITE CARD",1);for(;;);}
 d=(u8*)(((u32)&__bss_to+3)&~3);body_at=d;d=expand(2*CAMERAS,d);for(i=0;i<4;i++){extra_at[i]=d;d=expand(2*CAMERAS+1+i,d);}frames_at=(s16*)d;roombuf=expand(2*CAMERAS+5,d);
 CONTROL(1);for(i=0;i<RAMPS;i++){ready();for(k=0;k<8;k++)material(8+i*8+k,ramps[i][k*2],ramps[i][k*2+1]);}material(7,10,10);
 evening();
}
