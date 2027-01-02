'use strict';
/* A disk for an Apple IIe game that runs on the Dream and G3P card: the boot sector (loader.a65), the part of the 6502 (main.a65) and the program of
 * the card; sectors in the order the loader reads them. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{assemble}=require('../../../m6502/MD-A65.js');
const DOS=[0,7,14,6,13,5,12,4,11,3,10,2,9,1,8,15],ORDER=[0,2,4,6,8,10,12,14,1,3,5,7,9,11,13,15];
module.exports=code=>{
 const src=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),main=assemble(src('main.a65')).image,MAIN=Math.ceil(main.length/256),TOTAL=MAIN+Math.ceil(code.length/256);if(TOTAL>559)throw new Error('disketa plná '+TOTAL);
 const boot=assemble(src('loader.a65'),{defines:{MAIN,TOTAL}}).image;if(boot.length>256)throw new Error('zavaděč '+boot.length);
 const disk=new Uint8Array(143360),data=new Uint8Array(TOTAL*256);data.set(main);data.set(code,MAIN*256);disk.set(boot);
 for(let p=0;p<TOTAL;p++){const n=p+1;disk.set(data.subarray(p*256,p*256+256),((n>>4)*16+DOS[ORDER[n&15]])*256);}
 return {sectors:TOTAL,gz:zlib.gzipSync(disk,{level:9})};
};
