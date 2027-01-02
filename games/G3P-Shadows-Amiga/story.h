/* SHADOWS: the case itself, the same on every machine with a 68000: rooms, things, fights, puzzles, notebook, endings and menus. The machine's file
 * (game.c) brings the card, the screen, the sound, the sticks and these: panel_text(x,y,s,n,ink,big), page_text(the same, x in bytes of 40),
 * MIDDLE_Y(camera), MIDDLE_LOW, CARD_X(x), page_clear(), page_show(), page(), wipe(), say_at(), CLEAR_FIGHT_LINE(p,y), CLEAR_BARS(i), load_room(), PROBE. GPL-3.0-only. */
/* ---- the things */
struct spot{u8 room;s16 x,y,z;s16 sx,sz;u8 name,say,item,door;s16 ex,ez,et;}; /* where to stand (sx,sz), where the thing is */
#include "spots.h"
/* ---- the man, the dog: a body is moved by lists of frames of eleven matrices */
struct body{s16 x,z,turn;u8 move,blend;u16 time;s16 pose[132] __attribute__((aligned(4))),from[132] __attribute__((aligned(4)));};
static struct body M,D;
static void start_move(struct body *a,u8 m){if(a->move==m)return;{const u32 *p=(const u32*)a->pose;u32 *q=(u32*)a->from;s16 i=65;do*q++=*p++;while(--i>=0);}a->move=m;a->time=0;a->blend=7;}
static void make_pose(struct body *who){
 const struct frame_list *l=&lists[who->move];u16 n,k;const s16 *a,*b;s16 *o=who->pose;s16 i;u16 t=who->time,whole_list=mul(l->count-1,l->ticks);
 if(l->loop)t=modu(t,whole_list);else if(t>whole_list)t=whole_list;n=divu(t,l->ticks);k=divu(modu(t,l->ticks)<<2,l->ticks);if(k==3){k=0;n++;}if(n>=l->count-1){n=l->count-1;k=0;}
 a=frames_at+mul(l->first+n,132);b=a+132;
 if(k)for(i=131;i>=0;i--)*o++=(*a+++*b++)>>1;else{const u32 *p=(const u32*)a;u32 *q=(u32*)o;for(i=65;i>=0;i--)*q++=*p++;}
 if(who->blend){o=who->pose;a=who->from;if(who->blend>2)for(i=131;i>=0;i--,o++)*o=(*o+*a++)>>1;else for(i=131;i>=0;i--,o++)*o+=(*a++-*o)>>2;}
}
static void tick(struct body *a){a->time++;if(a->blend)a->blend--;}
/* ---- space and cameras */
static const struct view *cam;static struct view steady;
static void to_camera(s16 x,s16 y,s16 z,s16 *o){s16 i;const s16 *r=cam->r;x-=cam->eye[0];y-=cam->eye[1];z-=cam->eye[2];for(i=0;i<3;i++,r+=3)*o++=(mul(r[0],x)+mul(r[1],y)+mul(r[2],z))>>14;}
static u8 in_front(const s16 *o,s16 x,s16 z){const s16 *e=cam->eye;return e[0]<o[0]&&x<o[0]||e[0]>o[2]&&x>o[2]||e[2]<o[1]&&z<o[1]||e[2]>o[3]&&z>o[3];}
static s32 score(u8 c){
 s16 t[3],x,top;s32 s;const struct view *old=cam;cam=&views[cam0[room]+c];to_camera(M.x,-9*256,M.z,t);if(t[2]<14*256){cam=old;return 30000;}
 x=divs(mul(200,t[0]),t[2]);if(x<0)x=-x;top=divs(mul(200,t[1]),t[2]);s=t[2]>>2;if(x>100)s+=mul(x-100,120);if(top>40)s+=mul(top-40,120);if(top<-45)s+=mul(-45-top,120);
 {const struct mask *m=masks+mask_from[cam0[room]+c],*e=masks+mask_from[cam0[room]+c+1];x=160+divs(mul(200,t[0]),t[2]);top+=MIDDLE_Y(cam0[room]+c);for(;m<e;m++)if(x>m->x+4&&x<m->x+(s16)m->w-4&&top>m->y&&top<m->y+(s16)m->h&&!in_front(bodies_floor[room]+m->body*4,M.x,M.z)){s+=2600;break;}}
 cam=old;return s;
}
static void choose_camera(u8 now){
 s16 c,b=camera;s32 best;if(!now&&((u16)(ticks-camera_since)<70||ticks&7))return;if(now)b=0;best=score(b);if(!now){if(best<5000)return;best-=1500;}
 for(c=0;c<ncam[room];c++)if(c!=b){s32 s=score(c);if(s<best){best=s;b=c;}}
 if(b!=camera||now){camera=b;camera_since=ticks;}cam=&views[cam0[room]+camera];
}
static u16 flags;static u8 heading,ended,blinded;static s16 foe;static u8 phase;
#define F_GEAR 1
#define F_FILTER 2
#define F_SIGNAL 4
#define F_SLOT 8
#define F_OPEN 16
#define F_REVIEW 32
#define F_WATCHER 64
#define F_NEGATIVE 128
static u32 taken;static u8 mirror,ghost;static struct body G;static u8 clues,knocked,dog,dog_state,dog_wait,health,prey,chair_moves;static s16 chair_x;
#define HAS(i) (taken&(1L<<(i)))
static void light(s16 x,s16 z){
 const s16 *l=lamps[room],*r=cam->r;s16 v[3],i,d;v[0]=(l[0]-x)>>8;v[1]=(l[1]+(8<<8))>>8;v[2]=(l[2]-z)>>8;d=root(mul(v[0],v[0])+mul(v[1],v[1])+mul(v[2],v[2]))+1;for(i=0;i<3;i++)v[i]=divs(mul(v[i],126),d);
 B(0x27);B(4);for(i=0;i<3;i++,r+=3){d=(mul(r[0],v[0])+mul(r[1],v[1])+mul(r[2],v[2]))>>14;B(d);}B(1);
}
#ifndef CARD_X
#define CARD_X(x) (x)                        /* a card 160 across halves it */
#endif
static void shade(s16 x,s16 z,s16 wide){
 s16 t[3];to_camera(x,0,z,t);if(t[2]<700)return;
 {s16 w=divs(mul(200,wide<<8),t[2]),h=mul(divs(mul(200,8*256),t[2]),cam->r[7])>>14,px=160+divs(mul(200,t[0]),t[2]),py=MIDDLE_Y(cam0[room]+camera)+divs(mul(200,t[1]),t[2]);if(h<2)h=2;if(px>-60&&px<380&&w>0){B(10);B(10);B(42);W(CARD_X(px-(w>>1)));W(py-(h>>1));W(CARD_X(w));W(h);B(KEY);}}
}
/* the place and the turn of a body, as the camera sees it */
static u8 place(s16 x,s16 z,s16 turn){
 s16 c=COS(turn),s=SIN(turn),V[12] __attribute__((aligned(4))),t[3],i;const s16 *r=cam->r;to_camera(x,0,z,t);if(t[2]<700)return 0;
 for(i=0;i<3;i++,r+=3){V[i*4]=(mul(r[0],c)-mul(r[2],s))>>20;V[i*4+1]=r[1]>>6;V[i*4+2]=(mul(r[0],s)+mul(r[2],c))>>20;V[i*4+3]=t[i];}
 light(x,z);matrix(0x29,V);
 {s16 VZ[3];VZ[0]=V[8];VZ[1]=V[9];VZ[2]=V[10];for(i=0;i<3;i++)depth_row[i]=VZ[i];}return 1;
}
static void piece(u8 b){B(0x26);B(5);B(b<14?40:41);W(b<14?part_at[b]:part_at[b]-part_at[extra_from]);W(part_at[b+1]-part_at[b]);}
/* eleven bones, far ones first; part: the first of them in the packets */
static void draw_body(struct body *a,u8 part){
 s16 i,k,n,z[11];u8 order[11];const s16 *m;if(!place(a->x,a->z,a->turn))return;
 for(i=0,m=a->pose;i<11;i++,m+=12){const s8 *q=middle[part==14?i+11:i];s16 p[3];for(k=0;k<3;k++)p[k]=(mul(m[k*4+1],q[1])>>3)+(mul(m[k*4+2],q[2])>>3)+m[k*4+3];z[i]=(mul(depth_row[0],p[0])+mul(depth_row[1],p[1])+mul(depth_row[2],p[2]))>>8;for(k=i;k>0&&z[order[k-1]]<z[i];k--)order[k]=order[k-1];order[k]=i;}
 for(n=0;n<11;n++){u8 b=order[n];matrix(0x23,a->pose+mul(b,12));piece(part+b);if(!part&&b==6&&HAS(ITEM_POKER))piece(11);}
}
/* through a door as in STINY: it creaks open and he goes in, while the next room goes to the card */
static u16 door_from,door_last;
static void door_tick(void){
 u16 t=ticks-door_from,a;s16 z,i;static s16 V[12] __attribute__((aligned(4))),T[12] __attribute__((aligned(4)));
 if((u16)(ticks-door_last)<4)return;door_last=ticks;a=t<18?0:(t-18)*5;if(a>215)a=215;z=t<40?6400:t>95?900:6400-mul(t-40,100);
 for(i=0;i<12;i++)V[i]=T[i]=0;V[0]=V[5]=V[10]=256;V[3]=-5*256;V[7]=9*256;V[11]=z;
 begin();clear(0);B(0x27);B(4);B(-40);B(-60);B(-100);B(1);matrix(0x29,V);T[0]=T[5]=T[10]=256;matrix(0x23,T);piece(12);
 T[0]=T[10]=COS(a)>>6;T[2]=-(SIN(a)>>6);T[8]=SIN(a)>>6;matrix(0x23,T);piece(13);finish(panel_colours);
}
static void draw_chair(void){static const s16 one[12] __attribute__((aligned(4)))={256,0,0,0,0,256,0,0,0,0,256,0};if(!place(chair_x,30*256,0))return;matrix(0x23,one);piece(25);}
static void cover(const u8 *front){u8 c=cam0[room]+camera;const struct mask *m=masks+mask_from[c];u8 id=3+mask_from[c]-mask_from[cam0[room]];s16 n=mask_from[c+1]-mask_from[c];while(n--){if(!front[m->body])blit(id,m->x,m->y,KEY);id++;m++;}}
static u8 near_spot(void){
 u8 i,b=255;s32 best=mul(8*256/16,8*256/16);for(i=0;i<SPOTS;i++){const struct spot *p=spots+i;s16 dx,dz;s32 d;if(p->room!=room||p->item&&HAS(p->item)||p->name==T_DOG&&dog_state!=2)continue;dx=(M.x-p->sx)>>4;dz=(M.z-p->sz)>>4;d=mul(dx,dx)+mul(dz,dz);if(d<best){best=d;b=i;}}return b;
}
static void glints(void){ /* what can be taken blinks, nobody has to hunt for pixels */
 u8 i;for(i=0;i<SPOTS;i++){const struct spot *p=spots+i;s16 t[3],x,y;if(p->room!=room||!p->item||HAS(p->item)||(ticks&32))continue;to_camera(p->x,p->y,p->z,t);if(t[2]<1024)continue;x=160+divs(mul(200,t[0]),t[2]);y=MIDDLE_Y(cam0[room]+camera)+divs(mul(200,t[1]),t[2]);if(x<2||x>316||y<2||y>MIDDLE_LOW)continue;rect(x-2,y,5,1,7);rect(x,y-2,1,5,7);}
}
#define DOG_HERE (room==1&&dog_state)
static u8 glare;static u16 glared[16];
static const u16 *lit(const u16 *p){ /* lightning, or the red light he sends */
 u8 i;if(!glare)return p;for(i=0;i<16;i++){u16 c=p[i],r=c>>8&15,g=c>>4&15,b=c&15;if(glare==1){r=r+5>15?15:r+5;g=g+6>15?15:g+6;b=b+8>15?15:b+8;}else if(glare==2){r=r+7>15?15:r+7;g>>=1;b>>=1;}else{r>>=2;g>>=2;b>>=2;}glared[i]=i==15?c:r<<8|g<<4|b;}return glared;
}
static void draw_scene(void){
 u8 front[8],c=cam0[room]+camera,who[4],n=0,i,k;s16 deep[4],ax[4],az[4],t[3];const s16 *o=bodies_floor[room];
 who[0]=0;ax[0]=M.x;az[0]=M.z;n=1;if(DOG_HERE){who[n]=1;ax[n]=D.x;az[n]=D.z;n++;}if(room==2){who[n]=2;ax[n]=chair_x;az[n]=30*256;n++;}if(ghost){who[n]=3;ax[n]=G.x;az[n]=G.z;n++;}
 make_pose(&M);if(DOG_HERE)make_pose(&D);if(ghost)make_pose(&G);
 begin();blit(camera,0,0,255);
 for(i=0;i<n;i++){to_camera(ax[i],0,az[i],t);deep[i]=t[2];}
 for(k=0;k<n;k++){u8 far=0;for(i=1;i<n;i++)if(deep[i]>deep[far])far=i;deep[far]=-32000;
  {s16 x=ax[far],z=az[far];u8 w=who[far];for(i=0;i<8;i++)front[i]=in_front(o+i*4,x,z);if(w!=2)shade(x,z,w==1?7:8);if(!w)draw_body(&M,0);else if(w==1)draw_body(&D,14);else if(w==2)draw_chair();else draw_body(&G,room==4?37:26);cover(front);}}
 glints();finish(lit(palettes[c]));
 PROBE[0]=room;PROBE[1]=camera;PROBE[2]=M.x>>8;PROBE[3]=M.z>>8;PROBE[4]=taken;PROBE[5]=clues;PROBE[7]=lang;PROBE[8]=taken>>8;PROBE[9]=health;PROBE[10]=room==4?foe:prey;PROBE[11]=room==4?phase:dog_state;PROBE[12]=taken>>16;PROBE[13]=flags;PROBE[14]=flags>>8;
}
/* ---- walking */
static u8 open_floor(s16 x,s16 z){const s16 *o=solids[room];s16 n=solid_count[room];if(x<768||z<768||x>sizes[room][0]-768||z>sizes[room][1]-768)return 0;if(room==4){s16 dx=(x-36*256)>>4,dz=(z-36*256)>>4;if(mul(dx,dx)+mul(dz,dz)>mul(27*16,27*16))return 0;}while(n--){if(x>o[0]-665&&x<o[2]+665&&z>o[1]-665&&z<o[3]+665)return 0;o+=4;}return 1;}
static void walk(u8 s){
 s16 d=-1,e;u8 dir=s&15;if(!dir)steady=*cam;if(dir){s16 x=0,z=0,q;const s16 *r=steady.r;q=(dir&8?1:0)-(dir&4?1:0);x+=q*(r[0]>>6);z+=q*(r[2]>>6);q=(dir&1?1:0)-(dir&2?1:0);{s16 a=r[6]>>6,b=r[8]>>6,l=root(mul(a,a)+mul(b,b))+1;x+=q*divs((s32)a<<8,l);z+=q*divs((s32)b<<8,l);}if(x|z)d=angle(x,z);}
 if(d<0){start_move(&M,MAN_IDLE);return;}
 start_move(&M,MAN_WALK);e=(d-M.turn)&1023;if(e>512)e-=1024;if(e>40)e=40;if(e<-40)e=-40;M.turn=(M.turn+e)&1023;
 {s16 dx=mul(SIN(d),70)>>14,dz=mul(COS(d),70)>>14;if(open_floor(M.x+dx,M.z))M.x+=dx;if(open_floor(M.x,M.z+dz))M.z+=dz;}
 if(M.time&&!modu(M.time,16))effect(3,18);
}
static void stand(s16 x,s16 z,s16 turn){M.x=x;M.z=z;M.turn=turn;M.move=MAN_WALK;start_move(&M,MAN_IDLE);M.blend=0;make_pose(&M);}
/* ---- the panel during the game */
static u8 label=255;static u16 message;
static void hint(u8 i){
 wipe();label=i;message=0;if(i==255)return;{const char *a=S(T_LOOK),*b=S(spots[i].name);s16 n=length(a),m=length(b),x=20-((n+m)>>1);panel_text(x,22,a,n,10,0);panel_text(x+n,22,b,m,1,0);}
}
static void tell(u8 id){wipe();say_at(14,S(id),1);message=200;label=254;}
/* three short knocks and a long one, once, when he first comes near the door */
static void knock(void){
 u16 t=0;u8 k=0;static const u8 at[4]={1,18,35,62};start_move(&M,MAN_IDLE);while(t<130){u16 n=elapsed();while(n--){t++;tick(&M);if(k<4&&t>=at[k]){effect(k<3?2:4,64);k++;}}draw_scene();}tell(T_KNOCK);
}
static void enter(const struct spot *p){
 settle();wipe();label=255;ghost=0;door_from=door_last=ticks;effect(7,64);opening=1;load_room(p->door-1);while((u16)(ticks-door_from)<108)door_tick();opening=0;
 stand(p->ex,p->ez,p->et);camera=0;choose_camera(1);steady=*cam;draw_scene();draw_scene();settle();before=48;elapsed();hint(255);
}
static void read_letter(u8 id){settle();page(S(id),1);before=48;wait_press(60000);leave_page();}
/* one step of the stick or of a button */
static u8 edge(u8 *old){u8 s,e;elapsed();s=stick;e=s&~*old;*old=s;return e;}
static void book(void){
 u8 at=0,old=63,e,again=1;settle();
 for(;;){if(again){again=0;page(S(T_W1+at),1);say_at(40,S(T_BOOKHELP),10);}e=edge(&old);if(e&4&&at){at--;again=1;effect(2,20);}if(e&8&&at<4){at++;again=1;effect(2,20);}if(e&48)break;}
 before=48;leave_page();
}
static u8 wheel[4];
static u8 lock(void){
 u8 at=0,old=63,e,again=1,open=0;s16 k;settle();page_clear();for(k=0;k<16;k++)page_colours[k]=0;page_colours[1]=0x864;page_colours[2]=0xfda;wipe();say_at(16,S(T_LOCKHELP),10);page_show();
 for(;;){if(again){again=0;for(k=0;k<4;k++){char d='0'+wheel[k];page_text(13+k*4,90,&d,1,k==at?2:1,1);page_text(13+k*4,110,k==at?"^":" ",1,2,1);}}
  e=edge(&old);if(e&4&&at){at--;again=1;}if(e&8&&at<3){at++;again=1;}if(e&1){wheel[at]=wheel[at]==9?0:wheel[at]+1;again=1;}if(e&2){wheel[at]=wheel[at]?wheel[at]-1:9;again=1;}if(e&15)effect(2,24);
  if(e&32)break;if(e&16){open=wheel[0]==1&&wheel[1]==7&&wheel[2]==1&&wheel[3]==1;if(open)break;effect(6,40);wipe();say_at(16,S(T_STUCK),1);{u16 t=0;while(t<60)t+=elapsed();}wipe();say_at(16,S(T_LOCKHELP),10);}}
 before=48;leave_page();return open;
}
/* a choice of up to four lines */
static u8 choose(u8 title,const u8 *item,u8 n){
 u8 old=63,e,at=0,again=1;s16 k;settle();page_clear();for(k=0;k<16;k++)page_colours[k]=0;page_colours[1]=0x766;page_colours[2]=0xfda;page_colours[3]=0xc83;
 {const char *q=S(title);page_text(20-(length(q)>>1),40,q,length(q),3,0);}wipe();page_show();PROBE[6]=5;
 for(;;){if(again){again=0;for(k=0;k<n;k++){const char *q=S(item[k]);s16 l=length(q),x=20-l;page_text(x<0?0:x,80+k*22,q,l,k==at?2:1,1);}}e=edge(&old);if(e&1&&at){at--;again=1;effect(2,30);}if(e&2&&at<n-1){at++;again=1;effect(2,30);}if(e&48)break;}
 before=48;effect(1,30);leave_page();return at;
}
static void pause_for(u16 limit){u16 t=0;while(t<limit){u16 n=elapsed();t+=n;while(n--){tick(&M);}draw_scene();}}
static void show_dial(void){
 u8 old=63,e,again=1;settle();page_clear();{s16 k;for(k=0;k<16;k++)page_colours[k]=0;}page_colours[1]=0x864;page_colours[2]=0xfda;wipe();say_at(16,S(T_DIALHELP),10);{const char *q=S(T_BEARING);page_text(20-(length(q)>>1),60,q,length(q),1,0);}page_show();
 for(;;){if(again){u16 v=heading*45;char d[3];again=0;d[0]='0'+divu(v,100);d[1]='0'+modu(divu(v,10),10);d[2]='0'+modu(v,10);page_text(17,90,d,3,2,1);}e=edge(&old);if(e&4){heading=(heading+7)&7;again=1;effect(3,50);}if(e&8){heading=(heading+1)&7;again=1;effect(3,50);}if(e&48)break;}
 before=48;leave_page();
}
/* three short and a long one: the light answers only if the wheel, the glass and the bearing are right */
static void signal(void){
 u8 code[4],n=0,old=63,e,again=1,i,send=0;settle();page_clear();{s16 k;for(k=0;k<16;k++)page_colours[k]=0;}page_colours[1]=0x864;page_colours[2]=0xfda;wipe();say_at(16,S(T_SIGHELP),10);page_show();
 for(;;){if(again){again=0;for(i=0;i<4;i++){char d=i<n?code[i]?'-':'.':'_';page_text(13+i*4,90,&d,1,2,1);}}e=edge(&old);
  if(e&4&&n<4){code[n++]=0;again=1;effect(2,40);}if(e&8&&n<4){code[n++]=1;again=1;effect(6,40);}if(e&2){n=0;again=1;}if(e&32)break;if(e&16&&n==4){send=1;break;}}
 before=48;leave_page();if(!send)return;
 hint(255);for(i=0;i<4;i++){glare=flags&F_FILTER?2:1;effect(code[i]?4:2,56);pause_for(code[i]?40:12);glare=0;pause_for(14);}
 if(!(flags&F_FILTER)||heading!=7||code[0]||code[1]||code[2]||!code[3]){tell(T_NOANSWER);return;}
 pause_for(120);for(i=0;i<4;i++){glare=1;effect(i<3?2:4,40);pause_for(i<3?8:30);glare=0;pause_for(16);}
 flags|=F_SIGNAL;clues|=0;tell(T_ANSWER);if(flags&F_SLOT){flags|=F_OPEN;pause_for(90);effect(2,64);tell(T_D_BOXOPEN);}
}
static void epilogue(const u8 *p,u8 n){while(n--){page(S(*p++),0);wait_press(700);}}
static void close_case(void){
 static const u8 yn[2]={T_YES,T_NO},a[3]={T_A1,T_A2,T_A3},b[4]={T_B1,T_B2,T_B3,T_B4},c[2]={T_C1,T_C2},c2[3]={T_C3,T_C4,T_C5};
 if(choose(T_END,yn,2))return;playing=0;settle();
 if(flags&F_REVIEW&&flags&F_SIGNAL){if(HAS(ITEM_LEDGER)&&flags&F_NEGATIVE&&clues&1){epilogue(c,2);page("",0);effect(6,64);{u16 t=0;while(t<120)t+=elapsed();}page_colours[0]=0xfff;page_show();effect(5,64);{u16 t=0;while(t<12)t+=elapsed();}page_colours[0]=0;page_show();{u16 t=0;while(t<60)t+=elapsed();}epilogue(c2,3);PROBE[15]=3;}else{epilogue(b,4);PROBE[15]=2;}}
 else{epilogue(a,3);page("",0);effect(2,64);{u16 t=0;while(t<100)t+=elapsed();}PROBE[15]=1;}
 ended=1;
}
static void review(void){
 static const u8 names[4]={T_N1,T_N2,T_N3,T_N4},hows[4]={T_H1,T_H2,T_H3,T_H4};u8 a=choose(T_WHO,names,4),b=choose(T_WHAT,hows,4);
 wipe();if(a==1&&b==1){flags|=F_REVIEW;say_at(14,S(T_RIGHT),1);}else say_at(14,S(T_WRONG),1);wait_press(60000);
}
/* ---- the notebook: what he has found, to be read again */
static const u8 evidence[8]={T_EVIDENCE,T_E_CUP,T_E_ELEANOR,T_E_ROPE,T_E_COLLAR,T_E_BLOOD,T_E_BLANKETS,T_E_WATCHER},proof[8]={T_L_HEEL,T_L_CUP,T_L_ELEANOR,T_L_ROPE,T_L_COLLAR,T_L_BLOOD,T_L_BLANKETS,T_L_WATCHER};
static void notebook(void){
 u8 list[40],say[40],letter[40],n=0,at=0,i,again=1,s,old;
 for(i=1;i<=THINGS;i++)if(HAS(i)){list[n]=item_name[i];say[n]=0;for(s=0;s<SPOTS;s++)if(spots[s].item==i)say[n]=spots[s].say;if(i==ITEM_KEY)say[n]=T_G_KEY;if(i==ITEM_COMPASS||i==ITEM_PHOTO)say[n]=T_OPENED;letter[n]=0;n++;}
 for(i=ITEM_BANDAGES;i<=ITEM_GEAR;i++)if(HAS(i)){list[n]=T_BANDAGES+i-ITEM_BANDAGES;say[n]=i==ITEM_BANDAGES?T_G_BANDAGES:T_LOOT;letter[n]=0;n++;}
 list[n]=T_LETTER1;letter[n]=T_LETTER;n++;if(HAS(ITEM_NOTE2)){list[n]=T_LETTER2;letter[n]=T_LETTERB;n++;}if(HAS(ITEM_LETTER3)){list[n]=T_LETTER3;letter[n]=T_LETTERC;n++;}if(HAS(ITEM_LETTER4)){list[n]=T_LETTER4;letter[n]=T_LETTERD;n++;}if(HAS(ITEM_LETTER5)){list[n]=T_LETTER5;letter[n]=T_LETTERE;n++;}
 if(HAS(ITEM_LEDGER)){list[n]=T_LEDGER;say[n]=T_D_LEDGER;letter[n]=0;n++;list[n]=T_NEGATIVE;say[n]=T_D_NEG;letter[n]=0;n++;}
 for(i=0;i<8;i++)if(clues&(1<<i)){list[n]=evidence[i];say[n]=proof[i];letter[n]=0;n++;}if(!(flags&F_REVIEW)&&HAS(ITEM_PHOTO)&&HAS(ITEM_LOCKET)&&HAS(ITEM_MAGNIFIER)&&HAS(ITEM_LETTER3)){list[n]=T_REVIEW;letter[n]=0;n++;}if(flags&F_WATCHER){list[n]=T_CLOSE;letter[n]=0;n++;}list[n]=T_BACK;letter[n]=0;n++;
 settle();start_move(&M,MAN_IDLE);while(stick&48)elapsed();old=stick;
 for(;;){if(again){s16 k,first=at<2?0:at-1;again=0;wipe();say_at(2,S(T_NOTEBOOK),10);for(k=0;k<3&&first+k<n;k++){const char *q=S(list[first+k]);panel_text(20-(length(q)>>1),16+k*12,q,length(q),first+k==at?1:3,0);if(first+k==at)panel_text(18-(length(q)>>1),16+k*12,">",1,10,0);}}
  elapsed();s=stick;
  if(s&1&&!(old&1)&&at){at--;again=1;effect(2,20);}if(s&2&&!(old&2)&&at<n-1){at++;again=1;effect(2,20);}
  if(s&32&&!(old&32))break;
  if(s&16&&!(old&16)){before=48;if(list[at]==T_BACK)break;if(list[at]==T_REVIEW){review();break;}if(list[at]==T_CLOSE){close_case();if(ended)return;break;}
   if(HAS(ITEM_MAGNIFIER)&&(list[at]==T_PHOTO||list[at]==T_LOCKET||list[at]==T_NEGATIVE)){wipe();say_at(14,S(list[at]==T_PHOTO?T_D_PHOTO:list[at]==T_LOCKET?T_D_LOCKET:T_D_NEG2),1);wait_press(60000);if(list[at]==T_PHOTO){wipe();say_at(14,S(T_D_ANCHORS),1);wait_press(60000);}if(list[at]==T_NEGATIVE)flags|=F_NEGATIVE;again=1;old=stick;continue;}if(list[at]==T_WRECK)book();else if(letter[at])read_letter(letter[at]);else{wipe();say_at(14,S(say[at]),1);wait_press(60000);}again=1;s=stick;}
  old=s;}
 before=48;hint(255);
}
static void take(u8 i){taken|=1L<<i;effect(1,40);}
static void act(u8 i){
 const struct spot *p=spots+i;if(p->name==T_STAIRS&&!HAS(ITEM_IRONKEY)){effect(2,30);tell(T_D_LOCKED2);return;}
 if(p->door){enter(p);return;}
 if(p->name==T_NOTE2){take(ITEM_NOTE2);read_letter(T_LETTERB);hint(255);return;}
 if(p->item==ITEM_WRECK){take(p->item);book();tell(p->say);return;}
 if(p->item){take(p->item);tell(p->say);return;}
 if(p->name==T_BEDA&&!HAS(ITEM_LETTER4)){take(ITEM_LETTER4);read_letter(T_LETTERD);hint(255);return;}
 if(p->name==T_BEDB&&HAS(ITEM_MAGNIFIER)){clues|=32;effect(1,40);tell(T_D_SALT);return;}
 if(p->name==T_BLANKET)clues|=64;
 if(p->name==T_CHEST&&!HAS(ITEM_IRONKEY)){if(!lock()){hint(255);return;}{u8 k;for(k=ITEM_IRONKEY;k<=ITEM_GEAR;k++)take(k);}take(ITEM_LETTER5);mirror=1;effect(7,56);read_letter(T_LETTERE);tell(T_LOOT);return;}

 if(p->name==T_CHART&&HAS(ITEM_COMPASS)){effect(2,30);tell(T_D_BEARINGS);return;}
 if(p->name==T_GEARBOX){if(flags&F_GEAR)tell(T_D_GEARS);else if(HAS(ITEM_GEAR)){flags|=F_GEAR;effect(1,64);tell(T_D_GEARS);}else tell(T_D_NOGEAR);return;}
 if(p->name==T_HOLDER){if(HAS(ITEM_FILTER)){flags|=F_FILTER;effect(1,40);tell(T_D_FILTER);}else tell(T_D_HOLDER);return;}
 if(p->name==T_DIAL){show_dial();hint(255);return;}
 if(p->name==T_LEVER){if(flags&F_GEAR)signal();else{effect(2,30);tell(T_D_STUCK);}return;}
 if(p->name==T_SLOT){if(flags&F_OPEN){if(HAS(ITEM_LEDGER))tell(T_D_HIDDEN);else{take(ITEM_LEDGER);take(ITEM_NEGATIVE);tell(T_D_SECRET);}}
   else if(HAS(ITEM_LOCKET)&&HAS(ITEM_MAGNIFIER)){if(!(flags&F_SLOT)){flags|=F_SLOT;effect(1,40);tell(T_D_FIT);if(flags&F_SIGNAL){flags|=F_OPEN;}}else tell(T_D_FIT);}else tell(HAS(ITEM_MAGNIFIER)?T_D_ANCHOR:T_D_ORNAMENT);return;}
 if(p->name==T_PRINTS&&HAS(ITEM_MAGNIFIER)){clues|=1;tell(T_D_HEEL);return;}
 if(p->name==T_OLDCUP&&HAS(ITEM_MAGNIFIER)){effect(1,40);tell(T_D_INITIALS);if(!(clues&2))chair_moves=1;clues|=2;return;}
 if(p->name==T_BOARD&&HAS(ITEM_MAGNIFIER)){if(HAS(ITEM_KEY))tell(T_D_NOBOARD);else if(HAS(ITEM_KNIFE)){take(ITEM_KEY);tell(T_G_KEY);}else tell(T_D_LOOSE);return;}
 if(p->name==T_DRAWER&&HAS(ITEM_KEY)){if(HAS(ITEM_LETTER3)){tell(T_D_DRAWER2);return;}take(ITEM_COMPASS);take(ITEM_PHOTO);take(ITEM_LETTER3);read_letter(T_LETTERC);tell(T_OPENED);return;}
 if(p->name==T_FIRE)clues|=4;
 if(p->name==T_DOG)clues|=16;
 if(p->name==T_CRATE&&dog_state==2){clues|=8;effect(1,40);tell(T_D_ROPE);return;}
 if(p->name==T_CABINET){tell(T_D_EMPTY);return;}
 effect(2,30);tell(p->say);
}
/* ---- the starving dog: he growls, leaps and then is open for a moment. Nobody dies here: twenty of a hundred is the least that is left */
enum{COMING,GROWLING,LEAPING,OPEN,AWAY,REELING};
static u8 guard_on,swing,hurt;static u16 called;
static void fight_line(u8 id){s16 y,p;if(called==id)return;called=id;CLEAR_FIGHT_LINE(p,y);say_at(30,S(id),id==T_F_GUARD?10:1);}
static void bars(void){
 char s[40];s16 n=0,i,h=divu(health+9,10),f=divu(prey+2,3);const char *q;for(q=S(T_YOU);*q;q++)s[n++]=*q;for(i=0;i<10;i++)s[n++]=i<h?'#':'.';for(q=S(T_FOE);*q;q++)s[n++]=*q;for(i=0;i<10;i++)s[n++]=i<f?'#':'.';
 CLEAR_BARS(i);panel_text(20-(n>>1),14,s,n,1,0);
}
static s16 apart(void){s16 dx=(D.x-M.x)>>4,dz=(D.z-M.z)>>4;return root(mul(dx,dx)+mul(dz,dz))>>4;} /* in units of ten centimetres */
static void slide(struct body *a,s16 d,s16 speed){s16 dx=mul(SIN(d),speed)>>14,dz=mul(COS(d),speed)>>14;if(open_floor(a->x+dx,a->z))a->x+=dx;if(open_floor(a->x,a->z+dz))a->z+=dz;}
static void dog_does(u8 what,u8 move,u8 wait){phase=what;dog_wait=wait;D.move=255;start_move(&D,move);}
static void dog_calms(void){dog_state=2;dog=0;D.x=42*256;D.z=49*256;D.turn=640;start_move(&D,DOG_LIE);}
static void fight_tick(u8 s,u8 strike){
 s16 to=angle(D.x-M.x,D.z-M.z),d=apart(),back=(to+512)&1023;
 tick(&M);tick(&D);M.turn=to;if(phase!=LEAPING)D.turn=back;
 if(hurt){hurt--;slide(&M,back,30);}
 else if(swing){swing++;if(swing==13){if(d<=11&&phase!=LEAPING&&phase!=REELING){prey=prey>15?prey-15:0;effect(5,64);fight_line(T_F_HIT);bars();dog_does(REELING,DOG_HURT,34);}else{effect(6,30);fight_line(T_F_FAR);}}if(swing>22)swing=0;}
 else if(strike){swing=1;start_move(&M,MAN_IDLE);start_move(&M,MAN_STRIKE);effect(6,40);}
 else if(s&2){start_move(&M,MAN_GUARD);}
 else if(s&1&&d>7){start_move(&M,MAN_WALK);slide(&M,to,56);}
 else if(s&12){start_move(&M,MAN_WALK);slide(&M,back,56);}
 else start_move(&M,MAN_IDLE);
 guard_on=!swing&&!hurt&&s&2;
 if(dog_wait)dog_wait--;
 switch(phase){
 case COMING:if(d>13)slide(&D,back,66);else{effect(4,50);dog_does(GROWLING,DOG_GROWL,60);fight_line(T_F_GUARD);}break;
 case GROWLING:if(!dog_wait){dog_does(LEAPING,DOG_LUNGE,20);effect(2,50);}break;
 case LEAPING:if(dog_wait>4&&d>7)slide(&D,D.turn,150);if(dog_wait==6){if(d<=10){if(guard_on){effect(2,64);fight_line(T_F_BLOCK);}else{health=health>25?health-5:20;hurt=14;start_move(&M,MAN_HURT);effect(5,48);fight_line(T_F_BITE);bars();}}}if(!dog_wait){dog_does(OPEN,DOG_STAND,55);fight_line(T_F_STRIKE);}break;
 case OPEN:if(!dog_wait)dog_does(AWAY,DOG_WALK,30);break;
 case AWAY:slide(&D,to,48);D.turn=to;if(!dog_wait){dog_does(COMING,DOG_WALK,0);fight_line(T_F_MOVES);}break;
 case REELING:if(dog_wait>20)slide(&D,to,80);if(!dog_wait)dog_does(AWAY,DOG_WALK,24);break;
 }
}
static void fight(void){
 u16 n;u8 was=stick&16,threw=0;
 dog_state=1;health=100;prey=30;swing=hurt=0;called=0;D.x=47*256;D.z=8*256;D.turn=0;D.move=DOG_STAND;D.time=0;D.blend=0;make_pose(&D);D.move=DOG_WALK;effect(4,64);
 wipe();say_at(30,S(T_DOGCOMES),10);dog_does(GROWLING,DOG_GROWL,110);
 for(;;){n=elapsed();while(n--){u8 s=stick,strike=s&16&&!was;was=s&16;if(s&32&&HAS(ITEM_MEAT))threw=1;
    if(dog_wait==1&&phase==GROWLING&&!called){bars();fight_line(HAS(ITEM_MEAT)?T_F_MEAT:T_F_MOVES);}
    fight_tick(s,strike);}
  choose_camera(0);draw_scene();if(!prey||threw)break;}
 if(threw){taken&=~(1L<<ITEM_MEAT);}
 effect(1,50);dog_calms();before=48;while(stick&48)elapsed();tell(T_DOGDONE);start_move(&M,MAN_IDLE);
}
/* ---- the Watcher: light blows can be blocked, heavy ones only avoided; he is open after his own */
enum{NEAR,WIND,BLOW,SPENT,BACK_OFF,STAGGER,BLIND};
static void foe_bars(void){
 char s[40];s16 n=0,i,h=divu(health+9,10),f=divu(foe+9,10);const char *q;for(q=S(T_YOU);*q;q++)s[n++]=*q;for(i=0;i<10;i++)s[n++]=i<h?'#':'.';for(q=S(T_FOE2);*q;q++)s[n++]=*q;for(i=0;i<10;i++)s[n++]=i<f?'#':'.';
 CLEAR_BARS(i);panel_text(20-(n>>1),14,s,n,1,0);
}
static void foe_does(u8 what,u8 move,u8 wait){phase=what;dog_wait=wait;G.move=255;start_move(&G,move);}
static s16 reach(void){s16 dx=(G.x-M.x)>>4,dz=(G.z-M.z)>>4;return root(mul(dx,dx)+mul(dz,dz))>>4;}
static u8 duel(void){ /* 1: he won */
 u16 n;u8 was=stick&48,heavy=0,foe_heavy=0,twice=0;
 health=100;foe=100;swing=hurt=blinded=0;called=0;G.x=36*256;G.z=20*256;if(M.z<36*256)G.z=52*256;G.turn=angle(M.x-G.x,M.z-G.z);G.move=MAN_WALK;start_move(&G,MAN_IDLE);G.blend=0;make_pose(&G);ghost=1;foe_does(NEAR,MAN_WALK,0);effect(5,64);wipe();foe_bars();fight_line(T_F_FIGHT);
 for(;;){n=elapsed();while(n--){u8 s=stick,press=s&~was;s16 to=angle(G.x-M.x,G.z-M.z),back=(to+512)&1023,d=reach();was=s&48;
   tick(&M);tick(&G);M.turn=to;G.turn=back;
   if(press&32){if(!blinded&&HAS(ITEM_LAMP)&&HAS(ITEM_FILTER)){blinded=1;glare=1;effect(1,64);foe_does(BLIND,MAN_HURT,110);fight_line(T_F_BLIND);}else if(HAS(ITEM_BANDAGES)&&health<100){taken&=~(1L<<ITEM_BANDAGES);health=health>65?100:health+35;foe_bars();fight_line(T_F_BANDAGE);}}
   if(glare&&phase==BLIND&&dog_wait<104)glare=0;
   if(hurt){hurt--;slide(&M,back,30);}
   else if(swing){swing++;if(press&16&&swing<12&&!heavy){heavy=1;effect(6,50);}
     if(swing==(heavy?20:13)){if(d<=12){u8 dmg=phase==SPENT||phase==BLIND?25:15;if(heavy)dmg+=10;foe=foe>dmg?foe-dmg:0;effect(heavy?4:5,64);fight_line(T_F_HIT);foe_bars();if(phase!=BLIND&&!(phase==WIND&&foe_heavy))foe_does(STAGGER,MAN_HURT,24);}else{effect(6,30);fight_line(T_F_FAR);}}
     if(swing>(heavy?34:22))swing=0;if(heavy&&swing>6&&swing<14)M.time=6;}
   else if(press&16){swing=1;heavy=0;M.move=255;start_move(&M,MAN_STRIKE);effect(6,40);}
   else if(s&2)start_move(&M,MAN_GUARD);
   else if(s&1&&d>8){start_move(&M,MAN_WALK);slide(&M,to,56);}
   else if(s&12){start_move(&M,MAN_WALK);slide(&M,back,56);}
   else start_move(&M,MAN_IDLE);
   if(dog_wait)dog_wait--;
   switch(phase){
   case NEAR:if(d>10)slide(&G,back,foe<=50&&(ticks&64)?62:42);else{foe_heavy=foe<=50?rnd(5)<2:rnd(6)==0;twice=0;foe_does(WIND,MAN_STRIKE,foe_heavy?62:foe<=50?36:48);if(!blinded&&HAS(ITEM_LAMP)&&HAS(ITEM_FILTER)&&foe<=50)fight_line(T_F_LIGHTOFF);else fight_line(foe_heavy?T_F_BACK:T_F_GUARD);effect(foe_heavy?5:2,50);}break;
   case WIND:if(G.time>5)G.time=5;if(!dog_wait){phase=BLOW;dog_wait=22;}break;
   case BLOW:if(dog_wait>14&&d>8)slide(&G,back,80);if(dog_wait==11){if(d<=12){if(!foe_heavy&&s&2&&!swing&&!hurt){effect(2,64);fight_line(T_F_BLOCK);}else{u8 dmg=foe_heavy?20:10;health=health>dmg?health-dmg:0;hurt=foe_heavy?22:12;swing=0;M.move=255;start_move(&M,MAN_HURT);effect(foe_heavy?4:5,60);fight_line(foe_heavy?T_F_HEAVY:T_F_HURT);foe_bars();}}else effect(6,40);}
     if(!dog_wait){if(foe<=50&&!twice&&rnd(3)==0){twice=1;foe_heavy=0;foe_does(WIND,MAN_STRIKE,26);fight_line(T_F_GUARD);}else{foe_does(SPENT,MAN_IDLE,foe_heavy?80:52);fight_line(T_F_STRIKE);}}break;
   case SPENT:if(!dog_wait)foe_does(BACK_OFF,MAN_WALK,rnd(2)?36:12);break;
   case BACK_OFF:slide(&G,to,44);if(!dog_wait)foe_does(NEAR,MAN_WALK,0);break;
   case STAGGER:if(dog_wait>14)slide(&G,to,60);if(!dog_wait)foe_does(BACK_OFF,MAN_WALK,20);break;
   case BLIND:if(!dog_wait)foe_does(NEAR,MAN_WALK,0);break;
   }
   PROBE[10]=foe;PROBE[9]=health;PROBE[11]=phase;
   if(!foe||!health)break;}
  choose_camera(0);draw_scene();if(!foe||!health)break;}
 glare=0;ghost=0;before=48;return foe==0;
}
static void top_floor(void){
 static const u8 again[2]={T_RETRY,T_MAINMENU};
 for(;;){if(duel()){flags|=F_WATCHER;clues|=128;glare=1;effect(4,64);start_move(&M,MAN_IDLE);pause_for(8);glare=0;while(stick&48)elapsed();tell(T_D_BOOT);pause_for(190);tell(clues&1?T_D_ITWASHIM:T_D_BOOT);return;}
  start_move(&M,MAN_HURT);pause_for(60);while(stick&48)elapsed();if(choose(T_FALLEN,again,2)){ended=1;return;}stand(48*256,55*256,768);wipe();}
}
static void play(void){
 u16 n,held=0;u8 fired=1,second=0;flags=0;heading=0;ended=0;glare=0;taken=0;clues=0;knocked=0;dog_state=0;mirror=ghost=0;{u8 k;for(k=0;k<4;k++)wheel[k]=0;}health=100;prey=30;chair_moves=0;chair_x=58*256;load_room(0);stand(START_X,START_Z,256);camera=0;choose_camera(1);steady=*cam;draw_scene();draw_scene();settle();leave_page();hint(255);
 for(;;){n=elapsed();while(n--){u8 s=stick;tick(&M);if(DOG_HERE)tick(&D);
   if(chair_moves&&++chair_moves>90){if(chair_moves==91)effect(7,40);if(chair_x<63*256)chair_x+=24;else{chair_moves=0;tell(T_CHAIRMOVES);}}
   if(s&48){if(!fired){held++;second=s&32;if(held>25){fired=1;held=0;notebook();break;}}walk(0);}
   else{if(held){u8 i=near_spot();held=0;if(i!=255){act(i);fired=1;break;}if(second){notebook();fired=1;break;} /* a button still held after a screen starts nothing */}fired=0;walk(s);}
   if(message&&!--message){label=253;}
   /* after the chest: for a moment somebody stands behind him at the mirror */
   if(ghost){tick(&G);if(!--ghost){tell(T_D_GHOST);effect(4,48);}}}
  if(room==3&&mirror==1&&M.x>52*256&&M.z>26*256&&M.z<48*256){mirror=2;ghost=70;G.x=M.x-9*256;G.z=M.z-3*256;G.turn=angle(M.x-G.x,M.z-G.z);G.move=MAN_WALK;start_move(&G,MAN_IDLE);G.blend=0;make_pose(&G);effect(5,30);}
  choose_camera(0);
  {u8 i=near_spot();if(!message&&i!=label)hint(i);}
  if(!knocked&&!room&&M.x>spots[DOOR_SPOT].sx-14*256&&M.z>spots[DOOR_SPOT].sz-10*256&&M.z<spots[DOOR_SPOT].sz+10*256){knocked=1;knock();}
  draw_scene();
  if(room==1&&!dog_state&&HAS(ITEM_POKER)&&message<120){fight();held=0;fired=1;}
  if(room==4){if(!(flags&F_WATCHER)){if(!message){tell(T_DEADLIGHT);message=130;}else if(message<40){top_floor();held=0;fired=1;}}
   /* the storm outside */
   if(glare==1)glare=0;else if(rnd(90)==0){glare=1;effect(4,30);}}
  if(ended)return;}
}
/* ---- start: the language, the menu, the beginning of the case */
static u8 menu(const u8 *items,u8 n,u8 at,u8 lang_screen){
 u8 old=63,again=1,s;s16 k;settle();page_clear();for(k=0;k<16;k++)page_colours[k]=0;page_colours[1]=0x666;page_colours[2]=0xfda;page_colours[3]=0xc83;
 if(!lang_screen){const char *q=S(T_SUB);page_text(13,24,"SHADOWS",7,3,1);page_text(20-(length(q)>>1),48,q,length(q),1,0);}
 wipe();page_show();PROBE[6]=lang_screen?4:2;
 for(;;){if(again){again=0;for(k=0;k<n;k++){const char *q=lang_screen?text_of[k][T_CHOOSE]:S(items[k]);page_text(20-length(q),80+k*24,q,length(q),k==at?2:1,1);}if(lang_screen)lang=at;PROBE[7]=lang;}
  elapsed();s=stick;if(s&1&&!(old&1)&&at){at--;again=1;effect(2,30);}if(s&2&&!(old&2)&&at<n-1){at++;again=1;effect(2,30);}if(s&48&&!(old&48))break;old=s;}
 before=48;effect(1,40);return at;
}
static void evening(void){
 static const u8 items[4]={T_NEW,T_CONTROLS,T_LANG,T_CREDITS};u8 at=0,i;
 playing=1;lang=menu(0,2,0,1);
 for(;;){for(;;){at=menu(items,4,at,0);
  if(at==1||at==3){page("",0);say_at(16,S(at==1?T_HELP:T_BY),1);wait_press(60000);}
  else if(at==2)lang=menu(0,2,lang,1);
  else break;}
 playing=0;page(S(T_TRUE),0);wait_press(500);for(i=0;i<5;i++){static const u8 intro[5]={T_I1,T_I2,T_I3,T_I4,T_I5};if(i==4){effect(3,50);}page(S(intro[i]),0);wait_press(300);}
 play();playing=1;at=0;}
}
