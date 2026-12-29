/* RACE SUB-87 for the C64, Atari XE and ZX Spectrum: five missions, five keepers with their special attacks. The rules of ../sub87 told again in bytes: 25 steps in a second, places are points of a picture
 * 160 (Spectrum 128) x 176. Pictures, models and ways to turn them wait in the card, the processor only says what and where. GPL-3.0-only. */
#include "sub8.h"
#include "tables.h"
#define UP 1
#define DOWN 2
#define LEFT_ 4
#define RIGHT_ 8
#define FIRE 16
#define SEA 176
#define COLS (VIEWW/8)
#define RING_ (COLS+2)
#define EDGE (32+VIEWW)
#define NOFOE 10
#define SHOT0 10
#define SHOT1 20
#define BUL1 32
enum{TITLE,PLAY,CLEARED,OVER,FINALE};
enum{NONE_,DART_,MINE_,JELLY_,TURRET_,DRONE_,MANTA_,CRAB_,RIVAL_,TOWER_,POD_,GATE_,CAPSULE_};
enum{X_PULSE=1,X_PULSE2,X_SPREAD,X_LASER,X_BOUNCE,X_ROCKET,X_CHARGE,X_BIG,X_BOMB};
enum{BOOM_=1,SPARK_,BUBBLE_,FLOW_};
enum{P_,S_,L_,B_,R_,T_,D_,H_,V_,N_,LETTERS};
enum{E_SHOT,E_SPREAD,E_LASER,E_ROCKET,E_BOOM,E_BIG,E_PICK,E_CHARGED,E_CANNON,E_TING,E_WARN,E_LOOP};
#define SIN(a) (sine[(u8)(a)])
#define COS(a) (sine[(u8)((a)+64)])
u8 K[ALL],X[ALL],XF[ALL],Y[ALL],YF[ALL],VX[ALL],VXF[ALL],VY[ALL],VYF[ALL],T[ALL],HP[ALL],A[ALL],HIT[ALL];
static u8 state,mission,level_,lives,safe,dead,cool,cool2,cool3,gun,lv[6],helpers,shield,quick,nova,nova_t,charge,old_,loop_t,loop_x,loop_y,loop_r,boost,px,py,lean,clock_,cheat_on,cheat,reached,from_mission,quake,msg_t,squad;
#ifdef __CC65__
#define SEED_ =0x1d87
#define SOME_
#else
#define SEED_
#define SOME_ |1
#endif
static u16 score,seed_ SEED_,camc,far_,shown_;static u8 camf,rate_,moved;static const char *msg_;static const u8 *ev,*sp_,*st_,*box_;static u8 dirty;
static struct{u8 y,kind,mate,n,t,k;}waves[6];
static u8 bon,bh,bo,bs,lanes_,pops,wait_,dying,rage,ring_hp,glow_,ba,bb,path,from_,to_,jaw,face,count_,stop0,stop1,heat0,heat1,beam_,burn;static u16 bt;static u8 cy,cn,pod_;static const u8 PERIOD[]={160,200,100,125,140};static s16 bx,bhp,bfull;static u8 by;static u8 trx[64],try_[64],trn;
#define CHEAT(n) (cheat_on&&cheat==(n))
static u8 rnd(u8 n){seed_^=seed_<<7;seed_^=seed_>>9;seed_^=seed_<<8;return ((u16)(u8)seed_*n)>>8;}
static u8 sdist(s16 a,u8 b){s16 d=a-b;if(d<0)d=-d;return d>255?255:d;}
/* ---- packets */
/* arguments go through variables, the stack of C is long and slow */
static u8 ax_,ay_,aa_,av_,ak_;static s16 bx_;
#define rect(x,y,w,h,m) (at_x=(x),at_y=CY(y),rw=(w),rh=CH(h),rect_(m))
static void layer(u8 id,u8 y,u8 h,u16 ox,u8 key){ready();put(11);put(14);put(id);putw(0);putw(y);putw(VIEWW);putw(h);putw(ox);putw(0);put(key);}
#define sprite(n,x,y) (at_x=(x),at_y=CY(y),spr(n))
#define body(m,p,x,y) (at_x=(x),at_y=CY(y),pose_=(p),model(m))
#define at_same(n) spr(n)
static void text(u8 x,u8 y,const char *s,u8 yellow){u8 c;ts_=A_FONT+yellow;at_y=y;for(;(c=*s);s++,x+=6)if(c>32){at_x=x;glyph(c);}}
#ifdef BANDS                                                       /* two colours in a cell: texts stand on black cells of their own */
#define LONG(a,b) b
static void centre(u8 y,const char *s,u8 c){u8 n=0,x;while(s[n])n++;n*=3;x=n>VIEWW/2?0:VIEWW/2-n;y&=0xf8;rect((x-2)&0xfc,y,(n*2+7)&0xfc,16,C_DARK);text(x,CY(y),s,c);}
#else
#define LONG(a,b) a
static void centre(u8 y,const char *s,u8 c){u8 n=0;while(s[n])n++;n*=3;text(n>VIEWW/2?0:VIEWW/2-n,CY(y),s,c);}
#endif
static char num[7];static const char *digits(u16 v,u8 n){num[n]=0;while(n--){num[n]=48+v%10;v/=10;}return num;}
static void present(u8 n){(void)n;ready();put(15);put(0);sent();}
/* ---- directions: 0 right, 64 down, 256 the whole turn */
static u8 dir(s16 dx,s16 dy){u8 q=0,a,b,t;if(dx<0){dx=-dx;q=2;}if(dy<0){dy=-dy;q|=1;}while(dx>200||dy>200){dx>>=1;dy>>=1;}a=dx;b=dy;if(!a&&!b)return 128;if(a>=b){t=arc[(u8)(((u16)b<<5)/a)];}else t=64-arc[(u8)(((u16)a<<5)/b)];return q==0?t:q==1?-t:q==2?128-t:128+t;}
#define PX(i) ((s16)X[i]-32)
static s16 FAST pxi(u8 i) LAST{return (s16)X[i]-32;}
static u8 aim(s16 x,u8 y){return dir(((s16)px-32-x)*2,(s16)py-y);}
static u8 FAST aimi(u8 i) LAST{return aim(pxi(i),Y[i]);}
/* ---- one table for everything */
static u8 room(u8 i,u8 e){for(;i<e;i++)if(!K[i])return i;return 255;}
static u8 aimb(void){return aim(bx,by);}
static void go(u8 i,u8 a,s8 v){s16 t=smul7(v,COS(a));t*=8;VX[i]=t>>8;VXF[i]=t;t=smul7(v,SIN(a));t*=16;VY[i]=t>>8;VYF[i]=t;}
static void FAST born_(u8 i) LAST{K[i]=ak_;X[i]=ax_;Y[i]=ay_;XF[i]=YF[i]=T[i]=HIT[i]=VX[i]=VXF[i]=VY[i]=VYF[i]=A[i]=0;}
#define born(i,k,x,y) (ak_=(k),ax_=(x),ay_=(y),born_(i))
static void FAST fx_(u8 k) LAST{u8 i=room(BUL1,ALL);if(i==255||ax_>EDGE)return;ak_=k;born_(i);VX[i]=av_;VY[i]=aa_;}
#define fx(k,x,y,vx,vy) (ax_=(x),ay_=(y),av_=(vx),aa_=(vy),fx_(k))
static void FAST boom_(u8 big) LAST{u8 i,x=ax_,y=ay_;av_=aa_=0;fx_(BOOM_);for(i=0;i<big;i++)fx(BOOM_,x+rnd(24)-12,y+rnd(40)-20,0,0);if(rnd(2))fx(BUBBLE_,x,y,0,-1);effect(big?E_BIG:E_BOOM);}
#define boom(x,y,b) (ax_=(x),ay_=(y),boom_(b))
static const u8 MOST[2][3]={{3,5,8},{5,8,12}};
static void FAST bullet_(u8 k) LAST{u8 i,n=0;if(bx_<0||bx_>VIEWW+8||ay_<4||ay_>172)return;for(i=SHOT1;i<BUL1;i++)if(K[i])n++;if(n>=MOST[bon][level_])return;i=room(SHOT1,BUL1);if(i==255)return;ak_=k;ax_=bx_+32;born_(i);go(i,aa_,av_+level_*6);A[i]=aa_;}
#define bullet(x,y,a,v,k) (aa_=(a),bx_=(x),ay_=(y),av_=(v),bullet_(k))
static void FAST shoot_(u8 d) LAST{u8 i=room(SHOT0,SHOT1);if(i==255)return;born_(i);go(i,aa_,av_);HP[i]=d;A[i]=ak_==X_BOUNCE?3:0;}
#define shoot(x,y,a,v,k,d) (ax_=(x),ay_=(y),aa_=(a),av_=(v),ak_=(k),shoot_(d))
static void say(const char *s,u8 t){msg_=s;msg_t=t;}
static void points(u8 n){score+=n;dirty=2;}
/* a part of a difference with a sign: w of 2^k; the compiler would forget the sign */
static s16 some(s16 d,u8 w,u8 k){u16 q;if(d<0){q=-d;q=(q*w)>>k;return -(s16)q;}q=d;return (q*w)>>k;}
/* ---- rock: a ring of columns in the card. A column of eight points is made from polylines, boxes and a tile, a few rows in every picture */
struct edge{const u8 *p;s16 v,s;u16 end;u8 a,b;};static struct edge up_,dn_;u8 top_[RING_],bot_[RING_],cell_[22*32];static u8 ms_,my_,ready_;u8 t4[4],b4[4];static u16 mc_;static struct{u8 y0,y1,kind,left,i;}act[3];
static void edge_new(struct edge *e,const u8 *p){e->p=p;e->v=(u16)p[2]<<8;e->end=0;e->s=0;e->b=p[2];}
static u8 edge_next(struct edge *e,u16 c){const u8 *p;u16 a,b,q;u8 d;while(c>=e->end){p=e->p;a=p[0]|p[1]<<8;b=p[3]|p[4]<<8;e->v=(u16)p[2]<<8;if(p[4]==255){e->s=0;e->end=0xffffu;break;}e->end=b;e->p=p+3;if(b<=a)continue;d=p[5]>p[2]?p[5]-p[2]:p[2]-p[5];q=((u16)d<<8)/(u16)(b-a);e->s=p[5]>p[2]?q:-q;break;}e->v+=e->s;if(e->v<0)e->v=0;e->a=e->b;e->b=e->v>>8;if(e->b>2)e->b+=rough[c&15];return e->b;}
static void column_begin(void){
 u8 i,k,a,b;s8 d;edge_next(&up_,mc_);edge_next(&dn_,mc_);d=up_.b-up_.a;for(i=0,k=0;i<4;i++,k+=d)t4[i]=up_.a+((s8)k>>2);d=dn_.b-dn_.a;for(i=0,k=0;i<4;i++,k+=d)b4[i]=SEA-dn_.a-((s8)k>>2);a=top_[ms_]=t4[2];b=bot_[ms_]=b4[2];
 while((box_[0]|box_[1]<<8)==mc_){for(i=0;i<3;i++)if(!act[i].left){act[i].y0=box_[2];act[i].y1=box_[2]+box_[4];act[i].left=box_[3];act[i].kind=box_[5];act[i].i=0;break;}box_+=6;}
 {u8 *c=cell_+ms_;a=(a+11)>>3;b=(b-4)>>3;for(i=0;i<22;i++,c+=32)*c=(*c?128:0)|(i<a||i>=b?64:0);for(k=0;k<3;k++)if(act[k].left){i=act[k].y0>>3;c=cell_+ms_+((u16)i<<5);for(;i<act[k].y1>>3&&i<22;i++,c+=32)*c=act[k].kind|64|(*c&128);}}my_=0;ready_=1;
}
static void column_rows(u8 n){
 u8 i,y,k,*c,boxes_;const u8 *t;rock_at_=(u16)my_*RSTRIDE+(ms_<<2);boxes_=act[0].left|act[1].left|act[2].left;while(n--){y=my_*RSTEP;c=cell_+ms_;if(y>=128)c+=512;c+=(u8)(y&120)<<1;c+=(u8)(y&120)<<1;
  if(!*c){if(n<ROWS8)n=1;n-=ROWS8-1;my_+=ROWS8;rock_at_+=RSTRIDE*ROWS8;}

#ifdef __CC65__
  else if(!boxes_&&!(my_&7)){rt=tile+((u16)(my_&TILEM)<<4)+((mc_&TILEX)<<2);ey=y;rock_band();my_+=8;n=n<8?0:n-7;}
#endif
  else{
#ifdef __CC65__
   rt=tile+((u16)(my_&TILEM)<<4)+((mc_&TILEX)<<2);ey=y;rock_fill();t=rt;
#else
   t=tile+((u16)(my_&TILEM)*TILEW)+((mc_&TILEX)<<2);for(i=0;i<4;i++){k=t4[i];if(y<k){k-=y;rock4[i]=k<=RSTEP?LOW_:ROCK(t[i]);continue;}k=b4[i];if(y>=k){k=y-k;rock4[i]=k<RSTEP?HIGH_:k<RSTEP*2?SECOND_:ROCK(t[i]);}else rock4[i]=0x44;}
#endif
   if(boxes_)for(k=0;k<3;k++)if(act[k].left&&y>=act[k].y0&&y<act[k].y1){if(act[k].kind==2){const u8 *q=plate+(u8)((my_&PLATEM)*PLATEW)+((act[k].i&PLATEX)<<2);for(i=0;i<4;i++)rock4[i]=q[i];}else{u8 e=y-act[k].y0<RSTEP;for(i=0;i<4;i++)rock4[i]=e?HIGH_:ROCK(t[i]);}}
   rock_row();my_++;rock_at_+=RSTRIDE;}
  if(my_>=ROWS){c=cell_+ms_;for(i=0;i<22;i++,c+=32)*c&=127;for(k=0;k<3;k++)if(act[k].left){act[k].left--;act[k].i++;}ready_=0;mc_++;if(++ms_==RING_)ms_=0;return;}}
}
/* ---- enemies */
const u8 WID[]={0,8,8,8,8,7,11,8,12,9,8,8,10},HIG[]={0,8,11,14,9,10,10,11,10,14,10,30,11};
static const u8 HPS[]={0,2,3,4,6,3,10,7,24,12,3,255,255},PTS[]={0,5,8,12,20,10,40,25,150,80,10,0,0};
static u8 foe(u8 k,s16 x,u8 y,u8 a){u8 i=room(0,NOFOE);if(i==255||x>VIEWW+40)return 255;born(i,k,x+32,y);HP[i]=HPS[k]+(level_?HPS[k]*level_>>2:0);if(HPS[k]==255)HP[i]=255;A[i]=a;return i;}
static const u16 OFFER[]={0x1f3,0x1fb,0x1ff,0x1ff,0x3ff};static const u8 CAP[]={2,3,3,4,4};
static u8 offered(u8 k){return CHEAT(3)||OFFER[mission]>>k&1;}
static void kill_(u8 i){u8 k=K[i];points(PTS[k]);if(k==POD_||(k==DART_&&A[i]==squad&&!rnd(5))){u8 g;boom(X[i],Y[i],0);do g=rnd(LETTERS);while(!offered(g));if(mission==1&&!lv[B_])g=B_;if(mission==2&&!lv[L_])g=L_;if(mission==4&&!nova)g=N_;born(i,CAPSULE_,X[i],Y[i]);HP[i]=255;A[i]=g;return;}
 if(k==MINE_&&level_==2){u8 n;for(n=32;n>31;n+=64)bullet(pxi(i),Y[i],n,40,1);}boom(X[i],Y[i],k==TOWER_||k==RIVAL_?4:k==MANTA_?1:0);if(k==TOWER_)quake=8;K[i]=0;}
