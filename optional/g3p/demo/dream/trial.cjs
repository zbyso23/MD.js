'use strict';
/* node trial.cjs [folder for pictures]: builds trial.c, runs it in the emulated Dream with the G3P V2 Lite and measures it. Needs gcc-m68k-linux-gnu. GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process'),here=f=>path.join(__dirname,f),O=here('../../../');
const {ROOMS,basis}=require('../amiga/scene.cjs'),A=require('../amiga/actor.cjs'),P=require('./picture.cjs'),Pic=require('../amiga/picture.cjs'),{Atari7800,Cart7800,CLOCK,LINE,LINES}=require(O+'a7800/A7800-Machine.js'),{Dream}=require(O+'a7800/Dream.js');
function build(){
 const arr=(t,n,v)=>`static const ${t} ${n}[]={${[...v].join(',')}};\n`,arr2=(t,n,k,v)=>`static const ${t} ${n}[][${k}]={${v.map(r=>'{'+[...r].join(',')+'}').join(',')}};\n`,q8=v=>Math.round(v*256),q14=v=>Math.round(v*16384),even=a=>{while(a.length&3)a.push(0);return a;},big='u8 __attribute__((aligned(4)))';
 const room=P.rooms().slice(0,3),R=ROOMS[0],baked=[A.bake(false),A.bake(true)],meshes=[A.human(),A.ghoul()].map(b=>{const at=[0],out=[];for(const p of b){out.push(...A.packets(p));at.push(out.length);}return {out,at};}),from=[0],all=[];for(const r of room){all.push(...r.masks);from.push(all.length);}
 const frames=baked[0].list[4].first+baked[0].list[4].count; // idle, walk, punch, kick, heavy
 let h=arr('s16','sine',Array.from({length:1024},(_,i)=>q14(Math.sin(i/512*Math.PI))))+`static const struct frame_list lists[9]={${baked[0].list.map(l=>`{${l.first},${l.count},${l.ticks},${l.loop},${l.hit}}`).join(',')}};\n`+arr('u8','script',[0,1,2,0,4,1,3,2,0,3,1,4,2,1,0,3]);
 h+=arr2('u16','part_at',12,meshes.map(m=>m.at))+arr('u16','body_size',meshes.map(m=>m.out.length))+arr2('s8','middle',3,A.CENTRE.map(c=>c.map(v=>Math.round(v*8))))+arr2('u8','ramps',16,A.NAMES.map(n=>P.RAMPS[n].flat()))+`#define RAMPS ${A.NAMES.length}\n`;
 h+=`static const struct view views[3]={${R.cameras.map(c=>{const b=basis(c);return `{{${[...b.r,...b.d,...b.f].map(q14)}},{${c.eye.map(q8)}}}`;}).join(',')}};\n`+arr('s16','bodies_floor',[...R.obstacles.flat().map(q8),...Array(32).fill(0)].slice(0,32))+arr('s16','lamp',[44,-24,30].map(q8));
 h+=arr('u16','mask_from',from)+`static const struct mask masks[]={${all.map(m=>`{${m.id-1},${m.w},${m.h},${m.x},${m.y},${(m.w+1>>1)*m.h}}`).join(',')}};\n`+arr2('u8','palettes',16,room.map(r=>r.pal));
 h+=arr(big,'pictures',room.flatMap(r=>Pic.pack4(r.pic,160)))+arr(big,'mask_data',all.flatMap(m=>even(Pic.pack4(m.p,m.w))))+meshes.map((m,i)=>arr(big,'body'+i,m.out)).join('')+arr(big,'shadow',Pic.pack4(Array.from({length:512},(_,i)=>{const d=Math.hypot((i%32-15.5)/15.5,((i>>5)-7.5)/7.5);return d<.62||d<1&&((i%32)+(i>>5)&1)?0:P.KEY;}),32));
 h+=baked.map((b,i)=>arr('s16 __attribute__((aligned(4)))','frames'+i,b.frames.slice(0,frames).flat(2).map(v=>Math.max(-32768,Math.min(32767,q8(v)))))).join('')+'static const s16 *const frames[2]={frames0,frames1};\n';
 const t=fs.mkdtempSync(os.tmpdir()+'/trial'),run=(...a)=>execFileSync(a[0],a.slice(1),{stdio:['ignore','pipe','inherit']}).toString();fs.writeFileSync(t+'/tables.h',h);
 fs.writeFileSync(t+'/s.s','        .text\n        .long 0x1fff0,begin\n        .rept 28\n        .long stop\n        .endr\n        .long vbl,stop\nstop:   bra.s stop\nbegin:  jmp start\nvbl:    movem.l %d0-%d2/%a0-%a2,-(%sp)\n        jsr blank\n        movem.l (%sp)+,%d0-%d2/%a0-%a2\n        rte\n');
 fs.writeFileSync(t+'/l.ld','SECTIONS{. = 0;.text :{*s.o(.text)*(.text.start)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4);bss_from = .;.bss :{*(.bss*)*(COMMON)} bss_to = .; _end = .;}');
 run('m68k-linux-gnu-as','-m68000','-o',t+'/s.o',t+'/s.s');run('m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fno-pic','-fomit-frame-pointer','-fno-builtin','-fno-tree-loop-distribute-patterns','-mstrict-align','-fno-store-merging','-w','-I',t,'-c',here('trial.c'),'-o',t+'/c.o');
 run('m68k-linux-gnu-ld','--no-warnings','-T',t+'/l.ld','-o',t+'/e',t+'/s.o',t+'/c.o');run('m68k-linux-gnu-objcopy','-O','binary','-j','.text',t+'/e',t+'/b');const code=new Uint8Array(fs.readFileSync(t+'/b')),names=run('m68k-linux-gnu-nm',t+'/e'),end=parseInt(/(\w+) \w _end/.exec(names)[1],16);fs.rmSync(t,{recursive:true});return {code,end,names};
}
/* the program goes straight to the memory of Dream, the 6502 only loops */
function machine(code){const rom=new Uint8Array(49152).fill(0xea);rom.set([0x4c,0,0xc0],0x8000);rom.set([0,0xc0,0,0xc0,0,0xc0],49146);const m=new Atari7800({cart:new Cart7800(rom)}),d=new Dream(m,{g3p:true});m.reset();d.ram.set(code);d.setControl(0x81,false);return m;}
/* a cartridge of 128 KB with banks: the 6502 looks for Dream and the card, copies the program through the window at $0800 and lets the 68000 go */
function cartridge(code){
 const {assemble}=require(O+'m6502/MD-A65.js'),p=assemble(`*=$c000
start:  sei
        cld
        lda #7
        sta $01
        ldx #$ff
        txs
        lda #0
        sta $3c
        lda $0700
        cmp #'D'
        bne alone
        lda $0701
        cmp #'R'
        bne alone
        lda #$80
        sta $0702
        lda $071c
        cmp #$50
        bne alone
        lda $071f
        and #2
        beq alone
        lda #0
        sta $80
page:   lda $80
        sta $0706
        lsr
        lsr
        lsr
        sta $8000
        lda $80
        and #7
        asl
        asl
        asl
        ora #$80
        sta $82
        lda #8
        sta $84
        lda #0
        sta $81
        sta $83
        ldx #8
        ldy #0
copy:   lda ($81),y
        sta ($83),y
        iny
        bne copy
        inc $82
        inc $84
        dex
        bne copy
        inc $80
        lda $80
        cmp #${Math.ceil(code.length/2048)}
        bne page
        lda #$81
        sta $0702
stop:   jmp stop
alone:  lda #$44
        sta $20
        jmp stop
*= $fffa
        .word stop,start,stop
`),rom=Buffer.alloc(131072,0xff);rom.set(code);rom.set(p.image,131072-16384);
 const head=Buffer.alloc(128);head[0]=3;head.write('ATARI7800',1);head.write('STINY ZKOUSKA',17);head.writeUInt32BE(rom.length,49);head[54]=2;head[55]=1;head[56]=1;head[63]=1;head.write('ACTUAL CART DATA STARTS HERE',100);return Buffer.concat([head,rom]);
}
module.exports={build,machine,cartridge};
if(require.main===module){
 const {code,end,names}=build();console.log('program a data',code.length,'konec',end.toString(16));if(process.env.SYMBOLS)fs.writeFileSync(process.env.SYMBOLS,names);if(end>0x1c000)throw new Error('nevejde se');
 fs.writeFileSync(here('../../G3P-Demo-Dream.js'),`/* STINY for the Atari 7800 Dream, a trial, optional/g3p/demo/dream, GPL-3.0-only */\n(typeof window!=='undefined'?window:globalThis).MDG3PDemoDream='${require('zlib').gzipSync(cartridge(code),{level:9}).toString('base64')}';\nif(typeof module!=='undefined')module.exports=globalThis.MDG3PDemoDream;\n`);
 const m=machine(code),d=m.dream,g=d.g3p;let n=0;while(g.stats.frames<3&&n++<600){m.runFrame();m.takeAudio();}console.log('první obraz za',n,'snímků, chyba',g.code,d.crash);
 /* waiting: the same question to the card, the clock or the queue of pictures again within six instructions */
 const at=n=>parseInt(new RegExp('(\\w+) \\w '+n+'\\n').exec(names)[1],16),polled=new Set([at('ticks'),at('pending')]);let wait=0,total=0,since=99,cycles=0;const c=d.cpu,st=c.step.bind(c),r8=d.read8.bind(d),r16=d.read16.bind(d),poll=()=>{if(since<=6)wait+=cycles;since=0;cycles=0;};
 d.read8=a=>{if(a===0x200031||polled.has(a))poll();return r8(a);};d.read16=(a,q)=>{if(polled.has(a))poll();return r16(a,q);};c.step=()=>{const b=c.cycles,r=st();since++;cycles+=c.cycles-b;total+=c.cycles-b;return r;};
 let low=99,shots=[],f=g.stats.frames,all=f,clocks=g.stats.clocks;const S=60,T=40,HZ=CLOCK/LINE/LINES;for(let s=0;s<T;s++){for(let i=0;i<S;i++){m.runFrame();m.takeAudio();if((s*S+i)%67===30&&shots.length<12)shots.push(m.pixels.slice());}low=Math.min(low,g.stats.frames-f);f=g.stats.frames;}
 console.log('obrázků za sekundu',((f-all)/T).toFixed(1),'nejméně',low,'karta zaneprázdněná',((g.stats.clocks-clocks)/(T*S/HZ)/25e6*100).toFixed(0)+' %','taktů na obrázek',Math.round((g.stats.clocks-clocks)/(f-all)),'68000 čeká',(wait/total*100).toFixed(0)+' %','chyba',g.code,d.crash||'','DMA',m.maxDma);
 if(process.argv[2]){fs.mkdirSync(process.argv[2],{recursive:true});fs.writeFileSync(path.join(process.argv[2],'shots.bin'),Buffer.concat(shots.map(s=>Buffer.from(s.buffer))));console.log(m.width,m.height,shots.length);}
}
