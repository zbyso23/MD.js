'use strict';
/* Test vectors of the G3P for a hardware version. node vectors.cjs <folder> writes, for every vector: name.g3p (host, profile, command stream: input of model.c),
 * name.stream.hex (the stream for $readmemh), name.canvas.hex and name.frames.hex (all finished pictures one after another in the format of the host).
 * node vectors.cjs alone prints the table of docs/TECH_SPEC.md. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),{createHash}=require('crypto'),{G3P}=require('../G3P-Core.js'),{HOSTS}=require('../G3P-Hosts.js');
const NAMES=['zx','c64','xe','a500','dream','st'],w=(...v)=>v.flatMap(x=>[x&255,x>>8&255]),k=(op,...d)=>[op,d.length,...d],SCENE=[1,1,0, 2,6,1,1,1,2,4,42, 2,6,2,0,3,3,1,0, 3,9,...w(12,12,100,60),1, 4,7,...w(64,18,70),2, 6,13,...w(34,72,64,26,96,72),2, 15,0];
const random=seed=>n=>{seed=Math.imul(seed,1103515245)+12345&0x7fffffff;return (seed>>>8)%n;};
/* a stream of n commands; wild: numbers from the whole range, not only around the picture */
function stream(seed,n,host,profile,ops,wild=6){
 const r=random(seed),v2=ops.some(o=>o>31)||!!HOSTS[host].v2,p=HOSTS[host].profiles[profile],out=[],any=()=>r(65536),X=()=>r(wild)?r(p.width+60)-30:any(),Y=()=>r(wild)?r(p.height+60)-30:any(),S=()=>r(wild)?r(90):any(),key=()=>r(2)?255:r(16),mat=()=>r(8),pt=()=>r(wild)?[r(2048)-1024,r(2048)-1024,r(2560)-256]:[any(),any(),any()],m=()=>[0,1,2,3].flatMap(c=>c)&&[...Array(12)].map((_,i)=>i%4===3?r(1024)-512:r(wild)?r(512)-256:any()),s8=()=>r(256),A=()=>r(4);
 if(v2)out.push(...k(0x20,0,0,2,0));for(let i=0;i<8;i++)out.push(...k(2,i,i<6?i:0,r(16),r(16),1+r(i&1?32:6),r(256)));
 for(let i=0;i<4;i++){const W=[8,13,32,21][i],H=[8,9,24,16][i],size=(W+1>>1)*H,d=[...Array(size)].map(()=>r(256));out.push(...k(7,i,...w(W,H)));for(let q=0;q<size;q+=200)out.push(...k(8,i,...w(q),...d.slice(q,q+200)));}
 if(v2){const list=[...k(2,9,1,3,12,2,0),...k(0x28,...w(-400,-400,0,400,-400,0,0,400,100),16,0,0,129),...k(0x22,...w(-90,-90,-50,90,-90,-50,0,90,50),9),...k(5,...w(9,3,70),2)];out.push(...k(7,8,...w(256,2)),...k(8,8,...w(5),...list));out.list=list.length;for(let i=16;i<24;i++)out.push(...k(2,i,0,i-8,0,1,0));out.push(...k(0x29,...w(256,0,0,0,0,256,0,0,0,0,256,1200)));}
 for(let i=0;i<n;i++){
  const op=ops[r(ops.length)];
  switch(op){
   case 1:if(!r(4))out.push(...k(1,r(16)));break;case 2:out.push(...k(2,r(8),r(6),r(16),r(16),1+r(32),r(256)));break;case 3:out.push(...k(3,...w(X(),Y(),S(),S()),mat()));break;case 4:out.push(...k(4,...w(X(),Y(),Y()),mat()));break;case 5:out.push(...k(5,...w(Y(),X(),X()),mat()));break;
   case 6:out.push(...k(6,...w(X(),Y(),X(),Y(),X(),Y()),mat()));break;case 9:out.push(...k(9,A(),...w(X(),Y()),key()));break;case 10:out.push(...k(10,A(),...w(X(),Y(),S(),S()),key()));break;case 11:out.push(...k(11,A(),...w(X(),Y(),S(),S(),any(),any()),key()));break;
   case 13:out.push(...k(13,...w(X(),Y(),Y()),r(20),mat(),r(256),...w(r(wild)?r(1200):any())));break;case 15:out.push(15,0);break;
   case 0x21:out.push(...k(0x21,...w(r(p.width),r(p.height),r(wild)?100+r(500):any(),r(wild)?64+r(300):1+r(65535))));break;case 0x22:out.push(...k(0x22,...w(...pt(),...pt(),...pt()),mat()));break;case 0x23:out.push(...k(0x23,...w(...m())));break;case 0x29:out.push(...k(0x29,...w(...m().map((v,q)=>q===11?600+r(1200):v))));break;
   case 0x24:out.push(...k(0x24,...w(X(),Y(),Y()),A(),...w(any(),any(),r(1500)-750),key()));break;case 0x25:out.push(...k(0x25,...w(Y(),X(),X()),A(),...w(any(),any(),r(1500)-750),key()));break;case 0x26:out.push(...k(0x26,8,...w(5,out.list)));break;case 0x27:out.push(...k(0x27,s8(),s8(),s8(),r(8)));break;
   case 0x28:out.push(...k(0x28,...w(...pt(),...pt(),...pt()),16,s8(),s8(),s8()));break;
  }
 }out.push(15,0);return out;
}
const FLAT=[1,2,3,4,5,13,15],SOLID=[6,6,6,6,6,2,2,3,15],COPY=[9,10,11,9,10,11,3,15],SPACE=[0x22,0x28,0x28,0x22,0x28,0x28,0x23,0x23,0x29,0x21,0x27,0x26,15],TEXTURE=[0x24,0x25,0x24,0x25,3,15],ALL=[1,2,3,4,5,13,6,6,9,10,11,15];
const VECTORS=[['scene-zx','zx',1,SCENE],['scene-c64','c64',2,SCENE],['scene-xe','xe',4,SCENE],
 ...[['flat','c64',5,FLAT],['triangle','c64',5,SOLID],['copy','c64',5,COPY],['all-zx','zx',1,ALL],['all-c64','c64',2,ALL],['all-xe-low','xe',3,ALL],['all-xe','xe',4,ALL],['v2-flat','a500',18,ALL],['v2-space','a500',18,SPACE],['v2-texture','a500',16,TEXTURE],['v2-all','a500',16,[...ALL,...SPACE,...TEXTURE]],['v2-high','a500',17,[...ALL,...SPACE,...TEXTURE]],['lite-space','dream',6,SPACE],['lite-all','dream',6,[...ALL,...SPACE,...TEXTURE]],['space-zx','zx',1,SPACE],['space-c64','c64',2,SPACE],['space-xe','xe',4,[...SPACE,...TEXTURE]],['space-xe-wide','xe',7,[...ALL,...SPACE,...TEXTURE]],['lite-st','st',8,[...ALL,...SPACE,...TEXTURE]]].map(([n,h,p,o],i)=>[n,h,p,stream(100+i,400,h,p,o)])];
