'use strict';
/* Celý stroj: skutečný FreeDOS, všechna dema ve všech sestavách, časovač, klávesnice, zvuk. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const PC=path.join(__dirname,'..'),{PCMachine}=require('../PC-Machine.js');
const floppy=new Uint8Array(Buffer.from(fs.readFileSync(path.join(PC,'PC-EmbeddedAssets.js'),'utf8').match(/freedos720kDebug:"([^"]+)"/)[1],'base64'));
const CONFIGS={xtHerc:['xt',{videoAdapter:'hercules'}],xtCga:['xt',{videoAdapter:'cga'}],atHerc:['at',{videoAdapter:'hercules'}],atCga:['at',{videoAdapter:'cga'}],atVga:['at',{videoAdapter:'vga'}],atFpu:['at',{videoAdapter:'vga',fpuEnabled:true}]};
const lines=m=>{const out=[];for(let r=0;r<25;r++){let s='';for(let c=0;c<m.video.textCols;c++){const x=m.video.readCell(r,c);s+=x&&x.char>=32?String.fromCharCode(x.char):' ';}if(s.trim())out.push(s.trimEnd());}return out;};
const atPrompt=m=>!m.video.isGraphics&&/^A:\\>$/.test(lines(m).pop()||'');
function until(m,done,seconds,label){const end=m.cpu.ticks+seconds*m.cpuHz;let r,idle=0;do{r=m.run(20000);if(done(r))return;assert.ok(!r.halted,label+': CPU HLT');if(!r.executed||(m.waitingForKey&&++idle>300))break;}while(m.cpu.ticks<end);assert.fail(label+': nedoběhlo\n'+(m.video.isGraphics?'[grafika]':lines(m).slice(-4).join('\n')));}
function boot(name){const [p,o]=CONFIGS[name],m=new PCMachine(p,o);m.mountDisk(0,floppy.slice(),'a.img');m.bootFloppy(0);until(m,()=>atPrompt(m),20,name+' boot');return m;}
function type(m,s){for(const k of [...[...s].map(c=>c.charCodeAt(0)),0x1c0d]){for(let i=0;!m.queueBIOSKey(k);i++){assert.ok(i<50,'fronta kláves se nevyprazdňuje');m.run(20000);}}}
const colors=m=>{const [w,h]=m.video.dimensions,s=new Set();for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)s.add(m.video.getPixel(x,y));return s.size;};
// Loads a raw program at 0000:2000 on a machine without DOS.
function bare(bytes,profile='xt',opts={videoAdapter:'cga'}){const m=new PCMachine(profile,opts),c=m.cpu;c.loadSegment(1,0);c.loadSegment(3,0);c.loadSegment(2,0);c.loadSegment(0,0);c.ip=0x2000;c.r[4]=0x7000;m.ram.set(bytes,0x2000);return m;}

const OK={HGCFRAC:['xtHerc','atHerc'],CGAFRAC:['xtCga','atCga','atVga','atFpu'],VGA12:['atVga','atFpu'],VGA13:['atVga','atFpu'],MANDEL:['atFpu']};
const MIN={HGCFRAC:2,CGAFRAC:3,VGA12:12,VGA13:40,MANDEL:8};
for(const config of Object.keys(CONFIGS))test(`${config}: každé demo kreslí a vrátí se do DOSu, nebo řekne, co potřebuje`,()=>{
 for(const demo of Object.keys(OK)){
  const m=boot(config);type(m,demo);
  if(OK[demo].includes(config)){
   until(m,r=>r.waitingForKey&&m.video.isGraphics,15,demo);
   assert.ok(colors(m)>=MIN[demo],`${demo}: jen ${colors(m)} barev`);
   m.queueBIOSKey(0x3920);until(m,()=>atPrompt(m),5,demo+' návrat');
  }else{
   until(m,()=>atPrompt(m)&&lines(m).some(l=>l.startsWith(demo+':')),5,demo+' hláška');
   assert.match(lines(m).join('\n'),/needs|enable/);
  }
 }
});
test('TUNE hraje na XT i AT stejně dlouho, slyšitelně a začíná tónem C4',()=>{
 for(const config of ['xtHerc','atVga']){
  const m=boot(config);m.audio.setCapture(true);type(m,'TUNE');const pcm=[],from=m.cpu.ticks;
  until(m,()=>{for(const v of m.audio.takePCM())pcm.push(v);return atPrompt(m)&&lines(m).slice(-2)[0].endsWith('TUNE');},12,'TUNE');
  const seconds=(m.cpu.ticks-from)/m.cpuHz;assert.ok(seconds>4.3&&seconds<5.2,config+' trvá '+seconds);
  assert.ok(pcm.reduce((a,v)=>Math.max(a,Math.abs(v)),0)>0.1,'příliš tiché');
  const start=pcm.findIndex(v=>Math.abs(v)>0.05),part=pcm.slice(start+1000,start+1000+8820); // 0,4 s
  const power=f=>{let a=0,b=0;part.forEach((v,i)=>{a+=v*Math.cos(2*Math.PI*f*i/22050);b+=v*Math.sin(2*Math.PI*f*i/22050);});return Math.hypot(a,b);};
  let best=0;for(let f=150;f<800;f+=2)if(power(f)>power(best||150))best=f;
  assert.ok(Math.abs(best-262)<8,config+' první tón '+best+' Hz');
 }
});
test('hodiny BIOSu běží 18,2 Hz na XT i AT',()=>{
 for(const [p,hz] of [['xt',4770000],['at',12000000]]){
  const m=bare([0xfb,0xeb,0xfe],p); // STI; JMP $
  m.run(hz/4*2);const n=m.bios.get32(0x46c);assert.ok(n>=36&&n<=37,p+': '+n+' tiků za 2 s');
 }
});
test('PIT přeprogramovaný na 1 kHz volá vlastní INT 08h',()=>{
 // CLI; [8*4]=0:2100; PIT0=1193; STI; JMP $   |  2100: INC word [500]; MOV AL,20; OUT 20,AL; IRET
 const m=bare([0xfa,0xc7,6,0x20,0,0,0x21,0xc7,6,0x22,0,0,0,0xb0,0x36,0xe6,0x43,0xb0,0xa9,0xe6,0x40,0xb0,4,0xe6,0x40,0xfb,0xeb,0xfe]);
 m.ram.set([0xff,6,0,5,0xb0,0x20,0xe6,0x20,0xcf],0x2100);m.run(4770000/4);
 const n=m.read16Physical(0x500);assert.ok(n>950&&n<1010,n+' přerušení za sekundu');
});
test('INT 1Ch hook běží i při čekání na klávesu',()=>{
 // [1C*4]=0:2100; STI; MOV AH,0; INT 16h; MOV [502],AX; CLI; HLT
 const m=bare([0xc7,6,0x70,0,0,0x21,0xc7,6,0x72,0,0,0,0xfb,0xb4,0,0xcd,0x16,0xa3,2,5,0xfa,0xf4]);
 m.ram.set([0xff,6,0,5,0xcf],0x2100);
 for(let i=0;i<60;i++)assert.ok(m.run(20000).waitingForKey);
 assert.ok(m.read16Physical(0x500)>=17);m.queueBIOSKey(0x1e61);assert.ok(m.run(5000).halted);assert.equal(m.read16Physical(0x502),0x1e61);
});
test('HLT s povoleným přerušením čeká na tik, se zakázaným stroj zastaví',()=>{
 const m=bare([0xfb,0xb9,5,0,0xf4,0xe2,0xfd,0xc7,6,0,5,0x34,0x12,0xfa,0xf4]); // STI; CX=5; HLT; LOOP; [500]=1234; CLI; HLT
 const r=m.run(500000);assert.ok(r.halted);assert.equal(m.read16Physical(0x500),0x1234);
 const s=m.cpu.ticks/m.cpuHz;assert.ok(s>0.2&&s<0.3,'5 tiků = 0,27 s, naměřeno '+s);
});
test('vlastní INT 09h dostane stisk i puštění klávesy a může předat klávesu BIOSu',()=>{
 // [9*4]=0:2100, starý vektor F000:0524; STI; JMP $
 const m=bare([0xc7,6,0x24,0,0,0x21,0xc7,6,0x26,0,0,0,0xfb,0xeb,0xfe]);
 // PUSH AX; PUSH BX; IN AL,60; MOV BX,[500]; MOV [BX+502],AL; INC word [500]; POP BX; POP AX; JMP F000:0524
 m.ram.set([0x50,0x53,0xe4,0x60,0x8b,0x1e,0,5,0x88,0x87,2,5,0xff,6,0,5,0x5b,0x58,0xea,0x24,5,0,0xf0],0x2100);
 assert.equal(m.injectKey(0x1e,true,0x1e61),false,'bez hooku jde klávesa přes BIOS');
 m.run(100);assert.ok(m.injectKey(0x1e,true,0x1e61));assert.ok(m.injectKey(0x1e,false));m.run(5000);
 assert.equal(m.read16Physical(0x500),2);assert.deepEqual([m.read8(0x502),m.read8(0x503)],[0x1e,0x9e]);
 assert.equal(m.bios.peekKey(true),0x1e61);assert.equal(m.bios.peekKey(true),null);
});
test('DOS: soubory, DEBUG a výpis fungují na XT i AT',()=>{
 for(const config of ['xtHerc','atVga']){
  const m=boot(config),cmd=(s,re,sec=10)=>{type(m,s);until(m,()=>re.test(lines(m).join('\n')),sec,s);};
  cmd('ECHO AHOJ>T.TXT',/T\.TXT\nA:\\>$/);cmd('COPY T.TXT U.TXT',/U\.TXT\nA:\\>$/);cmd('TYPE U.TXT',/TYPE U\.TXT\nAHOJ/);
  cmd('DEL U.TXT',/DEL U\.TXT\n.*removed\.\nA:\\>$/);cmd('TYPE U.TXT',/not found/i);
  cmd('DEBUG',/\n-$/);cmd('A 100',/:0100\s*$/);for(const [s,re] of [['MOV AX,1234',/:0103\s*$/],['ADD AX,1111',/:0106\s*$/]])cmd(s,re);
  type(m,'');cmd('T=100 2',/AX=2345/);type(m,'Q');until(m,()=>atPrompt(m),5,'konec DEBUGu');
 }
});
test('krokování: příznak TF vyvolá INT 1 po každé instrukci, ne uvnitř INT ani hned po MOV SS',()=>{
 for(const profile of ['xt','at']){
  // INT 1: uloží návratové IP do tabulky; INT 60h: NOP, IRET
  const m=bare([0x9c,0x58,0x0d,0,1,0x50,0x9d, 0x90, 0xcd,0x60, 0x8e,0xd2, 0x90, 0x9c,0x58,0x25,0xff,0xfe,0x50,0x9d, 0x90,0xfa,0xf4],profile),b=m.bios;
  m.ram.set([0x2e,0x8f,0x05,0x2e,0xff,0x35,0x47,0x47,0xcf],0x3000);m.ram.set([0x90,0xcf],0x3100);
  const vec=(n,o)=>{m.ram[n*4]=o&255;m.ram[n*4+1]=o>>8;m.ram[n*4+2]=m.ram[n*4+3]=0;};vec(1,0x3000);vec(0x60,0x3100);m.cpu.r[7]=0x4000;m.cpu.r[2]=0;void b;
  let n=0;while(!m.cpu.halted&&n++<500)m.cpu.step();
  const ips=[];for(let a=0x4000;a<m.cpu.r[7];a+=2)ips.push((m.ram[a]|m.ram[a+1]<<8)-0x2000);
  assert.deepEqual(ips,[8,13,14,15,18,19,20],profile);
 }
});
test('uložený stav za běhu pokračuje stejně jako originál',()=>{
 const codec={bytesToBase64:b=>Buffer.from(b).toString('base64'),base64ToBytes:s=>new Uint8Array(Buffer.from(s,'base64'))};
 for(const config of ['xtCga','atVga']){
  const a=boot(config);type(a,'CGAFRAC');a.run(400000);
  const b=PCMachine.fromState(JSON.parse(JSON.stringify(a.exportState(codec))),codec);a.run(300000);b.run(300000);
  assert.deepEqual([...b.cpu.r,b.cpu.ip,b.bios.get32(0x46c)],[...a.cpu.r,a.cpu.ip,a.bios.get32(0x46c)]);assert.deepEqual(b.video.vram,a.video.vram);
 }
});

test('hry: ROGUE chodí po bludišti, BRICKS odrazí míček, na Hercules řeknou, co potřebují',()=>{
 const text=m=>{const o=[];for(let r=0;r<25;r++)for(let c=0;c<80;c++)o.push(m.ram[0]===undefined?0:m.video.readCell(r,c).char);return o;};
 for(const config of ['xtCga','atVga']){
  const m=boot(config);type(m,'ROGUE');until(m,()=>text(m).includes(1),20,'ROGUE hrdina');
  const at=text(m).indexOf(1);let moved=false;for(const k of [0x4d00,0x4b00,0x5000,0x4800]){m.queueBIOSKey(k);for(let i=0;i<5;i++)m.run(20000);if(text(m).indexOf(1)!==at)moved=true;}
  assert.ok(moved,config+' ROGUE: hrdina se pohnul');
  const b=boot(config);type(b,'BRICKS');until(b,()=>text(b).filter(x=>x===0xdb).length===546,20,'BRICKS cihly');
  const paddle=()=>text(b).lastIndexOf(0xdf);until(b,()=>paddle()>0,5,'pálka');const p0=paddle();b.setModifiers(4);until(b,()=>paddle()<p0,5,'pálka doleva');b.setModifiers(8);const p1=paddle();until(b,()=>paddle()>p1,5,'pálka doprava');
  b.setModifiers(2);until(b,()=>text(b).filter(x=>x===0xdb).length<546,20,'míček trefí cihlu');
 }
 for(const g of ['ROGUE','BRICKS']){const m=boot('xtHerc');type(m,g);until(m,()=>new RegExp(g+': needs CGA or VGA').test(lines(m).join('\n'))&&atPrompt(m),5,g);}
});
test('turbo: rychlejší hostitel nezrychlí hodiny',()=>{
 const m=bare([0xfb,0xeb,0xfd]);m.turbo=2.5;const t=m.bios.get32(0x46c),c=m.cpu.ticks;while(m.cpu.ticks-c<m.cpuHz*2.5*2)m.run(20000);
 assert.ok(Math.abs(m.bios.get32(0x46c)-t-36.4)<=2);
});
