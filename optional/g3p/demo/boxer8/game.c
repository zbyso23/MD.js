/* BOXER LEAGUE for the ZX Spectrum, C64 and Atari XE with the G3P V1. The card keeps bodies, poses, the ring, rows of colours and even the panels as ready
 * lists; the processor sends a view for every person and pairs of CALLs for eleven bones. GPL-3.0-only. */
#include "eight.h"
#include "tables.h"
#include "rules8.h"
/* assets */
#define HALL 3
#define POSE 4
#define GYM_ 5
#define ROWS 7
#define TURNS 8
#define FONT_ 9
#define HUD 10
#define UI 11
#define NOTE 12
/* lines of text: eight points on a Spectrum, so that they fit its cells of colour */
#if COLOURED
#define ROWH 8
#define UP(n) ((n)&~7)
#else
#define ROWH 9
#define UP(n) (n)
#endif
#define PAD (ROWH-8)
#define FOOT (HIGH-ROWH*2)                                      /* two lines at the bottom */
#define PANEL (HIGH-ROWH-32-PAD*2)                              /* a name and four statistics */
enum{TITLE,SELECT,LADDER,GYMROOM,VERSUS,BOUT,CORNER,WINNER,REPLAY,CODE,ENTER,CHAMPION,DEMO};
static u8 state,old,edge,five,view_,career,sessions,mood;static u16 clock_;
static u8 C_person,C_paint,C_stat[4],C_rank,foe_;static struct boxer REF;
static void tell_all(void){tell(0,state);tell(1,T.phase);tell(2,T.round);tell(3,T.b[0].hp);tell(4,T.b[1].hp);tell(5,T.b[0].move);tell(6,T.b[1].move);tell(7,C_rank);tell(8,T.winner);tell(9,T.count);tell(10,sessions);tell(11,C_stat[0]);tell(12,C_stat[1]);tell(13,C_stat[2]);tell(14,C_stat[3]);tell(15,five);}
/* ---- packets and lists */
#define call(i,a,n) (call_at=(a),call_n=(n),send_call(i))                       /* a piece of a list in the card */
static void show(u8 p){call(HALL,scene_at[p],scene_size[p]);}
static u8 list_;static u16 end_;static u16 size_of[3];
static void begin_list(u8 id){list_=id;end_=0;}
static void end_list(void){size_of[list_-HUD]=end_;}
static void into(u8 n){ready();put(8);put(n+3);put(list_);putw(end_);end_+=n;}
static void box(u8 x,u8 y,u8 w,u8 h,u8 m){if(!w)return;into(11);put(3);put(9);putw(x);putw(y);putw(w);putw(h);put(m);}
/* a letter is a window into a strip of letters; the list holds one packet for each */
static void text(u8 x,u8 y,const char *s){u8 c;for(;(c=*s)!=0;s++,x+=6){if(c==' ')continue;into(16);put(11);put(14);put(FONT_);putw(x);putw(y);putw(6);putw(8);putw((u16)(u8)(c-32)*6);putw(0);put(4);}}
static u8 width(const char *s){u8 n=0;while(*s++)n+=6;return n;}
static void centre(u8 y,const char *s){text((WIDE-width(s))>>1,y,s);}
static char num[4];static const char *number(u8 w){u8 i=0;u16 v=w;if(v>99){num[i++]='0'+v/100u;v%=100u;num[i++]='0'+v/10u;}else if(v>9)num[i++]='0'+v/10u;num[i++]='0'+v%10u;num[i]=0;return num;}
static u8 said_time;
static void say(const char *s,u8 time){u8 w=width(s)+8;begin_list(NOTE);if(COLOURED)box((WIDE-w)>>1,32,w,8,M_BLACK);else{box((WIDE-w)>>1,30,w,12,M_BLACK);box((WIDE-w)>>1,30,w,1,M_LINE);box((WIDE-w)>>1,41,w,1,M_LINE);}centre(32,s);end_list();said_time=time;}
/* ---- camera: around a target, always the same height for a view */
enum{V_THIRD,V_EYES,V_TV,V_LOW,V_CORNER,V_GYM,V_CLOSE,V_STAGE};
static s8 R9[9];static s16 CM[9],O_[3],TT[3];static u8 yaw_,shot;static s8 ex,ez;static u16 at_x,at_z;static s16 dist_;
static void aim(void){
 u8 i,v=shot;s8 s=SIN(yaw_),c=COS(yaw_),cp=pitch_c[v],sp=pitch_s[v];R9[0]=c;R9[1]=0;R9[2]=-s;R9[3]=-smul7(sp,s);R9[4]=cp;R9[5]=-smul7(sp,c);R9[6]=smul7(cp,s);R9[7]=sp;R9[8]=smul7(cp,c);
 for(i=0;i<3;i++){CM[i]=0;CM[3+i]=(s16)R9[i*3]<<8;CM[6+i]=(s16)R9[i*3+2]<<8;}
 view_t=TT;view_x=at_x;view_z=at_z;view_m=CM;send_place();CM[0]=-TT[0];CM[1]=high_c[v]-TT[1];CM[2]=dist_-TT[2]+high_s[v];
 view_t=O_;view_x=view_z=16384;view_m=CM;send_place();
 s=(s8)(dist_>>8);ex=(s8)((at_x>>9)-32)-smul7(R9[6],s);ez=(s8)((at_z>>9)-32)-smul7(R9[8],s);
}
static void world(void){view_c=127;view_s=0;view_r=R9;view_t=O_;send_view();}
static void light(void){s8 a=R9[0],b=R9[2];put(0x27);put(4);put(smul7(-40,a)+smul7(-52,b));a=R9[3];b=R9[5];put(smul7(-40,a)+smul7(-104,R9[4])+smul7(-52,b));a=R9[6];b=R9[8];put(smul7(-40,a)+smul7(-104,R9[7])+smul7(-52,b));put(1);}
static void side(u8 k){call(TURNS,times26[k],26);}
static u8 past[4],hide[4]; /* sides of the ring between it and the camera; a rope just before the lens is not drawn */
static void sides(void){past[0]=ez>27;past[1]=ex>27;past[2]=ez<-27;past[3]=ex<-27;hide[0]=past[0]&&ez<44;hide[1]=past[1]&&ex<44;hide[2]=past[2]&&ez>-44;hide[3]=past[3]&&ex>-44;}
static const u8 post_a[4]={0,0,2,2},post_b[4]={3,1,1,3};
static u8 sparks,spark_k;
static u8 middle; /* where the axis of the camera meets the picture */
static void axis(void){put(0x21);put(8);putw(WIDE/2);putw(middle);putw(FOCUS);putw(160);}
static void hall(void){
 u8 k=(u8)(yaw_+32)>>6,i;sides();axis();put(1);put(1);put(0);world();light();i=(yaw_&63)<32?k+1:k-1;i&=3;side(i);show(PEOPLE);side(k);show(PEOPLE);ready();
 if(sparks){side(k);put(0x23);put(24);putn(turn_one,6);putw((s16)(s8)(spark_k<<3)<<7);putn(turn_one+8,6);putw(-(s16)(spark_k&3)*900);putn(turn_one+16,6);putw(9000);show(SPARK);ready();}
 for(i=0;i<4;i++)if(past[i]){side(i);show(SKIRT);}side(0);show(CANVAS);ready();
}
static void ropes(u8 front){u8 i;ready();world();for(i=0;i<4;i++)if(past[i]==front&&!hide[i]){side(i);show(ROPES);}ready();side(0);for(i=0;i<4;i++)if((past[post_a[i]]|past[post_b[i]])==front)show(POST0+i);}
/* ---- people */
static u8 LOOK[3][6],MODEL[3];
static void dress(u8 i,u8 who,u8 paint){const u8 *p=looks[who]+(COLOURED?0:i==1?6:0);u8 k;for(k=0;k<6;k++)LOOK[i][k]=p[k];if(COLOURED&&i<2)LOOK[i][1]=SHIRTS+paint;MODEL[i]=models[who];if(i==0)ink2=inks2[paint];if(i==1)ink3=inks3[paint];if(COLOURED&&i<2){ready();put(2);put(6);put(i?M_TWO:M_ONE);put(0);put(inks2[paint]);put(inks2[paint]);put(1);put(0);}}
static s16 PL[3][3];
static void place_of(u8 i){register struct boxer *q=i==2?&REF:T.b+i;view_t=PL[i];view_x=q->x;view_z=q->z;view_m=CM;send_place();}
static u8 pose_of(register struct boxer *q){const struct movement *m=moves+q->move;u8 n,t=q->time,k=m->length;if(t>=k)t=k-1;n=m->from;k=m->ticks;while(t>=k){t-=k;n++;}return sequence[n];}
#define EYES_Y 450                                              /* own hands lower and farther, not to hide the other one */
#define EYES_Z 900
static u8 back[6];
static void draw(u8 i,u8 arms){
 register struct boxer *q=i==2?&REF:T.b+i;u8 n,k;const u8 *p;if(PL[i][2]<500&&!arms)return;ready();p=LOOK[i];for(k=0;k<6;k++)call(ROWS,(u16)p[k]<<6,64);
 view_c=COS(q->turn);view_s=SIN(q->turn);view_r=R9;view_t=PL[i];if(arms){PL[i][1]+=EYES_Y;PL[i][2]+=EYES_Z;}send_view();ready();if(!arms)show(SHADOW);n=pose_of(q);k=(u8)(yaw_-q->turn+16)>>5;p=arms?arms_only:order+times24[n]+(k&3)*6;if(k>3&&!arms){for(k=0;k<6;k++)back[k]=(p[5-k]&0xf0)|(k<5?p[4-k]&15:15);p=back;}bones_order=p;bones_part=part_at[MODEL[i]];bones_at=times286[n];bones_id=POSE;ready();send_bones();
}
static void people(u8 mask,u8 eyes){
 u8 o[3],n=0,i,k,t;for(i=0;i<3;i++)if(mask>>i&1){place_of(i);if(eyes&&!i)continue;for(k=n;k&&PL[o[k-1]][2]<PL[i][2];k--)o[k]=o[k-1];o[k]=i;n++;}for(t=0;t<n;t++)draw(o[t],0);if(eyes)draw(0,1);
}
static void begin(void){while(pending>1);ready();}
static void finish(void){ready();if(size_of[1])call(UI,0,size_of[1]);if(size_of[0])call(HUD,0,size_of[0]);if(said_time)call(NOTE,0,size_of[2]);put(15);put(0);sent();tell_all();}
static void ring(u8 mask,u8 eyes){aim();begin();hall();ropes(0);people(mask,eyes);ropes(1);finish();}
/* ---- time and sticks */
static u8 last_tick,half;
static u8 steps(void){u8 n;while(ticks==last_tick);n=(u8)ticks-last_tick;last_tick=ticks;n+=half;half=n&1;n>>=1;return n>4?4:n;}
static u8 menu(void){u8 s=stick(0);edge=s&~old;old=s;if(edge&15)effect(6);clock_++;return edge;}
static u8 turned(u8 a,u8 b,u8 v){u8 d=b-a;if(d<128)return a+(d>v?v:d);d=-d;return a-(d>v?v:d);}
static void play(register struct boxer *q){const struct movement *m=moves+q->move;q->time+=2;if(q->time>=m->length){if(m->loop)q->time-=m->length;else q->time=m->length;}}
static void stand(register struct boxer *q,u8 x,u8 z,u8 turn,u8 m){q->x=(u16)x<<9;q->z=(u16)z<<9;q->turn=turn;q->move=m;q->time=0;}
static u8 cut;
/* where the camera of a view wants to be */
static void film(u8 v){
 register struct boxer *a=T.b,*b=a+1;u8 y;if(v!=V_LOW&&T.phase==FALLEN&&T.wait>8)v=V_TV;if(shot!=v){shot=v;cut=1;}
 at_x=(a->x>>1)+(b->x>>1);at_z=(a->z>>1)+(b->z>>1);
 if(v==V_EYES){yaw_=to_other;at_x=b->x;at_z=b->z;dist_=((s16)far_now<<6)-200;return;}
 if(v==V_THIRD){y=to_other-16;yaw_=cut?y:turned(yaw_,y,3);at_x=(at_x>>1)+(b->x>>1);at_z=(at_z>>1)+(b->z>>1);dist_=3500+((s16)far_now<<5)+((s16)far_now<<4)+NARROW;if(dist_>12000)dist_=12000;cut=0;return;}
 y=to_other+64;if((u8)(y-yaw_+64)>127)y+=128;if(v==V_LOW&&cut)y+=20;yaw_=cut?y:turned(yaw_,y,v==V_LOW?1:2);dist_=2900+((s16)far_now<<5)+((s16)far_now<<4)+NARROW;if(dist_>12000)dist_=12000;if(T.phase==FALLEN){at_x=T.b[T.fallen].x;at_z=T.b[T.fallen].z;dist_=5000+NARROW;}cut=0;
}
/* ---- a bout */
static const char *const view_names[3]={"3RD PERSON","BOXER'S EYES","TV CAMERA"};
static u8 h0,h1,s0,s1,t0;
/* during a bout as little as possible: two thin bars for power and breath; the clock only for the last ten seconds */
static void hud(u8 all){
 u8 a,b,c,d,t=T.clock>10?0:T.clock;a=(u16)T.b[0].hp*HP_BAR>>8;b=(u16)T.b[1].hp*HP_BAR>>8;c=(u16)T.b[0].st*ST_BAR>>8;d=(u16)T.b[1].st*ST_BAR>>8;if(!all&&a==h0&&b==h1&&c==s0&&d==s1&&t0==t)return;h0=a;h1=b;s0=c;s1=d;t0=t;
 begin_list(HUD);box(2,1,FULL,5,M_BLACK);box(2,1,a,3,M_ONE);box(2,5,c,1,M_LINE);box(WIDE-2-FULL,1,FULL,5,M_BLACK);box(WIDE-2-b,1,b,3,M_TWO);box(WIDE-2-d,5,d,1,M_LINE);if(t&&T.phase==FIGHTING)text(t>9?WIDE/2-6:WIDE/2-3,1,number(t));end_list();
}
static void bout_setup(u8 human_){u8 i;for(i=0;i<4;i++){T.b[0].stat[i]=human_?C_stat[i]:5;T.b[1].stat[i]=foe_stat[foe_][i];}T.level=foe_;dress(0,C_person,C_paint);i=foe_paint[foe_];if(i==C_paint)i=i?0:1;dress(1,PLAYERS+foe_,i);dress(2,JUDGE,0);colours(0);bout_begin(five?5:3,(u16)ticks*77+clock_);}
/* the end of a bout again: two older states and the sticks since then */
static struct bout KEEP[2];static s8 KEPT[2][9];static u8 REC[256],rec_n,kept_at[2],kept;
static void event(u8 *was){char q[8];
 if(T.phase!=*was){u8 p=*was;*was=T.phase;if(T.phase==BELL){if(T.round+1==T.rounds)say("FINAL ROUND",40);else{q[0]='R';q[1]='O';q[2]='U';q[3]='N';q[4]='D';q[5]=' ';q[6]='1'+T.round;q[7]=0;say(q,40);}}if(T.phase==FIGHTING){if(p==BELL)effect(5);}if(T.phase==ROUND_OVER){effect(5);say("END OF ROUND",50);}if(T.phase==FALLEN)mood=20;if(T.phase==BOUT_OVER){effect(7);say(T.ko==2?"TECHNICAL K.O.":T.ko?"K. O. !":"FINAL BELL",90);}}
 if(T.phase==FALLEN&&T.wait==10&&T.count)say(number(T.count),20);
}
static void count_ref(void){register struct boxer *q=T.b+T.fallen;REF.x=q->x+((s16)COS(q->turn)<<5);REF.z=q->z-((s16)SIN(q->turn)<<5);REF.turn=q->turn-64;REF.move=COUNT;play(&REF);}
static void corner(void);
static u8 bout(u8 human_){
 u8 n,s,k,was=9;bout_setup(human_);state=human_?BOUT:DEMO;middle=HIGH/2;size_of[1]=0;hud(1);cut=1;music(0);old=255;rec_n=kept=0;KEEP[0]=T;KEEP[1]=T;kept_at[0]=kept_at[1]=0;for(n=0;n<9;n++)KEPT[0][n]=KEPT[1][n]=learned[n];
 for(;;){n=steps();while(n--){s=stick(0);clock_++;if(!human_&&(s&~old&FIRE))return 1;old=s;if(said_time)said_time--;
   if(T.phase==ROUND_OVER&&T.wait>55){if(human_){corner();state=BOUT;}rest_now();size_of[1]=0;hud(1);cut=1;continue;}if(T.phase==BOUT_OVER&&T.wait>60)return 0;
   if(!(rec_n&127)){KEEP[kept]=T;for(k=0;k<9;k++)KEPT[kept][k]=learned[k];kept_at[kept]=rec_n;kept^=1;}
   REC[rec_n++]=s;bout_step(s,human_);event(&was);if(T.phase==FALLEN&&T.wait>8)count_ref();film(human_?view_:(clock_>>7&1)?V_LOW:V_TV);}
  hud(0);ring(T.phase==FALLEN&&(T.count||T.wait>14)?7:3,shot==V_EYES);}
}
static void view_line(u8 y){u8 w=width(view_names[view_]);box(0,y,WIDE,ROWH,M_BLACK);y+=PAD;text(((WIDE-w)>>1)-12,y,"<");centre(y,view_names[view_]);text(((WIDE+w)>>1)+6,y,">");}
static void corner(void){
 u8 n,t=0,fresh=1;state=CORNER;old=255;size_of[0]=0;said_time=0;stand(T.b,14,50,96,SIT);shot=V_CORNER;middle=HIGH/2+4;
 for(;;){n=steps();while(n--){menu();if(t<250)t++;play(T.b);if(edge&12){view_=edge&8?view_==2?0:view_+1:view_?view_-1:2;fresh=1;}if(t>12&&edge&FIRE)return;}
  if(fresh){fresh=0;begin();begin_list(UI);box(0,0,WIDE,ROWH*2,M_BLACK);text(2,PAD,"YOU");text(24,PAD,number(T.b[0].hp>>1));text(WIDE-20,PAD,"FOE");text(WIDE-42,PAD,number(T.b[1].hp>>1));centre(PAD,"BREAK");centre(ROWH+PAD,T.b[0].hp+30<T.b[1].hp?"BREATHE, GUARD!":T.b[1].hp+30<T.b[0].hp?"PUSH HIM NOW!":"KEEP DISTANCE!");view_line(HIGH-ROWH);end_list();}
  at_x=T.b[0].x;at_z=T.b[0].z;yaw_=224+(SIN(clock_)>>5);dist_=4400+NARROW;aim();begin();hall();ropes(0);world();ready();put(0x23);put(24);putn(stool_at,24);show(STOOL);people(1,0);ropes(1);finish();}
}
/* the winner. Never more than two and a half flashes in a second */
static void ceremony(void){
 u8 n,w=T.winner,next=40;u16 t=0;struct boxer *q=T.b+w,*l=T.b+!w;state=WINNER;middle=HIGH/2-8;old=255;size_of[0]=0;said_time=0;T.phase=BOUT_OVER;begin();begin_list(UI);box(0,FOOT-PAD,WIDE,ROWH*2+PAD,M_BLACK);centre(FOOT,"WINNER");centre(HIGH-8,w?people_[PLAYERS+foe_]:people_[C_person]);end_list();
 stand(&REF,32,32,128,STAND);stand(q,26,32,128,STAND);stand(l,39,33,128,STAND);shot=V_STAGE;effect(7);
 for(;;){n=steps();while(n--){t++;menu();play(q);play(l);play(&REF);if(t==25){REF.move=RAISE;q->move=RAISED;l->move=LOST;REF.time=q->time=l->time=0;}if(t==130){q->move=WIN;q->time=0;}if(t%75==40)effect(7);
   if(sparks)sparks--;if(!--next){next=11+rnd(12);sparks=3;spark_k=rnd(255);}glow=sparks==3&&t>25;if(t>40&&edge&FIRE||t>900){glow=sparks=0;return;}}
  at_x=at_z=16384;yaw_=(t<130?-16:8)+(SIN(t)>>4);dist_=(t<130?7200:6200)+NARROW;ring(7,0);}
}
/* the last seconds once more, slowly, from below */
static void replay(void){
 static struct bout now;u8 n,h=0,i,k=kept;now=T;T=KEEP[k];measure();i=kept_at[k];state=REPLAY;old=255;begin();begin_list(UI);text(3,UP(3),"REPLAY");end_list();size_of[0]=0;said_time=0;cut=1;
 {s8 keep_l[9];u8 j,end=rec_n;for(j=0;j<9;j++){keep_l[j]=learned[j];learned[j]=KEPT[k][j];}
  for(;;){n=steps();h+=n;while(h>1){h-=2;menu();if(T.phase==ROUND_OVER&&T.wait>55){rest_now();cut=1;continue;}if(edge&FIRE||i==end||(T.phase==BOUT_OVER&&T.wait>30))goto out;bout_step(REC[i++],1);if(T.phase==FALLEN&&T.wait>8)count_ref();film(V_LOW);}ring(T.phase==FALLEN&&T.wait>14?7:3,0);}
  out:for(j=0;j<9;j++)learned[j]=keep_l[j];}
 T=now;
}
/* ---- a panel with a few choices */
static void options(const char *const *l,u8 n,u8 at,u8 y){u8 i;for(i=0;i<n;i++){if(i==at){box(WIDE/2-44,y+i*ROWH-PAD,88,ROWH,M_BAR);text(WIDE/2-40,y+i*ROWH,">");}centre(y+i*ROWH,l[i]);}}
#if !LOCKED
/* ---- codes of eleven letters: the boxer, the ladder and what the league has learned */
static const char letters[33]="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";static u8 code[11],BITS[55],bit_n;
static void put_bits(u8 v,u8 n){while(n--)BITS[bit_n++]=v>>n&1;}static u8 get_bits(u8 n){u8 v=0;while(n--)v=v<<1|BITS[bit_n++];return v;}
static u8 check(void){u8 c=0x35,i;for(i=0;i<48;i++){c=(u8)(c<<1)^(c&64?0x4b:0)^BITS[i];c&=127;}return c;}
static void stir(u8 c){u8 i,s=c|128;for(i=0;i<48;i++){s=s>>1^(s&1?0xb8:0);BITS[i]^=s&1;}}
static void make_code(void){u8 i,c;bit_n=0;put_bits(C_person,2);put_bits(C_paint,3);for(i=0;i<4;i++)put_bits(C_stat[i]-1,3);put_bits(C_rank,3);put_bits(five,1);for(i=0;i<9;i++)put_bits((u8)(learned[i]+112)>>5,3);c=check();stir(c);bit_n=48;put_bits(c,7);bit_n=0;for(i=0;i<11;i++)code[i]=get_bits(5);}
static u8 read_code(void){u8 i,c,a,b,r,s[4];bit_n=0;for(i=0;i<11;i++)put_bits(code[i],5);bit_n=48;c=get_bits(7);stir(c);if(check()!=c)return 0;bit_n=0;a=get_bits(2);b=get_bits(3);for(i=0;i<4;i++)s[i]=get_bits(3)+1;r=get_bits(3);if(b>5||r>5)return 0;C_person=a;C_paint=b;C_rank=r;for(i=0;i<4;i++)C_stat[i]=s[i];five=get_bits(1);for(i=0;i<9;i++)learned[i]=(s8)(get_bits(3)<<5)-96;career=1;sessions=2;return 1;}
static void code_panel(u8 at,const char *a,const char *b,const char *c){u8 i,x;char q[2];begin();begin_list(UI);box(0,0,WIDE,HIGH,M_BLACK);box(0,14,WIDE,1,M_ONE);centre(4,a);centre(26,b);q[1]=0;for(i=0;i<11;i++){x=WIDE/2-42+i*7+(i>3?3:0)+(i>7?3:0);if(i==at)box(x-1,47,8,11,M_BAR);q[0]=letters[code[i]];text(x,48,q);}centre(HIGH-12,c);end_list();}
#endif
static void flat(void){begin();put(1);put(1);put(0);finish();}
#if !LOCKED
static void show_code(void){u8 n;state=CODE;make_code();old=255;for(n=0;n<11;n++)tell(32+n,code[n]);code_panel(99,"GAME CODE","WRITE IT DOWN","FIRE = BACK");for(;;){n=steps();while(n--){menu();if(edge&FIRE)return;}flat();}}
static u8 enter_code(void){
 u8 n,e,at=0,held=0,bad=0,fresh=1;state=ENTER;old=255;for(n=0;n<11;n++)code[n]=0;
 for(;;){n=steps();while(n--){e=menu();if(old&3){if(++held>10){held=8;e|=old&3;}}else held=0;if(e&31)fresh=1;if(e&1)code[at]=(code[at]+1)&31;if(e&2)code[at]=(code[at]+31)&31;if(e&4){if(!at)return 0;at--;}if(e&8&&at<10)at++;if(e&FIRE){if(at<10)at++;else if(read_code()){effect(5);return 1;}else{bad=1;effect(3);}}else if(e)bad=0;}
  if(fresh){fresh=0;code_panel(at,"ENTER CODE",bad?"THIS CODE IS WRONG":"UP DOWN: LETTER","FIRE = NEXT");}flat();}
}
#endif
/* ---- the gym */
static const char *const stat_names[4]={"POWER","SPEED","STAMINA","TOUGH"};static const char *const tools[4]={"HEAVY BAG","SPEED BAG","JUMP ROPE","BARBELL"};
static void stat_bars(u8 y,u8 lit){u8 i;for(i=0;i<4;i++){if(i==lit)box(WIDE/2-52,y+i*8-PAD,46,8,M_BAR);text(WIDE/2-50,y+i*8,stat_names[i]);box(WIDE/2,y+i*8+1,49,5,M_EMPTY);box(WIDE/2,y+i*8+1,C_stat[i]*6,5,M_ONE);}}
static void gym_view(u8 v,u8 yaw,s16 d){shot=v;at_x=at_z=16384;yaw_=yaw;dist_=d+NARROW;aim();begin();axis();put(1);put(1);put(0);world();light();side(0);show(GYM);}
static s8 swing,swinging;
static void tool(u8 k){ /* what hangs or lies there; the rope is a strip of rectangles in the space of the boxer */
 u8 i,t;ready();if(k<2){world();put(0x23);put(24);if(!k){putw(256);putw((s16)swing);putw(0);putw(3000);putw(-(s16)swing);putw(256);putw(0);}else{putw(256);putw((s16)SIN(clock_*18)>>1);putw(0);putw(1100);putw(-((s16)SIN(clock_*18)>>1));putw(256);putw(0);}putw(k?-23*256:-21*256);putw(0);putw(0);putw(256);putw(0);show(k?SMALL:BAG);return;}
 view_c=COS(T.b[0].turn);view_s=SIN(T.b[0].turn);view_t=PL[0];view_r=R9;send_view();
 if(k==3){call(POSE,times286[pose_of(T.b)]+26,26);show(BAR);return;}
 t=(u8)((u16)T.b[0].time*85/moves[ROPE].length*3)-64;for(i=0;i<8;i++){s16 y0=rope_y[i],y1=rope_y[i+1];ready();put(0x22);put(19);putw(rope_x[i]);putw(((s16)COS(t)*(y0>>4)>>3)-2300);putw((s16)SIN(t)*(y0>>4)>>3);putw(rope_x[i+1]);putw(((s16)COS(t)*(y1>>4)>>3)-2300);putw((s16)SIN(t)*(y1>>4)>>3);putw(rope_x[i+1]+70);putw(((s16)COS(t)*(y1>>4)>>3)-2130);putw((s16)SIN(t)*(y1>>4)>>3);put(M_LINE);}
}
static void gym(void){
 static const u8 motion[4]={GUARD,SPEED,ROPE,SQUAT};u8 k=0,go_=0,tries=0,sum=0,mark=9,wait=0,n,q,d,fresh=1;s8 needle=0,dir=3;struct boxer *b=T.b;state=GYMROOM;old=255;said_time=0;size_of[0]=0;dress(0,C_person,C_paint);dress(1,PLAYERS,0);colours(0);music(1);swing=swinging=0;
 for(;;){n=steps();while(n--){menu();if(said_time)said_time--;swinging-=swing>>4;swinging-=swinging>>4;swing+=swinging;if(b->move>=JAB&&b->move<=UPPER){play(b);if(finished(b))b->move=GUARD;}else{if(b->move!=motion[k]){b->move=motion[k];b->time=0;}play(b);}
   if(!go_){if(edge&8){k=(k+1)&3;fresh=1;}if(edge&4){k=(k+3)&3;fresh=1;}if(edge&2||(!sessions&&edge&FIRE))return;if(edge&FIRE){go_=1;tries=6;sum=0;needle=0;dir=4;fresh=1;}}
   else if(go_==1){needle+=dir;if(needle>=96){needle=96;dir=-dir;}if(needle<=0){needle=0;dir=-dir;}
    if(edge&2&&tries==6){go_=0;fresh=1;}else if(edge&FIRE){d=needle>48?needle-48:48-needle;q=d<8?3:d<18?2:d<30?1:0;sum+=q;tries--;say(q==3?"PERFECT!":q==2?"GOOD!":q?"OK":"MISSED",16);if(!k){static const u8 mix[6]={CROSS,UPPER,JAB,RHOOK,LHOOK,CROSS};b->move=mix[tries];b->time=0;swinging+=4+q*5;}effect(q>1?2:1);if(!tries){d=sum>13?2:sum>6?1:0;if(C_stat[k]+d>8)d=8-C_stat[k];C_stat[k]+=d;sessions--;go_=2;wait=50;say(d==2?"+2":d?"+1":"NO GAIN",50);effect(d?5:3);}}}
   else if(!--wait){go_=0;fresh=1;}}
  if(fresh){fresh=0;begin();begin_list(UI);if(go_==1){box(0,HIGH-20,WIDE,20,M_BLACK);box(WIDE/2-50,HIGH-18,100,6,M_EMPTY);box(WIDE/2-19,HIGH-18,38,6,M_TWO);box(WIDE/2-9,HIGH-18,18,6,M_LINE);centre(HIGH-8-PAD,"FIRE IN THE MIDDLE");}else{box(0,PANEL,WIDE,HIGH-PANEL,M_BLACK);centre(PANEL+PAD,tools[k]);text(WIDE/2-44,PANEL+PAD,"<");text(WIDE/2+38,PANEL+PAD,">");stat_bars(PANEL+ROWH+PAD,k);box(0,0,WIDE,ROWH,M_BLACK);text(2,PAD,"GYM");text(sessions?WIDE-62:WIDE-26,PAD,sessions?"SESSIONS":"DONE");if(sessions)text(WIDE-9,PAD,number(sessions));}end_list();}
  if(go_==1){begin_list(HUD);box(WIDE/2-49+needle,HIGH-20,2,10,M_TWO);box(WIDE/2-49+needle,HIGH-19,2,8,M_ONE);end_list();}else size_of[0]=0;
  middle=go_==1?HIGH/2-7:33;b->x=b->z=16384;b->turn=k==0?64:k==1?80:128+(SIN(clock_)>>4);gym_view(go_==1?V_CORNER:V_GYM,k==0?8:0,k==0?9600:8800);ready();if(k==2&&SIN((u8)((u16)b->time*85/moves[ROPE].length*3)-64)<0){place_of(0);tool(2);n=0;}else n=1;if(!k)tool(0);people(1,0);if(k==1||k==3||(k==2&&n))tool(k);finish();}
}
/* ---- the ladder of six */
static void ladder_panel(u8 at){
#if LOCKED
 static const char *const l[3]={"FIGHT","GYM","QUIT"};
#else
 static const char *const l[4]={"FIGHT","GYM","SAVE CODE","QUIT"};
#endif
 u8 i,y;begin();begin_list(UI);box(0,0,WIDE,HIGH,M_BLACK);centre(1,"BOXER LEAGUE");box(0,COLOURED?11:9,WIDE,1,M_ONE);for(i=0;i<6;i++){y=(COLOURED?16:12)+i*8;if(i==C_rank)box(4,y-PAD,WIDE-8,8,M_BAR);text(10,y,number(i+1));
#if LOCKED
  if(!i){text(24,y,CHAMPION_NAME);box(24,y+1,66,1,M_BLACK);box(24,y+3,66,1,M_BLACK);box(24,y+5,66,1,M_BLACK);continue;} /* grey */
#endif
  text(24,y,i==C_rank?people_[C_person]:people_[PLAYERS+4-(i<C_rank?i:i-1)]);}if(!COLOURED)box(0,59,WIDE,1,M_TWO);options(l,4-LOCKED,at,COLOURED?64:61);end_list();}
