/* G3P in C: commands, spans, triangles, space. See g3p.h. GPL-3.0-only.
 * Everything is integer. Numbers of an ordinary scene take the 32bit way, only wild ones the slow one with 64 bits; the results are the same. */
#include "g3p.h"
typedef uint8_t u8;typedef uint16_t u16;typedef int16_t s16;typedef int32_t s32;typedef uint32_t u32;typedef int64_t s64;
#define INLINE static inline __attribute__((always_inline))
#define RARE(x) __builtin_expect(!!(x),0)
g3p_state g3p;
uint8_t g3p_ram[G3P_MEMORY] __attribute__((aligned(4)));
static u8 noise[256];
INLINE s32 max(s32 a,s32 b){return a>b?a:b;}
INLINE s32 min(s32 a,s32 b){return a<b?a:b;}
INLINE s32 sat(s32 v){return v<-32768?-32768:v>32767?32767:v;}
INLINE s32 floordiv(s32 a,s32 b){s32 q=a/b;return q-(a-q*b<0);}           /* b > 0 */
static G3P_HOT __attribute__((noinline)) s64 floorlong(s64 a,s64 b){s64 q=a/b;return q-(a%b<0);}

/* ---- spans */
/* c: two pixels, the left one in the high half. Most spans of a small triangle have one to four pixels, so those come first. */
G3P_HOT static __attribute__((noinline)) void wide(u8*p,s32 n,u32 c){     /* n bytes, at least 8 */
 while((uintptr_t)p&3){*p++=c;n--;}u32 w=c*0x01010101u,*q=(u32*)p;s32 k=n>>2;n&=3;
 while(k>=4){q[0]=w;q[1]=w;q[2]=w;q[3]=w;q+=4;k-=4;}while(k-->0)*q++=w;p=(u8*)q;while(n-->0)*p++=c;
}
INLINE void span2(u8*row,s32 l,s32 r,u32 c){                              /* l < r */
 u8*p=row+(l>>1);s32 n=r-l;if(l&1){*p=(*p&0xf0)|(c&15);p++;n--;}
 if(n>=16){wide(p,n>>1,c);p+=n>>1;}else for(s32 k=n;k>=2;k-=2)*p++=c;
 if(n&1)*p=(*p&15)|(c&0xf0);
}
INLINE void span(u8*row,s32 l,s32 r,u32 c){span2(row,l,r,c*0x11);}
INLINE void dot(u8*row,s32 x,u32 c){u8*p=row+(x>>1);*p=x&1?(*p&0xf0)|c:(*p&15)|c<<4;}
INLINE u32 hash(u32 x,u32 y,u32 seed){u32 h=noise[(seed^x)&255];h=noise[(h^y)&255];return noise[(h^((x>>8)+(y>>8)))&255];}
/* A line of a pattern. X = l - ox and Y = y - oy are never negative. A pattern changes its colour only at the borders of its cells, so it is drawn by runs. */
G3P_HOT static void pattern(u8*row,s32 l,s32 r,const u8*m,u32 X,u32 Y){
 u32 c0=m[1],c1=m[2],s=m[3],seed=m[4],kind=m[0],qy=Y/s,ry=Y-qy*s;
 if(kind==4||kind==5){                                                    /* grid, bricks: lines on a ground */
  if(!ry){span(row,l,r,c1);return;}
  span(row,l,r,c0);u32 step=s,at=X;if(kind==5){step=2*s;at+=(qy&1)*s;}
  u32 rest=at%step;s32 x=l+(rest?step-rest:0);for(;x<r;x+=step)dot(row,x,c1);return;
 }
 if(kind==3&&!(seed&3)){span(row,l,r,qy&1?c1:c0);return;}
 u32 at=X;if(kind==3){if((seed&3)==2)at=X+Y;else if((seed&3)==3){s32 v=(s32)(X+1024-Y);at=v>=0?(u32)v:(u32)v+(s<<17);}} /* an even number of cells more changes nothing */
 u32 q=at/s,run=s-(at-q*s);s32 x=l;
 while(x<r){
  s32 e=x+run;if(e>r)e=r;u32 on=kind==1?(q+qy)&1:kind==2?hash(q,qy,seed)<64:q&1,c=on?c1:c0;
  if(e-x==1)dot(row,x,c);else span(row,x,e,c);x=e;q++;run=s;
 }
}
/* WALL only: any coordinates */
static s32 colour(const u8*m,s32 x,s32 y){
 s32 s=m[3],on=0,X,Y,seed=m[4];if(!m[0])return m[1];X=floordiv(x,s);Y=floordiv(y,s);
 switch(m[0]){case 1:on=(X+Y)&1;break;case 2:{u32 h=noise[seed^(X&255)];h=noise[h^(Y&255)];on=noise[h^(((X>>8)+(Y>>8))&255)]<64;break;}
  case 3:on=((seed&3)==0?Y:(seed&3)==1?X:(seed&3)==2?floordiv(x+y,s):floordiv(x+1024-y,s))&1;break;case 4:on=x==X*s||y==Y*s;break;case 5:on=y==Y*s||(x==X*s&&!((X+(Y&1))&1));}
 return on?m[2]:m[1];
}
/* One colour, and cells of one pixel: every line is then a byte repeated, one for even lines and one for odd. */
static void plain(u32 id){
 const u8*m=g3p.materials[id];u32 a=m[1]*0x11,b=a,on=m[2]*0x11,mix=m[1]<<4|m[2],xim=m[2]<<4|m[1];g3p.plain[id]=1;
 if(m[0]==1&&m[3]==1){a=mix;b=xim;}else if(m[0]==3&&m[3]==1){if((m[4]&3)==0)b=on;else if((m[4]&3)==1)a=b=mix;else{a=mix;b=xim;}}else if(m[0])g3p.plain[id]=0;
 g3p.even[id]=a;g3p.odd[id]=b;
}
INLINE u32 turn(u32 c){return c>>4|(c&15)<<4;}
G3P_HOT static void rectangle(s32 x0,s32 y0,s32 x1,s32 y1,u32 material,s32 ox,s32 oy){
 s32 l=max(0,x0),r=min(g3p.width,x1),y=max(0,y0),e=min(g3p.height,y1);if(l>=r||y>=e||g3p.skip)return;
 const u8*m=g3p.materials[material];u8*row=g3p_ram+y*g3p.stride;
 if(g3p.plain[material]){u32 a=g3p.even[material],b=g3p.odd[material];if((y-oy)&1){u32 t=a;a=b;b=t;}if(ox&1){a=turn(a);b=turn(b);}for(;y<e;y++,row+=g3p.stride){span2(row,l,r,a);u32 t=a;a=b;b=t;}}
 else for(;y<e;y++,row+=g3p.stride)pattern(row,l,r,m,l-ox,y-oy);
}

