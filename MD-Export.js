/* MD.js "Export as Reader": z Markdownu udělá jedno samostatné HTML s Readerem i editorem.
 * Obsah se ukládá jako gzip + base64, takže na znacích v dokumentu nezáleží.
 * Výsledný soubor skládá obal index-standalone.html: uvnitř něj přímo, jinde přes skrytý rámec.
 */
(function(root){
  'use strict';
  const DEFAULT_TITLE='MD.js Reader',MAX_BYTES=4*1024*1024;
  const scriptBase=typeof document!=='undefined'&&document.currentScript&&document.currentScript.src?new URL('.',document.currentScript.src).href:'';

  function toBase64(bytes){
    let text='';
    for(let i=0;i<bytes.length;i+=0x8000)text+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));
    return btoa(text);
  }
  async function encode(markdown){
    const bytes=new TextEncoder().encode(markdown);
    if(typeof CompressionStream==='undefined')return {encoding:'base64',data:toBase64(bytes)};
    const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
    return {encoding:'gzip+base64',data:toBase64(new Uint8Array(await new Response(stream).arrayBuffer()))};
  }
  // UTF-8, UTF-16 podle BOM, jinak starší české soubory ve windows-1250.
  function decodeText(buffer){
    const b=new Uint8Array(buffer);
    if(b[0]===0xff&&b[1]===0xfe)return new TextDecoder('utf-16le').decode(b);
    if(b[0]===0xfe&&b[1]===0xff)return new TextDecoder('utf-16be').decode(b);
    try{return new TextDecoder('utf-8',{fatal:true}).decode(b);}
    catch(_){return new TextDecoder('windows-1250').decode(b);}
  }
  function fileName(title){
    const slug=title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^[-.]+|[-.]+$/g,'').slice(0,75);
    return (slug||'MD.js-Reader')+'.html';
  }
  function buildHTML(doc){
    if(typeof root.__mdjsBuildReader==='function')return Promise.resolve(root.__mdjsBuildReader(doc));
    return new Promise((resolve,reject)=>{
      const frame=document.createElement('iframe');
      frame.hidden=true;frame.src=scriptBase+'index-standalone.html#export';
      const finish=(fn,value)=>{clearTimeout(timer);root.removeEventListener('message',onMessage);frame.remove();fn(value);};
      const onMessage=event=>{
        if(event.source!==frame.contentWindow||!event.data)return;
        if(event.data.type==='mdjs-export-ready')frame.contentWindow.postMessage({type:'mdjs-export',doc},'*');
        if(event.data.type==='mdjs-export-html')finish(resolve,event.data.html);
      };
      const timer=setTimeout(()=>finish(reject,new Error('Nenašel jsem index-standalone.html. Musí ležet vedle index.html.')),20000);
      root.addEventListener('message',onMessage);
      document.body.append(frame);
    });
  }
  async function create({markdown,title,name}){
    if(typeof markdown!=='string'||!markdown.trim())throw new Error('Dokument je prázdný.');
    if(new Blob([markdown]).size>MAX_BYTES)throw new Error('Dokument je větší než 4 MB.');
    const finalTitle=(title||'').trim().slice(0,120)||DEFAULT_TITLE;
    const doc=Object.assign({title:finalTitle,name:name||'dokument.md'},await encode(markdown));
    return {html:await buildHTML(doc),fileName:fileName(finalTitle)};
  }
  function download(html,name){
    const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  }

  const CSS=`.md-export{width:min(560px,92vw);box-sizing:border-box;border:1px solid #365371;border-radius:14px;padding:24px;background:#13233a;color:#e5edfa;font:15px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif}
.md-export::backdrop{background:#050b16b8}
.md-export h2{margin:0 0 6px;font-size:21px;color:inherit}
.md-export p{margin:0 0 16px;color:#afc2db;font-size:14px}
.md-export label{display:block;font-weight:650;margin:0 0 6px}
.md-export input[type=text],.md-export textarea{box-sizing:border-box;width:100%;padding:10px 12px;border:1px solid #496684;border-radius:8px;background:#0c1a2d;color:#e5edfa;font:inherit;margin:0 0 16px}
.md-export textarea{height:150px;resize:vertical;font:13px/1.5 ui-monospace,Consolas,monospace}
.md-export-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 16px}
.md-export-row span{color:#afc2db;font-size:14px;overflow-wrap:anywhere}
.md-export button{font:650 14px system-ui,sans-serif;padding:10px 15px;border-radius:8px;border:1px solid #496684;background:#203953;color:#e5edfa;cursor:pointer}
.md-export button.main{background:#80dbc9;border-color:#80dbc9;color:#122436}
.md-export button:disabled{opacity:.6;cursor:default}
.md-export :focus-visible{outline:3px solid #e7ce87;outline-offset:1px}
.md-export-end{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px}
.md-export .md-export-error{color:#ffb4b4;margin:0 0 14px}.md-export .md-export-error:empty{display:none}
@media print{.md-export{display:none}}`;
  function node(tag,props,...children){const n=Object.assign(document.createElement(tag),props||{});n.append(...children);return n;}

  /* options.getDocument(): {markdown,name} z editoru. Bez něj okno nabídne vložení textu. */
  function open(options={}){
    if(!document.getElementById('md-export-css'))document.head.append(node('style',{id:'md-export-css',textContent:CSS}));
    let picked=null;
    const title=node('input',{type:'text',id:'md-export-title',maxLength:120,placeholder:DEFAULT_TITLE,autocomplete:'off'});
    const file=node('input',{type:'file',accept:'.md,.markdown,.txt,text/markdown,text/plain',hidden:true});
    const info=node('span',{textContent:options.getDocument?'Použije se obsah editoru.':'Nebo vlož text níže.'});
    const text=options.getDocument?null:node('textarea',{id:'md-export-text',spellcheck:false});
    const error=node('p',{className:'md-export-error'});error.setAttribute('role','alert');
    const go=node('button',{type:'submit',className:'main',textContent:'Stáhnout HTML'});
    const form=node('form',{method:'dialog'},
      node('h2',{id:'md-export-heading',textContent:'Export as Reader'}),
      node('p',{textContent:'Vznikne jeden HTML soubor s dokumentem, Readerem i celým editorem. Funguje offline.'}),
      node('label',{htmlFor:'md-export-title',textContent:'Název na úvodní obrazovce'}),title,
      node('div',{className:'md-export-row'},node('button',{type:'button',textContent:options.getDocument?'Vybrat jiný .md soubor':'Vybrat .md soubor',onclick:()=>file.click()}),info,file),
      ...(text?[node('label',{htmlFor:'md-export-text',textContent:'Markdown'}),text]:[]),
      error,
      node('div',{className:'md-export-end'},node('button',{type:'button',textContent:'Zrušit',onclick:()=>dialog.close()}),go));
    const dialog=node('dialog',{className:'md-export'},form);
    dialog.setAttribute('aria-labelledby','md-export-heading');
    dialog.addEventListener('close',()=>dialog.remove());
    if(text)text.addEventListener('input',()=>{if(picked){picked=null;info.textContent='Upravený text';}});
    file.addEventListener('change',async()=>{
      const f=file.files[0];file.value='';if(!f)return;
      error.textContent='';
      if(f.size>MAX_BYTES){error.textContent='Soubor je větší než 4 MB.';return;}
      try{picked={markdown:decodeText(await f.arrayBuffer()),name:f.name};info.textContent=f.name;if(text)text.value=picked.markdown;}
      catch(e){error.textContent='Soubor se nepodařilo přečíst: '+e.message;}
    });
    form.addEventListener('submit',async event=>{
      event.preventDefault();error.textContent='';
      go.disabled=true;go.textContent='Připravuji…';
      try{
        const source=picked||(options.getDocument?options.getDocument():{markdown:text.value,name:'dokument.md'});
        const result=await create({markdown:source.markdown,name:source.name,title:title.value});
        download(result.html,result.fileName);dialog.close();
      }catch(e){error.textContent=e.message;}
      finally{go.disabled=false;go.textContent='Stáhnout HTML';}
    });
    document.body.append(dialog);dialog.showModal();title.focus();
  }
  const api=Object.freeze({open,create,encode,decodeText,fileName,DEFAULT_TITLE});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MDExport=api;
})(typeof window!=='undefined'?window:globalThis);
