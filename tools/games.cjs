#!/usr/bin/env node
'use strict';
/* Nástroj pro všechny naše hry a dema. node tools/games.cjs <příkaz> [hra ..]; bez hry platí pro všechny. GPL-3.0-only. */
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process'),LIST=require('./games/list.cjs'),M=require('./games/machine.cjs'),R=path.resolve(__dirname,'..'),OUT=path.join(R,'games');
const HELP=`node tools/games.cjs <příkaz> [hra ..]

  list                       hry, zdrojáky, výsledky a testy
  doctor                     co je nainstalované a co chybí
  build   [hra ..]           sestaví hru a přepíše publikované soubory
  export  [hra ..]           zapíše do games/ zdrojáky, jak jdou do překladače, a build.sh; hned je i přeloží
  check   [hra ..]           spustí build.sh v games/ a porovná výsledky
  verify  [hra ..]           sestaví hru v kopii a porovná ji na bajt s publikovanou
  test    [hra ..] [--full]  testy hry: rychlé; s --full i celé průchody (po velkých změnách)
  media   [složka] [hra ..]  opravdové soubory: .prg .xex .tap .a78 .st .adf .dsk
  shot    <soubor.js> [kroky] [obraz.png]   spustí hru a uloží obrázky
          kroky: 300 = čekej 300 snímků, fire up down left right = stisk, fire*50 = drž, s = obrázek
  fps     <soubor.js> [snímků]              obrázků za sekundu z karty G3P
  card    <soubor.js> [snímků]              příkazy, které karta dostává`;
const [,,cmd,...args]=process.argv,sh=(c,a,o={})=>cp.spawnSync(c,a,{cwd:R,stdio:'inherit',...o}),pick=l=>{const n=l.length?l:Object.keys(LIST);for(const k of n)if(!LIST[k]){console.error('Neznám hru '+k+'. Znám: '+Object.keys(LIST).join(', '));process.exit(2);}return n;},folder=f=>path.basename(f).replace(/\.js$|^(karpaty)\.(bin|rom)$/,'$1'),same=(a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b))===0;
const run=(g,cwd,env={})=>{const f=LIST[g].build,r=cp.spawnSync(/\.py$/.test(f)?'python3':'node',[path.join(cwd,f)],{cwd,encoding:'utf8',maxBuffer:1e9,env:{...process.env,...env}});if(r.status)console.error((r.stderr||r.stdout).slice(-3000));return !r.status;};
let bad=0;const say=(ok,...t)=>{if(!ok)bad++;console.log(ok?'ok    ':'CHYBA ',...t);};
const check=g=>{for(const f of LIST[g].plain?[]:LIST[g].out){const d=path.join(OUT,folder(f));if(!fs.existsSync(d)){say(false,folder(f),'není v games/');continue;}const t=fs.mkdtempSync(path.join(os.tmpdir(),'games-'));fs.cpSync(d,t,{recursive:true});const s=path.join(t,'build.sh');fs.writeFileSync(s,fs.readFileSync(s,'utf8').replace(/^MD=.*$/m,'MD='+R));const r=cp.spawnSync('sh',[s],{encoding:'utf8',maxBuffer:1e9});say(!r.status,folder(f),r.status?(r.stderr+r.stdout).slice(-600):'přeloženo z games/, '+(r.stdout.match(/: OK/g)||[]).length+' souborů sedí');fs.rmSync(t,{recursive:true});}};
const readme=()=>{const row=(k,v)=>`| **${v.title}**<br>\`${k}\` | [\`${v.src}/\`](../${v.src}/)${(v.also||[]).map(a=>`<br>[\`${a}\`](../${a})`).join('')} | ${v.plain?v.out.map(f=>'`'+path.basename(f)+'`').join('<br>'):v.out.map(f=>`[${folder(f)}](${folder(f)}/)`).join('<br>')} | ${v.tests.map(t=>`[${t}](../test/hw/${t}.test.cjs)`).join('<br>')} |`;fs.writeFileSync(path.join(OUT,'README.md'),`# Zdrojáky všech her a dem

