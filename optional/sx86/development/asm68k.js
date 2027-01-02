/* SuperXT DREAM: M68000-D assembler, 68000 in Motorola syntax plus the A-line instructions of isa.js.
 * Copy of optional/m68k/MD-A68.js (commit 5731efd) with those added. GPL-3.0-only. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,A65=node?require('./asm-base.js'):root.SX86AsmBase,{ALINE}=node?require('./isa.js'):root.SX86ISA;
const LIMIT=1<<24,CC=['t','f','hi','ls','cc','cs','ne','eq','vc','vs','pl','mi','ge','lt','gt','le'],ALIAS={hs:'cc',lo:'cs',ra:'f'},SHIFT=['as','ls','rox','ro'];
const PLAIN={nop:0x4e71,rts:0x4e75,rte:0x4e73,rtr:0x4e77,reset:0x4e70,trapv:0x4e76,illegal:0x4afc};
// kinds of operands: 0 Dn 1 An 2 (An) 3 (An)+ 4 -(An) 5 d(An) 6 d(An,Xn) 7 abs.w 8 abs.l 9 d(PC) 10 d(PC,Xn) 11 #
const ALL=0xfff,DATA=ALL&~2,DALT=0x1fd,ALT=0x1ff,MALT=0x1fc,CONTROL=0x7e4,CTRLALT=0x1e4;
const reg=s=>{const m=/^(?:([da])([0-7])|(sp))$/i.exec(s);return !m?-1:m[3]?15:+m[2]+(m[1].toLowerCase()==='a'?8:0);};
function instruction(op,text,t){
 let size='';const sz=/^\.([bwls])\b\s*/i.exec(text);if(sz){size=sz[1].toLowerCase();text=text.slice(sz[0].length);}
 const args=t.split(text),n=args.length,at=t.pc,words=[0],no=m=>t.fail(m||'„'+op+(size?'.'+size:'')+(text?' '+text:'')+'“ 68000 nemá');
 if(op==='dc'){const k={b:1,w:2,l:4}[size||'w'];if(!k)no();if(k>1&&at&1)t.fail('slovo na liché adrese, dej před něj even');for(const a of args){if(a[0]==='"'){const s=a.slice(1,-1);for(const c of s){const v=c.charCodeAt(0);if(v>255)t.fail('znak „'+c+'“ se nevejde do bajtu');t.emit(v);}if(k>1)for(let i=s.length;i%k;i++)t.emit(0);continue;}const v=t.evaluate(a);if(t.final&&k<4&&(v<-(2**(k*8-1))||v>=2**(k*8)))t.fail('hodnota '+v+' se nevejde');for(let i=k-1;i>=0;i--)t.emit(v>>>i*8);}return;}
 if(op==='ds'||op==='dcb'){const k={b:1,w:2,l:4}[size||'w'],c=t.evaluate(args[0]),v=args[1]?t.evaluate(args[1]):0;if(!k||c<0||c>LIMIT)no();if(k>1&&at&1)t.fail('slovo na liché adrese, dej před něj even');for(let i=0;i<c;i++)for(let j=k-1;j>=0;j--)t.emit(v>>>j*8);return;}
 if(op==='even'){if(at&1)t.emit(0);return;}
 if(at&1)t.fail('instrukce na liché adrese, dej před ni even');
 if(Object.hasOwn(ALINE,op)){if(n||size)no('„'+op+'“ nemá operandy');t.emit(ALINE[op]>>8,ALINE[op]);return;}
 const w=v=>words.push(v&0xffff),l=v=>{w(v>>>16);w(v);},s16=v=>{if(t.final&&(v<-32768||v>32767))t.fail('hodnota '+v+' se nevejde do 16 bitů se znaménkem');return v;},s8=v=>{if(t.final&&(v<-128||v>127))t.fail('posun '+v+' musí být -128 až 127');return v&255;};
 const inner=s=>{if(s[0]!=='('||s[s.length-1]!==')')return null;let d=0;for(let i=0;i<s.length-1;i++){if(s[i]==='(')d++;else if(s[i]===')'&&!--d)return null;}return s.slice(1,-1);};
 const xn=s=>{const m=/^(\w+)(?:\.([wl]))?$/i.exec(s),r=m?reg(m[1]):-1;if(r<0)no('index má být registr, třeba d0.w');return r<<12|(m[2]&&m[2].toLowerCase()==='l'?0x800:0);};
 const parse=(s,z)=>{ // text of an operand -> {k,m,r,put}: kind, mode and register bits, extension words
  s=s.trim();let m;const r=reg(s);if(r>=0)return {k:r>>3,m:r>>3,r:r&7,put(){}};if(s[0]==='#')return {k:11,m:7,r:4,value:s.slice(1),put(){const v=t.evaluate(s.slice(1));if(z==='l')l(v);else{if(t.final&&(z==='b'?v<-128||v>255:v<-32768||v>65535))t.fail('hodnota '+v+' se nevejde');w(z==='b'?v&255:v);}}};
  if((m=/^-\(\s*(\w+)\s*\)$/.exec(s))&&reg(m[1])>7)return {k:4,m:4,r:reg(m[1])&7,put(){}};if((m=/^\(\s*(\w+)\s*\)(\+?)$/.exec(s))&&reg(m[1])>7)return {k:m[2]?3:2,m:m[2]?3:2,r:reg(m[1])&7,put(){}};
  const whole=inner(s);let disp='',parts=null;if(whole!==null){const p=t.split(whole);if(p.length>1){if(reg(p[0])>7||/^pc$/i.test(p[0])){parts=p;}else{disp=p[0];parts=p.slice(1);}}}
  if(!parts&&s[s.length-1]===')'){let d=0,i=s.length-1;for(;i>=0;i--){if(s[i]===')')d++;else if(s[i]==='('&&!--d)break;}const p=t.split(s.slice(i+1,-1));if(i>0&&(reg(p[0])>7||/^pc$/i.test(p[0]))){disp=s.slice(0,i);parts=p;}}
  if(parts){if(parts.length>2)no();const pc=/^pc$/i.test(parts[0]),b=pc?0:reg(parts[0])&7,value=()=>{const v=disp.trim()?t.evaluate(disp):0;return pc?v-(at+words.length*2):v;};
   if(!pc&&reg(parts[0])<8)no();return parts.length===2?{k:pc?10:6,m:pc?7:6,r:pc?3:b,put(){const d=s8(value());w(xn(parts[1])|d);}}:{k:pc?9:5,m:pc?7:5,r:pc?2:b,put(){w(s16(value()));}};}
  if((m=/^(.*)\.([wl])$/i.exec(s))&&m[2].toLowerCase()==='w'){const e=m[1];return {k:7,m:7,r:0,put(){const v=t.evaluate(e);if(t.final&&!(v>=-32768&&v<32768||v>=0xff8000&&v<=0xffffff||v>=0xffff8000&&v<=0xffffffff))t.fail('krátká adresa musí být do $7FFF nebo od $FFFF8000');w(v);}};}
  const e=m?m[1]:s;return {k:8,m:7,r:1,put(){l(t.evaluate(e));}};
 };
 const ea=(i,set,z=size)=>{if(i>=n)no();const e=parse(args[i],z);if(!(set>>e.k&1))no();return e;},bitsOf=e=>e.m<<3|e.r,SZ={b:0,w:1,l:2},need=(d='w',set='bwl')=>{size=size||d;if(!set.includes(size))no();return SZ[size]<<6;},count=c=>{if(n!==c)no();},done=v=>{words[0]=v;for(const x of words)t.emit(x>>8,x);};
 const isImm=i=>i<n&&args[i].trim()[0]==='#',r=i=>i<n?reg(args[i].trim()):-1,imm=(i,lo,hi)=>{if(!isImm(i))no();const v=t.evaluate(args[i].trim().slice(1));if(t.final&&(v<lo||v>hi))t.fail('číslo má být '+lo+' až '+hi);return v;},special=i=>i<n&&/^(sr|ccr|usp)$/i.test(args[i].trim())?args[i].trim().toLowerCase():'';
 if(op in PLAIN){count(0);return done(PLAIN[op]);}
 if(op==='move'||op==='movea'){
  count(2);const a=special(0),b=special(1);
  if(a==='usp'||b==='usp'){const q=r(a?1:0);if(q<8)no();return done(0x4e60|(a?8:0)|q&7);}if(a==='sr'){const e=ea(1,DALT,'w');e.put();return done(0x40c0|bitsOf(e));}if(a==='ccr')no();if(b){const e=ea(0,DATA,'w');e.put();return done((b==='sr'?0x46c0:0x44c0)|bitsOf(e));}
  need();const s=ea(0,ALL),d=ea(1,op==='movea'?2:ALT);if(size==='b'&&(s.k===1||d.k===1))no();s.put();d.put();return done({b:1,w:3,l:2}[size]<<12|d.r<<9|d.m<<6|bitsOf(s));
 }
 if(op==='moveq'){count(2);if(size&&size!=='l')no();const v=imm(0,-128,255);if(t.final&&v>127)t.fail('moveq umí jen -128 až 127');if(r(1)<0||r(1)>7)no();return done(0x7000|r(1)<<9|v&255);}
 if(op==='lea'){count(2);const e=ea(0,CONTROL);if(r(1)<8||size&&size!=='l')no();e.put();return done(0x41c0|(r(1)&7)<<9|bitsOf(e));}
 if(op==='pea'){count(1);const e=ea(0,CONTROL);e.put();return done(0x4840|bitsOf(e));}
 if(op==='jmp'||op==='jsr'){count(1);const e=ea(0,CONTROL);e.put();return done((op==='jmp'?0x4ec0:0x4e80)|bitsOf(e));}
 if(op==='clr'||op==='neg'||op==='negx'||op==='not'||op==='tst'){count(1);const z=need(),e=ea(0,DALT);e.put();return done({clr:0x4200,neg:0x4400,negx:0x4000,not:0x4600,tst:0x4a00}[op]|z|bitsOf(e));}
 if(op==='tas'||op==='nbcd'){count(1);const e=ea(0,DALT);e.put();return done((op==='tas'?0x4ac0:0x4800)|bitsOf(e));}
 if(op==='ext'){count(1);need('w','wl');if(r(0)<0||r(0)>7)no();return done((size==='l'?0x48c0:0x4880)|r(0));}
 if(op==='swap'){count(1);if(r(0)<0||r(0)>7)no();return done(0x4840|r(0));}
 if(op==='exg'){count(2);const a=r(0),b=r(1);if(a<0||b<0)no();return done(a<8&&b<8?0xc140|a<<9|b:a>7&&b>7?0xc148|(a&7)<<9|b&7:0xc188|(a<8?a:b)<<9|(a<8?b:a)&7);}
 if(op==='link'){count(2);if(r(0)<8)no();w(s16(t.evaluate(args[1].trim().replace(/^#/,''))));return done(0x4e50|r(0)&7);}if(op==='unlk'){count(1);if(r(0)<8)no();return done(0x4e58|r(0)&7);}
 if(op==='trap'){count(1);return done(0x4e40|imm(0,0,15)&15);}if(op==='stop'){count(1);w(imm(0,0,65535));return done(0x4e72);}
 if(op==='movem'){
  count(2);need('w','wl');const list=s=>{let m=0;for(const p of s.split('/')){const q=p.split('-').map(x=>reg(x.trim()));if(q.some(x=>x<0)||q.length>2)return -1;for(let i=q[0];i<=(q.length>1?q[1]:q[0]);i++)m|=1<<i;}return m;};
  const a=list(args[0].trim()),b=list(args[1].trim()),z=size==='l'?0x40:0;if(a>=0){const e=ea(1,CTRLALT|0x10);let m=a;if(e.k===4){m=0;for(let i=0;i<16;i++)if(a>>i&1)m|=1<<15-i;}w(m);e.put();return done(0x4880|z|bitsOf(e));}if(b<0)no();const e=ea(0,CONTROL|8);w(b);e.put();return done(0x4c80|z|bitsOf(e));
 }
 if(op==='movep'){count(2);need('w','wl');const z=size==='l'?0x40:0,d=r(0)>=0&&r(0)<8,e=parse(args[d?1:0]);let q=e;if(e.k===2){q={...e,put(){w(0);}};}else if(e.k!==5)no();const dn=r(d?0:1);if(dn<0||dn>7)no();q.put();return done((d?0x188:0x108)|z|dn<<9|e.r);}
 if(op==='addx'||op==='subx'||op==='abcd'||op==='sbcd'||op==='cmpm'){
  count(2);const bcd=op[1]==='b',z=bcd?0:need(),a=parse(args[0]),b=parse(args[1]),k=op==='cmpm'?3:4;if(bcd&&size&&size!=='b')no();if(a.k!==b.k||a.k!==k&&(a.k||op==='cmpm'))no();
  return done({addx:0xd100,subx:0x9100,abcd:0xc100,sbcd:0x8100,cmpm:0xb108}[op]|z|b.r<<9|(a.k===4?8:0)|a.r);
 }
 if(op==='addq'||op==='subq'){count(2);const z=need(),v=imm(0,1,8),e=ea(1,ALT);if(e.k===1&&size==='b')no();e.put();return done((op==='addq'?0x5000:0x5100)|z|(v&7)<<9|bitsOf(e));}
 if(/^(mul|div)[su]l?$/.test(op)&&size==='l'){count(2);const m=/^(?:(d[0-7])\s*:\s*)?(d[0-7])$/i.exec(args[1].trim());if(!m)no();const q=reg(m[2]),rem=m[1]?reg(m[1]):q;if(m[1]&&!/^div/.test(op)||op.endsWith('l')&&!m[1])no();const e=ea(0,DATA,'l');w(q<<12|(op[3]==='s'?0x800:0)|rem);e.put();return done((op.startsWith('mul')?0x4c00:0x4c40)|bitsOf(e));}
 if(/^(mul|div)[su]$/.test(op)||op==='chk'){count(2);need('w','w');const e=ea(0,DATA);if(r(1)<0||r(1)>7)no();e.put();return done({mulu:0xc0c0,muls:0xc1c0,divu:0x80c0,divs:0x81c0,chk:0x4180}[op]|r(1)<<9|bitsOf(e));}
 let m;if((m=/^(add|sub|cmp|and|or|eor)(a|i)?$/.exec(op))){
  count(2);const f=m[1],line={add:0xd000,sub:0x9000,cmp:0xb000,and:0xc000,or:0x8000,eor:0xb100}[f],code={or:0,and:0x200,sub:0x400,add:0x600,eor:0xa00,cmp:0xc00}[f],logic=/and|or/.test(f),sp=special(1);
  if(sp){if(!logic||!isImm(0)||sp==='usp')no();size=sp==='sr'?'w':'b';ea(0,0x800).put();return done(code|(sp==='sr'?0x7c:0x3c));}
  const z=need();if(m[2]==='a'||r(1)>7){if(logic||m[2]==='i')no();if(r(1)<8||size==='b')no();const e=ea(0,ALL);e.put();return done(line|(size==='l'?0x1c0:0xc0)|(r(1)&7)<<9|bitsOf(e));}
  if(isImm(0)){const e=ea(1,DALT);ea(0,0x800).put();e.put();return done(code|z|bitsOf(e));}if(m[2]==='i')no();
  if(r(1)>=0&&f!=='eor'){const e=ea(0,logic?DATA:ALL);if(e.k===1&&size==='b')no();e.put();return done(line|z|r(1)<<9|bitsOf(e));}
  if(r(0)<0||r(0)>7||f==='cmp')no();const e=ea(1,f==='eor'?DALT:MALT);e.put();return done(line|0x100|z|r(0)<<9|bitsOf(e));
 }
 if((m=/^(as|ls|rox|ro)([lr])$/.exec(op))){
  const k=SHIFT.indexOf(m[1]),left=m[2]==='l'?0x100:0;if(n===1&&(r(0)<0||r(0)>7)){need('w','w');const e=ea(0,MALT);e.put();return done(0xe0c0|k<<9|left|bitsOf(e));}
  const z=need();if(n===1)return done(0xe000|1<<9|left|z|k<<3|r(0));count(2);if(r(1)<0||r(1)>7)no();if(isImm(0))return done(0xe000|(imm(0,1,8)&7)<<9|left|z|k<<3|r(1));if(r(0)<0||r(0)>7)no();return done(0xe020|r(0)<<9|left|z|k<<3|r(1));
 }
 if((m=/^b(tst|chg|clr|set)$/.exec(op))){count(2);const k=['tst','chg','clr','set'].indexOf(m[1])<<6,s=isImm(0),e=ea(1,k?DALT:s?DATA&~0x800:DATA,'b');if(e.k===0?size&&size!=='l':size&&size!=='b')no();if(s){w(imm(0,0,e.k?7:31));e.put();return done(0x800|k|bitsOf(e));}if(r(0)<0||r(0)>7)no();e.put();return done(0x100|k|r(0)<<9|bitsOf(e));}
 const cond=s=>CC.indexOf(ALIAS[s]||s);
 if((m=/^db(\w+)$/.exec(op))&&cond(m[1])>=0){count(2);if(r(0)<0||r(0)>7)no();w(s16(t.evaluate(args[1])-at-2));return done(0x50c8|cond(m[1])<<8|r(0));}
 if((m=/^s(\w+)$/.exec(op))&&CC.includes(ALIAS[m[1]]||m[1])&&m[1]!=='ra'){count(1);const e=ea(0,DALT);e.put();return done(0x50c0|cond(m[1])<<8|bitsOf(e));}
 if((m=/^b(\w+)$/.exec(op))){const c=m[1]==='ra'?0:m[1]==='sr'?1:cond(m[1]);if(c>=0&&(c>1||m[1]==='ra'||m[1]==='sr')){count(1);const d=t.evaluate(args[0])-at-2;if(size==='s'||size==='b'){if(t.final&&(d<-128||d>127))t.fail('skok je moc daleko ('+d+'), dej místo .s příponu .w');if(t.final&&!d)t.fail('krátký skok na další instrukci nejde, smaž ho');return done(0x6000|c<<8|d&255);}if(size==='l')no();w(s16(d));return done(0x6000|c<<8);}}
 t.fail('neznám instrukci '+op);
}
const OPS=/^(dc|ds|dcb|even|equ|move[aqmp]?|lea|pea|jmp|jsr|clr|negx?|not|tst|tas|nbcd|ext|swap|exg|link|unlk|trapv?|stop|(add|sub)[aiqx]?|cmp[aim]?|(and|or|eor)i?|abcd|sbcd|(mul|div)[su]l?|chk|(as|ls|rox|ro)[lr]|b(tst|chg|clr|set)|db\w\w?|s(t|f|hi|ls|cc|cs|hs|lo|ne|eq|vc|vs|pl|mi|ge|lt|gt|le)|b(ra|sr|hi|ls|cc|cs|hs|lo|ne|eq|vc|vs|pl|mi|ge|lt|gt|le)|nop|rts|rte|rtr|reset|illegal|(d|col)\.\w+)$/i;
// labels may stand at the start of a line without a colon, a star there starts a comment
const translate=s=>{if(/^\*(?!\s*=)/.test(s))return '';s=s.replace(/^([a-z_]\w*):?\s+equ\s+/i,'$1 = ');const m=/^(@?[a-z_]\w*)(\s+(?!=).*|\s*)$/i.exec(s);return m&&!OPS.test(m[1])?m[1]+':'+m[2]:s;};
function assemble(source,{origin=0,defines={},directives={}}={}){
 const DATA_LINE=/^\s*(?:@?\w+\s*:?)?\s*(dc|ds|dcb|even)\b/i,text=source.split(/\r?\n/),run=at=>A65.assemble('*='+at+'\n'+source.split(/\r?\n/).map(translate).join('\n'),{defines,directives,instruction,limit:LIMIT});let r;
 const shift=e=>{if(e.line){e.line--;e.message=e.message.replace(/^Řádek \d+/,'Řádek '+e.line);}return e;};try{r=run(origin);}catch(e){throw shift(e);}
 if(r.image.length&&r.origin!==origin)throw new Error('Program pro 68000 nemůže mít vlastní adresu (*=), zavádí se tam, kde je místo');
 // the same text at another address: what changed is an address
 const D=0x123456,narrow=line=>Object.assign(new Error('Řádek '+line+': adresa programu se vejde jen do dlouhého slova (.l nebo (pc))'),{line});let b;try{b=run(origin+D).image;}catch(e){throw e.line?narrow(e.line-1):e;}const a=r.image,relocs=[],get=(q,i)=>(q[i]<<24|q[i+1]<<16|q[i+2]<<8|q[i+3])>>>0;for(let i=0;i<a.length;i++){if(a[i]===b[i])continue;const from=[i-1,i].find(o=>o>=0&&!(o&1)&&o+4<=a.length&&(get(b,o)-get(a,o)>>>0)===D);if(from===undefined){const l=[...r.lines].reverse().find(l=>l.at<=origin+i);throw narrow(l?l.line-1:1);}relocs.push(from);i=from+3;}
 return {...r,lines:r.lines.filter(l=>!DATA_LINE.test(text[l.line-2])).map(l=>({line:l.line-1,at:l.at})),relocs};
}
const api={assemble,instruction};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.SX86Asm68=api;
})(typeof window!=='undefined'?window:globalThis);
