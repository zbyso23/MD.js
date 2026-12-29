'use strict';
/* G3P V2 and the Amiga 500: space, stored lists, bitplanes, AUTOCONFIG, bus. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),path=require('node:path');
const O=path.join(__dirname,'../../optional/'),{G3P,ERROR,STATUS:S,CONTROL:C}=require(O+'g3p/G3P-Core.js'),{AmigaMachine}=require(O+'amiga/Amiga-Machine.js'),{assemble}=require(O+'m68k/MD-A68.js'),D=require(O+'m68k/c68/Disk-Images.js'),State=require(O+'m68k/Machine-State.js');
const un=f=>new Uint8Array(zlib.gunzipSync(Buffer.concat([...require('node:fs').readFileSync(O+f,'utf8').matchAll(/'([A-Za-z0-9+/=]{1000,})'/g)].map(m=>Buffer.from(m[1],'base64'))))),lo=v=>v&255,hi=v=>v>>8&255,w=(...v)=>v.flatMap(x=>[lo(x),hi(x)]),packet=(op,...d)=>[op,d.length,...d];
const make=()=>new G3P({host:'a500',hostClock:3546895}),send=(g,...p)=>{for(const b of p.flat()){g.write(1,b);if(g.count>12000)g.run(1e8);}g.run(1e9);return g;};
const target=a=>packet(0x20,a&255,a>>8&255,a>>16&255,a>>>24),solid=(id,c)=>packet(2,id,0,c,0,1,0),area=(g,c)=>{let n=0;for(let y=0;y<g.height;y++)for(let x=0;x<g.width;x++)if(g.pixel(x,y)===c)n++;return n;},camera=(cx,cy,f,near=128)=>packet(0x21,...w(cx,cy,f,near));
let seed=11;const rnd=(a,b)=>{seed=(seed*1103515245+12345)&0x7fffffff;return a+(seed>>8)%(b-a+1);};
test('V2: identity, errors, memory by resolution, everything of V1',()=>{
 const g=make();assert.deepEqual([g.read(4),g.read(5),g.read(7),g.read(3)],[0x50,3,19,16]);assert.equal(g.sram.length,262144);send(g,packet(1,5),packet(3,...w(10,10,20,20),0));assert.equal(g.pixel(0,0),5);assert.equal(area(g,0),400);
 for(const [s,e] of [[target(3),ERROR.PARAMETER],[packet(15),ERROR.PARAMETER],[camera(0,0,1,0),ERROR.PARAMETER],[packet(0x27,0,0,0,8),ERROR.PARAMETER],[packet(0x24,...w(0,0,9),1,...w(0,0,1),255),ERROR.ASSET],[packet(0x26,1,...w(0,4)),ERROR.ASSET],[packet(0x28,...new Array(18).fill(1),250,0,0,1),ERROR.PARAMETER]]){const q=send(make(),s);assert.equal(q.read(6),e,JSON.stringify(s));}
 const pool=(p,k)=>{const q=make();q.write(3,p);for(let i=0;i<k;i++)send(q,packet(7,i,...w(320,200)));return q.read(6);};assert.equal(pool(16,4),0,'four backgrounds of 320 x 200 with a low resolution');assert.equal(pool(16,5),ERROR.POOL);assert.equal(pool(17,2),0);assert.equal(pool(17,3),ERROR.POOL);
 const v1=new G3P({host:'c64',hostClock:1e6});for(const b of [...target(4),...packet(0x21,...w(80,50,100,128)),...packet(2,7,0,3,0,1,0),...packet(0x22,...w(-256,-256,512,256,-256,512,0,256,512),7)])v1.write(1,b);v1.run(1e6);assert.equal(v1.read(6),0);assert.ok(area(v1,3)>900,'V1 has the commands of space too');
});
test('V2: projection, matrices one after another, saturation',()=>{
 const g=make();send(g,solid(1,1),camera(160,128,128),packet(0x22,...w(-256,-256,1024,256,-256,1024,0,256,1024),1));/* the triangle of the specification: x 128 to 192, y 96 to 160 */
 assert.deepEqual([g.pixel(128,96),g.pixel(191,96),g.pixel(127,96),g.pixel(192,96),g.pixel(160,95),g.pixel(160,158),g.pixel(160,160)],[1,1,0,0,0,1,0]);assert.ok(Math.abs(area(g,1)-2048)<40);
 for(let i=0;i<200;i++){const V=Array.from({length:12},(_,k)=>k%4===3?rnd(-2000,2000):rnd(-256,256)),B=Array.from({length:12},(_,k)=>k%4===3?rnd(-2000,2000):rnd(-256,256));send(g,packet(0x29,...w(...V)),packet(0x23,...w(...B)));for(let r=0;r<3;r++)for(let c=0;c<4;c++){const real=[0,1,2].reduce((s,k)=>s+V[r*4+k]*B[k*4+c],0)/256+(c===3?V[r*4+3]:0);assert.ok(Math.abs(g.matrix[r*4+c]-real)<=1);}}
 send(g,packet(0x29,...w(32767,0,0,32767,0,256,0,0,0,0,256,0)),packet(0x23,...w(32767,0,0,32767,0,256,0,0,0,0,256,0)));assert.equal(g.matrix[0],32767);assert.equal(g.matrix[3],32767);send(g,packet(0x22,...w(32767,-32768,1,-32768,32767,1,32767,32767,200),1));assert.equal(g.read(6),0);
});
test('V2: the near plane cuts exactly, nothing behind the camera is ever drawn',()=>{
 const g=make(),inside=(p,x,y)=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],c=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(c)<1.5*Math.hypot(b[0]-a[0],b[1]-a[1]))return null;if(s&&Math.sign(c)!==s)return false;s=Math.sign(c);}return true;};
 for(let k=0;k<300;k++){const p=[0,1,2].map(()=>[rnd(-900,900),rnd(-900,900),rnd(-700,1500)]),near=rnd(60,400);send(g,packet(1,0),solid(1,1),camera(160,128,100,near),packet(0x22,...w(...p.flat()),1));
  const poly=[];for(let i=0;i<3;i++){const a=p[i],b=p[(i+1)%3];if(a[2]>=near)poly.push(a);if((a[2]>=near)!==(b[2]>=near)){const t=(near-a[2])/(b[2]-a[2]);poly.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near]);}}const q=poly.map(([x,y,z])=>[160+100*x/z,128+100*y/z]);if(!poly.length){assert.equal(area(g,1),0);continue;}
  for(let y=2;y<256;y+=7)for(let x=1;x<320;x+=7){const want=inside(q,x+.5,y+.5);if(want!==null)assert.equal(!!g.pixel(x,y),want,JSON.stringify(p)+' '+near+' at '+x+','+y);}}
});
test('V2: a normal hides the far side and brings light; a list plays the same as the commands',()=>{
 const g=make();for(let i=0;i<8;i++)send(g,solid(8+i,8+i));send(g,camera(160,128,128),packet(0x27,0,0,-127,0));const front=[-256,-256,1024,256,-256,1024,0,256,1024],back=[-256,-256,1024,0,256,1024,256,-256,1024],seen=n=>{for(let c=1;c<16;c++)if(area(g,c))return c;return 0;};
 for(const [n,want] of [[[0,0,-127],15],[[0,0,-90],13],[[0,0,-16],8],[[0,0,127],8]]){send(g,packet(1,0),packet(0x28,...w(...front),8,...n.map(lo)));assert.equal(seen(),want,String(n));}send(g,packet(1,0),packet(0x28,...w(...back),8,0,0,129));assert.equal(seen(),0,'the far side');send(g,packet(1,0),packet(0x27,0,0,0,3),packet(0x28,...w(...front),8,0,0,129));assert.equal(seen(),11,'ambient');
 const list=[packet(0x23,...w(200,0,100,30,0,256,0,0,-100,0,200,500)),packet(0x28,...w(...front),8,0,0,129),packet(3,...w(5,5,9,9),12)].flat(),a=make(),b=make();for(const q of [a,b])for(let i=0;i<8;i++)send(q,solid(8+i,8+i));send(a,...[camera(160,128,128)],list);send(b,camera(160,128,128),packet(7,40,...w(list.length*2+20,1)),packet(8,40,...w(10),...list),packet(0x26,40,...w(10,list.length)));assert.equal(b.read(6),0);assert.deepEqual(b.sram.subarray(0,40960),a.sram.subarray(0,40960));assert.ok(area(a,12)>=81);
 for(const bad of [packet(0x26,1,0,0,1,0),packet(15),packet(12),[1,2,0,0],[0x70,0],[3,9,1]]){const q=send(make(),packet(7,1,...w(64,1)),packet(8,1,...w(0),...bad),packet(0x26,1,...w(0,bad.length)));assert.ok(q.read(6)===ERROR.OPCODE||q.read(6)===ERROR.LENGTH,JSON.stringify(bad));}
});
test('V2: textured spans repeat, step back, skip the key',()=>{
 const g=make(),T=(x,y)=>(x*3+y*5)%16,d=[];for(let y=0;y<16;y++)for(let x=0;x<16;x+=2)d.push(T(x,y)<<4|T(x+1,y));send(g,packet(7,1,...w(16,16)),packet(8,1,...w(0),...d),packet(1,0),packet(0x24,...w(50,-3,90),1,...w(5<<8,700,-130),255));for(let y=0;y<90;y++)assert.equal(g.pixel(50,y),T(5,((700-130*(y+3)>>8)%16+16)%16));
 send(g,packet(1,2),packet(0x25,...w(60,300,400),1,...w(0,7<<8,512),T(4,7)));for(let x=300;x<320;x++){const c=T((x-300)*2%16,7);assert.equal(g.pixel(x,60),c===T(4,7)?2:c);}
});
const rom=un('amiga/AROS-ROM.js'),ADF=(()=>{const src=` dc.b "DOS",0
 dc.l 0,880
 lea dos(pc),a1
 moveq #0,d0
 move.l 4.w,a6
 jsr -552(a6)
 move.l d0,a6
 sub.l a0,a0
 move.l #2011,d0
 moveq #1,d1
 jsr -72(a6)
 move.l d0,$d0
 beq none
 move.l d0,a0
 move.l 32(a0),$d4
none: bra none
dos: dc.b "expansion.library",0
 even
`,r=assemble(src),b=new Uint8Array(1024);b.set(r.image);let s=0;for(let i=0;i<1024;i+=4){s+=(b[i]<<24|b[i+1]<<16|b[i+2]<<8|b[i+3])>>>0;if(s>0xffffffff)s=s-4294967296+1;}s=~s>>>0;b.set([s>>>24,s>>>16&255,s>>>8&255,s&255],4);const adf=new Uint8Array(901120);adf.set(b);return adf;})();
const run=(m,n)=>{for(let i=0;i<n;i++){m.runFrame();m.takeAudio();}},long=(m,a)=>(m.chip[a]<<24|m.chip[a+1]<<16|m.chip[a+2]<<8|m.chip[a+3])>>>0;
test('Amiga: the system finds the board by itself and tells the program where it is; without the card there is nothing',()=>{
 for(const g3p of [true,false]){const m=new AmigaMachine({rom,g3p});m.chip[0xd0]=1;m.insert(0,ADF.slice(),'t');run(m,420);if(g3p){assert.equal(m.boardAt,0xe90000);assert.equal(long(m,0xd4),0xe90000);assert.equal(m.read8(0xe90008),0x50);}else assert.equal(long(m,0xd0),0);}
});
/* the program of the specification, 68000 side */
const PROGRAM=` move.l #$e90000,a5
 move.l #$40000,a2
 cmp.b #$50,8(a5)
 bne fail
 move.b #1,4(a5)
 move.b #$10,6(a5)
 moveq #$20,d0
 bsr putbyte
 moveq #4,d0
 bsr putbyte
 move.l a2,d2
 moveq #3,d3
ptr: move.b d2,d0
 bsr putbyte
 lsr.l #8,d2
 dbra d3,ptr
 lea stream(pc),a0
 move.w #streamend-stream-1,d3
send: move.b (a0)+,d0
 bsr putbyte
 dbra d3,send
wait: move.b (a5),d1
 btst #7,d1
 bne fail
 btst #2,d1
 beq wait
 move.w #$600d,$3fffe
stop: bra stop
fail: move.w #$bad0,$3fffe
 bra fail
putbyte: btst #0,(a5)
 beq putbyte
 move.b d0,2(a5)
 rts
stream: dc.b 1,1,0,2,6,1,0,3,3,1,0,$21,8,$a0,0,$80,0,$80,0,$80,0,$22,19,0,$ff,0,$ff,0,4,0,1,0,$ff,0,4,0,0,0,1,0,4,1,15,0
streamend:
`;
const bare=o=>{const m=new AmigaMachine({rom,g3p:true,...o});m.boardAt=0xe90000;m.overlay=false;m.intena=0;m.updateIrq();m.ciaa.pra=0;m.dmacon=0;return m;},start=(m,src,at=0x20000)=>{const p=assemble(src,{origin:at});m.chip.set(p.image,at);m.cpu.sr=0x2700;m.cpu.a[7]=0x7f000;m.cpu.stopped=false;m.cpu.jump(at);return p;};
test('Amiga: the program of the specification draws four bitplanes, only where it was told',()=>{
 const m=bare();const q=new AmigaMachine({rom,g3p:true});void q;start(m,PROGRAM);const before=m.chip.slice();run(m,4);assert.equal(m.chip[0x3fffe]<<8|m.chip[0x3ffff],0x600d);
 for(let y=0;y<256;y++)for(let x=0;x<320;x++){let c=0;for(let p=0;p<4;p++)c|=(m.chip[0x40000+p*10240+y*40+(x>>3)]>>7-(x&7)&1)<<p;assert.equal(c,m.g3p.pixel(x,y));}assert.ok(area(m.g3p,3)>1900);
 for(let a=0;a<0x7e000;a++)if((a<0x40000||a>=0x4a000)&&a!==0x3fffe&&a!==0x3ffff&&m.chip[a]!==before[a])assert.fail('written at '+a.toString(16));
});
test('Amiga: burst port in both byte orders, price of a transfer, the 68000 and the screen share the bus',()=>{
 const cost=(planes,src)=>{const m=bare();m.write16(0xe90020,0x2004);for(const v of [0x0000,0x0400])m.write16(0xe90020,v);m.write16(0xe90040,0x0101);m.write16(0xe90020,0x050f);m.write16(0xe90022,0);m.dmacon=planes?0x300:0;m.bplcon=[planes<<12,0,0];m.diwstrt=0x2c81;m.diwstop=0x2cc1;m.ddfstrt=0x38;m.ddfstop=0xd0;start(m,src);let n=0;const f0=m.cck;while(m.g3p.stats.bytes<40960&&n++<400000){m.cpu.step();m.sync();}assert.equal(m.g3p.code,0);assert.equal(m.chip[0x40000],255);assert.equal(m.chip[0x40000+10240],0);assert.equal(m.chip[0x40000+20480],255);const from=m.g3p.stats.clocks/25e6*3546895;return m.cck-f0-from;};
 const idle=cost(0,'x: bra x'),shown=cost(4,'x: bra x');assert.ok(idle>40960&&idle<56000,'idle '+idle);assert.ok(shown>=idle&&shown<68000,'with four planes '+shown);
 const m=bare();m.write16(0xe90020,0x2004);m.write16(0xe90020,0);m.write16(0xe90020,0x0400);m.write16(0xe90020,0x0f00);start(m,'x: addq.l #1,d0\n bra x');m.cpu.d[0]=0;let longest=0;for(let i=0;i<60000&&m.g3p.stats.bytes<40960;i++){const t=m.cck;m.cpu.step();m.sync();longest=Math.max(longest,m.cck-t);}assert.equal(m.g3p.stats.bytes,40960);assert.ok(m.cpu.d[0]>300,'turns of the 68000: '+m.cpu.d[0]);assert.ok(longest<260,'longest hold '+longest);
});
test('Amiga: a snapshot in the middle of a transfer goes on to the same picture',()=>{
 const m=bare();start(m,PROGRAM);let n=0;while(!m.g3p.dmaLeft&&n++<1e6)m.cpu.step(),m.sync();for(let i=0;i<40;i++)m.cpu.step(),m.sync();assert.ok(m.g3p.dmaLeft>0);const s=JSON.parse(JSON.stringify(State.save(m,{roms:[rom]}))),q=new AmigaMachine({rom,g3p:true});State.load(q,s,{roms:[rom]});run(m,3);run(q,3);assert.deepEqual(q.chip,m.chip);assert.equal(q.g3p.stats.bytes,40960);
});
test('BURST on the V2: two buffers in turn, a third one, another resolution',()=>{
 const g=make(),p=make(),mem=[new Map(),new Map()],at=i=>[0x40000,0x50000,0x60000][i],draw=(q,i,to)=>{send(q,target(at(to)),packet(1,1),solid(2,2),packet(3,...w(20+i*2,30,60+i*2,90),2),packet(15));if(q.staged)q.write(2,C.COMMIT);},go=(q,m)=>{const n=q.dmaLeft;while(q.dmaLeft){const v=q.dmaByte();m.set(q.dmaTo,v);}q.write(2,C.ACK);return n;};
 g.write(2,C.HOLD|C.BURST);const sizes=[];for(let i=0;i<12;i++){draw(g,i,i&1);draw(p,i,i&1);sizes.push(go(g,mem[0]));assert.equal(go(p,mem[1]),40960);for(const [a,v] of mem[1])if(mem[0].get(a)!==v)assert.fail('picture '+i+' address '+a);}
 assert.deepEqual(sizes.slice(0,2),[40960,40960]);assert.ok(sizes.slice(2).every(n=>n>0&&n<4000&&n%2===0),sizes.join());
 draw(g,12,2);assert.equal(go(g,mem[0]),40960,'a buffer it has not seen');draw(g,13,2);assert.ok(go(g,mem[0])<4000);
 g.write(3,18);draw(g,14,2);assert.equal(go(g,mem[0]),32000,'another resolution');
});
