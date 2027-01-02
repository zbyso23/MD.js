/* BOXER LEAGUE: menus, the ladder, the gym, a bout with cameras, the winner, a replay and codes. GPL-3.0-only. */
enum{TITLE,SELECT,LADDER,GYMROOM,VERSUS,BOUT,CORNER,WINNER,REPLAY,CODE,ENTER,CHAMPION,DEMO};
static u8 state,old,edge,rounds5,view_choice,career,trainings,phase_seen,said_c;static u16 clock_;static s16 said_time;static char said[24];
static struct career{u8 person,paint,stat[4],rank;u16 wins,losses;}C;
static struct person me,foe;static u8 foe_level;
static void probe(void){volatile u8 *p=(volatile u8*)PROBE;p[0]=state;p[1]=T.phase;p[2]=T.round;p[3]=T.b[0].hp>>3;p[4]=T.b[1].hp>>3;p[5]=T.b[0].move;p[6]=T.b[1].move;p[7]=C.rank;p[8]=T.winner;p[9]=T.count;p[10]=trainings;p[11]=C.stat[0];p[12]=C.stat[1];p[13]=C.stat[2];p[14]=C.stat[3];p[15]=mood;p[16]=P[2].x>>8;p[17]=P[2].z>>8;p[18]=T.b[0].x>>8;p[19]=T.b[0].z>>8;p[20]=T.b[1].x>>8;p[21]=T.b[1].z>>8;}
/* sticks of a menu: new presses only */
static u8 menu(void){u8 s=stick[0];edge=s&~old;old=s;if(edge&15)effect(TICK_,30);return edge;}
static void say(const char *s,u8 c,s16 time){u8 i=0;while(s[i]&&i<23){said[i]=s[i];i++;}said[i]=0;said_c=c;said_time=time;}
static void banner(void){if(said_time>0){s16 w=mul(width(said),said_c==LARGE_?8:6)+10;box((160-w)>>1,58,w,said_c==LARGE_?22:14,MAT_BLACK);box((160-w)>>1,58,w,1,MAT_RED);box((160-w)>>1,said_c==LARGE_?79:71,w,1,MAT_BLUE);centre(61,said,said_c);}}
/* ---- who wears what: eight rows of eight materials */
static void dress(u8 slot,const struct person *q){u8 r,k,b=slot<<6;const u8 *w[8];w[0]=skins[q->skin];w[1]=paints[q->paint];w[2]=paints[q->shorts];w[3]=paints[q->glove];w[4]=hairs[q->hair];w[5]=q->head==6?paints[5]:skins[q->skin];w[6]=paints[5];w[7]=paints[4];for(r=0;r<8;r++)for(k=0;k<8;k++){u8 x=w[r][k*2],y=w[r][k*2+1];if(!(k&3))ready();B(2);B(6);B(b+r*8+k);B(x!=y);B(x);B(y);B(1);B(0);}}
static void enter(u8 slot,const struct person *q){dress(slot,q);load_model(slot,q->head==6?2:q->female,q->head==6?0:q->head);P[slot].w=q->w;P[slot].h=q->h;P[slot].first=q->head==6?0:q->head;P[slot].body=q->head==6?2:q->female;P[slot].on=0;}
static void me_now(void){me=people_[C.person];me.paint=C.paint;}
/* LOCKED: so many first places of the ladder are only names, a demo has no more about them */
static u8 foe_at(void){return (C.rank>LOCKED?C.rank-1:LOCKED)-LOCKED;}
static void foe_now(void){u8 i=foe_at();foe=foes[i].who;foe_level=foes[i].level;if(foe.paint==me.paint)foe.paint=me.paint?0:1;}
static void stand(u8 n,s16 x,s16 z,s16 turn,u8 m){struct actor *f=P+n;f->x=x;f->z=z;f->y=0;f->turn=turn&1023;act(f,m,6);}
/* ---- cameras of a bout */
enum{V_THIRD,V_FPS,V_DIRECTOR,V_TV,V_LOW,V_CRANE,V_THEM,V_FPS2,VIEWS};
static const char *const view_names[VIEWS]={"3RD PERSON","BOXER'S EYES","TV DIRECTOR","TV CAMERA","LOW ANGLE","CRANE","BEHIND RIVAL","RIVAL'S EYES"};
static u8 view,shot,cut_now,close_;static u16 shot_time;static u32 taste=77;static u16 toss(u16 n){taste=taste*69069+1;return ((u32)(u16)(taste>>16)*n)>>16;}
static void aim_to(const s16 *eye,const s16 *at,u8 slow){s16 i;if(cut_now){for(i=0;i<3;i++){cam.eye[i]=eye[i];cam.at[i]=at[i];}cut_now=0;return;}for(i=0;i<3;i++){cam.eye[i]+=(eye[i]-cam.eye[i])>>slow;cam.at[i]+=(at[i]-cam.at[i])>>(slow>2?slow-1:slow);}}
static s16 limit(s16 v,s16 m){return v>m?m:v<-m?-m:v;}
static void head_of(u8 n,s16 up,s16 *p,s16 *d){const struct actor *f=P+n;const s16 *m=f->pose+24;s16 c=COS(f->turn),s=SIN(f->turn),x=m[3]+(mul(m[1],up)>>8)+(m[2]>>1),y=m[7]+(mul(m[5],up)>>8)+(m[6]>>1),z=m[11]+(mul(m[9],up)>>8)+(m[10]>>1);p[0]=f->x+((mul(c,x)+mul(s,z))>>14);p[1]=y;p[2]=f->z+((mul(c,z)-mul(s,x))>>14);d[0]=(mul(c,m[2])+mul(s,m[10]))>>14;d[1]=m[6];d[2]=(mul(c,m[10])-mul(s,m[2]))>>14;}
static void behind(u8 n,s16 *eye,s16 *at){struct boxer *q=T.b+n,*o=T.b+!n;s16 a=bearing(q),s=SIN(a),c=COS(a);eye[0]=limit(q->x-(mul(s,3300)>>14)+(mul(c,2300)>>14),9600);eye[1]=-6500;eye[2]=limit(q->z-(mul(c,3300)>>14)-(mul(s,2300)>>14),9600);at[0]=o->x-(o->x-q->x)/8;at[1]=-2700;at[2]=o->z-(o->z-q->z)/8;cam.focal=172;}
static void film(u8 v){
 cam.middle=state==VERSUS?106:104;
 s16 eye[3],at[3],a,m[2],d[3];struct boxer *q=T.b,*o=q+1;m[0]=(q->x>>1)+(o->x>>1);m[1]=(q->z>>1)+(o->z>>1);shot_time++;
 if(v==V_DIRECTOR){if(T.phase==FALLEN&&shot!=V_LOW&&T.wait==12||shot_time>180+toss(120)){u8 n=T.phase==FALLEN?V_LOW:toss(10);n=n==V_LOW||n<2?V_LOW:n<4?V_CRANE:n<5?V_THIRD:n<6?V_THEM:V_TV;if(n!=shot){shot=n;cut_now=1;}shot_time=0;}v=shot;}
 if((v==V_THIRD||v==V_THEM)&&T.phase==FALLEN&&T.wait>25){if(shot!=V_LOW){shot=V_LOW;cut_now=1;}v=V_LOW;}else if(v==V_THIRD||v==V_THEM){if(shot!=v){shot=v;cut_now=1;}}
 if(v==V_FPS||v==V_FPS2){u8 n=v==V_FPS2;const struct boxer *w=T.b+n,*t=T.b+!n;head_of(n,-300,eye,d);if(w->move==FALL||w->move==RISE){s16 i;for(i=0;i<3;i++)at[i]=eye[i]+d[i]*12;if(eye[1]>-500)eye[1]=-500;}else{at[0]=t->x;at[1]=t->move==FALL?-900:-3500;at[2]=t->z;}cam.focal=122;aim_to(eye,at,1);return;}
 if(v==V_THIRD||v==V_THEM){behind(v==V_THEM,eye,at);aim_to(eye,at,3);return;}
 if(v==V_LOW&&T.phase!=FALLEN&&(m[0]>2300||m[0]<-2300||m[1]>2300||m[1]<-2300)){if(!close_){close_=1;cut_now=1;}v=V_TV;}else if(close_&&v==V_LOW){close_=0;cut_now=1;} /* no room for it at the ropes */
 a=bearing(q)+256;{s16 s=SIN(a),c=COS(a);if(mul(s,(cam.eye[0]-m[0])>>4)+mul(c,(cam.eye[2]-m[1])>>4)<0){s=-s;c=-c;}
  if(v==V_CRANE){a=(clock_>>1)+300;eye[0]=m[0]+(mul(SIN(a),6200)>>14);eye[2]=m[1]+(mul(COS(a),6200)>>14);eye[1]=-8600;at[1]=-1500;cam.focal=170;}
  else{s16 r=v==V_LOW?5200:4500+(T.far>>1),e=v==V_LOW?6500:9400;eye[0]=limit(m[0]+(mul(s,r)>>14),e);eye[2]=limit(m[1]+(mul(c,r)>>14),e);eye[1]=v==V_LOW?-900:-4200;at[1]=v==V_LOW?-2700:-2300;cam.focal=v==V_LOW?158:196;}}
 at[0]=m[0];at[2]=m[1];if(T.phase==FALLEN&&v==V_LOW){at[0]=T.b[T.fallen].x;at[2]=T.b[T.fallen].z;at[1]=-1500;eye[1]=-3300;}aim_to(eye,at,4);
}
/* ---- a bout: people follow the rules */
static u8 REC[11000];static u16 rec_n,rec_at;static u8 rec_run,replaying,rate_;static struct bout START,KEEP[3];static s16 LEARNED0[20],KNOWN[20],KEPT_L[3][20];static u16 KEPT_AT[3];static u8 KEPT_RUN[3],kept,cuts_n,cut_at;static struct{u16 t;u8 v;}cuts[100];static u16 step_;
/* the referee never steps between the boxers. He knows how far he stands along their line and beside it; to the other side he walks around the nearer end,
 * and when the line turns towards him, he goes out of its way */
