#!/usr/bin/env python3
"""Write phase4/*.COM and phase3/TUNE.COM into the FreeDOS floppy and re-embed the image. GPL-3.0-only.
Files may grow: the cluster chain is freed and allocated again. Everything else stays byte-identical.
"""
from pathlib import Path
import base64,re,struct
PC=Path(__file__).resolve().parents[1];IMG=PC/'x86BOOT-720K-DEBUG-DEV.img';ASSETS=PC/'PC-EmbeddedAssets.js'
js=ASSETS.read_text();PATTERN=r'freedos720kDebug:"([A-Za-z0-9+/=]+)"'
d=bytearray(base64.b64decode(re.search(PATTERN,js).group(1)))
bps,spc,res,nf,ne=struct.unpack_from('<HBHBH',d,11);spf=struct.unpack_from('<H',d,22)[0]
fat=res*bps;size=spf*bps;root=fat+nf*size;data=root+ne*32;cl=bps*spc;total=(len(d)-data)//cl
def get(k):
    x=struct.unpack_from('<H',d,fat+k*3//2)[0];return x>>4 if k&1 else x&0xfff
def put(k,v):
    for c in range(nf):
        o=fat+c*size+k*3//2;x=struct.unpack_from('<H',d,o)[0]
        struct.pack_into('<H',d,o,(x&0xf)|(v<<4) if k&1 else (x&0xf000)|v)
def write(name,b,ext='COM'):
    full=name.ljust(8).encode()+ext.encode();e=next((o for o in range(root,data,32) if d[o:o+11]==full),None)
    if e is None:
        e=next(o for o in range(root,data,32) if d[o] in (0,0xe5));d[e:e+32]=full+b' '+bytes(20)
        struct.pack_into('<H',d,e+24,(2026-1980)<<9|12<<5|28)
    k=struct.unpack_from('<H',d,e+26)[0]
    while 2<=k<0xff0:n=get(k);put(k,0);k=n
    need=-(-len(b)//cl);free=[k for k in range(2,total+2) if get(k)==0][:need];assert len(free)==need,'disk full'
    for i,k in enumerate(free):
        put(k,free[i+1] if i+1<need else 0xfff);d[data+(k-2)*cl:data+(k-1)*cl]=b[i*cl:(i+1)*cl].ljust(cl,b'\0')
    struct.pack_into('<HI',d,e+26,free[0],len(b));print(name,len(b),'bytes, clusters',free)
for f in ('VGA12','VGA13','CGAFRAC','HGCFRAC','MANDEL','FPUCHECK'):write(f,(PC/'phase4'/(f+'.COM')).read_bytes())
write('TUNE',(PC/'phase3/TUNE.COM').read_bytes())
for f in ('ROGUE','BRICKS'):write(f,(PC/'phase4/games'/(f+'.COM')).read_bytes())
write('FDAUTO',(PC/'phase4/FDAUTO.BAT').read_bytes(),'BAT')
IMG.write_bytes(d);ASSETS.write_text(re.sub(PATTERN,lambda _:'freedos720kDebug:"'+base64.b64encode(d).decode()+'"',js,count=1))
