; A disk of 720 KB for a game of the Dream and G3P card in a PC/XT. No DOS: the first sector loads this loader, the loader puts the program of the
; 68000 into the card, chooses the screen (VGA/MCGA 13h, Hercules, CGA), starts the card and then only sends the keys and lets channel 3 of the system
; DMA carry the pictures. C at the start asks for CGA on a VGA. The builder fills in the numbers at `info`. GPL-3.0-only.
        cpu 8086
        org 7c00h
CARD    equ 300h
SECTORS equ 5                   ; of this loader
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
.done:  mov dx,CARD+6           ; the pointer of the card to zero
        xor al,al
        out dx,al
        out dx,al
        out dx,al
        mov word [lba],SECTORS
        mov cx,[count]
load:   push cx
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
        mov bx,1000h
        mov es,bx
        xor bx,bx
        mov ax,0201h
        int 13h
        jc failed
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
        xor ax,ax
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
        jne .cga
        mov ax,0013h
        int 10h
        mov byte [screen],11
        mov word [segment_],0a000h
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
        mov dx,CARD+8
        in al,dx
        cmp al,1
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
        mov ax,[segment_]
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
        inc dx
        in al,dx
        out 07h,al
        inc dx
        in al,dx
        out 07h,al
        mov al,3
        out 0ah,al
        mov dx,CARD+14
        out dx,al
        jmp run
; ---- set al of the colours: 48 bytes for the DAC of a VGA, then 32 for the tables of CGA and Hercules in the card
colours:
        mov [set_],al
        mov bl,80
        mul bl
        mov si,sets
        add si,ax
        cmp byte [screen],11
        je dac
        add si,48
        mov dx,CARD+15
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
;       up down left right space z, then the second player: w s a d g
codes:  db 48h,50h,4bh,4dh,39h,2ch, 11h,1fh,1eh,20h,22h
masks:  db 1,2,4,8,16,32, 1,2,4,8,16
FIRST   equ 6
KEYS    equ 11
crtc:   db 35h,2dh,2eh,07h,5bh,02h,57h,57h,02h,03h,00h,00h
sticks: db 0,0
set_:   db 0
screen: db 0
lba:    dw 0
segment_: dw 0
nocard: db 'This game needs the Dream and G3P card at port 300h.',0
loading:db 'Loading, C = CGA ...',0
info:
count:  dw 0                    ; sectors of the program
sets:   times 16*80 db 0        ; up to sixteen sets
        times SECTORS*512-($-$$) db 0
