/* STINY: a duel in two rooms for the Amiga 500 with the G3P V2. The 68000 keeps the rules, the cameras and the sound, the card turns bones into
 * pictures and copies them over the painted backgrounds. GPL-3.0-only. */
#include "base.h"
#define R(a) (*(volatile u16*)(0xdff000+(a)))
#define P(a) (*(volatile u32*)(0xdff000+(a)))
#define VIEW0 0x68000L
#define VIEW1 0x70000L
#define PANEL ((u8*)0x78000)                /* four planes of 40 x 55 */
#define COP ((u16*)0x7a800)
#define STORE ((u8*)0xc00000)               /* everything unpacked */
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
static void begin(void){while(pending>=2);ready();B(0x20);B(4);{u32 a=next?VIEW1:VIEW0;W(a);W(a>>16);}}
static void finish(const u16 *p){paint[next]=p;next^=1;ready();B(15);B(0);__asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");}
/* ---- numbers of the picture for the shared part */
#define FX 200
#define FY 200
#define MIDDLE_X 160
#define MIDDLE_Y 100
#define KEY 15
#define PROBE 0x110
#define SQUARE 256
#define SQUEEZE(v)
#define WIDEN(d) d
#define PIXEL_X(x) (x)
#define PIXEL_Y(y) (y)
#define LOGO blit(43,48,14,15)
#define TITLE_ASSETS whole(43,224,40,logo)
#define HINT "JOYSTICK VYBIRA, PALBA ZACINA"
static void health(u8 i);static void panel(u8 r);
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last);n=ticks-last;last=ticks;return n>5?5:n;}
#include "duel.h"
static void health(u8 i){struct fighter *f=F+i;s16 w=f->hp;if(i){bar(184,16,120-w,8,13);bar(304-w,16,w,8,w>36?9:4);}else{bar(16,16,w,8,w>36?9:4);bar(16+w,16,120-w,8,13);}f->shownhp=w;}
static void panel(u8 r){s16 i;wipe();text(2,4,"VYSETROVATEL",10,0);text(28,4,"PRISERA",14,0);bar(14,14,124,12,2);bar(182,14,124,12,2);bar(16,16,120,8,13);bar(184,16,120,8,13);for(i=0;i<2;i++){s16 k;health(i);for(k=0;k<2;k++)bar(i?290-k*14:18+k*14,30,8,5,k<F[i].wins?8:2);}(void)r;}
static void rest_of_card(void){s16 i,k;CONTROL=1;PROFILE=0x12;CONTROL=0x88;ready();B(0x21);B(8);W(160);W(100);W(200);W(500);for(i=0;i<RAMPS;i++)for(k=0;k<8;k++){u8 a=ramps[i][k*2],b=ramps[i][k*2+1];if(!(k&7))ready();material(8+i*8+k,a==b?0:1,a,b,1);}}
void __attribute__((section(".text.start"))) start(void){
 s16 i,r;u8 *d=STORE;R(0x9a)=0x7fff;R(0x9c)=0x7fff;R(0x96)=0x7fff;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);card=*(volatile u8**)0x100;
 memset((void*)VIEW0,0,0x12800);*(u32*)0x7a700=0;paint[0]=paint[1]=black;build_copper();show(0);*(volatile u8*)0xbfe201|=0;*(volatile u8*)0xbfe201&=0x3f;*(volatile u32*)0x6c=(u32)blank;P(0x80)=(u32)COP;R(0x88)=0;
 for(i=0;i<4;i++)R(0xa8+i*16)=0;R(0x9e)=0x00ff;R(0x96)=0x83c0;
 if(!card){centre(14,"TAHLE HRA POTREBUJE",15,0);centre(26,"KARTU G3P V2",10,1);R(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");for(;;);}
 centre(12,"STINY",10,1);bar(80,38,160,6,2);
 for(i=0;i<PACKS;i++){u8 *to=unpack(packs[i].data,packs[i].data+packs[i].size,d);if(i<6)pictures_at[i]=d;else if(i<12)masks_at[i-6]=d;else if(i<14)bodies_at[i-12]=d;else frames_at[i-14]=(s16*)d;d=(u8*)(((u32)to+3)&~3);bar(80,38,(i+1)*160/PACKS,6,10);}
 rest_of_card();shown=1;R(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");load_begin(0);while(!loaded)load_some(100);
 evening();
}
