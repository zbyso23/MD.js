'use strict';
/* Atari 130XE: ANTIC, GTIA, banks, POKEY keyboard, free ROMs, programs, our game. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),{assemble}=require(O+'m6502/MD-A65.js'),{Video,COLOURS,WIDTH}=require(O+'atari8/ANTIC-GTIA.js'),{AtariXE}=require(O+'atari8/XE-Machine.js'),{KEYS,SYMBOLS,AT}=require(O+'atari8/XE-Keys.js');
const un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64'))),rom=un('atari8/XE-ROM.js'),make=o=>new AtariXE({os:rom.subarray(0,16384),basic:rom.subarray(16384),...o});
const run=(m,n)=>{for(let i=0;i<n;i++){m.runFrame();m.takeAudio();}},screen=m=>{const r=m.ram,at=r[88]|r[89]<<8;let s='';for(let i=0;i<960;i++){const c=r[at+i]&127;s+=(i%40?'':'\n')+(c<64?String.fromCharCode(c+32):c<96?'.':String.fromCharCode(c));}return s;};
const type=(m,s)=>{for(const c of s){const k=c==='\n'?AT.return:c===' '?AT.space:SYMBOLS[c];m.key(k,true);run(m,3);m.key(k,false);run(m,3);}};
let seed=9;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;};
const xex=(...parts)=>Uint8Array.from([255,255,...parts.flatMap(([at,d])=>[at&255,at>>8,at+d.length-1&255,at+d.length-1>>8,...d])]);
const program=(src,o)=>{const r=assemble(src),m=make(o);m.media(xex([r.origin,[...r.image]]),'T.XEX');run(m,200);return {m,at:n=>r.symbols.get(n)};};
/* picture alone: a display list at $4000, screen at $1000, one mode line after 24 blank ones */
const video=()=>{const mem=new Uint8Array(65536),v=new Video({read:a=>mem[a&0xffff],nmi(){v.n=(v.n||0)+1;(v.log=v.log||[]).push(v.line);}});v.dlist=0x4000;v.dmactl=0x22;
 v.list=(...d)=>mem.set([0x70,0x70,0x70,...d,0x41,0,0x40],0x4000);v.frame=(n=1)=>{v.steals=new Array(312).fill(0);for(let f=0;f<n;f++)for(let l=0;l<312;l++){v.begin();v.steals[v.line]=v.steal.reduce((a,b)=>a+b,0);v.interrupts();v.end();}};v.at=(x,y)=>v.pixels[(y-8)*WIDTH+x*2-88];v.half=(x,y)=>v.pixels[(y-8)*WIDTH+x-88];for(let i=0;i<9;i++)v.write(18+i,(i+1)*16+4,0);return {v,mem};};
const col=n=>COLOURS[(n+1)*16+4];

