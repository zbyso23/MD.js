'use strict';
/* Atari 7800 and the Dream expansion. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),{POKEY}=require(O+'m6502/POKEY.js'),{Atari7800,Cart7800,TIASound,COLOURS,CLOCK}=require(O+'a7800/A7800-Machine.js'),{Dream,encode,adpcm,SPEED}=require(O+'a7800/Dream.js'),{assemble}=require(O+'m6502/MD-A65.js');
let seed=3;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;};
const rom=(src,extra=()=>{})=>{const d=new Uint8Array(49152).fill(0xff),r=assemble(src+'\n*=$fffa\n.word nmi,start,nmi');d.set(r.image,r.origin-0x4000);extra(d);return new Cart7800(d);};
const machine=(src,dream,extra)=>{const m=new Atari7800({cart:rom(src,extra)}),d=dream?new Dream(m):null;m.reset();return dream?{m,d}:m;},run=(m,n)=>{for(let i=0;i<n;i++)m.runFrame();},hz=a=>{let c=0;const q=a.reduce((x,y)=>x+y,0)/a.length;for(let i=1;i<a.length;i++)if(a[i-1]<=q&&a[i]>q)c++;return c/(a.length/44100);};
const LOOP='*=$c000\nstart: sei\n cld\n ldx #$ff\n txs\nl: jmp l\nnmi: inc $80\n rti';
/* display list list: a blank zone, then one zone of 16 lines with the given list at $1900 */
const scene=(ctrl,list,o={})=>{const m=machine(LOOP,false,d=>{for(let i=0;i<0x4000;i++)d[i]=rnd(256);if(o.data)o.data(d);});m.ram.set([15,0x18,0xf0,(o.flags||0)|15,0x19,0,15,0x18,0xf0,...Array(14).fill([15,0x18,0xf0]).flat()],0);m.ram.set([...list,0,0],0x100);for(let i=0;i<32;i++)if(i%4||!i)m.mariaWrite(i,o.colours?o.colours[i]:rnd(256));m.mariaWrite(0x0c,0x18);m.mariaWrite(0x10,0);m.mariaWrite(0x14,o.base||0x50);m.mariaWrite(0x1c,ctrl);run(m,3);m.at=(x,y)=>m.pixels[(y+FIRST_ROW)*320+x]>>>0;return m;},FIRST_ROW=16+16+1-25;
test('MARIA: all read and write modes, direct and through characters, against a plain model',()=>{
 for(const rm of [0,2,3])for(const wm of [0,1])for(const ind of [0,1])for(const cw of ind?[0,16]:[0])for(const kang of [0,4]){
  const pal=rnd(8),x0=rnd(130),w=1+rnd(12),lo=rnd(100),m=scene(0x40|rm|cw|kang,[lo,wm<<7|0x40|ind<<5,0x42,pal<<5|32-w,x0]),byte=a=>m.cart.rom[a-0x4000],reg=n=>COLOURS[m.maria[n&3?n:0]];
  for(let y=0;y<16;y++){const row=new Array(320).fill(reg(0)),off=15-y;let x=x0;const cells=[];for(let i=0;i<w;i++){const list=ind?[...Array(cw?2:1)].map((_,k)=>byte(((0x50+off)<<8|byte(0x4200+lo+i))+k)):[byte((0x42+off<<8|lo)+i)];for(const d of list){if(wm)cells.push([pal&4|d>>2&3,d>>6],[pal&4|d&3,d>>4&3]);else for(let s=6;s>=0;s-=2)cells.push([pal,d>>s&3]);}}
   for(const [p,c] of cells){if(x<160&&(c||kang)){let l,r;if(rm===0)l=r=c?p*4+c:0;else if(rm===3){l=c&2?p*4+2:0;r=c&1?p*4+2:0;}else{l=(c&2)|p>>1&1;r=(c&1)<<1|p&1;l=l?(p&4)*4+l:0;r=r?(p&4)*4+r:0;}row[x*2]=reg(l);row[x*2+1]=reg(r);}x=(x+1)%256;}
   for(let i=0;i<320;i++)assert.equal(m.at(i,y),row[i],`rm ${rm} wm ${wm} ind ${ind} cw ${cw} at ${i},${y}`);}
 }
});
test('MARIA: 4 byte headers, wrap at the left edge, holes, layers, colour kill, DMA cost and its limit',()=>{
 const solid=d=>d.fill(255,0,0x4000),col=[...Array(32)].map((_,i)=>i*7&255);let m=scene(0x40,[0,0x40,0x42,31,250, 0,2<<5|31,0x42,1],{data:solid,colours:col});const C=n=>COLOURS[col[n]];assert.deepEqual([0,2,4,9,10].map(x=>m.at(x,3)),[C(0),C(11),C(11),C(11),C(0)]);assert.equal(m.maxDma,16+10+3+8+3+10);
 m=scene(0xc0,[0,0x40,0x42,31,0],{data:solid,colours:col});assert.equal(m.at(0,0),COLOURS[col[3]&15]);
 const holes=scene(0x40,[0,0x40,0x88,31,0],{colours:col,flags:0x40,data:d=>d.fill(255,0x4000,0x8000)});assert.deepEqual([0,7,8,15].map(y=>holes.at(0,y)),[C(0),C(0),C(3),C(3)]);const eight=scene(0x40,[0,0x40,0x84,31,0],{colours:col,flags:0x20,data:d=>d.fill(255,0x4000,0x8000)});assert.deepEqual([0,3,4,11,12,15].map(y=>eight.at(0,y)),[C(3),C(3),C(0),C(0),C(3),C(3)]);
 const heavy=scene(0x40,Array(12).fill([0,0x40,0x42,0,0]).flat());assert.ok(heavy.maxDma<=454-28&&heavy.maxDma>400);
 const calm=machine(LOOP);run(calm,2);let n=0;const s=calm.cpu.step.bind(calm.cpu);calm.cpu.step=()=>{n++;s();};run(calm,1);assert.ok(Math.abs(n-262*454/12)<3,'a 6502 without DMA');n=0;const h=scene(0x40,[0,0x40,0x42,0,0]);const t=h.cpu.step.bind(h.cpu);h.cpu.step=()=>{n++;t();};run(h,1);assert.ok(n<262*454/12-(16*(16+10+96)+242*12)/12&&n>9000,'DMA stops it: '+n);
});
test('DLI comes once per flagged zone, WSYNC ends at the line, MSTAT shows the blank',()=>{
 const m=scene(0x40,[],{flags:0x80}),z=0x840+0x40;const a=m.ram[z];run(m,5);assert.equal(m.ram[z]-a&255,5);
 const w=machine('*=$c000\nstart: sei\n cld\nl: sta $24\n inc $80\n jmp l\nnmi: rti');run(w,1);const b=w.ram[z];w.ram[z]=0;run(w,1);assert.ok(Math.abs((w.ram[z]||256)-262%256)<=1||w.ram[z]===5||w.ram[z]===6);void b;const v=machine('*=$c000\nstart: ldx #0\nv: bit $28\n bpl v\nn: bit $28\n bmi n\n inc $80\n jmp v\nnmi: rti');run(v,11);assert.ok(v.ram[z]>=10&&v.ram[z]<=11);
});
test('WSYNC right at the start of a line keeps the DMA of that line, zones do not drift',()=>{
 const m=machine('*=$c000\nstart: sei\n cld\n ldx #$ff\n txs\nl: sta $24\n sta $24\n sta $24\n jmp l\nnmi: inc $80\n rti'),at=[];m.ram.set([15,0x18,0xf0,0x8f,0x18,0xf0,...Array(14).fill([15,0x18,0xf0]).flat()],0);m.mariaWrite(0x0c,0x18);m.mariaWrite(0x10,0);m.mariaWrite(0x1c,0x40);const n=m.nextZone.bind(m);m.nextZone=()=>{at.push(m.line);n();};run(m,2);at.length=0;run(m,1);assert.deepEqual(at.slice(0,6),[16,31,47,63,79,95]);
});
test('RIOT timer, joysticks, both fire buttons, console switches, RAM mirrors',()=>{
 const m=machine(LOOP);m.riotWrite(0x296,10);assert.equal(m.riotRead(0x284),10);m.clock+=6*64*3;assert.ok([7,8].includes(m.riotRead(0x284)));m.clock+=6*64*8+12;assert.equal(m.riotRead(0x285),0x80);m.joystick(1,1|8,false);assert.equal(m.riotRead(0x280)&0xf0,0x60);m.joystick(1,128,false);assert.equal(m.peek(0x0c),0);assert.equal(m.peek(0x09),0);m.riotWrite(0x283,4);m.riotWrite(0x282,0);assert.equal(m.peek(0x09),0x80);assert.equal(m.peek(0x08),0);m.joystick(1,0,true);assert.equal(m.peek(0x08),0x80);
 m.key('pause',true);assert.equal(m.riotRead(0x282)&11,3);m.poke(0x45,9);assert.equal(m.peek(0x2045),9);m.poke(0x150,8);assert.equal(m.peek(0x2150),8);m.poke(0x1900,7);assert.equal(m.peek(0x2900),7);
});
test('cartridges: sizes, SuperGame banks, RAM, refusals',()=>{
 const head=(n,type)=>{const d=new Uint8Array(128+n);d[0]=1;d.set([...'ATARI7800'].map(c=>c.charCodeAt(0)),1);d[53]=type>>8;d[54]=type;for(let i=0;i<n;i++)d[128+i]=i>>14;return d;};let c=new Cart7800(head(131072,2));c.write(0x8000,3);assert.deepEqual([0x4000,0x8000,0xc000].map(a=>c.read(a)),[6,3,7]);c=new Cart7800(head(131072,6));c.write(0x4005,77);assert.equal(c.read(0x4005),77);c=new Cart7800(head(16384,0));assert.equal(c.read(0xffff),0);assert.equal(c.read(0x5000),0);assert.throws(()=>new Cart7800(new Uint8Array(10)),/není cartridge/);
});
test('TIA and POKEY play the right pitch; POKEY timers, joined channels and random numbers',()=>{
 for(const [c,f,want] of [[4,31,31538/2/32],[12,9,31538/6/10],[6,5,31538/31/6]]){const t=new TIASound(44100);t.write(0x15,c);t.write(0x17,f);t.write(0x19,8);let a=[];for(let i=0;i<30;i++){t.run(CLOCK/30);a.push(...t.take());}assert.ok(Math.abs(hz(a)-want)<want*0.01+1,`TIA ${c} ${hz(a)} ${want}`);}
 const P=(w,irq)=>{const p=new POKEY({irq});p.write(15,3);for(const [a,v] of w)p.write(a,v);const a=[];for(let i=0;i<30;i++){p.run(59659);a.push(...p.take());}return [hz(a),p];};assert.ok(Math.abs(P([[0,99],[1,0xa8]])[0]-1789773/28/200)<3);assert.ok(Math.abs(P([[0,99],[1,0xa8],[8,1]])[0]-1789773/114/200)<2);assert.ok(Math.abs(P([[8,0x50],[0,0xe8],[2,3],[3,0xa8]])[0]-1789773/2/1007)<3);
 let n=0,p;[,p]=P([[0,255],[14,1]],l=>{if(l){n++;p&&0;}});assert.equal(n,1,'level stays until it is cleared');p.write(14,0);const seen=new Set();for(let i=0;i<4000;i++){p.run(7);seen.add(p.read(10));}assert.equal(seen.size,256);
});
const both=(code6502,words)=>machine('*=$c000\nstart: sei\n cld\n ldx #$ff\n txs\n lda #$80\n sta $702\n ldx #0\nc: lda prog,x\n sta $800,x\n inx\n bne c\n'+code6502+'\nend: jmp end\nnmi: rti\nprog: .byte '+words.map(w=>(w>>8)+','+(w&255)).join()+'\n.res 256',true);
test('Dream: invisible until switched on, then ID, window, windows for MARIA and the 6502 apart',()=>{
 const {m,d}=machine(LOOP,true);assert.equal(m.dream.read(0x700),68);assert.equal(d.read(0x800),-1);assert.equal(d.read(0x450),-1);d.write(0x702,0x80);d.write(0x706,5);d.write(0x812,99);assert.equal(d.ram[5*2048+0x12],99);d.ram[0x8000]=11;d.ram[0xc000]=22;d.write(0x707,0x82);d.write(0x70a,0x83);assert.equal(d.read(0x4000),11);assert.equal(d.maria(0x4000),22);assert.equal(d.maria(0x8000),-1);d.write(0x4000,12);assert.equal(d.ram[0x8000],12);d.write(0x702,0);assert.equal(d.read(0x4000),-1);
});
test('Dream: 68000 starts, talks both ways, reaches RAM and MARIA of the console, steals only its own cycles',()=>{
 // SP, PC, wait for mail, add 1, answer, $100021 = $5A, $101900 += 1, STOP
 const {m,d}=both(' lda #$81\n sta $702\n lda #$42\n sta $703\nw: lda $705\n and #2\n beq w\n lda $704\n sta $1800',[0,0x8000,0,8,0x0839,0,0x0020,0x000b,0x67f6,0x1039,0x0020,0x0007,0x5200,0x13c0,0x0020,0x0009,0x13fc,0x5a,0x0010,0x0021,0x5239,0x0010,0x1900,0x4e72,0x2700]);
 run(m,2);assert.equal(m.ram[0],0x43);assert.equal(m.maria[1],0x5a);assert.equal(m.ram[0x100],1);assert.equal(d.crash,'');assert.ok(d.cpu.stopped);assert.equal(d.taken,12,'three bytes, one 6502 cycle each');assert.ok(Math.abs(d.cpu.cycles/SPEED-m.clock)<40);
 const fast=both(' lda #$81\n sta $702',[0,0x8000,0,8,0x52b9,0,0x1000,0x60f8]);run(fast.m,20);const r=fast.d.ram,n=(r[0x1000]<<24|r[0x1001]<<16|r[0x1002]<<8|r[0x1003]);assert.ok(Math.abs(n-20*262*454*SPEED/38)<1000,'full speed in its own RAM: '+n);const wild=both(' lda #$81\n sta $702',[0,0x8000,0,8,0x4ab9,0x0050,0,0x60fe]);run(wild.m,2);assert.equal(wild.d.ram.length,131072);
});
test('Dream: interrupts from the mailbox, a line, the blank and the voice; bus lock stops the 6502',()=>{
 const m=machine(LOOP,true),d=m.d;d.write(0x702,0x80);d.enable=31;d.level();d.setRegister(3,1,false);assert.equal(d.cpu.irq,2);d.register(3,true);assert.equal(d.cpu.irq,0);d.setRegister(13,50,true);let at=[];const o=d.onLine.bind(d);d.onLine=l=>{o(l);if(d.pending){at.push([l,d.cpu.irq]);d.setRegister(5,60,true);}};run(m.m,1);assert.ok(at.some(([l,i])=>l===100&&i===4));assert.ok(at.some(([l,i])=>l===258&&i===6));
 d.setRegister(5,60,true);d.request(2);assert.equal(d.register(5,false)&0x23,0x20,'a waiting line is not mail');d.setRegister(5,32,true);d.setRegister(4,9,true);assert.ok(m.m.cpu.irq);assert.equal(d.register(5,false)&0x23,2);assert.equal(d.register(4,false),9);assert.ok(!m.m.cpu.irq);
});
test('Dream: ADPCM keeps the sound, plays at the four rates, halves call for data, end stops it',()=>{
 const src=Array.from({length:8000},(_,i)=>Math.sin(i/16000*2*Math.PI*440)*0.7),b=encode(src),s={value:0,index:0};let e=0;src.forEach((v,i)=>{const x=adpcm(s,b[i>>1]>>(i&1?4:0)&15)/32768;if(i>200)e+=(x-v)**2;});assert.ok(Math.sqrt(e/8000)<0.02);
 for(const [k,rate] of [6001,7999,10997,16016].entries()){const {m,d}=machine(LOOP,true);d.write(0x702,0x80);d.enable=8;d.voice.ram.set(b.subarray(0,4000));let n=0;const q=d.request.bind(d);d.request=x=>{if(x===8)n++;q(x);};d.voice.irq=()=>n++;d.setRegister(18,4000>>8,true);d.setRegister(19,4000&255,true);d.setRegister(17,k,true);d.setRegister(16,5,true);const t=m.clock;let a=[];while(d.voice.control&1&&m.frames<200){m.runFrame();a.push(...d.voice.take());}m.audioSync();assert.ok(Math.abs((m.clock-t)/CLOCK-8000/rate)<0.02,'length at '+rate);assert.equal(n,2);assert.ok(Math.abs(hz(a.slice(2000,2000+Math.floor(6000/rate*44100)-3000))-440*rate/16000)<6);}
 const {d}=machine(LOOP,true);d.setRegister(18,31,true);d.setRegister(19,255,true);assert.equal(d.voice.size,4096);
});
test('demo cartridge: the plain console stays with its scene, Dream takes over and keeps drawing',()=>{
 const cart=new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+'a7800/A7800-Demo.js'),'base64')));for(const dream of [false,true]){const m=new Atari7800({cart:new Cart7800(cart)}),d=dream?new Dream(m):null;m.reset();let l=0,r=0,diff=0;for(let i=0;i<1500;i++){m.runFrame();const [a,b]=m.takeAudio();for(let k=0;k<a.length;k++){l=Math.max(l,Math.abs(a[k]));r=Math.max(r,Math.abs(b[k]));diff=Math.max(diff,Math.abs(a[k]-b[k]));}}
  assert.ok(!m.cpu.halted&&l>0.1&&l<=1,`dream ${dream} level ${l} halted ${m.cpu.halted}`);assert.ok(new Set(m.pixels).size>(dream?30:14));assert.equal(diff>0.05,dream,'stereo');if(dream){assert.ok(d.running&&!d.crash);const p=d.views[0];let flips=0,last=p;for(let i=0;i<120;i++){m.runFrame();if(d.views[0]!==last){last=d.views[0];flips++;}}assert.ok(flips>24,'pictures in 2 s: '+flips);}}
});
test('game TUNEL: title, flight, scoring, loss, pause and reset; a plain console only gets a message',()=>{
 const cart=new Cart7800(new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+'a7800/A7800-Game.js'),'base64')))),m=new Atari7800({cart}),d=new Dream(m);m.reset();
 const text=at=>{const L=" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-+:/'()*=%";let s='';for(let i=0;i<40;i++)s+=L[d.ram[at+i]-64]||'~';return s;},stats=()=>text(0x11840),news=()=>text(0x11800).trim(),go=(n,f)=>{let flips=0,last=d.views[0];for(let i=0;i<n;i++){if(f)f(i);m.runFrame();m.takeAudio();if(d.views[0]!==last){last=d.views[0];flips++;}}return flips;};
 go(200);assert.match(stats(),/^SKORE 00000   ENERGIE \.{6}   UROVEN 01$/);assert.equal(m.control&0x60,0x40);m.joystick(1,128);go(10);m.joystick(1,0);go(5);assert.equal(news(),'UROVEN 1');assert.match(stats(),/ENERGIE =====\./);
 const flips=go(600,i=>m.joystick(1,128|[8,8,4,4][(i>>4)&3]|[1,2][(i>>6)&1]));assert.ok(flips>150,'at least 15 pictures a second: '+flips);assert.ok(+stats().slice(6,11)>0,'something was hit');assert.ok(m.maxDma<=390,'DMA '+m.maxDma);
 m.joystick(1,0);m.key('pause',true);go(12);m.key('pause',false);go(6);assert.equal(news(),'PAUZA');const still=stats();go(100);assert.equal(stats(),still);m.key('pause',true);go(12);m.key('pause',false);let n=0;while(!news().startsWith('KONEC')&&n<20000){go(20);n+=20;}assert.match(stats(),/ENERGIE \.{6}/);m.key('reset',true);go(10);m.key('reset',false);go(20);assert.equal(d.crash,'');assert.ok(!m.cpu.halted);
 for(let i=0;i<40;i++){m.joystick(1,(rnd(3)?128:0)|rnd(16));if(!rnd(9))m.key('pause',!!rnd(2));go(60);assert.equal(d.crash,'');}
 const alone=new Atari7800({cart});alone.reset();for(let i=0;i<30;i++)alone.runFrame();assert.ok(new Set(alone.pixels).size>=4);assert.ok(!alone.cpu.halted);
});
test('game THE DUSK: 60 pictures a second on both machines, start, loss, record, reset; the song loops in time',()=>{
 const data=new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+'a7800/A7800-Soumrak.js'),'base64'))),L=" ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-+:/'()*=";
 for(const dream of [true,false]){
  const m=new Atari7800({cart:new Cart7800(data)}),d=dream?new Dream(m):null;m.reset();const byte=i=>dream?d.ram[0xda00+i]:m.peek(0x1c80+i);let base=0;const hud=()=>{let s='';for(let i=0;i<40;i++)s+=L[byte(i)-base]||'~';return s;};
  let flips=0;const poke=m.poke.bind(m);m.poke=(a,v)=>{if(a===0x2c)flips++;poke(a,v);};const run=n=>{flips=0;for(let i=0;i<n;i++){m.runFrame();for(const c of m.takeAudio())for(const v of c)if(!(v>=-1&&v<=1))throw new Error('sound');}return flips;};
  run(200);base=byte(0)-(dream?L.indexOf("*"):L.indexOf("F"));if(dream)assert.match(hud(),/^\*NEW GAME  ENTER CODE  CREDITS/);else assert.match(hud(),/^FIRE = START .*BEST 000/);assert.ok(run(200)>=199,'title');m.joystick(1,128);run(8);m.joystick(1,0);run(10);assert.match(hud(),dream?/^P100F.*LIVES \*\*\*/:/^FIREFLY +000 +LIVES .*\*\*/);
  assert.ok(run(400)>=398,(dream?'Dream':'console')+' flips '+flips);assert.ok(m.maxDma<=422);assert.ok(new Set(m.pixels).size>=18);let n=0;const end=dream?' GAME OVER':'THE END';while(!hud().startsWith(end)&&n<12000){m.joystick(1,(n>>5&1?128:0)|8);run(20);n+=20;}assert.ok(hud().startsWith(end),hud());const got=dream?0:+hud().slice(17,20);if(dream)assert.match(hud(),/CODE +[A-Z2-9]{8} /);m.joystick(1,0);run(30);m.key('reset',true);run(5);m.key('reset',false);run(10);if(dream)assert.match(hud(),/^\*NEW GAME/);else assert.equal(+/BEST (\d+)/.exec(hud())[1],got);assert.ok(!m.cpu.halted);if(d)assert.equal(d.crash,'');
  for(let i=0;i<60;i++){m.joystick(1,(rnd(2)?128:0)|rnd(16));run(60);if(d)assert.equal(d.crash,'');}
 }
 const at=[],m=new Atari7800({cart:new Cart7800(data)}),d=new Dream(m);m.reset();for(let i=0;i<100;i++)m.runFrame();const w=d.write.bind(d);let sum=0,cnt=0;for(let i=0;i<2400;i++){m.runFrame();const [l]=m.takeAudio();let e=0;for(const v of l)e+=v*v;at.push(Math.sqrt(e/l.length));}void w;sum=at.reduce((a,b)=>a+b,0)/at.length;cnt=at.filter(v=>v<sum/20).length;assert.ok(sum>0.008&&cnt<75/* the song ends with seven steps of rest, 63 pictures */,`mean ${sum}, silent frames ${cnt}`);
});
test('demo on the plain console never waits for a 68000 that is not there',()=>{
 const m=new Atari7800({cart:new Cart7800(new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+'a7800/A7800-Demo.js'),'base64'))))});m.reset();let last=0,still=0;for(let i=0;i<3600;i++){m.runFrame();m.takeAudio();let h=0;for(let k=0;k<m.pixels.length;k+=7)h=Math.imul(h^m.pixels[k],16777619);still=h===last?still+1:0;last=h;assert.ok(still<30,'stopped at picture '+i);}assert.equal(m.overrun,0);
});
test('THE DUSK: no animal ever drops out of the picture, however many there are',()=>{
 const data=new Uint8Array(zlib.gunzipSync(Buffer.from(require(O+'a7800/A7800-Soumrak.js'),'base64')));
 for(const dream of [true,false]){const m=new Atari7800({cart:new Cart7800(data)}),d=dream?new Dream(m):null;m.reset();for(let i=0;i<24000;i++){if(!(i%23))m.joystick(1,(rnd(3)?128:0)|(rnd(4)?8:0));if(!dream&&i>300){m.poke(0x5c,3);if(i===400)m.poke(0x54,30);}m.runFrame();m.takeAudio();}
  assert.equal(m.overrun,0,(dream?'Dream':'console')+': lists MARIA could not finish');if(d)assert.equal(d.ram[0xd8e0]<<8|d.ram[0xd8e1],0,'left out by the program');}
});
test('random display lists, registers and 68000 code never crash the emulator',()=>{
 for(let k=0;k<25;k++){const {m,d}=machine(LOOP,true,x=>{for(let i=0;i<0x7000;i++)x[i]=rnd(256);});for(let i=0;i<4096;i++)m.ram[i]=rnd(256);d.write(0x702,0x80);for(let i=0;i<131072;i++)d.ram[i]=rnd(256);d.ram.set([0,0,0x80,0,0,0,1,0],0);d.write(0x702,0x81);for(let i=0;i<120;i++){m.write(rnd(2)?0x20+rnd(32):rnd(0x800),rnd(256));if(!(i%10)){m.cpu.jammed=false;m.runFrame();for(const c of m.takeAudio())for(const v of c)assert.ok(v>=-1&&v<=1);}}}
});
