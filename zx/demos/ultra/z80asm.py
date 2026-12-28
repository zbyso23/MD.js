"""Tiny two-pass Z80 assembler, just enough for ultra.asm. GPL-3.0-only."""
import re
R8={r:i for i,r in enumerate(['b','c','d','e','h','l','(hl)','a'])}
RP={'bc':0,'de':1,'hl':2,'sp':3};RPS={'bc':0,'de':1,'hl':2,'af':3}
CC={c:i for i,c in enumerate(['nz','z','nc','c','po','pe','p','m'])}
ALU={'add':0,'adc':1,'sub':2,'sbc':3,'and':4,'xor':5,'or':6,'cp':7}
ROT={'rlc':0,'rrc':1,'rl':2,'rr':3,'sla':4,'sra':5,'srl':7}
ONE={'nop':0,'rlca':7,'rrca':15,'rla':23,'rra':31,'daa':39,'cpl':47,'scf':55,'ccf':63,'halt':118,'ret':201,'exx':217,'di':243,'ei':251}
ED={'ldir':0xb0,'lddr':0xb8,'neg':0x44,'reti':0x4d}
FIX={('ld','a','i'):[0xed,0x57],('ld','i','a'):[0xed,0x47],('im','1',):[0xed,0x56],('im','2'):[0xed,0x5e],('ex','af',"af'"):[8],('ex','de','hl'):[0xeb],
     ('ld','(de)','a'):[0x12],('ld','(bc)','a'):[2],('ld','a','(de)'):[0x1a],('ld','a','(bc)'):[0x0a],('jp','(hl)'):[0xe9]}
def assemble(text,include=lambda n:''):
    text=re.sub(r"(?m)^\s+include\s+\"(.+?)\"",lambda m:include(m[1]),text);src=[];rep=None
    for no,l in enumerate(text.split('\n'),1):
        l=re.sub(r';.*','',l).rstrip()
        if not l.strip():continue
        if l.strip().startswith('rept'):rep=(int(l.split()[1]),[]);continue
        if l.strip()=='endm':src+=rep[1]*rep[0];rep=None;continue
        (rep[1] if rep else src).append((no,l))
    sym={}
    for final in (0,1):
        pc=org=None;out=bytearray()
        def val(e):
            e=re.sub(r'\b0([0-9A-Fa-f]+)h\b|\b([0-9][0-9A-Fa-f]*)h\b',lambda m:str(int(m[1] or m[2],16)),e.strip()).replace('$',str(pc)).replace('/','//')
            def s(m):
                if m[0] in sym:return str(sym[m[0]])
                if final:raise ValueError('neznámý symbol '+m[0])
                return '0'
            return eval(re.sub(r'[A-Za-z_]\w*',s,e),{'__builtins__':{}})
        def enc(op,a):
            k=(op,*a)
            if k in FIX:return FIX[k]
            if op in ONE and not a:return [ONE[op]]
            if op in ED:return [0xed,ED[op]]
            n=lambda e:[val(e)&255];w=lambda e:[val(e)&255,val(e)>>8&255];mem=lambda x:x[0]=='(' and x[-1]==')'
            if op=='ld':
                x,y=a
                if x in R8 and y in R8:return [64|R8[x]<<3|R8[y]]
                if x=='a' and mem(y):return [0x3a]+w(y)
                if y=='a' and mem(x):return [0x32]+w(x)
                if x=='sp' and y=='hl':return [0xf9]
                if x in RP and mem(y):return [0x2a]+w(y) if x=='hl' else [0xed,0x4b|RP[x]<<4]+w(y)
                if y in RP and mem(x):return [0x22]+w(x) if y=='hl' else [0xed,0x43|RP[y]<<4]+w(x)
                if x in RP:return [1|RP[x]<<4]+w(y)
                if x in R8:return [6|R8[x]<<3]+n(y)
            if op=='add' and a[0]=='hl':return [9|RP[a[1]]<<4]
            if op in ALU:
                y=a[-1];return [128|ALU[op]<<3|R8[y]] if y in R8 else [198|ALU[op]<<3]+n(y)
            if op in('inc','dec'):
                y=a[0];return [(4 if op=='inc' else 5)|R8[y]<<3] if y in R8 else [(3 if op=='inc' else 11)|RP[y]<<4]
            if op in('push','pop'):return [(0xc5 if op=='push' else 0xc1)|RPS[a[0]]<<4]
            if op in ROT:return [0xcb,ROT[op]<<3|R8[a[0]]]
            if op=='out':return [0xed,0x41|R8[a[1]]<<3] if a[0]=='(c)' else [0xd3]+n(a[0])
            if op=='in':return [0xed,0x40|R8[a[0]]<<3] if a[1]=='(c)' else [0xdb]+n(a[1])
            if op in('jr','djnz'):
                d=val(a[-1])-(pc+2)
                if final and not -128<=d<=127:raise ValueError('skok je moc daleko')
                return [0x10 if op=='djnz' else 0x18 if len(a)==1 else 0x20|CC[a[0]]<<3,d&255]
            if op in('jp','call'):return ([0xc3 if op=='jp' else 0xcd] if len(a)==1 else [(0xc2 if op=='jp' else 0xc4)|CC[a[0]]<<3])+w(a[-1])
            if op=='ret':return [0xc0|CC[a[0]]<<3]
            raise ValueError('neznámá instrukce')
        for no,l in src:
            try:
                m=re.match(r'(\w+)(?::|\s+(?=equ))(.*)',l) if not l[0].isspace() else None
                if m:
                    rest=m[2].strip()
                    if rest.startswith('equ'):sym[m[1]]=val(rest[3:]);continue
                    sym[m[1]]=pc;l=rest
                p=l.split(None,1)
                if not p:continue
                op=p[0].lower();a=[x.strip() for x in p[1].split(',')] if len(p)>1 else []
                if op=='org':
                    t=val(a[0])
                    if pc is None:pc=org=t
                    else:out+=bytes(t-pc);pc=t
                    continue
                b=[val(x)&255 for x in a] if op=='db' else [v for x in a for v in (val(x)&255,val(x)>>8)] if op=='dw' else [0]*val(a[0]) if op=='ds' else enc(op,[x if re.search('[A-Z$]',x) else x for x in a])
                out+=bytes(b);pc+=len(b)
            except Exception as e:raise SystemExit(f'řádek {no}: {l.strip()}: {e}')
    return bytes(out),sym
