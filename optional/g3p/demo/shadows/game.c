/* SHADOWS, Case I: The Fourth Shadow, for the Amiga 500 with 1 MB and the G3P V2. This stage: the study and the entrance hall, looking at things,
 * the first letter, the notebook, two languages. The drawing of the man and the cameras come from STINY (../amiga). GPL-3.0-only. */
#include "../amiga/base.h"
#define R(a) (*(volatile u16*)(0xdff000+(a)))
#define P(a) (*(volatile u32*)(0xdff000+(a)))
#define VIEW0 0x68000L
#define VIEW1 0x70000L
#define PAGE ((u8*)0x60000)                 /* a document: four planes of 40 x 200 */
#define PANEL ((u8*)0x78000)                /* four planes of 40 x 55 */
#define COP ((u16*)0x7a800)
#define STORE ((u8*)0xc00000)
#define KEY 15
#define PROBE ((volatile u8*)0x110)         /* room, camera, x, z, taken, clues, screen, language */
/* ---- the card */
static volatile u8 *card;
#define STATUS card[0]
#define CONTROL card[4]
#define PROFILE card[6]
#define B(v) (*(volatile u8*)(card+0x20)=(v))
#define W(v) (*(volatile u16*)(card+0x40)=(v))
static void ready(void){while(!(STATUS&1))if(STATUS&128)for(;;)R(0x180)=0xf00;}
static void upload(u8 id,u16 w,u16 h){ready();B(7);B(5);B(id);W(w);W(h);}
static void part(u8 id,u16 at,const u8 *p,u16 n){volatile u32 *q=(volatile u32*)(card+0x20);const u32 *s=(const u32*)p;u16 k=n>>2;ready();B(8);B(n+3);B(id);W(at);while(k--)*q=*s++;p=(const u8*)s;for(k=n&3;k;k--)B(*p++);}
static void whole(u8 id,u16 w,u16 h,const u8 *p){u16 at=0,size=((w+1)>>1)*h;upload(id,w,h);while(at<size){u16 n=size-at>252?252:size-at;part(id,at,p+at,n);at+=n;}}
static void material(u8 id,u8 kind,u8 a,u8 b,u8 scale){B(2);B(6);B(id);B(kind);B(a);B(b);B(scale);B(0);}
static void rect(s16 x,s16 y,u16 w,u16 h,u8 m){B(3);B(9);W(x);W(y);W(w);W(h);B(m);}
static void blit(u8 id,s16 x,s16 y,u8 key){B(9);B(6);B(id);W(x);W(y);B(key);}
static void matrix(u8 op,const s16 *m){volatile u32 *q=(volatile u32*)(card+0x40);const u32 *s=(const u32*)m;B(op);B(24);*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s++;*q=*s;}
static void clear(u8 c){B(1);B(1);B(c);}
/* ---- picture */
static volatile u16 ticks;static volatile u8 pending,moving,shown;static u8 next;static const u16 *volatile paint[2];static u16 *view_planes,*view_colours;
static u16 *cm(u16 *c,u16 r,u16 v){*c++=r;*c++=v;return c;}
static u16 *cp(u16 *c,u16 r,u32 v){c=cm(c,r,v>>16);return cm(c,r+2,v);}
static void build_copper(void){
 u16 *c=COP;s16 i;for(i=0;i<8;i++)c=cp(c,0x120+i*4,0x7a700);c=cm(c,0x102,0);c=cm(c,0x104,0);c=cm(c,0x108,0);c=cm(c,0x10a,0);c=cm(c,0x8e,0x2c81);c=cm(c,0x90,0x2cc1);c=cm(c,0x92,0x38);c=cm(c,0x94,0xd0);
 c=cm(c,0x2007,0xfffe);view_planes=c;for(i=0;i<4;i++)c=cp(c,0xe0+i*4,VIEW0+i*8000L);view_colours=c;for(i=0;i<16;i++)c=cm(c,0x180+i*2,0);c=cm(c,0x100,0x4200);
 c=cm(c,0xf407,0xfffe);c=cm(c,0x100,0x0200);for(i=0;i<4;i++)c=cp(c,0xe0+i*4,(u32)PANEL+i*2200L);for(i=0;i<16;i++)c=cm(c,0x180+i*2,panel_colours[i]);c=cm(c,0xf507,0xfffe);c=cm(c,0x100,0x4200);c=cm(c,0xffff,0xfffe);
}
static void point_at(u32 a,const u16 *p){s16 i;for(i=0;i<4;i++,a+=8000){view_planes[i*4+1]=a>>16;view_planes[i*4+3]=a;}for(i=0;i<16;i++)view_colours[i*2+1]=p[i];}
static void show(u8 n){point_at(n?VIEW1:VIEW0,paint[n]);}
/* ---- sound */
static u16 step,beat,vol[2],rest[2];static u8 playing,turn;
static void voice(u16 n,const s8 *s,u16 len,u16 per,u16 v){u32 a=0xa0+n*16;s16 k;R(0x96)=1<<n;for(k=0;k<60;k++)(void)R(6);P(a)=(u32)s;R(a+4)=len>>1;R(a+6)=per;R(a+8)=v;R(0x96)=0x8200|1<<n;}
static void effect(u8 n,u16 v){turn^=1;voice(2+turn,effects+effect_at[n],effect_at[n+1]-effect_at[n],EFFECT_RATE-20+rnd(40),v);rest[turn]=divu((u32)(effect_at[n+1]-effect_at[n])*50,EFFECT_HZ)+1;}
static void music(void){
 s16 i;for(i=0;i<2;i++)if(rest[i]&&!--rest[i])R(0x96)=1<<(2+i);if(!playing){R(0xa8)=R(0xb8)=0;return;}
 if(!beat--){beat=10;if(box[step]){vol[0]=22;voice(0,waves,32,box[step],22);}if(!(step&7)){vol[1]=30;voice(1,waves+32,32,deep[step>>3],30);}step=(step+1)&127;}
 if(!(ticks&3)&&vol[0])R(0xa8)=--vol[0];if(!(ticks&7)&&vol[1]>9)R(0xb8)=--vol[1];
}
static volatile u8 stick;
static void __attribute__((interrupt)) blank(void){
 u8 s;R(0x9c)=0x20;R(0x9c)=0x20;ticks++;
 if(card){s=STATUS;if(moving&&s&4){moving=0;show(shown);CONTROL=2;s&=~4;}
  if(s&8&&!moving){shown^=1;CONTROL=4;moving=1;pending--;}}
 {u16 j=R(0x0c);u8 v=(j&2?8:0)|(j&0x200?4:0)|((j^j>>1)&1?2:0)|((j>>8^j>>9)&1?1:0);if(!(*(volatile u8*)0xbfe001&128))v|=16;stick=v;}
 music();
}
static void begin(void){while(pending>=2);ready();B(0x20);B(4);{u32 a=next?VIEW1:VIEW0;W(a);W(a>>16);}}
static void finish(const u16 *p){paint[next]=p;next^=1;ready();B(15);B(0);__asm__ volatile("move.w #0x2700,%sr");pending++;__asm__ volatile("move.w #0x2000,%sr");}
static void settle(void){ready();while(pending||moving);}
static u16 elapsed(void){static u16 last;u16 n;while(ticks==last);n=ticks-last;last=ticks;return n>5?5:n;}
/* fire: a press counts when the button goes down; a held button never skips two screens */
static u8 before=16;
static u8 pressed(void){u8 s=stick,p=s&16&&!(before&16);before=s;return p;}
/* ---- text on the panel and on a page */
static u8 lang;
#define S(id) text_of[lang][id]
static void letters(u8 *planes,u16 plane,s16 x,s16 y,const char *s,s16 n,u8 ink,u8 big){ /* x in bytes; big: 16 x 16 */
 while(n--){const u8 *g=font+((*s++-32)<<3);s16 r,p;for(r=0;r<(big?16:8);r++){u8 v=g[big?r>>1:r];u16 w=0;s16 b;if(big)for(b=0;b<8;b++)if(v>>b&1)w|=3<<b*2;for(p=0;p<4;p++){u8 *q=planes+(u32)p*plane+(y+r)*40+x;if(big){q[0]=ink>>p&1?w>>8:0;q[1]=ink>>p&1?w:0;}else q[0]=ink>>p&1?v:0;}}x+=big?2:1;}
}
static void wipe(void){memset(PANEL,0,8800);}
static s16 length(const char *s){s16 n=0;while(s[n]&&s[n]!='|')n++;return n;}
/* lines centred, on the panel from line y */
static void say_at(s16 y,const char *s,u8 ink){for(;;){s16 n=length(s);letters(PANEL,2200,20-(n>>1),y,s,n,ink,0);if(!s[n])return;s+=n+1;y+=12;}}
/* a whole screen of text: the intro on black, a letter on paper */
static void page(const char *s,u8 paper){
 s16 i,y,lines=1;const char *q;settle();memset(PAGE,0,32000);
 for(q=s;*q;q++)if(*q=='|')lines++;y=100-lines*9;
 for(;;){s16 n=length(s);letters(PAGE,8000,paper?2:20-n,y,s,n,1,1);if(!s[n])break;s+=n+1;y+=18;}
 for(i=0;i<16;i++)page_colours[i]=0;page_colours[0]=paper?0xdc9:0;page_colours[1]=paper?0x421:0xcba;
 wipe();point_at((u32)PAGE,page_colours);PROBE[6]=paper?3:1;
}
static void leave_page(void){show(shown);PROBE[6]=0;}
static void wait_press(u16 limit){u16 t=0;while(t<limit){t+=elapsed();if(pressed())break;}effect(2,24);}
/* ---- unpacking and rooms */
static u8 *unpack(const u8 *s,const u8 *e,u8 *d){while(s<e){u16 n=*s++;if(n<128){do*d++=*s++;while(n--);}else{u16 b=*(const volatile u8*)s++;const u8 *q;b=b<<8|*(const volatile u8*)s++;q=d-b;n-=125;while(n--)*d++=*q++;}}return d;}
static u8 *pictures_at[CAMERAS],*masks_at[CAMERAS],*body_at;static s16 *frames_at;static u8 room,camera;static u16 camera_since;
static void load_room(u8 r){ /* the pictures of the cameras and the masks of the furniture go to the card */
 u8 k,id=3;room=r;ready();B(12);B(0);for(k=0;k<ncam[r];k++)whole(k,320,200,pictures_at[cam0[r]+k]);
 for(k=0;k<ncam[r];k++){u8 c=cam0[r]+k;const struct mask *m=masks+mask_from[c];const u8 *p=masks_at[c];s16 n=mask_from[c+1]-mask_from[c];while(n--){whole(id++,m->w,m->h,p);p+=(m->size+1)&~1;m++;}}
 whole(40,body_size*2,1,body_at);whole(42,32,16,shadow);
}
/* ---- the man */
enum{IDLE,WALK};
static struct{s16 x,z,turn;u8 move,blend;u16 time;s16 pose[132] __attribute__((aligned(4))),from[132] __attribute__((aligned(4)));}M;
static void start_move(u8 m){if(M.move==m)return;{const u32 *p=(const u32*)M.pose;u32 *q=(u32*)M.from;s16 i=65;do*q++=*p++;while(--i>=0);}M.move=m;M.time=0;M.blend=7;}
static void make_pose(void){
 const struct frame_list *l=&lists[M.move];u16 n,k;const s16 *a,*b;s16 *o=M.pose;s16 i;u16 t=M.time;t=modu(t,mul(l->count-1,l->ticks));n=divu(t,l->ticks);k=divu(modu(t,l->ticks)<<2,l->ticks);if(k==3){k=0;n++;}if(n>=l->count-1){n=l->count-1;k=0;}
 a=frames_at+mul(l->first+n,132);b=a+132;
 if(k)for(i=131;i>=0;i--)*o++=(*a+++*b++)>>1;else{const u32 *p=(const u32*)a;u32 *q=(u32*)o;for(i=65;i>=0;i--)*q++=*p++;}
 if(M.blend){o=M.pose;a=M.from;if(M.blend>2)for(i=131;i>=0;i--,o++)*o=(*o+*a++)>>1;else for(i=131;i>=0;i--,o++)*o+=(*a++-*o)>>2;}
}
/* ---- space and cameras */
static const struct view *cam;static struct view steady;
static void to_camera(s16 x,s16 y,s16 z,s16 *o){s16 i;const s16 *r=cam->r;x-=cam->eye[0];y-=cam->eye[1];z-=cam->eye[2];for(i=0;i<3;i++,r+=3)*o++=(mul(r[0],x)+mul(r[1],y)+mul(r[2],z))>>14;}
static u8 in_front(const s16 *o,s16 x,s16 z){const s16 *e=cam->eye;return e[0]<o[0]&&x<o[0]||e[0]>o[2]&&x>o[2]||e[2]<o[1]&&z<o[1]||e[2]>o[3]&&z>o[3];}
static s32 score(u8 c){
 s16 t[3],x,top;s32 s;const struct view *old=cam;cam=&views[cam0[room]+c];to_camera(M.x,-9*256,M.z,t);if(t[2]<14*256){cam=old;return 30000;}
 x=divs(mul(200,t[0]),t[2]);if(x<0)x=-x;top=divs(mul(200,t[1]),t[2]);s=t[2]>>2;if(x>100)s+=mul(x-100,120);if(top>40)s+=mul(top-40,120);if(top<-45)s+=mul(-45-top,120);
 {const struct mask *m=masks+mask_from[cam0[room]+c],*e=masks+mask_from[cam0[room]+c+1];x=160+divs(mul(200,t[0]),t[2]);top+=100;for(;m<e;m++)if(x>m->x+4&&x<m->x+(s16)m->w-4&&top>m->y&&top<m->y+(s16)m->h&&!in_front(bodies_floor[room]+m->body*4,M.x,M.z)){s+=2600;break;}}
 cam=old;return s;
}
static void choose_camera(u8 now){
 s16 c,b=camera;s32 best;if(!now&&((u16)(ticks-camera_since)<70||ticks&7))return;if(now)b=0;best=score(b);if(!now){if(best<5000)return;best-=1500;}
 for(c=0;c<ncam[room];c++)if(c!=b){s32 s=score(c);if(s<best){best=s;b=c;}}
 if(b!=camera||now){camera=b;camera_since=ticks;}cam=&views[cam0[room]+camera];
}
static void light(void){
 const s16 *l=lamps[room],*r=cam->r;s16 v[3],i,d;v[0]=(l[0]-M.x)>>8;v[1]=(l[1]+(10<<8))>>8;v[2]=(l[2]-M.z)>>8;d=root(mul(v[0],v[0])+mul(v[1],v[1])+mul(v[2],v[2]))+1;for(i=0;i<3;i++)v[i]=divs(mul(v[i],126),d);
 B(0x27);B(4);for(i=0;i<3;i++,r+=3){d=(mul(r[0],v[0])+mul(r[1],v[1])+mul(r[2],v[2]))>>14;B(d);}B(1);
}
static void draw_man(void){
 s16 c=COS(M.turn),s=SIN(M.turn),V[12] __attribute__((aligned(4))),t[3],i,k,n,z[11];u8 order[11];const s16 *r=cam->r,*m;to_camera(M.x,0,M.z,t);if(t[2]<700)return;
 {s16 w=divs(mul(200,8*256),t[2]),h=mul(divs(mul(200,8*256),t[2]),cam->r[7])>>14,x=160+divs(mul(200,t[0]),t[2]),y=100+divs(mul(200,t[1]),t[2]);if(h<2)h=2;if(x>-60&&x<380&&w>0){B(10);B(10);B(42);W(x-(w>>1));W(y-(h>>1));W(w);W(h);B(KEY);}}
 for(i=0;i<3;i++,r+=3){V[i*4]=(mul(r[0],c)-mul(r[2],s))>>20;V[i*4+1]=r[1]>>6;V[i*4+2]=(mul(r[0],s)+mul(r[2],c))>>20;V[i*4+3]=t[i];}
 light();matrix(0x29,V);
 for(i=0,m=M.pose;i<11;i++,m+=12){const s8 *q=middle[i];s16 p[3];for(k=0;k<3;k++)p[k]=(mul(m[k*4+1],q[1])>>3)+m[k*4+3];z[i]=(mul(V[8],p[0])+mul(V[9],p[1])+mul(V[10],p[2]))>>8;for(k=i;k>0&&z[order[k-1]]<z[i];k--)order[k]=order[k-1];order[k]=i;}
 for(n=0;n<11;n++){u8 b=order[n];m=M.pose+mul(b,12);matrix(0x23,m);B(0x26);B(5);B(40);W(part_at[b]);W(part_at[b+1]-part_at[b]);}
}
static void cover(const u8 *front){u8 c=cam0[room]+camera;const struct mask *m=masks+mask_from[c];u8 id=3+mask_from[c]-mask_from[cam0[room]];s16 n=mask_from[c+1]-mask_from[c];while(n--){if(!front[m->body])blit(id,m->x,m->y,KEY);id++;m++;}}
/* ---- the things */
static u16 taken;static u8 clues,knocked;
struct spot{u8 room;s16 x,y,z;s16 sx,sz;u8 name,say,item,door;}; /* where to stand (sx,sz), where the thing is */
#include "spots.h"
static u8 near_spot(void){
 u8 i,b=255;s32 best=mul(8*256/16,8*256/16);for(i=0;i<SPOTS;i++){const struct spot *p=spots+i;s16 dx,dz;s32 d;if(p->room!=room||p->item&&taken&(1<<p->item))continue;dx=(M.x-p->sx)>>4;dz=(M.z-p->sz)>>4;d=mul(dx,dx)+mul(dz,dz);if(d<best){best=d;b=i;}}return b;
}
static void glints(void){ /* what can be taken blinks, nobody has to hunt for pixels */
 u8 i;for(i=0;i<SPOTS;i++){const struct spot *p=spots+i;s16 t[3],x,y;if(p->room!=room||!p->item||taken&(1<<p->item)||(ticks&32))continue;to_camera(p->x,p->y,p->z,t);if(t[2]<1024)continue;x=160+divs(mul(200,t[0]),t[2]);y=100+divs(mul(200,t[1]),t[2]);if(x<2||x>316||y<2||y>196)continue;rect(x-2,y,5,1,7);rect(x,y-2,1,5,7);}
}
static void draw_scene(void){
 u8 front[8],c=cam0[room]+camera;s16 k;const s16 *o=bodies_floor[room];
 begin();blit(camera,0,0,255);make_pose();for(k=0;k<8;k++)front[k]=in_front(o+k*4,M.x,M.z);draw_man();cover(front);glints();finish(palettes[c]);
 PROBE[0]=room;PROBE[1]=camera;PROBE[2]=M.x>>8;PROBE[3]=M.z>>8;PROBE[4]=taken;PROBE[5]=clues;PROBE[7]=lang;
}
/* ---- walking */
static u8 open_floor(s16 x,s16 z){const s16 *o=solids[room];s16 n=solid_count[room];if(x<768||z<768||x>sizes[room][0]-768||z>sizes[room][1]-768)return 0;while(n--){if(x>o[0]-665&&x<o[2]+665&&z>o[1]-665&&z<o[3]+665)return 0;o+=4;}return 1;}
static void walk(u8 s){
 s16 d=-1,e;u8 dir=s&15;if(!dir)steady=*cam;if(dir){s16 x=0,z=0,q;const s16 *r=steady.r;q=(dir&8?1:0)-(dir&4?1:0);x+=q*(r[0]>>6);z+=q*(r[2]>>6);q=(dir&1?1:0)-(dir&2?1:0);{s16 a=r[6]>>6,b=r[8]>>6,l=root(mul(a,a)+mul(b,b))+1;x+=q*divs((s32)a<<8,l);z+=q*divs((s32)b<<8,l);}if(x|z)d=angle(x,z);}
 if(d<0){start_move(IDLE);return;}
 start_move(WALK);e=(d-M.turn)&1023;if(e>512)e-=1024;if(e>40)e=40;if(e<-40)e=-40;M.turn=(M.turn+e)&1023;
 {s16 dx=mul(SIN(d),70)>>14,dz=mul(COS(d),70)>>14;if(open_floor(M.x+dx,M.z))M.x+=dx;if(open_floor(M.x,M.z+dz))M.z+=dz;}
 if(M.time&&!modu(M.time,16))effect(3,18);
}
static void stand(s16 x,s16 z,s16 turn){M.x=x;M.z=z;M.turn=turn;M.move=WALK;start_move(IDLE);M.blend=0;make_pose();}
/* ---- the panel during the game */
static u8 label=255;static u16 message;
static void hint(u8 i){
 wipe();label=i;message=0;if(i==255)return;{const char *a=S(T_LOOK),*b=S(spots[i].name);s16 n=length(a),m=length(b),x=20-((n+m)>>1);letters(PANEL,2200,x,22,a,n,10,0);letters(PANEL,2200,x+n,22,b,m,1,0);}
}
static void tell(u8 id){wipe();say_at(14,S(id),1);message=200;label=254;}
/* three short knocks and a long one, once, when he first comes near the door */
static void knock(void){
 u16 t=0;u8 k=0;static const u8 at[4]={1,18,35,62};start_move(IDLE);while(t<130){u16 n=elapsed();while(n--){t++;M.time++;if(M.blend)M.blend--;if(k<4&&t>=at[k]){effect(k<3?2:4,64);k++;}}draw_scene();}tell(T_KNOCK);
}
static void enter(u8 r){ /* through the door: black while the next room goes to the card */
 settle();page("",0);effect(7,56);load_room(r);if(r)stand(spots_entry[r][0],spots_entry[r][1],spots_entry[r][2]);else stand(STUDY_BACK_X,spots_entry[0][1],768);camera=0;choose_camera(1);steady=*cam;draw_scene();draw_scene();settle();leave_page();hint(255);
}
/* the notebook: what he has found, to be read again */
static void notebook(void){
 u8 list[10],n=0,at=0,i,again=1,s,old;for(i=1;i<=ITEMS;i++)if(taken&(1<<i))list[n++]=item_name[i];list[n++]=T_LETTER1;if(clues&1)list[n++]=T_EVIDENCE;list[n++]=T_BACK;
 settle();start_move(IDLE);while(stick&16)elapsed();old=stick;
 for(;;){if(again){s16 k,first=at<2?0:at-1;again=0;wipe();say_at(2,S(T_NOTEBOOK),10);for(k=0;k<3&&first+k<n;k++){const char *q=S(list[first+k]);letters(PANEL,2200,20-(length(q)>>1),16+k*12,q,length(q),first+k==at?1:3,0);if(first+k==at)letters(PANEL,2200,18-(length(q)>>1),16+k*12,">",1,10,0);}}
  elapsed();s=stick;
  if(s&1&&!(old&1)&&at){at--;again=1;effect(2,20);}if(s&2&&!(old&2)&&at<n-1){at++;again=1;effect(2,20);}
  if(s&16&&!(old&16)){u8 w=list[at];before=16;if(w==T_BACK)break;if(w==T_LETTER1){page(S(T_LETTER),1);wait_press(60000);leave_page();}else{wipe();say_at(14,S(w==T_EVIDENCE?T_L_HEEL:item_say[w]),1);before=16;wait_press(60000);}again=1;s=stick;}
  old=s;}
 before=16;hint(255);
}
static void act(u8 i){
 const struct spot *p=spots+i;if(p->door){enter(p->door-1);return;}
 if(p->item){taken|=1<<p->item;effect(1,40);tell(p->say);return;}
 if(p->name==T_PRINTS&&taken&(1<<ITEM_MAGNIFIER)){clues|=1;tell(T_D_HEEL);return;}
 effect(2,30);tell(p->say);
}
static void play(void){
 u16 n,held=0;u8 fired=1;taken=0;clues=0;knocked=0;load_room(0);stand(spots_entry[0][0],spots_entry[0][1],spots_entry[0][2]);camera=0;choose_camera(1);steady=*cam;draw_scene();draw_scene();settle();leave_page();hint(255);
 for(;;){n=elapsed();while(n--){u8 s=stick;M.time++;if(M.blend)M.blend--;
   if(s&16){if(!fired){held++;if(held>25){fired=1;held=0;notebook();break;}}walk(0);}
   else{if(held&&label<SPOTS){u8 i=label;act(i);held=0;break;}held=0;fired=0;walk(s);}
   if(message&&!--message){label=253;}}
  choose_camera(0);
  {u8 i=near_spot();if(!message&&i!=label)hint(i);}
  if(!knocked&&!room&&M.x>spots[DOOR_SPOT].sx-14*256&&M.z>spots[DOOR_SPOT].sz-10*256&&M.z<spots[DOOR_SPOT].sz+10*256){knocked=1;knock();}
  draw_scene();}
}
/* ---- start: the language, the menu, the beginning of the case */
static u8 menu(const u8 *items,u8 n,u8 at,u8 lang_screen){
 u8 old=31,again=1,s;s16 k;settle();memset(PAGE,0,32000);for(k=0;k<16;k++)page_colours[k]=0;page_colours[1]=0x666;page_colours[2]=0xfda;page_colours[3]=0xc83;
 if(!lang_screen){const char *q=S(T_SUB);letters(PAGE,8000,13,24,"SHADOWS",7,3,1);letters(PAGE,8000,20-(length(q)>>1),48,q,length(q),1,0);}
 wipe();point_at((u32)PAGE,page_colours);PROBE[6]=lang_screen?4:2;
 for(;;){if(again){again=0;for(k=0;k<n;k++){const char *q=lang_screen?text_of[k][T_CHOOSE]:S(items[k]);letters(PAGE,8000,20-length(q),80+k*24,q,length(q),k==at?2:1,1);}if(lang_screen)lang=at;PROBE[7]=lang;}
  elapsed();s=stick;if(s&1&&!(old&1)&&at){at--;again=1;effect(2,30);}if(s&2&&!(old&2)&&at<n-1){at++;again=1;effect(2,30);}if(s&16&&!(old&16))break;old=s;}
 before=16;effect(1,40);return at;
}
static void evening(void){
 static const u8 items[4]={T_NEW,T_CONTROLS,T_LANG,T_CREDITS};u8 at=0,i;
 playing=1;lang=menu(0,2,0,1);
 for(;;){at=menu(items,4,at,0);
  if(at==1||at==3){page("",0);say_at(16,S(at==1?T_HELP:T_BY),1);wait_press(60000);}
  else if(at==2)lang=menu(0,2,lang,1);
  else break;}
 playing=0;page(S(T_TRUE),0);wait_press(500);for(i=0;i<5;i++){static const u8 intro[5]={T_I1,T_I2,T_I3,T_I4,T_I5};if(i==4){effect(3,50);}page(S(intro[i]),0);wait_press(300);}
 play();
}
static void rest_of_card(void){s16 i,k;CONTROL=1;PROFILE=0x12;CONTROL=0x88;ready();B(0x21);B(8);W(160);W(100);W(200);W(500);for(i=0;i<RAMPS;i++)for(k=0;k<8;k++){u8 a=ramps[i][k*2],b=ramps[i][k*2+1];if(!(k&7))ready();material(8+i*8+k,a==b?0:1,a,b,1);}material(7,0,10,10,1);}
void __attribute__((section(".text.start"))) start(void){
 s16 i;u8 *d=STORE;R(0x9a)=0x7fff;R(0x9c)=0x7fff;R(0x96)=0x7fff;memset(&__bss_from,0,(u32)&__bss_to-(u32)&__bss_from);card=*(volatile u8**)0x100;
 memset((void*)VIEW0,0,0x12800);*(u32*)0x7a700=0;paint[0]=paint[1]=black;build_copper();show(0);*(volatile u8*)0xbfe201&=0x3f;*(volatile u32*)0x6c=(u32)blank;P(0x80)=(u32)COP;R(0x88)=0;
 for(i=0;i<4;i++)R(0xa8+i*16)=0;R(0x9e)=0x00ff;R(0x96)=0x83c0;
 if(!card){say_at(14,"SHADOWS NEEDS THE G3P V2 CARD",1);R(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");for(;;);}
 say_at(12,"SHADOWS",10);
 for(i=0;i<PACKS;i++){u8 *to=unpack(packs[i].data,packs[i].data+packs[i].size,d);if(i<CAMERAS)pictures_at[i]=d;else if(i<2*CAMERAS)masks_at[i-CAMERAS]=d;else if(i==2*CAMERAS)body_at=d;else frames_at=(s16*)d;d=(u8*)(((u32)to+3)&~3);{s16 k;u16 w=divu(mul(i+1,30),PACKS);for(k=0;k<w;k++)PANEL[30*40+5+k]=PANEL[31*40+5+k]=0xff;}}
 rest_of_card();shown=1;R(0x9a)=0xc020;__asm__ volatile("move.w #0x2000,%sr");
 evening();
}
