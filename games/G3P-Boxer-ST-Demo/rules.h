/* BOXER LEAGUE: the rules of a bout and the small network behind the opponents. No machine, no picture, no floating point: the same steps come out
 * of the same sticks everywhere, so a replay is only the sticks and the network can be trained on a PC (train.c). Fifty steps in a second. GPL-3.0-only. */
enum{POWER,QUICK,STAMINA,TOUGH};                    /* 0 to 31 */
enum{UP=1,DOWN=2,LEFT=4,RIGHT=8,FIRE=16,GUARDKEY=32};
enum{BELL,FIGHTING,FALLEN,ROUND_OVER,BOUT_OVER};
enum{S_LIGHT,S_HEAVY,S_BLOCK,S_WHOOSH,S_FALL,S_KNOCK,S_OOH};
#define SOUND(n,v) {if(sounds)sound_at(n,v);}
struct boxer{
 s16 x,z,turn,vx,vz,hp,hpmax,st,stmax;u8 stat[4];u16 time;u8 move,blend,struck,old,held,counter,open,level,downs,busy_by;u16 rate,score,landed,thrown;
 u8 think,action,seen[8];s16 q,gain;s8 in[11];
};
static struct bout{struct boxer b[2];u32 seed;u16 clock,length;u8 phase,round,rounds,human,winner,fallen,count,need,taps,ko;u16 wait;u8 cards[2];u16 before[2];s16 far;}T;
static s16 learned[20];                             /* what the league knows about you, 1/16 of a unit */
static u8 sounds;static void sound_at(u8 n,u8 v);
static u16 rnd(u16 n){T.seed^=T.seed<<13;T.seed^=T.seed>>17;T.seed^=T.seed<<5;return ((u32)(u16)T.seed*n)>>16;}
/* punches: harm, stamina, reach, best distance, push */
static const struct{u8 harm,cost;s16 reach,best,push;}blows[5]={{8,9,4000,3050,50},{17,20,4050,3050,95},{19,24,3650,2780,110},{22,27,3650,2780,130},{25,31,3550,2680,120}};
#define PUNCHING(m) ((m)>=JAB&&(m)<=UPPER)
#define DODGING(m) ((m)>=SLIPL&&(m)<=LEAN)
#define REELING(m) ((m)>=HITL&&(m)<=STUN)
static void start_move(struct boxer *q,u8 m){if(q->move==m&&moves[m].loop)return;q->move=m;q->time=0;q->struck=0;q->blend=m>=HITL&&m<=HITUP||PUNCHING(m)?3:6;}
static u16 length_of(u8 m){return mul(moves[m].count-1,moves[m].ticks)<<4;}
static u8 finished(const struct boxer *q){return !moves[q->move].loop&&q->time>=length_of(q->move);}
static u8 busy(const struct boxer *q){return (PUNCHING(q->move)||REELING(q->move)&&q->move!=STUN)&&!finished(q)||q->move==STUN&&q->busy_by||q->move==FALL||q->move==RISE||DODGING(q->move)&&q->busy_by;}
static s16 bearing(const struct boxer *q){const struct boxer *o=T.b+(q==T.b);return angle((o->x-q->x)>>4,(o->z-q->z)>>4);}
static void measure(void){s16 x=(T.b[1].x-T.b[0].x)>>3,z=(T.b[1].z-T.b[0].z)>>3;T.far=root(mul(x,x)+mul(z,z))<<3;}
#define EDGE 5700
static void go(struct boxer *q,s16 dx,s16 dz){q->x+=dx;q->z+=dz;if(q->x>EDGE)q->x=EDGE;if(q->x<-EDGE)q->x=-EDGE;if(q->z>EDGE)q->z=EDGE;if(q->z<-EDGE)q->z=-EDGE;}
static void along(struct boxer *q,s16 d,s16 v){go(q,mul(SIN(d),v)>>14,mul(COS(d),v)>>14);}
static u8 share(s16 v,s16 of){return divu((u32)(v<0?0:v)<<4,of);} /* 0 to 16 */
static void stats_to_body(struct boxer *q){q->hpmax=430+q->stat[TOUGH]*8;q->stmax=260+q->stat[STAMINA]*8;q->hp=q->hpmax;q->st=q->stmax;}
static void strike(struct boxer *q){
 struct boxer *o=T.b+(q==T.b);u8 k=q->move-JAB,left=k==0||k==2,evaded=0;s16 off=(bearing(q)-q->turn)&1023;s32 harm;q->struck=1;if(off>512)off-=1024;if(off<0)off=-off;
 if(T.far>blows[k].reach||off>120||o->move==FALL||o->move==RISE){q->open=16;SOUND(S_WHOOSH,30)return;}
 if(DODGING(o->move)&&o->time>=48){
  if(o->move==LEAN)evaded=k!=1;                      /* a straight right is long enough */
  else if(k==2)evaded=o->move==SLIPL;else if(k==3)evaded=o->move==SLIPR;else evaded=1; /* a hook must be followed, not met */
  if(evaded){o->counter=34;o->busy_by=0;q->open=22;q->gain-=6;o->gain+=10;SOUND(S_WHOOSH,44)return;}
 }
 harm=mul(blows[k].harm,40+q->stat[POWER]*2);harm=mul(harm>>2,9+share(q->st,q->stmax))>>8;     /* tired hands do not hurt */
 harm=mul(harm,116-o->stat[TOUGH])>>7;if(q->counter){harm+=harm>>1;q->counter=0;}if(o->open||REELING(o->move)&&k)harm+=harm>>2;if(DODGING(o->move))harm+=harm>>2;
 if(o->move==BLOCK){harm=k==4?harm*7>>4:harm*3>>4;o->st-=blows[k].cost>>1;o->gain+=3;SOUND(S_BLOCK,k?60:44)}
 else{u8 big=k&&harm>18;if(k==0&&PUNCHING(o->move)&&!o->struck);else{o->struck=1;start_move(o,k==4?HITUP:left?HITL:HITR);}if(big&&o->hp-harm<o->hpmax>>2&&o->hp>harm){start_move(o,STUN);o->busy_by=44;}SOUND(big?S_HEAVY:S_LIGHT,k?63:52)q->landed++;}
 if(harm<1)harm=1;q->score+=harm;q->gain+=harm;o->gain-=harm;o->hp-=harm;q->open=0;
 {s16 a=bearing(q),p=o->move==BLOCK?blows[k].push>>1:blows[k].push;o->vx=mul(SIN(a),p)>>14;o->vz=mul(COS(a),p)>>14;}
 if(o->hp<=0){o->hp=0;start_move(o,FALL);o->downs++;q->score+=60;T.phase=FALLEN;T.fallen=o!=T.b;T.wait=0;T.count=0;T.taps=0;T.need=0;SOUND(S_KNOCK,63)}
}
/* what a boxer can be told; punches 0-4, block, three dodges, forward, back, around */
enum{A_BLOCK=5,A_SLIPL,A_SLIPR,A_LEAN,A_FORWARD,A_BACK,A_AROUND,ACTIONS};
static void punch(struct boxer *q,u8 k){if(q->st<blows[k].cost>>1)k=0;q->st-=blows[k].cost;if(q->st<0)q->st=0;q->thrown++;q->turn=bearing(q);start_move(q,JAB+k);if(q->counter)q->blend=2;}
static void dodge(struct boxer *q,u8 m){if(q->st<8){start_move(q,BLOCK);return;}q->st-=8;start_move(q,m);q->blend=3;q->busy_by=20;}
/* the same hands for a player and for the network: d direction to the opponent (stick), punch when new */
static void human(struct boxer *q,u8 s){
 u8 fresh=s&~q->old,d=s&15,guard=s&GUARDKEY;q->old=s;if(s&FIRE){if(q->held<200)q->held++;}else q->held=0;if(q->held>9)guard=1;if(busy(q))return;
 if(guard&&!(fresh&FIRE)){if(d&(fresh|(q->move==BLOCK?0:15))&&d!=UP&&!DODGING(q->move)){dodge(q,d&LEFT?SLIPL:d&RIGHT?SLIPR:LEAN);return;}if(!DODGING(q->move)||finished(q)&&!q->busy_by&&!d)start_move(q,BLOCK);return;}
 if(fresh&FIRE){punch(q,d&LEFT?2:d&RIGHT?3:d&UP?1:d&DOWN?4:0);return;}
 if(d){s16 v=52+q->stat[QUICK],to=q->turn;if(share(q->st,q->stmax)<4)v-=16;start_move(q,STEP);if(d&UP&&T.far>2700)along(q,to,v);if(d&DOWN)along(q,to+512,v-8);if(d&LEFT)along(q,to-256,v-6);if(d&RIGHT)along(q,to+256,v-6);}
 else start_move(q,GUARD);
}
/* ---- the network: eleven inputs, twelve outputs. Its weights come from thousands of bouts with itself; twenty more are learned here, against you */
static const s8 link_out[20]={0,1,2,3,4,0,1,2,3,4,5,6,7,8,5,6,7,8,9,10},link_in[20]={0,0,0,0,0,11,11,11,11,11,7,7,7,7,8,8,8,8,0,0};
static s16 clip(s16 v,s16 m){return v>m?m:v<-m?-m:v;}
static void look_around(struct boxer *q){
 const struct boxer *o=T.b+(q==T.b);u8 m=o->seen[(7-(q->level>>1))&7];s8 *x=q->in;s16 a=share(q->hp,q->hpmax),b=share(o->hp,o->hpmax),c=share(q->st,q->stmax),d=share(o->st,o->stmax);
 x[0]=16;x[1]=clip((a-b)*2,16);x[2]=clip((c-d)*2,16);x[3]=c<6?16:c<10?8:0;x[4]=T.far>4300?16:0;x[5]=T.far<3300?16:0;x[6]=m==BLOCK?16:0;x[7]=m==JAB||m==LHOOK?16:0;x[8]=m==CROSS||m==RHOOK||m==UPPER?16:0;x[9]=o->open||m==STUN||q->counter?16:0;x[10]=b<5?16:0;
}
#ifndef WEIGHTS_OF
#define WEIGHTS_OF(q) brain
#endif
static u8 decide(struct boxer *q,u8 knows){
 s16 best=-32000,noise=190-q->level*11,adv=clip(q->in[1]+q->in[2],16);u8 a,i,b=0;const s8 (*w)[11]=WEIGHTS_OF(q);
 for(a=0;a<ACTIONS;a++){s16 v=0;for(i=0;i<11;i++)if(q->in[i])v+=mul(w[a][i],q->in[i])>>4;if(knows)for(i=0;i<20;i++)if(link_out[i]==a){s16 x=link_in[i]==11?adv:q->in[link_in[i]];v+=mul(learned[i],mul(x,8+q->level)>>4)>>6;}
  if(a<5&&q->st<blows[a].cost)continue;v+=rnd(noise);if(v>best){best=v;b=a;}}
 if(rnd(24)>3+q->level+(q->level>>1))b=rnd(3)?A_FORWARD+rnd(3):rnd(ACTIONS); /* beginners do not always listen to their trainer */
 q->q=best;return b;
}
/* the reward of the last choice: harm done minus harm taken. Only the twenty weights move */
static void learn(struct boxer *q){
 s16 r=clip(q->gain*2,60),adv=clip(q->in[1]+q->in[2],16);u8 i;if(q->action>=A_FORWARD)r>>=1;for(i=0;i<20;i++)if(link_out[i]==q->action){s16 x=link_in[i]==11?adv:q->in[link_in[i]];if(x>0)learned[i]=clip(learned[i]+(mul(r-(learned[i]>>1),x)>>6),127);}
}
static void computer(struct boxer *q,u8 knows){
 u8 a;if(busy(q)){if(q->think>3)q->think=3;return;}
 if(q->think){q->think--;a=q->action;if(a==A_BLOCK){start_move(q,BLOCK);return;}if(DODGING(q->move)&&!finished(q))return;if(a>=A_FORWARD){s16 v=50+q->stat[QUICK];start_move(q,STEP);if(a==A_FORWARD){if(T.far>2900)along(q,q->turn,v);}else if(a==A_BACK)along(q,q->turn+512,v-8);else along(q,q->turn+((q->level^T.round)&1?256:-256),v-8);}else start_move(q,GUARD);return;}
 if(knows)learn(q);q->gain=0;look_around(q);a=q->action=decide(q,knows);
 if(a<5){punch(q,a);q->think=2+rnd(12)+rnd(50-q->level*3);}else if(a==A_BLOCK){start_move(q,BLOCK);q->think=10+rnd(14);}else if(a<A_FORWARD){dodge(q,SLIPL+a-A_SLIPL);q->think=1;}else q->think=6+rnd(12);
}
static void body(struct boxer *q){
 s16 e,i;u16 r;for(i=7;i;i--)q->seen[i]=q->seen[i-1];q->seen[0]=q->move;
 r=13+(q->stat[QUICK]>>3)+(share(q->st,q->stmax)>>2);if(q->counter&&PUNCHING(q->move))r+=2;if(!PUNCHING(q->move)&&q->move!=STEP)r=16;q->time+=r;if(moves[q->move].loop&&q->time>=length_of(q->move))q->time-=length_of(q->move);
 if(q->blend)q->blend--;if(q->counter)q->counter--;if(q->open)q->open--;if(q->busy_by)q->busy_by--;
 if(q->vx|q->vz){go(q,q->vx,q->vz);q->vx-=q->vx/8+(q->vx>0)-(q->vx<0);q->vz-=q->vz/8+(q->vz>0)-(q->vz<0);}
 if(PUNCHING(q->move)){const u8 k=q->move-JAB;if(!q->struck){u16 at=mul(moves[q->move].hit,moves[q->move].ticks)<<4;s16 d=T.far-blows[k].best;if(d<1100){d=clip(d>>2,90);along(q,q->turn,d);}if(q->time>=at){measure();strike(q);}}}
 if(q->move==FALL){if(q->x>3600)q->x-=60;if(q->x<-3600)q->x+=60;if(q->z>3600)q->z-=60;if(q->z<-3600)q->z+=60;} /* nobody falls through the ropes */
 if(finished(q)&&(PUNCHING(q->move)||q->move>=HITL&&q->move<=HITUP))start_move(q,GUARD);if(q->move==STUN&&!q->busy_by||DODGING(q->move)&&finished(q)&&!q->busy_by)start_move(q,GUARD);
 if(q->move!=FALL&&q->move!=RISE){e=(bearing(q)-q->turn)&1023;if(e>512)e-=1024;q->turn=(q->turn+clip(e,PUNCHING(q->move)?8:26))&1023;}
}
static void round_begin(void){u8 i;for(i=0;i<2;i++){struct boxer *q=T.b+i;s16 k=i?1:-1;q->x=k*3600;q->z=-k*3600;q->vx=q->vz=0;q->move=GUARD;q->time=i*200;q->blend=0;q->think=20;q->gain=0;q->action=A_AROUND;q->held=q->counter=q->open=q->busy_by=0;q->old=255;memset(q->seen,GUARD,8);T.before[i]=q->score;}measure();T.b[0].turn=bearing(T.b);T.b[1].turn=bearing(T.b+1);T.phase=BELL;T.wait=0;T.clock=0;}
static void bout_begin(u8 rounds,u8 human,u32 seed){u8 i;T.rounds=rounds;T.human=human;T.seed=seed|1;T.length=3000;T.round=0;T.winner=9;T.ko=0;T.cards[0]=T.cards[1]=0;for(i=0;i<2;i++){struct boxer *q=T.b+i;q->score=q->landed=q->thrown=0;q->downs=0;stats_to_body(q);}round_begin();}
static void judge(void){s16 d=(T.b[0].score-T.before[0])-(T.b[1].score-T.before[1]);T.cards[0]+=d>=0?10:9;T.cards[1]+=d<=0?10:9;}
static void rest(void){u8 i;for(i=0;i<2;i++){struct boxer *q=T.b+i;q->hp+=(q->hpmax-q->hp)*(4+(q->stat[STAMINA]>>2))>>5;q->st+=(q->stmax-q->st)*3>>2;}T.round++;round_begin();}
/* one step of the bout; s: stick of the player (boxer 0) */
static void bout_step(u8 s){
 struct boxer *a=T.b,*b=a+1;u8 i;T.wait++;
 if(T.phase==BELL){for(i=0;i<2;i++)body(T.b+i);if(T.wait>=100){T.phase=FIGHTING;T.wait=0;}return;}
 if(T.phase==FIGHTING){
  measure();if(T.clock&1)computer(b,T.human);if(T.human)human(a,s);else computer(a,0);if(!(T.clock&1))computer(b,T.human); /* nobody is always the first */
  for(i=0;i<2;i++){struct boxer *q=T.b+((i^T.clock)&1);body(q);if(T.phase!=FIGHTING)break;if(!(T.clock&3)&&!PUNCHING(q->move)){q->st+=(q->move==GUARD?2:1)+(((T.clock>>2)&3)<=q->stat[STAMINA]>>3);if(q->st>q->stmax)q->st=q->stmax;}}
  measure();if(T.far<2500&&T.phase==FIGHTING){s16 d=bearing(a);along(a,d+512,30);along(b,d,30);}
  if(++T.clock>=T.length&&T.phase==FIGHTING){judge();if(T.round+1>=T.rounds){s16 d=T.cards[0]-T.cards[1];T.phase=BOUT_OVER;T.winner=d?d<0:a->score<b->score;}else T.phase=ROUND_OVER;T.wait=0;start_move(a,GUARD);start_move(b,GUARD);}
  return;
 }
 if(T.phase==FALLEN){
  struct boxer *q=T.b+T.fallen,*o=T.b+!T.fallen;body(q);body(o);if(o->move!=FALL&&!PUNCHING(o->move)||finished(o))start_move(o,o->move==STEP||T.wait<30?GUARD:GUARD);if(T.far<5200&&T.wait>30)along(o,bearing(o)+512,40);measure();
  if(q->move==FALL){u8 k=T.fallen==0&&T.human;if(k){u8 f=s&~q->old&FIRE;q->old=s;if(f&&T.taps<250)T.taps++;}
   if(!T.need)T.need=k?10+q->downs*7-(q->stat[TOUGH]>>2):rnd(100)<(u16)(118-q->downs*36+q->stat[TOUGH])?3+rnd(6):99;
   if(T.wait>=60&&!modu(T.wait-60,46)){T.count++;if(T.count>=10||q->downs>=3){T.count=q->downs>=3?T.count:10;T.phase=BOUT_OVER;T.winner=!T.fallen;T.ko=q->downs>=3&&T.count<10?2:1;T.wait=0;return;}}
   if(T.count>=2&&(k?T.taps>=T.need:T.count>=T.need)){start_move(q,RISE);q->hp=q->hpmax*(14+(q->stat[TOUGH]>>2)-q->downs*2)>>5;q->st=q->stmax>>1;}}
  else if(finished(q)){start_move(q,GUARD);T.phase=FIGHTING;T.wait=0;q->old=255;}
  return;
 }
 body(a);body(b);
}
