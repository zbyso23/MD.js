/* MD.js Ultra: blank Atari ST (.ST, FAT12) and Amiga (.ADF, OFS) floppies, adding files to them, a GEMDOS program file
 * and an Amiga boot block. Original code, GPL-3.0-only. No dependencies. */
(function(root){'use strict';
const ascii=s=>[...s].map(c=>c.charCodeAt(0)&255);
// --- Atari ST: 80 tracks, 2 sides, 9 sectors
const ST={size:737280,fat:1,fatSize:3,root:7,entries:112,data:14,clusters:711};
function shortName(name){
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9_!#$%&()@^{}~-]/g,'');const dot=name.lastIndexOf('.'),a=clean(dot>0?name.slice(0,dot):name).slice(0,8)||'SOUBOR',b=dot>0?clean(name.slice(dot+1)).slice(0,3):'';return a.padEnd(8)+b.padEnd(3);
}
function blankST(label='MDJS'){
 const d=new Uint8Array(ST.size),boot=[0xe9,0,...ascii('MDJSUL'),0x4d,0x44,0x4a,0,2,2,1,0,2,ST.entries,0,0xa0,5,0xf9,ST.fatSize,0,9,0,2,0,0,0];d.set(boot);
 for(const f of [ST.fat,ST.fat+ST.fatSize])d.set([0xf9,0xff,0xff],f*512);
 d.set([...ascii(shortName(label)),8],ST.root*512);return d;
}
function fatOf(d){
 const b=o=>d[o]|d[o+1]<<8,size=b(11),spc=d[13],reserved=b(14),n=d[16],entries=b(17),per=b(22);if(size!==512||!spc||!n||!per||!entries||reserved*512+(n*per*512)+entries*32>d.length)throw new Error('Disketa nemá souborový systém Atari/DOS');
 const fat=reserved*512,rootAt=fat+n*per*512,data=rootAt+entries*32,cluster=spc*512,count=Math.min(Math.floor((Math.min(d.length,b(19)*512)-data)/cluster),4084);
 const get=k=>{const o=fat+(k*3>>1),v=d[o]|d[o+1]<<8;return k&1?v>>4:v&0xfff;},put=(k,v)=>{for(let c=0;c<n;c++){const o=fat+c*per*512+(k*3>>1);if(k&1){d[o]=d[o]&15|v<<4&0xf0;d[o+1]=v>>4;}else{d[o]=v;d[o+1]=d[o+1]&0xf0|v>>8;}}};
 const at=k=>data+(k-2)*cluster,free=()=>{const l=[];for(let k=2;k<count+2;k++)if(!get(k))l.push(k);return l;};
 return {rootAt,entries,cluster,get,put,at,free};
}
function addToST(d,name,bytes,folder=''){
 const f=fatOf(d),short=ascii(shortName(name));let from=f.rootAt,to=f.rootAt+f.entries*32;
 const find=(a,b,n)=>{for(let o=a;o<b;o+=32){if(d[o]===0)return -1;if(n.every((v,i)=>d[o+i]===v)&&!(d[o+11]&8))return o;}return -1;},slot=(a,b)=>{for(let o=a;o<b;o+=32)if(d[o]===0||d[o]===0xe5)return o;return -1;};
 const entry=(o,n,attr,cluster,size)=>{d.fill(0,o,o+32);d.set(n,o);d[o+11]=attr;d[o+24]=0x9c;d[o+25]=0x5d;d[o+26]=cluster;d[o+27]=cluster>>8;for(let i=0;i<4;i++)d[o+28+i]=size>>>i*8;};
 if(folder){
  const n=ascii(shortName(folder));let o=find(from,to,n);
  if(o<0){o=slot(from,to);const k=f.free()[0];if(o<0||!k)throw new Error('Na disketě není místo');f.put(k,0xfff);const a=f.at(k);d.fill(0,a,a+f.cluster);entry(a,ascii('.'.padEnd(11)),16,k,0);entry(a+32,ascii('..'.padEnd(11)),16,0,0);entry(o,n,16,k,0);}
  const k=d[o+26]|d[o+27]<<8;from=f.at(k);to=from+f.cluster;
 }
 let o=find(from,to,short);if(o>=0){let k=d[o+26]|d[o+27]<<8;for(let g=0;k>=2&&k<0xff0&&g<4096;g++){const n=f.get(k);f.put(k,0);k=n;}d[o]=0xe5;}
 o=slot(from,to);if(o<0)throw new Error('V adresáři už není místo');const need=Math.ceil(bytes.length/f.cluster),list=f.free().slice(0,need);if(list.length<need)throw new Error('Na disketě není dost místa');
 list.forEach((k,i)=>{f.put(k,i+1<need?list[i+1]:0xfff);const a=f.at(k),part=bytes.subarray(i*f.cluster,(i+1)*f.cluster);d.fill(0,a,a+f.cluster);d.set(part,a);});entry(o,short,0,list[0]||0,bytes.length);return d;
}
function listST(d){const f=fatOf(d),out=[];for(let o=f.rootAt;o<f.rootAt+f.entries*32;o+=32){if(!d[o])break;if(d[o]===0xe5||d[o+11]&8)continue;const s=(a,b)=>String.fromCharCode(...d.subarray(o+a,o+b)).trimEnd();out.push(s(0,8)+(s(8,11)?'.'+s(8,11):''));}return out;}
/* relocs: offsets of longs with addresses counted from the start of the program; the built-in C has none */
function programPRG(image,bss,relocs=[]){
 const fix=[],list=[...relocs].sort((a,b)=>a-b);list.forEach((o,i)=>{if(!i){fix.push(o>>>24,o>>>16,o>>>8,o);return;}let d=o-list[i-1];while(d>254){fix.push(1);d-=254;}fix.push(d);});if(list.length)fix.push(0);else fix.push(0,0,0,0);
 const out=new Uint8Array(28+image.length+fix.length),v=new DataView(out.buffer);v.setUint16(0,0x601a);v.setUint32(2,image.length);v.setUint32(10,bss);v.setUint32(22,0);v.setUint16(26,0);out.set(image,28);out.set(fix.map(v=>v&255),28+image.length);return out;
}
// --- Amiga: OFS, 1760 blocks
const L=(d,b,i,v)=>{const o=b*512+i*4;d[o]=v>>>24;d[o+1]=v>>>16;d[o+2]=v>>>8;d[o+3]=v;},G=(d,b,i)=>(d[b*512+i*4]<<24|d[b*512+i*4+1]<<16|d[b*512+i*4+2]<<8|d[b*512+i*4+3])>>>0;
const checksum=(d,b,at=5)=>{L(d,b,at,0);let s=0;for(let i=0;i<128;i++)s=s+G(d,b,i)|0;L(d,b,at,-s);};
const bstr=(d,b,at,s,max=30)=>{const a=ascii(s).slice(0,max),o=b*512+at;d[o]=a.length;d.set(a,o+1);},stamp=(d,b,i)=>{L(d,b,i,17893);L(d,b,i+1,0);L(d,b,i+2,0);};
function blankADF(label='MDJS'){
 const d=new Uint8Array(901120),r=880;d.set(ascii('DOS\0'));L(d,r,0,2);L(d,r,3,72);L(d,r,78,0xffffffff);L(d,r,79,881);stamp(d,r,105);bstr(d,r,432,label);stamp(d,r,118);stamp(d,r,121);L(d,r,127,1);checksum(d,r);
 for(let i=1;i<=55;i++)L(d,881,i,0xffffffff);const v=1758-55*32;for(let i=56;i<56+1;i++)L(d,881,i,0);void v;mark(d,880,true);mark(d,881,true);for(let b=1760;b<55*32+2;b++)mark(d,b,true);return d;
}
function mark(d,block,used){const n=block-2,i=1+(n>>5),m=2**(n&31),v=G(d,881,i);L(d,881,i,used?(v&~m)>>>0:(v|m)>>>0);checksum(d,881,0);}
const isFree=(d,block)=>{const n=block-2;return !!(G(d,881,1+(n>>5))>>>(n&31)&1);};
function hash(name){let h=name.length;for(const c of name.toUpperCase())h=(h*13+c.charCodeAt(0))&0x7ff;return h%72;}
function addToADF(d,name,bytes){
 if(String.fromCharCode(...d.subarray(0,3))!=='DOS'||d[3]&1||G(d,880,0)!==2||G(d,880,127)!==1)throw new Error('Disketa nemá formát OFS, založ prázdnou');
 name=name.normalize('NFD').replace(/[^\x21-\x7e]/g,'').replace(/[:/]/g,'').slice(0,30)||'soubor';const slot=6+hash(name);
 for(let b=G(d,880,slot);b;b=G(d,b,124))if(String.fromCharCode(...d.subarray(b*512+433,b*512+433+d[b*512+432])).toUpperCase()===name.toUpperCase())throw new Error(name+' už na disketě je');
 const n=Math.ceil(bytes.length/488),heads=Math.max(1,Math.ceil(n/72)),free=[];for(let b=882;b<1760&&free.length<n+heads;b++)if(isFree(d,b))free.push(b);for(let b=2;b<880&&free.length<n+heads;b++)if(isFree(d,b))free.push(b);if(free.length<n+heads)throw new Error('Na disketě není dost místa');
 const head=free.slice(0,heads),data=free.slice(heads);
 data.forEach((b,i)=>{const part=bytes.subarray(i*488,(i+1)*488);d.fill(0,b*512,b*512+512);L(d,b,0,8);L(d,b,1,head[0]);L(d,b,2,i+1);L(d,b,3,part.length);L(d,b,4,data[i+1]||0);d.set(part,b*512+24);checksum(d,b);mark(d,b,true);});
 head.forEach((b,h)=>{const part=data.slice(h*72,(h+1)*72);d.fill(0,b*512,b*512+512);L(d,b,0,h?16:2);L(d,b,1,b);L(d,b,2,part.length);if(!h)L(d,b,4,data[0]||0);part.forEach((v,i)=>L(d,b,77-i,v));if(!h){L(d,b,81,bytes.length);stamp(d,b,105);bstr(d,b,432,name);L(d,b,124,G(d,880,slot));}L(d,b,125,h?head[0]:880);L(d,b,126,head[h+1]||0);L(d,b,127,-3);checksum(d,b);mark(d,b,true);});
 L(d,880,slot,head[0]);checksum(d,880);return d;
}
// The boot block comes from amiga-boot.s; its marker constants are filled in here.
function bootADF(image,bss,label){
 const d=blankADF(label),size=Math.ceil(image.length/512)*512,clear=Math.ceil(bss/4)*4;if(0x20000+size+clear>0x7f000)throw new Error('Program i s daty je na Amigu s 512 KB moc velký');
 const t=root.MDC68Runtime||require('./C68-Runtime.js'),s64=root.atob?root.atob(t.boot):Buffer.from(t.boot,'base64').toString('latin1');for(let i=0;i<s64.length;i++)d[i]=s64.charCodeAt(i);
 const value={0x11111111:size,0x22222222:size/4,0x33333333:0x20000+size,0x44444444:clear/4};for(let o=12;o<s64.length-3;o+=2){const v=(d[o]<<24|d[o+1]<<16|d[o+2]<<8|d[o+3])>>>0,n=value[v];if(n!==undefined){for(let i=0;i<4;i++)d[o+i]=n>>>24-i*8;o+=2;}}
 L(d,0,1,0);let s=0;for(let i=0;i<256;i++){s+=G(d,i>>7,i&127);if(s>0xffffffff)s=s-0x100000000+1;}L(d,0,1,~s);
 d.set(image,1024);for(let b=2;b<2+size/512;b++){if(b===880)throw new Error('Program je na disketu moc velký');mark(d,b,true);}return d;
}
const api={blankST,addToST,listST,programPRG,blankADF,addToADF,bootADF,shortName};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDDiskImages=api;
})(typeof window!=='undefined'?window:globalThis);
