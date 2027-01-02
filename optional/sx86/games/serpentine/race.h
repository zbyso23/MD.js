/* SERPENTINE DELUXE: one race on a show track, shared by the Atari 7800 Dream, Atari ST, STE and Amiga 500. The file of the machine knows the card, the
 * screen, the sticks and the sound; everything else is here. A car is a place on the line (piece and its part), across it and above it: it stays down as long
 * as the road pushes it, otherwise it flies, and the same rule makes loops, humps and jumps. Fifty steps in a second. GPL-3.0-only. */
#define CARS 7                               /* the player and six others, from slow to fast */
#define G 113                                /* the arcade kind of gravity, 22 m/s2: 1/256 m/s in a step */
#define M(d) ((s16)((d)*128/5))              /* decimetres in 8.8 */
#define LAPS 3
#define LINE_AT 4                            /* the piece with the line */
#define TOP 16600                            /* 65 m/s, 234 km/h */
struct car{u8 k,lap,air,down;u16 f;s16 v,x,vh,want;s32 h;s16 spin;};
static struct car C[CARS];
#define effect_(n) effect(n,64)
/* what a machine may set for itself: colours by its own palette, the middle of the screen and where the numbers of the race stand */
#ifndef INK
#define INK(c) (c)
#define MID 80
#define X_TIME 112
#define X_BEST 76
#define X_BEST_TIME 110
#define GARAGE_HINT "COLOUR < >   CAR UP DOWN"
#endif
#define STRIP_K (WIDE>=320?2:1)
#ifdef DEMO                                   /* the demo: one car in the garage, three shapes in the editor, no random track */
#define SHAPES 3
#define ITEMS 4
#undef GARAGE_HINT
#define GARAGE_HINT "COLOUR < >"
#else
#define SHAPES 100
#define ITEMS 5
#endif
static u8 my_paint,my_model,safe_count=SAFE;static u8 squeal,asking,choice,quit,asked;static u16 ask_time;
/* weight: speed across the road, how far the body leans, dives and sits on its springs, where the eye is on the way to the car */
static s16 pedal,across,lean,dive,spring,springing,pushed,eye_x,eye_h;static struct car KEPT[CARS];
static u16 wait,clock,lap_from,best,shake;static u8 state,place,crashes,driver,hold;static s16 steer;static s16 PIPE[12],EYE_R[9];static s32 EYE[3];static u8 position[PIECES];static s16 T[41][3];
/* ---- strips of text over the picture, in points of a screen 160 wide everywhere: place, lap, message; what changes all the time is small */
#define STRIPS 5
static s16 SHADOW[12];
static u8 TOP_STRIP[720] __attribute__((aligned(4))),LOW_STRIP[720] __attribute__((aligned(4))),SAY_STRIP[1280] __attribute__((aligned(4))),TIME_STRIP[180] __attribute__((aligned(4))),SPEED_STRIP[108] __attribute__((aligned(4)));
static const struct{u8 *at;u8 wide,high;u16 size;}strips[STRIPS]={{TOP_STRIP,80,9,720},{LOW_STRIP,80,9,720},{SAY_STRIP,80,16,1280},{TIME_STRIP,20,9,180},{SPEED_STRIP,12,9,108}};
static u8 dirty,said;static u16 say_time;
/* small letters lie on even points and cover their cell; a pair of points comes from two bits of the letter and two bits of its shadow */
static void letters(u8 n,s16 x,const char *s,u8 c){
 u8 pair[16],i,w=strips[n].wide;c=INK(c);for(i=0;i<16;i++)pair[i]=(i&8?c:i&2?0:4)<<4|(i&4?c:i&1?0:4);
 x>>=1;for(;*s;s++,x+=3){const u8 *g=font+mul(*s-32,7);u8 *q=strips[n].at+x,old=0,r;for(r=0;r<8;r++){u8 v=r<7?*g++<<1:0;q[0]=pair[(v>>4&3)<<2|(old>>5&3)];q[1]=pair[(v>>2&3)<<2|(old>>3&3)];q[2]=pair[(v&3)<<2|(old>>1&3)];old=v;q+=w;}}
 dirty|=1<<n;
}
static void large(s16 x,const char *s,u8 c){c=INK(c);for(;*s;s++,x+=8){const u8 *g=font+mul(*s-32,7);s16 r,i,b;for(b=0;b<2;b++)for(r=0;r<14;r++){u8 *q=SAY_STRIP+mul(r+1-b,80),v=g[r>>1];for(i=0;i<5;i++)if(v>>(4-i)&1){s16 a=x+i+1-b;u8 k=b?c:0;q[a>>1]=a&1?q[a>>1]&0xf0|k:q[a>>1]&15|k<<4;}}}}
static void empty(u8 n){memset(strips[n].at,0x44,strips[n].size);dirty|=1<<n;}
static s16 middle(const char *s,u8 half){s16 n=0;while(s[n])n++;return (MID-mul(n,half))&~1;}
static void say(const char *s,u8 c,u16 time){empty(2);large(middle(s,4),s,c);said=1;say_time=time;}
static void line(u8 n,const char *s,u8 c){empty(n);letters(n,middle(s,3),s,c);}
static void send_strips(void){u8 n;for(n=0;n<STRIPS;n++)if(dirty>>n&1){u16 at,size=strips[n].size;for(at=0;at<size;at+=240)part(3+n,at,strips[n].at+at,size-at>240?240:size-at);}dirty=0;}
static void lay(u8 n,s16 x,s16 y){ready();B(10);B(10);B(3+n);W(x*STRIP_K);W(y);W(strips[n].wide*2*STRIP_K);W(strips[n].high);B(4);}
static char num[8];
static void digits(u16 v,u8 n,u8 blank){u8 i=n;num[n]=0;while(i){num[--i]='0'+modu(v,10);v=divu(v,10);}if(blank)for(i=0;i<n-1&&num[i]=='0';i++)num[i]=' ';}
static void time_text(u8 n,s16 x,u16 t,u8 c){static char q[8];u16 s=divu(t,50);q[0]='0'+divu(s,60);q[1]=':';s=modu(s,60);q[2]='0'+divu(s,10);q[3]='0'+modu(s,10);q[4]='.';q[5]='0'+divu(modu(t,50),5);q[6]=0;letters(n,x,q,c);}
/* ---- picture */
static s16 blend(s16 a,s16 b,u16 f){return a+((mul(b-a,f>>1))>>15);}
static s16 along(const s16 *r,s16 a,s16 b,s16 c){return (mul(r[0],a)+mul(r[1],b)+mul(r[2],c))>>14;}
static void model(u8 id,u16 at,u16 n){B(0x26);B(5);B(id);W(at);W(n);}
/* the view turns only, once in a picture; where a piece lies goes with SET_MATRIX and the card does the multiplication */
static void look(const s16 *t){shift(t[0],t[1],t[2]);}
/* the pictures of a machine need not come with the steps: the cars are drawn where they are part/256 of a step later */
static void later(u16 part){u8 i;for(i=0;i<CARS;i++){struct car *q=C+i;u16 o=q->f;KEPT[i]=*q;if(q->down)continue;q->f+=mul(q->v,part)>>8;if(q->f<o)q->k=q->k==PIECES-1?0:q->k+1;}if(!C[0].down){C[0].x+=mul(across>>4,part)>>8;if(C[0].air)C[0].h+=mul(mul(C[0].vh,5)>>4,part)>>4;}}
static void draw_car(u8 i,const s16 *t){
 struct car *q=C+i;s16 m[12],j,a=q->spin,le=0,di=0;u8 k=q->k,n=k==PIECES-1?0:k+1;s16 co=COS(a),si=SIN(a),h=q->h>>8;if(i==0){le=lean>>3;di=dive>>3;h-=spring>>3;}{const s16 *A=axes[k],*E=axes[n];
 if(i==0&&q->down)h+=mul(mul(q->down,96-q->down),40)>>5;
 for(j=0;j<3;j++){s16 r=blend(A[j],E[j],q->f)>>6,d=blend(A[3+j],E[3+j],q->f)>>6,f=blend(A[6+j],E[6+j],q->f)>>6,o=mul((s16)(place_at[n][j]-place_at[k][j]),q->f>>1)>>15;o+=mul(r,q->x)>>8;o+=t[j];if(i==0&&!q->down){SHADOW[j*4]=(mul(r,co)-mul(f,si))>>14;SHADOW[j*4+1]=d;SHADOW[j*4+2]=(mul(f,co)+mul(r,si))>>14;SHADOW[j*4+3]=o-(d>>5);m[j*4+3]=o-(mul(d,h)>>8);{s16 r2=SHADOW[j*4],f2=SHADOW[j*4+2];m[j*4]=r2+(mul(d,le)>>8);m[j*4+2]=f2+(mul(d,di)>>8);m[j*4+1]=d-(mul(r2,le)>>8)-(mul(f2,di)>>8);}continue;}m[j*4+3]=o-(mul(d,h)>>8);m[j*4+1]=d;m[j*4]=(mul(r,co)-mul(f,si))>>14;m[j*4+2]=(mul(f,co)+mul(r,si))>>14;
  SHADOW[j*4]=m[j*4];SHADOW[j*4+1]=d;SHADOW[j*4+2]=m[j*4+2];SHADOW[j*4+3]=o-(d>>5);}}
 ready();if(kind[k]!=1&&!q->down){matrix(0x23,SHADOW);model(1,SHADOW_AT,SHADOW_SIZE);}matrix(0x23,m);model(1,PAINT_AT+mul(my_paint+i&7,64),64);if(i?i&1:my_model)model(1,FORMULA_AT,FORMULA_SIZE);else model(1,CAR_AT,CAR_SIZE);
}
static void draw(u8 title){
 struct car *q=C+driver;u8 k=q->k,n,i,j,c;u16 f=q->f;const u8 *o;u16 count,at;s16 up=M(28)+(eye_h>>3)-(spring>>4),side=eye_x>>3;u8 after[CARS];
 begin();
 /* the eye rides a piece and a half behind the car and looks along the road between them */
 if(f>=0x8000){f-=0x8000;c=1;}else{f+=0x8000;c=2;}k=k>=c?k-c:k+PIECES-c;n=k==PIECES-1?0:k+1;c=n==PIECES-1?0:n+1;
 for(i=0;i<9;i++)EYE_R[i]=blend(eye_axes[n][i],eye_axes[c][i],f);
 if(shake){up+=(shake&2)?M(1)*(s16)shake>>4:-(M(1)*(s16)shake>>4);}
 {s16 wa,wc;u8 b=f<0x8000?(k?k-1:PIECES-1):k,d_=f<0x8000?k:n,e=f<0x8000?n:c;s16 t_=(u16)(f+0x8000)>>1;wa=mul(0x7fff-t_,0x7fff-t_)>>16;wc=mul(t_,t_)>>16; /* a curve over three places, not a broken line */
 for(i=0;i<3;i++)EYE[i]=place_at[d_][i]+(mul((s16)(place_at[b][i]-place_at[d_][i]),wa)>>15)+(mul((s16)(place_at[e][i]-place_at[d_][i]),wc)>>15)+(mul(EYE_R[i],side)>>14)-(mul(EYE_R[3+i],up)>>14);}
 for(i=0;i<3;i++){PIPE[i]=SQUARE(EYE_R[i]>>6);PIPE[4+i]=EYE_R[3+i]>>6;PIPE[8+i]=EYE_R[6+i]>>6;}
 {clear(1);B(0x27);B(4);{s16 x=WIDEN(along(EYE_R,40,-100,-50)),y=along(EYE_R+3,40,-100,-50),z=along(EYE_R+6,40,-100,-50);B(x);B(y);B(z);}B(2);PIPE[3]=PIPE[7]=PIPE[11]=0;matrix(0x29,PIPE);model(1,SKY_AT,SKY_SIZE);}
 o=order+order_from[n];count=order_from[n+1]-order_from[n];
 for(i=0;i<count;i++){u8 p=o[i];position[p]=i;T[i][0]=place_at[p][0]-EYE[0];T[i][1]=place_at[p][1]-EYE[1];T[i][2]=place_at[p][2]-EYE[2];at=floor_at[p+1]-floor_at[p];if(at&&i+26>count){ready();look(T[i]);model(1,floor_at[p],at);}}
 /* a car is drawn after the nearest of the pieces it stands on */
 for(i=0;i<CARS;i++){u8 p=C[i].k,b=position[p],e=255;if(C[i].f<0x7000)e=position[p?p-1:PIECES-1];else if(C[i].f>0x9000)e=position[p==PIECES-1?0:p+1];if(b==255)b=e;else if(e!=255&&e>b)b=e;after[i]=b;}
 for(i=0;i<count;i++){u8 p=o[i];ready();look(T[i]);model(1,piece_at[p],piece_at[p+1]-piece_at[p]);
  for(j=CARS;j;j--)if(after[j-1]==i&&position[C[j-1].k]!=255)draw_car(j-1,T[position[C[j-1].k]]);}
 for(i=0;i<count;i++)position[o[i]]=255;
 effects_of_the_card(title);ready();model(1,FRAME_AT,FRAME_SIZE);send_strips();if(title)lay(0,0,LOGO_H+HIGH/8);if(!title){lay(0,4,8);lay(3,X_TIME,8);lay(4,10,HIGH-17);}lay(1,title?0:4,HIGH-17);if(title){ready();B(10);B(10);B(2);W(LOGO_X);W(HIGH/8);W(LOGO_W);W(LOGO_H);B(4);}if(said)lay(2,0,title?HIGH*5/8:HIGH/4);finish();
}
static void picture(u8 title){
#ifdef PART
 u16 p=PART;later(p);draw(title);{u8 i;for(i=0;i<CARS;i++)C[i]=KEPT[i];}
#else
 draw(title);
#endif
}
/* ---- rules */
static void ahead(struct car *q){u16 o=q->f;q->f+=q->v;if(q->f<o){q->k=q->k==PIECES-1?0:q->k+1;if(q->k==LINE_AT+1)q->lap++;}} /* a piece has 5 m: v / 256 / 50 / 5 * 65536 is v again */
static s16 square(s16 v){return mul(v,v)>>16;}
static const s16 fastest[CARS]={13000,13500,11600,12900,10400,12300,9000}; /* 126 to 190 km/h */
static void computer(u8 i){
 struct car *q=C+i,*o;u8 j;s16 want=mul(target[q->k],skill[i]);s16 e;if(want>fastest[i])want=fastest[i];
 for(j=0;j<CARS;j++){o=C+j;if(j!=i&&!o->down&&(o->k==q->k&&o->f>q->f||o->k==(q->k==PIECES-1?0:q->k+1))){e=o->x-q->x;if(e<M(24)&&e>-M(24)){q->want=o->x>0?o->x-M(30):o->x+M(30);if(want>o->v)want=o->v-200;}}}
 if(!rnd(200))q->want=(s16)rnd(7)*M(10)-M(30);if(q->want>M(34))q->want=M(34);if(q->want<-M(34))q->want=-M(34);
 q->v+=q->v<want?(s16)((TOP+600)-q->v)>>7:-((q->v-want)>>4)-10;q->v+=mul(axes[q->k][7],G)>>15;if(q->v<M(200))q->v=M(200);
 e=q->want-q->x;q->x+=e>16?16:e<-16?-16:e;ahead(q);
}
static void boom(const char *s){C[0].down=96;C[0].air=0;C[0].vh=0;crashes++;effect_(2);shake=24;say(s,11,90);}
static void again(void){u8 i,b=0;struct car *q=C;for(i=0;i<safe_count;i++)if(safe[i]<=q->k)b=safe[i];q->k=b;q->f=0;q->h=0;q->x=0;q->v=0;q->vh=0;q->air=0;q->spin=0;q->down=0;steer=pedal=across=lean=dive=0;eye_x=eye_h=0;}
static void offer(void){say(choice?"AGAIN > MENU <":"> AGAIN < MENU",choice?7:11,0xffff);}
/* after a crash: another go or the menu; silence means another go */
static void answer(u8 s){
 u8 new_=s&~asked;asked=s;ask_time++;if(ask_time<16)return; /* the last movements at the wheel do not choose */
 if(new_&12){choice^=1;effect_(0);offer();}if(new_&16||ask_time>200){asking=0;said=0;if(choice&&new_&16)quit=1;else again();}
}
static void human(u8 s){
 struct car *q=C;s16 v=q->v,w,push,a;const s16 *A=axes[q->k];u8 gap=kind[q->k]==1,rail=kind[q->k]==2;
 if(q->down){if(q->down==1){if(!asking){asking=1;choice=0;ask_time=0;asked=s;offer();}return;}q->down--;q->spin+=30;{q->v-=q->v>>4;if(kind[q->k]!=1)ahead(q);}return;}
 w=square(v);push=(mul(w,bend[q->k])>>8)+(mul(A[4],G)>>14);a=(mul(A[1],G)>>14)-(mul(w,aside[q->k])>>8);
 /* the wheel */
 if(s&8)steer+=steer<0?9:5;else if(s&4)steer-=steer>0?9:5;else steer=steer>6?steer-7:steer<-6?steer+7:0;if(steer>64)steer=64;if(steer<-64)steer=-64;
 v+=mul(A[7],G)>>14;
 /* a heavy car: the pedals come in slowly, without them it rolls on for long; the tyres hold as much as the road pushes them, so a crest is light and a dip holds */
 {s16 to=q->air?0:s&2?-64:s&17?64:0;pedal+=pedal<to?(pedal<0?8:4):pedal>to?(pedal>0?-8:-4):0;}
 if(!q->air){
  if(pedal<0){s16 b=mul(-pedal,210)>>6;v-=v>b?b:v;}else if(pedal>0){s16 e=(TOP+600)-v;v+=mul((e>>8)+(e>>10)+(e>>11)+6,pedal)>>6;}v-=(v>>9)-(pedal>40?v>>9:0);
  if(v<0)v=0;
  {s16 to=(mul(steer,v>4600?46:v/100)>>2)+(mul(a,52)>>4);s16 load=push<56?56:push>190?190:push;if(q->x>M(58)||q->x<-M(58))load>>=1;across+=mul(to-across,load)>>10;}q->x+=across>>4;q->spin+=((steer>>1)+(across>>6)-q->spin)>>2;
  if(a>70||a<-70||s&2&&v>2500)squeal=4;
  if(gap||push<0){q->air=1;q->vh=0;}
 }else{across+=(-across)>>5;q->x+=across>>4;} /* off the road the wheel does nothing: the car flies on and its sideways drift dies down */
 if(q->air){
  q->vh-=push;q->h+=mul(q->vh,5);if(q->vh<-15000)q->vh=-15000;
  if(gap){if(q->h<-M(45)*256L){q->v=v;boom("OUCH!");return;}}
  else if(q->h<=0){if(q->h<-M(9)*256L){q->v=v>>1;boom("TOO SHORT!");return;}if(q->vh<-1600){effect_(5);v-=v>>5;if(q->vh<-4000)shake=8;}springing+=q->vh<-6000?400:-q->vh/15;q->h=0;q->vh=0;q->air=0;if(q->x>M(74)||q->x<-M(74)){q->v=v;boom("OFF THE ROAD!");return;}}
  if(A[4]<0&&(q->h>M(45)*256L||v<3840)||q->h>M(300)*256L){q->v=v>>1;boom("TOO SLOW!");return;}
 }
 if(!q->air){
  if(rail){if(q->x>M(43)){if(q->x>M(70)){boom("INTO THE RAIL!");q->v=v>>1;return;}q->x=M(43);v-=v>>6;if(!(hold&7))effect_(4);}if(q->x<-M(43)){if(q->x<-M(70)){boom("INTO THE RAIL!");q->v=v>>1;return;}q->x=-M(43);v-=v>>6;if(!(hold&7))effect_(4);}}
  else{if(q->x>M(58)||q->x<-M(58)){if(v>5000)v-=150;shake=v>3000?4:0;if(!(hold&7)&&v>1500)effect_(4);}if(q->x>M(95))q->x=M(95);if(q->x<-M(95))q->x=-M(95);}
 }
 /* the body: leans out of a turn, dives under the brakes, sits down when the road pushes */
 {s16 p=q->air?0:push>600?600:push,l=q->air?0:across-(a>300?300:a<-300?-300:a)*2,d=v-q->v;if(l>500)l=500;if(l<-500)l=-500;if(d>120)d=120;if(d<-120)d=-120;lean+=((-l>>1)-lean)>>4;dive+=(d*3-dive)>>4;springing+=(p-pushed)>>3;pushed=p;}
 q->v=v;ahead(q);
}
/* springs and the eye, in every step */
static void settle(void){struct car *q=C+driver;s16 x=(q->x-(q->x>>2))<<3,h=(q->h>>8)-(q->h>>10);if(h>4000)h=4000;springing-=(spring>>4)+(springing>>3);spring+=springing;if(spring>900)spring=900;if(spring<-500)spring=-500;eye_x+=(x-eye_x)>>3;eye_h+=((h<<3)-eye_h)>>2;}
static void contact(void){struct car *q=C,*o;u8 i;if(q->down||q->air)return;for(i=1;i<CARS;i++){s16 e,d;o=C+i;d=o->k-q->k;if(d>1||d<-1)continue;e=o->x-q->x;if(e>M(19)||e<-M(19))continue;d=d*128+((o->f>>9)-(q->f>>9));if(d>108||d<-108)continue; /* 128 is a piece */
  if(d>60){if(q->v>o->v){s16 d_=q->v-o->v;q->v-=(d_>>1)+(d_>>2);o->v+=(d_>>1)+200;effect_(4);shake=6;}}else if(d<-60){if(o->v>q->v)o->v=q->v-(q->v>>3);}else{q->x+=e>0?-30:30;o->want=o->x+(e>0?M(12):-M(12));if(!(hold&7))effect_(4);}}}
