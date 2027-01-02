const fs=require('fs'),assert=require('assert'),vm=require('vm');
const s=fs.readFileSync(__dirname+'/index.html','utf8');
const scripts=[...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(a=>a[1]);scripts.forEach(a=>new vm.Script(a));
let hits=0,reset=0,frames=0;
function elem(){return {classList:{add(){},remove(){}},addEventListener(k,f){this[k]=f},replaceChildren(){this.nodes=[]},append(n){this.nodes.push(n)}}}
const nodes={recLaunch:elem(),deck:elem(),choices:elem(),leave:elem(),msg:elem(),machine:elem()},canvas=elem();
nodes.machine.querySelectorAll=q=>q==='canvas'?[canvas]:[{textContent:'Hra THE DUSK',click(){hits++}}];
const window=elem(),root=elem(),document=Object.assign(elem(),{getElementById:k=>nodes[k],createElement:elem,documentElement:root});
root.requestFullscreen=async()=>document.fullscreenElement=root;document.exitFullscreen=()=>{document.fullscreenElement=null;document.fullscreenchange();return Promise.resolve()};
let cb;window.requestAnimationFrame=f=>{cb=f;return 1};window.cancelAnimationFrame=()=>{};
vm.runInNewContext(scripts.find(a=>a.includes('function arm(')),{window,document,clearTimeout,setTimeout});
const dream={onLine(){},ram:new Uint8Array(131072)};
window.movieMachine({reset(){reset++},dream});
for(let i=0;i<2;i++){
 nodes.recLaunch.onclick();nodes.choices.nodes[i].onclick();assert.equal(reset,i+1);assert.equal(hits,i);
 window.requestAnimationFrame(()=>frames++);cb();assert.equal(frames,i);
 if(i)nodes.deck.click({target:nodes.deck});else window.keydown({key:' ',code:'Space',preventDefault(){},stopImmediatePropagation(){}});
 cb();assert.equal(frames,i+1);assert.equal(hits,i+1);dream.ram[0xd8ec]=145;dream.onLine(0);assert.equal(dream.ram[0xd8eb],i*145);
 window.keydown({key:'Escape'});
}
console.log('PASS mock fullscreen, reset, pause, release, keyboard, click, movie flag, escape');
