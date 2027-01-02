; SuperXT DREAM: starts a game of the card from DOS: DREAM NAME loads NAME.DRM (docs/GAMES.md) into the card, runs it,
; passes the keys and the clock mode, and comes back to DOS on Esc. SX86, assembled by development/asm.js. GPL-3.0-only.
 org 100h
 cld
 mov si,81h
skip:
 lodsb
 cmp al,' '
 je skip
 cmp al,13
 jne given
 jmp usage
given:
 mov di,path
copy:
 stosb
 lodsb
 cmp al,' '
 je named
 cmp al,13
 je named
 cmp di,path+64
 jb copy
named:
 mov si,extension
 mov cx,5
 rep movsb
 mov ax,3D00h               ; open for reading
 mov dx,path
 int 21h
 jnc opened
 jmp missing
opened:
 mov [handle],ax
 mov cx,16
 call read
 cmp ax,16
 jne wrong
 cmp word [buffer],5853h    ; "SX"
 jne wrong
 cmp word [buffer+2],5244h  ; "DR"
 je good
wrong:
 jmp bad
good:
 mov ax,[buffer+4]
 mov [program],ax
 mov ax,[buffer+6]
 mov [program+2],ax
 mov ax,[buffer+8]
 mov [content],ax
 mov ax,[buffer+10]
 mov [content+2],ax
 mov ah,2                   ; CARD_RESET
 int 61h
 mov word [target],0        ; Fast RAM from 0
 mov word [target+2],0
 mov si,program
 call part
 mov word [target],0        ; Game ROM, 200000h of the card
 mov word [target+2],20h
 mov si,content
 call part
 mov ah,3Eh
 mov bx,[handle]
 int 21h
 mov ah,6                   ; CARD_START
 int 61h
 mov byte [mode],255
run:
 sti
 hlt                        ; the next picture
 mov ah,1
 int 16h
 jz nokey
 mov ah,0
 int 16h
 cmp al,27
 je done
 jmp run
nokey:
 in al,64h                  ; the clock mode asked for
 cmp al,3
 jae same
 cmp al,[mode]
 je same
 mov [mode],al
 mov bl,al
 mov bh,0
 mov ax,0D001h
 int 60h
same:
 in al,60h
 mov bl,al
 in al,62h                  ; the second eight keys
 mov bh,al
 in al,63h                  ; the digits 1-8
 mov cl,al
 mov ah,8                   ; CARD_SUBMIT: the keys
 int 61h
 jmp run
done:
 mov ah,2                   ; the card is quiet and empty again
 int 61h
 mov ax,3
 int 10h
 mov ax,4C00h
 int 21h

; CX bytes of the file into the buffer, AX = how many came
read:
 mov ah,3Fh
 mov bx,[handle]
 mov dx,buffer
 int 21h
 jc bad
 ret
; SI -> 32-bit length: that much of the file goes to the card at [target]
part:
 mov cx,16384
 cmp word [si+2],0
 jne chunk
 cmp [si],cx
 jae chunk
 mov cx,[si]
 jcxz parted
chunk:
 push si
 push cx
 call read
 pop cx
 cmp ax,cx
 jne bad
 mov si,buffer
 mov bx,[target]
 mov di,[target+2]
 mov ah,0Ah                 ; CARD_LOAD_PART: DS:SI, CX bytes, DI:BX address in the card
 int 61h
 cmp ax,0
 jne bad
 pop si
 add [target],cx
 adc word [target+2],0
 sub [si],cx
 sbb word [si+2],0
 jmp part
parted:
 ret

usage:
 mov dx,text_usage
 jmp say
missing:
 mov dx,text_missing
 jmp say
bad:
 mov dx,text_bad
say:
 mov ah,9
 int 21h
 mov ax,4C01h
 int 21h

extension: db '.DRM',0
text_usage: db 'DREAM NAME runs NAME.DRM on the Dream Game Card. Esc comes back.',13,10,'$'
text_missing: db 'No such game here. DIR *.DRM shows them.',13,10,'$'
text_bad: db 'This is not a game of the card, or it is damaged.',13,10,'$'
handle: dw 0
mode: db 0
program: dw 0,0
content: dw 0,0
target: dw 0,0
path: times 70 db 0
buffer:
