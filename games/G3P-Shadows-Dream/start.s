| Vectors and interrupts of SHADOWS for the Dream. GPL-3.0-only.
        .text
        .long   0x1efe0,begin
        .rept   28
        .long   stop
        .endr
        .long   vbl,stop
        .org    0x130
stop:   bra.s   stop
        .globl  restart
restart: move.w #0x2700,%sr
        reset
begin:  lea     0x1efe0,%sp
        jmp     start
vbl:    movem.l %d0-%d2/%a0-%a2,-(%sp)
        jsr     blank
        movem.l (%sp)+,%d0-%d2/%a0-%a2
        rte
