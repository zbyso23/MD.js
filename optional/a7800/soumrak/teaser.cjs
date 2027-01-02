// Display-list proof with illustrative RGB colours. No host emulator needed.
const fs=require('fs'),cp=require('child_process'),os=require('os');
process.chdir(__dirname);
const dir=fs.mkdtempSync(os.tmpdir()+'/temple-'),file=dir+'/list';
try{
 cp.execFileSync(process.execPath,['test.cjs'],{env:{...process.env,ROAD:file,WEDDING:file+".w"},stdio:['ignore','ignore','inherit']});
 const b=fs.readFileSync('build.cjs','utf8').split('const tmp=')[0].replace(/,\{assemble\}=require\([^)]+\)/,'').replace(/^const chars=.*$/m,'const glyph=()=>new Uint8Array(8);');
 const {gfx,shrine,abyss,P}=new Function('require',b+';return {gfx,shrine,abyss,P}')(require);
 const lists=Buffer.concat([fs.readFileSync(file).subarray(0,720*2048),fs.readFileSync(file+".w")]),pic=Buffer.alloc(320*208*3);
 const pal=['91005a cb4086 ff9b91','61026d 940275 ffaaa0','210342 4e006d b00889','032f20 046314 5ba620','101800 046719 1fc242','4b0d00 b96e32 fff6a8','110527 704d71 fca375','61560a c9ce65 ffffb0'].map(a=>a.split(' ').map(x=>parseInt(x,16)));
 const sky=[0x42004e,0x600060,0x7d007c,0xaf007f,0xd34d85,0xdf7572,0xfe9b92,0x90007b,0xad077e,0xba238e,0xcd3199];
 for(let frame=0;frame<1620;frame++){
  if(frame===720){gfx.set(P.blocks[0].data,0);pal[3]=[0x1d1948,0x325782,0x83c1cb];pal[4]=[0x120e2c,0x244264,0x4b9185];pal[6]=[0x301332,0x885989,0xeebcca];sky.splice(0,11,0x100c27,0x191542,0x30235c,0x393268,0x694376,0xad6582,0xf3a387,0x715077,0x433665,0x413561,0x241742);}
  if(frame===1200){shrine.blocks.forEach((v,i)=>gfx.set(v.data,i*4096));pal[3]=[0x280c25,0x691f39,0xdc5a39];pal[4]=[0x22162e,0x5b3143,0xf6ab65];pal[7]=[0x27132a,0xcca465,0xfff2b0];sky.splice(0,11,0x230b24,0x380d23,0x53122e,0x681734,0x8c1f37,0xa52b36,0xb6332c,0xc3362c,0xd54732,0xdd4d2a,0xf0672b);}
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
