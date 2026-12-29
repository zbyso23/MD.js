/* SERPENTINA: a race with G3P V1 on the ZX Spectrum, C64 and Atari XE. The road is a chain of stored 3D pieces, each leaned by its own matrix into the
 * curve and the slope; cars and scenery are stored models. The processor only counts the race: 25 steps in a second. GPL-3.0-only. */
#include "race.h"
#include "tables.h"
#define CARS 12
#define ME 11
#define ROW1 (PANEL_H>16)
#define ROW2 (PANEL_H-7)
#define PIECES 240              /* of 6 m, 256 parts each */
#define BEHIND 14               /* the camera follows one piece and so many parts behind: 6.3 m */
#define FAR 19
#define LAPS 4
#define M(d) ((s16)((d)*128/5))     /* decimetres */
/* cars: place P2 P1 P0 (piece, its part, fraction), speed V1 V0, across S1 S0 and the lane they want T1 T0; bytes apart are fast on both processors */
u8 P0[CARS],P1[CARS],P2[CARS],LAP[CARS],V0[CARS],V1[CARS],S0[CARS],S1[CARS],T0[CARS],T1[CARS];static u8 rest[CARS];
#define WORD(h,l) (((u16)(h)<<8)|(l))
#define SPEED(i) WORD(V1[i],V0[i])
#define SIDE(i) ((s16)WORD(S1[i],S0[i]))
#define SET(h,l,i,v) {word=(v);l[i]=(u8)word;h[i]=word>>8;}
s16 PX[21],KX[21],PY[21],KY[21],PZ[21];u8 chain_p;s16 chain_pitch;const s8 *curve,*slope;
static u8 PANEL[LINE*PANEL_H],MSG[LINE*12];u8 head[FAR+1],next[CARS],strip_i,strip_p,bump;s16 yaw;u16 D[CARS];static u16 pace,word;
static u8 course,dirty0,dirty1,turnstep,said,saylen,rank,off_road,hit_wait,struck,driver;static s8 steer;static u16 seed,backdrop;const u8 *things;
static u8 rnd(u8 n){seed^=seed<<7;seed^=seed>>9;seed^=seed<<8;return ((u16)(u8)seed*n)>>8;}
/* ---- texts */
static void letters(u8 *at,const char *s,u8 c){u8 r,v,hi;const u8 *g;u8 *q;c=INK(c);hi=c<<4;for(;*s;s++,at+=3){g=font+(u16)(u8)(*s-32)*7;q=at;for(r=0;r<7;r++){v=*g++;q[0]=(v&16?hi:0)|(v&8?c:0);q[1]=(v&4?hi:0)|(v&2?c:0);q[2]=v&1?hi:0;q+=LINE;}}}
static void text(u8 x,u8 y,const char *s,u8 c){if(y<dirty0)dirty0=y;if(y+7>dirty1)dirty1=y+7;letters(PANEL+(u16)y*LINE+x,s,c);}
static void wipe(void){u8 *p=PANEL;u16 n=LINE*PANEL_H;while(n--)*p++=0;dirty0=0;dirty1=PANEL_H;}
static u8 width(const char *s){u8 n=0;while(*s++)n+=3;return n;}
static void centre(u8 y,const char *s,u8 c){u8 x,*p=PANEL+(u16)y*LINE;u16 n=LINE*7;while(n--)*p++=0;x=(LINE-width(s))>>1;text(x,y,s,c);}
/* a ribbon over the picture */
static void say(const char *s,u8 time){u8 i,*p=MSG;u16 n=LINE*12;while(n--)*p++=0;saylen=(width(s)+5)&254;letters(MSG+LINE*3+2,s,2);for(p=MSG,i=0;i<12;i++,p+=LINE){ready();put(8);put(LINE+3);put(7);putw((u16)i*LINE);putn(p,LINE);}said=time;}
static char num[6];
static const u16 tens[4]={1,10,100,1000};
static void digits(u16 v,u8 n){u8 k,i=0;u16 t;num[n]=0;while(n){t=tens[--n];k='0';while(v>=t){v-=t;k++;}num[i++]=k;}}
static void lead(u8 n){u8 i;for(i=0;i<n-1&&num[i]=='0';i++)num[i]=' ';}
/* ---- packets */
static u8 HEAD[38];static const u8 HEAD0[38]={3,9,0,0,0,0,WIDE,0,0,0,11, 11,14,0,0,0,0,0,WIDE,0,SKY_H,0,0,0,0,0,4, 3,9,0,0,0,0,WIDE,0,0,0,1};
static const u8 TAIL[10]={9,6,6,0,0,VIEW_H,0,255,15,0};
static void layer(u8 id,u8 x,s16 y,u8 w,u8 h,s16 sx,u8 key){put(11);put(14);put(id);putw(x);putw(y);putw(w);putw(h);putw(sx);putw(0);put(key);}
/* ---- picture */
static u8 ahead(u8 a,u8 b){return a>=b?a-b:a-b-16;}               /* pieces from b to a around the track */
static void draw(u8 title){
 u16 off,d;u8 i,k,j,b,f,row,p;s16 cx,hor,h,ky,pitch;s8 c;
 k=P2[driver];b=P1[driver];f=b-BEHIND;k=k-1-(b<BEHIND);if(k>=PIECES)k-=16;cx=SIDE(driver);cx-=cx>>3;
 /* the chain: heading and height go on smoothly from piece to piece */
 c=curve[k];i=k==PIECES-1?0:k+1;b=f>>1;part=f;h=slope[i]-slope[k];h<<=5;h=scale(h);pitch=slope[k];pitch<<=5;pitch+=h;pitch=(pitch>>6)+(pitch>>8);
 off=(u16)f*6;h=-smul7(c,b);ky=slope[k]-pitch;                   /* off: metres of the first piece behind the camera, 8.8 */
 PX[0]=-cx-mulhi(off<<5,h<<3);KX[0]=h;PY[0]=M(22)-mulhi(off<<5,ky<<3);KY[0]=ky;PZ[0]=-(s16)off;chain_p=k;chain_pitch=pitch;chain();
 hor=127;b=f>>5;for(i=7;i<=FAR;i+=3){h=mulhi(recip[(u8)((i<<3)-b)],PY[i])+HORIZON;if(h<hor)hor=h;}
 if(hor<8)hor=8;if(hor>60)hor=60;row=(u8)hor>>2;for(i=0;i<=FAR;i++)head[i]=255;
 /* cars by pieces; one that stands over the front edge of its piece is drawn with the nearer one */
 for(j=0;j<CARS;j++){b=ahead(P2[j],k);if(b>=FAR)continue;d=WORD(b,P1[j]);if(d<f)continue;D[j]=d;if((u8)d<94&&b)b--;p=head[b];if(p==255||D[p]<=d){next[j]=p;head[b]=j;}else{while(next[p]!=255&&D[next[p]]>d)p=next[p];next[j]=next[p];next[p]=j;}}
 while(pending>1);ready();b=hor;HEAD[8]=b;HEAD[31]=b;HEAD[35]=VIEW_H-b;HEAD[13]=2+course;b-=SKY_H-1;HEAD[16]=b;HEAD[17]=(u8)hor<SKY_H-1?255:0;word=backdrop>>3;HEAD[22]=(u8)word;HEAD[23]=word>>8;putn(HEAD,38);
 strip_i=FAR;strip_p=k<PIECES-FAR?k+FAR:k-(PIECES-FAR);yaw=(s16)steer<<1;bump=off_road&&V1[ME]>8&&(turnstep&1)?18:0;do strip();while(strip_i<128);
 ready();if(title)layer(8,0,3,WIDE,20,0,4);if(said)layer(7,(WIDE>>1)-saylen,title?28:12,saylen<<1,12,0,255);
 while(dirty0<dirty1){ready();put(8);put(LINE+3);put(6);putw((u16)dirty0*LINE);putn(PANEL+(u16)dirty0*LINE,LINE);dirty0++;}dirty0=PANEL_H;dirty1=0;
 ready();putn(TAIL,10);sent(row);
}
/* ---- rules */
static void decide(u8 i){ /* a car of the computer, three times in a second */
 u8 j,dp,me=P2[i],r;u16 v=SPEED(i),w,want;s16 x=SIDE(i),e,to=(s16)WORD(T1[i],T0[i]);s8 q=curve[me];r=q<0?-q:q;want=tops[i]+pace-slow[r];
 if(!rnd(18))to=(s16)rnd(6)*M(10)-M(25);
 for(j=0;j<CARS;j++){dp=P2[j]-me;if(P2[j]<me)dp-=16;if(dp>3||j==i)continue;word=WORD(dp,P1[j])-P1[i];if(word>900)continue;e=SIDE(j)-x;if(e>M(24)||e<-M(24))continue;w=SPEED(j);
  if(v>w||word<500)to=SIDE(j)>0?SIDE(j)-M(31):SIDE(j)+M(31);if(word<330&&v>w){v=w-(w>>4);rest[i]=2;}}
 if(rest[i])rest[i]--;else if(v<want)v+=((want-v)>>3)+300;else v=want;
 if(to>M(34))to=M(34);if(to<-M(34))to=-M(34);SET(T1,T0,i,to)SET(V1,V0,i,v)
}
static void crash(u8 hard){u16 v=SPEED(ME);if(hard){v>>=2;effect(2);hit_wait=20;}else{v-=v>>2;effect(3);hit_wait=8;}SET(V1,V0,ME,v)}
static void human(u8 s){
 u16 v=SPEED(ME);u8 speed=V1[ME],p=P2[ME],t;s16 x=SIDE(ME);s8 r=curve[p];
 if(s&8)steer=steer>12?16:steer<0?steer+6:steer+3;else if(s&4)steer=steer<-12?-16:steer>0?steer-6:steer-3;else steer=steer>3?steer-4:steer<-3?steer+4:0;
 if(s&2){if(v>700)v-=700;else v=0;}else if(s&17)v+=((30200u-v)>>7)+24;else v=v>70?v-70:0;if(v>30200u)v=30200u;
 x+=smul7(steer*7,speed);x-=smul7(smul7(speed,speed),r*7);
 off_road=x>M(53)||x<-M(53);if(off_road){if(v>9000)v-=520;if(!(turnstep&7)&&speed>4)effect(4);}else if((r>9||r<-9)&&speed>98&&!(turnstep&15))effect(5);
 if(x>M(120))x=M(120);if(x<-M(120))x=-M(120);SET(S1,S0,ME,x)SET(V1,V0,ME,v)t=things[p];if(off_road&&t&&struck!=p){x-=(s16)where[t]<<7;if(x>-M(18)&&x<M(18)){struck=p;crash(1);x=SIDE(ME);x-=x>>2;SET(S1,S0,ME,x)}}backdrop+=smul7(r<<2,speed);
}
static void contacts(void){ /* the player against the others */
 u8 i,dp;s16 d,e;u16 v,w;if(hit_wait)hit_wait--;
 for(i=0;i<ME;i++){dp=P2[i]-P2[ME]+1;if(dp>2)continue;e=SIDE(i)-SIDE(ME);if(e>M(18)||e<-M(18))continue;d=(s16)WORD(dp,P1[i])-256-P1[ME];v=SPEED(ME);w=SPEED(i);
  if(d>=190||d<=-190)continue;
  if(d>120){if(v>w){if(!hit_wait)crash(0);w-=w>>3;SET(V1,V0,ME,w)w+=(w>>3)+700;SET(V1,V0,i,w)}}
  else if(d>=-120){d=SIDE(ME)+(e>0?-60:60);SET(S1,S0,ME,d)d=SIDE(i)+(e>0?M(10):-M(10));SET(T1,T0,i,d)if(!hit_wait){effect(3);hit_wait=10;}}
  else if(w>v){v-=v>>3;SET(V1,V0,i,v)rest[i]=3;d=SIDE(ME);d=d>0?d-M(31):d+M(31);SET(T1,T0,i,d)}}
}
static void ranking(void){u8 i,r=1,l=LAP[ME],p=P2[ME];for(i=0;i<ME;i++)if(LAP[i]>l||(LAP[i]==l&&(P2[i]>p||(P2[i]==p&&P1[i]>P1[ME]))))r++;rank=r;}
/* ---- a race */
static void lineup(u8 n,u8 rolling){
 u8 i;u16 p=61440u-300;course=n;curve=curves[n];slope=slopes[n];things=scenes[n];for(i=0;i<CARS;i++,p-=230){SET(P2,P1,i,p)P0[i]=0;LAP[i]=0;rest[i]=0;V0[i]=0;V1[i]=rolling?62:0;SET(S1,S0,i,i&1?M(22):-M(22))T0[i]=S0[i];T1[i]=S1[i];}
 steer=0;backdrop=0;off_road=0;hit_wait=0;struck=255;turnstep=0;said=0;theme(n);ready();mesh(25+n);driver=ME;ranking();
}
static void others(u8 all){u8 i;for(i=turnstep&7;i<(all?CARS:ME);i+=8)decide(i);advance(all?CARS:ME);if(all)backdrop+=smul7(curve[P2[driver]]<<2,V1[driver]);}
static u8 last_tick,half,old_stick;
static u8 steps(void){u8 n;while(ticks==last_tick);n=(u8)ticks-last_tick;last_tick=ticks;n+=half;half=n&1;n>>=1;return n>5?5:n;}
static u8 pressed(void){u8 s=stick(0),p=s&~old_stick;old_stick=s;return p;}
static u16 points;static u8 clock25,seconds,minutes,shown_rank,shown_lap;static u16 best,laptime;
static void probe(u8 l){tell(0,l);tell(1,course);tell(2,rank);tell(3,LAP[ME]);tell(4,V1[ME]);tell(5,off_road);tell(6,points);tell(7,P2[ME]);tell(8,(u8)(SIDE(ME)>>5));}
static void clock_text(u8 x,u8 y,u16 t,u8 c){ /* t in tenths */
 u8 m='0';while(t>=600){t-=600;m++;}num[0]=m;num[1]=':';num[2]=0;text(x,y,num,c);digits(t,3);num[4]=0;num[3]=num[2];num[2]='.';text(x+6,y,num,c);}
static void hud(u8 all){
 if(all){wipe();text(1,ROW1,"P",1);text(LINE/2-9,ROW1,"K",1);text(LINE-10,ROW2,"KMH",1);shown_rank=shown_lap=255;digits(LAPS,1);text(LINE/2-3,ROW1,"/",2);text(LINE/2,ROW1,num,2);clock_text(1,ROW2,0,2);}
 if(rank!=shown_rank){shown_rank=rank;digits(rank,2);lead(2);text(4,ROW1,num,2);}
 if(LAP[ME]!=shown_lap){shown_lap=LAP[ME];digits(shown_lap?shown_lap>LAPS?LAPS:shown_lap:1,1);text(LINE/2-6,ROW1,num,2);}
}
static const char *const results[4]={"VYHRAL JSI!","KRASNA JIZDA","JSI V BODECH","NEPOSTUPUJES"};
static u8 race(u8 n){ /* the place at the end */
 u8 k,phase=0,s,tick=0,lap,turn=0;u16 t=0;music(0);lineup(n,0);clock25=seconds=minutes=0;laptime=0;best=9999;hud(1);digits(points,2);lead(2);text(LINE-10,ROW1,num,1);say(names[n],50);engine(4);
 for(;;){k=steps();while(k--){turnstep++;t++;if(said)said--;s=stick(0);
   if(phase==0){if(t==50){say("3",22);effect(0);}if(t==75){say("2",22);effect(0);}if(t==100){say("1",22);effect(0);}if(t==125){say("JED!",30);effect(1);phase=1;t=0;}engine(s&17?30+(turnstep&7):6);}
   else{if(phase==1){human(s);others(0);if(++laptime>9999)laptime=9999;}else{steer=0;others(1);}contacts();lap=LAP[ME];engine((V1[ME])+6+(turnstep&1));
    if(phase==1&&lap>shown_lap&&shown_lap){effect(1);if(laptime<best)best=laptime;if(lap>LAPS){phase=2;t=0;ranking();hud(0);turn=rank;say(results[rank==1?0:rank<4?1:rank<7?2:3],250);clock_text(1,ROW2,(best<<1)/5,1);text(LINE/2-6,ROW2,"NEJ",1);}else{say(lap==LAPS?"POSLEDNI KOLO":"DALSI KOLO",40);clock_text(1,ROW2,(laptime<<1)/5,1);tick=40;}laptime=0;}
    if(phase==2&&t>150){engine(0);return turn;}}}
  if(phase!=2){if(!(tick&3))ranking();hud(0);if(!(++tick&3)){u16 v=SPEED(ME)>>7;digits(v,3);lead(3);text(LINE-20,ROW2,num,2);}if((tick&15)==2&&(!laptime||laptime>50))clock_text(1,ROW2,(laptime<<1)/5,2);}draw(0);probe(phase);if(said==1)said=0;}
}
/* ---- between races */
static const char *const menu[5]={"< SEZONA >","< 1 LOUKY >","< 2 HORY >","< 3 POUST >","< 4 NOC >"};
static u8 title(void){
 u8 c=0,s,k;u16 n=0;engine(0);music(1);lineup(0,1);driver=0;wipe();centre(ROW1,menu[0],2);centre(ROW2,"PALBA = START",1);old_stick=16;
 for(;;){k=steps();while(k--){turnstep++;n++;others(1);}s=pressed();if(s&16){effect(1);return c;}if(s&12){c=s&8?(c==4?0:c+1):(c?c-1:4);centre(ROW1,menu[c],2);effect(0);if(c){lineup(c-1,1);driver=0;}n=0;}
  if(n>500){n=0;k=course==3?0:course+1;lineup(k,1);driver=k<<1;}draw(1);probe(9);}
}
static void card(const char *a,const char *b){ /* waits for fire while the cars go on */
 u16 n=0;u8 k;old_stick=16;wipe();centre(ROW1,a,2);centre(ROW2,b,1);while(n<250){k=steps();n+=k;while(k--){turnstep++;others(1);if(said)said--;}if(pressed()&16&&n>20)break;draw(0);probe(8);}
}
static char tally[13];static const char TALLY[13]="BODY 00 Z 40";
void game(void){
 u8 c,n,r;seed=0x2b5d;for(c=0;c<38;c++)HEAD[c]=HEAD0[c];for(c=0;c<13;c++)tally[c]=TALLY[c];dirty0=PANEL_H;
 for(;;){pace=0;points=0;c=title();if(c){r=race(c-1);digits(r,2);lead(2);tally[0]=0;card(results[r==1?0:r<4?1:r<7?2:3],"PALBA = DAL");tally[0]='B';continue;}
  for(n=0;n<4;n++){pace=(u16)n*350;r=race(n);if(r<7)points+=scores[r-1];digits(points,2);tally[5]=num[0];tally[6]=num[1];music(1);card(tally,r<7?n==3?"KONEC SEZONY":"POSTUPUJES":"KONEC JIZDY");if(r>6)break;}
  if(n==4)card(points>=34?"JSI MISTR SERPENTIN":"SEZONA DOKONCENA",tally);}
}
