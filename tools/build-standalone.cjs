'use strict';
/* Složí index-standalone.html: všechny stránky, skripty, styly, fonty a obrázky v jednom souboru.
   Sdílené soubory jsou uvnitř jednou; stránka se z nich složí až při otevření. Bez závislostí. */
const fs=require('fs'),path=require('path').posix;
const ROOT=require('path').resolve(__dirname,'..');
const PAGES=['index.html','examples/index.html','examples/reader.html','examples/charts.html','examples/hospoda.html','optional/math/edu.html','optional/micror/index.html'];
const IMAGES=['arctic.svg','hospital.svg','spectrum.svg'];
const read=(f,enc='utf8')=>fs.readFileSync(ROOT+'/'+f,enc);
const files={},pages={},images={};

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
  return code.replace(/<\/(script)/gi,'<\\/$1').replace(/<!--/g,'<\\!--');
}
function put(page,ref,make){
  const file=path.join(path.dirname(page),ref);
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

// Běží uvnitř každé stránky: odkazy mezi stránkami vede přes hash rodiče, obrázky bere z balíku.
function bridge(page,known,images){
  if(parent.__mdjsDocument)window.MDJS_DOCUMENT=parent.__mdjsDocument;
  window.__mdjsBuildReader=doc=>parent.__mdjsBuildReader(doc);
  const resolve=href=>{
    try{
      const base='http://x/'+page,url=new URL(href,base);
      let file=url.origin==='http://x'?url.pathname.slice(1):'';
      if(!known.includes(file))file=known.slice(1).find(k=>String(href).split(/[?#]/)[0].endsWith('/'+k))||(known.includes(file)?file:'');
      return file;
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
// Běží v obalu. Bez vloženého dokumentu ukazuje MD.js, s ním úvodní obrazovku, Reader a editor.
function shell(){
  const byId=id=>document.getElementById(id);
  const packText=byId('pack').textContent,shellText=document.currentScript.textContent,css=byId('shell-css').textContent;
  const pack=JSON.parse(packText),known=Object.keys(pack.pages);
  const READER='examples/reader.html',EDITOR='examples/index.html';
  const embedded=byId('doc')?JSON.parse(byId('doc').textContent):null;

  window.__mdjsBuildReader=doc=>{
    const title=String(doc.title),end='</scr'+'ipt>';
    const clean={title,name:String(doc.name),encoding:String(doc.encoding),data:String(doc.data)};
    return '<!doctype html>\n<!-'+'-\n'+pack.license+'\n-'+'->\n<html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'
      +title.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</title>\n<style id="shell-css">'+css+'</style></head><body>\n<noscript>MD.js potřebuje JavaScript.</noscript>\n'
      +'<script type="application/json" id="doc">'+JSON.stringify(clean).replace(/</g,'\\u003c')+end+'\n'
      +'<script type="application/json" id="pack">'+packText+end+'\n<script>'+shellText+end+'\n</body></html>\n';
  };
  // Skrytý rámec pro MD-Export.js na stránkách mimo tento soubor.
  if(window.parent!==window&&location.hash==='#export'){
    addEventListener('message',event=>{
      if(event.source!==window.parent||!event.data||event.data.type!=='mdjs-export')return;
      event.source.postMessage({type:'mdjs-export-html',html:window.__mdjsBuildReader(event.data.doc)},'*');
    });
    window.parent.postMessage({type:'mdjs-export-ready'},'*');
    return;
  }

  let frame=null,intro=null,bar=null;
  const make=(tag,props,...children)=>{const n=Object.assign(document.createElement(tag),props);n.append(...children);return n;};
  async function decode(doc){
    const bytes=Uint8Array.from(atob(doc.data),c=>c.charCodeAt(0));
    if(doc.encoding==='base64')return new TextDecoder().decode(bytes);
    if(typeof DecompressionStream==='undefined')throw new Error('Tento prohlížeč neumí dokument rozbalit. Otevři soubor v novější verzi.');
    return new TextDecoder().decode(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  }
  const ready=embedded?decode(embedded).then(markdown=>{window.__mdjsDocument={title:embedded.title,name:embedded.name,markdown};}):null;

  function fullscreen(on){
    const go=on?document.documentElement.requestFullscreen:document.exitFullscreen;
    if(go)Promise.resolve(go.call(on?document.documentElement:document)).catch(()=>{});
  }
  // Stránka v rámci sama nepozná, že je obal na celé obrazovce.
  function markFullscreen(){
    const page=frame&&frame.contentDocument&&frame.contentDocument.documentElement;
    if(page)page.toggleAttribute('data-mdjs-fullscreen',!!document.fullscreenElement);
  }
  document.addEventListener('fullscreenchange',markFullscreen);
  function showIntro(){
    if(frame){keepText();frame.remove();frame=null;}
    if(bar)bar.hidden=true;
    document.title=embedded.title;
    const error=make('p',{className:'intro-error'});error.setAttribute('role','alert');
    const button=make('button',{type:'button',textContent:'Otevřít dokument'});
    intro=make('main',{className:'intro'},make('h1',{textContent:embedded.title}),button,error);
    intro.addEventListener('click',()=>{
      fullscreen(true);
      ready.then(()=>{location.hash=READER;},e=>{error.textContent=e.message;});
    });
    document.body.append(intro);button.focus();
  }
  function showBar(page){
    if(!bar){
      const go=(label,target)=>make('button',{type:'button',textContent:label,onclick:()=>{location.hash=target;}});
      const reader=go('Reader',READER),editor=go('Editor',EDITOR);
      const full=make('button',{type:'button',onclick:()=>fullscreen(!document.fullscreenElement)});
      const label=()=>{full.textContent=document.fullscreenElement?'Zavřít celou obrazovku':'Celá obrazovka';};
      document.addEventListener('fullscreenchange',label);label();
      bar=make('nav',{className:'bar'},make('strong',{textContent:embedded.title}),reader,editor,full);
      bar.setAttribute('aria-label','Dokument');
      bar.mark=current=>{reader.setAttribute('aria-pressed',String(current===READER));editor.setAttribute('aria-pressed',String(current===EDITOR));};
      document.body.prepend(bar);
    }
    bar.hidden=false;bar.mark(page);
  }
  // Úpravy z editoru přežijí přepnutí do Readeru i na jinou stránku.
  function keepText(){
    const get=frame&&frame.contentWindow&&frame.contentWindow.MDJS_GET_DOCUMENT;
    if(embedded&&get)Object.assign(window.__mdjsDocument,get());
  }
  async function show(){
    let page=decodeURIComponent(location.hash.slice(1));
    if(!known.includes(page)){
      if(embedded){if(!intro)showIntro();return;}
      page=known[0];
    }
    if(embedded){
      try{await ready;}catch(_){if(!intro)showIntro();return;}
      if(intro){intro.remove();intro=null;}
      keepText();showBar(page);
    }
    const args=[page,known,pack.images].map(x=>JSON.stringify(x).replace(/</g,'\\u003c')).join(',');
    const html=pack.pages[page]
      .replace(/@@FILE:([^@]+)@@/g,(_,file)=>pack.files[file])
      .replace(/<head>/i,()=>'<head><script>('+pack.bridge+')('+args+')</scr'+'ipt>');
    // Nový rámec pokaždé, aby historii prohlížeče řídil jen hash.
    const next=document.createElement('iframe');
    next.title='MD.js';next.allow='fullscreen; clipboard-write';
    next.addEventListener('load',()=>{markFullscreen();document.title=embedded&&page===READER?embedded.title:next.contentDocument.title||'MD.js';next.contentWindow.focus();});
    next.srcdoc=html;
    if(frame)frame.replaceWith(next);else document.body.append(next);
    frame=next;
  }
  addEventListener('hashchange',show);show();
}
const SHELL_CSS=`html,body{margin:0;height:100%;overflow:hidden;background:#091222;color:#e5edfa;font:16px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif}
body{display:flex;flex-direction:column}
iframe{display:block;width:100%;flex:1;min-height:0;border:0}
[hidden]{display:none!important}
button{font:650 14px system-ui,sans-serif;cursor:pointer;border-radius:8px}
button:focus-visible{outline:3px solid #e7ce87;outline-offset:2px}
.intro{flex:1;min-height:0;overflow:auto;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;padding:24px;text-align:center;cursor:pointer}
.intro h1{margin:auto 0 0;max-width:18em;font-size:clamp(34px,7vw,84px);line-height:1.08;letter-spacing:-.035em;overflow-wrap:anywhere;text-wrap:balance}
.intro button{margin:36px 0 auto;padding:14px 26px;font-size:17px;border:0;background:#80dbc9;color:#122436}
.intro button:hover{background:#9ce8d8}
.intro-error{color:#ffb4b4;margin:0}
.bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 14px;background:#13233a;border-bottom:1px solid #2f4360}
.bar strong{flex:1 1 9em;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bar button{padding:7px 13px;border:1px solid #496684;background:#203953;color:#e5edfa}
.bar button[aria-pressed=true]{background:#80dbc9;border-color:#80dbc9;color:#122436}`;
const license='Vytvořeno v MD.js, https://github.com/zbyso23/MD.js\n\n'+('MD.js:\n'+read('LICENSE').trim()+'\n\nKaTeX:\n'+read('optional/math/vendor/KATEX-LICENSE.txt').trim()).replace(/--/g,'- -');
const pack=JSON.stringify({pages,files,images,license,bridge:bridge.toString()}).replace(/</g,'\\u003c');
const out=`<!doctype html>
<!-- Generováno: npm run build:standalone. Needitovat ručně.
${license}
-->
<html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MD.js Lite</title>
<style id="shell-css">${SHELL_CSS}</style></head><body>
<noscript>MD.js potřebuje JavaScript.</noscript>
<script type="application/json" id="pack">${pack}</script>
<script>(${shell})()</script>
</body></html>
`;
fs.writeFileSync(ROOT+'/index-standalone.html',out);
console.log('index-standalone.html',(Buffer.byteLength(out)/1024).toFixed(0)+' kB,',PAGES.length,'stránek,',Object.keys(files).length,'souborů');
