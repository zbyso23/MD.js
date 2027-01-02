/* BOXER LEAGUE: the picture: people with thirteen bones, the ring, the hall, the gym, letters and cameras. The machine brings before: the commands of the card
 * (B, W, ready, matrix, clear, part, upload), begin and finish of a picture, cartridge data (frame_at, model_at) and WIDEN. GPL-3.0-only. */
#define A_ONE 1
#define A_TWO 2
#define A_REF 3
#define A_HALL 4
#define A_FONT 5                                   /* white, yellow, grey, large */
enum{WHITE_,YELLOW_,GREY_,LARGE_};
static void call(u8 id,u16 at,u16 n){B(0x26);B(5);B(id);W(at);W(n);}
static void show(u8 p){call(scene[p].gym?A_TWO:A_HALL,scene[p].at,scene[p].size);}
/* everything is laid out on 160 x 192; the machine says how wide a point is and where a line goes */
#ifndef WIDE
#define WIDE 160
#define HIGH 192
#define TIMES 1
#define SY(y) (y)
#endif
#ifndef SX
#define SX(x) ((x)*TIMES)
#define SW(x,w) ((w)*TIMES)
#endif
static void box(s16 x,s16 y,s16 w,s16 h,u8 m){s16 e=SY(y+h);if(w<=0)return;y=SY(y);if(e<=y)e=y+1;ready();B(3);B(9);W(SX(x));W(y);W(SW(x,w));W(e-y);B(m);}
static s16 width(const char *s){s16 n=0;while(s[n])n++;return n;}
/* a letter is a window into a long strip of letters */
#ifndef OWN_TEXT
static void text(s16 x,s16 y,const char *s,u8 c){u8 k=0;s16 w=c==LARGE_?8*TIMES:6*TIMES,h=c==LARGE_?16:8;x*=TIMES;y=SY(y);for(;*s;s++,x+=w){if(*s==' ')continue;if(!(k++&7))ready();B(11);B(14);B(A_FONT+c);W(x);W(y);W(w);W(h);W(mul(*s-32,w));W(0);B(4);}}
static void centre(s16 y,const char *s,u8 c){text((160-mul(width(s),c==LARGE_?8:6))>>1,y,s,c);}
#endif
static char num[8];static const char *digits(u16 v,u8 n){u8 i=n;num[n]=0;while(i){num[--i]='0'+modu(v,10);v=divu(v,10);}return num;}
static const char *number(u16 v){const char *p=digits(v,5);while(*p=='0'&&p[1])p++;return p;}
/* ---- camera */
static struct camera{s16 eye[3],at[3],r[9],focal,middle;}cam; /* middle: the line of the picture in its centre, panels cover the rest */
static void aim(void){
 s16 v[3],i,l,h,*r=cam.r;for(i=0;i<3;i++)v[i]=(cam.at[i]>>3)-(cam.eye[i]>>3);l=root(mul(v[0],v[0])+mul(v[1],v[1])+mul(v[2],v[2]));if(l<8)return;h=root(mul(v[0],v[0])+mul(v[2],v[2]));if(h<4)h=4;
 for(i=0;i<3;i++)r[6+i]=divs((s32)v[i]<<14,l+1);r[0]=divs((s32)v[2]<<14,h+1);r[1]=0;r[2]=-divs((s32)v[0]<<14,h+1);
 r[3]=mul(r[7],r[2])>>14;r[4]=(mul(r[8],r[0])-mul(r[6],r[2]))>>14;r[5]=-(mul(r[7],r[0])>>14);
}
static void to_camera(s16 x,s16 y,s16 z,s16 *o){s16 i;const s16 *r=cam.r;x-=cam.eye[0];y-=cam.eye[1];z-=cam.eye[2];for(i=0;i<3;i++,r+=3)*o++=(mul(r[0],x)+mul(r[1],y)+mul(r[2],z))>>14;}
#if WIDE==140 /* the Apple: fewer points across than the 7800 */
#define SQUEEZE(v) {s16 q_;for(q_=0;q_<4;q_++)(v)[q_]=mul((v)[q_],156)>>8;}
#elif WIDE==160 /* a point is twice as wide as high */
#define SQUEEZE(v) {s16 q_;for(q_=0;q_<4;q_++)(v)[q_]=mul((v)[q_],178)>>8;}
#else
#define SQUEEZE(v)
#endif
static s16 WORLD[12] __attribute__((aligned(4)));
static void look(void){
 s16 i,t[3],d;const s16 *r=cam.r;aim();ready();B(0x21);B(8);W(WIDE/2);W(SY(cam.middle));W(SY(cam.focal));W(160);to_camera(0,0,0,t);for(i=0;i<3;i++,r+=3){WORLD[i*4]=r[0]>>6;WORLD[i*4+1]=r[1]>>6;WORLD[i*4+2]=r[2]>>6;WORLD[i*4+3]=t[i];}SQUEEZE(WORLD) matrix(0x29,WORLD);
 B(0x27);B(4);for(i=0,r=cam.r;i<3;i++,r+=3){d=(mul(r[0],-40)+mul(r[1],-104)+mul(r[2],-52))>>14;if(!i)d=WIDEN(d);B(d);}B(1);
}
static void put_at(s16 x,s16 y,s16 z,s16 turn,s16 pitch){s16 m[12] __attribute__((aligned(4))),c=COS(turn)>>6,s=SIN(turn)>>6,p=COS(pitch)>>6,q=SIN(pitch)>>6;m[0]=c;m[1]=mul(s,q)>>8;m[2]=mul(s,p)>>8;m[3]=x;m[4]=0;m[5]=p;m[6]=-q;m[7]=y;m[8]=-s;m[9]=mul(c,q)>>8;m[10]=mul(c,p)>>8;m[11]=z;matrix(0x23,m);}
/* ---- people */
#define BONES 13
#define CELLS 156
struct actor{s16 x,y,z,turn;u16 time,key;u8 move,blend,on,first,body;s16 w,h;
#ifdef FRAMES_IN_MEMORY
 const s16 *a,*b;
#else
 s16 a[CELLS] __attribute__((aligned(4))),b[CELLS] __attribute__((aligned(4)));
#endif
 s16 from[CELLS] __attribute__((aligned(4))),pose[CELLS] __attribute__((aligned(4)));};
