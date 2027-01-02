/* MD.js Ultra: G3P, a made-up graphics coprocessor: PICO V1 for 8-bit computers, V2 for the Amiga 500 and V2 Lite for the Atari 7800 Dream, ABI 0.3 (see SPEC.md). It draws into its own memory and hands
 * the finished picture to the video chip of the host in the host's own format. Integer mathematics only, so that the same command streams can
 * later check a hardware version byte by byte. Commands take effect at once, the time they need is counted in clocks of the card. GPL-3.0-only. */
(function(root){'use strict';
const HOSTS=(typeof module!=='undefined'&&module.exports?require('./G3P-Hosts.js'):root.MDG3PHosts).HOSTS;
const CLOCK=25000000,CANVAS=0,PACKET=257;
/* V1: 96 KB. V2: 256 KB, a low resolution leaves more of it for pictures. */
const V1={size:0x18000,stage:0x4000,bank:0x2000,pool:0x8000,poolSize:0xf000,fifo:0x17000,fifoSize:0x1000,materials:256,assets:64},V1ONE={...V1,pool:0x6000,poolSize:0x11000}; // only ANTIC reads the picture from the card, elsewhere the second bank is free
const V2={size:0x40000,stage:0xa000,bank:0,pool:0x14000,poolSize:0x24000,fifo:0x38000,fifoSize:0x4000,materials:256,assets:64},V2HIGH={...V2,stage:0x14000,pool:0x28000,poolSize:0x10000};
/* V2 Lite: 128 KB for the Atari 7800 Dream, two pictures of 16 KB that MARIA reads straight from the card */
const LITE={size:0x20000,stage:0x4000,bank:0x4000,pool:0xc000,poolSize:0x12000,fifo:0x1e000,fifoSize:0x2000,materials:256,assets:64};
/* V2 Lite for the Atari ST: one picture of 320 x 160 ready for the processor */
const LITE_ST={...LITE,stage:0x6400,bank:0,pool:0xc800,poolSize:0x12800,fifo:0x1f000,fifoSize:0x1000};
const ERROR={OPCODE:1,LENGTH:2,PARAMETER:3,ASSET:4,POOL:5,OVERFLOW:6,PROFILE:7};
const S={READY:1,BUSY:2,DONE:4,STAGED:8,ERROR:128},C={RESET:1,ACK:2,COMMIT:4,HOLD:8,FREE:16,MAP:32,UNMAP:64,BURST:128};
/* opcode: length of its data, -1 = checked by the command */
const LENGTH={1:1,2:6,3:9,4:7,5:7,6:13,7:5,8:-1,9:6,10:10,11:14,12:0,13:11,15:0,0x20:4,0x21:8,0x22:19,0x23:24,0x24:14,0x25:14,0x26:5,0x27:4,0x28:22,0x29:24};
/* 0, 1, 3, 6 ... mod 256 visits every value once, the table is easy to make in any language */
const HASH=Uint8Array.from({length:256},(_,i)=>i*(i+1)/2&255^0xa5);
const hash=(x,y,seed)=>HASH[HASH[HASH[seed^x&255]^y&255]^(x>>8)+(y>>8)&255];
const sat=v=>v<-32768?-32768:v>32767?32767:v;
const STATE=['profile','front','mapped','last','gate','head','count','code','budget','converting','staged','done','hold','dmaLeft','dmaAt','poolAt','target','staging','cx','cy','focal','near','burst','skip','serial','toA','atA','toB','atB'];
/* what a state from an older version does not know */
const NEWER={burst:false,skip:0,serial:0,toA:-1,atA:0,toB:-1,atB:0};
class G3P{
 constructor({host,hostClock,clock=CLOCK}){
  if(!HOSTS[host])throw new Error('G3P nezná hostitele '+host);this.host=host;this.ratio=clock/hostClock;this.v2=!!HOSTS[host].v2;this.lite=!!HOSTS[host].lite;this.words=this.v2&&!HOSTS[host].bytes;this.L=host==='st'?LITE_ST:this.lite?LITE:this.v2?V2:HOSTS[host].scanout?V1:V1ONE;this.sram=new Uint8Array(this.L.size);this.materials=new Uint8Array(this.L.materials*5);this.view=new Int16Array(12);this.matrix=new Int16Array(12);this.fresh=new Uint8Array(5120);this.older=new Uint8Array(5120);this.stats={clocks:0,frames:0,bytes:0};this.last=0;if(HOSTS[host].tables)this.tables=HOSTS[host].tables();this.power();
 }
 get profiles(){return HOSTS[this.host].profiles;}
 power(){this.gate=0;this.sram.fill(0);this.front=0;this.mapped=false;this.last=0;this.reset();}
 reset(){ // the picture memory of the host and the window of the cartridge stay as they are
  this.head=this.count=0;this.code=0;this.budget=0;this.converting=this.staged=this.done=this.hold=this.burst=false;this.skip=this.serial=this.atA=this.atB=0;this.dmaLeft=0;this.dmaAt=0;this.materials.fill(0);this.freeAssets();this.reset3();/* the profile of a PC is the screen in it, the program does not change it */this.select(HOSTS[this.host].auto&&this.profile?this.profile:+Object.keys(this.profiles)[0]);
 }
 freeAssets(){this.assets=new Array(this.L.assets).fill(null);this.poolAt=0;}
 select(id){this.profile=id;const p=this.profiles[id];if(this.v2&&!this.lite){const l=p.width>320?V2HIGH:V2;if(l!==this.L){this.L=l;this.freeAssets();}}this.width=p.width;this.height=p.height;this.stride=p.width>>1;this.out=p.bytes;this.toA=this.toB=-1;this.seen=null;}
 fail(code){if(!this.code)this.code=code;this.head=this.count=0;this.converting=this.staged=false;this.budget=0;}
 // --- time and the bus
 sync(now){const t=now-this.last;this.last=now;if(t>0)this.run(t*this.ratio);}
 get active(){return this.count>1||this.converting||this.budget<0;} // something may finish by itself
 run(clocks){
  this.budget+=clocks;
  while(this.budget>=0){
   if(this.converting){this.converting=false;this.stats.frames++;if(HOSTS[this.host].scanout){this.staged=this.done=true;}else if(this.hold)this.staged=true;else this.transfer();}
   if(this.code||this.count<2)break;const op=this.peek(0),n=this.peek(1),want=LENGTH[op];
   if(want===undefined){this.fail(ERROR.OPCODE);break;}if(want>=0?n!==want:n<4){this.fail(ERROR.LENGTH);break;}if(this.count<n+2)break;
   if(op===15&&(this.staged||this.dmaLeft)){this.budget=0;return;} // one finished frame waits, the next one stands in the queue
   const cost=2+n+this.execute(op,n);if(this.code)break;this.head=this.head+n+2&this.L.fifoSize-1;this.count-=n+2;this.budget-=cost;this.stats.clocks+=cost;
  }
  if(this.budget>0)this.budget=0;
 }
 /* BURST: while a picture is converted, the card marks what is not the same as in the picture before; one bit for a byte, for V2 for a word. The host has a
  * buffer that is one or two pictures old, so it gets only what one or two sets of marks show. Any other buffer gets the whole picture. */
 marks(old){const now=this.L.stage,s=this.words?1:0,m=this.older;this.older=this.fresh;this.fresh=m;m.fill(0);for(let i=0;i<old.length;i++)if(old[i]!==this.sram[now+i])m[i>>s>>3]|=1<<(i>>s&7);}
 marked(o){o>>=this.words?1:0;const a=o>>3,v=this.skip===2?this.fresh[a]|this.older[a]:this.fresh[a];return v>>(o&7)&1;}
 transfer(){
  if(this.profiles[this.profile].byte)return this.transferPC();
  this.done=false;this.dmaLeft=this.out;this.dmaAt=0;this.skip=0;const to=this.v2?this.staging:HOSTS[this.host].base;
  if(this.burst){const age=to===this.toA?this.serial-this.atA:to===this.toB?this.serial-this.atB:9;if(age===1||age===2){this.skip=age;let n=0;for(let i=0;i<5120;i++){let v=age===2?this.fresh[i]|this.older[i]:this.fresh[i];while(v){n++;v&=v-1;}}this.dmaLeft=this.words?n*2:n;if(!n)this.done=true;}
   if(to===this.toA)this.atA=this.serial;else if(to===this.toB)this.atB=this.serial;else{this.toB=this.toA;this.atB=this.atA;this.toA=to;this.atA=this.serial;}}
 }
 /* one page only: VGA gets the run of lines that differ from the picture before, the other screens get all */
 transferPC(){
  const p=this.profiles[this.profile],s=this.L.stage;let first=0,last=199;
  if(p.band&&this.seen){const m=this.sram,o=this.seen,same=y=>{for(let i=y*80;i<y*80+80;i++)if(m[s+i]!==o[i])return false;return true;};while(first<200&&same(first))first++;while(last>first&&same(last))last--;}
  if(p.band)this.seen=this.sram.slice(s,s+16000);this.done=false;
  if(first>=200){this.dmaAt=0;this.dmaLeft=0;this.done=true;return;}this.dmaAt=p.band?first*320:0;this.dmaLeft=p.band?(last-first+1)*320:p.bytes;
 }
 /* the host moves one byte in one of its bus cycles: value here, address in dmaTo */
 dmaByte(){const P=this.profiles[this.profile];if(P.byte){const o=this.dmaAt++;this.dmaTo=o;if(!--this.dmaLeft)this.done=true;this.stats.bytes++;return P.byte(this.sram,this.L.stage,o,this.tables);}if(this.skip)while(this.dmaAt<this.out&&!this.marked(HOSTS[this.host].order(this.dmaAt,this.profile)))this.dmaAt++;const o=HOSTS[this.host].order(this.dmaAt++,this.profile);this.dmaTo=(this.v2?this.staging:HOSTS[this.host].base)+o;if(!--this.dmaLeft)this.done=true;this.stats.bytes++;return this.sram[this.L.stage+o];}
 window(a){return this.sram[this.L.stage+(this.front?this.L.bank:0)|a&this.L.bank-1];}
 // --- registers
 read(r){
  switch(r&7){
   case 0:return (!this.code&&this.L.fifoSize-this.count>=PACKET?S.READY:0)|(this.count||this.converting||this.budget<0||this.dmaLeft?S.BUSY:0)|(this.done?S.DONE:0)|(this.staged?S.STAGED:0)|(this.code?S.ERROR:0);
   case 3:return this.profile;case 4:return 0x50;case 5:return 3;case 6:return this.code;case 7:return 3|(HOSTS[this.host].scanout?4:0)|(this.lite?8:0)|(this.v2&&!this.lite?16:0);
  }return 0xff;
 }
 write(r,v){
  switch(r&7){
   case 1:if(this.code)return;if(this.count===this.L.fifoSize){this.fail(ERROR.OVERFLOW);return;}this.sram[this.L.fifo+(this.head+this.count&this.L.fifoSize-1)]=v;this.count++;return;
   case 2:if(v&C.RESET)this.reset();if(v&C.ACK)this.done=false;if(v&C.HOLD)this.hold=true;if(v&C.FREE)this.hold=false;if(v&C.MAP)this.mapped=!!HOSTS[this.host].scanout;if(v&C.UNMAP)this.mapped=false;if(v&C.BURST&&!(v&C.RESET)&&!this.burst&&!HOSTS[this.host].scanout){this.burst=true;this.toA=this.toB=-1;}
    if(v&C.COMMIT&&this.staged){this.staged=false;if(HOSTS[this.host].scanout)this.front^=1;else this.transfer();}return;
   case 3:if(this.code)return;if(!this.profiles[v]||this.read(0)&S.BUSY||this.staged){this.fail(ERROR.PROFILE);return;}this.select(v);
  }
 }
 peek(i){return this.sram[this.L.fifo+(this.head+i&this.L.fifoSize-1)];}
 // --- commands: return the clocks they need beyond reading the packet
 execute(op,n,from=-1){ // from: a packet inside an asset, played by CALL
  const b=from<0?i=>this.peek(2+i):i=>this.sram[from+2+i],u=i=>b(i)|b(i+1)<<8,s=i=>u(i)<<16>>16;
  const MATERIALS=this.L.materials,bad=code=>{this.fail(code);return 0;},mat=i=>b(i)<MATERIALS,key=i=>b(i)<16||b(i)===255;
  switch(op){
   case 1:{const c=b(0);if(c>15)return bad(ERROR.PARAMETER);const size=this.stride*this.height;this.sram.fill(c*17,CANVAS,CANVAS+size);return size>>1;}
   case 2:{const id=b(0),scale=b(4);if(id>=MATERIALS||b(1)>5||b(2)>15||b(3)>15||scale<1||scale>32)return bad(ERROR.PARAMETER);for(let i=0;i<5;i++)this.materials[id*5+i]=b(1+i);return 0;}
   case 3:if(!mat(8))return bad(ERROR.PARAMETER);return this.fill(s(0),s(2),s(0)+u(4),s(2)+u(6),b(8),s(0),s(2));
   case 4:if(!mat(6))return bad(ERROR.PARAMETER);return this.fill(s(0),s(2),s(0)+1,s(4),b(6),0,0);
   case 5:if(!mat(6))return bad(ERROR.PARAMETER);return this.fill(s(2),s(0),s(4),s(0)+1,b(6),0,0);
   case 6:if(!mat(12))return bad(ERROR.PARAMETER);return this.triangle(s(0),s(2),s(4),s(6),s(8),s(10),b(12));
   case 7:return this.define(b(0),u(1),u(3));
   case 8:{const a=this.assets[b(0)],at=u(1);if(!a||at+n-3>a.size)return bad(ERROR.ASSET);for(let i=3;i<n;i++)this.sram[a.at+at+i-3]=b(i);return n-3;}
   case 9:{const a=this.assets[b(0)];if(!a)return bad(ERROR.ASSET);if(!key(5))return bad(ERROR.PARAMETER);return this.copy(a,s(1),s(3),a.w,a.h,b(5),i=>i,i=>i);}
   case 10:{const a=this.assets[b(0)],w=u(5),h=u(7);if(!a)return bad(ERROR.ASSET);if(!key(9))return bad(ERROR.PARAMETER);return this.copy(a,s(1),s(3),w,h,b(9),i=>Math.floor(i*a.w/w),i=>Math.floor(i*a.h/h));}
   case 11:{const a=this.assets[b(0)],sx=s(9),sy=s(11),m=(v,k)=>(v%k+k)%k;if(!a)return bad(ERROR.ASSET);if(!key(13))return bad(ERROR.PARAMETER);return this.copy(a,s(1),s(3),u(5),u(7),b(13),i=>m(i+sx,a.w),i=>m(i+sy,a.h));}
   case 12:this.freeAssets();return 0;
   case 13:if(!mat(7))return bad(ERROR.PARAMETER);return this.wall(s(0),s(2),s(4),b(6),b(7),b(8),u(9));
   case 15:if(HOSTS[this.host].scanout)this.done=false;this.converting=true;if(this.v2&&!HOSTS[this.host].scanout&&!HOSTS[this.host].auto){const ok=HOSTS[this.host].targets;if(!this.target||ok&&!ok.includes(this.target)){return bad(ERROR.PARAMETER);}this.staging=this.target;}this.serial=this.serial+1&0xffffff;{const old=this.burst&&this.sram.slice(this.L.stage,this.L.stage+this.out),cost=this.profiles[this.profile].pack(this.sram,CANVAS,this.L.stage+(HOSTS[this.host].scanout&&!this.front?this.L.bank:0),this.profiles[this.profile]);if(old)this.marks(old);return cost;}
   default:return this.execute3(op,b,u,s,bad,mat,key);
  }
 }
 define(id,w,h){
  const size=(w+1>>1)*h,old=this.assets[id];if(id>=this.L.assets||!w||!h){this.fail(ERROR.PARAMETER);return 0;}if(old){if(old.size!==size){this.fail(ERROR.ASSET);return 0;}old.w=w;old.h=h;return 0;}
  if(this.poolAt+size>this.L.poolSize){this.fail(ERROR.POOL);return 0;}this.assets[id]={at:this.L.pool+this.poolAt,w,h,size};this.poolAt+=size;return 0;
 }
 // --- pixels
 put(x,y,c){const a=CANVAS+y*this.stride+(x>>1);this.sram[a]=x&1?this.sram[a]&0xf0|c:this.sram[a]&15|c<<4;}
 colour(m,x,y){ // x, y are never negative
  const k=this.materials[m],c0=this.materials[m+1],c1=this.materials[m+2],s=this.materials[m+3],seed=this.materials[m+4],q=v=>Math.floor(v/s);let on;
  switch(k){
   case 1:on=q(x)+q(y)&1;break;case 2:on=hash(q(x),q(y),seed)<64;break;case 3:on=((seed&3)===0?q(y):(seed&3)===1?q(x):(seed&3)===2?q(x+y):q(x+1024-y))&1;break;
   case 4:on=x%s===0||y%s===0;break;case 5:on=y%s===0||(x+(q(y)&1)*s)%(2*s)===0;break;default:on=false;
  }return on?c1:c0;
 }
 fill(x0,y0,x1,y1,material,ox,oy){
  const l=Math.max(0,x0),r=Math.min(this.width,x1),t=Math.max(0,y0),e=Math.min(this.height,y1),m=material*5;if(l>=r||t>=e)return 4;
  if(!this.materials[m]){const c=this.materials[m+1];for(let y=t;y<e;y++){let x=l;if(x&1)this.put(x++,y,c);const z=r&~1;if(z>x)this.sram.fill(c*17,CANVAS+y*this.stride+(x>>1),CANVAS+y*this.stride+(z>>1));if(r&1&&r>x)this.put(r-1,y,c);}}
  else for(let y=t;y<e;y++)for(let x=l;x<r;x++)this.put(x,y,this.colour(m,x-ox,y-oy));
  return 4+(e-t)*(3+r-l);
 }
 /* Corners lie between the pixels, a pixel belongs to the triangle when its middle does; a middle right on an edge belongs to the one on the right. */
 triangle(ax,ay,bx,by,cx,cy,material){
  const edges=[[ax,ay,bx,by],[bx,by,cx,cy],[cx,cy,ax,ay]].filter(e=>e[1]!==e[3]).map(e=>e[1]<e[3]?e:[e[2],e[3],e[0],e[1]]),m=material*5;let cost=60;
  for(let y=Math.max(0,Math.min(ay,by,cy)),z=Math.min(this.height,Math.max(ay,by,cy));y<z;y++){
   let l=Infinity,r=-Infinity;for(const [x0,y0,x1,y1] of edges)if(y>=y0&&y<y1){const d=y1-y0,x=x0+Math.ceil(((x1-x0)*(2*(y-y0)+1)-d)/(2*d));l=Math.min(l,x);r=Math.max(r,x);}
   l=Math.max(0,l);r=Math.min(this.width,r);for(let x=l;x<r;x++)this.put(x,y,this.colour(m,x,y));cost+=3+Math.max(0,r-l);
  }return cost;
 }
 copy(a,x,y,w,h,key,fx,fy){
  const l=Math.max(0,x),r=Math.min(this.width,x+w),t=Math.max(0,y),e=Math.min(this.height,y+h),stride=a.w+1>>1;if(l>=r||t>=e)return 8;
  for(let j=t;j<e;j++){const line=a.at+fy(j-y)*stride;for(let i=l;i<r;i++){const sx=fx(i-x),v=this.sram[line+(sx>>1)],c=sx&1?v&15:v>>4;if(c!==key)this.put(i,j,c);}}
  return 8+(e-t)*(4+(r-l)*1.5);
 }
 /* a column of a wall: the pattern starts at its top, u is the place on the wall, dv the step of the pattern in 1/256 */
 wall(x,y0,y1,w,material,u,dv){
  const l=Math.max(0,x),r=Math.min(this.width,x+w),t=Math.max(0,y0),e=Math.min(this.height,y1),m=material*5;if(l>=r||t>=e)return 4;let v=(t-y0)*dv;
  for(let y=t;y<e;y++,v+=dv){const c=this.colour(m,u,v>>8);for(let i=l;i<r;i++)this.put(i,y,c);}return 8+(e-t)*(2+r-l);
 }
 /* everything as plain values, for snapshots of pages that have their own format */
 state(){const s={};for(const k of STATE)s[k]=this[k];return {...s,assets:this.assets.map(a=>a&&{...a}),materials:[...this.materials],view:[...this.view],matrix:[...this.matrix],light:[...this.light],fresh:[...this.fresh],older:[...this.older],sram:this.sram.slice()};}
 restore(s){
  if(s&&typeof s==='object')s={...NEWER,fresh:new Array(5120).fill(0),older:new Array(5120).fill(0),...s};
  if(!s||!this.profiles[s.profile]||!(s.sram instanceof Uint8Array)||s.sram.length!==V1.size||[s.view,s.matrix].some(m=>!Array.isArray(m)||m.length!==12||!m.every(Number.isInteger))||!Array.isArray(s.light)||s.light.length!==4||!s.light.every(Number.isInteger)||!Array.isArray(s.assets)||s.assets.length!==V1.assets||!Array.isArray(s.materials)||s.materials.length!==V1.materials*5||STATE.some(k=>typeof s[k]!==typeof this[k]||typeof s[k]==='number'&&!Number.isFinite(s[k])))throw new Error('Poškozený stav karty G3P');
  const n=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;if(!n(s.head,V1.fifoSize-1)||!n(s.count,V1.fifoSize)||!n(s.dmaLeft,8192)||!n(s.dmaAt,8192)||!n(s.poolAt,this.L.poolSize)||!s.assets.every(a=>a===null||n(a.at,V1.fifo)&&a.at>=this.L.pool&&n(a.w,65535)&&n(a.h,65535)&&a.size===(a.w+1>>1)*a.h&&a.at+a.size<=V1.fifo))throw new Error('Poškozený stav karty G3P');
  this.select(s.profile);for(const k of STATE)this[k]=s[k];this.assets=s.assets.map(a=>a&&{...a});this.materials.set(s.materials);this.view.set(s.view);this.matrix.set(s.matrix);this.light=[...s.light];this.sram.set(s.sram);
  if([s.fresh,s.older].some(m=>!Array.isArray(m)||m.length!==5120))throw new Error('Poškozený stav karty G3P');this.fresh.set(s.fresh);this.older.set(s.older);
 }
 // --- space, light, stored lists of commands, textured spans
 reset3(){this.target=this.staging=0;this.cx=160;this.cy=128;this.focal=256;this.near=128;this.light=[0,0,0,7];for(const m of [this.view,this.matrix]){m.fill(0);m[0]=m[5]=m[10]=256;}}
 execute3(op,b,u,s,bad,mat,key){
  const c8=i=>b(i)<<24>>24;
  switch(op){
   case 0x20:{const a=u(0)+u(2)*65536;if(a&1||!a||a>=0x1000000)return bad(ERROR.PARAMETER);this.target=a;return 0;}
   case 0x21:if(!u(6))return bad(ERROR.PARAMETER);this.cx=s(0);this.cy=s(2);this.focal=u(4);this.near=u(6);return 0;
   case 0x22:if(!mat(18))return bad(ERROR.PARAMETER);return this.space([0,6,12].map(i=>[s(i),s(i+2),s(i+4)]),b(18),null);
   case 0x23:{const v=this.view,m=this.matrix;for(let r=0;r<12;r+=4)for(let c=0;c<4;c++){let q=0;for(let k=0;k<3;k++)q+=v[r+k]*s((k*4+c)*2);m[r+c]=sat((q>>8)+(c===3?v[r+3]:0));}return 40;}
   case 0x29:for(let i=0;i<12;i++)this.view[i]=s(i*2);this.matrix.set(this.view);return 0;
   case 0x24:case 0x25:{const a=this.assets[b(6)],v=op===0x24,m=(q,k)=>(q%k+k)%k;if(!a)return bad(ERROR.ASSET);if(!key(13))return bad(ERROR.PARAMETER);const fixed=v?m(u(7)>>8,a.w):m(u(9)>>8,a.h),p=s(0),d=s(11),k=b(13);let t=v?u(9):u(7);const from=s(2),to=Math.min(s(4),v?this.height:this.width),stride=a.w+1>>1;
     if(p<0||p>=(v?this.width:this.height))return 4;for(let i=from;i<to;i++,t+=d)if(i>=0){const w=m(t>>8,v?a.h:a.w),x=v?fixed:w,y=v?w:fixed,g=this.sram[a.at+y*stride+(x>>1)],q=x&1?g&15:g>>4;if(q!==k)v?this.put(p,i,q):this.put(i,p,q);}return 4+Math.max(0,to-from)*2;}
   case 0x26:{const a=this.assets[b(0)],from=u(1),n=u(3);if(!a||from+n>a.size)return bad(ERROR.ASSET);let p=a.at+from,cost=0;const end=p+n;
     while(p<end){const o=this.sram[p],l=this.sram[p+1];if(o===0x26||o===15||o===7||o===8||o===12)return bad(ERROR.OPCODE);if(LENGTH[o]!==l||p+2+l>end)return bad(LENGTH[o]===undefined?ERROR.OPCODE:ERROR.LENGTH);cost+=1+(l>>1)+this.execute(o,l,p);if(this.code)return 0;p+=l+2;}return cost;}
   case 0x27:if(b(3)>7)return bad(ERROR.PARAMETER);this.light=[c8(0),c8(1),c8(2),b(3)];return 0;
   case 0x28:if(!mat(18)||b(18)+7>=this.L.materials)return bad(ERROR.PARAMETER);return this.space([0,6,12].map(i=>[s(i),s(i+2),s(i+4)]),b(18),[c8(19),c8(20),c8(21)]);
  }
 }
 /* corners in 8.8 -> camera -> cut at the near plane -> points of the screen -> triangles. A normal brings its light and hides the far side. */
 space(p,material,normal){
  const m=this.matrix,cam=p.map(q=>[0,4,8].map(r=>Math.floor((m[r]*q[0]+m[r+1]*q[1]+m[r+2]*q[2])/256)+m[r+3])),near=this.near,poly=[];let cost=36;
  for(let i=0;i<3;i++){const a=cam[i],c=cam[(i+1)%3],ia=a[2]>=near,ic=c[2]>=near;if(ia)poly.push(a);if(ia!==ic){const [q,w]=ia?[a,c]:[c,a],n=near-q[2],d=w[2]-q[2];poly.push([q[0]+Math.floor((w[0]-q[0])*n/d),q[1]+Math.floor((w[1]-q[1])*n/d),near]);cost+=40;}}
  if(poly.length<3)return cost;const o=poly.map(([x,y,z])=>[sat(this.cx+Math.floor((2*this.focal*x+z)/(2*z))),sat(this.cy+Math.floor((2*this.focal*y+z)/(2*z)))]);cost+=o.length*36;
  if(normal){let area=0;for(let i=0;i<o.length;i++){const a=o[i],c=o[(i+1)%o.length];area+=a[0]*c[1]-c[0]*a[1];}if(area<=0)return cost;
   let d=0;for(let r=0;r<3;r++)d+=(m[r*4]*normal[0]+m[r*4+1]*normal[1]+m[r*4+2]*normal[2]>>8)*this.light[r];material+=Math.max(0,Math.min(7,(Math.max(0,d)>>11)+this.light[3]));cost+=12;}
  for(let i=2;i<o.length;i++)cost+=this.triangle(...o[0],...o[i-1],...o[i],material);return cost;
 }
 pixel(x,y){const v=this.sram[CANVAS+y*this.stride+(x>>1)];return x&1?v&15:v>>4;}
}
const api={G3P,ERROR,STATUS:S,CONTROL:C,CLOCK,LENGTH};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDG3P=api;
})(typeof window!=='undefined'?window:globalThis);
