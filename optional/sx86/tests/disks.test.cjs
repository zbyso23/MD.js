'use strict';
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const {Machine}=require('../emu/machine.js'),cc=require('../development/cc86.js');
const floppy=()=>new Uint8Array(fs.readFileSync(path.join(__dirname,'../disks/freedos-720k.img')));
const screen=m=>Array.from({length:25},(_,r)=>String.fromCharCode(...Array.from({length:80},(_,c)=>m.mem[0xb8000+(r*80+c)*2])).trimEnd()).join('\n');
const until=(m,re,frames=900)=>{for(let i=0;i<frames;i++){m.frame();if(i%10===9&&re.test(screen(m)))return;}assert.fail('čekal jsem '+re+', na obrazovce je:\n'+screen(m));};
const type=(m,text)=>{for(const ch of text){assert.ok(m.bios.key(0,ch.charCodeAt(0)));m.frame();m.frame();}};
test('FreeDOS sees C: and D:, writes to C: and reads the Game Disk',()=>{
 const m=Machine.boot(floppy());until(m,/A:\\>\s*$/,1800);
 type(m,'type d:\\readme.txt\r');until(m,/8 MiB of storage[\s\S]*A:\\>\s*$/);
 type(m,'copy fdconfig.sys c:\\x.txt\r');until(m,/x\.txt\s+A:\\>\s*$/);
 type(m,'cls\r');type(m,'dir c:\r');until(m,/X\s+TXT\s+392[\s\S]*bytes free/);
 const text=Buffer.from(m.card.host.hard).toString('latin1');assert.ok(text.includes('X       TXT'));
 const card=m.card;assert.equal(card.read16(0x400000+510),0x55aa,'the card reads the Game Disk');
});
test('EMS through INT 67h and its ports; the page frame shows the mapped page',()=>{
 const m=new Machine(new Uint8Array([0xf4]),new Uint8Array(0),new Uint8Array(0)),r=m.cpu.r,call=(ax,bx=0,dx=0)=>{r[0]=ax;r[3]=bx;r[2]=dx;m.ems.call(r);return r[0]>>8;};
 assert.equal(call(0x4200),0);assert.deepEqual([r[3],r[2]],[256,256]);assert.equal(call(0x4300,300),0x87);assert.equal(call(0x4300,3),0);const h=r[2];
 assert.equal(call(0x4400,2,h),0);m.write8(0xe0005,42);assert.equal(m.ems.ram[2*16384+5],42);call(0x4400,1,h);assert.equal(m.read8(0xe0005),0);m.out8(0x290,2);assert.equal(m.read8(0xe0005),42);
 assert.equal(call(0x4500,0,h),0);call(0x4200);assert.equal(r[3],256);assert.equal(m.in8(0x294),0);
});
test('a DOS program finds EMS and stores a byte in it',()=>{
 const com=cc.compile(`int main(){
  asm("mov ax,0x3567"); asm("int 0x21"); asm("mov di,10"); asm("mov al,[es:di]"); asm("mov [0x200],al");
  asm("mov ah,0x43"); asm("mov bx,4"); asm("int 0x67"); asm("mov ax,0x4400"); asm("xor bx,bx"); asm("int 0x67");
  asm("mov ax,0xE000"); asm("mov es,ax"); asm("mov byte [es:7],65"); asm("mov al,[es:7]"); asm("mov [0x201],al");
  asm("mov ah,0x45"); asm("int 0x67");
  asm("mov dx,0x200"); asm("mov byte [0x202],36"); asm("mov ah,9"); asm("int 0x21"); asm("int 0x20"); return 0; }`).image;
 const disk=floppy(),m=Machine.boot(disk,{hard:[require('../emu/disks.js').hardDisk({'EMS.COM':com})]});
 until(m,/A:\\>\s*$/,1800);type(m,'c:\\ems\r');until(m,/EA[\s\S]*A:\\>\s*$/);
});
