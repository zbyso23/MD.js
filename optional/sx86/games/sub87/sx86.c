/* RACE SUB-87 on the Dream Game Card of sx86. The game (game.h, view.h, race.h) is the one of the other machines and speaks in the packets of the
 * G3P V2 Lite; here each packet is turned on M68000-D into a command of the G3P V3: 640 x 360, 256 colours. A point of the game is 2 dots across
 * and 15/8 down (192 lines of the game are 360). Sound as on the XT: two POKEYs, SID, ADPCM. Made after xt.c. GPL-3.0-only. */
#include "base.h"
#define IO(a) (*(volatile u16*)(0xf00000L+(a)))
#define REG8(a) (*(volatile u8*)(0xf00001L+(a)))
#define LEFT(n) (*(volatile u8*)(0xf00101L+2*(n)))
#define RIGHT(n) (*(volatile u8*)(0xf00121L+2*(n)))
#define SID(n) (*(volatile u8*)(0xf00201L+2*(n)))
#define SB 0
static void mus(u8 lead,u8 arp,u8 bass,u8 drum_){}
/* ---- packets of the game: op, length, data; run when complete */
static u8 pkt[40];static u8 got;
static void packet(void);
static void B(u8 v){if(got<sizeof pkt)pkt[got]=v;got++;if(got>1&&got>=(u16)pkt[1]+2){packet();got=0;}}
static void W(u16 v){B(v);B(v>>8);}
static void matrix(u8 op,const s16 *m){s16 i;B(op);B(24);for(i=0;i<12;i++)W(m[i]);}
static void ready(void){}
static void upload(u8 id,u16 w,u16 h){}
static void part(u8 id,u16 at,const u8 *p,u16 n);
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- sound, as with the XT: left POKEY lead and bass, right arpeggio, drums and shots by turns; explosions and voices are ADPCM; SID rumbles */
static volatile u16 ticks;static const u8 *volatile song_,*volatile song_from,*volatile song_end;static u8 beat,vol[3],drum,drum_t,zap_k,zap_t,rank_now;static u16 bass_;static u8 rumble;
static void tone(volatile u8 *p,u8 v,u16 n){v*=4;p[v*2]=n;p[v*2+4]=n>>8;}
static void level(volatile u8 *p,u8 v,u8 l){p[v*8+6]=0xa0|l;}
static void quiet(void){s16 i;SID(4)=0x80;for(i=0;i<2;i++){level(&LEFT(0),i,0);level(&RIGHT(0),i,0);}}
static const u8 RANKS[]={2,5,4,3,2,3,1,4,9,9,9};
static void sound(u8 n);
static void zap(u8 k){zap_k=k;zap_t=k==5?16:k==2?7:9;}
static void hush(void);static void music(u8 n);
static void quiet_all(void){hush();}
static volatile u8 stick;static u8 sixth,colours_;
static void begin(void){}
static void finish(u8 flash);
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last)__asm__ volatile("stop #0x2000");n=ticks-last;last=ticks;return n>5?5:n;}
static u8 sticks(void){return stick;}
struct sheet;static void load_sheet(const struct sheet *s){}
#define PROBE 0x7ed00
#define WIDE_ 1
#define WIDE 320
#define HIGH 192
#define DEMO_LINE "DEMO - TWO MISSIONS"
static u8 gpu_=2;static void water(void);              /* the GPU setting of the menu: 0 plain, 1 moving water, 2 also light rays and smooth models */
#include "game.h"
#include "view.h"
/* ---- the commands of the card */
static void card(u8 op){IO(0x10)=op;}
#define P(i,v) (IO(0x20+2*(i))=(u16)(v))
#define SX(x) ((x)*2)
#define SY(y) (((y)*15)>>3)
static u8 ink_[16],matcol[256];static u8 now_;               /* the scene: 0 the title, then the missions */
static u8 COL8[22][16*176];
static s16 light_[3]={-52,-96,-62},cx_=160,cy_=88,view[12];
static void blit(u32 at,u16 stride,s16 x,s16 y,s16 w,s16 h,s16 sx,s16 sy,s16 sw,s16 sh,u8 key){
 s16 X=SX(x),Y=SY(y);P(0,X);P(1,Y);P(2,SX(x+w)-X);P(3,SY(y+h)-Y);P(4,at>>16);P(5,at);P(6,stride);P(7,sx);P(8,sy);P(9,sw);P(10,sh);P(11,key);card(0x2f);}