Soubory \`G3P-*.js\`, \`A7800-*.js\` a podobné, které načítají stránky, jsou **sestavené hry**, ne zdrojáky. Zdrojáky jsou na dvou místech:

1. **Psané ručně** (druhý sloupec): céčko, assembler, mapy, kresby a hudba. Tady se hra mění.
2. **Úplné pro každý stroj** (třetí sloupec): složka v \`games/\` se všemi \`.c\`, \`.h\`, \`.s\`, \`.a65\` a linker skripty přesně tak, jak jdou do překladače, včetně dat, která vyrobily skripty. \`build.sh\` je přeloží jen pomocí \`gcc\`, \`cc65\` nebo \`sdcc\` a porovná výsledek s tím, z čeho je publikovaná hra. Tyhle složky se neupravují ručně, obnoví je \`export\`.

Na zabalení do disku, kazety nebo cartridge a na data pro kartu G3P slouží \`build.cjs\` ve složce hry.

| Hra | Psané zdrojáky | Úplné pro každý stroj | Testy |
|---|---|---|---|
${Object.entries(LIST).map(([k,v])=>row(k,v)).join('\n')}

## Nástroj

\`\`\`
${HELP}
\`\`\`

Příklad: \`node tools/games.cjs build boxer\`, \`node tools/games.cjs export boxer\`, \`node tools/games.cjs verify boxer\`, \`node tools/games.cjs test boxer\`.

Překladače na Debianu a Ubuntu: \`apt install gcc-m68k-linux-gnu cc65 sdcc\`. Co chybí, řekne \`node tools/games.cjs doctor\`. V \`build.sh\` pro ZX se čeká knihovna v \`/usr/share/sdcc/lib/z80\`.
`);};
const DO={
 list(){for(const [k,v] of Object.entries(LIST))console.log(`${k.padEnd(13)}${v.title}\n${' '.repeat(13)}zdrojáky ${v.src}/${v.also?' + '+v.also.join(', '):''}\n${' '.repeat(13)}výsledky ${v.out.map(folder).join(', ')}\n${' '.repeat(13)}testy    ${v.tests.map(t=>t+'.test.cjs').join(', ')}\n`);},
 doctor(){const has=c=>!cp.spawnSync('sh',['-c','command -v '+c]).status;for(const [n,c,p] of [['m68k','m68k-linux-gnu-gcc','gcc-m68k-linux-gnu'],['cc65','cc65','cc65'],['sdcc','sdcc','sdcc'],['python','python3','python3'],['zvuky (jen pro nové sound.bin.gz)','espeak-ng','espeak-ng'],['zvuky (jen pro nové sound.bin.gz)','ffmpeg','ffmpeg']])console.log(has(c)?'ok    ':'chybí ',c.padEnd(22),has(c)?'':'apt install '+p,'· '+n);const pil=!cp.spawnSync('python3',['-c','import PIL']).status;console.log(pil?'ok    ':'chybí ','Pillow'.padEnd(22),pil?'':'pip install pillow','· dema MDJS-ULTRA');console.log('\nNode.js '+process.version+'. Přeložené hry a testy her překladače nepotřebují.');},
 build(l){for(const g of pick(l))say(run(g,R),g,LIST[g].out.map(folder).join(', '));},
 export(l){for(const g of pick(l)){if(LIST[g].plain){console.log('      ',g,'má zdrojáky přímo v',LIST[g].src);continue;}say(run(g,R,{GAMES_OUT:OUT,NODE_OPTIONS:'--require '+path.join(__dirname,'games/trace.cjs')}),g,'→ games/');check(g);}readme();},
 check(l){for(const g of pick(l))check(g);},
 verify(l){const t=fs.mkdtempSync(path.join(os.tmpdir(),'verify-'));for(const d of ['optional','zx','package.json'])fs.cpSync(path.join(R,d),path.join(t,d),{recursive:true});for(const g of pick(l)){if(!run(g,t)){say(false,g,'se nesestaví');continue;}for(const f of LIST[g].out)say(same(M.payload(path.join(R,f)),M.payload(path.join(t,f))),folder(f),'ze zdrojáků stejný jako publikovaný');}fs.rmSync(t,{recursive:true});},
 test(l){const full=l.includes('--full');if(full)process.env.FULL='1';const r=sh('node',['--test','--test-reporter=spec',...new Set(pick(l.filter(v=>v!=='--full')).flatMap(g=>LIST[g].tests).map(t=>`test/hw/${t}.test.cjs`))]);bad+=r.status?1:0;},
 media(l){const d=path.resolve(l[0]&&!LIST[l[0]]?l.shift():'media');fs.mkdirSync(d,{recursive:true});for(const g of pick(l))for(const f of LIST[g].out){const n=/\.js$/.test(f)?folder(f)+M.EXT[M.kindOf(f)]:path.basename(f).replace(/\.gz$/,'');fs.writeFileSync(path.join(d,n),M.payload(f));console.log(path.join(d,n));}},
 shot([f,steps='900 s fire 200 s',to='shot.png']){const q=M.open(f),J={up:1,down:2,left:4,right:8,fire:128},shots=[];let w=0;for(const s of steps.split(/[\s,]+/)){if(s==='s'){shots.push(q.m.pixels.slice());w=q.m.width||(q.kind==='zx'?320:Math.round(Math.sqrt(q.m.pixels.length*4/3)));}else if(/^\d+$/.test(s))q.run(+s);else{const [n,k]=s.split('*'),v=n.split('+').reduce((a,j)=>a|J[j],0);if(!v)throw new Error('neznám krok '+s);q.stick(v);q.run(+k||6);q.stick(0);q.run(10);}}if(!shots.length)shots.push(q.m.pixels.slice());M.png(shots,w||q.m.width||320,Math.min(3,shots.length),to);console.log(to,shots.length,'obrázků');},
 fps([f,n=1500]){const q=M.open(f);q.run(600);const c=q.card();if(!c)throw new Error('hra nepoužívá kartu G3P');let a=c.stats.frames,b=c.stats.bytes;for(let i=0;i<+n;i+=250){q.run(250);const x=q.card().stats;console.log(String(i+850).padStart(6),((x.frames-a)/250*q.hz).toFixed(1).padStart(6),'obr/s',((x.bytes-b)/Math.max(1,x.frames-a)|0),'B na obraz');a=x.frames;b=x.bytes;}},
 card([f,n=1200]){const q=M.open(f),g=q.card(),ex=g.execute.bind(g),count=new Map(),last=[];g.execute=(op,len,x)=>{const r=ex(op,len,x);if(x===undefined||x<0){const k='0x'+op.toString(16).padStart(2,'0'),c=count.get(k)||[0,0];c[0]++;c[1]+=len;count.set(k,c);last.push(k+'('+len+')');if(last.length>12)last.shift();}return r;};try{q.run(+n);}catch(e){console.log(e.message+', poslední: '+last.join(' '));bad++;}for(const [k,[c,b]] of [...count].sort((a,b)=>b[1][0]-a[1][0]))console.log(k,String(c).padStart(8),'×',String(b).padStart(9),'B');}};
if(!DO[cmd]){console.log(HELP);process.exit(cmd&&!/help/.test(cmd)?2:0);}DO[cmd](args);process.exitCode=bad?1:0;
