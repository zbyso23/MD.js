'use strict';
/* Verilog against G3P-Core.js: the same stream into both, the canvas at every PRESENT must be equal byte for byte. Needs iverilog. node run.cjs [seeds] . GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process');
const G=path.join(__dirname,'../../../optional/g3p/'),{G3P}=require(G+'G3P-Core.js'),{HOSTS}=require(G+'G3P-Hosts.js'),V=require(G+'model/vectors.cjs');
const RTL=path.join(__dirname,'../rtl'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'g3p-')),files=['g3p_div','g3p_tri','g3p_fill','g3p_canvas','g3p_fifo','g3p_core'].map(n=>path.join(RTL,n+'.v'));
const CARD={zx:'V1',c64:'V1',xe:'V1',dream:'LITE',st:'LITE_ST',a500:'V2'};
for(const c of new Set(Object.values(CARD)))execFileSync('iverilog',['-g2005','-Wall','-Wno-timescale','-I',RTL,'-D','G3P_'+c,'-o',path.join(dir,c),path.join(__dirname,'tb.v'),...files],{stdio:'inherit'});
const u=(...v)=>v.flatMap(x=>[x&255,x>>8&255]),k=(op,...d)=>[op,d.length,...d];
function stream(seed,n,p){ // only the commands that are done; one number in six comes from the whole range of 16 bits
 let s=seed;const r=n=>{s=Math.imul(s,1103515245)+12345&0x7fffffff;return (s>>>8)%n;},any=()=>r(65536),X=()=>r(6)?r(p.width+60)-30:any(),Y=()=>r(6)?r(p.height+60)-30:any(),S=()=>r(6)?r(90):any(),out=[];
 const material=id=>k(2,id,r(6),r(16),r(16),1+r(32),r(256));for(let i=0;i<256;i+=1+r(40))out.push(...material(i));
 for(let i=0;i<n;i++)switch(r(12)){
  case 0:out.push(...material(r(256)));break;case 1:out.push(...k(3,...u(X(),Y(),S(),S()),r(256)));break;case 2:out.push(...k(4,...u(X(),Y(),Y()),r(256)));break;case 3:out.push(...k(5,...u(Y(),X(),X()),r(256)));break;
  case 4:if(!r(4))out.push(...k(1,r(16)));else out.push(15,0);break;case 5:{const x=X(),y=Y();out.push(...k(6,...u(x,y,x+r(9)-4,y+r(9)-4,x+r(9)-4,y+r(9)-4),r(256)));break;} // tiny ones
  default:out.push(...k(6,...u(X(),Y(),X(),Y(),X(),Y()),r(256)));
 }return out;
}
function model(host,profile,bytes){
 const g=new G3P({host,hostClock:1e6}),frames=[],shot=()=>frames.push(Buffer.from(g.sram.slice(0,g.stride*g.height)));g.write(3,profile);if(g.v2)for(const b of k(0x20,0,0,2,0)){g.write(1,b);g.run(1e8);}g.stats.clocks=0;let shown=0;
 for(let i=0;i<bytes.length;){const n=bytes[i+1]+2,op=bytes[i],before=g.stats.clocks;for(let q=0;q<n;q++)g.write(1,bytes[i+q]);g.run(1e8);if(op===15){shot();shown++;g.staged=false;g.dmaLeft=0;g.stats.clocks=before;}i+=n;} // PRESENT itself is not measured
 shot();return {code:g.code,data:Buffer.concat(frames),clocks:g.stats.clocks,shown};
}
let bad=0,worst=0,total=0;
function check(name,host,profile,bytes,hash){
 const p=HOSTS[host].profiles[profile],m=model(host,profile,bytes),a=path.join(dir,'in.bin'),b=path.join(dir,'out.bin');fs.writeFileSync(a,Buffer.from(bytes));
 const said=execFileSync('vvp',['-n',path.join(dir,CARD[host]),'+in='+a,'+out='+b,'+w='+p.width,'+h='+p.height],{timeout:120000}).toString(),out=fs.readFileSync(b),[,error,clocks]=said.match(/error=(\d+) clocks=(\d+)/).map(Number);
 let at=-1;if(out.length!==m.data.length)at=-2;else at=out.equals(m.data)?-1:out.findIndex((v,i)=>v!==m.data[i]);const last=m.data.subarray(-(p.width*p.height>>1)),h=V.hash(out.subarray(-last.length)),ok=at===-1&&error===m.code&&(!hash||h===hash),part=clocks/(m.clocks*2);
 total++;worst=Math.max(worst,part);if(!ok)bad++;console.log(`${ok?'OK   ':'CHYBA'} ${name.padEnd(18)} ${String(bytes.length).padStart(6)} B, ${String(m.shown+1).padStart(3)} obrazů, ${clocks} taktů = ${(part*100).toFixed(0)} % povoleného času${ok?'':` | místo ${at}, chyba ${error}/${m.code}, délka ${out.length}/${m.data.length}, hash ${h}`}`);
}
const T=V.VECTORS.find(v=>v[0]==='triangle');check('vektor triangle',T[1],T[2],T[3],'d6f4f63e6d75f7bb');
const seeds=+process.argv[2]||3;for(const [host,profile] of [['zx',1],['c64',2],['c64',5],['xe',3],['xe',4],['xe',7],['dream',6],['st',8],['a500',16],['a500',17],['a500',18]])for(let s=0;s<seeds;s++)check(`${host} ${profile} #${s}`,host,profile,stream(1000*profile+s*77+5,300,HOSTS[host].profiles[profile]));
fs.rmSync(dir,{recursive:true});console.log(`${total-bad} z ${total} v pořádku, nejpomalejší ${(worst*100).toFixed(0)} % povoleného času při 50 MHz`);process.exit(bad?1:0);
