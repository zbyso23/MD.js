/* DUSK.01 - portable profile, requires unsigned byte u8. GPL-3.0-only */
#ifndef DUSK_PROGRESS_H
#define DUSK_PROGRESS_H
enum { ZENKO=1, JAKO=2, TENGU=4 };
enum { REEDS=1, MARSH=2, WIND=4, SNOW=8, PAGODA=16, RUINS=32, YOMI=64 };
enum { CEDARS=1, WETLANDS=2, MOUNTAINS=4, TEMPLES=8, INARI=16,
       SKY_WIND=32, SKY_SHADOW=64, SKY_DAWN=128 };
enum { ASH=1, UNDERWORLD, TRAVELLER, NINE };
typedef struct { u8 awards,masks,visited,cycles,fruit; } Profile;
static u8 tailCount(Profile p){
 u8 n=1,b=p.awards;
 while(b){n+=b&1;b>>=1;}
 return p.fruit?(n>2?n-2:1):n;
}
static void award(Profile *p,u8 bit,u8 mask){
 p->awards|=bit;p->masks|=mask;
}
static u8 secret(Profile *p,u8 bit){
 u8 need=bit==SKY_WIND?5:bit==SKY_SHADOW?3:7;
 if((bit!=SKY_WIND&&bit!=SKY_SHADOW&&bit!=SKY_DAWN)||!p->cycles||
    (p->masks&need)!=need||(p->awards&bit))return 0;
 award(p,bit,0);return 1;
}
static u8 eatFruit(Profile *p){
 if(!(p->visited&YOMI)||p->fruit)return 0;
 p->fruit=1;return 1;
}
/* Call once on victory, before incrementing cycles for the next run. */
static u8 finishRun(Profile *p){
 u8 ending;
 award(p,INARI,0);
 if(p->fruit)ending=tailCount(*p)<5?ASH:UNDERWORLD;
 else ending=p->cycles&&tailCount(*p)==9&&p->masks==7?NINE:TRAVELLER;
 if(p->cycles<15)p->cycles++;
 return ending;
}
static const char alphabet[]="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
static u8 crc8(const u8 *b,u8 n){
 u8 c=0,i;
 while(n--){c^=*b++;for(i=0;i<8;i++)c=(u8)((c<<1)^((c&128)?7:0));}
 return c;
}
static void encodeProfile(Profile p,char out[9]){
 u8 b[5],i;
 b[0]=(tailCount(p)<<4)|(p.masks<<1)|p.fruit;
 b[1]=p.visited;b[2]=(p.cycles<<4)|1;b[3]=p.awards;b[4]=crc8(b,4);
 out[0]=b[0]>>3;out[1]=((b[0]&7)<<2)|(b[1]>>6);
 out[2]=(b[1]>>1)&31;out[3]=((b[1]&1)<<4)|(b[2]>>4);
 out[4]=((b[2]&15)<<1)|(b[3]>>7);out[5]=(b[3]>>2)&31;
 out[6]=((b[3]&3)<<3)|(b[4]>>5);out[7]=b[4]&31;
 for(i=0;i<8;i++)out[i]=alphabet[(u8)out[i]];
 out[8]=0;
}
static u8 decodeProfile(const char *s,Profile *out){
 u8 a[8],b[5],i,j;Profile p;
 for(i=0;i<8;i++){
  for(j=0;j<32&&alphabet[j]!=s[i];j++);
  if(j==32)return 0;
  a[i]=j;
 }
 if(s[8])return 0;
 b[0]=(a[0]<<3)|(a[1]>>2);b[1]=(a[1]<<6)|(a[2]<<1)|(a[3]>>4);
 b[2]=(a[3]<<4)|(a[4]>>1);b[3]=(a[4]<<7)|(a[5]<<2)|(a[6]>>3);
 b[4]=(a[6]<<5)|a[7];
 if(crc8(b,4)!=b[4]||(b[2]&15)!=1||(b[1]&128))return 0;
 p.awards=b[3];p.visited=b[1];p.cycles=b[2]>>4;p.masks=(b[0]>>1)&7;p.fruit=b[0]&1;
 if(tailCount(p)!=(b[0]>>4)||(!p.cycles&&(p.awards&224))||
    (!!p.cycles!=!!(p.awards&INARI))||(p.fruit&&!(p.visited&YOMI)))return 0;
 if(((p.awards&SKY_WIND)&&(p.masks&5)!=5)||((p.awards&SKY_SHADOW)&&(p.masks&3)!=3)||
    ((p.awards&SKY_DAWN)&&p.masks!=7))return 0;
 *out=p;return 1;
}
#endif
