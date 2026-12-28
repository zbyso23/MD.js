/* MD.js Ultra: Z80 assembler with the same syntax of labels, data and expressions as MD-A65.js, plus the usual org, equ, db, dw, ds. Original code, GPL-3.0-only. */
(function(root){'use strict';
const A65=typeof module!=='undefined'&&module.exports?require('./MD-A65.js'):root.MDA65;
const R=['b','c','d','e','h','l','(hl)','a'],DD=['bc','de','hl','sp'],QQ=['bc','de','hl','af'],CC=['nz','z','nc','c','po','pe','p','m'],ALU=['add','adc','sub','sbc','and','xor','or','cp'],ROT=['rlc','rrc','rl','rr','sla','sra','sll','srl'];
const PLAIN={nop:[0],halt:[0x76],di:[0xf3],ei:[0xfb],exx:[0xd9],rlca:[7],rrca:[15],rla:[0x17],rra:[0x1f],daa:[0x27],cpl:[0x2f],scf:[0x37],ccf:[0x3f],neg:[0xed,0x44],reti:[0xed,0x4d],retn:[0xed,0x45],rld:[0xed,0x6f],rrd:[0xed,0x67],
 ldi:[0xed,0xa0],cpi:[0xed,0xa1],ini:[0xed,0xa2],outi:[0xed,0xa3],ldd:[0xed,0xa8],cpd:[0xed,0xa9],ind:[0xed,0xaa],outd:[0xed,0xab],ldir:[0xed,0xb0],cpir:[0xed,0xb1],inir:[0xed,0xb2],otir:[0xed,0xb3],lddr:[0xed,0xb8],cpdr:[0xed,0xb9],indr:[0xed,0xba],otdr:[0xed,0xbb]};
const INDEX={ix:0xdd,iy:0xfd};
function instruction(op,text,t){
 const args=t.split(text),low=args.map(a=>a.toLowerCase().replace(/\s+/g,'')),[a,b,c]=low,n=args.length,no=()=>t.fail('„'+op+(text?' '+text:'')+'“ Z80 nemá');
 const byte=s=>{const v=t.evaluate(s);if(t.final&&(v<-128||v>255))t.fail('hodnota '+v+' se nevejde do bajtu');return v;},word=s=>{const v=t.evaluate(s);if(t.final&&(v<-32768||v>65535))t.fail('hodnota '+v+' se nevejde do 16 bitů');return [v,v>>8];},small=(s,max)=>{const v=t.evaluate(s);if(t.final&&(v<0||v>max))t.fail('číslo má být 0 až '+max);return v&max;};
 const inner=s=>/^\(.*\)$/.test(s)&&(()=>{let d=0;for(let i=0;i<s.length-1;i++){if(s[i]==='(')d++;else if(s[i]===')'&&!--d)return false;}return true;})()?s.slice(1,-1):null;
 const jump=s=>{const v=t.evaluate(s)-t.pc-2;if(t.final&&(v<-128||v>127))t.fail('skok je moc daleko ('+v+'), použij jp');return v;};
 // an 8 bit operand: register, (hl) or (ix+d)
 const indexed=s=>{const m=/^\(\s*(ix|iy)\s*([+-].*)?\)$/i.exec(s);if(!m)return null;const v=m[2]?t.evaluate(m[2].replace(/^\+/,'')):0;if(t.final&&(v<-128||v>127))t.fail('posun má být -128 až 127');return {pre:INDEX[m[1].toLowerCase()],d:v};};
 const slot=i=>{if(i>=n)return null;const r=R.indexOf(low[i]);if(r>=0)return {r,pre:[],post:[]};const x=indexed(args[i]);return x&&{r:6,pre:[x.pre],post:[x.d],index:true};};
 const pair=(s,list)=>{const i=list.indexOf(s);return i>=0?{r:i,pre:[]}:INDEX[s]?{r:2,pre:[INDEX[s]]}:null;};
 if(PLAIN[op]){if(n)no();t.emit(...PLAIN[op]);return;}
 if(op==='ld'){
  if(n!==2)no();const x=slot(0),y=slot(1),p=inner(args[0]),q=inner(args[1]);
  if(x&&y){if(x.r===6&&y.r===6)no();t.emit(...x.pre,...y.pre,0x40|x.r<<3|y.r,...x.post,...y.post);return;}
  if(a==='a'&&(b==='(bc)'||b==='(de)')){t.emit(b==='(bc)'?0x0a:0x1a);return;}if(b==='a'&&(a==='(bc)'||a==='(de)')){t.emit(a==='(bc)'?2:0x12);return;}
  if(a==='a'&&(b==='i'||b==='r')){t.emit(0xed,b==='i'?0x57:0x5f);return;}if(b==='a'&&(a==='i'||a==='r')){t.emit(0xed,a==='i'?0x47:0x4f);return;}
  const d=pair(a,DD),s=pair(b,DD);
  if(a==='sp'&&s&&s.r===2){t.emit(...s.pre,0xf9);return;}if(d&&s)no();
  if(d){if(q!==null){if(d.r===2)t.emit(...d.pre,0x2a,...word(q));else t.emit(0xed,0x4b|d.r<<4,...word(q));}else t.emit(...d.pre,1|d.r<<4,...word(args[1]));return;}
  if(s&&p!==null){if(s.r===2)t.emit(...s.pre,0x22,...word(p));else t.emit(0xed,0x43|s.r<<4,...word(p));return;}
  if(a==='a'&&q!==null){t.emit(0x3a,...word(q));return;}if(b==='a'&&p!==null){t.emit(0x32,...word(p));return;}
  if(x){t.emit(...x.pre,6|x.r<<3,...x.post,byte(args[1]));return;}no();
 }
 if(op==='push'||op==='pop'){const d=n===1&&pair(a,QQ);if(!d)no();t.emit(...d.pre,(op==='push'?0xc5:0xc1)|d.r<<4);return;}
 if(op==='ex'){const k=low.join();if(k==='de,hl')t.emit(0xeb);else if(k==="af,af'")t.emit(8);else if(a==='(sp)'&&pair(b,DD)&&pair(b,DD).r===2)t.emit(...pair(b,DD).pre,0xe3);else no();return;}
 const alu=ALU.indexOf(op);
 if(alu>=0){
  const d=n===2&&pair(a,DD);if(d){if(d.r!==2)no();let s=b===a?{r:2}:b==='hl'||INDEX[b]?null:pair(b,DD);if(!s)no();if(op==='add')t.emit(...d.pre,9|s.r<<4);else if(a==='hl'&&(op==='adc'||op==='sbc'))t.emit(0xed,(op==='adc'?0x4a:0x42)|s.r<<4);else no();return;}
  if(n===2&&a!=='a'||!n)no();const i=n-1,x=slot(i);if(x)t.emit(...x.pre,0x80|alu<<3|x.r,...x.post);else t.emit(0xc6|alu<<3,byte(args[i]));return;
 }
 if(op==='inc'||op==='dec'){if(n!==1)no();const x=slot(0),k=op==='inc'?0:1;if(x){t.emit(...x.pre,4|k|x.r<<3,...x.post);return;}const d=pair(a,DD);if(!d)no();t.emit(...d.pre,3|k<<3|d.r<<4);return;}
 const rot=ROT.indexOf(op);if(rot>=0){const x=n===1&&slot(0);if(!x)no();t.emit(...x.pre,0xcb,...x.post,rot<<3|x.r);return;}
 if(op==='bit'||op==='res'||op==='set'){const x=n===2&&slot(1);if(!x)no();t.emit(...x.pre,0xcb,...x.post,{bit:0x40,res:0x80,set:0xc0}[op]|small(args[0],7)<<3|x.r);return;}
 if(op==='jp'){if(n===1&&(a==='(hl)'||a==='(ix)'||a==='(iy)'||a==='hl')){t.emit(...(a[1]==='i'?[INDEX[a.slice(1,3)]]:[]),0xe9);return;}const k=n===2?CC.indexOf(a):0;if(k<0||n<1)no();t.emit(n===2?0xc2|k<<3:0xc3,...word(args[n-1]));return;}
 if(op==='call'){const k=n===2?CC.indexOf(a):0;if(k<0||n<1)no();t.emit(n===2?0xc4|k<<3:0xcd,...word(args[n-1]));return;}
 if(op==='jr'){const k=n===2?CC.indexOf(a):0;if(k<0||k>3||n<1)no();t.emit(n===2?0x20|k<<3:0x18,jump(args[n-1]));return;}
 if(op==='djnz'){if(n!==1)no();t.emit(0x10,jump(args[0]));return;}
 if(op==='ret'){const k=n?CC.indexOf(a):0;if(k<0||n>1)no();t.emit(n?0xc0|k<<3:0xc9);return;}
 if(op==='rst'){const v=n===1?t.evaluate(args[0]):1;if(v&~0x38)t.fail('rst umí jen 0, 8, 16 až 56');t.emit(0xc7|v);return;}
 if(op==='im'){const v=n===1?small(args[0],3):3;if(v>2)no();t.emit(0xed,[0x46,0x56,0x5e][v]);return;}
 if(op==='in'){if(n!==2)no();if(b==='(c)'){const r=R.indexOf(a);if(r<0||r===6)no();t.emit(0xed,0x40|r<<3);return;}const q=inner(args[1]);if(a!=='a'||q===null)no();t.emit(0xdb,byte(q));return;}
 if(op==='out'){if(n!==2)no();if(a==='(c)'){const r=R.indexOf(b);if(r<0||r===6)no();t.emit(0xed,0x41|r<<3);return;}const p=inner(args[0]);if(b!=='a'||p===null)no();t.emit(0xd3,byte(p));return;}
 t.fail('neznám instrukci '+op);
}
// words of other Z80 assemblers
const WORDS={db:'.byte',defb:'.byte',dm:'.text',defm:'.text',dw:'.word',defw:'.word',ds:'.res',defs:'.res',org:'*='};
const translate=s=>s.replace(/^(\s*)([a-z_]\w*):?\s+equ\s+/i,'$1$2 = ').replace(/^((?:\s*@?[a-z_]\w*\s*:)?\s*)(db|defb|dm|defm|dw|defw|ds|defs|org)\b/i,(m,a,w)=>a+WORDS[w.toLowerCase()]);
const assemble=(source,o={})=>A65.assemble(source.split(/\r?\n/).map(translate).join('\n'),{...o,instruction});
const api={assemble,instruction};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDAZ80=api;
})(typeof window!=='undefined'?window:globalThis);
