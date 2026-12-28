/* MD.js Ultra: Disk II: bits on the tracks, the shift register of the controller, disk images DSK, DO, PO, NIB and WOZ. Original code, GPL-3.0-only. */
(function(root){'use strict';
const CODE=[];for(let v=0x96;v<256;v++){const b=v&0x7f;if(b&b<<1){let z=0;for(let i=0;i<7;i++)if(!(v>>i&3))z++;if(z<2&&v!==0xaa&&v!==0xd5)CODE.push(v);}} // the 64 disk nibbles
const DECODE=new Int16Array(256).fill(-1);CODE.forEach((v,i)=>{DECODE[v]=i;});
const DOS=[0,7,14,6,13,5,12,4,11,3,10,2,9,1,8,15],PRODOS=[0,8,1,9,2,10,3,11,4,12,5,13,6,14,7,15],SECTORS=143360;
class Bits{constructor(size=6656){this.data=new Uint8Array(size);this.n=0;}bit(b){if(b)this.data[this.n>>3]|=128>>(this.n&7);this.n++;}byte(v,sync){for(let i=7;i>=0;i--)this.bit(v>>i&1);if(sync){this.bit(0);this.bit(0);}}track(){return {data:this.data,length:this.n};}}
/* 256 bytes as 343 nibbles: 86 with the low pairs of bits, 256 with the rest, a checksum */
function encodeSector(b,d,o){const x=new Uint8Array(342);for(let i=0;i<256;i++){const v=d[o+i],k=i%86;x[k]|=((v&1)<<1|v>>1&1)<<(i/86|0)*2;x[86+i]=v>>2;}let last=0;for(const v of x){b.byte(CODE[v^last]);last=v;}b.byte(CODE[last]);}
function encodeTrack(image,t,order,volume=254){
 const b=new Bits(),four=v=>{b.byte(v>>1|0xaa);b.byte(v|0xaa);};for(let i=0;i<48;i++)b.byte(255,true);
 for(let s=0;s<16;s++){b.byte(0xd5);b.byte(0xaa);b.byte(0x96);four(volume);four(t);four(s);four(volume^t^s);b.byte(0xde);b.byte(0xaa);b.byte(0xeb);for(let i=0;i<6;i++)b.byte(255,true);b.byte(0xd5);b.byte(0xaa);b.byte(0xad);encodeSector(b,image,(t*16+order[s])*256);b.byte(0xde);b.byte(0xaa);b.byte(0xeb);for(let i=0;i<20;i++)b.byte(255,true);}
 return b.track();
}
// the nibbles of a track as the controller sees them, two turns
function nibbles(track,turns=2){const out=[];let v=0;for(let i=0;i<track.length*turns;i++){const p=i%track.length;v=v<<1|track.data[p>>3]>>7-(p&7)&1;if(v&128){out.push(v&255);v=0;}}return out;}
/* one turn of a track as bytes for a NIB image, cut in the longest gap: a cut inside a sector would destroy it */
function turn(track,size){
 const out=[];let v=0,run=0,best=0,from=0;for(let i=0;i<track.length*3;i++){const p=i%track.length;v=v<<1|track.data[p>>3]>>7-(p&7)&1;if(v&128){out.push([v,i]);v=0;}}
 for(let i=0;i<out.length&&out[i][1]<track.length*2;i++){if(out[i][0]===255&&out[i][1]>track.length/2)run++;else{if(run>best){best=run;from=i;}run=0;}}
 const n=[];for(let i=from;i<out.length&&n.length<size&&out[i][1]-out[from][1]<track.length;i++)n.push(out[i][0]);while(n.length<size)n.push(255);return n;
}
function decodeTrack(track,t,order,image){
 const q=nibbles(track);let found=0;for(let i=0;i<q.length-400;i++)if(q[i]===0xd5&&q[i+1]===0xaa&&q[i+2]===0x96){
  const four=k=>(q[i+k]<<1|1)&q[i+k+1],s=four(7);if(four(5)!==t||s>15||(four(3)^t^s)!==four(9))continue;let j=i+11;while(j<i+60&&!(q[j]===0xd5&&q[j+1]===0xaa&&q[j+2]===0xad))j++;if(j>=i+60||j+346>q.length)continue;
  const x=[];let last=0,ok=true;for(let k=0;k<343;k++){const v=DECODE[q[j+3+k]];if(v<0){ok=false;break;}last^=v;x.push(last);}if(!ok||x[342]!==0)continue;const o=(t*16+order[s])*256;for(let k=0;k<256;k++){const p=x[k%86]>>(k/86|0)*2&3;image[o+k]=x[86+k]<<2|(p&1)<<1|p>>1;}found|=1<<s;
 }return found;
}
const text=(d,o,n)=>String.fromCharCode(...d.subarray(o,o+n)),u16=(d,o)=>d[o]|d[o+1]<<8,u32=(d,o)=>u16(d,o)+u16(d,o+2)*65536;
function orderOf(d,name){
 if(/\.po$/i.test(name))return PRODOS;if(/\.do$/i.test(name))return DOS;const volume=(o)=>u16(d,o)===0&&(d[o+4]&0xf0)===0xf0&&(d[o+4]&15)>0; // a .dsk may be either: look for the volume of ProDOS
 return volume(0x400)&&d[0x400+0x23]===0x27?PRODOS:DOS;
}
class Floppy{
 constructor(data,name=''){
  this.image=data;this.name=name;this.tracks=[];this.map=new Uint8Array(160).fill(255);this.protect=false;this.kind='';
  const all=(n,f)=>{for(let t=0;t<n;t++){this.tracks.push(f(t));for(const q of [t*4-1,t*4,t*4+1])if(q>=0&&q<160)this.map[q]=t;}};
  if(data.length===SECTORS){this.kind='sectors';this.order=orderOf(data,name);all(35,t=>encodeTrack(data,t,this.order));}
  else if(data.length===232960||data.length===223440){this.kind='nibbles';this.size=data.length/35;all(35,t=>({data:data.slice(t*this.size,(t+1)*this.size),length:this.size*8}));}
  else if(data.length>1536&&/^WOZ[12]/.test(text(data,0,4))&&data[4]===0xff){
   this.kind='woz';let o=12,trk=0;const v2=data[3]===50;while(o+8<=data.length){const id=text(data,o,4),n=u32(data,o+4);o+=8;if(id==='INFO'){if(data[o+1]!==1)throw new Error('Obraz WOZ je z mechaniky 3,5", tahle umí jen 5,25"');this.protect=data[o+2]===1;}if(id==='TMAP')this.map.set(data.subarray(o,o+160));if(id==='TRKS'){trk=o;if(v2)for(let t=0;t<160;t++){const e=o+t*8,start=u16(data,e)*512,blocks=u16(data,e+2),length=u32(data,e+4);if(start&&start+blocks*512<=data.length&&length<=blocks*4096&&length>0)this.tracks[t]={data:data.slice(start,start+blocks*512),length,at:start};}else for(let t=0;t*6656+6656<=n;t++){const e=o+t*6656,length=u16(data,e+6648);this.tracks[t]={data:data.slice(e,e+6646),length:Math.min(length,6646*8),at:e};}}o+=n;}
   if(!trk)throw new Error('Obraz WOZ je poškozený');
  }else throw new Error('Tohle není disketa Apple II (DSK, DO, PO, NIB nebo WOZ, 140 KB)');
 }
 track(q){const t=this.map[q];return t===255?null:this.tracks[t]||null;}
 // what was written goes back to the image, so that it can be saved
 written(q){
  const t=this.map[q],k=this.tracks[t];if(!k)return;if(this.kind==='sectors')decodeTrack(k,t,this.order,this.image);else if(this.kind==='nibbles'){this.image.set(turn(k,this.size),t*this.size);}else{this.image.set(k.data,k.at);this.image.fill(0,8,12);}
 }
}
/* Controller and two drives. The machine calls access() for the sixteen addresses; time is brought up to date only then. */
class DiskII{
 constructor(now){this.now=now;this.disks=[null,null];this.quarter=[0,0];this.drive=0;this.phases=0;this.motor=false;this.spin=false;this.off=0;this.q6=false;this.q7=false;this.shift=0;this.latch=0;this.hold=0;this.at=[0,0];this.last=0;this.zeros=0;this.seed=1;this.wrote=false;this.used=false;this.onEvent=null;}
 reset(){this.phases=0;this.motor=false;this.spin=false;this.drive=0;this.q6=this.q7=false;}
 insert(n,floppy){this.sync();this.endWrite();this.disks[n]=floppy;}
 get turning(){return this.motor||this.spin&&this.now()<this.off;}
 sync(){
  const now=this.now(),stop=this.motor?now:this.spin?Math.min(now,this.off):this.last;let bits=Math.floor((stop-this.last)/4);if(stop<=this.last){this.last=now;return;}this.last=stop<now?now:this.last+bits*4;if(bits>400000)bits=bits%400000;
  const d=this.disks[this.drive],track=d&&d.track(this.quarter[this.drive]);let p=this.at[this.drive];const length=track?track.length:51200;if(p>=length)p%=length;
  if(this.q7){if(track&&!d.protect){const data=track.data;for(;bits>0;bits--){const m=128>>(p&7);if(this.shift&128)data[p>>3]|=m;else data[p>>3]&=~m;this.shift=this.shift<<1&255;if(++p>=length)p=0;}this.wrote=true;}else p=(p+bits)%length;}
  else for(;bits>0;bits--){
   let b=track?track.data[p>>3]>>7-(p&7)&1:0;if(b)this.zeros=0;else if(++this.zeros>3){this.seed=Math.imul(this.seed,1103515245)+12345|0;b=(this.seed>>16&7)<2?1:0;} // no flux for long: the amplifier picks up noise
   if(++p>=length)p=0;this.shift=this.shift<<1&255|b;if(this.shift&128){this.latch=this.shift;this.shift=0;this.hold=2;}else if(this.hold)this.hold--;else this.latch=this.shift;
  }this.at[this.drive]=p;
 }
 endWrite(){if(!this.wrote)return;this.wrote=false;const d=this.disks[this.drive];if(d)d.written(this.quarter[this.drive]);}
 step(){ // the head goes towards the coils that are on, quarter tracks with two of them
  const q=this.quarter[this.drive],on=this.phases;let pull=0;for(let i=0;i<4;i++)if(on>>i&1){const d=(i*2-q%8+12)%8-4;if(d>-4&&d<4)pull+=d;}
  const n=Math.max(0,Math.min(159,q+Math.max(-2,Math.min(2,Math.round(pull/Math.max(1,(on&1)+(on>>1&1)+(on>>2&1)+(on>>3&1)))))));if(n!==q){this.quarter[this.drive]=n;if(this.onEvent)this.onEvent('step',this.drive,n>>2);}
 }
 access(r,write,v){
  this.sync();
  if(r<8){if(this.wrote)this.endWrite();const m=1<<(r>>1);this.phases=r&1?this.phases|m:this.phases&~m;if(this.turning)this.step();}
  else if(r===8){if(this.motor){this.motor=false;this.spin=true;this.off=this.now()+1020484;if(this.onEvent)this.onEvent('motor',this.drive,false);}}
  else if(r===9){if(!this.motor){this.motor=true;this.used=this.used||!!this.disks[0];this.last=this.now();if(this.onEvent)this.onEvent('motor',this.drive,true);}}
  else if(r<12){if(this.drive!==(r&1)){this.endWrite();this.drive=r&1;}}
  else if(r===12)this.q6=false;else if(r===13)this.q6=true;else if(r===14){if(this.q7){this.q7=false;this.shift=0;this.latch=0;this.endWrite();}}else if(!this.q7){this.q7=true;}
  if(this.q7&&this.q6&&write)this.shift=v;const d=this.disks[this.drive];if(!this.q7&&this.q6)this.latch=d&&d.protect?0xff:0;
  return r&1?-1:this.q7?this.shift:this.latch;
 }
}
const api={DiskII,Floppy,Bits,encodeTrack,decodeTrack,nibbles,CODE,DECODE,DOS,PRODOS};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDDiskII=api;
})(typeof window!=='undefined'?window:globalThis);
