/* MD.js Ultra: Amiga 500 (PAL, OCS) around the shared 68000 core. Original code, GPL-3.0-only.
 * The chips advance colour clock by colour clock (227 per line), so copper, bitplane, sprite and blitter DMA share
 * the bus like in the real machine and the CPU waits for a free slot. Paula plays four channels, disks are MFM tracks.
 * Not here yet: hard disk, collisions with sprites 1/3/5/7 masks beyond the basics, serial port, ECS.
 */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,{M68000}=node?require('../m68k/M68K-Core.js'):root.MDM68K,{G3P}=node?require('../g3p/G3P-Core.js'):root.MDG3P||{};
const CCK_HZ=3546895,CPU_HZ=CCK_HZ*2,LINE=227,X0=105,V0=26,WIDTH=720,HEIGHT=572;
const LEVEL=[1,1,1,2,3,3,3,4,4,4,4,5,5,6,6];
const BLIT_CYCLES=[2,2,2,3,2,3,3,4,2,2,2,3,2,3,3,4];
const SLOT_LORES=[0,4,6,2,0,3,5,1],SLOT_HIRES=[4,2,3,1,4,2,3,1];
const s16=v=>v<<16>>16;

class CIA{
 constructor(onIrq){this.onIrq=onIrq;this.reset();}
 reset(){this.pra=this.prb=0;this.ddra=this.ddrb=0;this.ta=this.tb=0xffff;this.la=this.lb=0xffff;this.cra=this.crb=0;this.icr=0;this.mask=0;this.sdr=0;this.tod=0;this.alarm=0;this.latched=-1;this.stopped=true;this.frac=0;this.alarmWrite=0;}
 raise(bit){this.icr|=bit;if(this.icr&this.mask&31&&!(this.icr&0x80)){this.icr|=0x80;this.onIrq();}}
 tick(n){ // n E clocks
  let under=0;
  if((this.cra&0x21)===1){this.ta-=n;while(this.ta<0){under++;this.ta+=this.la+1;if(this.cra&8){this.cra&=~1;this.ta=this.la;break;}}if(under)this.raise(1);}
  if(this.crb&1){const mode=this.crb>>5&3,k=mode===0?n:mode===2?under:mode===3?under:0;if(k){this.tb-=k;let u=0;while(this.tb<0){u++;this.tb+=this.lb+1;if(this.crb&8){this.crb&=~1;this.tb=this.lb;break;}}if(u)this.raise(2);}}
 }
 todTick(){if(this.stopped)return;this.tod=this.tod+1&0xffffff;if(this.tod===this.alarm)this.raise(4);}
 read(r){
  switch(r){
   case 2:return this.ddra;case 3:return this.ddrb;case 4:return this.ta&255;case 5:return this.ta>>8&255;case 6:return this.tb&255;case 7:return this.tb>>8&255;
   case 8:{const t=this.latched>=0?this.latched:this.tod;this.latched=-1;return t&255;}
   case 9:return (this.latched>=0?this.latched:this.tod)>>8&255;case 10:this.latched=this.tod;return this.tod>>16&255;
   case 12:return this.sdr;case 13:{const v=this.icr;this.icr=0;return v;}case 14:return this.cra;case 15:return this.crb;default:return 0xff;
  }
 }
 write(r,v){
  switch(r){
   case 0:this.pra=v;break;case 1:this.prb=v;break;case 2:this.ddra=v;break;case 3:this.ddrb=v;break;
   case 4:this.la=this.la&0xff00|v;break;case 5:this.la=this.la&255|v<<8;if(!(this.cra&1)){this.ta=this.la;}if(this.cra&8){this.ta=this.la;this.cra|=1;}break;
   case 6:this.lb=this.lb&0xff00|v;break;case 7:this.lb=this.lb&255|v<<8;if(!(this.crb&1)){this.tb=this.lb;}if(this.crb&8){this.tb=this.lb;this.crb|=1;}break;
   case 8:case 9:case 10:{const sh=(r-8)*8;if(this.crb&0x80)this.alarm=this.alarm&~(255<<sh)|v<<sh;else{this.tod=this.tod&~(255<<sh)|v<<sh;this.stopped=r!==8;}break;}
   case 12:this.sdr=v;break;
   case 13:if(v&0x80)this.mask|=v&31;else this.mask&=~v;if(this.icr&this.mask&31&&!(this.icr&0x80)){this.icr|=0x80;this.onIrq();}break;
   case 14:if(v&0x10)this.ta=this.la;this.cra=v&~0x10;break;
   case 15:if(v&0x10)this.tb=this.lb;this.crb=v&~0x10;break;
  }
 }
}
// --- floppy: ADF sectors <-> MFM tracks of 11 sectors
const TRACK_WORDS=6334,MFM=0x5555;
function mfmTrack(adf,track){
 const out=new Uint16Array(TRACK_WORDS),odd=v=>v>>>1&0x55555555,even=v=>v&0x55555555;let p=0,last=0;
 const put=w=>{ // clock bits: one between two zeros
  let v=w&MFM;const clock=~(v|v>>1|v<<1|(last&1)<<15)&0xaaaa&~((v<<1)&0xaaaa);v|=clock;out[p++]=v;last=v;
 };
 const long=v=>{put(v>>>16);put(v&0xffff);},raw=w=>{out[p++]=w;last=w;};
 const base=track*11*512;
 for(let s=0;s<11;s++){
  put(0);put(0);raw(0x4489);raw(0x4489);
  const info=(0xff<<24|track<<16|s<<8|11-s)>>>0;let hc=0,dc=0;const h=[odd(info),even(info),0,0,0,0,0,0,0,0];
  for(const v of h){long(v);hc^=v;}
  long(odd(hc));long(even(hc));
  const o=base+s*512,data=new Uint32Array(128);for(let i=0;i<128;i++){const a=o+i*4;data[i]=(adf[a]<<24|adf[a+1]<<16|adf[a+2]<<8|adf[a+3])>>>0;dc^=odd(data[i])^even(data[i]);}
  long(odd(dc));long(even(dc));for(const v of data)long(odd(v));for(const v of data)long(even(v));
 }
 while(p<TRACK_WORDS)put(0);
 return out;
}
function decodeTrack(words,adf,track){ // returns the number of sectors stored
 const bits=words.length*16,bit=i=>words[i>>4]>>(15-(i&15))&1;let n=0,win=0;
 const get=i=>{let v=0;for(let k=0;k<32;k++)v=v<<1|bit(i+k);return v&0x55555555;},two=(a,gap)=>(get(a)<<1|get(a+gap))>>>0;
 for(let i=0;i<bits-8600;i++){
  win=(win<<1|bit(i))>>>0;if(win!==0x44894489)continue;
  const p=i+1,info=two(p,32),s=info>>>8&255;if(info>>>24!==0xff||s>10||(info>>>16&255)!==track)continue;
  const data=p+32*2+32*8+64+64,o=(track*11+s)*512;let sum=0;const want=two(p+384,32);const vals=[];
  for(let k=0;k<128;k++){sum^=get(data+k*32)^get(data+4096+k*32);vals.push(two(data+k*32,4096));}
  if((sum>>>0)!==(want>>>0))continue;
  vals.forEach((v,k)=>{adf[o+k*4]=v>>>24;adf[o+k*4+1]=v>>>16;adf[o+k*4+2]=v>>>8;adf[o+k*4+3]=v;});n++;i=data+8192-1;win=0;
 }
 return n;
}
class Drive{
 constructor(id){this.id=id;this.adf=null;this.name='';this.cyl=0;this.motor=false;this.changed=true;this.pos=0;this.cache=new Map();this.writable=true;this.dirty=false;this.spin=0;}
 insert(adf,name=''){if(adf&&adf.length!==901120)throw new RangeError('ADF disketa má mít 901 120 bajtů');this.adf=adf||null;this.name=name;this.cache.clear();this.changed=true;this.dirty=false;}
 track(side){const t=this.cyl*2+side;let d=this.cache.get(t);if(!d){d=this.adf&&t<160?mfmTrack(this.adf,t):new Uint16Array(TRACK_WORDS).fill(0xaaaa);this.cache.set(t,d);}return d;}
}
/* what expansion.library reads: board of 64 KB without memory, product 1 of number 2011, which is kept for prototypes */
const autoconfig=o=>{const r=o>>2,b=[0xc1,1,0,0,0x07,0xdb,0,0,0,1,0,0,0,0,0,0][r],v=r?~(b||0)&255:b;return r>15?255:o&2?v<<4&0xf0|15:v&0xf0|15;};
class AmigaMachine{
 constructor(options={}){
  const rom=options.rom;if(!rom||![262144,524288,1048576].includes(rom.length))throw new RangeError('Kickstart musí mít 256 KB, 512 KB nebo 1 MB');
  this.rom=rom.length===1048576?rom.subarray(524288):rom;this.ext=rom.length===1048576?rom.subarray(0,524288):null;
  this.chip=new Uint8Array(524288);this.slow=options.ram===512?null:new Uint8Array(524288);
  this.pixels=new Uint32Array(WIDTH*HEIGHT);this.width=WIDTH;this.height=HEIGHT;this.sampleRate=options.sampleRate||44100;
  this.drives=[new Drive(0),new Drive(1)];this.onFloppy=null;this.serial='';this.led=false;
  this.colours=new Uint32Array(64);this.rgb=new Uint16Array(32);this.pfA=new Uint8Array(2048);this.pfB=new Uint8Array(2048);this.sprLine=new Uint16Array(1024);
  this.bpl=new Uint32Array(6);this.bpldat=new Uint16Array(6);this.spt=new Uint32Array(8);this.spos=new Uint16Array(8);this.sctl=new Uint16Array(8);this.sda=new Uint16Array(8);this.sdb=new Uint16Array(8);this.armed=new Uint8Array(8);this.sdma=new Uint8Array(8);
  this.aud=[0,1,2,3].map(()=>({lc:0,len:0,per:0,vol:0,dat:0,ptr:0,left:0,count:0,phase:0,word:0,out:0,on:false,half:false}));
  this.ciaa=new CIA(()=>this.request(3));this.ciab=new CIA(()=>this.request(13));this.audioL=new Float32Array(4096);this.audioR=new Float32Array(4096);
  this.g3p=options.g3p?new G3P({host:'a500',hostClock:CCK_HZ}):null;this.boardAt=0;this.dmaCard=false;this.cardWait=0;this.burst=0;this.cardHolds=false;
  this.cpu=new M68000(this);this.reset();
 }
 reset(){
  // An empty external drive is not connected: AROS polls it and its driver can lock up doing so.
  for(const d of this.drives){d.connected=d.id===0||!!d.adf;d.motor=false;d.cyl=0;d.changed=!d.adf;}
  this.overlay=true;this.resetLine();this.cck=0;this.h=0;this.v=0;this.long=true;this.lineIndex=0;this.frames=0;this.eFrac=0;this.audioAt=0;this.audioLen=0;this.drawnTo=0;
  if(this.g3p){this.g3p.power();this.boardAt=0;this.dmaCard=this.cardHolds=false;}
  this.keys=[0xfd,0xfe];this.keyWait=700000;this.keyBusy=false;this.mouse=[0,0];this.joy=0;this.fire=[false,false];this.right=[false,false];
  this.cpu.cycles=0;this.cpu.halted=this.cpu.stopped=false;this.cpu.reset();
 }
 resetLine(){
  if(this.g3p){this.g3p.power();this.boardAt=0;this.dmaCard=this.cardHolds=false;}
  this.ciaa.reset();this.ciab.reset();this.ciab.prb=0xff;this.overlay=true;this.dmacon=0;this.intena=0;this.intreq=0;this.adkcon=0;this.bplcon=[0,0,0];this.diwstrt=0x2c81;this.diwstop=0x2cc1;this.ddfstrt=0x38;this.ddfstop=0xd0;this.mod=[0,0];
  this.cop=[0,0];this.copcon=0;this.copState=0;this.copPC=0;this.cop1=0;this.copSkip=false;this.vOn=false;this.fetching=0;this.unit=0;
  this.b={con0:0,con1:0,afwm:0xffff,alwm:0xffff,pt:[0,0,0,0],mod:[0,0,0,0],dat:[0,0,0],aold:0,bold:0,busy:false,zero:true,w:0,h:0,x:0,wait:0,cost:2,line:false};
  this.bpl.fill(0);this.bpldat.fill(0);this.armed.fill(0);this.sdma.fill(0);this.rgb.fill(0);this.colours.fill(0xff000000);this.clx=0;this.clxcon=0;
  this.dsk={pt:0,len:0,armed:false,dma:false,write:false,sync:0x4489,byte:0,left:0,wait:0,synced:false,data:0,out:[],match:false};this.serdat=0;this.serWait=0;
  for(const a of this.aud||[]){a.on=false;a.out=0;}this.prbOld=0xff;this.updateIrq();
 }
 // --- interrupts
 request(n){this.intreq|=1<<n;this.updateIrq();}
 updateIrq(){const p=this.intena&0x4000?this.intreq&this.intena&0x3fff:0;if(this.cpu)this.cpu.irq=p?LEVEL[31-Math.clz32(p)]:0;}
 ack(level){return 24+level;}
 // --- CPU side of the bus
 slotWait(){ // a chip memory or register access takes one free colour clock
  const cpu=this.cpu;this.sync();let miss=0;
  for(;;){this.cpuWants=miss>=3||!(this.dmacon&0x400);if(!this.step())break;miss++;cpu.cycles+=2;if(miss>600)break;}
  this.cpuWants=false;this.ahead=1;
 }
 /* --- G3P V2 on the side connector: a Zorro II board of 64 KB. The system gives it an address, then registers sit at even addresses,
  * +$20 to +$3F takes words of the command stream as they lie in memory, +$40 to +$5F swaps the bytes of every word. */
 cardRead(a){
  const g=this.g3p;if(!this.boardAt)return a>=0xe80000&&a<0xe90000?autoconfig(a&0x7e)<<8|255:0xffff;const o=a-this.boardAt;if(o<0||o>=0x10000||o>=16)return 0xffff;g.sync(this.cck);this.cardCheck();return g.read(o>>1)<<8|255;
 }
 cardWrite(a,v,size){ // size 1 is a byte, 3 is a word
  const g=this.g3p;if(!this.boardAt){if(a<0xe90000){const r=a&0xfe;if(r===0x48)this.boardAt=(size===3?v>>8:v)<<16;else if(r===0x4c)this.boardAt=-1;}return;}
  const o=a-this.boardAt;if(this.boardAt<0||o<0||o>=0x60)return;if(o<16){if(a&1)return;g.sync(this.cck);g.write(o>>1,size===3?v>>8:v);}
  else if(o>=0x20){if(!(g.count&0x3e0))g.sync(this.cck);if(size===1)g.write(1,v);else if(o<0x40){g.write(1,v>>8);g.write(1,v&255);}else{g.write(1,v&255);g.write(1,v>>8);}}this.cardCheck();
 }
 cardCheck(){if(!this.dmaCard&&this.g3p.dmaLeft){this.dmaCard=true;this.burst=64;this.cardWait=4;this.cardHolds=true;}}
 /* the card as master of the bus: a word every two colour clocks when the slot in the chip memory is free; after 64 words the 68000 gets a turn */
 cardDma(){
  if(--this.cardWait>0)return false;const g=this.g3p;if(!this.cardHolds){this.cardHolds=true;this.burst=64;}const v=g.dmaByte()<<8|g.dmaByte(),a=g.dmaTo-1;if(a<0x200000){this.chip[a&0x7ffff]=v>>8;this.chip[a+1&0x7ffff]=v;}
  this.cardWait=2;if(!g.dmaLeft){this.dmaCard=this.cardHolds=false;}else if(!--this.burst){this.cardHolds=false;this.cardWait=12;}return true;
 }
 cardStall(){const c=this.cpu;this.sync();while(this.cardHolds){this.step();c.cycles+=2;}this.ahead=0;}
 sync(){const target=this.cpu.cycles>>1;while(this.cck<target)this.step();}
 read16(a){
  if(this.cardHolds)this.cardStall();
  if(a<0x200000){
   if(this.overlay){const o=a&this.rom.length-1;return this.rom[o]<<8|this.rom[o+1];}
   this.slotWait();a&=0x7ffff;return this.chip[a]<<8|this.chip[a+1];
  }
  if(a>=0xf80000){const o=a&this.rom.length-1;return this.rom[o]<<8|this.rom[o+1];}
  if(a>=0xe00000&&a<0xe80000){const r=this.ext||this.rom,o=a&r.length-1;return r[o]<<8|r[o+1];}
  if(a>=0xc00000&&a<0xc80000&&this.slow){this.slotWait();a&=0x7ffff;return this.slow[a]<<8|this.slow[a+1];}
  if(a>=0xa00000&&a<0xc00000)return this.ciaRead(a,true)<<8|this.ciaRead(a+1,false);
  if(a>=0xdc0000&&a<0xdf0000)return 0xffff;
  if(a>=0xc00000&&a<0xe00000){this.slotWait();return this.regRead(a&0x1fe);}
  if(a>=0xe80000&&a<0xf00000)return this.g3p?this.cardRead(a):0xffff;return 0;
 }
 read8(a){if(a>=0xa00000&&a<0xc00000)return this.ciaRead(a,!(a&1));const w=this.read16(a&~1);return a&1?w&255:w>>8;}
 write16(a,v){
  if(this.cardHolds)this.cardStall();
  if(a<0x200000){this.slotWait();a&=0x7ffff;this.chip[a]=v>>8;this.chip[a+1]=v;return;}
  if(a>=0xc00000&&a<0xc80000&&this.slow){this.slotWait();a&=0x7ffff;this.slow[a]=v>>8;this.slow[a+1]=v;return;}
  if(a>=0xa00000&&a<0xc00000){this.ciaWrite(a,v>>8,true);this.ciaWrite(a,v&255,false);return;}
  if(a>=0xdc0000&&a<0xdf0000)return;
  if(a>=0xc00000&&a<0xe00000){this.slotWait();this.regWrite(a&0x1fe,v);return;}
  if(this.g3p&&a>=0xe80000&&a<0xf00000){this.sync();this.cardWrite(a,v,3);}
 }
 write8(a,v){
  if(this.cardHolds)this.cardStall();
  if(a<0x200000){this.slotWait();this.chip[a&0x7ffff]=v;return;}
  if(a>=0xc00000&&a<0xc80000&&this.slow){this.slotWait();this.slow[a&0x7ffff]=v;return;}
  if(a>=0xa00000&&a<0xc00000)return this.ciaWrite(a,v,!(a&1));
  if(a>=0xc00000&&a<0xe00000&&!(a>=0xdc0000&&a<0xdf0000)){this.slotWait();this.regWrite(a&0x1fe,v<<8|v);return;}
  if(this.g3p&&a>=0xe80000&&a<0xf00000){this.sync();this.cardWrite(a,v,1);}
 }
 // --- CIAs and what hangs on them
 eSync(){const c=this.cpu;c.cycles+=6+(10-c.cycles%10)%10;this.sync();this.ciaSync();}
 ciaSync(){const e=Math.floor(this.cpu.cycles/10),n=e-this.eFrac;if(n>0){this.eFrac=e;this.ciaa.tick(n);this.ciab.tick(n);}}
 ciaRead(a,high){ // CIA B on the high byte (A12=0 is CIA A low, A13=0 CIA B high)
  const r=a>>8&15;if(high){if(a&0x2000)return 0xff;this.eSync();const c=this.ciab;
   if(r===0)return c.pra&c.ddra|0xff&~c.ddra;if(r===1)return c.prb;return c.read(r);}
  if(a&0x1000)return 0xff;this.eSync();const c=this.ciaa;
  if(r===0){
   let v=0xc3;if(this.fire[0])v&=~0x40;if(this.fire[1])v&=~0x80;v|=0x3c;const b=this.ciab.prb;
   for(const d of this.drives)if(d.connected&&!(b>>(3+d.id)&1)){
    if(d.changed)v&=~4;if(!d.writable||!d.adf)v&=~8;if(d.cyl===0)v&=~16;if(d.motor?d.adf&&this.cck-d.spin>900000:d.id>0)v&=~32;
   }
   return v&~c.ddra|c.pra&c.ddra;
  }
  if(r===1)return 0xff;
  return c.read(r);
 }
 ciaWrite(a,v,high){
  const r=a>>8&15;
  if(high){if(a&0x2000)return;this.eSync();if(r===1)this.driveControl(v);this.ciab.write(r,v);return;}
  if(a&0x1000)return;this.eSync();const c=this.ciaa;
  if(r===14&&(c.cra^v)&0x40){if(!(v&0x40)&&this.keyBusy){this.keyBusy=false;this.keyWait=Math.max(this.keyWait,4000);}}
  c.write(r,v);
  if(r===0||r===2){this.overlay=!!(c.pra&1|~c.ddra&1);this.led=!(c.pra&2)&&!!(c.ddra&2);}
 }
 driveControl(v){
  const old=this.prbOld;this.prbOld=v;
  for(const d of this.drives){if(!d.connected)continue;
   const sel=!(v>>(3+d.id)&1),was=!(old>>(3+d.id)&1);
   if(sel&&!was){const on=!(v&0x80);if(on!==d.motor){d.motor=on;d.spin=this.cck;if(this.onFloppy)this.onFloppy(on?'motor-on':'motor-off',d.id);}}
   if(sel&&was&&v&1&&!(old&1)){
    const inward=!(v&2),from=d.cyl;d.cyl=Math.max(0,Math.min(82,d.cyl+(inward?1:-1)));if(d.adf)d.changed=false;
    if(this.onFloppy)this.onFloppy('step',d.id,d.cyl,from===d.cyl);
   }
  }
 }
 key(raw,down){this.keys.push(((raw<<1|(down?0:1))&255));}
 keyTick(cycles){
  if(this.keyBusy){this.keyWait-=cycles;if(this.keyWait<-1000000)this.keyBusy=false;return;}
  if(!this.keys.length)return;this.keyWait-=cycles;if(this.keyWait>0)return;
  const k=this.keys.shift(),code=k===0xfd||k===0xfe?(k<<1|k>>7)&255:k;this.ciaa.sdr=~code&255;this.ciaa.raise(8);this.keyBusy=true;this.keyWait=20000;
 }
 mouseMove(dx,dy){this.mouse[0]=this.mouse[0]+dx&255;this.mouse[1]=this.mouse[1]+dy&255;}
 joystick(port,bits,fire2){ // bits: 1 up, 2 down, 4 left, 8 right, 128 fire
  const u=bits&1,d=bits>>1&1,l=bits>>2&1,r=bits>>3&1,v=(l<<1|l^u)<<8|r<<1|r^d;if(port===1)this.joy=v;else this.joy0=v;this.fire[port]=!!(bits&128);this.right[port]=!!fire2;
 }
 // --- custom registers
 regRead(r){
  switch(r){
   case 0x002:return this.dmacon&0x7ff|(this.b.busy?0x4000:0)|(this.b.zero?0x2000:0);
   case 0x004:return (this.long?0x8000:0)|this.v>>8&1;
   case 0x006:return (this.v&255)<<8|this.h&255;
   case 0x00a:return this.joy0||this.mouse[1]<<8|this.mouse[0];case 0x00c:return this.joy;
   case 0x00e:{const v=this.clx;this.clx=0;return v|0x8000;}
   case 0x010:return this.adkcon;
   case 0x016:{let v=0xff00;if(this.right[0])v&=~0x400;if(this.right[1])v&=~0x4000;return v&~1;}
   case 0x018:return 0x3000|(this.intreq&0x800?0x4000:0);
   case 0x01a:{const d=this.dsk,v=(d.fresh?0x8000:0)|(d.dma&&this.dmacon&0x210?0x4000:0)|(d.len&0x4000?0x2000:0)|(d.match?0x1000:0)|d.data&255;d.fresh=false;return v;}
   case 0x01c:return this.intena;case 0x01e:return this.intreq;
  }
  return 0xffff;
 }
 set(old,v){return v&0x8000?old|v&0x7fff:old&~v;}
 regWrite(r,v){
  if(r>=0x180&&r<0x1c0){this.draw();const i=(r-0x180)>>1;v&=0xfff;this.rgb[i]=v;this.colours[i]=rgb12(v);this.colours[i+32]=rgb12(v>>1&0x777);return;}
  if(r>=0x120&&r<0x140){const n=(r-0x120)>>2;this.spt[n]=r&2?this.spt[n]&0xff0000|v&0xfffe:this.spt[n]&0xffff|(v&7)<<16;return;}
  if(r>=0x140&&r<0x180){
   const n=(r-0x140)>>3;this.draw();
   switch(r&6){case 0:this.spos[n]=v;break;case 2:this.sctl[n]=v;this.armed[n]=0;break;case 4:this.sda[n]=v;this.armed[n]=1;break;default:this.sdb[n]=v;}return;
  }
  if(r>=0x0e0&&r<0x0f8){const n=(r-0x0e0)>>2;this.bpl[n]=r&2?this.bpl[n]&0xff0000|v&0xfffe:this.bpl[n]&0xffff|(v&7)<<16;return;}
  if(r>=0x0a0&&r<0x0e0)return this.audioWrite((r-0x0a0)>>4,r&15,v);
  const b=this.b,d=this.dsk;
  if(r>=0x040&&r<0x076&&b.busy)this.blitFinish();
  switch(r){
   case 0x020:d.pt=d.pt&0xffff|(v&7)<<16;return;case 0x022:d.pt=d.pt&0xff0000|v&0xfffe;return;
   case 0x024:return this.diskLength(v);case 0x026:d.out.push(v);return;
   case 0x02a:this.long=!!(v&0x8000);return;case 0x02e:this.copcon=v&2;return;
   case 0x030:this.serial=(this.serial+String.fromCharCode(v&127)).slice(-20000);this.serWait=1;this.request(0);return;
   case 0x034:return;case 0x036:this.mouse=[v&255,v>>8];return;
   case 0x040:b.con0=v;return;case 0x042:b.con1=v;return;case 0x044:b.afwm=v;return;case 0x046:b.alwm=v;return;
   case 0x048:b.pt[2]=b.pt[2]&0xffff|(v&7)<<16;return;case 0x04a:b.pt[2]=b.pt[2]&0xff0000|v&0xfffe;return;
   case 0x04c:b.pt[1]=b.pt[1]&0xffff|(v&7)<<16;return;case 0x04e:b.pt[1]=b.pt[1]&0xff0000|v&0xfffe;return;
   case 0x050:b.pt[0]=b.pt[0]&0xffff|(v&7)<<16;return;case 0x052:b.pt[0]=b.pt[0]&0xff0000|v&0xfffe;return;
   case 0x054:b.pt[3]=b.pt[3]&0xffff|(v&7)<<16;return;case 0x056:b.pt[3]=b.pt[3]&0xff0000|v&0xfffe;return;
   case 0x058:return this.blitStart(v);
   case 0x060:b.mod[2]=s16(v&0xfffe);return;case 0x062:b.mod[1]=s16(v&0xfffe);return;case 0x064:b.mod[0]=s16(v&0xfffe);return;case 0x066:b.mod[3]=s16(v&0xfffe);return;
   case 0x070:b.dat[2]=v;return;
   case 0x072:{b.dat[1]=v;const n=b.con1>>12;b.bhold=b.con1&2?(v<<16|b.bold)>>>16-n&0xffff:(b.bold<<16|v)>>>n&0xffff;b.bold=v;return;}
   case 0x074:b.dat[0]=v;return;
   case 0x07e:d.sync=v;return;
   case 0x080:this.cop[0]=this.cop[0]&0xffff|(v&7)<<16;return;case 0x082:this.cop[0]=this.cop[0]&0xff0000|v&0xfffe;return;
   case 0x084:this.cop[1]=this.cop[1]&0xffff|(v&7)<<16;return;case 0x086:this.cop[1]=this.cop[1]&0xff0000|v&0xfffe;return;
   case 0x088:this.copPC=this.cop[0];this.copState=1;return;case 0x08a:this.copPC=this.cop[1];this.copState=1;return;
   case 0x08e:this.draw();this.diwstrt=v;return;case 0x090:this.draw();this.diwstop=v;return;
   case 0x092:this.ddfstrt=v&0xfc;return;case 0x094:this.ddfstop=v&0xfc;return;
   case 0x096:{const old=this.dmacon;this.dmacon=this.set(old,v)&0x7ff;this.audioDma(old);return;}
   case 0x098:this.clxcon=v;return;
   case 0x09a:this.intena=this.set(this.intena,v);this.updateIrq();return;
   case 0x09c:this.intreq=this.set(this.intreq,v)&0x3fff;if(!(v&0x8000)){if(v&8&&this.ciaa.icr&0x80)this.intreq|=8;if(v&0x2000&&this.ciab.icr&0x80)this.intreq|=0x2000;}this.updateIrq();return;
   case 0x09e:this.adkcon=this.set(this.adkcon,v);return;
   case 0x100:case 0x102:case 0x104:this.draw();this.bplcon[(r-0x100)>>1]=v;return;
   case 0x108:this.mod[0]=s16(v&0xfffe);return;case 0x10a:this.mod[1]=s16(v&0xfffe);return;
  }
  if(r>=0x110&&r<0x11c){this.bpldat[(r-0x110)>>1]=v;if(r===0x110)this.loadPlanes();}
 }
 // --- one colour clock. Returns true when the bus was taken.
 step(){
  const h=this.h,dma=this.dmacon,on=dma&0x200;let used=false;
  if(this.fetching){
   const hires=this.bplcon[0]&0x8000,k=this.unit&7,n=Math.min(6,this.bplcon[0]>>12&7),p=hires?SLOT_HIRES[k]:SLOT_LORES[k];
   if(p&&p<=n&&(!hires||p<=4)&&on&&dma&0x100){
    const a=this.bpl[p-1]&0x7fffe;this.bpldat[p-1]=this.chip[a]<<8|this.chip[a+1];this.bpl[p-1]=this.bpl[p-1]+2+(this.lastUnit&&(!hires||k>3)?this.mod[p-1&1]:0)&0x7fffe;used=true;
    if(p===1)this.loadPlanes();
   }
   if(++this.unit===8){this.unit=0;if(this.lastUnit)this.fetching=0;else if(this.stopAt<=h+1)this.lastUnit=true;}
  }else if(h===this.ddfNow&&this.vOn&&on&&dma&0x100&&this.bplcon[0]&0x7000){
   this.fetching=1;this.unit=0;this.stopAt=Math.min(0xd8,this.ddfstop);this.lastUnit=this.stopAt<=h;return this.step();
  }
  if(!used&&h<0x36&&h&1){
   if(h>=0x15){if(on&&dma&0x20)used=this.spriteDma(h-0x15>>2,h&2);}
   else if(h<7)used=true;
   else if(h<0xd)used=this.dsk.dma&&!!(dma&0x10);
   else used=!!(dma>>(h-0xd>>1)&1);
  }
  if(!(h&1)&&this.copState&&on&&dma&0x80){if(this.copState===3)this.copperWait();else if(!used&&h<0xe2)used=this.copperStep();}
  if(this.dmaCard&&!used)used=this.cardDma();
  const b=this.b;if(b.busy&&!used&&on&&dma&0x40&&!this.cpuWants){used=true;if(--b.wait<=0){b.wait=b.cost;if(b.line)this.blitLine();else this.blitWord();}}
  this.cck++;
  if(++this.h===LINE)this.endLine();
  return used;
 }
 // --- copper
 copperStep(){
  const a=this.copPC&0x7fffe,w=this.chip[a]<<8|this.chip[a+1];this.copPC=a+2;
  if(this.copState===4){this.copState=1;return true;}
  if(this.copState===1){this.cop1=w;this.copState=2;return true;}
  this.copState=1;const one=this.cop1;
  if(!(one&1)){
   const r=one&0x1fe;if(r<(this.copcon?0x40:0x80)){this.copState=0;return true;}
   if(this.copSkip)this.copSkip=false;else this.regWrite(r,w);return true;
  }
  this.cop2=w;
  if(w&1){this.copSkip=this.copperReached();return true;}
  this.copSkip=false;this.copState=3;return true;
 }
 copperReached(){const m=this.cop2&0x7ffe|0x8000,now=(this.v&255)<<8|this.h&0xfe;return (now&m)>=(this.cop1&0xfffe&m)&&!!(this.cop2&0x8000||!this.b.busy);}
 copperWait(){if(this.copperReached())this.copState=1;}
 // --- sprites
 spriteDma(n,second){
  const s=this.sdma[n];if(!s)return false;
  const a=this.spt[n]&0x7fffe,w=this.chip[a]<<8|this.chip[a+1];this.spt[n]=a+2;this.draw();
  if(s===2){if(second){this.sctl[n]=w;this.armed[n]=0;this.sdma[n]=0;}else this.spos[n]=w;}
  else if(second)this.sdb[n]=w;else{this.sda[n]=w;this.armed[n]=1;}
  return true;
 }
 spriteLine(){ // decide what sprite DMA does on the new line
  for(let n=0;n<8;n++){
   const c=this.sctl[n],start=this.spos[n]>>8|(c&4)<<6,stop=c>>8|(c&2)<<7;
   if(this.v===25){this.sdma[n]=2;continue;}
   if(this.v<25){this.sdma[n]=0;continue;}
   if(this.v===stop)this.sdma[n]=2;else if(this.v===start)this.sdma[n]=1;else if(this.sdma[n]===2)this.sdma[n]=0;
  }
 }
 // --- Denise: planes land in a line buffer, colours are resolved up to the beam whenever a register changes
 loadPlanes(){
  const con=this.bplcon[0],hires=!!(con&0x8000),n=Math.min(6,con>>12&7),x0=this.h*2+3,d=this.bpldat;if(!n)return;
  for(let pf=0;pf<2;pf++){
   const delay=(this.bplcon[1]>>pf*4&15)&(hires?7:15),x=x0+((delay-(x0-1))&(hires?7:15)),out=pf?this.pfB:this.pfA;let o=x*2;
   const p0=n>pf?d[pf]:0,p1=n>pf+2?d[pf+2]:0,p2=n>pf+4?d[pf+4]:0;
   if(hires)for(let b=15;b>=0;b--,o++)out[o]=((p0>>b&1)|(p1>>b&1)<<2)<<pf;
   else for(let b=15;b>=0;b--,o+=2)out[o]=out[o+1]=((p0>>b&1)|(p1>>b&1)<<2|(p2>>b&1)<<4)<<pf;
  }
 }
 draw(end=this.h*2+1){
  const from0=this.drawnTo;this.paint(end);if(this.bplcon[0]&4||this.drawnTo===from0)return; // without interlace both rows get the line
  const y=this.v-V0,x=Math.max(0,from0-X0)*2,z=Math.min(WIDTH,(end-X0)*2),o=y*2*WIDTH;if(y>=0&&y<HEIGHT/2&&z>x)this.pixels.copyWithin(o+WIDTH+x,o+x,o+z);
 }
 paint(end){
  const x0=this.drawnTo;if(end<=x0)return;this.drawnTo=end;const y=this.v-V0;if(y<0||y>=HEIGHT/2)return;
  for(let n=7;n>=0;n--)if(this.armed[n]){const hs=(this.spos[n]&255)*2+(this.sctl[n]&1)+1;if(hs>=x0&&hs<end)this.spriteShift(n,hs);}
  const con=this.bplcon[0],laced=con&4,row=laced?y*2+(this.long?0:1):y*2,o0=row*WIDTH-X0*2,pix=this.pixels,col=this.colours,from=Math.max(x0,X0),to=Math.min(end,X0+WIDTH/2);if(to<=from)return;
  const hs=this.diwstrt&255,he=this.diwstop&255|256,shown=this.vOn;let a=from*2;const z=to*2;
  const fill=(p,q)=>{const c=col[0];if(this.sprites){for(;p<q;p++)pix[o0+p]=c;}else pix.fill(c,o0+p,o0+q);};
  if(!shown){fill(a,z);return;}
  const l=Math.max(a,Math.min(z,hs*2)),r=Math.max(l,Math.min(z,he*2));if(a<l)fill(a,l);if(r<z)fill(r,z);
  const A=this.pfA,B=this.pfB,planes=con>>12&7,dual=con&0x400,ham=con&0x800&&planes>=5&&!(con&0x8000);
  if(ham){
   let c=this.ham;if(l<=hs*2)c=this.rgb[0];
   for(let x=l;x<r;x+=2){const v=A[x]|B[x],k=v>>4,q=v&15;c=k===0?this.rgb[q]:k===1?c&0xff0|q:k===2?c&0x0ff|q<<8:c&0xf0f|q<<4;let out=rgb12(c);const s=this.sprites?this.spritePixel(x>>1,v,0):-1;if(s>=0)out=col[s];pix[o0+x]=pix[o0+x+1]=out;}
   this.ham=c;
  }else if(dual){
   const two=this.bplcon[2]&0x40;
   for(let x=l;x<r;x++){
    const v=A[x]|B[x],p1=v&1|v>>1&2|v>>2&4,p2=v>>1&1|v>>2&2|v>>3&4;let c=two?(p2?p2+8:p1):(p1?p1:p2?p2+8:0);
    if(this.sprites){const s=this.spritePixel(x>>1,p1,p2,true);if(s>=0)c=s;}pix[o0+x]=col[c];
   }
  }else if(this.sprites)for(let x=l;x<r;x++){const v=A[x]|B[x],s=this.spritePixel(x>>1,v,0);pix[o0+x]=col[s>=0?s:v];}
  else for(let x=l;x<r;x++)pix[o0+x]=col[A[x]|B[x]];
 }
 spriteShift(n,x){
  const a=this.sda[n],b=this.sdb[n],sh=n*2,out=this.sprLine;if(!(a|b))return;this.sprites=true;
  for(let i=15;i>=0;i--,x++){const v=a>>i&1|(b>>i&1)<<1;if(v)out[x]=out[x]&~(3<<sh)|v<<sh;}
 }
 spritePixel(x,v,p2,dual){
  const s=this.sprLine[x];if(!s)return -1;
  let group=0;while(!(s>>group*4&15))group++;
  const bits=s>>group*4&15,attached=this.sctl[group*2+1]&0x80;
  // collisions: sprite groups with playfields and with each other
  if(v|p2){const odd=dual?v:v&21,even=dual?p2:v&42;if(odd)this.clx|=1<<1+group;if(even)this.clx|=1<<5+group;}
  for(let g=group+1;g<4;g++)if(s>>g*4&15)this.clx|=1<<(group===0?8+g:group===1?10+g:14);
  const con=this.bplcon[2],f1=con&7,f2=con>>3&7;
  if(dual){const front=con&0x40?(p2?f2:v?f1:9):(v?f1:p2?f2:9);if((v||p2)&&group>=front)return -1;}
  else if(v&&group>=f2)return -1;
  return attached?16+bits:bits&3?16+group*4+(bits&3):16+group*4+(bits>>2);
 }
 endLine(){
  this.draw(LINE*2+16);
  if(this.g3p&&this.g3p.active){this.g3p.sync(this.cck);this.cardCheck();}
  this.h=0;this.drawnTo=0;this.pfA.fill(0);this.pfB.fill(0);if(this.sprites){this.sprLine.fill(0);this.sprites=false;}this.fetching=0;this.ham=this.rgb[0];
  this.ciab.todTick();this.ciaSync();this.diskLine();this.audioLine();this.keyTick(LINE*2);
  if(this.serWait){this.serWait=0;}
  const lines=this.long?313:312;
  if(++this.v>=lines){
   this.v=0;this.frames++;if(this.bplcon[0]&4)this.long=!this.long;else this.long=true;this.ciaa.todTick();this.request(5);this.vOn=false;
   if(this.dmacon&0x80||true){this.copPC=this.cop[0];this.copState=1;this.copSkip=false;}
  }
  const vs=this.diwstrt>>8,ve=this.diwstop>>8|(this.diwstop&0x8000?0:256);if(this.v===vs)this.vOn=true;if(this.v===ve)this.vOn=false;
  this.ddfNow=Math.max(0x18,this.ddfstrt);this.spriteLine();
 }
 // --- blitter
 blitStart(v){
  const b=this.b;b.h=v>>6||1024;b.w=v&63||64;b.x=0;b.zero=true;b.busy=true;b.line=!!(b.con1&1);b.aold=0;b.carry=b.con1>>2&1;b.wait=b.cost=b.line?4:BLIT_CYCLES[b.con0>>8&15];b.wait+=2;
  if(b.line){b.ash=b.con0>>12;b.sign=!!(b.con1&0x40);b.dot=false;const n=b.con1>>12,t=b.dat[1];b.tex=(t>>>n|t<<16-n)&0xffff;b.first=true;}else{b.bold=0;}
 }
 blitFinish(){const b=this.b;while(b.busy){if(b.line)this.blitLine();else this.blitWord();}}
 blitDone(){this.b.busy=false;this.request(6);}
 cw(a){a&=0x7fffe;return this.chip[a]<<8|this.chip[a+1];}
 blitWord(){
  const b=this.b,c0=b.con0,desc=b.con1&2,st=desc?-2:2;
  if(c0&0x800){b.dat[0]=this.cw(b.pt[0]);b.pt[0]+=st;}
  if(c0&0x400){b.dat[1]=this.cw(b.pt[1]);b.pt[1]+=st;const n=b.con1>>12,v=b.dat[1];b.bhold=desc?(v<<16|b.bold)>>>16-n&0xffff:(b.bold<<16|v)>>>n&0xffff;b.bold=v;}
  if(c0&0x200){b.dat[2]=this.cw(b.pt[2]);b.pt[2]+=st;}
  let a=b.dat[0];if(b.x===0)a&=b.afwm;if(b.x===b.w-1)a&=b.alwm;const n=c0>>12,ah=desc?(a<<16|b.aold)>>>16-n&0xffff:(b.aold<<16|a)>>>n&0xffff;b.aold=a;
  let d=minterm(c0&255,ah,b.bhold|0,b.dat[2]);
  if(b.con1&0x18){let f=b.carry,r=0;const xor=b.con1&0x10;for(let i=0;i<16;i++){const bit=d>>i&1;if(xor){f^=bit;r|=f<<i;}else{r|=(f|bit)<<i;f^=bit;}}b.carry=f;d=r;}
  if(d)b.zero=false;
  if(c0&0x100){const p=b.pt[3]&0x7fffe;this.chip[p]=d>>8;this.chip[p+1]=d;b.pt[3]+=st;}
  if(++b.x===b.w){
   b.x=0;b.carry=b.con1>>2&1;for(let k=0;k<4;k++)if(c0>>(11-k)&1)b.pt[k]+=desc?-b.mod[k]:b.mod[k];
   if(--b.h===0){for(let k=0;k<4;k++)b.pt[k]&=0x7fffe;this.blitDone();}
  }
 }
 blitLine(){
  const b=this.b,c1=b.con1;let c=b.con0&0x200?this.cw(b.pt[2]):b.dat[2];let a=(b.dat[0]&b.afwm)>>>b.ash;if(c1&2&&b.dot)a=0;b.dot=true;
  const d=minterm(b.con0&255,a,b.tex&1?0xffff:0,c);b.tex=(b.tex<<1|b.tex>>15)&0xffff;if(d)b.zero=false;
  const at=(b.first?b.pt[3]:b.pt[2])&0x7fffe;b.first=false;
  const x=k=>{if(k>0){if(++b.ash===16){b.ash=0;b.pt[2]+=2;}}else if(--b.ash<0){b.ash=15;b.pt[2]-=2;}},y=k=>{b.pt[2]+=k*b.mod[2];b.dot=false;};
  if(!b.sign){if(c1&0x10)y(c1&8?-1:1);else x(c1&8?-1:1);}
  if(b.con0&0x800)b.pt[0]=b.pt[0]&~0xffff|(b.pt[0]+(b.sign?b.mod[1]:b.mod[0])&0xffff);
  if(c1&0x10)x(c1&4?-1:1);else y(c1&4?-1:1);
  b.sign=s16(b.pt[0])<0;
  if(b.con0&0x200){this.chip[at]=d>>8;this.chip[at+1]=d;}
  if(--b.h===0){b.pt[3]=b.pt[2];this.blitDone();}
 }
 // --- Paula: sound
 audioWrite(n,r,v){
  const a=this.aud[n];
  switch(r){case 0:a.lc=a.lc&0xffff|(v&7)<<16;break;case 2:a.lc=a.lc&0xff0000|v&0xfffe;break;case 4:a.len=v;break;case 6:a.per=v;break;case 8:a.vol=Math.min(64,v&127);break;
   case 10:a.dat=v;if(!(this.dmacon>>n&1&&this.dmacon&0x200)&&!a.on){a.on=true;a.manual=true;a.word=v;a.half=false;a.count=a.per||65536;a.out=v>>8<<24>>24;this.request(7+n);}else a.fresh=true;}
 }
 audioDma(old){
  const now=this.dmacon&0x200?this.dmacon&15:0,was=old&0x200?old&15:0;
  for(let n=0;n<4;n++){const a=this.aud[n];
   if(now>>n&1&&!(was>>n&1)){a.on=true;a.manual=false;a.ptr=a.lc;a.left=a.len||65536;a.count=0;a.half=true;this.request(7+n);}
   else if(!(now>>n&1)&&was>>n&1){a.on=false;a.out=0;}
  }
 }
 audioNext(n){
  const a=this.aud[n];
  if(!a.half){a.half=true;a.out=a.word<<24>>24;return;}
  a.half=false;
  if(a.manual){if(!a.fresh){a.on=false;return;}a.fresh=false;a.word=a.dat;this.request(7+n);}
  else{a.word=this.cw(a.ptr);a.ptr+=2;if(--a.left===0){a.ptr=a.lc;a.left=a.len||65536;this.request(7+n);}}
  a.out=a.word>>8<<24>>24;
  const adk=this.adkcon;if(n<3){if(adk>>n&1)this.aud[n+1].vol=Math.min(64,a.word&127);if(adk>>4+n&1)this.aud[n+1].per=a.word;}
 }
 audioLine(){
  const step=CCK_HZ/this.sampleRate;
  while(this.audioAt+step<=this.cck){
   this.audioAt+=step;let l=0,r=0;
   for(let n=0;n<4;n++){const a=this.aud[n];if(!a.on)continue;
    let left=step,sum=0,guard=0;const attached=this.adkcon>>n&0x11;
    while(left>0){if(a.count<=0){this.audioNext(n);if(!a.on)break;a.count+=Math.max(this.dmacon>>n&1?113:16,a.per||65536);if(++guard>8)break;}const t=Math.min(left,a.count);sum+=a.out*t;a.count-=t;left-=t;}
    if(!attached){const s=sum/step*a.vol/8192;if(n===0||n===3)l+=s;else r+=s;}
   }
   if(this.audioLen<this.audioL.length){this.audioL[this.audioLen]=l/2;this.audioR[this.audioLen++]=r/2;}
  }
 }
 takeAudio(){const n=this.audioLen;this.audioLen=0;return [this.audioL.slice(0,n),this.audioR.slice(0,n)];}
 // --- Paula: disk. One MFM word takes 32 us, about 113.5 colour clocks.
 selected(){const b=this.ciab.prb;return this.drives.find(d=>!(b>>(3+d.id)&1)&&d.motor)||null;}
 diskLength(v){
  const d=this.dsk;
  if(v&0x8000&&d.len&0x8000){d.dma=(v&0x3fff)>0;d.write=!!(v&0x4000);d.left=v&0x3fff;d.synced=!(this.adkcon&0x400);d.out=[];if(!d.dma&&!d.write)this.request(1);}
  else if(!(v&0x8000)){if(d.dma&&d.write)this.diskStore();d.dma=false;}
  d.len=v;
 }
 diskLine(){
  const d=this.dsk;d.wait+=LINE;const drive=this.selected();
  while(d.wait>=113.5){
   d.wait-=113.5;if(!drive||!drive.adf&&!d.write)continue;
   const side=this.ciab.prb&4?0:1,track=drive.track(side);if(++drive.pos>=TRACK_WORDS){drive.pos=0;this.ciab.raise(16);}
   const active=d.dma&&this.dmacon&0x200&&this.dmacon&0x10;
   if(d.write&&active){const a=d.pt&0x7fffe;d.out.push(this.chip[a]<<8|this.chip[a+1]);d.pt=a+2;if(--d.left===0){this.diskStore();d.dma=false;this.request(1);}continue;}
   const w=track[drive.pos];d.data=w;d.fresh=true;d.match=w===d.sync;
   if(d.match){this.request(12);if(active&&!d.synced){d.synced=true;continue;}}
   if(active&&d.synced){const a=d.pt&0x7fffe;this.chip[a]=w>>8;this.chip[a+1]=w;d.pt=a+2;if(--d.left===0){d.dma=false;this.request(1);}}
  }
 }
 diskStore(){
  const d=this.dsk,drive=this.selected(),words=d.out;d.out=[];if(!drive||!drive.adf||!drive.writable||!words.length)return;
  const t=drive.cyl*2+(this.ciab.prb&4?0:1);if(t<160&&decodeTrack(Uint16Array.from(words),drive.adf,t)){drive.dirty=true;drive.cache.delete(t);}
 }
 insert(n,adf,name){this.drives[n].insert(adf,name);if(this.onFloppy)this.onFloppy(adf?'insert':'eject',n);}
 runFrame(){
  const cpu=this.cpu,f=this.frames;
  while(this.frames===f){
   if(cpu.stopped&&cpu.irq<=cpu.mask||cpu.halted){cpu.cycles+=8;}else cpu.step();
   this.sync();
  }
 }
}
function rgb12(v){return (0xff000000|(v&15)*17<<16|(v>>4&15)*17<<8|(v>>8&15)*17)>>>0;}
function minterm(f,a,b,c){
 if(f===0xf0)return a;if(f===0xca)return (a&b|~a&c)&0xffff;
 let r=0;if(f&128)r|=a&b&c;if(f&64)r|=a&b&~c;if(f&32)r|=a&~b&c;if(f&16)r|=a&~b&~c;if(f&8)r|=~a&b&c;if(f&4)r|=~a&b&~c;if(f&2)r|=~a&~b&c;if(f&1)r|=~(a|b|c);return r&0xffff;
}
const api={AmigaMachine,CIA,mfmTrack,decodeTrack,CPU_HZ,CCK_HZ};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDAmiga=api;
})(typeof window!=='undefined'?window:globalThis);
