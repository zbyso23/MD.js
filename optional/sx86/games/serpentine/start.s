| RACE SUB-87 for sx86: vectors of M68000-D. Level 6 is the picture of the card, level 4 the Copper. GPL-3.0-only.
        .text
        .long   0x7efe0,begin
        .rept   26
        .long   stop
        .endr
        .long   none,stop,vbl,stop
        .org    0x100
stop:   bra.s   stop
none:   rte
        .globl  restart
restart:
begin:  move.w  #0x2700,%sr
        lea     0x7efe0,%sp
        jmp     start
vbl:    movem.l %d0-%d2/%a0-%a2,-(%sp)
        jsr     blank
        movem.l (%sp)+,%d0-%d2/%a0-%a2
        rte