static void hurt(u8 i,u8 d){if(HP[i]==255)return;HIT[i]=3;if(HP[i]<=d)kill_(i);else HP[i]-=d;}
static void die(void){if(safe||dead||CHEAT(2))return;if(shield){shield--;safe=35;dirty=2;effect(E_TING);return;}dead=46;boom(px,py,3);if(lv[gun]>1)lv[gun]--;charge=0;loop_t=0;dirty=2;}
static u8 covered(u8 i){u8 a=A[i]&7,t=T[i]&127;return a==3?1:a==4?!(t>20&&t<64):0;}
static void blast(u8 x,u8 y){u8 i;boom(x,y,2);quake=6;for(i=0;i<NOFOE;i++)if(K[i]&&K[i]<=POD_&&dist(X[i],x)<20+WID[K[i]]&&dist(K[i]==TOWER_?Y[i]+24:Y[i],y)<34+HIG[K[i]])hurt(i,48);}
static u8 vent(u8 c){u8 t=(clock_+c*37)&127;return t<64?0:t<94?1:t<120?2:0;}
/* ---- the boat */
static u8 blocked(u8 x,u8 y){return rock_at(x+8,y)||rock_at(x-7,y-5)||rock_at(x-7,y+5)||rock_at(x+2,y-7)||rock_at(x+2,y+7);}
static u8 free_place(u8 x){u8 i,y=88;for(i=0;i<16;i++){y=88+((i&1)?(i>>1)*9:-(i>>1)*9);if(!blocked(x,y)&&!blocked(x+8,y))break;}return y;}
static void guns(void){u8 n=lv[gun],x=px+9;
 if(gun==P_){if(n==1)shoot(x,py,0,120,X_PULSE,2);else if(n<4){shoot(x,py-4,0,120,n>2?X_PULSE2:X_PULSE,n);shoot(x,py+4,0,120,n>2?X_PULSE2:X_PULSE,n);}else{shoot(x,py,0,126,X_PULSE2,4);shoot(x,py-6,0,120,X_PULSE2,3);shoot(x,py+6,0,120,X_PULSE2,3);}cool=n>3?3:4;effect(E_SHOT);}
 else if(gun==S_){shoot(x,py,0,110,X_SPREAD,n>1?3:2);shoot(x,py,-12,110,X_SPREAD,2);shoot(x,py,12,110,X_SPREAD,2);if(n>2){shoot(x,py,-24,105,X_SPREAD,2);shoot(x,py,24,105,X_SPREAD,2);}cool=5;effect(E_SPREAD);}
 else if(gun==L_){shoot(x+n*4,py,0,126,X_LASER,1+(n>>1));cool=5;effect(E_LASER);}
 else{shoot(x,py,-36,100,X_BOUNCE,2);shoot(x,py,36,100,X_BOUNCE,2);if(n>1)shoot(x,py,0,115,X_BOUNCE,n);cool=5;effect(E_SPREAD);}}
