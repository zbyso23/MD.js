'use strict';
/* RACE SUB-87: effects and an espeak-ng voice, already coded in sound.bin.gz (made by optional/g3p/demo/sub87 of the repo). GPL-3.0-only. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),FILE=path.join(__dirname,'sound.bin.gz'),RATES=[6000,8000,11000,16000];
function load(){const b=zlib.gunzipSync(fs.readFileSync(FILE)),n=b.readUInt32LE(0),l=JSON.parse(b.subarray(4,4+n).toString('latin1'));let at=4+n;return l.map(o=>{const q={...o,data:[...b.subarray(at,at+o.l)]};at+=o.l;while(q.data.length&3)q.data.push(0);return q;});}
module.exports={load,RATES};
