'use strict';
/* Celé ZX Spectrum: skutečná ROM, MinZX a záludné rutiny ve strojovém kódu. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ZX=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(ZX,f),'utf8'),ROM=new Uint8Array(fs.readFileSync(path.join(ZX,'roms/zx48.rom')));
const FRAME=70000; // MinZX: 3,5 MHz / 50 Hz
function machine(){
 const node=()=>({connect(){},disconnect(){},frequency:{setValueAtTime(){}},Q:{}}),ctx2d=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>o[k]??(()=>{}),set:()=>true});
 const canvas={width:0,height:0,getContext:()=>ctx2d,addEventListener(){}};
 class AudioContext{constructor(){this.sampleRate=44100;}createScriptProcessor(){return node();}createBiquadFilter(){return node();}resume(){}}
 const window={AudioContext},g=vm.createContext({window,document:{getElementById:()=>canvas},console:{log(){},warn(){}},requestAnimationFrame:()=>1,Uint8Array,Uint8ClampedArray,Float32Array,setTimeout});
 for(const f of ['Z80-mdzx.js','utils.js','MinZX-mdzx.js','ZXScreen.js','ZXKeyboard.js','ZXSound.js'])vm.runInContext(read('vendor/'+f),g,{filename:f});
 const m=vm.runInContext('new MinZX("c")',g);m._mdzxRomBytes=ROM;m.beeps=[];m._sound.notifyTransitionTime=t=>m.beeps.push(t);
 m.start();m.count=0;const step=m.cpu.run_instruction;m.cpu.run_instruction=()=>{m.count++;return step();};
 m._accumtime=0; // první volání má proběhnout jako jeden snímek
 m.frames=n=>{for(let i=0;i<n;i++)m._onDrawFrame(0,20);};
 // Spustí kód od 8000h až po HLT se zakázaným přerušením.
 m.exec=(bytes,setup={})=>{m.mem.set(bytes,0x8000);const s=m.cpu.getState();Object.assign(s,{pc:0x8000,sp:0xff00,iff1:0,iff2:0,halted:false,do_delayed_ei:false,do_delayed_di:false},setup);m.cpu.setState(s);let t=0,n=0;while(!m.cpu.is_halted()){t+=m.cpu.run_instruction();assert.ok(++n<5e6,'program neskončil');}return {...m.cpu.getState(),t,n};};
 m.text=()=>{const font=(m.mem[0x5c36]|m.mem[0x5c37]<<8)+256,rows=[];for(let r=0;r<24;r++){let s='';for(let c=0;c<32;c++){const cell=[];for(let y=0;y<8;y++)cell.push(m.mem[0x4000|(r&24)<<8|y<<8|(r&7)<<5|c]);let ch='?';for(let k=0;k<96;k++)if(cell.every((v,y)=>v===m.mem[font+k*8+y])){ch=String.fromCharCode(32+k);break;}s+=ch;}rows.push(s.trimEnd());}return rows.join('\n').trim();};
 m.press=(...codes)=>{for(const c of codes)m._keyb._onKey(c,true);m.frames(4);for(const c of codes)m._keyb._onKey(c,false);m.frames(4);};
 m.type=s=>{for(const c of s){if(c==='\n'){m.press(13);m.frames(15);} // editor po ENTER chvíli překládá řádek
  else if(c===' ')m.press(32);else if(c==='*')m.press(17,66);else if(c==='=')m.press(17,76);else if(c===':')m.press(17,90);else m.press(c.toUpperCase().charCodeAt(0));}};
 return m;
}
test('ROM naběhne a BASIC počítá, tiskne a skáče',()=>{
 const m=machine();m.frames(200);assert.match(m.text(),/1981 Nine Tiles/);
 m.type('print 6*7\n');m.frames(20);assert.match(m.text(),/^42\n/);
 m.type('10 for n=1 to 5\n20 print n*n\n30 next n\nrun\n');m.frames(60);
 assert.match(m.text(),/1\n4\n9\n16\n25/);
});
test('samomodifikující se kód: operand se mění těsně před provedením',()=>{
 // LD B,5; XOR A; L: LD HL,op; INC (HL); ADD A,op; DJNZ L; HALT  =>  1+2+3+4+5
 assert.equal(machine().exec([0x06,5,0xaf,0x21,8,0x80,0x34,0xc6,0,0x10,0xf8,0x76]).a,15);
});
test('překryvné LDIR rozkopíruje bajt a trvá přesně 21/16 taktů na krok',()=>{
 const m=machine();const s=m.exec([0x21,0,0x90,0x36,0xaa,0x11,1,0x90,1,0xff,0x0f,0xed,0xb0,0x76]);
 assert.ok(m.mem.subarray(0x9000,0xa000).every(v=>v===0xaa));assert.equal(m.mem[0xa000],0);
 assert.equal(s.t,10+10+10+10+4094*21+16+4);
});
test('LDIR, které přepíše samo sebe, pokračuje novým kódem',()=>{
 // na 8009h leží ED B0; první zkopírovaný bajt z něj udělá NOP; OR B
 const m=machine();m.mem.set([0,0,0,0],0x8010);
 const s=m.exec([0x21,0x10,0x80,0x11,9,0x80,1,4,0,0xed,0xb0,0x76]);
 assert.equal(s.b<<8|s.c,3);assert.equal(s.d<<8|s.e,0x800a);
});
test('zásobník jako ukazatel do dat: součet tabulky přes POP a výměna přes EX (SP),HL',()=>{
 // LD (9100),SP; LD SP,9000; LD HL,0; LD B,8; L: POP DE; ADD HL,DE; DJNZ L; LD SP,(9100); PUSH HL; LD HL,1234; EX (SP),HL; POP DE; HALT
 const m=machine();for(let i=0;i<8;i++){const v=(i*7919+123)&65535;m.mem[0x9000+2*i]=v&255;m.mem[0x9001+2*i]=v>>8;}
 const s=m.exec([0xed,0x73,0,0x91,0x31,0,0x90,0x21,0,0,6,8,0xd1,0x19,0x10,0xfc,0xed,0x7b,0,0x91,0xe5,0x21,0x34,0x12,0xe3,0xd1,0x76]);
 let sum=0;for(let i=0;i<8;i++)sum+=(i*7919+123)&65535;assert.equal(s.h<<8|s.l,sum&65535);assert.equal(s.d<<8|s.e,0x1234);assert.equal(s.sp,0xff00);
});
test('DAA: všech 20 000 dvojciferných součtů a rozdílů v BCD',()=>{
 const m=machine(),bcd=n=>Math.floor(n/10)<<4|n%10;
 for(let a=0;a<100;a++)for(let b=0;b<100;b++){
  let s=m.exec([0x80,0x27,0x76],{a:bcd(a),b:bcd(b)});assert.ok(s.a===bcd((a+b)%100)&&s.flags.C===(a+b>99?1:0),`${a}+${b}`);
  s=m.exec([0x90,0x27,0x76],{a:bcd(a),b:bcd(b)});assert.ok(s.a===bcd((a-b+100)%100)&&s.flags.C===(a<b?1:0),`${a}-${b}`);
 }
});
test('nedokumentované: IXH/IXL, SLL a DD CB se zápisem do registru',()=>{
 // LD IX,9000; LD (IX+5),81; SLL (IX+5),B; LD IXH,12; LD A,IXH; ADD A,IXL; HALT
 const m=machine();const s=m.exec([0xdd,0x21,0,0x90,0xdd,0x36,5,0x81,0xdd,0xcb,5,0x30,0xdd,0x26,0x12,0xdd,0x7c,0xdd,0x85,0x76]);
 assert.equal(m.mem[0x9005],3);assert.equal(s.b,3);assert.equal(s.flags.C,0);assert.equal(s.a,0x12);
});
test('IM 2 bere vektor z adresy I*256+255, protože sběrnice je v klidu FFh',()=>{
 const m=machine();m.mem.fill(0,0x9000,0x9200);m.mem.set([0x00,0xa0],0x90ff); // vektor -> A000
 m.mem.set([0xc3,0,0],0x0000+0x9000);m.mem.set([0xf5,0x3a,0,0xb0,0x3c,0x32,0,0xb0,0xf1,0xfb,0xc9],0xa000);
 m.mem.set([0xf3,0x3e,0x90,0xed,0x47,0xed,0x5e,0xfb,0x76,0x18,0xfd],0x8000); // DI; I=90h; IM 2; EI; L: HALT; JR L
 const s=m.cpu.getState();Object.assign(s,{pc:0x8000,sp:0xff00,halted:false});m.cpu.setState(s);m.frames(51);
 assert.equal(m.mem[0xb000],50);
});
test('HALT nešetří takty: po dlouhé nečinnosti nepřijde zásek',()=>{
 const m=machine();m.mem.set([0xfb,0x76,0x18,0xfd],0x8000);m.mem.set([0xf3,0x18,0xfe],0x8100);
 let s=m.cpu.getState();Object.assign(s,{pc:0x8000,sp:0xff00,imode:1,halted:false});m.cpu.setState(s);m.frames(500);
 s=m.cpu.getState();Object.assign(s,{pc:0x8100,halted:false});m.cpu.setState(s);m.count=0;m.frames(1);
 assert.ok(m.count<=FRAME/12+20,'v jednom snímku proběhlo '+m.count+' instrukcí');
});
test('EI povolí přerušení až po následující instrukci, DI ho zakáže',()=>{
 const m=machine();const s=m.exec([0xfb,0,0xf3,0,0x76]);assert.equal(s.iff1,0);
 const cpu=m.cpu,st=cpu.getState();Object.assign(st,{pc:0x8000,halted:false,iff1:0,iff2:0});cpu.setState(st);cpu.run_instruction();assert.equal(cpu.getState().iff1,0);cpu.run_instruction();assert.equal(cpu.getState().iff1,1);
});
test('klávesnice: matice, více řad najednou a držené klávesy',()=>{
 const m=machine(),scan=hi=>m.exec([1,0xfe,hi,0xed,0x78,0x76]).a&31;
 m._keyb._onKey(65,true);m._keyb._onKey(16,true);
 assert.equal(scan(0xfd),30);assert.equal(scan(0xfe),30);assert.equal(scan(0xfb),31);assert.equal(scan(0),30);
 m._keyb._onKey(16,false);assert.equal(scan(0xfe),31);assert.equal(scan(0xfd),30);
});
test('bzučák: 1000 překlopení s pravidelným rozestupem',()=>{
 // DI; LD BC,1000; L: XOR 10h; OUT (FE),A; LD D,50; W: DEC D; JR NZ,W; DEC BC; LD E,A; LD A,B; OR C; LD A,E; JR NZ,L; JR $
 const m=machine();m.mem.set([0xf3,1,0xe8,3,0xaf,0xee,0x10,0xd3,0xfe,0x16,50,0x15,0x20,0xfd,0x0b,0x5f,0x78,0xb1,0x7b,0x20,0xf0,0x18,0xfe],0x8000);
 const s=m.cpu.getState();Object.assign(s,{pc:0x8000,sp:0xff00,halted:false});m.cpu.setState(s);m.beeps.length=0;m._prev_sound_bit=0;m.frames(20);
 assert.equal(m.beeps.length,1000);const gaps=m.beeps.slice(1).map((t,i)=>t-m.beeps[i]),period=(7+11+7+49*(4+12)+4+7+6+4+4+4+4+12)*20/69888;
 for(const g of gaps)assert.ok(Math.abs(g-period)<0.002,`rozestup ${g} ms místo ${period}`);
});
test('snapshot SNA obnoví běžící stroj přesně',()=>{
 const m=machine();m.frames(200);m.type('print 123\n');m.frames(10);const sna=Uint8Array.from(m.saveSNA()),n=machine();n.frames(5);n.loadSNA(sna);
 const sp=sna[0x17]|sna[0x18]<<8,s=n.cpu.getState();s.pc=n.mem[sp]|n.mem[sp+1]<<8;s.sp=sp+2;s.iff1=s.iff2?1:0;s.halted=false;n.cpu.setState(s);
 n.frames(5);assert.match(n.text(),/^123\n/);n.type('print 9*9\n');n.frames(20);assert.match(n.text(),/81/);
});

const ULA=require('../ZX-ULA.js'),AY=require('../ZX-AY.js'),MDZX=require('../MD-ZX.js');
test('paprsek ULA: změna borderu uprostřed snímku udělá pruh přesně na své řádce',()=>{
 // IM 2 rutina: počkej 26*N+... taktů, OUT červená, 10 řádků, OUT modrá
 const m=machine(),ula=ULA.attach(m),t=m.cpu.getState();
 m.mem.set([0xf3,0x3e,2,0xd3,0xfe,0x18,0xfe],0x8000);Object.assign(t,{pc:0x8000,sp:0xff00,iff1:0,halted:false});m.cpu.setState(t);
 m._cyclecount=64*224;ula.t=0;ula.border=1;m._accumtime=0;m.frames(1);
 const red=ula.pixels[24*320+319],blue=ula.pixels[0];assert.notEqual(red,blue);
 assert.equal(ula.pixels[23*320],blue,'nad řádkou 64 zůstává stará barva');assert.equal(ula.pixels[25*320],red);assert.equal(ula.pixels[239*320],red);
});
test('multicolor: tentýž atribut má na dvou řádkách jinou barvu',()=>{
 const mem=new Uint8Array(65536),u=new ULA.ZXULA(mem);mem.fill(255,0x4000,0x5800);mem[0x5800]=2;u.runTo((64+3)*224);mem[0x5800]=4;u.endFrame();
 const at=y=>u.pixels[(24+y)*320+32];assert.equal(at(0),at(2));assert.equal(at(3),at(7));assert.notEqual(at(2),at(3));
});
test('AY: výška tónu, hlasitost, šum a obálka',()=>{
 const ay=new AY.ZXAY(44100),set=(r,v)=>{ay.select(r);ay.write(v);};const cross=p=>{const mean=p.reduce((a,b)=>a+b)/p.length;let n=0;for(let i=1;i<p.length;i++)if(p[i-1]<mean&&p[i]>=mean)n++;return n;};
 assert.ok(ay.render(500).every(v=>v===0));set(0,252);set(1,0);set(7,0x3e);set(8,15);
 assert.ok(Math.abs(cross(ay.render(44100))-440)<=2);assert.equal((ay.select(1),ay.write(255),ay.read()),15);
 set(1,0);set(8,0);assert.ok(ay.render(1000).every(v=>v===0));set(7,0x37);set(6,10);set(8,15);assert.ok(new Set(ay.render(2000)).size>3);
 set(7,0x3f);set(11,0);set(12,16);set(8,16);set(13,0);const p=ay.render(44100);assert.ok(p[10]>0.2&&p[43000]===0,'obálka 0 dozní do ticha');
 set(13,13);const q=ay.render(44100);assert.ok(q[10]<0.05&&q[43000]>0.3,'obálka 13 naběhne a drží');
});
test('výchozí kazeta: LOAD "" nahraje demo, to drží 50 fps, hraje a mezerník vrátí BASIC',()=>{
 const tap=fs.readFileSync(path.join(ZX,'demos/MDJS-ULTRA.TAP')),js=read('ZX-Demo-Tape.js');
 assert.deepEqual(Buffer.from(js.match(/='([^']+)'/)[1],'base64'),tap);
 for(const chip of [true,false]){
  const m=machine();if(chip)AY.attach(m);const ula=ULA.attach(m),tape={blocks:MDZX.readTAP(tap),cursor:0},run=m.cpu.run_instruction;
  let peak=0;m._ayListener=b=>{for(const x of b)for(const v of x)peak=Math.max(peak,v);};m.cpu.run_instruction=()=>MDZX.trapLDBytes(m,tape)?10:run();
  m.frames(150);m.type('load ');m.press(17,80);m.press(17,80);m.press(13);
  // loader: nejdřív černobílá kresba od středu, pak barvy od krajů
  let half=false,edges=false;for(let i=0;i<600&&m.cpu.getState().i!==0xbe;i++){m.frames(1);const at=n=>m.mem[0x5800+n],mono=at(0)===0x47&&at(11*32+15)===0x47&&at(20*32)===0x47;
   if(tape.cursor===6&&mono&&m.mem[0x4B00+5*32+16]&&!m.mem[0x5000+4*32+1]&&!m.mem[0x5400+4*32+1])half=true;if(at(20*32)===0x45&&at(6*32+15)===0x47)edges=true;}
  assert.ok(half,'kresba začíná uprostřed');assert.ok(edges,'barvy začínají na kraji');m.frames(30);assert.equal(tape.cursor,6);
  const scr=fs.readFileSync(path.join(ZX,'demos/MDJS-ULTRA.SCR'));assert.deepEqual(Buffer.from(m.mem.subarray(0x4000,0x4800)),scr.subarray(0,0x800));
  const frame=()=>m.mem[0x5800+13*32+4];let halts=0;for(let i=0;i<100;i++){m.frames(1);if(m.cpu.is_halted()||m.mem[0x8000]===0xf3)halts++;}
  const colors=new Set();for(let y=0;y<240;y++)colors.add(ula.pixels[y*320]);assert.ok(colors.size>=6,'v borderu má být duha');frame();
  if(chip)assert.ok(peak>0.3);else{m.beeps.length=0;m.frames(50);assert.ok(m.beeps.length>50,'bez AY hraje pípák');}
  m._keyb._onKey(32,true);m.frames(5);m._keyb._onKey(32,false);m.frames(20);assert.match(m.text(),/OK, 30:4/);m.type('print 7*6\n');m.frames(10);assert.match(m.text(),/42/);
 }
});
