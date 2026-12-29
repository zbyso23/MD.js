#!/usr/bin/env node
'use strict';
/* Our assemblers on a command line: node asm.cjs source.a65|source.z80 result.bin [NAME=number ..] [--option=value ..]. GPL-3.0-only. */
const fs=require('fs'),[,,from,to,...rest]=process.argv,defines={},o={defines};if(!from||!to){console.error('node asm.cjs source.a65|source.z80 result.bin [NAME=number ..]');process.exit(2);}
const value=v=>v==='true'?true:v==='false'?false:v!==''&&Number.isFinite(+v)?+v:v;for(const a of rest){const i=a.indexOf('='),n=a.slice(0,i),v=value(a.slice(i+1));if(n.startsWith('--'))o[n.slice(2)]=v;else defines[n]=v;}
const r=require('../../optional/m6502/'+(/\.z80$/.test(from)?'MD-AZ80.js':'MD-A65.js')).assemble(fs.readFileSync(from,'utf8'),o);fs.writeFileSync(to,Buffer.from(r.image));
