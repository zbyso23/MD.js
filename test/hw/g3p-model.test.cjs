'use strict';
/* docs/TECH_SPEC.md stays true: its vectors, a second model in C written from it, its programs run in the machines. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),zlib=require('node:zlib'),path=require('node:path'),{execFileSync}=require('node:child_process');
const O=path.join(__dirname,'../../optional/'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64'))),DOC=fs.readFileSync(path.join(__dirname,'../../docs/TECH_SPEC.md'),'utf8'),V=require(O+'g3p/model/vectors.cjs');
const code=h=>{const s=DOC.slice(DOC.indexOf(h));return s.slice(s.indexOf('```asm')+7,s.indexOf('```',s.indexOf('```asm')+7));};
const machineZX=()=>{const vm=require('node:vm'),ZX=path.join(__dirname,'../../zx/'),env=vm.createContext({window:{}}),{Spectrum}=require(O+'studio/ZX-Machine.js');vm.runInContext(fs.readFileSync(ZX+'vendor/Z80-mdzx.js','utf8'),env);return new Spectrum({rom:new Uint8Array(fs.readFileSync(ZX+'roms/zx48.rom')),Z80:vm.runInContext('Z80',env),g3p:true});};
const part=DOC.slice(DOC.indexOf('### 13.1')),block=part.slice(part.indexOf('```')+4,part.indexOf('```',part.indexOf('```')+4)),STREAM=block.split('\n').flatMap(l=>(l.match(/^((?:[0-9A-F]{2} )*[0-9A-F]{2})(?:\s{2,}|$)/)||['',''])[1].split(' ').filter(Boolean).map(x=>parseInt(x,16)));
const expected=(host,profile)=>V.play(host,profile,STREAM);
test('the table of vectors in the document is what the core gives',()=>{assert.ok(DOC.includes(V.table()),'node optional/g3p/model/vectors.cjs prints the right one');for(const [n,h,p,b] of V.VECTORS)assert.equal(V.play(h,p,b).code,0,n);});
test('the model in C, written from the document, gives the same bytes for vectors and random streams',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'g3p-')),exe=path.join(dir,'model');try{
  try{execFileSync('gcc',['--version'],{stdio:'ignore'});}catch{t.skip('gcc není k dispozici');return;}execFileSync('gcc',['-O2','-w','-o',exe,O+'g3p/model/model.c']);
  const same=(name,h,p,b)=>{const q=V.play(h,p,b),o=execFileSync(exe,{input:V.input(h,p,b),maxBuffer:1<<28}),want=Buffer.concat([Buffer.from([0]),q.frames,Buffer.from(q.canvas),Buffer.from([q.code])]);assert.ok(!Buffer.compare(o,want),name);};
  for(const v of V.VECTORS)same(...v);for(let s=0;s<40;s++)for(const [h,p,o] of [['zx',1,V.ALL],['c64',[2,5][s&1],V.ALL],['xe',[3,4][s&1],V.ALL],['a500',16+s%3,V.SPACE],['a500',16+s%3,V.TEXTURE],['dream',6,[...V.ALL,...V.SPACE,...V.TEXTURE]],['st',8,[...V.ALL,...V.SPACE,...V.TEXTURE]]])same(h+p+' '+s,h,p,V.stream(s*31+7,60,h,p,o,2+s%5));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('the 6502 program of the document draws on the C64',()=>{
 assert.equal(STREAM.length,28);const {C64}=require(O+'c64/C64-Machine.js'),{assemble}=require(O+'m6502/MD-A65.js'),rom=un('c64/C64-ROM.js'),m=new C64({basic:rom.subarray(0,8192),kernal:rom.subarray(8192,16384),chars:rom.subarray(16384),g3p:true});for(let i=0;i<120;i++){m.runFrame();m.takeAudio();}
 const src=code('### 13.2'),i=src.indexOf('; paket');const p=assemble('*=$c000\n sei\n'+src.slice(0,i)+' lda #<data\n sta $fb\n lda #>data\n sta $fc\n ldy #0\n ldx #'+STREAM.length+'\n jsr send\nloop: jsr irq\n jmp loop\n'+src.slice(i)+'data: .byte '+STREAM.join()+'\n');
 m.ram.set(p.image,0xc000);m.cpu.pc=0xc000;for(let i=0;i<4;i++)m.runFrame();assert.equal(m.g3p.code,0);assert.equal(m.g3p.stats.bytes,8000);assert.deepEqual(Buffer.from(m.ram.subarray(0x2000,0x3f40)),expected('c64',5).frames);
});
test('the Z80 program of the document draws on the ZX Spectrum',()=>{
 const m=machineZX(),AZ=require(O+'m6502/MD-AZ80.js');for(let i=0;i<150;i++)m.runFrame();const p=AZ.assemble(' org $8000\n di\n ld bc,$d2bf\n ld a,1\n out (c),a\n ld a,8\n out (c),a\n ld hl,data\n ld e,'+STREAM.length+'\n call send\nloop: call frame\n jr loop\n'+code('### 13.3')+'data: db '+STREAM.join()+'\n');
 m.mem.set(p.image,0x8000);const s=m.core.getState();s.pc=0x8000;s.sp=0x7f00;s.halted=false;m.core.setState(s);for(let i=0;i<4;i++)m.runFrame();assert.equal(m.g3p.code,0);assert.deepEqual(Buffer.from(m.mem.subarray(0x4000,0x5b00)),expected('zx',1).frames);
});
test('the 68000 lines of the document send one picture to the chip memory',()=>{
 const {AmigaMachine}=require(O+'amiga/Amiga-Machine.js'),{assemble}=require(O+'m68k/MD-A68.js'),m=new AmigaMachine({rom:new Uint8Array(zlib.gunzipSync(Buffer.concat([...fs.readFileSync(O+'amiga/AROS-ROM.js','utf8').matchAll(/'([A-Za-z0-9+/=]{1000,})'/g)].map(m=>Buffer.from(m[1],'base64'))))),g3p:true});m.boardAt=0xe90000;m.overlay=false;m.intena=0;m.updateIrq();m.ciaa.pra=0;m.dmacon=0;m.chip.fill(0xaa,0x20000,0x2a001);
 const p=assemble(' lea $e90000,a5\n'+code('### 13.4')+'stop: bra stop\n',{origin:0x10000});m.chip.set(p.image,0x10000);m.cpu.sr=0x2700;m.cpu.a[7]=0x7f000;m.cpu.stopped=false;m.cpu.jump(0x10000);for(let i=0;i<4;i++){m.runFrame();m.takeAudio();}
 assert.equal(m.g3p.code,0);assert.equal(m.g3p.stats.bytes,40960);assert.ok(m.chip.subarray(0x20000,0x2a000).every(v=>v===0));assert.equal(m.chip[0x2a000],0xaa);
});
test('the 68000 lines for the Atari ST: commands go in as addresses, the picture comes out like the screen',()=>{
 const {STMachine}=require(O+'atari/ST-Machine.js'),{assemble}=require(O+'m68k/MD-A68.js'),rom=new Uint8Array(zlib.gunzipSync(Buffer.concat([...fs.readFileSync(O+'atari/EmuTOS-192.js','utf8').matchAll(/'([A-Za-z0-9+/=]{1000,})'/g)].map(m=>Buffer.from(m[1],'base64'))))),m=new STMachine({rom,ram:1024,g3p:true});for(let i=0;i<120;i++){m.runFrame();m.takeAudio();}
 const p=assemble(' lea data(pc),a1\n lea $50000,a2\n move.w #'+STREAM.length+',d1\n'+code('### 16.2')+'stop: bra stop\ndata: dc.b '+STREAM.join()+'\n even\n',{origin:0x40000});m.ram.set(p.image,0x40000);m.ram.fill(0xaa,0x50000,0x56401);m.cpu.sr=0x2700;m.cpu.a[7]=0x3f000;m.cpu.stopped=false;m.cpu.jump(0x40000);for(let i=0;i<6;i++){m.runFrame();m.takeAudio();}
 assert.equal(m.g3p.code,0);assert.deepEqual(Buffer.from(m.ram.subarray(0x50000,0x56400)),expected('st',8).frames);assert.equal(m.ram[0x56400],0xaa);assert.equal(m.g3p.read(0)&8,0,'COMMIT freed the picture');
});
