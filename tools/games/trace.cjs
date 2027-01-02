'use strict';
/* Preloaded into a build (node -r trace.cjs build.cjs): remembers every source as the compiler gets it and every command, and writes them
 * to GAMES_OUT/<name of the result>/ with a plain build.sh. The published files stay as they are. Used by export.cjs. GPL-3.0-only. */
const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto'),Module=require('module');
const OUT=process.env.GAMES_OUT,real=cp.execFileSync,write=fs.writeFileSync,sha=b=>crypto.createHash('sha256').update(b).digest('hex'),TEXT=/\.(c|h|s|S|ld|cfg|a65|z80|inc|asm)$/;
let S;const fresh=()=>S={commands:[],names:new Map(),files:new Map(),made:new Map(),asm:0};fresh();
/* one flat folder: the first file of a name keeps it, another one gets a number */
const nameOf=(abs,text,output)=>{const same=[...S.files].find(([n,f])=>f.abs===abs&&(f.text===text||f.for===output||/\.h$/.test(n)));if(same){same[1].text=text;return same[0];}const e=path.extname(abs),b=path.basename(abs,e).replace(/^_/,'');let n=b+e,k=2;while(S.files.has(n)&&!(S.files.get(n).text===text))n=b+'-'+k+++e;if(!S.files.has(n))S.files.set(n,{abs,text,for:output});return n;};
function take(abs,dirs,output){ /* a source with everything it includes, paths made flat */
 let text=fs.readFileSync(abs,'utf8');if(/\.cfg$/.test(abs))text=text.replace(/file\s*=\s*"([^"]+)"/g,(q,n)=>`file="build/${path.basename(n)}"`);
 text=text.replace(/^(\s*#\s*include\s+|\s*\.include\s+|\s*\.incbin\s+)"([^"]+)"/gm,(all,a,f)=>{const p=[path.dirname(abs),...dirs].map(d=>path.resolve(d,f)).find(q=>fs.existsSync(q));if(!p)return all;if(/incbin/.test(a)){const n=path.basename(p);S.files.set(n,{abs:p,bytes:fs.readFileSync(p)});return a+'"'+n+'"';}return a+'"'+take(p,dirs,output)+'"';});
 return nameOf(abs,text,output);}
function record(cmd,args,opts){
 const cwd=opts&&opts.cwd||process.cwd(),abs=a=>path.resolve(cwd,a),isFile=a=>{try{return fs.statSync(abs(a)).isFile();}catch(e){return false;}},isDir=a=>{try{return fs.statSync(abs(a)).isDirectory();}catch(e){return false;}},tool=path.basename(cmd);
 let out=null;const o=args.indexOf('-o');if(o>=0)out=o+1;else if(/objcopy$/.test(tool))out=args.length-1;else if(tool==='sdldz80')out=args.findIndex(a=>/\.ihx$/.test(a));
 const output=out===null||out<0?null:abs(args[out]),dirs=args.flatMap((a,i)=>a==='-I'?[abs(args[i+1])]:/^-I./.test(a)?[abs(a.slice(2))]:[]);
 const built=p=>{let n=S.made.get(p);if(!n){const e=path.extname(p),b=path.basename(p,e).replace(/^_/,'');n='build/'+b+e;let k=2;while([...S.made.values()].some(m=>m===n))n='build/'+b+'-'+k+++e;}return n;};
 const line=[tool];let flat=0;
 for(let i=0;i<args.length;i++){const a=args[i];
  if(i===out){line.push(built(output));continue;}
  if(a==='-I'||/^-I./.test(a)){if(a==='-I')i++;if(!flat++)line.push('-I','.');continue;}
  if(/^(-m|-Ln)$/.test(a)&&/65$/.test(tool)){i++;continue;}                                      /* maps are for people */
  const p=abs(a);if(S.made.has(p)){const n=S.made.get(p);if(TEXT.test(a)&&isFile(a)&&S.hash&&S.hash.get(p)!==sha(fs.readFileSync(p))){line.push(take(p,dirs,output));continue;}line.push(n);continue;}
  if(!/^-/.test(a)&&isFile(a)&&!a.startsWith('/usr')){line.push(TEXT.test(a)?take(p,dirs,output):(S.files.set(path.basename(a),{abs:p,bytes:fs.readFileSync(p)}),path.basename(a)));continue;}
  if(!/^-/.test(a)&&isDir(a)){line.push('.');continue;}
  line.push(a);}
 return {line,output,name:output&&built(output)};}
cp.execFileSync=function(cmd,args,opts){
 if(Array.isArray(args)&&/(^|-)(gcc|as|ld|objcopy)$|^(nasm|cc65|ca65|ld65|sdcc|sdasz80|sdldz80)$/.test(path.basename(cmd))){
  const r=record(cmd,args,opts),q=real.call(cp,cmd,args,opts);
  if(r.output){S.commands=S.commands.filter(c=>c.output!==r.output);S.commands.push(r);S.made.set(r.output,r.name);S.hash=S.hash||new Map();if(fs.existsSync(r.output)){const h=sha(fs.readFileSync(r.output));S.hash.set(r.output,h);if(fs.statSync(r.output).size)r.sha=h;}
   /* the linker of cc65 writes the parts of memory into files named in its configuration */
   const c=args.indexOf('-C');if(c>=0&&/ld65$/.test(cmd)){const cwd=opts&&opts.cwd||process.cwd();r.parts=[...fs.readFileSync(path.resolve(cwd,args[c+1]),'utf8').matchAll(/file\s*=\s*"([^"]+)"/g)].map(m=>path.resolve(cwd,m[1])).filter(p=>fs.existsSync(p)&&fs.statSync(p).size).map(p=>[sha(fs.readFileSync(p)),'build/'+path.basename(p)]);}}
  return q;}
 return real.call(cp,cmd,args,opts);};
/* our own assemblers for the 6502 and Z80 are called as functions */
const load=Module._load;Module._load=function(id,parent,...x){const m=load.call(this,id,parent,...x),k=/MD-(A65|AZ80)\.js$/.exec(id);if(!k||m.traced)return m;
 const f=m.assemble;m.assemble=function(source,o,...y){const outer=!Module.busy;Module.busy=true;let r;try{r=f.call(this,source,o,...y);}finally{if(outer)Module.busy=false;}if(outer&&r&&r.image){const head=/^[;*]\s*(\w[\w-]*)/.exec(source),e=k[1]==='A65'?'.a65':'.z80',img=Buffer.from(r.image),key='asm:'+(source.match(/^\s*;[^\n]{0,60}/)||[source.slice(0,60)])[0];void head;S.commands=S.commands.filter(c=>c.output!==key);const had=[...S.files].find(([,v])=>v.abs===key),n=had?had[0]:'program'+(S.asm++?'-'+S.asm:'')+e;S.files.set(n,{abs:key,text:source});
   S.commands.push({line:['node','$MD/tools/games/asm.cjs',n,'build/'+n.replace(/\.\w+$/,'.bin'),...Object.entries(o&&o.defines||{}).map(([a,b])=>a+'='+b),...Object.entries(o||{}).filter(([a,b])=>a!=='defines'&&typeof b!=='object').map(([a,b])=>'--'+a+'='+b)],output:key,name:'build/'+n.replace(/\.\w+$/,'.bin'),sha:sha(img)});}return r;};m.traced=true;return m;};
const quote=a=>/^[\w@%+=:,.\/$-]+$/.test(a)?a:"'"+a.replace(/'/g,"'\\''")+"'";
function flush(name){
 const dir=path.join(OUT,name);fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
 const text=S.commands.map(c=>c.line.join(' ')).join('\n'),uses=new Set(S.commands.flatMap(c=>c.line.filter(a=>a!==c.name))),used=new Set();const need=n=>{if(used.has(n)||!S.files.has(n))return;used.add(n);const f=S.files.get(n);if(f.text)for(const m of f.text.matchAll(/(?:include|incbin)\s+"([^"]+)"/g))need(m[1]);};for(const c of S.commands)c.line.forEach(need);void text;
 for(const n of used){const f=S.files.get(n);write(path.join(dir,n),f.bytes||f.text);}
 const finals=S.commands.filter(c=>c.sha&&!uses.has(c.name)&&!/\.(o|rel)$/.test(c.name));
 write(path.join(dir,'build.sh'),`#!/bin/sh\n# ${name}: every program of this game from the sources in this folder, without any JavaScript${/asm\.cjs/.test(text)?' but our own assembler':''}. Results are in build/ and are compared\n# with what the published game is made of. Written by tools/games.cjs export.\nset -e\ncd "$(dirname "$0")"\nMD=../../..\nmkdir -p build\n${S.commands.map(c=>c.line.map(quote).join(' ')).join('\n')}\nsha256sum -c build.sha256\n`,{mode:0o755});
 write(path.join(dir,'build.sha256'),[...new Set([...finals.map(c=>[c.sha,c.name]),...S.commands.flatMap(c=>c.parts||[])].map(([h,n])=>h+'  '+n+'\n'))].join(''));fresh();}
fs.writeFileSync=function(f,...x){const m=typeof f==='string'&&/\/((?:G3P-[A-Z]\w+-[\w-]+|A7800-(?:Demo|Game|Soumrak)|C64-Demo|XE-Soumrak|Apple2-(?:Demo|Honza)))\.js$/.exec(path.resolve(f));if(m){flush(m[1]);const z=require('zlib'),b=Buffer.concat([...String(x[0]).matchAll(/['"`]([A-Za-z0-9+\/=]{1000,})['"`]/g)].map(q=>z.gunzipSync(Buffer.from(q[1],'base64'))));write.call(fs,path.join(OUT,m[1],'published.sha256'),sha(b)+'  '+m[1]+'\n');return;}if(typeof f==='string'&&/\/karpaty\/dist\/karpaty\.bin$/.test(path.resolve(f))){flush('karpaty');write.call(fs,path.join(OUT,'karpaty','published.sha256'),sha(x[0])+'  karpaty.bin\n');return;}if(typeof f==='string'&&path.resolve(f).startsWith(path.resolve(__dirname,'../..')+path.sep)&&!path.resolve(f).startsWith(path.resolve(OUT)+path.sep))return;return write.call(fs,f,...x);};
