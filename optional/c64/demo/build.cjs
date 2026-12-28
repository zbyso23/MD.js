'use strict';
/* Demo and free ROMs of the C64 page. node build.cjs <open-roms/bin>  (without the folder only the demo). GPL-3.0-only. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{assemble}=require('../../m6502/MD-A65.js');
const row=(n,f)=>'        .byte '+[...Array(n)].map((_,i)=>f(i)).join(',')+'\n',bar=[2,8,10,7,1,7,13,5,13,3,14,6,14,4,10,2];
const PAL=985248,freq=[...Array(64)].map((_,i)=>i?Math.min(65535,Math.round(65.406*2**((i-1)/12)*16777216/PAL)):0);
const source=fs.readFileSync(__dirname+'/ultra.a65','utf8')+'bars:\n'+row(256,i=>bar[i>>2&15])+'sine:\n'+row(256,i=>Math.round(127.5+127.5*Math.sin(i/128*Math.PI)))+'freqlo:\n'+row(64,i=>freq[i]&255)+'freqhi:\n'+row(64,i=>freq[i]>>8);
const pack=(name,b)=>`(typeof window!=='undefined'?window:globalThis).${name}='${zlib.gzipSync(b,{level:9}).toString('base64')}';\nif(typeof module!=='undefined')module.exports=globalThis.${name};\n`;
const r=assemble(source),prg=Buffer.concat([Buffer.from([1,8]),Buffer.from(r.image)]);fs.writeFileSync(path.join(__dirname,'../C64-Demo.js'),'/* demo/ultra.a65, GPL-3.0-only */\n'+pack('MDC64Demo',prg));console.log('demo',prg.length);
if(process.argv[2]){const f=n=>fs.readFileSync(path.join(process.argv[2],n));fs.writeFileSync(path.join(__dirname,'../C64-ROM.js'),'/* MEGA65 Open ROMs: BASIC, KERNAL, characters; LGPL-3.0-or-later, parts MIT, see licenses/ */\n'+pack('MDC64Rom',Buffer.concat([f('basic_generic.rom'),f('kernal_generic.rom'),f('chargen_openroms.rom')])));}
