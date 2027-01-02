'use strict';
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const {Machine}=require('../emu/machine.js'),{gameDisk}=require('../emu/disks.js'),{games}=require('../demo/build.cjs');
const screen=m=>Array.from({length:25},(_,r)=>String.fromCharCode(...Array.from({length:80},(_,c)=>m.mem[0xb8000+(r*80+c)*2])).trimEnd()).join('\n');
const until=(m,done,frames,what)=>{for(let i=0;i<frames;i++){m.frame();if(i%10===9&&done())return;}assert.fail('čekal jsem '+what+', na obrazovce je:\n'+screen(m));};
const type=(m,text)=>{for(const ch of text){assert.ok(m.bios.key(0,ch.charCodeAt(0)));m.frame();m.frame();}};
const prompt=(m,re)=>until(m,()=>re.test(screen(m)),1800,re);
test('games start from FreeDOS by their name, Esc comes back, another one follows',()=>{
 const m=Machine.boot(new Uint8Array(fs.readFileSync(path.join(__dirname,'../disks/freedos-720k.img'))),{game:gameDisk(games())});
 prompt(m,/A:\\>\s*$/);type(m,'d:\r');prompt(m,/D:\\>\s*$/);
 for(const name of ['karpaty','karpaty2','boxer','serpent','sub87','dungeon','road','sound','demo']){
  type(m,name+'\r');until(m,()=>m.card.running&&m.card.flips>20,1800,name);assert.ok(new Set(m.card.pixels).size>4,name+' draws');
  m.bios.key(1,27);until(m,()=>!m.card.running,300,'návrat');prompt(m,/D:\\>\s*$/);
 }
 assert.ok(!m.hotkey('Digit3',false));assert.ok(m.hotkey('Digit3',true));m.frame();assert.equal(m.card.mode,2,'Ctrl+3 is the clock of the machine');
 type(m,'dream nothing\r');prompt(m,/No such game/);
});
