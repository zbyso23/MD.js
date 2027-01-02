/* SuperXT DREAM: C compiler for M68000-D. Copy of optional/m68k/c68/MD-C68.js (commit 5731efd); bare machine through cc68k-dream.js,
 * asm("...") for the own instructions. int 32 bits. GPL-3.0-only. */
(function(root){'use strict';
const ASM68=typeof module!=='undefined'&&module.exports?require('./asm68k.js'):root.SX86Asm68;
const RUNTIME_ST=['start_','finish_','mul_','div_','mod_','udiv_','umod_','cls','plot','point','line','box','circle','disc','print','big','number','color','raster','vsync','flip','key','joy','mousex','mousey','mouseb','sound','drum','rnd','sinus','ticks','screen'];
const LIBRARY_ST=`void cls(int c);void plot(int x,int y,int c);int point(int x,int y);void line(int x1,int y1,int x2,int y2,int c);void box(int x,int y,int w,int h,int c);
void circle(int x,int y,int r,int c);void disc(int x,int y,int r,int c);void print(int x,int y,char*t,int c);void big(int x,int y,char*t,int c,int size);void number(int x,int y,int n,int c);
void color(int i,int rgb);void raster(int i,short*table);void vsync(void);void flip(void);int key(void);int joy(void);int mousex(void);int mousey(void);int mouseb(void);
void sound(int ch,int hz,int vol);void drum(void);int rnd(int n);int sinus(int a);int ticks(void);char*screen(void);
enum{KEY_UP=200,KEY_DOWN=201,KEY_LEFT=202,KEY_RIGHT=203,JOY_UP=1,JOY_DOWN=2,JOY_LEFT=4,JOY_RIGHT=8,JOY_FIRE=128,WIDTH=320,HEIGHT=200};`.replace(/\n/g,' ');
class CError extends Error{constructor(message,line){super('řádek '+line+': '+message);this.line=line;this.plain=message;}}
const T={void:{k:'void',size:1},char:{k:'int',size:1,signed:true},uchar:{k:'int',size:1},short:{k:'int',size:2,signed:true},ushort:{k:'int',size:2},int:{k:'int',size:4,signed:true},uint:{k:'int',size:4}};
const ptr=to=>({k:'ptr',size:4,to}),array=(to,n)=>({k:'array',size:to.size*n,to,n}),isPtr=t=>t.k==='ptr'||t.k==='array',align=t=>t.k==='array'?align(t.to):t.k==='struct'?2:t.size>1?2:1;
const typeName=t=>t.k==='int'?(t.signed?'':'unsigned ')+['','char','short','','int'][t.size]:t.k==='ptr'?typeName(t.to)+'*':t.k==='array'?typeName(t.to)+'['+t.n+']':t.k==='struct'?'struct '+t.name:t.k;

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
  if(/[0-9]/.test(c)){const m=/^(0x[0-9a-f]+|0b[01]+|\d+)([ul]*)/i.exec(text.slice(i,i+40));if(/^[\w.]/.test(text.slice(i+m[0].length)))fail('desetinná čísla neumím, počítej v celých (třeba krát 256)');i+=m[0].length;out.push({t:'num',v:(/^0[0-7]+$/.test(m[1])?parseInt(m[1],8):Number(m[1]))|0,u:/u/i.test(m[2]),line});continue;}
  if(c==="'"){i++;const v=char();if(text[i++]!=="'")fail('chybí apostrof');out.push({t:'num',v,line});continue;}
  if(c==='"'){i++;const b=[];while(text[i]!=='"'){if(i>=text.length||text[i]==='\n')fail('chybí uvozovka na konci textu');b.push(char());}i++;const last=out[out.length-1];if(last&&last.t==='str')last.v.push(...b);else out.push({t:'str',v:b,line});continue;}
  const op=OPS.find(o=>text.startsWith(o,i));if(!op)fail('neznámý znak '+c);out.push({t:'op',v:op,line});i+=op.length;
 }
 return out;
}

