'use strict';
/* RACE SUB-87 for 8 bits: colours. Every machine has its own idea of the sea. GPL-3.0-only.
 * C64: the background register goes down through the shades of the VIC, between two of them their lines take turns. Rows of cells have their own metal and rock.
 * Atari: a new shade of water every four lines from 128 colours of GTIA, metal and rock change on the way too. Spectrum: bands of paper, rock and edge of a mission. */
const {table}=require('../sub87/art.cjs');
/* water: [line, colour] of the C64; ceiling and floor: rows of rock at the top and at the bottom; far: rows of the town */
const c64=[
 {water:[[0,3],[14,14],[62,6],[128,11],[154,0]],mid:12,far:11,rock:9,top:9,fire:10,edge:8},
 {water:[[0,13],[12,5],[64,11],[124,0]],mid:15,far:12,rock:9,top:9,fire:10,edge:8},
 {water:[[0,7],[10,8],[56,9],[120,0]],mid:15,far:12,rock:12,top:12,fire:10,edge:10},
 {water:[[0,0],[40,6],[96,4],[132,2],[160,8]],mid:15,far:11,rock:12,top:11,fire:7,edge:10},
 {water:[[0,6],[26,14],[60,3],[84,14],[116,6],[150,0]],mid:15,far:12,rock:4,top:4,fire:10,edge:3}];
/* keys: [line, hue * 16 + light], the shades between them are counted */
const xe=[
 {water:[[0,0x9e],[20,0x9a],[60,0x96],[110,0x82],[150,0x70],[176,0x70]],mid:0x0a,far:0x74,rock:0x26,top:0x26,fire:0x36,edge:0x2a},
 {water:[[0,0xbe],[24,0xb8],[70,0xa4],[120,0xb2],[176,0xa0]],mid:0x0a,far:0xb4,rock:0x34,top:0x34,fire:0x28,edge:0x1a},
 {water:[[0,0x1e],[20,0x28],[60,0x24],[110,0xf2],[176,0x20]],mid:0x0c,far:0x24,rock:0x08,top:0x06,fire:0x34,edge:0x3a},
 {water:[[0,0x50],[50,0x52],[90,0x62],[130,0x44],[160,0x38],[176,0x2a]],mid:0x0a,far:0x50,rock:0x44,top:0x54,fire:0x1a,edge:0x2a},
 {water:[[0,0x72],[30,0x78],[56,0xac],[80,0x8a],[110,0x66],[150,0x52],[176,0x60]],mid:0x0c,far:0x76,rock:0x78,top:0x76,fire:0x46,edge:0x9c}];
const zx=[
 {water:[1,1,1,1,1,0,0,0],rock:2,edge:14},{water:[4,0,0,0,0,0],rock:2,edge:10},{water:[2,2,0,0,0,0,0,0],rock:7,edge:15},{water:[0,0,0,0,0,0,1,3],rock:3,edge:14},{water:[1,1,1,0,0,0,0,0],rock:5,edge:13}];
/* every line of the C64 its colour; six lines around a border take turns */
const lines=m=>{const w=c64[m].water,o=table(200,y=>{let c=0;w.forEach(([l,v])=>{if(y>=l)c=v;});return y>=176?0:c;});for(const [i,[l,v]] of w.entries())if(i)for(let y=l-3-(l%8===4?1:0);y<l+3;y++)if(y>=0&&y<176)o[y]=y&1?w[i-1][1]:v;return o;};
const row=(q,r)=>r<(q.high||6)?q.top:r>=19?q.rock:r>=13?q.far:q.mid;
/* the Atari: 44 bands of four lines */
const bands=m=>{const w=xe[m].water;return table(44,b=>{const y=b*4;let i=0;while(i+2<w.length&&y>=w[i+1][0])i++;const [a,p]=w[i],[e,q]=w[i+1],t=Math.min(1,(y-a)/(e-a)),l=(p&15)+((q&15)-(p&15))*t,h=t<.5?p&0xf0:q&0xf0;let v=Math.floor(l/2),f=l/2-v;if(f>.5&&b&1||f>.8)v++;return h|v*2;});};
let RGB={};
const rgbs=n=>{if(!RGB[n]){const f=n==='xe'?require('../../../a7800/A7800-Machine.js').COLOURS:n==='c64'?[0x000000,0xffffff,0x813338,0x75cec8,0x8e3c97,0x56ac4d,0x2e2c9b,0xedf171,0x8e5029,0x553800,0xc46c71,0x4a4a4a,0x7b7b7b,0xa9ff9f,0x706deb,0xb2b2b2]:0;RGB[n]=n==='zx'?table(16,i=>{const k=i>7?255:192;return [i&2?k:0,i&4?k:0,i&1?k:0];}):n==='xe'?table(256,i=>[f[i]&255,f[i]>>8&255,f[i]>>16&255]):f.map(c=>[c>>16,c>>8&255,c&255]);}return RGB[n];};
function render(n,m,c,W,H){const R=rgbs(n);
 if(n==='zx'){const o=c.slice();for(let by=0;by<H;by+=4)for(let bx=0;bx<W;bx+=4){const t=new Array(16).fill(0);for(let i=0;i<16;i++)t[c[(by+(i>>2))*W+bx+(i&3)]]++;const s=t.map((v,i)=>[v,i]).filter(v=>v[0]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]),p=s[0][1],q=(s[1]||s[0])[1],d=(a,b)=>{const x=(a&7)^(b&7);return (x&1)+(x>>1&1)+(x>>2&1);};for(let i=0;i<16;i++){const k=(by+(i>>2))*W+bx+(i&3);o[k]=c[k]===p?p:c[k]===q?q:d(c[k],q)<d(c[k],p)?q:p;}const br=p&7?p&8:q&8;for(let i=0;i<16;i++){const k=(by+(i>>2))*W+bx+(i&3);o[k]=o[k]&7|br;}}return (x,y)=>{const X=(x-32)>>1,Y=(y-4)>>1;return X>=0&&X<W&&Y>=0&&Y<H?R[o[Y*W+X]]:[0,0,0];};}
 if(n==='c64'){const q=c64[m],w=lines(m);return (x,y)=>{const v=c[(y>=H?H-1:y)*W+(x>>1)],r=y>>3;return R[v===0?w[y]:v===1?1:v===2?row(q,r):r>=19||r<(q.high||6)&&m?q.edge:q.fire];};}
 const q=xe[m],w=bands(m);return (x,y)=>{if(y>=H)return [0,0,0];const v=c[y*W+(x>>1)],r=y>>3;return R[v===0?(y<176?w[y>>2]:0):v===1?0x0e:v===2?row(q,r):r>=19||r<6&&m?q.edge:q.fire];};}
module.exports={c64,xe,zx,lines,row,bands,render,rgbs};
