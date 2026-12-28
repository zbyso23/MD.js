/* TUNEL, a game for the Atari 7800 Dream: the 68000 flies, shoots and draws. GPL-3.0-only. */
#define TEMPO 5
#define TICK sounds
static void sounds(void);
#include "engine.h"
#define ABS(a) ((a)<0?-(a):(a))
#define RINGS 9
#define STEP 96                                           /* distance of two rings */
#define FOCUSX 138
#define FOCUSY 250
enum{TITLE,PLAY,OVER};enum{NONE,CRYSTAL,DRONE,ENERGY,BOSS};
static const struct model ship={SHIP_P,SHIP_F,ship_at,ship_face,ship_normal},bodies[]={{0},{CRYSTAL_P,CRYSTAL_F,crystal_at,crystal_face,crystal_normal},{DRONE_P,DRONE_F,drone_at,drone_face,drone_normal},{ENERGY_P,ENERGY_F,energy_at,energy_face,energy_normal},{STAR_P,STAR_F,star_at,star_face,star_normal}};
struct enemy{u8 kind,flash;s16 x,y,z,hp,age,homex,homey;};
struct shot{u8 alive;s16 x,y,z,vx,vy;};
struct spark{u8 life,pal;s16 x,y,z,vx,vy;};
static struct enemy enemies[6];static struct shot shots[6],fires[6];static struct spark sparks[14];
static u8 state,stick,fire,oldfire,paused,oldpause,shield,levelnow,hurt,cool,side;static u16 score,record,timer,spawn,passed,message_for,travel;static u32 seed=0x1234567;
static s16 px,py,vx,vy,camx,camy,bendx,bendy,speed;static const char *message_text;
static u16 rnd(u16 n){seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;return mulu((u16)seed,n)>>16;}

/* ---- effects on the second voice of the TIA, explosions from ADPCM */
static u8 fx,fxtime;
static void effect(u8 n,u8 length){fx=n;fxtime=length;}
static void sounds(void){
 if(!fxtime){CON(0x1a)=0;return;}fxtime--;
 switch(fx){case 1:CON(0x16)=4;CON(0x18)=14-fxtime;CON(0x1a)=fxtime>5?8:4;break;            /* laser */
  case 2:CON(0x16)=12;CON(0x18)=2+(fxtime>>2);CON(0x1a)=10;break;                             /* energy */
  case 3:CON(0x16)=8;CON(0x18)=8+(fxtime&7);CON(0x1a)=fxtime>>1;break;                        /* hit */
  default:CON(0x16)=4;CON(0x18)=3+(fxtime&12);CON(0x1a)=8;}
}
static void boom(void){soundlock=0;drum(explosion,sizeof(explosion));REG(17)=1;soundlock=6;}

