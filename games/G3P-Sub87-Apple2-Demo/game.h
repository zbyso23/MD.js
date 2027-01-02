/* RACE SUB-87: rules and pictures, the same on every machine. Places are in 1/16 of a point of a picture 320 x 176; the 7800 shows every second column. Fifty steps in a second. GPL-3.0-only. */
#define UP 1
#define DOWN 2
#define LEFT_ 4
#define RIGHT_ 8
#define FIRE 16
#define SECOND 32
#define SEA 176
#ifdef SMALL_
static s16 VY;                                                 /* the picture of the ST shows 160 lines of 176 and follows the boat */
#else
#define VY 0
#endif
enum{TITLE,PLAY,CLEARED,OVER,FINALE};
enum{P_,S_,L_,B_,R_,T_,D_,H_,V_,N_,LETTERS};                       /* capsules; the first four are guns, one of them is in use */
enum{DART_,MINE_,JELLY_,TURRET_,DRONE_,MANTA_,CRAB_,RIVAL_,T_GUN,T_LASER,T_ROCKET,T_AIM,T_COVER1,T_COVER2,T_COVER3,POD_,GATE_,CAPSULE_,GONE};
enum{X_PULSE=1,X_PULSE2,X_SPREAD,X_LASER,X_BOUNCE,X_ROCKET,X_CHARGE,X_BOMB};
#include "maps.h"
struct shot{s16 x,y,vx,vy;u8 kind,life,dmg,more;};struct foe{s16 x,y,vx,vy,x0,y0,t;u8 kind,hp,hit,seen;s16 a;};struct bullet{s16 x,y,vx,vy;u8 kind,t;};struct fx{s16 x,y,vx,vy;u8 kind,t,wait;};struct wave{s16 y;u8 kind,n,t,k,mate;};
#define SHOTS 40
#define FOES 22
#define BULLETS 36
#define FXS (WIDE_?26:40)                                       /* the 68000 of the Amiga has half the speed */
static struct shot shots[SHOTS];static struct foe foes[FOES];static struct bullet bullets[BULLETS];static struct fx fxs[40];static struct wave waves_[8];static u8 squad[9],squad_n;                  /* darts left of a squad: who destroys all of them gets a capsule */
static u8 cheat_on,cheat,state,level_,mission,lives,safe,cool,cool2,cool3,lv[6],gun,helpers,shield,quick,old_,edge_,hold2,dead,loop_t,shown_msg,rage,quake,flash_;static u16 charge,score,seed_,event_,decor_,time_,best_;static s16 px_,py_,roll_,loop_x,loop_y,loop_r,boost;static u32 cam;static u16 camp,made,clock_,rate_;static const char *msg_;static const struct mission *M_;
static struct{s16 x,y,open,a,b,t,dying;u16 hp,full;u8 on,hurt;s16 ox[12],oy[12],oz[12];s16 stop[2],heat[2],spin[2],beam,glow,pops,ring,from,to,path,wait,jaw,face,sp,sy;u8 lanes,count;}boss;               /* sp: steps of the special attack */
#define CHEAT(n) (cheat_on&&cheat==(n))
static u8 nova,nova_t;static s16 free_place(s16 x);static void ray(s16 x,s16 y,s16 a,s16 len,s16 w,u8 m);static void light(void);static void hush(void);
static u8 offered(u8 k);static u8 covered(const struct foe *f);static u8 from_mission,reached;
static u16 rnd(u16 n){seed_^=seed_<<7;seed_^=seed_>>9;seed_^=seed_<<8;return ((u32)seed_*n)>>16;}
static s16 iabs(s16 v){return v<0?-v:v;}
/* ---- packets */
/* 320 to points of the machine; the Apple has 140 across and says so itself */
#ifndef DX
#define DX(x) ((x)>>(1-WIDE_))
#define TEXT_X(x) ((x)<<WIDE_)
#define CENTRE_X(n) (80-(n)*3)
#define AFTER(x) (x)                                            /* where something follows a number */
#define NARROW(v) ((v)>>1)
#define LIVES_X 80
#define LIVES_STEP 10
#define INK(c) (c)
#define COL_X(i) ((i)<<(1-WIDE_))
#define PT(u) ((u)>>(1-WIDE_))
#define SCENE_INKS()
#define MISSION_MSG line
#define PULL_MSG "THE TURBINES PULL YOU IN!"
#endif
static void spr(u8 n,s16 x,s16 y){const struct sprite *s=sprites+n;ready();B(11);B(14);B(s->sheet);W(DX(x)-(s->w>>1));W(y-(s->h>>1)-VY);W(s->w);W(s->h);W(s->x);W(s->y);B(4);}
static void rect(s16 x,s16 y,s16 w,s16 h,u8 m){if(w<=0||h<=0)return;ready();B(3);B(9);W(DX(x));W(y-VY);W(DX(x+w)-DX(x));W(h);B(m);}
/* letters stand on a grid of 160 points everywhere */
static void text(s16 x,s16 y,const char *s,u8 yellow){u8 c;for(;(c=*s);s++,x+=6)if(c>' '){ready();B(11);B(14);B(A_FONT+yellow);W(TEXT_X(x));W(y);W(6<<WIDE_);W(8);W(mul(c-32,6<<WIDE_));W(0);B(4);}}
static void centre(s16 y,const char *s,u8 c){s16 n=0;while(s[n])n++;text(CENTRE_X(n),y,s,c);}
static char num[8];static const char *digits(u16 v,u8 n){num[n]=0;while(n--){num[n]='0'+modu(v,10);v=divu(v,10);}return num;}
static void call(u8 id,u16 at,u16 n){ready();B(0x26);B(5);B(id);W(at);W(n);}
/* a model: turned in the picture, around its own length and around the vertical; scale 256 is one to one */
static s16 model_z=8192;                                        /* how far; 32 units make eight points of a unit */
static void model(u8 n,s16 x,s16 y,s16 head,s16 roll,s16 yaw,s16 scale){
 s16 m[12],ch=COS(head)>>6,sh=SIN(head)>>6,cr=COS(roll)>>6,sr=SIN(roll)>>6,cy=COS(yaw)>>6,sy=SIN(yaw)>>6,a=mul(sy,sr)>>8,b=mul(sy,cr)>>8,i;
 m[0]=mul(ch,cy)>>8;m[1]=(mul(ch,a)-mul(sh,cr))>>8;m[2]=(mul(ch,b)+mul(sh,sr))>>8;m[4]=mul(sh,cy)>>8;m[5]=(mul(sh,a)+mul(ch,cr))>>8;m[6]=(mul(sh,b)-mul(ch,sr))>>8;m[8]=-sy;m[9]=mul(cy,sr)>>8;m[10]=mul(cy,cr)>>8;
 if(scale!=256)for(i=0;i<11;i++)if((i&3)!=3)m[i]=mul(m[i],scale)>>8;m[3]=(x-160*16)*2;m[7]=(y-88*16)*2;m[11]=model_z;
 if(!WIDE_)for(i=0;i<4;i++)m[i]=NARROW(m[i]);ready();matrix(0x29,m);if(n>=100)call(A_KEEPER,keeper_parts[n-100][0],keeper_parts[n-100][1]);else call(A_MODELS,parts[n][0],parts[n][1]);
}
static void dress(u8 on){u8 i;const u8 *p=&dress_[0][0];for(i=0;i<24;i++,p+=5){u8 a=on?p[1]:p[3],b=on?p[2]:p[4];ready();B(2);B(6);B(p[0]);B(a!=b);B(INK(a));B(INK(b));B(1);B(0);}}
/* ---- rock: columns of 16 points wait in the card, each is drawn once and comes round again after 22. Cells of 4 points say what is solid */
#ifdef SMALL_
#include "rocks.h"
#else
static u8 solid[128][44],COLUMN[176*8] __attribute__((aligned(4)));static struct{u8 n,y[5],h[5];}spans[22];
static s16 edge_at(const u8 *p,u16 x){u16 i=x>>2;s16 a=p[i],b=p[i+1];return a+(mul(b-a,x&3)>>2);}
#ifndef PIX
#define PIX (16>>(1-WIDE_))
#define STRIDE (PIX/2)
#endif
#define TEXM (WIDE_?63:31)
static void column(u16 c){
 u16 wx=c<<4,slot=modu(c,22);s16 i,y,k,top=0,low=SEA;const struct rock *r;u8 *line;u8 n=0;for(i=0;i<176*STRIDE/4;i++)((u32*)COLUMN)[i]=0x44444444;
#define DOT(i,y,c) {u8 *q_=COLUMN+mul(y,STRIDE)+((i)>>1);*q_=(i)&1?(*q_&0xf0)|(c):(*q_&15)|(c)<<4;}
 for(i=0;i<PIX;i++){u16 x=wx+COL_X(i);s16 t=edge_at(M_->ceil,x),b=SEA-edge_at(M_->floor,x),tx=(x>>(1-WIDE_))&TEXM,d;if(t>top)top=t;if(b<low)low=b;
  for(y=0;y<t;y++){d=t-1-y;DOT(i,y,roof_[(d>15?15:d)<<3|rock_tex[(y&63)*(TEXM+1)+tx]])}for(y=b;y<SEA;y++){d=y-b;DOT(i,y,ground_[(d>15?15:d)<<3|rock_tex[(y&63)*(TEXM+1)+tx]])}}
 if(top){spans[slot].y[n]=0;spans[slot].h[n++]=top;}if(low<SEA){spans[slot].y[n]=low;spans[slot].h[n++]=SEA-low;}
 for(r=M_->rocks;r->w;r++)if(r->x<wx+16&&r->x+r->w>wx){spans[slot].y[n]=r->y;spans[slot].h[n++]=r->h;for(i=0;i<PIX;i++){u16 x=wx+COL_X(i);s16 u=x-r->x,v,e,f;if(u<0||u>=r->w)continue;f=r->w-1-u;if(u<f)f=u;for(v=0;v<r->h;v++){y=r->y+v;if(y>=SEA)break;if(r->steel){DOT(i,y,plate_[(v&31)*((16>>(1-WIDE_))*2)+((u&31)>>(1-WIDE_))])}else{e=r->h-1-v;if(v<=e&&v<f)DOT(i,y,ground_[(v>15?15:v)<<3|rock_tex[(y&63)*(TEXM+1)+((x>>(1-WIDE_))&TEXM)]])else{if(f<e)e=f;DOT(i,y,roof_[(e>15?15:e)<<3|rock_tex[(y&63)*(TEXM+1)+((x>>(1-WIDE_))&TEXM)]])}}}}if(n==5)break;}
 spans[slot].n=n;for(k=0;k<4;k++){line=solid[((wx>>2)+k)&127];i=PT(k*4+2);for(y=0;y<44;y++){u8 q=COLUMN[mul(y*4+2,STRIDE)+(i>>1)];q=i&1?q&15:q>>4;line[y]=q!=4;}}
 for(r=M_->rocks;r->w;r++)if(r->steel&&r->x<wx+16&&r->x+r->w>wx)for(k=0;k<4;k++){u16 x=wx+k*4+2;if(x>=r->x&&x<r->x+r->w)for(y=r->y>>2;y<(r->y+r->h)>>2&&y<44;y++)solid[(x>>2)&127][y]=2;}
 for(i=0;i<176*STRIDE;i+=240){u16 q=176*STRIDE-i;part(A_COLUMNS+slot,i,COLUMN+i,q>240?240:q);}
}
static void rocks(void){u16 c=camp>>4;s16 i,x=-(s16)(camp&15);for(i=0;i<21;i++,c++,x+=16){u8 s=modu(c,22),k;for(k=0;k<spans[s].n;k++){ready();B(11);B(14);B(A_COLUMNS+s);W(DX(x));W(spans[s].y[k]);W(PIX);W(spans[s].h[k]);W(0);W(spans[s].y[k]);B(4);}}}
#endif
static u8 rock_at(s16 x,s16 y){s16 a=x>>4,b=y>>4;if(b<0)b=0;if(b>=SEA)b=SEA-1;if(a<-64||a>420)return 0;return solid[((camp+a)>>2)&127][b>>2];}
/* ---- small things */
static void fx(s16 x,s16 y,s16 vx,s16 vy,u8 kind,u8 wait){s16 i;for(i=0;i<FXS;i++)if(!fxs[i].kind){struct fx *f=fxs+i;f->x=x;f->y=y;f->vx=vx;f->vy=vy;f->kind=kind;f->t=0;f->wait=wait;return;}}
#define BOOM_ 1
#define SPARK_ 2
#define BUBBLE_ 3
#define HOT_ 4
#define FLOW_ 5
static void boom(s16 x,s16 y,u8 big){s16 i;fx(x,y,-8,0,BOOM_,0);if(big)for(i=0;i<big;i++)fx(x+(rnd(56)-28)*16,y+(rnd(44)-22)*16,-8,0,BOOM_,2+i*3);for(i=rnd(2);i<2;i++)fx(x,y,rnd(60)-34,rnd(50)-25,BUBBLE_,0);sound(big?BOOM_BIG:BOOM_SMALL);}
static void shoot(s16 x,s16 y,s16 a,s16 v,u8 kind,u8 dmg){s16 i;for(i=0;i<SHOTS;i++)if(!shots[i].kind){struct shot *s=shots+i;s->x=x;s->y=y;s->vx=mul(COS(a),v)>>14;s->vy=mul(SIN(a),v)>>14;s->kind=kind;s->dmg=dmg;s->life=kind==X_BOUNCE?150:kind==X_ROCKET?110:90;s->more=kind==X_BOUNCE?3+(lv[B_]>3?2:0):0;return;}}
/* few bullets, quick ones, and they do not stay in the water: at most so many at once, each lives for a second or two */
static const u8 MOST[2][3]={{3,6,14},{6,11,26}},LIVES_FOR[]={75,90,120};
static void bullet(s16 x,s16 y,s16 a,s16 v,u8 kind){s16 i,n=0;v=v*(9+level_)>>3;for(i=0;i<BULLETS;i++)if(bullets[i].kind)n++;if(n>=MOST[boss.on!=0][level_])return;for(i=0;i<BULLETS;i++)if(!bullets[i].kind){struct bullet *b=bullets+i;b->x=x;b->y=y;b->vx=mul(COS(a),v)>>14;b->vy=mul(SIN(a),v)>>14;b->kind=kind;b->t=0;return;}}
static s16 towards(s16 x,s16 y,s16 u,s16 v){return (angle(-(v-y),u-x)+0)&1023;} /* 0 right, 256 down */
static s16 to_boat(s16 x,s16 y){return (angle((py_-y)>>4,(px_-x)>>4))&1023;}
static void say(const char *s,u8 t){msg_=s;shown_msg=t;}
static void points(u16 n){score+=n;}
static struct foe *foe(u8 kind,s16 x,s16 y,u8 hp){s16 i;for(i=0;i<FOES;i++)if(foes[i].kind==GONE){struct foe *f=foes+i;f->x=x;f->y=f->y0=y;f->x0=camp+(x>>4);f->vx=f->vy=f->t=f->a=0;f->hit=f->seen=0;f->kind=kind;f->hp=hp==255?255:hp+(mul(hp,level_)>>1)-(hp>>2);return f;}return 0;}
static const u8 HP[]={2,4,6,9,3,16,9,40,12,14,14,14,16,18,20,3,255,255},POINTS[]={5,8,12,20,10,40,25,150,60,80,100,120,150,200,250,10,0,0},WIDE_OF[]={11,10,11,12,10,16,12,17,14,14,14,14,14,14,14,14,12,11},HIGH_OF[]={7,10,13,8,9,9,10,9,22,22,22,22,22,22,22,9,32,10};
static void kill(struct foe *f){u8 k=f->kind,gift=k==POD_;points(POINTS[k]);if(k==DART_&&squad[f->seen]&&!--squad[f->seen]){gift=1;points(30);}if(gift){struct foe *c;boom(f->x,f->y,0);f->kind=GONE;c=foe(CAPSULE_,f->x,f->y,255);if(c){do c->a=rnd(LETTERS);while(!offered(c->a));if(mission==1&&!lv[B_])c->a=B_;if(mission==2&&!lv[L_])c->a=L_;if(mission==4&&!nova)c->a=N_;}return;}
 if(k==MINE_&&level_==2){s16 i;for(i=0;i<4;i++)bullet(f->x,f->y,i*256+128,28,2);}boom(f->x,k>=T_GUN&&k<=T_COVER3?f->y-24*16:f->y,k==MANTA_?2:k==RIVAL_||k>=T_GUN&&k<=T_COVER3?5:0);if(k>=T_GUN&&k<=T_COVER3)quake=14;f->kind=GONE;}