/* plays a stream; every finished picture is taken away at once, as it would be with COMMIT in every blank */
function play(host,profile,bytes){
 const g=new G3P({host,hostClock:1e6}),frames=[];g.write(3,profile);const take=()=>{if(HOSTS[host].scanout){if(g.staged){g.write(2,4);const f=new Uint8Array(g.out);for(let i=0;i<g.out;i++)f[i]=g.L.bank?g.window(host==='xe'&&i>=4000?i+96:i):g.sram[g.L.stage+i];frames.push(f);}return;}if(g.dmaLeft){const f=new Uint8Array(g.out),base=HOSTS[host].base??0x20000;while(g.dmaLeft){const v=g.dmaByte();f[g.dmaTo-base]=v;}frames.push(f);}};
 for(const b of bytes){g.write(1,b);g.run(1e8);take();}return {code:g.code,canvas:g.sram.slice(0,g.stride*g.height),frames:Buffer.concat(frames),count:frames.length};
}
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,16),input=(host,profile,bytes)=>Buffer.from([NAMES.indexOf(host),profile,...bytes]);
const table=()=>VECTORS.map(([name,host,profile,bytes])=>{const q=play(host,profile,bytes);return `| ${name} | ${host} | ${profile} | ${bytes.length} | ${q.count} | \`${hash(q.canvas)}\` | \`${hash(q.frames)}\` |`;}).join('\n');
module.exports={VECTORS,play,input,table,stream,hash,ALL,SPACE,TEXTURE};
if(require.main===module){
 const dir=process.argv[2];if(!dir)console.log(table());else{fs.mkdirSync(dir,{recursive:true});const hex=b=>[...b].map(v=>v.toString(16).padStart(2,'0')).join('\n')+'\n';
  for(const [name,host,profile,bytes] of VECTORS){const q=play(host,profile,bytes),f=x=>path.join(dir,name+x);fs.writeFileSync(f('.g3p'),input(host,profile,bytes));fs.writeFileSync(f('.stream.hex'),hex(bytes));fs.writeFileSync(f('.canvas.hex'),hex(q.canvas));fs.writeFileSync(f('.frames.hex'),hex(q.frames));}
  fs.writeFileSync(path.join(dir,'noise.hex'),hex(Array.from({length:256},(_,i)=>i*(i+1)/2&255^0xa5)));console.log(VECTORS.length+' vektorů v '+dir);}
}
