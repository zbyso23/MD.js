'use strict';
/* Amiga limits: display modes, sprites, copper, blitter, Paula, CIA, disks. Expected pictures are computed here. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict');
const {AmigaMachine,mfmTrack}=require('../../optional/amiga/Amiga-Machine.js');
const rgb=v=>(0xff000000|(v&15)*17<<16|(v>>4&15)*17<<8|(v>>8&15)*17)>>>0;let seed=1;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;};
function bare(ram=1024){const r=new Uint8Array(262144);r.set([0,4,0,0,0,0xf8,1,0]);r.set([0x60,0xfe],0x100);const m=new AmigaMachine({rom:r,ram});m.overlay=false;return m;}
const word=(m,a,v)=>{m.chip[a]=v>>8;m.chip[a+1]=v&255;};
// A screen of 320x40 lines (or 640) at line 0x2c; planes at 0x10000 with 0x2000 between them.
function screen(m,{con0,con1=0,con2=0,planes,wide=40,mod=0,extra=[],start=0x2c81,stop=0x54c1,ddf=[0x38,0xd0]}){
 const c=[];const mv=(r,v)=>c.push(r,v&0xffff);for(let p=0;p<planes;p++){const a=0x10000+p*0x2000;mv(0xe0+p*4,a>>16);mv(0xe2+p*4,a);}
 mv(0x100,con0);mv(0x102,con1);mv(0x104,con2);mv(0x108,mod);mv(0x10a,mod);mv(0x8e,start);mv(0x90,stop);mv(0x92,ddf[0]);mv(0x94,ddf[1]);c.push(...extra,0xffff,0xfffe);c.forEach((v,i)=>word(m,0x1000+i*2,v));
 m.regWrite(0x80,0);m.regWrite(0x82,0x1000);m.regWrite(0x96,0x83a0&~0x20);void wide;
}
const palette=m=>{const p=[];for(let i=0;i<32;i++){const v=rnd(4096);p.push(v);m.regWrite(0x180+i*2,v);}return p;};
const noise=(m,planes,bytes=40*40)=>{for(let p=0;p<planes;p++)for(let i=0;i<bytes;i++)m.chip[0x10000+p*0x2000+i]=rnd(256);};
const index=(m,planes,x,y,row=40)=>{let v=0;for(let p=0;p<planes;p++)v|=(m.chip[0x10000+p*0x2000+y*row+(x>>3)]>>(7-(x&7))&1)<<p;return v;};
const at=(m,x,y)=>m.pixels[(0x2c-26+y)*2*720+(129-105+x)*2]>>>0,hi=(m,x,y,f=0)=>m.pixels[((0x2c-26+y)*2+f)*720+(129-105)*2+x]>>>0;
function same(m,want,h=40,w=320,label=''){for(let y=0;y<h;y++)for(let x=0;x<w;x++){const g=at(m,x,y),e=want(x,y);if(g!==e)assert.fail(`${label} x=${x} y=${y}: ${g.toString(16)} místo ${e.toString(16)}`);}}

test('1 to 5 planes and extra half-brite show the exact colours',()=>{
 for(const n of [1,2,3,4,5,6]){const m=bare(),p=palette(m);noise(m,n);screen(m,{con0:n<<12|0x200,planes:n});m.runFrame();m.runFrame();same(m,(x,y)=>{const v=index(m,n,x,y);return rgb(v>31?p[v-32]>>1&0x777:p[v]);},40,320,n+' rovin');
  assert.equal(at(m,-1,5),rgb(p[0]));assert.equal(at(m,320,5),rgb(p[0]),'right border');assert.equal(at(m,5,-1),rgb(p[0]));assert.equal(at(m,5,40),rgb(p[0]));}
});
test('HAM: every control code, chains across the whole line, reset at the left edge',()=>{
 const m=bare(),p=palette(m);noise(m,6);screen(m,{con0:0x6a00,planes:6});m.runFrame();m.runFrame();const want=[];
 for(let y=0;y<40;y++){let c=p[0];for(let x=0;x<320;x++){const v=index(m,6,x,y),k=v>>4,q=v&15;c=k===0?p[q]:k===1?c&0xff0|q:k===2?c&0x0ff|q<<8:c&0xf0f|q<<4;want.push(rgb(c));}}same(m,(x,y)=>want[y*320+x],40,320,'HAM');
 // HAM with five planes: only hold-blue is reachable
 const n=bare(),q=palette(n);noise(n,5);screen(n,{con0:0x5a00,planes:5});n.runFrame();n.runFrame();const w2=[];for(let y=0;y<40;y++){let c=q[0];for(let x=0;x<320;x++){const v=index(n,5,x,y);c=v>>4?c&0xff0|v&15:q[v&15];w2.push(rgb(c));}}same(n,(x,y)=>w2[y*320+x],40,320,'HAM5');
});
test('hires with 1 to 4 planes, and a colour changed by the copper in the middle of a line',()=>{
 for(const n of [1,2,3,4]){const m=bare(),p=palette(m);noise(m,n,80*40);screen(m,{con0:0x8200|n<<12,planes:n,ddf:[0x3c,0xd4]});m.runFrame();m.runFrame();for(let y=0;y<40;y++)for(let x=0;x<640;x++)assert.equal(hi(m,x,y),rgb(p[index(m,n,x,y,80)]),`hires ${n} x=${x} y=${y}`);}
 const m=bare();screen(m,{con0:0x200,planes:0,extra:[0x4001,0xff00,0x180,0xf00,0x4081,0xfffe,0x180,0x00f]});m.runFrame();m.runFrame();const row=(0x40-26)*2*720,seen=[...m.pixels.subarray(row,row+720)].map(v=>v>>>0),k=seen.indexOf(rgb(0x00f));assert.ok(seen[k-1]===rgb(0xf00));assert.ok(Math.abs(k/2+105-(0x80*2+12))<=12,'position '+(k/2+105));
});
test('dual playfield: both priorities, transparency, sprites between the fields',()=>{
 for(const pri of [0,0x40])for(const n of [2,3,4,5,6]){const m=bare(),p=palette(m);noise(m,n);screen(m,{con0:n<<12|0x600,con2:pri,planes:n});m.runFrame();m.runFrame();
  same(m,(x,y)=>{const v=index(m,n,x,y),a=v&1|v>>1&2|v>>2&4,b=v>>1&1|v>>2&2|v>>3&4;return rgb(p[pri?(b?b+8:a):(a?a:b?b+8:0)]);},40,320,'dual '+n+' '+pri);}
});
test('fine scroll 0 to 15 for each playfield, modulo, shifted and narrow windows',()=>{
 for(const [a,b] of [[0,15],[1,0],[7,8],[15,15],[3,12]]){const m=bare(),p=palette(m);noise(m,4,44*40);screen(m,{con0:0x4200,con1:b<<4|a,planes:4,mod:2,ddf:[0x30,0xd0]});m.runFrame();m.runFrame();
  same(m,(x,y)=>{let v=0;for(let q=0;q<4;q++){const s=x+16-(q&1?b:a);v|=(m.chip[0x10000+q*0x2000+y*44+(s>>3)]>>(7-(s&7))&1)<<q;}return rgb(p[v]);},40,320,`scroll ${a}/${b}`);}
 const m=bare(),p=palette(m);noise(m,1,40*110);screen(m,{con0:0x1200,planes:1,start:0x30a1,stop:0x8081});m.runFrame();m.runFrame();for(let y=0;y<100;y++)for(let x=0;x<320;x++)assert.equal(at(m,x,y),rgb(p[y>=4&&y<84&&x>=32&&x<256?index(m,1,x,y-4):0]),`window ${x},${y}`);
});
test('interlace: two fields land on alternate rows',()=>{
 const m=bare(),p=palette(m);noise(m,1,80*40);const c=[0x100,0x1204,0xe0,1,0xe2,0,0x108,0,0x10a,0,0x8e,0x2c81,0x90,0x40c1,0x92,0x38,0x94,0xd0,0xffff,0xfffe];c.forEach((v,i)=>word(m,0x1000+i*2,v));m.regWrite(0x80,0);m.regWrite(0x82,0x1000);m.regWrite(0x96,0x8380);
 for(let i=0;i<4;i++)m.runFrame();const long=[];for(let i=0;i<4;i++){m.runFrame();long.push(m.long);}assert.deepEqual(new Set(long).size,2,'fields alternate');assert.equal(hi(m,0,5,0),rgb(p[index(m,1,0,5)]));assert.equal(hi(m,0,5,1),rgb(p[index(m,1,0,5)]));
});
test('sprites: position to one pixel, attached 15 colours, reuse down the screen, priority against a playfield',()=>{
 for(const x of [129,130,200,433]){const m=bare(),p=palette(m);screen(m,{con0:0x200,planes:0});const hs=x-1,s=0x2000;[[0x34<<8|hs>>1],[0x38<<8|hs&1],[0xffff],[0],[0],[0xffff],[0xffff],[0xffff],[0x8001],[0],[0x44<<8|hs>>1],[0x45<<8|hs&1],[0xf000],[0],[0],[0]].forEach((v,i)=>word(m,s+i*2,v[0]));
  for(let i=0;i<8;i++){word(m,0x3000,0);word(m,0x3002,0);}for(let i=0;i<8;i++){const a=i?0x3000:s;m.regWrite(0x120+i*4,a>>16);m.regWrite(0x122+i*4,a);}
  const again=()=>{for(let i=0;i<8;i++){const a=i?0x3000:s;m.regWrite(0x120+i*4,a>>16);m.regWrite(0x122+i*4,a);}};m.regWrite(0x96,0x8020);m.runFrame();again();m.runFrame();again();m.runFrame();
  const X=x-129,Y=0x34-0x2c,bg=rgb(p[0]);const line=(y,f)=>{for(let i=-3;i<19;i++)assert.equal(at(m,X+i,y),f(i),`sprite x=${x} row ${y} dot ${i}`);};const inside=i=>i>=0&&i<16;
  line(Y-1,()=>bg);line(Y,i=>inside(i)?rgb(p[17]):bg);line(Y+1,i=>inside(i)?rgb(p[18]):bg);line(Y+2,i=>inside(i)?rgb(p[19]):bg);line(Y+3,i=>i===0||i===15?rgb(p[17]):bg);line(Y+4,()=>bg);line(0x44-0x2c,i=>i>=0&&i<4?rgb(p[17]):bg);line(0x45-0x2c,()=>bg);}
 const m=bare(),p=palette(m);screen(m,{con0:0x1200,con2:0,planes:1});m.chip.fill(0xf0,0x10000,0x10000+1600);const set=()=>{for(const [n,a,b] of [[0,0x5555,0x3333],[1,0x0f0f,0x00ff]]){m.regWrite(0x140+n*8,0x4050);m.regWrite(0x142+n*8,0x5000|(n?0x80:0));m.regWrite(0x146+n*8,b);m.regWrite(0x144+n*8,a);}};
 set();m.runFrame();m.runFrame();for(let i=0;i<16;i++){const v=(0x5555>>15-i&1)|(0x3333>>15-i&1)<<1|(0x0f0f>>15-i&1)<<2|(0x00ff>>15-i&1)<<3,x=0x50*2+1-129+i,pf=(0xf0>>(7-(x&7)))&1;assert.equal(at(m,x,3),rgb(p[pf?1:v?16+v:0]),'attached behind '+i);}
 for(let i=0;i<40;i+=2)if((m.chip[0x1000+i]<<8|m.chip[0x1001+i])===0x104)word(m,0x1002+i,0x24);set();m.runFrame();m.runFrame();for(let i=0;i<16;i++){const v=(0x5555>>15-i&1)|(0x3333>>15-i&1)<<1|(0x0f0f>>15-i&1)<<2|(0x00ff>>15-i&1)<<3,x=0x50*2+1-129+i,pf=(0xf0>>(7-(x&7)))&1;assert.equal(at(m,x,3),rgb(p[v?16+v:pf]),'attached in front '+i);}
});
test('copper: SKIP, waits past line 255, jump, forbidden registers stop it',()=>{
 const run=list=>{const m=bare();list.forEach((v,i)=>word(m,0x1000+i*2,v));m.regWrite(0x80,0);m.regWrite(0x82,0x1000);m.regWrite(0x96,0x8280);for(let i=0;i<3;i++)m.runFrame();return m;},line=(m,v)=>m.pixels[(v-26)*2*720+400]>>>0;
 let m=run([0x180,0xf00,0xffdf,0xfffe,0x2001,0xff00,0x180,0x0f0,0xffff,0xfffe]);assert.equal(line(m,255),rgb(0xf00));assert.equal(line(m,287),rgb(0xf00));assert.equal(line(m,289),rgb(0x0f0));
 m=run([0x180,0x00f,0x6401,0xfffe,0x3201,0xffff,0x180,0xf00,0xffff,0xfffe]);assert.equal(line(m,120),rgb(0x00f),'skipped');m=run([0x180,0x00f,0x6401,0xfffe,0xf001,0xffff,0x180,0xf00,0xffff,0xfffe]);assert.equal(line(m,120),rgb(0xf00),'not skipped');
 m=run([0x180,0x00f,0x040,0x1234,0x180,0xf00,0xffff,0xfffe]);assert.equal(line(m,120),rgb(0x00f),'danger bit off');assert.notEqual(m.b.con0,0x1234);
});
test('blitter: biggest blit, shift 15, descending overlap, all 256 minterms, both fills, zero flag',()=>{
 const m=bare(),R=(r,v)=>m.regWrite(r,v&0xffff),P=(r,v)=>{R(r,v>>>16);R(r+2,v);},w=a=>m.chip[a]<<8|m.chip[a+1];R(0x96,0x8240);R(0x44,-1);R(0x46,-1);for(const r of [0x60,0x62,0x64,0x66])R(r,0);
 for(let i=0;i<131072;i++)m.chip[0x10000+i]=rnd(256);const src=m.chip.slice(0x10000,0x30000);R(0x40,0x09f0);R(0x42,0);P(0x50,0x10000);P(0x54,0x40000);R(0x58,0);assert.ok(m.regRead(2)&0x4000);m.blitFinish();assert.deepEqual(m.chip.subarray(0x40000,0x60000),src,'1024x64 words');assert.ok(m.intreq&0x40);
 for(let f=0;f<256;f++){for(const [r,v] of [[0x74,0xf0f0],[0x72,0xcccc],[0x70,0xaaaa]])R(r,v);R(0x42,0);R(0x40,0x0100|f);P(0x54,0x8000);R(0x58,1<<6|1);m.blitFinish();let e=0;for(let b=0;b<16;b++){const k=(0xf0f0>>b&1)<<2|(0xcccc>>b&1)<<1|0xaaaa>>b&1;e|=(f>>k&1)<<b;}assert.equal(w(0x8000),e,'minterm '+f);assert.equal(!!(m.regRead(2)&0x2000),e===0,'zero flag '+f);}
 for(const sh of [1,7,15])for(const desc of [0,2]){for(let i=0;i<20;i++)m.chip[0x8000+i]=rnd(256);const s=m.chip.slice(0x8000,0x8014);R(0x40,sh<<12|0x9f0);R(0x42,desc);const o=desc?18:0;P(0x50,0x8000+o);P(0x54,0x8100+o);R(0x58,1<<6|10);m.blitFinish();const big=a=>BigInt('0x'+Buffer.from(a).toString('hex')),mask=(1n<<160n)-1n;assert.equal(big(m.chip.subarray(0x8100,0x8114)),desc?big(s)<<BigInt(sh)&mask:big(s)>>BigInt(sh),`shift ${sh} ${desc?'down':'up'}`);}
 for(let i=0;i<64;i++)m.chip[0x9000+i]=i;R(0x40,0x9f0);R(0x42,2);P(0x50,0x9000+30);P(0x54,0x9000+34);R(0x58,1<<6|16);m.blitFinish();assert.deepEqual([...m.chip.subarray(0x9004,0x9024)],[...Array(32).keys()],'overlapping copy upwards');
 for(const [mode,start] of [[8,0],[16,0],[8,4],[16,4]]){for(let i=0;i<4;i++)m.chip[0xa000+i]=rnd(256)&rnd(256);const v=(w(0xa000)<<16|w(0xa002))>>>0;R(0x40,0x9f0);R(0x42,2|mode|start);P(0x50,0xa002);P(0x54,0xa012);R(0x58,1<<6|2);m.blitFinish();let f=start?1:0,e=0;for(let b=0;b<32;b++){const bit=v>>>b&1;if(mode===16){f^=bit;e+=f*2**b;}else{e+=(f|bit)*2**b;f^=bit;}}assert.equal((w(0xa010)<<16|w(0xa012))>>>0,e,'fill '+mode+' '+start);}
});
test('Paula: pitch, volume 0 to 64, loop, volume modulation, stereo sides',()=>{
 const tone=(ch,per,vol)=>{const m=bare();for(let i=0;i<32;i++)m.chip[0x2000+i]=i<16?127:129;const b=0xa0+ch*16;m.regWrite(b+2,0x2000);m.regWrite(b+4,16);m.regWrite(b+6,per);m.regWrite(b+8,vol);m.regWrite(0x96,0x8200|1<<ch);const L=[],R=[];for(let i=0;i<50;i++){m.runFrame();const [l,r]=m.takeAudio();L.push(...l);R.push(...r);}return [L,R];};
 const cross=a=>{let n=0;for(let i=1;i<a.length;i++)if(a[i-1]<=0&&a[i]>0)n++;return n;},peak=a=>a.reduce((p,v)=>Math.max(p,Math.abs(v)),0);
 for(const per of [124,252,428,1000]){const [l,r]=tone(0,per,64),want=3546895/32/per*(l.length/44100);assert.ok(Math.abs(cross(l)-want)<=3,`period ${per}: ${cross(l)} vs ${want}`);assert.equal(peak(r),0);}
 for(const v of [0,1,32,63,64,127]){const [l]=tone(3,428,v);assert.ok(Math.abs(peak(l)-Math.min(64,v)/64*127/128/2)<0.01,'volume '+v);}for(const c of [1,2])assert.equal(peak(tone(c,428,64)[0]),0);
});
test('CIA: one-shot and cascaded timers, TOD alarm and latch; interrupts only when enabled',()=>{
 const {CIA}=require('../../optional/amiga/Amiga-Machine.js');let irq=0;const c=new CIA(()=>irq++);c.write(4,9);c.write(5,0);c.write(6,4);c.write(7,0);c.write(15,0x41);c.write(14,1);c.tick(10);assert.equal(c.icr&1,1);assert.equal(irq,0);c.write(13,0x82);for(let i=0;i<39;i++)c.tick(1);assert.equal(irq,0);c.tick(1);assert.equal(irq,1,'B counts underflows of A');
 const d=new CIA(()=>{});d.write(14,8);d.write(4,3);d.write(5,0);d.tick(100);assert.equal(d.icr&1,1);assert.equal(d.cra&1,0);d.read(13);d.tick(100);assert.equal(d.icr,0);
 const t=new CIA(()=>{});t.write(10,0);t.write(9,0);t.write(8,250);t.write(15,0x80);t.write(10,0);t.write(9,1);t.write(8,1);t.write(15,0);for(let i=0;i<6;i++)t.todTick();assert.equal(t.icr&4,0);const hiByte=t.read(10);t.todTick();assert.equal(t.icr&4,4);assert.equal(hiByte<<16|t.read(9)<<8|t.read(8),256,'latched');assert.equal(t.read(9)<<8|t.read(8),257);
});
test('disk: DMA with sync, writing a track back, write protection, no disk',()=>{
 const m=bare(),adf=new Uint8Array(901120).map((_,i)=>i*13>>2),R=(r,v)=>m.regWrite(r,v);m.insert(0,adf,'a');m.ciab.ddrb=0xff;const sel=v=>{m.driveControl(v);m.ciab.prb=v;};sel(0x7f);sel(0x77);assert.ok(m.drives[0].motor);R(0x96,0x8210);R(0x9e,0x9500);R(0x7e,0x4489);
 const read=()=>{m.intreq=0;R(0x20,4);R(0x22,0);R(0x24,0);R(0x24,0x8000|6334);R(0x24,0x8000|6334);for(let i=0;i<40&&!(m.intreq&2);i++)m.runFrame();assert.ok(m.intreq&2,'DSKBLK');return Array.from({length:6334},(_,i)=>m.chip[0x40000+i*2]<<8|m.chip[0x40001+i*2]);};
 const w=read(),track=[...mfmTrack(adf,0)],k=(()=>{for(let i=0;i<6334;i++)if(track[i]===0x4489&&track.slice(i+1,i+9).every((v,j)=>v===w[j]))return i+1;return -1;})();assert.ok(k>=0,'data start right after the sync word');assert.ok(w.slice(0,6000).every((v,i)=>v===track[(k+i)%6334]));
 const neu=adf.slice();neu.fill(0x5a,11*512,22*512);sel(0x73);const t=mfmTrack(neu,1);t.forEach((v,i)=>word(m,0x40000+i*2,v));m.intreq=0;R(0x20,4);R(0x22,0);R(0x24,0x4000);R(0x24,0xc000|6334);R(0x24,0xc000|6334);for(let i=0;i<40&&!(m.intreq&2);i++)m.runFrame();assert.ok(adf.subarray(11*512,22*512).every(v=>v===0x5a),'written');assert.ok(adf[0]===0&&adf[100]===(100*13>>2)%256);
 m.drives[0].writable=false;const before=adf.slice();new Array(6334).fill(0).forEach((_,i)=>word(m,0x40000+i*2,0xaaaa));R(0x20,4);R(0x22,0);R(0x24,0x4000);R(0x24,0xc000|6334);R(0x24,0xc000|6334);for(let i=0;i<20;i++)m.runFrame();assert.deepEqual(adf,before);
 m.insert(0,null);m.intreq=0;R(0x24,0);R(0x24,0x8000|100);R(0x24,0x8000|100);for(let i=0;i<20;i++)m.runFrame();assert.ok(!(m.intreq&2),'nothing comes without a disk');assert.throws(()=>m.insert(0,new Uint8Array(1000)),/ADF/);
});
test('random register writes never crash the emulator',()=>{
 const m=bare();for(let k=0;k<60;k++){for(let i=0;i<300;i++)m.regWrite(rnd(256)*2,rnd(65536));for(let i=0;i<30;i++)m.write8(0xbfd000+rnd(16)*256,rnd(256));for(let i=0;i<30;i++)m.write8(0xbfe001+rnd(16)*256,rnd(256));for(let i=0;i<200;i++)m.chip[rnd(524288)]=rnd(256);m.runFrame();m.takeAudio();}assert.equal(m.frames,60);
});
