'use strict';
/* Builds SOUMRAK, one cartridge of 512 KB for the Atari 7800 with and without Dream. node build.cjs; needs gcc-m68k-linux-gnu. GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),zlib=require('zlib'),{execFileSync}=require('child_process'),{assemble}=require('../../m6502/MD-A65.js'),Art=require('./art.cjs'),M=require('./music.cjs');
const chars=new Uint8Array(zlib.gunzipSync(Buffer.from(require('../../c64/C64-ROM.js'),'base64'))).subarray(16384),glyph=c=>{const v=c.charCodeAt(0),i=v>=64&&v<96?v-64:v;return chars.subarray(i*8,i*8+8);};
const SET=" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-+:/'()*=";
const A=Art.all();
A.logo=Art.make(120,32);[...'THE DUSK'].forEach((c,n)=>{const g=glyph(c),o=n*16-(n>3?8:0);for(let y=0;y<24;y++)for(let x=0;x<16;x++)if(g[y/3|0]>>7-(x>>1)&1){A.logo.set(o+x+1,y+5,1);}for(let y=0;y<24;y++)for(let x=0;x<16;x++)if(g[y/3|0]>>7-(x>>1)&1)A.logo.set(o+x,y+3,y<9?3:2);});
A.rival=A.fox.slice(0,6).map(f=>Art.make(20,32,(x,y)=>{if(y<8)return 0;const c=f.get(27-Math.floor((x+.5)*1.4),Math.floor((y-8+.5)*32/24));return c===2&&(x+y)%7<2?3:c;}));
A.seg=[Art.make(12,16,(x,y)=>{const d=((x-5.5)/6)**2+((y-8)/6)**2;if(d<=1)return y<6?3:d>.6?1:2;return y>12&&x%4===1?1:0;}),
 Art.make(12,16,(x,y)=>{const d=((x-6)/6)**2+((y-8)/6)**2;if(d<=1)return (x===3||x===4)&&(y===6||y===7)?3:d>.6?1:2;return (x<2&&(y===13||y===14))||(y<3&&(x===2||x===8))?3:0;})];
/* Kappa: 0 stands, 1 bows */
A.kappa=[0,1].map(b=>Art.make(16,32,(x,y)=>{const e=(cx,cy,rx,ry)=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1,hx=b?4:8,hy=b?17:9;
 if(e(hx,hy-5,3.5,1.6))return 3;if(e(hx,hy,5,5))return x<hx-1&&y===hy?1:x<hx-3&&y>hy?3:2;if(e(9,22,5.5,7))return x>10?1:2;return y>27&&(x>4&&x<8||x>10&&x<14)?2:0;}));
