; A disk of 720 KB for a game of the Dream and G3P card in a PC/XT. No DOS: the first sector loads this loader, the loader puts the program of the
; 68000 into the card, chooses the screen (Hercules, Tandy 1000 160x200x16, VGA and EGA 320x200x16, MCGA 13h, CGA). Tandy needs the DMA controller of its
; memory board, starts the card and then only sends the keys and lets channel 3 of the system
; DMA carry the pictures. AdLib adds FM voices to the music of the Dream, a Sound Blaster plays the digital sounds (port 220h, channel 1). C at the start asks for CGA on a VGA. The builder fills in the numbers at `info`. GPL-3.0-only.
        cpu 8086
        org 7c00h
CARD    equ 300h
SECTORS equ 9                   ; of this loader
start:  cli
        xor ax,ax
        mov ds,ax
        mov es,ax
        mov ss,ax
        mov sp,7c00h
        sti
        mov [drive],dl
        mov ax,0200h+SECTORS-1
        mov cx,0002h
        xor dh,dh
        mov bx,7e00h
        int 13h
        jc failed
        jmp main
failed: mov si,nodisk
        jmp say
drive:  db 0
nodisk: db 'Disk error',0
say:    lodsb
        test al,al
        jz $
        mov ah,0eh
        mov bx,7
        int 10h
        jmp say
        times 510-($-$$) db 0
        dw 0aa55h
main:   mov dx,CARD
        in al,dx
        cmp al,'D'
        je card
        mov si,nocard
        jmp say
card:   mov si,loading
.l:     lodsb
        test al,al
        jz .done
        mov ah,0eh
        mov bx,7
        int 10h
        jmp .l
.done:  call find_sb
        mov dx,CARD+6           ; the pointer of the card to zero
        xor al,al
        out dx,al
        out dx,al
        out dx,al
        mov word [lba],SECTORS
        mov cx,[count]
load:   push cx
        mov bx,1000h
        mov es,bx
        xor bx,bx
        call sector
        xor si,si
        mov cx,512
        mov dx,CARD+7
.b:     mov al,[es:si]
        inc si
        out dx,al
        loop .b
        inc word [lba]
        pop cx
        loop load
        cmp byte [has_sb],0
        je .nopcm
        mov cx,[pcm_count]      ; the sounds of a Sound Blaster, from 2000:0
        jcxz .nopcm
        mov word [pcm_at],2000h
.pcm:   push cx
        mov es,[pcm_at]
        xor bx,bx
        call sector
        add word [pcm_at],20h
        inc word [lba]
        pop cx
        loop .pcm
.nopcm: xor ax,ax
        mov es,ax
        ; ---- the screen
        mov ah,1
        int 16h
        jz .auto
        xor ah,ah
        int 16h
        or al,20h
        cmp al,'c'
        je .cga
.auto:  int 11h
        and al,30h
        cmp al,30h
        je .hgc
        mov ax,0f000h           ; a Tandy 1000 says so in its ROM
        mov es,ax
        cmp byte [es:0fffeh],0ffh
        jne .nt
        cmp byte [es:0c000h],21h
        jne .nt
        mov ax,0008h
        int 10h
        mov byte [screen],14
        mov word [segment_],0b800h
        jmp .set
.nt:    xor ax,ax
        mov es,ax
        mov dx,3c8h             ; only a VGA or MCGA keeps a number in its DAC
        mov al,1
        out dx,al
        inc dx
        mov al,2ah
        out dx,al
        out dx,al
        out dx,al
        mov dx,3c7h
        mov al,1
        out dx,al
        mov dx,3c9h
        in al,dx
        cmp al,2ah
        jne .ega
        mov ax,1a00h            ; a VGA has the planes of 16 colours: half of the bytes of 13h, which only the MCGA needs
        int 10h
        cmp al,1ah
        jne .mcga
        cmp bl,7
        je .vga
        cmp bl,8
        jne .mcga
.vga:   mov ax,000dh
        int 10h
        xor bx,bx               ; attribute n -> colour n of the DAC
.a:     mov bh,bl
        mov ax,1000h
        int 10h
        inc bl
        cmp bl,16
        jne .a
        mov dx,CARD+15          ; no mixing: the pair of colour c is c and c
        xor al,al
        mov cx,32
.id:    out dx,al
        add al,11h
        loop .id
        mov byte [screen],15
        mov byte [deep],1
        mov word [segment_],0a200h
        jmp .set
.mcga:  mov ax,0013h
        int 10h
        mov byte [screen],11
        mov word [segment_],0a000h
        jmp .set
.ega:   mov ah,12h              ; an EGA answers, a CGA leaves BL
        mov bl,10h
        int 10h
        cmp bl,10h
        je .cga
        mov ax,000dh
        int 10h
        mov byte [screen],15
        mov word [segment_],0a200h   ; the hidden page; the first is shown
        jmp .set
