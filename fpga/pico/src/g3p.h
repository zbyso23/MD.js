/* G3P in C for the RP2350 and the RP2040: one engine for V1, V2 and V2 Lite. docs/TECH_SPEC.md is the law, G3P-Core.js the pattern: every pixel is the same.
 * It needs a little endian 32bit processor. GPL-3.0-only. */
#ifndef G3P_H
#define G3P_H
#include <stdint.h>
#include <stddef.h>
/* functions that have to run from SRAM; the firmware sets a section here */
#ifndef G3P_HOT
#define G3P_HOT
#endif
enum{G3P_ZX,G3P_C64,G3P_XE,G3P_A500,G3P_DREAM,G3P_ST};
enum{G3P_OK,G3P_E_OPCODE,G3P_E_LENGTH,G3P_E_PARAMETER,G3P_E_ASSET,G3P_E_POOL,G3P_E_OVERFLOW,G3P_E_PROFILE};
/* the biggest memory a build needs: 0x18000 for V1, 0x20000 for V2 Lite, 0x40000 for V2 */
#ifndef G3P_MEMORY
#define G3P_MEMORY 0x18000
#endif
typedef struct{uint32_t at,size;uint16_t w,h;}g3p_asset;
typedef struct{
 int host,profile,width,height,stride,code;
 uint32_t pool,pool_size,pool_at,target,presents,triangles;   /* presents, triangles: only counted */
 int skip;                                                    /* 1 = everything but the filling of spans, for measuring */
 int16_t view[12],matrix[12],cx,cy;uint16_t focal,near_;int32_t limit;int8_t light[3];uint8_t ambient;
 uint8_t materials[256][5],even[256],odd[256];                /* even, odd: two pixels as one byte for lines of materials that need no counting; see PLAIN */
 uint8_t plain[256];g3p_asset assets[64];              /* size 0 = not defined */
}g3p_state;
extern g3p_state g3p;
extern uint8_t g3p_ram[G3P_MEMORY];                            /* the canvas is at 0, assets from g3p.pool */
int g3p_init(int host,int profile);                            /* 0 = done, else an error */
void g3p_reset(void);
/* Whole packets from a flat buffer. Returns the bytes used; stops behind PRESENT (*present = 1), before a packet that is not whole, and at an error (g3p.code). */
uint32_t g3p_play(const uint8_t *stream,uint32_t length,int *present);
/* The canvas in the format of the host. Returns its size. */
uint32_t g3p_pack(uint8_t *to);
#endif