static void hurt(struct foe *f,u8 dmg){if(f->hp==255)return;f->hit=3;if(f->hp<=dmg)kill(f);else f->hp-=dmg;}
static void die(void){if(safe||dead||CHEAT(2))return;if(shield){shield--;safe=70;sound(TING);return;}dead=90;boom(px_,py_,4);if(lv[gun]>1)lv[gun]--;charge=0;loop_t=0;sound(BOOM_BIG);}
static void blast(s16 x,s16 y){s16 i;boom(x,y,2);sound(BOMB_HIT);quake=8;for(i=0;i<FOES;i++){struct foe *f=foes+i;if(f->kind<=POD_&&iabs(f->x-x)<(34+WIDE_OF[f->kind])*16&&iabs(f->y-(f->kind>=T_GUN&&f->kind<=T_COVER3?24*16:0)-y)<(30+HIGH_OF[f->kind])*16)if(f->kind<=T_COVER1||!covered(f))hurt(f,48);}}
/* the black smokers erupt: first the water boils, then a column of fire stands there. 0 quiet, 1 warning, 2 fire */
#define VENTS (mission==3)
static u8 vent(const struct stream *q){u16 t=modu(clock_+(q->from>>1),260);return t<130?0:t<190?1:t<245?2:0;}
/* covers of towers: 1 stops everything but bombs, 2 and 3 open for a while */
static u8 covered(const struct foe *f){s16 t;if(f->kind<T_COVER1)return 0;if(f->kind==T_COVER1)return 1;t=modu(f->t,190-level_*35);return f->kind==T_COVER2?!(t>30&&t<105):!(t>40&&t<85);}
#include "race.h"
/* ---- the boat */
#define BLOCKED(x,y) (rock_at((x)+15*16,(y))||rock_at((x)-14*16,(y)-5*16)||rock_at((x)-14*16,(y)+5*16)||rock_at((x)+4*16,(y)-7*16)||rock_at((x)+4*16,(y)+7*16))
static s16 free_place(s16 x){s16 i,y;for(i=0;i<34;i++){y=(88+((i&1)?(i>>1)*5:-(i>>1)*5))*16;if(!BLOCKED(x,y)&&!BLOCKED(x+14*16,y))break;}return y;}
static void guns(void){
 u8 n=lv[gun],i;s16 x=px_+18*16,y=py_;if(gun==P_){if(n==1)shoot(x,y,0,150,X_PULSE,2);else for(i=0;i<(n>3?3:2);i++)shoot(x,y+(n>3?i*96-96:i*128-64),0,160,n>2?X_PULSE2:X_PULSE,n>2?3:2);cool=n>3?5:7;zap(0);}
 else if(gun==S_){u8 k=n<3?3:n<4?5:7;for(i=0;i<k;i++)shoot(x,y,(i-(k>>1))*(k>5?46:56),130,X_SPREAD,n>1?2:1);cool=8;zap(1);}
 else if(gun==L_){shoot(x+n*10*16,y,0,220,X_LASER,1);cool=9;zap(2);}
 else{static u8 flip;flip^=1;if(n>1||flip)shoot(x,y,-150,120,X_BOUNCE,2);if(n>1||!flip)shoot(x,y,150,120,X_BOUNCE,2);shoot(x,y,0,140,X_BOUNCE,n>2?2:1);cool=8;zap(3);}
}
static void extras(void){ /* what fires by itself while the button is held */
 u8 i,n;if((n=lv[R_])&&!cool2){cool2=14;shoot(px_-18*16,py_,512,120,n>3?X_PULSE2:X_PULSE,n>3?4:2);if(n>1){shoot(px_,py_-8*16,768,120,X_SPREAD,2);shoot(px_,py_+8*16,256,120,X_SPREAD,2);}if(n>2){shoot(px_-10*16,py_,640,120,X_SPREAD,2);shoot(px_-10*16,py_,384,120,X_SPREAD,2);}}
 if((n=lv[T_])&&!cool3){static const u8 many[]={0,2,4,4,8};cool3=46;for(i=0;i<many[n];i++){shoot(px_,py_+(i&1?96:-96),(i&1?1:-1)*(40+(i>>1)*50),44+(i>>1)*6,X_ROCKET,3);}zap(4);}
 for(i=0;i<helpers;i++)if(!(clock_&15)){s16 a=clock_*9+i*512;shoot(px_+(COS(a)*3>>7),py_+(SIN(a)*3>>7),0,150,X_PULSE,1);}
}
/* what a mission gives: the first one the simple guns, later the clever ones and higher levels */
static const u16 OFFER[]={1<<P_|1<<S_|1<<R_|1<<T_|1<<D_|1<<H_|1<<V_,0x1ff&~(1<<L_),0x1ff,0x1ff,0x3ff};static const u8 CAP[]={2,3,3,4,4};
static u8 offered(u8 k){return CHEAT(3)||OFFER[mission]>>k&1;}
static void take(u8 k){u8 cap=CHEAT(3)?4:CAP[mission];
 static const char *const names[LETTERS]={"PULSE GUN","SPREAD GUN","LASER","BOUNCE LASER","REAR GUN","ROCKETS","HELPER","SHIELD","SPEED UP","NOVA! CHARGE IT UP"};sound(PICK);points(20);
 if(k<4){if(lv[k]<cap)lv[k]++;gun=k;}else if(k<6){if(lv[k]<cap)lv[k]++;}else if(k==D_){if(helpers<2)helpers++;}else if(k==H_){if(shield<3)shield++;}else if(k==N_){if(nova<2)nova++;}else if(quick<3)quick++;say(names[k],k==N_?90:50);
}
static void boat(u8 s){
 s16 v=30+quick*7,x=px_,y=py_,i;u8 e=s&~old_;edge_=e;if(cool)cool--;if(cool2)cool2--;if(cool3)cool3--;if(safe)safe--;
 if(dead){if(!--dead){if(!lives){state=OVER;clock_=0;hush();return;}if(!CHEAT(1))lives--;px_=50*16;py_=84*16;safe=150;if(level_<2&&!shield)shield=1;py_=free_place(px_);}old_=s;return;}
 if(loop_t){ /* the loop: nose up, a bomb leaves on the way, over the back and down again */
  s16 a=mul(loop_t,1024)/40;px_=loop_x+(mul(SIN(a),loop_r)>>14);py_=loop_y-(mul(16384-COS(a),loop_r)>>14);if(loop_t==7){shoot(px_,py_,-140,64,X_BOMB,0);for(i=0;i<SHOTS;i++)if(shots[i].kind==X_BOMB&&shots[i].life==90){shots[i].vx=44;shots[i].vy=-40;shots[i].life=200;}zap(5);}
  if(!(loop_t&7))fx(px_,py_,-10,-6,BUBBLE_,0);if(++loop_t>=40){loop_t=0;px_=loop_x;py_=loop_y;safe=safe<12?12:safe;}old_=s;return;}
 if(s&UP){y-=v;if(roll_>-90)roll_-=10;}if(s&DOWN){y+=v;if(roll_<90)roll_+=10;}if(!(s&3))roll_-=roll_>0?(roll_>8?8:roll_):(roll_<-8?-8:roll_);if(s&LEFT_)x-=v;if(s&RIGHT_)x+=v;
 for(i=0;i<M_->streams;i++){const struct stream *q=M_->stream+i;u16 w=camp+(px_>>4);if(VENTS){if(vent(q)==2&&iabs((s16)(w-((q->from+q->to)>>1)))<20&&!loop_t)die();}else if(w>=q->from&&w<q->to)y+=q->d*12;}
 if(x<18*16)x=18*16;if(x>296*16)x=296*16;if(y<9*16)y=9*16;if(y>168*16)y=168*16;
 if(BLOCKED(px_,y))y=py_;if(BLOCKED(x,y))x=px_;if(BLOCKED(x,y)){if(level_==2)die();x-=boost?48:24;fx(x+15*16,y,-20,-10,SPARK_,0);if(x<14*16){u8 had=shield;safe=0;die();x=18*16;if(had||CHEAT(2)){x=40*16;y=free_place(x);}}}px_=x;py_=y;
 /* fire: a tap shoots, holding charges, down and letting go throws a bomb by a loop */
 if(e&FIRE&&!cool){guns();}if(s&FIRE){if(charge<100)charge++;if(charge==26)sound(CHARGED);if(charge>6)extras();}
 else{if(charge>10&&(s|old_)&DOWN){loop_t=1;loop_x=px_;loop_y=py_;loop_r=26*16;if(loop_r*2>py_-10*16)loop_r=(py_-10*16)>>1;}else if(charge>=26){shoot(px_+20*16,py_,0,170,X_CHARGE,charge>=70?30:12);sound(BIG_SHOT);if(charge>=70&&nova&&!nova_t){nova_t=1;quake=14;flash_=1;}}charge=0;}
 if(s&SECOND){if(hold2<200)hold2++;if(hold2>10&&!cool){guns();extras();}}else{if(hold2&&hold2<=10){u8 g=gun;do g=(g+1)&3;while(!lv[g]);if(g!=gun){gun=g;sound(PICK);}}hold2=0;}
 if(!(clock_&15))fx(px_-17*16,py_+rnd(64)-32,-26-rnd(12),-4,BUBBLE_,0);old_=s;
}
/* NOVA, the ultimate weapon: a full charge also sends a ring of light over the whole sea. Everything it meets is hurt, bullets melt */
static s16 nova_x,nova_y;static void strike(u16 dmg);static u8 is_open(void);
static u8 nova_meets(s16 x,s16 y){s16 a=iabs(x-nova_x)>>4,b=iabs(y-nova_y)>>4,d=a>b?a+(b>>1)-(b>>3):b+(a>>1)-(a>>3),r=nova_t*11;return d<=r&&d>r-22;}
static void nova_step(void){s16 i;if(!nova_t)return;if(nova_t==1){nova_x=px_;nova_y=py_;}for(i=0;i<FOES;i++)if(foes[i].kind<=POD_&&!foes[i].hit&&!covered(foes+i)&&nova_meets(foes[i].x,foes[i].y))hurt(foes+i,14+nova*10);for(i=0;i<BULLETS;i++)if(bullets[i].kind&&nova_meets(bullets[i].x,bullets[i].y)){fx(bullets[i].x,bullets[i].y,0,0,SPARK_,0);bullets[i].kind=0;}if(boss.on&&!boss.dying&&is_open()&&!boss.hurt&&nova_meets(boss.x,boss.y))strike(8+nova*6);if(++nova_t>32)nova_t=0;}
/* ---- enemies */
static void aimed(struct foe *f,s16 v,u8 n,s16 wide){s16 a=to_boat(f->x,f->y),i;for(i=0;i<n;i++)bullet(f->x,f->y,a+i*wide-((n-1)*wide>>1),v,1);}
static void enemy(struct foe *f){
 s16 t=f->t++,at=(s16)(((s32)f->x0<<4)-(s32)(cam>>4));if(f->hit)f->hit--; /* at: what stands on the ground goes with it */
 switch(f->kind){
 case DART_:f->x-=34;f->y=f->y0+(SIN(t*14)>>6);f->a=COS(t*14)>>8;if(t==40&&rnd(6)<level_)aimed(f,28,1,0);break;
 case MINE_:f->x=at;f->y=f->y0+(SIN(t*5+f->x0)>>7);if(level_==2&&iabs(f->x-px_)<34*16&&iabs(f->y-py_)<30*16&&!dead){f->hp=0;kill(f);return;}break;
 case JELLY_:f->x=at-t*4;f->y=f->y0+(SIN(t*6)>>5);if(level_==2&&t%110==60)aimed(f,24,1,0);break;
 case TURRET_:f->x=at;f->a=to_boat(f->x,f->y);if(t%(170-level_*40)==50&&f->x<310*16)aimed(f,30,level_==2?2:1,36);break;
 case CRAB_:f->vx+=(t>>6)&1?10:-10;f->x=at+f->vx;if(t%100==50)aimed(f,26,2,60);break;
 case DRONE_:f->x-=24;if(f->y<py_-16)f->y+=9;if(f->y>py_+16)f->y-=9;break;
 case MANTA_:if(t<70)f->x-=26;else if(t>420)f->x-=34;f->y=f->y0+(SIN(t*5)>>4);f->a=SIN(t*20)>>7;if(t%(150-level_*30)==70)aimed(f,28,1+level_,44);break;
 case RIVAL_:{struct foe *c=0;s16 i,gx=250*16,gy=py_;for(i=0;i<FOES;i++)if(foes[i].kind==CAPSULE_)c=foes+i;if(t>620)gx=400*16;else if(c){gx=c->x;gy=c->y;if(iabs(c->x-f->x)<14*16&&iabs(c->y-f->y)<12*16){c->kind=GONE;say("SUB-86 STOLE IT!",60);sound(TING);}}
  f->x+=gx>f->x+20?20:gx<f->x-20?-20:0;f->vy+=gy>f->y+64?2:gy<f->y-64?-2:0;f->vy=f->vy>18?18:f->vy<-18?-18:f->vy;f->y+=f->vy;f->a=f->vy*4;if(t%70==40)bullet(f->x-16*16,f->y,512,44,2);if(level_&&t%70==50)bullet(f->x-16*16,f->y,512,44,2);break;}
 case POD_:f->x-=16;f->y=f->y0+(SIN(t*8)>>6);break;
 case CAPSULE_:f->x-=9;f->y=f->y0+(SIN(t*7)>>6);if(t%48==47)do f->a=f->a+1==LETTERS?0:f->a+1;while(!offered(f->a));if(!dead&&iabs(f->x-px_)<24*16&&iabs(f->y-py_)<17*16){take(f->a);f->kind=GONE;return;}break;
 case GATE_:f->x=at;if(!f->seen&&!dead&&iabs(f->x-px_)<10*16&&iabs(f->y-py_)<28*16){f->seen=1;boost=70;points(50);say("GATE! SPEED BONUS",50);sound(GATE_SOUND);}break;
 default:{ /* towers: the head is 5 units above the ground */
  s16 y=f->y-46*16,a;f->x=at;a=to_boat(f->x,y);f->a=a;if(f->x>316*16||f->x<16*16)break;t=modu(t,(f->kind==T_LASER?230:190)-level_*35);if(f->kind==T_GUN){if(t==40||(level_&&t==50)||(level_==2&&t==60))bullet(f->x+(COS(a)*5>>8),y+(SIN(a)*5>>8),a,32,1);}
  else if(f->kind==T_LASER){ /* a thin line looks for the boat, stops, and then the beam comes */
   if(t<70)f->vy=a;f->vx=t<70?(t>30?1:0):t<90?2:t<112?3:0;f->a=f->vy;if(t==90)sound(BIG_SHOT);if(f->vx==3&&!loop_t){s16 dx=px_-f->x>>4,dy=py_-y>>4,c=COS(f->vy)>>6,s=SIN(f->vy)>>6;if((mul(dx,c)+mul(dy,s))>0&&iabs((mul(dy,c)-mul(dx,s))>>8)<8)die();}}
  else if(f->kind==T_ROCKET||f->kind>=T_AIM){if(t==50||(level_&&t==64&&f->kind<T_COVER1))bullet(f->x,y,768,26,f->kind==T_ROCKET?4:3);}}
 }
 if(f->x<-40*16||f->x>460*16){if(f->kind==DART_)squad[f->seen]=0;f->kind=GONE;}
}
static void spawn(void){
 s16 i;const struct event *e;u16 edge=camp+336;while((e=M_->events+event_)->kind!=GONE&&e->x<=edge){event_++;if(e->kind<=RIVAL_&&e->n>1&&e->n<100){for(i=0;i<8;i++)if(!waves_[i].n){waves_[i].kind=e->kind;waves_[i].mate=e->mate;waves_[i].y=e->y*16;waves_[i].n=e->kind==MINE_?e->n*(2+level_)>>2:e->n;waves_[i].t=0;waves_[i].k=0;if(e->kind==DART_){squad_n=(squad_n+1)&7;squad[squad_n]=e->mate==DART_?e->n:e->n-divu(e->n,3);}break;}}
  else{struct foe *f=foe(e->kind,(s16)(e->x-camp)*16,e->y*16,HP[e->kind]);if(e->kind==RIVAL_){say("RIVAL SUB-86!",70);if(f)f->x=350*16;}if(e->kind==TURRET_&&f)f->seen=e->n>100;}}
 for(i=0;i<8;i++){struct wave *w=waves_+i;if(w->n&&!w->t--){u8 k=modu(w->k,3)==2?w->mate:w->kind;struct foe *f=foe(k,336*16,w->y,HP[k]);w->n--;w->t=w->kind==DART_?13:w->kind==MINE_?34:w->kind==DRONE_?18:44;w->k++;if(f){if(k==DART_)f->seen=w->kind==DART_?squad_n:8;if(k==MINE_)f->y=f->y0=w->y+((w->k&1)?-26*16:26*16);if(k==JELLY_||k==MANTA_)f->y=f->y0=w->y+((w->k&1)?-20*16:24*16);}}}
}
/* ---- the first keeper: THE PEARL. Twelve balls turn around a heart of steel. For the second half of every four bars of its music they fly apart into a ring and the heart is open like an eye: only now it can be hurt */
#define OPEN_AT 150
#define CYCLE 320
static u8 dragon_open(void),last_open(void);
static u8 bare(void){return boss.sp>45&&boss.sp<130;}             /* the balls of the pearl are away */
static u8 is_open(void){return mission==1?boss.stop[0]&&boss.stop[1]:mission==2?dragon_open():mission==3?boss.wait>0:mission==4?last_open():boss.open>180||bare();}
/* THE WALL, the special of the pearl: its balls line up, there is a gap among them, and the wall goes over the whole picture. The heart stays behind without a guard */
static void pearl_place(void){
 s16 k2=boss.sp<30?boss.sp:boss.sp>130?150-boss.sp:30,far=boss.sp>130?boss.x+130*16:boss.x-(boss.sp>45?(boss.sp-45)*50:0),i,ca=COS(boss.a),sa=SIN(boss.a),cb=COS(boss.b),sb=SIN(boss.b),r=34+(boss.hurt>>1),o=boss.open;for(i=0;i<12;i++){s16 x=ball12[i][0],y=ball12[i][1],z=ball12[i][2],u=(mul(x,ca)+mul(z,sa))>>14,w=(mul(z,ca)-mul(x,sa))>>14,v=(mul(y,cb)-mul(w,sb))>>14,k=(mul(w,cb)+mul(y,sb))>>14,q=i*85+boss.a,X=mul(u,r)>>3,Y=mul(v,r)>>3,Z=k;
  s16 X2=mul(COS(q),66)>>10,Y2=mul(SIN(q),66)>>10;X+=mul(X2-X,o)>>8;Y+=mul(Y2-Y,o)>>8;Z-=mul(Z,o)>>8;X+=boss.x;Y+=boss.y;if(boss.sp){s16 q=i<boss.lanes?i:i+4+(level_==0);q=q>11?-60*16:(8+q*14+(q>>1))*16;if(boss.sp>130){X+=divs(mul(far-boss.x,k2),20);}else{X+=divs(mul((far-X)>>1,k2),15);Y+=divs(mul((q-Y)>>1,k2),15);Z=0;}}boss.ox[i]=X;boss.oy[i]=Y;boss.oz[i]=Z;}
}
static u8 keeper_dies(void){s16 i;if(!boss.dying)return 0;boss.sp=0;{boss.dying++;if(boss.dying%7==1){boom(boss.x+(rnd(100)-50)*16,boss.y+(rnd(90)-45)*16,boss.dying%21==1?2:0);quake=6;}boss.open=boss.open<250?boss.open+3:250;boss.a+=boss.dying>>1;if(!mission)pearl_place();if(boss.dying>150){boss.on=0;for(i=0;i<10;i++)fx(boss.x+(rnd(110)-55)*16,boss.y+(rnd(90)-45)*16,rnd(40)-20,rnd(40)-20,BOOM_,i*2);sound(BOOM_BIG);flash_=3;state=CLEARED;clock_=0;music(SONG_FANFARE);sound(V_CLEAR);points(1000);}return 1;}}
static void pearl(void){
 s16 t,i;u8 was=boss.open>128;if(boss.x>236*16)boss.x-=24;boss.t++;if(keeper_dies())return;
 if(boss.hurt)boss.hurt--;t=modu(boss.t,CYCLE);rage=boss.hp*3<boss.full?2:boss.hp*3<boss.full*2?1:0;boss.y=88*16+(SIN(boss.t*3)>>(rage?5:6));if(t>=OPEN_AT&&t<CYCLE-6){if(boss.open<256)boss.open+=16;}else if(boss.open)boss.open-=16;if(!was&&boss.open>128){sound(CHARGED);for(i=0;i<level_*4+rage*2;i++)bullet(boss.x,boss.y,mul(i,divu(1024,level_*4+rage*2))+40,26,1);}
 if(modu(boss.t,800)==500)foe(POD_,330*16,(rnd(2)?30:146)*16,2); /* help for who came with a weak gun */
 if(!t&&modu(boss.t,CYCLE*3)==CYCLE){boss.sp=1;boss.lanes=2+rnd(5);say("THE WALL! FIND THE GAP",80);sound(V_WARNING);}if(boss.sp){if(boss.sp==45)sound(BIG_SHOT);if(++boss.sp>=150)boss.sp=0;}
 boss.a+=boss.open>200?3+rage:7+rage*3;boss.b+=3+rage;pearl_place();if(boss.x>237*16)return;
 if(t<OPEN_AT-16&&!boss.sp){i=modu(boss.t>>2,12);if(rage==0&&t%(90-level_*20)==20){s16 a=to_boat(boss.ox[i],boss.oy[i]),k;for(k=level_?-1:0;k<=(level_?1:0);k+=level_==1?2:1)bullet(boss.ox[i],boss.oy[i],a+k*50,26,2);}
  if(rage>=1&&!(t&(level_==2?7:15))&&(t&64))bullet(boss.x,boss.y,boss.t*11,24,1);if(rage==2&&t%40==10)bullet(boss.ox[i],boss.oy[i],to_boat(boss.ox[i],boss.oy[i]),30,3);if(rage==1&&level_==2&&t%60==30)for(i=-1;i<2;i++)bullet(boss.x,boss.y,to_boat(boss.x,boss.y)+i*70,28,2);}
 if(!dead&&!loop_t){for(i=0;i<12;i++)if(iabs(boss.ox[i]-px_)<22*16&&iabs(boss.oy[i]-py_)<14*16)die();if(iabs(boss.x-px_)<36*16&&iabs(boss.y-py_)<30*16)die();}
}
/* the second keeper: TITAN. Its two turbines cool the heart. Shoot at a turbine till it stops, it needs eight seconds to start again; when both stand still the bow opens */
#define TURBINE_X (-34*16)
#define TURBINE_Y (38*16)
#define HEART_X (-66*16)
static void titan(void){
 s16 t,i,k;boss.t++;if(boss.x>244*16)boss.x-=20;if(boss.hurt)boss.hurt--;if(boss.dying)boss.y+=2;if(keeper_dies())return;rage=boss.hp*2<boss.full;t=modu(boss.t,400);boss.y=88*16+(SIN(boss.t*2)*(rage?7:5)>>8);
 for(i=0;i<2;i++){if(boss.stop[i]){if(!--boss.stop[i]){boss.heat[i]=0;sound(CHARGED);}else if(!(boss.t&15))fx(boss.x+TURBINE_X+(rnd(20)-10)*16,boss.y+(i?TURBINE_Y:-TURBINE_Y),-6,-14,rnd(3)?BUBBLE_:SPARK_,0);}else boss.spin[i]+=60;}
 k=is_open();if(k&&boss.open<256)boss.open+=16;if(!k&&boss.open)boss.open-=16;if(boss.x>245*16||dead)return;
 if(!k){ /* guns on the deck and under the keel, then a beam from the bow: a thin line warns */
  if(t==60||t==150||(level_==2&&t==105)){s16 y=boss.y+(t==150?20:-24)*16;bullet(boss.x-10*16,y,to_boat(boss.x-10*16,y),28,1);if(level_)bullet(boss.x-10*16,y,to_boat(boss.x-10*16,y)+44,28,1);}
  if(t==230)boss.beam=90;if(t==330&&level_)for(i=0;i<level_+1;i++){struct foe *f=foe(DART_,336*16,(40+i*46)*16,2);if(f){f->seen=0;f->t=i*30;}}}
 /* THE PULL: the turbines suck the boat in and wreckage comes with the stream from behind. A turbine that stands still does not pull */
 if(modu(boss.t,800)==340&&!(boss.stop[0]&&boss.stop[1])){boss.sp=1;say(PULL_MSG,80);sound(V_WARNING);}
 if(boss.sp){s16 f=(boss.stop[0]?0:8)+(boss.stop[1]?0:8);if(++boss.sp>190||!f)boss.sp=0;else if(boss.sp>30){if(!loop_t&&px_<150*16&&!BLOCKED(px_+f,py_))px_+=f;if(!(boss.sp&3))fx(rnd(170)*16,rnd(SEA)*16,70,0,FLOW_,0);if(modu(boss.sp,44-level_*8)==0){s16 y=(16+rnd(144))*16;bullet(-6*16,y,0,30,1);}}}
 if(boss.beam){if(k&&boss.beam>32)boss.beam=0;else{if(--boss.beam==32)sound(BIG_SHOT);if(boss.beam<32&&boss.beam>4&&!loop_t&&px_<boss.x-60*16&&iabs(py_-boss.y)<9*16)die();}}
 if(modu(boss.t,700)==420)foe(POD_,330*16,(rnd(2)?30:146)*16,2);
 if(!loop_t){if(px_>boss.x-84*16&&iabs(py_-boss.y)<24*16)die();if(px_>boss.x-60*16&&iabs(iabs(py_-boss.y)-TURBINE_Y)<13*16)die();}
}
/* the third keeper: THE DRAGON. It swims from one pipe to another. One of its rings glows, and only that one can be broken, while it is out of the pipes. After five rings the head itself is soft */
#define RINGS (11-boss.pops)
#define PASS (level_==0?190:level_==1?170:145)                    /* steps from pipe to pipe */
static const s16 MOUTHS[4][2]={{138,24},{262,24},{262,152},{138,152}};
/* the head finds the way, the rings go where it was */
static s16 trail[192][2];
static u8 swims(s16 t,s16 *x,s16 *y){if(t<0||t>PASS)return 0;*x=trail[t][0];*y=trail[t][1];return 1;}
/* THE CHARGE: every third time it does not come out of a pipe, it goes straight through the whole picture; a line shows where */
static void way(s16 t){s16 x_,y_,*x=&x_,*y=&y_;
 if(boss.sp==2){if(t<0||t>PASS)return;trail[t][0]=(350*16)-mul(t,divu(420*16,PASS));trail[t][1]=boss.sy+(SIN(t*12)>>7);return;}
 s16 d=PASS,a,u,w,ax=MOUTHS[boss.from][0],ay=MOUTHS[boss.from][1],bx=MOUTHS[boss.to][0],by=MOUTHS[boss.to][1];if(t<0||t>d)return;a=divu((u32)t*512,d);u=((16384-COS(a))>>8)+(a>>2);w=SIN(a)>>6; /* 0..256, not too fast in the middle; a hill */
 *x=(ax<<4)+(s16)((s32)(bx-ax)*u>>4)-(mul(w,ax!=bx?48:ax<200?44:112)>>4)+(mul(SIN(a*2),ax==bx?0:20)>>10);*y=(ay<<4)+(s16)((s32)(by-ay)*u>>4)+(ay==by?(mul(w,ay<88?72:-72)>>4):0)+(mul(SIN(a*3),14)>>10);trail[t][0]=x_;trail[t][1]=y_;}
