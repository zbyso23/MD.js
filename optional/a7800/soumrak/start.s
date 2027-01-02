| Vectors, interrupts and start of THE DUSK. The program is longer than 32 KB: the stack lies between its variables and the pictures at $C000. GPL-3.0-only.
        .section .vectors,"ax"
        .long   0xc000,_start
        .rept   26
        .long   stop
        .endr
        .long   stop, stop, vbl, stop           | levels 4 to 7
        .org    0x100
stop:   bra.s   stop
_start: lea     0xc000,%sp
        lea     __bss_start,%a0
1:      clr.w   (%a0)+
        cmp.l   #_end,%a0
        bcs.s   1b
        jmp     main
vbl:    movem.l %d0-%d2/%a0-%a1,-(%sp)
        move.b  #4,0x20000b                     | acknowledge
        jsr     vblank
        movem.l (%sp)+,%d0-%d2/%a0-%a1
        rte
        .globl  clear
clear:  movem.l %d2-%d7/%a2-%a6,-(%sp)          | 48 bytes at a time, downwards
        move.l  48(%sp),%a0
        move.l  52(%sp),%d0
        moveq   #0,%d1
        moveq   #0,%d2
        moveq   #0,%d3
        moveq   #0,%d4
        moveq   #0,%d5
        moveq   #0,%d6
        move.l  %d1,%a1
        move.l  %d1,%a2
        move.l  %d1,%a3
        move.l  %d1,%a4
        move.l  %d1,%a5
        move.l  %d1,%a6
        subq.w  #1,%d0
2:      movem.l %d1-%d6/%a1-%a6,-(%a0)
        dbra    %d0,2b
        movem.l (%sp)+,%d2-%d7/%a2-%a6
        rts

        .globl  run_edge,spans
run_edge:                                       | x for every line, 16.16 in two registers
        move.l  4(%sp),%a0
        move.l  8(%sp),%d0
        move.l  12(%sp),%d1
        move.l  16(%sp),%a1
        movem.l %d2-%d4,-(%sp)
        move.l  %a1,%d2
        move.l  %d1,%d3
        swap    %d3
        move.l  %d2,%d4
        swap    %d4
        subq.w  #1,%d0
1:      move.w  %d3,(%a0)+
        add.w   %d2,%d1
        addx.w  %d4,%d3
        dbra    %d0,1b
        movem.l (%sp)+,%d2-%d4
        rts
| two pixels in a byte: bits 7,6,3,2 the left one, 5,4,1,0 the right one
spans:  movem.l %d2-%d7/%a2-%a5,-(%sp)
        movem.l 44(%sp),%a2-%a4
        move.l  56(%sp),%d7
        move.l  60(%sp),%d4
        subq.w  #1,%d7
        move.w  %d4,%d5
        and.w   #0x33,%d5
        move.w  %d4,%d6
        and.w   #0xcc,%d6
        lea     filled(%pc),%a5
next:   move.l  (%a2)+,%a1
        move.w  (%a3)+,%d0
        move.w  (%a4)+,%d1
        cmp.w   %d0,%d1
        ble.s   skip
        move.w  %d0,%d2
        lsr.w   #1,%d2
        lea     (%a1,%d2.w),%a1
        bcc.s   1f
        moveq   #-52,%d2                        | 0xcc
        and.b   (%a1),%d2
        or.b    %d5,%d2
        move.b  %d2,(%a1)+
        addq.w  #1,%d0
1:      sub.w   %d0,%d1
        lsr.w   #1,%d1
        scs     %d3
        beq.s   tail
        move.w  %a1,%d0
        lsr.w   #1,%d0
        bcc.s   2f
        move.b  %d4,(%a1)+
        subq.w  #1,%d1
2:      lsr.w   #1,%d1
        scs     %d0
        lsr.w   #1,%d1
        bcc.s   3f
        move.w  %d4,(%a1)+
3:      neg.w   %d1
        add.w   %d1,%d1
        jmp     (%a5,%d1.w)
        .rept   20
        move.l  %d4,(%a1)+
        .endr
filled: tst.b   %d0
        beq.s   tail
        move.b  %d4,(%a1)+
tail:   tst.b   %d3
        beq.s   skip
        moveq   #0x33,%d2
        and.b   (%a1),%d2
        or.b    %d6,%d2
        move.b  %d2,(%a1)
skip:   dbra    %d7,next
        movem.l (%sp)+,%d2-%d7/%a2-%a5
        rts