static void extras(void){u8 n=lv[R_];if(n&&!cool2){cool2=8;shoot(px-9,py,128,100,X_PULSE,n+1);if(n>1){shoot(px,py-6,192,100,X_SPREAD,2);shoot(px,py+6,64,100,X_SPREAD,2);}}n=lv[T_];if(n&&!cool3){cool3=24;shoot(px,py-6,-20,50,X_ROCKET,4);shoot(px,py+6,20,50,X_ROCKET,4);if(n>2)shoot(px,py-8,-40,60,X_ROCKET,4);effect(E_ROCKET);}
 for(n=0;n<helpers;n++)if(!(clock_&7)){u8 a=clock_*5+(n<<7);shoot(px+(COS(a)>>4),py+(SIN(a)>>3)+(SIN(a)>>4),0,120,X_PULSE,1);}}
static const char *const names[LETTERS]={"PULSE GUN","SPREAD GUN","LASER","BOUNCE LASER","REAR GUN","ROCKETS","HELPER","SHIELD","SPEED UP","NOVA! CHARGE UP"};
static void take(u8 k){u8 cap=CHEAT(3)?4:CAP[mission];effect(E_PICK);points(20);if(k<6){if(lv[k]<cap)lv[k]++;if(k<4)gun=k;}else if(k==D_){if(helpers<2)helpers++;}else if(k==H_){if(shield<3)shield++;}else if(k==N_){if(nova<2)nova++;}else if(quick<2)quick++;say(names[k],26);}
static void boat(u8 s){
 u8 e=s&~old_,x=px,y=py,v=4+quick,i;if(cool)cool--;if(cool2)cool2--;if(cool3)cool3--;if(safe)safe--;
 if(dead){if(!--dead){if(!lives){state=OVER;clock_=0;music(255);return;}if(!CHEAT(1))lives--;px=54;py=free_place(54);safe=70;if(!level_&&!shield)shield=1;dirty=2;}old_=s;return;}
 if(loop_t){i=(u8)(loop_t*13);px=loop_x+(smul7(SIN(i),loop_r)>>1);py=loop_y-loop_r+smul7(COS(i),loop_r);if(loop_t==4){shoot(px,py,-30,60,X_BOMB,0);effect(E_LOOP);}if(++loop_t>19){loop_t=0;px=loop_x;py=loop_y;if(safe<6)safe=6;}old_=s;return;}
 if(s&UP){y-=v;if(lean)lean--;}else if(s&DOWN){y+=v;if(lean<8)lean++;}else if(lean<4)lean++;else if(lean>4)lean--;if(s&LEFT_)x-=2+(quick>1);if(s&RIGHT_)x+=2+(quick>1);
 {const u8 *q=st_;while((q[0]&q[1])!=255){s16 a=(s16)((q[0]|q[1]<<8)-camc)*8-camp;if(a>VIEWW)break;if(mission==3){if(clock_&1)break;a+=q[2]>>1;if(vent(q[0])==2&&sdist(a+32,px)<10)die();}else if((s16)px-32>=a&&(s16)px-32<a+q[2]*4)y+=(s8)q[3]*2;q+=4;}}
 if(x<41)x=41;if(x>32+VIEWW-12)x=32+VIEWW-12;if(y<9||y>240)y=9;if(y>167)y=167;if(blocked(x,y)){if(blocked(px,y))y=py;if(blocked(x,y))x=px;
 if(blocked(x,y)){if(level_==2)die();x-=moved+1;fx(SPARK_,x+8,y,-1,0);if(x<40){i=shield;safe=0;die();x=41;if(i||CHEAT(2)){x=52;y=free_place(x);}}}}px=x;py=y;
 if(e&FIRE&&!cool)guns();
 if(s&FIRE){if(charge<100)charge+=2;if(charge==26)effect(E_CHARGED);if(charge>6)extras();}
 else{if(charge>10&&(s|old_)&DOWN){loop_t=1;loop_x=px;loop_y=py;loop_r=26;if(py<62)loop_r=(py-10)>>1;}else if(charge>=26){shoot(px+10,py,0,126,charge>=70?X_BIG:X_CHARGE,charge>=70?24:10);effect(E_CANNON);if(charge>=70&&nova&&!nova_t){nova_t=1;quake=8;}}charge=0;}
 if(!(clock_&15))fx(BUBBLE_,px-9,py,-1,-1);old_=s;
}
/* ---- keepers */
#define BALLS 10
u8 ox[BALLS],oy[BALLS];static s8 oz[BALLS];
static void strike(u8 d);
static u8 bare(void){return bs>22&&bs<65;}
#define swims(i) (ox[i]!=255)
static u8 is_open(void){return mission==0?bo>28||bare():mission==1?stop0&&stop1:mission==2?(pops>=4?swims(0):swims(glow_)):mission==3?wait_>0:wait_?0:pops==0?path>=65:pops==1?bo>40:path<75;}
static u8 keeper_dies(void){if(!dying)return 0;bs=0;if(!(++dying&3))boom(bx+32+rnd(50)-25,by+rnd(80)-40,!(dying&15));quake=4;if(dying>75){bon=0;state=CLEARED;clock_=0;score+=1000;dirty=2;music(M_FANFARE);}return 1;}

