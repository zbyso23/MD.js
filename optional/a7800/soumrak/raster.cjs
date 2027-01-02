// Fixed 6502 timing. A survives WSYNC. No indexed page crossing or loop branch.
module.exports=function raster(src,days){
 const marker='; @DREAM_SKY';
 if(src.split(marker).length!==2)throw Error('Missing sky marker');
 if(process.env.DUSK_REF_SKY==='1')return src.replace(marker,"        ldy #96\n@line:  lda $0800-96,y\n        sta WSYNC\n        sta BACKGRND\n        iny\n        bne @line");
 let code='';
 for(let i=0;i<160;i++){
  const change=!i||days.some(row=>row[i]!==row[i-1]);
  if(change)code+='        lda $'+(2048+i).toString(16)+'\n';
  code+='        sta WSYNC\n';
  if(change)code+='        sta BACKGRND\n';
 }
 return src.replace(marker,code.trimEnd());
};
