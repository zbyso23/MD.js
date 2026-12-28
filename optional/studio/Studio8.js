/* MD.js Ultra: one studio for ZX Spectrum, C64, Atari 130XE, Apple IIe, 7800, 7800 Dream, Atari ST/STE and Amiga: editor, debugger of both processors, sprites and palettes, memory, time of the lines. GPL-3.0-only. */
(function(root){'use strict';
const T=root.MDStudioTargets,EX=root.MDStudioExamples,C=root.MDC68,IO=root.MDMachineIO,document=root.document,BREAK={debug:true};
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e;},label=(e,t)=>{e.setAttribute('aria-label',t);return e;};
const store={get(k){try{return root.localStorage.getItem('mdjs-studio8-'+k);}catch(_){return null;}},set(k,v){try{root.localStorage.setItem('mdjs-studio8-'+k,v);}catch(_){/* bez úložiště */}}};
const hex=(v,n=2)=>v.toString(16).toUpperCase().padStart(n,'0'),css=v=>`rgb(${v&255},${v>>8&255},${v>>16&255})`;
const zxColour=i=>{const k=i>7?255:192;return (0xff000000|(i&1?k:0)<<16|(i&4?k:0)<<8|(i&2?k:0))>>>0;};
const ZXROM=()=>{const t=root.atob(root.MDUltraZxEmbeddedROM),b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i);return b;};
// what the page of each machine needs; the rest is in Targets.js
const joy={joystickFirst:true,joyLabel:'🕹 Šipky + mezerník = joystick',joyKeys:{Space:128,ControlRight:128},portNames:['2','1']},console78={keys:{Enter:'reset',F1:'reset',F2:'select',F3:'pause',KeyZ:'second'},noRom:true,...joy};
const MACHINES={
 zx:{keys:root.MDZXMachine.KEYS,symbols:root.MDZXMachine.SYMBOLS,...joy,noRom:true,create:o=>new root.MDZXMachine.Spectrum({rom:ZXROM(),Z80:root.Z80,sampleRate:o.rate}),peek:(m,a)=>m.mem[a],colours:()=>Array.from({length:16},(_,i)=>zxColour(i))},
 c64:{keys:root.MDC64Keys.KEYS,symbols:root.MDC64Keys.SYMBOLS,...joy,rom:()=>root.MDC64Rom,create:o=>new root.MDC64.C64({basic:o.rom.subarray(0,8192),kernal:o.rom.subarray(8192,16384),chars:o.rom.subarray(16384),sampleRate:o.rate}),peek:(m,a)=>m.ram[a],colours:()=>root.MDVIC.PALETTE},
 atari8:{keys:root.MDXEKeys.KEYS,symbols:root.MDXEKeys.SYMBOLS,...joy,rom:()=>root.MDXERom,create:o=>new root.MDXE.AtariXE({os:o.rom.subarray(0,16384),basic:o.rom.subarray(16384),sampleRate:o.rate}),peek:(m,a)=>a>=0xd000&&a<0xd800?0:m.plain(a,m.cpuBank),colours:()=>root.MDANTIC.COLOURS},
 apple2:{keys:root.MDApple2Keys.KEYS,symbols:root.MDApple2Keys.SYMBOLS,...joy,rom:()=>root.MDApple2Rom,create:o=>root.MDApple2.create(o.rom,{sampleRate:o.rate}),peek:(m,a)=>a>=0xc000&&a<0xc100?0:m.peek(a),colours:()=>root.MDApple2.HGR},
 a7800:{...console78,create:o=>new root.MDA7800.Atari7800({sampleRate:o.rate}),peek:(m,a)=>a<0x40||a>=0x100&&a<0x140||a>=0x200&&a<0x240||a>=0x280&&a<0x1800?0:m.peek(a),colours:()=>root.MDA7800.COLOURS}
};
MACHINES.dream={...MACHINES.a7800,create:o=>{const m=new root.MDA7800.Atari7800({sampleRate:o.rate});new root.MDDream.Dream(m);m.reset();return m;},light:m=>m.dream.crash?'💥 68000 spadl':m.dream.running?'🚪 68000 běží':'🚪 68000 stojí'};

const inRam=(m,a)=>{a&=0xffffff;return m.chip?(a<0x80000?m.chip[a]:a>=0xc00000&&a<0xc80000&&m.slow?m.slow[a-0xc00000]:0):m.ram[a]||0;},wide={...joy,noRom:false,peek:inRam,wide:true,colours:()=>[]};
MACHINES.st={...wide,keys:IO.ATARI_KEYS,models:[{id:'ste',label:'Atari STE (blitter)',rom:()=>root.MDEmuTOS256},{id:'st',label:'Atari ST',rom:()=>root.MDEmuTOS192}],ram:[{value:1024,label:'1 MB'},{value:512,label:'512 KB'}],defaultRam:'1024',romLabel:'↑ Vlastní TOS',romSizes:[196608,262144],size:m=>m.mono?400:200,create:o=>new root.MDAtariST.STMachine({rom:o.rom,ste:o.model==='ste',ram:o.ram,sampleRate:o.rate}),light:m=>m.motor[0]?'💡 disk':''};
MACHINES.amiga={...wide,keys:IO.AMIGA_KEYS,models:[{id:'a500',label:'Amiga 500',rom:()=>root.MDAmigaRom}],ram:[{value:1024,label:'1 MB (512 + 512)'},{value:512,label:'512 KB'}],defaultRam:'1024',romLabel:'↑ Vlastní Kickstart',romSizes:[262144,524288,1048576],create:o=>new root.MDAmiga.AmigaMachine({rom:o.rom,ram:o.ram,sampleRate:o.rate}),light:m=>m.drives[0].motor?'💡 disk':''};