/* where the head looks: from a few steps back to a few steps ahead, and it turns only so fast. The way is known a little sooner than it is swum. It rolls over only when it is well past the vertical */
#define LOOK 7
static u8 rolled;
static void look(u8 at_once){s16 a=boss.path>LOOK?boss.path-LOOK:0,b=boss.path+LOOK>PASS?PASS:boss.path+LOOK,d,m;if(a>=b)return;d=angle(trail[b][1]-trail[a][1],trail[b][0]-trail[a][0]);if(at_once)boss.face=d;else{d=((d-boss.face+512)&1023)-512;m=d>>2;if(!m&&d>2)m=1;boss.face=(boss.face+(m>14?14:m<-14?-14:m))&1023;}m=(boss.face-256)&1023;if(at_once)rolled=m<512;else if(rolled?m>552&&m<984:m>40&&m<472)rolled^=1;}
static u8 dragon_open(void){s16 x,y;return boss.pops>=5?swims(boss.path,&x,&y):swims(boss.path-boss.glow*10,&x,&y);}
static void next_ring(void){boss.glow=boss.pops>=5?0:2+rnd(RINGS-3);boss.ring=12+level_*5;}
static void dragon(void){
 s16 i,x,y;boss.t++;if(boss.hurt)boss.hurt--;if(keeper_dies())return;rage=boss.pops>=5;
 if(boss.t<70)return;if(boss.wait){if(!--boss.wait){if(boss.sp)boss.sp=2;else{boss.from=boss.to;do boss.to=rnd(4);while(boss.to==boss.from);}boss.path=0;for(i=0;i<=LOOK;i++)way(i);look(1);sound(GATE_SOUND);quake=5;}return;}
 way(++boss.path+LOOK);if(rage&&boss.t&1)way(++boss.path+LOOK);if(boss.path>PASS+RINGS*10){boss.wait=34;boss.sp=0;if(++boss.count>=3){boss.count=0;boss.sp=1;boss.wait=80;boss.sy=py_<50*16?50*16:py_>126*16?126*16:py_;say("THE DRAGON CHARGES!",70);sound(V_WARNING);}return;}
 if(swims(boss.path,&x,&y)){boss.x=x;boss.y=y;look(0);i=boss.path%(level_==2?46:62);boss.jaw=i>24&&i<50?(boss.jaw<112?boss.jaw+8:112):boss.jaw>7?boss.jaw-7:0;
  if(i==40&&!dead&&!boss.sp){s16 a=to_boat(x,y);bullet(x,y,a,30,1);if(level_)bullet(x,y,a+50,30,1);if(level_==2)bullet(x,y,a-50,30,1);sound(BOMB_HIT);}}
 if(modu(boss.t,650)==300)foe(POD_,330*16,88*16,2);
 if(!loop_t&&!dead)for(i=0;i<=RINGS;i++)if(swims(boss.path-i*10,&x,&y)&&iabs(x-px_)<(i?18:24)*16&&iabs(y-py_)<(i?13:15)*16){die();break;}
}
/* the fourth keeper: LANTERN. It keeps its distance from the boat, and so it can be led: over the smoker that boils. The fire bursts its shell and for a while it can be hurt */
static const s16 SMOKER_X[3]={146,206,266};
#define SHELL_OPEN (380-level_*60)
static void lantern(void){
 s16 i,t,gx,gy;boss.t++;if(boss.hurt)boss.hurt--;if(boss.dying)boss.y+=6;if(keeper_dies())return;rage=boss.hp*2<boss.full;
 gx=px_+(boss.pops&1?150:130)*16;if(gx<146*16)gx=146*16;if(gx>268*16)gx=268*16;gy=py_;if(gy<56*16)gy=56*16;if(gy>108*16)gy=108*16;
 i=rage?18:14;if(!boss.wait){if(boss.x>gx+16)boss.x-=boss.x>300*16?24:i;else if(boss.x<gx-16)boss.x+=i;}if(boss.y<gy-16)boss.y+=6;else if(boss.y>gy+16)boss.y-=6;if(boss.wait){if(boss.wait&1)boss.x+=boss.wait&2?16:-16;boss.wait--;if(!(boss.wait&7))fx(boss.x+(rnd(50)-25)*16,boss.y-10*16,-6,-20,SPARK_,0);if(!boss.wait)sound(CHARGED);}
 if(boss.t<150)return;t=modu(boss.t-150,250); /* a smoker: 100 steps it boils, then 45 steps of fire */
 if(t==10){do i=rnd(3);while(i==boss.to);boss.to=i;boss.beam=0;if(boss.pops<2)say("LURE IT OVER THE FIRE!",70);}
 if(t>10&&t<110&&!(t&3))fx((SMOKER_X[boss.to]+rnd(24)-12)*16,156*16,0,-34,BUBBLE_,0);
 if(t==110){sound(BOOM_BIG);quake=10;}
 if(t>=110&&t<158){if(!(t&3))fx((SMOKER_X[boss.to]+rnd(30)-15)*16,(20+rnd(130))*16,rnd(30)-15,-40,SPARK_,0);if(!loop_t&&iabs(px_-SMOKER_X[boss.to]*16)<19*16)die();
  if(!boss.wait&&iabs(boss.x-SMOKER_X[boss.to]*16)<30*16){boss.wait=SHELL_OPEN;boss.pops++;boom(boss.x,boss.y,4);say("THE SHELL IS BROKEN!",60);points(50);}}
 boss.jaw=t>170&&t<240?(boss.jaw<110?boss.jaw+10:110):boss.jaw>8?boss.jaw-8:0;
 /* LIGHTS OUT: the sea goes dark, only what shines is seen, and small lights come for the boat */
 if(modu(boss.t-150,750)==500){boss.sp=1;say("LIGHTS OUT!",60);sound(V_WARNING);}if(boss.sp){if(++boss.sp>230)boss.sp=0;else if(boss.sp==50||boss.sp==95||(level_&&boss.sp==140)||(level_==2&&boss.sp==170))foe(DRONE_,336*16,(34+rnd(100))*16,3);}
 if(!boss.wait&&!dead){if(t==190||(level_&&t==205)||(level_==2&&t==220))bullet(boss.x-34*16,boss.y-30*16,to_boat(boss.x-34*16,boss.y-30*16),30,1);if(rage&&level_&&t==60)bullet(boss.x-30*16,boss.y,to_boat(boss.x-30*16,boss.y),26,3);}
 if(modu(boss.t,750)==500)foe(POD_,330*16,(rnd(2)?30:140)*16,2);
 if(!loop_t&&iabs(boss.x-px_)<42*16&&iabs(boss.y-py_)<28*16)die();
}
/* the last keeper has three lives. First the rival himself in a boat twice as big: his shield falls while he loads. Then THE CORE: three rings turn around it, each has a gap; for a while the gaps look at you. At last the naked heart */
static const s16 RING_R[3]={38,50,62};
#define LAST_RINGS (level_==0?2:3)
#define LIVES_OF (boss.full/3)
/* FIVE LANES: thin lines show which of them will burn, the others are safe */
#define LANE(i) ((18+(i)*35)*16)
static void lanes(void){s16 i,n;if(boss.wait||boss.dying){boss.sp=0;return;}if(!boss.sp){if(modu(boss.t,560)==330){boss.sp=1;boss.lanes=0;for(n=level_?3:2;n;){i=rnd(5);if(!(boss.lanes>>i&1)){boss.lanes|=1<<i;n--;}}say("FIND A SAFE LANE!",60);sound(CHARGED);}return;}
 if(++boss.sp==70){sound(BIG_SHOT);quake=8;}if(boss.sp>=70&&boss.sp<100&&!loop_t)for(i=0;i<5;i++)if(boss.lanes>>i&1&&iabs(py_-LANE(i))<14*16)die();if(boss.sp>=110){if(level_==2&&boss.count!=1){boss.count=1;boss.lanes^=31;boss.sp=20;sound(CHARGED);}else boss.count=boss.sp=0;}}
