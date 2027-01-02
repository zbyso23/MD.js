/* SuperXT DREAM: operations on four bytes in a register and on byte vectors, the same on SX86 and M68000-D. GPL-3.0-only. */
(function(root){'use strict';
const each=(a,b,f)=>(f(a&255,b&255)|f(a>>>8&255,b>>>8&255)<<8|f(a>>>16&255,b>>>16&255)<<16|f(a>>>24,b>>>24)<<24)>>>0;
const s8=v=>v<<24>>24;
const api={
 dot4:(acc,a,b)=>(acc+s8(a)*s8(b)+s8(a>>>8)*s8(b>>>8)+s8(a>>>16)*s8(b>>>16)+s8(a>>>24)*s8(b>>>24))>>>0,
 addus4:(a,b)=>each(a,b,(x,y)=>Math.min(255,x+y)),
 subus4:(a,b)=>each(a,b,(x,y)=>Math.max(0,x-y)),
 lerp4:(a,b,t)=>each(a,b,(x,y)=>x+((y-x)*(t&255)>>8)&255),
 relu4:a=>each(a,0,x=>x&128?0:x),
 manh:(ax,ay,bx,by)=>Math.abs((ax<<16>>16)-(bx<<16>>16))+Math.abs((ay<<16>>16)-(by<<16>>16))
};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SX86Packed=api;
})(typeof globalThis!=='undefined'?globalThis:this);
