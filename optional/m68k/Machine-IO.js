/* MD.js Ultra: browser side shared by the Atari ST/STE and Amiga pages: picture, sound, floppy drive noises,
 * keyboard maps, mouse, Gamepad API joysticks, WebMIDI and disk image files. Original code, GPL-3.0-only. No dependencies.
 */
(function(root){'use strict';
const letters=(text,first,map={})=>{[...text].forEach((c,i)=>map[(c>='0'&&c<='9'?'Digit':'Key')+c]=first+i);return map;};
const AMIGA_KEYS=Object.assign({Backquote:0,Minus:0x0b,Equal:0x0c,Backslash:0x0d,Numpad0:0x0f,BracketLeft:0x1a,BracketRight:0x1b,Numpad1:0x1d,Numpad2:0x1e,Numpad3:0x1f,Semicolon:0x29,Quote:0x2a,Numpad4:0x2d,Numpad5:0x2e,Numpad6:0x2f,IntlBackslash:0x30,Comma:0x38,Period:0x39,Slash:0x3a,NumpadDecimal:0x3c,Numpad7:0x3d,Numpad8:0x3e,Numpad9:0x3f,Space:0x40,Backspace:0x41,Tab:0x42,NumpadEnter:0x43,Enter:0x44,Escape:0x45,Delete:0x46,NumpadSubtract:0x4a,ArrowUp:0x4c,ArrowDown:0x4d,ArrowRight:0x4e,ArrowLeft:0x4f,NumpadDivide:0x5c,NumpadMultiply:0x5d,NumpadAdd:0x5e,Insert:0x5f,ShiftLeft:0x60,ShiftRight:0x61,CapsLock:0x62,ControlLeft:0x63,AltLeft:0x64,AltRight:0x65,MetaLeft:0x66,MetaRight:0x67,ControlRight:0x67},
 letters('1234567890',1),letters('QWERTYUIOP',0x10),letters('ASDFGHJKL',0x20),letters('ZXCVBNM',0x31));
const ATARI_KEYS=Object.assign({Escape:1,Minus:0x0c,Equal:0x0d,Backspace:0x0e,Tab:0x0f,BracketLeft:0x1a,BracketRight:0x1b,Enter:0x1c,ControlLeft:0x1d,ControlRight:0x1d,Semicolon:0x27,Quote:0x28,Backquote:0x29,ShiftLeft:0x2a,Backslash:0x2b,Comma:0x33,Period:0x34,Slash:0x35,ShiftRight:0x36,AltLeft:0x38,AltRight:0x38,Space:0x39,CapsLock:0x3a,Home:0x47,ArrowUp:0x48,NumpadSubtract:0x4a,ArrowLeft:0x4b,ArrowRight:0x4d,NumpadAdd:0x4e,ArrowDown:0x50,Insert:0x52,Delete:0x53,IntlBackslash:0x60,End:0x61,PageUp:0x62,NumpadDivide:0x65,NumpadMultiply:0x66,Numpad7:0x67,Numpad8:0x68,Numpad9:0x69,Numpad4:0x6a,Numpad5:0x6b,Numpad6:0x6c,Numpad1:0x6d,Numpad2:0x6e,Numpad3:0x6f,Numpad0:0x70,NumpadDecimal:0x71,NumpadEnter:0x72},
 letters('1234567890',2),letters('QWERTYUIOP',0x10),letters('ASDFGHJKL',0x1e),letters('ZXCVBNM',0x2c));
for(let i=0;i<10;i++){AMIGA_KEYS['F'+(i+1)]=0x50+i;ATARI_KEYS['F'+(i+1)]=0x3b+i;}

// --- files: gzip, zip with one disk, MSA, plain images
async function inflate(bytes,format){return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format))).arrayBuffer());}
function fromBase64(text){const s=root.atob(text),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b;}
const embedded=text=>inflate(fromBase64(text),'gzip');
async function unzip(b,wanted){
 const v=new DataView(b.buffer,b.byteOffset,b.length);let e=b.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('Poškozený ZIP');
 let p=v.getUint32(e+16,true);
 for(let i=v.getUint16(e+10,true);i>0;i--){
  const method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),full=v.getUint32(p+24,true),n=v.getUint16(p+28,true),name=new TextDecoder().decode(b.subarray(p+46,p+46+n)),at=v.getUint32(p+42,true);
  if(wanted.test(name)){if(full>8388608)throw new Error('Soubor v ZIPu je moc velký');const s=at+30+v.getUint16(at+26,true)+v.getUint16(at+28,true),d=b.subarray(s,s+size);return {name,data:method===8?await inflate(d,'deflate-raw'):d.slice()};}
  p+=46+n+v.getUint16(p+30,true)+v.getUint16(p+32,true);
 }
 throw new Error('V ZIPu není žádný soubor, který by tenhle stroj uměl');
}
function decodeMSA(b){
 const w=o=>b[o]<<8|b[o+1];if(w(0)!==0x0e0f)return b;const spt=w(2),sides=w(4)+1,first=w(6),last=w(8),size=spt*512;if(spt>11||sides>2||last>85||first>last)throw new Error('Poškozený MSA');
 const out=new Uint8Array((last+1)*sides*size);let p=10;
 for(let t=first*sides;t<(last+1)*sides;t++){const n=w(p);p+=2;let o=t*size;const end=p+n,stop=o+size;if(n===size){out.set(b.subarray(p,end),o);}else for(let q=p;q<end&&o<stop;){if(b[q]===0xe5){out.fill(b[q+1],o,Math.min(stop,o+w(q+2)));o+=w(q+2);q+=4;}else out[o++]=b[q++];}p=end;}
 return out;
}
async function readDisk(file,wanted){
 let data=new Uint8Array(await file.arrayBuffer()),name=file.name;if(data.length>16777216)throw new Error('Soubor je moc velký');
 if(data[0]===0x1f&&data[1]===0x8b){data=await inflate(data,'gzip');name=name.replace(/\.gz$|z$/i,'');}
 else if(data[0]===0x50&&data[1]===0x4b){const z=await unzip(data,wanted);data=z.data;name=z.name.split('/').pop();}
 return {name,data:decodeMSA(data)};
}
// --- sound output, about 80 ms ahead of the clock
class AudioOut{
 constructor(){this.ctx=null;this.next=0;this.volume=0.8;}
 async start(){
  if(!this.ctx){const A=root.AudioContext||root.webkitAudioContext;if(!A)throw new Error('Prohlížeč neumí Web Audio');try{this.ctx=new A({sampleRate:44100});}catch(_){this.ctx=new A();}this.gain=this.ctx.createGain();this.gain.gain.value=this.volume;this.gain.connect(this.ctx.destination);}
  await this.ctx.resume();
 }
 get on(){return !!this.ctx&&this.ctx.state==='running';}
 get queued(){return this.on?Math.max(0,this.next-this.ctx.currentTime):0;}
 setVolume(v){this.volume=v;if(this.gain)this.gain.gain.value=v;}
 push(l,r,rate=this.ctx?this.ctx.sampleRate:44100){
  if(!this.on||!l.length)return;const b=this.ctx.createBuffer(2,l.length,rate);b.getChannelData(0).set(l);b.getChannelData(1).set(r);
  const s=this.ctx.createBufferSource();s.buffer=b;s.connect(this.gain);if(this.next<this.ctx.currentTime+0.005)this.next=this.ctx.currentTime+0.04;s.start(this.next);this.next+=b.duration;
 }
}
// --- floppy drive noises, synthesised: spindle, head steps, disk clunks
class FloppySound{
 constructor(out){this.out=out;this.volume=0.5;this.motors=[null,null];this.last=0;}
 setVolume(v){this.volume=v;if(this.gain)this.gain.gain.value=v;}
 ready(){
  if(!this.out.on)return false;if(this.gain)return true;const c=this.out.ctx;this.gain=c.createGain();this.gain.gain.value=this.volume;this.gain.connect(c.destination);
  this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);const d=this.noise.getChannelData(0);let seed=1;for(let i=0;i<d.length;i++){seed=seed*16807%2147483647;d[i]=seed/1073741823.5-1;}
  // one turn of the disk: soft hiss with two rubbing spots, plus the hum of the motor
  const n=Math.round(c.sampleRate/5);this.turn=c.createBuffer(1,n,c.sampleRate);const t=this.turn.getChannelData(0);let low=0;
  for(let i=0;i<n;i++){const a=i/n*2*Math.PI;low+=(d[i]-low)*0.12;t[i]=low*(0.16+0.10*Math.pow(Math.max(0,Math.sin(a)),6)+0.05*Math.pow(Math.max(0,Math.sin(a+2.1)),10))+0.012*Math.sin(a*30)+0.006*Math.sin(a*61);}
  return true;
 }
 click(at,freq,length,level,tone){
  const c=this.out.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=1.4;
  g.gain.setValueAtTime(level,at);g.gain.exponentialRampToValueAtTime(0.0008,at+length);s.connect(f);f.connect(g);g.connect(this.gain);s.start(at,(this.last=(this.last+0.137)%0.8),length);
  const o=c.createOscillator(),h=c.createGain();o.type='triangle';o.frequency.setValueAtTime(tone,at);o.frequency.exponentialRampToValueAtTime(tone*0.6,at+length);h.gain.setValueAtTime(level*0.5,at);h.gain.exponentialRampToValueAtTime(0.0008,at+length);o.connect(h);h.connect(this.gain);o.start(at);o.stop(at+length);
 }
 event(type,drive,cyl=0,stuck=false,delay=0){
  if(!this.volume||!this.ready())return;const c=this.out.ctx,now=c.currentTime+0.01+delay,m=this.motors;
  if(type==='step'){this.click(now,stuck?900:1500+(cyl%4)*160,stuck?0.05:0.022,stuck?0.9:0.55,stuck?95:170);}
  else if(type==='motor-on'){if(m[drive])return;const s=c.createBufferSource(),g=c.createGain();s.buffer=this.turn;s.loop=true;s.playbackRate.setValueAtTime(0.35,now);s.playbackRate.linearRampToValueAtTime(1,now+0.35);g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(1,now+0.3);s.connect(g);g.connect(this.gain);s.start(now);m[drive]={s,g};}
  else if(type==='motor-off'){const x=m[drive];m[drive]=null;if(x){x.s.playbackRate.cancelScheduledValues(now);x.s.playbackRate.setValueAtTime(1,now);x.s.playbackRate.linearRampToValueAtTime(0.3,now+0.5);x.g.gain.cancelScheduledValues(now);x.g.gain.setValueAtTime(1,now);x.g.gain.linearRampToValueAtTime(0,now+0.5);x.s.stop(now+0.55);}}
  else if(type==='insert'){this.click(now,500,0.06,0.9,120);this.click(now+0.12,1100,0.05,1,85);}
  else if(type==='eject'){this.click(now,1300,0.04,0.9,140);this.click(now+0.09,600,0.08,0.7,90);}
 }
 silence(){for(const d of [0,1])if(this.motors[d]){this.motors[d].s.stop();this.motors[d]=null;}}
}
// --- joysticks: bits 1 up, 2 down, 4 left, 8 right, 128 fire; second button separately
// In index-ultra.html the page lives in a frame that may not be allowed to use gamepads or MIDI (file://),
// so the outer window is asked too. A refusal must never stop the machine.
const hosts=()=>{const list=[root];try{if(root.parent&&root.parent!==root&&root.parent.navigator)list.push(root.parent);}catch(_){/* jiný původ */}return list;};
let padHost=null;
function padList(){
 for(const h of padHost?[padHost]:hosts())try{if(!h.navigator.getGamepads)continue;const l=[...h.navigator.getGamepads()];padHost=h;return l;}catch(_){padHost=null;}
 return [];
}
async function midiAccess(){
 let error=null;for(const h of hosts())if(h.navigator.requestMIDIAccess)try{return await h.navigator.requestMIDIAccess({sysex:false});}catch(e){error=e;}
 throw error?new Error('Prohlížeč MIDI nepovolil: '+error.message):new Error('Tenhle prohlížeč WebMIDI nemá (umí ho Chrome, Edge a Firefox)');
}
function readPads(){
 const list=padList().filter(p=>p&&p.connected);
 return list.slice(0,2).map(p=>{const b=i=>p.buttons[i]&&p.buttons[i].pressed,x=p.axes[0]||0,y=p.axes[1]||0;
  return {id:p.id,bits:(y<-0.45||b(12)?1:0)|(y>0.45||b(13)?2:0)|(x<-0.45||b(14)?4:0)|(x>0.45||b(15)?8:0)|(b(0)||b(2)||b(5)||b(7)?128:0),second:!!(b(1)||b(3))};});
}
// --- MIDI bytes from the ACIA <-> whole WebMIDI messages
class MidiPort{
 constructor(send){this.send=send;this.status=0;this.data=[];this.sysex=false;}
 byte(v){
  if(v>=0xf8){this.send([v]);return;}
  if(v===0xf0){this.sysex=true;return;}if(this.sysex){if(v&0x80)this.sysex=false;if(v===0xf7||!(v&0x80))return;}
  if(v&0x80){this.status=v;this.data=[];if(v===0xf6)this.send([v]);return;}
  if(!this.status||this.status===0xf6)return;this.data.push(v);
  const need=this.status<0xc0||this.status>=0xe0&&this.status<0xf0||this.status===0xf2?2:1;
  if(this.data.length===need){this.send([this.status,...this.data]);this.data=[];if(this.status>=0xf0)this.status=0;}
 }
}
const api={AMIGA_KEYS,ATARI_KEYS,embedded,readDisk,decodeMSA,unzip,AudioOut,FloppySound,readPads,midiAccess,MidiPort};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDMachineIO=api;
})(typeof window!=='undefined'?window:globalThis);
