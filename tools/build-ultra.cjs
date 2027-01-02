'use strict';
/* Složí index-ultra.html: celé MD.js Ultra (dokumenty, laboratoře, PC, ZX, Blocks) v jednom souboru.
   Sdílené soubory jsou uvnitř jednou; stránka se z nich složí až při otevření. Bez závislostí. */
const fs=require('fs'),path=require('path').posix;
const ROOT=require('path').resolve(__dirname,'..');
const PAGES=['index.html','examples/index.html','examples/reader.html','examples/charts.html','optional/blockly/index.html','optional/math/edu.html','optional/micror/index.html','optional/pc/index.html','optional/pc/dream.html','optional/atari/index.html','optional/amiga/index.html','optional/amiga/shadows.html','optional/c64/index.html','optional/a7800/index.html','optional/atari8/index.html','optional/apple2/index.html','optional/studio/index.html','optional/sx86/index.html','zx-ultra.html','zx-screen-demo.html','zx-in-markdown.html'];
const DATA=['zx/demos/CHECKER.SCR'];
const IMAGES=['arctic.svg','hospital.svg','spectrum.svg'];
const read=(f,enc='utf8')=>fs.readFileSync(ROOT+'/'+f,enc);
const files={},pages={},images={},data={};

function css(file){
  return read(file).replace(/url\(\s*["']?([^"')]+)["']?\s*\)/g,(all,url)=>{
    if(/^(data:|#)/.test(url))return all;
    if(!url.endsWith('.woff2'))throw new Error('Neznámý zdroj v '+file+': '+url);
    return 'url(data:font/woff2;base64,'+read(path.join(path.dirname(file),url),'base64')+')';
  });
}
function js(file){
  let code=read(file);
  if(file==='MD-Encyclopedia.js'){
    // Vložený skript nemá src a adresa about:srcdoc nejde použít jako základ URL.
    if(!code.includes('root.location.href'))throw new Error('MD-Encyclopedia.js: scriptBase se změnil, uprav generátor');
    code=code.replace('root.location.href','document.baseURI');
  }
  if(file==='optional/blockly/MD-Blocks-UI.js'){
    if(!code.includes('(location.search)'))throw new Error('MD-Blocks-UI.js: čtení presetu se změnilo, uprav generátor');
    code=code.replace('(location.search)','(window.__pageSearch||location.search)');
  }
  return code.replace(/<\/(script)/gi,'<\\/$1').replace(/<!--/g,'<\\!--');
}
function put(page,ref,make){
  const file=path.join(path.dirname(page),ref);
  if(file.startsWith('zx/vendor/')&&!fs.existsSync(ROOT+'/'+file))throw new Error('Chybí '+file+': spusť python3 zx/fetch-assets.py');
  if(!(file in files))files[file]=make(file);
  return '@@FILE:'+file+'@@';
}
for(const page of PAGES){
  const html=read(page)
    .replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,(_,ref)=>'<style>'+put(page,ref,css)+'</style>')
    .replace(/<script src="([^"]+)"><\/script>/g,(_,ref)=>'<script>'+put(page,ref,js)+'</script>');
  if(/<script[^>]*\ssrc=|<link[^>]*stylesheet/.test(html))throw new Error('Nevložený soubor v '+page);
  pages[page]=html;
}
for(const name of IMAGES)images[name]='data:image/svg+xml;base64,'+read('examples/assets/'+name,'base64');
for(const file of DATA)data[file]=read(file,'base64');

