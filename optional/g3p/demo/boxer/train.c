/* BOXER LEAGUE: training of the network on a PC. node data.cjs tables.h; cc -O2 -DHOST -I. train.c -o train; ./train steps > brain.json. The rules are those of the
 * game; the network fights copies of itself, its older versions and simple people with one habit. GPL-3.0-only. */
#include <stdio.h>
#include <stdlib.h>
#include <pthread.h>
typedef const signed char (*net)[11];static __thread net who[2];
#define WEIGHTS_OF(q) who[(q)!=T.b]
#define static_state __thread
#include "base.h"
#define T TT
#include "rules_t.h"
static void sound_at(u8 n,u8 v){(void)n;(void)v;}
static __thread u32 z=1;static u32 r32(void){z^=z<<13;z^=z>>17;z^=z<<5;return z;}
/* people: 0-4 one punch, 5 mixes, 6 blocks and answers, 7 steps in and out, 8 dodges and answers */
static u8 person(int kind,int t){u8 d=T.far>3400?UP:0;int p=t%26;if(kind<5){static const u8 k[5]={0,UP,LEFT,RIGHT,DOWN};return p<3?FIRE|k[kind]:d;}
 if(kind==5){static __thread u8 c;if(!p)c=r32()&15;return p<3?FIRE|c:d;}if(kind==6)return p<4?FIRE|((t/26&1)?UP:0):p<8?d:GUARDKEY;if(kind==7)return (t/60&1)?(p<3?FIRE|UP:DOWN):(p<3?FIRE:d);
 return p<3?FIRE|(t/26%5==0?LEFT:t/26%5==1?UP:t/26%5==2?DOWN:0):p>10&&p<14?GUARDKEY|(t/26&1?LEFT:RIGHT):d;}
/* result for the network in the second corner, -1 to 1 */
static float bout(net a,net b,int kind,int level,int stats,u32 seed){int i;who[0]=a;who[1]=b;for(i=0;i<8;i++)T.b[i>>2].stat[i&3]=stats;T.b[0].level=T.b[1].level=level;memset(learned,0,sizeof learned);bout_begin(3,kind>=0,seed);
 for(i=0;i<20000&&T.phase!=BOUT_OVER;i++){if(T.phase==ROUND_OVER)rest();bout_step(kind>=0?T.phase==FALLEN?(i&4?FIRE:0):person(kind,i):0);}
 {float h=(float)(T.b[1].score-T.b[0].score)/(T.b[1].score+T.b[0].score+1);return (T.winner==1?.6f:-.6f)+.4f*h;}}
/* nobody pays for two boxers who only look at each other */
static float lively(net n,u32 seed){float a;bout(n,n,-1,15,16,seed);a=(T.b[0].landed+T.b[1].landed)/70.f/(T.round+1)*2;return a>1?1:a;}
#define POP 24
static signed char W[POP+8][12][11];static float S[POP];static int old_n=0;static u32 generation;
static float value(net n,u32 seed){float s=0;int k,c=0;for(k=0;k<9;k++){s+=bout(n,n,k,15,16,seed+k*77)*1.f;s+=bout(n,n,k,12,12,seed+k*99+5);c+=2;}for(k=0;k<8;k++){if(k<old_n){s+=2*bout((net)W[POP+k],n,-1,15,16,seed+k*31);s-=2*bout(n,(net)W[POP+k],-1,15,16,seed+k*57+3);c+=4;}}{float a=0;for(k=0;k<5;k++)a+=lively(n,seed+k*13);return s/c+a*.16f;}}
static void *work(void *p){long i=(long)p;for(;i<POP;i+=4)S[i]=value((net)W[i],generation*7919+11);return 0;}
/* the whole ladder against people whose body grows as in the gym, with a fresh league and with one that has seen the same person in ten bouts */
static void league(void){static const signed char st[10][5]={{26,21,22,25,15},{19,26,22,19,15},{21,20,20,20,13},{19,16,18,21,12},{13,23,17,12,10},{16,12,15,14,9},{14,7,10,15,6},{8,16,11,8,5},{10,8,9,6,3},{6,5,6,9,1}};int r,k,q,i,j;
 for(r=9;r>=0;r--){int body=8+(9-r)*2;fprintf(stderr,"place %2d:",r+1);for(k=0;k<9;k++){int w[2]={0,0};for(j=0;j<2;j++)for(q=0;q<40;q++){int b;for(b=j?0:10;b<11;b++){who[0]=who[1]=brain;for(i=0;i<4;i++){T.b[0].stat[i]=body>31?31:body;T.b[1].stat[i]=st[r][i];}T.b[0].level=9;T.b[1].level=st[r][4];if(b==(j?0:10))memset(learned,0,sizeof learned);bout_begin(3,1,q*991+b*7+3);for(i=0;i<20000&&T.phase!=BOUT_OVER;i++){if(T.phase==ROUND_OVER)rest();bout_step(T.phase==FALLEN?(i&4?FIRE:0):person(k,i));}}w[j]+=T.winner;}fprintf(stderr," %3d/%3d",w[0]*100/40,w[1]*100/40);}fprintf(stderr,"\n");}}
