/* SHADOWS for a PC/XT with the Dream and G3P card: the card, the panel, the pages, the colours and the sound. The case itself is ../story.h, the same
 * as on the Amiga and the ST. The 68000 does everything, the system DMA carries the picture of 160 x 200 to VGA, MCGA, EGA, Tandy, CGA or Hercules; the
 * 8088 sends the keys, sets the colours the program asks for and plays on AdLib and Sound Blaster (../../xt/boot.asm). GPL-3.0-only. */
#include "../../amiga/base.h"
#include "../../xt/sound.h"
#define KEY 15
#define PROBE ((volatile u8*)0x7e000)
#define IO8(a) (*(volatile u8*)(a))
#define REG(n) IO8(0x200001L+2*(n))
#define LEFT(n) IO8(0x200101L+2*(n))
#define RIGHT(n) IO8(0x200121L+2*(n))
#define STICKS ((volatile u8*)0x7ee00)       /* written by the 8088: up down left right, fire 16, second button 32 */
#define SET_AT ((volatile u8*)0x7e100)       /* a set of colours for the 8088: DAC 48, CGA 16, Hercules 16, Tandy and EGA 16 */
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
static void rect(s16 x,s16 y,u16 w,u16 h,u8 m){B(3);B(9);W(x>>1);W(y);W((w+1)>>1);W(h);B(m);}
/* ---- pictures of the cameras wait packed; the card holds the one on the screen in asset 0, which also carries the pages */
static u8 room,camera,inside=255;static u16 camera_since;static u8 WORK[16000] __attribute__((aligned(4)));
static u8 *unpack(const u8 *s,const u8 *e,u8 *d){while(s<e){u16 n=*s++;if(n<128){do*d++=*s++;while(n--);}else{u16 b=*(const volatile u8*)s++;const u8 *q;b=b<<8|*(const volatile u8*)s++;q=d-b;n-=125;while(n--)*d++=*q++;}}return d;}
static u8 *expand(u8 i,u8 *d){const u8 *p=packs[i].data;u8 *to=unpack(p,p+packs[i].size,d);return (u8*)(((u32)to+3)&~3);}
static void background(u8 c){if(inside==c)return;inside=c;ready();B(0x21);B(8);W(80);W(100-top_of[c]);W(200);W(500);expand(c,WORK);send(0,WORK,PICTURE);}
static void blit(u8 id,s16 x,s16 y,u8 key){if(id<3){background(cam0[room]+id);ready();id=0;}copy_asset(id,x>>1,y,key);}
/* ---- sound: a music box on the POKEYs and on AdLib, blows and voices as ADPCM or on a Sound Blaster */
static volatile u16 ticks;static u16 step,beat;static u8 vol[2],playing,rank_now;
static const u8 rank_of[8]={1,3,3,0,4,2,2,4};
static void effect(u8 n,u16 v){
 const u32 *s=(const u32*)effects_at[n];u32 *d=(u32*)0x80000L;s16 k=(effect_size[n]+3)>>2;sfx(n,rank_of[n]);if(SB)return;
 if(REG(16)&1&&rank_of[n]<rank_now)return;rank_now=rank_of[n];REG(16)=0;while(--k>=0)*d++=*s++;REG(17)=1;REG(18)=effect_size[n]>>8;REG(19)=effect_size[n];REG(22)=v>63?63:v;REG(16)=1;
}
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void music(void){
 if(!playing){if(vol[0]|vol[1]){s16 i;vol[0]=vol[1]=0;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}mus(0,0,0,0);}return;}
 if(!beat--){beat=11;if(box[step]){vol[0]=9;tone(&LEFT(0),0,box[step]);tone(&RIGHT(0),0,box[step]+3);}if(!(step&7)){vol[1]=8;tone(&LEFT(0),1,deep[step>>3]);tone(&RIGHT(0),1,deep[step>>3]+9);}
  mus(box_note[step]?box_note[step]:255,255,step&7?255:deep_note[step>>3],0);step=(step+1)&127;}
 else{if(!(beat&3)&&vol[0])vol[0]--;if(!(beat%6)&&vol[1]>3)vol[1]--;}
 level(&LEFT(0),0,vol[0]);level(&RIGHT(0),0,vol[0]>1?vol[0]-2:0);level(&LEFT(0),1,vol[1]);level(&RIGHT(0),1,vol[1]);
}
/* ---- blank: the stick and the music; the case knows fifty steps in a second */
static volatile u8 stick;static u8 sixth;
void blank(void){REG(5)=4;stick=STICKS[0];music();if(++sixth==6)sixth=0;else ticks++;}
/* fire: a press counts when the button goes down; a held button never skips two screens */
static u8 before=48;
static u8 pressed(void){u8 s=stick,p=s&48&&!(before&48);before=s;return p;}
/* ---- colours: one set of sixteen for the whole screen. The program works out what the 8088 needs for its screen. */
static u16 shown[16];static u8 turn_of,ink_map[16],recolour=1,ground;
static u16 panel_asked;
static s32 unlike(const s16 *a,const s16 *b){s32 d=0;s16 i;static const u8 weigh[3]={5,10,2};for(i=0;i<3;i++){s16 q=a[i]-b[i];d+=mul(mul(q,q)>>4,weigh[i]);}return d;}
static void parts(u16 v,s16 *o){o[0]=(v>>8&15)*17;o[1]=(v>>4&15)*17;o[2]=(v&15)*17;}
static void set_colours(const u16 *p){
 static const s16 four[4][3]={{0,0,0},{85,255,255},{255,85,255},{255,255,255}};
 static const u16 rgbi[16]={0,0x00a,0x0a0,0x0aa,0xa00,0xa0a,0xa50,0xaaa,0x555,0x55f,0x5f5,0x5ff,0xf55,0xf5f,0xff5,0xfff};
 static s16 mix[136][3];static s32 penalty[136];static u8 pair[136],made;s16 i,k,a,b;
 for(i=0;i<16&&p[i]==shown[i];i++);if(i==16&&made)return;
 if(!made){made=1;k=0;for(a=0;a<16;a++)for(b=a;b<16;b++,k++){s16 u[3],v[3],j;parts(rgbi[a],u);parts(rgbi[b],v);for(j=0;j<3;j++)mix[k][j]=u[j]+v[j];penalty[k]=unlike(u,v)>>1;pair[k]=a<<4|b;}}
 for(i=0;i<16;i++){
  u16 c=p[i];s16 s[3],twice[3],light;s32 far,d;u8 best=0;shown[i]=c;
  for(k=0;k<3;k++)SET_AT[i*3+k]=dac[c>>(8-4*k)&15];
  /* the other screens have few colours and the rooms are dim: a lighter copy */
  c=lighter[c>>8&15]<<8|lighter[c>>4&15]<<4|lighter[c&15];parts(c,s);
  far=0x7fffffffL;for(a=0;a<4;a++)for(b=a;b<4;b++){s16 m[3],j;for(j=0;j<3;j++){twice[j]=s[j]*2;m[j]=four[a][j]+four[b][j];}d=unlike(twice,m)+(a==b?0:425);if(d<far){far=d;best=a<<2|b;}}
  SET_AT[48+i]=best;{s16 o[3],l;parts(shown[i],o);light=(mul(o[0],77)>>1)+(mul(o[1],151)>>1)+(mul(o[2],28)>>1);l=root((u16)light>>7);l=(l-3)*3>>1;SET_AT[64+i]=l<0?0:l>16?16:l;} /* stretched: the rooms are dim */
  for(k=0;k<3;k++)twice[k]=s[k]*2;far=0x7fffffffL;for(k=0;k<136;k++){d=unlike(twice,mix[k])+penalty[k];if(d<far){far=d;best=pair[k];}}
  SET_AT[80+i]=best;
 }
 turn_of^=1;REG(4)=0x80|turn_of;
}
/* the inks of the panel in the colours of the picture: the nearest that can be seen on its ground */
static void map_inks(const u16 *p){
 s16 i,k;for(i=1;i<16;i++){s16 want[3],have[3];s32 far=0x7fffffffL;u8 best=15;parts(panel_colours[i],want);for(k=1;k<16;k++){s32 d;if(p[k]==p[ground])continue;parts(p[k],have);d=unlike(want,have);if(d<far){far=d;best=k;}}if(best!=ink_map[i]){ink_map[i]=best;recolour=1;}}
}
/* ---- text. The game's panel is forty lines under the picture, a page has its own at the foot. Both keep inks; they get colours when they are sent.
 * The case counts on a panel of fifty lines, so the lines move closer. */
