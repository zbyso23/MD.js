| STINY for the Atari ST: boot sector, loads the program from the sectors behind it with Floprd and starts it at 0x20000. GPL-3.0-only.
        bra.s   code
        .ascii  "MDJSUL"
        .byte   0x53,0x54,0x59
        .byte   0,2, 2
        .byte   RESERVED&255,RESERVED>>8, 2, 112,0, 0xa0,0x05, 0xf9, 3,0, 9,0, 2,0, 0,0
code:   lea     0x20000,%a3
        moveq   #1,%d3                  | logical sector
next:   move.l  %d3,%d4
        divu    #9,%d4                  | track*2+side : sector
        move.l  %d4,%d5
        swap    %d5
        moveq   #9,%d7                  | the rest of the track at once
        sub.w   %d5,%d7
        addq.w  #1,%d5
        move.w  %d4,%d6
        and.w   #1,%d6
        lsr.w   #1,%d4
        move.w  %d7,-(%sp)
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
        bne.s   next                    | try again
        add.w   %d7,%d3
        lsl.w   #8,%d7
        add.w   %d7,%d7
        add.w   %d7,%a3
        cmp.w   #RESERVED,%d3
        bcs.s   next
        move.w  #0x2700,%sr
        lea     0x1fff0,%sp
        jmp     0x20000
