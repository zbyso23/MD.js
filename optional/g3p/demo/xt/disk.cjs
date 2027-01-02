'use strict';
/* A 720 KB disk for a PC/XT with the Dream and G3P card: the loader (boot.asm, nasm) with the colours of the game, then the program of the 68000.
 * sets: up to sixteen sets of colours, each {rgb: 16 numbers of twelve bits, cga, luma}; the program asks for one by its number. Without cga and luma
 * (the pairs of CGA dots as a<<2|b and the brightness 0 to 16 for Hercules) they are worked out from rgb, and so are the pairs of the sixteen fixed
 * colours of Tandy and EGA; `fixed` gives other numbers to work them out from than the DAC of a VGA gets. GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),zlib=require('zlib'),{execFileSync}=require('child_process');
const parts=v=>[8,4,0].map(s=>(v>>s&15)*17),four=[[0,0,0],[85,255,255],[255,85,255],[255,255,255]];
const nearest=v=>{let best=0,far=1e9;for(let a=0;a<4;a++)for(let b=a;b<4;b++){const d=parts(v).reduce((q,c,i)=>q+(c-(four[a][i]+four[b][i])/2)**2,0)+(a===b?0:300);if(d<far){far=d;best=a<<2|b;}}return best;};
const bright=v=>{const [r,g,b]=parts(v);return Math.round(Math.sqrt((.3*r+.59*g+.11*b)/255)*16);};
const rgbi=[0,0x00a,0x0a0,0x0aa,0xa00,0xa0a,0xa50,0xaaa,0x555,0x55f,0x5f5,0x5ff,0xf55,0xf5f,0xff5,0xfff].map(parts);
const apart=(a,b)=>[.3,.59,.11].reduce((q,k,i)=>q+k*(a[i]-b[i])**2,0);
const sixteen=v=>{let best=0,far=1e9;for(let a=0;a<16;a++)for(let b=a;b<16;b++){const d=apart(parts(v),rgbi[a].map((c,i)=>(c+rgbi[b][i])/2))+.12*apart(rgbi[a],rgbi[b]);if(d<far){far=d;best=a<<4|b;}}return best;};
/* pcm: the sounds for a Sound Blaster, unsigned bytes at 8000 a second; they go behind the program and to 20000h in the computer, none across 64 KB */
module.exports=(code,sets,pcm=[])=>{
 const t=fs.mkdtempSync(os.tmpdir()+'/xt');execFileSync('nasm',['-f','bin','-o',t+'/b',path.join(__dirname,'boot.asm')],{stdio:['ignore','pipe','inherit']});const boot=fs.readFileSync(t+'/b');fs.rmSync(t,{recursive:true});
 const info=boot.indexOf('ng, C = CGA ...\0')+16;boot.writeUInt16LE(Math.ceil(code.length/512),info);if(sets.length>16)throw new Error('sets '+sets.length);
 if(pcm.length>48)throw new Error('sounds '+pcm.length);const table=[];let off=0;
 for(const p of pcm){if(!p.length||p.length>65536)throw new Error('sound of '+p.length);if(off>>16!==off+p.length-1>>16)off=(off>>16)+1<<16;table.push({at:0x20000+off,p});off+=p.length;}
 if(off>0x70000)throw new Error('sounds '+off);const blob=Buffer.alloc(off+511&~511,128);table.forEach(({at,p},i)=>{blob.set(p,at-0x20000);boot.set([at>>16,at&255,at>>8&255,p.length-1&255,p.length-1>>8],info+4+i*5);});boot.writeUInt16LE(blob.length/512,info+2);
 sets.forEach((s,i)=>Buffer.from([...s.rgb.flatMap(v=>[8,4,0].map(k=>(v>>k&15)*63/15+.5|0)),...(s.cga||(s.fixed||s.rgb).map(nearest)),...(s.luma||(s.fixed||s.rgb).map(bright)),...(s.fixed||s.rgb).map(sixteen)]).copy(boot,info+244+i*96));
 const disk=Buffer.alloc(737280),sounds=boot.length+(Math.ceil(code.length/512)*512);if(sounds+blob.length>disk.length)throw new Error('disk full '+code.length);boot.copy(disk);code.copy(disk,boot.length);blob.copy(disk,sounds);return disk;
};
