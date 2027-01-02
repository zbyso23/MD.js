'use strict';
const test=require('node:test'),assert=require('node:assert');
const {Card,IO}=require('../emu/card.js');
const setup=()=>{const c=new Card(null,new Uint8Array(0)),w=(r,v)=>c.write16(IO+r,v),px=(x,y)=>c.pixels[y*640+x],col=i=>c.pal[i];return {c,w,px,col};};
test('tile layer, line scroll and priorities against a sprite',()=>{
 const {c,w,px,col}=setup();c.ram.fill(0x15,0x2000+64,0x2000+128);            /* tile 1 of 8×8 */
 c.write16(0x1000,1);                                                          /* map 4×4, entry 0 */
 w(0x400,1);w(0x402,3);w(0x404,2|2<<8);w(0x40c,0);w(0x40e,0x1000);w(0x410,0);w(0x412,0x2000);
 c.compose();assert.equal(px(0,0),col(0x15));assert.equal(px(8,0),col(0));assert.equal(px(32,0),col(0x15),'repeats');
 c.write16(0x3000+2,0xfffc);w(0x414,0);w(0x416,0x3000);c.compose();assert.equal(px(0,0),col(0x15));assert.equal(px(0,1),col(0),'line 1 shifted by -4');assert.equal(px(4,1),col(0x15));
 c.ram.fill(0x27,0x4000,0x4010);const o=0x1d0000;[1,2,0,4,4,0].forEach((v,i)=>c.write16(o+i*2,v));c.write16(o+14,0x4000);w(0x300,1);
 c.compose();assert.equal(px(3,0),col(0x27),'priority 0 over layer 0');
 w(0x420,2);w(0x424,3|3<<8);w(0x42c,0);w(0x42e,0x5000);c.ram.fill(0x33,0x5000,0x5040);c.compose();assert.equal(px(3,0),col(0x33),'layer 1 over priority 0');
 c.write16(o+10,2);c.compose();assert.equal(px(3,0),col(0x27));
});
test('Copper changes the palette from a line on; sprites collide by pixels',()=>{
 const {c,w,px}=setup();[0x3000,0xf800,0x100a,0,0x3000,0x001f,0,0].forEach((v,i)=>c.write16(0x1000+i*2,v));w(0x306,0x1000);w(0x302,1);
 c.compose();assert.equal(px(0,9),0xff0000ff);assert.equal(px(0,10),0xffff0000);
 c.ram.fill(1,0x4000,0x4010);w(0x300,1);
 for(const [n,x,groups] of [[0,0,2<<8|1],[1,3,2]]){const o=0x1d0000+n*32;[1,x,0,4,4,0].forEach((v,i)=>c.write16(o+i*2,v));c.write16(o+14,0x4000);c.write16(o+26,groups);}
 c.compose();assert.equal(c.read16(0x1d001c),2);c.write16(0x1d0022,4);c.compose();assert.equal(c.read16(0x1d001c),0);
});
test('the road demo runs at 30 pictures a second in STANDARD',()=>{
 const {race}=require('../demo/build.cjs'),{Machine}=require('../emu/machine.js'),{host,image,rom}=race(),m=new Machine(host,image,rom);
 for(let i=0;i<240;i++)m.frame();const from=m.card.flips;m.keys=32;for(let i=0;i<120;i++)m.frame();
 assert.equal(m.card.flips-from,60);assert.ok(new Set(m.card.pixels).size>40);
});
