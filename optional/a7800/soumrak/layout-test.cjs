const fs=require('fs'),assert=require('assert'),check=require('./layout.cjs');
const asm=fs.readFileSync(__dirname+'/soumrak.a65','utf8'),js=fs.readFileSync(__dirname+'/build.cjs','utf8');
const [,p,g,l]=js.match(/PROGBANK=(\d+),GFXBANK=(\d+),LEGACYBANK=(\d+)/).map(Number);
const banks=asm.match(/source: .byte (.*)/)[1].split(',').map(x=>{
 const [key,d]=x.split('+');return ({PROGBANK:p,GFXBANK:g})[key]+Number(d||0);
});
const pages=Number(asm.match(/inc page\s+lda page\s+cmp #(\d+)/)[1]);
assert.equal(pages,48);assert.equal(new Set([...banks,l,19,30,31,0,1]).size,12);
const ram=Buffer.alloc(131072),rom=Buffer.alloc(524288);
for(let i=0;i<rom.length;i++)rom[i]=(i*13+(i>>11))&255;
for(let i=0;i<pages;i++){
 const a=banks[i>>3]*16384+(i&7)*2048;rom.copy(ram,i*2048,a,a+2048);
}
assert(ram.subarray(0,49152).equals(rom.subarray(p*16384,p*16384+49152)));
assert(ram.subarray(49152,81920).equals(rom.subarray((g+1)*16384,(g+3)*16384)));
assert(ram.subarray(81920,98304).equals(rom.subarray(g*16384,(g+1)*16384)));
check(44930,0xb194);check(48128,48128);assert.throws(()=>check(48128,48129));assert.throws(()=>check(44930,0xb194-50000));
const start=fs.readFileSync(__dirname+"/start.s","utf8");assert.match(start,/\.long\s+0xc000,_start/);assert.match(start,/lea\s+0xc000,%sp/);
console.log('PASS loader map, legacy isolation, BSS guard');
