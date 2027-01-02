; SuperXT DREAM: library of cc68k.js on the bare M68000-D: a jump table in the order of cc68k-dream.js, then the routines.
; Two parameters on the stack (32 bits), result in D0; D2-D4 are kept. GPL-3.0-only.
 bra.w start
 bra.w finish
 bra.w mul
 bra.w div
 bra.w mod
 bra.w udiv
 bra.w umod
start:
finish:
 rts
; the 32-bit multiply and divide of M68000-D
mul:
 move.l 4(sp),d0
 muls.l 8(sp),d0
 rts
udiv:
 move.l 4(sp),d0
 divu.l 8(sp),d0
 rts
div:
 move.l 4(sp),d0
 divs.l 8(sp),d0
 rts
umod:
 move.l d2,-(sp)
 move.l 8(sp),d0
 divul.l 12(sp),d2:d0
 move.l d2,d0
 move.l (sp)+,d2
 rts
mod:
 move.l d2,-(sp)
 move.l 8(sp),d0
 divsl.l 12(sp),d2:d0
 move.l d2,d0
 move.l (sp)+,d2
 rts
