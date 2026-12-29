/* BOXER LEAGUE: what the 8-bit game wants from a machine; the card, multiplication and packing are those of ../stiny8. GPL-3.0-only. */
#ifndef HOST
#include "../stiny8/stiny.h"
extern volatile u8 glow;extern u8 ink2,ink3;                        /* a flash; colours of the two boxers (C64, Atari) */
extern u16 call_at,call_n;extern void FAST send_call(u8 id) LAST;
#ifdef __CC65__
#pragma zpsym("call_at")
#pragma zpsym("call_n")
#pragma zpsym("glow")
#pragma zpsym("ink2")
#pragma zpsym("ink3")
#endif
#else
#include <stdint.h>
#include <string.h>
typedef uint8_t u8;typedef int8_t s8;typedef uint16_t u16;typedef int16_t s16;struct movement{u8 from,length,ticks,loop,hit;};
static s8 smul7(s8 a,s8 b){return (a*b)>>7;}static void effect(u8 n){(void)n;}
#endif
