'use strict';
/* G3P V2 Lite in slot 7 of the Apple IIe: a 65C02 program draws, the card writes double hi-res by DMA, then only the changes. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const O='../../optional/',A=require(O+'apple2/Apple2-Machine.js'),{assemble}=require(O+'m6502/MD-A65.js');
const rom=new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+'apple2/Apple2-ROM.js'),'base64')));
const word=v=>[v&255,v>>8&255],target=a=>[0x20,4,...word(a),0,0],clear=c=>[1,1,c],rect=(x,y,w,h,m)=>[3,9,...word(x),...word(y),...word(w),...word(h),m],solid=(id,c)=>[2,6,id,0,c,0,1,0],PRESENT=[15,0];
function run(parts){
 const m=A.create(rom,{g3p:true});for(let i=0;i<30;i++){m.runFrame();m.takeAudio();}
 const send=(bytes,at)=>{const p=assemble('*=$300\n ldx #0\nsend: lda data,x\n sta $c0f1\n inx\n cpx #'+bytes.length+'\n bne send\nstop: jmp stop\ndata: .byte '+bytes.join()+'\n');m.main.set(p.image,0x300);m.cpu.pc=0x300;for(let i=0;i<at;i++){m.runFrame();m.takeAudio();}assert.equal(m.g3p.code,0,'card error '+m.g3p.code);};
 for(const b of parts)send(b,4);return m;
}
/* the colour of pixel x, y as the screen shows it: four dots of the 560, turned by one bit */
function colour(m,base,x,y){const line=base+((y&7)<<10|(y>>3&7)<<7|(y>>6)*40);let v=0;for(let k=0;k<4;k++){const d=x*4+k,c=d/7|0,byte=(c&1?m.main:m.aux)[line+(c>>1)];v|=(byte>>d%7&1)<<k;}return (v<<1|v>>3)&15;}
test('a whole picture arrives in auxiliary and main memory',()=>{
 const m=run([[...target(0x2000),...solid(1,12),...clear(6),...rect(10,20,33,40,1),...PRESENT]]);
 for(const [x,y,c] of [[0,0,6],[10,20,12],[42,59,12],[43,59,6],[139,191,6]])assert.equal(colour(m,0x2000,x,y),c,x+','+y);
 assert.equal(m.g3p.stats.bytes,16384);assert.equal(m.g3p.read(7),11,'V1, 3D and Lite');
 for(let c=0;c<16;c++){const n=run([[...target(0x4000),...clear(c),...PRESENT]]);assert.equal(colour(n,0x4000,77,100),c,'colour '+c);}
});
test('BURST sends only the bytes that changed, into two pages in turn',()=>{
 const m=A.create(rom,{g3p:true});for(let i=0;i<30;i++){m.runFrame();m.takeAudio();}
 const g=m.g3p;g.write(2,128);const draw=(page,x)=>{for(const b of [...target(page),...solid(1,15),...clear(0),...rect(x,10,4,4,1),...PRESENT])g.write(1,b);const before=g.stats.bytes;for(let i=0;i<4;i++){m.runFrame();m.takeAudio();}assert.equal(g.code,0);return g.stats.bytes-before;};
 assert.equal(draw(0x2000,0),16384);assert.equal(draw(0x4000,8),16384);
 for(const [page,x] of [[0x2000,16],[0x4000,24],[0x2000,32]]){assert.ok(draw(page,x)<64,'only changes');assert.equal(colour(m,page,x,10),15);assert.equal(colour(m,page,x-16<0?0:x-16,10),0,'the older square is gone');}
});
test('a page that is not a double hi-res page is refused',()=>{
 const m=A.create(rom,{g3p:true});for(const b of [...target(0x3000),...PRESENT])m.g3p.write(1,b);m.runFrame();assert.equal(m.g3p.code,3);
});
