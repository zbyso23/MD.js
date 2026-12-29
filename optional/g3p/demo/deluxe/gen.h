/* SERPENTINA DELUXE: a new track built by the 68000. A track is a number of its shape and six tricks, so its code gives the same track on every machine.
 * The ground plan is a ring with waves; a point walks it metre by metre, the tricks lift it, turn it round or take the road away. The walk is cut into as many
 * pieces as the show track has, they get their axes, bends, speeds, triangles (straight into the card) and the order of drawing. GPL-3.0-only. */
#define SLOTS 6
enum{NOTHING,LOOP,CORK,JUMP,HUMPS,HILL,TRICKS};
static u8 plan_shape=1,plan[SLOTS]={LOOP,HUMPS,JUMP,CORK,HILL,JUMP},built;
static s16 wave[5],phase[5];static u16 gap_of,trick_at[SLOTS],around;static u16 mix;
static u8 dice(u8 n){mix^=mix<<7;mix^=mix>>9;mix^=mix<<8;return divu((u32)(mix&0xff)*n,256);}
static s16 fine_sine(u32 a){s16 i=(a>>6)&1023,f=a&63;return sine[i]+(mul(sine[(i+1)&1023]-sine[i],f)>>6);}
/* ring: x and z in 1/128 m for an angle in 1/64 of our 1024 */
static s16 radius(u32 a){s16 r=150*128,k;for(k=0;k<5;k++)r+=mul(wave[k],fine_sine(a*(k+2)+((u32)phase[k]<<6)))>>14;return r;}
static void ring(u32 a,s16 *x,s16 *z){s16 r=radius(a);*x=mul(r,fine_sine(a))>>14;*z=mul(r,fine_sine(a+(256L<<6)))>>14;}
static u32 onward(u32 a){return a+divu(10430L*128,radius(a));} /* about one metre */
static s16 easy(s16 t){s16 q=mul(t,t)>>10;return mul(q,3072-2*t)>>10;} /* 0 to 1024 */
static struct{u32 a;u16 metre;s16 sub;}W_;
static s16 HERE[3],UP_[3];static u8 WHAT; /* place in 1/128 m, the side of the sky in Q14 (0 0 0: any), kind */
static void norm(s16 *v){u32 s=0;s16 i;u16 l;for(i=0;i<3;i++)s+=mul(v[i],v[i])>>2;l=root(s)<<1;if(l)for(i=0;i<3;i++)v[i]=divs((s32)v[i]<<14>>1,l>>1);}
static u8 walk(void){ /* the next place; 0 at the end */
 s16 x,z,x2,z2,h=0,o=0,i,f[2];ring(W_.a+280,&x2,&z2);ring(W_.a-280,&x,&z);f[0]=x2-x;f[1]=z2-z;ring(W_.a,&x,&z);{u16 l=root(mul(f[0],f[0])+mul(f[1],f[1]));f[0]=divs((s32)f[0]<<14>>1,l)<<1;f[1]=divs((s32)f[1]<<14>>1,l)<<1;} /* a metre has 128: no overflow */
 UP_[0]=UP_[1]=UP_[2]=0;WHAT=0;
 for(i=0;i<SLOTS;i++){s16 u=W_.metre-trick_at[i],t=plan[i];
  if(t==LOOP&&u>-40&&u<=40){o=u<=0?-mul(704,easy(mul(u+40,1024)/40))>>10:mul(704,easy(mul(40-u,1024)/40))>>10;
   if(u==0){s16 q=W_.sub,a=divu((u32)q<<10,76),s=SIN(a),c=COS(a),fw=mul(s,12*128)>>14;o=-704+(mul(1408,easy(a))>>10);h=12*128-(mul(c,12*128)>>14);x+=mul(f[0],fw)>>14;z+=mul(f[1],fw)>>14;UP_[0]=-mul(s,f[0])>>14;UP_[1]=-c;UP_[2]=-mul(s,f[1])>>14;WHAT=3;}}
  if(u<0)continue;
  if(t==CORK&&u<=64){s16 e=u*16,a=mul(easy(e),614)+mul(e,410)>>10,s=SIN(a),c=COS(a);h=832-(mul(c,832)>>14);o=-(mul(s,832)>>14);UP_[1]=-c;UP_[0]=mul(s,f[1])>>14;UP_[2]=-mul(s,f[0])>>14;WHAT=2;}
  if(t==JUMP&&u<=96){s16 v=u>48?96-u:u;if(v<25)h=divu(mul(mul(v,v),38),50);else if(v<=33)h=480+(v-25)*38;else{h=784+divu(mul(mul(v-33,63-v),38),30);WHAT=1;}}
  if(t==HUMPS&&u<=78)h=84-(mul(COS(divu((u32)u<<10,26)),84)>>14);
  if(t==HILL&&u<=110)h=512-(mul(COS(divu((u32)u<<10,110)),512)>>14);
 }
 HERE[0]=x+(mul(f[1],o)>>14);HERE[2]=z-(mul(f[0],o)>>14);HERE[1]=-h;
 for(i=0;i<SLOTS;i++)if(plan[i]==LOOP&&W_.metre==trick_at[i]&&W_.sub<76){W_.sub++;return 1;}
 W_.sub=0;W_.metre++;W_.a=onward(W_.a);return W_.a<(1024L<<6);
}
static u16 span(const s16 *a,const s16 *b){u32 s=0;s16 i;for(i=0;i<3;i++){s16 d=a[i]-b[i];s+=mul(d,d);}return root(s<<4);} /* in 1/512 m */
/* ---- triangles of one piece */
static u8 __attribute__((aligned(4))) BUF[1400];static u16 fill;
typedef s16 point[3];
static void edge(const u16 n,s16 x,s16 h,const s32 *o,s16 *p,s16 more){s16 i;const s16 *A=axes[n];for(i=0;i<3;i++)p[i]=(s16)(place_at[n][i]-o[i])+(mul(A[i],x)-mul(A[3+i],h)+mul(A[6+i],more)>>14);}
static void corner(const s16 *p){u8 *q=BUF+fill;s16 i;for(i=0;i<3;i++){*q++=p[i];*q++=(u16)p[i]>>8;}fill+=6;}
static void three(const s16 *a,const s16 *b,const s16 *c,u8 m){if(fill>1370)return;BUF[fill++]=0x22;BUF[fill++]=19;corner(a);corner(b);corner(c);BUF[fill++]=m;}
static void four(const s16 *a,const s16 *b,const s16 *c,const s16 *d,u8 m){three(a,b,c,m);three(a,c,d,m);}
static void band(u16 s,u16 t,s16 x0,s16 h0,s16 x1,s16 h1,u8 m){point a,b,c,d;const s32 *o=place_at[s];s16 v=kind[s]==1?0:36;edge(s,x0,h0,o,a,0);edge(t,x0,h0,o,b,v);edge(t,x1,h1,o,c,v);edge(s,x1,h1,o,d,0);four(a,b,c,d,m);}
static u8 lonely(s16 x,s16 z){u16 i;for(i=0;i<PIECES;i++){s32 a=place_at[i][0]-((s32)x<<4),b=place_at[i][2]-((s32)z<<4);if(a<M(85)&&a>-M(85)&&b<M(85)&&b>-M(85))return 0;}return 1;}
#define MAT(n) MAT_##n
static void side_way(u16 n,s16 *r){r[0]=axes[n][0];r[1]=0;r[2]=axes[n][2];norm(r);}
static void ground_point(const s16 *r,s16 x,s16 y,const s16 *base,s16 *p){p[0]=base[0]+(mul(r[0],x)>>14);p[1]=base[1]-y;p[2]=base[2]+(mul(r[2],x)>>14);}
static void piece(u16 s){
 u16 t=s==PIECES-1?0:s+1;u8 k=kind[s],odd=s&1,tr=trick_kind[s];s16 w=k==2?HALF_ROAD:LANE_ROAD,j,high=-place_at[s][1]>>0;point a,b,c,d,e;fill=0;
 if(k!=1){
  if(k==0){band(s,t,-HALF_ROAD,0,-LANE_ROAD,0,odd?MAT(red):MAT(white));band(s,t,HALF_ROAD,0,LANE_ROAD,0,odd?MAT(red):MAT(white));}
  if(s==LINE_AT){for(j=0;j<6;j++)band(s,t,-w+mul(j,w)/3,0,-w+mul(j+1,w)/3,0,j&1?MAT(white):MAT(black));}
  else{band(s,t,-w,0,w,0,tr>1&&odd?MAT(road2):MAT(road));if(odd)band(s,t,-46,0,46,0,tr>1?MAT(yellow):MAT(white));}
  if(k==2){band(s,t,-HALF_ROAD,0,-HALF_ROAD,205,odd?MAT(red):MAT(white));band(s,t,HALF_ROAD,0,HALF_ROAD,205,odd?MAT(red):MAT(white));
   if(tr<2&&high>M(24)&&modu(s,3)==0)for(j=-1;j<2;j+=2){const s32 *o=place_at[s];edge(s,j*920,0,o,a,0);edge(s,j*920,0,o,d,230);b[0]=a[0];b[2]=a[2];c[0]=d[0];c[2]=d[2];b[1]=c[1]=-(s16)o[1];four(a,b,c,d,MAT(post));}}
 }
 if(s==LINE_AT){const s32 *o=place_at[s];for(j=-1;j<2;j+=2){edge(s,j*1587,0,o,a,0);edge(s,j*1587,1792,o,b,0);edge(s,j*1459,1792,o,c,0);edge(s,j*1459,0,o,d,0);four(a,b,c,d,MAT(grey));}edge(s,-1587,1382,o,a,0);edge(s,-1587,1792,o,b,0);edge(s,1587,1792,o,c,0);edge(s,1587,1382,o,d,0);four(a,b,c,d,MAT(red));for(j=0;j<6;j++){s16 y=j&1?1400:1590;edge(s,-1536+j*512,y,o,a,0);edge(s,-1536+j*512,y+180,o,b,0);edge(s,-1280+j*512,y+180,o,c,0);edge(s,-1280+j*512,y,o,d,0);four(a,b,c,d,MAT(white));}}
 if(k==0&&(aside[s]>29||aside[s]<-29)&&modu(s,3)==0){s16 g=aside[s]>0?-1:1,x=g*1894;const s32 *o=place_at[s];edge(s,x-358,128,o,a,0);edge(s,x-358,614,o,b,0);edge(s,x+358,614,o,c,0);edge(s,x+358,128,o,d,0);four(a,b,c,d,MAT(yellow));edge(s,x+g*230,205,o,a,0);edge(s,x+g*230,538,o,b,0);edge(s,x-g*230,371,o,c,0);three(a,b,c,MAT(black));}
 else if(k!=1&&high<M(30)&&tr<2)for(j=-1;j<2;j+=2){s16 r[3],x,h,v;point base;if(dice(3)==0)continue;side_way(s,r);x=j*(M(100)+dice(90)*26);base[0]=mul(r[0],x)>>14;base[2]=mul(r[2],x)>>14;base[1]=-(s16)place_at[s][1];if(!lonely((s16)((place_at[s][0]+base[0])>>4),(s16)((place_at[s][2]+base[2])>>4)))continue;
   h=M(50)+dice(40)*26;v=M(16)+dice(9)*26;
   if(dice(4)){ground_point(r,-77,0,base,a);ground_point(r,0,563,base,b);ground_point(r,77,0,base,c);three(a,b,c,MAT(trunk));ground_point(r,-v,333,base,a);ground_point(r,0,h,base,b);ground_point(r,v,333,base,c);three(a,b,c,MAT(tree));ground_point(r,0,333,base,a);ground_point(r,38,h-(h>>5),base,b);ground_point(r,v-(v>>4),333,base,c);three(a,b,c,MAT(leaf));}
   else{ground_point(r,-435,0,base,a);ground_point(r,-102,435,base,b);ground_point(r,256,0,base,c);three(a,b,c,MAT(tree));ground_point(r,-102,0,base,a);ground_point(r,230,333,base,b);ground_point(r,486,0,base,c);three(a,b,c,MAT(leaf));}}
 (void)e;
}
static void meadow(u16 s){s16 j,r[3];point a,b,c,d,base;fill=0;if(s&1)return;side_way(s,r);for(j=-1;j<2;j+=2){s16 x=j*(M(100)+dice(20)*256),w=512+dice(4)*256,l=512+dice(4)*256,fx=-r[2],fz=r[0];base[0]=mul(r[0],x)>>14;base[2]=mul(r[2],x)>>14;base[1]=-(s16)place_at[s][1];ground_point(r,-w,0,base,a);ground_point(r,w,0,base,b);c[0]=base[0]+(mul(fx,l)>>14);d[0]=base[0]-(mul(fx,l)>>14);c[2]=base[2]+(mul(fz,l)>>14);d[2]=base[2]-(mul(fz,l)>>14);c[1]=d[1]=base[1];three(a,c,b,MAT(patch));three(a,b,d,MAT(patch));}}
static void to_card(u16 at){u16 i;for(i=0;i<fill;i+=240)part(1,at+i,BUF+i,fill-i>240?240:fill-i);}
/* ---- what is seen from every place, the farthest first */
static void sight(u16 i,u8 *out,u8 *count){
 static u8 near_[40];static u32 far_[40];u16 b=i?i-1:PIECES-1,k;s32 eye[3];s16 j,n=0;const s16 *A=axes[i];for(j=0;j<3;j++)eye[j]=place_at[b][j]-(mul(A[3+j],665)>>14);
 for(k=0;k<PIECES;k++){const s32 *p=place_at[k];s32 e;s16 v[3],z,x;u32 q;e=p[0]-eye[0];if(e>30000||e<-30000)continue;v[0]=e;e=p[2]-eye[2];if(e>30000||e<-30000)continue;v[2]=e;v[1]=p[1]-eye[1];
  {const s16 *F=axes[k]+6;v[0]+=F[0]>>5;v[1]+=F[1]>>5;v[2]+=F[2]>>5;} /* the middle of the piece, 2 m on */
  q=((u32)mul(v[0],v[0])>>4)+((u32)mul(v[1],v[1])>>4)+((u32)mul(v[2],v[2])>>4);if(q>57000000L||n==40&&q>=far_[39])continue;z=(mul(v[0],A[6])>>14)+(mul(v[1],A[7])>>14)+(mul(v[2],A[8])>>14);
  if(q<802816L){if(z<-2304)continue;}else{x=(mul(v[0],A[0])>>14)+(mul(v[1],A[1])>>14)+(mul(v[2],A[2])>>14);if(x<0)x=-x;if(z<(mul(x,159)>>8)-1536)continue;}
  j=n<40?n++:39;while(j&&far_[j-1]>q){far_[j]=far_[j-1];near_[j]=near_[j-1];j--;}far_[j]=q;near_[j]=k;}
 for(j=0;j<n;j++)out[j]=near_[n-1-j];*count=n;
}
static void progress(u8 n){u8 k;for(k=0;k<2;k++){begin();clear(0);if(!k)say("STAVIM TRAT",11,0xffff);send_strips();lay(2,0,HIGH/3);ready();B(3);B(9);W(WIDE/5);W(HIGH*3/5);W(mul(n,WIDE*3/5)>>3);W(6);B(MAT(red));finish();}said=0;}
#define NEXT(i) ((i)==PIECES-1?0:(i)+1)
#define LAST(i) ((i)?(i)-1:PIECES-1)
static void form_ring(u8 calm){ /* the shape; flat at the start, calmer when a bend was too sharp */
 static const u8 widest[5]={30,24,0,13,9};u16 i,k;u32 a=0;mix=mul(plan_shape,517)+0x1a2b;for(k=0;k<9;k++)dice(2);
 for(k=0;k<5;k++){wave[k]=k==2?1200:mul(mul(widest[k]*128,40+dice(60))/100,calm)>>3;phase[k]=k==2?512:dice(2)?768:256;}
 around=0;while(a<(1024L<<6)){a=onward(a);around++;}for(i=0;i<SLOTS;i++)trick_at[i]=80+divu(mul(i,around-200),5);
}
static u8 lay_out(void){
 u16 k;u32 total=0;s16 old[3];
 for(k=0;k<2;k++){u16 done=0;u32 step=0,at=0,next=0;W_.a=W_.metre=W_.sub=0;walk();memcpy(old,HERE,6);
  if(k)step=divu(total<<2,PIECES);
  for(;;){u8 go;u16 l;s16 up[3];u8 what=WHAT;memcpy(up,UP_,6);
   go=walk();if(!go){W_.a=W_.metre=W_.sub=0;walk();}l=span(HERE,old);
   if(k)while(done<PIECES&&next<at+((u32)l<<2)){s16 f=divu((next-at)<<12,l),j;for(j=0;j<3;j++){place_at[done][j]=((s32)old[j]<<1)+(mul(HERE[j]-old[j],f)>>13);axes[done][3+j]=-(UP_[j]?UP_[j]:up[j]);}axes[done][0]=(up[0]|up[1]|up[2])!=0;kind[done]=what==1;trick_kind[done]=what;done++;next+=step;}
   at+=(u32)l<<2;total+=k?0:l;memcpy(old,HERE,6);if(!go)break;}
  if(k&&done<PIECES)return 0;}
 return 1;
}
static u8 shape_it(void){
 static s16 bank[PIECES];u16 i,r;s16 j;u8 fine=1;
 for(i=0;i<PIECES;i++){s16 a[3],b[3];const s32 *p=place_at[LAST(i)],*q=place_at[i],*n=place_at[NEXT(i)];s32 c;if(axes[i][0]){bank[i]=0;continue;}for(j=0;j<3;j++){a[j]=(q[j]-p[j])<<3;b[j]=(n[j]-q[j])<<3;}norm(a);norm(b);c=mul(a[2],b[0])-mul(a[0],b[2])>>14;c=mul(c,717)>>14;bank[i]=c>101?101:c<-101?-101:c;} /* 22 x bend, in 1024ths of a turn */
 for(r=0;r<5;r++){s16 first=bank[0],before=bank[PIECES-1];for(i=0;i<PIECES;i++){s16 now=bank[i],n=i==PIECES-1?first:bank[i+1];if(!axes[i][0])bank[i]=(before+2*now+n)>>2;before=now;}}
 for(i=0;i<PIECES;i++)if(!axes[i][0]){s16 s=SIN(bank[i]);place_at[i][1]-=mul(s<0?-s:s,HALF_ROAD)>>14;}
 for(i=0;i<PIECES;i++){s16 *A=axes[i],f[3],d[3],x[3],s=SIN(bank[i]),c=COS(bank[i]);const s32 *p=place_at[LAST(i)],*n=place_at[NEXT(i)];for(j=0;j<3;j++){f[j]=(n[j]-p[j])<<2;d[j]=A[0]?A[3+j]:j==1?16383:0;}norm(f);
  x[0]=mul(d[1],f[2])-mul(d[2],f[1])>>14;x[1]=mul(d[2],f[0])-mul(d[0],f[2])>>14;x[2]=mul(d[0],f[1])-mul(d[1],f[0])>>14;norm(x);d[0]=mul(f[1],x[2])-mul(f[2],x[1])>>14;d[1]=mul(f[2],x[0])-mul(f[0],x[2])>>14;d[2]=mul(f[0],x[1])-mul(f[1],x[0])>>14;
  for(j=0;j<3;j++){A[6+j]=f[j];A[j]=mul(x[j],c)+mul(d[j],s)>>14;A[3+j]=mul(d[j],c)-mul(x[j],s)>>14;}}
 for(i=0;i<PIECES;i++){const s32 *p=place_at[LAST(i)],*q=place_at[i],*n=place_at[NEXT(i)];s16 c[3];s32 kn=0,kl=0;for(j=0;j<3;j++){c[j]=(p[j]-2*q[j]+n[j])<<3;kn-=mul(c[j],axes[i][3+j])>>14;kl+=mul(c[j],axes[i][j])>>14;}bend[i]=mul(kn,210)>>13;aside[i]=mul(kl,210)>>13;}
 for(r=0;r<3;r++){s16 first=aside[0],before=aside[PIECES-1],bf=bend[0],bb=bend[PIECES-1];for(i=0;i<PIECES;i++){s16 now=aside[i],n=i==PIECES-1?first:aside[i+1],m=bend[i];aside[i]=(before+2*now+n)>>2;before=now;if(!r&&trick_kind[i]!=1)bend[i]=(bb+2*m+(i==PIECES-1?bf:bend[i+1]))>>2;bb=m;}}
 for(i=0;i<PIECES;i++){if(aside[i]>55||aside[i]<-55){if(trick_kind[i]<2)fine=0;aside[i]=aside[i]>0?55:-55;}{s16 a=aside[i]<0?-aside[i]:aside[i],v=a<48?64:root(196650L/a);target[i]=v>64?64:v;}
  if(kind[i]!=1){s16 y=axes[i][1];kind[i]=trick_kind[i]>1||-place_at[i][1]>M(22)||-place_at[NEXT(i)][1]>M(22)||y>5400||y<-5400?2:0;}
  for(j=0;j<9;j++)eye_axes[i][j]=((s32)axes[LAST(i)][j]+2*(s32)axes[i][j]+axes[NEXT(i)][j])>>2;}
 for(r=0;r<2;r++)for(i=PIECES;i;i--){u16 v=target[i-1],n=target[i==PIECES?0:i];n=root(mul(n,n)+200);if(v>n)target[i-1]=n;}
 return fine;
}
static void construct(void){
 u16 i,at=0,n=0;u8 last=5,k,calm=8;progress(0);do form_ring(calm);while(!(lay_out()&&shape_it())&&--calm>1);progress(1);
 /* places to start again: with a run-up before every trick */
 safe_count=0;safe[safe_count++]=5;for(i=17;i<PIECES-6&&safe_count<SAFE_MOST;i++){u8 ok=i>=last+12;for(k=0;k<16&&ok;k++){u16 q=i+k-1;if(q>=PIECES)break;if(trick_kind[q])ok=0;}if(ok){safe[safe_count++]=i;last=i;}}
 mix=mul(plan_shape,913)+0x3c5d;for(i=0;i<PIECES;i++){piece(i);if(at+fill>SHARED_AT-10800)fill=0;piece_at[i]=at;to_card(at);at+=fill;if((i&63)==63)progress(2+(i>>6));}piece_at[PIECES]=at;
 for(i=0;i<PIECES;i++){meadow(i);if(at+fill>SHARED_AT)fill=0;floor_at[i]=at;to_card(at);at+=fill;}floor_at[PIECES]=at;progress(5);
 for(i=0;i<PIECES;i++){u8 c;order_from[i]=n;sight(i,order+n,&c);n+=c;if(i==PIECES/2)progress(6);}order_from[PIECES]=n;progress(8);built=1;
}
