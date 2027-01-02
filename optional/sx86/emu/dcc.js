/* SuperXT DREAM: DreamCodec DCC-1 (SPEC 16-20): RAW, RLE8, RLE16, LZSS, the DCC1 header, a queue of eight jobs and the
 * services of INT 60h. Registers: docs/DCC.md. The codecs are plain functions, build scripts use them too. GPL-3.0-only. */
(function(root){'use strict';
const CODEC={RAW:0,RLE8:1,RLE16:2,LZSS:3},OP={COPY:0,ENCODE:1,DECODE:2,SIZE:3,VALIDATE:4},FLAG={IRQ:1,FALLBACK:2,HEADER:4,TRANSPARENT:8,TWOD:16,SWAP_IN:32,SWAP_OUT:64,WRITEBACK:128};
const ERR={OK:0,COMMAND:1,CODEC:2,DESCRIPTOR:3,SOURCE:4,TARGET:5,SOURCE_RANGE:6,TARGET_RANGE:7,OVERFLOW:8,CORRUPT:9,REFERENCE:10,ALIGN:11,MODE:12,FULL:13,BUSY:14,ABORTED:18,JOB:19,HEADER:20,SELFTEST:21};
const MAX=65536,MAGIC=[0x44,0x43,0x43,0x31];
/* bus clocks per raw byte: [encode, decode], from the TURBO targets of SPEC 20.4 */
const CLOCKS=[[9/16,9/16],[2,1],[1,.5],[10,2]];
class CodecError extends Error{constructor(code){super('DCC error '+code);this.code=code;}}
const fail=code=>{throw new CodecError(code);};

function rleEncode(src,unit){
 if(src.length%unit)fail(ERR.ALIGN);
 const out=[],n=src.length/unit,same=(a,b)=>src[a*unit]===src[b*unit]&&(unit===1||src[a*2+1]===src[b*2+1]),run=i=>{let k=1;while(i+k<n&&k<128&&same(i,i+k))k++;return k;};
 const put=(i,k)=>{for(let j=i*unit;j<(i+k)*unit;j++)out.push(src[j]);};
 for(let i=0;i<n;){
  const r=run(i);
  if(r>=3){out.push(128|r-1);put(i,1);i+=r;continue;}
  let k=0;while(i+k<n&&k<128&&run(i+k)<3)k++;out.push(k-1);put(i,k);i+=k;
 }
 return Uint8Array.from(out);
}
/* raw: the size that has to come out, or undefined for as much as the stream holds */
function rleDecode(src,unit,raw){
 const out=new Uint8Array(raw??MAX);let i=0,o=0;
 while(i<src.length&&(raw===undefined||o<raw)){
  const c=src[i++],k=(c&127)+1,bytes=c&128?unit:k*unit;
  if(i+bytes>src.length)fail(ERR.CORRUPT);if(o+k*unit>out.length)fail(ERR.OVERFLOW);
  if(c&128)for(let j=0;j<k*unit;j++)out[o++]=src[i+j%unit];else for(let j=0;j<bytes;j++)out[o++]=src[i+j];
  i+=bytes;
 }
 if(raw!==undefined&&(o!==raw||i!==src.length))fail(ERR.CORRUPT);
 return out.slice(0,o);
}
function lzssEncode(src){
 const out=[],table=new Uint16Array(2048).fill(0xffff),n=src.length;
 const hash=p=>((src[p]*251)^(src[p+1]*31)^src[p+2])&0x7ff,note=p=>{if(p+2<n&&p<0xffff)table[hash(p)]=p;};
 for(let i=0,flags=0,bit=8;i<n;){
  if(bit===8){flags=out.push(0)-1;bit=0;}
  let len=0,dist=0;
  if(i+2<n){const c=table[hash(i)];if(c!==0xffff&&i-c<=4096){while(len<18&&i+len<n&&src[c+len]===src[i+len])len++;dist=i-c;}}
  if(len>=3){const ref=(dist-1)|(len-3)<<12;out.push(ref&255,ref>>8);for(let j=0;j<len;j++)note(i+j);i+=len;}
  else{out[flags]|=1<<bit;out.push(src[i]);note(i);i++;}
  bit++;
 }
 return Uint8Array.from(out);
}
function lzssDecode(src,raw){
 const out=new Uint8Array(raw??MAX);let i=0,o=0;
 while(i<src.length){
  const flags=src[i++];
  for(let bit=0;bit<8&&i<src.length;bit++){
   if(flags>>bit&1){if(o>=out.length)fail(ERR.OVERFLOW);out[o++]=src[i++];continue;}
   if(i+2>src.length)fail(ERR.CORRUPT);const ref=src[i]|src[i+1]<<8,dist=(ref&0xfff)+1,len=(ref>>12)+3;i+=2;
   if(dist>o)fail(ERR.REFERENCE);if(o+len>out.length)fail(ERR.OVERFLOW);for(let j=0;j<len;j++,o++)out[o]=out[o-dist];
  }
 }
 if(raw!==undefined&&o!==raw)fail(ERR.CORRUPT);
 return out.slice(0,o);
}
function encode(codec,src){switch(codec){case 0:return src.slice();case 1:return rleEncode(src,1);case 2:return rleEncode(src,2);case 3:return lzssEncode(src);}return fail(ERR.CODEC);}
function decode(codec,src,raw){switch(codec){case 0:if(raw!==undefined&&src.length!==raw)fail(ERR.CORRUPT);return src.slice();case 1:return rleDecode(src,1,raw);case 2:return rleDecode(src,2,raw);case 3:return lzssDecode(src,raw);}return fail(ERR.CODEC);}
const le32=(b,o)=>(b[o]|b[o+1]<<8|b[o+2]<<16|b[o+3]<<24)>>>0;
/* a DCC1 block: 16 bytes of header and the data; RAW is kept when packing saves nothing */
function pack(codec,src,fallback=true){
 let data=encode(codec,src);if(fallback&&data.length>=src.length){codec=0;data=src;}
 const out=new Uint8Array(16+data.length),v=new DataView(out.buffer);out.set(MAGIC);out[4]=codec;v.setUint32(8,src.length,true);v.setUint32(12,data.length,true);out.set(data,16);return out;
}
function header(b){
 if(b.length<16||MAGIC.some((c,i)=>b[i]!==c))fail(ERR.HEADER);
 const h={codec:b[4],raw:le32(b,8),packed:le32(b,12)};if(h.codec>3||h.raw>MAX||h.packed+16>b.length)fail(ERR.HEADER);return h;
}
const swap16=b=>{if(b.length&1)fail(ERR.ALIGN);for(let i=0;i<b.length;i+=2){const t=b[i];b[i]=b[i+1];b[i+1]=t;}return b;};

class DCC{
 constructor(card){this.card=card;this.reg=new Uint8Array(32);this.queue=[];this.clocks=0;this.ready=false;this.error=0;this.result=0;this.job=0;}
 w(r){return this.reg[r]|this.reg[r+1]<<8;}
 /* one descriptor of 48 bytes in a space: what it says, or an error code */
 read(space,at){
  const m=this.card.dma.space(space);if(!m||at+48>m.length)return null;
  const b=m.slice(at,at+48),u16=o=>b[o]|b[o+1]<<8;
  return {mem:m,at,space,op:b[0],codec:b[1],flags:u16(2),from:u16(4),to:u16(6),src:le32(b,8),dst:le32(b,12),size:le32(b,16),capacity:le32(b,20),raw:le32(b,24),row:u16(28),height:u16(30),stride:le32(b,32),key:u16(36),id:u16(38)};
 }
 /* does the job at once; returns {size, error, fallback} and its time in bus clocks */
 run1(d){
  let size=0,clocks=16,fallback=false;
  try{
   if(d.op>4)fail(ERR.COMMAND);if(d.codec>3)fail(ERR.CODEC);
   const source=this.card.dma.space(d.from);if(!source)fail(ERR.SOURCE);if(d.src+d.size>source.length)fail(ERR.SOURCE_RANGE);
   if(d.size>MAX+MAX/8+16)fail(ERR.DESCRIPTOR);
   let data=source.slice(d.src,d.src+d.size),codec=d.op===OP.COPY?0:d.codec,out;
   if(d.flags&FLAG.SWAP_IN)swap16(data);
   const encoding=d.op===OP.ENCODE||d.op===OP.SIZE;
   if(encoding){
    if(data.length>MAX)fail(ERR.DESCRIPTOR);
    if(d.flags&FLAG.HEADER)out=pack(codec,data,!!(d.flags&FLAG.FALLBACK));
    else{out=encode(codec,data);if(d.flags&FLAG.FALLBACK&&out.length>=data.length){out=data;fallback=true;}}
    clocks+=data.length*CLOCKS[d.codec][0];
   }else{
    let raw=d.raw||undefined;
    if(d.flags&FLAG.HEADER){const h=header(data);codec=h.codec;raw=h.raw;data=data.slice(16,16+h.packed);}
    if(raw>MAX)fail(ERR.DESCRIPTOR);
    out=decode(codec,data,raw);if(out.length>MAX)fail(ERR.DESCRIPTOR);clocks+=out.length*CLOCKS[codec][1];
   }
   size=out.length;
   if(d.flags&FLAG.SWAP_OUT)swap16(out);
   if(d.op===OP.SIZE||d.op===OP.VALIDATE)return {size,error:0,clocks,fallback};
   this.write(d,out,codec);
   return {size,error:0,clocks,fallback};
  }catch(e){if(!(e instanceof CodecError))throw e;return {size:0,error:e.code,clocks,fallback};}
 }
 write(d,out,codec){
  const to=this.card.dma.space(d.to);if(!to||d.to===7)fail(ERR.TARGET);
  const two=d.flags&FLAG.TWOD,row=two?d.row:out.length,rows=two?d.height:1,stride=two?d.stride:0;
  if(two&&(!row||row*rows!==out.length))fail(ERR.DESCRIPTOR);if(out.length>d.capacity)fail(ERR.OVERFLOW);
  const end=d.dst+(rows?stride*(rows-1)+row:0);if(end>to.length||d.to===0&&end>0xf0000)fail(ERR.TARGET_RANGE);
  const clear=d.flags&FLAG.TRANSPARENT,unit=codec===2?2:1,lo=d.key&255,hi=d.key>>8;
  for(let y=0,i=0;y<rows;y++)for(let x=0,p=d.dst+y*stride;x<row;x+=unit,i+=unit){
   if(clear&&out[i]===lo&&(unit===1||out[i+1]===hi))continue;
   to[p+x]=out[i];if(unit===2)to[p+x+1]=out[i+1];
  }
 }
 finish(d,r){
  this.result=r.size;this.error=r.error;this.job=d.id;this.ready=true;
  if(d.flags&FLAG.WRITEBACK){const v=new DataView(new ArrayBuffer(8));v.setUint32(0,r.size,true);v.setUint16(4,(r.error?2:1)|(r.fallback?4:0),true);v.setUint16(6,r.error,true);d.mem.set(new Uint8Array(v.buffer),d.at+40);}
 }
 submit(d){
  if(!d)return ERR.DESCRIPTOR;if(this.queue.length>=8)return ERR.FULL;
  this.queue.push({d,left:null,result:null});return 0;
 }
 busy(){return this.queue.length>0;}
 /* clocks of the unit (the clock of the bus); jobs in the order they came */
 run(clocks){
  while(this.queue.length&&clocks>0){
   const j=this.queue[0];if(j.left===null){j.result=this.run1(j.d);j.left=j.result.clocks;}
   const used=Math.min(clocks,j.left);j.left-=used;clocks-=used;if(j.left<=0){this.queue.shift();this.finish(j.d,j.result);}
  }
 }
 selfTest(){const src=Uint8Array.from({length:600},(_,i)=>i<300?7:i%13);return [1,2,3].every(c=>{const back=decode(c,encode(c,src),600);return back.every((v,i)=>v===src[i]);});}
 in8(port){
  const r=port&31,v={0:0xdcc1,4:(this.queue.length?1:0)|(this.ready?2:0),14:this.queue.length,16:this.result&65535,18:this.result>>>16,20:this.error,22:this.job,28:this.queue[0]?.left!=null?Math.max(0,100-(this.queue[0].left*100/this.queue[0].result.clocks|0)):0,30:0x0100}[r&~1];
  const word=v??this.w(r&~1);return r&1?word>>8&255:word&255;
 }
 out8(port,v){
  const r=port&31;this.reg[r]=v;
  if(r!==7)return; /* the high byte of the command ends the write */
  const c=this.w(6);
  if(c===1){const e=this.submit(this.read(this.w(8),this.w(10)+this.w(12)*65536));if(e)this.error=e;}
  else if(c===2)this.queue.shift();
  else if(c===3)this.queue.length=Math.min(1,this.queue.length);
  else if(c===4){this.ready=false;this.error=0;}
  else if(c===5){this.queue.length=0;this.ready=false;this.error=this.result=this.job=0;}
  else if(c===6)this.error=this.selfTest()?0:ERR.SELFTEST;
  else this.error=ERR.COMMAND;
 }
 /* INT 60h, SPEC 36.4: AH the service, DS:SI the descriptor; returns the SX86 clocks it took */
 service(cpu){
  const r=cpu.r,ah=r[0]>>8,at=(cpu.s[3]*16+r[6])&0xfffff;let clocks=0;
  const done=(value,error=0)=>{if(error){r[0]=error;cpu.flags|=1;}else{r[0]=value&65535;r[2]=value>>>16;cpu.flags&=~1;}};
  const now=op=>{const d=this.read(0,at);if(!d)return done(0,ERR.DESCRIPTOR);if(this.queue.length)return done(0,ERR.BUSY);
   if(op!==undefined){d.op=op;}const res=this.run1(d);this.finish(d,res);clocks=res.clocks*2;done(res.size,res.error);};
  if(ah===0x00)done(0xdcc1);
  else if(ah===0x01)done(0x0100);
  else if(ah===0x02)done(0x000e);                       /* RLE8, RLE16, LZSS */
  else if(ah===0x03)done(this.queue.length);
  else if(ah===0x04){this.queue.length=0;this.ready=false;done(0);}
  else if(ah===0x05)done(0,this.selfTest()?0:ERR.SELFTEST);
  else if(ah>=0x10&&ah<=0x14)now([OP.ENCODE,OP.DECODE,OP.SIZE,OP.VALIDATE,OP.COPY][ah-0x10]);
  else if(ah===0x20){const e=this.submit(this.read(0,at));done(0,e);}
  else if(ah===0x21)done(this.queue.length?1:0);
  else if(ah===0x26)done(this.result,this.error);
  else done(0,ERR.COMMAND);
  return clocks;
 }
}
const api={DCC,CODEC,OP,FLAG,ERR,encode,decode,pack,header};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SX86DCC=api;
})(typeof globalThis!=='undefined'?globalThis:this);