static u8 lang;
#define S(id) text_of[lang][id]
static u8 PANEL[6400],FOOT[6400],PAGE[16000] __attribute__((aligned(4)));static u8 onpage,dirty,sent;
static void letters(u8 *to,s16 x,s16 y,const char *s,s16 n,u8 ink,u8 big,s16 end,u8 nibbles){ /* x in columns of forty */
 s16 X=x<<2;while(n--){const u8 *g=font+((*s++-32)<<3);s16 r,i;for(r=0;r<(big?16:8)&&y+r<end;r++){u8 v=g[big?r>>1:r];for(i=0;i<(big?6:3);i++){s16 a=X+i;u8 on=v>>(2-(big?i>>1:i))&1;
   if(nibbles){u8 *q=to+mul(y+r,80)+(a>>1),c=on?ink:0;*q=a&1?*q&0xf0|c:*q&15|c<<4;}else to[mul(y+r,160)+a]=on?ink:0;}}X+=big?8:4;}
 dirty=1;
}
static void panel_text(s16 x,s16 y,const char *s,s16 n,u8 ink,u8 big){y=divu(mul(y,4),5);letters(onpage?FOOT:PANEL,x,y,s,n,ink,big,40,0);}
static void panel_clear(s16 y,s16 h){memset((onpage?FOOT:PANEL)+mul(y,160),0,mul(h,160));if(onpage)memset(PAGE+mul(160+y,80),0,mul(h,80));dirty=1;}
#define page_text(x,y,s,n,ink,big) letters(PAGE,x,y,s,n,ink,big,200,1)
static void wipe(void){panel_clear(0,40);}
static s16 length(const char *s){s16 n=0;while(s[n]&&s[n]!='|')n++;return n;}
static void say_at(s16 y,const char *s,u8 ink){for(;;){s16 n=length(s);panel_text(20-(n>>1),y,s,n,ink,0);if(!s[n])return;s+=n+1;y+=12;}}
static void send_panel(void){ /* asset 44: the inks in colours */
 u8 *d=WORK;const u8 *s=PANEL;s16 i;for(i=0;i<3200;i++){u8 a=*s++,b=*s++;*d++=ink_map[a]<<4|ink_map[b];}ready();send(44,WORK,3200);recolour=0;
}
/* ---- to the screen: the card draws while the DMA still carries the picture before */
static void commit(void){ready();if(sent){while(!(STATUS&4))if(STATUS&128)stop();CONTROL=2;}B(15);B(0);sent=1;}
static void begin(void){ready();}
static void finish(const u16 *p){
 ground=0;map_inks(p);set_colours(p);if(dirty||recolour){send_panel();dirty=0;}copy_asset(44,0,160,255);commit();
}
static const u16 *last_colours;static u8 paged;
static void present_page(void){ /* the page with the lines of its foot over it */
 s16 i;u8 *d;const u8 *s;ground=0;map_inks(page_colours);set_colours(page_colours);
 memcpy(WORK,PAGE,16000);d=WORK+12800;s=FOOT;for(i=0;i<3200;i++,d++){u8 a=*s++,b=*s++;if(a)*d=*d&15|ink_map[a]<<4;if(b)*d=*d&0xf0|ink_map[b];}
 ready();inside=255;send(0,WORK,16000);copy_asset(0,0,0,255);commit();dirty=0;
}
static void page_show(void){paged=1;present_page();}
static void page_clear(void){onpage=1;paged=0;memset(PAGE,0,16000);memset(FOOT,0,6400);}
static void leave_page(void){onpage=0;paged=0;dirty=1;PROBE[6]=0;}
static u16 elapsed(void){
 static u16 last;u16 n;
 if(dirty){if(paged)present_page();else if(!onpage){send_panel();dirty=0;copy_asset(44,0,160,255);commit();}}
 while(ticks==last);n=ticks-last;last=ticks;return n>5?5:n;
}
/* a whole screen of text: the intro on black, a letter on paper */
static void page(const char *s,u8 paper){
 s16 i,y,lines=1;const char *q;page_clear();
 for(q=s;*q;q++)if(*q=='|')lines++;y=100-lines*9;
 for(;;){s16 n=length(s);page_text(paper?2:20-n,y,s,n,1,1);if(!s[n])break;s+=n+1;y+=18;}
 for(i=0;i<16;i++)page_colours[i]=0;page_colours[0]=paper?0xdc9:0;page_colours[1]=paper?0x421:0xcba;
 wipe();page_show();PROBE[6]=paper?3:1;
}
static void settle(void){ready();}
static void wait_press(u16 limit){u16 t=0;while(t<limit){t+=elapsed();if(pressed())break;}effect(2,24);}
/* ---- rooms */
static u8 *body_at,*extra_at[4],*maskbuf;static s16 *frames_at;static s16 depth_row[3];
static void load_room(u8 r){ /* the body and the masks go to the card, the pictures wait packed */
 u8 k,id=3;room=r;inside=255;ready();B(12);B(0);upload(0,160,200);upload(44,160,40);recolour=1;send_panel();
 whole(40,body_size*2,1,body_at);whole(42,32,16,shadow);B(0x21);B(8);W(80);W(80);W(200);W(500);
 if(r){u8 end=r==1?25:r==2?26:r==3?37:48;extra_from=r==1?14:r==2?25:r==3?26:37;whole(41,part_at[end]-part_at[extra_from]<<1,1,extra_at[r-1]);}
 for(k=0;k<ncam[r];k++){u8 c=cam0[r]+k;const struct mask *m=masks+mask_from[c];u8 *p=maskbuf;s16 n=mask_from[c+1]-mask_from[c];if(n){expand(CAMERAS+c,maskbuf);if(opening)door_tick();}while(n--){whole(id++,m->w>>1,m->h,p);p+=(m->size+1)&~1;m++;}}
}
#define CLEAR_FIGHT_LINE(p,y) panel_clear(24,9)
#define CLEAR_BARS(i) panel_clear(11,8)
#define MIDDLE_Y(c) (100-top_of[c])
#define MIDDLE_LOW (VIEW-4)
#include "../story.h"
/* ---- start: the card, then the evening */
extern void restart(void);
/* the mailbox of the 8088 lies under 7F000h: the stack goes well below it, and the probes and the colours sit between them */
__asm__(".section .text.start\n\t.globl start\nstart:\tlea 0x7dff0,%sp\n\tjmp run_game\n\t.text");
void run_game(void){
 s16 i,k;u8 *d;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);
 CONTROL=1;CONTROL=128;REG(16)=0;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}
 IO8(0x200085)=1;IO8(0x200089)=220;for(i=0;i<8;i++){IO8(0x200091+4*i)=i<4?40:215;IO8(0x200093+4*i)=200;}IO8(0x2000b1)=128;IO8(0x2000b3)=220;IO8(0x2000bd)=128;IO8(0x2000bf)=120;
 d=(u8*)(((u32)&__bss_to+3)&~3);body_at=d;d=expand(2*CAMERAS,d);for(i=0;i<4;i++){extra_at[i]=d;d=expand(2*CAMERAS+1+i,d);}frames_at=(s16*)d;maskbuf=expand(2*CAMERAS+5,d);
 ready();for(i=0;i<RAMPS;i++){ready();for(k=0;k<8;k++){u8 a=ramps[i][k*2],b=ramps[i][k*2+1];B(2);B(6);B(8+i*8+k);B(a==b?0:1);B(a);B(b);B(1);B(0);}}B(2);B(6);B(7);B(0);B(10);B(10);B(1);B(0);
 upload(0,160,200);upload(44,160,40); /* pages and the panel, before the first room */
 REG(4)=0;REG(14)=4; /* the blank of the card may interrupt */
 __asm__ volatile("move.w #0x2000,%sr");
 evening();
}
