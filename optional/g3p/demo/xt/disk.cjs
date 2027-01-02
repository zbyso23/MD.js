'use strict';
/* A 720 KB disk for a PC/XT with the Dream and G3P card: the loader (boot.asm, nasm) with the colours of the game, then the program of the 68000.
 * sets: up to sixteen sets of colours, each {rgb: 16 numbers of twelve bits, cga, luma}; the program asks for one by its number. Without cga and luma
 * (the pairs of CGA dots as a<<2|b and the brightness 0 to 16 for Hercules) they are worked out from rgb. GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),zlib=require('zlib'),{execFileSync}=require('child_process');
const parts=v=>[8,4,0].map(s=>(v>>s&15)*17),four=[[0,0,0],[85,255,255],[255,85,255],[255,255,255]];
const nearest=v=>{let best=0,far=1e9;for(let a=0;a<4;a++)for(let b=a;b<4;b++){const d=parts(v).reduce((q,c,i)=>q+(c-(four[a][i]+four[b][i])/2)**2,0)+(a===b?0:300);if(d<far){far=d;best=a<<2|b;}}return best;};
const bright=v=>{const [r,g,b]=parts(v);return Math.round(Math.sqrt((.3*r+.59*g+.11*b)/255)*16);};
module.exports=(code,sets)=>{
 const t=fs.mkdtempSync(os.tmpdir()+'/xt');execFileSync('nasm',['-f','bin','-o',t+'/b',path.join(__dirname,'boot.asm')],{stdio:['ignore','pipe','inherit']});const boot=fs.readFileSync(t+'/b');fs.rmSync(t,{recursive:true});
 const info=boot.indexOf('ng, C = CGA ...\0')+16;boot.writeUInt16LE(Math.ceil(code.length/512),info);if(sets.length>16)throw new Error('sets '+sets.length);
 sets.forEach((s,i)=>Buffer.from([...s.rgb.flatMap(v=>[8,4,0].map(k=>(v>>k&15)*63/15+.5|0)),...(s.cga||s.rgb.map(nearest)),...(s.luma||s.rgb.map(bright))]).copy(boot,info+2+i*80));
 const disk=Buffer.alloc(737280);if(boot.length+code.length>disk.length)throw new Error('disk full '+code.length);boot.copy(disk);code.copy(disk,boot.length);return disk;
};