static u8 near_x(u8 d){return !loop_t&&sdist(bx+32,px)<d;}
static u8 touch(u8 w,u8 h){return near_x(w)&&dist(by,py)<h;}
static void pearl(void){
 u8 t,i,r,q,k;s8 tilt;if(bx>VIEWW-42)bx-=2;if(keeper_dies())return;t=cy;rage=bhp*2<bfull;by=88+(SIN(bt*2)>>(rage?3:4));if(t>=75&&t<156){if(bo<32)bo+=4;}else if(bo)bo-=4;if(t==78)effect(E_CHARGED);
 if(!t&&cn%3==1){bs=1;lanes_=2+rnd(4);say(LONG("THE WALL! FIND THE GAP","WALL! FIND THE GAP"),40);effect(E_WARN);}if(bs){if(bs==22)effect(E_CANNON);if(++bs>=75)bs=0;}
 ba+=bo>20?3:5+rage*2;bb+=2;tilt=SIN(bb);r=34+bo;if(clock_&1){k=bx+32;for(i=0,q=ba;i<BALLS;i++,q+=26){s8 z=smul7(COS(q),r);ox[i]=k+(z>>1);z=smul7(SIN(q),tilt);z=smul7(z,r);if(bo)z+=smul7(SIN(q),bo);oy[i]=by+z;oz[i]=smul7(SIN(q),COS(bb));}
  if(bs)for(i=0;i<BALLS;i++){s16 x=ox[i],y=oy[i],f;u8 w;k=i<lanes_?i:i+4;if(bs>65)x+=(75-bs)*12;else{f=bs>22?bx+32-(bs-22)*5:bx+32;w=bs<16?bs:16;x+=some(f-x,w,4);y+=some((k>12?230:8+k*13)-y,w,4);oz[i]=0;}ox[i]=x<0||x>255?255:x;oy[i]=y;}}
 if(!loop_t){ex=px;ey=py;ew=11;eh=14;if(near_ball(BALLS)!=255)die();}
 if(bx>VIEWW-42)return;if(!bs&&t<66){if(t==20||(level_&&t==50))bullet(bx,by,aimb(),44,1);if(rage&&!(t&7))bullet(bx,by,ba*3,40,1);}if(touch(18,30))die();
}
static void titan(void){
 u8 t,k;if(bx>VIEWW-38)bx-=2;if(dying)by+=1;if(keeper_dies())return;rage=bhp*2<bfull;t=cy;by=88+(SIN(bt)>>(rage?2:3));if(stop0&&!--stop0)heat0=0;if(stop1&&!--stop1)heat1=0;k=is_open();if(k){if(bo<32)bo+=4;}else if(bo)bo-=4;if(bx>VIEWW-38)return;
 if(t==40&&!(cn&1)&&!k){bs=1;say("THE TURBINES PULL!",40);effect(E_WARN);}if(bs){u8 f=(stop0==0)+(stop1==0);if(++bs>95||!f)bs=0;else if(bs>15){if(px<108-(160-VIEWW)&&!loop_t&&(f>1||bs&1)&&!blocked(px+1,py))px++;if(!(bs&3))fx(FLOW_,34+rnd(60),rnd(170),5,0);if(bs%(22-level_*4)==0)bullet(1,16+rnd(144),0,54,1);}}
 if(!k){if(t==30||t==75)bullet(bx-6,by+(t==75?20:-24),aim(bx-6,by),46,1);if(t==145&&!bs)beam_=45;}if(beam_){if(k&&beam_>16)beam_=0;else{if(--beam_==16)effect(E_CANNON);if(beam_<16&&beam_>2&&!loop_t&&dist(by,py)<10)die();}}
 if(!loop_t){if((s16)px-32>bx-42&&dist(by,py)<24)die();if((s16)px-32>bx-30&&(dist(by-38,py)<13||dist(by+38,py)<13))die();}
}
static const u8 MX[]={VIEWW-91,VIEWW-29,VIEWW-29,VIEWW-91},MY[]={24,24,152,152};
#define RINGS (7-pops)
static void dragon(void){
 u8 i,x=255,y=0,q;s16 a,b;if(keeper_dies())return;rage=pops>=4;if(bt<34)return;
 if(wait_){if(!--wait_){if(bs)bs=2;else{from_=to_;do to_=rnd(4);while(to_==from_);}path=0;effect(E_ROCKET);quake=3;}}
 else{path+=rage?2:1;if(path>100+RINGS*5){wait_=17;bs=0;if(++count_>=3){count_=0;bs=1;wait_=42;lanes_=py<50?50:py>126?126:py;say("THE DRAGON CHARGES!",36);effect(E_WARN);}}}
 if(path<=100&&!wait_){if(bs==2){a=VIEWW+14-(s16)path*2;if(a>-20){x=a<0?0:a;y=lanes_+(SIN(path*6)>>4);if(a<0)x=255;}}
  else{q=smooth[path>>1];a=MX[from_];b=MX[to_];a+=some(b-a,q,7);b=smul7(SIN(path+(path>>2)),MX[from_]==MX[to_]?(MX[from_]<VIEWW-60?22:50):24);a-=b;b=MY[from_];b+=some((s16)MY[to_]-MY[from_],q,7);if(MY[from_]==MY[to_])b+=MY[from_]<88?SIN(path+(path>>2))>>1:-(SIN(path+(path>>2))>>1);x=a<2?2:a;y=b;}}
 if(!wait_||wait_&1){trx[trn&63]=x;try_[trn&63]=y;trn++;if(trn>=192)trn-=64;}if(x!=255){i=(trn-4)&63;if(trx[i]!=255)face=dir(((s16)x-trx[i])*2,(s16)y-try_[i]);bx=x;by=y;jaw=(path&31)>12&&(path&31)<26;if(!bs&&path==24){q=aim(x,y);bullet(x,y,q,46,1);if(level_)bullet(x,y,q+12,46,1);effect(E_ROCKET);}}
 for(i=0,q=trn-1;i<BALLS;i++,q-=5){ox[i]=255;if(i<=RINGS&&trx[q&63]!=255){ox[i]=trx[q&63]+32;oy[i]=try_[q&63];}}if(!loop_t){ex=px;ey=py;ew=10;eh=14;if(near_ball(BALLS)!=255)die();}
}
static const u8 SX[]={VIEWW-87,VIEWW-57,VIEWW-27};
static void lantern(void){
 u8 t;s16 gx=(s16)px-32+68,gy=py;if(dying)by+=2;if(keeper_dies())return;rage=bhp*2<bfull;if(gx<VIEWW-87)gx=VIEWW-87;if(gx>VIEWW-26)gx=VIEWW-26;if(gy<56)gy=56;if(gy>108)gy=108;if(!wait_){if(bx>gx+1)bx-=bx>VIEWW-10?2:1;else if(bx<gx-1)bx++;}else if(!--wait_)effect(E_CHARGED);if(by<gy)by++;else if(by>gy)by--;
 if(bt<75)return;t=cy;burn=0;if(t==5){do lanes_=rnd(3);while(lanes_==count_);count_=lanes_;if(pops<2)say(LONG("LURE IT OVER THE FIRE!","LURE IT OVER THE FIRE"),36);}if(t>5&&t<55)burn=1;if(t>=55&&t<79){burn=2;if(t==55){effect(E_BIG);quake=5;}if(!loop_t&&sdist(SX[count_]+32,px)<10)die();if(!wait_&&sdist(SX[count_],bx)<15){wait_=190-level_*30;pops++;boom(bx+32,by,3);say("THE SHELL IS BROKEN!",30);points(50);}}
 if(!t&&cn%3==2){bs=1;say("LIGHTS OUT!",30);effect(E_WARN);look(8+mission);}if(bs){if(++bs>115){bs=0;look(mission);}else if(bs==25||bs==48||(level_&&bs==70))foe(DRONE_,VIEWW+4,34+rnd(100),0);}
 jaw=t>85&&t<118;if(!wait_&&(t==95||(level_&&t==103)))bullet(bx-17,by-30,aim(bx-17,by-30),48,1);if(touch(21,28))die();
}
#define LANE(i) (18+(i)*35)
static void last(void){
 u8 i,n;if(keeper_dies())return;rage=pops==2;if(wait_){bs=0;wait_--;if(wait_>30&&!(wait_&7))boom(bx+32+rnd(40)-20,by+rnd(50)-25,0);if(pops==1&&wait_==30){bx=VIEWW+36;by=88;say("WARNING! THE CORE",40);effect(E_WARN);}if(pops==1&&wait_<30&&bx>VIEWW-44){bx-=2;wait_=2;}if(!wait_)path=0;return;}
 if(!bs){if(cy==20&&cn&1){bs=1;lanes_=0;for(n=level_?3:2;n;){i=rnd(5);if(!(lanes_>>i&1)){lanes_|=1<<i;n--;}}say("FIND A SAFE LANE!",30);effect(E_CHARGED);}}
 else{if(++bs==35){effect(E_CANNON);quake=5;}if(bs>=35&&bs<50&&!loop_t)for(i=0;i<5;i++)if(lanes_>>i&1&&dist(py,LANE(i))<14)die();if(bs>=55)bs=0;}
 if(++path>=(pops==0?145:pops==1?170:105))path=0;
 if(pops==0){if(bx>VIEWW-37)bx-=2;ba+=path<65?2:1;by=88+smul7(SIN(ba),46);if(!bs){if(path<65){if(path%(20-level_*3)==10)bullet(bx-20,by,aim(bx-20,by),50,1);}else if(path==85)bullet(bx-5,by-22,176,44,2);}}
 else if(pops==1){by=88+(SIN(bt*2)>>3);n=dir(((s16)px-32-bx)*2,(s16)py-by);if(path<75){if(bo)bo-=2;stop0+=3;stop1-=2;}else{if(bo<44)bo+=2;i=n-stop0;stop0+=i>=128?(i<252?-4:0):i>4?4:0;i=n-stop1;stop1+=i>=128?(i<252?-4:0):i>4?4:0;}if(!bs&&path<70&&!(path&(level_==2?3:7)))bullet(bx,by,path*11,42,1);}
 else{ba+=2;bx=VIEWW-47+smul7(COS(ba),21);by=88+smul7(SIN(ba*2),40);if(!bs){if(path==76)for(i=0;i<6;i++)bullet(bx,by,i*43,42,1);if(path%35==15)bullet(bx,by,aimb(),48,1);}}
 if(touch(pops==1?33:21,pops==1?58:pops?28:20))die();
}
static void next_life(void){pops++;wait_=pops==1?70:45;bo=path=0;quake=10;boom(bx+32,by,4);points(200);say(pops==1?"SUB-86 IS DOWN!":"THE LAST STAND",36);}
static void strike(u8 d){bh=3;points(1);if(mission==4&&pops<2){s16 f=bfull/3*(2-pops);if(bhp<=f+d){bhp=f;next_life();return;}}if(mission==2&&pops<4){if(ring_hp<=d){boom(bx+32,by,1);pops++;points(50);quake=5;say(pops==4?"NOW THE HEAD!":"RING BROKEN!",26);glow_=pops>=4?0:1+rnd(RINGS-1);ring_hp=10+level_*4;}else ring_hp-=d;}if(bhp<=d){bhp=0;dying=1;music(255);effect(E_BIG);}else bhp-=d;}
/* a shot at the keeper: 0 flies on, 1 stopped, 2 hurts, 3 a turbine */
static u8 keeper_hit(u8 i){u8 x=X[i],y=Y[i],n,a,r;s16 dx,dy;if(dying)return 0;
 switch(mission){
 case 0:ew=6;eh=11;n=near_ball(BALLS);if(n!=255&&oz[n]<20)return 1;return sdist(bx+32,x)<13&&dist(by,y)<25?is_open()?2:1:0;
 case 1:dx=(s16)x-32-bx;if(dx>-27&&dx<-8){if(dist(by-38,y)<14){if(stop0)return 1;heat0+=K[i]==X_BOMB?20:HP[i];if(heat0>=20+level_*8){stop0=250-level_*25;boom(x,y,1);say(stop1?"THE BOW IS OPEN!":"TURBINE DOWN!",30);}return 3;}if(dist(by+38,y)<14){if(stop1)return 1;heat1+=K[i]==X_BOMB?20:HP[i];if(heat1>=20+level_*8){stop1=250-level_*25;boom(x,y,1);say(stop0?"THE BOW IS OPEN!":"TURBINE DOWN!",30);}return 3;}}return dx>-42&&dist(by,y)<18?is_open()?2:1:0;
 case 2:if(wait_)return 0;ew=8;eh=14;n=near_ball(BALLS);return n==255?0:n==glow_&&(n||pops>=4)?2:1;
 case 3:return sdist(bx+32,x)<18&&dist(by,y)<25?wait_?2:1:0;
 default:if(wait_)return 0;if(pops==0)return sdist(bx+32,x)<20&&dist(by,y)<19?is_open()?2:1:0;dx=(s16)x-32-bx;dy=(s16)y-by;if(sdist(bx+32,x)>33||dist(by,y)>66)return 0;if(pops==1){a=dir(dx*2,dy);r=dx<0?-dx*2:dx*2;n=dy<0?-dy:dy;r=r>n?r+(n>>1)-(n>>3):n+(r>>1)-(r>>3);if(r>31&&r<46){a-=stop0;if(a>42&&a<214)return 1;}if(r>47&&r<62){a-=stop1;if(a>42&&a<214)return 1;}if(r>26)return 0;}return sdist(bx+32,x)<13&&dist(by,y)<26?is_open()?2:1:0;}}
