/* SERPENTINE DELUXE on 8 bits: what the game wants from a machine. The card and multiplication are those of STINY (../stiny8). GPL-3.0-only. */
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
#ifdef __CC65__
/* the first number goes through the zero page and not through the stack of C */
extern u16 mul_a;extern s8 smul_a;extern s16 mq_v;extern s16 FAST mulx(s16 b);extern s8 FAST smulx(s8 b);extern s16 FAST mqx(s8 a);
#pragma zpsym("mul_a")
#pragma zpsym("smul_a")
#pragma zpsym("mq_v")
#define MUL(a,b) (mul_a=(a),mulx(b))
#define SMUL(a,b) (smul_a=(a),smulx(b))
#define MQ(v,a) (mq_v=(v),mqx(a))
#else
#define MUL(a,b) mulhi(a,b)
#define SMUL(a,b) smul7(a,b)
#define MQ(v,a) mq(v,a)
extern s16 mq(s16 v,s8 a);
#endif
extern u8 bk,bn;extern s8 bf,MIX[9];extern s16 O[3];extern const s8 *AX0; /* axes between two pieces: right, down, forward */
extern u8 pb,pe;extern u16 frac,frat,frau;extern const u8 *runs; /* places: of a car (its side is given), of the eye between three pieces; the order of drawing */
extern void FAST carpos(s16 x) LAST;extern void eyepos(void);extern void advance(void);extern u8 FAST decode(u8 n) LAST;
extern void mix9(void);extern void FAST sendm(u8 op) LAST;extern void sendv(void); /* a matrix of MIX and O; the view of MIX */
/* the chosen track: its columns lie one behind another, PIECE bytes each */
extern const u8 *PXL,*PXH,*PYL,*PYH,*PZL,*PZH;
extern s16 EYE[3];extern u8 ORDER[],order_i,ATL[],ATH[];
extern void FAST pieces(u8 n) LAST;                                 /* SET_MATRIX and CALL for the next n pieces of ORDER */
extern const u8 mesh_lo[],mesh_hi[],size_lo[],size_hi[];
/* the machine */
extern volatile u16 ticks;extern volatile u8 pending;
extern void FAST sent(u8 row) LAST;extern void FAST theme(u8 n) LAST;extern u8 FAST stick(u8 i) LAST;extern void FAST effect(u8 n) LAST;extern void FAST music(u8 on) LAST;extern void FAST engine(u8 speed) LAST;
#define tell(i,v) (PROBE[i]=(v))
#ifdef __CC65__
#pragma zpsym("ticks")
#pragma zpsym("pending")
#pragma zpsym("PXL")
#pragma zpsym("PXH")
#pragma zpsym("PYL")
#pragma zpsym("PYH")
#pragma zpsym("PZL")
#pragma zpsym("PZH")
#endif
#include "machine.h"
#if WIDE==128
#define INK(c) ((c)==1?14:(c)==2?15:10)
#else
#define INK(c) (c)
#endif
extern void game(void);