static void picture_at(const struct picture *p,s16 x,s16 y,s16 w,s16 h,s16 sx,s16 sy,u8 k,u8 key){blit(p->at,p->w,x,y,w,h,sx*k,sy*k,w*k,h*k,key);}
static void part(u8 id,u16 at,const u8 *p,u16 n){u8 *d=COL8[id-A_COLUMNS]+at*2;u16 i;for(i=0;i<n;i++){u8 v=p[i],a=v>>4,b=v&15;*d++=a==4?0:ink_[a];*d++=b==4?0:ink_[b];}}
static void material(u8 id,u8 kind,u8 a,u8 b){matcol[id]=kind?mixes[now_][a&15][b&15]:ink_[a&15];}
#define U(i) ((u16)(d[i]|d[(i)+1]<<8))
#define S(i) ((s16)U(i))
/* D.TRANSFORM of the card: n corners of 3 words through a matrix of 16.16 */
static void transform(const s16 *v,const s32 *m,s16 *out,u16 n){
 register const s16 *a0 __asm__("a0")=v;register const s32 *a1 __asm__("a1")=m;register s16 *a2 __asm__("a2")=out;register u32 d0 __asm__("d0")=n;
 __asm__ volatile(".word 0xa004"::"a"(a0),"a"(a1),"a"(a2),"d"(d0):"memory");
}
/* a part of a model: transform on the card, cull, light by the normal, project, three points to the G3P */
static void mesh_part(const s16 (*t)[13],u16 n){
 u16 i;s32 m[12],turn[12];
 for(i=0;i<12;i++){m[i]=(i&3)==3?(s32)view[i]<<16:(s32)view[i]<<8;turn[i]=(i&3)==3?0:m[i];}
 card(0x18);P(0,1);card(0x16);
 if(gpu_>1){P(0,1);P(1,255);P(2,1);card(0x14);}
 {s16 mid=SY(cy_)+divs(mul(view[7]>>0,480),view[11]);
 for(i=0;i<n;i++,t++){s16 c[9],r[3],px[3],py[3],k,l,shade;s32 q;
  transform(*t,m,c,3);
  for(k=0;k<3;k++){s16 w=c[k*3+2];if(w<1024)break;px[k]=cx_*2+divs((s32)c[k*3]<<9,w);py[k]=SY(cy_)+divs(mul(c[k*3+1],480),w);}
  if(k<3)continue;
  if(mul(px[1]-px[0],py[2]-py[0])-mul(px[2]-px[0],py[1]-py[0])<=0)continue;
  transform(*t+10,turn,r,1);
  q=mul(r[0],light_[0])+mul(r[1],light_[1])+mul(r[2],light_[2]);
  shade=q<=0?1:1+(q>>11);if(shade>7)shade=7;
  l=matcol[(((*t)[9]&0xf8)+shade)&255];
  if(gpu_<2){for(k=0;k<3;k++){P(k*3,px[k]);P(k*3+1,py[k]);P(k*3+2,c[k*3+2]);}P(9,l);card(0x1b);}
  else{for(k=0;k<3;k++){s16 q=170+(mid-py[k])*3;P(k*4,px[k]);P(k*4+1,py[k]);P(k*4+2,c[k*3+2]);P(k*4+3,q<56?56:q>255?255:q);}P(12,l);card(0x1c);}
 }}
 P(0,0);card(0x16);if(gpu_>1){P(0,0);P(1,255);P(2,0);card(0x14);}
}
/* the effects of the water, drawn over the far background: rays of light through the BlendCLUT, then WARP */
static void water(void){
 u16 f=IO(6);s16 i;
 if(gpu_>1){P(0,0);card(0x16);P(0,2);card(0x15);
  for(i=0;i<5;i++){s16 x=i*150+(SIN(f*3+i*211)>>9)-60,w=16+(i&1)*26;P(9,1+(i&1));
   P(0,x);P(1,0);P(2,0);P(3,x+w);P(4,0);P(5,0);P(6,x+110);P(7,280);P(8,0);card(0x1b);
   P(0,x+w);P(1,0);P(3,x+w+110);P(4,280);P(6,x+110);P(7,280);card(0x1b);}
  P(0,0);card(0x15);}
 if(gpu_){P(0,0);P(1,0);P(2,640);P(3,300);P(4,3);P(5,48);P(6,f>>1);card(0x28);}
}
static void packet(void){
 const volatile u8 *d=pkt+2;   /* volatile: or gcc joins two bytes into a word at an odd address */
 switch(pkt[0]){
 case 1:{P(0,0);P(1,0);P(2,640);P(3,360);P(4,ink_[d[0]&15]);P(5,0);card(0x19);break;}
 case 2:material(d[0],d[1],d[2],d[3]);break;
 case 3:{s16 x=S(0),y=S(2),w=S(4),h=S(6),X=SX(x),Y=SY(y);P(0,X);P(1,Y);P(2,SX(x+w)-X);P(3,SY(y+h)-Y);P(4,matcol[d[8]]);P(5,0);card(0x19);break;}
 case 6:{s16 k;card(0x18);for(k=0;k<3;k++){P(k*3,SX(S(k*4)));P(k*3+1,SY(S(k*4+2)));P(k*3+2,100);}P(9,matcol[d[12]]);card(0x1b);break;}
 case 9:if(d[0]==A_LOGO)blit(P_logo.at,P_logo.w,S(1),S(3),256,42,0,0,512,84,1);break;
 case 11:{u8 id=d[0];s16 x=S(1),y=S(3),w=U(5),h=U(7),sx=S(9),sy=S(11);
  if(id==A_SHEET)picture_at(&P_sheet0,x,y,w,h,sx,sy,2,1);else if(id==A_EYE)picture_at(&P_sheet1,x,y,w,h,sx,sy,2,1);
  else if(id==A_FONT||id==A_YELLOW){const struct picture *f=id==A_FONT?&P_font:&P_yellow;blit(f->at,f->w,x,y,w,h,sx,0,w,16,1);}
  else if(id==A_BACK){const struct picture *b=now_>1?&P_back1:&P_back0;s16 u=modu(sx+640,320),first=320-u;if(first>=w)picture_at(b,x,y,w,h,u,sy,1,0);else{picture_at(b,x,y,first,h,u,sy,1,0);picture_at(b,x+first,y,w-first,h,0,sy,1,0);}}
  else if(id==A_TOWN){const struct picture *b=now_>1?&P_town1:&P_town0;s16 u=modu(sx+640,320),first=320-u;if(first>=w)picture_at(b,x,y,w,h,u,sy,2,1);else{picture_at(b,x,y,first,h,u,sy,2,1);picture_at(b,x+first,y,w-first,h,0,sy,2,1);}}
  else if(id>=A_COLUMNS&&id<A_COLUMNS+22)blit((u32)COL8[id-A_COLUMNS],16,x,y,w,h,sx,sy,w,h,1);
  break;}
 case 12:break;
 case 0x21:cx_=S(0);cy_=S(2);break;
 case 0x26:{u16 from=U(1),n=U(3);mesh_part(d[0]==A_KEEPER?mesh1+from/24:mesh+from/24,n/24);break;}
 case 0x27:light_[0]=(s8)d[0];light_[1]=(s8)d[1];light_[2]=(s8)d[2];break;
 case 0x29:{s16 i;for(i=0;i<12;i++)view[i]=S(i*2);break;}
 case 15:card(0x2d);break;
 }
}
static void sound(u8 n){const struct voice *v=voices+n;u32 *d=(u32*)0x80000L;const u32 *s=(const u32*)v->at;s16 k=(v->size+3)>>2;u32 len=(u32)v->size*2;
 if(IO(10)&1&&RANKS[n]<rank_now)return;rank_now=RANKS[n];IO(0x8e)=0;while(--k>=0)*d++=*s++;
 IO(0x80)=8;IO(0x82)=0;IO(0x84)=len>>16;IO(0x86)=len;IO(0x88)=v->rate;IO(0x8a)=n>=V_WARNING?255:220;IO(0x8c)=128;IO(0x8e)=3;
 if(n==BOOM_BIG){SID(0)=0;SID(1)=4;SID(4)=0x81;rumble=30;}}
