/* SuperXT DREAM: reference model of the Dream Game Card, first slice: M68000-D with geometry instructions, part of G3P
 * (clear, triangles with depth and light, textures RAW8/DTC2/DTC4, overlay text), DREAM MONO, DAC with ADPCM, POKEY, SID.
 * Register layout is provisional (docs/DEMO.md). GPL-3.0-only. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports;
const {M68000}=node?require('./m68k-core.js'):root.MDM68K,{POKEY}=node?require('./pokey.js'):root.MDPOKEY,{SID}=node?require('./sid.js'):root.MDSID;
const P=node?require('./packed.js'):root.SX86Packed;
const {Video,BASE,END}=node?require('./video.js'):root.SX86Video;
const {DMA}=node?require('./dma.js'):root.SX86DMA;
const {G3P}=node?require('./g3p.js'):root.SX86G3P;
const {OPL2}=node?require('./opl2.js'):root.SX86OPL2;
const {DCC}=node?require('./dcc.js'):root.SX86DCC;
const {ALINE}=node?require('../development/isa.js'):root.SX86ISA;
const W=640,H=360,RATE=48000,IO=0xf00000;
const MODES=[{name:'COMPAT',mhz:16,bus:8,w:320,h:180,every:2},{name:'STANDARD',mhz:33,bus:16,w:640,h:360,every:2},{name:'TURBO',mhz:50,bus:25,w:640,h:360,every:1}];
const SIN=new Int32Array(1024);for(let i=0;i<1024;i++)SIN[i]=Math.round(Math.sin(i*Math.PI/512)*65536);
const STEP=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];
const ADJUST=[-1,-1,-1,-1,2,4,6,8];
/* 3x5 font, 15 bits a glyph, top row first */
const FONT={A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'65555',O:'25552',P:'65644',Q:'25561',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247',0:'75557',1:'26227',2:'61247',3:'61216',4:'55711',5:'74616',6:'34757',7:'71222',8:'75757',9:'75716','-':'00700','.':'00002','/':'11244',':':'02020','+':'02720',' ':'00000'};
function palette(){
 const hues=[[255,255,255],[255,96,80],[255,160,64],[255,224,96],[144,224,96],[64,208,160],[80,200,240],[96,144,255],[160,120,255],[232,112,216],[200,152,112],[152,168,184],[120,136,96],[255,192,168],[96,112,160],[200,64,64]];
 const p=new Uint32Array(256);
 for(let h=0;h<16;h++)for(let s=0;s<16;s++){const k=(s+1)/16,c=hues[h].map(v=>Math.round(v*k));p[h*16+s]=(0xff000000|c[2]<<16|c[1]<<8|c[0])>>>0;}
 return p;
}
class Card{
 constructor(program,rom){
  this.ram=new Uint8Array(1<<20);this.rom=new Uint8Array(1<<20);this.rom.set(rom);
  this.fb=[new Uint8Array(W*H),new Uint8Array(W*H)];this.over=new Uint8Array(W*H);this.z=new Uint16Array(W*H).fill(0xffff);this.back=0;
  this.pal=palette();this.pixels=new Uint32Array(W*H);
  this.mode=1;this.nextMode=1;this.frames=0;this.flips=0;this.flip=false;this.mono=0;this.tint=2;this.overlayOn=1;this.keys=0;this.keys2=0;this.port=new Uint16Array(64);this.tris=0;
  this.dac=[0,1].map(()=>({on:false,adpcm:false,loop:false,addr:0,len:0,rate:11025,vol:0,pan:128,pos:0,phase:0,sample:0,pred:0,index:0}));
  this.pokey=new POKEY({sampleRate:RATE});this.sid=new SID({sampleRate:RATE,model:8580});this.frac=[0,0,0,0];
  this.pokey2=new POKEY({sampleRate:RATE});this.sid2=new SID({sampleRate:RATE,model:6581});this.opl=new OPL2(RATE);this.oplOut=new Float32Array(800);
  /* mixer: volume and pan of OPL2, POKEY 1, POKEY 2, SID 8580, SID 6581; used: the chips that were ever written */
  this.mix=[0,1,2,3,4].map(()=>({vol:255,pan:128}));this.used=0;
  this.host=null;this.dma=new DMA(this);this.g3p=new G3P(this);this.fade=null;this.raster=false;this.dcc=new DCC(this);this.video=new Video(this);this.cpu=new M68000(this);this.budget=0;this.running=false;if(program){this.ram.set(program,0);this.start();}
 }
 start(){this.cpu.reset();this.running=true;this.budget=0;}
 /* the Game Disk in the address space of the card, 400000h-BFFFFFh */
 disk(a){const d=this.host&&this.host.game;return d&&a>=0x400000&&a-0x400000<d.length?d:null;}
 /* ---- bus */
 /* LightCLUT at 180000h, BlendCLUT at 190000h */
 clut(a){return a>=0x180000&&a<0x190000?this.g3p.light:a>=0x190000&&a<0x1a0000?this.g3p.blend:null;}
 read8(a){if(a<0x100000)return this.ram[a];const t=this.clut(a);if(t)return t[a&0xffff];if(a>=0x200000&&a<0x300000)return this.rom[a-0x200000];if(a>=0x1d0000&&a<0x1d2000)return this.video.oam[a-0x1d0000];if(a>=IO){const v=this.read16(a&~1);return a&1?v&255:v>>8;}const d=this.disk(a);return d?d[a-0x400000]:0xff;}
 read16(a){
  if(a<0x100000)return this.ram[a]<<8|this.ram[a+1];
  const t=this.clut(a);if(t)return t[a&0xffff]<<8|t[(a+1)&0xffff];
  if(a===IO+12)return this.g3p.fence;
  if(a>=0x200000&&a<0x300000)return this.rom[a-0x200000]<<8|this.rom[a-0x1fffff];
  if(a>=0x1d0000&&a<0x1d2000)return this.video.oam[a-0x1d0000]<<8|this.video.oam[a-0x1cffff];
  if(a>=IO+BASE&&a<IO+END)return this.video.get(a-IO);
  if(a>=IO+0x500&&a<IO+0x600)return this.dma.in8(a-IO)<<8|this.dma.in8(a-IO+1);
  if(a>=IO+0x600&&a<IO+0x620)return this.dcc.in8(a-IO)<<8|this.dcc.in8(a-IO+1);
  if(a===IO+0x140)return this.opl.status(this.seconds())<<8|this.opl.status(this.seconds());
  if(a>=IO){const m=MODES[this.mode];switch(a-IO){case 0:return this.mode;case 2:return m.w;case 4:return m.h;case 6:return this.frames&0xffff;case 8:return this.keys;case 10:return this.dac[0].on|this.dac[1].on<<1;case 14:return this.keys2;}}
  const d=this.disk(a);return d?d[a-0x400000]<<8|d[a-0x3fffff]:0xffff;
 }
 write8(a,v){if(a<0x100000)this.ram[a]=v;else if(this.clut(a))this.clut(a)[a&0xffff]=v;else if(a>=0x1d0000&&a<0x1d2000)this.video.oam[a-0x1d0000]=v;else if(a>=IO)this.out(a-IO&~1,v);else{const d=this.disk(a);if(d)d[a-0x400000]=v;}}
 write16(a,v){if(a<0x100000){this.ram[a]=v>>8;this.ram[a+1]=v;}else if(this.clut(a)){this.clut(a)[a&0xffff]=v>>8;this.clut(a)[(a+1)&0xffff]=v;}else if(a>=0x1d0000&&a<0x1d2000){this.video.oam[a-0x1d0000]=v>>8;this.video.oam[a-0x1cffff]=v;}else if(a>=IO)this.out(a-IO,v);else{const d=this.disk(a);if(d){d[a-0x400000]=v>>8;d[a-0x3fffff]=v;}}}
 out(r,v){
  if(r>=0x500&&r<0x600){this.dma.out8(r,v&255);this.dma.out8(r+1,v>>8);} /* registers are little-endian words on both sides */
  else if(r>=0x600&&r<0x620){this.dcc.out8(r,v&255);this.dcc.out8(r+1,v>>8);}
  else if(r>=BASE&&r<END)this.video.set(r,v);
  else if(r<0x80){this.port[r>>1]=v;
   if(r===0x10)this.command(v);
   else if(r===0x12){this.mono=v&1;this.tint=v>>8&15;}
   else if(r===0x14)this.overlayOn=v&1;
  }else if(r<0xc0){const c=this.dac[(r-0x80)>>5],n=(r&31)>>1,p=0x80+((r-0x80)&0xe0);
   const long=i=>this.port[(p+i)>>1&63]*65536+this.port[(p+i+2)>>1&63];
   this.port[r>>1&63]=v;
   if(n===4)c.rate=v;else if(n===5)c.vol=v&255;else if(n===6)c.pan=v&255;
   else if(n===7){c.on=!!(v&1);if(v&1){c.adpcm=!!(v&2);c.loop=!!(v&4);c.addr=long(0);c.len=long(4);c.pos=0;c.phase=0;c.pred=0;c.index=0;c.sample=0;}}
  }else if(r>=0x100&&r<0x120){this.used|=2;this.pokey.write((r-0x100)>>1,v&255);}
  else if(r>=0x120&&r<0x140){this.used|=4;this.pokey2.write((r-0x120)>>1,v&255);}
  else if(r===0x140)this.opl.address(v);else if(r===0x142)this.opl.write(v,this.seconds());
  else if(r>=0x200&&r<0x240){this.used|=8;this.sid.write((r-0x200)>>1,v&255);}
  else if(r>=0x240&&r<0x280){this.used|=16;this.sid2.write((r-0x240)>>1,v&255);}
  else if(r>=0x700&&r<0x70a){const m=this.mix[(r-0x700)>>1];m.vol=v>>8&255;m.pan=v&255;}
 }
 seconds(){return this.cpu.cycles/(MODES[this.mode].mhz*1e6);}
 w(i){return this.port[i>>1];}
 long(i){return (this.port[i>>1]*65536+this.port[(i>>1)+1])>>>0;}
 /* ---- own instructions, fixed registers (docs/DEMO.md) */
 s16(a){return this.read16(a)<<16>>16;}
 s32(a){return this.read16(a)<<16|this.read16(a+2);}
 w32(a,v){this.write16(a,v>>>16&0xffff);this.write16(a+2,v&0xffff);}
 matrix(a){const m=new Array(12);for(let i=0;i<12;i++)m[i]=this.s32(a+i*4);return m;}
 store(a,m){for(let i=0;i<12;i++)this.w32(a+i*4,m[i]|0);}
 mul(a,b){const r=new Array(12);for(let y=0;y<3;y++)for(let x=0;x<4;x++){let s=a[y*4]*b[x]+a[y*4+1]*b[4+x]+a[y*4+2]*b[8+x];if(x===3)s+=a[y*4+3]*65536;r[y*4+x]=Math.floor(s/65536);}return r;}
 aline(op){
  const d=this.cpu.d,a=this.cpu.a;
  switch(op){
   case ALINE['d.matid']:this.store(a[0],[65536,0,0,0,0,65536,0,0,0,0,65536,0]);this.cpu.cycles+=24;return true;
   case ALINE['d.matrot']:{ /* a0 out, a1 three angles (65536 = a turn), a2 pivot */
    const sin=i=>SIN[(this.read16(a[1]+i*2)>>6)&1023],cos=i=>SIN[((this.read16(a[1]+i*2)>>6)+256)&1023],[px,py,pz]=[0,2,4].map(o=>this.s16(a[2]+o));
    const x=[65536,0,0,0,0,cos(0),-sin(0),0,0,sin(0),cos(0),0],y=[cos(1),0,sin(1),0,0,65536,0,0,-sin(1),0,cos(1),0],z=[cos(2),-sin(2),0,0,sin(2),cos(2),0,0,0,0,65536,0];
    const r=this.mul(z,this.mul(y,x));r[3]=px*65536-(r[0]*px+r[1]*py+r[2]*pz);r[7]=py*65536-(r[4]*px+r[5]*py+r[6]*pz);r[11]=pz*65536-(r[8]*px+r[9]*py+r[10]*pz);this.store(a[0],r);this.cpu.cycles+=90;return true;}
   case ALINE['d.matmul']:this.store(a[0],this.mul(this.matrix(a[1]),this.matrix(a[2])));this.cpu.cycles+=60;return true; /* a0 = a1 * a2 */
   case ALINE['d.skin']: /* a0 vertices x,y,z,bone; a1 bone matrices of 48 bytes; a2 out x,y,z; d0 count */
   case ALINE['d.transform']:{ /* the same with one matrix at a1 and vertices of 3 words */
    const skin=op===ALINE['d.skin'],n=d[0]&0xffff,cache=[];
    for(let i=0;i<n;i++){const s=a[0]+i*(skin?8:6),b=skin?this.read16(s+6):0,m=cache[b]||(cache[b]=this.matrix(a[1]+b*48)),x=this.s16(s),y=this.s16(s+2),z=this.s16(s+4);
     for(let k=0;k<3;k++)this.write16(a[2]+i*6+k*2,Math.floor((m[k*4]*x+m[k*4+1]*y+m[k*4+2]*z+m[k*4+3])/65536)&0xffff);}
    this.cpu.cycles+=8+n*(skin?18:14);return true;}
   case ALINE['d.fill']:{for(let i=0;i<(d[0]&0xffff);i++)this.write16(a[0]+i*2,d[1]&0xffff);this.cpu.cycles+=8+(d[0]&0xffff)*2;return true;}
   case ALINE['d.copy']:{for(let i=0;i<(d[0]&0xffff);i++)this.write16(a[1]+i*2,this.read16(a[0]+i*2));this.cpu.cycles+=8+(d[0]&0xffff)*2;return true;}
   case ALINE['d.fmul']:d[0]=Number(BigInt.asIntN(32,BigInt(d[0])*BigInt(d[1])>>16n));this.cpu.cycles+=20;return true; /* 16.16 */
   case ALINE['d.dot4']:d[2]=P.dot4(d[2],d[0],d[1]);this.cpu.cycles+=8;return true;
   case ALINE['d.addus4']:d[0]=P.addus4(d[0]>>>0,d[1]>>>0);return true;
   case ALINE['d.subus4']:d[0]=P.subus4(d[0]>>>0,d[1]>>>0);return true;
   case ALINE['d.lerp4']:d[0]=P.lerp4(d[0]>>>0,d[1]>>>0,d[2]);return true;
   case ALINE['d.relu4']:d[0]=P.relu4(d[0]>>>0);return true;
   case ALINE['d.manh']:d[0]=P.manh(d[0],d[2],d[1],d[3]);return true; /* |d0-d1| + |d2-d3| */
   case ALINE['d.dotv']:{let n=d[0]&0xffff,acc=d[2];for(let i=0;i<n;i++)acc=acc+(this.read8(a[0]+i)<<24>>24)*(this.read8(a[1]+i)<<24>>24)|0;a[0]+=n;a[1]+=n;d[2]=acc;d[0]&=~0xffff;this.cpu.cycles+=8+n*2;return true;}
   case ALINE['d.argmax']:{let n=d[0]&0xffff,best=-129,at=0;for(let i=0;i<n;i++){const v=this.read8(a[0]+i)<<24>>24;if(v>best){best=v;at=i;}}d[1]=at;d[2]=best;this.cpu.cycles+=8+n*2;return true;}
   default:return op>=0xa200&&op<0xa300&&this.g3p.collide(op,this.cpu);
  }
 }
 /* ---- G3P: parameters in the ports, a write of the command starts it */
 command(c){
  const m=MODES[this.mode],sx=m.w/W,fb=this.fb[this.back];
  if(c===1){this.g3p.reset();fb.fill(0);for(let y=0;y<m.h;y++){const v=this.w(0x20)+(y*(this.w(0x22)-this.w(0x20))/m.h|0);fb.fill(v,y*W,y*W+m.w);}this.z.fill(0xffff);this.over.fill(0);this.tris=0;}
  else if(c===2){ /* mesh: 20h vertices, 24h faces (a,b,c,colour), 28h count, 2Ah x, 2Ch y, 2Eh distance, 30h turn */
   const v=this.long(0x20),f=this.long(0x24),n=this.w(0x28),ox=this.w(0x2a)<<16>>16,oy=this.w(0x2c)<<16>>16,dist=this.w(0x2e),ang=this.w(0x30)>>6,s=SIN[ang&1023]/65536,co=SIN[(ang+256)&1023]/65536,focal=560;
   const point=i=>{const x=this.s16(v+i*6),y=this.s16(v+i*6+2),z=this.s16(v+i*6+4),rx=x*co+z*s+ox,rz=-x*s+z*co+dist,ry=y+oy,k=focal/rz;return {x:(W/2+rx*k)*sx,y:(H/2-ry*k)*sx,z:rz,X:rx,Y:ry};};
   for(let i=0;i<n;i++){const p=[0,2,4].map(o=>point(this.read16(f+i*8+o))),[A,B,C]=p;
    if((B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x)>=0)continue;
    const ux=B.X-A.X,uy=B.Y-A.Y,uz=B.z-A.z,vx=C.X-A.X,vy=C.Y-A.Y,vz=C.z-A.z,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz)||1,light=Math.max(0,-(nx*-.4+ny*.6+nz*-.7)/len);
    const col=this.read16(f+i*8+6),shade=col&0x100?col&255:(col&0xf0)|Math.min(15,4+(light*11|0));this.triangle(p,shade,true);this.tris++;}
  }else if(c===3){ /* DTC compress: 20h source RAW8 64x64, 24h out, 28h kind 2 or 4 */
   const src=this.long(0x20),out=this.long(0x24),kind=this.w(0x28);let o=out;
   for(let by=0;by<16;by++)for(let bx=0;bx<16;bx++){const px=[];for(let i=0;i<16;i++)px.push(this.read8(src+(by*4+(i>>2))*64+bx*4+(i&3)));
    const A=Math.min(...px),B=Math.max(...px),pal=kind===2?[A,B]:[A,this.mixColour(A,B),this.mixColour(B,A),B];
    let mask=0;for(let i=0;i<16;i++){let best=0;for(let k=1;k<pal.length;k++)if(Math.abs(pal[k]-px[i])<Math.abs(pal[best]-px[i]))best=k;mask=(mask|best<<(i*(kind===2?1:2)))>>>0;}
    this.write8(o++,A);this.write8(o++,B);for(let i=0;i<kind;i++)this.write8(o++,mask>>>(8*i)&255);}
  }else if(c===4){ /* textured quad: 20h texture, 24h format 1 RAW8, 2 DTC2, 4 DTC4; 26h x, 28h y, 2Ah size, 2Ch turn */
   const t=this.long(0x20),fmt=this.w(0x24),cx=this.w(0x26),cy=this.w(0x28),r=this.w(0x2a),ang=this.w(0x2c)>>6,s=SIN[ang&1023]/65536,co=SIN[(ang+256)&1023]/65536;
   const q=[[-1,-1,0,0],[1,-1,63,0],[1,1,63,63],[-1,1,0,63]].map(([x,y,u,v])=>({x:(cx+(x*co-y*s)*r)*sx,y:(cy+(x*s+y*co)*r)*sx,z:1,u,v}));
   const tex=(u,v)=>{if(fmt===1)return this.read8(t+v*64+u);const b=t+((v>>2)*16+(u>>2))*(fmt+2),i=(v&3)*4+(u&3),A=this.read8(b),B=this.read8(b+1),sel=this.read8(b+2+(i*(fmt===2?1:2)>>3))>>(i*(fmt===2?1:2)&7)&(fmt===2?1:3);return sel===0?A:fmt===2||sel===3?B:sel===1?this.mixColour(A,B):this.mixColour(B,A);};
   this.triangle([q[0],q[1],q[2]],tex,false);this.triangle([q[0],q[2],q[3]],tex,false);
  }else if(c===5){ /* overlay text, 640x360: 20h string, 24h x, 26h y, 28h colour, 2Ah scale */
   let a=this.long(0x20),x=this.w(0x24);const y=this.w(0x26),col=this.w(0x28),k=this.w(0x2a)||1;
   for(let ch;(ch=this.read8(a++));x+=4*k){const g=FONT[String.fromCharCode(ch)]||FONT[' '];for(let r=0;r<5;r++)for(let b=0;b<3;b++)if(+g[r]&4>>b)for(let j=0;j<k;j++)for(let i=0;i<k;i++){const X=x+b*k+i,Y=y+r*k+j;if(X<W&&Y<H)this.over[Y*W+X]=col;}}
  }else if(c===6)this.flip=true;
  else if(c===7)this.g3p.list(this.long(0x20));
  else if(c>=0x10)this.g3p.exec(c,Array.from(this.port.subarray(16,64)));
 }
 mixColour(a,b){return (a&0xf0)===(b&0xf0)?(2*a+b+1)/3|0:((2*(a&15)+(b&15)+1)/3|0)|(a&0xf0);}
 /* edge functions stepped along the row; depth: colour is an index, otherwise a texture function */
 triangle([A,B,C],colour,depth){
  const m=MODES[this.mode],fb=this.fb[this.back],zb=this.z,area=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x);if(!area)return;
  const x0=Math.max(0,Math.floor(Math.min(A.x,B.x,C.x))),x1=Math.min(m.w-1,Math.ceil(Math.max(A.x,B.x,C.x))),y0=Math.max(0,Math.floor(Math.min(A.y,B.y,C.y))),y1=Math.min(m.h-1,Math.ceil(Math.max(A.y,B.y,C.y)));
  const inv=1/area,ax=(B.y-C.y)*inv,bx=(C.y-A.y)*inv,px=x0+.5,zx=depth?8*(ax*(A.z-C.z)+bx*(B.z-C.z)):0;
  for(let y=y0;y<=y1;y++){const py=y+.5;let a=((B.x-px)*(C.y-py)-(B.y-py)*(C.x-px))*inv,b=((C.x-px)*(A.y-py)-(C.y-py)*(A.x-px))*inv,i=y*W+x0,inside=false;
   let z=depth?8*(C.z+a*(A.z-C.z)+b*(B.z-C.z)):0;
   for(let x=x0;x<=x1;x++,i++,a+=ax,b+=bx,z+=zx){const c=1-a-b;
    if(a<0||b<0||c<0){if(inside)break;continue;}inside=true;
    if(depth){const d=z|0;if(d<zb[i]){zb[i]=d;fb[i]=colour;}}
    else fb[i]=colour(Math.max(0,Math.min(63,a*A.u+b*B.u+c*C.u|0)),Math.max(0,Math.min(63,a*A.v+b*B.v+c*C.v|0)));}}
 }
 /* ---- one 1/60 s: the processor, the picture, the sound */
 screen(){return MODES[this.mode];}
 tintColour(){return [[255,176,0],[64,255,96],[96,224,255],[255,255,255]][this.tint&3];}
 faded(pal){const f=this.fade;if(!f||!f.amount)return pal;const v=f.colour,to=[(v>>11)*255/31,(v>>5&63)*255/63,(v&31)*255/31],k=f.amount/256;
  return pal.map(c=>{const [r,g,b]=[c&255,c>>8&255,c>>16&255].map((x,i)=>x+(to[i]-x)*k|0);return (0xff000000|b<<16|g<<8|r)>>>0;});}
 compose(){
  const m=MODES[this.mode],fb=this.fb[this.back^1],over=this.over,out=this.pixels,half=m.w!==W,key=this.mono?this.tint&3:4;
  if(key!==this.lutKey){this.lutKey=key;const tint=this.tintColour();
   this.lut=key===4?this.faded(this.pal):this.pal.map(c=>{const l=((c&255)*3+(c>>8&255)*6+(c>>16&255))/10/255;return (0xff000000|(tint[2]*l)<<16|(tint[1]*l)<<8|(tint[0]*l))>>>0;});}
  const lut=this.lut,show=this.overlayOn;
  if(this.video.active()){this.video.compose(m,fb,lut,show?over:null,out);return;}
  for(let y=0,i=0;y<H;y++){const row=(half?y>>1:y)*W;for(let x=0;x<W;x++,i++){const o=show?over[i]:0;out[i]=lut[o||fb[row+(half?x>>1:x)]];}}
 }
 adpcm(c,n){
  const byte=this.read8(c.addr+(n>>1)),code=n&1?byte>>4:byte&15,step=STEP[c.index];let diff=step>>3;if(code&1)diff+=step>>2;if(code&2)diff+=step>>1;if(code&4)diff+=step;
  c.pred=Math.max(-32768,Math.min(32767,c.pred+(code&8?-diff:diff)));c.index=Math.max(0,Math.min(88,c.index+ADJUST[code&7]));return c.pred;
 }
 audio(left,right){
  const n=left.length;if(this.oplOut.length!==n)this.oplOut=new Float32Array(n);
  const chips=[[this.pokey,1789773,.35],[this.pokey2,1789773,.35],[this.sid,985248,.9],[this.sid2,985248,.9]],out=[[this.opl.render(this.oplOut),1.5,0]];
  chips.forEach(([chip,clock,gain],i)=>{if(!(this.used&2<<i))return;this.frac[i]+=clock/60;const c=this.frac[i]|0;this.frac[i]-=c;chip.run(c);out.push([chip.take(),gain,i+1]);});
  const gains=out.map(([,gain,k])=>{const m=this.mix[k],v=gain*m.vol/255;return [v*Math.min(255,510-m.pan*2)/255,v*Math.min(255,m.pan*2)/255];});
  for(let i=0;i<n;i++){let l=0,r=0;for(let k=0;k<out.length;k++){const v=out[k][0][i]||0;l+=v*gains[k][0];r+=v*gains[k][1];}
   for(const c of this.dac){if(!c.on)continue;c.phase+=c.rate;
    while(c.phase>=RATE){c.phase-=RATE;if(c.pos>=c.len){if(!c.loop){c.on=false;c.sample=0;break;}c.pos=0;c.pred=0;c.index=0;}c.sample=c.adpcm?this.adpcm(c,c.pos):(this.read8(c.addr+c.pos)<<24>>24)*256;c.pos++;}
    const v=c.sample/32768*c.vol/255;l+=v*Math.min(255,510-c.pan*2)/255;r+=v*Math.min(255,c.pan*2)/255;}
   left[i]=Math.max(-1,Math.min(1,l));right[i]=Math.max(-1,Math.min(1,r));}
 }
 frame(){
  if(this.nextMode!==this.mode){this.mode=this.nextMode;for(const f of this.fb)f.fill(0);this.over.fill(0);}
  const m=MODES[this.mode];this.frames++;this.video.tick();
  if(this.frames%m.every===0){this.cpu.irq=6;}
  if(!this.running){this.dma.run(m.bus*1e6/60);this.dcc.run(m.bus*1e6/60);return false;}
  /* sixteen slices, so that a program waiting for a transfer sees it end within a picture */
  for(let s=0;s<16;s++){this.dma.run(m.bus*1e6/960);this.dcc.run(m.bus*1e6/960);this.budget+=m.mhz*1e6/960;
   while(this.budget>0){this.budget-=this.cpu.step();if(this.cpu.irq&&this.cpu.mask>=this.cpu.irq)this.cpu.irq=0;if(this.raster&&!this.cpu.irq){this.cpu.irq=4;this.raster=false;}if(this.cpu.halted)throw new Error('M68000-D halted');if(this.cpu.stopped&&!this.cpu.irq){this.budget=0;}}}
  if(this.flip){this.flip=false;this.back^=1;this.flips++;this.compose();return true;}
  return false;
 }
}
const api={Card,MODES,RATE,W,H,IO,STEP,ADJUST};if(node)module.exports=api;else root.SX86Card=api;
})(typeof globalThis!=='undefined'?globalThis:this);
