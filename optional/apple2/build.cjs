'use strict';
/* Packs the ROMs of the Apple IIe: OpenII, our Disk II ROM and the characters. node build.cjs <openii-iie-enhanced.rom>. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{assemble}=require('../m6502/MD-A65.js'),out=path.join(__dirname,'Apple2-ROM.js');
const rom=process.argv[2]?fs.readFileSync(process.argv[2]):zlib.gunzipSync(Buffer.from(require(out),'base64')).subarray(0,16384);if(rom.length!==16384)throw new Error('ROM');
const boot=Buffer.from(assemble(fs.readFileSync(__dirname+'/boot.a65','utf8')).image);if(boot.length!==256)throw new Error('boot '+boot.length);
// letters from OpenSE BASIC, seven dots wide, the lowest bit is on the left
const font=fs.readFileSync(path.join(__dirname,'../../zx/roms/zx48.rom')).subarray(0x3d00,0x4000),chars=Buffer.alloc(128*8),flip=v=>{let r=0;for(let i=0;i<7;i++)if(v>>6-i&1)r|=1<<i;return r;};for(let i=0;i<768;i++)chars[i]=flip(font[i]&127);chars.fill(0,95*8,96*8);for(let y=0;y<8;y++)chars[95*8+y]=y&1?0x55:0x2a;
// thirty two small pictures of our own in the places of MouseText
const P=['...#.....###...#####.#######.#####...###.....#..........','...#.....#.#...#...#.#.....#.#...#...#.#.....#..........','#......##.....###....####...###....##.....#.............','#######.#...#...#.#.....#.....#.#...#...#.#######.......','......#......#.....##.#...##.#....###.....#.............','......#......#.....##.#...##.#....###.....#......#######','.....#......#.#....#...#..#...#....#.#......#...........','#######.......#######.......#######.......#######.......','...#.....##....#######.##.....#.....................','......................#.#.#...................','...#......#......#....#####....###......#...............','...#.....###...#####....#......#......#.................','#######.................................................','......#......#...#..#..##..#.######..##.....#...........','#######################################################.','#......##......##.....#####..##.....##......#...........'];
for(let n=0;n<32;n++){const p=(P[n%16]||'').padEnd(56,'.');for(let y=0;y<8;y++){let v=0;for(let x=0;x<7;x++){const on=p[y*7+x]==='#';if(n<16?on:n===16?y===3||x===3:n===17?y===0:n===18?y===7:n===19?y===0||y===7:n===20?x===6:n===21?x===0:n===22?(x+y)%2===0:n===23?(x+y)%4===0:n===24?x===3:n===25?y===3:on)v|=1<<x;}chars[(96+n)*8+y]=v;}}
const z=zlib.gzipSync(Buffer.concat([rom,boot,chars]),{level:9});fs.writeFileSync(out,`/* OpenII 1.0.7, firmware of the enhanced Apple IIe, Copyright (c) 2026 OpenII contributors, with a BASIC ported from Microsoft BASIC for 6502,
   Copyright (c) Microsoft Corporation; both under the MIT License, full text in licenses/README.md. Disk II ROM (boot.a65) and MouseText pictures
   are ours, GPL-3.0-only; the letters come from OpenSE BASIC, GPL-2.0-or-later. Layout: 16384 firmware, 256 disk, 1024 characters. */
(typeof window!=='undefined'?window:globalThis).MDApple2Rom='${z.toString('base64')}';
if(typeof module!=='undefined')module.exports=globalThis.MDApple2Rom;
`);console.log('packed',z.length);