function editor(name,onEdit,run){
 const text=label(make('textarea',{className:'c68-text',spellcheck:false,wrap:'off'}),name),gutter=make('div',{className:'c68-gutter',title:'Klikni na číslo řádku pro zarážku'}),mark=make('div',{className:'c68-mark',hidden:true}),el=make('div',{className:'c68-editor'},gutter,make('div',{className:'c68-area'},mark,text));text.setAttribute('autocapitalize','off');
 const api={el,text,breaks:new Set()},row=()=>parseFloat(root.getComputedStyle(text).lineHeight)||20,place=()=>{gutter.scrollTop=text.scrollTop;if(!mark.hidden)mark.style.transform=`translateY(${(mark.dataset.line-1)*row()+8-text.scrollTop}px)`;};
 api.number=()=>{const n=text.value.split('\n').length;if(gutter.childElementCount!==n)gutter.replaceChildren(...Array.from({length:n},(_,i)=>label(make('button',{type:'button',textContent:i+1,tabIndex:-1}),'Zarážka na řádku '+(i+1))));[...gutter.children].forEach((b,i)=>b.classList.toggle('on',api.breaks.has(i+1)));gutter.scrollTop=text.scrollTop;};
 api.show=(line,bad)=>{mark.hidden=!line;if(!line)return;mark.classList.toggle('bad',!!bad);mark.dataset.line=line;const h=row(),top=(line-1)*h;if(top<text.scrollTop||top>text.scrollTop+text.clientHeight-2*h)text.scrollTop=Math.max(0,top-text.clientHeight/2);place();};
 api.set=(source,breaks)=>{text.value=source;api.breaks=new Set(breaks||[]);api.show(0);api.number();text.scrollTop=0;};
 gutter.addEventListener('click',e=>{const n=[...gutter.children].indexOf(e.target)+1;if(!n)return;if(api.breaks.has(n))api.breaks.delete(n);else api.breaks.add(n);api.number();onEdit(true);});
 text.addEventListener('input',()=>{api.number();api.show(0);onEdit(false);});text.addEventListener('scroll',place);
 text.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();const s=text.selectionStart,col=s-text.value.lastIndexOf('\n',s-1)-1;text.setRangeText(' '.repeat(name.startsWith('C ')?2:8-col%8),s,text.selectionEnd,'end');text.dispatchEvent(new Event('input'));}
  else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run();}
  else if(e.key==='Enter'&&!e.shiftKey){const s=text.selectionStart,l=text.value.slice(text.value.lastIndexOf('\n',s-1)+1,s),pad=/^\s*/.exec(l)[0]+(/\{\s*$/.test(l)?'  ':'');if(pad){e.preventDefault();text.setRangeText('\n'+pad,s,text.selectionEnd,'end');text.dispatchEvent(new Event('input'));}}
  else if(e.key==='Escape')text.blur();
 });return api;
}

