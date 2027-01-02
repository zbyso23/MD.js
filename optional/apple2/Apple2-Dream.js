/* MD.js Ultra: Dream and the G3P V2 Lite as one card in slot 7 of the Apple IIe: 68000 at 14.318 MHz, 512 KB, two POKEYs, SID, ADPCM. See docs/DREAM-HOSTS.md.
 * Registers of the 6502: $C0F8 'D', $C0F9 'R', $C0FA CONTROL, $C0FB TO68K, $C0FC TO6502, $C0FD FLAGS, $C0FE address (three writes, the lowest first),
 * $C0FF data, the address goes up by itself. The 68000 sees the card as on the 7800, but not the memory of the Apple. GPL-3.0-only. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,{Dream}=node?require('../a7800/Dream.js'):root.MDDream;
const HOST=1020484,CRYSTAL=14318180,AUDIO=7159090; // the sound chips count as in the 7800
class AppleDream extends Dream{
 constructor(m){super(m,{ram:524288}); /* its own board: 512 KB, there is no cartridge to hold the data */this.speed=CRYSTAL/HOST;this.g3p=m.g3p;this.pointer=0;this.part=0;this.rest=0;}
 reset(){super.reset();this.pointer=0;this.part=0;this.rest=0;}
 io(r,w,v){
  if(r<6){if(w){if(r===2)this.setControl(v,false);else if(r===3)this.setRegister(3,v,false);return 0;}this.sync();return this.register(r,false);}
  if(r===6){if(w)this.pointer=(this.pointer>>>8|v<<16)&0xffffff;return 0;}
  const a=this.pointer&0x7ffff;this.pointer++;if(w){this.ram[a]=v;return 0;}return this.ram[a];
 }
 onLine(line){if(line===192)this.request(4);if(line===this.lineAt*2)this.request(2);}
 consoleRead(){this.cpu.busError(0x100000,true,5);return 0;}
 consoleWrite(){this.cpu.busError(0x100000,false,5);}
 audio(cycles){this.rest+=cycles*AUDIO/HOST;const n=Math.floor(this.rest);this.rest-=n;this.quarter=(this.quarter||0)+n;const q=this.quarter>>2;this.quarter&=3;super.audio(n,q);}
}
const api={AppleDream};if(node)module.exports=api;root.MDAppleDream=api;
})(typeof window!=='undefined'?window:globalThis);
