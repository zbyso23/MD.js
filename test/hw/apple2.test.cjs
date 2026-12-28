'use strict';
/* Apple IIe: 65C02, memory switches, picture, disks, keyboard, paddles, speaker, free ROM, our demo. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),{assemble}=require(O+'m6502/MD-A65.js'),{create,HGR,CLOCK}=require(O+'apple2/Apple2-Machine.js'),D=require(O+'apple2/Disk-II.js'),{makeDisk}=require(O+'apple2/Apple2-Disk.js'),{KEYS,SYMBOLS}=require(O+'apple2/Apple2-Keys.js');
const un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64'))),rom=un('apple2/Apple2-ROM.js'),run=(m,n)=>{for(let i=0;i<n;i++){m.runFrame();m.takeAudio();}};
let seed=5;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;};
const screen=m=>{let s='';for(let y=0;y<24;y++){for(let x=0;x<40;x++){const c=m.main[0x400+(y&7)*128+(y>>3)*40+x]&127;s+=String.fromCharCode(c<32?c+64:c);}s+='\n';}return s;};
const type=(m,s)=>{for(const c of s){const k=c==='\n'?KEYS.Enter:c===' '?KEYS.Space:SYMBOLS[c];m.key(k,true);run(m,2);m.key(k,false);run(m,2);}};
/* a program put straight into the memory */
const program=(src,o)=>{const r=assemble(src),m=create(rom,o);m.main.fill(0,0x200,0xc000);m.main.set(r.image,r.origin);m.cpu.pc=r.symbols.get('start')??r.origin;return {m,at:n=>r.symbols.get(n)};};
const image=()=>{const d=new Uint8Array(143360);for(let i=0;i<d.length;i++)d[i]=rnd(256);return d;};

