/* The unpacker of a packed program (see pack.s): raw deflate, decoded a bit at a time after Mark Adler's puff (zlib licence). The program goes to
 * address 0 and is started through its own vectors. GPL-3.0-only. */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned long u32;
extern const u8 packed[];
void __attribute__((section(".text.start"),noreturn)) unpack(void);
struct huff{u16 count[16],symbol[288];};
struct state{const u8 *in;u8 *out;u32 bits;u16 n;struct huff len,dist;u8 lengths[320];};
static u32 take(struct state *s,u16 n){u32 v;while(s->n<n){s->bits|=(u32)*s->in++<<s->n;s->n+=8;}v=s->bits&((1UL<<n)-1);s->bits>>=n;s->n-=n;return v;}
static u16 decode(struct state *s,const struct huff *h){u16 code=0,first=0,index=0,k;for(k=1;k<16;k++){u16 count=h->count[k];if(!s->n){s->bits=*s->in++;s->n=8;}code|=s->bits&1;s->bits>>=1;s->n--;if((u16)(code-first)<count)return h->symbol[index+code-first];index+=count;first+=count;first<<=1;code<<=1;}return 0;}
static void build(struct huff *h,const u8 *l,u16 n){u16 at[16],i;for(i=0;i<16;i++)h->count[i]=0;for(i=0;i<n;i++)h->count[l[i]]++;h->count[0]=0;at[1]=0;for(i=1;i<15;i++)at[i+1]=at[i]+h->count[i];for(i=0;i<n;i++)if(l[i])h->symbol[at[l[i]]++]=i;}
static const u16 LB[29]={3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258},DB[30]={1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577};
static const u8 LX[29]={0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0},DX[30]={0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13},ORDER[19]={16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15};
static void codes(struct state *s){for(;;){u16 c=decode(s,&s->len);if(c==256)return;if(c<256)*s->out++=c;else{u16 n,d;const u8 *p;c-=257;n=LB[c]+take(s,LX[c]);c=decode(s,&s->dist);d=DB[c]+take(s,DX[c]);p=s->out-d;while(n--)*s->out++=*p++;}}}
static void dynamic(struct state *s){u16 nl=take(s,5)+257,nd=take(s,5)+1,nc=take(s,4)+4,i;u8 *l=s->lengths;for(i=0;i<19;i++)l[i]=0;for(i=0;i<nc;i++)l[ORDER[i]]=take(s,3);build(&s->len,l,19);
 for(i=0;i<nl+nd;){u16 c=decode(s,&s->len);if(c<16)l[i++]=c;else{u8 v=0;u16 n;if(c==16){v=l[i-1];n=3+take(s,2);}else if(c==17)n=3+take(s,3);else n=11+take(s,7);while(n--)l[i++]=v;}}build(&s->len,l,nl);build(&s->dist,l+nl,nd);}
static void fixed(struct state *s){u16 i;u8 *l=s->lengths;for(i=0;i<288;i++)l[i]=i<144?8:i<256?9:i<280?7:8;build(&s->len,l,288);for(i=0;i<30;i++)l[i]=5;build(&s->dist,l,30);}
void unpack(void){
 static struct state st;struct state *s=&st;u16 last,kind;s->in=packed;s->out=0;s->bits=0;s->n=0;
 do{last=take(s,1);kind=take(s,2);if(!kind){u16 n;s->bits=0;s->n=0;n=s->in[0]|s->in[1]<<8;s->in+=4;while(n--)*s->out++=*s->in++;}else{if(kind==1)fixed(s);else dynamic(s);codes(s);}}while(!last);
 __asm__ volatile("move.l 0.w,%%sp\n\tmove.l 4.w,%%a0\n\tjmp (%%a0)":::"memory");for(;;);
}
