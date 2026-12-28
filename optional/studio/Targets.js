/* MD.js Ultra: what the common studio knows about each machine: assembler, sprites, output files, memory. No page here, so the tests can use it. GPL-3.0-only. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,A65=node?require('../m6502/MD-A65.js'):root.MDA65,Z80=node?require('../m6502/MD-AZ80.js'):root.MDAZ80,ZX=node?require('./ZX-Machine.js'):root.MDZXMachine;
const C68=node?require('../m68k/c68/MD-C68.js'):root.MDC68,DREAM=node?require('./Dream-C.js'):root.MDDreamC;
const hex=n=>'$'+n.toString(16).toUpperCase();
/* sprite: {name,w,h,mode,colors:[1..3],rows:['0120',...]} */
const pixel=(s,x,y)=>+(s.rows[y]&&s.rows[y][x]||0);
const bits=(s,x,y,n,per)=>{let v=0;for(let i=0;i<n;i++)v=v<<per|(per===1?(pixel(s,x+i,y)?1:0):pixel(s,x+i,y)&3);return v;};
function check(p,target){
 const seen=new Set();for(const s of p.sprites||[]){if(!/^[a-z_]\w*$/i.test(s.name))throw new Error('Sprite „'+s.name+'“: jméno smí mít jen písmena bez diakritiky, číslice a podtržítko');if(seen.has(s.name))throw new Error('Dva sprity se jmenují '+s.name);seen.add(s.name);const m=target.modes.find(m=>m.id===s.mode)||target.modes[0];if(!m.widths.includes(s.w)||s.h<1||s.h>m.maxHeight)throw new Error('Sprite '+s.name+' má rozměr, který '+target.label+' neumí');}
}
const mode=(t,s)=>t.modes.find(m=>m.id===s.mode)||t.modes[0],rowBytes=(t,s,y)=>{const per=mode(t,s).bits,out=[];for(let x=0;x<s.w;x+=8/per)out.push(bits(s,x,y,8/per,per));return out;};
function defines(p,t){const d={};for(const s of p.sprites||[]){d[s.name+'_w']=s.w;d[s.name+'_h']=s.h;s.colors.forEach((c,i)=>{d[s.name+'_c'+(i+1)]=c;});}return d;}
const find=(p,name,tools)=>{const s=(p.sprites||[]).find(s=>s.name===name.trim());if(!s)tools.fail('sprite '+name+' v záložce Sprity není');return s;};
const wide=(font,c,r)=>{const g=font[c*8+(r>>1)],shade=r<5?0xffff:r<10?0xaaaa:0x5555;let v=0;for(let k=0;k<8;k++)v=v<<2|(g>>7-k&1?3:0);v&=shade;return [v>>8,v&255];};
const spriteDirective=(p,t)=>({'.sprite'(a,q){for(const n of q.split(a))q.emit(...t.sprite(find(p,n,q)));}});
const textDirective=(name,code)=>({[name](a,q){for(const x of q.split(a)){if(x[0]!=='"'){q.emit(q.evaluate(x));continue;}for(const c of x.slice(1,-1)){const v=code(c);if(v<0)q.fail('znak „'+c+'“ tady není');q.emit(v);}}}});
const entry=r=>r.symbols.has('start')?r.symbols.get('start'):r.origin,safe=n=>(String(n).normalize('NFD').replace(/[^\w-]/g,'').toUpperCase()||'PROGRAM').slice(0,8);
const label=(r,n)=>r.symbols.get(n);
// --- Atari 7800: cartridge with vectors, for the plain console and for Dream
function cart(name,r,extra,dream){
 const end=r.origin+r.image.length,from=extra?0x4000:r.origin>=0xc000?0xc000:r.origin>=0x8000?0x8000:0x4000,rom=new Uint8Array(65536-from).fill(255);if(r.origin<0x4000)throw new Error('Program pro cartridge musí začínat od $4000 výš, tady je od '+hex(r.origin));
 if(extra){if(r.origin<0xc000)throw new Error('S céčkem pro 68000 musí 6502 začínat až na $C000');if(extra.length>0x8000)throw new Error('Program pro 68000 má '+extra.length+' bajtů, vejde se 32768');rom.set(extra);}
 rom.set(r.image,r.origin-from);if(end<=0xfff9){rom[0xfff9-from]=0x40;[['nmi',0xfffa],['start',0xfffc],['irq',0xfffe]].forEach(([n,a])=>{const v=n==='start'?entry(r):label(r,n)||0xfff9;rom[a-from]=v&255;rom[a+1-from]=v>>8;});}
 const head=new Uint8Array(128),put=(s,at)=>[...s].forEach((c,i)=>{head[at+i]=c.charCodeAt(0);});head[0]=3;put('ATARI7800',1);put(safe(name),17);head[51]=rom.length>>8;head[52]=rom.length&255;head[50]=rom.length>>16;head[55]=1;head[56]=1;head[63]=dream?1:0;put('ACTUAL CART DATA STARTS HERE',100);const a78=new Uint8Array(128+rom.length);a78.set(head);a78.set(rom,128);return {a78,rom};
}
const maria=(p,t,font)=>({...textDirective('.tiles',c=>{const v=c.toUpperCase().charCodeAt(0)-32;return v<0||v>63?-1:v*2;}),
 '.maria'(a,q){ // sixteen pages upside down, everything side by side
  if(q.pc&255)q.fail('.maria musí začínat na hranici stránky ($A000)');const items=q.split(a),rows=Array.from({length:16},()=>[]);for(const n of items){const at=rows[0].length;if(n==='font'){if(at)q.fail('font dej do .maria jako první');q.define('font',q.pc);for(let r=0;r<16;r++)for(let c=0;c<64;c++)rows[r].push(...wide(font,c,r));continue;}
   const s=find(p,n,q);q.define(s.name,q.pc+at);q.define(s.name+'_bytes',s.w*mode(t,s).bits/8);for(let r=0;r<16;r++)rows[r].push(...(r<s.h?rowBytes(t,s,r):new Array(s.w*mode(t,s).bits/8).fill(0)));}
  if(rows[0].length>256)q.fail('na jednu sadu spritů je místo pro 256 bajtů na řádek, tady je '+rows[0].length);for(let r=15;r>=0;r--)q.emit(...rows[r],...new Array(256-rows[r].length).fill(0));}});
