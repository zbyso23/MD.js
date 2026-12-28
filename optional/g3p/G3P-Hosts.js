/* MD.js Ultra: what G3P PICO V1 knows about its hosts: native picture formats, order of the transfer, addresses. GPL-3.0-only. */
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
function packXElow(m,from,to){for(let y=0;y<192;y++)for(let c=0;c<40;c++){const a=from+(y>>1)*40,p=nib(m,a,c*2)&3,q=nib(m,a,c*2+1)&3;m[to+xeLine(y)+c]=p*0x50|q*5;}return 15360;}
const HOSTS={
 zx:{base:0x4000,order:zxOrder,profiles:{1:{width:128,height:96,bytes:6912,pack:packZX}}},
 c64:{base:0x2000,order:i=>i,profiles:{2:{width:160,height:100,bytes:8000,pack:packC64(true)},5:{width:160,height:200,bytes:8000,pack:packC64(false)}}},
 xe:{base:0xa000,order:i=>i,scanout:true,profiles:{3:{width:80,height:96,bytes:7680,pack:packXElow},4:{width:160,height:192,bytes:7680,pack:packXE}}}
};
/* ZX ports: registers on $D0BF to $D7BF, the data register also alone on the low byte $7F, so that OTIR and OUTI can feed it */
const ZX_LOW=0xbf,ZX_DATA=0x7f,zxRegister=p=>(p&255)===ZX_DATA?1:(p&0xf8ff)===(0xd000|ZX_LOW)?p>>8&7:-1;
const api={HOSTS,zxRegister,ZX_LOW,ZX_DATA};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MDG3PHosts=api;
})(typeof window!=='undefined'?window:globalThis);
