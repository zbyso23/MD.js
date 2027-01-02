/* SuperXT DREAM: EMS (SPEC 7.2): 4 MiB in 256 pages of 16 KiB, four windows at E0000h, ports 0290h-0294h and the subset
 * of LIM EMS 4.0 behind INT 67h. GPL-3.0-only. */
(function(root){'use strict';
const PAGE=16384,PAGES=256,FRAME=0xe000;
class EMS{
 constructor(){this.ram=new Uint8Array(PAGE*PAGES);this.map=[-1,-1,-1,-1];this.handles=new Map();this.saved=new Map();}
 offset(a){const page=this.map[(a-0xe0000)>>14];return page<0?-1:page*PAGE+(a&PAGE-1);}
 /* ports: 0-3 the page of a window, 4 the enabled windows */
 in8(port){const n=port&15;if(n<4)return this.map[n]&255;if(n===4)return this.map.reduce((m,p,i)=>m|(p>=0)<<i,0);return 255;}
 out8(port,v){const n=port&15;if(n<4)this.map[n]=v;else if(n===4)for(let i=0;i<4;i++)this.map[i]=v>>i&1?Math.max(0,this.map[i]):-1;}
 used(){let n=0;for(const pages of this.handles.values())n+=pages.length;return n;}
 /* INT 67h: AH the function, the status comes back in AH */
 call(r){
  const ah=r[0]>>8,al=r[0]&255,handle=r[2],pages=this.handles.get(handle),done=status=>{r[0]=status<<8|r[0]&255;};
  switch(ah){
   case 0x40:return done(0);
   case 0x41:r[3]=FRAME;return done(0);
   case 0x42:r[3]=PAGES-this.used();r[2]=PAGES;return done(0);
   case 0x43:{const n=r[3];if(!n)return done(0x89);if(n>PAGES)return done(0x87);if(n>PAGES-this.used())return done(0x88);
    const taken=new Set([...this.handles.values()].flat()),list=[];for(let p=0;list.length<n;p++)if(!taken.has(p))list.push(p);
    let h=1;while(this.handles.has(h))h++;this.handles.set(h,list);r[2]=h;return done(0);}
   case 0x44:{if(!pages)return done(0x83);if(al>3)return done(0x8b);if(r[3]===0xffff){this.map[al]=-1;return done(0);}if(r[3]>=pages.length)return done(0x8a);this.map[al]=pages[r[3]];return done(0);}
   case 0x45:if(!pages)return done(0x83);this.map=this.map.map(p=>pages.includes(p)?-1:p);this.handles.delete(handle);this.saved.delete(handle);return done(0);
   case 0x46:r[0]=0x0040;return;
   case 0x47:if(!pages)return done(0x83);if(this.saved.has(handle))return done(0x8d);this.saved.set(handle,[...this.map]);return done(0);
   case 0x48:if(!this.saved.has(handle))return done(0x8e);this.map=this.saved.get(handle);this.saved.delete(handle);return done(0);
   case 0x4b:r[3]=this.handles.size;return done(0);
   case 0x4c:if(!pages)return done(0x83);r[3]=pages.length;return done(0);
   default:return done(0x84);
  }
 }
}
const api={EMS,PAGE,PAGES,FRAME};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SX86EMS=api;
})(typeof globalThis!=='undefined'?globalThis:this);
