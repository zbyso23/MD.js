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
mul:
 movem.l d2,-(sp)
 move.l 8(sp),d0
 move.l 12(sp),d1
 move.w d0,d2
 mulu d1,d2                  ; low x low
 swap d0
 mulu d1,d0                  ; high a x low b
 swap d1
 move.l d0,-(sp)
 move.l 12(sp),d0            ; a
 mulu d1,d0                  ; low a x high b
 add.l (sp)+,d0
 swap d0
 clr.w d0
 add.l d2,d0
 movem.l (sp)+,d2
 rts
; unsigned d0 / d1: quotient d0, remainder d2
divide:
 moveq #0,d2
 moveq #31,d3
@bit:
 add.l d0,d0
 addx.l d2,d2
 cmp.l d1,d2
 bcs.s @no
 sub.l d1,d2
 addq.l #1,d0
@no:
 dbra d3,@bit
 rts
udiv:
 movem.l d2-d3,-(sp)
 move.l 12(sp),d0
 move.l 16(sp),d1
 bsr.s divide
 movem.l (sp)+,d2-d3
 rts
umod:
 movem.l d2-d3,-(sp)
 move.l 12(sp),d0
 move.l 16(sp),d1
 bsr.s divide
 move.l d2,d0
 movem.l (sp)+,d2-d3
 rts
div:
 movem.l d2-d4,-(sp)
 move.l 16(sp),d0
 move.l 20(sp),d1
 move.l d0,d4
 eor.l d1,d4                 ; sign of the quotient
 tst.l d0
 bpl.s @a
 neg.l d0
@a:
 tst.l d1
 bpl.s @b
 neg.l d1
@b:
 bsr.s divide
 tst.l d4
 bpl.s @c
 neg.l d0
@c:
 movem.l (sp)+,d2-d4
 rts
mod:
 movem.l d2-d4,-(sp)
 move.l 16(sp),d0
 move.l 20(sp),d1
 move.l d0,d4                ; sign of the remainder
 tst.l d0
 bpl.s @a
 neg.l d0
@a:
 tst.l d1
 bpl.s @b
 neg.l d1
@b:
 bsr.w divide
 move.l d2,d0
 tst.l d4
 bpl.s @c
 neg.l d0
@c:
 movem.l (sp)+,d2-d4
 rts