/* ---- triangles */
#define SMALL(v) ((u32)((v)+16384)<32768)                                 /* products of differences stay in 32 bits */
typedef struct{s32 x,step;u32 rest,part,whole;}edge;                       /* x for the line, the rest is a fraction part / whole */
G3P_HOT static void slope(edge*e,s32 x0,s32 y0,s32 x1,s32 y1,s32 from,s32 lines){ /* y0 < y1, from >= y0 */
 s32 d=y1-y0,dx=x1-x0,k=from-y0,q;u32 w=2*(u32)d;
 if((u32)(dx+32767)<=65534&&k<16383){s32 a=dx*(2*k+1)+d-1;q=floordiv(a,(s32)w);e->rest=a-q*(s32)w;}
 else{s64 a=(s64)dx*(2*(s64)k+1)+d-1;q=(s32)floorlong(a,w);e->rest=(u32)(a-(s64)q*w);}
 e->x=x0+q;e->whole=w;if(lines<2){e->step=0;e->part=0;return;}
 e->step=floordiv(dx,d);e->part=2*(u32)(dx-e->step*d);
}
#define NEXT(e) do{(e).x+=(e).step;(e).rest+=(e).part;if((e).rest>=(e).whole){(e).rest-=(e).whole;(e).x++;}}while(0)
G3P_HOT static void triangle(s32 ax,s32 ay,s32 bx,s32 by,s32 cx,s32 cy,u32 material){
 s32 t;g3p.triangles++;
#define SWAP(a,b) (t=a,a=b,b=t)
 if(ay>by){SWAP(ax,bx);SWAP(ay,by);}if(by>cy){SWAP(bx,cx);SWAP(by,cy);if(ay>by){SWAP(ax,bx);SWAP(ay,by);}}
 s32 H=g3p.height,W=g3p.width,y=max(0,ay);if(y>=min(H,cy)||g3p.skip)return;
 if((ax<=0&&bx<=0&&cx<=0)||(ax>=W&&bx>=W&&cx>=W))return;
 /* the long edge goes from a to c; b lies on one side of it for the whole height */
 s32 left;if(SMALL(ax)&&SMALL(ay)&&SMALL(bx)&&SMALL(by)&&SMALL(cx)&&SMALL(cy))left=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
 else{s64 q=(s64)(bx-ax)*(cy-ay)-(s64)(cx-ax)*(by-ay);left=q<0?-1:q>0;}
 if(!left)return;
 edge far,near;s32 bottom=min(H,cy);slope(&far,ax,ay,cx,cy,y,bottom-y);const u8*m=g3p.materials[material];u32 flat=g3p.plain[material],c=g3p.even[material],k=g3p.odd[material];if(y&1){u32 q=c;c=k;k=q;}k^=c;u8*row=g3p_ram+y*g3p.stride;s32 stride=g3p.stride;
 for(int half=0;half<2;half++){
  s32 e;if(!half){e=min(H,by);if(y>=e)continue;slope(&near,ax,ay,bx,by,y,e-y);}else{e=bottom;if(y>=e)break;slope(&near,bx,by,cx,cy,y,e-y);}
  edge L=left<0?near:far,R=left<0?far:near;
  if(flat)for(;y<e;y++,row+=stride){s32 l=max(0,L.x),r=min(W,R.x);if(l<r)span2(row,l,r,c);c^=k;NEXT(L);NEXT(R);}
  else for(;y<e;y++,row+=stride){s32 l=max(0,L.x),r=min(W,R.x);if(l<r)pattern(row,l,r,m,l,y);NEXT(L);NEXT(R);}
  far=left<0?R:L;
 }
}

