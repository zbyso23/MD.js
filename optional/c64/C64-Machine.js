/* MD.js Ultra: Commodore 64 (PAL): 6510, VIC-II, SID, two CIAs, cartridges and disk or program files. Original code, GPL-3.0-only.
 * The disk drive answers at the level of the serial bus calls of the KERNAL; a real 1541 with its own processor is not emulated. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,{M6502}=node?require('../m6502/M6502-Core.js'):root.MDM6502,{VIC,WIDTH,HEIGHT}=node?require('./VIC-II.js'):root.MDVIC,{CIA}=node?require('./CIA-6526.js'):root.MDCIA,{SID}=node?require('./SID.js'):root.MDSID,{G3P}=node?require('../g3p/G3P-Core.js'):root.MDG3P||{};
const CLOCK=985248;
const pet=c=>c>=97&&c<=122?c-32:c;
/* cartridges: plain 8K/16K/Ultimax, Ocean, Magic Desk, C64GS, Dinamic, EasyFlash (without writing to flash) */
class Cartridge{
 constructor(d){
  const w=(a,n)=>{let v=0;for(let i=0;i<n;i++)v=v*256+d[a+i];return v;};this.lows=[];this.highs=[];this.type=0;this.ram=null;
  if([...'C64 CARTRIDGE   '].every((c,i)=>d[i]===c.charCodeAt(0))){
   this.type=w(0x16,2);this.exrom0=!!d[0x18];this.game0=!!d[0x19];let p=w(0x10,4);if(![0,5,15,17,19,32].includes(this.type))throw new Error('Cartridge typu '+this.type+' zatím neumím');
   while(p+16<=d.length){if(w(p,4)!==0x43484950)break;const len=w(p+4,4),bank=w(p+10,2),at=w(p+12,2),size=w(p+14,2),b=d.subarray(p+16,p+16+size);if(bank>127||len<16)throw new Error('Poškozená cartridge');const put=(list,x)=>{const q=new Uint8Array(8192).fill(255);for(let i=0;i<8192;i++)q[i]=x[i%x.length];list[bank]=q;};if(at<0xa000){put(this.lows,b.subarray(0,8192));if(size>8192)put(this.highs,b.subarray(8192));}else put(this.highs,b);p+=len;}
  }else if([4096,8192,16384].includes(d.length)){const q=(x)=>{const o=new Uint8Array(8192);for(let i=0;i<8192;i++)o[i]=x[i%x.length];return o;};this.lows[0]=q(d.subarray(0,8192));this.exrom0=false;this.game0=d.length!==16384;if(d.length===16384)this.highs[0]=q(d.subarray(8192));}
  else throw new Error('Tohle není cartridge pro C64');
  this.empty=new Uint8Array(8192).fill(255);this.reset();
 }
 reset(){this.exrom=this.exrom0;this.game=this.game0;if(this.type===32){this.exrom=true;this.game=false;this.ram=new Uint8Array(256);}this.select(0);}
 select(b){this.low=this.lows[b]||this.empty;this.high=this.highs[b]||(this.type===5?this.low:this.empty);}
 read(a){if(this.type===15||this.type===17){if(a<0xdf00){this.select(a&63);}return undefined;}if(this.type===32&&a>=0xdf00)return this.ram[a&255];}
 write(a,v){
  if(this.type===5&&a<0xdf00)this.select(v&63);else if(this.type===15&&a<0xdf00)this.select(a&63);else if(this.type===19&&a<0xdf00){this.select(v&127);this.exrom=!!(v&128);}
  else if(this.type===32){if(a>=0xdf00)this.ram[a&255]=v;else if(a&2){this.game=v&4?!(v&1):false;this.exrom=!(v&2);}else this.select(v&63);}
 }
}
/* D64 image or a single PRG seen as a drive */
class Drive{
 constructor(data,name){
  this.data=data;this.name=name;this.channels=new Map();this.status='00, OK,00,00\r';this.files=[];
  if(data.length>=174848){this.d64=true;let t=18,s=1;const seen=new Set();while(t&&!seen.has(t<<8|s)){seen.add(t<<8|s);const b=this.sector(t,s);if(!b)break;for(let i=0;i<8;i++){const e=b.subarray(i*32,i*32+32);if(!e[2])continue;this.files.push({type:e[2]&7,name:[...e.subarray(5,21)].filter(c=>c!==0xa0),track:e[3],sector:e[4],blocks:e[30]|e[31]<<8});}t=b[0];s=b[1];}
   const h=this.sector(18,0);this.title=[...h.subarray(0x90,0xa0)];this.id=[...h.subarray(0xa2,0xa7)];let free=0;for(let i=1;i<36;i++)if(i!==18)free+=h[i*4];this.free=free;}
  else{const n=[...(name||'PROGRAM').replace(/\.[^.]*$/,'').toUpperCase()].slice(0,16).map(c=>c.charCodeAt(0)&127);this.files=[{type:2,name:n,raw:data,blocks:Math.ceil(data.length/254)}];this.title=[...'MD.JS ULTRA     '].map(c=>c.charCodeAt(0));this.id=[...'00 2A'].map(c=>c.charCodeAt(0));this.free=664-this.files[0].blocks;}
 }
 sector(t,s){const per=t=>t<18?21:t<25?19:t<31?18:17;if(t<1||t>40||s>=per(t))return null;let n=s;for(let i=1;i<t;i++)n+=per(i);return n*256+256<=this.data.length?this.data.subarray(n*256,n*256+256):null;}
 content(f){if(f.raw)return [...f.raw];const out=[],seen=new Set();let t=f.track,s=f.sector;while(t&&!seen.has(t<<8|s)){seen.add(t<<8|s);const b=this.sector(t,s);if(!b)break;out.push(...b.subarray(2,b[0]?256:b[1]+1));t=b[0];s=b[1];}return out;}
 directory(){
  const out=[1,4];let at=0x401;const line=(n,text)=>{at+=text.length+5;out.push(at&255,at>>8,n&255,n>>8,...text,0);},T=s=>[...s].map(c=>c.charCodeAt(0));line(0,[0x12,0x22,...this.title,0x22,0x20,...this.id]);
  for(const f of this.files)line(f.blocks,[...T(' '.repeat(Math.max(1,4-String(f.blocks).length))),0x22,...f.name,0x22,...T(' '.repeat(17-f.name.length)+['DEL','SEQ','PRG','USR','REL'][f.type])]);line(this.free,T('BLOCKS FREE.'));out.push(0,0);return out;
 }
 find(name){name=name.map(pet);const colon=name.indexOf(58);if(colon>=0)name=name.slice(colon+1);const comma=name.indexOf(44);if(comma>=0)name=name.slice(0,comma);
  const match=f=>{for(let i=0;i<name.length;i++){if(name[i]===42)return true;if(i>=f.length||name[i]!==63&&name[i]!==f[i])return false;}return name.length===f.length;};return this.files.find(f=>f.type&&match(f.name));}
 open(channel,name){
  if(channel===15){this.status='00, OK,00,00\r';this.channels.set(15,{data:[...this.status].map(c=>c.charCodeAt(0)),at:0});return;}let data=null;
  if(name[0]===36)data=this.directory();else{const f=this.find(name);if(f)data=this.content(f);}
  this.status=data?'00, OK,00,00\r':'62, FILE NOT FOUND,00,00\r';this.channels.set(channel,data&&{data,at:0});
 }
}
class C64{
 constructor({basic,kernal,chars,sampleRate=44100,sid=6581,g3p=false}={}){
  if(!basic||!kernal||!chars)throw new Error('C64 potřebuje BASIC, KERNAL a znaky');Object.assign(this,{basic,kernal,chars});this.width=WIDTH;this.height=HEIGHT;this.ram=new Uint8Array(65536);this.inkRam=new Uint8Array(1024);this.matrix=new Uint8Array(8);this.joy=[0,0];this.cart=null;this.disk=[null,null];this.onFloppy=null;this.sid=new SID({clock:CLOCK,sampleRate,model:sid});
  this.lines={vic:false,cia1:false,cia2:false,restore:false};this.vicBank=0;
  this.vic=new VIC({read:a=>this.vicRead(a),colour:a=>this.inkRam[a],irq:l=>{this.lines.vic=l;this.updateIrq();}});this.pixels=this.vic.pixels;this.vic.openBus=()=>this.bus;
  this.cia1=new CIA({irq:l=>{this.lines.cia1=l;this.updateIrq();},readA:c=>this.keysA(c),readB:c=>this.keysB(c),write:()=>{}});
  this.cia2=new CIA({irq:l=>{this.lines.cia2=l;this.updateIrq();},readA:c=>c.portA()&0x3f|0xc0&(this.serialIn()|~0),readB:c=>c.portB(),write:c=>{this.vicBank=(~c.portA()&3)<<14;}});
  this.cpu=new M6502({read:a=>this.read(a),write:(a,v)=>this.write(a,v)});this.g3p=g3p?new G3P({host:'c64',hostClock:CLOCK}):null;this.findTraps();
  this.reset();
 }
 /* Commodore's KERNAL and its replacements go through the public calls. Open ROMs use a few inner routines, found through those calls. */
 findTraps(){
  const b=a=>this.kernal[a-0xe000],w=a=>b(a)|b(a+1)<<8,at=v=>b(v)===0x4c?w(v+1):0,put=(a,f)=>{if(a>=0xe000)this.trapAt.set(a,f);};this.trapAt=new Map();
  const talk=at(0xffb4),ciout=at(0xffa8),acptr=at(0xffa5),untalk=at(0xffab);
  if(talk&&b(talk)===0x20&&b(talk+15)===0xa9&&b(talk+17)===0x85&&b(talk+18)===0xa3&&b(talk+19)===0x4c){put(w(talk+20),'command');put(w(untalk+17),'turn');put(w(ciout+14),'send');put(w(w(talk+1)+7),'send');put(w(acptr+9),'receive');return;}
  for(const [v,f] of [[0xffb1,'listen'],[0xff93,'second'],[0xffa8,'ciout'],[0xffae,'unlisten'],[0xffb4,'talk'],[0xff96,'tksa'],[0xffa5,'acptr'],[0xffab,'untalk']])put(at(v),f);
 }
 serialIn(){return 0xc0;}
 updateIrq(){if(!this.cpu)return;this.cpu.irq=this.lines.vic||this.lines.cia1;this.cpu.setNmi(this.lines.cia2||this.lines.restore);}
 reset(){
  for(let i=0;i<65536;i++)this.ram[i]=i&64?255:0;this.ddr=0;this.port=0;this.cycles=0;this.sidAt=0;this.bus=0;this.cia1.reset();this.cia2.reset();this.vic.reset();this.sid.reset();if(this.g3p)this.g3p.power();this.serial={listen:false,talk:false,channel:0,name:null,buffer:[]};this.pending=null;this.typed=[];if(this.cart)this.cart.reset();this.setBanks();this.cpu.reset();
 }
 setBanks(){const p=this.port|~this.ddr&255;this.loram=!!(p&1);this.hiram=!!(p&2);this.charen=!!(p&4);const c=this.cart;this.game=c?c.game:true;this.exrom=c?c.exrom:true;this.ultimax=!this.game&&this.exrom;}
 vicRead(a){
  if(this.ultimax){if((a&0x3000)===0x3000&&this.cart)return this.cart.high[a&0xfff|0x1000];}
  else if((a&0x3000)===0x1000&&!(this.vicBank&0x4000))return this.chars[a&0xfff];
  return this.ram[this.vicBank|a];
 }
 // one clock: video first, then timers
 cycle(){this.cycles++;this.vic.step();this.cia1.step();this.cia2.step();}
 read(a){if(this.g3p)this.g3pBus();do this.cycle();while(this.vic.ba&&(!this.lineLoad||++this.lineLoad[this.vic.line]));return this.bus=this.peek(a);}
 /* G3P holds /DMA: the processor stands, one byte goes in every cycle the VIC leaves free */
 g3pBus(){const g=this.g3p;if(g.active)g.sync(this.cycles);if(!g.dmaLeft)return;while(g.dmaLeft){do this.cycle();while(this.vic.ba);const v=g.dmaByte();this.ram[g.dmaTo]=this.bus=v;}g.sync(this.cycles);}
 peek(a){
  if(a<0xa000||a>=0xc000&&a<0xd000){
   if(a<2)return a?this.port&this.ddr|~this.ddr&(this.portIn()):this.ddr;
   if(this.cart&&a>=0x8000&&a<0xa000&&!this.exrom&&(this.loram&&this.hiram))return this.cart.low[a&0x1fff];if(this.ultimax){if(a>=0x8000&&a<0xa000)return this.cart.low[a&0x1fff];if(a>=0x1000)return this.bus;}return this.ram[a];}
  if(this.ultimax){if(a>=0xe000)return this.cart.high[a&0x1fff];if(a<0xc000)return this.bus;}
  else{
   if(a<0xc000){if(!this.game&&!this.exrom&&this.hiram)return this.cart.high[a&0x1fff];return this.loram&&this.hiram?this.basic[a&0x1fff]:this.ram[a];}
   if(a>=0xe000)return this.hiram?this.kernal[a&0x1fff]:this.ram[a];
   if(!this.loram&&!this.hiram)return this.ram[a];if(!this.charen)return this.chars[a&0xfff];
  }
  return this.ioRead(a);
 }
 portIn(){return 0x17;}
 ioRead(a){
  switch(a>>8&15){
   case 0:case 1:case 2:case 3:return this.vic.read(a);case 4:case 5:case 6:case 7:this.sidSync();return this.sid.read(a&31);
   case 8:case 9:case 10:case 11:return this.inkRam[a&1023]|this.bus&0xf0;case 12:return this.cia1.read(a);case 13:return this.cia2.read(a);
   default:{if(this.g3p){if(a>=0xde08)return this.bus;this.g3p.sync(this.cycles);return this.g3p.read(a);}const v=this.cart&&this.cart.read?this.cart.read(a):undefined;return v===undefined?this.bus:v;}
  }
 }
 write(a,v){
  this.cycle();this.bus=v;if(a<2){if(a)this.port=v;else this.ddr=v;this.setBanks();this.ram[a]=v;return;}
  if(a>=0xd000&&a<0xe000&&(this.ultimax||this.charen&&(this.loram||this.hiram))){
   switch(a>>8&15){case 0:case 1:case 2:case 3:this.vic.write(a,v);return;case 4:case 5:case 6:case 7:this.sidSync();this.sid.write(a&31,v);return;case 8:case 9:case 10:case 11:this.inkRam[a&1023]=v&15;return;case 12:this.cia1.write(a,v);return;case 13:this.cia2.write(a,v);return;default:if(this.g3p){if(a<0xde08){this.g3p.sync(this.cycles);this.g3p.write(a,v);}return;}if(this.cart&&this.cart.write){this.cart.write(a,v);this.setBanks();}return;}
  }
  if(this.ultimax&&a>=0x1000&&(a<0xd000||a>=0xe000)&&a<0x8000)return;this.ram[a]=v;
 }
 sidSync(){const n=this.cycles-this.sidAt;if(n>0){this.sidAt=this.cycles;this.sid.run(n);}}
 // --- keyboard and joysticks; key numbers are row*8+column, 64 presses SHIFT too, 128 holds SHIFT back
 keysA(c){const b=c.portB()&~this.joy[0];let v=c.portA();for(let i=0;i<8;i++)if(this.matrixNow[i]&~b)v&=~(1<<i);return v&~this.joy[1];}
 keysB(c){const a=c.portA()&~this.joy[1];let v=c.portB();for(let i=0;i<8;i++)if(!(a>>i&1))v&=~this.matrixNow[i];return v&~this.joy[0];}
 key(k,down){if(k===256){this.lines.restore=down;this.updateIrq();return;}if(!this.held)this.held=new Set();if(down)this.held.add(k);else this.held.delete(k);this.matrixNow.fill(0);let shift=0,plain=0;for(const q of this.held){this.matrixNow[q>>3&7]|=1<<(q&7);if(q&64)shift=1;if(q&128)plain=1;}if(plain){this.matrixNow[1]&=~128;this.matrixNow[6]&=~16;}else if(shift)this.matrixNow[1]|=128;}
 get matrixNow(){return this.matrix;}
 joystick(port,bits){this.joy[port]=bits&15|(bits&128?16:0);}
 // --- serial bus calls of the KERNAL
 trap(name){
  const c=this.cpu,r=this.ram,back=(ok,value)=>{if(value!==undefined)c.a=value;c.p=c.p&~1|(ok?0:1);const l=r[0x100|(c.s+1&255)],h=r[0x100|(c.s+2&255)];c.s=c.s+2&255;c.pc=(l|h<<8)+1&0xffff;for(let i=0;i<40;i++)this.cycle();};
  switch(name){
   case 'command':return back(this.command(r[0xa4]));case 'turn':return back(true);case 'send':this.sendByte(r[0xa4]);return back(true);
   case 'receive':{const v=this.receiveByte();r[0xa4]=v;return back(true,v);}
   case 'listen':case 'talk':{const ok=this.command(c.a&31|(name==='talk'?0x40:0x20));if(!ok)r[0x90]|=0x80;return back(ok);}
   case 'second':case 'tksa':this.command(c.a);return back(true);case 'unlisten':this.command(0x3f);return back(true);case 'untalk':this.command(0x5f);return back(true);
   case 'ciout':this.sendByte(c.a);return back(true);default:return back(true,this.receiveByte());
  }
 }
 // a byte under ATN; false when no such device answers
 command(v){
  const s=this.serial,drive=n=>n===8||n===9?this.disk[n-8]:null;
  if((v&0x60)===0x20&&v<0x40||(v&0xe0)===0x40){
   if((v&31)===31){if(s.name&&s.drive){s.drive.open(s.channel,s.name);this.noise('step',18);}s.name=null;return true;}
   s.device=v&31;s.drive=drive(s.device);s.name=null;return !!s.drive;
  }
  s.channel=v&15;if((v&0xf0)===0xf0)s.name=[];else if((v&0xf0)===0xe0&&s.drive)s.drive.channels.delete(s.channel);return true;
 }
 sendByte(v){if(this.serial.name)this.serial.name.push(v);}
 receiveByte(){
  const s=this.serial,f=s.drive&&s.drive.channels.get(s.channel);if(!f||f.at>=f.data.length){this.ram[0x90]|=0x42;return 13;}
  const v=f.data[f.at++];if(f.at>=f.data.length)this.ram[0x90]|=0x40;if(!(f.at&4095))this.noise('step',f.at>>12);else this.noise();return v;
 }
 noise(event,track=0){if(!this.onFloppy)return;const n=this.serial.device-8;if(!this.spinning)this.onFloppy('motor-on',n);this.spinning=[n,this.vic.frames+75];if(event)this.onFloppy(event,n,track);}
 // --- media
 mount(n,data,name=''){this.disk[n]=data?new Drive(data,name):null;if(this.onFloppy)this.onFloppy(data?'insert':'eject',n);}
 /* one file of any known kind; programs start by themselves, a cartridge needs a reset */
 plug(data){this.cart=data?new Cartridge(data):null;this.reset();}
 /* a program goes straight to memory once BASIC is ready, then RUN */
 autostart(prg){this.pending={prg,wait:0};}
 ready(){for(let r=0;r<24;r++)if([18,5,1,4,25,46].every((v,i)=>this.ram[0x400+r*40+i]===v))return true;return false;}
 load(prg){const at=prg[0]|prg[1]<<8,end=Math.min(65536,at+prg.length-2);this.ram.set(prg.subarray(2,2+end-at),at);for(const z of [0x2d,0x2f,0x31,0xae]){this.ram[z]=end&255;this.ram[z+1]=end>>8;}return at;}
 type(codes){this.typed.push(...codes);}
 runFrame(){
  if(this.lineLoad)this.lineLoad.fill(0);const cpu=this.cpu,f=this.vic.frames;while(this.vic.frames===f){const t=this.trapAt.get(cpu.pc);if(t&&this.hiram&&!this.ultimax)this.trap(t);else cpu.step();}
  this.cia1.mains();this.cia2.mains();this.sidSync();if(this.spinning&&this.vic.frames>this.spinning[1]){if(this.onFloppy)this.onFloppy('motor-off',this.spinning[0]);this.spinning=null;}
  const p=this.pending;if(p&&this.ready()&&++p.wait>10){this.pending=null;if(p.disk){this.type([...'LOAD"*",8,1\rRUN\r'].map(c=>c.charCodeAt(0)));return;}const at=this.load(p.prg);if(at===0x801)this.type([82,85,78,13]);else this.type([...`SYS${at}\r`].map(c=>c.charCodeAt(0)));}
  if(this.typed.length&&!this.ram[0xc6]){this.ram[0x277]=this.typed.shift();this.ram[0xc6]=1;}
 }
 takeAudio(){const b=this.sid.take();return [b,b];}
 /* one slot for everything: program, disk image or cartridge */
 media(data,name=''){
  const crt=data&&(/\.(crt|bin)$/i.test(name)||data[0]===0x43&&data[1]===0x36&&data[2]===0x34&&data[3]===0x20);if(crt&&this.g3p)throw new Error('V konektoru sedí karta G3P. Pro cartridge ji nejdřív vyndej.');
  const had=!!this.cart;this.cart=null;this.disk[0]=null;if(!data){if(had)this.reset();return;}
  if(crt){this.plug(data);return;}
  this.reset();if(/\.d64$/i.test(name)||data.length>=174848){this.mount(0,data,name);this.pending={disk:true,wait:0};}else{if(data.length<3)throw new Error('Program je prázdný');this.mount(0,data,name);this.autostart(data);}
 }
}
const api={C64,Drive,Cartridge,CLOCK};if(node)module.exports=api;root.MDC64=api;
})(typeof window!=='undefined'?window:globalThis);