static u8 ladder(void){u8 n,at=sessions?1:0,fresh=1;state=LADDER;old=255;said_time=0;size_of[0]=0;music(1);for(;;){n=steps();while(n--){menu();if(edge&5){at=at?at-1:3-LOCKED;fresh=1;}if(edge&10){at=at==3-LOCKED?0:at+1;fresh=1;}if(edge&FIRE)return at==3-LOCKED?3:at;}if(fresh){fresh=0;ladder_panel(at);}flat();}}
static u8 versus(void){
 u8 n,t=0,fresh=1;bout_setup(1);state=VERSUS;middle=HIGH/2-4;old=255;size_of[0]=0;said_time=0;stand(T.b,24,32,0,GUARD);stand(T.b+1,37,32,0,GUARD);measure();T.b[0].turn=to_other;T.b[1].turn=to_other+128;cut=1;music(0);
 for(;;){n=steps();while(n--){menu();if(t<200)t++;play(T.b);play(T.b+1);if(edge&12){view_=edge&8?view_==2?0:view_+1:view_?view_-1:2;fresh=1;cut=1;}if(t>8&&edge&FIRE)return 1;if(t>8&&edge&2)return 0;film(view_);}
  if(fresh){fresh=0;begin();begin_list(UI);box(0,0,WIDE,ROWH,M_BLACK);text(2,PAD,people_[C_person]);text(WIDE-2-width(people_[PLAYERS+foe_]),PAD,people_[PLAYERS+foe_]);view_line(FOOT);box(0,HIGH-ROWH,WIDE,ROWH,M_BLACK);centre(HIGH-8,"FIRE = FIGHT");end_list();}ring(3,shot==V_EYES);}
}
static void select(void){
 u8 n,i,fresh=1;struct boxer *b=T.b;state=SELECT;middle=33;old=255;C_person=C_paint=0;size_of[0]=0;said_time=0;
 for(;;){n=steps();while(n--){menu();if(edge&8){C_person=C_person==PLAYERS-1?0:C_person+1;fresh=1;}if(edge&4){C_person=C_person?C_person-1:PLAYERS-1;fresh=1;}if(edge&3){C_paint=edge&1?C_paint==5?0:C_paint+1:C_paint?C_paint-1:5;fresh=1;}if(edge&FIRE){effect(5);return;}play(b);if(b->move!=GUARD&&finished(b))b->move=GUARD;if(!(clock_&63)){b->move=JAB+(clock_>>6)%5;b->time=0;}}
  if(fresh){fresh=0;for(i=0;i<4;i++)C_stat[i]=start_stat[C_person][i];dress(0,C_person,C_paint);begin();colours(0);b->move=GUARD;b->time=0;begin_list(UI);box(0,0,WIDE,ROWH,M_BLACK);centre(PAD,"CHOOSE A BOXER");box(0,PANEL,WIDE,HIGH-PANEL,M_BLACK);centre(PANEL+PAD,people_[C_person]);text(WIDE/2-44,PANEL+PAD,"<");text(WIDE/2+38,PANEL+PAD,">");stat_bars(PANEL+ROWH+PAD,9);end_list();}
  b->x=b->z=16384;b->turn=112+(SIN(clock_)>>3);gym_view(V_GYM,0,7800);ready();people(1,0);finish();}
}
static void champion(void){u8 n,next=20;u16 t=0;state=CHAMPION;middle=HIGH/2-8;old=255;size_of[0]=0;begin();begin_list(UI);box(0,FOOT-PAD,WIDE,ROWH*2+PAD,M_BLACK);centre(FOOT,LOCKED?"DEMO CHAMPION!":"LEAGUE CHAMPION!");centre(HIGH-8,people_[C_person]);end_list();stand(T.b,32,32,128,WIN);T.phase=BOUT_OVER;shot=V_STAGE;
 for(;;){n=steps();while(n--){t++;menu();play(T.b);if(t%75==1)effect(7);if(sparks)sparks--;if(!--next){next=11+rnd(12);sparks=3;spark_k=rnd(255);}glow=sparks==3;if(t>60&&edge&FIRE){glow=sparks=0;return;}}at_x=at_z=16384;yaw_=t;dist_=6000+NARROW;ring(1,0);}}
