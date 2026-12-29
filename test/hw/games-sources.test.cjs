'use strict';
/* No game without its sources: every published program is on the list, has complete sources in games/ and was made of exactly those. Needs no compiler. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),R=path.join(__dirname,'../../'),LIST=require('../../tools/games/list.cjs'),M=require('../../tools/games/machine.cjs');
const name=f=>path.basename(f,'.js'),all=Object.values(LIST);
test('every published game is on the list',()=>{const on=new Set(all.flatMap(v=>v.out.map(name)));for(const f of fs.readdirSync(R+'optional/g3p'))if(/^G3P-.*\.js$/.test(f)&&!/^G3P-(Core|Hosts)\.js$/.test(f))assert.ok(on.has(name(f)),f+' is missing in tools/games/list.cjs');});
test('hand-written sources, builds and tests are here',()=>{for(const v of all)for(const f of [v.src,v.build,...v.also||[],...v.out,...v.tests.map(t=>`test/hw/${t}.test.cjs`)])assert.ok(fs.existsSync(R+f),f);});
for(const v of all)if(!v.plain)test('sources of '+v.title,()=>{for(const f of v.out){const d=R+'games/'+name(f)+'/',read=n=>fs.readFileSync(d+n,'utf8'),sh=read('build.sh');
 let sources=0;for(const w of sh.split(/\s+/))if(/^[\w-]+\.(c|s|a65|z80|ld|cfg)$/.test(w)){assert.ok(fs.existsSync(d+w),name(f)+'/'+w);sources++;for(const m of read(w).matchAll(/^\s*(?:#\s*include|\.include|\.incbin)\s+"([^"]+)"/gm))assert.ok(fs.existsSync(d+m[1]),name(f)+'/'+m[1]);}
 assert.ok(sources);assert.ok(read('build.sha256').trim());
 assert.equal(crypto.createHash('sha256').update(M.payload(f)).digest('hex'),read('published.sha256').split(' ')[0],name(f)+' was not built from the sources in games/: node tools/games.cjs export');}});
