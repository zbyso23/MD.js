'use strict';
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const {Machine}=require('../emu/machine.js');
const screen=m=>Array.from({length:25},(_,r)=>String.fromCharCode(...Array.from({length:80},(_,c)=>m.mem[0xb8000+(r*80+c)*2])).trimEnd()).join('\n');
const until=(m,re,frames)=>{for(let i=0;i<frames;i++){m.frame();if(i%10===9&&re.test(screen(m)))return;}assert.fail('čekal jsem '+re+', na obrazovce je:\n'+screen(m));};
const type=(m,text)=>{for(const ch of text){assert.ok(m.bios.key(0,ch.charCodeAt(0)));m.frame();m.frame();}};
test('FreeDOS boots, DIR and DEBUG work',()=>{
 const m=Machine.boot(new Uint8Array(fs.readFileSync(path.join(__dirname,'../disks/freedos-720k.img'))));
 until(m,/A:\\>\s*$/,1800);assert.equal(m.mem[0xfe000+0x61*8+1],0xe1);type(m,'dir\r');until(m,/DEBUG\s+COM[\s\S]*bytes free/i,900);
 type(m,'debug\r');until(m,/\n-\s*$/,900);type(m,'r\r');until(m,/AX=0000/,300);type(m,'q\r');until(m,/A:\\>\s*$/,300);
});
