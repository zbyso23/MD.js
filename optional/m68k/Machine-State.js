/* MD.js Ultra: snapshots of a running machine. Walks everything the machine consists of and writes it down; putting it back fills
 * the parts of a fresh machine in place, so that its chips stay connected. ROMs are named, not copied. Original code, GPL-3.0-only. */
(function(root){'use strict';
const TYPES={Uint8Array,Int8Array,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array,Uint8ClampedArray};
const to64=b=>{if(typeof Buffer!=='undefined'&&!root.btoa)return Buffer.from(b).toString('base64');let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return root.btoa(s);};
const from64=t=>{if(typeof t!=='string')throw new Error('Poškozený snapshot');const s=root.atob?root.atob(t):Buffer.from(t,'base64').toString('latin1'),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b;};
const romBuffers=roms=>roms.filter(Boolean).map(r=>r.buffer);
/* skip(object,key) leaves out what can be made again */
function save(machine,{roms=[]}={}){
 const ids=new Map(),buffers=new Map(),known=romBuffers(roms);
 const buffer=b=>{const r=known.indexOf(b);if(r>=0)return {rom:r};if(buffers.has(b))return {b:buffers.get(b)};buffers.set(b,buffers.size);const x=new Uint8Array(b);return x.some(v=>v)?{b:buffers.size-1,d:to64(x)}:{b:buffers.size-1,z:x.length};};
 const enc=v=>{
  if(v===null||typeof v==='string'||typeof v==='boolean')return v;if(typeof v==='number')return Number.isFinite(v)&&!Object.is(v,-0)?v:{$:'n',v:Object.is(v,-0)?'-0':String(v)};if(v===undefined)return {$:'u'};if(typeof v==='function')return undefined;if(typeof v!=='object')throw new Error('Neznámá hodnota ve stavu stroje');
  if(ids.has(v))return {$:'r',i:ids.get(v)};ids.set(v,ids.size);const c=v.constructor&&v.constructor.name;
  if(ArrayBuffer.isView(v)){if(!TYPES[c])throw new Error('Neznámé pole '+c);return {$:c,o:v.byteOffset,n:v.length,...buffer(v.buffer)};}
  if(v instanceof Map)return {$:'Map',v:[...v].map(([k,x])=>{x=enc(x);return x===undefined?null:[enc(k),x];}).filter(Boolean)};if(v instanceof Set)return {$:'Set',v:[...v].map(enc)};if(Array.isArray(v))return {$:'a',v:v.map(x=>{x=enc(x);return x===undefined?{$:'f'}:x;})};
  const p={};for(const k of Object.keys(v)){if(Object.getOwnPropertyDescriptor(v,k).get)continue;const x=enc(v[k]);if(x!==undefined)p[k]=x;}return c&&c!=='Object'?{$:'o',c,p}:{$:'o',p};
 };
 const state=enc(machine);if(machine.saveExtra)state.extra=machine.saveExtra();return state;
}
function load(machine,state,{roms=[]}={}){
 const objects=[],buffers=new Map(),known=roms.filter(Boolean),classes=new Map(),seen=new Set(),bad=m=>{throw new Error('Snapshot nejde načíst'+(m?': '+m:''));};
 (function walk(v){if(!v||typeof v!=='object'||seen.has(v)||ArrayBuffer.isView(v))return;seen.add(v);const p=Object.getPrototypeOf(v),n=v.constructor&&v.constructor.name;if(n&&n!=='Object')classes.set(n,p);if(v instanceof Map||v instanceof Set){for(const x of v.values())walk(x);return;}for(const k of Object.keys(v))walk(v[k]);})(machine);
 const plain=v=>v&&typeof v==='object'&&!ArrayBuffer.isView(v)&&!Array.isArray(v)&&!(v instanceof Map)&&!(v instanceof Set);
 const dec=(e,old)=>{
  if(e===null||typeof e!=='object')return e;const k=e.$;if(k==='n')return e.v==='-0'?-0:Number(e.v);if(k==='u')return undefined;if(k==='f')return old;if(k==='r')return e.i in objects?objects[e.i]:bad();const slot=objects.length;objects.push(null);
  if(TYPES[k]){
   const T=TYPES[k],size=e.n*T.BYTES_PER_ELEMENT,same=old&&old.constructor===T&&old.length===e.n;if(!Number.isInteger(e.n)||e.n<0||e.n>33554432||!Number.isInteger(e.o)||e.o<0)bad();
   if(e.rom!==undefined){const r=known[e.rom];if(!r||e.o+size>r.buffer.byteLength)bad('chybí ROM');return objects[slot]=same&&old.buffer===r.buffer&&old.byteOffset===e.o?old:new T(r.buffer,e.o,e.n);}
   if(!buffers.has(e.b)){if(e.z===undefined&&typeof e.d!=='string'||e.z>268435456)bad();const d=e.d===undefined?new Uint8Array(e.z):from64(e.d);buffers.set(e.b,{d,live:null});}const b=buffers.get(e.b);if(e.o+size>b.d.length)bad();
   if(same&&(!b.live||b.live===old.buffer)&&old.byteOffset===e.o&&old.buffer.byteLength===b.d.length){b.live=old.buffer;old.set(new T(b.d.buffer,e.o,e.n));return objects[slot]=old;}
   if(!b.live)b.live=b.d.slice().buffer;return objects[slot]=new T(b.live,e.o,e.n);
  }
  if(k==='a'){if(!Array.isArray(e.v))bad();const a=Array.isArray(old)?old:[];objects[slot]=a;const was=[...a];a.length=e.v.length;e.v.forEach((x,i)=>{a[i]=dec(x,was[i]);});return a;}
  if(k==='Map'){const m=old instanceof Map?old:new Map(),was=new Map(m),functions=[...m].filter(([,x])=>typeof x==='function');objects[slot]=m;m.clear();for(const [q,x] of functions)m.set(q,x);for(const [q,x] of e.v){const key=dec(q);m.set(key,dec(x,was.get(key)));}return m;}
  if(k==='Set'){const s=old instanceof Set?old:new Set();objects[slot]=s;s.clear();for(const x of e.v)s.add(dec(x));return s;}
  if(k!=='o'||!plain(e.p))bad();
  let o=old,n=old&&typeof old==='object'&&old.constructor&&old.constructor.name;if(!plain(old)||e.c&&n!==e.c||!e.c&&n&&n!=='Object'){if(e.c){if(!classes.has(e.c))bad('neznámá součást '+e.c);o=Object.create(classes.get(e.c));}else o={};}
  objects[slot]=o;for(const q of Object.keys(o))if(!Object.hasOwn(e.p,q)&&!Object.getOwnPropertyDescriptor(o,q).get&&typeof o[q]!=='function')delete o[q];for(const q of Object.keys(e.p)){if(q==='__proto__')bad();o[q]=dec(e.p[q],o[q]);}return o;
 };
 if(!state||state.$!=='o')bad();dec(state,machine);if(state.extra&&machine.loadExtra)machine.loadExtra(state.extra);return machine;
}
function hash(b){if(!b)return '';let h=2166136261;for(let i=0;i<b.length;i++)h=Math.imul(h^b[i],16777619);return (h>>>0).toString(16)+'-'+b.length;}
// the state as text: gzip where the browser has it
async function pack(state){const b=new TextEncoder().encode(JSON.stringify(state));if(typeof CompressionStream==='undefined')return {plain:to64(b)};return {gzip:to64(new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()))};}
async function unpack(o){if(!o||typeof o!=='object')throw new Error('Poškozený snapshot');if(typeof o.plain==='string')return JSON.parse(new TextDecoder().decode(from64(o.plain)));const r=new Response(new Blob([from64(o.gzip)]).stream().pipeThrough(new DecompressionStream('gzip')));return JSON.parse(await r.text());}
const api={save,load,hash,pack,unpack,to64,from64,FORMAT:'mdjs-snapshot'};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDMachineState=api;
})(typeof window!=='undefined'?window:globalThis);