static u16 way(const struct car *q){return mul(q->lap,PIECES)+(q->k>LINE_AT?q->k-LINE_AT-1:q->k+PIECES-LINE_AT-1);}
static void rank(void){u8 i;place=1;for(i=1;i<CARS;i++){u16 a=way(C+i),b=way(C);if(a>b||a==b&&C[i].f>C[0].f)place++;}}
static void lineup(u8 rolling){u8 i;asking=quit=0;pedal=across=lean=dive=spring=springing=eye_h=0;pushed=G;eye_x=-M(18)<<3;memset(C,0,sizeof C);memset(position,255,PIECES);for(i=0;i<CARS;i++){struct car *q=C+i;q->k=(i+1)>>1;q->f=i&1?0x3000:0x1000;q->x=q->want=i&1?M(24):-M(24);q->v=rolling?M(300):0;}steer=0;shake=0;wait=clock=lap_from=0;crashes=0;hold=0;}
#include "gen.h"
/* ---- the evening */
static void probe(void){volatile u8 *p=(volatile u8*)PROBE;p[0]=state;p[1]=place;p[2]=C[0].lap;p[3]=C[0].k;p[4]=C[0].v>>8;p[5]=C[0].x>>5;p[6]=crashes;p[7]=C[0].air;p[8]=C[0].h>>16;p[9]=C[0].down;p[10]=asking;p[11]=built;p[12]=my_paint|my_model<<3;}
static void hud(u8 all){
 static u8 l,p,s,t;u8 v=mul(C[0].v>>4,58)>>8,u=divu(clock-lap_from,5);
 if(all){empty(0);empty(1);empty(3);empty(4);letters(0,54,"LAP",11);letters(1,28,"KM/H",11);num[0]='/';num[1]='0'+LAPS;num[2]=0;letters(0,82,num,7);num[1]='0'+CARS;letters(0,12,num,7);if(best!=0xffff){letters(1,X_BEST,"BEST",11);time_text(1,X_BEST_TIME,best,7);}}
 num[1]=0;if(all||p!=place){p=place;num[0]='0'+p;letters(0,6,num,p==1?11:7);}if(all||l!=C[0].lap){l=C[0].lap;num[0]='0'+(l?l>LAPS?LAPS:l:1);letters(0,76,num,7);if(best!=0xffff){letters(1,X_BEST,"BEST",11);time_text(1,X_BEST_TIME,best,7);}}
 if(all||u!=t){t=u;time_text(3,2,clock-lap_from,7);}if(all||v!=s){s=v;digits(v,3,1);letters(4,0,num,7);}
}
static void race(void){
 u16 n;u8 s,old=0;state=0;squeal=0;if(!RACE_MUSIC){playing=0;quiet();}else playing=1;driver=0;lineup(0);said=0;place=CARS;hud(1);say("SERPENTINE",11,60);
 for(;;){
  n=elapsed();while(n--){hold++;s=sticks();if(shake)shake--;if(squeal)squeal--;if(said&&!--say_time)said=0;wait++;
   if(state==0){if(wait==80){say("3",10,40);effect_(0);}if(wait==130){say("2",15,40);effect_(0);}if(wait==180){say("1",11,40);effect_(0);}if(wait==230){say("GO!",7,50);effect_(1);state=1;wait=0;}continue;}
   {u8 i;for(i=1;i<CARS;i++)computer(i);}
   if(state==1){old=C[0].lap;if(asking){answer(s);if(quit)return;}else human(s);contact();clock++;if(C[0].lap!=old&&C[0].lap>1&&!C[0].down){u16 t=clock-lap_from;if(t<best)best=t;lap_from=clock;effect_(1);if(C[0].lap>LAPS){rank();state=2;wait=0;say(place==1?"YOU WIN!":place==2?"SECOND!":place==3?"THIRD!":"NO PODIUM...",place==1?11:7,300);}else say(C[0].lap==LAPS?"LAST LAP":"NEXT LAP",11,70);}}
   else{across=lean=dive=0;computer(0);C[0].h=0;C[0].air=0;C[0].spin=0;C[0].down=0;if(wait>300||wait>80&&s&16)return;}
   settle();
  }
  if(state==1)rank();if(state!=2)hud(0);engine(state==0?(sticks()&17?90+(wait&7)*2:40):40+(C[0].v>>6)+(C[0].air?30:0));brake(squeal);if(state)picture(0);else draw(0);probe();
 }
}
/* the garage: colours to the sides, models up and down */
static void garage(void){
 u8 old=16,s,go=0;u16 turning_=0,n;line(1,GARAGE_HINT,7);
 while(!go){n=elapsed();while(n--){turning_++;s=sticks();{u8 d=s&~old;old=s;if(d&8)my_paint=my_paint+1&7;if(d&4)my_paint=my_paint-1&7;if(d&3&&ITEMS==5)my_model^=1;if(d&15)effect_(0);if(d&16)go=1;}}
  {s16 a=mul(SIN(turning_*3),190)>>14,si=SIN(a),co=COS(a),m[12];begin();clear(MAT_night);ready();B(3);B(9);W(0);W(HIGH*5/8);W(WIDE);W(HIGH*3/8);B(MAT(road));B(3);B(9);W(0);W(HIGH*5/8);W(WIDE);W(2);B(MAT(white));memset(m,0,sizeof m);
   m[0]=SQUARE(256);m[5]=248;m[6]=-62;m[7]=M(15);m[9]=62;m[10]=248;m[11]=M(46);matrix(0x29,m);{s8 x=WIDEN(-50),y=-90,z=-70;B(0x27);B(4);B(x);B(y);B(z);B(1);}
   memset(m,0,sizeof m);m[0]=co>>6;m[2]=si>>6;m[5]=256;m[8]=-si>>6;m[10]=co>>6;ready();matrix(0x23,m);model(1,SHADOW_AT,SHADOW_SIZE);model(1,PAINT_AT+mul(my_paint,64),64);if(my_model)model(1,FORMULA_AT,FORMULA_SIZE);else model(1,CAR_AT,CAR_SIZE);
   ready();model(1,FRAME_AT,FRAME_SIZE);send_strips();lay(1,0,HIGH-17);finish();probe();}}
 effect(1,64);
}
/* the editor: a map of the ring, seven things to change */
static const char *const names[TRICKS]={"NOTHING","LOOP","CORKSCREW","JUMP","HUMPS","BRIDGE"};static const u8 marks[TRICKS]={MAT_grey,MAT_red,MAT_yellow,MAT_white,MAT_road2,MAT_blue};
static void dot(s16 x,s16 z,u8 size,u8 m){B(3);B(9);W(WIDE/2+(SQUARE(mul(x,5)>>3)>>8)-size/2);W(HIGH/2+4-(mul(z,5)>>11)-size/2);W(WIDE<200?(size+1)/2:size);W(size);B(m);}
static void editor(void){
 u8 old=16,s,go=0,at=0,held=0,fresh=1;u16 n,i;static char t[16];if(plan_shape>=SHAPES)plan_shape=0;form_ring(8);line(1,"UP AND DOWN CHANGE",7);
 while(!go){n=elapsed();while(n--){s=sticks();{u8 d=s&~old;old=s;held=s&3?held+1:0;if(held>25){held=21;d|=s&3;}if(d&8)at=at==SLOTS?0:at+1;if(d&4)at=at?at-1:SLOTS;
   if(d&3){if(!at){plan_shape=d&1?(plan_shape>=SHAPES-1?0:plan_shape+1):(plan_shape?plan_shape-1:SHAPES-1);form_ring(8);}else plan[at-1]=d&1?(plan[at-1]==TRICKS-1?0:plan[at-1]+1):(plan[at-1]?plan[at-1]-1:TRICKS-1);}
   if(d&15){fresh=1;effect_(0);}if(d&16)go=1;}}
  if(fresh){const char *p=at?names[plan[at-1]]:"SHAPE";s16 k=0;fresh=0;if(at){t[k++]='0'+at;t[k++]=':';t[k++]=' ';}while(*p)t[k++]=*p++;if(!at){t[k++]=' ';digits(plan_shape,2,0);t[k++]=num[0];t[k++]=num[1];}t[k]=0;say(t,11,0xffff);}
  begin();clear(MAT_night);for(i=0;i<128;i++){s16 x,z;ring((u32)i<<9,&x,&z);if(!(i&15))ready();dot(x,z,4,MAT(grey));}
  {s16 x,z;ring(0,&x,&z);ready();dot(x,z,8,MAT(white));for(i=0;i<SLOTS;i++){u32 a=divu((u32)(trick_at[i]+(plan[i]==LOOP?0:40))<<12,around);ring(a<<4,&x,&z);ready();if(at==i+1)dot(x,z,16,MAT(white));dot(x,z,12,marks[plan[i]]);}}
  ready();model(1,FRAME_AT,FRAME_SIZE);send_strips();lay(2,0,HIGH/2-5);lay(1,0,HIGH-17);finish();probe();}
 said=0;
}
static void any_track(void){u8 i,k;plan_shape=rnd(100);for(i=0;i<SLOTS;i++)plan[i]=i<TRICKS-1?i+1:1+rnd(TRICKS-1);for(i=SLOTS-1;i;i--){u8 t=plan[k=rnd(i+1)];plan[k]=plan[i];plan[i]=t;}}
static void code_line(void){static char t[24];static const char sign[TRICKS+1]="-LCJHB";u8 i;const char *p="TRACK ";s16 k=0;if(!built){line(1,"GAS: FIRE OR UP",7);return;}while(*p)t[k++]=*p++;digits(plan_shape,2,0);t[k++]=num[0];t[k++]=num[1];t[k++]=' ';for(i=0;i<SLOTS;i++)t[k++]=sign[plan[i]];t[k]=0;line(1,t,7);}
static void evening(void){
 static const char *const items[ITEMS]={"< RACE >","< GARAGE >",
#ifndef DEMO
 "< RANDOM TRACK >",
#endif
 "< EDITOR >","< SHOW TRACK >"};
 u16 n;u8 i,old=16,item=0;static const char *const gpus[3]={"< GPU LOW >","< GPU MED >","< GPU HIGH >"};best=0xffff;
#define LABEL (item==ITEMS?gpus[gpu_]:items[item])
 for(;;){state=9;playing=2;engine(0);brake(0);lineup(1);driver=1;code_line();line(0,"ZBYSO AND GAABA 2027",7);say(LABEL,11,0xffff);wait=0;old=16;
  for(;;){n=elapsed();while(n--){u8 s=sticks(),d=s&~old;old=s;hold++;wait++;for(i=0;i<CARS;i++)computer(i);settle();if(d&8)item=item==ITEMS?0:item+1;if(d&4)item=item?item-1:ITEMS;if(d&16&&item==ITEMS){gpu_=gpu_==2?0:gpu_+1;d|=8;}if(d&12){say(LABEL,11,0xffff);effect_(0);}if(d&16&&item!=ITEMS)goto go;}if(wait>900){wait=0;driver=driver==CARS-1?0:driver+1;}picture(1);probe();}
  go:effect_(1);if(ITEMS==4&&item>1)item++;if(item==1){state=8;garage();item=0;continue;}
  if(item==2){any_track();state=7;}if(item==3){state=7;probe();editor();}if(item==2||item==3){probe();construct();best=0xffff;}if(item==4&&built){progress(1);show_track();load_track();built=0;best=0xffff;}
  race();item=0;}
}
/* every machine calls this once the card answers */
static void card_ready(void){
 u8 i;ready();B(0x21);B(8);W(WIDE/2);W(HORIZON);W(FOCAL);W(160);for(i=0;i<MATERIALS;i++){ready();B(2);B(6);B(materials[i][0]);B(materials[i][1]!=materials[i][2]);B(materials[i][1]);B(materials[i][2]);B(1);B(0);}
 load_track();whole(2,LOGO_WIDE,40,logo);for(i=0;i<STRIPS;i++)upload(3+i,strips[i].wide*2,strips[i].high);
}
