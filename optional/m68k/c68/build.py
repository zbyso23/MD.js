#!/usr/bin/env python3
"""Compile the library of the built-in C for both machines into C68-Runtime.js. GPL-3.0-only.
Needs gcc-m68k-linux-gnu. Not needed to run MD.js.
"""
from pathlib import Path
import base64,colorsys,math,re,subprocess,tempfile
HERE=Path(__file__).resolve().parent;ROM=(HERE.parents[2]/'zx/roms/zx48.rom').read_bytes()
PAL=[0x000,0xfff,0xf33,0x3c3,0x36f,0xfe3,0xe4e,0x3ee,0x888,0xccc,0x811,0x161,0x127,0xf82,0x928,0x07a]
plain={0:'`',0x0b:'-',0x0c:'=',0x0d:'\\',0x1a:'[',0x1b:']',0x29:';',0x2a:"'",0x38:',',0x39:'.',0x3a:'/',0x40:' ',0x41:'\b',0x42:'\t',0x43:'\r',0x44:'\r',0x45:'\x1b',0x46:'\x7f'}
for first,text in ((1,'1234567890'),(0x10,'qwertyuiop'),(0x20,'asdfghjkl'),(0x31,'zxcvbnm')):plain.update({first+i:c for i,c in enumerate(text)})
keys=[ord(plain.get(i,'\0')) for i in range(128)]
for i,v in ((0x4c,200),(0x4d,201),(0x4f,202),(0x4e,203)):keys[i]=v
arr=lambda t,n,v:f'static const {t} {n}[]={{'+','.join(map(str,v))+'};\n'
tables=arr('s16','sine',[round(256*math.sin(i/128*math.pi)) for i in range(256)])+arr('u8','font',ROM[0x3d00:0x4000])+arr('u16','palette',PAL)+arr('u8','keymap',keys)
def ok(r):
    if r.returncode:raise SystemExit(r.stderr[:1500])
    return r
out={}
for name,flag in (('st',['-DST']),('amiga',[])):
    with tempfile.TemporaryDirectory() as t:
        t=Path(t);run=lambda *a:ok(subprocess.run(a,capture_output=True,text=True));(t/'tables.h').write_text(tables)
        cc=['m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fomit-frame-pointer','-fno-builtin','-fno-tree-loop-distribute-patterns','-fno-toplevel-reorder','-mpcrel','-w','-I',str(t),*flag]
        (t/'o.c').write_text('#include <stddef.h>\n'+(HERE/'runtime.c').read_text()+'\nint o[]={offsetof(struct state,old_vbl),offsetof(struct state,shift),offsetof(struct state,raster_index),offsetof(struct state,raster_table),offsetof(struct state,joybits),sizeof(struct state)};')
        asm=run(*cc,'-S',str(t/'o.c'),'-o','-').stdout;o=[int(x) for x in re.findall(r'\.long\s+(\d+)',asm[asm.rindex('\no:'):])];assert o[5]<=708,o
        syms=dict(zip(('OLDVBL','SHIFT','RINDEX','RTABLE','JOY'),o))
        run('m68k-linux-gnu-as','-m68000',*(['--defsym','ST=1'] if flag else []),*[x for k,v in syms.items() for x in ('--defsym',f'{k}={v}')],str(HERE/'table.s'),'-o',str(t/'t.o'))
        run(*cc,'-c',str(HERE/'runtime.c'),'-o',str(t/'r.o'))
        (t/'l.ld').write_text('SECTIONS{.text 0:{*(.text*)*(.rodata*)*(.data*)*(.bss*)}}');run('m68k-linux-gnu-ld','--emit-relocs','-T',str(t/'l.ld'),'-o',str(t/'e'),str(t/'t.o'),str(t/'r.o'))
        rel=run('m68k-linux-gnu-objdump','-r',str(t/'e')).stdout;assert not re.search(r'R_68K_(32|16|8)\b',rel),rel[:800]
        run('m68k-linux-gnu-objcopy','-O','binary',str(t/'e'),str(t/'b'));out[name]=(t/'b').read_bytes();print(name,len(out[name]))
with tempfile.TemporaryDirectory() as t:
    t=Path(t);ok(subprocess.run(['m68k-linux-gnu-as','-m68000',str(HERE/'amiga-boot.s'),'-o',str(t/'o')],capture_output=True,text=True));ok(subprocess.run(['m68k-linux-gnu-objcopy','-O','binary',str(t/'o'),str(t/'b')],capture_output=True,text=True));out['boot']=(t/'b').read_bytes()
(HERE/'C68-Runtime.js').write_text('/* Library of the built-in C, GPL-3.0-only. Source: runtime.c, table.s. */\n(function(r){r.MDC68Runtime={'+','.join(f"{k}:'{base64.b64encode(v).decode()}'" for k,v in out.items())+"};if(typeof module!=='undefined'&&module.exports)module.exports=r.MDC68Runtime;})(typeof window!=='undefined'?window:globalThis);\n")
examples=[('MD.js ULTRA (demo)','ultra'),('Ahoj, barvy a čáry','ahoj'),('Hra Odrážka','hra')]
import json
(HERE/'C68-Examples.js').write_text('/* Examples of the built-in C, GPL-3.0-only. Source: examples/. */\nvar MDC68Examples='+json.dumps([{'name':n,'file':f,'source':(HERE/'examples'/(f+'.c')).read_text()} for n,f in examples],ensure_ascii=False)+';\n')
