#!/usr/bin/env python3
"""Remove the FreeDOS installer leftovers (V8Power, SLICER, setup scripts and texts) from the boot floppies.
MD.js never uses them. Kept: kernel, FreeCOM and utilities whose sources are in licenses/freedos-src. GPL-3.0-only.
Run before phase4/update-demos.py, which embeds the DEV image again.
"""
from pathlib import Path
import base64,re,struct
PC=Path(__file__).resolve().parent;ASSETS=PC/'PC-EmbeddedAssets.js'
KEEP={'ATTRIB.COM','COMMAND.COM','COUNTRY.SYS','DELTREE.COM','FC.EXE','FDAPM.COM','FDISK.EXE','FDISK.INI','FORMAT.EXE','KERNL386.SYS','MEM.EXE','MORE.EXE','SYS.COM','XCOPY.EXE'}
def clean(d):
    bps,spc,res,nf,ne=struct.unpack_from('<HBHBH',d,11);spf=struct.unpack_from('<H',d,22)[0]
    fat=res*bps;size=spf*bps;root=fat+nf*size;data=root+ne*32;cl=bps*spc;at=lambda k:data+(k-2)*cl
    def get(k):
        x=struct.unpack_from('<H',d,fat+k*3//2)[0];return x>>4 if k&1 else x&0xfff
    def free(k):
        while 2<=k<0xff0:
            n=get(k)
            for c in range(nf):
                o=fat+c*size+k*3//2;x=struct.unpack_from('<H',d,o)[0];struct.pack_into('<H',d,o,x&0xf if k&1 else x&0xf000)
            d[at(k):at(k)+cl]=bytes(cl);k=n
    def slots(k):
        if k is None:return range(root,data,32)
        out=[]
        while 2<=k<0xff0:out+=range(at(k),at(k)+cl,32);k=get(k)
        return out
    def files(k):
        lfn=[]
        for o in slots(k):
            if d[o]==0:break
            if d[o]==0xe5:lfn=[];continue
            if d[o+11]==15:lfn.append(o);continue
            name=d[o:o+8].decode('latin1').rstrip();ext=d[o+8:o+11].decode('latin1').rstrip()
            if name[0]!='.' and not d[o+11]&8:yield name+('.'+ext if ext else ''),o,lfn,struct.unpack_from('<H',d,o+26)[0],bool(d[o+11]&16)
            lfn=[]
    def remove(entry):
        name,o,lfn,k,isdir=entry
        if isdir:
            for e in list(files(k)):remove(e)
        free(k)
        for x in lfn+[o]:d[x:x+32]=b'\xe5'+bytes(31)
        print(' -',name)
    for e in list(files(None)):
        if e[0]=='SETUP.BAT':remove(e)
        if e[0]=='FREEDOS':
            for s in list(files(e[3])):
                if s[0] in ('CONFIGS','NLS'):remove(s)
                if s[0]=='BIN':
                    for f in list(files(s[3])):
                        if f[0] not in KEEP:remove(f)
for name in ('x86BOOT-720K-DEBUG.img','x86BOOT-720K-DEBUG-DEV.img'):
    print(name);d=bytearray((PC/name).read_bytes());clean(d);(PC/name).write_bytes(d)
js=ASSETS.read_text();ASSETS.write_text(re.sub(r'freedos720kDebug:"[A-Za-z0-9+/=]+"',lambda _:'freedos720kDebug:"'+base64.b64encode(d).decode()+'"',js,count=1))
