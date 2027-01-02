'use strict';
/* The disk of SHADOWS for the Apple IIe: one program with everything in it for the memory of the card, packed by the disk builder of ../../apple.
 * Called by ../build.cjs. GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process');
const here=f=>path.join(__dirname,f),O=here('../../../../'),Pic=require('../../amiga/picture.cjs'),{encode}=require(O+'a7800/Dream.js'),F=require('../xt/font.cjs'),{rgb}=require('./art.cjs');
module.exports=({h,R,mesh,at,matrices,shadow,Snd,TEXT,TOPS,VIEW,count,spots})=>{
 const arr=(t,n,v)=>`static const ${t} ${n}[]={${[...v].join(',')}};\n`,table=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 for(const t of Object.values(TEXT))for(const s of t)for(const l of s.split('|')){if(l.length>35)throw new Error('řádek je širší než 140 bodů: '+l);for(const c of l)if(!F.has(c))throw new Error('písmo nemá '+c);}
 if(count.some(c=>c>37))throw new Error('masek '+count);
 let n=0,t='struct blob{const u8 *at;u16 size;};\n';
 const put=d=>{const name='blob'+n++;t+=arr('u8 __attribute__((aligned(4)))',name,d.length?d:[0,0]);return `{${name},${d.length}}`;},blobs=(name,list)=>{const p=list.map(put);t+=`static const struct blob ${name}[]={${p}};\n`;},one=(name,d)=>{const p=put(d);t+=`static const struct blob ${name}=${p};\n`;};
 const extra=[[14,25],[25,26],[26,37],[37,48]].map(([a,b])=>mesh.slice(at[a],at[b]));
 blobs('pictures',R.map(r=>Pic.pack4(r.pic,140)));blobs('mask_blobs',R.map(r=>r.masks.flatMap(m=>{const p=Pic.pack4(m.p,m.w);if(p.length&1)p.push(0);return p;})));
 blobs('effects',Object.values(Snd.SFX).map(s=>{const d=[...encode(s.slice(0,8184).map(v=>v/128))];while(d.length&3)d.push(0);return d;}));blobs('extras',extra);blobs('body_blobs',[mesh.slice(0,at[14])]);one('frames_blob',[...matrices]);one('shadow',shadow);
 t+=`#define FRAME_BYTES ${matrices.length}\n`+arr('u16','apple_rgb',table(16,i=>rgb(i).reduce((a,q)=>a<<4|Math.round(q/17),0)));
 const hz=v=>16.3516*2**((v-1)/12),pokey=v=>v?Math.min(65535,Math.round(1789773/2/hz(v))-7):0;
 h=h.slice(0,h.indexOf('static const s8 __attribute__((aligned(2))) effects'))+t+arr('u16','box',Snd.BOX.map(pokey))+arr('u16','deep',Snd.LOW.map(pokey))+arr('u16','sid_bass',Snd.LOW.map(v=>v?Math.round(hz(v)*16777216/985248):0))+arr('s16','top_of',TOPS)+`#define VIEW ${VIEW}\n#define PICTURE ${VIEW*70}\n`;
 h=h.replace(/static const u8 __attribute__\(\(aligned\(2\)\)\) shadow\[\]=\{[^}]*\};/,'').replace(/static const u8 font\[\]=\{[^}]*\};/,arr('u8','font',F()));
 const tmp=fs.mkdtempSync(os.tmpdir()+'/shadowsapple'),run=(...a)=>execFileSync(a[0],a.slice(1),{stdio:['ignore','pipe','inherit']}).toString();
 fs.writeFileSync(tmp+'/tables.h',h);fs.writeFileSync(tmp+'/spots.h',spots);
 fs.writeFileSync(tmp+'/l.ld','SECTIONS{. = 0;.text :{*s.o(.text)*(.text.start)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4);__bss_from = .;.bss :{*(.bss*)*(COMMON)} . = ALIGN(4);__bss_to = .;}');
 run('m68k-linux-gnu-as','-m68000','-o',tmp+'/s.o',here('start.s'));
 run('m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fno-pic','-fomit-frame-pointer','-fno-builtin','-fno-toplevel-reorder','-fno-tree-loop-distribute-patterns','-mstrict-align','-fno-store-merging','-w','-Werror=implicit-function-declaration','-I',tmp,'-c',here('game.c'),'-o',tmp+'/c.o');
 run('m68k-linux-gnu-ld','--no-warnings','--no-undefined','-T',tmp+'/l.ld','-o',tmp+'/e',tmp+'/s.o',tmp+'/c.o');run('m68k-linux-gnu-objcopy','-O','binary','-j','.text',tmp+'/e',tmp+'/b');
 const code=fs.readFileSync(tmp+'/b'),names=run('m68k-linux-gnu-nm',tmp+'/e');if(process.env.SYMBOLS)fs.writeFileSync(process.env.SYMBOLS,names);const end=parseInt(/(\w+) \w __bss_to/.exec(names)[1],16);fs.rmSync(tmp,{recursive:true});
 if(end>0x78000)throw new Error('program končí na '+end.toString(16));
 console.log('program a data',code.length,'konec',end.toString(16));
 const {sectors,gz}=require('../../apple/disk.cjs')(code,here('main.a65'));
 fs.writeFileSync(here('../../../G3P-Shadows-Apple2.js'),`/* SHADOWS for the Apple IIe with Dream and G3P, optional/g3p/demo/shadows/apple, GPL-3.0-only */\n(typeof window!=='undefined'?window:globalThis).MDG3PShadowsApple2='${gz.toString('base64')}';\nif(typeof module!=='undefined')module.exports=globalThis.MDG3PShadowsApple2;\n`);
 console.log('disketa',sectors,'sektorů z 559, zabaleno',gz.length);
};
