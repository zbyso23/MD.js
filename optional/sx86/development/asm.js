/* SuperXT DREAM: SX86 assembler, 8086 + 186, NASM-like Intel syntax. Original code, GPL-3.0-only.
 * assemble(source,{origin,define}) gives {origin,image,symbols,lines}; lines maps an address to a source line for the debugger.
 * The 0Fh extensions come from isa.js. */
(function(root){'use strict';
const {EXTENDED}=typeof module!=='undefined'&&module.exports?require('./isa.js'):root.SX86ISA;
class AsmError extends Error{constructor(message,line){super('řádek '+line+': '+message);this.line=line;}}
const R8=['al','cl','dl','bl','ah','ch','dh','bh'],R16=['ax','cx','dx','bx','sp','bp','si','di'],SR=['es','cs','ss','ds'],R32=R16.map(n=>'e'+n);
const PREFIX={lock:0xf0,rep:0xf3,repe:0xf3,repz:0xf3,repne:0xf2,repnz:0xf2};
const PLAIN={nop:[0x90],ret:[0xc3],retf:[0xcb],iret:[0xcf],into:[0xce],int3:[0xcc],cbw:[0x98],cwd:[0x99],wait:[0x9b],pushf:[0x9c],popf:[0x9d],sahf:[0x9e],lahf:[0x9f],
 movsb:[0xa4],movsw:[0xa5],cmpsb:[0xa6],cmpsw:[0xa7],stosb:[0xaa],stosw:[0xab],lodsb:[0xac],lodsw:[0xad],scasb:[0xae],scasw:[0xaf],insb:[0x6c],insw:[0x6d],outsb:[0x6e],outsw:[0x6f],
 xlat:[0xd7],xlatb:[0xd7],hlt:[0xf4],cmc:[0xf5],clc:[0xf8],stc:[0xf9],cli:[0xfa],sti:[0xfb],cld:[0xfc],std:[0xfd],daa:[0x27],das:[0x2f],aaa:[0x37],aas:[0x3f],
 pusha:[0x60],popa:[0x61],cwde:[0x66,0x98],cdq:[0x66,0x99],movsd:[0x66,0xa5],cmpsd:[0x66,0xa7],stosd:[0x66,0xab],lodsd:[0x66,0xad],scasd:[0x66,0xaf],pushad:[0x66,0x60],popad:[0x66,0x61],pushfd:[0x66,0x9c],popfd:[0x66,0x9d],leave:[0xc9],aam:[0xd4,10],aad:[0xd5,10]};
const ALU={add:0,or:1,adc:2,sbb:3,and:4,sub:5,xor:6,cmp:7},GROUP3={not:2,neg:3,mul:4,imul:5,div:6,idiv:7},SHIFT={rol:0,ror:1,rcl:2,rcr:3,shl:4,sal:4,shr:5,sar:7};
const CC={o:0,no:1,b:2,c:2,nae:2,nb:3,nc:3,ae:3,e:4,z:4,ne:5,nz:5,be:6,na:6,a:7,nbe:7,s:8,ns:9,p:10,pe:10,np:11,po:11,l:12,nge:12,ge:13,nl:13,le:14,ng:14,g:15,nle:15};
const LOOP={loopne:0xe0,loopnz:0xe0,loope:0xe1,loopz:0xe1,loop:0xe2,jcxz:0xe3};

/* --- expressions: numbers, characters, symbols, $ and $$, C operators; whole numbers only */
const LEVEL=[['|'],['^'],['&'],['<<','>>'],['+','-'],['*','/','%']];
function number(t){
 let m;t=t.replace(/_/g,'').toLowerCase();
 if((m=/^0x([0-9a-f]+)$/.exec(t))||(m=/^([0-9][0-9a-f]*)h$/.exec(t))||(m=/^\$([0-9][0-9a-f]*)$/.exec(t)))return parseInt(m[1],16);
 if((m=/^0b([01]+)$/.exec(t))||(m=/^([01]+)b$/.exec(t)))return parseInt(m[1],2);
 return /^[0-9]+$/.test(t)?parseInt(t,10):null;
}
function evaluate(text,env){
 const tokens=text.match(/'(?:[^'])*'|"(?:[^"])*"|<<|>>|\$\$|\$[0-9][0-9a-fA-F]*|[A-Za-z_.?@][A-Za-z0-9_.?@$]*|[0-9][0-9a-zA-Z_]*|\S/g)||[];
 let i=0;const fail=m=>{throw new AsmError(m+' ve výrazu „'+text+'“',env.line);};
 const unary=()=>{
  const t=tokens[i++];if(t===undefined)fail('chybí hodnota');
  if(t==='-')return -unary();if(t==='+')return unary();if(t==='~')return ~unary();
  if(t==='('){const v=level(0);if(tokens[i++]!==')')fail('chybí závorka');return v;}
  if(t[0]==="'"||t[0]==='"'){let v=0;for(let k=t.length-2;k>0;k--)v=v*256+t.charCodeAt(k);return v;}
  const n=number(t);if(n!==null)return n;
  if(t==='$')return env.here;if(t==='$$')return env.origin;
  if(/^[A-Za-z_.?@]/.test(t))return env.symbol(t);
  fail('neznámý znak '+t);
 };
 const level=d=>{
  if(d===LEVEL.length)return unary();let v=level(d+1);
  while(LEVEL[d].includes(tokens[i])){const o=tokens[i++],b=level(d+1);if((o==='/'||o==='%')&&!b){if(env.known)fail('dělení nulou');v=0;continue;}
   v=o==='|'?v|b:o==='^'?v^b:o==='&'?v&b:o==='<<'?v<<b:o==='>>'?v>>>b:o==='+'?v+b:o==='-'?v-b:o==='*'?v*b:o==='/'?Math.trunc(v/b):v%b;}
  return v;
 };
 const v=level(0);if(i<tokens.length)fail('přebývá „'+tokens[i]+'“');return v;
}

/* --- operands */
function split(text){ // by commas outside quotes, brackets and parentheses
 const out=[];let depth=0,quote='',from=0;
 for(let i=0;i<text.length;i++){const c=text[i];if(quote){if(c===quote)quote='';}else if(c==="'"||c==='"')quote=c;else if(c==='['||c==='(')depth++;else if(c===']'||c===')')depth--;else if(c===','&&!depth){out.push(text.slice(from,i).trim());from=i+1;}}
 const last=text.slice(from).trim();if(last||out.length)out.push(last);return out;
}
function memory(inner,env){
 let seg=null,rest=inner.trim(),m;if((m=/^(es|cs|ss|ds)\s*:\s*(.*)$/i.exec(rest))){seg=SR.indexOf(m[1].toLowerCase());rest=m[2];}
 const regs=[],others=[];let depth=0,from=0,sign='+';const terms=[];
 for(let i=0;i<=rest.length;i++){const c=rest[i];if(c==='(')depth++;else if(c===')')depth--;
  if(i===rest.length||!depth&&(c==='+'||c==='-')&&/[\w)'$?.]\s*$/.test(rest.slice(from,i))){terms.push([sign,rest.slice(from,i).trim()]);sign=c;from=i+1;}}
 for(const [s,t] of terms){const r=t.toLowerCase();if(['bx','bp','si','di'].includes(r)){if(s==='-'||regs.includes(r))throw new AsmError('špatná adresa ['+inner+']',env.line);regs.push(r);}else others.push(s+'('+t+')');}
 const key=regs.sort().join('+'),disp=others.length?evaluate(others.join(''),env):0;
 const rm={'bx+si':0,'bx+di':1,'bp+si':2,'bp+di':3,si:4,di:5,bp:6,bx:7}[key];
 if(regs.length&&rm===undefined)throw new AsmError('registry '+key+' nejdou v adrese dohromady',env.line);
 return {t:'mem',seg,rm:regs.length?rm:-1,disp,reloc:others.length>0&&env.moves(others.join(''))};
}
function operand(text,env){
 let size=0,jump='',strict=false,m;let t=text;
 while((m=/^(byte|word|dword|short|near|far|strict)\b\s*/i.exec(t))){const w=m[1].toLowerCase();if(w==='byte')size=1;else if(w==='word')size=2;else if(w==='dword')size=4;else if(w==='strict')strict=true;else jump=w;t=t.slice(m[0].length);}
 const l=t.toLowerCase();
 if(R8.includes(l))return {t:'reg',size:1,n:R8.indexOf(l)};
 if(R16.includes(l))return {t:'reg',size:2,n:R16.indexOf(l)};
 if(R32.includes(l))return {t:'reg',size:4,n:R32.indexOf(l)};
 if(SR.includes(l))return {t:'sreg',size:2,n:SR.indexOf(l)};
 if((m=/^\[(.*)\]$/.exec(t)))return {...memory(m[1],env),size,jump};
 if(!jump&&(m=/^([^:'"]+):([^:'"]+)$/.exec(t)))return {t:'far',seg:evaluate(m[1],env),off:evaluate(m[2],env)};
 return {t:'imm',size,jump,strict,v:evaluate(t,env),reloc:env.moves(t),text:t};
}

/* --- one instruction */
function encode(name,ops,env){
 /* 32 bits: the prefix 66h, then the 16-bit form with immediates of four bytes */
 const two=encode386(name,ops,env);if(two)return two;
 const o32=ops.some(o=>o.size===4&&o.t!=='imm'||o.t==='imm'&&o.size===4&&name==='push');
 if(o32){if(ops.some(o=>o.t==='sreg'||o.t==='far')||/^(jmp|call|lea|les|lds|bound|in|out|enter|int|ret|retf)$/.test(name)&&name!=='lea')throw new AsmError('tohle s 32 bity neumím: '+name,env.line);ops=ops.map(o=>o.size===4?{...o,size:2,wide:true}:o);}
 const out=[],[a,b,c]=ops,fail=m=>{throw new AsmError(m||'nedovolené operandy pro '+name,env.line);};
 const byte=v=>out.push(v&255),word=v=>{byte(v);byte(v>>8);};
 const range=(v,size)=>{if(env.known&&(size===1?v<-128||v>255:v<-32768||v>65535))fail('hodnota '+v+' se nevejde do '+(size===1?'bajtu':'slova'));};
 const imm=(v,size)=>{if(o32&&size===2){word(v);word(v>>>16);return;}range(v,size);if(size===1)byte(v);else word(v);};
 const signedImm=v=>{const s=o32?v|0:(v<<16)>>16;return s>=-128&&s<=127;};
 const signed8=v=>{const s=(v<<16)>>16;return s>=-128&&s<=127;};
 const count=n=>{if(ops.length!==n)fail(name+' chce '+n+' operandy');};
 const modrm=(reg,o)=>{ // register or memory in the r/m field
  if(o.t==='reg')return byte(0xc0|reg<<3|o.n);
  range(o.disp,2);
  if(o.rm<0){byte(reg<<3|6);return word(o.disp);}
  const d=(o.disp<<16)>>16,mod=o.reloc?2:d===0&&o.rm!==6?0:signed8(d)?1:2;
  byte(mod<<6|reg<<3|o.rm);if(mod===1)byte(d);else if(mod===2)word(d);
 };
 const prefix=()=>{for(const o of ops)if(o.t==='mem'&&o.seg!==null)byte(0x26|o.seg<<3);};
 const isRM=o=>o&&(o.t==='reg'||o.t==='mem'),isImm=o=>o&&o.t==='imm',isReg=o=>o&&o.t==='reg';
 const width=(x,y)=>{const s=(isReg(x)||x.t==='sreg')?x.size:(y&&(isReg(y)||y.t==='sreg'))?y.size:x.size||(y&&y.size)||0;
  if(!s)fail('není jasná velikost, doplň byte nebo word');if(x.size&&x.size!==s||y&&!isImm(y)&&y.size&&y.size!==s)fail('operandy mají různou velikost');return s;};
 const rel=(target,size)=>{const d=target-(env.here+out.length+size);if(size===1){if(env.known&&(d<-128||d>127))fail('krátký skok nedosáhne ('+d+' bajtů)');byte(d);}else word(d);};

 if(Object.hasOwn(EXTENDED,name)){if(ops.length)fail(name+' nemá operandy');byte(0x0f);byte(EXTENDED[name]);return out;}
 if(name in PLAIN&&!ops.length){PLAIN[name].forEach(byte);return out;}
 prefix();
 if(name in ALU){count(2);const n=ALU[name],s=width(a,b),w=s-1;
  if(isImm(b)){if(!o32)range(b.v,s);
   const small=w&&(b.strict?b.size===1:!b.reloc&&signedImm(b.v));
   if(isReg(a)&&a.n===0&&!small){byte(n<<3|4|w);imm(b.v,s);}
   else{byte(small?0x83:0x80|w);modrm(n,a);if(small)byte(b.v);else imm(b.v,s);}}
  else if(isRM(a)&&isReg(b)){byte(n<<3|w);modrm(b.n,a);}
  else if(isReg(a)&&b.t==='mem'){byte(n<<3|2|w);modrm(a.n,b);}
  else fail();
 }else if(name==='mov'){count(2);
  if(a.t==='sreg'){if(!isRM(b)||b.size===1)fail();byte(0x8e);modrm(a.n,b);}
  else if(b.t==='sreg'){if(!isRM(a)||a.size===1)fail();byte(0x8c);modrm(b.n,a);}
  else{const s=width(a,b),w=s-1;
   if(isImm(b)){if(isReg(a)){byte(0xb0|w<<3|a.n);imm(b.v,s);}else if(a.t==='mem'){byte(0xc6|w);modrm(0,a);imm(b.v,s);}else fail();}
   else if(isReg(a)&&a.n===0&&b.t==='mem'&&b.rm<0){byte(0xa0|w);word(b.disp);}
   else if(isReg(b)&&b.n===0&&a.t==='mem'&&a.rm<0){byte(0xa2|w);word(a.disp);}
   else if(isRM(a)&&isReg(b)){byte(0x88|w);modrm(b.n,a);}
   else if(isReg(a)&&b.t==='mem'){byte(0x8a|w);modrm(a.n,b);}
   else fail();}
 }else if(name==='test'){count(2);const s=width(a,b),w=s-1;
  if(isImm(b)){if(isReg(a)&&a.n===0)byte(0xa8|w);else{byte(0xf6|w);modrm(0,a);}imm(b.v,s);}
  else if(isRM(a)&&isReg(b)){byte(0x84|w);modrm(b.n,a);}else if(isReg(a)&&b.t==='mem'){byte(0x84|w);modrm(a.n,b);}else fail();
 }else if(name==='xchg'){count(2);const s=width(a,b),w=s-1;
  if(w&&isReg(a)&&isReg(b)&&(!a.n||!b.n))byte(0x90+a.n+b.n);
  else if(isReg(a)&&isReg(b)){byte(0x86|w);modrm(a.n,b);}else if(isReg(b)&&isRM(a)){byte(0x86|w);modrm(b.n,a);}else if(isReg(a)&&b.t==='mem'){byte(0x86|w);modrm(a.n,b);}else fail();
 }else if(name==='inc'||name==='dec'){count(1);if(!isRM(a))fail();const s=width(a),n=name==='inc'?0:1;
  if(s===2&&isReg(a))byte(0x40+n*8+a.n);else{byte(0xfe|(s-1));modrm(n,a);}
 }else if(name==='imul'&&ops.length>1){const src=ops.length===3?b:a,v=ops.length===3?c:b;
  if(!isReg(a)||a.size!==2||!isRM(src)||!isImm(v))fail();const small=!v.reloc&&signedImm(v.v);byte(small?0x6b:0x69);modrm(a.n,src);if(small)byte(v.v);else imm(v.v,2);
 }else if(name in GROUP3){count(1);if(!isRM(a))fail();byte(0xf6|(width(a)-1));modrm(GROUP3[name],a);
 }else if(name in SHIFT){count(2);if(!isRM(a))fail();const w=width(a)-1,n=SHIFT[name];
  if(isReg(b)&&b.size===1&&b.n===1){byte(0xd2|w);modrm(n,a);}else if(isImm(b)){if(b.v===1){byte(0xd0|w);modrm(n,a);}else{byte(0xc0|w);modrm(n,a);imm(b.v,1);}}else fail();
 }else if(name==='push'){count(1);
  if(a.t==='sreg')byte(0x06|a.n<<3);else if(isImm(a)){const small=a.strict&&a.size?a.size===1:a.size===1||!a.reloc&&signedImm(a.v);byte(small?0x6a:0x68);if(small)byte(a.v);else imm(a.v,2);}
  else if(a.size===1)fail();else if(isReg(a))byte(0x50+a.n);else{byte(0xff);modrm(6,a);}
 }else if(name==='pop'){count(1);
  if(a.t==='sreg'){if(a.n===1)fail('pop cs neexistuje');byte(0x07|a.n<<3);}else if(a.size===1)fail();else if(isReg(a))byte(0x58+a.n);else if(a.t==='mem'){byte(0x8f);modrm(0,a);}else fail();
 }else if(name==='lea'||name==='les'||name==='lds'||name==='bound'){count(2);if(!isReg(a)||a.size!==2||b.t!=='mem')fail();byte({lea:0x8d,les:0xc4,lds:0xc5,bound:0x62}[name]);modrm(a.n,b);
 }else if(name==='jmp'||name==='call'){count(1);const call=name==='call';
  if(a.t==='far'){byte(call?0x9a:0xea);word(a.off);word(a.seg);}
  else if(isImm(a)){if(!call&&a.jump!=='near'&&(a.jump==='short'||!env.long)){byte(0xeb);rel(a.v,1);}else{byte(call?0xe8:0xe9);rel(a.v,2);}}
  else if(a.size===1)fail();else{byte(0xff);modrm((call?2:4)+(a.jump==='far'?1:0),a);}
 }else if(name[0]==='j'&&name.slice(1) in CC){count(1);if(!isImm(a))fail();byte(0x70+CC[name.slice(1)]);rel(a.v,1);
 }else if(name in LOOP){count(1);if(!isImm(a))fail();byte(LOOP[name]);rel(a.v,1);
 }else if(name==='int'){count(1);byte(0xcd);imm(a.v,1);
 }else if(name==='ret'||name==='retf'){count(1);byte(name==='ret'?0xc2:0xca);imm(a.v,2);
 }else if(name==='enter'){count(2);byte(0xc8);imm(a.v,2);imm(b.v,1);
 }else if(name==='aam'||name==='aad'){count(1);byte(name==='aam'?0xd4:0xd5);imm(a.v,1);
 }else if(name==='in'){count(2);if(!isReg(a)||a.n!==0)fail();const w=a.size-1;if(isImm(b)){byte(0xe4|w);imm(b.v,1);}else if(isReg(b)&&b.size===2&&b.n===2)byte(0xec|w);else fail();
 }else if(name==='out'){count(2);if(!isReg(b)||b.n!==0)fail();const w=b.size-1;if(isImm(a)){byte(0xe6|w);imm(a.v,1);}else if(isReg(a)&&a.size===2&&a.n===2)byte(0xee|w);else fail();
 }else fail(name in PLAIN?name+' nemá operandy':'neznámá instrukce '+name);
 if(o32){let at=0;while(at<out.length&&(out[at]&0xe7)===0x26)at++;out.splice(at,0,0x66);}
 return out;
}

/* the instructions of the 80386 behind 0Fh, and near conditional jumps (jz near x) */
function encode386(name,ops,env){
 const [a,b,c]=ops,fail=()=>{throw new AsmError('nedovolené operandy pro '+name,env.line);},out=[];
 const byte=v=>out.push(v&255),word=v=>{byte(v);byte(v>>8);};
 const modrm=(reg,o)=>{if(o.t==='reg')return byte(0xc0|reg<<3|o.n);if(o.rm<0){byte(reg<<3|6);return word(o.disp);}const d=(o.disp<<16)>>16,mod=o.reloc?2:d===0&&o.rm!==6?0:d>=-128&&d<=127?1:2;byte(mod<<6|reg<<3|o.rm);if(mod===1)byte(d);else if(mod===2)word(d);};
 const head=wide=>{for(const o of ops)if(o.t==='mem'&&o.seg!==null)byte(0x26|o.seg<<3);if(wide)byte(0x66);byte(0x0f);};
 const reg=o=>o&&o.t==='reg'&&o.size>1,rm=o=>o&&(o.t==='reg'||o.t==='mem');
 if(name[0]==='j'&&name.slice(1) in CC&&a&&a.jump==='near'){byte(0x0f);byte(0x80+CC[name.slice(1)]);word(a.v-(env.here+out.length+2));return out;}
 if(name==='movzx'||name==='movsx'){if(!reg(a)||!rm(b))fail();const from=b.size||0;if(from!==1&&from!==2||from>=a.size)fail();head(a.size===4);byte((name==='movzx'?0xb6:0xbe)+from-1);modrm(a.n,b);return out;}
 if(name==='shld'||name==='shrd'){if(ops.length!==3||!rm(a)||!reg(b))fail();head(b.size===4);const k=name==='shld'?0xa4:0xac;if(c.t==='reg'&&c.size===1&&c.n===1){byte(k+1);modrm(b.n,a);}else{byte(k);modrm(b.n,a);byte(c.v);}return out;}
 if(name==='bsf'||name==='bsr'){if(!reg(a)||!rm(b))fail();head(a.size===4);byte(name==='bsf'?0xbc:0xbd);modrm(a.n,b);return out;}
 const bits={bt:0,bts:1,btr:2,btc:3};
 if(Object.hasOwn(bits,name)){if(!rm(a)||!b)fail();const size=a.size||(b.t==='reg'?b.size:0);if(size<2)fail();head(size===4);if(b.t==='reg'){byte(0xa3+bits[name]*8);modrm(b.n,a);}else{byte(0xba);modrm(4+bits[name],a);byte(b.v);}return out;}
 if(name==='imul'&&ops.length===2&&reg(a)&&rm(b)){head(a.size===4);byte(0xaf);modrm(a.n,b);return out;}
 return null;
}

/* --- source */
function strip(line){let quote='';for(let i=0;i<line.length;i++){const c=line[i];if(quote){if(c===quote)quote='';}else if(c==="'"||c==='"')quote=c;else if(c===';')return line.slice(0,i).trim();}return line.trim();}
const DATA={db:1,dw:2,dd:4};
const MNEMONIC=name=>/^(movzx|movsx|shld|shrd|bsf|bsr|bt[src]?)$/.test(name)||Object.hasOwn(EXTENDED,name)||name in PLAIN||name in ALU||name in GROUP3||name in SHIFT||name in LOOP||name[0]==='j'&&name.slice(1) in CC||
 /^(mov|test|xchg|inc|dec|push|pop|lea|les|lds|bound|jmp|call|int|enter|in|out)$/.test(name);
function parse(source){
 let parent='';
 return source.split(/\r?\n/).map((raw,index)=>{
  const s={line:index+1,label:null,name:'',rest:'',prefix:[]};let t=strip(raw),m;
  const full=n=>n[0]==='.'?parent+n:n;
  if((m=/^([A-Za-z_.?@][A-Za-z0-9_.?@$]*)\s*:(?!\s*\[)\s*(.*)$/.exec(t))&&!SR.includes(m[1].toLowerCase())){s.label=full(m[1]);t=m[2];}
  else if((m=/^([A-Za-z_.?@][A-Za-z0-9_.?@$]*)\s+((?:equ|db|dw|dd|resb|resw)\b.*)$/i.exec(t))&&!MNEMONIC(m[1].toLowerCase())){s.label=full(m[1]);t=m[2];}
  if(s.label&&s.label[0]!=='.'&&!/^equ\b/i.test(t)&&!s.label.includes('.'))parent=s.label;
  s.parent=parent;
  while((m=/^(lock|rep|repe|repz|repne|repnz|es|cs|ss|ds)\b\s*/i.exec(t))&&t.length>m[0].length){const p=m[1].toLowerCase();s.prefix.push(p in PREFIX?PREFIX[p]:0x26|SR.indexOf(p)<<3);t=t.slice(m[0].length);}
  if((m=/^(\S+)\s*(.*)$/.exec(t))){s.name=m[1].toLowerCase();s.rest=m[2];}
  return s;
 });
}
function assemble(source,{origin=0,define={}}={}){
 const lines=parse(source),symbols=new Map(Object.entries(define)),long=new Set(),addresses=new Set(); // symbols that hold an address
 for(const s of lines)if(s.name==='org'){origin=evaluate(s.rest,{line:s.line,here:0,origin:0,known:true,symbol:n=>{throw new AsmError('org chce číslo',s.line);}});}
 const pass=final=>{
  let here=origin,changed=false;const image=[],map=[],seen=new Set(Object.keys(define));
  lines.forEach((s,index)=>{
   const env={line:s.line,here,origin,known:final,long:long.has(index),symbol:n=>{const k=n[0]==='.'?s.parent+n:n;if(symbols.has(k))return symbols.get(k);if(final)throw new AsmError('neznámý symbol '+n,s.line);return here;}};
   // does the value move with the program? then NASM keeps it a whole word, and so do we
   env.moves=text=>{const at=k=>evaluate(text,{...env,known:false,here:env.here+k,origin:env.origin+k,symbol:n=>env.symbol(n)+(addresses.has(n[0]==='.'?s.parent+n:n)?k:0)});return at(0)!==at(0x100);};
   const define=v=>{if(seen.has(s.label))throw new AsmError('symbol '+s.label+' je tu dvakrát',s.line);seen.add(s.label);if(symbols.get(s.label)!==v){symbols.set(s.label,v);changed=true;}};
   if(s.name==='equ'){if(!s.label)throw new AsmError('equ chce jméno',s.line);define(evaluate(s.rest,env));if(env.moves(s.rest))addresses.add(s.label);return;}
   if(s.label){addresses.add(s.label);define(here);}
   if(!s.name||s.name==='org'||s.name==='bits'||s.name==='cpu'){if(s.name==='bits'&&s.rest.trim()!=='16')throw new AsmError('SX86 je jen 16bitový',s.line);return;}
   let bytes=[],name=s.name,rest=s.rest,times=1,m;
   if(name==='times'){if(!(m=/^(.*?)\s+((?:db|dw|dd|nop|movsb|movsw|stosb|stosw)\b)\s*(.*)$/i.exec(rest)))throw new AsmError('times chce počet a db, dw, dd nebo instrukci',s.line);times=evaluate(m[1],env);name=m[2].toLowerCase();rest=m[3];if(times<0){if(final)throw new AsmError('záporný počet v times',s.line);times=0;}}
   if(name in DATA){const size=DATA[name];for(const item of split(rest)){
      if(/^(['"]).*\1$/.test(item)&&item.length>3){for(const ch of item.slice(1,-1)){const c=ch.codePointAt(0);if(c>255)throw new AsmError('znak mimo bajt: '+ch,s.line);bytes.push(c);}while(bytes.length%size)bytes.push(0);}
      else{const v=evaluate(item,env);if(final&&size<4&&(v<-(1<<(size*8-1))||v>=1<<(size*8)))throw new AsmError('hodnota '+v+' se nevejde',s.line);for(let k=0;k<size;k++)bytes.push(v>>>(8*k)&255);}}}
   else if(name==='resb'||name==='resw')bytes=new Array(Math.max(0,evaluate(rest,env))*(name==='resw'?2:1)).fill(0);
   else if(name==='align'){const [n,fill]=split(rest),k=evaluate(n,env);if(k<1)throw new AsmError('align chce kladné číslo',s.line);bytes=new Array((k-here%k)%k).fill(fill?evaluate(fill.replace(/^db\s+/i,''),env)&255:0x90);}
   else{const ops=split(rest).map(o=>operand(o,env));
    // a jmp that was once too far stays long, so the passes settle
    if(name==='jmp'&&ops.length===1&&ops[0].t==='imm'&&!ops[0].jump&&!env.long&&symbols.size){const d=ops[0].v-(here+s.prefix.length+2);if((d<-128||d>127)&&(final||index>=0&&isKnown(ops[0].text,s,symbols))){long.add(index);env.long=true;changed=true;}}
    bytes=[...s.prefix,...encode(name,ops,env)];}
   if(times!==1){const one=bytes;bytes=[];for(let k=0;k<times;k++)bytes.push(...one);}
   if(bytes.length){map.push({address:here,line:s.line,length:bytes.length});for(const v of bytes)image.push(v);here+=bytes.length;}
   if(here-origin>0x100000)throw new AsmError('program je delší než 1 MiB',s.line);
  });
  return {origin,image:Uint8Array.from(image),symbols,lines:map,changed};
 };
 for(let i=0;i<50;i++){const r=pass(false);if(!r.changed){const f=pass(true);if(!f.changed){delete f.changed;return f;}}}
 throw new AsmError('adresy se neustálily',0);
}
function isKnown(text,s,symbols){return (text.match(/[A-Za-z_.?@][A-Za-z0-9_.?@$]*/g)||[]).every(n=>symbols.has(n[0]==='.'?s.parent+n:n)||number(n)!==null);}
const api={assemble,AsmError};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SX86Asm=api;
})(typeof globalThis!=='undefined'?globalThis:this);
