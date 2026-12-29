'use strict';
/* G3P PICO V1 alone: registers, packets, pixels, native formats. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{createHash}=require('node:crypto');
const O=path.join(__dirname,'../../optional/g3p/'),{G3P,ERROR,STATUS:S,CONTROL:C}=require(O+'G3P-Core.js'),{HOSTS,zxRegister}=require(O+'G3P-Hosts.js');
const lo=v=>v&255,hi=v=>v>>8&255,w=(...v)=>v.flatMap(x=>[lo(x),hi(x)]),packet=(op,...d)=>[op,d.length,...d];
const make=(host='c64',profile)=>{const g=new G3P({host,hostClock:1000000});if(profile)g.write(3,profile);return g;};
const send=(g,...p)=>{for(const b of p.flat()){g.write(1,b);if(g.count>3000)g.run(1e7);}g.run(1e9);return g;},drain=g=>{const m=new Map();while(g.dmaLeft){const v=g.dmaByte();m.set(g.dmaTo,v);}return m;};
const grid=g=>Array.from({length:g.height},(_,y)=>Array.from({length:g.width},(_,x)=>g.pixel(x,y))),area=(g,c)=>grid(g).flat().filter(v=>v===c).length;
const solid=(id,c)=>packet(2,id,0,c,0,1,0);
const SCENE=[1,1,0, 2,6,1,1,1,2,4,42, 2,6,2,0,3,3,1,0, 3,9,...w(12,12,100,60),1, 4,7,...w(64,18,70),2, 6,13,...w(34,72,64,26,96,72),2, 15,0]; // the stream of the specification
let seed=5;const rnd=(a,b)=>{seed=(seed*1103515245+12345)&0x7fffffff;return a+(seed>>8)%(b-a+1);};
test('registers: identity, profile, sticky errors that only a reset clears',()=>{
 const g=make();assert.deepEqual([g.read(4),g.read(5),g.read(6),g.read(7),g.read(3),g.read(0)],[0x50,3,0,3,2,S.READY]);
 for(const [stream,code] of [[packet(0x40),ERROR.OPCODE],[[1,2,0,0],ERROR.LENGTH],[packet(1,16),ERROR.PARAMETER],[packet(2,1,6,0,0,1,0),ERROR.PARAMETER],[packet(2,1,1,0,0,0,0),ERROR.PARAMETER],[packet(2,1,1,0,0,33,0),ERROR.PARAMETER],[packet(0x28,...w(0,0,0,0,0,0,0,0,0),249,0,0,0),ERROR.PARAMETER],[packet(0x21,...w(1,1,1,0)),ERROR.PARAMETER],
  [packet(9,3,...w(0,0),255),ERROR.ASSET],[packet(8,3,0,0,1),ERROR.ASSET],[packet(7,64,...w(8,8)),ERROR.PARAMETER],[packet(7,0,...w(0,8)),ERROR.PARAMETER],[[...packet(7,0,...w(256,530)),...packet(7,1,...w(256,15))],ERROR.POOL],[[...packet(7,0,...w(8,8)),...packet(8,0,...w(31),1,2)],ERROR.ASSET],[[...packet(7,0,...w(8,8)),...packet(7,0,...w(9,8))],ERROR.ASSET],[[...packet(7,0,...w(8,8)),...packet(9,0,...w(0,0),16)],ERROR.PARAMETER]]){
  const g=send(make(),stream);assert.equal(g.read(6),code,JSON.stringify(stream.slice(0,8)));assert.equal(g.read(0),S.ERROR);send(g,packet(1,3));assert.equal(g.pixel(0,0),0,'nothing is drawn after an error');g.write(2,C.RESET);assert.equal(g.read(0),S.READY);send(g,packet(1,3));assert.equal(g.pixel(0,0),3);}
 g.write(3,9);assert.equal(g.read(6),ERROR.PROFILE);const q=make();q.write(1,1);q.write(3,5);assert.equal(q.read(6),ERROR.PROFILE,'profile only when idle');
});
test('queue: room for a whole packet, overflow, bytes one by one, time',()=>{
 const g=make();for(let i=0;i<4096-257+1;i++)assert.ok(g.read(0)&S.READY||i>4096-257,String(i)),g.write(1,i%3===0?1:i%3===1?1:2);assert.ok(!(g.read(0)&S.READY));for(let i=0;i<256;i++)g.write(1,0);assert.equal(g.read(6),0);g.write(1,0);assert.equal(g.read(6),ERROR.OVERFLOW);
 const s=make();for(const b of packet(1,2)){s.write(1,b);s.run(1000);}assert.equal(s.pixel(5,5),2);s.write(1,1);s.run(1e6);assert.ok(s.read(0)&S.BUSY,'half a packet');s.write(2,C.RESET);assert.ok(!(s.read(0)&S.BUSY));
 const t=make();for(const b of [...packet(1,1),...packet(1,2)])t.write(1,b);t.run(100);assert.equal(t.pixel(0,0),1);assert.ok(t.read(0)&S.BUSY);t.run(5000);assert.equal(t.pixel(0,0),2);t.run(5000);assert.ok(!(t.read(0)&S.BUSY));t.last=0;t.sync(10);t.sync(5);assert.equal(t.last,5);
});
test('present: transfer by itself, HOLD and COMMIT, the next frame waits in the queue, two banks on the Atari',()=>{
 const g=make();send(g,packet(1,1),packet(15));assert.equal(g.dmaLeft,8000);assert.ok(!(g.read(0)&S.DONE));const m=drain(g);assert.equal(m.size,8000);assert.deepEqual([Math.min(...m.keys()),Math.max(...m.keys())],[0x2000,0x3f3f]);assert.ok([...m.values()].every(v=>v===0x55));assert.ok(g.read(0)&S.DONE);g.write(2,C.ACK);assert.ok(!(g.read(0)&S.DONE));
 g.write(2,C.COMMIT);assert.equal(g.dmaLeft,0,'nothing to commit');g.write(2,C.HOLD);send(g,packet(1,2),packet(15),packet(1,3),packet(15));assert.equal(g.read(0)&(S.STAGED|S.BUSY|S.DONE),S.STAGED|S.BUSY);assert.equal(g.pixel(0,0),3,'the canvas is already free');g.write(2,C.COMMIT);g.run(1e6);assert.equal(g.count,2,'second present waits for the transfer');assert.equal(drain(g).get(0x2000),0xaa);g.run(1e6);assert.ok(g.read(0)&S.STAGED);
 const x=make('xe');assert.equal(x.read(7),7);send(x,packet(1,1),packet(15));assert.equal(x.read(0)&(S.STAGED|S.DONE),S.STAGED|S.DONE);assert.equal(x.window(0xa000),0);x.write(2,C.COMMIT);assert.equal(x.window(0xa000),0x55);send(x,packet(1,2),packet(15));assert.equal(x.window(0xb000),0x55);x.write(2,C.COMMIT);assert.equal(x.window(0xb000),0xaa);assert.equal(x.mapped,false);x.write(2,C.MAP);x.write(2,C.RESET);assert.equal(x.mapped,true,'a reset of the card does not pull the window from under ANTIC');x.power();assert.equal(x.mapped,false);
});
test('rectangles and spans: half open, clipped, whole signed range',()=>{
 const g=make('c64',5);send(g,solid(1,1),solid(2,2),solid(3,3),packet(3,...w(-5,-5,8,8),1),packet(3,...w(155,195,65535,65535),2),packet(4,...w(7,10,12),3),packet(5,...w(9,20,23),3),packet(4,...w(7,12,10),3),packet(5,...w(-1,0,9),3),packet(3,...w(50,50,0,9),3));
 assert.equal(area(g,1),9);assert.equal(area(g,2),25);assert.equal(area(g,3),5);assert.deepEqual([g.pixel(7,10),g.pixel(7,11),g.pixel(7,12),g.pixel(20,9),g.pixel(22,9),g.pixel(23,9)],[3,3,0,3,3,0]);
 for(let i=0;i<300;i++){const x=rnd(-20,170),y=rnd(-20,210),W=rnd(0,60),H=rnd(0,60);send(g,packet(1,0),packet(3,...w(x,y,W,H),1));const a=Math.max(0,Math.min(160,x+W)-Math.max(0,x))*Math.max(0,Math.min(200,y+H)-Math.max(0,y));assert.equal(area(g,1),a);}
});
test('triangles: the middle of a pixel decides, exactly, no gaps and no overlaps',()=>{
 const g=make('c64',5),tri=(p,m)=>packet(6,...w(...p),m);
 for(let i=0;i<400;i++){
  const big=i%5===0,R=()=>big?rnd(-300,400):rnd(-10,180),p=[R(),R(),R(),R(),R(),R()];send(g,packet(1,0),solid(1,1),tri(p,1));const [ax,ay,bx,by,cx,cy]=p.map(v=>v*2),e=(x0,y0,x1,y1,x,y)=>(x1-x0)*(y-y0)-(y1-y0)*(x-x0),full=e(ax,ay,bx,by,cx,cy);
  for(let y=0;y<200;y+=3)for(let x=0;x<160;x++){const X=2*x+1,Y=2*y+1,k=[e(ax,ay,bx,by,X,Y),e(bx,by,cx,cy,X,Y),e(cx,cy,ax,ay,X,Y)].map(v=>full<0?-v:v);const inside=full&&k.every(v=>v>0),outside=!full||k.some(v=>v<0);if(inside)assert.equal(g.pixel(x,y),1,p.join()+' at '+x+','+y);if(outside)assert.equal(g.pixel(x,y),0,p.join()+' at '+x+','+y);}
 }
 for(let i=0;i<150;i++){ // a fan around a point covers a rectangle once
  const X=rnd(1,159),Y=rnd(1,199),q=[0,0,160,0,160,200,0,200,0,0];let sum=0;for(let k=0;k<4;k++){send(g,packet(1,0),solid(1,1),tri([X,Y,...q.slice(k*2,k*2+4)],1));sum+=area(g,1);}assert.equal(sum,32000,X+','+Y);}
});
test('materials: patterns, origin of a rectangle, screen origin elsewhere, repeatable noise',()=>{
 const g=make('c64',5),rect=(k,scale,seed,x=0,y=0)=>{send(g,packet(1,0),packet(2,1,k,1,2,scale,seed),packet(3,...w(x,y,64,64),1));return grid(g);};let a=rect(1,4,0,3,5);assert.deepEqual([a[5][3],a[5][7],a[9][3],a[9][7]],[1,2,2,1]);
 a=rect(4,8,0);assert.deepEqual([a[0][3],a[3][0],a[3][3],a[8][5],a[5][8]],[2,2,1,2,2]);a=rect(5,4,0);assert.deepEqual([a[0][5],a[1][0],a[1][4],a[1][8],a[5][4],a[5][0],a[5][8]],[2,2,1,2,2,1,1]);
 a=rect(3,2,0);assert.deepEqual([a[0][0],a[2][0],a[2][9]],[1,2,2]);a=rect(3,2,1);assert.deepEqual([a[9][0],a[9][2]],[1,2]);a=rect(3,2,2);assert.deepEqual([a[0][2],a[1][1],a[2][2]],[2,2,1]);a=rect(3,2,3);assert.equal(a[2][2],a[3][3]);
 const n=rect(2,1,7).flat().filter(v=>v===2).length;assert.ok(n>700&&n<1350,'about a quarter: '+n);assert.deepEqual(rect(2,1,7),rect(2,1,7));assert.notDeepEqual(rect(2,1,7),rect(2,1,8));
 send(g,packet(1,0),packet(2,1,1,1,2,4,0),packet(4,...w(4,1,9),1),packet(5,...w(20,3,9),1),packet(6,...w(100,0,160,0,100,60),1));assert.deepEqual([g.pixel(4,1),g.pixel(4,4),g.pixel(3,20),g.pixel(4,20),g.pixel(100,0),g.pixel(100,4)],[2,1,2,1,2,1]);
});
test('wall columns keep the pattern in place whatever the distance and the clipping',()=>{
 const g=make('c64',5);send(g,packet(1,0),packet(2,1,5,1,2,8,0));for(const [x,h] of [[0,64],[4,128],[8,32],[12,512]]){const y0=100-h/2;send(g,packet(13,...w(x,y0,y0+h),4,1,3,...w(64*256/h)));for(let y=Math.max(0,y0);y<Math.min(200,y0+h);y++){const v=Math.floor((y-y0)*64/h),want=v%8===0||(3+(v>>3&1)*8)%16===0?2:1;assert.equal(g.pixel(x,y),want);assert.equal(g.pixel(x+3,y),want);}}
});
test('assets: upload in parts, key colour, scaling, repeating layer, release',()=>{
 const g=make('c64',5),A=Array.from({length:7*5},(_,i)=>i%16),bytes=[];for(let y=0;y<5;y++)for(let x=0;x<8;x+=2)bytes.push(A[y*7+x]<<4|(x+1<7?A[y*7+x+1]:9));
 send(g,packet(7,4,...w(7,5)),packet(8,4,...w(0),...bytes.slice(0,9)),packet(8,4,...w(9),...bytes.slice(9)),packet(1,14),packet(9,4,...w(20,30),3));for(let y=0;y<5;y++)for(let x=0;x<7;x++)assert.equal(g.pixel(20+x,30+y),A[y*7+x]===3?14:A[y*7+x]);
 send(g,packet(1,14),packet(10,4,...w(-3,-2,33,17),255));for(let y=0;y<15;y++)for(let x=0;x<30;x++)assert.equal(g.pixel(x,y),A[Math.floor((y+2)*5/17)*7+Math.floor((x+3)*7/33)]);assert.equal(g.pixel(30,0),14);
 send(g,packet(1,14),packet(11,4,...w(10,10,40,20,-4,-13),255));for(let y=0;y<20;y++)for(let x=0;x<40;x++)assert.equal(g.pixel(10+x,10+y),A[((y-13)%5+5)%5*7+((x-4)%7+7)%7]);assert.equal(g.pixel(50,10),14);
 send(g,packet(12),packet(7,0,...w(256,544)));assert.equal(g.read(6),0,'the whole pool again');send(g,packet(7,4,...w(1,1)));assert.equal(g.read(6),ERROR.POOL);
});
test('ZX picture: order of the lines, two colours in a cell, both bright or none',()=>{
 const g=make('zx');send(g,solid(1,2),solid(2,14),solid(3,1),packet(3,...w(4,8,4,4),1),packet(3,...w(4,8,1,2),2),packet(3,...w(5,8,1,1),3),packet(15));const m=drain(g);assert.equal(m.size,6912);assert.deepEqual([Math.min(...m.keys()),Math.max(...m.keys())],[0x4000,0x5aff]);
 const cell=[...Array(8)].map((_,y)=>m.get(0x4000|(16+y&0xc0)<<5|(y&7)<<8|(16+y&0x38)<<2|1)),at=m.get(0x5800+64+1);assert.equal(at>>3&7,2);assert.equal(at&7,6);assert.equal(at&64,0);assert.deepEqual(cell,[0xc0,0xc0,0xc0,0xc0,0,0,0,0]);
 const order=HOSTS.zx.order;assert.equal(new Set(Array.from({length:6912},(_,i)=>order(i))).size,6912);for(let i=0;i<6912;i++){const o=order(i),row=o<6144?(o>>8&0x18|o>>5&7):o-6144>>5;assert.equal(row,Math.floor(i/288),'cells of one row go together');}
 assert.deepEqual([0xd0bf,0xd1bf,0xd7bf,0x007f,0xff7f,0xd8bf,0xfe,0xfffd,0xbffd,0xdfff].map(zxRegister),[0,1,7,1,1,-1,-1,-1,-1,-1]);
});
test('C64 and Atari pictures: cells, doubled lines, the gap at 4 KB',()=>{
 for(const [host,profile] of [['c64',2],['c64',5],['xe',3],['xe',4],['xe',7]]){const g=make(host,profile);let s=[packet(1,0)];for(let c=1;c<4;c++)s.push(solid(c,c));for(let i=0;i<60;i++)s.push(packet(3,...w(rnd(0,g.width-1),rnd(0,g.height-1),rnd(1,30),rnd(1,30)),rnd(1,3)));send(g,...s,packet(15));let read;if(host==='c64'){const m=drain(g);read=(x,y)=>m.get(0x2000+(y>>3)*320+(x&0xfc)*2+(y&7))>>6-(x&3)*2&3;}else{g.write(2,C.COMMIT);read=(x,y)=>g.window(y<100?0xa000+y*40+(x>>2):0xb000+(y-100)*40+(x>>2))>>6-(x&3)*2&3;}
  const H=host==='c64'?200:192;for(let y=0;y<H;y++)for(let x=0;x<160;x++)assert.equal(read(x,y),g.pixel(Math.floor(x*g.width/160),Math.floor(y*g.height/H)),`${host} ${profile} ${x},${y}`);}
});
test('golden vectors: the scene of the specification gives the same bytes for ever',()=>{
 const sum=(host,p)=>{const g=make(host,p);send(g,SCENE);assert.equal(g.read(6),0);return createHash('sha256').update(g.sram.subarray(0,0x8000)).digest('hex').slice(0,16);};
 assert.deepEqual({zx:sum('zx',1),c64:sum('c64',2),xe:sum('xe',4)},GOLDEN);
});
const GOLDEN={zx:'75f79ff615e29a4f',c64:'601f6df764b1cf50',xe:'0d2a6f62f1ff5ef5'};
test('BURST: only what is new goes to the host, for two buffers too; whatever the card cannot know goes whole',()=>{
 const frame=(g,i)=>[packet(1,1),solid(2,2),packet(3,...w(10+i*3,20,18+i*3,40),2)],show=(g,mem)=>{send(g,packet(15));if(g.staged)g.write(2,C.COMMIT);const n=g.dmaLeft;for(const [a,v] of drain(g))mem.set(a,v);assert.ok(g.done);g.write(2,C.ACK);return n;};
 for(const host of ['c64','zx']){
  const g=make(host),p=make(host),a=new Map(),b=new Map();g.write(2,C.HOLD|C.BURST);let whole=0,most=0;
  for(let i=0;i<20;i++){send(g,...frame(g,i));send(p,...frame(p,i));const n=show(g,a),full=show(p,b);if(!i)assert.equal(n,full,'the first picture whole');else most=Math.max(most,n);whole=full;assert.deepEqual([...a].sort((x,y)=>x[0]-y[0]),[...b].sort((x,y)=>x[0]-y[0]),host+' picture '+i);}
  assert.ok(most>0&&most<whole/8,host+' '+most+' of '+whole);send(g,...frame(g,19));assert.equal(show(g,a),0,'the same picture is no work, but it is DONE');
  /* a reset forgets and turns it off */
  g.write(2,C.RESET);send(g,...frame(g,3));assert.equal(show(g,a),whole);send(g,...frame(g,3));assert.equal(show(g,a),whole);}
 /* a snapshot in the middle of a short transfer; a state from the time before BURST */
 const g=make();g.write(2,C.HOLD|C.BURST);send(g,...frame(g,0));show(g,new Map());send(g,...frame(g,4),packet(15));g.write(2,C.COMMIT);for(let i=0;i<5;i++)g.dmaByte();assert.ok(g.dmaLeft>0);const q=make();q.restore(g.state());assert.deepEqual([...drain(q)],[...drain(g)]);
 const old=g.state();for(const k of ['burst','skip','serial','toA','atA','toB','atB','fresh','older'])delete old[k];const o=make();o.restore(old);assert.equal(o.burst,false);
 assert.throws(()=>o.restore({...g.state(),fresh:[1]}));
 /* the Atari shows the memory of the card, there is nothing to send */
 const x=make('xe');x.write(2,C.BURST);assert.equal(x.burst,false);
});
