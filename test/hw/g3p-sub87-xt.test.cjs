'use strict';
/* RACE SUB-87 on a PC/XT with the Dream and G3P card: the disk boots without DOS, the DMA carries pictures to VGA, Tandy, EGA, CGA and Hercules, keys and sound. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),{PCMachine}=require(O+'pc/PC-Machine.js'),{XTDream}=require(O+'pc/PC-Dream.js');
const disk=x=>new Uint8Array(zlib.gunzipSync(Buffer.from(/'([A-Za-z0-9+/=]{1000,})'/.exec(fs.readFileSync(O+'g3p/G3P-Sub87-XT'+x+'.js','utf8'))[1],'base64')));
const FIRE=0x39;
function start(video,x=''){
 const pc=new PCMachine('xt',{videoAdapter:video}),card=new XTDream(pc);pc.mountDisk(0,disk(x),'S.IMG');pc.run(100);pc.bootFloppy(0);pc.audio.setCapture(true);
 const p=i=>card.ram[0x7ed00+i],loud={v:0};
 const run=seconds=>{const end=pc.cpu.ticks+seconds*4770000;while(pc.cpu.ticks<end){pc.run(20000);assert.equal(card.g3p.code,0,'the card');assert.ok(!card.crash,card.crash);for(const v of pc.audio.samples)loud.v=Math.max(loud.v,Math.abs(v));pc.audio.samples.length=0;}};
 const tap=(code,after=1)=>{assert.ok(pc.injectKey(code,true,null),'the program has the keyboard');run(.25);pc.injectKey(code,false,null);run(after);};
 let n=0;while(!(card.g3p.stats.frames>5&&p(23)===0x87)&&n++<60)run(1);assert.ok(n<60,'the title');run(1);return {pc,card,p,run,tap,loud};
}
for(const [video,profile,fps,colours] of [['vga',15,6,8],['cga',12,15,4],['hercules',13,9,2],['tandy',14,15,6],['ega',15,9,6]])test('RACE SUB-87 on the XT, '+video+': the first mission, pictures and sound',()=>{
 const q=start(video),v=q.pc.video;assert.equal(q.card.g3p.profile,profile);assert.equal(q.p(0),0);q.tap(FIRE,3);for(let i=0;i<4&&q.p(0)!==1;i++)q.tap(FIRE,3);assert.equal(q.p(0),1);
 const f=q.card.g3p.stats.frames;assert.ok(q.pc.injectKey(FIRE,true,null));q.run(6);q.pc.injectKey(FIRE,false,null);const got=(q.card.g3p.stats.frames-f)/6;assert.ok(got>fps,'pictures a second '+got);assert.ok(q.loud.v>.05,'sound');
 const seen=new Set();for(let y=0;y<200;y+=3)for(let x=0;x<320;x++)seen.add(v.getPixel(x,y));assert.ok(seen.size>=colours,'colours '+seen.size);
});
test('RACE SUB-87 on the XT, the demo version: the title and the first mission',()=>{const q=start('cga','-Demo');q.tap(FIRE,3);for(let i=0;i<4&&q.p(0)!==1;i++)q.tap(FIRE,3);assert.equal(q.p(0),1);});
test('the XT in turbo: 8 MHz, and a VGA draws in sixteen colours',()=>{const pc=new PCMachine('xt',{videoAdapter:'vga',xtTurbo:true}),card=new XTDream(pc);assert.equal(pc.cpuHz,8000000);pc.mountDisk(0,disk(''),'T.IMG');pc.run(100);pc.bootFloppy(0);
 const end=pc.cpu.ticks+8*pc.cpuHz;while(pc.cpu.ticks<end){pc.run(20000);assert.equal(card.g3p.code,0);pc.audio.samples.length=0;}assert.equal(pc.video.mode,0x0d);assert.equal(card.g3p.profile,15);assert.ok(card.g3p.stats.frames>60,'pictures '+card.g3p.stats.frames);});
test('AdLib plays along with the music and a Sound Blaster 2.0 plays the digital sounds',()=>{const pc=new PCMachine('xt',{videoAdapter:'vga'}),card=new XTDream(pc);let notes=0,plays=0;const w=pc.opl.writeData.bind(pc.opl);pc.opl.writeData=(v,t)=>{if(pc.opl.addr>=0xb0&&pc.opl.addr<0xb9&&v&0x20)notes++;w(v,t);};const st=pc.sb2.start.bind(pc.sb2);pc.sb2.start=(...a)=>{plays++;st(...a);};
 pc.mountDisk(0,disk(''),'A.IMG');pc.run(100);pc.bootFloppy(0);
 const p=i=>card.ram[0x7ed00+i],run=seconds=>{const end=pc.cpu.ticks+seconds*pc.cpuHz;while(pc.cpu.ticks<end){pc.run(20000);assert.equal(card.g3p.code,0);pc.audio.samples.length=0;}},tap=(code,after)=>{pc.injectKey(code,true,null);run(.25);pc.injectKey(code,false,null);run(after);};
 let n=0;while(!(card.g3p.stats.frames>5&&p(23)===0x87)&&n++<60)run(1);run(3);for(let i=0;i<5&&p(0)!==1;i++)tap(0x39,3);assert.ok(pc.injectKey(0x39,true,null));run(8);
 assert.equal(card.ram[0x7ee10],1,'the Sound Blaster is found');assert.ok(notes>8,'notes '+notes);assert.ok(plays>2,'sounds '+plays);assert.equal(pc.sb2.unsupported.length,0);});