.cga:   mov ax,0004h
        int 10h
        mov byte [screen],12
        mov word [segment_],0b800h
        mov dx,3d9h
        mov al,30h              ; cyan, magenta, white, bright
        out dx,al
        jmp .set
.hgc:   mov dx,3bfh
        mov al,1
        out dx,al
        mov dx,3b8h
        mov al,2
        out dx,al
        mov si,crtc
        xor bl,bl
.c:     mov dx,3b4h
        mov al,bl
        out dx,al
        inc dx
        lodsb
        out dx,al
        inc bl
        cmp bl,12
        jne .c
        mov dx,3b8h
        mov al,0ah
        out dx,al
        mov byte [screen],13
        mov word [segment_],0b000h
.set:   mov dx,CARD+13
        mov al,[screen]
        out dx,al
        xor al,al
        call colours
        ; ---- keys: the program wants what is held down
        cli
        mov word [9*4],key
        mov [9*4+2],cs
        sti
        call find_adlib
        mov dx,CARD+6           ; an empty mailbox, and who plays the digital sounds
        mov al,02h
        out dx,al
        mov al,0eeh
        out dx,al
        mov al,07h
        out dx,al
        inc dx
        xor al,al
        mov cx,14
.z:     out dx,al
        loop .z
        mov al,[has_sb]
        out dx,al
        mov dx,CARD+2
        mov al,81h
        out dx,al
; ---- the loop
run:    mov dx,CARD+4           ; which set of colours the picture wants (a scene, the flash of a camera, the dark)
        in al,dx
        cmp al,[set_]
        je .same
        call colours
.same:  mov dx,CARD+6
        xor al,al
        out dx,al
        mov al,0eeh
        out dx,al
        mov al,07h
        out dx,al
        inc dx
        mov al,[sticks]
        out dx,al
        mov al,[sticks+1]
        out dx,al
        call sound              ; the pointer stands at the mailbox
        mov dx,CARD+8
        in al,dx
        cmp byte [flip],0
        je .nf
        test al,2               ; EGA: the last plane is still on its way
        jnz run
        call turn
        mov dx,CARD+8
        in al,dx
.nf:    cmp al,1
        jne run
        ; a picture waits: channel 3 gets its place and length
        mov al,07h
        out 0ah,al              ; masked while it is set
        out 0ch,al              ; low byte first
        mov al,47h              ; single transfers, card to memory
        out 0bh,al
        mov dx,CARD+9
        in al,dx
        mov bl,al
        inc dx
        in al,dx
        mov bh,al
        cmp byte [screen],15
        jne .at
        mov cl,[plane]          ; EGA: one plane, always 8000 bytes from the start of the page
        mov ah,1
        shl ah,cl
        mov al,2
        mov dx,3c4h
        out dx,ax
        xor bx,bx
.at:    mov ax,[segment_]
        mov cl,4
        mov si,ax
        shl ax,cl
        add bx,ax               ; the screens start on 4 KB, no carry leaves the page
        mov ax,si
        mov cl,12
        shr ax,cl
        out 82h,al
        mov al,bl
        out 06h,al
        mov al,bh
        out 06h,al
        cmp byte [screen],15
        jne .len
        mov al,3fh              ; 8000 - 1
        out 07h,al
        mov al,1fh
        out 07h,al
        inc byte [plane]
        and byte [plane],3
        jnz .go
        mov byte [flip],1
        jmp .go
.len:   mov dx,CARD+11
        in al,dx
        out 07h,al
        inc dx
        in al,dx
        out 07h,al
.go:    mov al,3
        out 0ah,al
        mov dx,CARD+14
        out dx,al
        jmp run
sector: push bx
        mov ax,[lba]
        mov bl,18
        div bl                  ; al: cylinder, ah: sector of both sides
        mov ch,al
        mov al,ah
        xor ah,ah
        mov bl,9
        div bl                  ; al: head, ah: sector
        mov dh,al
        mov cl,ah
        inc cl
        mov dl,[drive]
        pop bx
        mov ax,0201h
        int 13h
        jc .bad
        ret
.bad:   jmp failed
; ---- AdLib and Sound Blaster. The program leaves notes and the number of a sound, see sound.h
sound:  mov dx,CARD+7
        mov si,mail
        mov cx,8
.r:     in al,dx
        mov [si],al
        inc si
        loop .r
        cmp byte [has_adlib],0
        je .sb
        mov al,[mail]
        cmp al,[music_]
        je .sb
        mov [music_],al
        xor bl,bl
.ch:    xor bh,bh
        mov al,[mail+1+bx]
        cmp al,255
        je .next
        call note
