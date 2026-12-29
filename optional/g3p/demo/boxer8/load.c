/* BOXER LEAGUE: the first part of the program unpacks bodies, poses and scenes into the card and then leaves the memory to the game. GPL-3.0-only. */
#include "../stiny8/stiny.h"
#include "load.h"
static u8 number;static u16 place;
static void open(u16 n){ready();put(8);put(n+3);put(number);putw(place);place+=n;}
static void define(u8 id,u16 w,u16 h){number=id;place=0;ready();put(7);put(5);put(id);putw(w);putw(h);}
static void twice(s8 v){putw((s16)v*2);}
static void raw(const u8 *p,u16 n){u8 k;zopen(p);while(n){k=n>240?240:n;open(k);putz(k);n-=k;}}
void load(void){
 u16 n;u8 k,c;const s8 *q,*v;const u8 *p;zopen(setup_packets);for(n=SETUP;n;n-=k){k=n>240?240:n;ready();putz(k);}
 define(4,2,POSES*11*26);q=turned;v=spots;for(n=POSES*11;n;n--){open(26);put(0x23);put(24);twice(q[0]);twice(q[1]);twice(q[2]);putw((s16)v[0]*36);twice(q[3]);twice(q[4]);twice(q[5]);putw((s16)v[1]*36);
  twice(smul7(q[1],q[5])-smul7(q[2],q[4]));twice(smul7(q[2],q[3])-smul7(q[0],q[5]));twice(smul7(q[0],q[4])-smul7(q[1],q[3]));putw((s16)v[2]*36);q+=6;v+=3;}
 define(6,2,FACES*24);p=faces;for(n=0;n<FACES;n++,p+=7){if(n==FACES0)v=points1;else if(n==FACES1){v=points2;p=heads;}else if(!n)v=points0;open(24);put(0x28);put(22);for(k=0;k<3;k++){q=v+(u16)p[k]*3;for(c=0;c<3;c++)putw((s16)q[c]*16);}putn(p+3,4);}
 define(3,2,SCENES);raw(scene_data,SCENES);define(7,2,ROWS_SIZE);raw(row_data,ROWS_SIZE);define(8,2,104);raw(turn_data,104);define(9,354,8);raw(font_data,1416);define(10,2,600);define(11,2,2600);define(12,2,420);ready();
}
