'use strict';
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const {assemble}=require('../development/asm68k.js'),x86=require('../development/asm.js'),{EXTENDED,ALINE}=require('../development/isa.js');
const hex=r=>Buffer.from(r.image).toString('hex');

/* m68k-asm-forms.txt: one instruction a line with its bytes, a copy of test/hw */
test('68000 forms',()=>{
 const wrong=[];let n=0;
 for(const line of fs.readFileSync(path.join(__dirname,'m68k-asm-forms.txt'),'utf8').split('\n')){
  const m=/^([0-9a-f]+) (.+)$/.exec(line);if(!m)continue;n++;let got;try{got=hex(assemble(' '+m[2].replace(/\bx\b(?!\w)/g,'*+16')));}catch(e){got=e.message;}if(got!==m[1])wrong.push(line+' -> '+got);
 }
 assert.ok(n>100,'málo případů: '+n);assert.deepStrictEqual(wrong.slice(0,20),[]);
});
test('own instructions of both processors',()=>{
 for(const [name,code] of Object.entries(ALINE))assert.strictEqual(hex(assemble(' '+name.toUpperCase())),code.toString(16),name);
 for(const [name,code] of Object.entries(EXTENDED))assert.strictEqual(hex(x86.assemble(name.toUpperCase())),'0f'+code.toString(16).padStart(2,'0'),name);
 assert.strictEqual(new Set(Object.values(ALINE)).size,Object.keys(ALINE).length);
 assert.strictEqual(new Set(Object.values(EXTENDED)).size,Object.keys(EXTENDED).length);
 assert.strictEqual(hex(assemble('start: d.matid\n col.aabb2\n bra start')),'a000a2006000fffa');
 assert.strictEqual(hex(x86.assemble('a: xmov\n jmp a')),'0f00ebfc');
 assert.throws(()=>assemble(' d.matid d0'),/nemá operandy/);assert.throws(()=>x86.assemble('xmov ax'),/nemá operandy/);
});
