| Amiga boot block: load the demo with trackdisk.device, leave the system, run at 0x10000. GPL-3.0-only.
        .ascii "DOS\0"
        .long 0, 880
        move.l  %a1,%a3
        move.l  4.w,%a6
        move.l  #SIZE,%d0
        move.l  #2,%d1
        jsr     -198(%a6)               | AllocMem, chip
        move.l  %d0,%a4
        tst.l   %d0
        beq.s   fail
        move.l  %a3,%a1
        move.w  #2,28(%a1)              | CMD_READ
        move.l  #SIZE,36(%a1)
        move.l  %a4,40(%a1)
        move.l  #1024,44(%a1)
        jsr     -456(%a6)               | DoIO
        move.l  %a3,%a1
        move.w  #9,28(%a1)              | TD_MOTOR off
        clr.l   36(%a1)
        jsr     -456(%a6)
        lea     super(%pc),%a5
        jsr     -30(%a6)                | Supervisor
fail:   moveq   #-1,%d0
        rts
super:  move.w  #0x2700,%sr
        move.w  #0x7fff,0xdff09a
        move.w  #0x7fff,0xdff096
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