/* link: machine code from an assembler {code, names: Map name -> offset}; prototypes without a body are looked up there, the result says asmAt */
/* platform: another machine with its own library {macro, names (jump table), library (prototypes), code (base64), end (words after main)} */
function compile(source,{target='st',platform=null,link=null}={}){
 const RUNTIME=platform?platform.names:RUNTIME_ST,LIBRARY=platform?platform.library:LIBRARY_ST;
 const macros=new Map([[platform?platform.macro:target==='amiga'?'AMIGA':'ATARI',[{t:'num',v:1,line:0}]],['NULL',[{t:'num',v:0,line:0}]]]);
 const tokens=[...tokenize(LIBRARY,0).map(t=>({...t,line:0})),...tokenize(source,1,macros),{t:'end',line:source.split('\n').length}];let p=0;
 const tok=()=>tokens[p],fail=(m,line=tok().line)=>{throw new CError(m,line);};
 const is=v=>tok().t!=='str'&&tok().t!=='num'&&tok().v===v,accept=v=>is(v)?(p++,true):false,expect=v=>{if(v===';'&&!is(v)&&p)fail('chybí středník',tokens[p-1].line);if(!accept(v))fail(`čekám „${v}“${tok().t==='end'?', ale zdroják skončil':', ale je tu „'+(tok().t==='str'?'text':tok().v)+'“'}`);};
 const name=()=>{const t=tok();if(t.t!=='id'||KEYWORDS.has(t.v))fail('čekám jméno');p++;return t.v;};
 // --- machine code
 const code=[],fixes=[],lines=[],labels=[];const w=(...v)=>{for(const x of v)code.push(x&0xffff);},l32=v=>w(v>>>16,v);
 const label=()=>{labels.push(-1);return labels.length-1;},place=l=>{labels[l]=code.length;},branch=(op,l)=>{w(op,0);fixes.push([code.length-1,l]);};
 const JMP=0x6000,JNE=0x6600,JEQ=0x6700,BSR=0x6100;
 const data=[];let bss=0;const globals=new Map(),funcs=new Map(),structs=new Map(),strings=new Map();let scopes=[],frame=0,fn=null,loops=[],debugLocals=[];
 RUNTIME.forEach((n,i)=>funcs.set(n,{name:n,runtime:i,params:null,ret:T.int}));
 const push=()=>w(0x2f00),popD1=()=>w(0x221f);
 const loadConst=(v,r=0)=>{v|=0;if(v>=-128&&v<128)w(0x7000|r<<9|v&255);else{w(0x203c|r<<9);l32(v);}};
 const addrGlobal=o=>{w(0x41ed,0);fixes.push([code.length-1,'g',o]);w(0x2008);}; // LEA d16(A5),A0; MOVE.L A0,D0
 const cleanup=n=>{if(n>0&&n<=8)w(0x508f|(n&7)<<9);else if(n)w(0x4fef,n);};
 function call(f,args){ // args: functions that leave their value in D0, pushed from the last
  for(let i=args.length-1;i>=0;i--){args[i]();push();}
  if(f.runtime!==undefined){w(BSR,0);fixes.push([code.length-1,'r',f.runtime]);}else branch(BSR,f.label);
  cleanup(args.length*4);
 }
 // --- types
 const KEYWORDS=new Set(['void','char','short','int','long','unsigned','signed','struct','enum','const','static','volatile','extern','register','if','else','while','for','do','return','break','continue','switch','case','default','sizeof','typedef','goto','union','float','double']);
 const typedefs=new Map(),startsType=()=>tok().t==='id'&&(/^(void|char|short|int|long|unsigned|signed|struct|enum|const|static|volatile|extern|register|float|double|union)$/.test(tok().v)||typedefs.has(tok().v)&&!lookup(tok().v));
 function baseType(){
  let sign=null,size=0,got=null;
  for(;;){
   const v=tok().t==='id'?tok().v:'';
   if(/^(const|static|volatile|extern|register)$/.test(v))p++;
   else if(v==='unsigned'||v==='signed'){sign=v;p++;}
   else if(v==='void'){p++;got=T.void;}else if(v==='char'){p++;size=1;}else if(v==='short'){p++;size=2;}else if(v==='int'){p++;size=size||4;}else if(v==='long'){p++;size=4;}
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
 function arrays(t){if(!accept('['))return t;if(accept(']'))return array(arrays(t),0);const n=constant();expect(']');if(n<1||n>262144)fail('velikost pole musí být 1 až 262144');return array(arrays(t),n);}
 // --- expressions become small trees {op,type,...}
 const lookup=n=>{for(let i=scopes.length-1;i>=0;i--)if(scopes[i].has(n))return scopes[i].get(n);return globals.get(n);};
 const num=(v,type=T.int)=>({op:'num',v:v|0,type}),decay=e=>e.type.k==='array'?{op:'addr',e,type:ptr(e.type.to)}:e;
 const arithmetic=(a,b)=>(a.type.size===4&&!a.type.signed&&a.type.k==='int')||(b.type.size===4&&!b.type.signed&&b.type.k==='int')?T.uint:T.int;
 const scalar=(e,line)=>{if(e.type.k==='void')fail('funkce nic nevrací',line);if(e.type.k==='struct')fail('struct jde předat jen ukazatelem (&)',line);return e;};
 function string(bytes){const k=bytes.join();if(!strings.has(k)){strings.set(k,data.length);data.push(...bytes,0);}return strings.get(k);}
 function primary(){
  const t=tok();
  if(t.t==='num'){p++;return num(t.v,t.u?T.uint:T.int);}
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
    if(e.op==='local'||e.op==='global')e={op:e.op,at:e.at+f.at,type:f.type};else e={op:'deref',e:f.at?{op:'bin',o:'+',a:e.e,b:num(f.at),type:ptr(f.type)}:{...e.e,type:ptr(f.type)},type:f.type};}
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
  if(is('(')){p++;if(startsType()){const [t]=declarator(baseType(),true);expect(')');const e=decay(scalar(unary(),line));if(t.k==='void')return {op:'cast',e,type:t};if(e.op==='num'&&t.k==='int')return num(t.size===1?(t.signed?e.v<<24>>24:e.v&255):t.size===2?(t.signed?e.v<<16>>16:e.v&65535):e.v,t.size<4?T.int:t);return {op:'cast',e,type:t};}p--;}
  return postfix();
 }
 const LEVEL={'*':10,'/':10,'%':10,'+':9,'-':9,'<<':8,'>>':8,'<':7,'>':7,'<=':7,'>=':7,'==':6,'!=':6,'&':5,'^':4,'|':3,'&&':2,'||':1};
 function fold(o,a,b,u){
  switch(o){case '+':return a+b;case '-':return a-b;case '*':return Math.imul(a,b);case '/':return b?u?(a>>>0)/(b>>>0):a/b:0;case '%':return b?u?(a>>>0)%(b>>>0):a%b:0;case '<<':return a<<b;case '>>':return u?a>>>b:a>>b;case '&':return a&b;case '|':return a|b;case '^':return a^b;
   case '<':return +(u?a>>>0<b>>>0:a<b);case '>':return +(u?a>>>0>b>>>0:a>b);case '<=':return +(u?a>>>0<=b>>>0:a<=b);case '>=':return +(u?a>>>0>=b>>>0:a>=b);case '==':return +(a===b);case '!=':return +(a!==b);case '&&':return +(a&&b?1:0);default:return +(a||b?1:0);}
 }
 function binary(o,a,b,line){
  a=decay(scalar(a,line));b=decay(scalar(b,line));
  if(a.op==='num'&&b.op==='num'){if((o==='/'||o==='%')&&!b.v)fail('dělení nulou',line);return num(Math.trunc(fold(o,a.v,b.v,!arithmetic(a,b).signed)),/[<>=!&|]/.test(o)&&o!=='<<'&&o!=='>>'&&o!=='&'&&o!=='|'?T.int:arithmetic(a,b));}
  if(o==='+'&&b.type.k==='ptr'&&a.type.k!=='ptr')[a,b]=[b,a];
  if(a.type.k==='ptr'&&(o==='+'||o==='-')){
   if(b.type.k==='ptr'){if(o==='+')fail('dva ukazatele sečíst nejde',line);const d={op:'bin',o:'-',a,b,type:T.int};return a.type.to.size>1?binary('/',d,num(a.type.to.size),line):d;}
   const s=a.type.to.size,i=s===1?b:binary('*',b,num(s),line);if(a.op==='gaddr'&&i.op==='num')return {op:'gaddr',at:a.at+(o==='+'?i.v:-i.v),type:a.type};
   if(a.op==='addr'&&i.op==='num'&&(a.e.op==='local'||a.e.op==='global'))return {op:'addr',e:{...a.e,at:a.e.at+(o==='+'?i.v:-i.v)},type:a.type};return {op:'bin',o,a,b:i,type:a.type};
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
 // --- trees to machine code, value in D0
 const extend=t=>{if(t.k!=='int'||t.size===4)return;if(t.size===2){if(t.signed)w(0x48c0);else w(0x0280,0,0xffff);}else if(t.signed)w(0x4880,0x48c0);else w(0x0280,0,0x00ff);};
 const moveSize=t=>t.k==='int'?t.size===1?0x1000:t.size===2?0x3000:0x2000:0x2000;
 const place16=e=>{if(e.op==='local')w(e.at);else{w(0);fixes.push([code.length-1,'g',e.at]);}};
 const zeroFirst=t=>t.k==='int'&&t.size<4&&!t.signed;
 function load(e){ // from a variable or (A0)
  const t=e.type,ea=e.op==='local'?0x2e:e.op==='global'?0x2d:0x10;if(zeroFirst(t))w(0x7000);w(moveSize(t)|ea);if(ea!==0x10)place16(e);if(!zeroFirst(t))extend(t);
 }
 function address(e){ // into D0
  if(e.op==='local'){w(0x41ee,e.at);w(0x2008);}else if(e.op==='global')addrGlobal(e.at);else gen(e.e);
 }
 function toA0(e){if(e.op==='local')w(0x41ee,e.at);else if(e.op==='global'){w(0x41ed,0);fixes.push([code.length-1,'g',e.at]);}else{gen(e.e);w(0x2040);}}
 const easy=e=>e.op==='num'||simple(e)&&e.type.k!=='array'&&e.type.k!=='struct'||e.op==='cast'&&e.type.size===4&&easy(e.e); // may go straight to D1
 function toD1(e){while(e.op==='cast')e=e.e;if(e.op==='num')return loadConst(e.v,1);const t=e.type;if(zeroFirst(t))w(0x7200);w(moveSize(t)|0x200|(e.op==='local'?0x2e:0x2d));place16(e);if(t.k==='int'&&t.size<4&&t.signed){if(t.size===1)w(0x4881);w(0x48c1);}}
 function operands(a,b){if(easy(b)){gen(a);toD1(b);}else{gen(b);push();gen(a);popD1();}} // a in D0, b in D1
 const small=e=>{while(e.op==='cast'&&e.type.size===4)e=e.e;return e.op==='num'?e.v>=-32768&&e.v<=32767:e.type.k==='int'&&(e.type.size===1||e.type.size===2&&e.type.signed);};
 const CC={'==':7,'!=':6,'<':13,'>=':12,'>':14,'<=':15},CU={'==':7,'!=':6,'<':5,'>=':4,'>':2,'<=':3};
 function compare(e){operands(e.a,e.b);w(0xb081);return (e.unsigned?CU:CC)[e.o];}
 function jump(e,yes,no,next){ // branch on a condition; next says which label follows
  if(e.op==='num')return branch(JMP,e.v?yes:no);
  if(e.op==='lnot')return jump(e.e,no,yes,next);
  if(e.op==='bin'&&e.o==='&&'){const m=label();jump(e.a,m,no,m);place(m);return jump(e.b,yes,no,next);}
  if(e.op==='bin'&&e.o==='||'){const m=label();jump(e.a,yes,m,m);place(m);return jump(e.b,yes,no,next);}
  let cc;if(e.op==='bin'&&e.o in CC)cc=compare(e);else{gen(e);w(0x4a80);cc=6;}
  if(next===yes)branch(0x6000|(cc^1)<<8,no);else{branch(0x6000|cc<<8,yes);if(next!==no)branch(JMP,no);}
 }
 function multiply(e){
  let {a,b}=e;if(a.op==='num')[a,b]=[b,a];
  if(b.op==='num'){const v=b.v,s=Math.log2(Math.abs(v));if(v===0){gen(a);return w(0x7000);}if(Number.isInteger(s)&&v>0){gen(a);return shiftConst(s,true);}
   if([3,5,6,10,12,20,40].includes(v)){gen(a);w(0x2200);const f={3:[1,0,'a',0],5:[2,0,'a',0],6:[1,0,'a',1],10:[2,0,'a',1],12:[1,0,'a',2],20:[2,0,'a',2],40:[2,0,'a',3]}[v];shiftConst(f[0],true);w(0xd081);return shiftConst(f[3],true);}}
  operands(a,b);if(small(a)&&small(b))return w(0xc1c1);runtime('mul_');
 }
 function runtime(n){w(0x2f01,0x2f00);w(BSR,0);fixes.push([code.length-1,'r',RUNTIME.indexOf(n)]);cleanup(8);}
 function shiftConst(n,left,signed=true){if(n>31)return w(0x7000);while(n>0){const k=Math.min(8,n);w(0xe080|(k&7)<<9|(left?0x100:0)|(signed&&!left?0:8));n-=k;}}
 function gen(e,used=true){
  switch(e.op){
   case 'num':return loadConst(e.v);
   case 'gaddr':return addrGlobal(e.at);
   case 'taken':w(0x206e,e.slot);return load({op:'a0',type:e.type});
   case 'local':case 'global':if(e.type.k==='array'||e.type.k==='struct')return address(e);return load(e);
   case 'deref':if(e.type.k==='array'||e.type.k==='struct')return gen(e.e);toA0(e);return load({op:'a0',type:e.type});
   case 'addr':return address(e.e);
   case 'neg':gen(e.e);return w(0x4480);case 'not':gen(e.e);return w(0x4680);
   case 'cast':gen(e.e);if(e.type.k==='int'&&e.type.size<4)extend(e.type);return;
   case 'comma':gen(e.a,false);return gen(e.b,used);
   case 'lnot':gen(e.e);return w(0x4a80,0x57c0,0x0280,0,1);
   case 'cond':{const a=label(),b=label(),end=label();jump(e.c,a,b,a);place(a);gen(e.a);branch(JMP,end);place(b);gen(e.b);return place(end);}
   case 'call':return call(e.f,e.args.map(a=>()=>gen(a)));
   case 'set':{
    if(simple(e.to)){if(e.v.op==='num'&&!used&&!e.v.v){w(e.to.type.size===1?0x4200|(e.to.op==='local'?0x2e:0x2d):(e.to.type.size===2?0x4240:0x4280)|(e.to.op==='local'?0x2e:0x2d));return place16(e.to);}
     gen(e.v);w(moveSize(e.to.type)|(e.to.op==='local'?0xd40:0xb40));place16(e.to);}
    else if(easy(e.v)){toA0(e.to);if(e.v.op==='num')loadConst(e.v.v);else gen(e.v);w(moveSize(e.to.type)|0x80);}
    else{gen(e.v);push();toA0(e.to);w(0x201f);w(moveSize(e.to.type)|0x80);}
    if(used)extend(e.to.type);return;}
   case 'update':e.taken.slot=localTemp();toA0(e.to);w(0x2d48,e.taken.slot);gen(e.v);w(0x206e,e.taken.slot);w(moveSize(e.type)|0x80);if(used)extend(e.type);return;
   case 'post':{const s=e.type.k==='ptr'?e.type.to.size:1;if(!used){gen(compound(e.o,e.e,num(1),e.line),false);return;}
    toA0(e.e);load({op:'a0',type:e.type});push();loadConst(s,1);w(e.o==='+'?0xd081:0x9081);w(moveSize(e.type)|0x80);return w(0x201f);}
   case 'copy':{address(e.from);push();toA0(e.to);w(0x225f);const n=e.to.type.size>>1;w(0x303c,n-1);w(0x30d9);return w(0x51c8,0xfffc);}
   case 'bin':{
    const {o,a,b}=e;
    if(o==='&&'||o==='||'){const y=label(),n=label(),end=label();jump(e,y,n,y);place(y);w(0x7001);branch(JMP,end);place(n);w(0x7000);return place(end);}
    if(o in CC){const c=compare(e);w(0x50c0|c<<8);return w(0x0280,0,1);}
    if(o==='*')return multiply(e);
    if((o==='/'||o==='%')&&b.op==='num'&&b.v>0&&Number.isInteger(Math.log2(b.v))&&e.unsigned){gen(a);if(o==='/')return shiftConst(Math.log2(b.v),false,false);w(0x0280);return l32(b.v-1);}
    if(o==='/'||o==='%'){operands(a,b);return runtime((e.unsigned?'u':'')+(o==='/'?'div_':'mod_'));}
    if(o==='<<'||o==='>>'){if(b.op==='num'&&b.v>=0){gen(a);return shiftConst(b.v,o==='<<',!e.unsigned);}operands(a,b);return w(o==='<<'?0xe3a8:e.unsigned?0xe2a8:0xe2a0);}
    if(b.op==='num'){gen(a);const v=b.v;if((o==='+'||o==='-')&&v>=1&&v<=8)return w((o==='+'?0x5080:0x5180)|(v&7)<<9);w({'+':0x0680,'-':0x0480,'&':0x0280,'|':0x0080,'^':0x0a80}[o]);return l32(v);}
    operands(a,b);return w({'+':0xd081,'-':0x9081,'&':0xc081,'|':0x8081,'^':0xb380}[o]);
   }
  }
  fail('interní chyba překladače: '+e.op);
 }
 // --- statements
 const mark=line=>{const last=lines[lines.length-1];if(line&&!(last&&last.at===code.length*2))lines.push({at:code.length*2,line});};
 function localVariable(t,n,line){if(scopes[scopes.length-1].has(n))fail(n+' už tady je',line);frame+=t.size;if(frame&1)frame++;if(frame>32000)fail('moc velké lokální proměnné, dej pole mimo funkci',line);const s={type:t,local:-frame};scopes[scopes.length-1].set(n,s);debugLocals.push({name:n,type:t,at:-frame,from:code.length*2});return s;}
 function declareLocal(){
  if(is('static'))fail('static uvnitř funkce neumím, dej proměnnou mimo funkci');const b=baseType();if(accept(';'))return;
  do{const line=tok().line;let [t,n]=declarator(b);if(t.k==='void'||!t.size&&t.k!=='array')fail('proměnná nemá velikost',line);
   if(t.k==='array'&&is('=')){p++;const bytes=[];if(tok().t==='str'&&t.to.size===1){const s=tokens[p++].v;if(!t.n)t=array(t.to,s.length+1);bytes.push(...s);}else{const v=initial(t);if(!t.n)t=array(t.to,v.length/t.to.size);bytes.push(...v);}while(bytes.length<t.size)bytes.push(0);const s=localVariable(t,n,line),at=data.length+(data.length&1);while(data.length<at)data.push(0);data.push(...bytes);
    mark(line);w(0x41ed,0);fixes.push([code.length-1,'g',at]);w(0x43ee,s.local);w(0x303c,t.size-1);w(0x12d8);w(0x51c8,0xfffc);continue;}
   if(!t.size)fail('pole musí mít velikost',line);const s=localVariable(t,n,line);
   if(accept('=')){if(t.k==='struct')fail('struct naplň po položkách',line);const v=decay(scalar(assign(),line));mark(line);gen({op:'set',to:{op:'local',at:s.local,type:t},v,type:t},false);}
  }while(accept(','));expect(';');
 }
 function block(){scopes.push(new Map());while(!accept('}')){if(tok().t==='end')fail('chybí „}“');statement();}scopes.pop();}
 function statement(){
  const t=tok(),line=t.line;
  if(accept('asm')){expect('(');if(tok().t!=='str')fail('asm chce text instrukce',line);const text=String.fromCharCode(...tokens[p++].v);expect(')');expect(';');mark(line);let b;try{b=ASM68.assemble(' '+text).image;}catch(e){fail('asm: '+e.message,line);}for(let i=0;i<b.length;i+=2)w(b[i]<<8|b[i+1]);return;}
  if(accept('{'))return block();if(accept(';'))return;
  if(startsType())return declareLocal();
  mark(line);
  if(accept('if')){expect('(');const c=decay(scalar(expression(),line));expect(')');const y=label(),n=label();jump(c,y,n,y);place(y);statement();if(accept('else')){const end=label();branch(JMP,end);place(n);statement();place(end);}else place(n);return;}
  if(accept('while')){const top=label(),y=label(),end=label();place(top);expect('(');const c=decay(scalar(expression(),line));expect(')');jump(c,y,end,y);place(y);loops.push({end,next:top});statement();loops.pop();branch(JMP,top);return place(end);}
  if(accept('do')){const top=label(),next=label(),end=label();place(top);loops.push({end,next});statement();loops.pop();expect('while');expect('(');place(next);mark(tok().line);const c=decay(scalar(expression(),line));expect(')');expect(';');jump(c,top,end,end);return place(end);}
  if(accept('for')){
   expect('(');scopes.push(new Map());if(!accept(';')){if(startsType())declareLocal();else{gen(expression(),false);expect(';');}}
   const top=label(),y=label(),next=label(),end=label();place(top);mark(line);if(!is(';'))jump(decay(scalar(expression(),line)),y,end,y);expect(';');place(y);const step=is(')')?null:expression();expect(')');
   loops.push({end,next});statement();loops.pop();place(next);mark(line);if(step)gen(step,false);branch(JMP,top);place(end);scopes.pop();return;
  }
  if(accept('switch')){
   expect('(');const v=decay(scalar(expression(),line));expect(')');gen(v);const s=localTemp(),end=label(),test=label();w(0x2d40,s);branch(JMP,test);loops.push({end,cases:[],next:loops.length?loops[loops.length-1].next:undefined,isSwitch:true});const me=loops[loops.length-1];
   statement();loops.pop();branch(JMP,end);place(test);w(0x202e,s);for(const c of me.cases)if(c.v!==null){w(0x0c80);l32(c.v);branch(JEQ,c.l);}const d=me.cases.find(c=>c.v===null);branch(JMP,d?d.l:end);return place(end);
  }
  if(is('case')||is('default')){const v=accept('default')?null:(p++,constant());expect(':');const s=loops[loops.length-1];if(!s||!s.isSwitch)fail('case patří do switch',line);if(s.cases.some(c=>c.v===v))fail('dvakrát stejný case',line);const l=label();s.cases.push({v,l});return place(l);}
  if(accept('break')){expect(';');const s=loops[loops.length-1];if(!s)fail('break není v cyklu',line);return branch(JMP,s.end);}
  if(accept('continue')){expect(';');const s=loops[loops.length-1];if(!s||s.next===undefined)fail('continue není v cyklu',line);return branch(JMP,s.next);}
  if(accept('return')){if(!is(';')){if(fn.ret.k==='void')fail('tahle funkce nic nevrací (void)',line);gen(decay(scalar(expression(),line)));if(fn.ret.size<4)extend(fn.ret);}else if(fn.ret.k!=='void'&&fn.name!=='main')fail('chybí návratová hodnota',line);expect(';');return branch(JMP,fn.exit);}
  if(accept('goto'))fail('goto neumím',line);if(accept('else'))fail('else bez if',line);
  const e=expression();if(!is(';'))fail('chybí středník',tokens[p-1].line);p++;gen(e,false);
 }
 const localTemp=()=>{frame+=4;return -frame;};
 function initial(t){ // constant data for a global or an array
  const put=(v,n)=>{const b=[];for(let i=n-1;i>=0;i--)b.push(v>>>i*8&255);return b;};
  if(t.k==='array'){
   if(tok().t==='str'&&t.to.size===1){const s=[...tokens[p++].v,0];if(t.n&&s.length-1>t.n)fail('text se do pole nevejde');while(s.length<t.size)s.push(0);return t.n?s.slice(0,t.size):s;}
   expect('{');const out=[];let n=0;while(!accept('}')){if(t.n&&n>=t.n)fail('víc hodnot, než má pole míst');out.push(...initial(t.to));n++;if(!accept(',')){expect('}');break;}}if(t.n)while(out.length<t.size)out.push(0);return out;
  }
  if(t.k==='struct'){expect('{');const out=new Array(t.size).fill(0);for(const f of t.fields.values()){if(is('}'))break;initial(f.type).forEach((b,i)=>{out[f.at+i]=b;});if(!accept(','))break;}expect('}');return out;}
  if(t.k==='ptr')fail('ukazatel naplň až ve funkci main (nebo použij pole)');return put(constant(),t.size);
 }
 const debugFunctions=[];
 function top(){
  if(accept('typedef')){const [t,n]=declarator(baseType());typedefs.set(n,t);return expect(';');}
  const b=baseType();if(accept(';'))return;
  for(;;){
   const line=tok().line;let [t,n]=declarator(b);
   if(accept('(')){
    const params=[];if(!accept(')')){if(is('void')&&tokens[p+1].v===')')p+=2;else{do{const [pt,pn]=declarator(baseType(),true);if(pt.k==='struct'||pt.k==='void')fail('struct předej ukazatelem',line);params.push({type:pt.k==='array'?ptr(pt.to):pt,name:pn});}while(accept(','));expect(')');}}
    let f=funcs.get(n);if(t.k==='struct')fail('funkce může vrátit jen číslo nebo ukazatel',line);
    if(f&&f.runtime!==undefined){if(line===0){f.params=params;f.ret=t;return expect(';');}fail(n+' je funkce z knihovny, pojmenuj svou jinak',line);}
    if(f&&f.params&&f.params.length!==params.length)fail(n+' byla předtím s jinými parametry',line);if(!f){if(globals.has(n))fail(n+' už existuje',line);f={name:n,label:label(),params,ret:t,line};funcs.set(n,f);}
    if(accept(';'))return;expect('{');if(f.done)fail(n+' už existuje',line);f.done=true;f.params=params;f.ret=t;fn=f;f.exit=label();
    scopes=[new Map()];frame=0;debugLocals=[];place(f.label);const start=code.length*2;w(0x4e56,0);const patch=code.length-1;
    params.forEach((q,i)=>{if(!q.name)fail('parametr nemá jméno',line);const at=8+i*4+(4-Math.min(4,q.type.size));scopes[0].set(q.name,{type:q.type,local:at});debugLocals.push({name:q.name,type:q.type,at,from:0});});
    block();mark(tokens[p-1].line);if(n==='main')w(0x7000);place(f.exit);w(0x4e5e,0x4e75);frame=frame+1&~1;code[patch]=-frame&0xffff;debugFunctions.push({name:n,from:start,to:code.length*2,locals:debugLocals});scopes=[];return;
   }
   if(globals.has(n)||funcs.has(n))fail(n+' už existuje',line);if(t.k==='void')fail('proměnná nemůže být void',line);
   let bytes=null;if(accept('=')){bytes=initial(t);if(t.k==='array'&&!t.n)t=array(t.to,bytes.length/t.to.size);}if(!t.size)fail('velikost '+n+' není známá',line);
   if(bytes){if(data.length&1)data.push(0);globals.set(n,{type:t,at:data.length,line});data.push(...bytes);}else{if(align(t)===2&&bss&1)bss++;globals.set(n,{type:t,at:bss,line,bss:true});const g=globals.get(n);g.at=1e7+bss;bss+=t.size;}
   if(accept(','))continue;expect(';');return;
  }
 }
 // --- program: start code, functions, library, data. A5 = data+32766, so 64 KB of globals are reachable
 const runtime64=null,library=bytes64(platform?platform.code:runtime64[target]);
 w(0x4e71,0x4e71,0x6008,0x4d44,0x4336,0x3821,0x0000); // NOP NOP BRA.S over "MDC68!" and padding: the debugger looks for this
 w(0x4bfa,0);const leaA5=code.length-1;w(0xdbfc);const addA5=code.length;w(0,0); // LEA code(PC),A5; ADDA.L #data,A5
 w(0x200d,0x0680);const memAt=code.length;w(0,0);push();w(BSR,0);fixes.push([code.length-1,'r',0]);w(0x588f);
 const mainCall=code.length;w(BSR,0);w(BSR,0);fixes.push([code.length-1,'r',1]);
 if(target==='st'&&!platform)w(0x4267,0x4e41);else w(0x60fe); // Pterm0
 while(tok().t!=='end')top();
 const main=funcs.get('main');if(!main||!main.done)fail('chybí funkce main',1);const linked=[];for(const f of funcs.values())if(f.label!==undefined&&!f.done){if(!link||!link.names.has(f.name))fail('funkce '+f.name+' nemá tělo'+(link?' ani tady, ani v assembleru':''),f.line);linked.push([f.label,link.names.get(f.name)]);}
 fixes.push([mainCall+1,main.label]);
 const userBytes=code.length*2,libraryAt=userBytes,asmAt=libraryAt+library.length+(library.length&1),dataAt=asmAt+(link?link.code.length+(link.code.length&1):0);for(const [l,o] of linked)labels[l]=(asmAt+o)/2;if(data.length&1)data.push(0);const bssAt=data.length;
 const where=o=>o>=1e7?bssAt+o-1e7:o;
 for(const [at,l,o] of fixes){
  if(l==='g'){const v=where(o)-32766;if(v>32767)fail('víc než 64 KB dat neumím',1);code[at]=v&0xffff;continue;}
  const to=l==='r'?libraryAt+o*4:labels[l]*2,d=to-at*2;if(d>32767||d<-32768)fail('program je moc dlouhý',1);code[at]=d&0xffff;
 }
 code[leaA5]=-(leaA5*2)&0xffff;const a5=dataAt+32766;code[addA5]=a5>>>16;code[addA5+1]=a5&0xffff;const mem=bssAt+bss-32766;code[memAt]=mem>>>16&0xffff;code[memAt+1]=mem&0xffff;
 const image=new Uint8Array(dataAt+data.length);code.forEach((v,i)=>{image[i*2]=v>>8;image[i*2+1]=v;});image.set(library,libraryAt);if(link)image.set(link.code,asmAt);image.set(data,dataAt);
 const variables=[];for(const [n,g] of globals)if(g.at!==undefined&&g.line)variables.push({name:n,type:g.type,at:where(g.at)});
 return {image,bss:bss+(platform?0:target==='st'?65600:68800)+(bss&1),lines,functions:debugFunctions,globals:variables,dataAt,asmAt,size:userBytes+data.length,target};
}
function bytes64(s){const t=root.atob?root.atob(s):Buffer.from(s,'base64').toString('latin1'),b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i);return b;}
const api={compile,CError,typeName,LIBRARY:LIBRARY_ST,RUNTIME:RUNTIME_ST};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.SX86CC68=api;
})(typeof window!=='undefined'?window:globalThis);
