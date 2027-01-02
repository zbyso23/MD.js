'use strict';
/* A 720 KB disk for a PC/XT with the Dream and G3P card: the loader (boot.asm, nasm) with the colours of the game, then the program of the 68000.
 * colours: 16 numbers of twelve bits, the same lighter, CGA pairs (a<<2|b) and brightness 0 to 16 for Hercules. GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),zlib=require('zlib'),{execFileSync}=require('child_process');
module.exports=(code,{palette,flash,cga,luma})=>{
 const t=fs.mkdtempSync(os.tmpdir()+'/xt');execFileSync('nasm',['-f','bin','-o',t+'/b',path.join(__dirname,'boot.asm')],{stdio:['ignore','pipe','inherit']});const boot=fs.readFileSync(t+'/b');fs.rmSync(t,{recursive:true});
 const sectors=Math.ceil(code.length/512),six=p=>p.flatMap(v=>[8,4,0].map(s=>(v>>s&15)*63/15+.5|0)),info=boot.indexOf('ng, C = CGA ...\0')+16;
 boot.writeUInt16LE(sectors,info);Buffer.from([...cga,...luma,...six(palette),...six(flash)]).copy(boot,info+2);
 const disk=Buffer.alloc(737280);if(boot.length+code.length>disk.length)throw new Error('disk full');boot.copy(disk);code.copy(disk,boot.length);return disk;
};
