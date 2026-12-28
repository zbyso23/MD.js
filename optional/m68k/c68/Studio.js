/* MD.js Ultra: editor, debugger and disk tools of the built-in C, shown under an Atari ST/STE or Amiga page. GPL-3.0-only. */
(function(root){'use strict';
const C=root.MDC68,D=root.MDDiskImages,document=root.document,FORMAT='mdjs-c68-project';
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e;};
const BREAK={debug:true};
function studio(host,page,config){ // config: {target, disk:'MOJE.ST', wanted, examples:[{name,source}]}
 const store={get(k){try{return root.localStorage.getItem('mdjs-c68-'+k);}catch(_){return null;}},set(k,v){try{root.localStorage.setItem('mdjs-c68-'+k,v);}catch(_){/* bez úložiště */}}};
 let program=null,breaks=new Set(),paused=false,mode='',base=-1,hooked=null,stepDepth=0,stepLine=0,where=null,skip=-1;
 const button=(t,title,fn,primary)=>{const b=make('button',{type:'button',textContent:t,title});if(primary)b.className='primary';b.addEventListener('click',()=>Promise.resolve().then(fn).catch(e=>say('⚠ '+e.message,true)));return b;};
 const name=make('input',{className:'c68-name',value:'program',maxLength:8,spellcheck:false});name.setAttribute('aria-label','Jméno programu');
 const examples=make('select');examples.setAttribute('aria-label','Příklady');examples.append(new root.Option('📄 Příklady…',''),...config.examples.map((e,i)=>new root.Option(e.name,i)));
 const text=make('textarea',{className:'c68-text',spellcheck:false,wrap:'off'});text.setAttribute('aria-label','Zdroják v C');text.setAttribute('autocapitalize','off');
 const gutter=make('div',{className:'c68-gutter',title:'Klikni na číslo řádku pro zarážku'}),mark=make('div',{className:'c68-mark',hidden:true}),editor=make('div',{className:'c68-editor'},gutter,make('div',{className:'c68-area'},mark,text));
 const message=make('p',{className:'c68-message'});message.setAttribute('role','status');const vars=make('div',{className:'c68-vars',hidden:true});
 const say=(t,bad=false)=>{message.textContent=t;message.classList.toggle('bad',bad);};
 const auto=config.target==='st'?make('input',{type:'checkbox',checked:true}):null;
 function number(){const n=text.value.split('\n').length;if(gutter.childElementCount!==n){gutter.replaceChildren(...Array.from({length:n},(_,i)=>{const b=make('button',{type:'button',textContent:i+1,tabIndex:-1});b.setAttribute('aria-label','Zarážka na řádku '+(i+1));return b;}));}
  [...gutter.children].forEach((b,i)=>b.classList.toggle('on',breaks.has(i+1)));gutter.scrollTop=text.scrollTop;}
 const row=()=>parseFloat(root.getComputedStyle(text).lineHeight);
 function show(line,bad){if(!line){mark.hidden=true;return;}mark.hidden=false;mark.classList.toggle('bad',!!bad);mark.dataset.line=line;const h=row(),top=(line-1)*h;if(top<text.scrollTop||top>text.scrollTop+text.clientHeight-2*h)text.scrollTop=Math.max(0,top-text.clientHeight/2);place();}
 function place(){gutter.scrollTop=text.scrollTop;if(!mark.hidden)mark.style.transform=`translateY(${(mark.dataset.line-1)*row()+8-text.scrollTop}px)`;}
 const project=()=>({format:FORMAT,version:1,name:name.value,target:config.target,source:text.value,breakpoints:[...breaks],auto:!!(auto&&auto.checked)});
 const keep=()=>store.set(config.target,JSON.stringify(project()));
 function open(p){if(!p||p.format!==FORMAT||typeof p.source!=='string'||p.source.length>400000)throw new Error('Tohle není projekt céčka z MD.js');text.value=p.source;name.value=String(p.name||'program').slice(0,8);breaks=new Set((Array.isArray(p.breakpoints)?p.breakpoints:[]).filter(Number.isInteger));if(auto)auto.checked=p.auto!==false;program=null;show(0);number();keep();}
 gutter.addEventListener('click',e=>{const n=[...gutter.children].indexOf(e.target)+1;if(!n)return;if(breaks.has(n))breaks.delete(n);else breaks.add(n);number();keep();hook();});
 text.addEventListener('input',()=>{number();show(0);keep();});text.addEventListener('scroll',place);
 text.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();const s=text.selectionStart;text.setRangeText('  ',s,text.selectionEnd,'end');text.dispatchEvent(new Event('input'));}
  else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run.click();}
  else if(e.key==='Enter'&&!e.shiftKey){const s=text.selectionStart,line=text.value.slice(text.value.lastIndexOf('\n',s-1)+1,s),pad=/^\s*/.exec(line)[0]+(/\{\s*$/.test(line)?'  ':'');if(pad){e.preventDefault();text.setRangeText('\n'+pad,s,text.selectionEnd,'end');text.dispatchEvent(new Event('input'));}}
  else if(e.key==='Escape')text.blur(); // Tab píše mezery, Esc pustí klávesnici z editoru
 });
 function build(){
  try{program=C.compile(text.value,{target:config.target});program.name=name.value.trim()||'program';show(0);return program;}
  catch(e){program=null;if(e.line)show(e.line,true);throw e;}
 }
 const disk=p=>{const label=p.name.toUpperCase();if(config.target==='amiga')return D.bootADF(p.image,p.bss,p.name);const d=D.blankST(label);D.addToST(d,p.name+'.PRG',D.programPRG(p.image,p.bss));if(auto.checked)D.addToST(d,p.name+'.PRG',D.programPRG(p.image,p.bss),'AUTO');D.addToST(d,p.name+'.C',new TextEncoder().encode(text.value.normalize('NFD').replace(/[^\x00-\x7e]/g,'').replace(/\n/g,'\r\n')));return d;};
 const done=(p,rest)=>say(`✓ Přeloženo: ${p.size} bajtů programu a dat, ${p.image.length} i s knihovnou. ${rest}`);
 async function start(){
  const p=build(),d=disk(p);resume(false);page.insert(0,d,p.name.toUpperCase()+(config.target==='amiga'?'.ADF':'.ST'));await page.power();
  done(p,config.target==='amiga'||auto.checked?'Startuje z diskety.':'Až naběhne plocha, otevři disk A a spusť '+p.name.toUpperCase()+'.PRG dvojklikem.');
  hook();page.focus();
 }
 // --- debugger: looks at the program counter before every instruction while it is needed
 const mem=(a,n)=>{const m=page.machine;let v=0;for(let i=0;i<n;i++){const x=(a+i)>>>0;v=v*256+(config.target==='amiga'?(x<0x80000?m.chip[x]:x>=0xc00000&&x<0xc80000&&m.slow?m.slow[x-0xc00000]:0):m.ram[x]||0);}return v;};
 function hook(){
  const m=page.machine;if(!m)return;const cpu=m.cpu,need=program&&(breaks.size||mode);if(hooked&&(hooked!==cpu||!need)){delete hooked.step;hooked=null;}
  if(hooked||!need)return;hooked=cpu;const step=Object.getPrototypeOf(cpu).step,at=new Map();for(const l of program.lines)at.set(l.at,l.line);const size=program.dataAt;
  cpu.step=function(){
   const pc=cpu.pc;
   if(cpu.ir===0x4e71&&cpu.irc===0x4e71&&mem(pc+4,4)===0x60084d44&&mem(pc+8,4)===0x43363821){base=pc;}
   if(base>=0&&pc>=base&&pc<base+size&&pc!==skip){
    const line=at.get(pc-base);
    if(line&&(mode==='into'||mode==='over'&&(cpu.a[7]>>>0)>=stepDepth&&(line!==stepLine||(cpu.a[7]>>>0)>stepDepth)||breaks.has(line)&&line!==where)){where=line;skip=pc;throw BREAK;}
    if(line&&line!==where)where=null;
   }
   skip=-1;return step.call(cpu);
  };
 }
 function stopped(){paused=true;mode='';const line=where;show(line);say('⏸ Zastaveno na řádku '+line+'. Klávesa F10 v editoru udělá krok.');values();buttons();}
 function value(t,a,depth=0){
  if(t.k==='int'){let v=mem(a,t.size);if(t.signed&&v>=2**(t.size*8-1))v-=2**(t.size*8);return String(v)+(t.size===1&&v>31&&v<127?` '${String.fromCharCode(v)}'`:'');}
  if(t.k==='ptr'){const v=mem(a,4);let s='0x'+v.toString(16);if(v&&t.to.k==='int'&&t.to.size===1){let q='';for(let i=0;i<24;i++){const c=mem(v+i,1);if(c<32||c>126)break;q+=String.fromCharCode(c);}if(q)s+=' "'+q+'"';}return s;}
  if(t.k==='array'){if(t.to.k==='int'&&t.to.size===1){let q='';for(let i=0;i<Math.min(t.n,40);i++){const c=mem(a+i,1);if(!c)break;q+=c>31&&c<127?String.fromCharCode(c):'·';}if(q)return '"'+q+'"';}
   return depth>1?'[…]':'['+Array.from({length:Math.min(t.n,12)},(_,i)=>value(t.to,a+i*t.to.size,depth+1)).join(', ')+(t.n>12?', …':'')+']';}
  if(t.k==='struct')return '{'+[...t.fields].map(([n,f])=>n+': '+value(f.type,a+f.at,depth+1)).join(', ')+'}';return '?';
 }
 function values(){
  const cpu=page.machine.cpu,pc=(cpu.pc>>>0)-base,f=program.functions.find(f=>pc>=f.from&&pc<f.to),rows=[],a6=cpu.a[6]>>>0;
  if(f){rows.push(make('h4',{textContent:'Funkce '+f.name}));const seen=new Map();for(const v of f.locals)if(v.from<=pc)seen.set(v.name,v);for(const v of seen.values())rows.push(line(v,value(v.type,a6+v.at>>>0)));}
  if(program.globals.length){rows.push(make('h4',{textContent:'Globální proměnné'}));for(const v of program.globals.slice(0,80))rows.push(line(v,value(v.type,base+program.dataAt+v.at)));}
  vars.replaceChildren(...rows);vars.hidden=false;function line(v,s){return make('div',{},make('b',{textContent:v.name}),make('i',{textContent:C.typeName(v.type)}),make('code',{textContent:s}));}
 }
 function released(){if(!paused)return;paused=false;vars.hidden=true;show(0);buttons();say('Běží…');} // the machine was started again, by whichever button
 function resume(go=true){paused=false;vars.hidden=true;show(0);if(!go){mode='';base=-1;where=null;skip=-1;}buttons();hook();if(go)page.run();}
 function step(kind){if(!paused)throw new Error('Nejdřív dej zarážku (klik na číslo řádku) a spusť program');const cpu=page.machine.cpu;mode=kind;stepDepth=cpu.a[7]>>>0;stepLine=where;paused=false;hook();page.run();}
 function onBreak(e){if(e!==BREAK)return false;page.stop();stopped();return true;}
 const go=button('▶ Pokračovat','Běží dál do další zarážky',()=>resume()),over=button('↷ Krok','Další řádek (F10)',()=>step('over')),into=button('↓ Dovnitř','Krok i do volané funkce (F11)',()=>step('into'));const buttons=()=>{for(const b of [go,over,into])b.disabled=!paused;};
 text.addEventListener('keydown',e=>{if(paused&&(e.key==='F10'||e.key==='F11')){e.preventDefault();(e.key==='F10'?over:into).click();}});
 const save=(data,file,type='application/octet-stream')=>{const u=root.URL.createObjectURL(new Blob([data],{type}));make('a',{href:u,download:file}).click();setTimeout(()=>root.URL.revokeObjectURL(u),1000);};
 const load=make('input',{type:'file',accept:'.json,.c,.h,.txt',hidden:true});load.addEventListener('change',async()=>{const f=load.files[0];load.value='';if(!f)return;try{const t=await f.text();if(/\.json$/i.test(f.name))open(JSON.parse(t));else open({...project(),source:t.replace(/\r/g,''),name:f.name.replace(/\..*$/,''),breakpoints:[]});say('Načteno: '+f.name);}catch(e){say('⚠ '+e.message,true);}});
 examples.addEventListener('change',()=>{const e=config.examples[examples.value];examples.value='';if(!e)return;if(text.value.trim()&&!config.examples.some(x=>x.source===text.value)&&!root.confirm('Příklad přepíše tvůj zdroják. Pokračovat?'))return;open({format:FORMAT,source:e.source,name:e.file,auto:project().auto});say('Příklad '+e.name+'. Ctrl+Enter ho přeloží a spustí.');});
 const run=button('▶ Přeložit a spustit','Přeloží, zapíše na boot disketu a spustí (Ctrl+Enter)',start,true),ext=config.target==='amiga'?'adf':'st';
 host.append(make('div',{className:'m68-bar'},run,button('✓ Jen přeložit','Zkontroluje zdroják',()=>done(build(),'Chyby žádné.')),go,over,into,examples,name),editor,message,vars,
  make('div',{className:'m68-bar'},button('💾 Uložit projekt','Stáhne projekt jako JSON',()=>save(JSON.stringify(project(),null,1),name.value+'.json','application/json')),button('📂 Načíst projekt','Otevře JSON nebo soubor .c',()=>load.click()),
   button('⬇ Disketa .'+ext,'Stáhne boot disketu s programem',()=>{const p=build();save(disk(p),p.name+'.'+ext);done(p,'Disketa stažená.');}),...(auto?[button('⬇ Program .PRG','Stáhne samotný program pro Atari',()=>{const p=build();save(D.programPRG(p.image,p.bss),p.name.toUpperCase()+'.PRG');done(p,'Program stažený.');}),make('label',{className:'m68-slider'},auto,' spustit samo po startu (složka AUTO)')]:[]),load));
 buttons();let old=null;try{old=JSON.parse(store.get(config.target));}catch(_){/* poškozený záznam */}
 if(old&&old.source)try{open(old);}catch(_){old=null;}if(!old||!old.source)open({format:FORMAT,source:config.examples[0].source,name:config.examples[0].file});
 say('Ctrl+Enter přeloží a spustí. Klik na číslo řádku udělá zarážku.');number();
 return {start,open,released,project,onBreak,step,resume,build,get paused(){return paused;},get line(){return where;},get breaks(){return breaks;},setBreak(n){breaks.add(n);number();hook();},text,message,vars};
}
root.MDC68Studio=studio;
})(window);
