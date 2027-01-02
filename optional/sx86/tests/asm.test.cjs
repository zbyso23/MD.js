'use strict';
/* The SX86 assembler against NASM, byte for byte. The vectors in asm-vectors.json were made by NASM, so the test itself
 * does not need it; node asm.test.cjs --update writes them again (needs nasm). */
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
const {assemble}=require('../development/asm.js'),FILE=path.join(__dirname,'asm-vectors.json');

function cases(){
 const r8=['al','cl','bh'],r16=['ax','cx','bp','di'],mem=['[bx+si]','[bx+di]','[bp+si]','[bp+di]','[si]','[di]','[bp]','[bx]','[0x1234]','[bx+5]','[bp-128]','[si+127]','[di+128]','[bx+si-129]','[es:di]','[cs:0x10]','[ss:bx+2]','[bx+0]','[bp+0]'];
 const out=[];const add=(...l)=>out.push(...l);
 for(const op of ['add','or','adc','sbb','and','sub','xor','cmp']){
  for(const a of r8){add(`${op} ${a}, bl`,`${op} ${a}, 5`);}for(const a of r16)add(`${op} ${a}, si`,`${op} ${a}, 5`,`${op} ${a}, -3`,`${op} ${a}, 1000`,`${op} ${a}, 0xFFFF`);
  for(const m of mem)add(`${op} ax, ${m}`,`${op} ${m}, dl`,`${op} word ${m}, 7`,`${op} byte ${m}, 200`);
 }
 for(const m of mem)add(`mov ax, ${m}`,`mov al, ${m}`,`mov ${m}, ax`,`mov ${m}, al`,`mov dx, ${m}`,`mov ${m}, ch`,`mov word ${m}, 300`,`mov byte ${m}, 3`,`mov ds, ${m}`,`mov ${m}, es`,`lea si, ${m}`,`les di, ${m}`,`lds si, ${m}`,`inc word ${m}`,`dec byte ${m}`,`push word ${m}`,`pop word ${m}`,`neg word ${m}`,`mul byte ${m}`,`test word ${m}, 9`,`xchg ${m}, bx`,`shl word ${m}, 1`,`sar byte ${m}, 3`,`shr word ${m}, cl`,`jmp ${m}`,`call ${m}`,`jmp far ${m}`,`call far ${m}`,`imul dx, ${m}, 10`);
 for(const a of r16)add(`mov ${a}, 0x1234`,`mov ${a}, -1`,`mov ${a}, bx`,`mov es, ${a}`,`mov ${a}, cs`,`inc ${a}`,`dec ${a}`,`push ${a}`,`pop ${a}`,`not ${a}`,`neg ${a}`,`mul ${a}`,`imul ${a}`,`div ${a}`,`idiv ${a}`,`xchg ax, ${a}`,`xchg ${a}, ax`,`xchg ${a}, dx`,`test ${a}, si`,`test ${a}, 0x80`,`imul ${a}, 100`,`imul ${a}, si, 1000`,`shl ${a}, 1`,`shl ${a}, 4`,`rol ${a}, cl`,`ror ${a}, 2`,`rcl ${a}, 1`,`rcr ${a}, 5`,`sar ${a}, 15`);
 for(const a of r8)add(`mov ${a}, 7`,`mov ${a}, dl`,`inc ${a}`,`not ${a}`,`mul ${a}`,`xchg ${a}, dl`,`test ${a}, 1`,`shr ${a}, 7`);
 add('push es','push cs','push ss','push ds','pop es','pop ss','pop ds','push 5','push -5','push 500','push word 5','int 0x21','int 60h','int 61h','ret','ret 4','retf','retf 2','enter 16, 0','leave','pusha','popa',
  'in al, 0x60','in ax, 0x40','in al, dx','in ax, dx','out 0x20, al','out 0x40, ax','out dx, al','out dx, ax','rep movsb','rep stosw','repe cmpsb','repne scasb','es movsb','lock inc word [bx]',
  'nop','iret','into','int3','cbw','cwd','wait','pushf','popf','sahf','lahf','movsb','movsw','cmpsb','cmpsw','stosb','stosw','lodsb','lodsw','scasb','scasw','insb','insw','outsb','outsw','xlatb','hlt','cmc','clc','stc','cli','sti','cld','std','daa','das','aaa','aas','aam','aad',
  'jmp 0x1000:0x2000','call 0xF000:0xFFF0','mov ax, 0D001h','mov ax, (2+3)*4 << 2','mov al, \'A\'','mov ax, \'AB\'');
 const programs=[
  'org 0x100\nstart:\n mov si, text\n call print\n mov ax, 0x4C00\n int 0x21\nprint:\n.next:\n lodsb\n test al, al\n jz .done\n mov ah, 0x0E\n int 0x10\n jmp .next\n.done:\n ret\ntext: db "Ahoj", 13, 10, 0\nlen equ $-text\n mov cx, len\n',
  'org 0x7C00\n jmp over\n times 200 db 0\nover:\n jmp short near_\nnear_:\n jmp over\n times 510-($-$$) db 0\n dw 0xAA55\n',
  'org 0x100\nw: dw 0\nk equ 5\np equ w+2\n mov ax, [bx+w]\n mov [si+p], ax\n add bx, w\n add bx, p\n add bx, k\n add bx, w-w\n push w\n push k\n imul ax, bx, w\n mov ax, [bp+w-w]\n',
  'a: jmp b\n times 126 nop\n jmp a\nb: jmp a\n jmp c\n times 127 nop\nc:\n',
  'x equ 5\nbuf resb 3\n align 4\nw: dw w, buf, x*2\n dd 0x12345678, w\n mov word [w+2], x\n mov bx, [buf+bx+x]\n loop w\n jcxz w\n jne w\n jg w\n call w\n jmp near w\n'];
 return [...out.map(l=>'cpu 186\nbits 16\n'+l+'\n'),...programs.map(p=>'cpu 186\nbits 16\n'+p)];
}
if(process.argv.includes('--update')){
 const t=fs.mkdtempSync(path.join(os.tmpdir(),'sx86asm-')),v=cases().map((source,i)=>{const s=path.join(t,i+'.asm'),b=path.join(t,i+'.bin');fs.writeFileSync(s,source);cp.execFileSync('nasm',['-f','bin','-w-all','-o',b,s]);return [source,fs.readFileSync(b).toString('hex')];});
 fs.writeFileSync(FILE,JSON.stringify(v)+'\n');fs.rmSync(t,{recursive:true});console.log(v.length,'vektorů');
}else{
 test('the same bytes as NASM',()=>{
  const wrong=[];for(const [source,hex] of JSON.parse(fs.readFileSync(FILE,'utf8'))){let got;try{got=Buffer.from(assemble(source).image).toString('hex');}catch(e){got=e.message;}if(got!==hex)wrong.push(source.split('\n').slice(2).join(' / ').slice(0,70)+' nasm '+hex.slice(0,40)+' my '+got.slice(0,60));}
  assert.deepStrictEqual(wrong.slice(0,25),[],wrong.length+' rozdílů');
 });
 test('mistakes are reported with the line',()=>{
  for(const bad of ['mov [bx], 1','mov al, bx','jz far_\n times 200 nop\nfar_:','mov ax, nothing','pop cs','mov [ax], bx','a:\na:','add al, 300','frob ax','shl ax, bx'])assert.throws(()=>assemble(bad),/řádek \d+/,bad);
 });
}
