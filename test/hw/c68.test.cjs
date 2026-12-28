'use strict';
/* Built-in C: results checked on the 68000 core, disks, the same program on both machines. GPL-3.0-only. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const O=path.join(__dirname,'../../optional'),{compile,CError}=require(O+'/m68k/c68/MD-C68.js'),D=require(O+'/m68k/c68/Disk-Images.js'),{M68000}=require(O+'/m68k/M68K-Core.js'),{STMachine}=require(O+'/atari/ST-Machine.js'),{AmigaMachine}=require(O+'/amiga/Amiga-Machine.js');
const unpack=f=>new Uint8Array(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.join(O,f),'utf8').match(/='([^']+)'/)[1],'base64')));
function evaluate(source){
 const r=compile(source+'\nint main(void){return 0;}',{target:'amiga'}),mem=new Uint8Array(1<<20);mem.set(r.image,0x10000);
 const c=new M68000({read8:a=>mem[a],read16:a=>mem[a]<<8|mem[a+1],write8(a,v){mem[a]=v;},write16(a,v){mem[a]=v>>8;mem[a+1]=v;}}),f=r.functions.find(f=>f.name==='test');
 c.s=true;c.a[7]=0xf0000;c.a[5]=0x10000+r.dataAt+32766;mem[0xf0002]=0x80;c.pc=0x10000+f.from;c.ir=mem[c.pc]<<8|mem[c.pc+1];c.irc=mem[c.pc+2]<<8|mem[c.pc+3];let n=0;while(c.pc!==0x8000){assert.ok(n++<5e6&&!c.halted,'the program did not return');c.step();}assert.equal(c.a[7],0xf0004,'stack');return c.d[0];
}
const cases=[
 ['int test(void){return !(200)?1:2;}',2],['unsigned char g=200;int test(void){if(!g)return 1;else return 2;}',2],['int test(void){int a=5;return !!a&&!(a==4)||0;}',1],
 ['int test(void){int a=-7;return a/2*100+a%3;}',-301],['int test(void){unsigned int u=-1;return u/1000000;}',4294],['int test(void){return 100000*30000;}',-1294967296],['int a=70000,b=-70000;int test(void){return a*b;}',-605032704],
 ['int test(void){char c=200;unsigned char u=200;return c*1000+u;}',-55800],['int test(void){short s=40000;unsigned short u=40000;return s+u;}',14464],['int test(void){int i,s=0;for(i=0;i<10;i++){if(i==3)continue;if(i==8)break;s+=i;}return s;}',25],
 ['int f(int n){if(n<2)return n;return f(n-1)+f(n-2);}int test(void){return f(15);}',610],['int test(void){int s=0,i=0;do{switch(i){case 0:s+=1;case 1:s+=10;break;case 5:s+=1000;break;default:s+=100;}}while(++i<7);return s;}',0],
 ['struct P{char c;int x;short y[3];};struct P a[4];int test(void){struct P*p=a+2;p->x=5;p->y[1]=7;a[1]=*p;return a[1].x*100+a[1].y[1]*10+sizeof(struct P);}',582],['int m[3][4]={{1,2,3,4},{5,6,7,8},{9,10,11,12}};int test(void){int*p=m[1];return m[2][3]*100+p[2]+(int)sizeof(m);}',1255],
 ['char t[]="ahoj";int len(char*s){char*p=s;while(*p)p++;return p-s;}int test(void){return len(t)*10+len("a\\nb");}',43],['int c;int n(void){return c++;}int a[4];int test(void){a[n()]+=5;a[n()]++;return c*100+a[0]*10+a[1];}',251],
 ['enum{A=5,B,C=20};\n#define SIZE (B*2)\nint test(void){int z[SIZE];z[SIZE-1]=C;return z[11]+SIZE;}',32],['int test(void){int a=1;a<<=5;a|=3;a^=1;a>>=1;a%=11;return a-->5?a:-a;}',5],['int test(void){int a[3];int*p=a;*p++=1;*p++=2;*p=3;return p-a+*--p*10;}',21],['typedef unsigned char byte;int test(void){byte b=250;b+=10;return b;}',4]];
test('C: language results',()=>{
 for(const [s,want] of cases){const got=evaluate(s);if(s.includes('do{switch')){assert.equal(got,1+10+10+400+1000);continue;}assert.equal(got,want,s);}
});
test('C: errors carry the right line and a readable reason',()=>{
 for(const [s,line,re] of [['int main(void){\n int x\n x=1;\n}',2,/středník/],['int main(void){\n foo();\n}',2,/neznám funkci foo/],['int main(void){\n float x;\n}',2,/desetinná/],['int main(void){\n cls();\n}',2,/chce 1 parametr/],['int main(void){\n if(1){\n',3,/chybí/],['int f(void);\nint main(void){return f();}',1,/nemá tělo/],['int main(void){print(1,1,"čau",1);}',1,/bez diakritiky/],['int main(void){int a;int a;}',1,/už tady je/],['void x(void){}',1,/main/]])
  assert.throws(()=>compile(s),e=>{assert.ok(e instanceof CError,e.stack);assert.match(e.message,re);assert.equal(e.line,line,s);return true;});
});
test('C: every example runs on the ST, the STE and the Amiga from its own boot disk',()=>{
 for(const file of ['ultra','ahoj','hra']){
  const src=fs.readFileSync(path.join(O,'m68k/c68/examples',file+'.c'),'utf8'),a=compile(src,{target:'st'}),b=compile(src,{target:'amiga'});
  for(const [rom,ste] of [['atari/EmuTOS-192.js',false],['atari/EmuTOS-256.js',true]]){const d=D.blankST('T');D.addToST(d,'T.PRG',D.programPRG(a.image,a.bss),'AUTO');const m=new STMachine({rom:unpack(rom),ste,ram:512});m.insert(0,d,'t');for(let i=0;i<800;i++)m.runFrame();assert.ok(!m.cpu.halted&&m.cpu.pc<0x80000,file);assert.equal(m.res,0);assert.ok(new Set(m.pixels.subarray(0,128000)).size>=3,file);}
  const m=new AmigaMachine({rom:unpack('amiga/AROS-ROM.js'),ram:512});m.insert(0,D.bootADF(b.image,b.bss,'T'),'t');for(let i=0;i<900;i++)m.runFrame();assert.ok(!m.cpu.halted);assert.equal(m.bplcon[0],0x4200,file);
 }
});
test('C: a program returns to the Atari desktop',()=>{
 const p=compile('int main(void){cls(4);sound(0,440,10);vsync();return 0;}',{target:'st'}),d=D.blankST('T');D.addToST(d,'T.PRG',D.programPRG(p.image,p.bss),'AUTO');const run=disk=>{const m=new STMachine({rom:unpack('atari/EmuTOS-256.js'),ste:true,ram:1024});m.insert(0,disk,'t');for(let i=0;i<1100;i++)m.runFrame();return m;};
 const m=run(d),plain=run(D.blankST('T'));assert.ok(!m.cpu.halted);assert.equal(m.psg[8],0);let same=0;for(let i=0;i<128000;i++)if(m.pixels[i]===plain.pixels[i])same++;assert.ok(same>125000,'the same desktop: '+same);
});
test('disks: full floppy is refused without damage, names are cleaned, blank formats are valid',()=>{
 const s=D.blankST('X'),before=s.slice();assert.throws(()=>D.addToST(s,'a.bin',new Uint8Array(800000)),/místa/);assert.deepEqual(s,before);for(let i=0;i<111;i++)D.addToST(s,'f'+i,new Uint8Array(1));assert.throws(()=>D.addToST(s,'g',new Uint8Array(1)),/adresáři/);assert.equal(D.shortName('Žluťoučký kůň.txt'),'ZLUTOUCKTXT');
 const a=D.blankADF('X'),b=a.slice();assert.throws(()=>D.addToADF(a,'a',new Uint8Array(900000)),/místa/);assert.deepEqual(a,b);D.addToADF(a,'a',new Uint8Array(400000));assert.throws(()=>D.addToADF(a,'A',new Uint8Array(1)),/už na disketě/);assert.throws(()=>D.addToADF(new Uint8Array(901120),'a',new Uint8Array(1)),/OFS/);
});