const fan=require('./tails.cjs');A.tail=fan.plumes(Art.make);
A.torii=[Art.make(16,48,(x,y)=>(y<5||y>9&&y<13)?(y<2?1:2):(x>2&&x<5||x>10&&x<13)?(x===3||x===11?3:2):0)];
/* Nure-onna: 0 eyes dark, 1 eyes glow */
A.nure=[0,1].map(g=>Art.make(16,32,(x,y)=>{if(y<14){const d=((x-8)/6)**2+((y-7)/7)**2;if(d>1)return 0;return (y===6||y===7)&&(x===5||x===6||x===10)?(g?3:2):d>.5||y<3?1:2;}const c=8+Math.sin(y/3)*3;return Math.abs(x-c)<3?(y%4?2:1):0;}));
A.rock=[Art.make(12,16,(x,y)=>{const d=((x-5.5)/6)**2+((y-15)/10)**2;return d>1?0:d>.7?1:x+y<14?3:(x*3+y)%7===0?1:2;})];
A.font={w:SET.length*4,h:16,p:new Uint8Array(SET.length*64)};[...SET].forEach((c,n)=>{const g=glyph(c);for(let y=1;y<16;y++){const b=g[y-1>>1];for(let k=0;k<4;k++)A.font.p[y*A.font.w+n*4+k]=b>>6-k*2&3;}});
/* --- packing: a zone of 16 lines is a column of bytes in a block of 16 pages */
class Space{
 constructor(blocks){this.blocks=blocks.map(at=>({at,used:0,data:new Uint8Array(4096)}));}
 put(m,zone,holes){const w=m.w+3>>2,b=this.blocks.find(b=>b.used+w<=256&&(!holes||b.at>=0xa000));if(!b)throw new Error('Obrázky se nevejdou');const c=b.used;b.used+=w;for(let y=0;y<16;y++)for(let x=0;x<w;x++){let v=0;for(let i=0;i<4;i++){const X=x*4+i;v=v<<2|(X<m.w&&zone*16+y<m.h?m.p[(zone*16+y)*m.w+X]:0);}b.data[(15-y)*256+c+x]=v;}return b.at+c;}
 strip(m,holes){return Array.from({length:Math.ceil(m.h/16)},(_,z)=>this.put(m,z,holes));}
}
const {DAYS,sky}=require('./days.cjs');
/* ==== Dream: pictures and tables */
const D=new Space([0x4000,0x5000,0x6000,0x7000,0x8000,0xa000,0xc000,0xe000]),at={};
for(const k of ['fox','hedgehog','bramble','crow','bird','firefly','leaf','butterfly','heart','rival','rock','kappa','tail','torii','nure'])at[k]=A[k].map(m=>D.strip(m,true));at.font=D.strip(A.font,true);
for(const k of ['treeA','treeB','peaks','forest','meadow','ground','cloudA','cloudB','logo','moon','fern'])at[k]=D.strip(A[k]);
const gfx=Buffer.alloc(49152);for(const b of D.blocks)gfx.set(b.data,b.at-0x4000);
const arr=(t,n,v)=>`static const ${t} ${n}[]={${[...v].join(',')}};\n`,arr2=(t,n,k,v)=>`static const ${t} ${n}[][${k}]={${v.map(r=>'{'+[...r].join(',')+'}').join(',')}};\n`,column=v=>v.map(a=>a[0]);
const pokey=n=>Math.min(65535,Math.round(1789773/2/M.hz(n))-7);
const bank=require('./score.cjs');
let h=arr('s16','sine',Array.from({length:256},(_,i)=>Math.round(256*Math.sin(i/128*Math.PI))))+`#define FONTPAGE ${at.font[0]>>8}\n`;
// Stable world-space variation, independent of gameplay RNG.
let landscape=847;
const scatter=Array.from({length:256},()=>((landscape=Math.imul(1664525,landscape)+1013904223>>>0)>>>24));
scatter[0]=59;
h+=arr('u8','scatter',scatter);
for(const [n,k] of [['cloudA','cloudA'],['cloudB','cloudB'],['peaks','peaks'],['forest','forest'],['meadow','meadow'],['groundstrip','ground'],['treeA','treeA'],['treeB','treeB'],['logo','logo'],['moon','moon'],['fern','fern']])h+=arr('u16',n,at[k]);
/* trees: only the columns that hold something, MARIA pays for every byte; the ground hides the ends of the roots */
const trim=k=>Array.from({length:11},(_,z)=>{const m=A[k];let a=99,b=0;for(let y=z*16;y<z*16+16;y++)for(let x=0;x<m.w;x++)if(m.p[y*m.w+x]){a=Math.min(a,x>>2);b=Math.max(b,x>>2);}if(z===10){a=Math.max(a,3);b=Math.min(b,7);}return [a,b-a+1];});
h+=arr2('u8','trimA',2,trim('treeA'))+arr2('u8','trimB',2,trim('treeB'));
h+=arr2('u16','fox',2,at.fox)+arr('u16','hedgehog',column(at.hedgehog))+arr('u16','bramble',column(at.bramble))+arr('u16','crow',[0,1,2,1].map(i=>at.crow[i][0]))+arr('u16','bird',[0,1,2,1].map(i=>at.bird[i][0]))+arr('u16','firefly',column(at.firefly))+arr('u16','leafs',column(at.leaf))+arr('u16','butterfly',column(at.butterfly))+arr('u16','heart',column(at.heart));
h+=arr('u8','rump',fan.rootY)+arr('u8','anchor',fan.roots)+arr('s8','spread',fan.offsets);
h+=arr2('u16','rival',2,at.rival)+arr('u16','rock',column(at.rock))+arr2('u16','kappa',2,at.kappa)+arr('u16','tailpic',column(at.tail))+arr2('u16','torii',3,at.torii)+arr2('u16','nure',2,at.nure);
if(at.treeA[0]!==0x4000)throw new Error('trees must start at $4000');
const P=new Space([0x4000]);P.blocks[0].data=D.blocks[0].data.slice();
const oval=(x,y,cx,cy,rx,ry)=>((x-cx)/rx)**2+((y-cy)/ry)**2;
const ohead=Art.make(16,32,(x,y)=>{const d=oval(x,y,8,20,7.5,10);if(d<=1)return (y>=16&&y<=19&&(x===4||x===5||x===9))?3:d>.65?1:y<16?3:2;if(y<12&&(x===Math.floor(2+y/3)||x===Math.floor(14-y/3)))return 3;return y>26&&(x<3||x>11&&x<14)?3:0;});
const oseg=[0,1].map(f=>Art.make(12,16,(x,y)=>{const d=oval(x,y,5.5,7,6.5,6.5);if(d<=1)return d>.6?1:y<4?3:2;return y>11&&(x+(y>13?1:0)+f*2)%4===0?3:0;}));
const lion=Art.make(16,16,(x,y)=>{if(oval(x,y,4.5,6,4.5,5.5)<=1)return (y===5&&x===3)?3:oval(x,y,4.5,6,2.5,3.5)<=1?2:1;if(oval(x,y,10,9,5.5,4)<=1)return y<8?3:2;return y>11&&(x===5||x===6||x===12||x===13)?1:(x>13&&y>2&&y<9)?2:0;});
h+=arr('u16','lions',[lion,Art.make(16,16,(x,y)=>lion.get(15-x,y))].map(m=>P.strip(m)[0]));
h+=arr('u16','ohead',P.strip(ohead))+arr('u16','oseg',oseg.map(m=>P.strip(m)[0]));
// Keep the first logo strip and the moon intact even when page 5 is active.
for(const [name,img] of Object.entries(require('./marsh.cjs')(Art)))
 h+=arr('u16',name,P.strip(img));
