/* MD.js Ultra: the page around a 68000 machine (Atari ST/STE or Amiga). Original code, GPL-3.0-only. */
(function(root){'use strict';
const IO=root.MDMachineIO,document=root.document,FPS=50;
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e;};
const memory={get(k,d){try{return root.localStorage.getItem(k)??d;}catch(_){return d;}},set(k,v){try{root.localStorage.setItem(k,v);}catch(_){/* soukromý režim */}}};
/* config: {id, keys, models:[{id,label,rom}], ram:[{value,label}], create({model,ram,rom,rate}), extensions, accept, demo, demoName, midi, romLabel, romSizes, size(m)} */
function machinePage(host,config){
 const key=n=>'mdjs-'+config.id+'-'+n,out=new IO.AudioOut(),drive=new IO.FloppySound(out);out.setVolume(+memory.get(key('volume'),80)/100);drive.setVolume(+memory.get(key('drive'),50)/100);
 let machine=null,soundRate=44100,usedRom=null,running=false,raf=0,due=0,last=0,frames=0,shown=0,starting=0,customRom=null,demoData=null,padBits=[0,0],keyJoy=0,midiAccess=null,midiOut=null,image=null;
 const disks=[null,null],held=new Set();
 const select=(items,label)=>{const s=make('select',{ariaLabel:label});for(const i of items)s.append(new root.Option(i.label,i.value??i.id));return s;};
 const model=select(config.models,'Model'),ram=select(config.ram,'Paměť');if(config.models.length<2)model.hidden=true;model.value=memory.get(key('model'),config.models[0].id);ram.value=memory.get(key('ram'),config.defaultRam);if(config.ram.length<2)ram.hidden=true;if(!model.value)model.selectedIndex=0;if(!ram.value)ram.value=config.defaultRam;
 const card=select([{value:'',label:'🔌 Konektor: prázdný'},...(config.cards||[]).map(c=>({value:c.id,label:'🔌 '+c.label}))],'Rozšiřující konektor');card.title='Karta v rozšiřujícím konektoru';card.hidden=!config.cards;card.value=config.cards?memory.get(key('card'),''):'';if(card.selectedIndex<0)card.value='';
 const plugCard=id=>{card.value=id;memory.set(key('card'),id);};
 const button=(text,title,fn,primary)=>{const b=make('button',{type:'button',textContent:text,title});if(primary)b.className='primary';b.addEventListener('click',()=>Promise.resolve(fn()).catch(fail));return b;};
 const canvas=make('canvas',{className:'m68-canvas'}),screen=make('div',{className:'m68-screen',tabIndex:0});screen.setAttribute('role','application');screen.setAttribute('aria-label',config.title+': klikni a ovládej klávesnicí'+(config.mouse?' a myší':''));
 const status=make('p',{className:'m68-status',textContent:'Připravuju…'});status.setAttribute('role','status');const lights=make('span',{className:'m68-lights'}),pads=make('span',{className:'m68-pads',textContent:'🎮 žádný gamepad'});
 const say=t=>{status.textContent=t;},fail=e=>{console.error(e);say('⚠ '+(e&&e.message||e));};
 screen.append(canvas);const pixels=canvas.getContext('2d',{alpha:false});
 const powerButton=button('▶ Zapnout se zvukem','Spustí stroj i zvuk',async()=>{await out.start();if(!machine)await boot();else run();powerButton.hidden=true;screen.focus({preventScroll:true});},true);
 const pause=button('⏸ Pauza','Zastaví a znovu spustí stroj',()=>{if(running)stop('Pauza');else run();});
 const slider=(label,name,initial,apply)=>{const i=make('input',{type:'range',min:0,max:100,value:initial});i.setAttribute('aria-label',label);i.addEventListener('input',()=>{apply(i.value/100);memory.set(key(name),i.value);});return make('label',{className:'m68-slider'},label+' ',i);};
 const keyMode=select(((a)=>config.joystickFirst?a.reverse():a)([{value:'keys',label:'⌨ Klávesnice píše'},{value:'joy',label:config.joyLabel||'🕹 Šipky + pravý Ctrl = joystick'}]),'Režim klávesnice');
 const drives=config.driveNames.map((_,n)=>{
  const name=make('span',{className:'m68-disk',textContent:'prázdná'}),file=make('input',{type:'file',accept:config.accept,hidden:true});
  file.addEventListener('change',async()=>{const f=file.files[0];file.value='';if(!f)return;try{const d=await IO.readDisk(f,config.wanted);insert(n,d.data,d.name);}catch(e){fail(e);}});
  const save=button('↓ Uložit','Stáhne disketu i se změnami',()=>{const d=disks[n];if(!d)return;const u=root.URL.createObjectURL(new Blob([d.data]));const a=make('a',{href:u,download:d.name});a.click();setTimeout(()=>root.URL.revokeObjectURL(u),1000);});
  const tools=config.blank?[button('✚ Prázdná','Založí novou naformátovanou disketu',()=>insert(n,config.blank(),'PRAZDNA.'+config.blankExt)),button('📄 Přidat soubor','Nahraje soubor z počítače na disketu',()=>extra.click())]:[],extra=make('input',{type:'file',hidden:true,multiple:true});
  extra.addEventListener('change',async()=>{const list=[...extra.files];extra.value='';try{if(!disks[n])insert(n,config.blank(),'PRAZDNA.'+config.blankExt);for(const f of list)config.addFile(disks[n].data,f.name,new Uint8Array(await f.arrayBuffer()));insert(n,disks[n].data,disks[n].name);say('Na disketě přibylo: '+list.map(f=>f.name).join(', '));}catch(e){fail(e);}});
  const box=make('div',{className:'m68-drive'},make('b',{textContent:config.driveNames[n]}),name,button('📂 Vložit',config.noSave?'Vybere soubor z počítače':'Vybere obraz diskety',()=>file.click()),button('⏏',config.noSave?'Vyndá program':'Vysune disketu',()=>insert(n,null)),config.noSave?'':save,...tools,file);
  box.addEventListener('dragover',e=>e.preventDefault());box.addEventListener('drop',async e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f)try{const d=await IO.readDisk(f,config.wanted);insert(n,d.data,d.name);}catch(x){fail(x);}});
  box.append(extra);return {name,box};
 });
 function insert(n,data,name=''){
  if(data&&machine)machine.insert(n,data,name);else if(!data&&machine)machine.insert(n,null);
  disks[n]=data?{data,name}:null;drives[n].name.textContent=data?name:'prázdná';if(data)say(name+' je v '+config.driveNames[n]+(machine&&running?'. '+config.insertHint:''));
 }
 async function rom(){if(config.noRom)return null;if(customRom)return customRom;const m=config.models.find(m=>m.id===model.value)||config.models[0];return m.data||(m.data=await IO.embedded(m.rom()));}
 async function boot(){
  const mine=++starting;stop('Zapínám…');drive.silence();const image0=await rom();if(mine!==starting)return;
  soundRate=out.ctx?out.ctx.sampleRate:44100;usedRom=image0;const m=config.create({model:model.value,ram:+ram.value,rom:image0,rate:soundRate,card:card.value});machine=null;
  if(config.demo&&demoData===null&&!disks[0]){demoData=await IO.embedded(config.demo);if(mine!==starting)return;insert(0,demoData.slice(),config.demoName);}
  disks.forEach((d,n)=>{if(d)m.insert(n,d.data,d.name);});connect(m);
  if(disks[0]&&!config.quiet&&drive.ready())drive.event('insert',0);run();
 }
 function connect(m){
  machine=m;m.onFloppy=(...a)=>drive.event(...a);
  if(config.midi){const port=new IO.MidiPort(msg=>{if(midiOut)try{midiOut.send(msg);}catch(_){/* odpojený nástroj */}});m.midiOut=v=>port.byte(v);}
  canvas.width=m.width;canvas.height=m.pixels.length/m.width>=400&&config.size?config.size(m):m.height;image=null;padBits=[0,0];keyJoy=0;held.clear();
 }
 // --- the whole machine as a JSON file: model, inserted media, state, and what the page around adds
 const State=root.MDMachineState,romsOf=image0=>[image0];
 async function snapshot(){
  if(!machine)throw new Error('Stroj neběží, není co uložit');const was=running;stop();let state;const extra=config.snapshotExtra?config.snapshotExtra():undefined,media=disks.map(d=>d&&{name:d.name,data:State.to64(d.data)});
  try{state=State.save(machine,{roms:romsOf(usedRom)});}finally{if(was)run();}
  return {format:State.FORMAT,version:1,machine:config.id,title:config.title,saved:new Date().toISOString(),model:model.value,ram:+ram.value,...(card.value?{card:card.value}:{}),rate:soundRate,rom:State.hash(usedRom),media,state:await State.pack(state),...(extra?{extra}:{})};
 }
 async function restore(o){
  if(!o||o.format!==State.FORMAT||typeof o.machine!=='string')throw new Error('Tohle není snapshot stroje z MD.js');if(o.machine!==config.id)throw new Error('Snapshot patří jinému stroji: '+(o.title||o.machine));if(o.version!==1)throw new Error('Snapshot je z novější verze MD.js');
  if(![...model.options].some(q=>q.value===String(o.model))||![...ram.options].some(q=>+q.value===o.ram)||![...card.options].some(q=>q.value===String(o.card||''))||!(o.rate>=3000&&o.rate<=768000))throw new Error('Snapshot má model, který tahle stránka nezná');
  const mine=++starting,state=await State.unpack(o.state),old=[model.value,ram.value,card.value];model.value=o.model;ram.value=o.ram;card.value=o.card||'';let m,list;
  try{
   const image0=await rom();if(mine!==starting)return;if(State.hash(image0)!==o.rom)throw new Error('Snapshot vznikl s jinou ROM. Nejdřív načti stejnou ROM a zkus to znovu.');
   m=config.create({model:o.model,ram:o.ram,rom:image0,rate:o.rate,restoring:true,card:card.value});list=disks.map((_,n)=>{const d=Array.isArray(o.media)&&o.media[n];return d?{name:String(d.name).slice(0,80),data:State.from64(d.data)}:null;});list.forEach((d,n)=>{if(d)m.insert(n,d.data,d.name);});State.load(m,state,{roms:romsOf(image0)});
   stop('Načítám…');drive.silence();soundRate=o.rate;usedRom=image0;
  }catch(e){[model.value,ram.value,card.value]=old;throw e;}
  list.forEach((d,n)=>{disks[n]=d;if(drives[n])drives[n].name.textContent=d?d.name:'prázdná';});if(config.restoreExtra)config.restoreExtra(o.extra);connect(m);paint();run();say('Stav načtený, pokračuje přesně tam, kde byl uložený'+(out.on?'.':'. Zvuk zapneš tlačítkem.'));
 }
 const stateInput=make('input',{type:'file',accept:'.json,application/json',hidden:true});stateInput.addEventListener('change',async()=>{const f=stateInput.files[0];stateInput.value='';if(!f)return;try{if(f.size>67108864)throw new Error('Soubor je moc velký');let o;try{o=JSON.parse(await f.text());}catch(_){throw new Error('Soubor není platný JSON');}await restore(o);screen.focus({preventScroll:true});}catch(e){fail(e);}});
 const saveState=async()=>{const o=await snapshot(),u=root.URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'})),file='mdjs-'+config.id+'-'+o.saved.slice(0,16).replace(/[:T]/g,'-')+'.json';make('a',{href:u,download:file}).click();setTimeout(()=>root.URL.revokeObjectURL(u),1000);say('Stav uložený do '+file);};
 function paint(){
  if(!image||image.width!==machine.width||image.height!==canvas.height){image=pixels.createImageData(machine.width,canvas.height);image.view=new Uint32Array(image.data.buffer);}
  image.view.set(machine.pixels.subarray(0,image.view.length));pixels.putImageData(image,0,0);
 }
 function joysticks(){
  const list=IO.readPads(),bits=[0,0];list.forEach((p,i)=>{bits[i]=p.bits;});const names=list.map((p,i)=>'🎮 port '+(i?config.portNames[0]:config.portNames[1])+': '+p.id.replace(/\s*\(.*/,'').slice(0,28)).join(' · ')||'🎮 žádný gamepad';if(pads.textContent!==names)pads.textContent=names;
  bits[0]|=keyJoy;
  for(const i of [0,1]){const v=bits[i]<<1|(list[i]&&list[i].second?1:0);if(v!==padBits[i]){padBits[i]=v;machine.joystick(i?0:1,bits[i],!!(v&1));}}
 }
 function tick(now){
  if(!running)return;raf=root.requestAnimationFrame(tick);
  try{
   due+=Math.min(200,now-last)*(config.fps||FPS)/1000;last=now;joysticks();let n=0;
   if(out.on){if(out.queued>0.14&&due>0)due=Math.min(due,0.99);else if(out.queued<0.05&&due<1)due=1;}
   const begin=root.performance.now();
   while(due>=1&&n<8){due--;machine.runFrame();n++;const [l,r]=machine.takeAudio();if(out.on)out.push(l,r,soundRate);if(root.performance.now()-begin>45){due=0;break;}}
   if(n){frames+=n;paint();}
   if(now-shown>1000){const fps=Math.round(frames*1000/(now-shown));frames=0;shown=now;lights.textContent=(config.light?config.light(machine):'')+' '+fps+' fps'+(out.on?'':' · 🔇 zvuk zapneš tlačítkem');}
   if(machine.cpu.halted){stop('Procesor se zastavil po dvojité chybě. Zkus Reset.');}
  }catch(e){if(config.onBreak&&config.onBreak(e))return;stop();fail(e);}
 }
 function run(){if(running||!machine)return;running=true;if(config.onRun)config.onRun();due=0;last=shown=root.performance.now();frames=0;pause.textContent='⏸ Pauza';say('Běží · klikni do obrazu, '+(config.mouse?'klávesnice a myš patří stroji · Esc vrátí myš':'klávesnice patří stroji'));raf=root.requestAnimationFrame(tick);}
 function stop(text){running=false;root.cancelAnimationFrame(raf);drive.silence();pause.textContent='▶ Pokračovat';if(text)say(text);}
 // --- keyboard and mouse
 const JOY={ArrowUp:1,ArrowDown:2,ArrowLeft:4,ArrowRight:8,ControlRight:128,...config.joyKeys};
 const names=new Map(); // physical key -> what it pressed, so that the release matches
 function onKey(e,down){
  if(!machine||e.isComposing)return;const joy=keyMode.value==='joy'&&JOY[e.code];
  if(joy){keyJoy=down?keyJoy|joy:keyJoy&~joy;e.preventDefault();return;}
  if(e.code==='F11'||e.code==='F12'||(e.metaKey&&!e.code.startsWith('Meta')))return;const typed=config.symbols&&down&&!e.ctrlKey&&config.symbols[(e.key||'').toUpperCase()],k=down?(names.has(e.code)?names.get(e.code):typed===undefined||typed===false?config.keys[e.code]:typed):names.get(e.code);if(k===undefined)return;e.preventDefault();
  if(down){if(held.has(k))return;names.set(e.code,k);held.add(k);}else{names.delete(e.code);if(!held.delete(k))return;}machine.key(k,down);
 }
 screen.addEventListener('keydown',e=>onKey(e,true));screen.addEventListener('keyup',e=>onKey(e,false));
 screen.addEventListener('blur',()=>{for(const k of held)if(machine)machine.key(k,false);held.clear();names.clear();keyJoy=0;if(machine)press(0);});
 let buttons=0,moveX=0,moveY=0,touch=null;const press=b=>{buttons=b;if(config.buttons)config.buttons(machine,b);};
 const moved=(dx,dy)=>{moveX+=dx;moveY+=dy;const x=Math.trunc(moveX),y=Math.trunc(moveY);if((x||y)&&config.mouse){moveX-=x;moveY-=y;config.mouse(machine,x,y,buttons);}};
 const locked=()=>document.pointerLockElement===screen;
 screen.addEventListener('mousedown',e=>{if(!machine)return;e.preventDefault();screen.focus({preventScroll:true});if(config.mouse&&!locked()&&screen.requestPointerLock){try{const p=screen.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(_){/* bez zámku myši */}}press(buttons|(e.button===2?2:1));});
 root.addEventListener('mouseup',e=>{if(machine&&buttons)press(buttons&~(e.button===2?2:1));});screen.addEventListener('contextmenu',e=>e.preventDefault());
 screen.addEventListener('mousemove',e=>{if(!machine||!config.mouse)return;const f=locked()?0.6:canvas.width/canvas.clientWidth*0.5;moved(e.movementX*f,e.movementY*f);});
 screen.addEventListener('touchstart',e=>{const t=e.changedTouches[0];touch={x:t.clientX,y:t.clientY,at:Date.now(),far:0};if(e.touches.length===2)press(2);e.preventDefault();},{passive:false});
 screen.addEventListener('touchmove',e=>{const t=e.changedTouches[0];if(touch&&machine){const dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch.far+=Math.abs(dx)+Math.abs(dy);touch.x=t.clientX;touch.y=t.clientY;moved(dx,dy);}e.preventDefault();},{passive:false});
 screen.addEventListener('touchend',e=>{if(machine){press(0);if(touch&&touch.far<8&&Date.now()-touch.at<300){press(1);setTimeout(()=>press(0),80);}}e.preventDefault();},{passive:false});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop('Pauza, stránka je na pozadí');screen.dataset.resume='1';}else if(!document.hidden&&screen.dataset.resume){delete screen.dataset.resume;run();}});
 for(const s of [model,ram])s.addEventListener('change',()=>{memory.set(key('model'),model.value);memory.set(key('ram'),ram.value);customRom=null;if(machine)boot().catch(fail);});
 card.addEventListener('change',()=>{memory.set(key('card'),card.value);if(machine)boot().catch(fail);});
 const romInput=make('input',{type:'file',hidden:true});romInput.addEventListener('change',async()=>{const f=romInput.files[0];romInput.value='';if(!f)return;const d=new Uint8Array(await f.arrayBuffer());if(!config.romSizes.includes(d.length)){fail(new Error('Tahle ROM má nečekanou velikost'));return;}customRom=d;boot().catch(fail);});
 // --- WebMIDI, only the Atari has the ports
 const extra=[];
 if(config.midi){
  const list=make('select',{ariaLabel:'MIDI výstup',hidden:true}),connect=button('🎹 Zapnout MIDI','Připojí MIDI nástroje přes WebMIDI',async()=>{
   midiAccess=await IO.midiAccess();
   const refresh=()=>{const old=list.value;list.replaceChildren(new root.Option('MIDI výstup: žádný',''),...[...midiAccess.outputs.values()].map(o=>new root.Option('MIDI výstup: '+o.name,o.id)));list.value=old;if(!list.value)list.selectedIndex=list.options.length>1?1:0;midiOut=midiAccess.outputs.get(list.value)||null;for(const i of midiAccess.inputs.values())i.onmidimessage=e=>{if(machine&&running)machine.midi.rx.push(...e.data);};};
   midiAccess.onstatechange=refresh;refresh();list.hidden=false;connect.hidden=true;say('MIDI zapnuté: '+midiAccess.inputs.size+' vstupů, '+midiAccess.outputs.size+' výstupů');
  });
  list.addEventListener('change',()=>{midiOut=midiAccess.outputs.get(list.value)||null;});extra.push(connect,list);
 }
 host.append(
  make('div',{className:'m68-bar'},powerButton,pause,button('↻ Reset',(config.noSave?'Vypne a zapne stroj, vložený program zůstane':'Vypne a zapne stroj, diskety zůstanou'),boot),model,ram,card,...(State?[button('💾 Uložit stav','Stáhne snapshot celého stroje jako JSON, i s vloženým programem',saveState),button('📂 Načíst stav','Načte snapshot JSON a pokračuje od stejného místa',()=>stateInput.click()),stateInput]:[]),button('⛶ Celá obrazovka','Obraz přes celou obrazovku',()=>{const p=screen.requestFullscreen&&screen.requestFullscreen();screen.focus();return p;})),
  screen,make('div',{className:'m68-foot'},status,lights),
  make('div',{className:'m68-bar'},...drives.map(d=>d.box),config.demo?button(config.demoLabel||'📼 Naše demo',config.demoTitle||'Spustí naše demo MD.js ULTRA',async()=>{demoData=demoData||await IO.embedded(config.demo);insert(0,demoData.slice(),config.demoName);await out.start();powerButton.hidden=true;await boot();screen.focus({preventScroll:true});}):'',...(config.programs||[]).map(p=>button(p.label,p.title,async()=>{if(p.joystick)keyMode.value='joy';if(p.ram)ram.value=p.ram;if(p.card!==undefined){plugCard(p.card);stop();machine=null;}insert(0,(await IO.embedded(p.data)).slice(),p.name);await out.start();powerButton.hidden=true;await boot();screen.focus({preventScroll:true});}))),
  make('div',{className:'m68-bar'},slider('🔊 Hlasitost','volume',memory.get(key('volume'),80),v=>out.setVolume(v)),config.quiet?'':slider('💾 Zvuk disketovky','drive',memory.get(key('drive'),50),v=>drive.setVolume(v)),keyMode,pads,...extra,config.noRom?'':button(config.romLabel,'Použije vlastní ROM jen v této stránce',()=>romInput.click()),romInput));
 const api={snapshot,restore,focus:()=>screen.focus({preventScroll:true}),disk:n=>disks[n]&&disks[n].data,async power(){await out.start().catch(()=>{});powerButton.hidden=true;await boot();},get machine(){return machine;},out,drive,boot,run,stop,insert,get running(){return running;}};
 boot().catch(fail);return api;
}
root.MDMachinePage=machinePage;
})(window);
