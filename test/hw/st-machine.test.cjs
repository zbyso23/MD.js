'use strict';
/* Atari ST without TOS: a tiny ROM of our own. With EMUTOS=/path/etos192xx.img also boots the real one. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {STMachine}=require('../../optional/atari/ST-Machine.js');
function rom(words){const r=new Uint8Array(192*1024),w=(a,v)=>{r[a]=v>>8;r[a+1]=v&255;};[0,0x8000,0xfc,0x0100].forEach((v,i)=>w(i*2,v));words.forEach((v,i)=>w(0x100+i*2,v));return r;}
test('ST: RESET keeps the CPU running, palette and screen address reach the picture',()=>{
 // RESET; MOVE.B #5,$FFFF8001; MOVE.B #1,$FFFF8201; MOVE.W #$700,$FFFF8240; MOVE.W #$007,$FFFF825E; fill 0x10000 with ones; BRA *
 const m=new STMachine({rom:rom([0x4e70,0x13fc,5,0xffff,0x8001,0x13fc,1,0xffff,0x8201,0x33fc,0x700,0xffff,0x8240,0x33fc,7,0xffff,0x825e,0x41f9,1,0,0x303c,1999,0x20fc,0xffff,0xffff,0x51c8,0xfff8,0x60fe])});
 for(let i=0;i<4;i++)m.runFrame();assert.ok(!m.cpu.halted);assert.equal(m.pixels[0]>>>0,0xffff0000,'colour 15 is blue');assert.equal(m.pixels[199*640]>>>0,0xff0000ff,'colour 0 is red');
});
test('ST: memory controller folds addresses the way TOS expects, on ST and STE',()=>{
 for(const [ste,alias] of [[false,0x408],[true,0x80008]]){const m=new STMachine({rom:rom([0x60fe]),ste});m.write8(0xff8001,10,5);m.write16(8,0x1234,5);assert.equal(m.read16(alias,5),0x1234);
  m.write8(0xff8001,5,5);m.write16(0x80010,0x4321,5);assert.notEqual(m.read16(0x10,5),0x4321);}
});
test('ST: MFP timer C at 200 Hz, vertical blank 50 Hz',()=>{
 const m=new STMachine({rom:rom([0x60fe])});m.mfp.write(4,0x20);m.mfp.write(10,0x20);m.mfp.write(17,192);m.mfp.write(14,0x50);let n=0;const p=m.mfp.pulse.bind(m.mfp);m.mfp.pulse=t=>{const c=m.mfp.ip;m.mfp.ip=0;p(t);if(m.mfp.ip&32)n++;m.mfp.ip=0;void c;};
 for(let i=0;i<50;i++)m.runFrame();assert.ok(Math.abs(n-200)<=1,String(n));
});
const zlib=require('node:zlib'),path=require('node:path'),unpack=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.join(__dirname,'../../optional',f),'utf8').match(/='([^']+)'/)[1],'base64')));
test('ST and STE: EmuTOS reaches the desktop with every RAM size, our boot disk runs with sound',()=>{
 for(const [file,ste] of [['atari/EmuTOS-192.js',false],['atari/EmuTOS-256.js',true]]){
  const r=unpack(file);for(const ram of [512,1024,4096]){const m=new STMachine({rom:r,ste,ram});for(let i=0;i<700;i++)m.runFrame();assert.ok(!m.cpu.halted);assert.equal((m.ram[0x42e]<<24|m.ram[0x42f]<<16|m.ram[0x430]<<8|m.ram[0x431])/1024,ram);assert.ok(new Set(m.pixels.subarray(0,128000)).size>=3);}
  const m=new STMachine({rom:r,ste,ram:1024}),ev=new Set();m.insert(0,unpack('atari/ST-Demo-Disk.js'),'demo');m.onFloppy=e=>ev.add(e);let peak=0,dma=false;for(let i=0;i<900;i++){m.runFrame();dma=dma||m.snd.on;for(const v of m.takeAudio()[0])peak=Math.max(peak,v);}
  assert.ok(peak>0.1);assert.equal(dma,ste,'DMA drums only on the STE');assert.ok(new Set(m.pixels.subarray(0,128000)).size>30,'rasters');assert.ok(ev.has('step')&&ev.has('motor-off'));
 }
});
