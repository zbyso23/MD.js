'use strict';
/* THE DUSK in the whole emulator: reaches any chapter the way a player does, through the CHEAT menu (UP x3, DOWN x3), and measures it.
 * node tools/games/dusk.cjs [picture.png]: two pictures of every chapter, pictures a second, lists that were too long. GPL-3.0-only. */
const M=require('./machine.cjs'),FILE='optional/a7800/A7800-Soumrak.js',L=" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-+:/'()*=";
const WARPS=['ROAD','CENTIPEDE','TORII','PAGODA','MOUNTAINS','RUINS','TEMPLES','YOMI','INARI','STEPS'],[UP,DOWN,LEFT,RIGHT,FIRE]=[1,2,4,8,128];
function dusk(){
 const q=M.open(FILE),m=q.m,d=m.dream;let flips=0;const poke=m.poke.bind(m);m.poke=(a,v)=>{if(a===0x2c)flips++;poke(a,v);};
 q.run(200);const base=d.ram[0xda00]-(d.ram[0xda00]===d.ram[0xda05]?0:L.indexOf('*')),t={...q,d,base,
  hud(){let s='';for(let i=0;i<40;i++)s+=L[d.ram[0xda00+i]-base]||'~';return s;},
  tap(v,n=6){q.stick(v);q.run(n);q.stick(0);q.run(n);},
  flips(n){flips=0;q.run(n);return flips;},
  lost:()=>d.ram[0xd8e0]<<8|d.ram[0xd8e1],
  /* closes the dialogue box: a tap on FIRE, for a while */
  talk(n=12){for(let i=0;i<n;i++){q.run(34);t.tap(FIRE,3);}},
  warp(n,god=true){for(const v of [UP,UP,UP,DOWN,DOWN,DOWN])t.tap(v);t.tap(FIRE);if(god)t.tap(FIRE);t.tap(DOWN);t.tap(DOWN);for(let i=0;i<n;i++)t.tap(FIRE);if(!t.hud().includes(WARPS[n]))throw new Error('menu: '+t.hud());t.tap(LEFT);t.tap(FIRE);q.run(20);}};
 return t;}
module.exports={dusk,WARPS,UP,DOWN,LEFT,RIGHT,FIRE};
if(require.main===module){const shots=[];for(let n=0;n<10;n++){const t=dusk();if(!n)shots.push(t.m.pixels.slice());t.warp(n);const a=t.flips(300),h=t.hud();shots.push(t.m.pixels.slice());t.talk();const b=t.flips(300);shots.push(t.m.pixels.slice());
  console.log(WARPS[n].padEnd(10),'pictures/s',a/5,b/5,'max DMA',t.m.maxDma,'overrun',t.m.overrun,'lost',t.lost(),t.d.crash||'','|'+h+'|'+t.hud()+'|');}
 M.png(shots,dusk().m.width,3,process.argv[2]||'dusk.png');}