static void music(u8 n){hush();beat=0;song_from=songs[n].at;song_end=songs[n].at+songs[n].size;song_=song_from;}
static void hush(void){song_=0;vol[0]=vol[1]=vol[2]=0;quiet();}
static void tune(void){ /* sixty times in a second; a step takes a twelfth of a second */
 if(rumble&&!--rumble)SID(4)=0x80;
 if(song_){if(!beat--){const u8 *p=song_;beat=5;if(p[0]&&p[0]!=255){vol[0]=11;tone(&LEFT(0),0,notes[p[0]]);}else if(!p[0]&&vol[0]>4)vol[0]=4;if(p[1]){vol[1]=8;tone(&RIGHT(0),0,notes[p[1]]);}if(p[2]&&p[2]!=255){vol[2]=11;bass_=notes[p[2]];tone(&LEFT(0),1,bass_);}else if(!p[2])vol[2]=vol[2]>3?3:vol[2];if(p[3]){drum=p[3];drum_t=0;}song_=p+4==song_end?song_from:p+4;}
  else{if(beat==2&&vol[0]>6)vol[0]--;if(vol[1]&&beat&1)vol[1]-=vol[1]>2?2:1;if(vol[2]>5&&beat==1)vol[2]--;}level(&LEFT(0),0,vol[0]);level(&LEFT(0),1,vol[2]);level(&RIGHT(0),0,vol[1]);}
 if(zap_t){static const u16 from[]={260,420,120,300,1500,2600},plus[]={90,60,26,120,190,(u16)-120};u8 a=zap_k==4||zap_k==5?0x80:0xa0;tone(&RIGHT(0),1,from[zap_k]+(9-zap_t)*plus[zap_k]);RIGHT(7)=a|(zap_t>6?7:zap_t);if(!--zap_t)RIGHT(7)=0xa0;return;}
 if(drum){u8 t=drum_t++;if(drum==1){tone(&RIGHT(0),1,2200+t*2600);RIGHT(7)=t<7?0xa0|(12-t):0xa0;if(t>7)drum=0;}else if(drum==2){tone(&RIGHT(0),1,t?150:900);RIGHT(7)=t<8?0x80|(11-t):0xa0;if(t>8)drum=0;}else{tone(&RIGHT(0),1,12);RIGHT(7)=t<(drum==4?7:2)?0x80|(drum==4?7-t:5):0xa0;if(t>7)drum=0;}}
}
/* ---- the picture of the card: sticks from the keys, music and the clock by the 60 Hz counter, whatever the mode */
void blank(void){static u16 last;u16 f=IO(6),n=f-last;u8 k=IO(8);last=f;if(n>4)n=4;
 stick=(k&32?UP:0)|(k&4?DOWN:0)|(k&8?LEFT_:0)|(k&16?RIGHT_:0)|(k&1?FIRE:0)|(k&2?SECOND:0);
 while(n--){tune();sixth+=5;if(sixth>=6){sixth-=6;ticks++;}}}
