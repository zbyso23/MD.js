/* SHADOWS for the Apple IIe with the Dream and G3P V2 Lite in slot 7, from a 5.25" disk. The case itself is ../story.h, the same as on the other
 * machines; the screen is laid out as on the 7800 (a7800/game.c) but 140 dots across in the sixteen colours of double hi-res; the card and the sound are
 * driven as in THE SHADOW CASE (../../apple). The whole game is in the memory of the card. GPL-3.0-only. */
#include "../../amiga/base.h"
#define KEY 3
#define PROBE ((volatile u8*)0x7e000)
#define STICKS ((volatile u8*)0x7ee00)       /* written by the 6502 */
#define MIX(a) (*(volatile u8*)(a))
#define REG(n) (*(volatile u8*)(0x200001L+2*(n)))
#define LEFT(n) (*(volatile u8*)(0x200101L+2*(n)))
#define RIGHT(n) (*(volatile u8*)(0x200121L+2*(n)))
#define SID(n) (*(volatile u8*)(0x200141L+2*(n)))
/* ---- the card */
#define STATUS REG(24)
#define CONTROL REG(26)
#define B(v) (*(volatile u8*)0x200040L=(v))
#define W(v) (*(volatile u16*)0x200060L=(v))
static void stop(void){for(;;);}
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
static void rect(s16 x,s16 y,u16 w,u16 h,u8 m){B(3);B(9);W(mul(x,7)>>4);W(y);W((mul(w,7)+15)>>4);W(h);B(m==7?15:m);}
/* ---- things in the program: a place and a length */
static const u8 *cart(const struct blob *b){return b->at;}
/* ---- the picture of the camera on the screen is in asset 0, which also carries the pages */
static u8 room,camera,inside=255;static u16 camera_since;
static void background(u8 c){if(inside==c)return;inside=c;ready();B(0x21);B(8);W(70);W(100-top_of[c]);W(200);W(500);send(0,cart(&pictures[c]),PICTURE);}
static void blit(u8 id,s16 x,s16 y,u8 key){if(id<3){background(cam0[room]+id);ready();id=0;}copy_asset(id,mul(x,7)>>4,y,key);}
/* ---- sound: the music box is a pair of POKEYs a little out of tune, one on each side; blows and voices are ADPCM */
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],echo_at,playing,rank_now;static u8 trail[8];
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void pad(u16 f){SID(0)=f;SID(1)=f>>8;SID(4)=0x20;SID(4)=0x21;}
static void quiet(void){s16 i;SID(4)=0x20;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}
static void effect(u8 n,u16 v){
 static const u8 rank[8]={1,3,3,0,4,2,2,4};const u32 *s=(const u32*)effects[n].at;u32 *d=(u32*)0x80000L;s16 k=(effects[n].size+3)>>2;if(REG(16)&1&&rank[n]<rank_now)return;rank_now=rank[n];
 REG(16)=0;while(--k>=0)*d++=*s++;REG(17)=1;REG(18)=effects[n].size>>8;REG(19)=effects[n].size;REG(22)=v>63?63:v;REG(16)=1;
}
static void music(void){
 u8 e;if(!playing){if(vol[0]|vol[1]){vol[0]=vol[1]=0;quiet();}return;}
 if(!beat--){beat=11;if(box[step]){vol[0]=9;tone(&LEFT(0),0,box[step]);tone(&RIGHT(0),0,box[step]+3);}if(!(step&7)&&deep[step>>3]){pad(sid_bass[step>>3]);vol[1]=8;tone(&LEFT(0),1,deep[step>>3]);tone(&RIGHT(0),1,deep[step>>3]+9);}step=(step+1)&127;}
 else{if(!(beat&3)&&vol[0])vol[0]--;if(!(beat%6)&&vol[1]>3)vol[1]--;}
 trail[echo_at&7]=vol[0];echo_at++;e=trail[echo_at&7];level(&LEFT(0),0,vol[0]);level(&RIGHT(0),0,e>1?e-2:0);level(&LEFT(0),1,vol[1]);level(&RIGHT(0),1,vol[1]);
}
/* ---- blank: the stick with two buttons and the music. The case knows fifty steps in a second */
static volatile u8 stick;static u8 sixth,flip;
void blank(void){
 u8 s;REG(5)=4;s=STICKS[0];stick=(s&31)|(s&64?32:0);music();if(++sixth==6)sixth=0;else ticks++;
}
/* fire: a press counts when the button goes down; a held button never skips two screens */
static u8 before=48;
static u8 pressed(void){u8 s=stick,p=s&48&&!(before&48);before=s;return p;}
/* ---- colours: the Apple has its sixteen; a colour of the other machines is the nearest of them */
static u8 ink_map[16],recolour=1,ground;
static s32 unlike(const s16 *a,const s16 *b){s32 d=0;s16 i;static const u8 weigh[3]={5,10,2};for(i=0;i<3;i++){s16 q=a[i]-b[i];d+=mul(mul(q,q)>>4,weigh[i]);}return d;}
static void parts(u16 v,s16 *o){o[0]=(v>>8&15)*17;o[1]=(v>>4&15)*17;o[2]=(v&15)*17;}
/* the inks of the panel and of the pages: the nearest colour that is seen on black */
static void map_inks(const u16 *p){
 static u8 made;s16 i,k;(void)p;if(made)return;made=1;
 for(i=1;i<16;i++){s16 want[3],have[3];s32 far=0x7fffffffL;u8 best=15;parts(panel_colours[i],want);for(k=1;k<16;k++){s32 d;if(k==KEY)continue;parts(apple_rgb[k],have);d=unlike(want,have);if(d<far){far=d;best=k;}}ink_map[i]=best;}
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
static void send_panel(void){ /* asset 44: the inks in colours, 140 across */
 u8 *d=PBUF;const u8 *s=PANEL;s16 y,x;for(y=0;y<40;y++,s+=160)for(x=0;x<140;x+=2)*d++=ink_map[s[x+10]]<<4|ink_map[s[x+11]];ready();send(44,PBUF,2800);recolour=0;
}
/* ---- to the screen: the card makes double hi-res of its picture, the 6502 turns the page */
static void commit(void){ready();B(0x20);B(4);W(flip?0x4000:0x2000);W(0);B(15);B(0);while(!(STATUS&4))if(STATUS&128)stop();CONTROL=2;REG(4)=flip;flip^=1;}
static void begin(void){ready();}
static void finish(const u16 *p){
 s16 i;for(i=0;i<16&&!p[i];i++);ready();if(i==16){B(1);B(1);B(0);}else{map_inks(p);if(dirty||recolour){send_panel();dirty=0;}copy_asset(44,0,VIEW,255);}commit();
}
static void present_page(void){ /* the page with the lines of its foot over it, its inks as its colours say */
 s16 i,k;u8 *d,of[16];const u8 *s;map_inks(page_colours);of[0]=0;
 for(i=1;i<16;i++){s16 want[3],have[3];s32 far=0x7fffffffL;u8 best=15;parts(page_colours[i],want);for(k=0;k<16;k++){s32 e;if(k==KEY)continue;parts(apple_rgb[k],have);e=unlike(want,have);if(e<far){far=e;best=k;}}of[i]=best;}
 ready();inside=255;{static u8 OUT[13440] __attribute__((aligned(4)));u8 *o=OUT;for(k=0;k<192;k++){s=PAGE+mul(k,80)+5;for(i=0;i<70;i++){u8 a=s[i];u8 h=a>>4,l=a&15;if(k>=VIEW){const u8 *f=FOOT+mul(k-VIEW,160)+10+(i<<1);if(f[0])h=0;if(f[1])l=0;*o++=(h?of[h]:f[0]?ink_map[f[0]]:0)<<4|(l?of[l]:f[1]?ink_map[f[1]]:0);}else *o++=of[h]<<4|of[l];}}send(0,OUT,13440);}copy_asset(0,0,0,255);commit();dirty=0;
}
static void page_show(void){paged=1;present_page();}
static void page_clear(void){onpage=1;paged=0;memset(PAGE,0,15360);memset(FOOT,0,6400);}
static void leave_page(void){onpage=0;paged=0;dirty=1;PROBE[6]=0;}
static u16 elapsed(void){
 static u16 last;u16 n;
 if(dirty){if(paged)present_page();else if(!onpage){send_panel();dirty=0;copy_asset(44,0,VIEW,255);commit();}}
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
static void settle(void){ready();}
static void wait_press(u16 limit){u16 t=0;while(t<limit){t+=elapsed();if(pressed())break;}effect(2,24);}
/* ---- rooms */
static s16 FRAMES[FRAME_BYTES/2] __attribute__((aligned(4)));
#define frames_at FRAMES
static s16 depth_row[3];
static void load_room(u8 r){ /* the body and the masks go to the card; the pictures stay in the cartridge */
 u8 k,id=3;room=r;inside=255;ready();B(12);B(0);upload(0,140,192);upload(44,140,40);recolour=1;send_panel();
 whole(40,body_size*2,1,cart(&body_blobs[0]));whole(42,32,16,cart(&shadow));B(0x21);B(8);W(70);W(80);W(200);W(500);
 if(r){u8 end=r==1?25:r==2?26:r==3?37:48;extra_from=r==1?14:r==2?25:r==3?26:37;whole(41,part_at[end]-part_at[extra_from]<<1,1,cart(&extras[r-1]));}
 for(k=0;k<ncam[r];k++){u8 c=cam0[r]+k;const struct mask *m=masks+mask_from[c];u32 at=0;s16 n=mask_from[c+1]-mask_from[c];while(n--){whole(id++,m->w,m->h,cart(&mask_blobs[c])+at);at+=(m->size+1)&~1;m++;}}
}
#define CLEAR_FIGHT_LINE(p,y) panel_clear(24,9)
#define CLEAR_BARS(i) panel_clear(11,8)
#define MIDDLE_Y(c) (100-top_of[c])
#define MIDDLE_LOW (VIEW-4)
#include "../story.h"
/* ---- start: the card, the sound chips, then the evening */
extern void restart(void);
void __attribute__((section(".text.start"))) start(void){
 s16 i,k;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);flip=0;CONTROL=1;CONTROL=128;REG(16)=0;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}
 for(i=0;i<25;i++)SID(i)=0;SID(5)=0x8a;SID(6)=0xa9;SID(24)=15;MIX(0x200085)=1;MIX(0x200089)=220;for(i=0;i<8;i++){MIX(0x200091+4*i)=i<4?40:215;MIX(0x200093+4*i)=200;}MIX(0x2000b1)=128;MIX(0x2000b3)=220;MIX(0x2000bd)=128;MIX(0x2000bf)=120;quiet();
 for(i=0;i<FRAME_BYTES;i++)((u8*)FRAMES)[i]=frames_blob.at[i];
 ready();for(i=0;i<RAMPS;i++){ready();for(k=0;k<8;k++){u8 a=ramps[i][k*2],b=ramps[i][k*2+1];B(2);B(6);B(8+i*8+k);B(a==b?0:1);B(a);B(b);B(1);B(0);}}B(2);B(6);B(7);B(0);B(15);B(15);B(1);B(0);
 upload(0,140,192);upload(44,140,40);REG(14)=4;__asm__ volatile("move.w #0x2000,%sr");
 evening();
}