// Běží uvnitř každé stránky: odkazy mezi stránkami vede přes hash rodiče, obrázky bere z balíku.
function bridge(page,known,images,search,data){
  window.__pageSearch=search;
  const nativeFetch=window.fetch.bind(window);
  window.fetch=(url,...rest)=>{
    if(typeof url==='string'&&Object.prototype.hasOwnProperty.call(data,url))return Promise.resolve(new Response(Uint8Array.from(atob(data[url]),c=>c.charCodeAt(0))));
    return nativeFetch(url,...rest);
  };
  const resolve=href=>{
    try{
      const base='http://x/'+page,url=new URL(href,base);
      let file=url.origin==='http://x'?url.pathname.slice(1):'';
      if(!known.includes(file))file=known.slice(1).find(k=>String(href).split(/[?#]/)[0].endsWith('/'+k))||(known.includes(file)?file:'');
      return file&&file+url.search;
    }catch(_){return '';}
  };
  const address=file=>parent.location.href.split('#')[0]+'#'+file;
  const nativeOpen=window.open.bind(window);
  window.open=(url,...rest)=>{const file=url&&resolve(String(url));return nativeOpen(file?address(file):url,...rest);};
  document.addEventListener('click',e=>{
    const a=e.target.closest&&e.target.closest('a[href]');
    if(!a||a.hasAttribute('download'))return;
    const href=a.getAttribute('href');
    if(href[0]==='#')return;
    const file=resolve(href);
    if(!file)return;
    e.preventDefault();
    if(e.ctrlKey||e.metaKey||e.shiftKey)nativeOpen(address(file),'_blank');else parent.location.hash=file;
  });
  document.addEventListener('error',e=>{
    const img=e.target;
    if(!img||img.tagName!=='IMG')return;
    const data=images[(img.getAttribute('src')||'').split('/').pop()];
    if(data&&img.src!==data)img.src=data;
  },true);
}
// Běží v obalu.
function shell(){
  const pack=JSON.parse(document.getElementById('pack').textContent),known=Object.keys(pack.pages);
  let frame=null;
  function show(){
    const [name,query]=decodeURIComponent(location.hash.slice(1)).split('?');
    let page=name;
    if(!known.includes(page))page=known[0];
    const args=[page,known,pack.images,query?'?'+query:'',pack.data].map(x=>JSON.stringify(x).replace(/</g,'\\u003c')).join(',');
    const html=pack.pages[page]
      .replace(/@@FILE:([^@]+)@@/g,(_,file)=>pack.files[file])
      .replace(/<head>/i,()=>'<head><script>('+pack.bridge+')('+args+')</scr'+'ipt>');
    // Nový rámec pokaždé, aby historii prohlížeče řídil jen hash.
    const next=document.createElement('iframe');
    next.title='MD.js';next.allow='fullscreen *; clipboard-write *; clipboard-read *; autoplay *; gamepad *; midi *';
    next.addEventListener('load',()=>{document.title=next.contentDocument.title||'MD.js';next.contentWindow.focus();});
    next.srcdoc=html;
    if(frame)frame.replaceWith(next);else document.body.append(next);
    frame=next;
  }
  addEventListener('hashchange',show);show();
}
const pack=JSON.stringify({pages,files,images,data,bridge:bridge.toString()}).replace(/</g,'\\u003c');
const license=f=>read(f).trim().replace(/--/g,'- -');
const out=`<!doctype html>
<!-- Generováno: npm run build:ultra. Needitovat ručně. Zdroje: větev ultra, https://github.com/zbyso23/MD.js/tree/ultra
Licence a výhrady: LICENSING.md a THIRD-PARTY-NOTICES.md. Autorské hlavičky zůstávají u jednotlivých souborů.

KaTeX:
${license('optional/math/vendor/KATEX-LICENSE.txt')}

MinZX (David Crespo Tascón) a Z80 (Molly Howell):
${license('zx/vendor/LICENSE')}

OpenSE BASIC 3.2.1 (ZX ROM, beze změn): (c) 1981 Nine Tiles Networks Ltd, 2011-2020 Source Solutions, Inc.
GPL-2.0-or-later nebo CC BY-SA 3.0, https://creativecommons.org/licenses/by-sa/3.0/
Zdroják a texty licencí: https://github.com/zbyso23/MD.js/tree/ultra/zx/roms/opense-basic

${license('optional/pc/licenses/DEBUG-LICENSE.txt')}

Soubor jako celek: GPL-3.0 (PC-BIOS.js vychází z DOSBox-X). Vlastní kód MD.js: MIT.

Hry ROGUE (bootRogue) a BRICKS (bricks):
${license('optional/pc/phase4/games/LICENSE-nanochess.txt')}

EmuTOS 1.4 (ROM pro Atari ST a STE, beze změn): GPL-2.0-or-later. Zdroják a licence:
https://github.com/zbyso23/MD.js/tree/ultra/optional/atari/licenses

AROS Universal Kickstart r6 (ROM pro Amigu, beze změn): AROS Public License 1.1. Licence, oznámení a odkaz na zdroják:
https://github.com/zbyso23/MD.js/tree/ultra/optional/amiga/licenses

FreeDOS 1.4 na vložených disketách: jádro 2043, FreeCOM 0.86 a pomocné programy, GPL.
Zdrojáky, text GPL a soupis souborů: https://github.com/zbyso23/MD.js/tree/ultra/optional/pc/licenses
-->
<html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MD.js Ultra</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#091222}iframe{display:block;width:100%;height:100%;border:0}</style></head><body>
<noscript>MD.js potřebuje JavaScript.</noscript>
<script type="application/json" id="pack">${pack}</script>
<script>(${shell})()</script>
</body></html>
`;
fs.writeFileSync(ROOT+'/index-ultra.html',out);
console.log('index-ultra.html',(Buffer.byteLength(out)/1024).toFixed(0)+' kB,',PAGES.length,'stránek,',Object.keys(files).length,'souborů');