if(P.blocks[0].used>(at.logo[0]&255))throw Error('Wetland graphics overlap title');
h+=arr('u8','glyphs',Array.from({length:64},(_,i)=>(at.font[0]&255)+Math.max(0,SET.indexOf(String.fromCharCode(32+i)))))+arr2('u8','daycolours',24,DAYS.map(d=>d.c.flat()))+arr2('u8','daysky',160,DAYS.map(d=>sky(d.s,160)));
const R=new Space([0x4000]);R.blocks[0].data=D.blocks[0].data.slice();
for(const [name,img] of Object.entries(require('./ridge.cjs')(Art)))h+=arr('u16',name,R.strip(img));
if(R.blocks[0].used>220)throw Error('Mountain page overflow');
const shrine=new Space([0x4000,0x5000]);
h+=arr('u16','stoneCats',[lion,Art.make(16,16,(x,y)=>lion.get(15-x,y))].map(m=>shrine.strip(m)[0]));
for(const [name,img] of Object.entries(require('./shrine.cjs')(Art)))h+=arr('u16',name,shrine.strip(img));
const abyss=new Space([0x4000]);for(const [name,img] of Object.entries(require("./yomi.cjs")(Art)))h+=arr("u16",name,abyss.strip(img));
if(abyss.blocks[0].used>128)throw Error("Yomi overflow");
const compact=Buffer.from(abyss.blocks[0].data.filter((_,i)=>(i&255)<128));
const V=require('./voices.cjs');
h+=arr('u8','patterns',V.patterns)+arr('u16','wetPitch',[...M.BARSEQ,...M.BOSSSEQ].flatMap(r=>V.intervals.map(k=>pokey(r+k))));
const tmp=fs.mkdtempSync(os.tmpdir()+'/soumrak'),run=(...a)=>execFileSync(a[0],a.slice(1),{stdio:['ignore','pipe','inherit']}).toString();fs.writeFileSync(tmp+'/tables.h',h);
run('m68k-linux-gnu-gcc','-m68000',...(process.env.DUSK_TIA==='1'?['-DDUSK_TIA']:[]),...(process.env.DUSK_NO_ACCENTS==='1'?['-DDUSK_NO_ACCENTS']:[]),process.env.DUSK_SMALL==='0'?'-O2':'-Os','-ffreestanding','-fomit-frame-pointer','-fno-builtin','-fno-tree-loop-distribute-patterns','-fno-pic','-mstrict-align','-fno-store-merging','-w','-I',tmp,'-c',__dirname+'/soumrak.c','-o',tmp+'/c.o');run('m68k-linux-gnu-as','-m68000',__dirname+'/start.s','-o',tmp+'/s.o');
fs.writeFileSync(tmp+'/l.ld','SECTIONS{. = 0;.text :{*(.vectors)*(.text*)*(.rodata*)*(.data*)} . = ALIGN(4);__bss_start = .;.bss :{*(.bss*)*(COMMON)} . = ALIGN(4);_end = .;}');run('m68k-linux-gnu-ld','--no-warnings','--no-undefined','-T',tmp+'/l.ld','-o',tmp+'/e',tmp+'/s.o',tmp+'/c.o');run('m68k-linux-gnu-objcopy','-O','binary',tmp+'/e',tmp+'/bin');const program=fs.readFileSync(tmp+'/bin'),missing=run('m68k-linux-gnu-nm','-u',tmp+'/c.o').split(/\s+/).filter(n=>n&&n!=='U'&&!['clear','spans','run_edge'].includes(n));if(missing.length)throw new Error('Chybí '+missing);const ramEnd=parseInt(run('m68k-linux-gnu-nm',tmp+'/e').match(/(\w+) \w _end/)[1],16);require('./layout.cjs')(program.length,ramEnd);console.log('68000 program',program.length,'end',run('m68k-linux-gnu-nm',tmp+'/e').match(/(\w+) \w _end/)[1]);if(process.env.SYMBOLS)fs.writeFileSync(process.env.SYMBOLS,run('m68k-linux-gnu-nm',tmp+'/e'));fs.rmSync(tmp,{recursive:true});
/* ==== plain console: one background made of three pictures, three colours in a zone */
const bg=Art.make(512,128,(x,y)=>{const Y=y+48;if(y<32)return A.peaks.get(x,y);if(y<80){const f=A.forest.get(x,y-32);if(f)return f;const p=y<48?A.peaks.get(x,y):0;return p===1?2:p?3:0;}return A.meadow.get(x,Y-112);});
const L=new Space([0x4000,0x5000,0x6000,0x7000]),bgAt=L.strip(bg),S=new Space([0x8000,0xa000]),lat={};for(const k of ['fox','hedgehog','bramble','crow','firefly'])lat[k]=A[k].map(m=>S.strip(m,true));lat.logo=S.strip(A.logo);lat.ground=S.strip(A.ground);lat.moon=S.strip(A.moon);lat.font=S.strip(A.font);
const bytes=(n,v,per=20)=>{let s=n+':\n';for(let i=0;i<v.length;i+=per)s+='        .byte '+[...v].slice(i,i+per).join(',')+'\n';return s;},lo=v=>v.map(a=>a&255),hi=v=>v.map(a=>a>>8);
const f0=lat.font[0]&255,text=t=>{if(t.length!==40)throw new Error('Text '+t.length+': '+t);return [...t].map(c=>f0+Math.max(0,SET.indexOf(c)));};
const strips=[...bgAt,...lat.ground],listAt=z=>0x1900+z*64,things=[['hedgehog',0,3,6],['hedgehog',1,3,6],['bramble',0,4,6],['bramble',0,4,6],['crow',0,4,6],['crow',2,4,6],['firefly',0,1,7],['firefly',1,1,7]];
const mel=[],shift=n=>{let b=null;for(const o of [0,-12])for(const [c,d] of [[12,6],[4,2]])for(let f=4;f<32;f++){const e=Math.abs(Math.log2(31399.5/d/(f+1)/M.hz(n+o))*1200)+(o?12:0);if(!b||e<b.e)b={e,t:[c,f]};}worst=Math.max(worst,b.e);return b.t;};let worst=0;
for(let b=0;b<16;b++){const row=new Array(16).fill(null).map(()=>[0,0]);if(M.FLUTE[b].length)for(const [e,,n] of M.FLUTE[b])row[e*2]=shift(n);else M.CH[M.BARSEQ[b]][1].forEach((n,i)=>{row[i*4]=shift(n+12);});mel.push(...row);}
const lbass=M.bass.slice(0,256).map(n=>n<0?[0,0]:M.tia(M.hz(n)));
const tables=bytes('dlldata',[7,0x1c,0xf0,...Array.from({length:13},(_,z)=>[z?0x4f:0xcf,listAt(z)>>8,listAt(z)&255]).flat(),0x8f,0x1c,0xc0,0x89,0x1c,0xf0])+'dllend:\n'+bytes('huddata',[0x80,0x60,0x1c,0xec,0,0x94,0x60,0x1c,0xec,80])
 +bytes('colours',Array.from({length:32},(_,i)=>i===28?0x60:i&3?DAYS[0].c[i>>2][(i&3)-1]:0))+bytes('evening',sky(DAYS[0].s,128))+bytes('listlo',Array.from({length:13},(_,z)=>listAt(z)&255))+bytes('listhi',Array.from({length:13},(_,z)=>listAt(z)>>8))
 +bytes('moonlist',lat.moon.flatMap(a=>[a&255,7<<5|26,a>>8,112]))+bytes('logolist',lat.logo.flatMap(a=>[a&255,7<<5|2,a>>8,20]))+bytes('bgzone',[3,4,5,6,7,8,9,10,10,11,12])+bytes('bglo',lo(strips))+bytes('bghi',hi(strips))+bytes('bgpal',[1,1,2,2,2,3,3,3,4,4,4].map(p=>p<<5))
 +bytes('foxlo',lat.fox.map(a=>{if(a[1]!==a[0]+7)throw new Error('liška');return a[0]&255;}))+bytes('shapelo',things.map(([k,f])=>lat[k][f][0]&255))+bytes('shapew',things.map(([,,w,p])=>p<<5|32-w))+bytes('thingat',[0,2,4,6])+bytes('extra',[5,0,13,0])+bytes('boxw',[10,14,13,3])+bytes('boxh',[9,9,5,7])+bytes('wavekind',[1,2,1,3,2,3,4,1])+bytes('wavey',[160,161,160,152,161,114,130,160])
 +bytes('fxc',[12,4,8])+bytes('fxf',[8,9,12])+bytes('titletxt',text('FIRE = START                    BEST 000'))+bytes('runtxt',text('FIREFLY   000     LIVES ...    PATH 0000'))+bytes('overtext',text('THE END. FIREFLY 000           PATH 0000'))
 +'        .align 256\n'+bytes('bassc',lbass.map(b=>b[0]),32)+bytes('bassf',lbass.map(b=>b[1]),32)+bytes('melc',mel.map(b=>b[0]),32)+bytes('melf',mel.map(b=>b[1]),32);