static const char *const WARN_[]={"WARNING! THE PEARL","WARNING! TITAN","WARNING! THE DRAGON","WARNING! LANTERN",LONG("SUB-86: NOT WITHOUT ME!","SUB-86: NOT SO FAST!")};
static void boss_begin(void){u8 i;bon=1;bx=VIEWW+40;by=88;bt=cn=0;cy=mission==3?50:0;pod_=220;bh=bo=bs=pops=wait_=dying=ba=bb=path=jaw=count_=stop0=stop1=heat0=heat1=beam_=burn=0;bfull=bhp=mission==2?4*(10+level_*4)+24+level_*8:mission==3?100+level_*40:mission==4?(50+level_*20)*3:44+level_*16;from_=3;to_=0;trn=64;for(i=0;i<64;i++)trx[i]=255;for(i=0;i<BALLS;i++)ox[i]=255;if(mission==2){bx=VIEWW-45;glow_=1+rnd(5);ring_hp=10+level_*4;wait_=34;}if(mission==4)stop1=128;for(i=0;i<NOFOE;i++)if(K[i]<=POD_)K[i]=0;music(M_BOSS);say(WARN_[mission],50);effect(E_WARN);dirty=2;}
/* ---- what comes */
static void seen(u8 v,u8 k){bullet((s16)ex-32,ey,aim((s16)ex-32,ey),v,k);}
static void enemy(u8 i){
 u8 t=T[i]++,k=K[i],v,a;ex=X[i];ey=Y[i];if(HIT[i])HIT[i]--;
 if(k==MINE_||k==TURRET_||k==TOWER_||k==GATE_||k==CRAB_||k==JELLY_){if(ex<3){K[i]=0;return;}ex-=moved;}
 switch(k){
 case DART_:ex-=2;ey+=SIN(t*7+64)>>5;if(t==20&&rnd(5)<level_)seen(46,1);break;
 case MINE_:if(!(t&3))ey+=t&32?1:-1;break;
 case JELLY_:if(t&1)ex--;ey+=SIN(t*3+64)>>6;break;
 case TURRET_:if(t%(85-level_*20)==25&&ex<EDGE)seen(48,1);break;
 case CRAB_:if(t&1)ex+=t&32?1:-1;if(t%60==30)seen(44,1);break;
 case DRONE_:ex-=t&1?2:1;if(ey<(u8)(py-2))ey++;else if(ey>(u8)(py+2))ey--;break;
 case MANTA_:if(t<42||t>200)ex-=2;ey+=SIN(t*3+64)>>6;if(t%70==35){a=aim((s16)ex-32,ey);bullet(pxi(i),ey,a,46,1);if(level_)bullet(pxi(i),ey,a+12,46,1);}if(t==255)T[i]=200;break;
 case RIVAL_:if(ex>EDGE-36&&t<220)ex-=2;else if(t>=220)ex+=2;if(ey<(u8)(py-4))ey+=2;else if(ey>(u8)(py+4))ey-=2;if(t%36==20)bullet((s16)ex-44,ey,128,70,1);if(t==255)T[i]=240;break;
 case TOWER_:v=A[i]&7;if(ex>=EDGE||ex<44)break;t&=127;if(v==0){if(t==30||t==90||(level_&&t==36))bullet((s16)ex-40,ey,aimi(i),50,1);}else if(v==1){if(t==60)effect(E_CANNON);if(t>=60&&t<74&&px<ex&&dist(py,ey)<8&&!loop_t)die();}else if(t==36||(level_&&v==2&&t==90)){bullet(pxi(i),ey-6,192,40,2);}break;
 case POD_:ex--;ey+=SIN(t*4+64)>>6;break;
 case CAPSULE_:if(t&1)ex--;if((t&31)==31)do A[i]=A[i]==LETTERS-1?0:A[i]+1;while(!offered(A[i]));if(!dead&&dist(ex,px)<15&&dist(ey,py)<19){take(A[i]);K[i]=0;return;}break;
 case GATE_:if(!HIT[i]&&HP[i]==255&&!dead&&dist(ex,px)<6&&dist(ey,py)<28){HP[i]=254;boost=35;points(50);say("GATE! SPEED BONUS",26);effect(E_PICK);}break;}
 X[i]=ex;Y[i]=ey;if(ex<10||ex>250){K[i]=0;return;}
 if(k<=POD_&&!dead&&!loop_t){v=k==TOWER_?ey+18:ey;if(dist(ex,px)<(u8)(WID[k]+5)&&dist(v,py)<(k==TOWER_?30:HIG[k])){if(!safe&&k!=RIVAL_)hurt(i,12);die();}}
}
static void spawn(void){
 u8 i;while((ev[0]&ev[1])!=255&&(ev[0]|ev[1]<<8)<=camc+COLS+1){u8 k=ev[3];s16 x=((s16)((ev[0]|ev[1]<<8)-camc)<<3)-camp;if(k==TURRET_||k>=RIVAL_||k==CRAB_){i=foe(k,x,ev[2],ev[4]);if(k==RIVAL_)say("RIVAL SUB-86!",36);}else for(i=0;i<6;i++)if(!waves[i].n){waves[i].y=ev[2];waves[i].kind=k;waves[i].n=ev[4];waves[i].mate=ev[5];waves[i].t=waves[i].k=0;squad++;break;}ev+=6;}
 for(i=0;i<6;i++)if(waves[i].n){if(waves[i].t){waves[i].t--;continue;}{u8 k=waves[i].k++%3==2?waves[i].mate:waves[i].kind,y=waves[i].y;if(k!=DART_&&k!=DRONE_)y+=waves[i].k&1?-20:22;if(foe(k,VIEWW+8,y,squad)!=255||k){waves[i].n--;waves[i].t=waves[i].kind==DART_?7:waves[i].kind==DRONE_?10:waves[i].kind==MINE_?18:22;}}}
}
static void shots(void){
 u8 i,j,k,d,w,h,r;for(i=SHOT0;i<SHOT1;i++)if((k=K[i])){ex=X[i];ey=Y[i];
  if(k==X_BOMB){s16 v=(VY[i]<<8|VYF[i])+110;VY[i]=v>>8;VYF[i]=v;if(ey>172&&ey<200){blast(ex,170);K[i]=0;continue;}}
  else if(k==X_ROCKET){if(VX[i]<6)VX[i]=T[i]>3?4:VX[i];if(lv[T_]>1){d=255;w=255;for(j=0;j<NOFOE;j++)if(K[j]&&K[j]<=POD_&&X[j]>ex&&(h=dist(Y[j],ey))<d){d=h;w=Y[j];}if(bon&&w==255)w=by;if(w!=255)VY[i]=w>(u8)(ey+4)?3:(u8)(w+4)<ey?-3:0;VYF[i]=0;}}
  if(++T[i]>60||ex>EDGE+4||ex<30){K[i]=0;continue;}
  if(ey>200)continue;if(rock_at(ex,ey)){if(k==X_BOMB){blast(ex,ey);K[i]=0;continue;}if(k==X_BOUNCE&&A[i]){A[i]--;X[i]=ex-=VX[i];if(!rock_at(ex,ey)){VX[i]=~VX[i];VXF[i]=~VXF[i];}else{VY[i]=~VY[i];VYF[i]=~VYF[i];}Y[i]=ey+VY[i]*2;continue;}if(k!=X_BIG){fx(SPARK_,ex,ey,0,0);K[i]=0;continue;}}
  if(((i^clock_)&1)&&k!=X_BOMB)continue;w=k==X_LASER?lv[L_]*5:k>=X_CHARGE&&k<=X_BIG?7:3;h=k==X_BIG?8:k==X_CHARGE?5:2;
  ew=w;eh=h;for(ej=0;;ej=j+1){u8 f;if(ej>=NOFOE||(j=hit_foe())==255)break;f=K[j];
   if(k==X_BOMB){blast(ex,ey);K[i]=0;break;}if(f==TOWER_&&covered(j)){effect(E_TING);fx(SPARK_,ex,ey,0,0);K[i]=0;break;}if(k==X_LASER||k==X_BIG){if(!HIT[j])hurt(j,HP[i]+1);}else{hurt(j,HP[i]);fx(SPARK_,ex,ey,0,0);K[i]=0;break;}}
  if(K[i]&&bon&&(r=keeper_hit(i))){if(r==2){if(!bh||k!=X_LASER)strike(k==X_BOMB?16:HP[i]);}else if(r==1&&!(clock_&3))effect(E_TING);fx(SPARK_,ex,ey,-1,0);if(k!=X_LASER||r==1)K[i]=0;}}
}
static void bullets(void){u8 i,j,a;for(i=SHOT1;i<BUL1;i++)if(K[i]){if(++T[i]>(K[i]==2?80:60)||X[i]<32||X[i]>EDGE){K[i]=0;continue;}if(K[i]==2&&T[i]>8&&!(T[i]&3)){a=aimi(i)-A[i];A[i]+=a<128?(a>10?10:a):(a<246?-10:a);go(i,A[i],46);}if(T[i]>4&&Y[i]<176&&rock_at(X[i],Y[i])){K[i]=0;continue;}if(!dead&&!loop_t&&dist(X[i],px)<5&&dist(Y[i],py)<5){K[i]=0;die();continue;}if(K[i]==2)for(j=SHOT0;j<SHOT1;j++)if(K[j]&&dist(X[j],X[i])<7&&dist(Y[j],Y[i])<9){boom(X[i],Y[i],0);K[i]=K[j]=0;points(3);break;}}}
static void nova_step(void){u8 i,r;if(!nova_t)return;r=nova_t*14;for(i=0;i<NOFOE;i++)if(K[i]&&K[i]<=POD_&&dist(X[i],px)<=(r>>1)&&!HIT[i]&&!covered(i))hurt(i,14+nova*8);for(i=SHOT1;i<BUL1;i++)if(K[i]&&dist(X[i],px)<(r>>1))K[i]=0;if(bon&&!bh&&is_open()&&sdist(bx+32,px)<(r>>1))strike(6+nova*5);if(++nova_t>16)nova_t=0;}
/* the sea goes to the left */
static void advance(void){u16 v;while((sp_[0]&sp_[1])!=255&&(sp_[0]|sp_[1]<<8)<=camc){rate_=sp_[2];sp_+=3;}v=(u16)rate_<<1;moved=0;if(bon||state!=PLAY||camc>=ends[mission])return;if(boost){boost--;v<<=1;}v+=camf;camf=v;moved=v>>8;camp+=moved;if((far_+=moved)>=TOWN_W*4)far_-=TOWN_W*4;if(camp>7){camp-=8;camc++;if(++rs_==RING_)rs_=0;}}
static void step(u8 s){
 u8 i;clock_++;if(msg_t)msg_t--;if(quake)quake--;if(bh)bh--;advance();nova_step();if(state==PLAY){boat(s);spawn();if(camc>=ends[mission]&&!bon&&state==PLAY)boss_begin();}
 if(bon){bt++;if(++cy==PERIOD[mission]){cy=0;cn++;}if(!--pod_){pod_=250;foe(POD_,VIEWW+4,rnd(2)?30:140,0);}switch(mission){case 0:pearl();break;case 1:titan();break;case 2:dragon();break;case 3:lantern();break;default:last();}}
 for(i=0;i<NOFOE;i++)if(K[i])enemy(i);fly();shots();bullets();for(i=BUL1;i<ALL;i++)if(K[i]&&++T[i]>(K[i]==BOOM_?14:K[i]==SPARK_?4:K[i]==FLOW_?12:22))K[i]=0;
}
/* ---- the picture */
static void water(void){
#ifdef BANDS
 u8 i,y=0,n;const u8 *p=bands_+(mission<<3);if(bon&&mission==3&&bs>12){rect(0,0,VIEWW,SEA,0);return;}for(i=0;i<8;i=n,y=n*22){for(n=i+1;n<8&&p[n]==p[i];n++);rect(0,y,VIEWW,(n-i)*22,p[i]);}
#else
 rect(0,0,VIEWW,SEA,0);
#endif
}
static void bar(u8 x,u8 y,u8 w,u8 h,u8 m){rect(x,y,w,h,m);}
static void fire(s16 x,u8 how){u8 y;if(how==1){if(clock_&2)rect(x,20,1,150,C_FIRE);rect(x-5,166,10,10,clock_&2?C_FIRE:C_GOLD);return;}if(how==2)for(y=0;y<SEA;y+=16){s8 w=7+(SIN(clock_*30+y*5)>>5);rect(x-w,y,w*2,16,C_FIRE);rect(x-(w>>1),y,w,16,C_LIGHT);}}
static const u8 GL[]={0,1,2,1},NAMES_[]="PSLBRTDHVN";
static void foe_picture(u8 i){
 s16 x=(s16)X[i]-32;u8 y=Y[i],t=T[i],k=K[i],a;char c[2];switch(k){
 case DART_:body(M_DART,P_DART+(t>>1&3),x,y);break;case MINE_:sprite(S_MINE0+(t>>3&1),x,y);break;case JELLY_:sprite(S_JELLY0+GL[t>>2&3],x,y);break;
 case TURRET_:body(M_BARREL,P_TURN+(((u8)(aim(x,y)+8))>>4),x,y);body(M_TURRET,A[i]?P_TURN+8:P_TURN,x,y);break;case DRONE_:body(M_DRONE,P_DRONE+(t&3),x,y);break;case MANTA_:body(M_MANTA,P_MANTA+(t>>2&3),x,y);break;case CRAB_:body(M_CRAB,P_CRAB+(t>>2&1),x,y);break;
 case RIVAL_:body(M_SUB,P_RIVAL+(Y[i]+4<py?0:Y[i]>py+4?2:1),x,y);break;case POD_:body(M_DRONE,P_DRONE+(t>>1&3),x,y);
 case CAPSULE_:sprite(S_CAPSULE,x,y);if(k==CAPSULE_&&x>4){c[0]=NAMES_[A[i]];c[1]=0;text(x-2,CY(y)-CH(7),c,1);}break;case GATE_:sprite(S_GATE_BACK,x,y);break;
 case TOWER_:body(M_MAST,P_TURN,x,y+46);a=((u8)(aim(x,y)+8))>>4;body(M_HEAD,P_TURN+a,x,y);if((A[i]&7)>2&&(covered(i)||t&2)){rect(x-10,y-22,20,3,C_LIGHT);rect(x-11,y-20,2,34,C_LIGHT);rect(x+9,y-20,2,34,C_LIGHT);}if((A[i]&7)==1){a=t&127;if(a>=30&&a<60&&a&2)rect(0,y,x,1,C_FIRE);if(a>=60&&a<74){rect(0,y-4,x-6,8,C_FIRE);rect(0,y-2,x-6,4,C_LIGHT);}}break;}
}
static void ball(u8 i){sprite(dying||(rage&&!(i&1))?S_HOT1+(oz[i]<0):S_ORB1+(oz[i]<0),(s16)ox[i]-32,oy[i]);}
#ifdef ATARI
#pragma code-name(push,"MID")
#endif
static void keeper_picture(void){
 u8 i,a,q,h=bh&1||bh>2;switch(mission){
 case 0:for(i=0;i<BALLS;i++)if(oz[i]>=0&&oy[i]<SEA)ball(i);sprite(is_open()?h?S_CORE_HURT:S_CORE_OPEN:S_CORE_SHUT,bx,by);for(i=0;i<BALLS;i++)if(oz[i]<0&&oy[i]<SEA)ball(i);break;
 case 1:q=P_SHIP+(bt>>4&1);body(M_NACELLE,q,bx-17,by+38);if(!stop1)body(M_BLADES,P_BLADE+(bt&3),bx-17,by+38);if(is_open()||dying)sprite(h?S_ORB4:S_HOT3,bx-30,by);body(M_HULL,q,bx,by);if(bo<30&&!dying)body(M_DOOR,q,bx-(bo>>2),by);else sprite(h?S_ORB4:S_HOT3,bx-33,by);body(M_NACELLE,q,bx-17,by-38);if(!stop0)body(M_BLADES,P_BLADE+(bt&3),bx-17,by-38);
  if(heat0>8&&!stop0)sprite(S_GLOW1,bx-25,by-38);if(heat1>8&&!stop1)sprite(S_GLOW1,bx-25,by+38);if(beam_){if(beam_<16){rect(0,by-6,bx-32,12,C_FIRE);rect(0,by-3,bx-32,6,C_LIGHT);}else if(beam_&2)rect(0,by,bx-32,1,C_GOLD);}break;
 case 2:for(i=RINGS;i;i--)if(swims(i)){a=ox[i]-32;q=oy[i];sprite(i==glow_&&pops<4?h?S_ORB4:S_HOT3:i>RINGS-2?S_SCALE3:S_SCALE1,a,q);if(i==glow_&&clock_&4)spr(S_GLOW1);}
  if((swims(0)&&!wait_)||dying){a=face+8;q=P_TURN;i=a+(jaw?24:0);if(face>=64&&face<192){q=P_LEFT;i=a-(jaw?24:0);}body(M_JAW,q+(i>>4),bx,by);pose_=q+(a>>4);model(M_SKULL);if(rage&&clock_&2)sprite(S_GLOW1,bx,by);}
  if(bs==1&&!dying){if(wait_&2)rect(0,lanes_,VIEWW,2,C_GOLD);for(i=0;i<3;i++)sprite(S_ROCKET0,VIEWW-12-i*14,lanes_);}for(i=0;i<4;i++)body(M_PIPE,P_TURN+(i<2?8:0),MX[i],i<2?MY[i]-12:MY[i]+12);break;
 case 3:if(burn&&!dying)fire(SX[count_],burn);body(M_CHIN,P_CHIN+jaw,bx+1,by+13);body(M_FISH,P_FISH+(bt>>3&1),bx,by);i=bx-23;rect(bx-22,by-34,14,2,C_METAL);rect(bx-9,by-34,1,12,C_METAL);if(clock_&2&&!wait_)sprite(S_GLOW1,bx-23,by-32);sprite(wait_?S_ORB1:S_HOT1,bx-23,by-32);if(wait_){if(h)sprite(S_GLOW1,bx-6,by);bar(bx-10,by-40,wait_>>3,2,C_FIRE);}break;
 default:if(bs&&!wait_)for(i=0;i<5;i++)if(lanes_>>i&1){a=LANE(i);if(bs<35){if(bs&2||bs>25)rect(0,a,VIEWW,2,bs>25?C_GOLD:C_FIRE);}else if(bs<50){rect(0,a-9,VIEWW,18,C_FIRE);rect(0,a-6,VIEWW,12,bs&1?C_LIGHT:C_GOLD);}}
  if(pops==0||(pops==1&&wait_>30)){body(M_SUB,P_BIG+(COS(ba)>40?1:COS(ba)<-40?2:0),bx,by);if(!is_open()){rect(bx-27,by-2,2,4,C_LIGHT);sprite(S_GLOW1,bx-24,by);}else if(clock_&2)sprite(S_GLOW1,bx-15,by-10);}
  else{if(pops==1)for(i=0;i<4;i++){body(M_ARC,P_RING1+(((u8)(stop1+64+i*43)*3+16)>>5),bx,by);body(M_ARC,P_RING0+(((u8)(stop0+64+i*43)*3+16)>>5),bx,by);}sprite(dying||is_open()?h?S_CORE_HURT:S_CORE_OPEN:S_CORE_SHUT,bx,by);}}
}
#ifdef ATARI
#pragma code-name(pop)
#endif
static void hull(void){ /* the boat: sprites of the machine or a model */
 u8 n=lean<2?0:lean<4?1:lean<5?2:lean<7?3:4;if(loop_t)n=5+((u8)(loop_t*13)>>4);if(dead||state==OVER||(safe&1&&!loop_t))n=255;
#ifdef SPRITES
 boat_x=px;boat_y=py;boat_n=n;boat_c=(boost?2:0)|(shield&&clock_&4?1:0)|(state==PLAY&&charge>=70?4:0);
#else
 if(n!=255){rect((s16)px-44-(clock_&1)*2-(boost?4:0),py-1,4+(boost?4:0),4,clock_&1?C_GOLD:C_FIRE);body(M_SUB,n<5?P_SUB+n:P_LOOP+n-5,(s16)px-32,py);if(shield&&clock_&4)rect((s16)px-42,py+16,20,2,C_BEAM);}
#endif
 if(n==255)return;for(n=0;n<helpers;n++){u8 a=clock_*5+(n<<7);sprite(S_HELPER,(s16)px-32+(COS(a)>>4),py+(SIN(a)>>3)+(SIN(a)>>4));}if(charge>8&&(charge<70||clock_&1))sprite(charge<40?S_GLOW0:S_GLOW1,(s16)px-20,py);
}
static void panel(void){ /* only what changed; the canvas remembers the rest */
 static const char l[]="PSLBRT";u8 i,x;char c[3];if(dirty){dirty--;ready();put(3);put(9);putw(0);putw(CY(SEA));putw(VIEWW);putw(PANEL_H);put(128);text(0,PANEL_Y,digits(score,5),0);c[2]=0;c[0]=c[1]=0;c[0]='0'+lives;text(34,PANEL_Y,c,1);for(i=0,x=44;i<6;i++)if(lv[i]){c[0]=l[i];c[1]='0'+lv[i];text(x,PANEL_Y,c,i==gun);x+=14;}if(nova&&x<VIEWW-20)text(x,PANEL_Y,"N",1);shown_=0;}
#ifdef BANDS
 if(charge>8){rect(4,8,28,8,C_METAL);rect(6,10,charge>>2,4,charge>=70?C_FIRE:C_LIGHT);}
#else
 if(shown_!=charge+1){shown_=charge+1;rect(VIEWW-14,SEA+PANEL_B,14,8,C_METAL);rect(VIEWW-13,SEA+PANEL_B+2,charge>>3,4,charge>=70?C_FIRE:C_LIGHT);}
#endif
}
static void picture(void){
 u8 i,k;s16 x;ready();put(0x27);put(4);put(-52);put(-96);put(-62);put(1);ready();put(0x21);put(8);putw(VIEWW/2);putw(CY(88)+(quake&1));putw(256);putw(256);water();if(!(bon&&mission==3&&bs>12))layer(A_TOWN+mission,TOWN_Y,TOWN_H,far_>>2,4);
 for(i=0;i<NOFOE;i++)if(K[i]==TOWER_||K[i]==GATE_)foe_picture(i);{const u8 *q=st_;if(mission==3)while((q[0]&q[1])!=255){x=(s16)((q[0]|q[1]<<8)-camc)*8-camp+(q[2]>>1);if(x>VIEWW)break;if(x>-10)fire(x,vent(q[0]));q+=4;}}
 layer(A_RING,0,CY(SEA),((u16)rs_<<3)+camp,4);
 k=(u8)(camc+(camc>>8)*3);for(i=0;i<=COLS;i++,k++){u8 d=decor[k&63];if(d){u8 s=rs_+i;if(s>=RING_)s-=RING_;if(bot_[s]<SEA-10&&!(cell_[20*32+s]&2))sprite(d,(s16)((u16)i<<3)-camp+4,bot_[s]-sprite_lift[d]);}}
 for(i=0;i<NOFOE;i++)if(K[i]&&K[i]!=TOWER_&&K[i]!=GATE_)foe_picture(i);if(bon)keeper_picture();
 for(i=SHOT0;i<SHOT1;i++)if((k=K[i])){x=(s16)X[i]-32;if(k==X_LASER){u8 w=lv[L_]*5;rect(x-w,Y[i]-2,w*2,4,C_BEAM);rect(x-w+2,Y[i]-1,w*2-4,2,C_LIGHT);}else sprite(shot_sprite[k],x,Y[i]);}
 hull();for(i=0;i<NOFOE;i++)if(K[i]==GATE_)sprite(S_GATE_FRONT,(s16)X[i]-32,Y[i]);
 for(i=BUL1;i<ALL;i++)if((k=K[i])){x=(s16)X[i]-32;if(k==BOOM_)sprite(S_BOOM0+T[i]/3,x,Y[i]);else if(k==SPARK_)sprite(S_SPARK0+(T[i]>2),x,Y[i]);else if(k==BUBBLE_)sprite(S_BUBBLE1,x,Y[i]);else rect(x,Y[i],7,1,C_LIGHT);}
 for(i=SHOT1;i<BUL1;i++)if(K[i])sprite(K[i]==2?S_ROCKET0:S_BULLET0+(T[i]>>1&1),(s16)X[i]-32,Y[i]);
 if(nova_t){k=nova_t*14;x=(s16)px-32;i=k>>1;rect(x-i,0,3,SEA,C_BEAM);rect(x+i,0,3,SEA,C_BEAM);if(i>6){rect(x-i+5,0,2,SEA,C_GOLD);rect(x+i-4,0,2,SEA,C_GOLD);}}
 if(bon&&!dying){rect(VIEWW/2-41,4,82,6,C_DARK);rect(VIEWW/2-40,5,(u8)((bhp*20/(bfull>>2))),4,is_open()?C_GOLD:C_FIRE);}
 if(state==OVER)centre(80,"GAME OVER",1);else if(state==CLEARED){centre(60,"MISSION COMPLETE",1);if(clock_>40)centre(80,digits(score,5),0);if(clock_>90)centre(110,mission<4?mission_names[mission+1]:(const char*)"THE SEA IS FREE!",0);}else if(msg_t&&(msg_t>6||msg_t&1))centre(bon?18:28,msg_,0);
 
#ifdef BANDS
 if(bon||quake)dirty=1;
#else
 if((dying||bs||quake)&&!(clock_&12))dirty=1;
#endif
 panel();
}
static void probe(void){tell(0,state);tell(1,mission);tell(2,lives);tell(3,px);tell(4,py);tell(5,gun);tell(6,bon);tell(7,bhp>>1);tell(8,bon?is_open():0);tell(9,dead);tell(10,camc);tell(11,camc>>8);tell(12,score);tell(13,score>>8);tell(14,bs);tell(15,lanes_);tell(16,pops);tell(17,stop0);tell(18,stop1);tell(19,charge);tell(20,loop_t);tell(21,cheat_on);tell(22,cheat);tell(23,0x87);tell(24,wait_);tell(25,count_);tell(26,mission==2&&bon&&swims(glow_)?oy[glow_]:0);tell(27,by);tell(28,nova);tell(29,lv[0]);tell(30,shield);}
static u8 steps_(void){static u16 last_;static u8 rest;u16 now;u8 n;while(pending>1);do now=ticks;while(now==last_);n=now-last_;last_=now;if(n>12)n=12;rest+=n;n=rest>>1;rest&=1;return n>3?3:n;}
/* a place in the mission: the ring is filled before the picture opens */
#ifdef ATARI
#pragma code-name(push,"HIGH")
#endif
static void mission_begin(void){
 u8 i;look(16);boat_n=255;water();centre(70,"MISSION",1);{static char m[2];m[0]='1'+mission;m[1]=0;centre(84,m,1);}centre(104,mission_names[mission],0);dirty=2;panel();present(0);while(pending);
 for(i=0;i<ALL;i++)K[i]=0;for(i=0;i<6;i++)waves[i].n=0;for(i=0;i<3;i++)act[i].left=0;{u16 k;for(k=0;k<22*32;k++)cell_[k]=1;}
 ev=events[mission];sp_=speeds[mission];st_=streams_[mission];box_=boxes[mission];edge_new(&up_,ceils[mission]);edge_new(&dn_,floors[mission]);mc_=0;ms_=0;rs_=0;camc=0;camp=camf=0;far_=0;boost=nova_t=charge=loop_t=dead=quake=bon=bs=0;clock_=0;px=54;py=84;lean=4;safe=60;old_=255;state=PLAY;rate_=100;
 rock_set();for(i=0;i<RING_;i++){column_begin();while(ready_)column_rows(60);}say(mission_names[mission],70);music(M_MISSION+mission);look(mission);
}
#ifdef ATARI
#pragma code-name(pop)
#endif
static void new_game(void){u8 i;for(i=0;i<6;i++)lv[i]=0;lv[P_]=1;gun=P_;helpers=quick=nova=0;shield=2-level_;lives=4-level_;score=0;mission=from_mission;if(mission){lv[P_]=lv[S_]=2;lv[T_]=1;helpers=1;}if(mission>1){lv[B_]=2;lv[L_]=lv[R_]=1;quick=1;}if(mission>2){lv[P_]=lv[S_]=3;lv[T_]=lv[L_]=2;helpers=2;}if(CHEAT(3)){for(i=0;i<6;i++)lv[i]=4;helpers=shield=quick=nova=2;}mission_begin();}
/* ---- the title: three times up and three times down brings a line of cheats */
static const char *const levels[]={"EASY","NORMAL","HARD"},*const cheats[]={"CHEAT OFF","ENDLESS LIVES","IMMORTAL","ALL WEAPONS"},*const credits[]={"SUB-87 WINS THE RACE","CHAMPION OF THE DEEP",LONG("IDEA AND CAPTAIN: ZBYSO23","CAPTAIN: ZBYSO23"),LONG("CODE ART MUSIC: CLAUDE","CODE MUSIC: CLAUDE"),"THANK YOU FOR PLAYING","FIRE = MENU"};
static void sea_view(u8 m,u8 y){mission=m;water();
#ifdef BANDS
 rect(0,0,VIEWW,48,C_DARK);
#endif
 layer(A_TOWN+m,TOWN_Y+(CY(SEA)-TOWN_Y-TOWN_H),TOWN_H,clock_%TOWN_W,4);ready();put(0x27);put(4);put(-52);put(-96);put(-62);put(1);ready();put(0x21);put(8);putw(VIEWW/2);putw(CY(88));putw(256);putw(256);ready();put(9);put(6);put(A_LOGO);putw(4);putw(CY(8));put(4);(void)y;}
