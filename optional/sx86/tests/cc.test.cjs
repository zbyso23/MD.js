'use strict';
/* the same C program on both processors: it leaves its results in an array */
const test=require('node:test'),assert=require('node:assert');
const cc86=require('../development/cc86.js'),cc68=require('../development/cc68k-dream.js'),{SX86}=require('../emu/sx86-core.js'),{M68000}=require('../emu/m68k-core.js');
const SOURCE=`
struct point { int x; int y; };
int out[24]; char text[]="SX86"; int table[5]={5,-4,3,-2,1}; struct point p; int total=100;
int fib(int n){ return n<2?n:fib(n-1)+fib(n-2); }
void put(int i,int v){ out[i]=v; }
int sum(int *a,int n){ int s=0; while(n--) s+=*a++; return s; }
int main(){
  int i, k=0, local[4]={1,2,3,4}; unsigned u=40000; char c=200; unsigned char d=200;
  put(0,fib(10)); put(1,sum(table,5)); put(2,sum(local,4)); put(3,1234/7); put(4,-1234%7); put(5,u/7); put(6,c); put(7,d);
  for(i=0;i<20;i++){ if(i==3) continue; if(i==9) break; k+=i; } put(8,k);
  p.x=6; p.y=7; put(9,p.x*p.y);
  switch(text[1]){ case 'X': put(10,1); break; default: put(10,2); }
  i=5; do { total+=i*i; } while(--i>0); put(11,total);
  put(12,-32>>2); put(13,(3<<4)|1); put(14,i++ + ++i); put(15,text[3]&&!i||i>1);
  put(16,sizeof(struct point)>0); put(17,'A'+1);
  return 0;
}`;
const WANT=[55,3,10,176,-2,5714,-56,200,33,42,1,155,-8,49,2,1,1,66];
test('C on SX86',()=>{
 const {image,symbols}=cc86.compile(SOURCE),mem=new Uint8Array(1<<20),cpu=new SX86(mem);mem.set(image,0x100);cpu.setSeg(1,0);cpu.ip=0x100;cpu.r[4]=0xfffe;
 for(let i=0;i<1e6&&!cpu.halted;i++)cpu.step();assert.ok(cpu.halted);
 const at=symbols.g_out??symbols.get('g_out');assert.deepStrictEqual(WANT.map((_,i)=>(mem[at+i*2]|mem[at+i*2+1]<<8)<<16>>16),WANT);
});
test('asm() and ports of SX86',()=>{
 const out=[],mem=new Uint8Array(1<<20),cpu=new SX86(mem,{out8:(p,v)=>out.push(p,v)});mem.set(cc86.compile('int main(){ outb(0xE9,65); asm("mov al,66"); asm("out 0xE9,al"); return 0; }').image,0x100);cpu.setSeg(1,0);cpu.ip=0x100;cpu.r[4]=0xfffe;for(let i=0;i<1000&&!cpu.halted;i++)cpu.step();assert.deepStrictEqual(out,[233,65,233,66]);
});
test('C on M68000-D',()=>{
 const built=cc68.compile(SOURCE.replace('unsigned u=40000','unsigned u=40000')+''),mem=new Uint8Array(1<<20),seen=[];
 const bus={read8:a=>mem[a],read16:a=>mem[a]<<8|mem[a+1],write8:(a,v)=>{mem[a]=v;},write16:(a,v)=>{mem[a]=v>>8;mem[a+1]=v;},aline:op=>{seen.push(op);return true;}};
 const cpu=new M68000(bus);mem.set([0,8,0,0,0,0,16,0]);mem.set(built.image,0x1000);cpu.reset();
 for(let i=0;i<1e6;i++){if(cpu.ir===0x60fe)break;cpu.step();}assert.strictEqual(cpu.ir,0x60fe,'the program ends in its loop');
 const out=built.globals.find(g=>g.name==='out'),base=0x1000+built.dataAt+out.at,v=i=>(mem[base+i*4]<<24|mem[base+i*4+1]<<16|mem[base+i*4+2]<<8|mem[base+i*4+3]);
 assert.deepStrictEqual(WANT.map((_,i)=>v(i)),WANT);
 const own=cc68.compile('int main(){ asm("d.matid"); return 0; }');mem.set(own.image,0x1000);cpu.reset();for(let i=0;i<1000&&cpu.ir!==0x60fe;i++)cpu.step();assert.deepStrictEqual(seen,[0xa000]);
});