static u8 last_open(void){return boss.wait?0:boss.pops==0?boss.path>=130:boss.pops==1?boss.open>200:boss.path<150;}
static void last(void){
 s16 i,a;boss.t++;if(boss.hurt)boss.hurt--;if(keeper_dies())return;rage=boss.pops==2;lanes();
 if(boss.wait){ /* between two lives */
  boss.wait--;if(boss.wait>60&&!(boss.wait&7))boom(boss.x+(rnd(90)-45)*16,boss.y+(rnd(60)-30)*16,boss.wait&8?1:0);if(boss.pops==1&&boss.wait==60){boss.x=420*16;boss.y=88*16;say("WARNING! THE CORE",100);sound(V_WARNING);}if(boss.pops==1&&boss.wait<60)boss.wait=boss.x>236*16?2:0;if(boss.pops==2&&boss.wait==20){say("THE LAST STAND",80);music(SONG_BOSS6);}
  if(boss.pops==1&&boss.wait<60&&boss.x>236*16)boss.x-=28;if(!boss.wait)boss.path=0;return;}
 if(++boss.path>=(boss.pops==0?290:boss.pops==1?340:210))boss.path=0;i=boss.path;
 if(boss.pops==0){if(boss.x>246*16)boss.x-=24;else{boss.a+=i<130?5+level_:2;boss.y=88*16+(mul(SIN(boss.a),50)>>10);boss.x=246*16+(SIN(boss.a*2+100)>>6);}
  if(dead||boss.sp)goto touch;if(i<130){if(i%(40-level_*6)==20)bullet(boss.x-40*16,boss.y,to_boat(boss.x-40*16,boss.y),32,1);}else if(i==170||(level_&&i==200)||(level_==2&&i==230)){bullet(boss.x-10*16,boss.y-22*16,700,26,3);sound(BIG_SHOT);}if(i==129)sound(CHARGED);}
 else if(boss.pops==1){boss.y=88*16+(SIN(boss.t*3)>>7);a=to_boat(boss.x,boss.y);if(i<150){boss.open=boss.open>15?boss.open-16:0;boss.stop[0]+=6;boss.stop[1]-=5;boss.heat[0]+=4;}else{s16 k,*g[3];g[0]=&boss.stop[0];g[1]=&boss.stop[1];g[2]=&boss.heat[0];if(boss.open<256)boss.open+=6;if(i==150)sound(CHARGED);for(k=0;k<3;k++){s16 d=((a-*g[k]+512)&1023)-512;*g[k]+=d>16?16:d<-16?-16:d;}}
  if(dead||boss.sp)goto touch;if(i<140&&i%(level_==2?10:16)==0)bullet(boss.x,boss.y,boss.t*13,26,1);if(level_&&i==60)bullet(boss.x,boss.y,768,26,3);}
 else{boss.a+=4+level_;boss.x=226*16+(mul(COS(boss.a),44)>>10);boss.y=88*16+(mul(SIN(boss.a*2),40)>>10);if(dead||boss.sp)goto touch;if(i==152){s16 k,n=6+level_*3;sound(BOMB_HIT);for(k=0;k<n;k++)bullet(boss.x,boss.y,mul(k,divu(1024,n))+20,26,1);}if(i%70==30)bullet(boss.x,boss.y,to_boat(boss.x,boss.y),30,2);if(level_&&i==100)bullet(boss.x,boss.y,768,28,3);}
 touch:if(dead)return;if(modu(boss.t,700)==450)foe(POD_,330*16,(rnd(2)?24:150)*16,2);
 if(!loop_t&&iabs(boss.x-px_)<(boss.pops==1?66:44)*16&&iabs(boss.y-py_)<(boss.pops==1?60:boss.pops?28:20)*16)die();
}
static u8 last_hit(const struct shot *s){
 s16 dx=(s->x-boss.x)>>4,dy=(s->y-boss.y)>>4,a,d,i;if(boss.wait)return 0;if(boss.pops==0)return iabs(dx)<40&&iabs(dy)<19?last_open()?2:1:0;
 if(iabs(dx)>74||iabs(dy)>74)return 0;a=angle(dy,dx);d=(mul(dx,COS(a))+mul(dy,SIN(a)))>>14;if(boss.pops==1)for(i=0;i<LAST_RINGS;i++)if(iabs(d-RING_R[i])<7){s16 g=(a-(i==0?boss.stop[0]:i==1?boss.stop[1]:boss.heat[0]))&1023;if(g>165&&g<859)return s->kind==X_CHARGE&&s->dmg>=30&&last_open()?0:1;}
 return d<26?last_open()?2:1:0;}
