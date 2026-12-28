'use strict';
/* Studio of the 8-bit machines without a page: Z80 assembler, building for every machine, the same game on all of them, projects. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const R=path.join(__dirname,'../..'),O=R+'/optional/',{loadZ80}=require('./z80-harness.cjs'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64')));
const Z=require(O+'m6502/MD-AZ80.js'),T=require(O+'studio/Targets.js'),EX=require(O+'studio/Examples.js'),ZX=require(O+'studio/ZX-Machine.js'),rom=new Uint8Array(fs.readFileSync(R+'/zx/roms/zx48.rom')),font=rom.subarray(0x3d00,0x3f00),Z80=loadZ80(R+'/zx/vendor/Z80-mdzx.js');
const make={zx:()=>new ZX.Spectrum({rom,Z80}),c64:()=>{const r=un('c64/C64-ROM.js');return new (require(O+'c64/C64-Machine.js').C64)({basic:r.subarray(0,8192),kernal:r.subarray(8192,16384),chars:r.subarray(16384)});},atari8:()=>{const r=un('atari8/XE-ROM.js');return new (require(O+'atari8/XE-Machine.js').AtariXE)({os:r.subarray(0,16384),basic:r.subarray(16384)});},a7800:()=>new (require(O+'a7800/A7800-Machine.js').Atari7800)({}),dream:()=>{const m=make.a7800();new (require(O+'a7800/Dream.js').Dream)(m);m.reset();return m;}};
const start=(id,p)=>{const b=T.build(p,font),m=make[id]();if(m.media)m.media(b.file,'P.'+b.target.ext);else m.insert(0,b.file,'P.A78');return {b,m};},run=(m,n,each)=>{let loud=0;for(let i=0;i<n;i++){if(each)each();m.runFrame();for(const v of m.takeAudio()[0])loud=Math.max(loud,Math.abs(v));}return loud;};
const read={zx:(m,b,a)=>m.mem[a],c64:(m,b,a)=>m.ram[a],atari8:(m,b,a)=>m.ram[a],a7800:(m,b,a)=>m.peek(a)};
test('Z80 assembler: every form equals the output of z80asm; labels, words of other assemblers, errors with lines',()=>{
 const forms=fs.readFileSync(__dirname+'/z80asm-forms.txt','utf8').trim().split('\n');assert.ok(forms.length>650);for(const f of forms){const i=f.indexOf(' ');assert.equal(Buffer.from(Z.assemble(f.slice(i)).image).toString('hex'),f.slice(0,i),f);}
 const r=Z.assemble("size equ 3\n org 0x8000\nx: ds size,1\n@a: djnz @a\n db \"ab\",'c'\n dw x\ny: ld a,(ix-size)\n ex af,af' ; konec");assert.equal(r.origin,0x8000);assert.equal(Buffer.from(r.image).toString('hex'),'01010110fe6162630080dd7efd08');
 for(const [s,l] of [['\n ld a,b,c',2],[' ld (hl),(hl)',1],['\n\n ld a,300',3],[' jr 9000',1],[' bit 8,a',1],[' push sp',1],[' lda 5',1],['x: nop\nx: nop',2]])assert.throws(()=>Z.assemble(s),e=>e.line===l,s);
});
test('Spectrum of the studio: tape through the ROM, keyboard, Kempston, beeper pitch, interrupt',()=>{
 const m=make.zx();run(m,130);const code=Z.assemble(' org 32768\n ei\nx: ld b,100\ny: djnz y\n xor 16\n out (254),a\n ld c,a\n in a,(31)\n ld (40000),a\n ld a,$fd\n in a,(254)\n ld (40001),a\n ld a,c\n jr x').image;m.media(ZX.makeTape('TEST',32768,code,32768));run(m,260);
 m.joystick(1,8|128);m.key(ZX.AT.a,true);run(m,3);assert.equal(m.mem[40000],17);assert.equal(m.mem[40001]&31,30);m.key(ZX.AT.a,false);m.joystick(1,0);run(m,2);assert.equal(m.mem[40001]&31,31);
 let n=0,on=false,samples=0;for(let i=0;i<50;i++){m.runFrame();for(const v of m.takeAudio()[0]){samples++;if(!on&&v>0.03){on=true;n++;}else if(on&&v<-0.03)on=false;}}const loop=7+99*13+8+7+11+4+11+13+7+11+13+4+12,want=3500000/loop/2;assert.ok(Math.abs(n/(samples/44100)-want)<want*0.04,`${n/(samples/44100)} Hz, expected ${want}`);assert.throws(()=>m.media(new Uint8Array([5,0,1])),/poškozená/);
});
test('the same game on every machine with one source of rules on the 6502: catch, miss, joystick, sound, score',()=>{
 const core=fs.readFileSync(O+'studio/examples/core.a65','utf8');for(const id of ['c64','atari8','a7800'])assert.ok(EX[id][0].project.asm.includes(core),id+' has the shared rules');
 for(const id of ['zx','c64','atari8','a7800']){
  const {b,m}=start(id,EX[id][0].project),s=n=>b.asm.symbols.get(n),g=a=>read[id](m,b,a);run(m,320);const z=id==='zx',px=z?s('things'):s('px'),star=i=>z?[s('stars')+i*6,s('stars')+i*6+1]:[s('sx')+i,s('sy')+i],score=()=>z?(g(s('tens'))-48)*10+g(s('ones'))-48:g(s('tens'))*10+g(s('ones'));
  let best=0,loud=0;loud=run(m,1500,()=>{ // a pilot that runs under the lowest star
   let t=[0,-1];for(let i=0;i<3;i++){const [x,y]=star(i).map(g);if(y>t[1]&&y<172)t=[x,y];}const d=t[0]-g(px);m.joystick(1,d>2?8:d<-2?4:0);best=Math.max(best,score());});
  assert.ok(best>=8,`${id}: the pilot caught ${best}`);assert.ok(loud>0.05,id+' plays');m.joystick(1,4);run(m,200);assert.ok(g(px)<4,id+' goes left');m.joystick(1,8);run(m,200);assert.ok(g(px)>=(z?235:140),id+' goes right');m.joystick(1,0);run(m,1500);assert.ok(score()<best,id+': missed stars cost points');assert.ok(new Set(m.pixels).size>=6);assert.ok(!m.cpu.halted);
 }
});
test('Dream: C for the 68000 and the 6502 together, 60 pictures a second, stereo; library functions',()=>{
 const {b,m}=start('dream',EX.dream[0].project),v=n=>{const q=b.c.globals.find(g=>g.name===n),at=b.base+b.c.dataAt+q.at;return m.dream.ram[at]<<24|m.dream.ram[at+1]<<16|m.dream.ram[at+2]<<8|m.dream.ram[at+3];};run(m,60);assert.ok(m.dream.running);let shown=0;const set=m.dream.setRegister.bind(m.dream);m.dream.setRegister=(n,x,f)=>{if(n===10&&f)shown++;set(n,x,f);};run(m,60);assert.ok(shown>=59,shown+' pictures');
 m.joystick(1,8);run(m,120);assert.equal(v('px'),142);let left=0,right=0;for(let i=0;i<900;i++){m.runFrame();const [l,r]=m.takeAudio();for(let k=0;k<l.length;k++){left+=l[k]**2;right+=r[k]**2;}}assert.ok(left>1&&right>1);assert.ok(!m.dream.crash);
 const p={...EX.dream[1].project,sprites:[{name:'q',w:4,h:2,mode:'160A',colors:[1,2,3],rows:['0123','3210']}],c:'int a,b,c,d,e;char*t;int main(void){int i;for(i=0;i<500;i++){int x=rnd(7);if(x<0||x>6)a++;}b=sinus(64);c=100000/7%1000;d=q[0]*1000+q[1];e=shape(q,q_W,q_H);t=(char*)0x100000;vsync();sprite(e,20,30,5);sprite(e,-20,-9,1);sprite(e,300,500,1);number(0,0,-1234567,1);vsync();while(1);}'},x=start('dream',p);run(x.m,30);const w=n=>{const q=x.b.c.globals.find(g=>g.name===n),at=x.b.base+x.b.c.dataAt+q.at,r=x.m.dream.ram;return r[at]<<24|r[at+1]<<16|r[at+2]<<8|r[at+3];};
 assert.deepEqual(['a','b','c','d','e'].map(w),[0,256,285,0x1b*1000+0xe4,0x180]);assert.ok(!x.m.dream.crash);
});
test('sprites in the format of each machine, constants, wrong names and sizes',()=>{
 const rows=['1000000000000001','0110000000000010'],s=(mode,w=16)=>({name:'a',w,h:2,mode,colors:[7,8,9],rows}),asm=(id,src,sp)=>[...T.build({...EX[id][1].project,asm:src,sprites:[sp]},font).asm.image];
 assert.deepEqual(asm('zx',' org 32768\n .sprite a\n db a_w,a_h,a_c1',s('1bit')),[128,1,96,2,16,2,7]);assert.deepEqual(asm('atari8','*=$2000\n .sprite a',s('player')),[128,96,1,2]);const c=asm('c64','*=$0810\n .sprite a',{...s('multi',12),rows:['012300000000','333000000001']});assert.deepEqual(c.slice(0,6),[0x1b,0,0,0xfc,0,1]);assert.equal(c.length,64);
 const m=T.build({...EX.a7800[1].project,asm:'*=$e000\n .maria font,a\nstart: lda #<a\n .tiles "A0"\n .byte a_bytes',sprites:[{...s('160A',8),rows:['12300000','00000003']}]},font).asm,i=m.image,at=128;assert.deepEqual([...i.subarray(15*256+at,15*256+at+2)],[0x6c,0]);assert.deepEqual([...i.subarray(14*256+at,14*256+at+2)],[0,3]);assert.equal(i[13*256+at],0);assert.deepEqual([...i.subarray(4096)],[0xa9,128,66,32,2]);
 for(const q of [{...s('player'),name:'á'},{...s('player'),w:10},{...s('player'),h:65}])assert.throws(()=>T.build({...EX.atari8[1].project,sprites:[q]},font),/prit/);assert.throws(()=>T.build({...EX.zx[1].project,asm:' org 32768\n .sprite neni'},font),e=>e.line===2&&e.part==='asm');assert.throws(()=>T.build({...EX.dream[1].project,c:'int main(void){\n x=1;}'},font),e=>e.line===2&&e.part==='c');
});
test('output files: C64 with a line of BASIC, XEX, cartridge with vectors, limits; projects survive saving and reject rubbish',()=>{
 const c=T.build(EX.c64[1].project,font);assert.deepEqual([...c.file.subarray(0,2)],[1,8]);assert.equal(String.fromCharCode(...c.file.subarray(7,11)),'2064');assert.equal(c.file[2+0x810-0x801],0xad);const a=T.build(EX.a7800[1].project,font);assert.equal(a.rom.length,16384);assert.equal(a.rom[0x3ffd],0xc0);assert.equal(a.file.length,16512);
 for(const [id,asm,re] of [['c64','*=$0400\n nop',/0810/],['zx',' org 20000\n nop',/24000/],['atari8','*=$0100\n nop',/0700/],['a7800','*=$1000\n nop',/4000/],['dream','*=$8000\n nop',/C000/],['zx',' org 32768',/žádný program/]])assert.throws(()=>T.build({...EX[id][1].project,asm},font),re,id);
 for(const id of Object.keys(EX))for(const e of EX[id]){const p=T.parse(JSON.parse(JSON.stringify(e.project)));assert.deepEqual(T.parse(JSON.parse(JSON.stringify(p))),p);assert.ok(T.build(p,font).file.length>10);}
 for(const bad of [null,{},{format:T.FORMAT,target:'x',asm:''},{format:T.FORMAT,target:'zx'},{format:T.FORMAT,target:'zx',asm:'',sprites:[{name:1}]}])assert.throws(()=>T.parse(bad),/není projekt/);
});
