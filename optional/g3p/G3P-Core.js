/* MD.js Ultra: G3P PICO V1, a made-up graphics coprocessor for 8-bit computers, ABI 0.2 (see SPEC.md). It draws into its own 64 KB and hands
 * the finished picture to the video chip of the host in the host's own format. Integer mathematics only, so that the same command streams can
 * later check a hardware version byte by byte. Commands take effect at once, the time they need is counted in clocks of the card. GPL-3.0-only. */
(function(root){'use strict';
const HOSTS=(typeof module!=='undefined'&&module.exports?require('./G3P-Hosts.js'):root.MDG3PHosts).HOSTS;
const CLOCK=25000000,CANVAS=0,STAGE=0x4000,BANK=0x2000,POOL=0x8000,POOL_SIZE=0x4000,FIFO=0xc000,FIFO_SIZE=0x1000,PACKET=257,MATERIALS=64,ASSETS=16;
const ERROR={OPCODE:1,LENGTH:2,PARAMETER:3,ASSET:4,POOL:5,OVERFLOW:6,PROFILE:7};
const S={READY:1,BUSY:2,DONE:4,STAGED:8,ERROR:128},C={RESET:1,ACK:2,COMMIT:4,HOLD:8,FREE:16,MAP:32,UNMAP:64};
/* opcode: length of its data, -1 = checked by the command */
const LENGTH={1:1,2:6,3:9,4:7,5:7,6:13,7:5,8:-1,9:6,10:10,11:14,12:0,13:11,15:0};
/* 0, 1, 3, 6 ... mod 256 visits every value once, the table is easy to make in any language */
const HASH=Uint8Array.from({length:256},(_,i)=>i*(i+1)/2&255^0xa5);
const hash=(x,y,seed)=>HASH[HASH[HASH[seed^x&255]^y&255]^(x>>8)+(y>>8)&255];
const STATE=['profile','front','mapped','last','gate','head','count','code','budget','converting','staged','done','hold','dmaLeft','dmaAt','poolAt'];
class G3P{
 constructor({host,hostClock,clock=CLOCK}){
  if(!HOSTS[host])throw new Error('G3P nezná hostitele '+host);this.host=host;this.ratio=clock/hostClock;this.sram=new Uint8Array(65536);this.materials=new Uint8Array(MATERIALS*5);this.stats={clocks:0,frames:0,bytes:0};this.last=0;this.power();
 }
 get profiles(){return HOSTS[this.host].profiles;}
 power(){this.gate=0;this.sram.fill(0);this.front=0;this.mapped=false;this.last=0;this.reset();}
 reset(){ // the picture memory of the host and the window of the cartridge stay as they are
  this.head=this.count=0;this.code=0;this.budget=0;this.converting=this.staged=this.done=this.hold=false;this.dmaLeft=0;this.dmaAt=0;this.materials.fill(0);this.freeAssets();this.select(+Object.keys(this.profiles)[0]);
 }
 freeAssets(){this.assets=new Array(ASSETS).fill(null);this.poolAt=0;}
 select(id){this.profile=id;const p=this.profiles[id];this.width=p.width;this.height=p.height;this.stride=p.width>>1;this.out=p.bytes;}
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
   const cost=2+n+this.execute(op,n);if(this.code)break;this.head=this.head+n+2&FIFO_SIZE-1;this.count-=n+2;this.budget-=cost;this.stats.clocks+=cost;
  }
  if(this.budget>0)this.budget=0;
 }
 transfer(){this.dmaLeft=this.out;this.dmaAt=0;}
 /* the host moves one byte in one of its bus cycles: value here, address in dmaTo */
 dmaByte(){const o=HOSTS[this.host].order(this.dmaAt++,this.profile);this.dmaTo=HOSTS[this.host].base+o;if(!--this.dmaLeft)this.done=true;this.stats.bytes++;return this.sram[STAGE+o];}
 window(a){return this.sram[STAGE+(this.front?BANK:0)|a&0x1fff];}
 // --- registers
 read(r){
  switch(r&7){
   case 0:return (!this.code&&FIFO_SIZE-this.count>=PACKET?S.READY:0)|(this.count||this.converting||this.budget<0||this.dmaLeft?S.BUSY:0)|(this.done?S.DONE:0)|(this.staged?S.STAGED:0)|(this.code?S.ERROR:0);
   case 3:return this.profile;case 4:return 0x50;case 5:return 2;case 6:return this.code;case 7:return 1|(HOSTS[this.host].scanout?4:0);
  }return 0xff;
 }
 write(r,v){
  switch(r&7){
   case 1:if(this.code)return;if(this.count===FIFO_SIZE){this.fail(ERROR.OVERFLOW);return;}this.sram[FIFO+(this.head+this.count&FIFO_SIZE-1)]=v;this.count++;return;
   case 2:if(v&C.RESET)this.reset();if(v&C.ACK)this.done=false;if(v&C.HOLD)this.hold=true;if(v&C.FREE)this.hold=false;if(v&C.MAP)this.mapped=!!HOSTS[this.host].scanout;if(v&C.UNMAP)this.mapped=false;
    if(v&C.COMMIT&&this.staged){this.staged=false;if(HOSTS[this.host].scanout)this.front^=1;else this.transfer();}return;
   case 3:if(this.code)return;if(!this.profiles[v]||this.read(0)&S.BUSY||this.staged){this.fail(ERROR.PROFILE);return;}this.select(v);
  }
 }
 peek(i){return this.sram[FIFO+(this.head+i&FIFO_SIZE-1)];}
 // --- commands: return the clocks they need beyond reading the packet
 execute(op,n){
  const b=i=>this.peek(2+i),u=i=>b(i)|b(i+1)<<8,s=i=>u(i)<<16>>16;
  const bad=code=>{this.fail(code);return 0;},mat=i=>b(i)<MATERIALS,key=i=>b(i)<16||b(i)===255;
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
   case 15:this.done=false;this.converting=true;return this.profiles[this.profile].pack(this.sram,CANVAS,STAGE+(HOSTS[this.host].scanout&&!this.front?BANK:0));
  }
 }
 define(id,w,h){
  const size=(w+1>>1)*h,old=this.assets[id];if(id>=ASSETS||!w||!h){this.fail(ERROR.PARAMETER);return 0;}if(old){if(old.size!==size){this.fail(ERROR.ASSET);return 0;}old.w=w;old.h=h;return 0;}
  if(this.poolAt+size>POOL_SIZE){this.fail(ERROR.POOL);return 0;}this.assets[id]={at:POOL+this.poolAt,w,h,size};this.poolAt+=size;return 0;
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
 state(){const s={};for(const k of STATE)s[k]=this[k];return {...s,assets:this.assets.map(a=>a&&{...a}),materials:[...this.materials],sram:this.sram.slice()};}
 restore(s){
  if(!s||!this.profiles[s.profile]||!(s.sram instanceof Uint8Array)||s.sram.length!==65536||!Array.isArray(s.assets)||s.assets.length!==ASSETS||!Array.isArray(s.materials)||s.materials.length!==MATERIALS*5||STATE.some(k=>typeof s[k]!==typeof this[k]||typeof s[k]==='number'&&!Number.isFinite(s[k])))throw new Error('Poškozený stav karty G3P');
  const n=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;if(!n(s.head,FIFO_SIZE-1)||!n(s.count,FIFO_SIZE)||!n(s.dmaLeft,8192)||!n(s.dmaAt,8192)||!n(s.poolAt,POOL_SIZE)||!s.assets.every(a=>a===null||n(a.at,POOL+POOL_SIZE)&&a.at>=POOL&&n(a.w,65535)&&n(a.h,65535)&&a.size===(a.w+1>>1)*a.h&&a.at+a.size<=POOL+POOL_SIZE))throw new Error('Poškozený stav karty G3P');
  this.select(s.profile);for(const k of STATE)this[k]=s[k];this.assets=s.assets.map(a=>a&&{...a});this.materials.set(s.materials);this.sram.set(s.sram);
 }
 pixel(x,y){const v=this.sram[CANVAS+y*this.stride+(x>>1)];return x&1?v&15:v>>4;}
}
const api={G3P,ERROR,STATUS:S,CONTROL:C,CLOCK,LENGTH};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDG3P=api;
})(typeof window!=='undefined'?window:globalThis);