#define ROPE_AT 5900
#define ASIDE 3200
static s16 ref_end;
static u8 has_room(s16 x,s16 z){return x<ROPE_AT&&x>-ROPE_AT&&z<ROPE_AT&&z>-ROPE_AT;}
static void referee(u8 at_once){
 struct actor *f=P+2;const struct boxer *p=T.b,*q=T.b+1,*l=T.b+T.fallen;u8 down=T.phase==FALLEN&&T.wait>40;s16 a=angle((q->x>>4)-(p->x>>4),(q->z>>4)-(p->z>>4)),ux=SIN(a),uz=COS(a),m0=(p->x>>1)+(q->x>>1),m1=(p->z>>1)+(q->z>>1),half=T.far>>1,x,z,on,by,side,want,go_=0,speed=64,d;
#define PLACE(o,b) {x=m0+(mul(ux,o)>>14)+(mul(uz,b)>>14);z=m1+(mul(uz,o)>>14)-(mul(ux,b)>>14);}
 x=f->x-m0;z=f->z-m1;on=(mul(x,ux)+mul(z,uz))>>14;by=(mul(x,uz)-mul(z,ux))>>14;side=by<0?-1:1;
 /* the better side: away from the camera, but only where he fits between the boxers and the ropes */
 want=mul((cam.eye[0]-m0)>>4,uz>>4)-mul((cam.eye[2]-m1)>>4,ux>>4)>0?-1:1;if(!at_once&&want!=side&&!go_&&ref_end==0&&(clock_&31))want=side;
 PLACE(0,want*ASIDE)if(!has_room(x,z)){PLACE(0,-want*ASIDE)if(has_room(x,z))want=-want;}
 if(down)want=side;
 if(at_once){PLACE(0,want*ASIDE)f->x=limit(x,ROPE_AT);f->z=limit(z,ROPE_AT);ref_end=0;return;}
 if(want!=side){ /* around: first beside the end, then behind it, then on the other side */
  if(!ref_end){ref_end=on<0?-1:1;PLACE(ref_end*(half+2700),0)if(!has_room(x,z)){ref_end=-ref_end;PLACE(ref_end*(half+2700),0)if(!has_room(x,z))ref_end=0;}}
  if(ref_end){speed=90;if(ref_end*on<half+2000)PLACE(ref_end*(half+2900),side*2700)else PLACE(ref_end*(half+2700),want*2700)go_=1;}else want=side;
 }else ref_end=0;
 if(!go_){if(down){x=l->x+(mul(uz,side*2400)>>14);z=l->z-(mul(ux,side*2400)>>14);}else{s16 c;PLACE(0,side*ASIDE)c=angle((m0-cam.eye[0])>>5,(m1-cam.eye[2])>>5);d=(mul(SIN(c),ux)>>14)+(mul(COS(c),uz)>>14);d=mul(d,2200)>>14;PLACE(d,side*ASIDE)}} /* and rather behind them than in front */
 {s16 e=by<0?-by:by;if(on<half+900&&on>-half-900&&e<2300){speed=130;if(!go_)PLACE(on,side*2700)}}
 x=limit(x,ROPE_AT);z=limit(z,ROPE_AT);x-=f->x;z-=f->z;d=root(mul(x>>4,x>>4)+mul(z>>4,z>>4));
 if(d>30||f->move==WALK&&d>10){s16 c=angle(x>>4,z>>4);f->x+=mul(SIN(c),speed)>>14;f->z+=mul(COS(c),speed)>>14;
  /* whatever happens, never closer than this to the line between them */
  x=f->x-m0;z=f->z-m1;on=(mul(x,ux)+mul(z,uz))>>14;by=(mul(x,uz)-mul(z,ux))>>14;if(on<half+500&&on>-half-500&&by*side<1300){PLACE(on,side*1300)f->x=x;f->z=z;}
  act(f,WALK,6);f->turn=c;play(f,speed>64?24:16);return;}
 x=(down?l->x:m0)-f->x;z=(down?l->z:m1)-f->z;f->turn=angle(x>>4,z>>4);act(f,down?COUNT:STAND,6);play(f,16);
}
static void follow(void){u8 i;for(i=0;i<2;i++){struct actor *f=P+i;const struct boxer *q=T.b+i;f->x=q->x;f->z=q->z;f->turn=q->turn;if(f->move!=q->move||!f->on||q->time<f->time&&!moves[q->move].loop){f->on=f->on?1:0;if(f->on){copy(f->from,f->pose);f->key=0xffff;f->move=q->move;}else act(f,q->move,0);}f->time=q->time;f->blend=q->blend;}}
static void bars(void){
 u8 i;box(0,0,160,17,MAT_BLACK);for(i=0;i<2;i++){const struct boxer *q=T.b+i;s16 a=divu((u32)q->hp*60,q->hpmax),b=divu((u32)q->st*60,q->stmax);text(i?160-mul(width(foe.name),6)-3:4,1,i?foe.name:me.name,i?GREY_:WHITE_);box(i?96:4,10,60,4,MAT_MAROON);box(i?156-a:4,10,a,4,a>18?MAT_GREEN:MAT_RED);box(i?96:4,15,60,2,MAT_DARK);box(i?156-b:4,15,b,2,MAT_YELLOW);}
 for(i=0;i<T.rounds;i++)box(80-mul(T.rounds,2)+i*4,3,3,3,i<T.round?MAT_GREY:i==T.round?MAT_YELLOW:MAT_DARK);
 if(T.phase!=BOUT_OVER){u16 t=divu(T.length-T.clock+49,50);text(74,9,digits(t,2),t<=10?YELLOW_:WHITE_);}
}
static void crowd(u8 m){if(m>mood)mood=m;}
/* what the rules want to be heard and said */
static void sound_at(u8 n,u8 v){switch(n){case S_LIGHT:effect(LIGHT0+toss(3),v);crowd(3);break;case S_HEAVY:effect(HEAVY0+toss(3),v);crowd(7);break;case S_BLOCK:effect(BLOCK0+toss(2),v);break;case S_WHOOSH:effect(WHOOSH,v);break;case S_KNOCK:effect(KNOCK,63);crowd(14);break;}}
static void talk(void){
 static u8 c;if(T.phase!=phase_seen){u8 p=phase_seen;phase_seen=T.phase;c=0;
  if(T.phase==BELL){char q[9];memcpy(q,"ROUND 1",8);q[6]='1'+T.round;say(T.round+1==T.rounds?"FINAL ROUND":q,LARGE_,60);}
  if(T.phase==FIGHTING){if(p==BELL){effect(BELL_,60);say("BOX!",LARGE_,40);}else{say("BOX!",LARGE_,40);effect(BOX,63);}}
  if(T.phase==FALLEN)c=0;if(T.phase==ROUND_OVER){effect(BELL_,60);say("END OF ROUND",LARGE_,90);crowd(9);}
  if(T.phase==BOUT_OVER){crowd(15);if(T.ko){effect(KO,63);say(T.ko==2?"TECHNICAL K.O.":"K. O. !",LARGE_,150);}else{effect(BELL_,60);say("FINAL BELL",LARGE_,120);}}}
 if(T.phase==FALLEN){if(T.wait==36)effect(FALL_,60);if(T.wait==52)effect(OOH,40);if(T.count!=c&&T.count&&T.count<=10){c=T.count;effect(N1+c-1,63);say(number(c),LARGE_,40);}}
}
static void one_step(u8 s){step_++;clock_++;hop++;if(said_time)said_time--;if(!(clock_&31)&&mood>1)mood--;bout_step(s);talk();referee(T.phase==BELL&&T.wait<3);film(view);}
static void keep(void){u8 k=kept;KEEP[k]=T;memcpy(KEPT_L[k],learned,40);KEPT_AT[k]=rec_n;KEPT_RUN[k]=rec_run;kept=k==2?0:k+1;}
static void record(u8 s){if(rec_n&&REC[rec_n-2]==s&&REC[rec_n-1]<255)REC[rec_n-1]++;else if(rec_n<sizeof REC-1){REC[rec_n]=s;REC[rec_n+1]=1;rec_n+=2;}}
static u8 played(void){u8 s;if(rec_at>=rec_n)return 0;s=REC[rec_at];if(++rec_run>=REC[rec_at+1]){rec_run=0;rec_at+=2;}return s;}
static void set_view(u8 v){view=v;shot=v==V_DIRECTOR?V_TV:v;shot_time=0;cut_now=1;if(!replaying&&cuts_n<100){cuts[cuts_n].t=step_;cuts[cuts_n++].v=v;}}
static void picture(u8 mask){u8 fps=view==V_FPS?1:0,m=mask,i;follow();{static u8 turn_;turn_^=1;for(i=0;i<3;i++)if(m>>i&1&&(i<2||turn_||P[2].blend))make_pose(P+i);}begin();if(view==V_FPS2)m&=~2;if(fps){ring(m,1);}else ring(m,0);bars();banner();if(T.phase==FALLEN&&!T.fallen&&T.human&&!replaying&&T.count<10&&T.b[0].move==FALL&&T.wait>60){box(39,150,82,5,MAT_MAROON);box(40,151,T.need?divu((u32)(T.taps>T.need?T.need:T.taps)*80,T.need):0,3,MAT_YELLOW);centre(140,"HAMMER FIRE!",WHITE_);}}
static void corner(void);
static void bout_setup(u8 human){
 u8 i;enter(0,&me);enter(1,&foe);enter(2,&judge_);for(i=0;i<4;i++){T.b[0].stat[i]=human?C.stat[i]:foes[2].stat[i];T.b[1].stat[i]=foes[foe_at()].stat[i];}T.b[0].level=9;T.b[1].level=foe_level;bout_begin(rounds5?5:3,human,((u32)ticks<<9)^taste);
 rec_n=rec_run=rec_at=0;cuts_n=0;step_=0;kept=0;START=T;memcpy(LEARNED0,learned,40);for(i=0;i<3;i++)keep();P[2].x=0;P[2].z=2800;act(P+2,STAND,0);phase_seen=9;mood=2;said_time=0;cam.eye[0]=0;cam.eye[2]=-9000;
}
/* the live bout. human 0: a demonstration, any button ends it */
static u8 bout(u8 human,u8 v){
 u16 n;bout_setup(human);replaying=0;state=human?BOUT:DEMO;sounds=1;murmur=1;playing=0;hush();set_view(v);old=255;
 for(;;){n=elapsed();while(n--){u8 s=stick[0];if(!human&&(s&~old&FIRE)){murmur=0;return 1;}if(!human)old=s;if(select_hit()){static const u8 next[VIEWS]={V_FPS,V_DIRECTOR,V_THIRD,V_THIRD,V_THIRD,V_THIRD,V_THIRD,V_THIRD};set_view(next[view]);}
   if(T.phase==ROUND_OVER&&T.wait>110){if(human){corner();state=BOUT;}rest();set_view(human?view_choice:V_DIRECTOR);step_=step_;continue;}if(T.phase==BOUT_OVER&&T.wait>130){murmur=0;return 0;}
   if(!(step_&511))keep();record(s&63);one_step(s&63);}
  picture(7);if(!human&&(ticks&32))centre(182,"DEMO",YELLOW_);finish(palette);probe();}
}
/* between rounds: a stool in the corner, and the choice of the camera */
static void corner(void){
 static const char *const advice[3]={"KEEP YOUR DISTANCE!","RIVAL IS TIRED, PUSH!","BREATHE AND GUARD!"};u16 n,t=0;u8 h=rounds5;(void)h;state=CORNER;old=255;stand(0,-5600,5600,384,SIT);P[2].x=600;P[2].z=1500;act(P+2,STAND,0);cut_now=1;
 for(;;){n=elapsed();while(n--){u8 e=menu();t++;clock_++;hop++;if(!(clock_&31)&&mood>1)mood--;play(P,16);play(P+2,16);if(e&(LEFT|RIGHT))view_choice=e&RIGHT?view_choice==2?0:view_choice+1:view_choice?view_choice-1:2;{s16 a=810+(SIN(t)>>8),eye[3],at[3];eye[0]=-5600+(mul(COS(a),4200)>>14);eye[1]=-2600;eye[2]=5600+(mul(SIN(a),4200)>>14);at[0]=-5600;at[1]=-2100;at[2]=5600;cam.focal=160;cam.middle=104;aim_to(eye,at,3);}if(t>20&&edge&FIRE||t>1500)return;}
  make_pose(P);make_pose(P+2);begin();hall();ropes(0);ready();put_at(-5600,0,5600,384,0);show(STOOL);people(5,0);ropes(1);box(0,0,160,30,MAT_BLACK);centre(3,"BREAK",YELLOW_);
  {s16 a=divu((u32)T.b[0].hp*100,T.b[0].hpmax),b=divu((u32)T.b[1].hp*100,T.b[1].hpmax);text(4,13,"YOU",WHITE_);text(26,13,digits(a,3),a<35?YELLOW_:WHITE_);text(48,13,"POINTS",GREY_);text(88,13,digits(T.cards[0],2),WHITE_);text(100,13,":",WHITE_);text(106,13,digits(T.cards[1],2),WHITE_);text(122,13,"FOE",GREY_);text(142,13,digits(b,3),GREY_);centre(22,advice[a+15<b?2:b+15<a||share(T.b[1].st,T.b[1].stmax)<8?1:0],GREY_);}
  box(0,162,160,30,MAT_BLACK);centre(166,"VIEW FOR NEXT ROUND",GREY_);{char q[24];u8 i=0;const char *p=view_names[view_choice];q[i++]='<';q[i++]=' ';while(*p)q[i++]=*p++;q[i++]=' ';q[i++]='>';q[i]=0;centre(178,q,YELLOW_);}finish(palette);probe();}
}
/* ---- the winner: the referee lifts a hand, photographers flash; never more than two and a half flashes in a second */
static void ceremony(void){
 u16 n,t=0,next=70;u8 w=T.winner,done=0;state=WINNER;old=255;replaying=1;murmur=1;effect(CLAPS,60);loop_sound=CLAPS;flash=0;mood=15;
 P[2].on=0;stand(2,0,0,512,STAND);P[w].on=0;stand(w,-1500,-100,512,STAND);P[!w].on=0;stand(!w,1700,300,512,STAND);cut_now=1;view=V_TV;
 for(;;){n=elapsed();while(n--){s16 eye[3],at[3],a,r;t++;clock_++;hop++;if(!(clock_&31)&&mood>8)mood--;if(t==50){act(P+2,RAISE,6);act(P+w,RAISED,6);act(P+!w,LOST,8);crowd(15);}if(t==260)act(P+w,WIN,8);play(P,16);play(P+1,16);play(P+2,16);if(flash)flash--;
   if(t>=next&&t>55){flash=6;next=t+22+toss(26);spark_side=toss(4);if(toss(3))spark_side=0;spark_x=((s16)toss(50)-25)*256;spark_y=-(s16)toss(9)*256;}
   a=t<200?512+(t>>1)-60:t<420?512-90+((t-200)>>1):512+(SIN(t<<1)>>8);r=t<200?6500:t<420?4600:7200;if(t==200||t==420)cut_now=1;eye[0]=mul(SIN(a),r)>>14;eye[2]=mul(COS(a),r)>>14;eye[1]=t<200?-3200:t<420?-1100:-5200;at[0]=t<420&&t>=200?-900:0;at[1]=-2900;at[2]=0;cam.focal=158;cam.middle=96;aim_to(eye,at,3);
   menu();if(t>80&&edge&FIRE||t>1500){loop_sound=0;done=1;}}
  make_pose(P);make_pose(P+1);make_pose(P+2);begin();ring(7,0);box(0,0,160,12,MAT_BLACK);centre(2,"WINNER",YELLOW_);box(0,164,160,28,MAT_BLACK);centre(166,w?foe.name:me.name,LARGE_);
  if(T.ko){centre(183,T.ko==2?"TECHNICAL K.O.":"BY KNOCKOUT",GREY_);}else{text(42,183,"POINTS",GREY_);text(80,183,digits(T.cards[w],2),WHITE_);text(92,183,":",WHITE_);text(98,183,digits(T.cards[!w],2),WHITE_);}finish(flash>3?palette_flash:palette);probe();if(done){loop_sound=0;quiet_voice();murmur=0;return;}}
}
/* ---- replay: the same rules with the same sticks; the cameras are new, or those of the bout */
static void replay(u8 whole){
 static const u8 list[8]={9,V_TV,V_LOW,V_CRANE,V_THIRD,V_THEM,V_FPS,V_FPS2};struct bout keep_t=T;u8 k=0,speed=1,half=0,i;u16 n;memcpy(KNOWN,learned,40);state=REPLAY;replaying=1;old=255;murmur=1;sounds=1;hush();
 if(whole){T=START;memcpy(learned,LEARNED0,40);rec_at=0;rec_run=0;step_=0;}
 else{u8 b=(kept+1)%3;T=KEEP[b];memcpy(learned,KEPT_L[b],40);rec_at=KEPT_AT[b]?KEPT_AT[b]:0;rec_run=0;{u16 a=0;u32 s=0;for(a=0;a+1<rec_at;a+=2)s+=REC[a+1];step_=s;}}
 cut_at=0;for(i=0;i<3;i++)P[i].on=0;act(P+2,STAND,0);phase_seen=T.phase;said_time=0;view=cuts[0].v;set_view(view);
 for(;;){u8 out=0;n=elapsed();if(speed==0){half^=1;if(!half)n=0;else if(n>1)n=1;}else if(speed==2)n*=3;while(n--){
   menu();if(edge&FIRE)out=1;if(edge&(LEFT|RIGHT)){k=(k+(edge&RIGHT?1:7))&7;if(k)set_view(list[k]);say(k?view_names[list[k]]:"ORIGINAL CAMERAS",YELLOW_,60);cut_at=0;}if(edge&UP&&speed<2)speed++;if(edge&DOWN&&speed)speed--;
   if(!k)while(cut_at<cuts_n&&cuts[cut_at].t<=step_){set_view(cuts[cut_at++].v);}
   if(T.phase==ROUND_OVER&&T.wait>110){rest();cut_now=1;continue;}if(T.phase==BOUT_OVER&&T.wait>100||rec_at>=rec_n&&T.phase!=BOUT_OVER)out=1;one_step(played());if(out)break;}
  picture(7);box(0,180,160,12,MAT_BLACK);if(clock_&16){box(5,183,4,6,MAT_RED);}text(12,182,"REPLAY",WHITE_);text(56,182,speed==0?"SLOW":speed==2?"FAST":"",YELLOW_);text(100,182,k?"<CAMERA>":"<AS SEEN>",GREY_);finish(palette);probe();if(out)break;}
 T=keep_t;memcpy(learned,KNOWN,40);murmur=0;
}
/* ---- small menus over a scene */
static void options(const char *const *l,u8 n,u8 at,s16 y){u8 i;for(i=0;i<n;i++){if(i==at){box(20,y+i*11-2,120,11,MAT_MAROON);text(24,y+i*11,">",YELLOW_);}centre(y+i*11,l[i],i==at?WHITE_:GREY_);}}
static void after_bout(void){
 static const char *const l[3]={"CONTINUE","REPLAY - FINISH","REPLAY - FULL BOUT"};u16 n;u8 at=0;old=255;
 for(;;){n=elapsed();while(n--){clock_++;hop++;play(P,16);play(P+1,16);play(P+2,16);menu();if(edge&UP)at=at?at-1:2;if(edge&DOWN)at=at==2?0:at+1;if(edge&FIRE){if(!at){return;}replay(at==2);{u8 w=T.winner;P[2].on=0;stand(2,0,0,512,RAISE);P[w].on=0;stand(w,-1500,-100,512,WIN);P[!w].on=0;stand(!w,1700,300,512,LOST);}old=255;at=0;state=WINNER;}{s16 eye[3]={0,-3200,-7000},at_[3]={0,-2600,0};cam.focal=150;cam.middle=72;cut_now=1;aim_to(eye,at_,0);}}
  make_pose(P);make_pose(P+1);make_pose(P+2);begin();ring(7,0);box(0,142,160,50,MAT_BLACK);options(l,3,at,150);finish(palette);probe();}
}
#if !LOCKED
/* ---- codes: 27 letters hold the person, the ladder and what the league has learned */
static const char letters[33]="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";static u8 code[27];static u8 *bit_p;static u16 bit_n;static u8 BITS[136];
static void put_bits(u16 v,u8 n){while(n--)BITS[bit_n++]=v>>n&1;}static u16 get_bits(u8 n){u16 v=0;while(n--)v=v<<1|BITS[bit_n++];return v;}
static u16 check(void){u16 c=0x5a,i;for(i=0;i<125;i++){c=(c<<1)^(c&0x200?0x233:0)^BITS[i];c&=0x3ff;}return c;}
static void stir(u16 c){u16 i,s=c|0x400;for(i=0;i<125;i++){s=s>>1^(s&1?0x6b4:0);BITS[i]^=s&1;}}
static void make_code(void){u8 i,k;u16 c;bit_n=0;put_bits(C.person,3);put_bits(C.paint,3);for(i=0;i<4;i++)put_bits(C.stat[i],5);put_bits(C.rank,4);put_bits(C.wins>63?63:C.wins,6);put_bits(C.losses>63?63:C.losses,6);put_bits(rounds5,1);put_bits(view_choice,2);for(i=0;i<20;i++)put_bits(((learned[i]+136)>>4)&15,4);c=check();stir(c);bit_n=125;put_bits(c,10);bit_n=0;for(i=0;i<27;i++)code[i]=get_bits(5);(void)k;}
static u8 read_code(void){u8 i;u16 c;struct career q;s16 l[20];u8 r,v;bit_n=0;for(i=0;i<27;i++)put_bits(code[i],5);bit_n=125;c=get_bits(10);stir(c);if(check()!=c)return 0;bit_n=0;q.person=get_bits(3);q.paint=get_bits(3);for(i=0;i<4;i++)q.stat[i]=get_bits(5);q.rank=get_bits(4);q.wins=get_bits(6);q.losses=get_bits(6);r=get_bits(1);v=get_bits(2);for(i=0;i<20;i++)l[i]=((s16)get_bits(4)-8)*16;if(q.person>=PEOPLE||q.rank>FOES||v>2)return 0;C=q;rounds5=r;view_choice=v;memcpy(learned,l,40);trainings=3;career=1;return 1;}
static void code_lines(s16 y,s16 at){u8 i;for(i=0;i<27;i++){char q[2];s16 x=25+modu(i,9)*12+(modu(i,9)/3)*4,Y=y+divu(i,9)*18;q[0]=letters[code[i]];q[1]=0;if(i==at)box(x-2,Y-1,12,18,MAT_MAROON);text(x,Y,q,LARGE_);}}
static void backdrop(void){begin();clear(0);box(0,0,160,192,MAT_NAVY);box(0,0,160,22,MAT_BLACK);box(0,22,160,2,MAT_RED);box(0,172,160,20,MAT_BLACK);box(0,170,160,2,MAT_BLUE);}
static void show_code(void){state=CODE;make_code();old=255;for(;;){u16 n=elapsed();while(n--){menu();if(edge&FIRE)return;}backdrop();centre(4,"GAME CODE",LARGE_);centre(34,"WRITE IT DOWN. IT ALSO",WHITE_);centre(44,"KEEPS WHAT THE LEAGUE",WHITE_);centre(54,"HAS LEARNED ABOUT YOU",WHITE_);box(12,72,136,62,MAT_BLACK);code_lines(77,-1);centre(178,"FIRE = BACK",GREY_);finish(palette);probe();memcpy((u8*)PROBE+32,code,27);}}
static u8 enter_code(void){
 s16 at=0,wait=0;u8 bad=0,held=0,i;state=ENTER;for(i=0;i<27;i++)code[i]=0;old=255;
 for(;;){u16 n=elapsed();while(n--){u8 e=menu();if(stick[0]&3){if(++held>18){held=15;e|=stick[0]&3;}}else held=0;if(bad)bad--;if(e&UP)code[at]=(code[at]+1)&31;if(e&DOWN)code[at]=(code[at]+31)&31;if(e&LEFT){if(!at)return 0;at--;}if(e&RIGHT&&at<26)at++;if(e&FIRE){if(at<26)at++;else if(read_code()){effect(BELL_,60);return 1;}else{bad=100;effect(OOH,50);}}}
  backdrop();centre(4,"ENTER CODE",LARGE_);centre(34,"UP AND DOWN: LETTER",WHITE_);centre(44,"LEFT AND RIGHT: MOVE",WHITE_);centre(54,"FIRE: CONFIRM",WHITE_);box(12,72,136,62,MAT_BLACK);code_lines(77,at);if(bad)centre(146,"THIS CODE IS WRONG",YELLOW_);centre(178,"LEFT AT START = BACK",GREY_);finish(palette);probe();(void)wait;}
}
#endif
/* ---- the gym */
static const char *const stat_names[4]={"POWER","SPEED","STAMINA","TOUGH"};
static void stat_bars(const u8 *s,s16 x,s16 y,u8 lit){u8 i;for(i=0;i<4;i++){text(x,y+i*10,stat_names[i],i==lit?YELLOW_:WHITE_);box(x+52,y+i*10+1,64,5,MAT_DARK);box(x+53,y+i*10+2,mul(s[i],2),3,i==0?MAT_RED:i==1?MAT_YELLOW:i==2?MAT_BLUE:MAT_GREEN);}}
static void gym_scene(void){clear(0);look();show(GYM);}
static s16 swing,swinging;
static void tool(u8 k,u8 front){
 s16 m[12] __attribute__((aligned(4)));ready();matrix(0x29,WORLD);
 if(k==0&&!front){put_at(3300,-23*256,0,256,swing>>3);show(BAG);}
 if(k==1&&front){put_at(1500,-23*256,0,0,0);show(PLATE);put_at(1500,-23*256,0,256,mul(SIN((u16)clock_*70),150)>>14);show(SMALL);}
 if(k==3&&front){const s16 *p=P->pose+12;s16 i;for(i=0;i<3;i++){m[i*4]=p[i*4];m[i*4+1]=p[i*4+1];m[i*4+2]=p[i*4+2];m[i*4+3]=p[i*4+3]-((mul(p[i*4+1],1500)+mul(p[i*4+2],300))>>8);}matrix(0x29,V[0]);matrix(0x23,m);show(BAR);}
}
static void gym(void){
 static const char *const what[4]={"HEAVY BAG","SPEED BAG","JUMP ROPE","BARBELL"};static const u8 motion[4]={GUARD,SPEED,ROPE,SQUAT};
 u8 k=0,go=0,tries=0,sum=0,shown=0,last=0,leave=0;s16 needle=0,dir=3,wait=0;u16 n;state=GYMROOM;enter(0,&me);load_gym();old=255;playing=2;P->on=0;cut_now=1;cam.eye[0]=cam.eye[2]=0;swing=swinging=0;
 for(;;){n=elapsed();while(n--){s16 eye[3],at[3];u8 side=k==0;clock_++;if(last)last--;swinging-=swing>>5;swinging-=swinging>>5;swing+=swinging;
   {s16 t=k==0?256:k==1?330:512-(SIN(clock_<<1)>>7);P->x=0;P->z=0;P->turn=t&1023;}if(P->move<=UPPER&&P->move>=JAB){if(P->time==0);if(over(P))act(P,GUARD,6);}else act(P,motion[k],6);play(P,go==1?17:14);(void)side;
   eye[0]=k==0?1200:k==1?600:(SIN(clock_)>>4);eye[1]=k==2?-2700:-3500;eye[2]=-6300;at[0]=k==0?1300:k==1?600:0;at[1]=-2600;at[2]=0;cam.focal=k==1?122:140;cam.middle=k==1?80:74;aim_to(eye,at,3);
   menu();if(!go){if(edge&RIGHT){k=k==3?0:k+1;cut_now=1;}if(edge&LEFT){k=k?k-1:3;cut_now=1;}if(edge&DOWN||!trainings&&edge&FIRE)leave=1;else if(edge&FIRE){go=1;tries=8;sum=0;needle=0;dir=3;last=0;}}
   else if(go==1){needle+=dir;if(needle>=128){needle=128;dir=-dir;}if(needle<=0){needle=0;dir=-dir;}
    if(edge&FIRE){s16 d=needle-64;u8 q;if(d<0)d=-d;q=d<8?3:d<20?2:d<36?1:0;sum+=q;shown=q;last=30;tries--;if(dir>0)dir=3+(tries<5)+(tries<2);else dir=-3-(tries<5)-(tries<2);
     if(k==0){static const u8 mix_[8]={JAB,CROSS,JAB,LHOOK,CROSS,UPPER,RHOOK,CROSS};act(P,mix_[tries&7],3);effect(q>1?HEAVY0+toss(3):LIGHT0+toss(3),40+q*7);swinging+=20+q*26;}else if(k==1)effect(LIGHT0+toss(3),30+q*8);else if(k==2)effect(WHOOSH,30+q*10);else effect(BLOCK0+toss(2),30+q*10);
     if(!tries){u8 g=divu(sum+3,8),v=C.stat[k]+g;if(v>31)v=31;shown=v-C.stat[k];C.stat[k]=v;go=2;wait=120;trainings--;effect(shown?BELL_:OOH,50);}}}
   else if(!--wait)go=0;}
  make_pose(P);begin();gym_scene();ready();shadows(1);place(0);if(k==2)rope(0,1);tool(k,0);if(k==3&&COS(P->turn)>0)tool(k,1);people(1,0);tool(k,1);if(k==2)rope(0,0);
  box(0,0,160,11,MAT_BLACK);text(4,2,"GYM",YELLOW_);text(88,2,"SESSIONS",GREY_);text(142,2,number(trainings),WHITE_);
  if(go==1){box(12,150,136,24,MAT_BLACK);box(16,156,128,6,MAT_MAROON);box(44,156,72,6,MAT_BROWN);box(60,156,40,6,MAT_YELLOW);box(72,156,16,6,MAT_GREEN);box(15+needle,153,2,12,MAT_WHITE);centre(165,"PRESS FIRE IN THE GREEN",WHITE_);text(142,140,number(tries),WHITE_);if(last){static const char *const say_[4]={"MISSED","OK","GOOD!","PERFECT!"};centre(136,say_[shown],shown>1?YELLOW_:GREY_);}}
  else{box(0,134,160,58,MAT_BLACK);if(go==2){char q[16];u8 i=0;const char *p=stat_names[k];q[i++]='=';q[i++]='0'+shown;q[i++]=' ';while(*p)q[i++]=*p++;q[i]=0;q[0]='+';centre(120,q,LARGE_);}{char q[20];u8 i=0;const char *p=what[k];q[i++]='<';q[i++]=' ';while(*p)q[i++]=*p++;q[i++]=' ';q[i++]='>';q[i]=0;centre(135,q,LARGE_);}stat_bars(C.stat,22,152,k);if(!trainings&&!go){box(0,116,160,12,MAT_BLACK);centre(118,"DONE, FIRE = BACK",YELLOW_);}}
  finish(palette);probe();if(leave)break;}
}
/* ---- the ladder */
static u8 ladder(void){ /* 0 bout, 1 gym, 2 code, 3 title */
 
#if LOCKED
 static const char *const l[3]={"FIGHT","GYM","QUIT"};
#else
 static const char *const l[4]={"FIGHT","GYM","SAVE CODE","QUIT"};
#endif
 u8 at=trainings?1:0,i;enum{LAST=sizeof l/sizeof *l-1};state=LADDER;old=255;playing=1;
 for(;;){u16 n=elapsed();while(n--){clock_++;menu();if(edge&(LEFT|UP))at=at?at-1:LAST;if(edge&(RIGHT|DOWN))at=at==LAST?0:at+1;if(edge&FIRE)return at==LAST?3:at;}
  begin();clear(0);box(0,0,160,192,MAT_NAVY);box(0,0,160,18,MAT_BLACK);box(0,18,160,2,MAT_RED);centre(1,"BOXER LEAGUE",LARGE_);
  for(i=0;i<=FOES;i++){s16 y=23+i*10;u8 mine=i==C.rank;const char *s;
#if LOCKED
   if(i<LOCKED){text(i<9?14:8,y,number(i+1),GREY_);text(26,y,locked_[i],GREY_);text(104,y,"FULL GAME",GREY_);continue;}
#endif
   s=mine?me.name:foes[(i<C.rank?i:i-1)-LOCKED].who.name;if(mine)box(4,y-1,152,10,MAT_MAROON);else if(i+1==C.rank||C.rank==LOCKED&&i==LOCKED+1)box(4,y-1,152,10,MAT_BLACK);text(i<9?14:8,y,number(i+1),mine?YELLOW_:GREY_);text(26,y,s,mine?WHITE_:i<C.rank?WHITE_:GREY_);if(mine){text(110,y,number(C.wins),YELLOW_);text(128,y,"-",WHITE_);text(138,y,number(C.losses),WHITE_);}else{const u8 *q=foes[(i<C.rank?i:i-1)-LOCKED].stat;box(110,y+2,(q[0]+q[1]+q[2]+q[3])>>2,3,MAT_RED);}}
  box(0,134,160,58,MAT_BLACK);box(0,134,160,2,MAT_BLUE);options(l,LAST+1,at,140);finish(palette);probe();}
}
/* ---- before the bout: both in the ring, the camera shows the view that is chosen */
static u8 versus(void){
 static const char *const v3[3]={"3RD PERSON","BOXER'S EYES","TV DIRECTOR"};u16 n,t=0;u8 go=0,i;state=VERSUS;bout_setup(1);sounds=0;replaying=1;for(i=0;i<2;i++){struct boxer *q=T.b+i;q->x=i?1900:-1900;q->z=0;}measure();T.b[0].turn=bearing(T.b);T.b[1].turn=bearing(T.b+1);old=255;playing=0;hush();murmur=1;view=view_choice;shot=V_TV;shot_time=0;cut_now=1;say("",0,0);effect(CROWD,40);film(view);referee(1);
 while(!go){n=elapsed();while(n--){t++;clock_++;hop++;menu();body(T.b);body(T.b+1);if(edge&(LEFT|RIGHT)){view_choice=edge&RIGHT?view_choice==2?0:view_choice+1:view_choice?view_choice-1:2;view=view_choice;shot=V_TV;shot_time=0;cut_now=1;}if(t>15&&edge&FIRE)go=1;if(edge&DOWN&&t>15)go=2;referee(0);film(view);}
  follow();make_pose(P);make_pose(P+1);make_pose(P+2);begin();ring(7,view==V_FPS);box(0,0,160,52,MAT_BLACK);text(4,2,me.name,WHITE_);text(156-mul(width(foe.name),6),2,foe.name,WHITE_);for(i=0;i<4;i++){static const u8 c[4]={MAT_RED,MAT_YELLOW,MAT_BLUE,MAT_GREEN};s16 a=T.b[0].stat[i],b=T.b[1].stat[i];box(4,15+i*10,a+(a>>1),4,c[i]);box(156-b-(b>>1),15+i*10,b+(b>>1),4,c[i]);centre(12+i*10,stat_names[i],GREY_);}
  box(0,160,160,32,MAT_BLACK);centre(162,"VIEW",GREY_);{char q[24];u8 j=0;const char *p=v3[view_choice];q[j++]='<';q[j++]=' ';while(*p)q[j++]=*p++;q[j++]=' ';q[j++]='>';q[j]=0;centre(172,q,YELLOW_);}centre(183,"FIRE = FIGHT",WHITE_);finish(palette);probe();}
 murmur=0;return go==1;
}
/* ---- a new boxer */
static u8 select(void){
 u8 i,fresh=1;u16 n;state=SELECT;old=255;C.person=0;C.paint=0;playing=1;
 for(;;){u8 out=0;n=elapsed();while(n--){s16 eye[3],at[3];clock_++;menu();if(edge&(LEFT|RIGHT)){C.person=edge&RIGHT?C.person==PEOPLE-1?0:C.person+1:C.person?C.person-1:PEOPLE-1;fresh=1;effect(WHOOSH,40);}if(edge&(UP|DOWN)){C.paint=(C.paint+(edge&UP?1:7))&7;fresh|=2;}if(edge&FIRE)out=1;if(!fresh){play(P,16);P->turn=(480+(SIN(clock_*3)>>7))&1023;if(P->move!=GUARD&&over(P)&&!moves[P->move].loop)act(P,GUARD,6);if(!(clock_&127)){static const u8 q[4]={JAB,CROSS,LHOOK,UPPER};act(P,q[(clock_>>7)&3],4);}}
   eye[0]=0;eye[1]=-3400;eye[2]=-5700;at[0]=0;at[1]=-2400;at[2]=0;cam.focal=124;cam.middle=75;cut_now=1;aim_to(eye,at,1);}
  if(fresh){me_now();if(fresh&1){load_gym();enter(0,&me);stand(0,0,0,480,GUARD);for(i=0;i<4;i++)C.stat[i]=people_stat[C.person][i];}else dress(0,&me);fresh=0;}
  make_pose(P);begin();gym_scene();ready();shadows(1);people(1,0);box(0,0,160,20,MAT_BLACK);centre(2,"CHOOSE A BOXER",LARGE_);box(0,126,160,66,MAT_BLACK);{char q[24];u8 j=0;const char *p=me.name;q[j++]='<';q[j++]=' ';while(*p)q[j++]=*p++;q[j++]=' ';q[j++]='>';q[j]=0;centre(127,q,LARGE_);}stat_bars(C.stat,22,144,9);text(8,184,"UP DOWN: SHIRT COLOUR",GREY_);finish(palette);probe();if(out){effect(BELL_,55);return 1;}}
}
/* ---- everything */
static void champion(void){u16 n,t=0;state=CHAMPION;effect(CLAPS,60);loop_sound=CLAPS;old=255;murmur=1;P[0].on=0;stand(0,0,0,512,WIN);mood=15;cut_now=1;flash=0;
 for(;;){u8 out=0;n=elapsed();while(n--){s16 a,eye[3],at[3];t++;clock_++;hop++;play(P,16);if(flash)flash--;if(!(t&31)&&toss(3)){flash=6;spark_side=toss(4);spark_x=((s16)toss(50)-25)*256;spark_y=-(s16)toss(9)*256;}a=512+t;eye[0]=mul(SIN(a),6000)>>14;eye[2]=mul(COS(a),6000)>>14;eye[1]=-2600;at[0]=at[2]=0;at[1]=-2600;cam.focal=170;cam.middle=104;aim_to(eye,at,3);menu();if(t>120&&edge&FIRE)out=1;}
  make_pose(P);begin();ring(1,0);box(0,0,160,30,MAT_BLACK);centre(2,LOCKED?"DEMO CHAMPION!":"LEAGUE CHAMPION!",LARGE_);centre(20,me.name,YELLOW_);box(0,178,160,14,MAT_BLACK);centre(181,LOCKED?"FIVE MORE IN THE FULL GAME":"FIRE = DEFEND THE TITLE",GREY_);finish(flash>3?palette_flash:palette);probe();if(out)break;}
 loop_sound=0;quiet_voice();murmur=0;}
