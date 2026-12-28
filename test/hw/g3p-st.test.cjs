'use strict';
/* G3P V2 Lite in the cartridge port of the Atari ST and STE: writes hidden in addresses, packed data, STINY plays the whole evening. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),fs=require('node:fs'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),{STMachine}=require(O+'atari/ST-Machine.js'),State=require(O+'m68k/Machine-State.js'),un=f=>new Uint8Array(zlib.gunzipSync(Buffer.concat([...fs.readFileSync(O+f,'utf8').matchAll(/'([A-Za-z0-9+/=]{1000,})'/g)].map(m=>Buffer.from(m[1],'base64')))));
const ROM=[un('atari/EmuTOS-192.js'),un('atari/EmuTOS-256.js')],make=(ste,g3p=true)=>new STMachine({rom:ROM[+ste],ste,ram:1024,g3p}),run=(m,n,f)=>{for(let i=0;i<n;i++){if(f)f(i);m.runFrame();const [a,b]=m.takeAudio();if(f&&f.loud)for(let k=0;k<a.length;k++)f.loud(a[k],b[k]);}};
test('the port: bytes, words with a sign, packed bits, identity, no writing',()=>{
 const m=make(false),g=m.g3p,fifo=()=>[...g.sram.subarray(g.L.fifo,g.L.fifo+g.count)],B=v=>m.read8(0xfa8000+v*2),W=v=>m.read16(0xfb8000+v*2),C=v=>m.read8(0xfa8200+v*2);
 assert.equal(m.read16(0xfa8602),0x5003);assert.equal(m.read8(0xfa8604),15);assert.equal(m.read8(0xfa8600)&1,1);assert.equal(m.read16(0xfa0000),0,'TOS must not find a program');B(0x31);B(0xfe);W(-1);W(-16384);W(16383);W(258);assert.deepEqual(fifo(),[0x31,0xfe,255,255,0,0xc0,255,0x3f,2,1]);
 C(1);const want=Array.from({length:30},(_,i)=>i*73+5&255),bits=want.map(v=>v.toString(2).padStart(8,'0')).join('');C(32);for(let i=0;i<240;i+=15)m.read16(0xfb0000+parseInt(bits.slice(i,i+15),2)*2);C(64);assert.deepEqual(fifo(),want);W(5);assert.deepEqual(fifo().slice(30),[5,0]);
 let bus=0;m.cpu.busError=()=>{bus++;};m.write16(0xfa8000,1);m.write8(0xfb0000,1);assert.equal(bus,2);const e=make(false,false);assert.equal(e.read16(0xfa8602),0xffff);
 C(1);const s=(...b)=>{for(const v of b)B(v);g.run(1e9);};s(7,5,0,0,1,0x51,2);assert.equal(g.code,5);C(1);s(7,5,0,0,1,0x50,2);assert.equal(g.code,0,'75776 bytes and not one more');
});
for(const ste of [false,true])test('STINY on the '+(ste?'STE':'ST')+': title, both rooms, every movement, sound, nothing complains',()=>{
 const m=make(ste),g=m.g3p;m.insert(0,un('g3p/G3P-Demo-ST.js'),'S.ST');let n=0;while(g.stats.frames<4&&n++<1500)run(m,1);assert.ok(n<1400,'the title in '+n);run(m,60);const p=i=>m.ram[0x600+i];assert.equal(p(8),1);m.joystick(1,128);run(m,8);m.joystick(1,0);
 let seed=9,peak=0,wins=0,slow=0,k=0,sum=0,f=g.stats.frames;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;},cameras=new Set(),moves=[new Set(),new Set()];
 const step=i=>{if(i%13===0){const r=rnd(10);m.joystick(1,r<4?rnd(16):r<7?128|rnd(16):r<8?128:0);}cameras.add(p(0)*3+p(1));moves[0].add(p(4));moves[1].add(p(5));wins=Math.max(wins,p(6)+p(7));assert.equal(g.code,0);if(i%50===49){const d=g.stats.frames-f;f=g.stats.frames;sum+=d;k++;if(d<16)slow++;}};step.loud=(a,b)=>{peak=Math.max(peak,Math.abs(a),Math.abs(b));};run(m,7000,step);
 assert.ok(cameras.size>=5&&[...cameras].some(c=>c>2),[...cameras].join());for(const v of [0,1,2,3,4,5,6,7])assert.ok(moves[0].has(v)||moves[1].has(v),'movement '+v);assert.ok(wins>=1);assert.ok(sum/k>=27,'pictures a second '+sum/k);assert.ok(slow<k*.05,'slow seconds '+slow);assert.ok(peak>.1&&peak<=1);assert.ok(!m.cpu.halted);
});
test('STINY on the ST: two players, snapshot, without the card only a message',()=>{
 const m=make(false),p=i=>m.ram[0x600+i];m.insert(0,un('g3p/G3P-Demo-ST.js'),'S.ST');let n=0;while(m.g3p.stats.frames<4&&n++<1500)run(m,1);run(m,60);m.joystick(1,8);run(m,8);m.joystick(1,0);run(m,10);m.joystick(1,128);run(m,8);m.joystick(1,0);run(m,190);assert.deepEqual([p(8),p(2),p(3)],[0,120,120]);m.joystick(0,128);run(m,8);assert.equal(p(5),2,'the second one strikes');m.joystick(0,0);
 const s=JSON.parse(JSON.stringify(State.save(m,{roms:[ROM[0]]}))),c=make(false);c.insert(0,un('g3p/G3P-Demo-ST.js'),'S.ST');State.load(c,s,{roms:[ROM[0]]});run(m,50);run(c,50);assert.deepEqual(c.pixels,m.pixels);assert.deepEqual(c.g3p.sram,m.g3p.sram);
 const e=make(false,false);e.insert(0,un('g3p/G3P-Demo-ST.js'),'S.ST');run(e,1300);assert.ok(!e.cpu.halted);assert.ok(new Set(e.pixels.subarray(0,128000)).size>=3,'the message');
});