/* ---- the tunnel bends with the square of the distance */
static s16 atx(s16 x,s16 z){s16 q=z>>3;return x-camx+(s16)(MUL(bendx,MUL(q,q)>>4)>>8);}
static s16 aty(s16 y,s16 z){s16 q=z>>3;return y-camy+(s16)(MUL(bendy,MUL(q,q)>>4)>>8);}
static s16 onx(s16 x,s16 z){return 80+divs(MUL(atx(x,z),FOCUSX),z);}
static s16 ony(s16 y,s16 z){return 96+divs(MUL(aty(y,z),FOCUSY),z);}
static void tunnel(void){
 static s16 ring[RINGS][8][2];s16 i,j,off=travel%STEP;u16 parity=travel/STEP;
 for(i=0;i<RINGS;i++){s16 z=i*STEP+STEP-off,cx,cy,kx,ky;if(z<34)z=34;kx=divs(FOCUSX*64L,z);ky=divs(FOCUSY*64L,z);cx=atx(0,z);cy=aty(0,z);for(j=0;j<8;j++){ring[i][j][0]=80+(s16)(MUL(cx+wall[j][0],kx)>>6);ring[i][j][1]=96+(s16)(MUL(cy+wall[j][1],ky)>>6);}}
 for(i=RINGS-2;i>=0;i--){s16 depth=5-(i*5>>3);
  for(j=(i+parity)&1;j<8;j+=2){s16 p[4][2],n=(j+1)&7,shade=depth-lower[j];const s16 *a=ring[i][j],*b=ring[i+1][j],*c=ring[i+1][n],*d=ring[i][n];if(shade<0)shade=0;
   if(MUL(b[0]-a[0],c[1]-a[1])-MUL(b[1]-a[1],c[0]-a[0])>=0)continue;p[0][0]=a[0];p[0][1]=a[1];p[1][0]=b[0];p[1][1]=b[1];p[2][0]=c[0];p[2][1]=c[1];p[3][0]=d[0];p[3][1]=d[1];face((const s16(*)[2])p,4,shade);}}
}
/* ---- big letters inside the picture */
static void big(s16 x,s16 y,const char *t,s16 w,s16 h,u8 shade){
 u16 pat=fills[shade];pat|=pat<<8;
 for(;*t;t++,x+=w*8){const u8 *g=font+(glyph(*t)-64)*8;s16 r,b,k;for(r=0;r<8;r++){u8 v=*g++;for(b=0;v;){s16 n=0,from;while(!(v&128)){v<<=1;b++;}from=x+b*w;while(v&128){v<<=1;b++;n++;}n=from+n*w;if(from<0)from=0;if(n>160)n=160;if(from<n){for(k=0;k<h;k++){left[k]=from;right[k]=n;}spans(row+y+r*h,left,right,h,(u32)pat<<16|pat);}}}}
}
static void number(u8 *p,u16 v){s16 i;for(i=4;i>=0;i--){p[i]=64+27+v%10;v/=10;}}
static void line(const char *t){s16 i,n=0;while(t[n])n++;for(i=0;i<42;i++)scroller[i]=64;put(scroller+((40-n)>>1),t);LISTS[0x1f14]=0;LISTS[0x1f19]=84;}
static void say(const char *t,u16 time){message_text=t;message_for=time;line(t);}
static void panel(void){s16 i;number(stats+6,score);for(i=0;i<6;i++)stats[22+i]=glyph(i<shield?'=':'.');stats[38]=glyph('0'+(levelnow+1)/10);stats[39]=glyph('0'+(levelnow+1)%10);}
static void heaven(u8 flash){u8 *p=LISTS+0x3800;s16 i,h=levels[levelnow%5][0];for(i=0;i<192;i++){s16 d=ABS(i-96),l=flash?12-(d>>4):9-((d+(i&1)*4)>>3);p[i]=l<=0?0:(flash?0x40:h<<4)|l;}}

