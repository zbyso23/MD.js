| STINY: boot block. Finds the G3P board while the system still lives, loads the game anywhere, then leaves the system for good. GPL-3.0-only.
        .ascii "DOS\0"
        .long 0, 880
        move.l  %a1,%a3
        move.l  4.w,%a6
        lea     dos(%pc),%a1
        moveq   #0,%d0
        jsr     -552(%a6)               | OpenLibrary
        moveq   #0,%d7
        tst.l   %d0
        beq.s   1f
        move.l  %a6,%a5
        move.l  %d0,%a6
        sub.l   %a0,%a0
        move.l  #2011,%d0
        moveq   #1,%d1
        jsr     -72(%a6)                | FindConfigDev
        move.l  %a5,%a6
        tst.l   %d0
        beq.s   1f
        move.l  %d0,%a0
        move.l  32(%a0),%d7             | where the system put the board
1:      move.l  #SIZE,%d0
        moveq   #0,%d1
        jsr     -198(%a6)               | AllocMem
        move.l  %d0,%a4
        tst.l   %d0
        beq.s   fail
        move.l  %a3,%a1
        move.w  #2,28(%a1)              | CMD_READ through chip memory of the driver
        move.l  #SIZE,36(%a1)
        move.l  %a4,40(%a1)
        move.l  #1024,44(%a1)
        jsr     -456(%a6)               | DoIO
        move.l  %a3,%a1
        move.w  #9,28(%a1)              | motor off
        clr.l   36(%a1)
        jsr     -456(%a6)
        lea     super(%pc),%a5
        jsr     -30(%a6)                | Supervisor
fail:   moveq   #-1,%d0
        rts
super:  move.w  #0x2700,%sr
        move.w  #0x7fff,0xdff09a
        move.w  #0x7fff,0xdff096
        lea     mover(%pc),%a0          | the block itself may lie where the game goes
        lea     0x400.w,%a1
        moveq   #31,%d0
1:      move.w  (%a0)+,(%a1)+
        dbra    %d0,1b
        jmp     0x400.w
mover:  move.l  %d7,0x100.w
        lea     0x10000,%a1
        move.l  #SIZE/4-1,%d0
        cmp.l   %a1,%a4
        bcc.s   up
        add.l   #SIZE,%a1
        add.l   #SIZE,%a4
1:      move.l  -(%a4),-(%a1)
        subq.l  #1,%d0
        bpl.s   1b
        bra.s   go
up:     move.l  (%a4)+,(%a1)+
        subq.l  #1,%d0
        bpl.s   up
go:     lea     0x7fff0,%sp
        jmp     0x10000
dos:    .asciz  "expansion.library"
