/* SERPENTINE DELUXE for the ZX Spectrum, C64 and Atari XE with the G3P V1: loops, corkscrews and jumps on three tracks against four cars. The processor makes
 * the triangles of the chosen track once; then it sends only where every piece lies and the card does the turning. 25 steps in a second. GPL-3.0-only. */
#include "race.h"
#include "tables.h"
#define CARS 5
#define ROW1 (PANEL_H>16)
#define ROW2 (PANEL_H-7)
#define LAPS 4
#define LINE_AT 4
#define M(d) ((s16)((d)*128/5))     /* decimetres in 8.8 */
#define TOP 34000u                  /* 1/65536 of a piece in a step: 65 m/s */
#define G 922                       /* twice the gravity of the arcade, 22 m/s2, in a step */
#define WORD(h,l) (((u16)(h)<<8)|(l))
#define KIND(k) (sorts[THING[k]]&3)
#define COL(n) ((const s8*)columns+(u16)(n)*PIECES)
u8 PIECES;static const u8 *columns,*safe,*THING,*LIST;static const s8 *AX[9],*BEND,*ASIDE;static const u8 *TARGET;
s16 EYE[3];u8 ORDER[20],order_i,ATL[200],ATH[200];u8 POS[200];
/* cars: piece, place on it, speed, across, where they want to go, laps */
u8 K[CARS],LAP[CARS];u16 F[CARS],V[CARS];s16 X[CARS],WANT[CARS];
static s16 H,VH,across,lean,dive,spring,springing,pushed,eye_x,eye_h;static s8 steer,pedal;static u8 down,air,spin,my_paint;
static u8 PANEL[LINE*PANEL_H],MSG[LINE*12];static u8 course,built,dirty0,dirty1,turnstep,said,saylen,rank,crashes,driver,shake,asking,choice,quit,asked,ask_time;static u16 seed;
static u8 rnd(u8 n){seed^=seed<<7;seed^=seed>>9;seed^=seed<<8;return ((u16)(u8)seed*n)>>8;}
/* ---- texts */
static void letters(u8 *at,const char *s,u8 c){u8 r,v,hi;const u8 *g;u8 *q;c=INK(c);hi=c<<4;for(;*s;s++,at+=3){g=font+(u16)(u8)(*s-32)*7;q=at;for(r=0;r<7;r++){v=*g++;q[0]=(v&16?hi:0)|(v&8?c:0);q[1]=(v&4?hi:0)|(v&2?c:0);q[2]=v&1?hi:0;q+=LINE;}}}
static void text(u8 x,u8 y,const char *s,u8 c){if(y<dirty0)dirty0=y;if(y+7>dirty1)dirty1=y+7;letters(PANEL+(u16)y*LINE+x,s,c);}
static void wipe(void){u8 *p=PANEL;u16 n=LINE*PANEL_H;while(n--)*p++=0;dirty0=0;dirty1=PANEL_H;}
static u8 width(const char *s){u8 n=0;while(*s++)n+=3;return n;}
static void centre(u8 y,const char *s,u8 c){u8 x,*p=PANEL+(u16)y*LINE;u16 n=LINE*7;while(n--)*p++=0;x=(LINE-width(s))>>1;text(x,y,s,c);}
static void say(const char *s,u8 time){u8 i,*p=MSG;u16 n=LINE*12;while(n--)*p++=0;saylen=(width(s)+5)&254;letters(MSG+LINE*3+2,s,2);for(p=MSG,i=0;i<12;i++,p+=LINE){ready();put(8);put(LINE+3);put(7);putw((u16)i*LINE);putn(p,LINE);}said=time;}
static char num[6];static const u16 tens[4]={1,10,100,1000};
static void digits(u16 v,u8 n){u8 k,i=0;u16 t;num[n]=0;while(n){t=tens[--n];k='0';while(v>=t){v-=t;k++;}num[i++]=k;}}
static void lead(u8 n){u8 i;for(i=0;i<n-1&&num[i]=='0';i++)num[i]=' ';}
/* ---- packets */
static const u8 TAIL[10]={9,6,6,0,0,VIEW_H,0,255,15,0};
static void layer(u8 id,u8 x,s16 y,u8 w,u8 h,s16 sx,u8 key){put(11);put(14);put(id);putw(x);putw(y);putw(w);putw(h);putw(sx);putw(0);put(key);}
static void mesh(u8 n){put(0x26);put(5);put(1);put(mesh_lo[n]);put(mesh_hi[n]);put(size_lo[n]);put(size_hi[n]);}
static void finish(void){while(dirty0<dirty1){ready();put(8);put(LINE+3);put(6);putw((u16)dirty0*LINE);putn(PANEL+(u16)dirty0*LINE,LINE);dirty0++;}dirty0=PANEL_H;dirty1=0;ready();putn(TAIL,10);sent(0);}
/* ---- places */
const s8 *AX0;
static u8 after(u8 k){return ++k==PIECES?0:k;}
static u8 before(u8 k){return k?k-1:PIECES-1;}
static s16 place(u8 j,u8 k){return j==0?(s16)WORD(PXH[k],PXL[k]):j==1?(s16)WORD(PYH[k],PYL[k]):(s16)WORD(PZH[k],PZL[k]);}
/* ---- a new track: triangles go from here straight to the card */
typedef s16 point[3];static u16 at;static u8 here;static s16 base[2][3];
static void corner(const s16 *p){putw(p[0]);putw(p[1]);putw(p[2]);}
static void three(const s16 *a,const s16 *b,const s16 *c,u8 m){ready();put(8);put(24);put(1);putw(at);at+=21;put(0x22);put(19);corner(a);corner(b);corner(c);put(m);}
static void four(const s16 *a,const s16 *b,const s16 *c,const s16 *d,u8 m){three(a,b,c,m);three(a,c,d,m);}
/* a point x across and h above the road at the beginning (e 0) or the end of the piece */
static void edge(u8 e,s16 x,s16 h,s16 *p){u8 j,k=e?after(here):here;for(j=0;j<3;j++){p[j]=base[e][j];p[j]+=MQ(x,AX[j][k]);if(h)p[j]-=MQ(h,AX[3+j][k]);}}
static void flat(s16 x,s16 h,s16 *p){p[0]=MQ(x,AX[0][here]);p[2]=MQ(x,AX[2][here]);p[1]=-place(1,here)-h;} /* beside the road, from the ground */
static void tree(s16 x){point a,b,c;flat(x-60,0,a);flat(x,500,b);flat(x+60,0,c);three(a,b,c,7);flat(x-560,300,a);flat(x,1700,b);flat(x+560,300,c);three(a,b,c,8);flat(x,300,a);flat(x+40,1650,b);three(a,b,c,10);}
static void patch(s16 x){point a,b,c;flat(x-700,0,a);flat(x+700,0,b);flat(x,0,c);c[0]+=MQ(900,AX[6][here]);c[2]+=MQ(900,AX[8][here]);three(a,c,b,2);}
static void piece(void){
 u8 s=here,t=after(s),k=KIND(s),trick=sorts[THING[s]]>>2,odd=s&1,v=stuff[THING[s]],j,m;s16 w=k==2?1382:1203,x;point a,b,c,d,e,f;
 for(j=0;j<3;j++){base[0][j]=0;base[1][j]=place(j,t)-place(j,s)+(k==1?0:SMUL(36,AX[6+j][s]));}
 if(v&8)patch(-2816);if(v&16)patch(2816);if(v&1)tree(v&4?-3840:-2560);if(v&2)tree(v&4?3840:2560);
 if(k==1)return;
 edge(0,-w,0,a);edge(1,-w,0,b);edge(1,w,0,c);edge(0,w,0,d);
 if(v&32)for(j=0;j<2;j++){edge(0,j?920:-920,0,e);for(m=0;m<3;m++)f[m]=e[m]+MQ(230,AX[6+m][s]);{point g,h;g[0]=e[0];g[2]=e[2];h[0]=f[0];h[2]=f[2];g[1]=h[1]=-place(1,s);four(e,g,h,f,9);}}
 if(k==0){m=odd?5:4;edge(0,-1382,0,e);edge(1,-1382,0,f);four(e,f,b,a,m);edge(0,1382,0,e);edge(1,1382,0,f);four(d,c,f,e,m);}
 four(a,b,c,d,s==LINE_AT?6:odd?12:3);
 if(s==LINE_AT){for(j=0;j<4;j++){x=-w+(s16)j*(w>>1);edge(j&1,x,0,e);{point g,h,i;edge(j&1,x+(w>>1),0,g);h[0]=(base[1][0]>>1)+MQ(x+(w>>1),AX[0][s]);h[1]=(base[1][1]>>1)+MQ(x+(w>>1),AX[1][s]);h[2]=(base[1][2]>>1)+MQ(x+(w>>1),AX[2][s]);for(m=0;m<3;m++)i[m]=h[m]-MQ(w>>1,AX[m][s]);if(j&1)four(i,e,g,h,4);else four(e,i,h,g,4);}}}
 else if(odd){edge(0,-50,0,a);edge(1,-50,0,b);edge(1,50,0,c);edge(0,50,0,d);four(a,b,c,d,4);}
 if(k==2){m=odd?5:4;for(j=0;j<2;j++){x=j?1382:-1382;edge(0,x,0,a);edge(1,x,0,b);edge(1,x,trick?160:205,c);edge(0,x,trick?160:205,d);four(a,b,c,d,m);}}
 if(s==LINE_AT){for(j=0;j<2;j++){x=j?1587:-1587;edge(0,x,0,a);edge(0,x,1792,b);x=j?1440:-1440;edge(0,x,1792,c);edge(0,x,0,d);four(a,b,c,d,9);}edge(0,-1587,1300,a);edge(0,-1587,1792,b);edge(0,1587,1792,c);edge(0,1587,1300,d);four(a,b,c,d,5);for(x=-1400;x<1400;x+=700){edge(0,x,1400,a);edge(0,x,1690,b);edge(0,x+350,1690,c);edge(0,x+350,1400,d);four(a,b,c,d,4);}}
 if(v&64){s8 g=ASIDE[s]>0?-1:1;x=g>0?1900:-1900;edge(0,x-358,128,a);edge(0,x-358,614,b);edge(0,x+358,614,c);edge(0,x+358,128,d);four(a,b,c,d,13);j=g>0;edge(0,j?x+230:x-230,205,a);edge(0,j?x+230:x-230,538,b);edge(0,j?x-230:x+230,371,c);three(a,b,c,6);}
}
static void choose(u8 n){
 u8 i;columns=tracks[n];PIECES=lengths[n];PXL=columns;PXH=PXL+PIECES;PYL=PXH+PIECES;PYH=PYL+PIECES;PZL=PYH+PIECES;PZH=PZL+PIECES;for(i=0;i<9;i++)AX[i]=COL(6+i);AX0=AX[0];BEND=COL(15);ASIDE=COL(16);TARGET=(const u8*)COL(17);THING=(const u8*)COL(18);LIST=(const u8*)COL(19);safe=(const u8*)COL(20);course=n;
}
static void construct(u8 n){
 u8 i;choose(n);theme(n);ready();mesh(MESH_THEME+n);engine(0);wipe();centre(ROW1,"BUILDING",1);centre(ROW2,names[n],2);at=TRACK_AT;
 for(here=0;here<PIECES;here++){ATL[here]=at;ATH[here]=at>>8;piece();if(!(here&7)){while(pending>1);ready();put(1);put(1);put(0);ready();layer(8,0,14,WIDE,LOGO_H,0,4);put(3);put(9);putw(WIDE/2-48);putw(60);putw((here>>1)+4);putw(4);put(5);finish();}}
 ATL[PIECES]=at;ATH[PIECES]=at>>8;for(i=0;i<200;i++)POS[i]=0;built=n;
}
/* ---- picture */
static void draw_car(u8 i){
 static s8 *m;static s16 h;static s8 le,di,si,co,r,d,f;static u8 j;bk=K[i];bn=after(bk);bf=F[i]>>9;mix9();frac=F[i];carpos(X[i]);
 ready();if(i==0){
  h=H-(spring>>3);if(down)h+=(s16)SMUL(down<<1,(48-down)<<1)<<4;le=lean>>4;di=dive>>4;si=sine[spin];co=sine[(u8)(spin+64)];
  if(spin)for(m=MIX,j=0;j<3;j++,m++){r=m[0];f=m[6];m[0]=SMUL(r,co);m[0]-=SMUL(f,si);m[6]=SMUL(f,co);m[6]+=SMUL(r,si);}
  if(KIND(bk)!=1&&!down){sendm(0x23);mesh(MESH_SHADOW);}
  O[0]-=MQ(h,MIX[3]);O[1]-=MQ(h,MIX[4]);O[2]-=MQ(h,MIX[5]);
  if(le|di)for(m=MIX,j=0;j<3;j++,m++){r=m[0];d=m[3];f=m[6];m[0]+=SMUL(d,le);m[3]-=SMUL(r,le);m[3]-=SMUL(f,di);m[6]+=SMUL(d,di);}
 }else if(KIND(bk)!=1){sendm(0x23);mesh(MESH_SHADOW);}
 sendm(0x23);mesh(MESH_PAINT+(i?i-1==my_paint?3+(i==4):i-1:my_paint));mesh(MESH_CAR);
}
static void draw(u8 title){
 static u8 where[CARS];u8 i,j,k=K[driver],n,b,e,p,q,count;u16 f=F[driver],t,u;s16 up,side;
 k=before(k);if(f<0x8000)k=before(k);f^=0x8000; /* the eye rides a piece and a half behind */
 n=after(k);bk=k;bn=n;bf=f>>9;mix9();
 up=M(28)+(eye_h>>3)-(spring>>4);side=eye_x>>3;if(shake)up+=shake&2?M(1):-M(1);
 if(f<0x8000){b=before(k);p=k;e=n;}else{b=k;p=n;e=after(n);}t=f+0x8000;u=~t;t=MUL(t,t>>1);u=MUL(u,u>>1);
 pb=b;pe=e;bk=p;frat=t;frau=u;eyepos();for(j=0;j<3;j++){EYE[j]+=MQ(side,MIX[j]);EYE[j]-=MQ(up,MIX[3+j]);}
 runs=orders+order_at[LIST[n]];count=decode(n);
 for(j=0;j<CARS;j++){p=K[j];b=POS[p];q=F[j]>>8;q=q<112?before(p):q>144?after(p):p;if(POS[q]>b)b=POS[q];where[j]=POS[p]?b:0;}
 while(pending>1);ready();put(1);put(1);put(sky_colour[course]);
 put(0x27);put(4);for(i=0;i<9;i+=3){s8 l=SMUL(MIX[i],40);l+=SMUL(MIX[i+1],-100);l+=SMUL(MIX[i+2],-50);put(l);}put(2);
 sendv();mesh(MESH_SKY);
 order_i=0;for(i=0;i<count;){for(e=count,j=0;j<CARS;j++)if(where[j]&&where[j]<=e)e=where[j];pieces(e-i);i=e;for(j=CARS;j;)if(where[--j]&&where[j]<=e){draw_car(j);where[j]=0;}}
 while(count)POS[ORDER[--count]]=0;
 ready();if(title)layer(8,0,3,WIDE,LOGO_H,0,4);if(said)layer(7,(WIDE>>1)-saylen,title?LOGO_H+8:12,saylen<<1,12,0,255);finish();
}
/* ---- rules */
static void ahead(u8 i){u16 o=F[i];F[i]+=V[i];if(F[i]<o){K[i]=after(K[i]);if(K[i]==LINE_AT+1)LAP[i]++;}}
static void computer(u8 i){ /* six times in a second; advance() moves the cars in every step */
 static u8 j,d,k,f;static u16 want,v,w;static s16 e,x;k=K[i];v=V[i];x=X[i];f=F[i]>>8;if(!rnd(20))WANT[i]=(s16)rnd(7)*M(10)-M(30);
 for(j=0;j<CARS;j++){d=K[j]-k;if(d>1){if(k!=PIECES-1||K[j])continue;}else if(!d&&(u8)(F[j]>>8)<=f)continue;if(j==i||!j&&down)continue;e=X[j];w=V[j];if(e-x<M(24)&&e-x>-M(24)){WANT[i]=e>0?e-M(30):e+M(30);if(v>w)v=w-(w>>5);}}
 want=MUL((u16)TARGET[k]<<10,skill[i]);if(want>tops[i])want=tops[i];if(v<want)v+=(TOP+1200-v)>>4;else v-=((v-want)>>2)+80;v+=MQ(G,AX[7][k]);if(v<13000)v=13000;V[i]=v;
}
static void computers(void){u8 i=turnstep&3;computer(i+1);advance();}
static void boom(const char *s){down=48;air=0;VH=0;crashes++;effect(2);shake=12;say(s,45);}
static void again(void){u8 i,b=safe[0];for(i=0;i<15&&safe[i];i++)if(safe[i]<=K[0])b=safe[i];K[0]=b;F[0]=0;H=X[0]=0;V[0]=0;VH=0;air=spin=down=0;steer=pedal=0;across=lean=dive=eye_x=eye_h=0;}
static void offer(void){say(choice?"AGAIN > MENU <":"> AGAIN < MENU",255);}
static void answer(u8 s){u8 new_=s&~asked;asked=s;said=255;if(++ask_time<8)return;if(new_&12){choice^=1;effect(0);offer();}if(new_&16||ask_time>100){asking=0;said=0;if(choice&&new_&16)quit=1;else again();}}
static void human(u8 s){
 u8 k=K[0],kd=KIND(k),sp;u16 v=V[0],w,load;s16 push,a,x=X[0],to;
 if(down){if(down==1){if(!asking){asking=1;choice=0;ask_time=0;asked=s;offer();}return;}down--;spin+=15;V[0]=v-(v>>3);if(kd!=1)ahead(0);return;}
 w=MUL(v,v>>1);push=MQ(w,BEND[k]);push+=MQ(G/2,AX[4][k]);a=MQ(G/2,AX[1][k]);a-=MQ(w>>1,ASIDE[k]);
 if(s&8)steer+=steer<0?18:10;else if(s&4)steer-=steer>0?18:10;else steer=steer>13?steer-14:steer<-13?steer+14:0;if(steer>64)steer=64;if(steer<-64)steer=-64;
 {s8 t=air?0:s&2?-64:s&17?64:0;if(pedal<t)pedal+=pedal<0?16:8;else if(pedal>t)pedal-=pedal>0?16:8;} /* a heavy car: the pedals come in slowly */
 v+=MQ(G/2,AX[7][k]);if(v>60000u)v=0;
 if(!air){
  if(pedal<0){load=(u16)(-pedal)*13;v=v>load?v-load:0;}else if(pedal>0){load=TOP+1200-v;v+=SMUL((load>>9)+(load>>11)+(load>>12)+6,pedal)<<3;if(pedal<40)v-=v>>8;}else v-=v>>8;
  sp=v>9472?37:v>>8;to=MQ((s16)((u16)sp<<6),steer);to+=(to>>2)+a+(a>>1)+(a>>4);load=push<230?230:push>775?775:push;if(x>M(58)||x<-M(58))load>>=1;across+=MUL(load<<5,to-across);x+=across>>4;
  to=(steer>>3)+(across>>9);spin+=(s8)(to-(s8)spin)>>1;
  if((a>290||a<-290||s&2&&v>5000)&&!(turnstep&7))effect(5);
  if(kd==1||push<0){air=1;VH=0;}
 }else{across+=(-across)>>4;x+=across>>4;} /* off the road the wheel does nothing */
 if(air){
  VH-=push;H+=(VH>>6)+(VH>>8);
  if(kd==1){if(H<-M(45)){V[0]=v;boom("OUCH!");return;}}
  else if(H<=0){if(H<-M(16)){V[0]=v>>1;boom("TOO SHORT!");return;}if(VH<-3300){effect(3);v-=v>>5;if(VH<-8000)shake=5;}springing+=VH<-12000?700:-(VH>>4);H=0;VH=0;air=0;if(x>M(74)||x<-M(74)){V[0]=v;boom("OFF THE ROAD!");return;}}
  if(AX[4][k]<0&&(H>M(45)||v<7900)||H>7680){V[0]=v>>1;boom("TOO SLOW!");return;}
 }
 if(!air){
  if(kd==2){if(x>M(43)||x<-M(43)){if(x>M(70)||x<-M(70)){V[0]=v>>1;X[0]=x;boom("INTO THE RAIL!");return;}x=x>0?M(43):-M(43);v-=v>>5;if(!(turnstep&3))effect(4);}}
  else{if(x>M(58)||x<-M(58)){if(v>9500)v-=600;shake=v>6000?3:0;if(!(turnstep&3)&&v>3000)effect(4);}if(x>M(95))x=M(95);if(x<-M(95))x=-M(95);}
 }
 to=air?0:push>2400?2400:push;springing+=(to-pushed)>>2;pushed=to;lean+=((-across>>3)-lean)>>3;dive+=((air?0:pedal<<1)-dive)>>3;if(lean>300)lean=300;if(lean<-300)lean=-300;
 V[0]=v;X[0]=x;ahead(0);
}
static void settle(void){s16 x=X[driver],h=driver?0:H;x=(x-(x>>2))<<3;h-=h>>2;if(h>4000)h=4000;springing-=(spring>>2)+(springing>>2);spring+=springing>>1;if(spring>900)spring=900;if(spring<-500)spring=-500;eye_x+=(x-eye_x)>>2;eye_h+=((h<<3)-eye_h)>>1;if(shake)shake--;}
static void contact(void){
 u8 i,d;s16 e,q;u16 v;if(down||air)return;
 for(i=1;i<CARS;i++){d=K[i]-K[0]+1;if(d>2)continue;e=X[i]-X[0];if(e>M(19)||e<-M(19))continue;q=(s16)WORD(d,F[i]>>8)-256-(F[0]>>8);if(q>=216||q<=-216)continue;
  if(q>120){if(V[0]>V[i]){v=V[0]-V[i];V[0]-=(v>>1)+(v>>2);V[i]+=(v>>1)+400;effect(3);shake=4;}}
  else if(q<-120){if(V[i]>V[0])V[i]=V[0]-(V[0]>>3);}else{X[0]+=e>0?-50:50;WANT[i]=X[i]+(e>0?M(12):-M(12));if(!(turnstep&3))effect(4);}}
}
static u8 way(u8 i){return K[i]>LINE_AT?K[i]-LINE_AT-1:K[i]+PIECES-LINE_AT-1;}
static void ranking(void){u8 i,r=1,l=LAP[0],p=way(0),q;for(i=1;i<CARS;i++){q=way(i);if(LAP[i]>l||LAP[i]==l&&(q>p||q==p&&F[i]>F[0]))r++;}rank=r;}
static void lineup(u8 rolling){
 u8 i;for(i=0;i<CARS;i++){K[i]=(i+1)>>1;F[i]=i&1?0x3000:0x1000;LAP[i]=0;V[i]=rolling?16000:0;X[i]=WANT[i]=i&1?M(24):-M(24);}
 H=VH=across=lean=dive=spring=springing=eye_h=0;pushed=457;steer=pedal=0;down=air=spin=shake=asking=quit=0;eye_x=-M(18)<<3;turnstep=0;said=0;driver=rolling;crashes=0;ranking();
}
/* ---- time, panel */
static u8 last_tick,half,old_stick;
static u8 steps(void){u8 n;while(ticks==last_tick);n=(u8)ticks-last_tick;last_tick=ticks;n+=half;half=n&1;n>>=1;return n>5?5:n;}
static u8 pressed(void){u8 s=stick(0),p=s&~old_stick;old_stick=s;return p;}
static u8 shown_rank,shown_lap;static u16 best,laptime;
static void probe(u8 l){tell(0,l);tell(1,course);tell(2,rank);tell(3,LAP[0]);tell(4,V[0]>>8);tell(5,air);tell(6,crashes);tell(7,K[0]);tell(8,(u8)(X[0]>>5));tell(9,down);tell(10,asking);tell(11,(u8)(H>>6));tell(12,my_paint);}
static void clock_text(u8 x,u8 y,u16 t,u8 c){u8 m='0';while(t>=600){t-=600;m++;}num[0]=m;num[1]=':';num[2]=0;text(x,y,num,c);digits(t,3);num[4]=0;num[3]=num[2];num[2]='.';text(x+6,y,num,c);}
static void hud(u8 all){
 if(all){wipe();text(1,ROW1,"P",1);text(LINE/2-15,ROW1,"LAP",1);text(LINE-10,ROW2,"KMH",1);shown_rank=shown_lap=255;text(LINE/2-3,ROW1,"/4",2);clock_text(1,ROW2,0,2);}
 if(rank!=shown_rank){shown_rank=rank;digits(rank,1);text(5,ROW1,num,2);text(8,ROW1,"/5",1);}
 if(LAP[0]!=shown_lap){shown_lap=LAP[0];digits(shown_lap?shown_lap>LAPS?LAPS:shown_lap:1,1);text(LINE/2-6,ROW1,num,2);}
}
static const char *const results[5]={"YOU WIN!","SECOND!","THIRD!","NO PODIUM...","DEAD LAST!"};
static void race(void){
 u8 k,phase=0,s,tick=0,lap;u16 t=0;music(0);lineup(0);laptime=0;hud(1);if(best!=9999){text(LINE-13,ROW1,"",1);clock_text(LINE-19,ROW1,(best<<1)/5,1);}say(names[course],50);engine(4);
 for(;;){k=steps();while(k--){turnstep++;t++;if(said&&!asking)said--;s=stick(0);
   if(phase==0){if(t==50){say("3",22);effect(0);}if(t==75){say("2",22);effect(0);}if(t==100){say("1",22);effect(0);}if(t==125){say("GO!",30);effect(1);phase=1;t=0;}engine(s&17?30+(turnstep&7):6);continue;}
   computers();lap=LAP[0];
   if(phase==1){if(asking){answer(s);if(quit){engine(0);return;}}else human(s);contact();if(++laptime>9999)laptime=9999;engine((V[0]>>8)+6+(turnstep&1)+(air?20:0));
    if(LAP[0]!=lap&&lap&&!down){effect(1);if(laptime<best)best=laptime;clock_text(LINE-19,ROW1,(best<<1)/5,1);if(LAP[0]>LAPS){phase=2;t=0;ranking();hud(0);say(results[rank-1],250);}else say(LAP[0]==LAPS?"LAST LAP":"NEXT LAP",40);laptime=0;}}
   else{across=lean=dive=0;air=down=spin=0;H=0;if(!(turnstep&3))computer(0);ahead(0);engine((V[0]>>8)+6);if(t>150||t>40&&s&16){engine(0);return;}}
   settle();}
  if(phase==1&&!(++tick&3)){ranking();hud(0);digits(MUL(V[0],450),3);lead(3);text(LINE-20,ROW2,num,2);}if(phase==1&&(tick&7)==2)clock_text(1,ROW2,(laptime<<1)/5,2);
  draw(0);probe(phase);if(said==1)said=0;}
}
static u8 title(void){
 u8 c=course,s,k;u16 n=0;engine(0);music(1);lineup(1);wipe();centre(ROW1,menu[c],2);centre(ROW2,"FIRE=RACE UP=PAINT",1);old_stick=16;
 for(;;){k=steps();while(k--){turnstep++;n++;computers();if(!(turnstep&3))computer(0);ahead(0);settle();}s=pressed();if(s&16){effect(1);return c;}
  if(s&12){c=s&8?(c==2?0:c+1):(c?c-1:2);centre(ROW1,menu[c],2);effect(0);}if(s&3){my_paint=(my_paint+1)&3;driver=0;n=0;effect(0);}
  if(n>300){n=0;driver=driver==CARS-1?0:driver+1;}draw(1);probe(9);}
}
void game(void){
 u8 c;seed=0x2b5d;best=9999;dirty0=PANEL_H;construct(0);
 for(;;){c=title();if(c!=built){music(0);construct(c);best=9999;last_tick=ticks;}race();}
}
