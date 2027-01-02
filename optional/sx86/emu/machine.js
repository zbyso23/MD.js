/* SuperXT DREAM: the computer: SX86 host with 1 MiB of memory and the Dream Game Card. The firmware is here in JS behind
 * INT 60h (AX=0D001h: clock mode) and INT 61h (card services, SPEC 36.5A). Machine.boot() adds the BIOS of bios.js and starts a floppy. GPL-3.0-only. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports;
const {SX86}=node?require('./sx86-core.js'):root.SX86CPU,{Card,MODES}=node?require('./card.js'):root.SX86Card;
const Disks=node?require('./disks.js'):root.SX86Disks,{EMS}=node?require('./ems.js'):root.SX86EMS;
const {BIOS}=node?require('./bios.js'):root.SX86BIOS;
class Machine{
 /* host: a .COM program, loaded at 1000:0100; cardImage: the program of M68000-D, put at 2000:0000 behind its length */
 constructor(host,cardImage,rom){
  this.mem=new Uint8Array(1<<20);this.card=new Card(null,rom);this.keys=0;this.keys2=0;this.wantMode=255;this.budget=0;this.bios=null;
  const cpu=this.cpu=new SX86(this.mem,this);this.ems=new EMS();this.card.host={mem:this.mem,ems:this.ems.ram,floppy:null,hard:null,game:null};
  /* firmware: INT n is "out port,al; iret" in the ROM area */
  [[8,[0xcf]],[0x60,[0xe6,0xe0,0xcf]],[0x61,[0xe6,0xe1,0xcf]]].forEach(([n,code],i)=>{this.mem.set(code,0xf0000+i*8);this.mem.set([i*8,0,0,0xf0],n*4);});
  this.mem.set(host,0x10100);const n=cardImage.length;this.mem.set([n&255,n>>8&255,n>>16&255,n>>24&255],0x20000);this.mem.set(cardImage,0x20004);
  for(let s=0;s<4;s++)cpu.setSeg(s,0x1000);cpu.ip=0x100;cpu.r[4]=0xfffe;
 }
 /* a machine that boots a floppy instead of running a program; hard disks and the Game Disk are formatted when not given */
 static boot(floppy,{floppyB=null,hard=[Disks.hardDisk()],game=Disks.gameDisk()}={}){
  const m=new Machine(new Uint8Array(0),new Uint8Array(0),new Uint8Array(0));m.mem.fill(0);const drives=[...hard,...(game?[game]:[])];
  Object.assign(m.card.host,{floppy,hard:hard[0]||null,game});m.bios=new BIOS(m,{floppies:floppyB?[floppy,floppyB]:[floppy],hard:drives});m.bios.boot();return m;
 }
 read8(a){if(a>=0xe0000&&a<0xf0000){const o=this.ems.offset(a);if(o>=0)return this.ems.ram[o];}return this.mem[a];}
 write8(a,v){if(a>=0xe0000&&a<0xf0000){const o=this.ems.offset(a);if(o>=0){this.ems.ram[o]=v;return;}}if(a<0xf0000)this.mem[a]=v;}
 seconds(){return this.cpu.cycles/(MODES[this.card.mode].mhz*1e6);}
 in8(port){if(port>=0x290&&port<0x2a0)return this.ems.in8(port);if(port===0x388)return this.card.opl.status(this.seconds());if(port>=0x400&&port<0x500)return this.card.dma.in8(port);if(port>=0x320&&port<0x340)return this.card.dcc.in8(port);return port===0x60?this.keys&255:port===0x62?this.keys>>8&255:port===0x63?this.keys2&255:port===0x64?this.wantMode:255;}
 out8(port,v){if(port>=0x290&&port<0x2a0)return this.ems.out8(port,v);if(port===0x388)return this.card.opl.address(v);if(port===0x389)return this.card.opl.write(v,this.seconds());if(port>=0x320&&port<0x340)return this.card.dcc.out8(port,v);if(port>=0x400&&port<0x500)return this.card.dma.out8(port,v);if(this.bios){if(this.cpu.s[1]!==0xf000)return;if(port<0xe0){this.bios.call(port);return;}}if(port===0xe0)this.video();else if(port===0xe1)this.cardService();}
 video(){const r=this.cpu.r;if(r[0]>>8<0x30){this.cpu.cycles+=this.card.dcc.service(this.cpu);this.returnCarry();return;}if(r[0]===0xd001&&r[3]<MODES.length){this.card.nextMode=r[3];if(this.wantMode===r[3])this.wantMode=255;}}
 /* the stub ends with iret: the carry of the service goes into the flags the INT pushed */
 returnCarry(){const c=this.cpu,at=(c.s[2]*16+((c.r[4]+4)&0xffff))&0xfffff;this.mem[at]=this.mem[at]&~1|c.flags&1;}
 cardService(){
  const r=this.cpu.r,card=this.card,done=ax=>{r[0]=ax;};
  switch(r[0]>>8){
   case 0x00:return done(1);                                 /* CARD_DETECT */
   case 0x02:{const fresh=new Card(null,new Uint8Array(0));fresh.host=card.host;fresh.mode=fresh.nextMode=card.mode;this.card=fresh;return done(0);} /* CARD_RESET: the whole card */
   case 0x03:return done(card.running?1:0);                  /* CARD_GET_STATUS */
   case 0x05:{const a=(this.cpu.s[0]*16+r[6])&0xfffff,n=this.mem[a]|this.mem[a+1]<<8|this.mem[a+2]<<16;if(n>card.ram.length||a+4+n>this.mem.length)return done(0xffff);card.ram.set(this.mem.subarray(a+4,a+4+n),0);return done(0);} /* CARD_LOAD, ES:SI = length (4 bytes) and image */
   case 0x06:card.start();return done(0);                    /* CARD_START */
   case 0x07:card.running=false;return done(0);              /* CARD_STOP */
   case 0x08:card.keys=r[3];card.keys2=r[1]&255;return done(0);   /* CARD_SUBMIT: BX = the keys, CL = the digits 1-8 held */
   case 0x0a:{ /* CARD_LOAD_PART: DS:SI data, CX bytes, DI:BX address in Fast RAM or, from 200000h, Game ROM */
    const from=this.cpu.s[3]*16+r[6],n=r[1],at=r[7]*65536+r[3],space=at>=0x200000?card.rom:card.ram,o=at>=0x200000?at-0x200000:at;
    if(o+n>space.length||from+n>this.mem.length)return done(0xffff);space.set(this.mem.subarray(from,from+n),o);this.cpu.cycles+=n/2|0;return done(0);}
   default:return done(0xffff);
  }
 }
 /* Ctrl+1, 2, 3 belong to the machine: COMPAT, STANDARD, TURBO at once, whatever runs. True: the key is used up. */
 hotkey(code,ctrl){const m=ctrl?['Digit1','Digit2','Digit3'].indexOf(code):-1;if(m<0)return false;this.card.nextMode=m;this.wantMode=255;return true;}
 frame(){
  const cpu=this.cpu;cpu.irq=8;this.budget+=MODES[this.card.mode].mhz*1e6/60;
  while(this.budget>0){const from=cpu.cycles;cpu.step();this.budget-=cpu.cycles-from;if(cpu.halted&&(cpu.irq<0||!(cpu.flags&512))){this.budget=0;}}
  return this.card.frame();
 }
 audio(left,right){this.card.audio(left,right);}
}
const api={Machine};if(node)module.exports=api;else root.SX86Machine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
