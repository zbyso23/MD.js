/* MD.js Ultra: 6502 assembler for our demos and the coming studio. Original code, GPL-3.0-only.
 * label:  @local  name = expr  *= expr  .byte .word .text "x" .screen "x" .res n[,v] .align n
 * Operators: + - * / % & | ^ << >> < > ( ) $hex %bin 'c' and * for the current address. */
(function(root){'use strict';
const {OPS}=typeof module!=='undefined'&&module.exports?require('./M6502-Core.js'):root.MDM6502;
const TABLE=new Map();OPS.forEach(([n,m],code)=>{if(!TABLE.has(n))TABLE.set(n,{});const t=TABLE.get(n);if(!(m in t))t[m]=code;});TABLE.get('nop').imp=0xea;TABLE.get('sbc').imm=0xe9;
const SIZE={imp:1,acc:1,imm:2,zp:2,zpx:2,zpy:2,izx:2,izy:2,rel:2,abs:3,abx:3,aby:3,ind:3};
class AsmError extends Error{constructor(message,line){super('Řádek '+line+': '+message);this.line=line;}}
/* instruction(op,arg,tools) replaces the 6502 by another processor, directives {'.name'(arg,tools)} add data of a machine */
function assemble(source,{defines={},instruction=null,directives={},limit=65536}={}){
 let symbols=new Map(Object.entries(defines)),pc=0,line=0,scope='',final=false,unknown=false,chunks=[],lines=[];
 const fail=m=>{throw new AsmError(m,line);},name=n=>n[0]==='@'?scope+n:n;
 function evaluate(text){
  let i=0,miss=false;const ws=()=>{while(text[i]===' '||text[i]==='\t')i++;};
  const atom=()=>{ws();const c=text[i];let m;
   if(c==='('){i++;const v=or();ws();if(text[i++]!==')')fail('chybí )');return v;}
   if(c==='<'){i++;return atom()&255;}if(c==='>'){i++;return atom()>>8&255;}if(c==='-'){i++;return -atom();}if(c==='~'){i++;return ~atom();}if(c==='*'){i++;return pc;}
   if(c==="'"){const v=text.charCodeAt(i+1);i+=text[i+2]==="'"?3:2;return v;}
   if((m=/^(\$[0-9a-f]+|0x[0-9a-f]+|%[01]+|\d+)/i.exec(text.slice(i)))){i+=m[0].length;return m[0][0]==='$'?parseInt(m[0].slice(1),16):m[0][0]==='%'?parseInt(m[0].slice(1),2):+m[0];}
   if((m=/^@?[a-z_]\w*/i.exec(text.slice(i)))){i+=m[0].length;const n=name(m[0]);if(symbols.has(n))return symbols.get(n);miss=true;if(final)fail('neznám '+m[0]);return pc;}
   fail('nerozumím výrazu „'+text.trim()+'“');};
  const level=(next,ops)=>()=>{let v=next();for(;;){ws();const o=ops.find(o=>text.startsWith(o,i));if(!o)return v;i+=o.length;const b=next();v=o==='+'?v+b:o==='-'?v-b:o==='*'?v*b:o==='/'?Math.trunc(v/(b||1)):o==='%'?v%(b||1):o==='&'?v&b:o==='|'?v|b:o==='^'?v^b:o==='<<'?v<<b:v>>b;}};
  const mul=level(atom,['*','/','%']),add=level(mul,['+','-']),shift=level(add,['<<','>>']),and=level(shift,['&']),xor=level(and,['^']),or=level(xor,['|']);
  const v=or();ws();if(i<text.length)fail('co je „'+text.slice(i)+'“?');if(miss)unknown=true;return {v,miss};
 }
 const split=s=>{const out=[];let q='',d=0,cur='';for(const c of s){if(q){cur+=c;if(c===q)q='';}else if(c==='"'){q=c;cur+=c;}else if(c==='('){d++;cur+=c;}else if(c===')'){d--;cur+=c;}else if(c===','&&!d){out.push(cur.trim());cur='';}else cur+=c;}if(cur.trim())out.push(cur.trim());return out;};
 const emit=(...bytes)=>{if(final){let c=chunks[chunks.length-1];if(!c||c.at+c.data.length!==pc)chunks.push(c={at:pc,data:[]});for(const b of bytes)c.data.push(b&255);}pc+=bytes.length;if(pc>limit)fail('program přetekl přes $'+(limit-1).toString(16).toUpperCase());};
 const define=(n,v)=>{const k=name(n);if(final&&symbols.get(k)!==v)fail('„'+n+'“ se mezi průchody posunulo');if(!final&&seen.has(k))fail('„'+n+'“ už tady je');seen.add(k);if(symbols.get(k)!==v){symbols.set(k,v);changed=true;}if(n[0]!=='@')scope=n;};
 const tools={split,emit,fail,evaluate:t=>evaluate(t).v,define:(n,v)=>{const old=scope;define(n,v);scope=old;},get pc(){return pc;},get final(){return final;}};
 let changed=true,seen=new Set();const rows=source.split(/\r?\n/).map(s=>{let q='';for(let i=0;i<s.length;i++){if(q){if(s[i]===q)q='';}else if(s[i]==='"')q='"';else if(s[i]==="'"&&!/\w/.test(s[i-1]||''))i+=s[i+2]==="'"?2:1;else if(s[i]===';')return s.slice(0,i);}return s;});
 const wide=new Set(); // once absolute, always absolute, so that the passes settle
 function pass(){
  pc=0;scope='';seen=new Set();chunks=[];lines=[];unknown=false;
  rows.forEach((raw,index)=>{
   line=index+1;let s=raw.trim(),m;if(!s)return;
   while((m=/^(@?[a-z_]\w*)\s*:/i.exec(s))){define(m[1],pc);s=s.slice(m[0].length).trim();if(!s)return;}
   if((m=/^\*\s*=\s*(.*)$/.exec(s))){pc=evaluate(m[1]).v&limit-1;return;}
   if((m=/^([a-z_]\w*)\s*=\s*(.*)$/i.exec(s))){const old=scope;define(m[1],evaluate(m[2]).v);scope=old;return;}
   m=/^(\.?\w+)\s*(.*)$/.exec(s);if(!m)fail('nerozumím „'+s+'“');const op=m[1].toLowerCase(),arg=m[2].trim();
   if(op[0]==='.'){
    if(op==='.byte'||op==='.text'||op==='.screen'){for(const a of split(arg)){if(a[0]==='"')for(const c of a.slice(1,-1)){const v=c.charCodeAt(0);emit(op==='.screen'?(v>=64&&v<96?v-64:v>=97&&v<123?v-96:v):v);}else{const {v}=evaluate(a);if(final&&(v<-128||v>255))fail('hodnota '+v+' není bajt');emit(v);}}return;}
    if(op==='.word'){for(const a of split(arg)){const v=evaluate(a).v;emit(v,v>>8);}return;}
    if(op==='.res'){const [n,v]=split(arg).map(a=>evaluate(a).v);if(n<0||n>limit)fail('špatná délka');emit(...new Array(n).fill(v||0));return;}
    if(op==='.align'){const n=evaluate(arg).v;while(pc%n)emit(0);return;}if(directives[op]){directives[op](arg,tools);return;}fail('neznám '+op);
   }
   if(instruction){lines.push({line,at:pc});instruction(op,arg,tools);return;}
   const t=TABLE.get(op);if(!t)fail('neznám instrukci '+op);lines.push({line,at:pc});let mode,value=0,r;
   if(!arg)mode='imp'in t?'imp':'acc';else if(/^a$/i.test(arg)&&'acc'in t)mode='acc';
   else if(arg[0]==='#'){mode='imm';r=evaluate(arg.slice(1));value=r.v;if(final&&(value<-128||value>255))fail('hodnota '+value+' se nevejde do bajtu');}
   else if('rel'in t){mode='rel';value=evaluate(arg).v-pc-2;if(final&&(value<-128||value>127))fail('skok je moc daleko ('+value+')');}
   else if((m=/^\((.*),\s*x\s*\)$/i.exec(arg))){mode='izx';value=evaluate(m[1]).v;}else if((m=/^\((.*)\)\s*,\s*y$/i.exec(arg))){mode='izy';value=evaluate(m[1]).v;}
   else if('ind'in t&&(m=/^\((.*)\)$/.exec(arg))){mode='ind';value=evaluate(m[1]).v;}
   else{m=/^(.*?)\s*(?:,\s*([xy]))?$/i.exec(arg);const i=(m[2]||'').toLowerCase();r=evaluate(m[1]);value=r.v;const small='zp'+i,big=i?'ab'+i:'abs';if(r.miss||value>255||value<0)wide.add(index);mode=small in t&&!wide.has(index)?small:big in t?big:small;if(final&&mode===small&&(value>255||value<0))fail('adresa musí být v nulté stránce');}
   if(!(mode in t))fail(op+' tenhle způsob adresování nemá');emit(t[mode],...(SIZE[mode]===1?[]:SIZE[mode]===2?[value]:[value,value>>8]));
  });
 }
 for(let n=0;n<12&&(changed||unknown);n++){changed=false;pass();}final=true;pass();
 const from=Math.min(...chunks.map(c=>c.at)),to=Math.max(...chunks.map(c=>c.at+c.data.length)),image=new Uint8Array(chunks.length?to-from:0);for(const c of chunks)image.set(c.data,c.at-from);
 return {origin:chunks.length?from:0,image,symbols,lines,size:chunks.reduce((n,c)=>n+c.data.length,0)};
}
const api={assemble,AsmError};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDA65=api;
})(typeof window!=='undefined'?window:globalThis);
