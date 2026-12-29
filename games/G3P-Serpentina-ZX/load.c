/* SERPENTINA: the first part of the program fills the card and then leaves the memory to the game. GPL-3.0-only. */
#include "race.h"
#include "load.h"
static void define(u8 id,u16 w,u16 h){ready();put(7);put(5);put(id);putw(w);putw(h);}
static void raw(u8 id,const u8 *p,u16 n){u16 at=0;u8 k;zopen(p);while(n){k=n>240?240:n;ready();put(8);put(k+3);put(id);putw(at);putz(k);at+=k;n-=k;}}
void load(void){
 u16 n;u8 i,k;zopen(setup_packets);for(n=SETUP;n;n-=k){k=n>240?240:n;ready();putz(k);}
 define(1,2,MESHES);raw(1,meshes,MESHES);for(i=0;i<4;i++){define(2+i,256,SKY_H);raw(2+i,skies[i],128*SKY_H);}
 define(6,WIDE,PANEL_H);define(7,WIDE,12);define(8,WIDE,20);raw(8,logo,WIDE/2*20);ready();
}