#ifdef ATARI
#pragma code-name(push,"HIGH")
#endif
#ifdef BANDS
#define LINES_(n,i) (168-(n)*16+(i)*16)
#else
#define LINES_(n,i) (172-(n)*13+(i)*13)
#endif
#ifdef BANDS                                                       /* no variables with a value on the Spectrum */
#define WHERE_ static char where[10];for(i=0;i<10;i++)where[i]="MISSION 1"[i];
#else
#define WHERE_ static char where[]="MISSION 1";
#endif
static void title(void){
 u8 at=0,row=0,e,s,n,i,items[4],most;WHERE_ state=TITLE;old_=255;boat_n=255;bon=0;clock_=0;music(M_TITLE);look(16);for(;;){
  n=steps_();clock_+=n;s=stick(0);e=s&~old_;old_=s;most=cheat_on?4:reached;if(from_mission>most)from_mission=0;n=0;items[n++]=0;if(most)items[n++]=1;items[n++]=2;if(cheat_on)items[n++]=3;
  if(e&15){seed_+=clock_*7;effect(E_SHOT);if(e==(row<3?UP:DOWN)){if(++row==6){row=0;cheat_on=1;at=3;effect(E_PICK);continue;}}else row=e==UP;}if(at>=n)at=n-1;if(e&UP)at=at?at-1:n-1;if(e&DOWN)at=at+1==n?0:at+1;
  if(e&(LEFT_|RIGHT_|FIRE)){i=e&LEFT_?1:0;if(!items[at]){if(e&FIRE){seed_+=ticks SOME_;return;}}else if(items[at]==1)from_mission=i?(from_mission?from_mission-1:most):from_mission==most?0:from_mission+1;else if(items[at]==2)level_=i?(level_?level_-1:2):level_==2?0:level_+1;else cheat=(cheat+(i?3:1))&3;}
  sea_view(0,0);body(M_SUB,P_SPIN+(clock_>>2&7),VIEWW/2+(SIN(clock_*2)>>4),92+(SIN(clock_*3)>>4));where[8]='1'+from_mission;for(i=0;i<n;i++)centre(LINES_(n,i),items[i]==0?(const char*)"START":items[i]==1?(const char*)where:items[i]==2?levels[level_]:cheats[cheat],at==i);
  if(dirty){dirty--;ready();put(3);put(9);putw(0);putw(CY(SEA));putw(VIEWW);putw(PANEL_H);put(128);text(VIEWW/2-54,PANEL_Y,"HOLD FIRE = CHARGE",0);}mission=0;probe();present(0);}
}
#ifdef ATARI
#pragma code-name(pop)
#endif
#ifdef __CC65__
#pragma code-name(push,"HIGH")
#endif
static void finale(void){u8 n,s,i;state=FINALE;old_=255;clock_=0;boat_n=255;music(M_VICTORY);look(16);for(i=0;i<ALL;i++)K[i]=0;msg_t=0;from_mission=0;for(;;){n=steps_();clock_+=n;msg_t+=n;s=stick(0);if(s&FIRE&&!(old_&FIRE)&&(msg_t>40||count_))return;old_=s;if(msg_t>75){msg_t=0;if(++count_>5)count_=1;}if(!(clock_&7)){fx(BOOM_,40+rnd(VIEWW-16),50+rnd(70),0,0);if(count_<3)effect(E_BOOM);}for(i=BUL1;i<ALL;i++)if(K[i]&&++T[i]>14)K[i]=0;
  sea_view(0,0);body(M_SUB,P_LOOP+(clock_>>2&15),(s16)(clock_*2%(VIEWW+40))-20,104);for(i=BUL1;i<ALL;i++)if(K[i])sprite(S_BOOM0+T[i]/3,(s16)X[i]-32,Y[i]);centre(136,credits[count_],1);centre(152,digits(score,5),0);state=FINALE;probe();present(0);}}
#ifdef __CC65__
#pragma code-name(pop)
#endif
void game(void){
 u8 n,s;level_=1;for(;;){dirty=2;title();new_game();while(state!=TITLE){n=steps_();s=state==PLAY?stick(0):0;while(n--)step(s);if(!ready_&&mc_<camc+RING_)column_begin();if(ready_)column_rows(mc_<camc+COLS+1?ROWS_NOW*2:ROWS_NOW);
   if(state==OVER&&clock_>110)state=TITLE;if(state==CLEARED&&clock_>180){if(mission<4){mission++;if(reached<mission)reached=mission;from_mission=mission;if(shield<2-level_)shield++;mission_begin();}else{count_=0;finale();state=TITLE;}continue;}if(state==TITLE)break;picture();probe();present(0);}}
}
