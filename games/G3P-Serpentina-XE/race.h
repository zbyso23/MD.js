/* SERPENTINA: what the game wants from a machine. The card and multiplication are those of STINY (../stiny8). GPL-3.0-only. */
typedef unsigned char u8;typedef signed char s8;typedef unsigned int u16;typedef signed int s16;
#ifdef __SDCC
#define FAST
#define LAST __z88dk_fastcall
#else
#define FAST __fastcall__
#define LAST
#endif
extern void ready(void);extern void FAST put(u8 v) LAST;extern void FAST putw(u16 v) LAST;extern void putn(const u8 *p,u8 n);
extern void FAST zopen(const u8 *p) LAST;extern void FAST putz(u8 n) LAST;
extern s16 mulhi(u16 a,s16 b);extern s8 smul7(s8 a,s8 b);           /* high half; a*b/128 */
/* the view of a piece of the road: x' = x + KX z + PX, y' = y + KY z + PY, z' = z + PZ; number 20 is for a car */
extern u8 P0[],P1[],P2[],LAP[],V0[],V1[],S0[],S1[],T0[],T1[];extern void FAST advance(u8 n) LAST;           /* all cars go on; the first n move across to their lanes */
extern u8 part;extern s16 FAST scale(s16 v) LAST;                    /* v * part / 256 */
extern u8 chain_p;extern s16 chain_pitch;extern const s8 *curve,*slope;extern void chain(void); /* pieces 1 to 19 from piece 0 */
/* pieces from strip_i to the nearest with their scenery, up to the first that has cars; then the cars */
extern u8 head[],next[],strip_i,strip_p,bump;extern s16 yaw;extern u16 D[];extern const u8 paints[],*things;extern void strip(void);
extern s16 PX[21],KX[21],PY[21],KY[21],PZ[21];
extern void FAST place(u8 i) LAST;extern void FAST mesh(u8 n) LAST; /* sends the view; draws a stored model */
extern const u8 mesh_lo[],mesh_hi[],size_lo[],size_hi[];
/* the machine */
extern volatile u16 ticks;extern volatile u8 pending;
extern void FAST sent(u8 row) LAST;                                 /* PRESENT is on its way; colours of the ground begin at this row of cells */
extern void FAST theme(u8 n) LAST;extern u8 FAST stick(u8 i) LAST;extern void FAST effect(u8 n) LAST;extern void FAST music(u8 on) LAST;extern void FAST engine(u8 speed) LAST;
#define tell(i,v) (PROBE[i]=(v))
#ifdef __CC65__
#pragma zpsym("ticks")
#pragma zpsym("pending")
#endif
#include "machine.h"
#if WIDE==128
#define INK(c) ((c)==1?14:(c)==2?15:10)
#else
#define INK(c) (c)
#endif
extern void game(void);
