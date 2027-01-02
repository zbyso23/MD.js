/* SuperXT DREAM: C compiler for SX86. Tokens, parser and trees from optional/m68k/c68/MD-C68.js (commit 5731efd), made 16-bit; the
 * output is text for asm.js: one segment (.COM, CS=DS=SS, org 100h). int and pointers 16 bits, char 8 (signed).
 * outb(port,v), inb(port), asm("..."). Not supported: long, float, unions, goto, struct by value. GPL-3.0-only. */
(function(root){'use strict';
const {assemble}=typeof module!=='undefined'&&module.exports?require('./asm.js'):root.SX86Asm;
class CError extends Error{constructor(message,line){super('řádek '+line+': '+message);this.line=line;this.plain=message;}}
const T={void:{k:'void',size:1},char:{k:'int',size:1,signed:true},uchar:{k:'int',size:1},short:{k:'int',size:2,signed:true},ushort:{k:'int',size:2},int:{k:'int',size:2,signed:true},uint:{k:'int',size:2}};
const ptr=to=>({k:'ptr',size:2,to}),array=(to,n)=>({k:'array',size:to.size*n,to,n}),isPtr=t=>t.k==='ptr'||t.k==='array',align=t=>t.k==='array'?align(t.to):t.k==='struct'?2:t.size>1?2:1;
const typeName=t=>t.k==='int'?(t.signed?'':'unsigned ')+['','char','int'][t.size]:t.k==='ptr'?typeName(t.to)+'*':t.k==='array'?typeName(t.to)+'['+t.n+']':t.k==='struct'?'struct '+t.name:t.k;

// --- text to tokens, with #define for constants and simple text
const OPS=['<<=','>>=','...','->','++','--','<<','>>','<=','>=','==','!=','&&','||','+=','-=','*=','/=','%=','&=','|=','^=','+','-','*','/','%','&','|','^','~','!','<','>','=','?',':',';',',','.','(',')','[',']','{','}'];
const ESC={n:10,r:13,t:9,b:8,0:0,a:7,e:27,'\\':92,"'":39,'"':34};
function tokenize(text,line0=1,macros=new Map(),depth=0){
 const out=[];let i=0,line=line0,start=true;const fail=m=>{throw new CError(m,line);};
 const char=()=>{let c=text.charCodeAt(i++);if(c===92){const e=text[i++];if(e==='x'){let h='';while(/[0-9a-f]/i.test(text[i]||''))h+=text[i++];return parseInt(h||'0',16)&255;}if(!(e in ESC))fail('neznámý znak \\'+e);return ESC[e];}if(c>126)fail('v textu jdou jen znaky bez diakritiky');return c;};
 while(i<text.length){
  const c=text[i];
  if(c==='\n'){line++;i++;start=true;continue;}
  if(c===' '||c==='\t'||c==='\r'){i++;continue;}
  if(text.startsWith('//',i)){while(i<text.length&&text[i]!=='\n')i++;continue;}
  if(text.startsWith('/*',i)){const e=text.indexOf('*/',i+2);if(e<0)fail('neuzavřený komentář');line+=text.slice(i,e).split('\n').length-1;i=e+2;continue;}
  if(c==='#'&&start){
   let e=text.indexOf('\n',i);if(e<0)e=text.length;const d=text.slice(i,e);i=e;let m;
   if((m=/^#\s*define\s+([A-Za-z_]\w*)(\(?)(.*)$/.exec(d))){if(m[2])fail('makra s parametry neumím, použij funkci');macros.set(m[1],tokenize(m[3],line,new Map(),0));}
   else if(!/^#\s*(include|pragma)\b/.test(d))fail('tohle neumím: '+d.trim());continue;
  }
  start=false;
  if(/[A-Za-z_]/.test(c)){let s='';while(/\w/.test(text[i]||''))s+=text[i++];if(macros.has(s)&&depth<8){for(const t of macros.get(s))if(t.t==='id'&&macros.has(t.v)&&t.v!==s)out.push(...tokenize(t.v,line,macros,depth+1));else out.push({...t,line});}else out.push({t:'id',v:s,line});continue;}
  if(/[0-9]/.test(c)){const m=/^(0x[0-9a-f]+|0b[01]+|\d+)([ul]*)/i.exec(text.slice(i,i+40));if(/^[\w.]/.test(text.slice(i+m[0].length)))fail('desetinná čísla neumím, počítej v celých (třeba krát 256)');i+=m[0].length;out.push({t:'num',v:(/^0[0-7]+$/.test(m[1])?parseInt(m[1],8):Number(m[1])),u:/u/i.test(m[2]),line});continue;}
  if(c==="'"){i++;const v=char();if(text[i++]!=="'")fail('chybí apostrof');out.push({t:'num',v,line});continue;}
  if(c==='"'){i++;const b=[];while(text[i]!=='"'){if(i>=text.length||text[i]==='\n')fail('chybí uvozovka na konci textu');b.push(char());}i++;const last=out[out.length-1];if(last&&last.t==='str')last.v.push(...b);else out.push({t:'str',v:b,line});continue;}
  const op=OPS.find(o=>text.startsWith(o,i));if(!op)fail('neznámý znak '+c);out.push({t:'op',v:op,line});i+=op.length;
 }
 return out;
}


function compile(source){
 const macros=new Map([['SX86',[{t:'num',v:1,line:0}]],['NULL',[{t:'num',v:0,line:0}]]]);
 const tokens=[...tokenize('void outb(int port,int value);int inb(int port);',0).map(t=>({...t,line:0})),...tokenize(source,1,macros),{t:'end',line:source.split('\n').length}];let p=0;
 const tok=()=>tokens[p],fail=(m,line=tok().line)=>{throw new CError(m,line);};
 const is=v=>tok().t!=='str'&&tok().t!=='num'&&tok().v===v,accept=v=>is(v)?(p++,true):false,expect=v=>{if(v===';'&&!is(v)&&p)fail('chybí středník',tokens[p-1].line);if(!accept(v))fail(`čekám „${v}“${tok().t==='end'?', ale zdroják skončil':', ale je tu „'+(tok().t==='str'?'text':tok().v)+'“'}`);};
 const name=()=>{const t=tok();if(t.t!=='id'||KEYWORDS.has(t.v))fail('čekám jméno');p++;return t.v;};
 const text=[],o=s=>text.push(' '+s);let labels=0;const label=()=>'L'+labels++,place=l=>text.push(l+':'),jmp=l=>o('jmp '+l);
 const data=[],globals=new Map(),funcs=new Map(),structs=new Map(),strings=new Map(),reserve=[];let scopes=[],frame=0,fn=null,loops=[],debugLocals=[];
 for(const n of ['outb','inb'])funcs.set(n,{name:n,builtin:true,params:null,ret:T.int});
 const moved=(at,n)=>typeof at==='number'?at+n:where(at.label,at.add+n);
 // --- types
 const KEYWORDS=new Set(['void','char','short','int','long','unsigned','signed','struct','enum','const','static','volatile','extern','register','if','else','while','for','do','return','break','continue','switch','case','default','sizeof','typedef','goto','union','float','double']);
 const typedefs=new Map(),startsType=()=>tok().t==='id'&&(/^(void|char|short|int|long|unsigned|signed|struct|enum|const|static|volatile|extern|register|float|double|union)$/.test(tok().v)||typedefs.has(tok().v)&&!lookup(tok().v));
 function baseType(){
  let sign=null,size=0,got=null;
  for(;;){
   const v=tok().t==='id'?tok().v:'';
   if(/^(const|static|volatile|extern|register)$/.test(v))p++;
   else if(v==='unsigned'||v==='signed'){sign=v;p++;}
   else if(v==='void'){p++;got=T.void;}else if(v==='char'){p++;size=1;}else if(v==='short'){p++;size=2;}else if(v==='int'){p++;size=2;}else if(v==='long')fail('long zatím neumím, int má 16 bitů');
   else if(v==='float'||v==='double')fail('desetinná čísla neumím, počítej v celých (třeba krát 256)');else if(v==='union')fail('union neumím');
   else if(v==='struct'){
    p++;const n=tok().t==='id'?name():'#'+p;let s=structs.get(n);if(!s){s={k:'struct',name:n,size:0,fields:null};structs.set(n,s);}
    if(accept('{')){if(s.fields)fail('struct '+n+' už existuje');s.fields=new Map();let o=0;while(!accept('}')){const b=baseType();do{const [ft,fn2]=declarator(b);if(!ft.size||ft.k==='struct'&&!ft.fields)fail('položka nemá známou velikost');if(align(ft)===2)o=o+1&~1;s.fields.set(fn2,{type:ft,at:o});o+=ft.size;}while(accept(','));expect(';');}s.size=o+1&~1;}
    got=s;
   }else if(v==='enum'){p++;if(tok().t==='id')name();if(accept('{')){let n=0;while(!accept('}')){const id=name();if(accept('='))n=constant();globals.set(id,{constant:n++});if(!accept(',')){expect('}');break;}}}got=T.int;}
   else if(typedefs.has(v)&&!got&&!size&&!sign){p++;got=typedefs.get(v);}
   else break;
  }
  if(got)return got;if(!size&&!sign)fail('čekám typ');const u=sign==='unsigned';return size===1?(u?T.uchar:T.char):size===2?(u?T.ushort:T.short):u?T.uint:T.int;
 }
 function declarator(base,abstract=false){
  let t=base;while(accept('*')){while(accept('const')||accept('volatile'));t=ptr(t);}
  if(is('(')&&!abstract)fail('ukazatele na funkce neumím');const n=abstract&&tok().t!=='id'?'':name();return [arrays(t),n];
 }
 function arrays(t){if(!accept('['))return t;if(accept(']'))return array(arrays(t),0);const n=constant();expect(']');if(n<1||n>60000)fail('velikost pole musí být 1 až 60000');return array(arrays(t),n);}
 // --- expressions become small trees {op,type,...}
 const lookup=n=>{for(let i=scopes.length-1;i>=0;i--)if(scopes[i].has(n))return scopes[i].get(n);return globals.get(n);};
 const num=(v,type=T.int)=>({op:'num',v:v<<16>>16,type}),decay=e=>e.type.k==='array'?{op:'addr',e,type:ptr(e.type.to)}:e;
 const arithmetic=(a,b)=>(a.type.size===2&&!a.type.signed&&a.type.k==='int')||(b.type.size===2&&!b.type.signed&&b.type.k==='int')?T.uint:T.int;
 const scalar=(e,line)=>{if(e.type.k==='void')fail('funkce nic nevrací',line);if(e.type.k==='struct')fail('struct jde předat jen ukazatelem (&)',line);return e;};
 function string(s){const k=s.join();if(!strings.has(k)){const l='s'+strings.size;strings.set(k,where(l));bytes(l,[...s,0]);}return strings.get(k);}
 function primary(){
  const t=tok();
  if(t.t==='num'){p++;if(t.v>65535)fail('číslo se nevejde do 16 bitů',t.line);return num(t.v,t.u||t.v>32767?T.uint:T.int);}
  if(t.t==='str'){p++;return {op:'gaddr',at:string(t.v),type:ptr(T.char)};}
  if(accept('(')){const e=expression();expect(')');return e;}
  if(t.t==='id'&&!KEYWORDS.has(t.v)){
   p++;const n=t.v;
   if(accept('(')){
    const f=funcs.get(n);if(!f)fail('neznám funkci '+n,t.line);const args=[];if(!accept(')')){do args.push(decay(scalar(assign(),t.line)));while(accept(','));expect(')');}
    if(f.params&&f.params.length!==args.length)fail(`${n} chce ${f.params.length} parametrů, dostala ${args.length}`,t.line);return {op:'call',f,args,type:f.ret};
   }
   const s=lookup(n);if(!s)fail('neznám '+n,t.line);if(s.constant!==undefined)return num(s.constant);
   return s.local!==undefined?{op:'local',at:s.local,type:s.type}:{op:'global',at:s.at,type:s.type};
  }
  fail(t.t==='end'?'zdroják skončil uprostřed výrazu':'tady čekám hodnotu, ne „'+t.v+'“');
 }
 const lvalue=(e,line)=>{if(!['local','global','deref'].includes(e.op))fail('do tohohle nejde zapisovat',line);return e;};
 const deref=(e,line)=>{e=decay(e);if(e.type.k!=='ptr')fail('hvězdička chce ukazatel',line);if(e.type.to.k==='void')fail('void* nejdřív přetypuj',line);return {op:'deref',e,type:e.type.to};};
 function postfix(){
  let e=primary();
  for(;;){const line=tok().line;
   if(accept('[')){const i=expression();expect(']');e=deref(binary('+',decay(e),scalar(i,line),line),line);}
   else if(is('.')||is('->')){const arrow=accept('->')||(p++,false);if(arrow)e=deref(e,line);if(e.type.k!=='struct'||!e.type.fields)fail('tečka a šipka patří ke struct',line);const n=name(),f=e.type.fields.get(n);if(!f)fail('struct '+e.type.name+' nemá '+n,line);
    if(e.op==='local'||e.op==='global')e={op:e.op,at:moved(e.at,f.at),type:f.type};else e={op:'deref',e:f.at?{op:'bin',o:'+',a:e.e,b:num(f.at),type:ptr(f.type)}:{...e.e,type:ptr(f.type)},type:f.type};}
   else if(is('++')||is('--')){const o=tokens[p++].v;e={op:'post',o:o[0],e:lvalue(e,line),type:e.type,line};}
   else return e;
  }
 }
 function unary(){
  const line=tok().line;
  if(accept('-')){const e=scalar(unary(),line);return e.op==='num'?num(-e.v):{op:'neg',e,type:arithmetic(e,e)};}
  if(accept('+'))return unary();
  if(accept('~')){const e=scalar(unary(),line);return e.op==='num'?num(~e.v):{op:'not',e,type:arithmetic(e,e)};}
  if(accept('!')){const e=decay(scalar(unary(),line));return e.op==='num'?num(e.v?0:1):{op:'lnot',e,type:T.int};}
  if(accept('*'))return deref(unary(),line);
  if(accept('&')){const e=lvalue(unary(),line);return e.op==='deref'?{...e.e,type:ptr(e.type)}:{op:'addr',e,type:ptr(e.type)};}
  if(is('++')||is('--')){const o=tokens[p++].v[0];return compound(o,lvalue(unary(),line),num(1),line);}
  if(accept('sizeof')){if(is('(')){p++;if(startsType()){const [t]=declarator(baseType(),true);expect(')');return num(t.size);}p--;}return num(unary().type.size);}
  if(is('(')){p++;if(startsType()){const [t]=declarator(baseType(),true);expect(')');const e=decay(scalar(unary(),line));if(t.k==='void')return {op:'cast',e,type:t};if(e.op==='num'&&t.k==='int')return num(t.size===1?(t.signed?e.v<<24>>24:e.v&255):e.v,t.size<2?T.int:t);return {op:'cast',e,type:t};}p--;}
  return postfix();
 }
 const LEVEL={'*':10,'/':10,'%':10,'+':9,'-':9,'<<':8,'>>':8,'<':7,'>':7,'<=':7,'>=':7,'==':6,'!=':6,'&':5,'^':4,'|':3,'&&':2,'||':1};
 function fold(o,a,b,u){
  if(u){a&=65535;b&=65535;}
  switch(o){case '+':return a+b;case '-':return a-b;case '*':return Math.imul(a,b);case '/':return b?u?(a>>>0)/(b>>>0):a/b:0;case '%':return b?u?(a>>>0)%(b>>>0):a%b:0;case '<<':return a<<b;case '>>':return u?a>>>b:a>>b;case '&':return a&b;case '|':return a|b;case '^':return a^b;
   case '<':return +(a<b);case '>':return +(a>b);case '<=':return +(a<=b);case '>=':return +(a>=b);case '==':return +(a===b);case '!=':return +(a!==b);case '&&':return +(a&&b?1:0);default:return +(a||b?1:0);}
 }
 function binary(o,a,b,line){
  a=decay(scalar(a,line));b=decay(scalar(b,line));
  if(a.op==='num'&&b.op==='num'){if((o==='/'||o==='%')&&!b.v)fail('dělení nulou',line);return num(Math.trunc(fold(o,a.v,b.v,!arithmetic(a,b).signed)),/[<>=!&|]/.test(o)&&o!=='<<'&&o!=='>>'&&o!=='&'&&o!=='|'?T.int:arithmetic(a,b));}
  if(o==='+'&&b.type.k==='ptr'&&a.type.k!=='ptr')[a,b]=[b,a];
  if(a.type.k==='ptr'&&(o==='+'||o==='-')){
   if(b.type.k==='ptr'){if(o==='+')fail('dva ukazatele sečíst nejde',line);const d={op:'bin',o:'-',a,b,type:T.int};return a.type.to.size>1?binary('/',d,num(a.type.to.size),line):d;}
   const s=a.type.to.size,i=s===1?b:binary('*',b,num(s),line);if(a.op==='gaddr'&&i.op==='num')return {op:'gaddr',at:moved(a.at,o==='+'?i.v:-i.v),type:a.type};
   if(a.op==='addr'&&i.op==='num'&&(a.e.op==='local'||a.e.op==='global'))return {op:'addr',e:{...a.e,at:moved(a.e.at,o==='+'?i.v:-i.v)},type:a.type};return {op:'bin',o,a,b:i,type:a.type};
  }
  const cmp=LEVEL[o]===7||LEVEL[o]===6;if(isPtr(a.type)||isPtr(b.type)){if(!cmp&&o!=='&&'&&o!=='||')fail('s ukazatelem jde jen sčítat, odčítat a porovnávat',line);return {op:'bin',o,a,b,type:T.int,unsigned:true};}
  const t=o==='<<'||o==='>>'?arithmetic(a,a):arithmetic(a,b);return {op:'bin',o,a,b,type:cmp||o==='&&'||o==='||'?T.int:t,unsigned:!t.signed};
 }
 function operators(min){
  let a=unary();
  for(;;){const t=tok(),n=t.t==='op'?LEVEL[t.v]:0;if(!n||n<min)return a;p++;const b=operators(n+1);a=binary(t.v,a,b,t.line);}
 }
 function conditional(){
  const c=operators(1);if(!is('?'))return c;const line=tokens[p++].line,a=decay(scalar(expression(),line));expect(':');const b=decay(scalar(conditional(),line));
  return c.op==='num'?(c.v?a:b):{op:'cond',c:decay(scalar(c,line)),a,b,type:a.type.k==='ptr'?a.type:b.type.k==='ptr'?b.type:arithmetic(a,b)};
 }
 const simple=e=>e.op==='local'||e.op==='global';
 function compound(o,target,value,line){
  scalar(target,line);if(target.type.k==='array')fail('do celého pole zapsat nejde',line);
  if(simple(target))return {op:'set',to:target,v:binary(o,target,value,line),type:target.type};
  const taken={op:'taken',type:target.type},v=binary(o,taken,value,line);return {op:'update',to:target,v,taken,type:target.type}; // the address is evaluated once
 }
 function assign(){
  const a=conditional(),t=tok();
  if(accept('=')){lvalue(a,t.line);if(a.type.k==='array')fail('do celého pole zapsat nejde',t.line);
   if(a.type.k==='struct'){const b=assign();if(b.type!==a.type)fail('různé struct nejdou přiřadit',t.line);return {op:'copy',to:a,from:lvalue(b,t.line),type:T.void};}
   const b=decay(scalar(assign(),t.line));if(a.type.k==='ptr'&&b.type.k==='int'&&b.op!=='num')fail('číslo do ukazatele nejdřív přetypuj',t.line);if(a.type.k==='int'&&b.type.k==='ptr')fail('ukazatel do čísla nejdřív přetypuj',t.line);return {op:'set',to:a,v:b,type:a.type};}
  if(t.t==='op'&&/^(\+|-|\*|\/|%|&|\||\^|<<|>>)=$/.test(t.v)){p++;lvalue(a,t.line);return compound(t.v.slice(0,-1),a,assign(),t.line);}
  return a;
 }
 function expression(){let e=assign();while(is(',')){p++;const b=assign();e={op:'comma',a:e,b,type:b.type};}return e;}
 function constant(){const line=tok().line,e=conditional();if(e.op!=='num')fail('tady musí být číslo známé už při překladu',line);return e.v;}

 /* ---- trees to text, the value in AX, the second operand in CX, addresses in BX */
 const place16=e=>e.op==='local'?'[bp'+(e.at<0?'-'+-e.at:'+'+e.at)+']':e.op==='global'?'['+globalAt(e.at)+']':'[bx]';
 const globalAt=at=>typeof at==='string'?at:at.label+(at.add?(at.add<0?'-':'+')+Math.abs(at.add):'');
 const byte=t=>t.k==='int'&&t.size===1;
 const extend=t=>{if(byte(t))o(t.signed?'cbw':'mov ah,0');};
 function load(e){if(byte(e.type)){o('mov al,'+place16(e));extend(e.type);}else o('mov ax,'+place16(e));}
 const store=(t,to)=>o('mov '+to+','+(byte(t)?'al':'ax'));
 function address(e){if(e.op==='local')o('lea ax,'+place16(e));else if(e.op==='global')o('mov ax,'+globalAt(e.at));else gen(e.e);}
 function toBX(e){if(e.op==='local')o('lea bx,'+place16(e));else if(e.op==='global')o('mov bx,'+globalAt(e.at));else{gen(e.e);o('mov bx,ax');}}
 const easy=e=>e.op==='num'||simple(e)&&e.type.size===2&&e.type.k!=='array'&&e.type.k!=='struct';
 function operands(a,b){if(easy(b)){gen(a);o('mov cx,'+(b.op==='num'?b.v:place16(b)));}else{gen(b);o('push ax');gen(a);o('pop cx');}}
 const CC={'==':'e','!=':'ne','<':'l','>=':'ge','>':'g','<=':'le'},CU={'==':'e','!=':'ne','<':'b','>=':'ae','>':'a','<=':'be'},NOT={e:'ne',ne:'e',l:'ge',ge:'l',g:'le',le:'g',b:'ae',ae:'b',a:'be',be:'a',z:'nz',nz:'z'};
 const branch=(cc,l)=>{const skip=label();o('j'+NOT[cc]+' '+skip);jmp(l);place(skip);}; /* the 8086 has only short conditional jumps */
 function compare(e){operands(e.a,e.b);o('cmp ax,cx');return (e.unsigned?CU:CC)[e.o];}
 function jump(e,yes,no,next){
  if(e.op==='num')return jmp(e.v?yes:no);
  if(e.op==='lnot')return jump(e.e,no,yes,next);
  if(e.op==='bin'&&e.o==='&&'){const m=label();jump(e.a,m,no,m);place(m);return jump(e.b,yes,no,next);}
  if(e.op==='bin'&&e.o==='||'){const m=label();jump(e.a,yes,m,m);place(m);return jump(e.b,yes,no,next);}
  let cc;if(e.op==='bin'&&e.o in CC)cc=compare(e);else{gen(e);o('test ax,ax');cc='nz';}
  if(next===yes)branch(NOT[cc],no);else{branch(cc,yes);if(next!==no)jmp(no);}
 }
 function boolean(e){const y=label(),n=label(),end=label();jump(e,y,n,y);place(y);o('mov ax,1');jmp(end);place(n);o('xor ax,ax');place(end);}
 function gen(e,used=true){
  switch(e.op){
   case 'num':return o('mov ax,'+e.v);
   case 'gaddr':return o('mov ax,'+globalAt(e.at));
   case 'taken':o('mov bx,'+place16({op:'local',at:e.slot}));return load({op:'a0',type:e.type});
   case 'local':case 'global':if(e.type.k==='array'||e.type.k==='struct')return address(e);return load(e);
   case 'deref':if(e.type.k==='array'||e.type.k==='struct')return gen(e.e);toBX(e);return load({op:'a0',type:e.type});
   case 'addr':return address(e.e);
   case 'neg':gen(e.e);return o('neg ax');case 'not':gen(e.e);return o('not ax');
   case 'cast':gen(e.e);return extend(e.type);
   case 'comma':gen(e.a,false);return gen(e.b,used);
   case 'lnot':return boolean(e);
   case 'cond':{const a=label(),b=label(),end=label();jump(e.c,a,b,a);place(a);gen(e.a);jmp(end);place(b);gen(e.b);return place(end);}
   case 'call':{
    if(e.f.builtin){if(e.f.name==='inb'){gen(e.args[0]);o('mov dx,ax');o('in al,dx');return o('mov ah,0');}gen(e.args[0]);o('push ax');gen(e.args[1]);o('pop dx');return o('out dx,al');}
    for(let i=e.args.length-1;i>=0;i--){gen(e.args[i]);o('push ax');}o('call _'+e.f.name);if(e.args.length)o('add sp,'+e.args.length*2);return;}
   case 'set':{
    if(simple(e.to)){gen(e.v);store(e.to.type,place16(e.to));}
    else{gen(e.v);o('push ax');toBX(e.to);o('pop ax');store(e.to.type,'[bx]');}
    if(used)extend(e.to.type);return;}
   case 'update':e.taken.slot=localTemp();toBX(e.to);o('mov '+place16({op:'local',at:e.taken.slot})+',bx');gen(e.v);o('mov bx,'+place16({op:'local',at:e.taken.slot}));store(e.type,'[bx]');if(used)extend(e.type);return;
   case 'post':{const s=e.type.k==='ptr'?e.type.to.size:1;if(!used){gen(compound(e.o,e.e,num(1),e.line),false);return;}
    toBX(e.e);load({op:'a0',type:e.type});o('push ax');o((e.o==='+'?'add':'sub')+' ax,'+s);store(e.type,'[bx]');return o('pop ax');}
   case 'copy':{address(e.from);o('push ax');toBX(e.to);o('pop si');o('mov di,bx');o('mov cx,'+e.to.type.size);return o('rep movsb');}
   case 'bin':{
    const {o:op,a,b}=e;
    if(op==='&&'||op==='||')return boolean(e);
    if(op in CC)return boolean(e);
    operands(a,b);
    if(op==='*')return o('imul cx');
    if(op==='/'||op==='%'){if(e.unsigned){o('xor dx,dx');o('div cx');}else{o('cwd');o('idiv cx');}if(op==='%')o('mov ax,dx');return;}
    if(op==='<<'||op==='>>')return o((op==='<<'?'shl':e.unsigned?'shr':'sar')+' ax,cl');
    return o({'+':'add','-':'sub','&':'and','|':'or','^':'xor'}[op]+' ax,cx');
   }
  }
  fail('interní chyba překladače: '+e.op);
 }
 /* ---- statements */
 const mark=line=>{if(line)text.push('; line '+line);};
 function localVariable(t,n,line){if(scopes[scopes.length-1].has(n))fail(n+' už tady je',line);frame+=t.size+1&~1;if(frame>30000)fail('moc velké lokální proměnné, dej pole mimo funkci',line);const s={type:t,local:-frame};scopes[scopes.length-1].set(n,s);debugLocals.push({name:n,type:t,at:-frame});return s;}
 const bytes=(l,b)=>{data.push(l+':');for(let i=0;i<b.length;i+=16)data.push(' db '+b.slice(i,i+16).map(v=>v&255).join(','));};
 function declareLocal(){
  if(is('static'))fail('static uvnitř funkce neumím, dej proměnnou mimo funkci');const b=baseType();if(accept(';'))return;
  do{const line=tok().line;let [t,n]=declarator(b);if(t.k==='void'||!t.size&&t.k!=='array')fail('proměnná nemá velikost',line);
   if(t.k==='array'&&is('=')){p++;const v=[];if(tok().t==='str'&&t.to.size===1){const s=tokens[p++].v;if(!t.n)t=array(t.to,s.length+1);v.push(...s);}else{const x=initial(t);if(!t.n)t=array(t.to,x.length/t.to.size);v.push(...x);}while(v.length<t.size)v.push(0);const s=localVariable(t,n,line),l=label();bytes(l,v);
    mark(line);o('mov si,'+l);o('lea di,'+place16({op:'local',at:s.local}));o('mov cx,'+t.size);o('rep movsb');continue;}
   if(!t.size)fail('pole musí mít velikost',line);const s=localVariable(t,n,line);
   if(accept('=')){if(t.k==='struct')fail('struct naplň po položkách',line);const v=decay(scalar(assign(),line));mark(line);gen({op:'set',to:{op:'local',at:s.local,type:t},v,type:t},false);}
  }while(accept(','));expect(';');
 }
 function block(){scopes.push(new Map());while(!accept('}')){if(tok().t==='end')fail('chybí „}“');statement();}scopes.pop();}
 function statement(){
  const t=tok(),line=t.line;
  if(accept('{'))return block();if(accept(';'))return;
  if(accept('asm')){expect('(');if(tok().t!=='str')fail('asm chce text instrukce',line);const s=String.fromCharCode(...tokens[p++].v);expect(')');expect(';');mark(line);return o(s);}
  if(startsType())return declareLocal();
  mark(line);
  if(accept('if')){expect('(');const c=decay(scalar(expression(),line));expect(')');const y=label(),n=label();jump(c,y,n,y);place(y);statement();if(accept('else')){const end=label();jmp(end);place(n);statement();place(end);}else place(n);return;}
  if(accept('while')){const top=label(),y=label(),end=label();place(top);expect('(');const c=decay(scalar(expression(),line));expect(')');jump(c,y,end,y);place(y);loops.push({end,next:top});statement();loops.pop();jmp(top);return place(end);}
  if(accept('do')){const top=label(),next=label(),end=label();place(top);loops.push({end,next});statement();loops.pop();expect('while');expect('(');place(next);const c=decay(scalar(expression(),line));expect(')');expect(';');jump(c,top,end,end);return place(end);}
  if(accept('for')){
   expect('(');scopes.push(new Map());if(!accept(';')){if(startsType())declareLocal();else{gen(expression(),false);expect(';');}}
   const top=label(),y=label(),next=label(),end=label();place(top);if(!is(';'))jump(decay(scalar(expression(),line)),y,end,y);expect(';');place(y);const step=is(')')?null:expression();expect(')');
   loops.push({end,next});statement();loops.pop();place(next);if(step)gen(step,false);jmp(top);place(end);scopes.pop();return;
  }
  if(accept('switch')){
   expect('(');const v=decay(scalar(expression(),line));expect(')');gen(v);const s=place16({op:'local',at:localTemp()}),end=label(),test=label();o('mov '+s+',ax');jmp(test);loops.push({end,cases:[],next:loops.length?loops[loops.length-1].next:undefined,isSwitch:true});const me=loops[loops.length-1];
   statement();loops.pop();jmp(end);place(test);o('mov ax,'+s);for(const c of me.cases)if(c.v!==null){o('cmp ax,'+(c.v<<16>>16));branch('e',c.l);}const d=me.cases.find(c=>c.v===null);jmp(d?d.l:end);return place(end);
  }
  if(is('case')||is('default')){const v=accept('default')?null:(p++,constant());expect(':');const s=loops[loops.length-1];if(!s||!s.isSwitch)fail('case patří do switch',line);if(s.cases.some(c=>c.v===v))fail('dvakrát stejný case',line);const l=label();s.cases.push({v,l});return place(l);}
  if(accept('break')){expect(';');const s=loops[loops.length-1];if(!s)fail('break není v cyklu',line);return jmp(s.end);}
  if(accept('continue')){expect(';');const s=loops[loops.length-1];if(!s||s.next===undefined)fail('continue není v cyklu',line);return jmp(s.next);}
  if(accept('return')){if(!is(';')){if(fn.ret.k==='void')fail('tahle funkce nic nevrací (void)',line);gen(decay(scalar(expression(),line)));extend(fn.ret);}else if(fn.ret.k!=='void'&&fn.name!=='main')fail('chybí návratová hodnota',line);expect(';');return jmp(fn.exit);}
  if(accept('goto'))fail('goto neumím',line);if(accept('else'))fail('else bez if',line);
  const e=expression();if(!is(';'))fail('chybí středník',tokens[p-1].line);p++;gen(e,false);
 }
 const localTemp=()=>{frame+=2;return -frame;};
 function initial(t){ // constant data for a global or an array
  const put=(v,n)=>{const b=[];for(let i=0;i<n;i++)b.push(v>>>i*8&255);return b;};
  if(t.k==='array'){
   if(tok().t==='str'&&t.to.size===1){const s=[...tokens[p++].v,0];if(t.n&&s.length-1>t.n)fail('text se do pole nevejde');while(s.length<t.size)s.push(0);return t.n?s.slice(0,t.size):s;}
   expect('{');const out=[];let n=0;while(!accept('}')){if(t.n&&n>=t.n)fail('víc hodnot, než má pole míst');out.push(...initial(t.to));n++;if(!accept(',')){expect('}');break;}}if(t.n)while(out.length<t.size)out.push(0);return out;
  }
  if(t.k==='struct'){expect('{');const out=new Array(t.size).fill(0);for(const f of t.fields.values()){if(is('}'))break;initial(f.type).forEach((b,i)=>{out[f.at+i]=b;});if(!accept(','))break;}expect('}');return out;}
  if(t.k==='ptr')fail('ukazatel naplň až ve funkci main (nebo použij pole)');return put(constant(),t.size);
 }
 const debugFunctions=[];
 /* globals: every one has its label; an address is {label, add} so that constant offsets fold */
 const where=(l,add=0)=>({label:l,add,valueOf(){return 0;}});
 function top(){
  if(accept('typedef')){const [t,n]=declarator(baseType());typedefs.set(n,t);return expect(';');}
  const b=baseType();if(accept(';'))return;
  for(;;){
   const line=tok().line;let [t,n]=declarator(b);
   if(accept('(')){
    const params=[];if(!accept(')')){if(is('void')&&tokens[p+1].v===')')p+=2;else{do{const [pt,pn]=declarator(baseType(),true);if(pt.k==='struct'||pt.k==='void')fail('struct předej ukazatelem',line);params.push({type:pt.k==='array'?ptr(pt.to):pt,name:pn});}while(accept(','));expect(')');}}
    let f=funcs.get(n);if(t.k==='struct')fail('funkce může vrátit jen číslo nebo ukazatel',line);
    if(f&&f.builtin){if(line===0){f.params=params;f.ret=t;return expect(';');}fail(n+' je vestavěná funkce',line);}
    if(f&&f.params&&f.params.length!==params.length)fail(n+' byla předtím s jinými parametry',line);if(!f){if(globals.has(n))fail(n+' už existuje',line);f={name:n,params,ret:t,line};funcs.set(n,f);}
    if(accept(';'))return;expect('{');if(f.done)fail(n+' už existuje',line);f.done=true;f.params=params;f.ret=t;fn=f;f.exit=label();
    scopes=[new Map()];frame=0;debugLocals=[];text.push('_'+n+':');o('push bp');o('mov bp,sp');const patch=text.length;o('sub sp,0');
    params.forEach((q,i)=>{if(!q.name)fail('parametr nemá jméno',line);scopes[0].set(q.name,{type:q.type,local:4+i*2});});
    block();if(n==='main')o('xor ax,ax');place(f.exit);o('mov sp,bp');o('pop bp');o('ret');text[patch]=' sub sp,'+frame;debugFunctions.push({name:n,locals:debugLocals});scopes=[];return;
   }
   if(globals.has(n)||funcs.has(n))fail(n+' už existuje',line);if(t.k==='void')fail('proměnná nemůže být void',line);
   let v=null;if(accept('=')){v=initial(t);if(t.k==='array'&&!t.n)t=array(t.to,v.length/t.to.size);}if(!t.size)fail('velikost '+n+' není známá',line);
   globals.set(n,{type:t,at:where('g_'+n),line});if(v)bytes('g_'+n,v);else reserve.push('g_'+n+': resb '+t.size);
   if(accept(','))continue;expect(';');return;
  }
 }
 while(tok().t!=='end')top();
 const main=funcs.get('main');if(!main||!main.done)fail('chybí funkce main',1);for(const f of funcs.values())if(!f.builtin&&!f.done)fail('funkce '+f.name+' nemá tělo',f.line);
 const asm=['; SX86, from C',' org 100h',' cld',' call _main','halt: hlt',' jmp halt',...text,...data,...reserve].join('\n')+'\n';
 let out;try{out=assemble(asm);}catch(e){throw new CError('asm: '+e.message,0);}
 return {asm,image:out.image,symbols:out.symbols,functions:debugFunctions};
}
const api={compile,CError};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SX86CC=api;
})(typeof globalThis!=='undefined'?globalThis:this);