static void next_life(void){boss.pops++;boss.wait=boss.pops==1?140:90;boss.open=0;boss.path=0;quake=20;flash_=2;points(300);boom(boss.x,boss.y,5);say(boss.pops==1?"SUB-86 IS DOWN!":"THE RINGS ARE GONE!",70);}
static void keeper(void){if(mission==4)last();else if(mission==3)lantern();else if(mission==1)titan();else if(mission==2)dragon();else pearl();}
/* a shot at the keeper: 0 it flies on, 1 stopped, 2 hurt */
static u8 keeper_hit(struct shot *s){s16 i,r=boss.open>200?6*16:11*16;if(!boss.on||boss.dying)return 0;
 if(mission==2){const s16 *q=trail[0]+boss.path*2;s16 t=boss.path,sx=s->x,sy=s->y,d;if(boss.t<=70||boss.wait)return 0;for(i=0;i<=RINGS&&t>=0;i++,t-=10,q-=20){if(t>PASS)continue;d=q[0]-sx;if(d>14*16||d<-14*16)continue;d=q[1]-sy;if(d>14*16||d<-14*16)continue;return i==boss.glow&&(i||boss.pops>=5)?2:1;}return 0;}
 if(mission==4)return last_hit(s);
 if(mission==3)return iabs(s->x-boss.x)<34*16&&iabs(s->y-boss.y)<25*16?boss.wait?2:1:0;
 if(mission){s16 x=s->x-boss.x,y=s->y-boss.y;for(i=0;i<2;i++)if(iabs(x-TURBINE_X)<19*16&&iabs(y-(i?TURBINE_Y:-TURBINE_Y))<14*16){if(boss.stop[i])return 1;boss.heat[i]+=s->kind==X_BOMB?20:s->dmg;boss.hurt=2;if(boss.heat[i]>=24+level_*12){boss.stop[i]=520-level_*70;boom(boss.x+TURBINE_X,boss.y+(i?TURBINE_Y:-TURBINE_Y),1);points(20);say(boss.stop[i^1]?"THE BOW IS OPEN!":"TURBINE DOWN!",60);}return 3;}
  if(iabs(x-HEART_X)<16*16&&iabs(y)<15*16)return is_open()?2:1;return x>-62*16&&iabs(y)<20*16;}for(i=0;i<12;i++)if(iabs(boss.ox[i]-s->x)<r&&iabs(boss.oy[i]-s->y)<r&&(boss.open>200||boss.oz[i]<10)){return s->kind==X_CHARGE&&boss.open>200?0:1;}
 if(iabs(boss.x-s->x)<25*16&&iabs(boss.y-s->y)<24*16)return is_open()?2:1;return 0;}
