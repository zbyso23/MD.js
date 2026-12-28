'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const x86=require('./x86-harness.cjs'),z80=require('./z80-harness.cjs');
const load=n=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname,n))));
const core=path.join(__dirname,'../../optional/pc/PC-Core.js');
for(const [kind,min] of [['8088',290],['286',320]])test(`${kind}: každá instrukce se shoduje se skutečným čipem`,()=>{
 const data=load(`cpu-${kind}.json.gz`),cpu=x86.create(core,kind),bad=[];
 assert.ok(Object.keys(data).length>=min,'chybí instrukce ve vzorku');
 for(const [op,{mask,tests}] of Object.entries(data))for(const t of tests){const e=cpu.run(t,mask);if(e)bad.push(`${op} ${t[0]}: ${e}`);}
 assert.deepEqual(bad.slice(0,20),[]);
});
test('Z80: každá instrukce včetně počtu taktů',()=>{
 const data=load('cpu-z80.json.gz'),cpu=z80.create(path.join(__dirname,'../../zx/vendor/Z80-mdzx.js')),bad=[];
 assert.ok(Object.keys(data).length>=1595);
 for(const [op,tests] of Object.entries(data))for(const t of tests){const e=cpu.run(t);if(e)bad.push(`${op}: ${e}`);}
 assert.deepEqual(bad.slice(0,20),[]);
});
