/* SHADOWS, Case I: The Fourth Shadow, for the Amiga 500 with 1 MB and the G3P V2: the card, the screen, the sound and the sticks. The case itself is in
 * story.h. The drawing of the man and the cameras come from STINY (../amiga). GPL-3.0-only. */
#include "../amiga/base.h"
#define R(a) (*(volatile u16*)(0xdff000+(a)))
#define P(a) (*(volatile u32*)(0xdff000+(a)))
#define VIEW0 0x68000L
#define VIEW1 0x70000L
#define PAGE ((u8*)0x60000)                 /* a document: four planes of 40 x 200 */
#define PANEL ((u8*)0x78000)                /* four planes of 40 x 55 */
#define COP ((u16*)0x7a800)
#define STORE ((u8*)0xc00000)                /* the slow memory: the packed data and what stays unpacked */
#define ROOMBUF ((u8*)0x30000)              /* the pictures and masks of the room he is in */
#define KEY 15
#define PROBE ((volatile u8*)0x110)         /* room, camera, x, z, taken, clues, screen, language, taken (high), health, dog's health, dog */
/* ---- the card */
static volatile u8 *card;
#define STATUS card[0]
#define CONTROL card[4]
#define PROFILE card[6]
#define B(v) (*(volatile u8*)(card+0x20)=(v))
#define W(v) (*(volatile u16*)(card+0x40)=(v))
static void ready(void){while(!(STATUS&1))if(STATUS&128)for(;;)R(0x180)=0xf00;}
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
static void door_tick(void);static u8 opening,extra_from;
static void part(u8 id,u16 at,const u8 *p,u16 n){volatile u32 *q=(volatile u32*)(card+0x20);const u32 *s=(const u32*)p;u16 k=n>>2;ready();B(8);B(n+3);B(id);W(at);while(k--)*q=*s++;p=(const u8*)s;for(k=n&3;k;k--)B(*p++);}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;upload(id,w,h);while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;if(opening&&id<40)door_tick();}}
static void material(u8 id,u8 kind,u8 a,u8 b,u8 scale){B(2);B(6);B(id);B(kind);B(a);B(b);B(scale);B(0);}
static void rect(s16 x,s16 y,u16 w,u16 h,u8 m){B(3);B(9);W(x);W(y);W(w);W(h);B(m);}
static void blit(u8 id,s16 x,s16 y,u8 key){B(9);B(6);B(id);W(x);W(y);B(key);}
static void matrix(u8 op,const s16 *m){volatile u32 *q=(volatile u32*)(card+0x40);const u32 *s=(const u32*)m;B(op);B(24);*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s;}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- picture */
static volatile u16 ticks;static volatile u8 pending,moving,shown;static u8 next;static const u16 *volatile paint[2];static u16 *view_planes,*view_colours;
static u16 *cm(u16 *c,u16 r,u16 v){*c++=r;*c++=v;return c;}
static u16 *cp(u16 *c,u16 r,u32 v){c=cm(c,r,v>>16);return cm(c,r+2,v);}
static void build_copper(void){
 u16 *c=COP;s16 i;for(i=0;i<8;i++)c=cp(c,0x120+i*4,0x7a700);c=cm(c,0x102,0);c=cm(c,0x104,0);c=cm(c,0x108,0);c=cm(c,0x10a,0);c=cm(c,0x8e,0x2c81);c=cm(c,0x90,0x2cc1);c=cm(c,0x92,0x38);c=cm(c,0x94,0xd0);
 c=cm(c,0x2007,0xfffe);view_planes=c;for(i=0;i<4;i++)c=cp(c,0xe0+i*4,VIEW0+i*8000L);view_colours=c;for(i=0;i<16;i++)c=cm(c,0x180+i*2,0);c=cm(c,0x100,0x4200);
 c=cm(c,0xf407,0xfffe);c=cm(c,0x100,0x0200);for(i=0;i<4;i++)c=cp(c,0xe0+i*4,(u32)PANEL+i*2200L);for(i=0;i<16;i++)c=cm(c,0x180+i*2,panel_colours[i]);c=cm(c,0xf507,0xfffe);c=cm(c,0x100,0x4200);c=cm(c,0xffff,0xfffe);
}
static void point_at(u32 a,const u16 *p){s16 i;for(i=0;i<4;i++,a+=8000){view_planes[i*4+1]=a>>16;view_planes[i*4+3]=a;}for(i=0;i<16;i++)view_colours[i*2+1]=p[i];}
static void show(u8 n){point_at(n?VIEW1:VIEW0,paint[n]);}
/* ---- sound */
static u16 step,beat,vol[2],rest[2];static u8 playing,turn;
static void voice(u16 n,const s8 *s,u16 len,u16 per,u16 v){u32 a=0xa0+n*16;s16 k;R(0x96)=1<<n;for(k=0;k<60;k++)(void)R(6);P(a)=(u32)s;R(a+4)=len>>1;R(a+6)=per;R(a+8)=v;R(0x96)=0x8200|1<<n;}
static void effect(u8 n,u16 v){turn^=1;voice(2+turn,effects+effect_at[n],effect_at[n+1]-effect_at[n],EFFECT_RATE-20+rnd(40),v);rest[turn]=divu((u32)(effect_at[n+1]-effect_at[n])*50,EFFECT_HZ)+1;}
static void music(void){
 s16 i;for(i=0;i<2;i++)if(rest[i]&&!--rest[i])R(0x96)=1<<(2+i);if(!playing){R(0xa8)=R(0xb8)=0;return;}
 if(!beat--){beat=10;if(box[step]){vol[0]=22;voice(0,waves,32,box[step],22);}if(!(step&7)){vol[1]=30;voice(1,waves+32,32,deep[step>>3],30);}step=(step+1)&127;}
 if(!(ticks&3)&&vol[0])R(0xa8)=--vol[0];if(!(ticks&7)&&vol[1]>9)R(0xb8)=--vol[1];
}
static volatile u8 stick;static u8 enter_key;
#define CIA(a) (*(volatile u8*)(a))
static void keyboard(void){
 u8 code;if(!(CIA(0xbfed01)&8))return;code=~CIA(0xbfec01);code=code>>1|code<<7;
 CIA(0xbfee01)|=0x40;{u16 k;for(k=0;k<3;k++){u8 line=R(6)>>8;while((u8)(R(6)>>8)==line);}}CIA(0xbfee01)&=~0x40; /* the keyboard is told that the code has arrived */
 if((code&0x7f)==0x44||(code&0x7f)==0x43)enter_key=!(code&0x80);
}
static void __attribute__((interrupt)) blank(void){
 u8 s;R(0x9c)=0x20;R(0x9c)=0x20;ticks++;
 if(card){s=STATUS;if(moving&&s&4){moving=0;show(shown);CONTROL=2;s&=~4;}
  if(s&8&&!moving){shown^=1;CONTROL=4;moving=1;pending--;}}
 {u16 j=R(0x0c);u8 v=(j&2?8:0)|(j&0x200?4:0)|((j^j>>1)&1?2:0)|((j>>8^j>>9)&1?1:0);if(!(*(volatile u8*)0xbfe001&128))v|=16;keyboard();if(enter_key||!(R(0x16)&0x4000))v|=32;stick=v;}
 music();
}
static void begin(void){while(pending>=2);ready();B(0x20);B(4);{u32 a=next?VIEW1:VIEW0;W(a);W(a>>16);}}
static void finish(const u16 *p){paint[next]=p;next^=1;ready();B(15);B(0);__asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");}
static void settle(void){ready();while(pending||moving);}
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last);n=ticks-last;last=ticks;return n>5?5:n;}
/* fire: a press counts when the button goes down; a held button never skips two screens */
static u8 before=48;
static u8 pressed(void){u8 s=stick,p=s&48&&!(before&48);before=s;return p;}
/* ---- text on the panel and on a page */
static u8 lang;
#define S(id) text_of[lang][id]
static void letters(u8 *planes,u16 plane,s16 x,s16 y,const char *s,s16 n,u8 ink,u8 big){ /* x in bytes; big: 16 x 16 */
 while(n--){const u8 *g=font+((*s++-32)<<3);s16 r,p;for(r=0;r<(big?16:8);r++){u8 v=g[big?r>>1:r];u16 w=0;s16 b;if(big)for(b=0;b<8;b++)if(v>>b&1)w|=3<<b*2;for(p=0;p<4;p++){u8 *q=planes+(u32)p*plane+(y+r)*40+x;if(big){q[0]=ink>>p&1?w>>8:0;q[1]=ink>>p&1?w:0;}else q[0]=ink>>p&1?v:0;}}x+=big?2:1;}
}
static void wipe(void){memset(PANEL,0,8800);}
static s16 length(const char *s){s16 n=0;while(s[n]&&s[n]!='|')n++;return n;}
/* lines centred, on the panel from line y */
static void say_at(s16 y,const char *s,u8 ink){for(;;){s16 n=length(s);letters(PANEL,2200,20-(n>>1),y,s,n,ink,0);if(!s[n])return;s+=n+1;y+=12;}}
/* a whole screen of text: the intro on black, a letter on paper */
static void page(const char *s,u8 paper){
 s16 i,y,lines=1;const char *q;settle();memset(PAGE,0,32000);
 for(q=s;*q;q++)if(*q=='|')lines++;y=100-lines*9;
 for(;;){s16 n=length(s);letters(PAGE,8000,paper?2:20-n,y,s,n,1,1);if(!s[n])break;s+=n+1;y+=18;}
 for(i=0;i<16;i++)page_colours[i]=0;page_colours[0]=paper?0xdc9:0;page_colours[1]=paper?0x421:0xcba;
 wipe();point_at((u32)PAGE,page_colours);PROBE[6]=paper?3:1;
}
static void leave_page(void){show(shown);PROBE[6]=0;}
static void wait_press(u16 limit){u16 t=0;while(t<limit){t+=elapsed();if(pressed())break;}effect(2,24);}
/* ---- unpacking and rooms */
static u8 *unpack(const u8 *s,const u8 *e,u8 *d){while(s<e){u16 n=*s++;if(n<128){do*d++=*s++;while(n--);}else{u16 b=*(const volatile u8*)s++;const u8 *q;b=b<<8|*(const volatile u8*)s++;q=d-b;n-=125;while(n--)*d++=*q++;}}return d;}
static u8 *body_at,*extra_at[4];static s16 *frames_at;static s16 depth_row[3];static u8 room,camera;static u16 camera_since;
static u8 *packed_at;
static const u8 *packed(u8 i){return packed_at+(packs[i].data-&__packs_from);}
static u8 *expand(u8 i,u8 *d){const u8 *p=packed(i);u8 *to=unpack(p,p+packs[i].size,d);return (u8*)(((u32)to+3)&~3);}
static void load_room(u8 r){ /* the pictures of the cameras and the masks of the furniture are unpacked and go to the card */
 u8 k,id=3,*d=ROOMBUF;room=r;ready();B(12);B(0);whole(40,body_size*2,1,body_at);whole(42,32,16,shadow);
 if(r){u8 end=r==1?25:r==2?26:r==3?37:48;extra_from=r==1?14:r==2?25:r==3?26:37;whole(41,part_at[end]-part_at[extra_from]<<1,1,extra_at[r-1]);}
 for(k=0;k<ncam[r];k++){u8 c=cam0[r]+k;u8 *pic=d;d=expand(c,d);if(opening)door_tick();whole(k,320,200,pic);}
 for(k=0;k<ncam[r];k++){u8 c=cam0[r]+k;const struct mask *m=masks+mask_from[c];u8 *p=d;s16 n=mask_from[c+1]-mask_from[c];if(n){d=expand(CAMERAS+c,d);if(opening)door_tick();}while(n--){whole(id++,m->w,m->h,p);p+=(m->size+1)&~1;m++;}}
}
/* what the shared story asks of the screen */
#define panel_text(...) letters(PANEL,2200,__VA_ARGS__)
#define page_text(...) letters(PAGE,8000,__VA_ARGS__)
#define page_clear() memset(PAGE,0,32000)
#define page_show() point_at((u32)PAGE,page_colours)
#define CLEAR_FIGHT_LINE(p,y) for(p=0;p<4;p++)for(y=30;y<39;y++)memset(PANEL+mul(p,2200)+y*40,0,40)
#define CLEAR_BARS(i) for(i=0;i<4;i++)memset(PANEL+mul(i,2200)+14*40,0,8*40)
#define MIDDLE_Y(c) 100          /* the picture is the whole height of the camera */
#define MIDDLE_LOW 196
#include "story.h"
static void rest_of_card(void){s16 i,k;CONTROL=1;PROFILE=0x12;CONTROL=0x88;ready();B(0x21);B(8);W(160);W(100);W(200);W(500);for(i=0;i<RAMPS;i++)for(k=0;k<8;k++){u8 a=ramps[i][k*2],b=ramps[i][k*2+1];if(!(k&7))ready();material(8+i*8+k,a==b?0:1,a,b,1);}material(7,0,10,10,1);}
void __attribute__((section(".text.start"))) start(void){
 s16 i;u8 *d=STORE;R(0x9a)=0x7fff;R(0x9c)=0x7fff;R(0x96)=0x7fff;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);card=*(volatile u8**)0x100;
 memset(PANEL,0,0x2800);
 {u32 n=&__packs_to-&__packs_from;u8 *to;packed_at=d;memcpy(d,&__packs_from,n);d+=(n+3)&~3;body_at=d;d=expand(2*CAMERAS,d);for(i=0;i<4;i++){extra_at[i]=d;d=expand(2*CAMERAS+1+i,d);}frames_at=(s16*)d;to=expand(2*CAMERAS+5,d);(void)to;}
 memset((void*)VIEW0,0,0x10000);*(u32*)0x7a700=0;paint[0]=paint[1]=black;build_copper();show(0);*(volatile u8*)0xbfe201&=0x3f;*(volatile u32*)0x6c=(u32)blank;R(0x34)=0xff00;P(0x80)=(u32)COP;R(0x88)=0;
 for(i=0;i<4;i++)R(0xa8+i*16)=0;R(0x9e)=0x00ff;R(0x96)=0x83c0;
 if(!card){say_at(14,"SHADOWS NEEDS THE G3P V2 CARD",1);R(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");for(;;);}
  rest_of_card();shown=1;R(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");
 evening();
}