static void strike(u16 dmg){boss.hurt=6;points(1);if(mission==4&&boss.pops<2){u16 floor=LIVES_OF*(2-boss.pops);if(boss.hp<=floor+dmg){boss.hp=floor;next_life();return;}}
 if(mission==2&&boss.pops<5){s16 x,y;if(dmg>boss.ring)dmg=boss.ring;boss.ring-=dmg;if(!boss.ring){if(swims(boss.path-boss.glow*10,&x,&y))boom(x,y,2);boss.pops++;points(50);quake=8;say(boss.pops==5?"NOW THE HEAD!":"RING BROKEN!",50);next_ring();}}if(boss.hp<=dmg){boss.hp=0;boss.dying=1;quiet_all();sound(BOOM_BIG);}else boss.hp-=dmg;}
static void boss_begin(void){s16 i;boss.on=1;boss.x=400*16;boss.y=88*16;boss.open=0;boss.a=boss.b=boss.t=boss.dying=0;boss.hurt=0;boss.full=boss.hp=mission==2?5*(12+level_*5)+36+level_*12:(mission?70:60)+level_*26;boss.pops=boss.wait=boss.jaw=boss.sp=boss.count=0;boss.path=0;boss.from=3;boss.to=0;boss.face=512;if(mission==2){boss.x=230*16;for(i=0;i<=LOOK;i++)way(i);look(1);next_ring();}if(mission==3){boss.full=boss.hp=180+level_*70;boss.to=3;}if(mission==4)boss.full=boss.hp=(100+level_*40)*3;for(i=0;i<2;i++)boss.stop[i]=boss.heat[i]=boss.spin[i]=0;boss.beam=0;for(i=0;i<FOES;i++)if(foes[i].kind<=POD_)foes[i].kind=GONE;music(SONG_BOSS1+mission);say(mission==4?"SUB-86: NOT WITHOUT ME!":mission==3?"WARNING! LANTERN":mission==2?"WARNING! THE DRAGON":mission?"WARNING! TITAN":"WARNING! THE PEARL",110);sound(V_WARNING);if(!mission)pearl_place();}
/* ---- everything that flies */
static struct target{s16 x,y,w,h;struct foe *f;}targets[FOES];
static void fly(void){
 s16 i,k;struct shot *s;struct target *t,*last=targets;struct foe *g;for(k=FOES,g=foes;k;k--,g++)if(g->kind<=POD_){s16 y=g->y;if(g->kind>=T_GUN&&g->kind<=T_COVER3)y-=22*16;last->x=g->x;last->y=y;last->w=WIDE_OF[g->kind]*16;last->h=HIGH_OF[g->kind]*16;last->f=g;last++;}
 for(i=SHOTS,s=shots;i;i--,s++)if(s->kind){
  u8 gone=0,r;if(s->kind==X_BOMB){struct foe *f=0;s16 m=100*16;s->vy+=2;for(t=targets;t<last;t++)if(t->f->kind>=T_GUN&&t->f->kind<=T_COVER3&&iabs(t->x-s->x)<m){m=iabs(t->x-s->x);f=t->f;}if(f)s->x+=f->x>s->x+16?16:f->x<s->x-16?-16:0;}if(s->kind==X_ROCKET){s16 sp=60;if(lv[T_]>2&&s->life<100){struct foe *b=0;s16 d,m=30000,a;if((s->life^i)&3)goto kept;for(t=targets;t<last;t++)if(t->x>s->x-40*16&&t->x<320*16&&t->f->kind<=POD_){d=(iabs(t->x-s->x)>>1)+iabs(t->y-s->y);if(d<m){m=d;b=t->f;}}if(b||boss.on){s16 ty=b?b->y-(b->kind>=T_GUN&&b->kind<=T_COVER3?30*16:0):boss.y,tx=b?b->x:boss.x;a=angle((ty-s->y)>>4,(tx-s->x)>>4);s->vx+=(mul(COS(a),sp)>>14)-s->vx>>1;s->vy+=(mul(SIN(a),sp)>>14)-s->vy>>1;kept:;}else goto straight;}else straight:{if(s->vx<110)s->vx+=4;s->vy-=s->vy>>4;}if(!(s->life&(WIDE_?31:15)))fx(s->x-8*16,s->y,-14,0,BUBBLE_,0);}
  s->x+=s->vx;s->y+=s->vy;if(!--s->life||s->x>336*16||s->x<-16*16||s->y>SEA*16||s->y<-60*16||(s->y<-8*16&&s->kind!=X_BOMB)){if(s->kind==X_BOMB&&s->y>SEA*16)blast(s->x,s->y);s->kind=0;continue;}
  if(s->y>0&&(r=rock_at(s->x,s->y))){if(s->kind==X_BOMB){blast(s->x,s->y);s->kind=0;continue;}if(s->kind==X_BOUNCE&&s->more){s->more--;s->x-=s->vx;if(!rock_at(s->x,s->y))s->vx=-s->vx;else{s->x+=s->vx;s->y-=s->vy;if(rock_at(s->x,s->y)){s->x-=s->vx;s->vx=-s->vx;}s->vy=-s->vy;}fx(s->x,s->y,-8,0,SPARK_,0);continue;}if(s->kind!=X_CHARGE||s->dmg<30)gone=1;if(s->kind!=X_CHARGE||!(s->life&3))fx(s->x,s->y,-8,0,SPARK_,0);}
  if(!gone){struct foe *f;s16 half=s->kind==X_LASER?lv[L_]*10*16:s->kind==X_CHARGE?14*16:0,tall=s->kind==X_CHARGE?6*16:0,sx=s->x,sy=s->y,d;for(t=targets;t<last;t++){u8 tower;d=t->x-sx;if(d<0)d=-d;if(d>=t->w+half)continue;d=t->y-sy;if(d<0)d=-d;if(d>=t->h+tall)continue;f=t->f;if(f->kind>POD_)continue;tower=f->kind>=T_GUN&&f->kind<=T_COVER3;{
     if(s->kind==X_BOMB){blast(s->x,s->y);gone=1;break;}if(tower&&covered(f)){if(!(s->life&3)||s->kind!=X_LASER)fx(s->x,s->y,-20,rnd(30)-15,SPARK_,0);if(!rnd(4))sound(TING);if(s->kind!=X_LASER)gone=1;break;}if(tower){f->hit=2;if(s->kind==X_CHARGE&&s->dmg>=30){hurt(f,12);gone=1;break;}if(s->kind!=X_LASER||!(s->life&3)){fx(s->x,s->y,-10,-10,SPARK_,0);if(!(rnd(6)))sound(TING);}if(s->kind==X_LASER){if(!(s->life&1))hurt(f,2);}else{hurt(f,s->dmg);gone=1;}break;}
     if(s->kind==X_CHARGE||s->kind==X_LASER){if(!f->hit){hurt(f,s->kind==X_LASER?2+(lv[L_]>>1):s->dmg);fx(s->x,f->y,-8,0,SPARK_,0);}}else{hurt(f,s->dmg);fx(s->x,s->y,-8,0,SPARK_,0);gone=1;break;}}}
   if(!gone&&(r=keeper_hit(s))){if(r==3)fx(s->x,s->y,-20,rnd(40)-20,SPARK_,0);else if(r==2){if(s->kind==X_LASER||s->kind==X_CHARGE){if(!boss.hurt||s->kind==X_CHARGE){strike(s->kind==X_LASER?2+(lv[L_]>>1):s->dmg);}}else strike(s->kind==X_BOMB?20:s->dmg);fx(s->x,s->y,-20,rnd(40)-20,SPARK_,0);}else{fx(s->x-6*16,s->y,-34,rnd(50)-25,SPARK_,0);if(!rnd(4))sound(TING);}if(s->kind==X_BOMB)blast(s->x,s->y);if(s->kind!=X_LASER||r==1)gone=1;}}
  if(gone)s->kind=0;}
 {struct bullet *b;for(i=BULLETS,b=bullets;i;i--,b++){if(!b->kind)continue;b->t++;if(b->kind>=3){if(b->kind==4?b->t==16:b->t>12&&b->t<130&&!(b->t&3)){s16 a=to_boat(b->x,b->y);s16 v=34+level_*6;if(b->kind==4){b->vx=mul(COS(a),v+8)>>14;b->vy=mul(SIN(a),v+8)>>14;}else{b->vx+=(mul(COS(a),v)>>14)-b->vx>>2;b->vy+=(mul(SIN(a),v)>>14)-b->vy>>2;}}if(!(b->t&15))fx(b->x,b->y,0,-6,BUBBLE_,0);}b->x+=b->vx;b->y+=b->vy;
  if(b->x<-8*16||b->x>330*16||b->y<-8*16||b->y>SEA*16||b->t>(b->kind>=3?160:LIVES_FOR[level_])||(b->t>8&&rock_at(b->x,b->y))){b->kind=0;continue;}
  if(!dead&&!loop_t&&iabs(b->x-px_)<9*16&&iabs(b->y-py_)<4*16){b->kind=0;die();}else for(k=0;k<helpers;k++){s16 a=clock_*9+k*512;if(iabs(b->x-px_-(COS(a)*3>>7))<9*16&&iabs(b->y-py_-(SIN(a)*3>>7))<9*16){b->kind=0;fx(b->x,b->y,0,0,SPARK_,0);break;}}
  if(b->kind>=3)for(k=0;k<SHOTS;k++)if(shots[k].kind&&iabs(shots[k].x-b->x)<12*16&&iabs(shots[k].y-b->y)<8*16){b->kind=0;boom(b->x,b->y,0);shots[k].kind=0;points(3);break;}}}
 for(i=0;i<FOES;i++){struct foe *f=foes+i;if(f->kind==GONE)continue;enemy(f);if(f->kind<=POD_&&!dead&&!loop_t){s16 y=f->y;if(f->kind>=T_GUN&&f->kind<=T_COVER3)y-=22*16;if(iabs(f->x-px_)<(WIDE_OF[f->kind]+5)*16&&iabs(y-py_)<(HIGH_OF[f->kind]+1)*16){if(!safe&&f->hp!=255&&f->kind!=RIVAL_)hurt(f,12);die();}}}
}
static void drift(void){s16 i;struct fx *f;for(i=FXS,f=fxs;i;i--,f++)if(f->kind){if(f->wait){f->wait--;continue;}f->t++;f->x+=f->vx;f->y+=f->vy;if(f->kind==BUBBLE_){if(f->vy>-20)f->vy--;f->vx-=f->vx>>4;if(f->t>50||f->y<0)f->kind=0;}else if(f->kind==SPARK_){if(f->t>=9)f->kind=0;}else if(f->kind==HOT_){if(f->t>=26)f->kind=0;}else if(f->kind==FLOW_){if(f->t>=24)f->kind=0;}else if(f->t>=30)f->kind=0;}}
/* ---- a step of a mission */
static void advance(void){
 s16 i;u16 to;u8 c;for(i=0;i<M_->speeds;i++)if(camp>=M_->speed[i].x)to=M_->speed[i].v;rate_=to;if(boost){boost--;to=to*2;}if(boss.on||state!=PLAY)to=0;if(camp<M_->length){cam+=to;camp=cam>>8;if(camp>=M_->length){camp=M_->length;cam=(u32)camp<<8;}}
 c=0;while(made<(camp>>4)+21&&made<(M_->length>>4)+21){column(made++);if(++c>=1&&clock_>2)break;}
}
static void streams(void){s16 i;if(clock_&1)return;if(VENTS){for(i=0;i<M_->streams;i++){const struct stream *q=M_->stream+i;s16 x=((q->from+q->to)>>1)-camp;if(x>0&&x<320){u8 v=vent(q);if(v==1&&clock_&2)fx((x+rnd(24)-12)*16,150*16,-10,-30,BUBBLE_,0);if(v==2&&!(clock_&3))fx((x+rnd(30)-15)*16,(20+rnd(130))*16,rnd(30)-15,-40,SPARK_,0);}}return;}for(i=0;i<M_->streams;i++){const struct stream *q=M_->stream+i;s16 a=q->from-camp,b=q->to-camp;if(a<0)a=0;if(b>320)b=320;if(b-a>8&&q->from<camp+320&&q->to>camp&&q->d){s16 x=a+rnd(b-a);fx(x*16,(q->d>0?20+rnd(60):90+rnd(66))*16,-10,q->d*52,FLOW_,0);}}}
static void step(u8 s){clock_++;if(race.on){race_step(s);return;}if(mission==4&&!race.done&&state==PLAY&&camp>=2420&&!dead){race_begin();return;}streams();nova_step();if(shown_msg)shown_msg--;if(quake)quake--;advance();if(state==PLAY){time_++;boat(s);if(camp<M_->length)spawn();else if(!boss.on&&state==PLAY&&!boss.dying)boss_begin();}if(boss.on)keeper();fly();drift();}
