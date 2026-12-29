'use strict';
/* The engine in C against G3P-Core.js: canvas and converted picture at every PRESENT, byte by byte. node check.cjs [random streams for every profile]. Needs gcc. GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process'),ROOT=path.join(__dirname,'../../..'),{G3P}=require(ROOT+'/optional/g3p/G3P-Core.js'),{HOSTS}=require(ROOT+'/optional/g3p/G3P-Hosts.js'),V=require(ROOT+'/optional/g3p/model/vectors.cjs');
const NAMES=['zx','c64','xe','a500','dream','st'],dir=fs.mkdtempSync(path.join(os.tmpdir(),'g3p-c-')),SRC=path.join(__dirname,'../src');
execFileSync('gcc',['-O2','-Wall','-Wextra','-Wno-misleading-indentation','-fsanitize=undefined,address','-fno-sanitize=shift','-fno-sanitize-recover=undefined','-DG3P_MEMORY=0x40000','-I',SRC,'-o',dir+'/check',__dirname+'/check.c',SRC+'/g3p.c',SRC+'/pack.c'],{stdio:'inherit'});
function model(host,profile,bytes){
 const g=new G3P({host,hostClock:1e6}),out=[],H=HOSTS[host];g.write(3,profile);
 for(let i=0;i+1<bytes.length&&!g.code;){const n=bytes[i+1]+2,op=bytes[i];for(let q=0;q<n&&i+q<bytes.length;q++)g.write(1,bytes[i+q]);g.run(1e9);if(op===15&&!g.code){out.push(Buffer.from(g.sram.slice(0,g.stride*g.height)));const p=H.profiles[profile],size=host==='xe'?0x1000+92*40:p.bytes,b=new Uint8Array(0x60000);b.set(g.sram.subarray(0,g.stride*g.height));p.pack(b,0,0x40000,p);out.push(Buffer.from(b.subarray(0x40000,0x40000+size)));g.staged=false;g.dmaLeft=0;}i+=n;}
 out.push(Buffer.from(g.sram.slice(0,g.stride*g.height)),Buffer.from([g.code]));return Buffer.concat(out);
}
function compare(host,profile,bytes){
 const a=path.join(dir,'in'),b=path.join(dir,'out');fs.writeFileSync(a,Buffer.from(bytes));execFileSync(dir+'/check',[String(NAMES.indexOf(host)),String(profile),a,b],{stdio:['ignore','ignore','inherit']});const want=model(host,profile,bytes),got=fs.readFileSync(b);
 if(got.equals(want))return -1;const at=want.findIndex((v,i)=>v!==got[i]),p=HOSTS[host].profiles[profile];return `místo ${at} z ${want.length}/${got.length}, plátno má ${p.width*p.height/2}, chyba ${got[got.length-1]}/${want[want.length-1]}`;
}
module.exports={compare,dir};
if(require.main===module){
 let bad=0,n=0;const one=(name,...a)=>{n++;const r=compare(...a);if(r!==-1){bad++;console.log('CHYBA '+name+': '+r);}};
 for(const [name,host,profile,bytes] of V.VECTORS)one(name,host,profile,bytes);const vectors=n;
 const seeds=+process.argv[2]||10,OPS=[...V.ALL,...V.SPACE,...V.TEXTURE];for(const host of NAMES)for(const p of Object.keys(HOSTS[host].profiles))for(let s=0;s<seeds;s++)one(`${host} ${p} #${s}`,host,+p,V.stream(9000+s*131+ +p,300,host,+p,s%3===0?V.SPACE:s%3===1?OPS:V.ALL,2+s%6));
 /* wrong packets: the same error */
 const w=(...v)=>v.flatMap(x=>[x&255,x>>8&255]),BAD=[[99,0],[1,2,0,0],[1,1,16],[2,6,0,6,0,0,1,0],[2,6,0,0,0,0,33,0],[7,5,64,...w(4,4)],[7,5,0,...w(0,4)],[7,5,0,...w(65535,65535)],[7,5,0,...w(4,4),7,5,0,...w(8,8)],[8,4,0,0,0,1],[7,5,0,...w(4,4),8,5,0,7,0,1,1],[7,5,0,...w(4,4),9,6,0,...w(0,0),16],[9,6,3,...w(0,0),255],[0x20,4,1,0,0,0],[0x21,8,...w(1,1,1,0)],[0x27,4,0,0,0,8],[7,5,0,...w(8,2),8,7,0,0,0,15,0,0,0,0x26,5,0,...w(0,2)],[7,5,0,...w(8,2),8,7,0,0,0,1,2,0,0,0x26,5,0,...w(0,4)],[0x26,5,9,...w(0,2)],[8,3,0,0,0]];
 BAD.forEach((b,i)=>one('špatný paket '+i,'xe',4,[1,1,5,...b,1,1,3]));
 fs.rmSync(dir,{recursive:true});console.log(`${n-bad} z ${n} v pořádku (${vectors} vektorů ze specifikace, ${n-vectors-BAD.length} náhodných proudů, ${BAD.length} chybných paketů)`);process.exit(bad?1:0);
}
