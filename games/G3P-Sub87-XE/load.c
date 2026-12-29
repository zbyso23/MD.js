/* RACE SUB-87 for 8 bits: the first part of the program unpacks pictures, models and poses into the card and then leaves the memory to the game. GPL-3.0-only. */
#include "sub8.h"
#include "load.h"
static u8 number;static u16 place;
static void open(u16 n){ready();put(8);put(n+3);put(number);putw(place);place+=n;}
static void define(u8 id,u16 w,u16 h){number=id;place=0;ready();put(7);put(5);put(id);putw(w);putw(h);}
static void raw(const u8 *p,u16 n){u8 k;zopen(p);while(n){k=n>240?240:n;open(k);putz(k);n-=k;}}
void load(void){
 u16 n;u8 i,k,c;const s8 *q,*v;const u8 *p;zopen(setup_packets);for(n=SETUP;n;n-=k){k=n>240?240:n;ready();putz(k);}
 for(i=0;i<ASSETS;i++){define(asset_id[i],asset_w[i],asset_h[i]);if(asset_n[i])raw(asset_p[i],asset_n[i]);}
 define(2,2,FACES*24);p=faces;v=spots;i=0;for(n=0;n<FACES;n++,p+=7){while(n>=face_end[i]){v+=(u16)spot_n[i]*3;i++;}open(24);put(0x28);put(22);for(k=0;k<3;k++){q=v+(u16)p[k]*3;for(c=0;c<3;c++)putw((s16)q[c]*24);}putn4(p+3);}
 ready();
}
