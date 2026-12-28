/* A second, independent model of the G3P, written from docs/TECH_SPEC.md the way hardware would do it: integers of the stated widths, edges and textures
 * stepped with a remainder instead of a division for every pixel. For Verilator and for checking the specification.
 * gcc -O2 -o model model.c;  ./model < name.g3p > out:  error code (1 byte), canvas, finished pictures. No time is modelled. GPL-3.0-only. */
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
typedef uint8_t u8;typedef uint16_t u16;typedef int16_t s16;typedef int32_t s32;typedef uint32_t u32;typedef int64_t s64;
enum{ZX,C64,XE,A500,DREAM,ST};
static u8 ram[0x40000],mat[256][5],noise[256],out[0x20000];static int host,W,H,stride,v2,code;
static u32 POOL,POOLSIZE,pool_at;static struct{u32 at,size;u16 w,h;u8 used;}as[64];static int ASSETS,MATS;
static s16 view[12],matrix[12],cx,cy;static u16 focal,near_;static int8_t light[3];static u8 ambient;static u32 target;
static s32 fdiv(s64 a,s64 b){s64 q=a/b;if(a%b<0)q--;return (s32)q;}                      /* floor, b > 0 */
static s64 fdivl(s64 a,s64 b){s64 q=a/b;if(a%b<0)q--;return q;}
static s16 sat(s64 v){return v<-32768?-32768:v>32767?32767:(s16)v;}
static int max(int a,int b){return a>b?a:b;}static int min(int a,int b){return a<b?a:b;}
static void put(int x,int y,int c){u8*p=&ram[y*stride+(x>>1)];*p=x&1?(*p&0xf0)|c:(*p&15)|c<<4;}
static int nibble(u32 at,int x){u8 v=ram[at+(x>>1)];return x&1?v&15:v>>4;}
static int colour(int m,s32 x,s32 y){                                                      /* 7.4 */
 const u8*q=mat[m];int s=q[3],on=0,kind=q[0],seed=q[4];s32 X,Y;if(!kind)return q[1];X=fdiv(x,s);Y=fdiv(y,s);
 if(kind==1)on=(X+Y)&1;else if(kind==2){u8 h=noise[seed^(X&255)];h=noise[h^(Y&255)];h=noise[h^(((X>>8)+(Y>>8))&255)];on=h<64;}
 else if(kind==3){s32 t=(seed&3)==0?Y:(seed&3)==1?X:(seed&3)==2?fdiv(x+y,s):fdiv(x+1024-y,s);on=t&1;}
 else if(kind==4)on=x-X*s==0||y-Y*s==0;else on=y-Y*s==0||(X+(Y&1))%2==0&&x-X*s==0;
 return on?q[2]:q[1];
}
static void rect(s32 x0,s32 y0,s32 x1,s32 y1,int m,s32 ox,s32 oy){int l=max(0,x0),r=min(W,x1),t=max(0,y0),e=min(H,y1);for(int y=t;y<e;y++)for(int x=l;x<r;x++)put(x,y,colour(m,x-ox,y-oy));}
typedef struct{s32 top,end,x,step;s64 rest,rem,two;}edge;
static edge start(s32 x0,s32 y0,s32 x1,s32 y1,int from){                                   /* 7.3 */
 edge e;if(y0>y1){s32 t=x0;x0=x1;x1=t;t=y0;y0=y1;y1=t;}e.top=y0;e.end=y1;e.two=0;if(y0==y1||from>=y1)return e;s32 d=y1-y0,dx=x1-x0;int k=max(0,from-y0);
 s64 a=(s64)dx*(2*(s64)k+1)+d-1;e.two=2*(s64)d;s64 q=fdivl(a,e.two);e.x=x0+(s32)q;e.rest=a-q*e.two;e.step=fdiv(dx,d);e.rem=2*(s64)(dx-e.step*d);return e;
}
static void triangle(s32 ax,s32 ay,s32 bx,s32 by,s32 ex,s32 ey,int m){
 int t=max(0,min(ay,min(by,ey))),z=min(H,max(ay,max(by,ey)));edge q[3]={start(ax,ay,bx,by,t),start(bx,by,ex,ey,t),start(ex,ey,ax,ay,t)};
 for(int y=t;y<z;y++){s32 l=INT32_MAX,r=INT32_MIN;for(int i=0;i<3;i++){edge*e=&q[i];if(!e->two||y<e->top||y>=e->end)continue;if(e->x<l)l=e->x;if(e->x>r)r=e->x;e->x+=e->step;e->rest+=e->rem;if(e->rest>=e->two){e->rest-=e->two;e->x++;}}
  for(int x=max(0,l);x<min(W,r);x++)put(x,y,colour(m,x,y));}
}
/* 7.5: source position from + i * num / den, wrapped at size when size is not 0 */
static void copy(int a,s32 x,s32 y,s32 w,s32 h,int key,int mode,s16 sx,s16 sy){
 int l=max(0,x),r=min(W,x+w),t=max(0,y),e=min(H,y+h);u32 line=(as[a].w+1)>>1;if(l>=r||t>=e)return;int aw=as[a].w,ah=as[a].h;
 u32 v=0,vrest=0,u0=0,urest0=0;if(mode==0){v=t-y;u0=l-x;}
 if(mode==1){uint64_t q=(uint64_t)(t-y)*ah;v=(u32)(q/h);vrest=(u32)(q%h);q=(uint64_t)(l-x)*aw;u0=(u32)(q/w);urest0=(u32)(q%w);}
 if(mode==2){s32 q=(t-y+sy)%ah;v=q<0?q+ah:q;q=(l-x+sx)%aw;u0=q<0?q+aw:q;}
 for(int j=t;j<e;j++){u32 u=u0,rest=urest0;for(int i=l;i<r;i++){int c=nibble(as[a].at+v*line,u);if(c!=key)put(i,j,c);if(mode==0)u++;else if(mode==1){u+=aw/w;rest+=aw%w;if(rest>=(u32)w){rest-=w;u++;}}else if(++u==(u32)aw)u=0;}
  if(mode==0)v++;else if(mode==1){v+=ah/h;vrest+=ah%h;if(vrest>=(u32)h){vrest-=h;v++;}}else if(++v==(u32)ah)v=0;}
}
static void space(const s16*p,int m,const int8_t*n){                                       /* 8.3 */
 s32 c[3][3],poly[4][3];int k=0;for(int i=0;i<3;i++)for(int r=0;r<3;r++){s64 q=(s64)matrix[r*4]*p[i*3]+(s64)matrix[r*4+1]*p[i*3+1]+(s64)matrix[r*4+2]*p[i*3+2];c[i][r]=(s32)(q>>8)+matrix[r*4+3];}
 for(int i=0;i<3;i++){s32*a=c[i],*b=c[(i+1)%3];int ia=a[2]>=near_,ib=b[2]>=near_;if(ia)memcpy(poly[k++],a,12);
  if(ia!=ib){s32*q=ia?a:b,*o=ia?b:a;s64 d=(s64)q[2]-o[2],t=(s64)near_-q[2];d=-d;s64 nx=((s64)o[0]-q[0])*t,ny=((s64)o[1]-q[1])*t;/* d<0, t<=0 */poly[k][0]=q[0]+(s32)fdivl(-nx,-d);poly[k][1]=q[1]+(s32)fdivl(-ny,-d);poly[k++][2]=near_;}}
 if(k<3)return;s16 s[4][2];for(int i=0;i<k;i++){s64 z=poly[i][2];s[i][0]=sat(cx+fdivl(2*(s64)focal*poly[i][0]+z,2*z));s[i][1]=sat(cy+fdivl(2*(s64)focal*poly[i][1]+z,2*z));}
 if(n){s64 area=0;for(int i=0;i<k;i++){int j=(i+1)%k;area+=(s64)s[i][0]*s[j][1]-(s64)s[j][0]*s[i][1];}if(area<=0)return;s32 d=0;for(int r=0;r<3;r++)d+=((matrix[r*4]*n[0]+matrix[r*4+1]*n[1]+matrix[r*4+2]*n[2])>>8)*light[r];if(d<0)d=0;d=(d>>11)+ambient;m+=d>7?7:d;}
 for(int i=2;i<k;i++)triangle(s[0][0],s[0][1],s[i-1][0],s[i-1][1],s[i][0],s[i][1],m);
}
static void picture(void){                                                                 /* chapter 9 */
 int n=0;memset(out,0,sizeof out);
 if(host==ZX){n=6912;static const u8 ones[8]={0,1,1,2,1,2,2,3};for(int r=0;r<24;r++)for(int c=0;c<32;c++){int count[16]={0},paper=0,ink=-1;for(int y=0;y<4;y++)for(int x=0;x<4;x++){int q=nibble((r*4+y)*64,c*4+x);count[q==8?0:q]++;}
   for(int i=1;i<16;i++)if(count[i]>count[paper])paper=i;for(int i=0;i<16;i++)if(i!=paper&&count[i]&&(ink<0||count[i]>count[ink]))ink=i;if(ink<0)ink=paper;int p=paper&7,k=ink&7;out[6144+r*32+c]=((p?paper:ink)&8)<<3|p<<3|k;
   for(int y=0;y<8;y++){int v=0;for(int x=0;x<4;x++){int q=nibble((r*4+y/2)*64,c*4+x)&7;v=v<<2|(p!=k&&ones[q^k]<ones[q^p]?3:0);}out[(r&24)<<8|y<<8|(r&7)<<5|c]=v;}}}
 else if(host==A500){n=W*H/2;for(int y=0;y<H;y++)for(int x=0;x<W;x++)for(int b=0;b<4;b++)if(nibble(y*stride,x)>>b&1)out[b*(W/8)*H+y*(W/8)+x/8]|=0x80>>(x&7);}
 else if(host==DREAM){n=16384;for(int y=0;y<192;y++)for(int x=0;x<160;x+=2){int z=y/16,a=nibble(y*stride,x),b=nibble(y*stride,x+1);out[z/3*4096+(15-y%16)*256+z%3*80+x/2]=(a&3)*64+(b&3)*16+(a>>2)*4+(b>>2);}}
 else if(host==ST){n=W*H/2;for(int y=0;y<H;y++)for(int x=0;x<W;x++)for(int b=0;b<4;b++)if(nibble(y*stride,x)>>b&1)out[y*(W/2)+x/16*8+b*2+x/8%2]|=0x80>>(x&7);}
 else{n=host==C64?8000:7680;int lines=host==C64?200:192;for(int y=0;y<lines;y++)for(int c=0;c<40;c++){int v=0;for(int k=0;k<4;k++)v=v<<2|(nibble((y*H/lines)*stride,(c*4+k)*W/160)&3);out[host==C64?(y>>3)*320+c*8+(y&7):y*40+c]=v;}}
 fwrite(out,1,n,stdout);
}
static int len(int op){static const s16 a[16]={-2,1,6,9,7,7,13,5,-1,6,10,14,0,11,-2,0},b[10]={4,8,19,24,14,14,5,4,22,24};return op<16?a[op]:op>=0x20&&op<0x2a?b[op-0x20]:-2;}
static int fail(int c){code=c;return 0;}
static int run(int op,int n,const u8*b,int inside){
#define U(i) ((u16)(b[i]|b[(i)+1]<<8))
#define S(i) ((s16)U(i))
#define MATERIAL(i) if(b[i]>=MATS)return fail(3)
#define ASSET(i) if(b[i]>=ASSETS||!as[b[i]].used)return fail(4)
#define KEY(i) if(b[i]>15&&b[i]!=255)return fail(3)
 switch(op){
  case 1:if(b[0]>15)return fail(3);memset(ram,b[0]*17,stride*H);break;
  case 2:if(b[0]>=MATS||b[1]>5||b[2]>15||b[3]>15||b[4]<1||b[4]>32)return fail(3);memcpy(mat[b[0]],b+1,5);break;
  case 3:MATERIAL(8);rect(S(0),S(2),S(0)+U(4),S(2)+U(6),b[8],S(0),S(2));break;case 4:MATERIAL(6);rect(S(0),S(2),S(0)+1,S(4),b[6],0,0);break;case 5:MATERIAL(6);rect(S(2),S(0),S(4),S(0)+1,b[6],0,0);break;
  case 6:MATERIAL(12);triangle(S(0),S(2),S(4),S(6),S(8),S(10),b[12]);break;
  case 7:{int id=b[0];u16 w=U(1),h=U(3);u32 size=(u32)((w+1)>>1)*h;if(id>=ASSETS||!w||!h)return fail(3);if(as[id].used){if(as[id].size!=size)return fail(4);}else{if(pool_at+(uint64_t)size>POOLSIZE)return fail(5);as[id].at=POOL+pool_at;as[id].size=size;as[id].used=1;pool_at+=size;}as[id].w=w;as[id].h=h;break;}
  case 8:ASSET(0);if((u32)U(1)+n-3>as[b[0]].size)return fail(4);memcpy(ram+as[b[0]].at+U(1),b+3,n-3);break;
  case 9:ASSET(0);KEY(5);copy(b[0],S(1),S(3),as[b[0]].w,as[b[0]].h,b[5],0,0,0);break;case 10:ASSET(0);KEY(9);copy(b[0],S(1),S(3),U(5),U(7),b[9],1,0,0);break;case 11:ASSET(0);KEY(13);copy(b[0],S(1),S(3),U(5),U(7),b[13],2,S(9),S(11));break;
  case 12:memset(as,0,sizeof as);pool_at=0;break;
  case 13:{MATERIAL(7);s32 y0=S(2);int l=max(0,S(0)),r=min(W,S(0)+b[6]),t=max(0,y0),e=min(H,S(4));if(l>=r)break;s32 v=(s32)((u32)(t-y0)*U(9));for(int y=t;y<e;y++){int c=colour(b[7],b[8],v>>8);for(int x=l;x<r;x++)put(x,y,c);v=(s32)((u32)v+U(9));}break;}
  case 15:if(host==A500&&!target)return fail(3);picture();break;
  case 0x20:{u32 a=U(0)|(u32)U(2)<<16;if(a&1||!a||a>>24)return fail(3);target=a;break;}
  case 0x21:if(!U(6))return fail(3);cx=S(0);cy=S(2);focal=U(4);near_=U(6);break;
  case 0x22:case 0x28:{if(op==0x28&&b[18]>248)return fail(3);s16 p[9];for(int i=0;i<9;i++)p[i]=S(i*2);space(p,b[18],op==0x28?(const int8_t*)b+19:0);break;}
  case 0x23:for(int r=0;r<3;r++)for(int c=0;c<4;c++){u32 q=0;for(int k=0;k<3;k++)q+=(u32)(view[r*4+k]*S((k*4+c)*2));matrix[r*4+c]=sat(((s32)q>>8)+(c==3?view[r*4+3]:0));}break;
  case 0x29:for(int i=0;i<12;i++)view[i]=S(i*2);memcpy(matrix,view,sizeof view);break;
  case 0x24:case 0x25:{ASSET(6);KEY(13);int v=op==0x24,p=S(0),a=b[6];if(p<0||p>=(v?W:H))break;int along=v?as[a].h:as[a].w,fixed=(U(v?7:9)>>8)%(v?as[a].w:as[a].h);s32 t=U(v?9:7);s16 d=S(11);s32 from=S(2),to=min(S(4),v?H:W);u32 line=(as[a].w+1)>>1;
    if(from<0){t+=-from*d;from=0;}for(s32 i=from;i<to;i++,t+=d){s32 q=(t>>8)%along;if(q<0)q+=along;int c=v?nibble(as[a].at+q*line,fixed):nibble(as[a].at+fixed*line,q);if(c!=b[13]){if(v)put(p,i,c);else put(i,p,c);}}break;}
  case 0x26:{ASSET(0);u32 from=U(1),size=U(3);if(inside||from+size>as[b[0]].size)return fail(4);const u8*p=ram+as[b[0]].at+from,*end=p+size;
    while(p<end){int o=p[0],l=p[1];if(o==0x26||o==15||o==7||o==8||o==12||len(o)==-2)return fail(1);if(len(o)!=l||p+2+l>end)return fail(2);run(o,l,p+2,1);if(code)return 0;p+=2+l;}break;}
  case 0x27:if(b[3]>7)return fail(3);for(int i=0;i<3;i++)light[i]=b[i];ambient=b[3];break;
 }return 0;
}
int main(void){
 static u8 in[1<<20];int n=fread(in,1,sizeof in,stdin),p=2;if(n<2)return 1;host=in[0];v2=host>=A500;for(int i=0;i<256;i++)noise[i]=(i*(i+1)/2&255)^0xa5;
 static const s16 size[19][2]={{0},{128,96},{160,100},{80,96},{160,192},{160,200},{160,192},{160,96},{320,160},[16]={320,256},[17]={640,256},[18]={320,200}};W=size[in[1]][0];H=size[in[1]][1];stride=W/2;
 POOL=host==DREAM?0xc000:host==ST?0xc800:v2?W>320?0x28000:0x14000:host==XE?0x8000:0x6000;POOLSIZE=host==DREAM?0x12000:host==ST?0x12800:v2?W>320?0x10000:0x24000:host==XE?0xf000:0x11000;ASSETS=64;MATS=256;cx=160;cy=128;focal=256;near_=128;ambient=7;view[0]=view[5]=view[10]=matrix[0]=matrix[5]=matrix[10]=256;
 putchar(0);while(p+1<n&&!code){int op=in[p],l=in[p+1],q=len(op);if(q==-2){fail(1);break;}if(q>=0?l!=q:l<4){fail(2);break;}if(p+2+l>n)break;run(op,l,in+p+2,0);p+=2+l;}
 fwrite(ram,1,stride*H,stdout);putchar(code);return 0;
}
