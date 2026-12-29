/* STINY: the first part of the program unpacks bodies and poses into packets the card can play and then leaves the memory to the game. GPL-3.0-only. */
#include "stiny.h"
#include "load.h"
static u8 number;static u16 place;
static void open(u16 n){ready();put(8);put(n+3);put(number);putw(place);place+=n;}
static void define(u8 id,u16 w,u16 h){number=id;place=0;ready();put(7);put(5);put(id);putw(w);putw(h);}
static void twice(s8 v){putw((s16)v*2);}
static void raw(const u8 *p,u16 n){zopen(p);while(n){u8 k=n>240?240:n;open(k);putz(k);n-=k;}}
void load(void){
 const u8 *p;u16 n;u8 i,k,c;const s8 *q,*v;zopen(setup_packets);for(n=SETUP;n;n-=k){k=n>240?240:n;ready();putz(k);}
 for(i=0;i<3;i++)define(i,WIDE,72);define(3,2,LISTS);
 for(i=0;i<2;i++){define(4+i,2,POSES*11*26);q=pose_data+(u16)i*(POSES*11*9);for(n=POSES*11;n;n--){open(26);put(0x23);put(24);for(k=0;k<8;k++)if((k&3)==3)putw((s16)q[k]*36);else twice(q[k]);
  twice(smul7(q[1],q[6])-smul7(q[2],q[5]));twice(smul7(q[2],q[4])-smul7(q[0],q[6]));twice(smul7(q[0],q[5])-smul7(q[1],q[4]));putw((s16)q[8]*36);q+=9;}} /* the third row stands across the first two */
 for(i=0;i<2;i++){define(6+i,2,face_count[i]*24);p=i?faces1:faces0;for(n=face_count[i];n;n--,p+=7){open(24);put(0x28);put(22);for(k=0;k<3;k++){v=points+(u16)p[k]*3+(i?POINTS0*3:0);for(c=0;c<3;c++)putw((s16)v[c]*16);}putn(p+3,4);}}
 define(8,2,SHADOW_SIZE);raw(shadow,SHADOW_SIZE);define(9,2,DOOR_MESH);raw(door_mesh,DOOR_MESH);define(10,112,20);raw(logo,1120);define(11,WIDE,PANEL_H);define(12,2,110);ready();
}