int main(int n,char **v){if(n<2){league();return 0;}int steps=atoi(v[1]),i,j,g;signed char *w;srand(5);z=77;
 for(i=0;i<POP;i++)for(w=W[i][0],j=0;j<132;j++)w[j]=(int)(r32()%41)-20;if(n>2){FILE *f=fopen(v[2],"r");for(j=0;j<132;j++){int q;fscanf(f,"%*[^0-9-]%d",&q);for(i=0;i<POP;i++)W[i][0][j]=q;}}
 for(g=0;g<steps;g++){pthread_t t[4];long k;int o[POP];generation=g;for(k=0;k<4;k++)pthread_create(t+k,0,work,(void*)k);for(k=0;k<4;k++)pthread_join(t[k],0);
  for(i=0;i<POP;i++)o[i]=i;for(i=0;i<POP;i++)for(j=i+1;j<POP;j++)if(S[o[j]]>S[o[i]]){int q=o[i];o[i]=o[j];o[j]=q;}
  if(g%50==0)fprintf(stderr,"%d %.3f %.3f\n",g,S[o[0]],S[o[5]]);if(g%60==59){memcpy(W[POP+(g/60)%8],W[o[0]],132);if(old_n<8)old_n++;}
  {static signed char N[POP][132];for(i=0;i<POP;i++){const signed char *a=W[o[r32()%6]][0],*b=W[o[r32()%6]][0];if(i<4){memcpy(N[i],W[o[i]],132);continue;}for(j=0;j<132;j++){int q=r32()&1?a[j]:b[j];if(r32()%100<9)q+=(int)(r32()%31)-15;if(r32()%1000<6)q=-q;N[i][j]=q>90?90:q<-90?-90:q;}}for(i=0;i<POP;i++)memcpy(W[i],N[i],132);}
 }
 printf("[");for(i=0;i<12;i++){printf("%s[",i?",":"");for(j=0;j<11;j++)printf("%s%d",j?",":"",W[0][i][j]);printf("]");}printf("]\n");
 {net b=(net)W[0];int l,k;for(l=0;l<16;l+=5)for(k=-1;k<9;k++){int win=0,ko=0,q,len=0;for(q=0;q<60;q++){win+=bout(b,b,k,l,16,q*997+3)>0;ko+=T.ko!=0;len+=T.round;}fprintf(stderr,"level %d person %d: wins %d%% KO %d%% rounds %.1f hits %d/%d %d/%d\n",l,k,win*100/60,ko*100/60,len/60.,T.b[0].landed,T.b[0].thrown,T.b[1].landed,T.b[1].thrown);}}
}
