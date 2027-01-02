'use strict';
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path'),vm=require('vm');
const {pages,pack,LIBS}=require('../demo/build.cjs');
test('the machine page loads every library and its disks are up to date',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 assert.deepEqual([...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]),[...LIBS,'demo/pack.js']);
 new vm.Script(html.match(/<script>\n([\s\S]*?)\n<\/script>/)[1]);
 assert.ok(fs.readFileSync(path.join(__dirname,'../demo/pack.js'),'utf8')===pack(),'demo/pack.js is not built: node demo/build.cjs');
});
test('the built pages parse, load the machine and are up to date in the repo',()=>{
 const all=Object.entries(pages());assert.equal(all.length,5);
 for(const [file,html] of all){
  const scripts=[...html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map(m=>m[1]);assert.equal(scripts.length,2,file);
  const box=vm.createContext({});vm.runInContext(scripts[0],box);assert.equal(typeof box.SX86Machine.Machine,'function',file);new vm.Script(scripts[1]);
  assert.ok(fs.readFileSync(path.join(__dirname,'../demo',file),'utf8')===html,file+' is not built: node demo/build.cjs');
 }
});
