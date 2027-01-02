'use strict';
/* The cartridge of SHADOWS for the 7800, 32 banks of 16 KB: the program in the first eight, the 6502 loader in the last, and between them the things the
 * 68000 reads from the window at $8000 when it needs them (a picture of each camera, masks, bodies, frames, voices). Called by ../build.cjs. GPL-3.0-only. */
const fs=require('fs'),os=require('os'),zlib=require('zlib'),path=require('path'),{execFileSync}=require('child_process');
const here=f=>path.join(__dirname,f),O=here('../../../../'),Pic=require('../../amiga/picture.cjs'),{encode}=require(O+'a7800/Dream.js'),{assemble}=require(O+'m6502/MD-A65.js'),F=require('../xt/font.cjs');
module.exports=({h,R,mesh,at,matrices,shadow,Snd,TEXT,TOPS,VIEW,count,spots,SEVEN})=>{
 const BANKS=32,FIRST=8,arr=(t,n,v)=>`static const ${t} ${n}[]={${[...v].join(',')}};\n`,table=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 for(const t of Object.values(TEXT))for(const s of t)for(const c of s)if(c!=='|'&&!F.has(c))throw new Error('písmo nemá '+c);
 if(count.some(c=>c>37))throw new Error('masek '+count);
 const used=[],data=[],put=d=>{d=Buffer.from(d);if(d.length>16384)throw new Error('nevejde se do banky '+d.length);let b=FIRST;while((used[b]||0)+d.length>16384)b++;const at=used[b]||0;used[b]=at+d.length+3&~3;if(b>=BANKS-1)throw new Error('cartridge je plná');data.push([b,at,d]);return `{${b},${at},${d.length}}`;};
 const blobs=(n,list)=>`static const struct blob ${n}[]={${list.map(put)}};\n`,one=(n,d)=>`static const struct blob ${n}=${put(d)};\n`;
 const halves=(n,d)=>blobs(n,table(Math.ceil(d.length/16384),i=>d.subarray(i*16384,(i+1)*16384)))+`#define ${n.toUpperCase()} ${Math.ceil(d.length/16384)}\n`;
 const extra=[[14,25],[25,26],[26,37],[37,48]].map(([a,b])=>mesh.slice(at[a],at[b]));
 let t='struct blob{u8 bank;u16 at,size;};\n';
 t+=blobs('pictures',R.map(r=>Pic.pack4(r.pic,160)))+blobs('mask_blobs',R.map(r=>{const d=r.masks.flatMap(m=>{const p=Pic.pack4(m.p,m.w>>1);if(p.length&1)p.push(0);return p;});return d.length?d:[0,0];}));
 const fx=Object.values(Snd.SFX).map(s=>{const d=[...encode(s.slice(0,8184).map(v=>v/128))];while(d.length&3)d.push(0);if(d.length>4096)throw new Error('zvuk');return d;});
 t+=blobs('effects',fx)+blobs('extras',extra)+halves('body_blobs',Buffer.from(mesh.slice(0,at[14])))+halves('frames_blobs',matrices)+one('shadow',shadow);
 t+=`#define EXTRA_BYTES ${Math.max(...extra.map(e=>e.length))+3&~3}\n#define FRAME_BYTES ${matrices.length}\n`;
 t+=`static const u8 marias[][16]={${R.map(r=>'{'+r.maria+'}')}};\n`+arr('u16','console_rgb',table(256,i=>SEVEN.rgb(i).reduce((a,q)=>a<<4|Math.round(q/17),0)));
 const pokey=n=>n?Math.min(65535,Math.round(1789773/2/(16.3516*2**((n-1)/12)))-7):0;
 h=h.slice(0,h.indexOf('static const s8 __attribute__((aligned(2))) effects'))+t+arr('u16','box',Snd.BOX.map(pokey))+arr('u16','deep',Snd.LOW.map(pokey))+arr('s16','top_of',TOPS)+`#define VIEW ${VIEW}\n#define PICTURE ${VIEW*80}\n`;
 h=h.replace(/static const u8 __attribute__\(\(aligned\(2\)\)\) shadow\[\]=\{[^}]*\};/,'');
 h=h.replace(/static const u8 font\[\]=\{[^}]*\};/,arr('u8','font',F()));
 const tmp=fs.mkdtempSync(os.tmpdir()+'/shadows7800'),run=(...a)=>execFileSync(a[0],a.slice(1),{stdio:['ignore','pipe','inherit']}).toString();
 fs.writeFileSync(tmp+'/tables.h',h);fs.writeFileSync(tmp+'/spots.h',spots);
 fs.writeFileSync(tmp+'/l.ld','SECTIONS{. = 0;.text :{*s.o(.text)*(.text.start)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4);__bss_from = .;.bss :{*(.bss*)*(COMMON)} . = ALIGN(4);__bss_to = .;}');
 run('m68k-linux-gnu-as','-m68000','-o',tmp+'/s.o',here('start.s'));
 run('m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fno-pic','-fomit-frame-pointer','-fno-builtin','-fno-toplevel-reorder','-fno-tree-loop-distribute-patterns','-mstrict-align','-fno-store-merging','-w','-Werror=implicit-function-declaration','-I',tmp,'-c',here('game.c'),'-o',tmp+'/c.o');
 run('m68k-linux-gnu-ld','--no-warnings','--no-undefined','-T',tmp+'/l.ld','-o',tmp+'/e',tmp+'/s.o',tmp+'/c.o');run('m68k-linux-gnu-objcopy','-O','binary','-j','.text',tmp+'/e',tmp+'/b');
 const code=fs.readFileSync(tmp+'/b'),names=run('m68k-linux-gnu-nm',tmp+'/e'),end=parseInt(/(\w+) \w __bss_to/.exec(names)[1],16);fs.rmSync(tmp,{recursive:true});if(process.env.SYMBOLS)fs.writeFileSync(process.env.SYMBOLS,names);
 if(end>0x1e800||code.length>FIRST*16384)throw new Error('program končí na '+end.toString(16)+' (kód '+code.length+')');
 /* the 6502: looks for Dream and the card, copies the program, starts the 68000; otherwise only a message */
 const chars=new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+'c64/C64-ROM.js'),'base64'))).subarray(16384),SET=' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+',page=new Uint8Array(4096);[...SET].forEach((c,n)=>{const v=c.charCodeAt(0),g=chars.subarray((v>=64?v-64:v)*8);for(let l=0;l<16;l++){let q=0;for(let i=0;i<8;i++)if(g[l>>1]>>7-i&1)q|=3<<14-i*2;q&=l<5?0xffff:l<10?0xaaaa:0x5555;page[(15-l)*256+n*2]=q>>8;page[(15-l)*256+n*2+1]=q;}});const line=s=>[...s.padStart(10+(s.length>>1)).padEnd(20)].map(c=>SET.indexOf(c)*2).join();
 const loader=assemble(fs.readFileSync(here('loader.a65'),'utf8')+`first:  .byte ${line('SHADOWS NEEDS')}\nsecond: .byte ${line('DREAM WITH G3P')}\n*= $fffa\n        .word none,start,none\n`,{defines:{PAGES:Math.ceil(code.length/2048)}});
 const rom=Buffer.alloc(BANKS*16384,0xff);rom.set(code);for(const [b,a,d] of data)rom.set(d,b*16384+a);rom.set(loader.image,(BANKS-1)*16384);rom.set(page,(BANKS-1)*16384+0x1000);
 const head=Buffer.alloc(128);head[0]=3;head.write('ATARI7800',1);head.write('SHADOWS',17);head.writeUInt32BE(rom.length,49);head[54]=2;head[55]=1;head[56]=1;head[63]=1;head.write('ACTUAL CART DATA STARTS HERE',100);const z=zlib.gzipSync(Buffer.concat([head,rom]),{level:9});
 fs.writeFileSync(here('../../../G3P-Shadows-Dream.js'),`/* SHADOWS for the Atari 7800 with Dream and the G3P V2 Lite, optional/g3p/demo/shadows/a7800, GPL-3.0-only */\n(typeof window!=='undefined'?window:globalThis).MDG3PShadowsDream='${z.toString('base64')}';\nif(typeof module!=='undefined')module.exports=globalThis.MDG3PShadowsDream;\n`);
 console.log('výřezy',TOPS.join(),'program',code.length,'konec',end.toString(16),'banky',used.length,'cartridge',rom.length,'zabaleno',z.length);
};