test('ANTIC: every graphics mode: size of pixels, rows, colours, bytes in all three widths',()=>{
 const modes={8:[8,10,4,2],9:[4,10,2,1],10:[4,20,2,2],11:[2,20,1,1],12:[1,20,1,1],13:[2,40,1,2],14:[1,40,1,2]};
 for(const [mode,[rows,bytes,size,bits]] of Object.entries(modes))for(const width of [1,2,3]){const {v,mem}=video(),n=bytes*(3+width)/5;for(let i=0;i<4096;i++)mem[0x1000+i]=rnd(256);v.dmactl=0x20|width;v.list(0x40|mode,0,0x10,+mode,0x70);v.frame(3);const from=[0,64,48,32][width];
  for(let line=0;line<2;line++)for(const r of [0,rows-1])for(let x=Math.max(from,44);x<Math.min(from+[0,128,160,192][width],212);x++){const p=(x-from)/size|0,b=mem[0x1000+line*n+(p*bits>>3)],q=b>>8-bits-(p*bits&7)&(1<<bits)-1,want=col(q?3+q:8);assert.equal(v.at(x,32+line*rows+r),want,`mode ${mode} width ${width} x ${x} row ${r} line ${line}`);}
  if(width===1)assert.equal(v.at(63,32),col(8));assert.equal(v.at(100,32+rows*2),col(8),'and nothing under it');}
});
test('ANTIC: text modes 2 to 7, inverse, blink, upside down, descenders, colours of characters',()=>{
 const {v,mem}=video();for(let i=0;i<1024;i++)mem[0x2000+i]=rnd(256);v.chbase=0x20;for(let i=0;i<40;i++)mem[0x1000+i]=rnd(256);
 v.write(18+5,0x6a,0);const ink=COLOURS[0x7a],paper=col(6);
 for(const ctl of [0,1,2,3,4,6]){v.chactl=ctl;v.list(0x42,0,0x10,0x70);v.frame(2);for(let x=0;x<320;x++)for(let y=0;y<8;y++){const n=mem[0x1000+(x>>3)];let g=mem[0x2000+(n&127)*8+(ctl&4?7-y:y)];if(n&128){if(ctl&1)g=0;if(ctl&2)g^=255;}assert.equal(v.half(96+x,32+y),g>>7-(x&7)&1?ink:paper,`mode 2 control ${ctl} at ${x},${y}`);}}
 v.chactl=0;v.list(0x43,0,0x10,0x70);v.frame(2);for(let x=0;x<320;x+=3)for(let y=0;y<10;y++){const n=mem[0x1000+(x>>3)]&127,low=n>=0x60,r=low?(y<2?-1:y&7):y>7?-1:y,g=r<0?0:mem[0x2000+n*8+r];assert.equal(v.half(96+x,32+y),g>>7-(x&7)&1?ink:paper,`mode 3 at ${x},${y}`);}
 for(const [mode,tall] of [[4,0],[5,1]]){v.list(0x40|mode,0,0x10,0x70);v.frame(2);for(let x=0;x<160;x++)for(let y=0;y<8<<tall;y++){const n=mem[0x1000+(x>>2)],q=mem[0x2000+(n&127)*8+(y>>tall)]>>6-(x&3)*2&3,c=q===3&&n&128?7:q?3+q:8;assert.equal(v.at(48+x,32+y),c===5?COLOURS[0x6a]:col(c),`mode ${mode}`);}}
 for(const [mode,tall] of [[6,0],[7,1]]){v.list(0x40|mode,0,0x10,0x70);v.frame(2);for(let x=0;x<160;x++)for(let y=0;y<8<<tall;y++){const n=mem[0x1000+(x>>3)],on=mem[0x2000+(n&63)*8+(y>>tall)]>>7-(x&7)&1,c=on?4+(n>>6):8;assert.equal(v.at(48+x,32+y),c===5?COLOURS[0x6a]:col(c),`mode ${mode}`);}}
});
test('ANTIC: fine scroll in both directions, 4 KB wrap of the screen, 1 KB wrap of the list',()=>{
 const {v,mem}=video();for(let i=0;i<4096;i++)mem[0x1000+i]=rnd(256);v.list(0x5e,0,0x10,0x70);const p=(i)=>{const q=mem[0x1000+(i>>2)]>>6-(i&3)*2&3;return col(q?3+q:8);};
 for(let s=0;s<16;s++){v.hscrol=s;v.frame(2);for(let x=48;x<208;x++)assert.equal(v.at(x,32),p(x-32-s),`scroll ${s} at ${x}`);}
 v.hscrol=0;v.write(18+5,0x6e,0);v.chbase=0x20;for(let i=0;i<8;i++)mem[0x2008+i]=1<<i;mem.fill(1,0x1000,0x1100);v.list(0x62,0,0x10,2,0x70);for(const s of [0,3,7]){v.vscrol=s;v.frame(2);const rows=[...Array(16)].map((_,y)=>{for(let x=0;x<8;x++)if(v.half(96+x,32+y)!==col(6))return 7-x;return -1;});assert.deepEqual(rows.slice(0,9),[...Array(8-s)].map((_,i)=>i+s).concat([...Array(s+1)].map((_,i)=>i)),'scroll '+s);}
 mem.fill(0,0x1000,0x2000);mem.fill(0x55,0x1000,0x1010);v.list(0x4e,0xf0,0x1f,0x70);v.frame(2);assert.deepEqual([v.at(48+60,32),v.at(48+64,32)],[col(8),col(4)],'back to the start of the 4 KB');
 mem.set([0x70,0x70],0x43fe);mem.set([0x70,0x4e,0,0x10,0x41,0xfe,0x43],0x4000);v.dlist=0x43fe;mem.fill(0xaa,0x1000,0x1028);v.frame(2);assert.equal(v.at(100,32),COLOURS[0x6e]);
});
test('ANTIC: bus cycles of typical lines and where they are',()=>{
 const {v}=video(),of=(d,...l)=>{v.dmactl=d;v.list(...l);v.frame(2);return v.steals.slice(32,36);};
 assert.deepEqual(of(0x22,0x4e,0,0x10,0x0e,0x70).slice(0,3),[40+3+9,40+1+9,1+9]);assert.equal(of(0x22,0x42,0,0x10,0x70)[0],40+40+3+1,'a text line leaves room for one refresh');assert.equal(of(0x22,0x42,0,0x10,0x70)[1],40+9);assert.equal(of(0x21,0x4f,0,0x10)[0],32+3+9);assert.equal(of(0x23,0x4f,0,0x10)[0],47+3+9,'the last byte of a wide line comes too late for the bus');assert.equal(of(0x3e,0x4e,0,0x10)[0],40+3+9+5,'players and missiles');assert.equal(of(0x26,0x4e,0,0x10)[0],40+3+9+1);assert.deepEqual(of(0x22,0x48,0,0x10).slice(0,2),[10+3+9,9]);
 v.list(0x5e,0,0x10);v.hscrol=2;v.frame(2);assert.equal(v.steals[32],47+3+9,'scrolling reads a wider line');v.dmactl=0;v.frame(2);assert.equal(v.steals[100],9);assert.equal(v.steals[300],9);
});
test('GTIA: players and missiles from memory: place, widths, one and two line resolution, collisions',()=>{
 for(const single of [1,0]){const {v,mem}=video(),part=single?256:128,at=0x3000+part*4;v.pmbase=0x30;v.dmactl=0x2e|single<<4;v.gractl=3;v.list(0x4e,0,0x10,0x70);const y=single?100:50;mem[at+y]=0x81;mem[0x3000+part*3+y]=2;v.write(0,100,0);v.write(4,150,0);
  for(const [size,w] of [[0,1],[1,2],[3,4]]){v.write(8,size,0);v.write(12,size,0);v.frame(2);const on=x=>v.at(x,100)===col(0);for(let x=95;x<160;x++){const p=Math.floor((x-100)/w),want=x>=100&&(p===0||p===7)||x>=150&&x<150+w;assert.equal(on(x),want,`single ${single} size ${size} x ${x}`);}assert.equal(v.at(100,99),col(8));assert.equal(v.at(100,101),single?col(8):col(0));}}
 const {v,mem}=video();v.gractl=0;v.list(0x4e,0,0x10,0x70);mem.fill(0xaa,0x1000,0x1028);v.write(13,0xff,0);v.write(14,0xff,0);v.write(17,1,0);v.write(0,100,0);v.write(1,104,0);v.write(4,100,0);v.write(30,0,0);v.frame(2);assert.deepEqual([4,5,12,13,0,8].map(r=>v.read(r,0)),[2,2,2,1,2,1]);v.write(30,0,0);assert.equal(v.read(4,0),0);
 v.write(1,200,0);v.frame(1);assert.deepEqual([12,13].map(r=>v.read(r,0)),[0,0]);
});
test('GTIA: priorities of players and playfields, overlapped colours, fifth player',()=>{
 const {v,mem}=video();for(let i=0;i<40;i++)mem[0x1000+i]=0x1b;v.list(0x4e,0,0x10,0x70);v.write(13,0xff,0);v.write(15,0xff,0);v.write(0,64,0);v.write(2,80,0);
 const order=p=>{v.write(27,p,0);v.frame(1);return [64,65,66,67,80,81,82,83].map(x=>v.at(x,32));},P0=col(0),P2=col(2),F=[col(4),col(5),col(6)];
 assert.deepEqual(order(1),[P0,P0,P0,P0,P2,P2,P2,P2]);assert.deepEqual(order(4),[P0,...F,P2,...F]);assert.deepEqual(order(2),[P0,P0,P0,P0,P2,...F]);assert.deepEqual(order(8),[P0,F[0],F[1],P0,P2,F[0],F[1],P2]);
 v.write(14,0xff,0);v.write(1,64,0);v.write(27,1,0);v.frame(1);assert.equal(v.at(64,32),P0);v.write(27,0x21,0);v.frame(1);assert.equal(v.at(64,32),COLOURS[0x14|0x24]);
 v.write(17,3,0);v.write(4,120,0);v.write(27,1,0);v.frame(1);assert.equal(v.at(120,32),P0);v.write(27,0x11,0);v.frame(1);assert.equal(v.at(120,32),col(7),'missiles have the fourth playfield colour');
});
test('GTIA: 16 shades, 9 colours, 16 hues',()=>{
 const {v,mem}=video();for(let i=0;i<40;i++)mem[0x1000+i]=(i*2&15)<<4|i*2+1&15;v.list(0x4f,0,0x10,0x70);v.write(26,0x70,0);const row=p=>{v.write(27,p,0);v.frame(1);return [...Array(16)].map((_,i)=>v.at(48+i*2,32));};
 assert.deepEqual(row(0x40),[...Array(16)].map((_,i)=>COLOURS[0x70|i]));v.write(26,0x06,0);const hues=row(0xc0);for(let i=1;i<16;i++)assert.equal(hues[i],COLOURS[i<<4|6]);const nine=row(0x80);for(let i=0;i<8;i++)assert.equal(nine[i],i===8?0:COLOURS[(i+1)*16+4]);
});
test('interrupts: display list, vertical blank, WSYNC and VCOUNT as a program sees them',()=>{
 const {m,at}=program(`*=$2000
        sei
        lda #0
        sta $d40e
        sta $d20e
        lda #<list
        sta $d402
        lda #>list
        sta $d403
        lda #$22
        sta $d400
        lda #<dli
        sta $0200
        lda #>dli
        sta $0201
        lda #<vbi
        sta $0222
        lda #>vbi
        sta $0223
        lda #$c0
        sta $d40e
wait:   jmp wait
dli:    pha
        lda $d40b
        sta seen
        sta $d40a
        lda #$46
        sta $d01a
        sta $d40a
        sta $d40a
        lda #$84
        sta $d01a
        inc dlis
        pla
        rti
vbi:    lda $d40b
        sta blank
        inc vbis
        pla
        tay
        pla
        tax
        pla
        rti
seen:   .byte 0
blank:  .byte 0
dlis:   .byte 0
vbis:   .byte 0
list:   .byte $70,$70,$f0,$70,$70,$70,$41,<list,>list
`);const r=m.ram,d=r[at('dlis')],b=r[at('vbis')];run(m,10);assert.deepEqual([r[at('dlis')]-d&255,r[at('vbis')]-b&255],[10,10]);assert.equal(r[at('seen')],31>>1);assert.equal(r[at('blank')],248>>1);
 const c=y=>COLOURS.indexOf(m.pixels[(y-8)*WIDTH+100]);assert.deepEqual([30,31,32,33,34,35].map(c),[0x84,0x84,0x46,0x46,0x84,0x84]);
});
test('cycles: a loop runs as often as the bus allows',()=>{
 const count=(dma)=>{const {m}=program(`*=$2000
        sei
        lda #0
        sta $d40e
        sta $d20e
        lda #<list
        sta $d402
        lda #>list
        sta $d403
        lda #${dma}
        sta $d400
loop:   inc $80
        bne loop
        inc $81
        bne loop
        inc $82
        jmp loop
list:   .byte $70,$70,$70,$42,0,$a0,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,$41,<list,>list
`);const v=()=>m.ram[0x80]|m.ram[0x81]<<8|m.ram[0x82]<<16,a=v();run(m,50);return (v()-a)/50;};
 const off=count(0),on=count(0x22);assert.ok(Math.abs(off-312*(114-9)/8.03)<12,'without picture '+off);const dma=24*(40+40+1+1+7*(40+9))-24*8*9+3+2+3;assert.ok(Math.abs((off-on)*8.03-dma)<120,'picture takes '+(off-on)*8.03+' of '+dma);
});
test('130XE: four banks for the processor and for ANTIC apart, 65XE has none, ROMs go away',()=>{
 for(const ram of [128,64]){const m=make({ram}),w=(b,a,v)=>{m.ioWrite(0xd301,b);m.poke(a,v);},rd=(b,a)=>{m.ioWrite(0xd301,b);return m.plain(a,m.cpuBank);};m.ioWrite(0xd303,0);m.ioWrite(0xd301,255);m.ioWrite(0xd303,4);w(0xff,0x4000,99);for(let i=0;i<4;i++)w(0xe3|i<<2,0x4000,i+1);
  assert.deepEqual([0xe3,0xe7,0xeb,0xef,0xff].map(b=>rd(b,0x4000)),ram===128?[1,2,3,4,99]:[4,4,4,4,4]);if(ram===64)continue;m.ioWrite(0xd301,0xd7);assert.deepEqual([m.plain(0x4000,m.cpuBank),m.antic(0x4000)],[99,2]);m.ioWrite(0xd301,0xe7);assert.deepEqual([m.plain(0x4000,m.cpuBank),m.antic(0x4000)],[2,99]);
  m.ioWrite(0xd301,0xfe);m.write(0xe000,0x77);assert.equal(m.read(0xe000),0x77);m.ioWrite(0xd301,0xff);assert.equal(m.read(0xe000),rom[0x2000]);m.ioWrite(0xd301,0xfd);assert.equal(m.read(0xa000),rom[0x4000]);m.write(0xa000,1);m.ioWrite(0xd301,0xff);assert.notEqual(m.read(0xa000),rom[0x4000]);m.ioWrite(0xd301,0x7f);assert.equal(m.read(0x5000),rom[0x1000],'self test');}
});
test('free ROMs: BASIC starts, counts and reads the keyboard, CONSOL, joysticks and reset work',()=>{
 const m=make();run(m,150);assert.match(screen(m),/Ready/);type(m,'PRINT 7*6;"AHOJ:?"\n');run(m,20);assert.match(screen(m),/42AHOJ:\?/);type(m,'10 A=SIN(1):PRINT A\nRUN\n');run(m,40);assert.match(screen(m),/0\.841470/);
 m.key(257,true);assert.equal(m.io(0xd01f),6);m.key(257,false);assert.equal(m.io(0xd01f),7);m.joystick(1,1|8|128);assert.equal(m.io(0xd300)&15,6);assert.equal(m.io(0xd010),0);m.joystick(0,2);assert.equal(m.io(0xd300)>>4,13);m.joystick(1,0);
 type(m,'20 GOTO 10\nRUN\n');run(m,60);m.key(256,true);run(m,10);assert.match(screen(m),/[Ss]topped|STOPPED|Ready\s*$/);m.key(260,true);run(m,150);assert.match(screen(m),/Ready/);
 for(const [k,v] of [...Object.entries(KEYS),...Object.entries(SYMBOLS)])assert.ok(Number.isInteger(v),k);
});
test('programs: initialisation between parts, run address, start of the first part; cartridge and disk image',()=>{
 const code=s=>[...assemble(s).image],m=make();m.media(xex([0x2000,code(' inc $3000\n rts')],[0x3000,[5]],[0x2e2,[0,0x20]],[0x3001,[7]],[0x2e2,[0,0x20]],[0x2100,code('x: inc $3002\n jmp x-$2100+$2100')],[0x2200,code('*=$2200\nx: lda #42\n sta $3003\n jmp x')],[0x2e0,[0,0x22]]),'A.XEX');run(m,200);assert.deepEqual([...m.ram.subarray(0x3000,0x3004)].map((v,i)=>i===2?0:v),[7,7,0,42]);
 const p=program('*=$2400\nx: lda #9\n sta $3000\n jmp x');assert.equal(p.m.ram[0x3000],9);
 const cart=new Uint8Array(8192),c=code('*=$a000\nx: lda #33\n sta $3000\n jmp x');cart.set(c);cart.set([0,0xa0,0,4,0,0xa0],0x1ffa);cart.set(code(' rts'),0x100);cart[0x1ffe]=0;cart[0x1fff]=0xa1;const k=make();k.media(cart,'A.BIN');run(k,150);assert.equal(k.ram[0x3000],33);
 const boot=code('*=$0700\n .byte 0,2,0,7,0,7\n lda #77\n sta $3000\n lda $0780\n sta $3001\nx: jmp x'),atr=new Uint8Array(16+128*720);atr.set([0x96,2,0,0x16,128,0]);atr.set(boot,16);atr[16+128]=88;const d=make();d.media(atr,'A.ATR');run(d,250);assert.deepEqual([d.ram[0x3000],d.ram[0x3001]],[77,88]);assert.throws(()=>d.media(new Uint8Array(77)),/není program/);
});
test('random programs and registers never break the machine',()=>{
 const m=make();run(m,60);for(let i=0;i<400;i++){for(let k=0;k<20;k++)m.ioWrite(0xd000+rnd(0x800),rnd(256));for(let k=0;k<50;k++)m.ram[rnd(65536)]=rnd(256);if(m.cpu.halted||!(i%7)){m.reset();}m.runFrame();for(const v of m.takeAudio()[0])assert.ok(Math.abs(v)<=1);}
 assert.ok(m.pixels.every(p=>p>>>24===255));m.reset();run(m,150);assert.match(screen(m),/Ready/);
});
test('SOUMRAK: title, play, hurt, end, record; 50 pictures a second and no wrong colour on band borders',()=>{
 const m=make(),r=m.ram;m.media(un('atari8/XE-Soumrak.js'),'S.XEX');run(m,200);assert.equal(r[0x80],0);const f=r[0x9c];run(m,100);assert.equal(r[0x9c]-f&255,100);let t=m.video.line;assert.equal(t,0);
 let late=0;const w=m.ioWrite.bind(m);m.ioWrite=(a,v)=>{if(a===0xd301&&m.video.line>40&&m.video.line<240&&![64,108,144,172,217].includes(m.video.line))late++;w(a,v);};
 m.joystick(1,128);run(m,5);m.joystick(1,0);run(m,60);assert.deepEqual([r[0x80],r[0x8c]],[1,3]);let logic=0,frames=0,last=r[0x81],loud=0;
 for(let i=0;i<6000&&r[0x80]===1;i++){m.runFrame();for(const v of m.takeAudio()[0])loud=Math.max(loud,Math.abs(v));frames++;logic+=r[0x81]-last&255;last=r[0x81];}
 assert.ok(logic>=frames-3&&logic<=frames+1,`the rules keep up: ${logic} of ${frames}`);assert.equal(late,0,'bands change on their lines');assert.ok(loud>0.1&&loud<=1);assert.equal(r[0x80],2);assert.equal(r[0x8c],0);assert.ok(!m.cpu.halted);run(m,120);m.joystick(1,128);run(m,5);assert.equal(r[0x80],1);
});
