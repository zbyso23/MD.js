/* STINY: what the game wants from a machine. GPL-3.0-only. */
typedef unsigned char u8;typedef signed char s8;typedef unsigned int u16;typedef signed int s16;
struct movement{u8 from,length,ticks,loop,hit;};
struct camera{u8 yaw;s8 r[9];s16 t[3],a[3],b[3];s8 light[4];};       /* r: rows of the view in 1/128; t + a x + b z: place of a fighter */
#ifdef __SDCC
#define FAST
#define LAST __z88dk_fastcall
#else
#define FAST __fastcall__
#define LAST
#endif
/* the card; ready waits for the room for a packet */
extern void ready(void);extern void FAST put(u8 v) LAST;extern void FAST putw(u16 v) LAST;extern void putn(const u8 *p,u8 n);
/* packed data: zopen(data), then putz(n) sends the next n bytes; copies reach at most 255 bytes back */
extern void FAST zopen(const u8 *p) LAST;extern void FAST putz(u8 n) LAST;
extern s16 mulhi(u16 a,s16 b);extern s8 smul7(s8 a,s8 b);          /* high half; a*b/128 */
extern s8 view_c,view_s;extern const s8 *view_r;extern s16 *view_t;extern void send_view(void);
extern u16 view_x,view_z;extern const s16 *view_m;extern void send_place(void); /* view_t[i] = m[i] + x a[i] + z b[i]; m: t, a and b of a camera */
extern const u8 *bones_order;extern const u16 *bones_part;extern u16 bones_at;extern u8 bones_id;extern void send_bones(void);
extern void door_turn(s8 c,s8 s);
/* the machine */
extern volatile u16 ticks;extern volatile u8 pending;extern u8 shown_camera;
extern void sent(void);extern u8 FAST stick(u8 i) LAST;extern void FAST effect(u8 n) LAST;extern void FAST music(u8 on) LAST;extern void FAST colours(u8 camera) LAST;extern void FAST page(u8 picture) LAST;
#define tell(i,v) (PROBE[i]=(v))
#ifdef __CC65__
#pragma zpsym("view_c")
#pragma zpsym("view_s")
#pragma zpsym("view_r")
#pragma zpsym("view_t")
#pragma zpsym("view_x")
#pragma zpsym("view_z")
#pragma zpsym("view_m")
#pragma zpsym("bones_order")
#pragma zpsym("bones_part")
#pragma zpsym("bones_at")
#pragma zpsym("bones_id")
#pragma zpsym("ticks")
#pragma zpsym("pending")
#pragma zpsym("shown_camera")
#endif
#include "machine.h"
/* a Spectrum has a narrower picture and real colours */
#if WIDE==128
#define BAR(h) (((h)>>1)-((h)>>4))
#define INK(c) ((c)==1?15:(c)==2?13:12)
#else
#define BAR(h) ((h)>>1)
#define INK(c) (c)
#endif
extern void game(void);
