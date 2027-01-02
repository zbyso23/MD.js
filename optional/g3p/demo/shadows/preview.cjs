'use strict';
/* node preview.cjs [samples] [folder]: the cameras of the rooms as traced and in the sixteen colours of the Amiga, one PNG sheet. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{Worker,isMainThread,workerData,parentPort}=require('worker_threads');
const S=require('../amiga/scene.cjs'),P=require('../amiga/picture.cjs'),ROOMS=[require('./scene.cjs').LANTERN],{W,H}=S;
if(!isMainThread){const q=S.render(ROOMS[0],ROOMS[0].cameras[workerData.n],workerData.spp),c=Buffer.alloc(W*H*3);
  for(let i=0;i<c.length;i++){const v=q.rgb[i]*1.45;c[i]=Math.round(255*Math.min(1,(v*v/(v+.06)/(1+v*.45)*1.06))**(1/2.2));} /* the same tone curve as STINY */
  parentPort.postMessage(c);return;}
const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),o=Buffer.alloc(8+b.length);o.writeUInt32BE(d.length,0);b.copy(o,4);o.writeUInt32BE(zlib.crc32(b),4+b.length);return o;};
const png=(w,h,rgb)=>{const head=Buffer.alloc(13),raw=Buffer.alloc((w*3+1)*h);head.writeUInt32BE(w,0);head.writeUInt32BE(h,4);head[8]=8;head[9]=2;for(let y=0;y<h;y++)rgb.copy(raw,y*(w*3+1)+1,y*w*3,(y+1)*w*3);return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);};
(async()=>{const spp=+process.argv[2]||64,to=process.argv[3]||'.',n=ROOMS[0].cameras.length;
  const pics=await Promise.all(Array.from({length:n},(_,i)=>new Promise((ok,no)=>{const w=new Worker(__filename,{workerData:{n:i,spp}});w.on('message',m=>ok(Buffer.from(m)));w.on('error',no);})));
  const gap=4,SW=W*2+gap,SH=n*(H+gap)-gap,sheet=Buffer.alloc(SW*SH*3);
  pics.forEach((c,k)=>{const px=P.soften(c),pal=P.palette(px),q=P.reduce(px,pal);
    for(let y=0;y<H;y++){const row=(k*(H+gap)+y)*SW*3;c.copy(sheet,row,y*W*3,(y+1)*W*3);for(let x=0;x<W;x++)Buffer.from(P.rgb12(pal[q[y*W+x]])).copy(sheet,row+(W+gap+x)*3);}});
  const file=path.join(to,'shadows-lantern.png');fs.writeFileSync(file,png(SW,SH,sheet));console.log(file);})();
