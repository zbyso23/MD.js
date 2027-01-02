// Display-list proof with illustrative RGB colours. No host emulator needed.
const fs=require('fs'),cp=require('child_process'),os=require('os');
process.chdir(__dirname);
const dir=fs.mkdtempSync(os.tmpdir()+'/temple-'),file=dir+'/list';
try{
 cp.execFileSync(process.execPath,['test.cjs'],{env:{...process.env,ROAD:file},stdio:['ignore','ignore','inherit']});
 const b=fs.readFileSync('build.cjs','utf8').split('const tmp=')[0].replace(/,\{assemble\}=require\([^)]+\)/,'').replace(/^const chars=.*$/m,'const glyph=()=>new Uint8Array(8);');
 const {gfx,shrine,abyss}=new Function('require',b+';return {gfx,shrine,abyss}')(require);
 const lists=fs.readFileSync(file),pic=Buffer.alloc(320*208*3);
 const pal=['91005a cb4086 ff9b91','61026d 940275 ffaaa0','210342 4e006d b00889','032f20 046314 5ba620','101800 046719 1fc242','4b0d00 b96e32 fff6a8','110527 704d71 fca375','61560a c9ce65 ffffb0'].map(a=>a.split(' ').map(x=>parseInt(x,16)));
 const sky=[0x42004e,0x600060,0x7d007c,0xaf007f,0xd34d85,0xdf7572,0xfe9b92,0x90007b,0xad077e,0xba238e,0xcd3199];
 for(let frame=0;frame<960;frame++){
  for(let y=0;y<208;y++){
   const line=new Array(160).fill(sky[[14,28,44,62,78,90,96,106,118,134,208].findIndex(n=>y<n)]);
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
   line.forEach((v,x)=>{for(let i=0;i<2;i++)pic.writeUIntBE(v,3*(y*320+x*2+i),3);});
  }
 fs.writeFileSync(1,pic);
 }
}finally{fs.rmSync(dir,{recursive:true,force:true})}
