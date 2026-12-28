/* MD.js ZX Ultra: ULA beam renderer. GPL-3.0-only.
 * The picture is drawn as the beam moves: before every write to screen memory or the border, everything the beam
 * has already passed is finished with the old contents. Border stripes, raster bars and multicolour therefore work.
 * Time is known per instruction, not per bus cycle, so an effect tuned to the exact T-state can be one column off.
 */
(function(root){'use strict';
const LINE=224,FRAME=69888,W=320,H=240,CELLS=W/8,FIRST_LINE=64-24; // 48K: 312 lines of 224 T, screen starts at line 64
const LEVELS=[[0,0,0],[0,0,192],[192,0,0],[192,0,192],[0,192,0],[0,192,192],[192,192,0],[192,192,192]];
const COLORS=new Uint32Array(16);
LEVELS.forEach((c,i)=>{const pack=k=>(255<<24|c[2]*k<<16|c[1]*k<<8|c[0]*k)>>>0;COLORS[i]=pack(1);COLORS[i+8]=pack(255/192);});
class ZXULA {
 constructor(mem){this.mem=mem;this.pixels=new Uint32Array(W*H);this.border=7;this.flash=false;this.t=0;}
 cell(line,x){
  const y=line-FIRST_LINE;if(y<0||y>=H||x>=CELLS)return;
  let at=y*W+x*8,ink=COLORS[this.border&7],paper=ink,bits=0;
  const row=line-64,col=x-4;
  if(row>=0&&row<192&&col>=0&&col<32){
   bits=this.mem[0x4000|(row&0xc0)<<5|(row&7)<<8|(row&0x38)<<2|col];
   const attr=this.mem[0x5800+(row>>3)*32+col],bright=attr&64?8:0;
   ink=COLORS[(attr&7)|bright];paper=COLORS[(attr>>3&7)|bright];
   if(this.flash&&attr&128)bits^=255;
  }
  for(let mask=128;mask;mask>>=1)this.pixels[at++]=bits&mask?ink:paper;
 }
 // Finish everything the beam passed before T-state t of this frame.
 runTo(t){
  const end=Math.min(t,FRAME);
  for(;this.t<end;this.t+=4){
   const shifted=this.t+16; // the left border belongs to the line it precedes
   const x=(shifted%LINE)>>2;if(x<CELLS)this.cell((shifted/LINE)|0,x);
  }
 }
 endFrame(){this.runTo(FRAME);this.t=0;}
 redraw(){const t=this.t;this.t=0;this.runTo(FRAME);this.t=t;}
}
/* Replaces MinZX's whole-frame screen drawing. */
function attach(machine){
 const ula=new ZXULA(machine.mem),screen=machine._screen,canvas=screen.canvas,ctx=screen.ctx;
 const image=ctx.createImageData(W,H),view=image.data.buffer?new Uint32Array(image.data.buffer):null;
 canvas.width=W;canvas.height=H;
 const show=()=>{if(view){view.set(ula.pixels);ctx.putImageData(image,0,0);}};
 const write=machine._mem_write.bind(machine),out=machine._io_write.bind(machine),draw=machine._onDrawFrame.bind(machine);
 let inFrame=false;
 // The bus access comes near the end of the instruction whose start time _cyclecount holds.
 machine._mem_write=(addr,val)=>{if(inFrame&&addr>=0x4000&&addr<0x5b00&&machine.mem[addr]!==val)ula.runTo(machine._cyclecount+6);write(addr,val);};
 machine._io_write=(port,val)=>{if(inFrame&&!(port&1)&&(val&7)!==ula.border){ula.runTo(machine._cyclecount+8);ula.border=val&7;}out(port,val);};
 screen.update=(mem,flash)=>{ula.flash=!!flash;if(inFrame)ula.endFrame();else{ula.border=screen.border&7;ula.redraw();}show();};
 machine._onDrawFrame=(time,dt)=>{inFrame=true;try{draw(time,dt);}finally{inFrame=false;}};
 machine._ula=ula;return ula;
}
const api={ZXULA,attach,FRAME};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.ZXULA=api;
})(typeof window!=='undefined'?window:globalThis);
