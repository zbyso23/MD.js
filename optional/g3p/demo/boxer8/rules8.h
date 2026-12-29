/* BOXER LEAGUE for 8 bits: the rules of ../boxer/rules.h in bytes, 25 steps in a second. The network of the opponents is worked out in advance: for thirty
 * situations the table policy holds what its twelve outputs say. Nine numbers are learned during the bouts, against you. GPL-3.0-only. */
#define SIN(a) sine[(u8)(a)]
#define COS(a) sine[(u8)((a)+64)]
enum{POWER,QUICK,WIND,TOUGH};
enum{BELL,FIGHTING,FALLEN,ROUND_OVER,BOUT_OVER};
#define FIRE 16
/* places in 1/512 of 10 cm, the middle of the ring is 32 * 512; angles in 1/256 of a turn */
struct boxer{u16 x,z;u8 turn,move,time,struck,old,held,counter,open,wait,hp,st,downs,think,action,seen,seen2,breath;s8 vx,vz,gain;u8 stat[4];u16 score;};
static struct bout{struct boxer b[2];u16 seed;u8 phase,round,rounds,clock,part,wait,fallen,count,need,taps,winner,ko,level;u8 cards[2];u16 before[2];}T;
static s8 learned[9];static u8 far_now,to_other;
static u8 rnd(u8 n){T.seed^=T.seed<<7;T.seed^=T.seed>>9;T.seed^=T.seed<<8;return ((u16)(u8)T.seed*n)>>8;}
#define PUNCHING(m) ((m)>=JAB&&(m)<=UPPER)
#define DODGING(m) ((m)>=SLIPL&&(m)<=LEAN)
#define REELING(m) ((m)>=HITL&&(m)<=STUN)
#define HP 200
#define ST 120
static u8 finished(register struct boxer *q){const struct movement *m=moves+q->move;return !m->loop&&q->time>=m->length;}
static void start_move(register struct boxer *q,u8 m){if(q->move==m&&moves[m].loop)return;q->move=m;q->time=0;q->struck=0;}
static u8 busy(register struct boxer *q){u8 m=q->move;if(m==FALL||m==RISE)return 1;if(m==STUN||DODGING(m))return q->wait;return (PUNCHING(m)||REELING(m))&&!finished(q);}
static void go(register struct boxer *q,s16 dx,s16 dz){u16 x=q->x+dx,z=q->z+dz;if(x<5400)x=5400;if(x>27368)x=27368;if(z<5400)z=5400;if(z>27368)z=27368;q->x=x;q->z=z;}
static void step_to(register struct boxer *q,u8 a,s8 v){go(q,(s16)smul7(SIN(a),v)<<2,(s16)smul7(COS(a),v)<<2);}
static void measure(void){ /* distance in quarters of 10 cm, direction from the first to the second */
 s16 x=T.b[1].x-T.b[0].x,z=T.b[1].z-T.b[0].z;u8 a,b,t;u16 d;a=(x<0?-x:x)>>8;b=(z<0?-z:z)>>8;
 if(a<b){d=((u16)b<<1)+((a*3)>>2);}else d=((u16)a<<1)+((b*3)>>2);far_now=d>255?255:d;
 a=(d=(x<0?-x:x)>>6)>255?255:d;b=(d=(z<0?-z:z)>>6)>255?255:d;if(!(a|b))return;t=a<=b?arc[((u16)a<<5)/b]:64-arc[((u16)b<<5)/a];if(z<0)t=128-t;to_other=x<0?-t:t;
}
static void strike(u8 i){
 register struct boxer *q=T.b+i,*o=T.b+(i^1);u8 k=q->move-JAB,left=k==0||k==2,a=i?to_other+128:to_other,e;u16 harm;q->struck=1;if(far_now>reach[k]||o->move==FALL||o->move==RISE){q->open=8;effect(0);return;}
 if(DODGING(o->move)&&o->time>=3){e=1;if(o->move==LEAN)e=k!=1;else if(k==2)e=o->move==SLIPL;else if(k==3)e=o->move==SLIPR;if(e){o->counter=17;o->wait=0;q->open=11;q->gain-=4;o->gain+=6;effect(0);return;}}
 harm=(u16)harms[k]*(10+q->stat[POWER]);if(q->st<30)harm>>=1;harm=harm*(24-o->stat[TOUGH])>>9;if(q->counter||o->open||(REELING(o->move)&&k)){harm+=harm>>1;q->counter=0;}
 if(o->move==BLOCK){harm>>=k==4?1:2;o->gain+=2;o->st=o->st>4?o->st-4:0;effect(3);}
 else{if(k||!PUNCHING(o->move)||o->struck){start_move(o,k==4?HITUP:left?HITL:HITR);if(k&&o->hp<56&&harm<o->hp&&harm>6){start_move(o,STUN);o->wait=20;}}effect(k?2:1);}
 if(!harm)harm=1;e=harm;q->score+=e;q->gain+=e;o->gain-=e;q->open=0;o->vx=smul7(SIN(a),pushes[k]);o->vz=smul7(COS(a),pushes[k]);
 if(o->hp<=e){o->hp=0;start_move(o,FALL);o->downs++;q->score+=40;T.phase=FALLEN;T.fallen=i^1;T.wait=T.count=T.taps=T.need=0;effect(4);}else o->hp-=e;
}
static void punch(register struct boxer *q,u8 k){if(q->st<costs[k]&&k)k=0;q->st=q->st>costs[k]?q->st-costs[k]:0;q->turn=q==T.b?to_other:to_other+128;start_move(q,JAB+k);if(q->counter)q->time=2;}
static void dodge(register struct boxer *q,u8 m){if(q->st<5){start_move(q,BLOCK);return;}q->st-=5;start_move(q,m);q->wait=10;}
static void human(register struct boxer *q,u8 s){
 u8 fresh=s&~q->old,d=s&15,m=q->move,v;q->old=s;if(s&FIRE){if(q->held<200)q->held++;}else q->held=0;if(busy(q))return;
 if(q->held>5&&!(fresh&FIRE)){if(d>1&&!DODGING(m)){dodge(q,d&4?SLIPL:d&8?SLIPR:LEAN);return;}if(!DODGING(m)||!d)start_move(q,BLOCK);return;}
 if(fresh&FIRE){punch(q,d&4?2:d&8?3:d&1?1:d&2?4:0);return;}
 if(d){v=54+(q->stat[QUICK]<<2);if(q->st<25)v-=14;start_move(q,STEP);if(d&1&&far_now>43)step_to(q,q->turn,v);if(d&2)step_to(q,q->turn+128,v-8);if(d&4)step_to(q,q->turn-64,v-6);if(d&8)step_to(q,q->turn+64,v-6);}else start_move(q,GUARD);
}
/* ---- the opponents */
enum{A_BLOCK=5,A_SLIPL,A_SLIPR,A_LEAN,A_FORWARD,A_BACK,A_AROUND,ACTIONS};
static u8 decide(register struct boxer *q,u8 level){
 const s8 *p;u8 a,b=0,m=q->seen2,o=m==BLOCK?1:m==JAB||m==LHOOK?2:m==CROSS||m==RHOOK||m==UPPER?3:m==STUN||q->counter?4:0,n=noises[level];s16 v,best=-999;s8 lead;struct boxer *w=T.b+(q==T.b);v=(s16)(q->hp+q->st)-(s16)(w->hp+w->st);lead=v>40?1:v<-40?-1:0; /* more power left than he has: press; less: careful */
 if(rnd(24)>clever[level])return rnd(3)?A_FORWARD+rnd(3):rnd(ACTIONS);p=policy(((far_now>66?0:far_now<50?2:1)*2+(q->st<40))*5+o);
 for(a=0;a<ACTIONS;a++){v=*p++;if(lead>0)v+=advantage[a];else if(lead)v-=advantage[a];if(a<9)v+=learned[a]>>1;if(a<5&&q->st<costs[a])continue;v+=rnd(n);if(v>best){best=v;b=a;}}return b;
}
static void computer(register struct boxer *q,u8 level,u8 knows){
 u8 a=q->action;s8 v;if(busy(q)){if(q->think>1)q->think=1;return;}
 if(q->think){q->think--;if(a==A_BLOCK)start_move(q,BLOCK);else if(DODGING(q->move)&&!finished(q))return;else if(a>=A_FORWARD){v=52+(q->stat[QUICK]<<2);start_move(q,STEP);if(a==A_FORWARD){if(far_now>45)step_to(q,q->turn,v);}else step_to(q,a==A_BACK?q->turn+128:(T.round^level)&1?q->turn+64:q->turn-64,v-8);}else start_move(q,GUARD);return;}
 if(knows&&a<9){v=learned[a]+((q->gain>24?24:q->gain<-24?-24:q->gain)>>1)-(learned[a]>>3);learned[a]=v>96?96:v<-96?-96:v;}q->gain=0;
 a=q->action=decide(q,level);if(a<5){punch(q,a);q->think=1+rnd(7)+rnd(24-level*4);}else if(a==A_BLOCK){start_move(q,BLOCK);q->think=5+rnd(7);}else if(a<A_FORWARD){dodge(q,SLIPL+a-A_SLIPL);q->think=1;}else q->think=3+rnd(6);
}
static s8 slower(s8 v){return v>0?v-((v>>2)+1):v<0?v+((-v>>2)+1):0;}
static void body(u8 i){
 register struct boxer *q=T.b+i;const struct movement *m;u8 e,k;s8 d;q->seen2=q->seen;q->seen=q->move;q->time+=2;if(PUNCHING(q->move)){q->breath+=q->stat[QUICK];if(q->breath>15){q->breath-=16;q->time++;}}
 m=moves+q->move;if(m->loop){if(q->time>=m->length)q->time-=m->length;}else if(q->time>200)q->time=200;
 if(q->counter)q->counter--;if(q->open)q->open--;if(q->wait)q->wait--;if(q->vx|q->vz){go(q,(s16)q->vx<<3,(s16)q->vz<<3);q->vx=slower(q->vx);q->vz=slower(q->vz);}
 if(PUNCHING(q->move)&&!q->struck){k=q->move-JAB;if(far_now<best[k]+18){d=(s8)(far_now-best[k]);if(d>10)d=10;if(d<-10)d=-10;step_to(q,q->turn,d*8);}if(q->time>=m->hit){measure();strike(i);}}
 if(finished(q)&&(PUNCHING(q->move)||(REELING(q->move)&&q->move!=STUN)))start_move(q,GUARD);if((q->move==STUN||(DODGING(q->move)&&finished(q)))&&!q->wait)start_move(q,GUARD);
 if(q->move!=FALL&&q->move!=RISE){e=(i?to_other+128:to_other)-q->turn;k=PUNCHING(q->move)?4:13;if(e<128)q->turn+=e>k?k:e;else q->turn-=(u8)-e>k?k:(u8)-e;if(!(T.part&1)&&!PUNCHING(q->move)){q->st+=1+((T.part>>1&3)<(q->stat[WIND]>>1))+(q->move==GUARD);if(q->st>ST)q->st=ST;}}
 else{if(q->x<9216)q->x+=200;if(q->x>23552)q->x-=200;if(q->z<9216)q->z+=200;if(q->z>23552)q->z-=200;}
}
#define SECONDS 45
static void round_begin(void){u8 i;register struct boxer *q;for(i=0;i<2;i++){q=T.b+i;q->x=i?22016:10752;q->z=i?10752:22016;q->vx=q->vz=q->gain=0;q->move=GUARD;q->time=i*9;q->think=10;q->action=A_AROUND;q->held=q->counter=q->open=q->wait=0;q->old=255;q->seen=q->seen2=GUARD;T.before[i]=q->score;}measure();T.b[0].turn=to_other;T.b[1].turn=to_other+128;T.phase=BELL;T.wait=T.part=0;T.clock=SECONDS;}
static void bout_begin(u8 rounds,u16 seed){u8 i;T.rounds=rounds;T.seed=seed|1;T.round=0;T.winner=9;T.ko=0;T.cards[0]=T.cards[1]=0;for(i=0;i<2;i++){T.b[i].score=0;T.b[i].downs=0;T.b[i].hp=HP;T.b[i].st=ST;}round_begin();}
static void judge(void){u16 a=T.b[0].score-T.before[0],b=T.b[1].score-T.before[1];T.cards[0]+=a>=b?10:9;T.cards[1]+=b>=a?10:9;}
static void rest_now(void){u8 i,h;for(i=0;i<2;i++){h=(HP-T.b[i].hp)>>2;T.b[i].hp+=h;T.b[i].st=ST;}T.round++;round_begin();}
/* one step; s: stick, human 0: a demonstration */
static void bout_step(u8 s,u8 human_){
 struct boxer *a=T.b,*b=T.b+1,*q;u8 k,d;if(T.wait<250)T.wait++;T.part++;
 if(T.phase==FIGHTING){
  if(T.part&1)computer(b,T.level,human_);if(human_)human(a,s);else computer(a,2,0);if(!(T.part&1))computer(b,T.level,human_);
  body(T.part&1);if(T.phase==FIGHTING)body(!(T.part&1));measure();if(far_now<40&&T.phase==FIGHTING){step_to(a,to_other+128,44);step_to(b,to_other,44);}
  if(T.part>=25){T.part=0;if(!--T.clock&&T.phase==FIGHTING){judge();T.wait=0;start_move(a,GUARD);start_move(b,GUARD);if(T.round+1>=T.rounds){T.phase=BOUT_OVER;T.winner=T.cards[0]==T.cards[1]?a->score<b->score:T.cards[0]<T.cards[1];}else T.phase=ROUND_OVER;}}return;}
 body(0);body(1);if(T.phase==BELL){if(T.wait>=45){T.phase=FIGHTING;T.wait=T.part=0;}return;}
 if(T.phase!=FALLEN)return;
 q=T.b+T.fallen;k=!T.fallen&&human_;measure();if(T.wait>15&&far_now<84)step_to(T.b+!T.fallen,T.fallen?to_other+128:to_other,40);
 if(q->move==FALL){if(k){if(s&~q->old&FIRE)T.taps++;q->old=s;}if(!T.need)T.need=k?7+q->downs*5-(q->stat[TOUGH]>>1):rnd(100)<(u8)(118-q->downs*34+q->stat[TOUGH]*3)?3+rnd(6):99;
  if(T.wait>=32){T.wait=10;T.count++;if(T.count>=10||q->downs>2){T.ko=q->downs>2?2:1;T.phase=BOUT_OVER;T.winner=!T.fallen;T.wait=0;return;}effect(6);}
  d=k?T.taps:T.count;if(T.count>=2&&d>=T.need){start_move(q,RISE);q->hp=78+q->stat[TOUGH]*4-q->downs*12;q->st=60;}}
 else if(finished(q)){start_move(q,GUARD);T.phase=FIGHTING;T.wait=0;q->old=255;}
}
