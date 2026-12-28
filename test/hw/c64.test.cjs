'use strict';
/* Commodore 64: chips one by one, free ROMs, files, our demo. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),{M6502}=require(O+'m6502/M6502-Core.js'),{assemble}=require(O+'m6502/MD-A65.js'),{VIC,PALETTE,WIDTH}=require(O+'c64/VIC-II.js'),{CIA}=require(O+'c64/CIA-6526.js'),{SID}=require(O+'c64/SID.js'),{C64,Cartridge}=require(O+'c64/C64-Machine.js'),{KEYS,SYMBOLS}=require(O+'c64/C64-Keys.js');
const un=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+f),'base64'))),rom=un('c64/C64-ROM.js'),make=o=>new C64({basic:rom.subarray(0,8192),kernal:rom.subarray(8192,16384),chars:rom.subarray(16384),...o});
const run=(m,n)=>{for(let i=0;i<n;i++){m.runFrame();m.takeAudio();}},codes=s=>[...s].map(c=>c.charCodeAt(0)),screen=m=>{let s='';for(let i=0;i<1000;i++){const c=m.ram[1024+i]&127;s+=(i%40?'':'\n')+(c<32?String.fromCharCode(c+64):c<64?String.fromCharCode(c):'.');}return s;};
let seed=7;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;};
const video=()=>{const mem=new Uint8Array(16384),ink=new Uint8Array(1024),v=new VIC({read:a=>mem[a],colour:a=>ink[a],irq(l){v.level=l;}});v.write(0x11,0x1b);v.write(0x16,8);v.write(0x18,0x14);v.frame=n=>{for(let i=0;i<63*312*n;i++)v.step();};v.at=(x,y)=>PALETTE.indexOf(v.pixels[(y-16)*WIDTH+x+8]);return {v,mem,ink};};
test('6502: interrupts are seen one cycle ahead, CLI and taken branches delay them, NMI is an edge',()=>{
 const ram=new Uint8Array(65536),c=new M6502({read:a=>ram[a],write(a,v){ram[a]=v;}});ram.set([0x58,0xea,0xea,0xea],0x200);ram[0xffff]=3;ram[0xfffb]=4;c.pc=0x200;c.irq=true;c.step();c.step();assert.equal(c.pc,0x202,'one more instruction after CLI');c.step();assert.equal(c.pc,0x300);assert.equal(ram[0x100|c.s+1&255]&16,0);
 c.irq=false;c.pc=0x200;c.setNmi(true);c.step();c.step();assert.equal(c.pc,0x400);c.pc=0x201;c.step();c.step();assert.equal(c.pc,0x203,'the level alone does nothing');ram[0x200]=0x02;c.pc=0x200;c.step();assert.ok(c.halted);
});
test('assembler: modes, sizes, scopes, errors with lines',()=>{
 const hex=s=>Buffer.from(assemble(s).image).toString('hex');assert.equal(hex(' lda $12\n lda $1234,y\n lda $12,y\n ldx $12,y\n rol\n rol a\n jmp ($1234)\n nop\n sbc #1'),'a512b93412b91200b6122a2a6c3412eae901');assert.equal(hex('*=$c000\nx: bne x\n jmp x\ny: .byte <y,>y,\'A\',"q;"'),'d0fe4c00c005c0'+'41713b');assert.equal(hex('a: @l: bne @l\nb: @l: bne @l'),'d0fed0fe');assert.equal(hex(' lda late\n lda #late/16+1\nlate = $f0'),'adf000a910');for(const [s,l] of [['\n bra x',2],[' lda #256',1],['a: .res 200\n bne a',2],['a:\na:',2],[' ldx (1),y',1]])assert.throws(()=>assemble(s),e=>e.line===l,s);
});
test('VIC: every picture mode shows the right colours, with fine scroll',()=>{
 for(let mode=0;mode<8;mode++)for(const xs of [0,3,7])for(const ys of [3,0]){
  const {v,mem,ink}=video();for(let i=0;i<16384;i++)mem[i]=rnd(256);for(let i=0;i<1024;i++)ink[i]=rnd(16);for(let i=0;i<4;i++)v.write(0x21+i,rnd(16));const bg=[1,2,3,4].map(i=>v.r[0x20+i]&15);v.write(0x11,(mode&6)<<4|0x18|ys);v.write(0x16,(mode&1)<<4|8|xs);v.write(0x18,0x18);v.frame(3);
  for(let y=51+(ys+5)%8;y<51+(ys+5)%8+184;y+=5)for(let x=24+xs;x<344;x++){const line=y-48-ys,row=line>>3,rc=line&7,col=x-24-xs>>3,b=x-24-xs&7,vc=row*40+col,c=mem[0x400+vc],k=ink[vc],bitmap=mode&2,g=mem[(bitmap?0x2000|vc<<3:0x2000|(mode&4?c&63:c)<<3)&(mode&4?0x39ff:0x3fff)|rc],one=g>>7-b&1,two=g>>(6-(b&6))&3;
   const want=[()=>one?k:bg[0],()=>k&8?[bg[0],bg[1],bg[2],k&7][two]:one?k:bg[0],()=>one?c>>4:c&15,()=>[bg[0],c>>4,c&15,k][two],()=>one?k:bg[c>>6]][mode];assert.equal(v.at(x,y),want?want():0,`mode ${mode} scroll ${xs},${ys} at ${x},${y}`);}
 }
});
test('VIC: borders in both sizes, opened top and bottom border, bad lines and sprites take the right number of cycles',()=>{
 const {v,mem}=video();v.write(0x20,14);v.write(0x21,6);v.frame(2);for(const [c16,c11,l,r,t,b] of [[8,0x1b,24,343,51,250],[0,0x13,31,334,55,246]]){v.write(0x16,c16);v.write(0x11,c11);v.frame(2);assert.deepEqual([v.at(l-1,100),v.at(l,100),v.at(r,100),v.at(r+1,100),v.at(180,t-1),v.at(180,t),v.at(180,b),v.at(180,b+1)],[14,6,6,14,14,6,6,14]);}
 const stolen=()=>{let n=0;for(let i=0;i<63*312;i++){v.step();n+=v.ba?1:0;}return n;};v.write(0x11,0x1b);v.frame(1);assert.equal(stolen(),25*43);v.write(0x11,0x0b);v.frame(1);assert.equal(stolen(),0);v.write(0x15,255);for(let i=0;i<8;i++)v.write(i*2+1,100);v.frame(1);assert.equal(stolen(),21*19,'eight sprites need 19 cycles');v.write(0x15,0);v.write(0x11,0x1b);v.frame(1);
 for(let f=0;f<2;f++)for(let i=0;i<63*312;i++){v.step();if(v.line===249&&v.cycle===10)v.write(0x11,0x13);if(v.line===255&&v.cycle===10)v.write(0x11,0x1b);}assert.equal(v.at(100,270),6,'no border left');
});
test('VIC: sprites: place, size, multicolour, order, priority and collisions; raster and collision interrupts',()=>{
 const {v,mem}=video();mem[0x7f8]=32;mem[0x7f9]=33;mem.fill(255,0x800,0x83f);mem.fill(0x1b,0x840,0x87f);v.write(0x15,3);v.write(0,100);v.write(1,100);v.write(2,110);v.write(3,105);v.write(0x27,2);v.write(0x28,5);v.write(0x1c,2);v.write(0x25,7);v.write(0x26,8);v.write(0x17,1);v.write(0x1d,1);v.write(0x1a,4);v.frame(2);
 assert.deepEqual([v.at(99,110),v.at(100,110),v.at(147,110),v.at(148,110),v.at(100,100),v.at(100,101),v.at(100,142),v.at(100,143)],[0,2,2,0,0,2,2,0]);assert.ok(v.level);assert.equal(v.read(0x1e),3);assert.equal(v.read(0x1e),0);v.write(0x19,255);assert.ok(!v.level);
 v.write(0,200);v.frame(2);assert.deepEqual([110,112,114,116].map(x=>v.at(x,110)),[0,7,5,8]);mem.fill(255,0x1008,0x1010);mem.fill(1,0x400,0x7e8);v.frame(1);v.read(0x1f);v.write(0x1b,1);v.frame(1);assert.equal(v.at(210,110),0);assert.equal(v.read(0x1f),3);v.write(0x10,1);v.write(0,64);v.write(0x1b,0);v.write(0x16,0);v.frame(1);assert.equal(v.at(330,110),2);
 v.write(0x12,0x2c);v.write(0x11,0x9b);v.write(0x1a,1);v.write(0x19,255);let at=[];v.frame(1);v.write(0x19,255);for(let i=0;i<63*312;i++){v.step();if(v.level){at.push(v.line+':'+v.cycle);v.write(0x19,1);}}assert.deepEqual(at,['300:1']);
});
test('CIA: timers to the cycle, one shot, cascade, forced load, time of day with alarm',()=>{
 let irq=0;const c=new CIA({irq:l=>{irq=l;},readA:c=>c.portA(),readB:c=>c.portB(),write(){}}),go=n=>{for(let i=0;i<n;i++)c.step();};c.write(4,99);c.write(5,0);go(3);assert.equal(c.ta,99);c.write(13,0x81);c.write(14,1);const hits=[];for(let i=0;i<1000;i++){c.step();if(irq){hits.push(i);assert.equal(c.read(13),0x81);}}for(let i=1;i<hits.length;i++)assert.equal(hits[i]-hits[i-1],100);assert.ok(hits.length>=9);
 c.write(14,0x19);go(120);assert.equal(c.read(14)&1,0);assert.equal(c.ta,99);c.read(13);c.write(6,4);c.write(7,0);c.write(15,0x51);c.write(13,0x7f);c.write(13,0x82);c.write(14,0x11);let n=0;while(!irq&&n<2000){c.step();n++;}assert.ok(Math.abs(n-500)<8,'cascade '+n);
 c.write(13,0x7f);c.read(13);c.write(13,0x84);c.write(15,0x80);[3,0,0,1].forEach((v,i)=>c.write(8+i,v));c.write(15,0);c.write(14,0x80);c.write(11,0x92);c.write(10,0x59);c.write(9,0x59);c.write(8,9);for(let i=0;i<20;i++){c.mains();go(3);}assert.deepEqual([c.read(11)&31,c.read(10),c.read(9),c.read(8)],[1,0,0,3]);assert.ok(irq);
});
test('SID: pitch, envelope times, sync, ring, noise, filter and silence',()=>{
 const S=()=>{const s=new SID();s.write(24,15);return s;},play=(s,n)=>{const out=[];for(let i=0;i<n;i++){s.run(19656);out.push(...s.take());}return out;},cross=a=>{let n=0,on=false;for(const v of a){if(!on&&v>0.02){n++;on=true;}else if(on&&v<-0.02)on=false;}return n/(a.length/44100);},power=a=>Math.sqrt(a.reduce((x,v)=>x+v*v,0)/a.length);
 for(const w of [0x11,0x21,0x41]){const s=S();s.write(0,0x45);s.write(1,0x1d);s.write(3,8);s.write(6,0xf0);s.write(4,w);play(s,10);const hz=cross(play(s,50));assert.ok(Math.abs(hz-0x1d45*985248/16777216)<4,w+' '+hz);}
 for(const [ad,ms] of [[0x00,2],[0x80,100],[0xa0,500]]){const s=S();s.write(5,ad);s.write(6,0xf0);s.write(4,0x11);let n=0;while(s.voices[0].level<255){s.run(100);n+=100;}assert.ok(Math.abs(n/985.248-ms)<ms*0.08+0.5,'attack '+n/985.248);}
 const s=S();s.write(6,0x8a);s.write(4,0x11);s.run(1e6);assert.equal(s.voices[0].level,136);s.write(4,0x10);s.run(985248*1.6);assert.ok(s.voices[0].level<5);const lp=c=>{const s=S();s.write(1,0x60);s.write(6,0xf0);s.write(22,c);s.write(23,1);s.write(24,31);s.write(4,0x21);play(s,10);return power(play(s,10));};assert.ok(lp(0)<lp(255)/4,'low pass');assert.ok(power(play(S(),20).slice(10000))<0.001,'silence');
 const o=S();o.write(18,0x80);o.write(15,0x40);const seen=new Set();for(let i=0;i<3000;i++){o.run(64);seen.add(o.read(27));}assert.ok(seen.size>150,'noise '+seen.size);o.write(18,8);o.run(10);assert.equal(o.voices[2].acc,0);
});
test('C64: the free ROMs start, keys, both joysticks, memory banks, RESTORE',()=>{
 const m=make();run(m,220);assert.match(screen(m),/READY\./);const press=k=>{m.key(k,true);run(m,4);m.key(k,false);run(m,4);};for(const c of 'PRINT"A+B"')press(SYMBOLS[c]);press(KEYS.Enter);run(m,20);assert.match(screen(m),/\nA\+B /);
 m.joystick(1,1|128);assert.equal(m.ioRead(0xdc00)&31,0x0e);m.joystick(1,0);m.joystick(0,4|8);assert.equal(m.ioRead(0xdc01)&31,0x13);m.joystick(0,0);
 m.ram[0xa000]=1;m.ram[0xd000]=2;m.ram[0xe000]=3;const look=v=>{m.write(1,v);return [0xa000,0xd000,0xe000].map(a=>m.peek(a));};m.write(0,0x2f);assert.deepEqual(look(0x34),[1,2,3]);assert.deepEqual(look(0x33),[rom[0],rom[16384],rom[8192]]);assert.deepEqual(look(0x35).filter((_,i)=>i!==1),[1,3]);assert.deepEqual(look(0x36).filter((_,i)=>i!==1),[1,rom[8192]]);assert.equal(m.cycles>0,true);
});
test('C64: PRG, D64, cartridges and our demo; a frame is 19656 cycles',()=>{
 const m=make(),hello=Uint8Array.from([1,8,0x0b,8,10,0,0x99,0x22,...codes('AHOJ'),0x22,0,0,0]);m.media(hello,'x.prg');run(m,320);assert.match(screen(m),/\nAHOJ /);const at=m.cycles;run(m,10);assert.ok(Math.abs(m.cycles-at-196560)<20);
 const d=new Uint8Array(174848),o=(t,s)=>((t-1)*21+s)*256;d.set([18,1,65],o(18,0));d.set(codes('NAS DISK').concat(Array(8).fill(160)),o(18,0)+0x90);d.set([0,255,0x82,17,0,...codes('AHOJ'),...Array(12).fill(160)],o(18,1));d[o(18,1)+30]=1;d.set([0,hello.length+1,...hello],o(17,0));const n=make();n.media(d,'x.d64');run(n,600);assert.match(screen(n),/\nAHOJ /);n.type(codes('LOAD"NENI",8\r'));run(n,120);assert.match(screen(n),/FILE NOT FOUND/);
 const r=assemble('*=$8000\n.word go,go\n.byte $c3,$c2,$cd,"80"\ngo: sei\n lda #5\n sta $d020\n jmp go'),cart=new Uint8Array(8192);cart.set(r.image);const c=make();c.media(cart,'x.bin');run(c,20);assert.equal(c.vic.read(0x20)&15,5);c.media(null);run(c,220);assert.match(screen(c),/READY/);assert.throws(()=>new Cartridge(new Uint8Array(100)),/není cartridge/);
 const k=make();let peak=0;k.media(un('c64/C64-Demo.js'),'demo.prg');for(let i=0;i<500;i++){k.runFrame();for(const v of k.takeAudio()[0])peak=Math.max(peak,Math.abs(v));}assert.ok(peak>0.1&&peak<1);assert.ok(new Set(k.pixels).size>=12);assert.ok(!k.cpu.halted);
});
test('C64: random programs and register writes never crash the emulator',()=>{
 for(let k=0;k<12;k++){const m=make({sid:k&1?6581:8580});for(let i=0;i<65536;i++)m.ram[i]=rnd(256);for(let i=0;i<600;i++){m.write(0xd000+rnd(4096),rnd(256));if(!(i%30)){m.cpu.jammed=false;m.cpu.pc=rnd(65536);m.runFrame();for(const v of m.takeAudio()[0])assert.ok(v>=-1&&v<=1);}}}
});
