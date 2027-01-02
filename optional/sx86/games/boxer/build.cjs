'use strict';
/* BOXER LEAGUE demo for sx86: the game (rules.h, game.h, draw.h, setup.h, memory.h and tables.h of games/G3P-Boxer-XT-Demo) with the layer
 * sx86.c. Here the colours are made: 256 of them, every pair of the game's sixteen mixed. Needs m68k-linux-gnu-gcc. GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process'),here=f=>path.join(__dirname,f);
const table=(n,f)=>Array.from({length:n},(_,i)=>f(i)),arr=(t,n,v)=>`static const ${t} ${n}[]={${[...v].join(',')}};\n`;
/* the colours of the game by their numbers (scene.cjs of the game) */
const RGB={0:[0,0,0],1:[58,60,74],2:[112,118,138],3:[178,188,206],5:[128,22,26],6:[222,46,40],7:[134,76,42],9:[246,186,136],10:[24,40,122],11:[70,130,232],13:[28,132,66],14:[250,208,62],15:[255,255,255]};
const base=i=>RGB[i]||[0,0,0];
/* entry a*16+b, a<=b, is between a and b; 10h is a second black for the letters, 0 is the key there */
const palette=table(256,i=>i===16?[0,0,0]:base(i>>4).map((c,k)=>(c+base(i&15)[k]+1)>>1));
const nearest=c=>{let v=0,e=1e9;for(let i=0;i<256;i++){const p=palette[i],d=2*(p[0]-c[0])**2+4*(p[1]-c[1])**2+3*(p[2]-c[2])**2;if(d<e){e=d;v=i;}}return v;};
const tint=(c,k,add)=>nearest(c.map((v,i)=>Math.min(255,Math.round(v*k+add[i]))));
const h=arr('u16','palette_',palette.map(c=>(c[0]>>3)<<11|(c[1]>>2)<<5|c[2]>>3))
 +arr('u8','lit_',table(4096,i=>tint(palette[i&255],.45+(i>>8)/15*.75,[0,0,0])))+arr('u8','rays_',table(512,i=>tint(palette[i&255],1,i>>8?[34,30,16]:[20,18,10])));
const t=fs.mkdtempSync(os.tmpdir()+'/sx86boxer'),run=(...a)=>execFileSync(a[0],a.slice(1),{stdio:['ignore','pipe','inherit']}).toString();
fs.writeFileSync(t+'/colours.h',h);
run('m68k-linux-gnu-as','-m68000','-o',t+'/s.o',here('start.s'));
run('m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fno-pic','-fomit-frame-pointer','-fno-builtin','-fno-strict-aliasing','-fno-toplevel-reorder','-fno-tree-loop-distribute-patterns','-mstrict-align','-fno-store-merging','-w','-Werror=implicit-function-declaration','-I',t,'-I',__dirname,'-c',here('sx86.c'),'-o',t+'/c.o');
run('m68k-linux-gnu-ld','--no-warnings','--no-undefined','-z','noexecstack','-T',here('l.ld'),'-o',t+'/e',t+'/s.o',t+'/c.o');run('m68k-linux-gnu-objcopy','-O','binary','-j','.text',t+'/e',t+'/b');
const names=run('m68k-linux-gnu-nm','-n',t+'/e'),code=fs.readFileSync(t+'/b'),end=parseInt(/(\w+) \w __bss_to/.exec(names)[1],16);if(process.env.SYMBOLS)fs.writeFileSync(process.env.SYMBOLS,names);fs.rmSync(t,{recursive:true});
if(end>0x7c000)throw new Error('the program ends at '+end.toString(16));
fs.mkdirSync(here('dist'),{recursive:true});fs.writeFileSync(here('dist/boxer.bin'),code);
console.log('program',code.length,'ends',end.toString(16));