.next:  inc bl
        cmp bl,3
        jne .ch
        mov al,[mail+4]
        call drum
.sb:    cmp byte [has_sb],0
        je .end
        mov al,[mail+5]
        cmp al,[voice_]
        je .end
        mov [voice_],al
        call play
.end:   ret
; note al on channel bl: 0 silence, n is n-1 half tones above the lowest C
note:   push ax
        mov al,0b0h
        add al,bl
        mov ah,[keys+bx]
        and ah,0dfh             ; key off, so that the next one starts again
        call opl
        pop ax
        test al,al
        jz .end
        dec al
        xor ah,ah
        mov cl,12
        div cl                  ; al: octave, ah: half tone
        cmp al,7
        jbe .o
        mov al,7
.o:     mov cl,al
        mov al,ah
        xor ah,ah
        mov si,ax
        shl si,1
        mov si,[fnum+si]
        push si
        mov ax,si
        mov ah,al
        mov al,0a0h
        add al,bl
        call opl
        pop ax                  ; the high two bits of the number
        shl cl,1
        shl cl,1
        or ah,cl
        or ah,20h
        mov [keys+bx],ah
        mov al,0b0h
        add al,bl
        call opl
.end:   ret
; drum al on the fourth channel: 1 kick, 2 snare, others a cymbal
drum:   test al,al
        jz .end
        cmp al,3
        jb .k
        mov al,3
.k:     xor ah,ah
        mov si,ax
        shl si,1
        mov si,[drums-2+si]
        mov ax,00b3h
        call opl
        mov ax,si
        mov ah,al
        mov al,0a3h
        call opl
        mov ax,si
        mov al,0b3h
        call opl
.end:   ret
; register al gets ah
opl:    push cx
        mov dx,388h
        out dx,al
        mov cx,6
.a:     in al,dx
        loop .a
        inc dx
        mov al,ah
        out dx,al
        dec dx
        mov cx,35
.d:     in al,dx
        loop .d
        pop cx
        ret
; an AdLib answers with its timer
find_adlib:
        mov ax,6004h
        call opl
        mov ax,8004h
        call opl
        mov dx,388h
        in al,dx
        and al,0e0h
        jnz .no
        mov ax,0ff02h
        call opl
        mov ax,2104h
        call opl
        mov cx,200
.w:     mov dx,388h
        in al,dx
        loop .w
        and al,0e0h
        push ax
        mov ax,6004h
        call opl
        mov ax,8004h
        call opl
        pop ax
        cmp al,0c0h
        jne .no
        mov byte [has_adlib],1
        mov ax,2001h            ; other waves allowed
        call opl
        mov si,voices           ; four instruments: lead, arpeggio, bass, drum
        mov di,slots
        xor bl,bl
.i:     mov bh,20h
.p:     lodsb
        mov ah,al
        mov al,bh
        add al,[di]
        call opl
        lodsb
        mov ah,al
        mov al,bh
        add al,[di]
        add al,3
        call opl
        add bh,20h
        cmp bh,0a0h
        jne .p
        lodsb
        mov ah,al
        mov al,0c0h
        add al,bl
        call opl
        inc di
        inc bl
        cmp bl,4
        jne .i
.no:    ret
; a Sound Blaster answers a reset with AAh
find_sb:
        mov dx,226h
        mov al,1
        out dx,al
        mov cx,100
.a:     in al,dx
        loop .a
        xor al,al
        out dx,al
        mov cx,1000
.w:     mov dx,22eh
        in al,dx
        test al,80h
        jnz .got
        loop .w
        ret
.got:   mov dx,22ah
        in al,dx
        cmp al,0aah
        jne .no
        mov byte [has_sb],1
        in al,21h               ; its interrupt is not used
        or al,20h
        out 21h,al
        mov al,0d1h
        call dsp
        mov al,40h
        call dsp
        mov al,131              ; 8000 samples a second
        call dsp
.no:    ret
dsp:    push ax
        mov dx,22ch
.w:     in al,dx
        test al,80h
        jnz .w
        pop ax
        out dx,al
        ret
; the sound mail+6 by DMA channel 1, unless a more important one still plays
play:   in al,08h
        test al,2               ; has channel 1 reached its end?
        jz .busy
        mov byte [rank],0
.busy:  mov al,[mail+7]
        cmp al,[rank]
        jb .end
        mov [rank],al
        mov al,[mail+6]
        mov bl,5
        mul bl
        mov si,ax
        add si,vtab
        mov al,0d0h
        call dsp
        mov dx,22eh
        in al,dx
        mov al,05h
        out 0ah,al
        out 0ch,al
        mov al,49h              ; single transfers, memory to card
        out 0bh,al
        lodsb
        out 83h,al
        lodsb
        out 02h,al
        lodsb
        out 02h,al
        lodsb
        mov bl,al
        out 03h,al
        lodsb
        mov bh,al
        out 03h,al
        mov al,1
        out 0ah,al
        mov al,14h
        call dsp
        mov al,bl
        call dsp
        mov al,bh
        call dsp
