/* SuperXT DREAM: binary codes of the own instructions, one table for assemblers, disassemblers and processors.
 * No instruction has written operands: they work with fixed registers, set down for each unit in docs/ABI-ISA.md. GPL-3.0-only. */
(function(root){'use strict';
const table=(groups,code)=>{const t={};for(const [base,names] of groups)names.split(' ').forEach((n,i)=>{t[n]=code(base,i);});return Object.freeze(t);};
/* SX86: 0Fh and this byte */
const EXTENDED=table([
 [0x00,'xmov xmovr xfill xzero xcmp xfind xswap xbswap xstrlen xcrc16'],
 [0x10,'xmin xmax xclamp xabs xsign xsatadd xsatsub xmac xisqrt xmulq xdivq xlerp xrol32 xshl32 xshr32'],
 [0x20,'xsin xcos xsincos xatan2 xdist2 xdist3 xdot2 xdot3 xcross3 xnorm3 xrot2 xrand'],
 [0x30,'xwaitirq xwaitgpu xwaitdma xwaitdcc xwaitvbl xwaitmsg xsleep xyield xsignal xsubmit xcall'],
 [0x50,'xdot4 xaddus4 xsubus4 xlerp4 xrelu4 xmanh xdotv xargmax']],(b,i)=>b+i);
/* M68000-D: one word of the A line */
const ALINE=table([
 [0xa000,'d.matid d.matmul d.matrot d.matinv d.transform d.project d.clip d.cull d.light d.normal d.sortz d.skin d.morph d.instance'],
 [0xa100,'d.copy d.fill d.swap16 d.swap32 d.planar d.chunky d.submit d.wait'],
 [0xa200,'col.aabb2 col.aabb3 col.circle col.sphere col.ray2 col.ray3 col.segment col.tri col.mask col.batch col.grid'],
 [0xa300,'d.fmul d.dot4 d.addus4 d.subus4 d.lerp4 d.relu4 d.manh d.dotv d.argmax']],(b,i)=>b+i);
const api={EXTENDED,ALINE};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SX86ISA=api;
})(typeof globalThis!=='undefined'?globalThis:this);
