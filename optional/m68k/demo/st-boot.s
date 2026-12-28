| Atari ST boot sector: load the demo from the reserved sectors with Floprd, run at 0x20000. GPL-3.0-only.
        bra.s   code
        .ascii  "MDJSUL"
        .byte   0x4d,0x44,0x4a          | serial number
        .byte   0,2, 2                  | 512 bytes, 2 sectors per cluster
        .byte   RESERVED&255,RESERVED>>8, 2, 112,0, 0xa0,0x05, 0xf9, 3,0, 9,0, 2,0, 0,0
code:   movem.l %d3-%d7/%a2-%a6,-(%sp)
        lea     0x20000,%a3
        moveq   #1,%d3                  | logical sector
next:   move.l  %d3,%d4
        divu    #9,%d4                  | track*2+side : sector
        move.l  %d4,%d5
        swap    %d5
        addq.w  #1,%d5
        move.w  %d4,%d6
        and.w   #1,%d6
        lsr.w   #1,%d4
        move.w  #1,-(%sp)               | count
        move.w  %d6,-(%sp)
        move.w  %d4,-(%sp)
        move.w  %d5,-(%sp)
        clr.w   -(%sp)                  | drive A
        clr.l   -(%sp)
        move.l  %a3,-(%sp)
        move.w  #8,-(%sp)
        trap    #14
        lea     20(%sp),%sp
        tst.l   %d0
        bne.s   fail
        lea     512(%a3),%a3
        addq.w  #1,%d3
        cmp.w   #RESERVED,%d3
        bne.s   next
        move.w  #0x2700,%sr
        lea     0x5fff0,%sp
        jmp     0x20000
fail:   movem.l (%sp)+,%d3-%d7/%a2-%a6
        rts