.end:   ret
; ---- EGA: show the page just filled and draw the next one into the other
turn:   mov byte [flip],0
        mov ax,[segment_]
        xor word [segment_],200h
        sub ax,0a000h           ; 200h paragraphs are 2000h bytes: the high byte of the start address
        mov cl,4
        shl ax,cl
        mov al,0ch
        mov dx,3d4h
        out dx,ax
        mov ax,000dh
        out dx,ax
        ret
; ---- set al of the colours: 48 bytes for the DAC of a VGA, then 32 for the tables of CGA and Hercules in the card
colours:
        mov [set_],al
        test al,80h             ; 80h and above: the program made the set itself, 96 bytes at 7E100h of the card
        jz .fixed
        mov dx,CARD+6
        xor al,al
        out dx,al
        mov al,0e1h
        out dx,al
        mov al,07h
        out dx,al
        inc dx
        mov di,sets+15*96
        mov cx,96
.g:     in al,dx
        mov [di],al
        inc di
        loop .g
        mov al,15
.fixed:
        mov bl,96
        mul bl
        mov si,sets
        add si,ax
        cmp byte [screen],11
        je dac
        cmp byte [deep],1
        je dac
        add si,48
        cmp byte [screen],14
        jb .tn
        add si,32               ; Tandy and EGA: the pairs of the fixed colours (32 are sent, 16 count)
.tn:    mov dx,CARD+15
        mov cx,32
.t:     lodsb
        out dx,al
        loop .t
        ret
dac:    mov dx,3c8h
        xor al,al
        out dx,al
        inc dx
        mov cx,48
.l:     lodsb
        out dx,al
        loop .l
        ret
key:    push ax
        push bx
        push ds
        xor ax,ax
        mov ds,ax
        in al,60h
        mov ah,al
        in al,61h
        mov bl,al
        or al,80h
        out 61h,al
        mov al,bl
        out 61h,al
        mov al,ah
        and al,7fh
        xor bx,bx
.find:  cmp al,[codes+bx]
        je .found
        inc bx
        cmp bx,KEYS
        jne .find
        jmp .out
.found: mov al,[masks+bx]
        cmp bx,FIRST
        mov bx,0
        jb .who
        inc bx
.who:   test ah,80h
        jnz .up
        or [sticks+bx],al
        jmp .out
.up:    not al
        and [sticks+bx],al
.out:   mov al,20h
        out 20h,al
        pop ds
        pop bx
        pop ax
        iret
;       up down left right space z enter, then the second player: w s a d g
codes:  db 48h,50h,4bh,4dh,39h,2ch,1ch, 11h,1fh,1eh,20h,22h
masks:  db 1,2,4,8,16,32,32, 1,2,4,8,16
FIRST   equ 7
KEYS    equ 12
fnum:   dw 345,365,387,410,435,460,488,517,547,580,615,651
; B0h of a drum in the high byte, A0h in the low one
drums:  dw 2540h,3200h,3ff0h
slots:  db 0,1,2,8
; modulator and carrier of 20h, 40h, 60h, 80h, then C0h
voices: db 21h,21h, 1ch,0ah, 0f2h,0f2h, 55h,56h, 06h
        db 02h,01h, 1eh,14h, 0f3h,0f3h, 66h,76h, 04h
        db 00h,00h, 14h,06h, 0f4h,0f3h, 44h,45h, 08h
        db 0fh,01h, 00h,0ch, 0f8h,0f7h, 0f8h,0f8h, 0eh
keys:   db 0,0,0
mail:   times 8 db 0
music_: db 0
voice_: db 0
rank:   db 0
has_sb: db 0
has_adlib: db 0
pcm_at: dw 0
crtc:   db 35h,2dh,2eh,07h,5bh,02h,57h,57h,02h,03h,00h,00h
sticks: db 0,0
set_:   db 0
screen: db 0
deep:   db 0                    ; a VGA in 16 colours: the planes of EGA, the DAC of VGA
lba:    dw 0
plane:  db 0
flip:   db 0
segment_: dw 0
nocard: db 'This game needs the Dream and G3P card at port 300h.',0
loading:db 'Loading, C = CGA ...',0
info:
count:  dw 0                    ; sectors of the program
pcm_count: dw 0                 ; sectors of the sounds for a Sound Blaster
vtab:   times 48*5 db 0         ; page, address, length-1 of each
sets:   times 16*96 db 0        ; up to sixteen sets
        times SECTORS*512-($-$$) db 0
