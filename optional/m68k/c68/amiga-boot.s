| Boot block for compiled programs: load with trackdisk.device, leave the system, clear the bss, run at 0x20000.
| Disk-Images.js replaces the four marker constants. GPL-3.0-only.
        .ascii "DOS\0"
        .long 0, 880
        move.l  %a1,%a3
        move.l  4.w,%a6
        move.l  #0x11111111,%d0         | program size
        moveq   #2,%d1
        jsr     -198(%a6)               | AllocMem, chip
        move.l  %d0,%a4
        tst.l   %d0
        beq.s   fail
        move.l  %a3,%a1
        move.w  #2,28(%a1)              | CMD_READ
        move.l  #0x11111111,36(%a1)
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
        lea     0x20000,%a1
        move.l  #0x22222222,%d0         | size/4
        cmp.l   %a1,%a4
        bcc.s   up
        add.l   #0x11111111,%a1
        add.l   #0x11111111,%a4
1:      move.l  -(%a4),-(%a1)
        subq.l  #1,%d0
        bne.s   1b
        bra.s   clear
up:     move.l  (%a4)+,(%a1)+
        subq.l  #1,%d0
        bne.s   up
clear:  lea     0x33333333,%a1          | end of the program
        move.l  #0x44444444,%d0         | bss/4
2:      clr.l   (%a1)+
        subq.l  #1,%d0
        bne.s   2b
        lea     0x7fff0,%sp
        jmp     0x20000
