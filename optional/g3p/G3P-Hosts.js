/* MD.js Ultra: what the G3P knows about its hosts: native picture formats, order of the transfer, addresses. GPL-3.0-only. */
(function(root){'use strict';
const nib=(m,a,x)=>x&1?m[a+(x>>1)]&15:m[a+(x>>1)]>>4,ONES=[0,1,1,2,1,2,2,3];
/* ZX: 128 x 96, every pixel 2 x 2. A cell of 8 x 8 has two colours: the two most frequent, the rest goes to the nearer one. */
function packZX(m,from,to){
 const count=new Uint8Array(16);
 for(let r=0;r<24;r++)for(let c=0;c<32;c++){
  count.fill(0);for(let y=0;y<4;y++)for(let x=0;x<4;x++){let q=nib(m,from+(r*4+y)*64,c*4+x);if(q===8)q=0;count[q]++;}
  let paper=0;for(let i=1;i<16;i++)if(count[i]>count[paper])paper=i;let ink=-1;for(let i=0;i<16;i++)if(i!==paper&&count[i]&&(ink<0||count[i]>count[ink]))ink=i;if(ink<0)ink=paper;
  const bright=(paper&7?paper:ink)&8,p=paper&7,k=ink&7;m[to+6144+r*32+c]=bright<<3|p<<3|k;
  for(let y=0;y<4;y++){let v=0;for(let x=0;x<4;x++){const q=nib(m,from+(r*4+y)*64,c*4+x)&7;v=v<<2|(p!==k&&ONES[q^k]<ONES[q^p]?3:0);}const a=to+((r&24)<<8|(r&7)<<5|c);m[a+y*512]=m[a+y*512+256]=v;}
 }return 128*96*2;
}
const zxOrder=i=>{const r=Math.floor(i/288),k=i%288;return k<256?(r&24)<<8|(k>>5)<<8|(r&7)<<5|k&31:6144+r*32+k-256;}; // row of cells after row, ahead of the beam
const four=(m,a,x)=>(nib(m,a,x)&3)<<6|(nib(m,a,x+1)&3)<<4|(nib(m,a,x+2)&3)<<2|nib(m,a,x+3)&3;
const packC64=twice=>(m,from,to)=>{for(let y=0;y<200;y++)for(let c=0;c<40;c++)m[to+(y>>3)*320+c*8+(y&7)]=four(m,from+(twice?y>>1:y)*80,c*4);return 16000;};
const xeLine=y=>y<100?y*40:0x1000+(y-100)*40; // ANTIC does not carry into the next 4 KB
function packXE(m,from,to){for(let y=0;y<192;y++)for(let c=0;c<40;c++)m[to+xeLine(y)+c]=four(m,from+y*80,c*4);return 15360;}
/* 160 x 96, every line twice */
function packXEwide(m,from,to){for(let y=0;y<192;y++)for(let c=0;c<40;c++)m[to+xeLine(y)+c]=four(m,from+(y>>1)*80,c*4);return 15360;}
function packXElow(m,from,to){for(let y=0;y<192;y++)for(let c=0;c<40;c++){const a=from+(y>>1)*40,p=nib(m,a,c*2)&3,q=nib(m,a,c*2+1)&3;m[to+xeLine(y)+c]=p*0x50|q*5;}return 15360;}
/* Amiga: four bitplanes one after another, the highest bit of a byte is the left pixel */
function packPlanes(m,from,to,p){const row=p.width>>3,plane=row*p.height;for(let y=0;y<p.height;y++)for(let c=0;c<row;c++){let a=from+(y*row+c)*4,p0=0,p1=0,p2=0,p3=0;for(let k=0;k<4;k++){const v=m[a++],h=v>>4,l=v&15;p0=p0<<2|(h&1)<<1|l&1;p1=p1<<2|h&2|l>>1&1;p2=p2<<2|h>>1&2|l>>2&1;p3=p3<<2|h>>2&2|l>>3;}const o=to+y*row+c;m[o]=p0;m[o+plane]=p1;m[o+plane*2]=p2;m[o+plane*3]=p3;}return p.width*p.height;}
/* Atari ST: the planes change after every word, so the 68000 copies the picture to the screen without touching a bit */
function packST(m,from,to,p){const groups=p.width*p.height>>4;for(let g=0;g<groups;g++){let a=from+g*8,p0=0,p1=0,p2=0,p3=0;for(let k=0;k<8;k++){const v=m[a++],h=v>>4,l=v&15;p0=p0<<2|(h&1)<<1|l&1;p1=p1<<2|h&2|l>>1&1;p2=p2<<2|h>>1&2|l>>2&1;p3=p3<<2|h>>2&2|l>>3;}const o=to+g*8;m[o]=p0>>8;m[o+1]=p0;m[o+2]=p1>>8;m[o+3]=p1;m[o+4]=p2>>8;m[o+5]=p2;m[o+6]=p3>>8;m[o+7]=p3;}return p.width*p.height;}
const planar=(width,height)=>({width,height,bytes:width*height>>1,pack:packPlanes});
/* Atari 7800 Dream: MARIA in 160B, zones of 16 lines from the last one up, three zones side by side in 4 KB. A colour is its register, 4, 8 and 12 show the background */
function packMaria(m,from,to){for(let y=0;y<192;y++){const z=y>>4,o=to+Math.floor(z/3)*4096+(15-(y&15))*256+z%3*80;for(let c=0;c<80;c++){const v=m[from+y*80+c],a=v>>4,b=v&15;m[o+c]=(a&3)<<6|(b&3)<<4|a>>2<<2|b>>2;}}return 160*192;}
/* Apple IIe, double hi-res: 140 x 192 in the 16 colours of lo-res. A colour goes out turned by one bit, seven pixels make four bytes of seven dots:
 * auxiliary, main, auxiliary, main. The stage is laid out like the memory of the machine, 8 KB of auxiliary and then 8 KB of main. */
const appleLine=y=>(y&7)<<10|(y>>3&7)<<7|(y>>6)*40;
function packApple(m,from,to){for(let y=0;y<192;y++){const at=to+appleLine(y);for(let g=0;g<20;g++){let v=0;for(let k=0;k<7;k++){const c=nib(m,from+y*70,g*7+k);v|=(c>>1|(c&1)<<3)<<k*4;}const o=at+g*2;m[o]=v&127;m[o+8192]=v>>>7&127;m[o+1]=v>>>14&127;m[o+8193]=v>>>21&127;}}return 140*192;}
/* PC XT: the stage is a plain copy of the canvas (160 x 200, 16 colours). The bytes of the screen are made while the system DMA takes them: CGA 320 x 200 in
 * four colours (cyan palette, pairs of dots for the sixteen), Hercules 720 x 348 (a pattern of dots for the brightness), VGA and MCGA mode 13h (every point
 * twice, the number of the colour; the computer sets the DAC). */
const CGA_PAIR=[[0,0],[2,0],[0,1],[2,2],[1,0],[1,1],[2,1],[1,3],[2,0],[2,3],[3,0],[3,2],[1,1],[3,3],[1,3],[3,3]];
const LUMA=[0,4,3,6,5,7,8,11,6,9,11,12,10,15,13,16],BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const pcPoint=(m,s,x,y)=>{const v=m[s+y*80+(x>>1)];return x&1?v&15:v>>4;};
function packPC(m,from,to){m.copyWithin(to,from,from+16000);return 32000;}
function cgaByte(m,s,o,T){const a=o&0x1fff,row=a/80|0,y=row*2+(o>>13);if(row>=100)return 0;const x=a%80*2,p=T[pcPoint(m,s,x,y)],q=T[pcPoint(m,s,x+1,y)];return y&1?(p&3)<<6|(p&12)<<2|(q&3)<<2|q>>2:p<<4|q;}
function hgcByte(m,s,o,T){const a=o&0x1fff,row=a/90|0,y=row*4+(o>>13),col=a%90-5;if(y>=348||col<0||col>=80)return 0;const line=y*200/348|0;let v=0;for(let k=0;k<8;k++)v=v<<1|(T[16+pcPoint(m,s,col*2+(k>>2),line)]>BAYER[(y&3)*4+(k&3)]?1:0);return v;}
/* Tandy 160x200x16 and EGA 320x200x16 have the sixteen fixed colours: T[c] holds the pair whose checkerboard is nearest to colour c */
const dot=(T,c,odd)=>odd?T[c]&15:T[c]>>4;
function tandyByte(m,s,o,T){const a=o&0x1fff,row=a/80|0,y=row*2+(o>>13);if(row>=100)return 0;const x=a%80*2;return dot(T,pcPoint(m,s,x,y),y&1)<<4|dot(T,pcPoint(m,s,x+1,y),~y&1);}
/* EGA: 8000 bytes of each of the four planes after each other; the host sets the map mask between them */
function egaByte(m,s,o,T){const plane=o/8000|0,r=o%8000,y=r/40|0,x=r%40*4;let v=0;for(let k=0;k<4;k++){const c=pcPoint(m,s,x+k,y);v=v<<2|(dot(T,c,y&1)>>plane&1)<<1|dot(T,c,~y&1)>>plane&1;}return v;}
const vgaByte=(m,s,o)=>o<64000?pcPoint(m,s,(o%320)>>1,o/320|0):0;
const pcProfile=(bytes,byte,band)=>({width:160,height:200,bytes,byte,band,pack:packPC});
/* how the sixteen colours of a picture look on CGA and Hercules; a program may bring its own (pairs of CGA dots as a<<2|b, then brightness 0 to 16) */
const pcTables=()=>Uint8Array.from([...CGA_PAIR.map(([a,b])=>a<<2|b),...LUMA]);
const HOSTS={
 pc:{tables:pcTables,v2:true,lite:true,bytes:true,auto:true,profiles:{12:pcProfile(16000+192,cgaByte),13:pcProfile(0x8000,hgcByte),11:pcProfile(64000,vgaByte,true),14:pcProfile(16000+192,tandyByte),15:pcProfile(32000,egaByte)}},
 apple2:{v2:true,lite:true,bytes:true,targets:[0x2000,0x4000],order:i=>i,profiles:{9:{width:140,height:192,bytes:16384,pack:packApple}}},
 dream:{v2:true,lite:true,scanout:true,profiles:{6:{width:160,height:192,bytes:16384,pack:packMaria}}},
 st:{v2:true,lite:true,scanout:true,profiles:{8:{width:320,height:160,bytes:25600,pack:packST}}},
 a500:{v2:true,order:i=>i,profiles:{16:planar(320,256),17:planar(640,256),18:planar(320,200)}},
 zx:{base:0x4000,order:zxOrder,profiles:{1:{width:128,height:96,bytes:6912,pack:packZX}}},
 c64:{base:0x2000,order:i=>i,profiles:{2:{width:160,height:100,bytes:8000,pack:packC64(true)},5:{width:160,height:200,bytes:8000,pack:packC64(false)}}},
 xe:{base:0xa000,order:i=>i,scanout:true,profiles:{3:{width:80,height:96,bytes:7680,pack:packXElow},4:{width:160,height:192,bytes:7680,pack:packXE},7:{width:160,height:96,bytes:7680,pack:packXEwide}}}
};
/* ZX ports: registers on $D0BF to $D7BF, the data register also alone on the low byte $7F, so that OTIR and OUTI can feed it */
const ZX_LOW=0xbf,ZX_DATA=0x7f,zxRegister=p=>(p&255)===ZX_DATA?1:(p&0xf8ff)===(0xd000|ZX_LOW)?p>>8&7:-1;
/* ZX: the card holds the bus. Three T for a byte, waits for the ULA while the picture is drawn, lets go after 1536 bytes for the refresh of the
 * upper memory and never holds the bus over the interrupt. t: T state in the frame, put(address,value,t); returns the new t. */
const ZX_FRAME=69888,ULA_WAIT=[6,5,4,3,2,1,0,0];
function zxTransfer(g,frame,t,put,all){
 const now=frame*ZX_FRAME;if(!all&&now+t<g.gate&&g.gate-now-t<ZX_FRAME)return t;let n=0;
 while(g.dmaLeft&&(all||n<1536)){const l=t/224|0,h=t%224,w=l>=64&&l<256&&h<128?ULA_WAIT[h&7]:0;if(t+w+3>ZX_FRAME)break;t+=w;const v=g.dmaByte();put(g.dmaTo,v,t);t+=3;n++;}
 g.gate=now+t+700;return t;
}
/* MinZX of the ZX page: machine._g3p.plug(card or null) */
function attachMinZX(m){
 const port={card:null,plug(c){this.card=c;if(c){c.power();c.last=now();}}},now=()=>m._framecount*ZX_FRAME+m._cyclecount,read=m._io_read,write=m._io_write,reset=m.reset,step=m.cpu.run_instruction;
 const at=p=>{const g=port.card;if(!g)return -1;const r=zxRegister(p);if(r>=0)g.sync(now());return r;};
 m._io_read=p=>{const r=at(p);return r<0?read.call(m,p):port.card.read(r);};m._io_write=(p,v)=>{const r=at(p);if(r<0)write.call(m,p,v);else port.card.write(r,v);};
 m.reset=()=>{reset.call(m);if(port.card){port.card.power();port.card.last=now();}};
 m.cpu.run_instruction=()=>{
  const n=step.call(m.cpu),g=port.card;if(!g)return n;if(g.active)g.sync(now()+n);if(!g.dmaLeft)return n;const t=m._cyclecount+n;if(t>=ZX_FRAME)return n;
  return zxTransfer(g,m._framecount,t,(a,v,t)=>{if(m._ula&&m.mem[a]!==v)m._ula.runTo(t);m.mem[a]=v;},m.cpu.is_halted())-m._cyclecount; // MinZX skips the rest of the frame after HALT
 };m._g3p=port;return port;
}
/* Atari ST and STE: the cartridge port is made for reading only, a write ends as a bus error. What the program tells the card is therefore hidden in the
 * address it reads. $FA0000: the finished picture. $FA8000 + 2 v: a byte of the stream, $FA8200 + 2 v: CONTROL, $FA8400 + 2 v: PROFILE. $FA8600: STATUS and
 * the error, $FA8602: the identity and the version, $FA8604: CAPS. $FB8000 + 2 v: a word of the stream, v from -16384 to 16383, the lower byte first.
 * CONTROL MAP turns the last one into fifteen bits of packed data without a sign, UNMAP back again. */
class STPort{
 constructor(card){this.card=card;this.power();}
 power(){this.card.power();this.packed=false;this.bits=0;this.left=0;}
 read(a,cycles){
  const g=this.card,o=a&0xffff;g.sync(cycles);
  if(a&0x10000){const v=o>>1;if(!this.packed){const w=v-0x4000;g.write(1,w&255);g.write(1,w>>8&255);}else{this.bits=(this.bits<<15|v)&0x3fffff;this.left+=15;while(this.left>=8){this.left-=8;g.write(1,this.bits>>this.left&255);}}return 0xffff;}
  if(o<0x8000)return g.sram[g.L.stage+(o&0x7ffe)]<<8|g.sram[g.L.stage+(o|1)];const v=o>>1&255;
  switch(o>>9&63){
   case 0:g.write(1,v);break;case 1:if(v&32){this.packed=true;this.bits=this.left=0;}if(v&64)this.packed=false;g.write(2,v&~96);break;case 2:g.write(3,v);break;
   case 3:return v===0?g.read(0)<<8|g.read(6):v===1?0x5003:v===2?g.read(7)<<8:0xffff;
  }return 0xffff;
 }
}
const api={HOSTS,STPort,zxRegister,zxTransfer,attachMinZX,ZX_FRAME,ZX_LOW,ZX_DATA};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDG3PHosts=api;
})(typeof window!=='undefined'?window:globalThis);