/* ---- pictures */
INLINE u32 nibble(const u8*p,u32 x){u32 v=p[x>>1];return x&1?v&15:v>>4;}
/* n points of one line of an asset from u on; key 255 = everything. Whole bytes of the canvas; a picture moved by one pixel is put together from two bytes. */
G3P_HOT static __attribute__((noinline)) void strip(u8*row,s32 x,const u8*src,u32 u,s32 n,u32 key){
 if(x&1&&n>0){u32 c=nibble(src,u);if(c!=key)dot(row,x,c);x++;u++;n--;}
 u8*d=row+(x>>1);const u8*s=src+(u>>1);s32 k=n>>1;u32 both=key*0x11;
#define KEYED(v) do{u32 z=(v)^both;if(z){if(!(z&0xf0))*d=(*d&0xf0)|((v)&15);else if(!(z&15))*d=(*d&15)|((v)&0xf0);else *d=(v);}}while(0)
 if(u&1){u32 last=*s++;
  if(key>15)for(;k>0;k--){u32 q=*s++;*d++=last<<4|q>>4;last=q;}
  else for(;k>0;k--,d++){u32 q=*s++,v=(last<<4|q>>4)&255;KEYED(v);last=q;}
  if(n&1){u32 c=last&15;if(c!=key)*d=(*d&15)|c<<4;}return;
 }
 if(key>15){if(k>=8&&!(((uintptr_t)d^(uintptr_t)s)&3)){while((uintptr_t)d&3){*d++=*s++;k--;}for(;k>=4;k-=4,d+=4,s+=4)*(u32*)d=*(const u32*)s;}while(k-->0)*d++=*s++;}
 else for(;k>0;k--,d++){u32 v=*s++;KEYED(v);}
 if(n&1){u32 c=*s>>4;if(c!=key)*d=(*d&15)|c<<4;}
}
G3P_HOT static void tile(const g3p_asset*a,s32 x,s32 y,s32 w,s32 h,u32 key,s32 sx,s32 sy){
 s32 l=max(0,x),r=min(g3p.width,x+w),t=max(0,y),e=min(g3p.height,y+h);if(l>=r||t>=e||g3p.skip)return;
 s32 aw=a->w,ah=a->h,line=(aw+1)>>1,v=(t-y+sy)%ah,u=(l-x+sx)%aw;if(v<0)v+=ah;if(u<0)u+=aw;u8*row=g3p_ram+t*g3p.stride;
 for(;t<e;t++,row+=g3p.stride){const u8*src=g3p_ram+a->at+(u32)v*line;s32 i=l,p=u;while(i<r){s32 n=min(r-i,aw-p);strip(row,i,src,p,n,key);i+=n;p=0;}if(++v==ah)v=0;}
}
G3P_HOT static void scale(const g3p_asset*a,s32 x,s32 y,u32 w,u32 h,u32 key){
 s32 l=max(0,x),r=min(g3p.width,x+(s32)w),t=max(0,y),e=min(g3p.height,y+(s32)h);if(l>=r||t>=e||g3p.skip)return;
 u32 aw=a->w,ah=a->h,line=(aw+1)>>1,q=(u32)(t-y)*ah,v=q/h,vr=q%h,vs=ah/h,vp=ah%h,u0,ur,us=aw/w,up=aw%w;q=(u32)(l-x)*aw;u0=q/w;ur=q%w;u8*row=g3p_ram+t*g3p.stride; /* both products fit: 16 x 16 bits */
 for(;t<e;t++,row+=g3p.stride){const u8*src=g3p_ram+a->at+v*line;u32 u=u0,p=ur;for(s32 i=l;i<r;i++){u32 c=nibble(src,u);if(c!=key)dot(row,i,c);u+=us;p+=up;if(p>=w){p-=w;u++;}}v+=vs;vr+=vp;if(vr>=h){vr-=h;v++;}}
}
static void wall(s32 x,s32 y0,s32 y1,s32 w,u32 material,s32 u,u32 dv){
 s32 l=max(0,x),r=min(g3p.width,x+w),y=max(0,y0),e=min(g3p.height,y1);if(l>=r||y>=e||g3p.skip)return;
 const u8*m=g3p.materials[material];u32 v=(u32)(y-y0)*dv;u8*row=g3p_ram+y*g3p.stride;for(;y<e;y++,row+=g3p.stride,v+=dv)span(row,l,r,colour(m,u,(s32)v>>8));
}
/* TEX_VSPAN, TEX_HSPAN: the place in the texture stays inside it, so nothing is divided in the loop */
G3P_HOT static void texture(int vertical,s32 p,s32 from,s32 to,const g3p_asset*a,u32 fixed,u32 start,s32 d,u32 key){
 s32 along=vertical?a->h:a->w,span_=along<<8,line=(a->w+1)>>1,t;to=min(to,vertical?g3p.height:g3p.width);if(p<0||p>=(vertical?g3p.width:g3p.height)||from>=to||g3p.skip)return;
 fixed=(fixed>>8)%(u32)(vertical?a->w:a->h);t=(s32)start;if(from<0){t+=-from*d;from=0;}if(from>=to)return;t%=span_;if(t<0)t+=span_;d%=span_;if(d<0)d+=span_;
 const u8*src=g3p_ram+a->at;s32 n=to-from;
 if(vertical){u8*q=g3p_ram+from*g3p.stride+(p>>1);src+=fixed>>1;for(;n>0;n--,q+=g3p.stride){u32 g=src[(u32)(t>>8)*line],c=fixed&1?g&15:g>>4;if(c!=key)*q=p&1?(*q&0xf0)|c:(*q&15)|c<<4;t+=d;if(t>=span_)t-=span_;}}
 else{u8*row=g3p_ram+p*g3p.stride;src+=fixed*line;for(;from<to;from++){u32 c=nibble(src,t>>8);if(c!=key)dot(row,from,c);t+=d;if(t>=span_)t-=span_;}}
}