function studio(host,start){
 let target='',page=null,machineBox=null,built=null,font=null,project=null,paused='',mode=null,modeC=null,skip=-1,skipC=-1,whereC=0,held=false,hooked=null,tab='asm',sprite=0,ink=1,swatch=0,cell={x:0,y:0},base68=-1,skip68=-1,skipSp=0,where68='';
 const big=()=>def().cpu==='68000',def=()=>T.TARGETS[target],mach=()=>MACHINES[target],say=(t,bad=false)=>{message.textContent=t;message.classList.toggle('bad',bad);};
 const button=(t,title,fn,primary)=>{const b=make('button',{type:'button',textContent:t,title});if(primary)b.className='primary';b.addEventListener('click',()=>Promise.resolve().then(fn).catch(e=>say('⚠ '+(e.message||e),true)));return b;};
 const message=make('p',{className:'c68-message'});message.setAttribute('role','status');
 const picks=make('div',{className:'m68-bar s8-machines'}),pickers=Object.values(T.TARGETS).map(t=>{const b=button(t.label,'Přepne studio na '+t.label,()=>choose(t.id));b.dataset.id=t.id;return b;});picks.setAttribute('role','group');label(picks,'Stroj');picks.append(...pickers);
 const edit=isBreak=>{keep();if(!isBreak)built=built&&{...built,stale:true};hook();},asm=editor('Program pro osmibit',edit,()=>run.click()),cee=editor('C pro 68000',edit,()=>run.click());
 // --- project
 const current=()=>({format:T.FORMAT,version:1,target,name:name.value.trim()||'PROGRAM',asm:asm.text.value,c:def().second?cee.text.value:'',sprites:project.sprites,...(big()?{palette:project.palette}:{}),breaks:[...asm.breaks],breaksC:[...cee.breaks]}),keep=()=>store.set(target,JSON.stringify(current()));
 function open(o){const p=T.parse(o);if(p.target!==target)mount(p.target);project=p;name.value=p.name;asm.set(p.asm,p.breaks);cee.set(p.c,p.breaksC);sprite=0;built=null;release();keep();drawSprites();show('asm');}
 const name=label(make('input',{className:'c68-name',maxLength:8,spellcheck:false}),'Jméno programu');name.addEventListener('input',keep);
 const examples=label(make('select'),'Ukázky');examples.addEventListener('change',()=>{const e=EX[target][examples.value];examples.value='';if(!e)return;const mine=asm.text.value+cee.text.value;if(!EX[target].some(x=>x.project.asm+x.project.c===mine)&&!root.confirm('Ukázka přepíše tvůj program. Pokračovat?'))return;open(e.project);say('Ukázka '+e.title+'. Ctrl+Enter ji přeloží a spustí.');});
 // --- build and run
 function build(){
  for(const e of [asm,cee])e.show(0);project=T.parse(current());
  try{built=T.build(project,font);built.name=T.safe(project.name)+'.'+def().ext.toUpperCase();built.at=big()?new Map():new Map(built.asm.lines.map(l=>[l.at,l.line]));return built;}
  catch(e){built=null;if(e.line){const c=e.part==='c';show(c?'c':'asm');(c?cee:asm).show(e.line,true);}throw e;}
 }
 const report=b=>b.lines?`✓ Přeloženo: ${b.image.length} bajtů${b.c?` i s knihovnou, z toho ${b.c.size} céčko a ${b.asm.size} assembler`:''}.`:`✓ Přeloženo: ${b.asm.size} bajtů${b.c?` pro 6502 a ${b.bytes68} pro 68000`:''}.`;
 async function go(){const b=build();release();mode=modeC=null;page.insert(0,b.file,b.name);await page.power();hook();say(report(b)+(asm.breaks.size||cee.breaks.size?' Čekám na zarážku.':' Běží.'));page.focus();}
 /* the system of the machine starts and loads the program at full speed, up to its first instruction */
 const starts=(m,cpu)=>{if(cpu.ir!==0x4e71||cpu.irc!==0x4e71)return false;const p=cpu.pc;return [0x60,8,0x4d,0x44,0x43,0x36,0x38,0x21].every((v,i)=>inRam(m,p+4+i)===v);};
 function fast(m,b){
  if(big()){const cpu=m.cpu,step=Object.getPrototypeOf(cpu).step;cpu.step=function(){if(starts(m,cpu))throw BREAK;return step.call(cpu);};try{for(let i=0;i<900;i++){m.runFrame();m.takeAudio();}}catch(e){if(e!==BREAK)throw e;base68=cpu.pc>>>0;}finally{delete cpu.step;m.takeAudio();}return;}
  const cpu=m.cpu,zx=target==='zx',stop=pc=>{if(pc===b.entry)throw BREAK;};if(zx)m.onFetch=stop;else{const step=Object.getPrototypeOf(cpu).step;cpu.step=function(){stop(cpu.pc);return step.call(cpu);};}
  try{for(let i=0;i<700;i++){m.runFrame();m.takeAudio();}}catch(e){if(e!==BREAK)throw e;if(zx)m.stopped();}finally{if(zx)m.onFetch=null;else delete cpu.step;m.takeAudio();}
 }
 // --- debugger
 const spOf=m=>big()?m.cpu.a[7]>>>0:target==='zx'?m.core.getState().sp:m.cpu.s,peek=a=>mach().peek(page.machine,mach().wide?a&0xffffff:a&65535);
 /* an interrupt can come before the instruction we stopped at: it is passed over until something else runs at the same depth */
 function check(pc){
  if(held){held=false;throw BREAK;}const line=built.at.get(pc);if(!line||pc===skip)return;if(skip>=0&&spOf(page.machine)>=skipSp)skip=-1;
  if(asm.breaks.has(line)||mode&&(pc===mode.next||pc===mode.target||mode.any&&spOf(page.machine)>=mode.sp)){paused='asm';throw BREAK;}
 }
 const mem68=(a,n)=>{const m=page.machine,r=m.dream&&m.dream.ram;let v=0;for(let i=0;i<n;i++)v=v*256+(r?r[a+i>>>0]||0:inRam(m,a+i));return v;},cpu68=()=>page.machine.dream?page.machine.dream.cpu:page.machine.cpu,baseC=()=>big()?base68:built.base;
 // the 68000 is the main processor: lines of C and of the assembler lie in one program
 function check68(cpu){
  const pc=cpu.pc>>>0;if(starts(page.machine,cpu))base68=pc;if(base68<0||pc<base68||pc>=base68+built.image.length||pc===skip68)return;const l=built.lines.get(pc-base68);if(!l)return;const key=l.part+l.line,sp=cpu.a[7]>>>0;if(sp>=skipSp)skip68=-1;
  if(modeC&&(modeC.into||pc===modeC.next||sp>=modeC.sp&&(key!==modeC.line||sp>modeC.sp))||(l.part==='c'?cee:asm).breaks.has(l.line)&&key!==where68){where68=key;whereC=l.line;paused=l.part;throw BREAK;}if(key!==where68)where68='';
 }
 function hook(){
  const m=page&&page.machine;if(!m)return;const d=m.dream,on=built&&!built.stale;if(hooked){if(target==='zx')hooked.onFetch=null;else if(Object.hasOwn(hooked.cpu,'step'))delete hooked.cpu.step;if(hooked.dream)delete hooked.dream.cpu.step;hooked=null;}
  if(!on||!(asm.breaks.size||cee.breaks.size||mode||modeC||held))return;hooked=m;if(big()){const cpu=m.cpu,step=Object.getPrototypeOf(cpu).step;cpu.step=function(){check68(cpu);return step.call(cpu);};return;}
  if(target==='zx')m.onFetch=check;else{const cpu=m.cpu,step=Object.getPrototypeOf(cpu).step;cpu.step=function(){check(cpu.pc);return step.call(cpu);};}
  if(d&&(cee.breaks.size||modeC)){const cpu=d.cpu,step=Object.getPrototypeOf(cpu).step,at=new Map(built.c.lines.map(l=>[l.at+built.base,l.line]));
   cpu.step=function(){const pc=cpu.pc,line=pc!==skipC&&at.get(pc);if(line){const sp=cpu.a[7]>>>0;if(modeC&&(modeC.into||sp>=modeC.sp&&(line!==modeC.line||sp>modeC.sp))||cee.breaks.has(line)&&line!==whereC){whereC=line;skipC=pc;held=d.held=true;paused='c';return;}if(line!==whereC)whereC=0;}skipC=-1;return step.call(cpu);};}
 }
 function stopped(){
  const m=page.machine;if(target==='zx')m.stopped();mode=modeC=null;skip=m.cpu.pc;skip68=m.cpu.pc>>>0;skipSp=spOf(m);const c=paused==='c',line=c||big()?whereC:built.at.get(m.cpu.pc);show(c?'c':'asm');(c?cee:asm).show(line);(c?asm:cee).show(0);say(`⏸ Zastaveno na řádku ${line}${big()?c?' v C':' v assembleru':c?' v C pro 68000, 6502 stojí taky':''}. F10 krok, F11 dovnitř.`);
  try{values();}catch(e){say('⚠ '+e.message,true);}buttons();look();
 }
 const onBreak=e=>{if(e!==BREAK)return false;page.stop();stopped();return true;};
 function release(){paused='';held=false;skip=skipC=skip68=-1;whereC=0;where68='';mode=modeC=null;vars.hidden=true;for(const e of [asm,cee])e.show(0);buttons();}
 const released=()=>{if(paused){paused='';vars.hidden=true;for(const e of [asm,cee])e.show(0);buttons();say('Běží…');}}; // whichever button started it
 function on(){const m=page.machine;if(m.dream)m.dream.held=false;hook();page.run();}
 function step(into){
  if(!paused)throw new Error('Nejdřív dej zarážku (klik na číslo řádku) a spusť program');const m=page.machine;
  if(big()){const pc=m.cpu.pc>>>0,l=built.asm.lines,i=paused==='asm'?l.findIndex(q=>q.at-built.linkBase===pc-base68):-1; // in the assembler also a push is followed by the next line
   modeC={into,sp:m.cpu.a[7]>>>0,line:where68,next:i>=0&&l[i+1]?base68+l[i+1].at-built.linkBase:-1};on();return;}
  if(paused==='c'){modeC={into,sp:m.dream.cpu.a[7]>>>0,line:whereC};on();return;}
  const pc=m.cpu.pc,op=peek(pc),z=target==='zx',call=z?op===0xcd||(op&0xc7)===0xc4:op===0x20,rst=z&&(op&0xc7)===0xc7,i=built.asm.lines.findIndex(l=>l.at===pc),next=built.asm.lines[i+1];
  mode={next:call?pc+3:rst?pc+1:next&&next.at,target:call&&into?peek(pc+1)|peek(pc+2)<<8:-1,any:!call&&!rst,sp:spOf(m)};on();
 }
 const go2=button('▶ Pokračovat','Běží dál do další zarážky',()=>{on();}),over=button('↷ Krok','Další řádek, volání provede celé (F10)',()=>step(false)),into=button('↓ Dovnitř','Krok i do volané rutiny (F11)',()=>step(true)),buttons=()=>{for(const b of [go2,over,into])b.disabled=!paused;};
 for(const e of [asm,cee])e.text.addEventListener('keydown',k=>{if(paused&&(k.key==='F10'||k.key==='F11')){k.preventDefault();(k.key==='F10'?over:into).click();}});
 // --- values
 const vars=make('div',{className:'c68-vars',hidden:true}),row=(a,b,c)=>make('div',{},make('b',{textContent:a}),make('i',{textContent:b}),make('code',{textContent:c}));
 function registers(){
  const m=page.machine;if(big()){const c=m.cpu,h=v=>hex(v>>>0,8),r=(n,a)=>[0,4].map(f=>[0,1,2,3].map(i=>n+(f+i)+' '+h(a[f+i])).join('  ')).join('\n');return r('D',c.d)+'\n'+r('A',c.a)+'\nPC '+h(c.pc)+'  '+['X','N','Z','V','C'].map((n,i)=>c.ccr>>4-i&1?n:n.toLowerCase()).join('')+(c.s?'  supervisor':'  user');}
  if(target==='zx'){const s=m.core.getState(),f=s.flags,p=(h,l)=>'$'+hex(h<<8|l,4);return `A $${hex(s.a)}  BC ${p(s.b,s.c)}  DE ${p(s.d,s.e)}  HL ${p(s.h,s.l)}  IX $${hex(s.ix,4)}  IY $${hex(s.iy,4)}  SP $${hex(s.sp,4)}  PC $${hex(s.pc,4)}  ${['S','Z','H','P','N','C'].map(n=>f[n]?n:n.toLowerCase()).join('')}`;}
  const c=m.cpu;return `A $${hex(c.a)}  X $${hex(c.x)}  Y $${hex(c.y)}  S $${hex(c.s)}  PC $${hex(c.pc,4)}  ${[...'NV-BDIZC'].map((n,i)=>n==='-'?'':c.p>>7-i&1?n:n.toLowerCase()).join('')}`;
 }
 function typed(t,a,depth=0){
  if(t.k==='int'){let v=mem68(a,t.size);if(t.signed&&v>=2**(t.size*8-1))v-=2**(t.size*8);return String(v);}if(t.k==='ptr')return '$'+mem68(a,4).toString(16);
  if(t.k==='array')return depth>1?'[…]':'['+Array.from({length:Math.min(t.n,12)},(_,i)=>typed(t.to,a+i*t.to.size,depth+1)).join(', ')+(t.n>12?', …':'')+']';
  if(t.k==='struct')return '{'+[...t.fields].map(([n,f])=>n+': '+typed(f.type,a+f.at,depth+1)).join(', ')+'}';return '?';
 }
 function values(){
  const rows=[make('h4',{textContent:'Registry'}),make('pre',{className:'s8-regs',textContent:registers()})];
  if(paused==='c'){const cpu=cpu68(),b=baseC(),pc=(cpu.pc>>>0)-b,f=built.c.functions.find(f=>pc>=f.from&&pc<f.to),a6=cpu.a[6]>>>0,skipNames=new Set([...project.sprites.map(s=>s.name),'palette']);
   if(f){rows.push(make('h4',{textContent:'Funkce '+f.name}));const seen=new Map();for(const v of f.locals)if(v.from<=pc)seen.set(v.name,v);for(const v of seen.values())rows.push(row(v.name,C.typeName(v.type),typed(v.type,a6+v.at>>>0)));}
   rows.push(make('h4',{textContent:'Globální proměnné'}),...built.c.globals.filter(v=>!skipNames.has(v.name)).slice(0,80).map(v=>row(v.name,C.typeName(v.type),typed(v.type,b+built.c.dataAt+v.at))));
  }else if(big()){const a=built.asm,own=new Set(project.sprites.map(s=>s.name)),code=new Set(a.lines.map(l=>l.at)),list=[...a.symbols].filter(([n,v])=>!n.includes('@')&&v>=a.from&&v<a.to&&!code.has(v)&&!own.has(n)).slice(0,60);
   rows.push(make('h4',{textContent:'Proměnné a data v assembleru'}),...list.map(([n,v])=>{const at=base68+v-built.linkBase;return row(n,'$'+hex(at,6),`.b $${hex(mem68(at,1))}  .w $${hex(mem68(at,2),4)}  .l $${hex(mem68(at,4),8)}`);}));if(cpu68().s!==undefined){const sp=cpu68().a[7]>>>0;rows.push(row('(sp)','zásobník',[0,4,8,12,16].map(i=>'$'+hex(mem68(sp+i,4),8)).join('  ')));}
  }else{ // names in capitals are constants and registers of the chips
   const [lo,hi]=def().ram,own=new Set(project.sprites.map(s=>s.name)),list=[...built.asm.symbols].filter(([n,v])=>!n.includes('@')&&n!==n.toUpperCase()&&v>=lo&&v<=hi&&!built.at.has(v)&&!own.has(n)&&!/_(w|h|c\d|bytes)$/.test(n)).slice(0,60);
   rows.push(make('h4',{textContent:'Proměnné a data'}),...list.map(([n,v])=>row(n,'$'+hex(v,4),`$${hex(peek(v))} = ${peek(v)}   dál ${[1,2,3].map(i=>hex(peek(v+i))).join(' ')}`)));}
  vars.replaceChildren(...rows);vars.hidden=false;
 }
 // --- sprites
 const colours=()=>mach().colours(),spr=()=>project.sprites[sprite],spriteMode=s=>def().modes.find(m=>m.id===s.mode)||def().modes[0],rgb12=c=>`rgb(${(c>>8&15)*17},${(c>>4&15)*17},${(c&15)*17})`,shown=(s,v)=>!v?'':spriteMode(s).palette?rgb12(project.palette[v]):css(colours()[s.colors[Math.min(v,spriteMode(s).colors)-1]&(colours().length-1)]);
 const grid=label(make('canvas',{className:'s8-grid',tabIndex:0}),'Mřížka spritu: šipky posouvají kurzor, mezerník kreslí, čísla 0 až 9 a písmena a až f volí barvu'),preview=make('canvas',{className:'s8-preview'}),list=make('div',{className:'s8-list'}),inks=make('div',{className:'m68-bar'}),palette=make('div',{className:'s8-palette',hidden:true}),usage=make('p',{className:'s8-usage'}),fields=make('div',{className:'m68-bar'});
 const change=f=>{const s=spr();if(!s)return;f(s);touched();},touched=()=>{keep();built=built&&{...built,stale:true};drawSprites();},setPixel=(s,x,y,v)=>{if(x<0||y<0||x>=s.w||y>=s.h)return;s.rows[y]=s.rows[y].slice(0,x)+v.toString(16)+s.rows[y].slice(x+1);};
 const shift=(dx,dy)=>change(s=>{s.rows=s.rows.map((_,y)=>{const r=s.rows[(y-dy+s.h)%s.h];return [...r].map((_,x)=>r[(x-dx+s.w)%s.w]).join('');});}),resize=(s,w,h)=>{s.rows=Array.from({length:h},(_,y)=>(s.rows[y]||'').slice(0,w).padEnd(w,'0'));s.w=w;s.h=h;};
 function paintSprite(cv,s,zoom,lines){
  const ax=spriteMode(s).aspect,w=s.w*zoom*ax,h=s.h*zoom,c=cv.getContext('2d');cv.width=w;cv.height=h;c.fillStyle=lines?'#101c28':'#000';c.fillRect(0,0,w,h);
  for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){const v=T.pixel(s,x,y);if(v){c.fillStyle=shown(s,v);c.fillRect(x*zoom*ax,y*zoom,zoom*ax,zoom);}}
  if(lines){c.strokeStyle='#2b465a';c.lineWidth=1;c.beginPath();for(let x=0;x<=s.w;x++){c.moveTo(x*zoom*ax+.5,0);c.lineTo(x*zoom*ax+.5,h);}for(let y=0;y<=s.h;y++){c.moveTo(0,y*zoom+.5);c.lineTo(w,y*zoom+.5);}c.stroke();c.strokeStyle='#ffd166';c.lineWidth=2;c.strokeRect(cell.x*zoom*ax+1,cell.y*zoom+1,zoom*ax-2,zoom-2);}
 }
 function drawSprites(){
  if(sprite>=project.sprites.length)sprite=Math.max(0,project.sprites.length-1);const s=spr(),t=def();list.replaceChildren(...project.sprites.map((q,i)=>{const cv=make('canvas');paintSprite(cv,q,2);const b=make('button',{type:'button',className:i===sprite?'on':''},cv,make('span',{textContent:q.name}));b.addEventListener('click',()=>{sprite=i;cell={x:0,y:0};drawSprites();});return b;}),button('✚ Nový sprite','Přidá prázdný sprite',()=>{let n=1;while(project.sprites.some(q=>q.name==='sprite'+n))n++;project.sprites.push(T.blank(t,'sprite'+n));sprite=project.sprites.length-1;cell={x:0,y:0};touched();}));
  for(const e of [grid,preview,inks,fields,usage])e.hidden=!s;tools.hidden=!s;if(!s){palette.hidden=true;return;}
  const m=spriteMode(s),ax=m.aspect;cell.x=Math.min(cell.x,s.w-1);cell.y=Math.min(cell.y,s.h-1);if(ink>m.colors)ink=1;paintSprite(grid,s,Math.max(5,Math.min(20,Math.floor(560/(s.w*ax)),Math.floor(420/s.h))),true);paintSprite(preview,s,3);
  const nameBox=label(make('input',{className:'c68-name',value:s.name,maxLength:20,spellcheck:false}),'Jméno spritu');nameBox.addEventListener('change',()=>{const v=nameBox.value.trim();if(!/^[a-z_]\w*$/i.test(v)||project.sprites.some(q=>q!==s&&q.name===v)){nameBox.value=s.name;say('⚠ Jméno smí mít písmena bez diakritiky, číslice a podtržítko a nesmí se opakovat',true);return;}s.name=v;touched();});
  const pick=(items,value,title,fn)=>{const q=label(make('select'),title);for(const [v,l] of items)q.append(new root.Option(l,v));q.value=value;q.addEventListener('change',()=>{fn(q.value);touched();});return q;};
  fields.replaceChildren(nameBox,...(t.modes.length>1?[pick(t.modes.map(q=>[q.id,q.label]),m.id,'Režim',v=>{const q=t.modes.find(q=>q.id===v);s.mode=v;if(!q.widths.includes(s.w))resize(s,q.widths.reduce((a,b)=>Math.abs(b-s.w)<Math.abs(a-s.w)?b:a),s.h);while(s.colors.length<q.colors)s.colors.push(s.colors[0]);if(q.colors===1)s.rows=s.rows.map(r=>r.replace(/[2-9a-f]/g,'1'));})]:[make('span',{textContent:m.label})]),pick(m.widths.map(w=>[w,w+' bodů']),s.w,'Šířka',v=>resize(s,+v,s.h)),pick(Array.from({length:m.maxHeight},(_,i)=>[i+1,(i+1)+' řádků']),s.h,'Výška',v=>resize(s,s.w,+v)));
  const names=t.id==='c64'&&m.id==='multi'?['$D025','barva spritu','$D026']:['1','2','3'];
  inks.replaceChildren(make('span',{textContent:'Kreslím:'}),...[0,...Array.from({length:m.colors},(_,i)=>i+1)].map(v=>{const b=make('button',{type:'button',className:'s8-ink'+(ink===v?' on':''),title:v?'Barva '+names[v-1]:'Průhledná'});if(v)b.style.background=shown(s,v);else b.textContent='✕';label(b,v?'Kreslit barvou '+v:'Mazat');b.addEventListener('click',()=>{ink=v;drawSprites();});return b;}),...(m.palette?[make('span',{textContent:'Barva '+(ink||0)+':'}),paletteInput(ink)]:[make('span',{textContent:'Barvy:'})]),...Array.from({length:m.palette?0:m.colors},(_,i)=>button(names[i]+' = '+(colours().length>16?'$'+hex(s.colors[i]):s.colors[i]),'Vybrat barvu z palety stroje',()=>{palette.hidden=!palette.hidden&&swatch===i;swatch=i;drawPalette();})));drawPalette();
  usage.textContent=t.cpu==='68000'?`V assembleru: ${s.name}: .sprite ${s.name} (maska a čtyři roviny; .sprite ${s.name},1 přidá na řádek prázdné slovo pro posun) · .palette uloží šestnáct barev · konstanty ${s.name}_w, ${s.name}_h · v C pole palette a konstanty ${s.name}_W, ${s.name}_H`:(t.cpu==='z80'||t.id==='c64'||t.id==='atari8'||t.id==='apple2'?`Do programu: ${s.name}: .sprite ${s.name}`:`Do programu: .maria font, ${s.name} (na začátku stránky, třeba $E000)`)+` · konstanty ${s.name}_w, ${s.name}_h${s.colors.slice(0,m.colors).map((_,i)=>', '+s.name+'_c'+(i+1)).join('')}`+(t.id==='dream'?` · v C pole ${s.name}, ${s.name}_W a ${s.name}_H`:'');
 }
 /* one of the sixteen common colours; both machines have four bits for each part */
 function paletteInput(n){const c=project.palette[n],i=label(make('input',{type:'color',value:'#'+[c>>8,c>>4,c].map(v=>((v&15)*17).toString(16).padStart(2,'0')).join('')}),'Barva '+n+' v paletě');i.addEventListener('change',()=>{const v=parseInt(i.value.slice(1),16),q=k=>Math.round((v>>k&255)/17);project.palette[n]=q(16)<<8|q(8)<<4|q(0);touched();});return i;}
 function drawPalette(){const s=spr();if(palette.hidden||!s)return;const c=[...colours()],step=c.length>16?2:1;palette.style.gridTemplateColumns=`repeat(${c.length>16?8:8},1fr)`;palette.replaceChildren(...c.map((v,i)=>[v,i]).filter(([,i])=>target==='c64'||target==='zx'||i%step===0).map(([v,i])=>{const b=make('button',{type:'button',title:(c.length>16?'$'+hex(i):String(i)),className:s.colors[swatch]===i?'on':''});b.style.background=css(v);label(b,'Barva '+(c.length>16?'$'+hex(i):i));b.addEventListener('click',()=>change(q=>{q.colors[swatch]=i;}));return b;}));}
 const tools=make('div',{className:'m68-bar'},button('⇋','Zrcadlit vodorovně',()=>change(s=>{s.rows=s.rows.map(r=>[...r].reverse().join(''));})),button('⇵','Zrcadlit svisle',()=>change(s=>{s.rows.reverse();})),button('←','Posunout doleva',()=>shift(-1,0)),button('→','Posunout doprava',()=>shift(1,0)),button('↑','Posunout nahoru',()=>shift(0,-1)),button('↓','Posunout dolů',()=>shift(0,1)),button('⧉ Kopie','Zkopíruje sprite',()=>{const s=spr();let n=2;while(project.sprites.some(q=>q.name===s.name+n))n++;project.sprites.push({...s,name:s.name+n,colors:[...s.colors],rows:[...s.rows]});sprite=project.sprites.length-1;touched();}),button('⌫ Vymazat','Smaže obsah mřížky',()=>change(s=>{s.rows=s.rows.map(()=>'0'.repeat(s.w));})),button('🗑 Odstranit','Odstraní sprite z projektu',()=>{if(!root.confirm('Odstranit sprite '+spr().name+'?'))return;project.sprites.splice(sprite,1);touched();}));
 let drawing=0;const at=e=>{const s=spr(),b=grid.getBoundingClientRect();return [Math.floor((e.clientX-b.left)/b.width*s.w),Math.floor((e.clientY-b.top)/b.height*s.h)];},dab=e=>{const s=spr(),[x,y]=at(e);if(x<0||y<0||x>=s.w||y>=s.h)return;cell={x,y};setPixel(s,x,y,drawing===2?0:ink);drawSprites();};
 grid.addEventListener('pointerdown',e=>{if(!spr())return;e.preventDefault();grid.focus({preventScroll:true});drawing=e.button===2?2:1;grid.setPointerCapture(e.pointerId);dab(e);});grid.addEventListener('pointermove',e=>{if(drawing)dab(e);});for(const n of ['pointerup','pointercancel'])grid.addEventListener(n,()=>{if(drawing){drawing=0;touched();}});grid.addEventListener('contextmenu',e=>e.preventDefault());
 grid.addEventListener('keydown',e=>{const s=spr(),d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!s)return;if(d){cell={x:(cell.x+d[0]+s.w)%s.w,y:(cell.y+d[1]+s.h)%s.h};drawSprites();}else if(e.key===' ')change(q=>setPixel(q,cell.x,cell.y,ink));else if(/^[0-9a-f]$/i.test(e.key)&&parseInt(e.key,16)<=spriteMode(s).colors&&!e.ctrlKey&&!e.metaKey){ink=parseInt(e.key,16);drawSprites();}else return;e.preventDefault();});
 // --- memory and time of the lines
 const address=label(make('input',{className:'c68-name',value:'0080',maxLength:6,spellcheck:false}),'Adresa v šestnáctkové soustavě'),dump=make('pre',{className:'s8-dump'}),chart=make('canvas',{className:'s8-chart',width:640,height:130}),load=make('p'),zones=make('pre',{className:'s8-dump'}),regs=make('pre',{className:'s8-regs'});address.addEventListener('input',()=>look());
 const move=n=>{address.value=hex((parseInt(address.value,16)||0)+n&(mach().wide?0xffffff:0xffff),mach().wide?6:4);look();};
 function look(){
  const m=page&&page.machine;if(tab!=='mem'||!m)return;const a=(parseInt(address.value,16)||0)&(mach().wide?0xfffff0:0xfff0);let t='';for(let y=0;y<16;y++){const at=a+y*16&(mach().wide?0xffffff:0xffff),v=Array.from({length:16},(_,i)=>peek(at+i));t+=hex(at,mach().wide?6:4)+'  '+v.map(x=>hex(x)).join(' ')+'  '+v.map(x=>x>31&&x<127?String.fromCharCode(x):'·').join('')+'\n';}dump.textContent=t;regs.textContent=registers();
  const L=def().lines;chart.hidden=load.hidden=!L;zones.hidden=!m.maria;if(!L)return;const q=(m.video&&m.video.steal?m.video:m).lineLoad;if(!q)return;const c=chart.getContext('2d'),w=chart.width/L.lines;c.fillStyle='#0a1622';c.fillRect(0,0,chart.width,130);let top=0,line=0;for(let i=0;i<L.lines;i++){const v=q[i]/L.max;if(q[i]>top){top=q[i];line=i;}c.fillStyle=v>0.9?'#ff6b6b':v>0.6?'#ffd166':'#23b5a6';c.fillRect(i*w,130-v*126,Math.max(1,w-.4),v*126);}
  load.textContent=`${L.title}, shora dolů: nejplnější je řádek ${line}, ${top} z ${L.max} ${L.unit} (${Math.round(top/L.max*100)} %). Zbytek patří procesoru.`;if(m.maria)zones.textContent=zoneTable(m,q);
 }
 function zoneTable(m,q){ // display list list of MARIA as it is now
  let p=m.maria[0x0c]<<8|m.maria[0x10],line=16,t='řádky     výška  příznaky      seznam  věcí  DMA nejvíc\n';for(let z=0;z<40&&line<258;z++){const b=m.fetch(p),dl=m.fetch(p+1&65535)<<8|m.fetch(p+2&65535),h=(b&15)+1;let a=dl,n=0;while(n<64&&m.fetch(a+1&65535)&0x5f){a=a+(m.fetch(a+1&65535)&31?4:5)&65535;n++;}let top=0;for(let i=line;i<line+h&&i<262;i++)top=Math.max(top,q[i]);t+=`${String(line).padStart(3)}–${String(line+h-1).padEnd(6)} ${String(h).padStart(3)}    ${((b&128?'NMI ':'')+(b&64?'díry16 ':'')+(b&32?'díry8':'')).padEnd(13)} $${hex(dl,4)}  ${String(n).padStart(3)}  ${String(top).padStart(4)}\n`;line+=h;p=p+3&65535;}return t;
 }
 const wantLoad=()=>{const m=page&&page.machine,L=def().lines;if(!m||!L)return;const o=m.video&&m.video.steal?m.video:m;if(tab==='mem'&&!o.lineLoad)o.lineLoad=new Uint16Array(L.lines+1);else if(tab!=='mem')o.lineLoad=null;};
 // --- tabs
 const panels={asm:asm.el,c:cee.el,sprites:make('div',{className:'s8-sprites'},list,make('div',{className:'s8-edit'},fields,inks,palette,make('div',{className:'s8-canvas'},grid,preview),tools,usage)),mem:make('div',{className:'s8-mem'},regs,make('div',{className:'m68-bar'},make('span',{textContent:'Paměť od $'}),address,button('−256','O stránku zpátky',()=>move(-256)),button('+256','O stránku dál',()=>move(256))),dump,load,chart,zones)},tabs=make('div',{className:'s8-tabs'});tabs.setAttribute('role','tablist');label(tabs,'Části projektu');
 const NAMES={asm:'',c:'C',sprites:'Sprity a palety',mem:''},tabButtons=Object.keys(panels).map(id=>{const b=make('button',{type:'button',id:'s8-tab-'+id});b.setAttribute('role','tab');b.setAttribute('aria-controls','s8-panel-'+id);panels[id].id='s8-panel-'+id;panels[id].setAttribute('role','tabpanel');panels[id].setAttribute('aria-labelledby',b.id);b.addEventListener('click',()=>show(id));b.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;const v=tabButtons.filter(x=>!x.hidden),n=v[(v.indexOf(b)+d+v.length)%v.length];n.focus();n.click();});return b;});tabs.append(...tabButtons);
 function show(id){tab=id;for(const [k,p] of Object.entries(panels))p.hidden=k!==id;tabButtons.forEach(b=>{const k=b.id.slice(7),on=k===id;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;b.hidden=k==='c'&&!def().second;b.textContent=NAMES[k]&&(k!=='c'||big())?NAMES[k]:k==='c'?'C pro 68000':k==='mem'?def().lines?'Paměť a čas řádků':'Paměť':(big()?'Assembler 68000':def().second?'Program pro 6502':def().cpu==='z80'?'Program (Z80)':'Program (6502)');});wantLoad();if(id==='asm')asm.number();if(id==='c')cee.number();if(id==='mem')look();}
 // --- machine
 function mount(id){
  const old=page;if(old){old.stop();if(old.out.ctx&&old.out.ctx.close)old.out.ctx.close().catch(()=>{});}hooked=null;target=id;store.set('last',id);const t=def(),k=mach(),box=make('div');machineBox.replaceChildren(box);for(const b of pickers){const on=b.dataset.id===id;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);}built=null;paused='';
  examples.replaceChildren(new root.Option('📄 Ukázky…',''),...EX[id].map((e,i)=>new root.Option(e.title,i)));exportButton.textContent='⬇ .'+t.ext;romButton.hidden=!t.plain&&!t.modes[0].id.startsWith('160');romButton.textContent='⬇ .'+(t.plain||'bin');base68=-1;
  page=root.MDMachinePage(box,{id:'studio-'+id,title:t.label,keys:k.keys,symbols:k.symbols,models:k.models||[{id:'a',label:t.label,rom:k.rom}],ram:k.ram||[{value:1,label:''}],defaultRam:k.defaultRam||'1',noRom:!k.models,romLabel:k.romLabel,romSizes:k.romSizes,size:k.size,noSave:true,quiet:true,fps:t.fps,joystickFirst:true,joyLabel:k.joyLabel,joyKeys:k.joyKeys,portNames:k.portNames,accept:'.'+t.ext,wanted:new RegExp('\\.'+t.ext+'$','i'),driveNames:['Program:'],insertHint:'',midi:false,light:k.light,onBreak,onRun:released,snapshotExtra:()=>({project:current(),mine:!!(built&&!built.stale)}),restoreExtra,
   create:o=>{const m=k.create(k.models?o:{...o,rom:roms[id]}),media=m.media?m.media.bind(m):(d,n)=>Atari.insert.call(m,0,d,n),Atari=Object.getPrototypeOf(m);m.insert=(n,d,name)=>{media(d,name||'');if(d&&!o.restoring&&built&&name===built.name)fast(m,built);};hooked=null;root.setTimeout(()=>{wantLoad();hook();},0);return m;}});
  api.page=page;
 }
 /* the project comes back too, and the debugger knows the running program again */
 function restoreExtra(x){built=null;if(x&&x.project){open(x.project);if(x.mine)try{build();}catch(e){say('⚠ '+e.message,true);}}root.setTimeout(()=>{if(page.machine&&page.machine.dream)page.machine.dream.held=false;hook();},0);}
 const roms={};
 async function choose(id){
  if(project)keep();if(mach_rom(id)&&!roms[id])roms[id]=await IO.embedded(MACHINES[id].rom());let saved=null;try{saved=T.parse(JSON.parse(store.get(id)));}catch(_){/* nic uloženého */}
  mount(id);open(saved||EX[id][0].project);try{const b=build();page.insert(0,b.file,b.name);say(report(b)+' Ctrl+Enter přeloží a spustí se zvukem, klik na číslo řádku udělá zarážku.');}catch(e){say('⚠ '+e.message,true);}
 }
 const mach_rom=id=>MACHINES[id].rom;
 const save=(data,file,type='application/octet-stream')=>{const u=root.URL.createObjectURL(new Blob([data],{type}));make('a',{href:u,download:file}).click();setTimeout(()=>root.URL.revokeObjectURL(u),1000);};
 const file=make('input',{type:'file',accept:'.json,.asm,.a65,.s,.z80,.c,.txt',hidden:true});file.addEventListener('change',async()=>{const f=file.files[0];file.value='';if(!f)return;try{const t=await f.text();if(/\.json$/i.test(f.name)){const o=T.parse(JSON.parse(t));if(MACHINES[o.target].rom&&!roms[o.target])roms[o.target]=await IO.embedded(MACHINES[o.target].rom());open(o);}else if(/\.c$/i.test(f.name)&&def().second){cee.set(t.replace(/\r/g,''));keep();show('c');}else{asm.set(t.replace(/\r/g,''));keep();show('asm');}say('Načteno: '+f.name);}catch(e){say('⚠ '+(e instanceof SyntaxError?'Soubor není platný JSON':e.message),true);}});
 const run=button('▶ Přeložit a spustit','Přeloží program a spustí ho ve stroji vedle (Ctrl+Enter)',go,true),exportButton=button('','Stáhne hotový program pro skutečný stroj nebo jiný emulátor',()=>{const b=build();save(b.file,b.name);say(report(b)+' Staženo: '+b.name);}),romButton=button('⬇ .bin','Stáhne samotný program bez obalu: obraz cartridge, nebo program pro TOS',()=>{const b=build(),n=b.name.replace(/\.\w+$/,'.'+(def().plain||'bin').toUpperCase());save(b.rom,n);say(report(b)+' Staženo: '+n);});
 machineBox=make('div',{className:'s8-machine'});
 host.append(picks,make('div',{className:'s8-main'},make('div',{className:'c68 s8-work'},make('div',{className:'m68-bar'},run,button('✓ Jen přeložit','Zkontroluje program',()=>{say(report(build())+' Chyby žádné.');}),go2,over,into),tabs,...Object.values(panels),message,vars,make('div',{className:'m68-bar'},examples,name,button('💾 Uložit projekt','Stáhne program, sprity i zarážky jako JSON',()=>save(JSON.stringify(current(),null,1),T.safe(name.value)+'.json','application/json')),button('📂 Načíst','Otevře projekt JSON nebo samotný zdroják',()=>file.click()),exportButton,romButton,file)),machineBox));
 const rom0=ZXROM();font=rom0.subarray(0x3d00,0x3f00);buttons();root.setInterval(()=>{if(tab==='mem'&&page&&page.running)look();},250);
 const api={page:null,choose,build,go,step,open,project:()=>current(),show,registers,get paused(){return paused;},get target(){return target;},get built(){return built;},asm,cee,message,vars,line(){return paused==='c'||paused&&big()?whereC:paused?built.at.get(page.machine.cpu.pc):0;}};
 const last=store.get('last');api.ready=choose(start&&T.TARGETS[start]?start:last&&T.TARGETS[last]?last:'a7800').catch(e=>say('⚠ '+e.message,true));return api;
}
root.MDStudio8=studio;
})(window);
