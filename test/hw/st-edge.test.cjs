'use strict';
/* Atari ST/STE limits: video modes and odd addresses, rasters, blitter, MFP, sound, floppies, damaged input. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict');
const {STMachine,Floppy,MFP,CPU_HZ}=require('../../optional/atari/ST-Machine.js'),IO=require('../../optional/m68k/Machine-IO.js');
let seed=9;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;};
function bare(o={},words=[0x60fe]){const r=new Uint8Array(o.ste?262144:196608),base=o.ste?0xe0:0xfc;r.set([0,0,0x80,0,0,base,1,0]);words.forEach((v,i)=>{r[0x100+i*2]=v>>8;r[0x101+i*2]=v;});const m=new STMachine({rom:r,...o});m.write8(0xff8001,m.banks[0]===512?(m.banks[1]?5:4):10,5);return m;}
const io=(m,a,v)=>m.write8(a,v,5),io16=(m,a,v)=>m.write16(a,v&0xffff,5),noise=(m,a,n)=>{for(let i=0;i<n;i++)m.ram[a+i]=rnd(256);},w=(m,a)=>m.ram[a]<<8|m.ram[a+1];
const colour=(v,ste)=>{const c=n=>{const x=v>>n&15;return ste?((x&7)<<1|x>>3)*17:Math.round((x&7)*255/7);};return (0xff000000|c(0)<<16|c(4)<<8|c(8))>>>0;};
const palette=m=>{const p=[];for(let i=0;i<16;i++){const v=rnd(4096);io16(m,0xff8240+i*2,v);p.push(v&(m.ste?0xfff:0x777));}return p;},frames=(m,n=2)=>{for(let i=0;i<n;i++)m.runFrame();};
test('low, medium and high resolution show the exact pixels',()=>{
 for(const ste of [false,true]){const m=bare({ste}),p=palette(m);noise(m,0x10000,32000);io(m,0xff8201,1);io(m,0xff8203,0);frames(m);
  for(let y=0;y<200;y++)for(let x=0;x<320;x++){const a=0x10000+y*160+(x>>4)*8;let v=0;for(let k=0;k<4;k++)v|=(w(m,a+k*2)>>15-(x&15)&1)<<k;assert.equal(m.pixels[y*640+x*2]>>>0,colour(p[v],ste),`low ${x},${y}`);}
  io(m,0xff8260,1);frames(m);for(let y=0;y<200;y++)for(let x=0;x<640;x++){const a=0x10000+y*160+(x>>4)*4,v=(w(m,a)>>15-(x&15)&1)|(w(m,a+2)>>15-(x&15)&1)<<1;assert.equal(m.pixels[y*640+x]>>>0,colour(p[v],ste),`medium ${x},${y}`);}}
 const m=bare({mono:true});noise(m,0x10000,32000);io16(m,0xff8240,1);io(m,0xff8201,1);frames(m);for(let y=0;y<400;y+=3)for(let x=0;x<640;x++)assert.equal(m.pixels[y*640+x]>>>0,w(m,0x10000+y*80+(x>>4)*2)>>15-(x&15)&1?0xff000000:0xffffffff);
});
test('STE: byte address, fine scroll, extra words per line; the plain ST ignores them',()=>{
 for(const [hs,extra,low] of [[0,0,2],[1,4,0],[15,4,6],[8,84,250]]){const m=bare({ste:true}),p=palette(m);noise(m,0x10000,80000);io(m,0xff8201,1);io(m,0xff8203,0);io(m,0xff820d,low);io(m,0xff820f,extra);io(m,0xff8265,hs);frames(m);const row=160+extra*2+(hs?8:0);
  for(let y=0;y<200;y+=7)for(let x=0;x<320;x++){const q=x+hs,a=0x10000+low+y*row+(q>>4)*8;let v=0;for(let k=0;k<4;k++)v|=(w(m,a+k*2)>>15-(q&15)&1)<<k;assert.equal(m.pixels[y*640+x*2]>>>0,colour(p[v],true),`hs ${hs} extra ${extra} ${x},${y}`);}}
 const m=bare();io(m,0xff8201,1);io(m,0xff820d,2);io(m,0xff820f,9);assert.equal(m.video,0x10000);assert.equal(m.lineOffset,0);
});
test('Timer B counts display lines and changes a colour on the right row',()=>{
 // stop at line n: MOVE #$777,$FFFF8240 from the interrupt
 for(const n of [1,50,199]){const m=bare();io16(m,0xff8240,0x700);m.ram.set([0x33,0xfc,0x00,0x07,0xff,0xff,0x82,0x40,0x4e,0x73],0x2000);m.ram.set([0,0,0x20,0],0x120);m.ram.set([0,0,0x20,8],0x70);m.ram.set([0,0,0x20,8],0x68);io(m,0xfffa07,1);io(m,0xfffa13,1);io(m,0xfffa17,0x40);m.runFrame();io(m,0xfffa21,n);m.cpu.sr=0x2300;io(m,0xfffa1b,8);
  const seen=[];const d=m.drawLine.bind(m);m.drawLine=y=>{d(y);seen[y]=m.palette[0];};m.runFrame();assert.equal(seen[n-1],0x700);if(n<200)assert.equal(seen[n],7,'row '+n);}
});
test('MFP: priorities, end of interrupt, masked timers still count, delay mode rates',()=>{
 const f=new MFP();f.write(3,0xff);f.write(4,0xff);f.write(9,0xff);f.write(10,0xff);f.write(11,0x48);f.request(4);f.request(13);assert.equal(f.ack(),0x4d);assert.equal(f.pending(),-1,'lower one waits');f.write(7,0xdf);assert.equal(f.ack(),0x44);f.write(8,0xef);assert.equal(f.is,0);
 f.request(5);f.write(4,0);assert.equal(f.ip&32,0,'disabling clears pending');for(const [c,d] of [[1,4],[2,10],[3,16],[4,50],[5,64],[6,100],[7,200]]){const t=new MFP();t.write(3,0x20);t.write(15,10);t.write(12,c);let n=0;const q=t.request.bind(t);t.request=k=>{if(k===13)n++;q(k);};t.advance(CPU_HZ);assert.ok(Math.abs(n-2457600/d/10)<=1,`divide ${d}: ${n}`);}
 const z=new MFP();z.write(15,0);z.write(12,1);assert.equal(z.count[0],256);
});
test('blitter: every logic op and halftone source, end masks, skew both ways',()=>{
 const m=bare({ste:true}),R=(a,v)=>io16(m,0xff8a00+a,v),L=(a,v)=>{R(a,v>>>16);R(a+2,v);};const half=[...Array(16)].map((_,i)=>{const v=rnd(65536);R(i*2,v);return v;});
 const go=(o)=>{R(0x20,o.sx??2);R(0x22,o.sy??2);L(0x24,o.src??0x8000);R(0x28,o.m1??0xffff);R(0x2a,o.m2??0xffff);R(0x2c,o.m3??0xffff);R(0x2e,o.dx??2);R(0x30,o.dy??2);L(0x32,o.dst??0x9000);R(0x36,o.w??1);R(0x38,o.h??1);R(0x3a,(o.hop??2)<<8|(o.op??3));R(0x3c,0xc000|(o.line||0)<<8|(o.skew||0));};
 for(let op=0;op<16;op++)for(let hop=0;hop<4;hop++){const s=rnd(65536),d=rnd(65536),mask=rnd(65536);io16(m,0x8000,s);io16(m,0x9000,d);go({op,hop,m1:mask,line:5});const src=hop===0?0xffff:hop===1?half[5]:hop===2?s:s&half[5];let r=0;if(op&1)r|=src&d;if(op&2)r|=src&~d;if(op&4)r|=~src&d;if(op&8)r|=~src&~d;assert.equal(w(m,0x9000),(r&mask|d&~mask)&0xffff,`op ${op} hop ${hop}`);assert.ok(!(m.read16(0xff8a3c,5)&0x8000));}
 for(const sk of [0,1,8,15]){noise(m,0x8000,40);go({w:8,h:1,skew:sk});let e=0;for(let i=0;i<8;i++){const v=w(m,0x8000+i*2);assert.equal(w(m,0x9000+i*2),((e<<16|v)>>>sk)&0xffff,'skew '+sk);e=v;}
  noise(m,0x8000,40);go({w:8,h:1,skew:sk,sx:-2,dx:-2,src:0x800e,dst:0x900e});let hi=0;const word=[];for(let i=7;i>=0;i--){const v=w(m,0x8000+i*2);word[i]=(((v<<16|hi)>>>0)>>>sk)&0xffff;hi=v;}for(let i=0;i<8;i++)assert.equal(w(m,0x9000+i*2),word[i],`skew back ${sk} word ${i}`);}
 noise(m,0x8000,3200);go({w:10,h:16,sy:2+20,dy:2+140,m1:0x0fff,m3:0xf000});for(let y=0;y<16;y++)for(let x=1;x<9;x++)assert.equal(w(m,0x9000+y*(18+142)+x*2),w(m,0x8000+y*(18+22)+x*2));
 const st=bare();assert.throws(()=>st.read16(0xff8a00,5),e=>e&&e.bus===true,'bus error on a plain ST');
});
test('blitter shares the bus unless told to hog it, and can be restarted by the processor',()=>{
 const m=bare({ste:true}),R=(a,v)=>io16(m,0xff8a00+a,v),go=mode=>{for(const [a,v] of [[0x28,0xffff],[0x2a,0xffff],[0x2c,0xffff],[0x2e,2],[0x30,2],[0x32,1],[0x34,0],[0x36,100],[0x38,20],[0x3a,0x0f]])R(a,v);m.ram.fill(0,0x10000,0x11000);const t=m.cpu.cycles;R(0x3c,mode);return m.cpu.cycles-t;},done=()=>m.ram.subarray(0x10000,0x10fa0).reduce((n,v)=>n+(v===255),0);
 assert.equal(go(0xc000),8000);assert.equal(done(),4000);assert.equal(go(0x8000),256);assert.equal(done(),128);assert.ok(m.read16(0xff8a3c,5)&0x8000);let n=0;while(m.read16(0xff8a3c,5)&0x8000){io(m,0xff8a3c,0x80);n++;}assert.equal(n,31);assert.equal(done(),4000);
 go(0x8000);frames(m,1);assert.equal(done(),4000,'finishes by itself');assert.ok(!(m.read16(0xff8a3c,5)&0x8000));
});
test('YM2149 tone and silence, STE DMA sound rates, mono, stereo, looping and end interrupt',()=>{
 const m=bare({ste:true});const psg=(r,v)=>{io(m,0xff8800,r);io(m,0xff8802,v);};psg(0,284&255);psg(1,1);psg(7,0x3e);psg(8,15);const run=n=>{const L=[],R=[];for(let i=0;i<n;i++){m.runFrame();const [l,r]=m.takeAudio();L.push(...l);R.push(...r);}return [L,R];};const cross=a=>{const q=a.reduce((x,y)=>x+y,0)/a.length;let n=0;for(let i=1;i<a.length;i++)if(a[i-1]<q&&a[i]>=q)n++;return n;};
 let [l]=run(50);const secs=l.length/44100;assert.ok(Math.abs(cross(l)/secs-2000000/16/284)<3);psg(8,0);run(1);[l]=run(3);assert.ok(l.every(v=>v===0));assert.equal((io(m,0xff8800,1),m.read8(0xff8800,5)),1);
 const start=(mode,ctl,bytes)=>{io(m,0xff8901,0);for(const [a,v] of [[3,1],[5,0],[7,0],[15,1],[17,bytes>>8],[19,bytes&255],[0x21,mode]])io(m,0xff8900+a,v);io(m,0xff8901,ctl);};
 for(let i=0;i<256;i++)m.ram[0x10000+i]=i&16?100:156;for(const [k,hz] of [[0,6258],[1,12517],[2,25033],[3,50066]]){start(0x80|k,3,256);const [a]=run(25);assert.ok(Math.abs(cross(a)/(a.length/44100)-hz/32)<hz/32*0.02+2,'rate '+hz);}
 for(let i=0;i<256;i+=2){m.ram[0x10000+i]=100;m.ram[0x10001+i]=0;}start(1,3,256);const [a,b]=run(3);assert.ok(Math.max(...a)>0.2&&b.every(v=>v===0),'stereo');start(1,1,256);io(m,0xfffa1f,1);io(m,0xfffa19,8);io(m,0xfffa07,0x20);run(2);assert.ok(!m.snd.on);assert.ok(m.mfp.ip&0x2000,'timer A event at the end');
});
test('floppy: geometries, sector errors, protection, step limits, read address, interrupt line',()=>{
 for(const [t,s,n] of [[80,2,9],[80,1,9],[40,1,9],[82,2,10],[80,2,11],[80,1,10]]){const f=new Floppy(new Uint8Array(t*s*n*512));assert.deepEqual([f.tracks,f.sides,f.spt],[t,s,n],`${t}/${s}/${n}`);}assert.throws(()=>new Floppy(new Uint8Array(1000)));
 const m=bare(),img=new Uint8Array(737280).map((_,i)=>i>>9^i);m.insert(0,img,'a');io(m,0xff8800,14);io(m,0xff8802,0x24);const reg=(r,v)=>{io16(m,0xff8606,0x80|r<<1);if(v===undefined)return m.read16(0xff8604,5)&255;io16(m,0xff8604,v);},wait=()=>{for(let i=0;i<80&&!m.fdc.irq;i++)m.runFrame();assert.ok(m.fdc.irq);assert.ok(!(m.mfp.gpip&32));return reg(0);};
 const dma=(a,n)=>{io(m,0xff8609,a>>16);io(m,0xff860b,a>>8&255);io(m,0xff860d,a&255);io16(m,0xff8606,0x190);io16(m,0xff8606,0x90);io16(m,0xff8604,n);};reg(0,3);assert.ok(wait()&4,'track 0');reg(3,50);reg(0,0x13);assert.ok(!(wait()&4));assert.equal(m.fdc.head[0],50);
 dma(0x10000,2);reg(2,3);reg(0,0x90);wait();const o=((50*2+1)*9+2)*512;assert.deepEqual(m.ram.slice(0x10000,0x10400),img.slice(o,o+1024),'two sectors');dma(0x10000,1);reg(2,77);reg(0,0x80);assert.ok(wait()&0x10,'record not found');
 m.drives[0].writable=false;dma(0x10000,1);reg(2,1);reg(0,0xa0);assert.ok(wait()&0x40,'write protected');m.drives[0].writable=true;m.ram.fill(0xe7,0x10000,0x10200);dma(0x10000,1);io16(m,0xff8606,0x180|4);m.fdc.count=1;io16(m,0xff8604,1);io16(m,0xff8606,0x180);io16(m,0xff8604,0xa0);wait();assert.equal(img[(50*2+1)*9*512],0xe7);
 m.insert(0,null);dma(0x10000,1);reg(2,1);reg(0,0x80);assert.ok(wait()&0x10,'no disk');
});
test('MSA, ZIP and GZIP disks unpack; damaged ones are refused',async()=>{
 const zlib=require('node:zlib'),img=new Uint8Array(368640);for(let i=0;i<img.length;i++)img[i]=i%4608<3000?0x55:rnd(256);const out=[0x0e,0x0f,0,9,0,0,0,0,0,79];
 for(let t=0;t<80;t++){const d=img.subarray(t*4608,(t+1)*4608),r=[];for(let i=0;i<4608;){let n=1;while(i+n<4608&&d[i+n]===d[i])n++;if(n>4||d[i]===0xe5){r.push(0xe5,d[i],n>>8,n&255);i+=n;}else{r.push(d[i]);i++;}}const p=r.length<4608?r:[...d];out.push(p.length>>8,p.length&255,...p);}
 const msa=Uint8Array.from(out);assert.deepEqual(IO.decodeMSA(msa),img);const file=(b,name)=>({name,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)});assert.deepEqual((await IO.readDisk(file(zlib.gzipSync(img),'a.st.gz'),/\.st$/i)).data,img);assert.equal((await IO.readDisk(file(zlib.gzipSync(img),'a.st.gz'),/\.st$/i)).name,'a.st');
 await assert.rejects(IO.readDisk(file(Uint8Array.from([0x50,0x4b,3,4,1,2,3]),'x.zip'),/\.st$/i),/ZIP/);await assert.rejects(IO.readDisk(file(Uint8Array.from([0x1f,0x8b,1,2,3,4]),'x.gz'),/\.st$/i));assert.throws(()=>IO.decodeMSA(Uint8Array.from([0x0e,0x0f,0,99,0,9,0,0,0,200])),/MSA/);for(let i=0;i<50;i++){const b=msa.slice(0,rnd(msa.length));b[10+rnd(100)]=rnd(256);try{const r=IO.decodeMSA(b);assert.equal(r.length,img.length);}catch(e){assert.match(e.message,/MSA/);}}
});
test('MIDI bytes become whole messages: running status, real time inside, SysEx dropped',()=>{
 const got=[],p=new IO.MidiPort(m=>got.push(m.join()));for(const b of [0x90,60,100,62,0xf8,100,0xc1,5,0xf0,1,2,3,0xf7,0xe0,0,64,0xf6,33,0x80,1])p.byte(b);assert.deepEqual(got,['144,60,100','248','144,62,100','193,5','224,0,64','246']);
});
test('random hardware writes never crash the emulator',()=>{
 for(const ste of [false,true]){const m=bare({ste}),safe=f=>{try{f();}catch(e){if(!e||e.constructor.name!=='AddressError')throw e;e.bus=false;}};m.insert(0,new Uint8Array(737280),'a');for(let k=0;k<60;k++){for(let i=0;i<300;i++){const a=rnd(2)?0xff8000+rnd(0x2000):0xfffa00+rnd(0x400);safe(()=>rnd(2)?m.write8(a,rnd(256),5):m.write16(a&~1,rnd(65536),5));safe(()=>m.read8(a,5));}m.runFrame();m.takeAudio();}assert.ok(m.frames===60);}
});
