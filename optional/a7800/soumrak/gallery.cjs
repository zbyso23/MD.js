// Display-list proof with illustrative RGB colours. No host emulator needed.
const fs=require('fs'),cp=require('child_process'),os=require('os');
process.chdir(__dirname);
const dir=fs.mkdtempSync(os.tmpdir()+'/temple-'),file=dir+'/list';
try{
 cp.execFileSync(process.execPath,['test.cjs'],{env:{...process.env,DUSK_CAPTURE:file},stdio:['ignore','ignore','inherit']});
 const b=fs.readFileSync('build.cjs','utf8').split('const tmp=')[0].replace(/,\{assemble\}=require\([^)]+\)/,'').replace(/^const chars=.*$/m,'const glyph=()=>new Uint8Array(8);');
 const {gfx,shrine,abyss}=new Function('require',b+';return {gfx,shrine,abyss}')(require);
 shrine.blocks.forEach((v,i)=>gfx.set(v.data,i*4096));
 const lists=fs.readFileSync(file),pic=Buffer.alloc(960*208*3);
 [3,4,5].forEach((frame,col)=>{
  if(col)gfx.set(abyss.blocks[0].data,0);
  const pal=['000000 000000 000000','000000 000000 000000','000000 000000 000000',col>=0?'280c25 691f39 dc5a39':'301a45 924061 ffb765','22162e 5b3143 f6ab65','641622 e57029 ffe59e','15162e 4863a2 b6d9fc','27132a cca465 fff2b0'].map(a=>a.split(' ').map(x=>parseInt(x,16)));
  for(let y=0;y<208;y++){
   const line=new Array(160).fill((col>=0?[0x260d26,0x561333,0x771837,0x9e2734,0xba3b30,0xed602b]:[0x1d1b3d,0x3c255c,0x63306b,0x9f4069,0xc05867,0xed8362])[Math.min(5,y>>5)]);
   for(let a=2048*frame+64+(y>>4)*80;lists[a+1];a+=4){
    const p=(lists[a]+256*(lists[a+2]+15-(y&15)))&65535;
    if((p&0x9000)===0x9000)continue;
    for(let i=0;i<32-(lists[a+1]&31);i++){
     const v=gfx[p-16384+i]||0;
     for(let j=0;j<4;j++){
      const x=(lists[a+3]+4*i+j)&255,k=(v>>(6-2*j))&3;
      if(k&&x<160)line[x]=pal[lists[a+1]>>5][k-1];
     }
    }
   }
   line.forEach((v,x)=>{for(let i=0;i<2;i++)pic.writeUIntBE(v,3*(y*960+320*col+x*2+i),3);});
  }
 });
 process.stdout.write(pic);
}finally{fs.rmSync(dir,{recursive:true,force:true})}
