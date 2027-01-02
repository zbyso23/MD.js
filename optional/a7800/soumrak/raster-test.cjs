const fs=require('fs'),assert=require('assert'),{DAYS,sky}=require('./days.cjs');
const days=DAYS.map(d=>sky(d.s,160));
const code=require('./raster.cjs')(fs.readFileSync(__dirname+'/soumrak.a65','utf8'),days).split('bne sky')[1].split('@next:')[0].trim().split('\n').map(s=>s.trim());
for(const a of days)for(const b of days)for(let k=0;k<=16;k++){
 const row=a.map((v,i)=>((k<8?v:b[i])&240)|((v&15)+((((b[i]&15)-(v&15))*k+8)>>4)));
 let line=-1,acc,bg,cycles=0;
 for(const op of code){
  if(op.startsWith('lda $')){acc=row[parseInt(op.slice(5),16)-2048];cycles+=4;}
  else if(op==='sta WSYNC'){if(line>=0)assert.equal(bg,row[line]);line++;assert(cycles+3<=10);cycles=0;}
  else {assert.equal(op,'sta BACKGRND');bg=acc;cycles+=3;}
 }
 assert.equal(line,159);assert.equal(bg,row[line]);
}
console.log('PASS 272 sky transitions, 160 lines each, writes',code.filter(s=>s==='sta BACKGRND').length);