static void finish(u8 flash){
 P(0,flash==2?0:0xffff);P(1,flash==2?170:flash?90:0);card(0x2b);
 {u16 f=IO(6);card(0x2d);while(IO(6)==f);}             /* the pictures change at the end of the frame of the card: draw only after that */
}
/* the scene decides the sixteen colours: scene() of view.h loads nothing here, so watch the mission */
static void colours(u8 n){s16 i;now_=n;for(i=0;i<16;i++)ink_[i]=inks[n][i];}
void __attribute__((section(".text.start"))) start(void){
 s16 i;memset(&bss_from,0,&bss_to-&bss_from);for(i=0;i<25;i++)SID(i)=0;SID(5)=0x0a;SID(6)=0;SID(24)=15;for(i=0;i<2;i++){volatile u8 *p=i?&RIGHT(0):&LEFT(0);p[30]=0;p[30]=3;p[16]=0x78;p[2]=0;p[10]=0;}quiet();
 for(i=0;i<256;i++){P(0,i);P(1,palette_[i]);card(0x2a);}P(0,0);card(0x16);colours(0);
 {volatile u8 *lit=(u8*)0x181000L,*ray=(u8*)0x190100L;for(i=0;i<4096;i++)lit[i]=lit_[i];for(i=0;i<512;i++)ray[i]=rays_[i];}
 send_all();evening();
}
