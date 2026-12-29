'use strict';
/* BOXER LEAGUE: samples for the ADPCM voice of the Dream. node sound.cjs <folder> makes sound.bin.gz, the game needs only that file. GPL-3.0-only.
 * Recordings, all CC0: punches kyles (freesound 637255), bell Mateusz_Chenc (520998), crowd craigsmith (438404, 675066), fall genel (395025), clapping jasinski (18364),
 * as cut by github.com/thegabster00/1---7, and Kenney Impact Sounds. The referee is espeak-ng. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{execFileSync}=require('child_process'),FILE=path.join(__dirname,'sound.bin.gz'),RATES=[6000,8000,11000,16000];
const read=(f,hz,...x)=>{const b=execFileSync('ffmpeg',['-v','error',...x,'-i',f,'-ac','1','-ar',String(hz),'-f','s16le','-'],{maxBuffer:1<<28});return Array.from({length:b.length>>1},(_,i)=>b.readInt16LE(i*2)/32768);};
const cut=(s,a,n)=>Array.from({length:Math.floor(n)},(_,i)=>s[Math.floor(a)+i]||0),gain=(s,k)=>s.map(v=>v*k),mix=(...a)=>Array.from({length:Math.max(...a.map(s=>s.length))},(_,i)=>a.reduce((q,s)=>q+(s[i]||0),0)),drive=(s,k)=>s.map(v=>Math.tanh(v*k)),norm=(s,m=.95)=>{const p=Math.max(...s.map(Math.abs))||1;return s.map(v=>v/p*m);},fade=(s,a,b)=>s.map((v,i)=>v*Math.min(1,(i+1)/a)*Math.min(1,(s.length-i)/b)),low=(s,k)=>{let a=0;return s.map(v=>a+=(v-a)*k);},high=(s,k)=>{const l=low(s,k);return s.map((v,i)=>v-l[i]);},slow=(s,k)=>Array.from({length:Math.floor(s.length*k)},(_,i)=>{const x=i/k,n=Math.floor(x),f=x-n;return (s[n]||0)*(1-f)+(s[n+1]||0)*f;});
/* first sample over a threshold: a punch must not wait */
const start=(s,from=0,t=.12)=>{for(let i=from;i<s.length;i++)if(Math.abs(s[i])>t)return Math.max(0,i-16);return from;};
function make(d){
 const B=path.join(d,'repo/1---7-main/boxing/sounds'),out=[],put=(name,rate,s)=>{let n=s.length&~7;if(n>8192)n=8192;out.push({name,rate,s:s.slice(0,n)});};
 const H=16000,punch=read(B+'/punch.mp3',H),hits=[0,.48,1,1.5,2,2.5].map(t=>cut(punch,start(punch,t*H),.3*H)),kenney=[0,1,2,3,4].map(i=>{const s=read(path.join(d,'k_heavy'+i+'.ogg'),H);return cut(s,start(s),.34*H);});
 const thump=(f,sec,k)=>{let p=0;return Array.from({length:Math.round(sec*H)},(_,i)=>{const t=i/H;p+=(f+f*2.2*Math.exp(-t*42))/H;return Math.sin(p*2*Math.PI)*Math.exp(-t*k);});};
 /* light: the glove alone; heavy: the glove, a body under it and pressure; the last one: everything with a tail */
 for(let i=0;i<3;i++)put('light'+i,3,fade(norm(drive(mix(gain(norm(cut(hits[i*2],0,.17*H)),1),gain(thump(92,.12,34),.45)),1.5)),4,700));
 for(let i=0;i<3;i++)put('heavy'+i,3,fade(norm(drive(mix(gain(norm(hits[i*2+1]),.9),gain(norm(kenney[i]),.75),gain(thump(62,.26,15),.75)),2)),4,1200));
 {const a=norm(slow(hits[1],1.18)),b=norm(slow(kenney[3],1.35));put('knock',3,fade(norm(drive(mix(gain(a,1),gain(b,.9),gain(thump(46,.5,7),1),gain([...new Array(900).fill(0),...low(a,.25)],.7)),2.4)),4,2600));}
 for(let i=0;i<2;i++)put('block'+i,3,fade(norm(low(cut(hits[i+2],0,.14*H),.22),.8),4,600));
 {let s=1;const noise=()=>{s=s*16807%2147483647;return s/1073741823.5-1;};const n=Array.from({length:Math.round(.17*H)},noise),a=high(low(n,.5),.12);put('whoosh',3,norm(a.map((v,i)=>v*Math.sin(Math.PI*i/a.length)**2.2),.55));}
 {const f=read(B+'/fall.mp3',11000);put('fall',2,fade(norm(drive(cut(f,start(f),.72*11000),2)),4,900));}
 {const f=read(B+'/bell.mp3',11000),a=start(f);put('bell',2,fade(norm(cut(f,a,8192)),2,3500));}
 const loop=(s,n)=>{const x=1200;return Array.from({length:n},(_,i)=>i<x?s[i]*Math.sqrt(i/x)+s[n+i]*Math.sqrt(1-i/x):s[i]).map((v,i)=>v*Math.min(1,i/24,(n-i)/24));};
 {const c=read(B+'/crowd.mp3',8000);put('crowd',1,norm(drive(norm(loop(cut(c,2.4*8000,9600),8192)),1.6),.9));}
 {const c=read(path.join(d,'repo/1---7-main/baseball/sounds/claps.mp3'),8000);put('claps',1,norm(drive(norm(loop(cut(c,.9*8000,9600),8192)),1.4),.9));}
 {const c=read(path.join(d,'repo/1---7-main/baseball/sounds/groan.mp3'),8000);put('ooh',1,fade(norm(cut(c,.38*8000,8192)),500,3000));}
 const say=(name,text,v=['-s','175','-p','38'])=>{const f=path.join(d,'say.wav');execFileSync('espeak-ng',['-v','en-us+m3','-a','190',...v,'-w',f,text]);let s=read(f,8000);const a=start(s,0,.02);let e=s.length-1;while(e>a&&Math.abs(s[e])<.02)e--;s=cut(s,a,Math.min(8192,e-a+200));s=high(s,.08);put(name,1,fade(norm(drive(norm(s),2.2)),20,150));};
 ['one!','two!','three!','four!','five!','six!','seven!','eight!','nine!','ten!'].forEach((t,i)=>say('n'+(i+1),t));say('ko','kay, oh!',['-s','105','-p','22']);say('box','box!',['-s','130','-p','30']);say('stop','stop!',['-s','140','-p','30']);
 const {encode}=require('../../../a7800/Dream.js'),head=JSON.stringify(out.map(o=>({n:o.name,r:o.rate,l:o.s.length>>1}))),h=Buffer.alloc(4+head.length);h.writeUInt32LE(head.length);h.write(head,4);const all=Buffer.concat([h,...out.map(o=>Buffer.from(encode(o.s)))]);fs.writeFileSync(FILE,zlib.gzipSync(all,{level:9}));
 if(process.env.LISTEN)for(const o of out){const b=Buffer.alloc(o.s.length*2);o.s.forEach((v,i)=>b.writeInt16LE(Math.round(v*32000),i*2));fs.writeFileSync('/tmp/x.raw',b);execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar',String(RATES[o.rate]),'-ac','1','-i','/tmp/x.raw',path.join(process.env.LISTEN,o.name+'.wav')]);}
 console.log(out.map(o=>o.name+' '+(o.s.length/RATES[o.rate]).toFixed(2)+'s '+(o.s.length>>1)).join('\n'),'\ncelkem',all.length);
}
function load(){const b=zlib.gunzipSync(fs.readFileSync(FILE)),n=b.readUInt32LE(0),l=JSON.parse(b.subarray(4,4+n).toString('latin1'));let at=4+n;return l.map(o=>{const q={...o,data:[...b.subarray(at,at+o.l)]};at+=o.l;while(q.data.length&3)q.data.push(0);return q;});}
module.exports={load};if(require.main===module)make(process.argv[2]);
