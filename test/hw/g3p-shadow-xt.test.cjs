'use strict';
/* THE SHADOW CASE on a PC/XT with the Dream and G3P card: the disk boots without DOS, the DMA carries pictures to VGA, Tandy, EGA, CGA and Hercules. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),{PCMachine}=require(O+'pc/PC-Machine.js'),{XTDream}=require(O+'pc/PC-Dream.js');
const disk=new Uint8Array(zlib.gunzipSync(Buffer.from(/'([A-Za-z0-9+/=]{1000,})'/.exec(fs.readFileSync(O+'g3p/G3P-ShadowCase-XT.js','utf8'))[1],'base64')));
const FIRE=0x39,RIGHT=0x4d;
for(const [video,profile,fps,colours] of [['vga',15,8,8],['tandy',14,14,6],['ega',15,8,6],['cga',12,14,4],['hercules',13,8,2]])test('THE SHADOW CASE on the XT, '+video+': title, a fight, pictures and sound',()=>{
 const pc=new PCMachine('xt',{videoAdapter:video}),card=new XTDream(pc);pc.mountDisk(0,disk,'S.IMG');pc.run(100);pc.bootFloppy(0);pc.audio.setCapture(true);let loud=0;
 const run=seconds=>{const end=pc.cpu.ticks+seconds*4770000;while(pc.cpu.ticks<end){pc.run(20000);assert.equal(card.g3p.code,0,'the card');assert.ok(!card.crash,card.crash);for(const v of pc.audio.samples)loud=Math.max(loud,Math.abs(v));pc.audio.samples.length=0;}};
 const tap=(code,after)=>{assert.ok(pc.injectKey(code,true,null),'the program has the keyboard');run(.25);pc.injectKey(code,false,null);run(after);};
 run(8);assert.equal(card.g3p.profile,profile);assert.ok(card.g3p.stats.frames>20,'the title');tap(FIRE,6);
 const f=card.g3p.stats.frames;for(let i=0;i<6;i++)tap(i%2?FIRE:RIGHT,1);const got=(card.g3p.stats.frames-f)/7.5;assert.ok(got>fps,'pictures a second '+got);assert.ok(loud>.05,'sound');
 const v=pc.video,seen=new Set();for(let y=0;y<200;y+=3)for(let x=0;x<320;x++)seen.add(v.getPixel(x,y));assert.ok(seen.size>=colours,'colours '+seen.size);
});
