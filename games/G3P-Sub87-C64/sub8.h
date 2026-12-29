/* RACE SUB-87 for 8 bits: what the game wants from a machine. The card and multiplication are those of ../stiny8. GPL-3.0-only. */
typedef unsigned char u8;typedef signed char s8;typedef unsigned int u16;typedef signed int s16;
#ifdef __SDCC
#define FAST
#define LAST __z88dk_fastcall
#else
#define FAST __fastcall__
#define LAST
#endif
extern void ready(void);extern void FAST put(u8 v) LAST;extern void FAST putw(u16 v) LAST;
extern void FAST zopen(const u8 *p) LAST;extern void FAST putz(u8 n) LAST;
extern s8 FAST smulx(s8 b) LAST;extern u8 FAST near_ball(u8 n) LAST;
#define smul7(a,b) (da=(a),smulx(b))                               /* a * b / 128 */
/* everything that flies has a place in one table: 0 enemies, 10 shots, 20 bullets, 32 sparks and bubbles. fly() moves them all, who leaves the picture is gone. X is 32 more than the point of the picture */
#define ALL 44
extern u8 K[],X[],XF[],Y[],YF[],VX[],VXF[],VY[],VYF[],T[],HP[],A[],HIT[];
extern void fly(void);
/* pictures and models at (at_x, at_y), points of the canvas */
extern s16 at_x;extern u8 at_y;extern void FAST spr(u8 n) LAST;extern u8 pose_;extern void FAST model(u8 n) LAST;
extern u8 rock4[4];extern u16 rock_at_;extern void rock_row(void);  /* four bytes of a row of the ring */
#ifdef __CC65__
extern const u8 *rt;extern void rock_fill(void),rock_band(void);
#pragma zpsym("rt")
#endif
extern u8 da,ex,ey,ew,eh,ej,rs_,camp,rh,ts_;extern s16 rw;
extern u8 FAST dist_(u8 b) LAST;extern u8 FAST rock_(u8 y) LAST;extern u8 hit_foe(void);extern void FAST rect_(u8 m) LAST;extern void FAST glyph(u8 c) LAST;
#define dist(a,b) (da=(a),dist_(b))
#define rock_at(x,y) (da=(x),rock_(y))
/* the machine */
extern volatile u16 ticks;extern volatile u8 pending;
extern void sent(void);extern u8 FAST stick(u8 i) LAST;extern void FAST effect(u8 n) LAST;extern void FAST music(u8 n) LAST;
extern void FAST look(u8 n) LAST;                                   /* colours: a mission, 8 the sea without light, 16 the title */
extern u8 boat_x,boat_y,boat_n,boat_c;                              /* the boat of the C64 and Atari is made of sprites: n 0-4 leaning, 5-20 a loop, 255 none; c how it shines */
#ifdef __CC65__
#pragma zpsym("ticks")
#ifdef SPRITES_ZP
#pragma zpsym("boat_x")
#pragma zpsym("boat_y")
#pragma zpsym("boat_n")
#pragma zpsym("boat_c")
#endif
#pragma zpsym("pending")
#pragma zpsym("at_x")
#pragma zpsym("at_y")
#pragma zpsym("pose_")
#pragma zpsym("rock_at_")
#pragma zpsym("rock4")
#pragma zpsym("da")
#pragma zpsym("ex")
#pragma zpsym("ey")
#pragma zpsym("ew")
#pragma zpsym("eh")
#pragma zpsym("ej")
#pragma zpsym("rs_")
#pragma zpsym("camp")
#pragma zpsym("rh")
#pragma zpsym("ts_")
#pragma zpsym("rw")

#endif
#include "machine.h"
extern void game(void);