test('memory: auxiliary bank, 80STORE, language card with both banks and its write protection, flags',()=>{
 const {m}=program(`*=$0900
start: lda #1
 sta $2000
 sta $c005
 lda #2
 sta $2000
 sta $c004
 sta $c001
 sta $c055
 lda #3
 sta $0400
 sta $c054
 lda #4
 sta $0400
 lda $c08b
 lda $c08b
 lda #5
 sta $d000
 lda $c083
 lda $c083
 lda #6
 sta $d000
 lda $c080
 lda #7
 sta $d000
 lda $d000
 sta $10
 lda $c088
 lda $d000
 sta $11
 lda $c012
 sta $12
 lda $c011
 sta $13
 lda $c018
 sta $14
 lda $c082
 lda $d000
 sta $15
stop: jmp stop`);run(m,2);assert.deepEqual([m.main[0x2000],m.aux[0x2000],m.aux[0x400],m.main[0x400]],[1,2,3,4]);assert.deepEqual([m.main[0x10],m.main[0x11]],[6,5]);assert.deepEqual([0x12,0x13,0x14].map(a=>m.main[a]>>7),[1,0,1]);assert.equal(m.main[0x15],rom[0x1000]);
});
test('picture: six colours of hi-res, both pages, text, mixed mode, lo-res, change in the middle of a line',()=>{
 const {m}=program('*=$0900\nstart: sta $c057\n sta $c052\n sta $c050\nstop: jmp stop'),W=m.width,at=(x,y)=>m.pixels[y*2*W+x*2+8],middle=(a,b)=>{m.main.fill(0,0x2000,0x4000);for(let i=0;i<40;i++)m.main[0x2000+i]=i&1?b:a;run(m,2);return [100,101,102,103,150,201].map(x=>m.pixels[x*2+8]);};
 for(const [i,a,b] of [[0,0,0],[1,0x2a,0x55],[2,0x55,0x2a],[3,0x7f,0x7f],[4,0xaa,0xd5],[5,0xd5,0xaa]])assert.ok(middle(a,b).every(c=>c===HGR[i]),'colour '+i);
 m.main.fill(0x7f,0x4000,0x6000);m.page2=true;run(m,2);assert.equal(at(100,100),HGR[3]);m.page2=false;m.main.fill(0xa0,0x400,0x800);m.main.fill(0x7f,0x2000,0x4000);m.mixed=true;run(m,2);assert.equal(at(100,159),HGR[3]);assert.equal(at(100,160),HGR[0]);
 m.mixed=false;m.hires=false;m.main.fill(0x6c,0x400,0x800);run(m,2);assert.notEqual(at(100,0),at(100,4));assert.equal(at(100,0),HGR[1]);assert.equal(at(100,4),HGR[5]);
 const q=program(`*=$0900
start: sta $c057
 sta $c052
 sta $c050
@a: bit $c019
 bpl @a
@b: bit $c019
 bmi @b
@c: bit $c019
 bpl @c
 ldx #0
line: bit $c054
 jsr r
 jsr r
 bit $c055
 jsr r
 jsr r
 nop
 nop
 nop
 nop
 jmp *+3
 jmp line
r: rts`).m;q.main.fill(0x7f,0x4000,0x6000);run(q,4);const edge=y=>{for(let x=0;x<560;x++)if((q.pixels[y*2*q.width+x]===HGR[0])!==(q.pixels[y*2*q.width+x+1]===HGR[0]))return x;return -1;};assert.ok(edge(50)>0);assert.equal(edge(50),edge(51));assert.equal(edge(50),edge(150),'a loop of 65 cycles stands still');
});
test('disks: the whole image through the bits of tracks, zeros as real drives write them, orders, NIB, WOZ, rubbish',()=>{
 const d=image();for(const order of [D.DOS,D.PRODOS]){const back=new Uint8Array(143360);for(let t=0;t<35;t++)D.decodeTrack(D.encodeTrack(d,t,order),t,order,back);assert.deepEqual(back,d);}
 const z=D.nibbles(D.encodeTrack(new Uint8Array(143360),0,D.DOS),1),i=z.findIndex((v,k)=>v===0xd5&&z[k+1]===0xaa&&z[k+2]===0xad);assert.ok([...z.slice(i+3,i+346)].every(v=>v===0x96));assert.deepEqual([...z.slice(i+346,i+349)],[0xde,0xaa,0xeb]);
 const one=new Uint8Array(143360);one[0]=1;const w=D.nibbles(D.encodeTrack(one,0,D.DOS),1);let k=-1;for(let j=0;j<w.length;j++)if(w[j]===0xd5&&w[j+1]===0xaa&&w[j+2]===0x96&&((w[j+7]<<1|1)&w[j+8])===0)k=j;while(!(w[k]===0xd5&&w[k+2]===0xad))k++;assert.deepEqual([...w.slice(k+3,k+6)],[D.CODE[2],D.CODE[2],D.CODE[0]],'the pair of bits of byte 0 is turned around and goes first');
 for(const bad of [new Uint8Array(5),new Uint8Array(143361),new Uint8Array(9000).fill(65)])assert.throws(()=>new D.Floppy(bad,'X.DSK'),/disketa/);
});
test('boot: our loader in every format of an image, all pages in place, program from an odd address',()=>{
 const code=image().subarray(0,30000),src=assemble('*=$1234\nstart: inc $c0\n jmp start').image,img=new Uint8Array(30000);img.set(code);img.set(src);const dsk=makeDisk({origin:0x1234,image:img,entry:0x1234});
 const po=new Uint8Array(143360),nib=new Uint8Array(232960).fill(255);for(let t=0;t<35;t++){for(let s=0;s<16;s++){const a=(t*16+D.DOS[s])*256;po.set(dsk.subarray(a,a+256),(t*16+D.PRODOS[s])*256);}nib.set(D.nibbles(D.encodeTrack(dsk,t,D.DOS),1).slice(0,6656),t*6656);}
 for(const [name,data] of [['A.DSK',dsk],['A.PO',po],['A.NIB',nib]]){const m=create(rom);m.insert(0,data.slice(),name);run(m,420);assert.ok(m.cpu.pc>=0x1234&&m.cpu.pc<0x1239,name+' '+m.cpu.pc.toString(16));assert.deepEqual(m.main.subarray(0x1234,0x1234+30000),img,name);assert.equal(m.disk.motor,false);}
 assert.throws(()=>makeDisk({origin:0x800,image:src,entry:0x800}),/0900/);assert.throws(()=>makeDisk({origin:0xbf00,image:img,entry:0xbf00}),/BFFF/);
});
test('writing: a program writes a sector in 32-cycle loops, it is in the saved image, neighbours stay, write protection of the drive',()=>{
 const want=image().subarray(0,256),t=new Uint8Array(143360);t.set(want);const n=D.nibbles(D.encodeTrack(t,0,D.DOS),1);let k=0;while(!(n[k]===0xd5&&n[k+1]===0xaa&&n[k+2]===0xad))k++;
 const {m}=program(`*=$0900
start: ldx #$60
 lda $c0e9
 lda $c0ea
 lda #0
 sta $01
 jsr $fca8
 jsr $fca8
find: jsr byte
@aa: cmp #$d5
 bne find
 jsr byte
 cmp #$aa
 bne @aa
 jsr byte
 cmp #$96
 bne find
 ldy #4
@fld: jsr byte
 dey
 bne @fld
 jsr byte
 rol
 sta $00
 jsr byte
 and $00
 cmp #5                 ; physical sector five
 bne find
 jsr byte
 jsr byte
 jsr byte
 jsr byte
 lda $c08d,x
 lda $c08e,x            ; not protected?
 bmi stop
 lda #$ff
 sta $c08f,x            ; five or more bytes of ten bits
 cmp $c08c,x
 ldy #6
 jmp *+3
@sync: jsr r            ; 12
 jsr r                  ; 24
 lda #$ff               ; 26
 sta $c08d,x            ; 31
 cmp $c08c,x            ; 35
 dey                    ; 37
 bne @sync              ; 40
 ldy #0
 jsr r
 jmp *+3
 nop
 nop
 nop
@low: lda $1000,y       ; 4
 sta $c08d,x            ; 9
 cmp $c08c,x            ; 13
 jsr r                  ; 25
 iny                    ; 27
 beq @out               ; 29
 jmp @low               ; 32
@out: nop
@high: lda $1100,y
 sta $c08d,x
 cmp $c08c,x
 nop
 nop
 nop
 nop
 nop
 iny                    ; 25
 cpy #95                ; 27
 nop
 bne @high              ; 32
 lda $c08e,x
 lda $c08c,x
 inc $01
stop: lda $c0e8
@s: jmp @s
byte: lda $c08c,x
 bpl byte
r: rts`);for(let i=0;i<256;i++)m.main[0x1000+i]=n[k+i];for(let i=0;i<100;i++)m.main[0x1100+i]=n[k+256+i];const d=image(),old=d.slice();m.disk.insert(0,new D.Floppy(d,'X.DSK'));run(m,240);assert.equal(m.main[1],1,'written');const at=D.DOS[5]*256;assert.deepEqual(d.subarray(at,at+256),want);old.set(want,at);assert.deepEqual(d,old);
 const nib=new Uint8Array(232960).fill(255);for(let q=0;q<35;q++)nib.set(D.nibbles(D.encodeTrack(old,q,D.DOS),1).slice(0,6656),q*6656); // the same in a NIB, whose tracks start anywhere
 for(const turned of [0,1000,3333,6000]){const track=nib.slice(6656,13312),x=nib.slice();for(let i=0;i<6656;i++)x[6656+i]=track[(i+turned)%6656];const f=new D.Floppy(x,'X.NIB'),k=f.track(4),bits=new Uint8Array(k.data.length);for(let i=0;i<k.length;i++){const j=(i+3)%k.length;if(k.data[j>>3]>>7-(j&7)&1)bits[i>>3]|=128>>(i&7);}k.data.set(bits);f.written(4);const again=new D.Floppy(x.slice(),'X.NIB'),back=new Uint8Array(143360);assert.equal(D.decodeTrack(again.track(4),1,D.DOS,back),65535,'cut at '+turned);assert.deepEqual(back.subarray(4096,8192),old.subarray(4096,8192));}
});
test('keyboard, paddles, buttons, pitch of the speaker',()=>{
 const {m}=program(`*=$0900
start: lda $c000
 bpl @no
 sta $20
 bit $c010
@no: lda $c070
 ldy #0
@p: lda $c064
 bpl @end
 iny
 bne @p
@end: sty $21
 lda $c061
 sta $22
 jmp start`);m.key(KEYS.KeyA,true);run(m,2);assert.equal(m.main[0x20],0xc1);m.key(KEYS.KeyA,false);m.key(261,true);m.key(KEYS.KeyA,true);run(m,2);assert.equal(m.main[0x20],0xe1);m.key(KEYS.KeyA,false);m.key(258,true);m.key(KEYS.KeyC,true);run(m,2);assert.equal(m.main[0x20],0x83);m.key(258,false);m.key(KEYS.KeyC,false);
 const middle=m.main[0x21];assert.ok(middle>110&&middle<145,String(middle));m.joystick(1,4|128);run(m,3);assert.ok(m.main[0x21]<3);assert.ok(m.main[0x22]&128);m.joystick(1,8);run(m,3);assert.ok(m.main[0x21]>=250||m.main[0x21]===0);assert.ok(!(m.main[0x22]&128));
 const s=program('*=$0900\nstart: sta $c030\n ldx #200\n@w: dex\n bne @w\n jmp start').m;run(s,10);let n=0,on=false,all=0;for(let i=0;i<60;i++){s.runFrame();for(const v of s.takeAudio()[0]){all++;if(!on&&v>0.02){on=true;n++;}else if(on&&v<-0.02)on=false;}}const hz=n/(all/44100),want=CLOCK/(4+2+199*5+4+3)/2;assert.ok(Math.abs(hz-want)<want*0.03,hz+' Hz, expected '+want);
});
test('OpenII without a disk: BASIC with graphics typed from the keyboard; Ctrl-Reset',()=>{
 const m=create(rom);run(m,120);type(m,'10 HGR:HCOLOR=3\n20 HPLOT 0,0 TO 279,0\n30 PRINT "SOUCET ";6*7\nRUN\n');run(m,60);assert.match(screen(m),/SOUCET 42/);assert.ok([1,2,20,38].every(x=>(m.main[0x2000+x]&0x7f)===0x7f));m.key(260,true);run(m,30);assert.ok(!m.cpu.halted);
});
test('our demo: boots from its disk, the picture is cut at the same cycles, 60 scrolled pictures and 20 of plasma a second, music on both sides',()=>{
 const m=create(rom);m.insert(0,un('apple2/Apple2-Demo.js'),'ULTRA.DSK');run(m,400);const cuts=new Set(),io=m.io.bind(m);let flips=0;m.io=(r,w,v)=>{if(r>=0x54&&r<0x58&&m.line<192&&m.h<40)cuts.add(r+':'+m.line+':'+m.h);if((r===0x54||r===0x55)&&m.line<64)flips++;return io(r,w,v);};
 const f=m.main[0x51],shown=new Set();let last=-1,n=0,l=0,r=0;for(let i=0;i<120;i++){m.runFrame();const [a,b]=m.takeAudio();for(const v of a)l=Math.max(l,Math.abs(v));for(const v of b)r=Math.max(r,Math.abs(v));if(m.main[0x55]!==last){last=m.main[0x55];n++;}shown.add(m.pixels[100*2*m.width+300]);}
 assert.equal(m.main[0x51]-f&255,120);assert.ok(n>=36,n/2+' plasma');assert.equal(cuts.size,0,'a change in the visible part '+[...cuts]);assert.ok(flips>=63*120);assert.ok(l>0.05&&r>0.05&&l<0.95&&r<0.95);assert.ok(shown.size>=4&&new Set(m.pixels).size>=8);
});
test('random programs and switches never throw and the time goes on',()=>{
 for(let k=0;k<60;k++){const m=create(rom,{monitor:['colour','green','amber','white'][k&3]});for(let a=0x200;a<0xc000;a++)m.main[a]=rnd(4)?rnd(256):[0x8d,0xad,0xc0,0x50+rnd(16)][rnd(4)];if(k&1)m.disk.insert(0,new D.Floppy(image(),'R.DSK'));m.cpu.pc=0x900+rnd(0x4000);const t=m.clock;for(let i=0;i<12;i++){m.io(0x50+rnd(16),true,0);m.io(rnd(16),true,0);m.runFrame();const [a]=m.takeAudio();assert.ok(a.every(Number.isFinite));}assert.ok(m.clock>t+190000);}
});