static void season(void){u8 a;for(;;){foe_=C_rank>LOCKED?5-C_rank:4-LOCKED;a=ladder();if(a==3)return;if(a==1){gym();continue;}
#if !LOCKED
  if(a==2){show_code();continue;}
#endif
  if(!versus())continue;bout(1);if(T.ko){replay();}ceremony();sessions=2;if(!T.winner&&C_rank>LOCKED){C_rank--;if(C_rank==LOCKED)champion();}}}
static void title(u8 at){static const char *l[4];l[0]=career?"CONTINUE":"NEW GAME";l[1]=career?"NEW GAME":"DEMO";l[2]="ENTER CODE";l[3]=five?"< 5 ROUNDS >":"< 3 ROUNDS >";if(LOCKED){l[2]=l[3];l[3]="DEMO VERSION";if(at==3)at=2;}begin();begin_list(UI);box(0,0,WIDE,UP(12),M_BLACK);centre(UP(2),"BOXER LEAGUE");if(!COLOURED)box(0,11,WIDE,1,M_ONE);box(0,HIGH-ROWH*4-PAD,WIDE,ROWH*4+PAD,M_BLACK);options(l,4,at,HIGH-ROWH*4);end_list();}
void game(void){
 u8 n,at=0,pick,i,fresh;u16 idle;struct boxer *b;view_=five=career=0;T.seed=0x1d87;C_rank=5;
 for(;;){state=TITLE;middle=37;old=255;size_of[0]=0;said_time=0;glow=sparks=0;if(!career){C_person=rnd(PLAYERS);C_paint=rnd(6);}foe_=rnd(5-LOCKED);dress(0,C_person,C_paint);i=foe_paint[foe_];if(i==C_paint)i=i?0:1;dress(1,PLAYERS+foe_,i);begin();colours(0);music(1);pick=9;idle=0;fresh=1;stand(T.b,26,32,64,GUARD);stand(T.b+1,38,32,192,GUARD);T.phase=BELL;shot=V_CLOSE;
  while(pick==9){n=steps();while(n--){menu();idle++;if(edge){idle=0;fresh=1;}if(edge&1)at=at?at-1:3;if(edge&2)at=at==3?0:at+1;if(LOCKED&&at==2)at=edge&1?1:3;if(at==3&&edge&28){five^=1;edge=0;}if(edge&FIRE)pick=at;if(idle>600)pick=8;for(i=0;i<2;i++){b=T.b+i;play(b);if(b->move!=GUARD&&finished(b)){b->move=GUARD;b->time=0;}if(b->move==GUARD&&!rnd(45)){b->move=JAB+rnd(5);b->time=0;}}}
   if(fresh){fresh=0;title(at);}at_x=at_z=16384;yaw_=SIN(clock_)>>3;dist_=5600+NARROW;ring(3,0);}
  if(pick==8||(pick==1&&!career)){bout(0);continue;}
#if !LOCKED
  if(pick==2){if(enter_code())season();continue;}
#endif
  if(pick||!career){for(i=0;i<9;i++)learned[i]=0;select();C_rank=5;career=1;sessions=2;}season();}
}
