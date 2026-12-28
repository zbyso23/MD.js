/* MD.js Ultra: a bootable 140 KB disk with one program for the Apple II. Original code, GPL-3.0-only. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,A65=node?require('../m6502/MD-A65.js'):root.MDA65,{DOS}=node?require('./Disk-II.js'):root.MDDiskII;
const LOADER=`; Zaváděcí sektor pro naše programy: načte za sebou PAGES stránek od stránky FIRST a skočí na ENTRY.
; Sektor čte ROM karty; po každém skočí znovu sem na $0801. Vlastní program, GPL-3.0-only.
index   = $f0
track   = $f1
left    = $f2
where   = $f3
*= $0800
        .byte 1                 ; ROM ať načte jen tenhle sektor
        lda started
        bne next
        inc started
        txa
        lsr
        lsr
        lsr
        lsr
        ora #$c0
        sta read+2
        lda #0
        sta index
        sta track
        lda #PAGES
        sta left
        lda #FIRST
        sta where
        lda $c054
        lda $c051
next:   lda left
        beq done
        dec left
        inc index
        lda index
        cmp #16
        bcc @same
        lda #0
        sta index
        jsr step                ; další stopa jsou dva půlkroky
        jsr step
@same:  ldy index
        lda order,y
        sta $3d
        lda track
        lsr
        sta $41
        lda #0
        sta $26
        lda where
        sta $27
        inc where
        ldx $2b
read:   jmp $c65c
step:   inc track               ; tady v půlkrocích
        lda track
        and #3
        asl
        ora $2b
        tax
        lda $c081,x             ; cívka zapnout, počkat a vypnout tu minulou
        lda #$80
        jsr $fca8
        lda track
        clc
        adc #3
        and #3
        asl
        ora $2b
        tax
        lda $c080,x
        rts
done:   ldx $2b
        lda $c088,x             ; motor
        jmp ENTRY
started: .byte 0
order:  .byte 0,2,4,6,8,10,12,14,1,3,5,7,9,11,13,15 ; ob jeden, ať se stihne rozkódovat
`,ORDER=[0,2,4,6,8,10,12,14,1,3,5,7,9,11,13,15];
function makeDisk({origin,image,entry}){
 const first=origin>>8,skip=origin&255,pages=Math.ceil((skip+image.length)/256);if(first<9||first+pages>0xc0)throw new Error('Program pro Apple II musí ležet mezi $0900 a $BFFF');
 const boot=A65.assemble(LOADER,{defines:{FIRST:first,PAGES:pages,ENTRY:entry}}).image,disk=new Uint8Array(143360);if(boot.length>256)throw new Error('zavaděč');disk.set(boot,0);
 for(let p=0;p<pages;p++){const n=p+1,t=n>>4,at=(t*16+DOS[ORDER[n&15]])*256;for(let i=0;i<256;i++){const k=p*256+i-skip;disk[at+i]=k>=0&&k<image.length?image[k]:0;}}return disk;
}
const api={makeDisk};if(node)module.exports=api;root.MDApple2Disk=api;
})(typeof window!=='undefined'?window:globalThis);
