/* SHADOWS for the Atari 7800 with Dream and the G3P V2 Lite: a cartridge of 512 KB. The case itself is ../story.h, the same as on the other machines; the
 * screen, the sound and the sticks come from STINY (../../dream). The 68000 has 128 KB, so the pictures, masks, bodies and voices stay in the banks of the
 * cartridge; MARIA shows 160 x 192 with twelve colours and black. GPL-3.0-only. */
#include "../../amiga/base.h"
#define KEY 4
#define PROBE ((volatile u8*)0x100)
#define CON(a) (*(volatile u8*)(0x100000L+(a)))
#define CART ((const u8*)0x108000L)
#define IO8(a) (*(volatile u8*)(a))
#define REG(n) IO8(0x200001L+2*(n))
#define LEFT(n) IO8(0x200101L+2*(n))
#define RIGHT(n) IO8(0x200121L+2*(n))
#define LISTS ((u8*)0x1f000)                 /* MARIA sees it at $B000 */
/* ---- the card */
#define STATUS REG(24)
#define CONTROL REG(26)
#define B(v) (*(volatile u8*)0x200040L=(v))
#define W(v) (*(volatile u16*)0x200060L=(v))
static void stop(void){for(;;)CON(0x20)=0x46;}
static void ready(void){while(!(STATUS&1))if(STATUS&128)stop();}
static void door_tick(void);static u8 opening,extra_from;
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
static void part(u8 id,u16 at,const u8 *p,u16 n){const u32 *s=(const u32*)p;u16 k;ready();B(8);B(n+3);B(id);W(at);for(k=n>>2;k;k--)*(volatile u32*)0x200040L=*s++;p=(const u8*)s;for(k=n&3;k;k--)B(*p++);}
static void send(u8 id,const u8 *p,u16 size){u16 at=0;while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;if(opening&&id<40)door_tick();}}
static void whole(u8 id,u16 w,u16 h,const u8 *p){upload(id,w,h);send(id,p,((w+1)>>1)*h);}
static void copy_asset(u8 id,s16 x,s16 y,u8 key){B(9);B(6);B(id);W(x);W(y);B(key);}
/* the card is half as wide as the case counts: the picture across is halved in the turn of the camera and in every place */
#define CARD_X(x) ((x)>>1)
static void matrix(u8 op,const s16 *m){
 static s16 half[12] __attribute__((aligned(4)));const u32 *s;volatile u32 *q=(volatile u32*)0x200060L;s16 i;
 if(op==0x29){for(i=0;i<12;i++)half[i]=i<4?m[i]>>1:m[i];m=half;}
 s=(const u32*)m;B(op);B(24);*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s;
}
static void clear(u8 c){B(1);B(1);B(c);}
static void rect(s16 x,s16 y,u16 w,u16 h,u8 m){B(3);B(9);W(x>>1);W(y);W((w+1)>>1);W(h);B(m==7?15:m);}
/* ---- the cartridge: a thing is a bank, a place in it and a length; the 68000 reads it over the bus of the console */
static const u8 *cart(const struct blob *b){CON(0x8000)=b->bank;return CART+b->at;}
static void fetch(const struct blob *b,void *to){const u32 *s=(const u32*)cart(b);u32 *d=(u32*)to;s16 k=(b->size+3)>>2;while(k--)*d++=*s++;}
/* ---- the picture of the camera on the screen is in asset 0, which also carries the pages */
static u8 room,camera,inside=255;static u16 camera_since;
static void background(u8 c){if(inside==c)return;inside=c;ready();B(0x21);B(8);W(80);W(100-top_of[c]);W(200);W(500);send(0,cart(&pictures[c]),PICTURE);}
static void blit(u8 id,s16 x,s16 y,u8 key){if(id<3){background(cam0[room]+id);ready();id=0;}copy_asset(id,x>>1,y,key);}
/* ---- sound: the music box is a pair of POKEYs a little out of tune, one on each side; blows and voices are ADPCM */
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],echo_at,playing,rank_now;static u8 trail[8];
static const u8 rank_of[8]={1,3,3,0,4,2,2,4};
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void effect(u8 n,u16 v){
 const struct blob *b=&effects[n];if(REG(16)&1&&rank_of[n]<rank_now)return;rank_now=rank_of[n];REG(16)=0;fetch(b,(void*)0x80000L);REG(17)=1;REG(18)=b->size>>8;REG(19)=b->size;REG(22)=v>63?63:v;REG(16)=1;
}
static void music(void){
 u8 e;if(!playing){if(vol[0]|vol[1]){s16 i;vol[0]=vol[1]=0;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}return;}
 if(!beat--){beat=11;if(box[step]){vol[0]=9;tone(&LEFT(0),0,box[step]);tone(&RIGHT(0),0,box[step]+3);}if(!(step&7)){vol[1]=8;tone(&LEFT(0),1,deep[step>>3]);tone(&RIGHT(0),1,deep[step>>3]+9);}step=(step+1)&127;}
 else{if(!(beat&3)&&vol[0])vol[0]--;if(!(beat%6)&&vol[1]>3)vol[1]--;}
 trail[echo_at&7]=vol[0];echo_at++;e=trail[echo_at&7];level(&LEFT(0),0,vol[0]);level(&RIGHT(0),0,e>1?e-2:0);level(&LEFT(0),1,vol[1]);level(&RIGHT(0),1,vol[1]);
}
/* ---- blank: the finished picture with its colours, the stick with two buttons, the music. The case knows fifty steps in a second */
static volatile u8 stick,pending;static u8 sixth;static const u8 *volatile paint[4];static volatile u8 paint_in,paint_out;
void blank(void){
 REG(5)=4;if(STATUS&8){s16 i;const u8 *p=paint[paint_out++&3];CONTROL=4;for(i=1;i<16;i++)if(i&3)CON(0x20+i)=p[i];CON(0x20)=p[0];pending--;}
 {u8 s=~CON(0x280),b=~CON(0x282);stick=s>>4|(CON(0x09)&0x80?16:0)|(CON(0x08)&0x80||b&1?32:0);} /* RESET is Enter too: for one button, and the key of the page */
 music();if(++sixth==6)sixth=0;else ticks++;
}
static void screen(void){
 s16 z,k;u8 *d=LISTS+0x100;memset(LISTS,0,0x600);
#define ENTRY(f,at) {*d++=(f);*d++=(at)>>8;*d++=(at);}
 ENTRY(15,0xb000)ENTRY(6,0xb000)for(z=0;z<12;z++){u16 at=0x4000+(z/3)*0x1000+(z%3)*80;u8 *q=LISTS+0x200+z*32;for(k=0;k<3;k++){*q++=at+k*32;*q++=0xc0;*q++=(at+k*32)>>8;*q++=k<2?0:16;*q++=k*64;}ENTRY(15,0xb200+z*32)}for(k=0;k<3;k++)ENTRY(15,0xb000)
 REG(10)=0x40;REG(11)=0x87;while(REG(5)&0x40);while(!(REG(5)&0x40));CON(0x2c)=0xb1;CON(0x30)=0;CON(0x20)=0;CON(0x3c)=0x40;
}
/* fire: a press counts when the button goes down; a held button never skips two screens */
static u8 before=48;
static u8 pressed(void){u8 s=stick,p=s&48&&!(before&48);before=s;return p;}
/* ---- colours: MARIA takes numbers of the console. The cameras know theirs; lightning, pages and doors are looked up */
static const u16 *shown_now;static u8 ink_map[16],recolour=1,ground;static u8 sets[4][16];static u16 seen[4][16];static u8 set_at;
static s32 unlike(const s16 *a,const s16 *b){s32 d=0;s16 i;static const u8 weigh[3]={5,10,2};for(i=0;i<3;i++){s16 q=a[i]-b[i];d+=mul(mul(q,q)>>4,weigh[i]);}return d;}
static void parts(u16 v,s16 *o){o[0]=(v>>8&15)*17;o[1]=(v>>4&15)*17;o[2]=(v&15)*17;}
static u8 console_colour(u16 c){
 static u16 known[32];static u8 found[32],next;s16 i,best=0;s16 want[3],have[3];s32 far=0x7fffffffL;for(i=0;i<32;i++)if(found[i]&&known[i]==c)return found[i];if(!c)return 0;
 parts(c,want);for(i=1;i<256;i++){s32 d;parts(console_rgb[i],have);d=unlike(want,have);if(d<far){far=d;best=i;}}known[next&31]=c;found[next&31]=best;next++;return best;
}
static const u8 *colours_of(const u16 *p){
 s16 i,k;for(i=0;i<CAMERAS;i++)if(p==palettes[i])return marias[i];
 for(k=0;k<4;k++){for(i=0;i<16&&seen[k][i]==p[i];i++);if(i==16)return sets[k];}
 k=set_at++&3;for(i=0;i<16;i++){seen[k][i]=p[i];sets[k][i]=i&3||!i?console_colour(p[i]):0;}return sets[k];
}
/* the inks of the panel in the colours of the picture: the nearest that can be seen on its ground */
static void map_inks(const u16 *p){
 static u16 last[16];static u8 made;s16 i,k;for(i=0;i<16&&last[i]==p[i];i++);if(i==16&&made)return;made=1;for(i=0;i<16;i++)last[i]=p[i];
 for(i=1;i<16;i++){s16 want[3],have[3];s32 far=0x7fffffffL;u8 best=15;parts(panel_colours[i],want);for(k=1;k<16;k++){s32 d;if(!(k&3)||p[k]==p[ground])continue;parts(p[k],have);d=unlike(want,have);if(d<far){far=d;best=k;}}if(best!=ink_map[i]){ink_map[i]=best;recolour=1;}}
}
/* ---- text. The game's panel is forty lines under the picture, a page has its own at the foot. Both keep inks; they get colours when they are sent.
 * The case counts on a panel of fifty lines, so the lines move closer. */
static u8 lang;
#define S(id) text_of[lang][id]
static u8 PANEL[6400],FOOT[6400],PAGE[15360] __attribute__((aligned(4))),PBUF[3200] __attribute__((aligned(4)));static u8 onpage,dirty,paged;
static void letters(u8 *to,s16 x,s16 y,const char *s,s16 n,u8 ink,u8 big,s16 end,u8 nibbles){ /* x in columns of forty */
 s16 X=x<<2;while(n--){const u8 *g=font+((*s++-32)<<3);s16 r,i;for(r=0;r<(big?16:8)&&y+r<end;r++){u8 v=g[big?r>>1:r];for(i=0;i<(big?6:3);i++){s16 a=X+i;u8 on=v>>(2-(big?i>>1:i))&1;
   if(nibbles){u8 *q=to+mul(y+r,80)+(a>>1),c=on?ink:0;*q=a&1?*q&0xf0|c:*q&15|c<<4;}else to[mul(y+r,160)+a]=on?ink:0;}}X+=big?8:4;}
 dirty=1;
}
static void panel_text(s16 x,s16 y,const char *s,s16 n,u8 ink,u8 big){y=divu(mul(y,4),5);letters(onpage?FOOT:PANEL,x,y,s,n,ink,big,40,0);}
static void panel_clear(s16 y,s16 h){memset((onpage?FOOT:PANEL)+mul(y,160),0,mul(h,160));if(onpage)memset(PAGE+mul(VIEW+y,80),0,mul(h,80));dirty=1;}
#define page_text(x,y,s,n,ink,big) letters(PAGE,x,y,s,n,ink,big,192,1)
static void wipe(void){panel_clear(0,40);}
static s16 length(const char *s){s16 n=0;while(s[n]&&s[n]!='|')n++;return n;}
static void say_at(s16 y,const char *s,u8 ink){for(;;){s16 n=length(s);panel_text(20-(n>>1),y,s,n,ink,0);if(!s[n])return;s+=n+1;y+=12;}}
static void send_panel(void){ /* asset 44: the inks in colours */
 u8 *d=PBUF;const u8 *s=PANEL;s16 i;for(i=0;i<3200;i++){u8 a=*s++,b=*s++;*d++=ink_map[a]<<4|ink_map[b];}ready();send(44,PBUF,3200);recolour=0;
}
/* ---- to the screen: MARIA shows the picture at the next blank, with its colours */
static void commit(const u8 *p){while(pending>=2);ready();paint[paint_in++&3]=p;B(15);B(0);__asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");}
static void begin(void){while(pending>=2);ready();}
static void finish(const u16 *p){
 ground=0;shown_now=p;map_inks(p);if(dirty||recolour){send_panel();dirty=0;}copy_asset(44,0,VIEW,255);commit(colours_of(p));
}
static void present_page(void){ /* the page with the lines of its foot over it */
 s16 i;u8 *d;const u8 *s;ground=0;map_inks(page_colours);
 d=PAGE+mul(VIEW,80);s=FOOT;for(i=0;i<3200;i++,d++){u8 a=*s++,b=*s++;if(a)*d=*d&15|ink_map[a]<<4;if(b)*d=*d&0xf0|ink_map[b];}
 ready();inside=255;send(0,PAGE,15360);copy_asset(0,0,0,255);commit(colours_of(page_colours));dirty=0;
}
static void page_show(void){paged=1;present_page();}
static void page_clear(void){onpage=1;paged=0;memset(PAGE,0,15360);memset(FOOT,0,6400);}
static void leave_page(void){onpage=0;paged=0;dirty=1;PROBE[6]=0;}
static u16 elapsed(void){
 static u16 last;u16 n;
 if(dirty){if(paged)present_page();else if(!onpage){send_panel();dirty=0;copy_asset(44,0,VIEW,255);commit(colours_of(shown_now));}}
 while(ticks==last);n=ticks-last;last=ticks;return n>5?5:n;
}
/* a whole screen of text: the intro on black, a letter on paper */
static void page(const char *s,u8 paper){
 s16 i,y,lines=1;const char *q;page_clear();
 for(q=s;*q;q++)if(*q=='|')lines++;y=96-lines*9;
 for(;;){s16 n=length(s);page_text(paper?2:20-n,y,s,n,1,1);if(!s[n])break;s+=n+1;y+=18;}
 for(i=0;i<16;i++)page_colours[i]=0;page_colours[0]=paper?0xdc9:0;page_colours[1]=paper?0x421:0xcba;
 wipe();page_show();PROBE[6]=paper?3:1;
}
static void settle(void){ready();while(pending);}
static void wait_press(u16 limit){u16 t=0;while(t<limit){t+=elapsed();if(pressed())break;}effect(2,24);}
/* ---- rooms */
static s16 FRAMES[FRAME_BYTES/2] __attribute__((aligned(4)));
#define frames_at FRAMES
static s16 depth_row[3];
static void load_room(u8 r){ /* the body and the masks go to the card; the pictures stay in the cartridge */
 u8 k,id=3;room=r;inside=255;while(pending);ready();B(12);B(0);upload(0,160,192);upload(44,160,40);recolour=1;send_panel();
 whole(40,body_size*2,1,cart(&body_blobs[0]));whole(42,32,16,cart(&shadow));B(0x21);B(8);W(80);W(80);W(200);W(500);
 if(r){u8 end=r==1?25:r==2?26:r==3?37:48;extra_from=r==1?14:r==2?25:r==3?26:37;whole(41,part_at[end]-part_at[extra_from]<<1,1,cart(&extras[r-1]));}
 for(k=0;k<ncam[r];k++){u8 c=cam0[r]+k;const struct mask *m=masks+mask_from[c];u32 at=0;s16 n=mask_from[c+1]-mask_from[c];while(n--){whole(id++,m->w>>1,m->h,cart(&mask_blobs[c])+at);at+=(m->size+1)&~1;m++;}}
}
#define CLEAR_FIGHT_LINE(p,y) panel_clear(24,9)
#define CLEAR_BARS(i) panel_clear(11,8)
#define MIDDLE_Y(c) (100-top_of[c])
#define MIDDLE_LOW (VIEW-4)
#include "../story.h"
/* ---- start: the card, the screen, then the evening */
extern void restart(void);
void __attribute__((section(".text.start"))) start(void){
 s16 i,k;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);for(i=0;i<8;i++)CON(0x2c)=0xb0;
 CONTROL=1;CONTROL=8;REG(16)=0;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}
 IO8(0x200085)=1;IO8(0x200089)=220;for(i=0;i<8;i++){IO8(0x200091+4*i)=i<4?40:215;IO8(0x200093+4*i)=200;}IO8(0x2000b1)=128;IO8(0x2000b3)=220;IO8(0x2000bd)=128;IO8(0x2000bf)=120;
 CON(0x283)=0x14;CON(0x282)=0; /* two buttons on a pad */
 for(i=0;i<FRAMES_BLOBS;i++)fetch(&frames_blobs[i],(u8*)FRAMES+((s32)i<<14));screen();
 ready();for(i=0;i<RAMPS;i++){ready();for(k=0;k<8;k++){u8 a=ramps[i][k*2],b=ramps[i][k*2+1];B(2);B(6);B(8+i*8+k);B(a==b?0:1);B(a);B(b);B(1);B(0);}}B(2);B(6);B(7);B(0);B(10);B(10);B(1);B(0);
 upload(0,160,192);upload(44,160,40);REG(14)=4;__asm__ volatile("move.w #0x2000,%sr");
 evening();
}
