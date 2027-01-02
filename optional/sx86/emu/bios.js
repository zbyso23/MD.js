/* SuperXT DREAM: the firmware of the board, in JS: text screen (INT 10h), keyboard (16h), one 720K floppy (13h, 19h),
 * memory and time (11h, 12h, 15h, 1Ah, 08h). Every handled vector points to "out n,al; iret" at F000:E000+8n; a write of
 * that port from segment F000 is the call. GPL-3.0-only. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,{geometry}=node?require('./disks.js'):root.SX86Disks;
const VECTORS=[0x08,0x10,0x11,0x12,0x13,0x15,0x16,0x19,0x1a],COLS=80,ROWS=25,SCREEN=0xb8000;
class BIOS{
 /* drives: floppies A: B:, hard disks from 80h; the Game Disk is the hard disk after them */
 constructor(machine,{floppies=[],hard=[]}={}){this.m=machine;this.floppies=floppies;this.hard=hard;this.clock=0;this.waiting=false;}
 w16(a,v){this.m.mem[a]=v&255;this.m.mem[a+1]=v>>8&255;}
 r16(a){return this.m.mem[a]|this.m.mem[a+1]<<8;}
 boot(){
  const {mem,cpu}=this.m;
  for(let n=0;n<256;n++){this.w16(n*4,0xffff&0xdff0);this.w16(n*4+2,0xf000);}mem[0xfdff0]=0xcf;
  for(const n of VECTORS){const at=0xfe000+n*8;mem.set(n===8?[0xe6,8,0xcd,0x1c,0xcf]:[0xe6,n,0xcf],at);this.w16(n*4,0xe000+n*8);}
  /* INT 60h (video mode) and 61h (card), so that programs started from DOS reach the card */
  for(const [n,port] of [[0x60,0xe0],[0x61,0xe1]]){mem.set([0xe6,port,0xcf],0xfe000+n*8);this.w16(n*4,0xe000+n*8);}
  /* EMS: a program looks for the name beside the segment of the vector */
  mem.set([0xe6,0x67,0xcf],0xfe000+0x67*8);this.w16(0x67*4,0xe000+0x67*8);for(let i=0;i<8;i++)mem[0xf000a+i]='EMMXXXX0'.charCodeAt(i);
  mem[0x475]=this.hard.length;
  this.w16(0x410,0x0021|(this.floppies.length>1?0x40:0));this.w16(0x413,640);this.w16(0x41a,0x1e);this.w16(0x41c,0x1e);this.w16(0x480,0x1e);this.w16(0x482,0x3e);
  mem[0x449]=3;this.w16(0x44a,COLS);mem[0x484]=ROWS-1;this.clear(0,0,ROWS-1,COLS-1,7);this.cursor(0,0);
  cpu.reset();this.load();
 }
 load(){ /* the first sector to 0000:7C00 */
  const {mem,cpu}=this.m;if(!this.floppies[0])throw new Error('no floppy to boot');mem.set(this.floppies[0].subarray(0,512),0x7c00);
  for(let s=0;s<4;s++)cpu.setSeg(s,0);cpu.ip=0x7c00;cpu.r[4]=0x7c00;cpu.r[2]=0;cpu.flags=0x202;
 }
 /* ---- screen */
 at(r,c){return SCREEN+(r*COLS+c)*2;}
 position(){const v=this.r16(0x450);return [v>>8,v&255];}
 cursor(r,c){this.w16(0x450,r<<8|c);}
 clear(top,left,bottom,right,attr){for(let r=top;r<=bottom;r++)for(let c=left;c<=right;c++){this.m.mem[this.at(r,c)]=32;this.m.mem[this.at(r,c)+1]=attr;}}
 scroll(lines,attr,top,left,bottom,right,up){
  bottom=Math.min(bottom,ROWS-1);right=Math.min(right,COLS-1);const h=bottom-top+1,mem=this.m.mem;
  if(!lines||lines>=h)return this.clear(top,left,bottom,right,attr);
  for(let i=0;i<h-lines;i++){const to=up?top+i:bottom-i,from=up?to+lines:to-lines;mem.copyWithin(this.at(to,left),this.at(from,left),this.at(from,right)+2);}
  if(up)this.clear(bottom-lines+1,left,bottom,right,attr);else this.clear(top,left,top+lines-1,right,attr);
 }
 teletype(ch){
  let [r,c]=this.position();
  if(ch===13)c=0;else if(ch===10)r++;else if(ch===8){if(c)c--;}else if(ch!==7){this.m.mem[this.at(r,c)]=ch;if(++c===COLS){c=0;r++;}}
  if(r>=ROWS){this.scroll(1,this.m.mem[this.at(ROWS-1,0)+1],0,0,ROWS-1,COLS-1,true);r=ROWS-1;}
  this.cursor(r,c);
 }
 video(r){
  const ah=r[0]>>8,al=r[0]&255,mem=this.m.mem,[row,col]=this.position();
  switch(ah){
   case 0x00:mem[0x449]=al&127;if(!(al&128))this.clear(0,0,ROWS-1,COLS-1,7);this.cursor(0,0);break;
   case 0x02:this.cursor(Math.min(r[2]>>8,ROWS-1),Math.min(r[2]&255,COLS-1));break;
   case 0x03:r[2]=this.r16(0x450);r[1]=0x0607;break;
   case 0x06:case 0x07:this.scroll(al,r[3]>>8,r[1]>>8,r[1]&255,r[2]>>8,r[2]&255,ah===6);break;
   case 0x08:r[0]=this.r16(this.at(row,col));break;
   case 0x09:case 0x0a:for(let i=0,p=this.at(row,col);i<r[1]&&p<this.at(ROWS,0);i++,p+=2){mem[p]=al;if(ah===9)mem[p+1]=r[3]&255;}break;
   case 0x0e:this.teletype(al);break;
   case 0x0f:r[0]=COLS<<8|mem[0x449];r[3]&=255;break;
  }
 }
 /* ---- keyboard: the ring of the BIOS data area */
 key(scan,ascii){const tail=this.r16(0x41c),next=tail+2>=0x3e?0x1e:tail+2;if(next===this.r16(0x41a))return false;this.w16(0x400+tail,scan<<8|ascii);this.w16(0x41c,next);return true;}
 /* ---- disks */
 diskService(r,status){
  const ah=r[0]>>8,count=r[0]&255,drive=r[2]&255,es=this.m.cpu.s[0],hd=drive>=0x80,image=hd?this.hard[drive-0x80]:this.floppies[drive];
  const done=()=>{this.m.mem[hd?0x474:0x441]=0;status(1,false);},fail=code=>{this.m.mem[hd?0x474:0x441]=code;r[0]=code<<8;status(1,true);};
  if(ah===0){r[0]=0;return done();}
  if(ah===1){const last=this.m.mem[hd?0x474:0x441];r[0]=last<<8;return status(1,!!last);}
  if(!image)return ah===0x15?(r[0]=0,status(1,false)):fail(1);
  const g=geometry(image,hd?drive-0x80===this.hard.length-1&&image.length===16384*512?'game':'hdd':'floppy');
  if(ah===8){const c=g.cylinders-1;r[0]=0;r[1]=(c&255)<<8|(c>>8)<<6|g.sectors;r[2]=(g.heads-1)<<8|(hd?this.hard.length:this.floppies.length);if(!hd)r[3]=image.length===2880*512?4:3;return done();}
  if(ah===0x15){if(hd){const n=g.cylinders*g.heads*g.sectors;r[0]=0x0300;r[1]=n>>>16;r[2]=n&0xffff;}else r[0]=0x0100;return status(1,false);}
  if(ah!==2&&ah!==3&&ah!==4)return fail(1);
  const cyl=r[1]>>8|(r[1]&0xc0)<<2,sector=r[1]&63,head=r[2]>>8,lba=(cyl*g.heads+head)*g.sectors+sector-1;
  if(!sector||sector>g.sectors||head>=g.heads||cyl>=g.cylinders||(lba+count)*512>image.length)return fail(4);
  for(let i=0;i<count*512;i++){const a=(es*16+((r[3]+i)&0xffff))&0xfffff;if(ah===2)this.m.write8(a,image[lba*512+i]);else if(ah===3)image[lba*512+i]=this.m.read8(a);}
  r[0]=count;done();
 }
 /* ---- the call; n is the vector */
 call(n){
  const cpu=this.m.cpu,r=cpu.r,ah=r[0]>>8,frame=(cpu.s[2]*16+((r[4]+4)&0xffff))&0xfffff;
  /* CF (1) or ZF (64) of the caller: in the flags the INT pushed */
  const status=(bit,on)=>{const f=this.r16(frame);this.w16(frame,on?f|bit:f&~bit);};
  switch(n){
   case 0x08:{this.clock+=1193182/60;while(this.clock>=65536){this.clock-=65536;let t=(this.r16(0x46c)+this.r16(0x46e)*65536+1)>>>0;if(t>=0x1800b0){t=0;this.m.mem[0x470]=1;}this.w16(0x46c,t&0xffff);this.w16(0x46e,t>>>16);}break;}
   case 0x10:this.video(r);break;
   case 0x11:r[0]=this.r16(0x410);break;
   case 0x12:r[0]=640;break;
   case 0x13:this.diskService(r,status);break;
   case 0x15:r[0]=r[0]&255|0x8600;status(1,true);break;
   case 0x16:{const head=this.r16(0x41a),empty=head===this.r16(0x41c),key=this.r16(0x400+head),fn=ah&0xef;
    if(fn===0){if(empty){cpu.ip=(cpu.ip-2)&0xffff;cpu.flags|=512;cpu.halted=true;break;}r[0]=key;this.w16(0x41a,head+2>=0x3e?0x1e:head+2);}
    else if(fn===1){status(64,empty);if(!empty)r[0]=key;}
    else if(ah===2)r[0]=r[0]&0xff00;
    break;}
   case 0x19:this.load();break;
   case 0x67:this.m.ems.call(r);break;
   case 0x1a:if(ah===0){r[2]=this.r16(0x46c);r[1]=this.r16(0x46e);r[0]=this.m.mem[0x470];this.m.mem[0x470]=0;status(1,false);}else status(1,true);break;
  }
 }
}
const api={BIOS,COLS,ROWS,SCREEN};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SX86BIOS=api;
})(typeof globalThis!=='undefined'?globalThis:this);
