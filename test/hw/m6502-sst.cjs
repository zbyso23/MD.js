'use strict';
/* Full check of the 6502 core against https://github.com/SingleStepTests/65x02 (MIT): registers, memory and every bus cycle.
 * node test/hw/m6502-sst.cjs <folder with 00.json to ff.json> [tests per file] [c02]; the 65C02 is checked with the folder synertek65c02 */
const fs=require('fs'),path=require('path'),{M6502,OPS}=require('../../optional/m6502/M6502-Core.js');
const dir=process.argv[2],limit=+process.argv[3]||1e9,ram=new Uint8Array(65536);let log=[],total=0,failed=0;
const c02=process.argv[4]==='c02',{M65C02,OPS_C02}=require('../../optional/m6502/M65C02-Core.js'),cpu=new (c02?M65C02:M6502)({read(a){log.push([a,ram[a],'read']);return ram[a];},write(a,v){log.push([a,v,'write']);ram[a]=v;}});
for(const f of fs.readdirSync(dir).filter(f=>/^[0-9a-f]{2}\.json$/.test(f)).sort()){
 const tests=JSON.parse(fs.readFileSync(path.join(dir,f))).slice(0,limit);let bad=0,first='';
 for(const t of tests){for(const [a,v] of t.initial.ram)ram[a]=v;const i=t.initial,e=t.final;Object.assign(cpu,{pc:i.pc,s:i.s,a:i.a,x:i.x,y:i.y,p:i.p,jammed:false,lastIrq:false,lastNmi:false,nmiEdge:false,irq:false});log=[];cpu.step();total++;
  const why=['pc','s','a','x','y','p'].filter(k=>cpu[k]!==e[k]).map(k=>`${k} ${cpu[k]}!=${e[k]}`);for(const [a,v] of e.ram)if(ram[a]!==v)why.push(`[${a}] ${ram[a]}!=${v}`);if(JSON.stringify(log)!==JSON.stringify(t.cycles))why.push('bus '+JSON.stringify(log)+' expected '+JSON.stringify(t.cycles));if(why.length){bad++;first=first||t.name+': '+why.join('; ')+' p='+i.p;}}
 if(bad){failed+=bad;console.log(f,(c02?OPS_C02:OPS)[parseInt(f,16)].join(' '),bad+'/'+tests.length,first.slice(0,420));}
}
console.log(`${total} tests, ${failed} failed`);if(failed||!total)process.exitCode=1;
