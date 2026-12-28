'use strict';
/* Amiga 500: chips on their own, then the real AROS ROM and our boot disk. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {AmigaMachine,mfmTrack,decodeTrack}=require('../../optional/amiga/Amiga-Machine.js');
const DIR=path.join(__dirname,'../../optional'),unpack=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.join(DIR,f),'utf8').match(/='([^']+)'/)[1],'base64')));
function bare(){const r=new Uint8Array(262144);r.set([0,4,0,0,0,0xf8,1,0]);r.set([0x60,0xfe],0x100);const m=new AmigaMachine({rom:r});m.overlay=false;return m;}
test('Amiga: MFM track survives encoding and decoding, damaged sector is refused',()=>{
 const a=new Uint8Array(901120).map((_,i)=>i*31>>3),b=new Uint8Array(901120),t=mfmTrack(a,77);assert.equal(decodeTrack(t,b,77),11);const o=77*5632;assert.deepEqual(b.subarray(o,o+5632),a.subarray(o,o+5632));
 t[400]^=0x0100;assert.equal(decodeTrack(t,b,77),10);
});
test('Amiga: blitter copies with shift and masks, fills, and draws lines in every direction',()=>{
 const m=bare(),R=(r,v)=>m.regWrite(r,v),P=(r,v)=>{R(r,v>>16);R(r+2,v&0xffff);};R(0x96,0x8240);
 m.chip.set([0xff,0xff],0x1000);R(0x40,0x49f0);R(0x42,0);R(0x44,0xffff);R(0x46,0x0000);R(0x64,0);R(0x66,0);P(0x50,0x1000);P(0x54,0x2000);R(0x58,1<<6|2);m.blitFinish();assert.deepEqual([...m.chip.subarray(0x2000,0x2004)],[0x0f,0xff,0xf0,0]);
 m.chip.set([0x10,0x08],0x1000);R(0x40,0x09f0);R(0x42,0x000a);R(0x46,0xffff);P(0x50,0x1000);P(0x54,0x2000);R(0x58,1<<6|1);m.blitFinish();assert.equal(m.chip[0x2000]<<8|m.chip[0x2001],0x1ff8);
 const draw=(x1,y1,x2,y2)=>{m.chip.fill(0,0x8000,0xa000);if(y1>y2)[x1,y1,x2,y2]=[x2,y2,x1,y1];let dx=x2-x1,dy=y2-y1,code=1,big,small;if(dx<0){dx=-dx;code=9;}if(dx>=dy){code=code===1?0x11:0x15;big=dx;small=dy;}else{big=dy;small=dx;}
  const p=0x8000+y1*40+(x1>>4)*2;R(0x40,(x1&15)<<12|0xbca);R(0x42,code|(2*small-big<0?0x40:0));R(0x44,0xffff);R(0x46,0xffff);R(0x60,40);R(0x66,40);R(0x62,4*small);R(0x64,4*(small-big)&0xffff);P(0x50,4*small-2*big&0xffff);P(0x48,p);P(0x54,p);R(0x74,0x8000);R(0x72,0xffff);R(0x58,(big+1)<<6|2);m.blitFinish();
  const at=(x,y)=>m.chip[0x8000+y*40+(x>>3)]>>(7-(x&7))&1;let n=0;for(let y=0;y<200;y++)for(let x=0;x<320;x++)n+=at(x,y);assert.ok(at(x1,y1)&&at(x2,y2),[x1,y1,x2,y2].join());assert.equal(n,big+1);};
 for(const [x,y] of [[150,60],[120,90],[60,90],[20,60],[20,50],[60,5],[120,5],[150,30],[90,90],[150,50]])draw(90,50,x,y);
});
test('Amiga: copper changes the background on the right line, CIA timer and frame rate',()=>{
 const m=bare(),R=(r,v)=>m.regWrite(r,v),list=[0x180,0xf00,0x6401,0xff00,0x180,0x00f,0xffff,0xfffe];list.forEach((v,i)=>{m.chip[0x1000+i*2]=v>>8;m.chip[0x1001+i*2]=v;});
 R(0x80,0);R(0x82,0x1000);R(0x96,0x8280);for(let i=0;i<3;i++)m.runFrame();const at=y=>m.pixels[(y-26)*2*720+300]>>>0;assert.equal(at(99),0xff0000ff);assert.equal(at(101),0xffff0000);
 assert.ok(Math.abs(m.cpu.cycles/m.frames-227*313*2)<400);m.ciaa.write(4,0x34);m.ciaa.write(5,0x12);m.ciaa.write(14,0x11);m.ciaa.icr=0;m.ciaa.tick(0x1234);assert.equal(m.ciaa.icr&1,0);m.ciaa.tick(1);assert.equal(m.ciaa.icr&1,1);
});
test('Amiga: AROS waits for a disk, our boot disk runs with sound, 512 KB is enough',()=>{
 const rom=unpack('amiga/AROS-ROM.js'),disk=unpack('amiga/Amiga-Demo-Disk.js');
 const m=new AmigaMachine({rom,ram:1024});for(let i=0;i<900;i++)m.runFrame();assert.match(m.serial,/ROMInfo/);assert.ok(new Set(m.pixels).size>5,'the AROS picture');m.insert(0,disk.slice(),'late');for(let i=0;i<900;i++)m.runFrame();assert.equal(m.bplcon[0],0x5600,'a disk inserted later boots too');
 for(const ram of [512,1024]){const n=new AmigaMachine({rom,ram}),ev=new Set();n.insert(0,disk.slice(),'demo');n.onFloppy=e=>ev.add(e);let peak=0;for(let i=0;i<900;i++){n.runFrame();for(const v of n.takeAudio()[0])peak=Math.max(peak,v);}
  assert.ok(!n.cpu.halted);assert.equal(n.bplcon[0],0x5600);assert.ok(peak>0.1);assert.ok(new Set(n.pixels).size>60,'rainbow');for(const e of ['motor-on','step','motor-off'])assert.ok(ev.has(e),e);}
});