static void season(void){
 for(;;){u8 a;me_now();foe_now();a=ladder();if(a==3)return;if(a==1){gym();continue;}
#if !LOCKED
  if(a==2){show_code();continue;}
#endif
  if(!versus())continue;
  bout(1,view_choice);ceremony();if(!T.winner)C.wins++;else C.losses++;after_bout();trainings=3;if(!T.winner){if(C.rank>LOCKED){C.rank--;if(C.rank==LOCKED)champion();}}}
}
static void evening(void){
 static const struct person tonda={0};u8 at=0,i;(void)tonda;rounds5=0;view_choice=0;career=0;
 for(;;){u16 n,idle=0;const char *l[4];u8 pick=9;state=TITLE;old=255;playing=1;murmur=0;C.rank=career?C.rank:FOES;if(!career){C.person=toss(PEOPLE);C.paint=toss(8);}me_now();{u8 r=C.rank;C.rank=LOCKED+1+toss(FOES-LOCKED);foe_now();enter(0,&me);enter(1,&foe);enter(2,&judge_);C.rank=r;}stand(0,-1700,0,256,GUARD);stand(1,1700,0,768,GUARD);stand(2,0,3600,512,STAND);mood=3;cut_now=1;view=V_TV;flash=0;
  while(pick==9){n=elapsed();while(n--){s16 a,eye[3],at_[3];clock_++;hop++;idle++;menu();if(edge)idle=0;if(edge&UP)at=at?at-1:3;if(edge&DOWN)at=at==3?0:at+1;if(at==2&&edge&(LEFT|RIGHT|FIRE)){rounds5^=1;edge=0;}if(at==3&&edge&(LEFT|RIGHT|FIRE)){gpu_=modu(gpu_+(edge&LEFT?2:1),3);edge=0;}if(edge&FIRE)pick=at;if(idle>1200)pick=8;
    for(i=0;i<2;i++){struct actor *f=P+i;if(f->move!=GUARD&&over(f))act(f,GUARD,6);if(!toss(90)&&f->move==GUARD){act(f,JAB+toss(5),4);}play(f,16);}play(P+2,16);a=512+(SIN(clock_)>>7);eye[0]=mul(SIN(a),7000)>>14;eye[2]=mul(COS(a),7000)>>14;eye[1]=-3900;at_[0]=at_[2]=0;at_[1]=-2200;cam.focal=165;cam.middle=92;aim_to(eye,at_,3);}
   l[0]=career?"CONTINUE":"NEW GAME";l[1]=career?"NEW GAME":"DEMO";l[2]="ENTER CODE";l[3]=rounds5?"< 5 ROUNDS >":"< 3 ROUNDS >";l[2]=l[3];l[3]=gpu_==0?"< GPU LOW >":gpu_==1?"< GPU MED >":"< GPU HIGH >";for(i=0;i<3;i++)make_pose(P+i);begin();ring(7,0);box(0,0,160,34,MAT_BLACK);box(0,34,160,1,MAT_RED);box(0,36,160,1,MAT_BLUE);{static const char *const w[2]={"BOXER","LEAGUE"};for(i=0;i<2;i++){s16 x=(i?84:18),j;for(j=0;w[i][j];j++){char q[2];q[0]=w[i][j];q[1]=0;text(x+j*11,9+(SIN((clock_<<3)+j*90+i*400)>>13),q,LARGE_);}}}box(0,137,160,55,MAT_BLACK);options(l,4,at,140);centre(25,"ZBYSO AND GAABA 2027",GREY_);if((clock_&63)<44)centre(183,"DEMO VERSION",YELLOW_);finish(palette);probe();}
  if(pick==8||pick==1&&!career){u8 k=career;struct career q=C;C.rank=LOCKED+1+toss(FOES-LOCKED);foe_now();bout(0,V_DIRECTOR);C=q;career=k;continue;}
#if !LOCKED
  if(pick==2){if(enter_code())season();continue;}
#endif
  if(pick==0&&career){season();continue;}
  memset(&C,0,sizeof C);memset(learned,0,sizeof learned);if(select()){C.rank=FOES;career=1;trainings=3;season();}}
}