static struct actor P[3];
static void copy(s16 *q,const s16 *p){u32 *d=(u32*)q;const u32 *s=(const u32*)p;s16 i=CELLS/2;while(--i>=0)*d++=*s++;}
static void act(struct actor *f,u8 m,u8 blend){if(f->move==m&&f->on)return;copy(f->from,f->pose);f->move=m;f->time=0;f->blend=f->on?blend:0;f->on=1;f->key=0xffff;}
/* two poses into one, eight numbers in a turn of the loop */
#define EIGHT(x) {s16 i_=CELLS/12;while(--i_>=0){x x x x x x x x x x x x}}
static void make_pose(struct actor *f){
 const struct move *l=moves+f->move;u16 n=divu(f->time,l->ticks<<4),k=divu(modu(f->time,l->ticks<<4)<<2,l->ticks<<4);s16 *o=f->pose;const s16 *a,*b;if(n>=l->count-1){n=l->loop?0:l->count-1;k=0;}
 n+=l->first;
#ifdef FRAMES_IN_MEMORY
 f->a=frames_+(u32)mul(n,CELLS);f->b=n+1<l->first+l->count?f->a+CELLS:f->a;
#else
 if(f->key!=n){if(f->key!=0xffff&&f->key+1==n)copy(f->a,f->b);else frame_at(f->a,n);frame_at(f->b,n+1<l->first+l->count?n+1:n);f->key=n;}
#endif
 a=f->a;b=f->b;if(!k)copy(o,a);else if(k==1)EIGHT(*o++=*a+((*b++-*a)>>2);a++;)else if(k==2)EIGHT(*o++=(*a+++*b++)>>1;)else EIGHT(*o++=*b+((*a++-*b)>>2);b++;)
 if(f->blend){o=f->pose;a=f->from;if(f->blend>4)EIGHT(*o=*a+((*o-*a)>>2);o++;a++;)else if(f->blend>2)EIGHT(*o=(*o+*a++)>>1;o++;)else EIGHT(*o+=(*a++-*o)>>2;o++;)}
}
static void play(struct actor *f,u8 rate){const struct move *l=moves+f->move;u16 e=mul(l->count-1,l->ticks)<<4;f->time+=rate;if(f->time>=e)f->time=l->loop?f->time-e:e;if(f->blend)f->blend--;}
static u8 over(struct actor *f){return f->time>=(u16)(mul(moves[f->move].count-1,moves[f->move].ticks)<<4);}
static s16 V[3][12] __attribute__((aligned(4)));
static void place(u8 n){ /* the matrix of a person in the view */
 struct actor *f=P+n;s16 i,t[3],c=COS(f->turn),s=SIN(f->turn),*v=V[n];const s16 *r=cam.r;to_camera(f->x,f->y,f->z,t);
 for(i=0;i<3;i++,r+=3){v[i*4]=mul((mul(r[0],c)-mul(r[2],s))>>20,f->w)>>6;v[i*4+1]=mul(r[1]>>6,f->h)>>6;v[i*4+2]=mul((mul(r[0],s)+mul(r[2],c))>>20,f->w)>>6;v[i*4+3]=t[i];}SQUEEZE(v)
}
static inline void bone(u8 n,u8 b){static const u8 id[3]={A_ONE,A_TWO,A_REF};static const u8 twelve[BONES]={0,12,24,36,48,60,72,84,96,108,120,132,144};const u16 *at=part_at[P[n].body];matrix(0x23,P[n].pose+twelve[b]);if(b==2)call(id[n],HEAD_AT(n),head_size[P[n].first]);else call(id[n],at[b],at[b+1]-at[b]);}
/* everybody at once: bones of all people from the far ones to the near ones, so that a fist lands on a face and not behind it. only: arms of the first one */
static void people(u8 mask,u8 only){
 static s16 depth[48];static u8 order[39],was=255;static s16 n;s16 i,k;u8 now=9;
 if(was!=(mask|only<<4)){was=mask|only<<4;n=0;for(i=0;i<3;i++)if(mask>>i&1)for(k=0;k<BONES;k++)if(!only||i||k>=3&&k<=6)order[n++]=i<<4|k;}
 for(i=0;i<3;i++)if(mask>>i&1){const s16 *m=P[i].pose,*v=V[i];const s8 *q=middle[0]+1;s16 b,*d=depth+(i<<4);place(i);for(b=0;b<BONES;b++,m+=12,q+=3)*d++=((mul(v[8],(mul(m[1],*q)>>3)+m[3])+mul(v[9],(mul(m[5],*q)>>3)+m[7])+mul(v[10],(mul(m[9],*q)>>3)+m[11]))>>8)+v[11];}
 /* the order of the last picture is nearly right */
 for(i=1;i<n;i++){u8 o=order[i];s16 z=depth[o];for(k=i;k>0&&depth[order[k-1]]<z;k--)order[k]=order[k-1];order[k]=o;}
 for(i=0;i<n;i++){u8 w=order[i]>>4;if(V[w][11]<-2000)continue;ready();if(w!=now){matrix(0x29,V[w]);now=w;}bone(w,order[i]&15);}
}
static void shadows(u8 mask){s16 i;for(i=0;i<3;i++)if(mask>>i&1){struct actor *f=P+i;ready();put_at(f->x+(mul(f->pose[3],COS(f->turn))+mul(f->pose[11],SIN(f->turn))>>14),0,f->z+(mul(f->pose[11],COS(f->turn))-mul(f->pose[3],SIN(f->turn))>>14),f->turn,0);show(SHADOW);}}
/* ---- the hall and the ring */
static u16 hop;static u8 mood,flash,spark_side;static s16 spark_x,spark_y;
static void turned(u8 s,s16 x,s16 y,s16 z){static const s16 q[4][4]={{256,0,0,256},{0,256,-256,0},{-256,0,0,-256},{0,-256,256,0}};s16 m[12] __attribute__((aligned(4)));const s16 *a=q[s];memset(m,0,24);m[0]=a[0];m[2]=a[1];m[3]=(mul(a[0],x)+mul(a[1],z))>>8;m[5]=256;m[7]=y;m[8]=a[2];m[10]=a[3];m[11]=(mul(a[2],x)+mul(a[3],z))>>8;matrix(0x23,m);}
static s16 beyond(u8 s){return s==0?cam.eye[2]:s==1?cam.eye[0]:s==2?-cam.eye[2]:-cam.eye[0];}
static void hall(void){
 s16 z[4],i,k;u8 o[4];clear(0);look();show(HALL);
 for(i=0;i<4;i++){s16 t[3];to_camera(i==1?47*256:i==3?-47*256:0,0,i==0?47*256:i==2?-47*256:0,t);for(k=i;k>0&&z[k-1]<t[2];k--){z[k]=z[k-1];o[k]=o[k-1];}{s16 a=t[0]<0?-t[0]:t[0];if(t[2]<-2500||a-9500>t[2]+(t[2]>>(WIDE<=160?2:1))+(WIDE<=160?0:t[2]>>2))t[2]=-32000;}z[k]=t[2];o[k]=i;}
 for(i=0;i<4;i++)if(z[i]>-32000){if(mood<=4){ready();turned(o[i],0,0,0);call(A_HALL,scene[ROW2].at,scene[ROW0].at+scene[ROW0].size-scene[ROW2].at);} /* quiet people are one list */
  else for(k=0;k<3;k++){s16 j=SIN((hop<<4)+(k*340)+(o[i]*200));ready();turned(o[i],0,mood>4&&j>0?-(mul(j,mood*24)>>14):0,0);show(ROW2+k);}
  if(flash>3&&spark_side==o[i]){ready();turned(o[i],spark_x,spark_y,37*256);show(SPARK);}}
 ready();matrix(0x29,WORLD);show(LAMPS);for(i=0;i<4;i++)if(beyond(i)>31*256){ready();turned(i,0,0,0);show(SKIRT0+(i&1));}ready();matrix(0x29,WORLD);show(CANVAS);beams();
}
static const u8 posts[4][2]={{0,3},{0,1},{2,1},{2,3}};
static u8 post_near(u8 i){return beyond(posts[i][0])>27*256||beyond(posts[i][1])>27*256;}
static void ropes(u8 near){u8 i;ready();matrix(0x29,WORLD);if(!near)for(i=0;i<4;i++)if(!post_near(i))show(POST0+i);for(i=0;i<4;i++)if((beyond(i)>27*256)==near){ready();turned(i,0,0,0);show(ROPES);}if(near){ready();matrix(0x29,WORLD);for(i=0;i<4;i++)if(post_near(i))show(POST0+i);}}
static void ring(u8 mask,u8 only){hall();ropes(0);ready();shadows(mask);people(mask,only);ropes(1);}
/* thin triangles between two points of the floor plan of a person; the rope of a skipping boxer */
static void strip(const s16 *a,const s16 *b,u8 m){static const u8 q[2][3]={{0,1,2},{0,2,3}};s16 c[4][3],i,k,j;for(i=0;i<3;i++){s16 w=i==1?44:i==2?30:0;c[0][i]=a[i]-w;c[1][i]=b[i]-w;c[2][i]=b[i]+w;c[3][i]=a[i]+w;}for(j=0;j<2;j++){ready();B(0x22);B(19);for(k=0;k<3;k++)for(i=0;i<3;i++)W(c[q[j][k]][i]);B(m);}}
static void rope(u8 n,u8 front){
 const s16 *l=P[n].pose+48,*r=P[n].pose+72;s16 a[3],b[3],p[2][3],i,k,t=divu((u32)P[n].time<<6,mul(moves[ROPE].count-1,moves[ROPE].ticks))-256;if((SIN(t)>0)!=front)return;
 for(i=0;i<3;i++){a[i]=(mul(l[i*4+1],950)>>8)+l[i*4+3];b[i]=(mul(r[i*4+1],950)>>8)+r[i*4+3];}ready();matrix(0x29,V[n]);
 for(k=0;k<=10;k++){s16 *q=p[k&1],s=mul(SIN(divu(k*512,10)),2780)>>14;for(i=0;i<3;i++)q[i]=a[i]+divs(mul(b[i]-a[i],k),10);q[1]+=mul(COS(t),s)>>14;q[2]+=mul(SIN(t),s)>>14;if(k)strip(p[(k-1)&1],q,MAT_WHITE);}
}
