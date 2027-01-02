'use strict';
/* A disk for an Apple IIe game that runs on the Dream and G3P card: the boot sector (loader.a65), the part of the 6502 (main.a65) and the program of
 * the card; sectors in the order the loader reads them. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),os=require('os'),{execFileSync}=require('child_process'),{assemble}=require('../../../m6502/MD-A65.js');
const DOS=[0,7,14,6,13,5,12,4,11,3,10,2,9,1,8,15],ORDER=[0,2,4,6,8,10,12,14,1,3,5,7,9,11,13,15];
/* what does not fit is packed: pack.s moves unpack.c and the packed bytes aside, they unpack the program to address 0 */
function packed(code){
 const t=fs.mkdtempSync(os.tmpdir()+'/pack'),run=(a,...b)=>execFileSync(a,b,{cwd:t,stdio:['ignore','pipe','inherit']}),here=f=>path.join(__dirname,f),bin=(o,b)=>{run('m68k-linux-gnu-objcopy','-O','binary','-j','.text',o,b);return fs.readFileSync(path.join(t,b));};
 fs.writeFileSync(t+'/p.z',zlib.deflateRawSync(code,{level:9}));fs.writeFileSync(t+'/d.s','.section .rodata\n.globl packed\npacked:\n .incbin "p.z"\n');fs.writeFileSync(t+'/l.ld','SECTIONS{. = 0x50000;.text :{*(.text.start)*(.text*)*(.rodata*)*(.data*)} .bss :{*(.bss*)*(COMMON)}}');
 run('m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fno-pic','-fomit-frame-pointer','-fno-builtin','-fno-tree-loop-distribute-patterns','-mstrict-align','-w','-c',here('unpack.c'),'-o','u.o');run('m68k-linux-gnu-as','-m68000','-I',t,'-o','d.o','d.s');run('m68k-linux-gnu-ld','--no-warnings','--no-undefined','-T','l.ld','-o','u','u.o','d.o');
 const u=bin('u','u.bin');run('m68k-linux-gnu-as','-m68000','--defsym','LENGTH='+u.length,'-o','h.o',here('pack.s'));run('m68k-linux-gnu-ld','-Ttext=0','-e','0','-o','h','h.o');const b=Buffer.concat([bin('h','h.bin'),u]);fs.rmSync(t,{recursive:true});
 if(u.length>0x28000||code.length>0x50000)throw new Error('program se nerozbalí: '+u.length+' '+code.length);return b;
}
module.exports=(code,other)=>{ /* another game may bring its own main.a65 */
 const src=f=>fs.readFileSync(f==='main.a65'&&other||path.join(__dirname,f),'utf8'),main=assemble(src('main.a65')).image,MAIN=Math.ceil(main.length/256);
 if(MAIN+Math.ceil(code.length/256)>559)code=packed(code);
 const TOTAL=MAIN+Math.ceil(code.length/256);if(TOTAL>559)throw new Error('disketa plná '+TOTAL);
 const boot=assemble(src('loader.a65'),{defines:{MAIN,TOTAL}}).image;if(boot.length>256)throw new Error('zavaděč '+boot.length);
 const disk=new Uint8Array(143360),data=new Uint8Array(TOTAL*256);data.set(main);data.set(code,MAIN*256);disk.set(boot);
 for(let p=0;p<TOTAL;p++){const n=p+1;disk.set(data.subarray(p*256,p*256+256),((n>>4)*16+DOS[ORDER[n&15]])*256);}
 return {sectors:TOTAL,gz:zlib.gzipSync(disk,{level:9})};
};