/* ---- space */
typedef struct{s32 x,y,z;}point;
#if defined(__ARM_ARCH)&&__ARM_ARCH>=7
INLINE s32 row3(const s16*m,s32 x,s32 y,s32 z){return (s32)(((s64)m[0]*x+(s64)m[1]*y+(s64)m[2]*z)>>8)+m[3];}
#else
INLINE s32 row3(const s16*m,s32 x,s32 y,s32 z){s32 a=m[0]*x,b=m[1]*y,c=m[2]*z;return (a>>8)+(b>>8)+(c>>8)+(((a&255)+(b&255)+(c&255))>>8)+m[3];}
#endif
static G3P_HOT __attribute__((noinline)) s32 far_project(s32 centre,s32 v,s32 z){s64 q=floorlong(2*(s64)g3p.focal*v+z,2*(s64)z)+centre;return q<-32768?-32768:q>32767?32767:(s32)q;}
INLINE s32 project(s32 centre,s32 v,s32 z){
 if(RARE((u32)(v+g3p.limit)>2u*(u32)g3p.limit||z>0x1fffffff))return far_project(centre,v,z);
 return sat(centre+floordiv(2*(s32)g3p.focal*v+z,2*z));
}
static s32 between(s32 a,s32 b,s32 n,s32 d){                              /* a + floor((b - a) n / d), 0 <= n < d */
 s32 w=b-a;if(w>-32768&&w<32768&&n<32768)return a+floordiv(w*n,d);return a+(s32)floorlong((s64)w*n,d);
}
static void space_limit(void){u32 f=2*(u32)g3p.focal;g3p.limit=f?0x5fffffff/f:0x3fffffff;} /* 2 f v + z stays in 31 bits */
/* packets are not aligned: the M33 does not mind, the M0+ has to take bytes */
#if defined(__ARM_ARCH)&&__ARM_ARCH>=7
INLINE s32 signed16(const u8*p){s16 v;__builtin_memcpy(&v,p,2);return v;}
INLINE u32 unsigned16(const u8*p){u16 v;__builtin_memcpy(&v,p,2);return v;}
#else
INLINE s32 signed16(const u8*p){return (s16)(p[0]|p[1]<<8);}
INLINE u32 unsigned16(const u8*p){return p[0]|(u32)p[1]<<8;}
#endif
#define S(i) signed16(b+(i))
#define U(i) unsigned16(b+(i))
G3P_HOT static void space(const u8*b,u32 material,const int8_t*normal){
 const s16*m=g3p.matrix;point c[3],p[4];s32 near=g3p.near_,x[4]={0},y[4]={0};int n=3,out=0;
 for(int i=0;i<3;i++,b+=6){s32 X=S(0),Y=S(2),Z=S(4);c[i].z=row3(m+8,X,Y,Z);if(c[i].z<near)out++;c[i].x=row3(m,X,Y,Z);c[i].y=row3(m+4,X,Y,Z);}
 if(RARE(out)){
  if(out==3)return;
  n=0;for(int i=0;i<3;i++){point*a=&c[i],*e=&c[i==2?0:i+1];int ia=a->z>=near,ie=e->z>=near;if(ia)p[n++]=*a;if(ia!=ie){point*q=ia?a:e,*w=ia?e:a;s32 k=q->z-near,d=q->z-w->z;p[n].x=between(q->x,w->x,k,d);p[n].y=between(q->y,w->y,k,d);p[n++].z=near;}}
  for(int i=0;i<n;i++){x[i]=project(g3p.cx,p[i].x,p[i].z);y[i]=project(g3p.cy,p[i].y,p[i].z);}
 }else for(int i=0;i<3;i++){x[i]=project(g3p.cx,c[i].x,c[i].z);y[i]=project(g3p.cy,c[i].y,c[i].z);}
 if(normal){
  s64 area;if(n==3&&SMALL(x[0])&&SMALL(x[1])&&SMALL(x[2])&&SMALL(y[0])&&SMALL(y[1])&&SMALL(y[2])){if((x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])<=0)return;area=1;}
  else area=(s64)(x[1]-x[0])*(y[2]-y[0])-(s64)(x[2]-x[0])*(y[1]-y[0]);if(RARE(n==4))area+=(s64)(x[2]-x[0])*(y[3]-y[0])-(s64)(x[3]-x[0])*(y[2]-y[0]);if(area<=0)return;
  s32 d=0;for(int r=0;r<3;r++)d+=((m[r*4]*normal[0]+m[r*4+1]*normal[1]+m[r*4+2]*normal[2])>>8)*g3p.light[r];
  if(d<0)d=0;d=(d>>11)+g3p.ambient;material+=d>7?7:d;
 }
 triangle(x[0],y[0],x[1],y[1],x[2],y[2],material);if(RARE(n==4))triangle(x[0],y[0],x[2],y[2],x[3],y[3],material);
}

