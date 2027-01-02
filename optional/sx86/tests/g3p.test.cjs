'use strict';
const test=require('node:test'),assert=require('node:assert');
const {Card,IO}=require('../emu/card.js'),{ALINE}=require('../development/isa.js');
const setup=()=>{const c=new Card(null,new Uint8Array(0));c.mode=2;
 const cmd=(op,...p)=>{for(let i=0;i<48;i++)c.write16(IO+0x20+i*2,(p[i]||0)&0xffff);c.write16(IO+0x10,op);},px=(x,y)=>c.fb[c.back][y*640+x];
 return {c,cmd,px};};
test('fill, line, scissor, overlay target and the LightCLUT',()=>{
 const {c,cmd,px}=setup();
 cmd(0x19,10,10,4,4,0x2f);assert.equal(px(10,10),0x2f);assert.equal(px(14,10),0);
 cmd(0x14,0,128);cmd(0x19,20,10,4,4,0x2f);assert.equal(px(20,10),0x28,'half light keeps the hue');
 cmd(0x14,0,255);cmd(0x12,0,0,30,360);cmd(0x1a,0,50,100,50,0x11);assert.equal(px(29,50),0x11);assert.equal(px(30,50),0);
 cmd(0x12,0,0,640,360);cmd(0x10,1);cmd(0x19,0,0,2,2,0x33);assert.equal(c.over[0],0x33);assert.equal(px(0,0),0);
});
test('depth hides what is farther; translucent triangles mix',()=>{
 const {c,cmd,px}=setup(),tri=(z,col)=>cmd(0x1b,0,0,z,100,0,z,0,100,z,col);
 tri(100,0x2f);tri(200,0x4f);assert.equal(px(5,5),0x2f);tri(50,0x4f);assert.equal(px(5,5),0x4f);
 cmd(0x18);cmd(0x15,2);tri(10,0x43);assert.equal(px(5,5),0x49);
});
test('SPAN and COLUMN take the texture; a command list runs both',()=>{
 const {c,cmd,px}=setup();for(let y=0;y<8;y++)for(let x=0;x<8;x++)c.ram[0x2000+y*8+x]=0x10+x;
 const words=[0x13,7,0,0x2000,0,3,3,0,0, 0x26,14,100,0,16,0,0,0,0,1,0,0,0,255,0,1, 0x27,11,200,0,8,5,0,0,1,0,255,0,1, 0x2e,0];
 words.forEach((v,i)=>c.write16(0x3000+i*2,v));c.write16(IO+0x20,0);c.write16(IO+0x22,0x3000);c.write16(IO+0x10,7);
 assert.equal(px(0,100),0x10);assert.equal(px(9,100),0x11);assert.equal(px(200,0),0x15);assert.equal(px(200,7),0x15);
});
test('Copper raises a level 4 interrupt',()=>{
 const {c}=setup();[0x1000,10,0x6000,0,0,0].forEach((v,i)=>c.write16(0x1000+i*2,v));c.write16(IO+0x306,0x1000);c.write16(IO+0x302,1);
 c.compose();assert.equal(c.raster,true);
});
test('COL.*: grid ray, batch of boxes, circles',()=>{
 const {c}=setup(),cpu=c.cpu,words=(at,v)=>v.forEach((x,i)=>c.write16(at+i*2,x&0xffff)),run=n=>assert.ok(c.g3p.collide(ALINE[n],cpu));
 c.ram[0x5000+1*4+3]=7;words(0x100,[384,384,1664,384]);cpu.a[0]=0x100;cpu.a[1]=0x5000;cpu.d[0]=4|4<<16;run('col.grid');
 assert.equal(cpu.d[0],7);assert.equal(cpu.d[1],7);assert.equal(cpu.d[2],Math.round(1.5/5*65536));assert.equal(cpu.d[3],128|256);
 words(0x100,[0,0,10,10]);words(0x200,[20,0,5,5, 5,5,5,5, 9,9,1,1]);cpu.a[1]=0x200;cpu.a[2]=0x300;cpu.d[0]=3;run('col.batch');
 assert.equal(cpu.d[0],2);assert.equal(cpu.d[1],1);assert.equal(c.read16(0x302),2);
 words(0x100,[0,0,5]);words(0x200,[8,0,4]);run('col.circle');assert.equal(cpu.d[0],1);
});
test('the 2.5D demo runs at 30 pictures a second in STANDARD',()=>{
 const {dungeon}=require('../demo/build.cjs'),{Machine}=require('../emu/machine.js'),{host,image,rom}=dungeon(),m=new Machine(host,image,rom);
 for(let i=0;i<240;i++)m.frame();const from=m.card.flips;for(let i=0;i<120;i++)m.frame();
 assert.equal(m.card.flips-from,60);assert.ok(new Set(m.card.pixels).size>24);
});