static void burst(s16 x,s16 y,s16 z,u8 pal,s16 n){s16 i;for(i=0;i<14&&n;i++)if(!sparks[i].life){struct spark *s=sparks+i;s->life=14+rnd(14);s->pal=pal;s->x=x;s->y=y;s->z=z;s->vx=(s16)rnd(9)-4;s->vy=(s16)rnd(9)-4;n--;}}
static void newlevel(u8 n){levelnow=n;speed=4+(n>>1);if(speed>8)speed=8;passed=0;spawn=60;colours(looks[n%5],0,32);heaven(0);panel();}
static void start(void){memset(enemies,0,sizeof(enemies));memset(shots,0,sizeof(shots));memset(fires,0,sizeof(fires));memset(sparks,0,sizeof(sparks));px=vx=vy=0;py=20;score=0;shield=5;hurt=0;state=PLAY;seed^=frames;newlevel(0);say("UROVEN 1",120);effect(2,20);}
static void add(u8 kind){
 s16 i;struct enemy *e=enemies;for(i=0;i<6;i++,e++)if(!e->kind){e->kind=kind;e->flash=0;e->age=rnd(256);e->homex=e->x=(s16)rnd(110)-55;e->homey=e->y=(s16)rnd(100)-50;e->z=860;e->hp=kind==DRONE?2:kind==BOSS?14+levelnow*4:1;if(kind==BOSS)e->homex=e->homey=e->x=e->y=0;return;}
}
static void points(u16 n){score=score+n>=65000?65000:score+n;if(score>record)record=score;}
static void damage(void){
 if(hurt)return;shield--;hurt=70;heaven(1);boom();burst(px,py,150,5,8);panel();
 if(!shield){state=OVER;timer=0;burst(px,py,150,4,6);say(score==record&&score?"KONEC HRY - NOVY REKORD!":"KONEC HRY",600);}
}
static void shoot(const struct enemy *e){s16 i;for(i=0;i<6;i++)if(!fires[i].alive){struct shot *f=fires+i;s16 t=(e->z-150)/(speed+5);if(t<8)return;f->alive=1;f->x=e->x<<4;f->y=e->y<<4;f->z=e->z;f->vx=((px-e->x)<<4)/t;f->vy=((py-e->y)<<4)/t;return;}}
static void kill(struct enemy *e){
 u8 k=e->kind;e->kind=NONE;boom();burst(e->x,e->y,e->z,k==BOSS?4:k==DRONE?5:6,k==BOSS?14:6);
 if(k==BOSS){points(500);shield=shield<5?shield+1:6;newlevel(levelnow+1);memset(fires,0,sizeof(fires));say(levelnow==5?"VLETAS DO SNU, DAL UZ JE JEN RYCHLEJI":"HVEZDA ZNICENA! DALSI UROVEN",150);}else points(k==DRONE?50:k==CRYSTAL?20:0);panel();
}
/* ---- one sixtieth of a second */
static void tick(void){
 s16 i,j;struct enemy *e;travel+=speed;timer++;bendx=SIN(travel>>4)>>1;bendy=SIN((travel>>5)+(travel>>6))>>2;
 for(i=0;i<14;i++){struct spark *s=sparks+i;if(s->life){s->life--;s->x+=s->vx;s->y+=s->vy;s->z-=speed-3;if(s->z<50)s->life=0;}}
 if(state==TITLE){px=SIN(timer)>>3;py=22+(SIN(timer*3>>1)>>4);vx=SIN(timer+64)>>5;}
 else if(state==PLAY){
  if(stick&4)vx-=2;else if(stick&8)vx+=2;else vx-=vx>0?1:vx<0?-1:0;if(stick&1)vy-=2;else if(stick&2)vy+=2;else vy-=vy>0?1:vy<0?-1:0;
  if(vx>14)vx=14;if(vx<-14)vx=-14;if(vy>12)vy=12;if(vy<-12)vy=-12;px+=vx>>2;py+=vy>>2;if(px>62){px=62;vx=0;}if(px<-62){px=-62;vx=0;}if(py>58){py=58;vy=0;}if(py<-58){py=-58;vy=0;}
  if(cool)cool--;if(fire&&!cool)for(i=0;i<6;i++)if(!shots[i].alive){struct shot *s=shots+i;s->alive=1;side^=1;s->x=px+(side?9:-9);s->y=py;s->z=170;cool=8;effect(1,9);break;}
  if(hurt&&!--hurt)heaven(0);
  if(!enemies[5].kind){ /* the boss sits in the last place */
   if(spawn)spawn--;else if(passed<14+levelnow*3){u8 r=rnd(16);passed++;add(r<7-(levelnow>4?3:0)?CRYSTAL:r<14?DRONE:ENERGY);spawn=70-(levelnow<8?levelnow*5:40)+rnd(30);if(enemies[5].kind){enemies[5].kind=NONE;}}
   else{for(i=0;i<5&&!enemies[i].kind;i++);if(i==5){struct enemy keep;add(BOSS);keep=enemies[0];enemies[0].kind=NONE;enemies[5]=keep;say("POZOR, BLIZI SE HVEZDA!",120);effect(4,60);}}
  }
 }
 for(i=0;i<6;i++){struct shot *s=shots+i;if(!s->alive)continue;s->z+=16;if(s->z>800){s->alive=0;continue;}
  for(j=0,e=enemies;j<6;j++,e++){s16 r=e->kind==BOSS?60:26;if(!e->kind||e->kind==ENERGY||ABS(s->z-e->z)>24||ABS(s->x-e->x)>r||ABS(s->y-e->y)>r)continue;s->alive=0;e->flash=5;effect(3,14);if(--e->hp<=0)kill(e);else burst(s->x,s->y,e->z-20,4,2);break;}}
 for(i=0;i<6;i++){struct shot *f=fires+i;if(!f->alive)continue;f->x+=f->vx;f->y+=f->vy;f->z-=speed+5;if(f->z<=150&&state==PLAY&&ABS((f->x>>4)-px)<15&&ABS((f->y>>4)-py)<13){f->alive=0;damage();}else if(f->z<60)f->alive=0;}
 for(i=0,e=enemies;i<6;i++,e++){
  if(!e->kind)continue;e->age++;if(e->flash)e->flash--;
  if(e->kind==BOSS){if(e->z>430)e->z-=speed;e->x=SIN(e->age)>>3;e->y=SIN(e->age*3>>1)>>3;if(state==PLAY&&e->z<600&&e->age%(levelnow>3?26:38)==0)shoot(e);continue;}
  e->z-=speed;if(e->kind==DRONE){e->x=e->homex+(SIN(e->age*2)>>3);e->y=e->homey+(SIN(e->age*3)>>4);if(state==PLAY&&e->z>330&&(e->age&63)==0)shoot(e);}
  if(e->z<165&&e->z>120&&state==PLAY&&ABS(e->x-px)<24&&ABS(e->y-py)<22){if(e->kind==ENERGY){e->kind=NONE;if(shield<6)shield++;points(30);effect(2,24);panel();say("ENERGIE!",50);}else if(!hurt){kill(e);damage();}}
  else if(e->z<60)e->kind=NONE;
 }
 if(message_for&&!--message_for)line("");
}
/* ---- picture */
static void draw(u16 t){
 s16 i,j;u8 order[6];s16 count=0;begin();camx=px*3>>2;camy=py*3>>2;tunnel();
 for(i=0;i<6;i++)if(enemies[i].kind&&enemies[i].z>64){for(j=count++;j>0&&enemies[order[j-1]].z<enemies[i].z;j--)order[j]=order[j-1];order[j]=i;}
 for(i=0;i<count;i++){const struct enemy *e=enemies+order[i];u8 a=e->age;tint=e->flash?9:6;tintshift=2;solid(bodies+e->kind,e->kind==DRONE?SIN(a*3)>>4:a*2,e->kind==DRONE?0:a*3,e->kind==DRONE?SIN(a*2)>>3:a,e->z,onx(e->x,e->z),ony(e->y,e->z));}
 if(state!=OVER&&!(hurt&&hurt&4)){tint=9;tintshift=2;solid(&ship,-vy*2,vx*2,vx*3,150,onx(px,150),ony(py,150));}
 sprites_begin();
 for(i=0;i<6;i++)if(shots[i].alive){s16 z=shots[i].z,k=z<300?0:z<520?1:2;sprite(onx(shots[i].x,z)-half[k],ony(shots[i].y,z)-8,column[k],width[k],4);}
 for(i=0;i<6;i++)if(fires[i].alive){s16 z=fires[i].z,k=z<240?0:z<420?1:2;sprite(onx(fires[i].x>>4,z)-half[k],ony(fires[i].y>>4,z)-8,column[k],width[k],5);}
 for(i=0;i<14;i++)if(sparks[i].life){s16 z=sparks[i].z,k=sparks[i].life<8?2:z<360?0:1;sprite(onx(sparks[i].x,z)-half[k],ony(sparks[i].y,z)-8,column[k],width[k],sparks[i].pal);}
 if(state!=OVER){if(t&2)sprite(onx(px,150)-3,ony(py+3,150)-8,4,2,4);if(state==PLAY)sprite(onx(px,430)-4,ony(py,430)-8,8,2,6);}
 sprites_end();
 if(state==TITLE){big(41,25,"DREAM",2,3,8);big(23,53,"TUNEL",3,6,2);big(20,50,"TUNEL",3,6,11);if(t&32)big(28,160,"STISKNI PALBU",1,2,8);}
 if(state==OVER)big(24,70,"KONEC",3,6,11);
}
static void input(void){ /* straight from the console, in the blank nothing is in the way */
 u8 s=~CON(0x280);stick=s>>4;fire=!(CON(0x0c)&0x80);{u8 b=~CON(0x282);u8 p=b&8;if(p&&!oldpause&&state==PLAY){paused^=1;line(paused?"PAUZA":"");}oldpause=p;if(b&1&&state!=TITLE){state=TITLE;timer=0;paused=0;}}
}
int main(void){
 u16 last,textat=0,fine=0;s16 k;setup();put(stats,"SKORE 00000   ENERGIE ......   UROVEN 01");levelnow=0;newlevel(0);
 REG(6)=(0x13800L>>11);first();last=frames;state=TITLE;
 for(;;){
  u16 now=frames,n=now-last;last=now;if(n>6)n=6;input();
  if(!paused){while(n--)tick();
   if(state==TITLE){fine+=frames==now?2:3;while(fine>=4){fine-=4;if(++textat>=sizeof(message)-44)textat=0;}for(k=0;k<42;k++)scroller[k]=message[textat+k];LISTS[0x1f14]=-fine;LISTS[0x1f19]=84-fine;if(fire&&!oldfire)start();}
   else if(state==OVER&&timer>60&&(fire&&!oldfire||timer>600)){state=TITLE;timer=0;memset(enemies,0,sizeof(enemies));newlevel(0);}
   oldfire=fire;draw(now);show();}
 }
}