/* ---- commands */
static __attribute__((section(".data"))) int8_t LENGTH[48]={-2,1,6,9,7,7,13,5,-1,6,10,14,0,11,-2,0, -2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2, 4,8,19,24,14,14,5,4,22,24,-2,-2,-2,-2,-2,-2};
INLINE int length_of(u32 op){return op<48?LENGTH[op]:-2;}
static int fail(int code){if(!g3p.code)g3p.code=code;return 0;}
static void free_assets(void){for(int i=0;i<64;i++)g3p.assets[i].size=0;g3p.pool_at=0;}
static int define(u32 id,u32 w,u32 h){
 u32 size=((w+1)>>1)*h;if(id>=64||!w||!h)return fail(G3P_E_PARAMETER);g3p_asset*a=&g3p.assets[id];
 if(a->size){if(a->size!=size)return fail(G3P_E_ASSET);}else{if(size>g3p.pool_size-g3p.pool_at)return fail(G3P_E_POOL);a->at=g3p.pool+g3p.pool_at;a->size=size;g3p.pool_at+=size;}
 a->w=w;a->h=h;return 0;
}
G3P_HOT static int execute(u32 op,u32 n,const u8*b,int inside){
 const g3p_asset*a;
#define ASSET(i) if(b[i]>=64||!(a=&g3p.assets[b[i]])->size)return fail(G3P_E_ASSET)
#define KEY(i) if(b[i]>15&&b[i]!=255)return fail(G3P_E_PARAMETER)
 switch(op){
  case 0x28:if(b[18]>248)return fail(G3P_E_PARAMETER);space(b,b[18],(const int8_t*)b+19);break;
  case 0x22:space(b,b[18],0);break;
  case 1:{if(b[0]>15)return fail(G3P_E_PARAMETER);if(g3p.skip)break;u32 w=b[0]*0x11111111u,*p=(u32*)g3p_ram,*e=(u32*)(g3p_ram+g3p.stride*g3p.height);while(p<e){p[0]=w;p[1]=w;p[2]=w;p[3]=w;p+=4;}break;}
  case 2:if(b[1]>5||b[2]>15||b[3]>15||b[4]<1||b[4]>32)return fail(G3P_E_PARAMETER);for(int i=0;i<5;i++)g3p.materials[b[0]][i]=b[1+i];plain(b[0]);break;
  case 3:rectangle(S(0),S(2),S(0)+(s32)U(4),S(2)+(s32)U(6),b[8],S(0),S(2));break;
  case 4:rectangle(S(0),S(2),S(0)+1,S(4),b[6],0,0);break;
  case 5:rectangle(S(2),S(0),S(4),S(0)+1,b[6],0,0);break;
  case 6:triangle(S(0),S(2),S(4),S(6),S(8),S(10),b[12]);break;
  case 7:return define(b[0],U(1),U(3));
  case 8:{ASSET(0);u32 at=U(1);if(at+n-3>a->size)return fail(G3P_E_ASSET);u8*p=g3p_ram+a->at+at;for(u32 i=3;i<n;i++)*p++=b[i];break;}
  case 9:ASSET(0);KEY(5);tile(a,S(1),S(3),a->w,a->h,b[5],0,0);break;
  case 10:ASSET(0);KEY(9);scale(a,S(1),S(3),U(5),U(7),b[9]);break;
  case 11:ASSET(0);KEY(13);tile(a,S(1),S(3),U(5),U(7),b[13],S(9),S(11));break;
  case 12:free_assets();break;
  case 13:wall(S(0),S(2),S(4),b[6],b[7],b[8],U(9));break;
  case 15:if(g3p.host==G3P_A500&&!g3p.target)return fail(G3P_E_PARAMETER);g3p.presents++;break;
  case 0x20:{u32 t=U(0)|U(2)<<16;if(t&1||!t||t>>24)return fail(G3P_E_PARAMETER);g3p.target=t;break;}
  case 0x21:if(!U(6))return fail(G3P_E_PARAMETER);g3p.cx=S(0);g3p.cy=S(2);g3p.focal=U(4);g3p.near_=U(6);space_limit();break;
  case 0x23:{const s16*v=g3p.view;for(int r=0;r<12;r+=4)for(int c=0;c<4;c++){ /* the sum is cut to 32 bits, as in the card */
    u32 q=0;for(int k=0;k<3;k++)q+=(u32)(v[r+k]*S((k*4+c)*2));g3p.matrix[r+c]=sat(((s32)q>>8)+(c==3?v[r+3]:0));}break;}
  case 0x29:for(int i=0;i<12;i++)g3p.view[i]=g3p.matrix[i]=S(i*2);break;
  case 0x24:ASSET(6);KEY(13);texture(1,S(0),S(2),S(4),a,U(7),U(9),S(11),b[13]);break;
  case 0x25:ASSET(6);KEY(13);texture(0,S(0),S(2),S(4),a,U(9),U(7),S(11),b[13]);break;
  case 0x27:if(b[3]>7)return fail(G3P_E_PARAMETER);for(int i=0;i<3;i++)g3p.light[i]=(int8_t)b[i];g3p.ambient=b[3];break;
  case 0x26:{ASSET(0);u32 from=U(1),size=U(3);if(inside||from+size>a->size)return fail(G3P_E_ASSET);const u8*p=g3p_ram+a->at+from,*e=p+size;
    while(p<e){u32 o=p[0],l=p[1];int want=length_of(o);if(o==0x26||o==15||o==7||o==8||o==12||want==-2)return fail(G3P_E_OPCODE);if(want!=(int)l||p+2+l>e)return fail(G3P_E_LENGTH);
     if(o==0x28&&p[20]<=248)space(p+2,p[20],(const int8_t*)p+21);else{execute(o,l,p+2,1);if(g3p.code)return 0;}p+=2+l;}break;}
 }return 0;
}
G3P_HOT uint32_t g3p_play(const uint8_t*s,uint32_t length,int*present){
 u32 at=0;*present=0;
 while(!g3p.code&&at+2<=length){u32 op=s[at],n=s[at+1];int want=length_of(op);if(want==-2){fail(G3P_E_OPCODE);break;}if(want>=0?(int)n!=want:n<4){fail(G3P_E_LENGTH);break;}if(at+2+n>length)break;
  execute(op,n,s+at+2,0);if(g3p.code)break;at+=2+n;if(op==15){*present=1;break;}}
 return at;
}
void g3p_reset(void){
 g3p.code=0;g3p.target=0;g3p.cx=160;g3p.cy=128;g3p.focal=256;g3p.near_=128;space_limit();for(int i=0;i<3;i++)g3p.light[i]=0;g3p.ambient=7;for(int i=0;i<12;i++)g3p.view[i]=g3p.matrix[i]=i%5?0:256;
 for(int i=0;i<256;i++){noise[i]=(i*(i+1)/2&255)^0xa5;for(int k=0;k<5;k++)g3p.materials[i][k]=0;plain(i);}free_assets();
}
int g3p_init(int host,int profile){
 static const struct{u8 id,host;s16 w,h;}P[]={{1,G3P_ZX,128,96},{2,G3P_C64,160,100},{5,G3P_C64,160,200},{3,G3P_XE,80,96},{4,G3P_XE,160,192},{7,G3P_XE,160,96},{6,G3P_DREAM,160,192},{8,G3P_ST,320,160},{16,G3P_A500,320,256},{17,G3P_A500,640,256},{18,G3P_A500,320,200}};
 for(u32 i=0;i<sizeof P/sizeof*P;i++)if(P[i].id==profile&&P[i].host==host){
  u32 pool,size;g3p.host=host;g3p.profile=profile;g3p.width=P[i].w;g3p.height=P[i].h;g3p.stride=P[i].w>>1;
  if(host==G3P_DREAM){pool=0xc000;size=0x12000;}else if(host==G3P_ST){pool=0xc800;size=0x12800;}else if(host==G3P_A500){pool=P[i].w>320?0x28000:0x14000;size=P[i].w>320?0x10000:0x24000;}else if(host==G3P_XE){pool=0x8000;size=0xf000;}else{pool=0x6000;size=0x11000;}
  if(pool+size>G3P_MEMORY)return G3P_E_PROFILE;g3p.pool=pool;g3p.pool_size=size;for(u32 q=0;q<G3P_MEMORY;q++)g3p_ram[q]=0;g3p_reset();return 0;}
 return G3P_E_PROFILE;
}
