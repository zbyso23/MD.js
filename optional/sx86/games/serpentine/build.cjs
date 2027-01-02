'use strict';
/* SERPENTINE DELUXE demo for sx86: the game (race.h, gen.h and tables.h of games/G3P-Deluxe-ST-Demo) with the layer sx86.c. Here the
 * colours are made: 256 of them, every pair of the game's sixteen mixed, and the tables of light, fog and blending. Needs m68k-linux-gnu-gcc.
 * GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process'),here=f=>path.join(__dirname,f);
const table=(n,f)=>Array.from({length:n},(_,i)=>f(i)),arr=(t,n,v)=>`static const ${t} ${n}[]={${[...v].join(',')}};\n`;
/* twelve bits, those of the game (build.cjs of the game); 4 is the key */
const RGB=[0,0x6bf,0x162,0x4a3,0,0x445,0x99a,0xfff,0,0x822,0xe32,0xfd3,0,0x349,0x59e,0xf82].map(v=>[v>>8,v>>4&15,v&15].map(c=>c*17));
const palette=table(256,i=>i===16?[0,0,0]:RGB[i>>4].map((c,k)=>(c+RGB[i&15][k]+1)>>1));
const nearest=c=>{let v=0,e=1e9;for(let i=0;i<256;i++){const p=palette[i],d=2*(p[0]-c[0])**2+4*(p[1]-c[1])**2+3*(p[2]-c[2])**2;if(d<e){e=d;v=i;}}return v;};
const tint=(c,k,add=[0,0,0])=>nearest(c.map((v,i)=>Math.max(0,Math.min(255,Math.round(v*k+add[i])))));
const SKY=RGB[1],h=arr('u16','colours_',palette.map(c=>(c[0]>>3)<<11|(c[1]>>2)<<5|c[2]>>3))
 +arr('u8','lit_',table(4096,i=>tint(palette[i&255],.45+(i>>8)/15*.75)))
 +arr('u8','fog_',table(4096,i=>{const t=(i>>8)/15;return t===1?i&255:nearest(palette[i&255].map((v,k)=>v*t+SKY[k]*(1-t)));}))
 +arr('u8','glow_',table(768,i=>tint(palette[i&255],1,[[46,40,20],[22,22,26],[70,70,60]][i>>8])));
const t=fs.mkdtempSync(os.tmpdir()+'/sx86serp'),run=(...a)=>execFileSync(a[0],a.slice(1),{stdio:['ignore','pipe','inherit']}).toString();
fs.writeFileSync(t+'/colours.h',h);
run('m68k-linux-gnu-as','-m68000','-o',t+'/s.o',here('start.s'));
run('m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fno-pic','-fomit-frame-pointer','-fno-builtin','-fno-strict-aliasing','-fno-toplevel-reorder','-fno-tree-loop-distribute-patterns','-mstrict-align','-fno-store-merging','-DDEMO','-w','-Werror=implicit-function-declaration','-I',t,'-I',__dirname,'-c',here('sx86.c'),'-o',t+'/c.o');
run('m68k-linux-gnu-ld','--no-warnings','--no-undefined','-z','noexecstack','-T',here('l.ld'),'-o',t+'/e',t+'/s.o',t+'/c.o');run('m68k-linux-gnu-objcopy','-O','binary','-j','.text',t+'/e',t+'/b');
const names=run('m68k-linux-gnu-nm','-n',t+'/e'),code=fs.readFileSync(t+'/b'),end=parseInt(/(\w+) \w __bss_to/.exec(names)[1],16);if(process.env.SYMBOLS)fs.writeFileSync(process.env.SYMBOLS,names);fs.rmSync(t,{recursive:true});
if(end>0x7c000)throw new Error('the program ends at '+end.toString(16));
fs.mkdirSync(here('dist'),{recursive:true});fs.writeFileSync(here('dist/serpentine.bin'),code);
console.log('program',code.length,'ends',end.toString(16));
