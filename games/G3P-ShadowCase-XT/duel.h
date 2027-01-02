/* STINY: the fighters, the cameras, the rules and the evening, shared by the Amiga and the Atari 7800 Dream. The machine brings before: the commands of the card
 * (B, W, ready, blit, matrix, clear), begin and finish of a picture, load_begin and load_some, effect, text (centre, wipe, health, panel), elapsed, and
 * the numbers of its picture: FX FY focal lengths, MIDDLE_X MIDDLE_Y, KEY, SQUARE, SQUEEZE, WIDEN, PIXEL_X PIXEL_Y, LOGO, HINT. GPL-3.0-only. */
/* texts: a machine may bring its own before */
#ifndef T_NAME
#define T_NAME "STINY"
#endif
#ifndef T_ONE
#define T_ONE "> 1 HRAC <   2 HRACI  "
#endif
#ifndef T_TWO
#define T_TWO "  1 HRAC   > 2 HRACI <"
#endif
#ifndef T_R1
#define T_R1 "KOLO 1"
#endif
#ifndef T_R2
#define T_R2 "KOLO 2"
#endif
#ifndef T_R3
#define T_R3 "POSLEDNI KOLO"
#endif
#ifndef T_DEMO
#define T_DEMO "UKAZKA"
#endif
#ifndef T_FIGHT
#define T_FIGHT "BOJ!"
#endif
#ifndef T_BEAST
#define T_BEAST "PRISERA PADLA"
#endif
#ifndef T_MAN
#define T_MAN "VYSETROVATEL PADL"
#endif
#ifndef T_DOWN
#define T_DOWN "DO SKLEPA"
#endif
#ifndef T_UP
#define T_UP "ZPATKY NAHORU"
#endif
#ifndef T_WON
#define T_WON "DUM JE ZASE TVUJ"
#endif
#ifndef T_LOST
#define T_LOST "STINY ZVITEZILY"
#endif
#ifndef T_AGAIN
#define T_AGAIN "PALBA = ZNOVU"
#endif
#ifndef PAL
#define PAL(c) palettes[c]
#endif
/* ---- fighters */
enum{IDLE,WALK,PUNCH,KICK,HEAVY,BLOCK,HIT,FALL,WIN};
struct fighter{s16 x,z,turn,want;s16 hp,shownhp;u8 move,blend,struck,brain,guard,wins;u16 time;s16 vx,vz;u8 think,plan,old;s16 pose[132] __attribute__((aligned(4))),from[132] __attribute__((aligned(4)));};
static struct fighter F[2];
static const struct{u8 hit;s16 reach;u8 harm;s16 push;}blows[3]={{PUNCH_HIT,2300,7,60},{KICK_HIT,2650,10,95},{HEAVY_HIT,2560,16,150}};
static void start_move(struct fighter *f,u8 m){if(f->move==m&&lists[f!=F][m].loop)return;{const u32 *p=(const u32*)f->pose;u32 *q=(u32*)f->from;s16 i=65;do*q++=*p++;while(--i>=0);}f->move=m;f->time=0;f->blend=m==HIT||m==PUNCH?3:7;f->struck=0;}
static u8 finished(struct fighter *f){const struct frame_list *l=&lists[f!=F][f->move];return !l->loop&&f->time>=mul(l->count-1,l->ticks);}
static u8 busy(struct fighter *f){return (f->move>=PUNCH&&f->move<=HEAVY||f->move==HIT)&&!finished(f)||f->move==FALL;}
static void make_pose(struct fighter *f){
 const struct frame_list *l=&lists[f!=F][f->move];u16 n,k;const s16 *a,*b;s16 *o=f->pose;s16 i;u16 t=f->time;if(l->loop)t=modu(t,mul(l->count-1,l->ticks));n=divu(t,l->ticks);k=divu(modu(t,l->ticks)<<2,l->ticks);if(k==3){k=0;n++;}if(n>=l->count-1){n=l->count-1;k=0;}
 a=frames_at[f!=F]+mul(l->first+n,132);b=a+132; /* a half step between two poses is enough for the eye */
 if(k)for(i=131;i>=0;i--)*o++=(*a+++*b++)>>1;else{const u32 *p=(const u32*)a;u32 *q=(u32*)o;for(i=65;i>=0;i--)*q++=*p++;}
 if(f->blend){o=f->pose;a=f->from;if(f->blend>2)for(i=131;i>=0;i--,o++)*o=(*o+*a++)>>1;else for(i=131;i>=0;i--,o++)*o+=(*a++-*o)>>2;}
}
/* ---- space */
static const struct view *cam;static u8 camera_now;static u16 camera_since;static struct view steady; /* the view the stick refers to */
static void to_camera(s16 x,s16 y,s16 z,s16 *o){s16 i;const s16 *r=cam->r;x-=cam->eye[0];y-=cam->eye[1];z-=cam->eye[2];for(i=0;i<3;i++,r+=3)*o++=(mul(r[0],x)+mul(r[1],y)+mul(r[2],z))>>14;}
static u8 in_front(const s16 *o,s16 x,s16 z){const s16 *e=cam->eye;return e[0]<o[0]&&x<o[0]||e[0]>o[2]&&x>o[2]||e[2]<o[1]&&z<o[1]||e[2]>o[3]&&z>o[3];}
static void light_from(s16 x,s16 z,u8 ambient){
 const s16 *l=lamps[room],*r=cam->r;s16 v[3],i,d;v[0]=(l[0]-x)>>8;v[1]=(l[1]+(10<<8))>>8;v[2]=(l[2]-z)>>8;d=root(mul(v[0],v[0])+mul(v[1],v[1])+mul(v[2],v[2]))+1;for(i=0;i<3;i++)v[i]=divs(mul(v[i],126),d);
 B(0x27);B(4);for(i=0;i<3;i++,r+=3){d=(mul(r[0],v[0])+mul(r[1],v[1])+mul(r[2],v[2]))>>14;if(!i)d=WIDEN(d);B(d);}B(ambient);
}
static void draw_one(struct fighter *f,volatile u8 *card){ /* the address of the card in a register */
 s16 c=COS(f->turn),s=SIN(f->turn),V[12] __attribute__((aligned(4))),t[3],i,k,n,z[11];u8 order[11];const s16 *r=cam->r,*m;to_camera(f->x,0,f->z,t);if(t[2]<700)return;
 /* shadow */
 {s16 w=divs(mul(FX,8*256),t[2]),h=mul(divs(mul(FY,8*256),t[2]),cam->r[7])>>14,x=MIDDLE_X+divs(mul(FX,t[0]),t[2]),y=MIDDLE_Y+divs(mul(FY,t[1]),t[2]);if(h<2)h=2;if(x>-60&&x<MIDDLE_X*2+60&&w>0){B(10);B(10);B(42);W(x-(w>>1));W(y-(h>>1));W(w);W(h);B(KEY);}}
 for(i=0;i<3;i++,r+=3){V[i*4]=(mul(r[0],c)-mul(r[2],s))>>20;V[i*4+1]=r[1]>>6;V[i*4+2]=(mul(r[0],s)+mul(r[2],c))>>20;V[i*4+3]=t[i];}
 SQUEEZE(V);light_from(f->x,f->z,1);matrix(0x29,V);
 for(i=0,m=f->pose;i<11;i++,m+=12){const s8 *q=middle[i]; /* centres lie on the axis of the bone */s16 p[3];for(k=0;k<3;k++)p[k]=(mul(m[k*4+1],q[1])>>3)+m[k*4+3];z[i]=(mul(V[8],p[0])+mul(V[9],p[1])+mul(V[10],p[2]))>>8;for(k=i;k>0&&z[order[k-1]]<z[i];k--)order[k]=order[k-1];order[k]=i;}
 for(n=0;n<11;n++){u8 b=order[n],who=f!=F;m=f->pose+mul(b,12);matrix(0x23,m);B(0x26);B(5);B(40+who);W(part_at[who][b]);W(part_at[who][b+1]-part_at[who][b]);}
}
static void draw_fighter(struct fighter *f){draw_one(f,card);}
static void cover(u8 c,const u8 *front){const struct mask *m=masks+mask_from[c];u8 id=3+mask_from[c]-mask_from[room*3];s16 n=mask_from[c+1]-mask_from[c];while(n--){if(!front[m->body])blit(id,m->x,m->y,KEY);id++;m++;}}
#ifndef SEE_HIGH                               /* how far from the middle of the picture a chest may be, for the camera c */
#define SEE_HIGH(c) -45
#define SEE_LOW(c) 40
#endif
/* the camera that sees both best; the present one has an advantage, so that it does not jump */
static s32 score(u8 c){
 s16 i,t[3];s32 s=0;const struct view *old=cam;cam=&views[room*3+c];for(i=0;i<2;i++){s16 x,top;to_camera(F[i].x,-9*256,F[i].z,t);if(t[2]<14*256){cam=old;return 30000;} /* right under the camera */x=divs(mul(200,t[0]),t[2]);if(x<0)x=-x;top=divs(mul(200,t[1]),t[2]);if(x>112)s+=mul(x-112,120);if(top>SEE_LOW(c))s+=mul(top-SEE_LOW(c),120);if(top<SEE_HIGH(c))s+=mul(SEE_HIGH(c)-top,120);s+=t[2]>>2;
   {const struct mask *m=masks+mask_from[room*3+c],*e=masks+mask_from[room*3+c+1];x=160+divs(mul(200,t[0]),t[2]);top+=100;for(;m<e;m++)if(PIXEL_X(x)>m->x+4&&PIXEL_X(x)<m->x+(s16)m->w-4&&PIXEL_Y(top)>m->y&&PIXEL_Y(top)<m->y+(s16)m->h&&!in_front(bodies_floor[room]+m->body*4,F[i].x,F[i].z)){s+=2600;break;}}} /* hidden behind the furniture */
 {s16 a[3],b[3];to_camera(F[0].x,-2560,F[0].z,a);to_camera(F[1].x,-2560,F[1].z,b);if(a[2]>1000&&b[2]>1000){s16 g=divs(mul(200,a[0]),a[2])-divs(mul(200,b[0]),b[2]);if(g<0)g=-g;if(g<40)s+=mul(40-g,60);}}
 cam=old;return s;
}
static void choose_camera(u8 now){
 s16 c,b=camera_now;s32 best;if(!now&&((u16)(ticks-camera_since)<70||ticks&7))return;best=score(b);if(!now){if(best<7500)return;best-=1500;}for(c=0;c<3;c++)if(c!=camera_now){s32 s=score(c);if(s<best){best=s;b=c;}}
 if(b!=camera_now||now){camera_now=b;cam=&views[room*3+b];camera_since=ticks;}
}
/* ---- frame */
static void draw_scene(u8 logo){
 u8 front[2][8],c=room*3+camera_now;s16 i,k,t[2][3],a;const s16 *o=bodies_floor[room];
 begin();blit(camera_now,0,0,255);for(i=0;i<2;i++){make_pose(F+i);to_camera(F[i].x,0,F[i].z,t[i]);for(k=0;k<8;k++)front[i][k]=in_front(o+k*4,F[i].x,F[i].z);}
 a=t[0][2]>=t[1][2]?0:1;draw_fighter(F+a);cover(c,front[a]);ready();draw_fighter(F+(a^1));cover(c,front[a^1]);
 if(logo)LOGO;finish(PAL(c));
 {volatile u8 *q=(volatile u8*)PROBE;q[0]=room;q[1]=camera_now;q[2]=F[0].hp;q[3]=F[1].hp;q[4]=F[0].move;q[5]=F[1].move;q[6]=F[0].wins;q[7]=F[1].wins;q[8]=logo;} /* for the tests */
}
/* ---- rules */
static u8 open_floor(s16 x,s16 z){const s16 *o=solids[room];s16 n=solid_count[room];if(x<768||z<768||x>sizes[room][0]-768||z>sizes[room][1]-768)return 0;while(n--){if(x>o[0]-665&&x<o[2]+665&&z>o[1]-665&&z<o[3]+665)return 0;o+=4;}return 1;}
static void go(struct fighter *f,s16 dx,s16 dz){if(open_floor(f->x+dx,f->z))f->x+=dx;if(open_floor(f->x,f->z+dz))f->z+=dz;}
static u16 far_now;static u16 range(void){return far_now;}
static void measure(void){s16 x=(F[1].x-F[0].x)>>4,z=(F[1].z-F[0].z)>>4;far_now=root(mul(x,x)+mul(z,z))<<4;}
static s16 bearing(struct fighter *f){struct fighter *o=F+(f==F);return angle((o->x-f->x)>>4,(o->z-f->z)>>4);}
static void strike(struct fighter *f){
 struct fighter *o=F+(f==F);u8 k=f->move-PUNCH;s16 d=(bearing(f)-f->turn)&1023;f->struck=1;if(d>512)d-=1024;if(d<0)d=-d;if(range()>blows[k].reach||d>110||o->move==FALL)return;
 {s16 a=bearing(f),p=blows[k].push;u8 harm=blows[k].harm;s16 face=(bearing(o)-o->turn)&1023;if(face>512)face-=1024;if(face<0)face=-face;
  if(o->move==BLOCK&&face<200){harm=k==2?4:1;p>>=1;effect(2,50);}else{effect(1,64);if(rnd(2))effect(o==F?6:5,44);start_move(o,HIT);}
  o->vx=mul(SIN(a),p)>>14;o->vz=mul(COS(a),p)>>14;o->hp-=harm;if(o->hp<=0){o->hp=0;start_move(o,FALL);effect(4,64);}health(o!=F);}
}
/* d: direction on the floor or -1; fire: held; press: just now */
static void control(struct fighter *f,s16 d,u8 fire,u8 press){
 s16 to=bearing(f),rel=d<0?0:(d-to)&1023,want=to,speed=0;u16 far=range();if(rel>512)rel-=1024;if(busy(f)){if(f->move!=FALL&&f->move!=HIT&&f->time<6)f->turn+=0;return;}
 if(fire&&d>=0&&(rel>300||rel<-300)){start_move(f,BLOCK);}
 else if(press){start_move(f,d<0?PUNCH:rel>-110&&rel<110?HEAVY:KICK);effect(0,f->move==HEAVY?50:36);f->turn=to;return;}
 else if(d>=0){start_move(f,WALK);speed=rel>-128&&rel<128?88:66;if(far>30*256&&(rel>150||rel<-150)){want=d;speed=88;}go(f,mul(SIN(d),speed)>>14,mul(COS(d),speed)>>14);if(f->time&&!modu(f->time,16))effect(3,f==F?20:26);}
 else if(f->move!=WIN)start_move(f,IDLE);
 {s16 e=(want-f->turn)&1023;if(e>512)e-=1024;if(e>28)e=28;if(e<-28)e=-28;f->turn=(f->turn+e)&1023;}
}
static void human(struct fighter *f,u8 s){
 s16 d=-1;u8 dir=s&15;if(!dir)steady=*cam;if(dir){s16 x=0,z=0,q;const s16 *r=steady.r;q=(dir&8?1:0)-(dir&4?1:0);x+=q*(r[0]>>6);z+=q*(r[2]>>6);q=(dir&1?1:0)-(dir&2?1:0);{s16 a=r[6]>>6,b=r[8]>>6,l=root(mul(a,a)+mul(b,b))+1;x+=q*divs((s32)a<<8,l);z+=q*divs((s32)b<<8,l);}if(x|z)d=angle(x,z);}
 control(f,d,s&16,(s&16)&&!(f->old&16));f->old=s;
}
static void computer(struct fighter *f,u8 level){
 struct fighter *o=F+(f==F);u16 far=range();s16 to=bearing(f),d=-1;u8 fire=0,press=0;
 if(o->move>=PUNCH&&o->move<=HEAVY&&o->time<3&&far<12*256&&rnd(100)<16+level*11)f->guard=26+rnd(16);
 if(f->guard){f->guard--;control(f,(to+512)&1023,1,0);return;}
 if(!f->think--){u16 r=rnd(100);f->think=9+rnd(16);f->plan=far>2500?(r<82?1:r<91?2:3):r<44-level*4?0:r<60?2:r<74?3:r<84?4:1;if(far<2500&&!busy(f)&&rnd(100)<34+level*9){press=fire=1;f->plan=rnd(3);if(f->plan==1)d=to;else if(f->plan==2)d=(to+256)&1023;control(f,d,fire,press);f->plan=5;return;}}
 switch(f->plan){case 1:if(far>1900)d=to;break;case 2:d=(to+236)&1023;break;case 3:d=(to-236)&1023;break;case 4:d=(to+512)&1023;break;}control(f,d,0,0);
}
static void physics(void){
 s16 i;measure();for(i=0;i<2;i++){struct fighter *f=F+i;f->time++;if(f->blend)f->blend--;if(f->vx|f->vz){go(f,f->vx,f->vz);f->vx-=f->vx/8+(f->vx>0)-(f->vx<0);f->vz-=f->vz/8+(f->vz>0)-(f->vz<0);}
  if(f->move>=PUNCH&&f->move<=HEAVY&&!f->struck&&f->time>=blows[f->move-PUNCH].hit)strike(f);
  if(f->move>=PUNCH&&f->move<=HEAVY&&f->time<blows[f->move-PUNCH].hit){s16 s=f->move==HEAVY?70:34;if(range()>1750)go(f,mul(SIN(f->turn),s)>>14,mul(COS(f->turn),s)>>14);}
  if(finished(f)&&(f->move>=PUNCH&&f->move<=HEAVY||f->move==HIT))start_move(f,IDLE);}
 if(range()<1720&&F[0].move!=FALL&&F[1].move!=FALL){s16 a=bearing(F);go(F,-(mul(SIN(a),44)>>14),-(mul(COS(a),44)>>14));go(F+1,mul(SIN(a),44)>>14,mul(COS(a),44)>>14);}
}
static void place(void){s16 i;for(i=0;i<2;i++){struct fighter *f=F+i;u8 w=f->wins;memset(f,0,sizeof(*f));f->wins=w;f->x=starts[room][i*2];f->z=starts[room][i*2+1];f->hp=120;f->move=IDLE;f->time=i*17;}measure();F[0].turn=bearing(F);F[1].turn=bearing(F+1);make_pose(F);make_pose(F+1);steady=views[room*3];}
/* the way to the next room: a door opens while the pictures of the room come to the card */
static const s16 leaf[][3]={{0,-21,0},{10,-21,0},{10,0,0},{0,0,0}};
static void plate(s16 x0,s16 y0,s16 x1,s16 y1,s16 z,u8 m){s16 k;const s16 q[4][2]={{x0,y0},{x1,y0},{x1,y1},{x0,y1}};static const u8 t[2][3]={{0,1,2},{0,2,3}};for(k=0;k<2;k++){s16 i;B(0x28);B(22);for(i=0;i<3;i++){W(q[t[k][i]][0]);W(q[t[k][i]][1]);W(z);}B(m);B(0);B(0);B(-127);}}
static void door(u8 to){
 u16 t=0;s16 i;u8 creak=0;(void)leaf;ready();while(pending);B(12);B(0);load_begin(to);playing=0;
 while(t<150||!loaded){s16 a=t<30?0:t<120?(t-30)*2:180,z=t<70?6400:6400-(s16)(t-70)*62,c,s;if(t>30&&!creak){creak=1;effect(7,56);}if(z<900)z=900;
  begin();clear(0);load_some(16);ready();B(0x27);B(4);B(-40);B(-50);B(-100);B(t<120?1:0);c=COS(a);s=SIN(a);
  B(0x29);B(24);W(SQUARE);W(0);W(0);W(-5*SQUARE);W(0);W(256);W(0);W(9*256);W(0);W(0);W(256);W(z);plate(-900,-24*256,-60,300,0,DOOR_FRAME);plate(10*256+60,-24*256,10*256+900,300,0,DOOR_FRAME);plate(-60,-24*256,10*256+60,-21*256-60,0,DOOR_FRAME);
  B(0x23);B(24);W(c>>6);W(0);W(s>>6);W(0);W(0);W(256);W(0);W(0);W(-(s>>6));W(0);W(c>>6);W(0);plate(0,-21*256,10*256,0,0,DOOR_WOOD);for(i=0;i<2;i++){plate(300,-19*256+i*2400,1160,-19*256+i*2400+1900,-20,DOOR_DARK);plate(1400,-19*256+i*2400,2260,-19*256+i*2400+1900,-20,DOOR_DARK);}plate(2240,-2500,2440,-2300,-60,DOOR_KNOB);
  finish(PAL(to*3));t+=elapsed();}
 playing=1;
}
/* ---- the whole evening */
static u8 two;
static u8 wait_fire(u8 *old){u8 s=stick[0]|stick[1],p=s&16&&!(*old&16);*old=s;return p;}
static void title(void){
 u8 old=16,c=0;u16 n,since=ticks,idle=0;if(room!=0){door(0);}TITLE_ASSETS;F[0].wins=F[1].wins=0;place();camera_now=0;cam=views;wipe();centre(6,T_NAME,10,1);centre(26,two?T_TWO:T_ONE,15,0);centre(38,HINT,12,0);
 for(;;){n=elapsed();while(n--){s16 i;idle++;for(i=0;i<2;i++)F[i].time++;if((stick[0]|stick[1])&12){u8 w=(stick[0]|stick[1])&8?1:0;if(w!=two){two=w;centre(26,two?T_TWO:T_ONE,15,0);effect(2,30);}idle=0;}if(wait_fire(&old)){effect(1,50);return;}}
  if((u16)(ticks-since)>300){since=ticks;c=c==2?0:c+1;camera_now=c;cam=views+c;}draw_scene(1);if(idle>1500){two=2;return;}}
}
static u8 duel(u8 r,u8 demo){ /* returns who won, 9 when somebody ended a demonstration */
 u16 n,phase=0,t=0;u8 old=16;s16 k;place();camera_now=0;cam=&views[room*3];choose_camera(1);panel(r);centre(38,r==0?T_R1:r==1?T_R2:T_R3,15,1);
 for(;;){n=elapsed();while(n--){t++;
   if(phase==0){F[0].time++;F[1].time++;if(t>70){phase=1;centre(38,demo?T_DEMO:T_FIGHT,demo?12:4,demo?0:1);t=0;}}
   else if(phase==1){if(t==60&&!demo)centre(38,"",0,1);if(demo){if(wait_fire(&old))return 9;computer(F,2);}else human(F,stick[0]);if(two==1)human(F+1,stick[1]);else computer(F+1,demo?2:r+F[0].wins);physics();if(!F[0].hp||!F[1].hp){phase=2;t=0;centre(38,F[0].hp?T_BEAST:T_MAN,4,1);}}
   else{physics();for(k=0;k<2;k++)if(F[k].hp&&F[k].move!=WIN&&!busy(F+k)){if(t>30)start_move(F+k,WIN);else start_move(F+k,IDLE);}if(t>210)return F[0].hp?0:1;}
   }
  choose_camera(0);draw_scene(0);}
}
/* the whole evening, for ever */
static void evening(void){
 for(;;){u8 demo,r;title();demo=two==2;F[0].wins=F[1].wins=0;
  for(r=0;r<3;r++){u8 w;if((r&1)!=room){wipe();centre(20,r==1?T_DOWN:T_UP,12,0);door(r&1);}w=duel(r,demo);if(w==9)break;F[w].wins++;if(demo||F[w].wins==2)break;}
  if(!demo){u8 old=16;wipe();centre(8,F[0].wins==2?T_WON:T_LOST,F[0].wins==2?9:4,1);centre(32,T_AGAIN,12,0);{u16 t=0;while(t<600){t+=elapsed();choose_camera(0);{s16 q;for(q=0;q<2;q++)F[q].time++;}draw_scene(0);if(wait_fire(&old))break;}}}
  if(two==2)two=0;}
}