const MODES78=[{id:'160A',label:'160A, 3 barvy',widths:[4,8,12,16,20,24,28,32,40,48,64],maxHeight:16,bits:2,colors:3,aspect:2},{id:'320A',label:'320A, 1 barva',widths:[8,16,24,32,40,48,64],maxHeight:16,bits:1,colors:1,aspect:1}];
const LINES78={max:422,lines:262,title:'DMA MARIE na řádku',unit:'taktů MARIE'};
const prelude=(p,t)=>(p.sprites||[]).map(s=>{const b=[];for(let y=0;y<s.h;y++)b.push(...rowBytes(t,s,y));return `const unsigned char ${s.name}[]={${b.join()}};enum{${s.name}_W=${s.w*mode(t,s).bits/8},${s.name}_H=${s.h}${s.colors.map((c,i)=>`,${s.name}_c${i+1}=${c}`).join('')}};`;}).join('');
const dreamImage=(p,t)=>{const c=C68.compile(prelude(p,t)+p.c,{platform:DREAM}),at=0x100,size=at+c.image.length+c.bss;if(size>0xf000)throw new Error('Program pro 68000 i s proměnnými má '+size+' bajtů, vejde se 61440');const b=new Uint8Array(size<=0x8000?size+2047&~2047:at+c.image.length+2047&~2047); /* variables start as zeros, up to whole pages of 2 KB */b.set([0,1,0,0,0,0,1,0]);for(let i=2;i<64;i++)b.set([0,0,0,0xf0],i*4);b.set([0x60,0xfe],0xf0);b.set(c.image,at);return {c,bytes:b,base:at,used:at+c.image.length};};
const TARGETS={
 zx:{label:'ZX Spectrum',cpu:'z80',fps:50,ext:'tap',ram:[0x5b00,0xffff],modes:[{id:'1bit',label:'1 barva na políčko',widths:[8,16,24,32],maxHeight:64,bits:1,colors:1,aspect:1}],directives:(p,t)=>spriteDirective(p,t),
  sprite(s){const o=[];for(let y=0;y<s.h;y++)o.push(...rowBytes(this,s,y));return o;},
  link(p,r){if(r.origin<0x5dc0)throw new Error('Program dej na adresu 24000 nebo výš (org 32768)');if(r.origin+r.image.length>65536)throw new Error('Program přetekl přes konec paměti');return {file:ZX.makeTape(safe(p.name),r.origin,r.image,entry(r)),entry:entry(r)};}},
 c64:{label:'Commodore 64',cpu:'6502',fps:50,ext:'prg',ram:[2,0xffff],modes:[{id:'hires',label:'hires, 1 barva',widths:[24],maxHeight:21,bits:1,colors:1,aspect:1},{id:'multi',label:'multicolor, 3 barvy',widths:[12],maxHeight:21,bits:2,colors:3,aspect:2}],directives:(p,t)=>spriteDirective(p,t),
  // in multicolour sprites the pairs 01, 10, 11 are $D025, the colour of the sprite and $D026
  sprite(s){const o=[];for(let y=0;y<21;y++)o.push(...(y<s.h?rowBytes(this,s,y):[0,0,0]));return [...o,0];},
  link(p,r){const run=entry(r);if(r.origin===0x801)return {file:Uint8Array.from([1,8,...r.image]),entry:run};if(r.origin<0x810)throw new Error('Program dej na adresu $0810 nebo výš, před něj patří řádek BASICu');const sys=[...String(run)].map(c=>c.charCodeAt(0)),next=0x801+5+sys.length+1,basic=[1,8,next&255,next>>8,10,0,0x9e,...sys,0,0,0],file=new Uint8Array(2+r.origin-0x801+r.image.length);file.set(basic);file.set(r.image,2+r.origin-0x801);return {file,entry:run};},lines:{max:63,lines:312,title:'Cykly, které bere VIC-II',unit:'cyklů'}},
 atari8:{label:'Atari 130XE',cpu:'6502',fps:50,ext:'xex',ram:[0x80,0xbfff],modes:[{id:'player',label:'hráč P/M, 1 barva na sloupec',widths:[8,16,24,32],maxHeight:64,bits:1,colors:1,aspect:2}],directives:(p,t)=>({...spriteDirective(p,t),...textDirective('.antic',c=>{const v=c.charCodeAt(0);return v<32||v>122?-1:v<96?v-32:v;})}),
  sprite(s){const o=[];for(let x=0;x<s.w;x+=8)for(let y=0;y<s.h;y++)o.push(bits(s,x,y,8,1));return o;},
  link(p,r){const e=r.origin+r.image.length-1,run=entry(r);if(r.origin<0x700)throw new Error('Pod $0700 bydlí systém, začni třeba na $2000');return {file:Uint8Array.from([255,255,r.origin&255,r.origin>>8,e&255,e>>8,...r.image,0xe0,2,0xe1,2,run&255,run>>8]),entry:run};},lines:{max:114,lines:312,title:'Sběrnice, kterou bere ANTIC',unit:'cyklů'}},
 a7800:{label:'Atari 7800',cpu:'6502',fps:60,ext:'a78',ram:[0x40,0x27ff],modes:MODES78,directives:(p,t,f)=>maria(p,t,f),link(p,r){const c=cart(p.name,r,null,false);return {file:c.a78,rom:c.rom,entry:entry(r)};},lines:LINES78},
 dream:{label:'Atari 7800 Dream',cpu:'6502',second:'c',fps:60,ext:'a78',ram:[0x40,0x27ff],modes:MODES78,directives:(p,t,f)=>maria(p,t,f),link(p,r){const d=dreamImage(p,this),c=cart(p.name,r,d.bytes,true);return {file:c.a78,rom:c.rom,entry:entry(r),c:d.c,base:d.base,bytes68:d.used};},lines:LINES78}
};
for(const [id,t] of Object.entries(TARGETS))t.id=id;
class CPartError extends Error{}
/* project -> {asm, file, entry, ...}; an error carries .line and .part ('asm' or 'c') */
function build(p,font){
 const t=TARGETS[p.target];if(!t)throw new Error('Neznámý stroj '+p.target);check(p,t);const dirs=t.directives(p,t,font),options={defines:defines(p,t),directives:dirs};let r,extra=null;
 if(t.second)try{extra=dreamImage(p,t);}catch(e){e.part='c';throw e;}if(extra)options.defines.DREAM_PAGES=Math.ceil(extra.bytes.length/2048);
 try{r=t.cpu==='z80'?Z80.assemble(p.asm,options):A65.assemble(p.asm,options);}catch(e){e.part='asm';throw e;}if(!r.image.length)throw new Error('Zdroják nemá žádný program');
 return {target:t,asm:r,...t.link(p,r)};
}
const blank=(t,name,n)=>{const m=t.modes[0],w=m.widths.includes(16)?16:m.widths[m.widths.length-1],h=Math.min(16,m.maxHeight);return {name,w,h:t.id==='c64'?21:h,mode:m.id,colors:[...Array(m.colors)].map((_,i)=>t.id==='zx'||t.id==='c64'?i+1:0x1a+i*0x30),rows:Array.from({length:t.id==='c64'?21:h},()=>'0'.repeat(w))};};
const FORMAT='mdjs-studio8-project';
function parse(o){
 const bad=()=>{throw new Error('Tohle není projekt studia MD.js');};if(!o||o.format!==FORMAT||!TARGETS[o.target]||typeof o.asm!=='string'||o.asm.length>400000||(o.c!==undefined&&(typeof o.c!=='string'||o.c.length>400000)))bad();const list=a=>[...new Set((Array.isArray(a)?a:[]).filter(Number.isInteger))];
 const sprites=(Array.isArray(o.sprites)?o.sprites:[]).slice(0,64).map(s=>{if(!s||typeof s.name!=='string'||!Number.isInteger(s.w)||!Number.isInteger(s.h)||s.w<1||s.w>64||s.h<1||s.h>64||!Array.isArray(s.rows)||!Array.isArray(s.colors))bad();return {name:s.name.slice(0,24),w:s.w,h:s.h,mode:String(s.mode),colors:s.colors.slice(0,3).map(c=>c&255),rows:Array.from({length:s.h},(_,y)=>String(s.rows[y]||'').replace(/[^0-3]/g,'0').slice(0,s.w).padEnd(s.w,'0'))};});
 return {format:FORMAT,version:1,target:o.target,name:String(o.name||'program').slice(0,16),asm:o.asm,c:o.c||'',sprites,breaks:list(o.breaks),breaksC:list(o.breaksC)};
}
const api={TARGETS,build,blank,parse,FORMAT,safe,pixel};if(node)module.exports=api;root.MDStudioTargets=api;
})(typeof window!=='undefined'?window:globalThis);
