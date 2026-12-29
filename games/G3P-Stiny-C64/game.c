/* STINY for the ZX Spectrum, C64 and Atari XE with the G3P V1. The card keeps the bodies, every pose, the furniture that hides the fighters and the pictures
 * as ready packets; the processor sends one view and eleven pairs of CALLs for a fighter. Rules as on the Amiga, 25 steps in a second. GPL-3.0-only. */
#include "stiny.h"
#include "tables.h"
#define SIN(a) sine[(u8)(a)]
#define COS(a) sine[(u8)((a)+64)]
enum{IDLE,WALK,PUNCH,KICK,HEAVY,BLOCK,HIT,FALL,WIN};
/* places in 1/512 of 10 cm, angles in 1/256 of a turn, 0 away from the first wall, 64 to the right */
struct fighter{u16 x,z;u8 turn,hp,move,time,struck,wins,guard,think,plan,old;s8 vx,vz;};
static struct fighter F[2];static u8 PANEL[LINE*PANEL_H];
static u8 room,camera_now,since,far_now,to_other,two,front_far,dirty0,dirty1,steady,playing;static u16 seed;
static u8 rnd(u8 n){seed^=seed<<7;seed^=seed>>9;seed^=seed<<8;return ((u16)(u8)seed*n)>>8;}
/* ---- panel */
static void touch(u8 a,u8 b){if(a<dirty0)dirty0=a;if(b>dirty1)dirty1=b;}
static void wipe(u8 a,u8 b){touch(a,b);{u8 *p=PANEL+(u16)a*LINE;u16 n=(u16)(b-a)*LINE;while(n--)*p++=0;}}
static void text(u8 x,u8 y,const char *s,u8 c){ /* x in bytes, a letter takes three of them */
 u8 r,v;const u8 *g;u8 *q;c=INK(c);touch(y,y+7);for(;*s;s++,x+=3){g=font+(u16)(u8)(*s-32)*7;q=PANEL+(u16)y*LINE+x;for(r=0;r<7;r++){v=*g++;q[0]=(v&16?c<<4:0)|(v&8?c:0);q[1]=(v&4?c<<4:0)|(v&2?c:0);if(v&1)q[2]=c<<4;q+=LINE;}}
}
static void centre(u8 y,const char *s,u8 c){u8 n=0;const char *t=s;wipe(y,y+7);while(*t++)n+=3;text((WIDE/2-n)>>1,y,s,c);}
static void flush(void){while(dirty0<dirty1){ready();put(8);put(LINE+3);put(11);putw((u16)dirty0*LINE);putn(PANEL+(u16)dirty0*LINE,LINE);dirty0++;}dirty0=PANEL_H;dirty1=0;}
/* ---- packets */
static void rect(s16 x,u8 y,u8 w,u8 h,u8 m){put(3);put(9);putw(x);putw(y);putw(w);putw(h);put(m);}
static void blit(u8 id,u8 x,u8 y,u8 key){put(9);put(6);put(id);putw(x);putw(y);put(key);}
static void call(u8 id,u16 at,u16 n){put(0x26);put(5);put(id);putw(at);putw(n);}
/* ---- pictures of a room, one line one packet */
static u8 load_id,load_line,load_room,loaded;
static void load_begin(u8 r){load_room=r;load_id=load_line=0;loaded=0;}
static void load_some(u8 lines){
 while(lines--&&!loaded){
  if(load_id<3){if(!load_line){page(load_room*3+load_id);zopen(pictures[load_room*3+load_id]);}ready();put(8);put(3+LINE);put(load_id);putw((u16)load_line*LINE);putz(LINE);if(++load_line==72){load_line=0;load_id++;}}
  else{const u8 *p=lists[load_room];u16 at=0;u8 n=list_size[load_room];for(;n;n--,p+=5,at+=16){ready();put(8);put(19);put(3);putw(at);put(11);put(14);put(p[0]);putw(p[1]);putw(p[2]);putw(p[3]);putw(p[4]);putw(p[1]);putw(p[2]);put(255);}loaded=1;}
 }
}
/* ---- picture */
static void begin(void){while(pending>1);ready();}
static void finish(void){ready();if(dirty0<dirty1)flush();blit(11,0,72,255);}
static void present(void){put(15);put(0);sent();}
/* bars of health: a list of packets in the card, sent again only when something changes */
static u8 bar0,bar1,bar2;
static void bars(void){
 u8 w=BAR(F[0].hp),v=BAR(F[1].hp),k=F[0].wins*4+F[1].wins;if(w==bar0&&v==bar1&&k==bar2){call(12,0,110);return;}bar0=w;bar1=v;bar2=k;put(8);put(113);put(12);putw(0);rect(3,83,BAR(120)+2,5,1);rect(4,84,BAR(120),3,4);rect(4,84,w,3,w>18?2:1);rect(WIDE-5-BAR(120),83,BAR(120)+2,5,1);rect(WIDE-4-BAR(120),84,BAR(120),3,4);rect(WIDE-4-v,84,v,3,v>18?3:1);for(w=0;w<2;w++){rect(4+w*4,90,3,2,w<F[0].wins?1:5);rect(WIDE-7-w*4,90,3,2,w<F[1].wins?1:5);}
 ready();call(12,0,110);
}
/* ---- fighters */
static u8 finished(struct fighter *f){const struct movement *m=moves+f->move;return !m->loop&&f->time>=m->length;}
static u8 busy(struct fighter *f){return f->move==FALL||((f->move>=PUNCH&&f->move<=HEAVY)||f->move==HIT)&&!finished(f);}
static void start_move(struct fighter *f,u8 m){if(f->move==m&&moves[m].loop)return;f->move=m;f->time=0;f->struck=0;}
static s16 T[2][3];
static void place_of(u8 i){view_t=T[i];view_x=F[i].x;view_z=F[i].z;view_m=cameras[room*3+camera_now].t;send_place();}
static void draw(u8 i){
 struct fighter *f=F+i;const struct movement *m=moves+f->move;u8 n,k,t=f->time;const struct camera *c=cameras+room*3+camera_now;if(T[i][2]<700)return;
 k=m->length;if(t>=k)t=k-1;n=t;t=m->from;k=m->ticks;while(n>=k){n-=k;t++;}n=sequence[t]; /* k: sdcc 4.2 moves the pointer m in every turn of the loop */
 view_c=COS(f->turn);view_s=SIN(f->turn);view_r=c->r;view_t=T[i];send_view();call(8,0,SHADOW);
 bones_order=(i?order1:order0)+times48[n]+((u8)(c->yaw-f->turn+16)>>5)*6;bones_part=part_at[i];bones_at=times286[n];bones_id=4+i;ready();send_bones();
}
static void furniture(u8 i){
 u8 c=room*3+camera_now,k=cover_from[c],e=cover_from[c+1],x=F[i].x>>8,z=F[i].z>>8,s;
 for(;k!=e;k++){s=cover_side[k];if(s&1&&x<cover_x0[k])continue;if(s&2&&x>cover_x1[k])continue;if(s&4&&z<cover_z0[k])continue;if(s&8&&z>cover_z1[k])continue;call(3,cover_at[k],cover_size[k]);}
}
static void probe(u8 l){tell(0,room);tell(1,camera_now);tell(2,F[0].hp);tell(3,F[1].hp);tell(4,F[0].move);tell(5,F[1].move);tell(6,F[0].wins);tell(7,F[1].wins);tell(8,l);tell(9,to_other);tell(10,(F[1].x-F[0].x)>>8);tell(11,(F[1].z-F[0].z)>>8);}
static void draw_scene(u8 title){
 u8 a;const struct camera *c=cameras+room*3+camera_now;begin();blit(camera_now,0,0,255);place_of(0);place_of(1);a=T[0][2]>=T[1][2]?0:1;put(0x27);put(4);putn((const u8*)c->light,4);
 draw(a);furniture(a);ready();a^=1;draw(a);furniture(a);ready();if(title==1)blit(10,WIDE/2-56,20,4);finish();if(!title)bars();present();probe(title);if(shown_camera!=room*3+camera_now)colours(room*3+camera_now);
}
/* cameras: the floor in fields of 40 x 40 cm knows how well every camera sees it, 0 is the best */
static u8 cost(u8 c){u8 i,s=0,v;u16 at;const u8 *g=sight+(u16)room*450;for(i=0;i<2;i++){at=(u16)c*300+(u16)(u8)(F[i].z>>11)*20+(u8)(F[i].x>>11);v=g[at>>1];s+=at&1?v&15:v>>4;}return s;}
static void choose_camera(u8 now){
 u8 c,b=camera_now,best,s;if(!now&&(since<35||since&3))return;best=cost(b);if(!now){if(best<11)return;best-=2;}for(c=0;c<3;c++)if(c!=camera_now){s=cost(c);if(s<best){best=s;b=c;}}if(b!=camera_now){camera_now=b;since=0;}
}
/* ---- rules */
static void go(struct fighter *f,s16 dx,s16 dz){u16 x=f->x+dx,z=f->z+dz;u8 a=x>>9,b=f->z>>9;const u8 *r=floors[room]+times10[b];if(r[a>>3]&bit_of[a&7])f->x=x;else a=f->x>>9;b=z>>9;r=floors[room]+times10[b];if(r[a>>3]&bit_of[a&7])f->z=z;}
static void step_to(struct fighter *f,u8 a,s8 v){go(f,(s16)smul7(SIN(a),v)<<2,(s16)smul7(COS(a),v)<<2);}
static void measure(void){ /* distance in quarters of 10 cm, direction from the first to the second */
 s16 x=F[1].x-F[0].x,z=F[1].z-F[0].z;u8 a,b,t;u16 d;a=(x<0?-x:x)>>8;b=(z<0?-z:z)>>8;
 if(a<b){d=((u16)b<<1)+((a*3)>>2);}else d=((u16)a<<1)+((b*3)>>2);far_now=d>255?255:d;
 a=(d=(x<0?-x:x)>>6)>255?255:d;b=(d=(z<0?-z:z)>>6)>255?255:d;if(!(a|b))return;t=a<=b?arc[((u16)a<<5)/b]:64-arc[((u16)b<<5)/a];if(z<0)t=128-t;to_other=x<0?-t:t;
}
static u8 turned(u8 a,u8 b){u8 d=a-b;return d>128?-d:d;}
static void strike(u8 i){
 struct fighter *f=F+i,*o=F+(i^1);u8 k=f->move-PUNCH,a=i?to_other+128:to_other,harm;s8 p;f->struck=1;if(far_now>reach[k]||turned(a,f->turn)>28||o->move==FALL)return;
 harm=harms[k];p=pushes[k];if(o->move==BLOCK&&turned(a+128,o->turn)<50){harm=k==2?4:1;p>>=1;effect(2);}else{effect(1);start_move(o,HIT);}
 o->vx=smul7(SIN(a),p);o->vz=smul7(COS(a),p);if(o->hp<=harm){o->hp=0;start_move(o,FALL);effect(4);}else o->hp-=harm;
}
#define NONE 255
/* d: direction of the stick / 2 or NONE */
static void control(u8 i,u8 d,u8 fire,u8 press){
 struct fighter *f=F+i;u8 to=i?to_other+128:to_other,dir=d<<1,rel,want=to,e;if(busy(f))return;rel=d==NONE?0:turned(dir,to);
 if(fire&&d!=NONE&&rel>75)start_move(f,BLOCK);
 else if(press){start_move(f,d==NONE?PUNCH:rel<28?HEAVY:KICK);effect(0);f->turn=to;return;}
 else if(d!=NONE){s8 speed=rel<32?88:66;start_move(f,WALK);if(far_now>120&&rel>37){want=dir;speed=88;}step_to(f,dir,speed);if(f->time==8||f->time==24)effect(3);}
 else if(f->move!=WIN)start_move(f,IDLE);
 e=want-f->turn;if(e<128)f->turn+=e>14?14:e;else f->turn-=(u8)-e>14?14:(u8)-e;
}
static void human(u8 i,u8 s){
 struct fighter *f=F+i;u8 d=NONE;if(s&15){d=stick_turn[s&15];if(d!=NONE)d=(u8)(d+cameras[steady].yaw)>>1;}else steady=room*3+camera_now;
 control(i,d,s&16,(s&16)&&!(f->old&16));f->old=s;
}
static void computer(u8 i,u8 level){
 struct fighter *f=F+i,*o=F+(i^1);u8 to=i?to_other+128:to_other,d=NONE,r;
 if(o->move>=PUNCH&&o->move<=HEAVY&&o->time<4&&far_now<48&&!f->guard&&rnd(100)<26+level*16)f->guard=13+rnd(8);
 if(f->guard){f->guard--;control(i,(u8)(to+128)>>1,1,0);return;}
 if(!f->think--){r=rnd(100);f->think=4+rnd(8);f->plan=far_now>39?(r<82?1:r<91?2:3):r<44-level*4?0:r<60?2:r<74?3:r<84?4:1;
  if(far_now<39&&!busy(f)&&rnd(100)<34+level*9){r=rnd(3);d=r==1?to>>1:r==2?(u8)(to+64)>>1:NONE;control(i,d,1,1);f->plan=5;return;}}
 switch(f->plan){case 1:if(far_now>30)d=to>>1;break;case 2:d=(u8)(to+59)>>1;break;case 3:d=(u8)(to-59)>>1;break;case 4:d=(u8)(to+128)>>1;break;}control(i,d,0,0);
}
static s8 slower(s8 v){return v>0?v-((v>>2)+1):v<0?v+((-v>>2)+1):0;}
static void physics(void){
 u8 i;struct fighter *f;measure();for(i=0;i<2;i++){f=F+i;f->time+=2;if(moves[f->move].loop){if(f->time>=moves[f->move].length)f->time-=moves[f->move].length;}else if(f->time>200)f->time=200;
  if(f->vx|f->vz){go(f,(s16)f->vx<<3,(s16)f->vz<<3);f->vx=slower(f->vx);f->vz=slower(f->vz);}
  if(f->move>=PUNCH&&f->move<=HEAVY){if(!f->struck&&f->time>=moves[f->move].hit)strike(i);else if(f->time<moves[f->move].hit&&far_now>27)step_to(f,f->turn,f->move==HEAVY?70:34);}
  if(finished(f)&&((f->move>=PUNCH&&f->move<=HEAVY)||f->move==HIT))start_move(f,IDLE);}
 if(far_now<27&&F[0].move!=FALL&&F[1].move!=FALL){step_to(F,to_other+128,44);step_to(F+1,to_other,44);}
}
static void place(void){u8 i,w;struct fighter *f;for(i=0;i<2;i++){f=F+i;w=f->wins;{u8 *p=(u8*)f,n=sizeof(struct fighter);while(n--)*p++=0;}f->wins=w;f->x=starts[room][i*2]<<9;f->z=starts[room][i*2+1]<<9;f->hp=120;f->time=i*17;}measure();F[0].turn=to_other;F[1].turn=to_other+128;steady=room*3;since=0;}
static u8 last_tick,half;
static u8 steps(void){u8 n;while(ticks==last_tick);n=(u8)ticks-last_tick;last_tick=ticks;n+=half;half=n&1;n>>=1;return n>4?4:n;}
static u8 wait_fire(u8 *old){u8 s=stick(0)|stick(1),p=(s&16)&&!(*old&16);*old=s;return p;}
/* the way to the next room */
static void door(u8 to){
 u8 t=0,a;s16 z;while(pending);room=to;load_begin(to);music(0);colours(6);
 while(t<76||!loaded){load_some(t<5||t>70?9:6);begin();put(1);put(1);put(0);put(0x27);put(4);putn(door_light,4);a=t<15?0:t<60?t-15:45;if(t==16)effect(7);z=6400;if(t>35)z-=(s16)(t-35)*125;if(z<900)z=900;
  putn(door_frame,24);putw(z);call(9,0,DOOR_LEAF);put(0x23);put(24);door_turn(COS(a),SIN(a));call(9,DOOR_LEAF,DOOR_SIZE-DOOR_LEAF);finish();present();t+=steps();}
 music(1);
}
static const char *const choice[2]={"> 1 HRAC <  2 HRACI ","  1 HRAC  > 2 HRACI <"};
static void title(void){
 u8 old=16,c=0,s;u16 n=0;u8 k,moved=0;if(room)door(0);F[0].wins=F[1].wins=0;place();camera_now=0;wipe(0,PANEL_H);centre(3,choice[two&=1],1);centre(14,"VYBER A PALBA",2);
 for(;;){k=steps();n+=k;while(k--){F[0].time+=2;F[1].time+=2;for(s=0;s<2;s++)if(F[s].time>=moves[IDLE].length)F[s].time-=moves[IDLE].length;}
  s=stick(0)|stick(1);if(s&12){s=s&8?1:0;if(s!=two){two=s;centre(3,choice[two],1);effect(2);}n=0;c=0;moved=0;}if(wait_fire(&old)){effect(1);return;}
  if(n>>7!=moved){moved=n>>7;c=c==2?0:c+1;camera_now=c;}draw_scene(1);if(n>750){two=2;return;}}
}
static u8 duel(u8 r,u8 demo){ /* who won, 9 when somebody ended a demonstration */
 u8 n,phase=0,t=0,old=16,k;place();camera_now=0;choose_camera(1);wipe(0,PANEL_H);text(2,1,"VYSETROVATEL",2);text(WIDE/2-23,1,"PRISERA",3);centre(MESSAGE_Y,r==0?"KOLO 1":r==1?"KOLO 2":"POSLEDNI KOLO",1);
 for(;;){n=steps();while(n--){if(t<250)t++;since++;
   if(phase==0){F[0].time+=2;F[1].time+=2;for(k=0;k<2;k++)if(F[k].time>=moves[IDLE].length)F[k].time-=moves[IDLE].length;if(t>35){phase=1;t=0;centre(MESSAGE_Y,demo?"UKAZKA":"BOJ!",1);}}
   else if(phase==1){if(t==30&&!demo)wipe(MESSAGE_Y,MESSAGE_Y+7);if(demo){if(wait_fire(&old))return 9;computer(0,2);}else human(0,stick(0));if(two==1)human(1,stick(1));else computer(1,demo?2:r+F[0].wins);physics();if(!F[0].hp||!F[1].hp){phase=2;t=0;centre(MESSAGE_Y,F[0].hp?"PRISERA PADLA":"VYSETROVATEL PADL",1);}}
   else{physics();for(k=0;k<2;k++)if(F[k].hp&&F[k].move!=WIN&&!busy(F+k))start_move(F+k,t>15?WIN:IDLE);if(t>105)return F[0].hp?0:1;}
  }choose_camera(0);draw_scene(0);}
}
void game(void){
 u8 r,w,demo,old,k;u16 t;seed=0x1d87;dirty0=PANEL_H;bar0=255;wipe(0,PANEL_H);load_begin(0);while(!loaded)load_some(8);music(1);
 for(;;){title();demo=two==2;F[0].wins=F[1].wins=0;
  for(r=0;r<3;r++){if((r&1)!=room){wipe(0,PANEL_H);centre(10,r==1?"DO SKLEPA":"ZPATKY NAHORU",2);door(r&1);}w=duel(r,demo);if(w==9)break;F[w].wins++;if(demo||F[w].wins==2)break;}
  if(!demo){old=16;wipe(0,PANEL_H);centre(3,F[0].wins==2?"DUM JE ZASE TVUJ":"STINY ZVITEZILY",1);centre(MESSAGE_Y,"PALBA = ZNOVU",2);t=0;while(t<300){k=steps();t+=k;while(k--){F[0].time+=2;F[1].time+=2;for(w=0;w<2;w++)if(moves[F[w].move].loop&&F[w].time>=moves[F[w].move].length)F[w].time-=moves[F[w].move].length;else if(F[w].time>200)F[w].time=200;}draw_scene(2);if(wait_fire(&old))break;}}
  if(two==2)two=0;}
}