const PROGBANK=10,GFXBANK=13,LEGACYBANK=18,r=assemble(require('./raster.cjs')(fs.readFileSync(__dirname+'/soumrak.a65','utf8'),DAYS.map(d=>sky(d.s,160)))+tables+'*= $fffa\n        .word switch,start,none\n',{defines:{PROGBANK,GFXBANK,LEGACYBANK,FONT:lat.font[0]&0xff00,SHAPES:0xa000,DIGIT:f0+27,STAR:f0+SET.indexOf('*')}});
if(at.font[0]<0xa000||lat.fox.flat().some(a=>a>>12!==0xa))throw new Error('figury musí mít kolem sebe díry');
const rom=Buffer.alloc(524288,0xff),put=(bank,data,max)=>{if(data.length>max)throw new Error('banka '+bank+': '+data.length);rom.set(data,bank*16384);};
put(0,bank,16384);put(1,Buffer.concat(shrine.blocks.map(b=>b.data)),8192);put(GFXBANK,gfx,49152);put(PROGBANK,program,49152);put(19,Buffer.concat([P.blocks[0].data,R.blocks[0].data,compact]),16384);for(const b of S.blocks)rom.set(b.data,LEGACYBANK*16384+b.at-0x8000);for(const b of L.blocks)rom.set(b.data,30*16384+b.at-0x4000);rom.set(r.image,31*16384+r.origin-0xc000);
const head=Buffer.alloc(128);head[0]=3;head.write('ATARI7800',1);head.write('THE DUSK',17);head.writeUInt32BE(rom.length,49);head[54]=2;head[55]=1;head[56]=1;head[63]=1;head.write('ACTUAL CART DATA STARTS HERE',100);const a78=Buffer.concat([head,rom]);
const zipped=zlib.gzipSync(a78,{level:9});fs.writeFileSync(path.join(__dirname,'../A7800-Soumrak.js'),`/* soumrak/: art.cjs, music.cjs, soumrak.c, soumrak.a65, GPL-3.0-only */\n(typeof window!=='undefined'?window:globalThis).MDA7800Soumrak='${zipped.toString('base64')}';\nif(typeof module!=='undefined')module.exports=globalThis.MDA7800Soumrak;\n`);
console.log('cartridge',a78.length,'packed',zipped.length,'6502 end',(r.symbols.get('melf')+256).toString(16),'pictures',D.blocks.map(b=>b.used).join(),'| legacy',S.blocks.map(b=>b.used).join(),'worst TIA melody note',Math.round(worst)+' cents','score bank',bank.length);
