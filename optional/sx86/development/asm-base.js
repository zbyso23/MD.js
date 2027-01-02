/* SuperXT DREAM: passes, labels and expressions of the M68000-D assembler. Copy of optional/m6502/MD-A65.js (commit 5731efd)
 * without the 6502; the processor comes in as instruction(op,arg,tools). GPL-3.0-only. */
(function(root){'use strict';
class AsmError extends Error{constructor(message,line){super('Řádek '+line+': '+message);this.line=line;}}
/* instruction(op,arg,tools) replaces the 6502 by another processor, directives {'.name'(arg,tools)} add data of a machine */
function assemble(source,{defines={},instruction,directives={},limit=65536}={}){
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
   m=/^((?:d|col)\.\w+|\.?\w+)\s*(.*)$/i.exec(s);if(!m)fail('nerozumím „'+s+'“');const op=m[1].toLowerCase(),arg=m[2].trim();
   if(op[0]==='.'){
    if(op==='.byte'||op==='.text'||op==='.screen'){for(const a of split(arg)){if(a[0]==='"')for(const c of a.slice(1,-1)){const v=c.charCodeAt(0);emit(op==='.screen'?(v>=64&&v<96?v-64:v>=97&&v<123?v-96:v):v);}else{const {v}=evaluate(a);if(final&&(v<-128||v>255))fail('hodnota '+v+' není bajt');emit(v);}}return;}
    if(op==='.word'){for(const a of split(arg)){const v=evaluate(a).v;emit(v,v>>8);}return;}
    if(op==='.res'){const [n,v]=split(arg).map(a=>evaluate(a).v);if(n<0||n>limit)fail('špatná délka');emit(...new Array(n).fill(v||0));return;}
    if(op==='.align'){const n=evaluate(arg).v;while(pc%n)emit(0);return;}if(directives[op]){directives[op](arg,tools);return;}fail('neznám '+op);
   }
   lines.push({line,at:pc});instruction(op,arg,tools);
  });
 }
 for(let n=0;n<12&&(changed||unknown);n++){changed=false;pass();}final=true;pass();
 const from=Math.min(...chunks.map(c=>c.at)),to=Math.max(...chunks.map(c=>c.at+c.data.length)),image=new Uint8Array(chunks.length?to-from:0);for(const c of chunks)image.set(c.data,c.at-from);
 return {origin:chunks.length?from:0,image,symbols,lines,size:chunks.reduce((n,c)=>n+c.data.length,0)};
}
const api={assemble,AsmError};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.SX86AsmBase=api;
})(typeof window!=='undefined'?window:globalThis);
