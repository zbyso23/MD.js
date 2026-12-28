#!/usr/bin/env python3
"""Build MDJS-ULTRA.ADF / .ST and their embedded copies. GPL-3.0-only.
Needs gcc-m68k-linux-gnu, Pillow and the Poppins Bold font. Not needed to run MD.js.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import base64,colorsys,gzip,math,os,random,struct,subprocess,tempfile
HERE=Path(__file__).resolve().parent;OPT=HERE.parents[1];ROM=(OPT.parent/'zx/roms/zx48.rom').read_bytes()
FONT=os.environ.get('DEMO_FONT','/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf')
H=78
def text(s,h,w=None):
    f=ImageFont.truetype(FONT,400);im=Image.new('L',(2600,700));ImageDraw.Draw(im).text((40,40),s,255,font=f);im=im.crop(im.getbbox());return im.resize((w or round(im.width*h/im.height),h),Image.LANCZOS)
pic=[[0]*320 for _ in range(H)]
def put(im,top,colour):
    x0=(320-im.width)//2
    for y in range(im.height):
        for x in range(im.width):
            v=im.getpixel((x,y))
            if v>70:pic[top+y][x0+x]=colour(y/im.height,v)
put(text('MD.js',44),0,lambda t,v:5 if v<140 else min(5,1+int(t*4.6)))
put(text('ULTRA',26,176),50,lambda t,v:7)
planes=[sum((pic[y][x+b]>>p&1)<<(7-b) for b in range(8)) for p in range(3) for y in range(H) for x in range(0,320,8)]
N={n:i for i,n in enumerate('C C# D D# E F F# G G# A A# B'.split())};note=lambda s:N[s[:-1]]+12*(int(s[-1])-2)
LEAD='''A4 C5 E5 - D5 C5 B4 -  A4 - C5 F5 E5 - C5 -  G4 C5 E5 G5 - E5 D5 C5  B4 - D5 G5 F5 E5 D5 B4
A5 - G5 E5 - C5 D5 E5  F5 - E5 C5 A4 - C5 -  D5 B4 G4 B4 D5 - F5 D5  E5 - G#4 B4 E5 D5 C5 B4'''.split()
CH='A2 A3 C4 E4  F2 F3 A3 C4  C2 G3 C4 E4  G2 G3 B3 D4  A2 A3 C4 E4  F2 A3 C4 F4  G2 G3 B3 D4  E2 G#3 B3 E4'.split()
freq=[65.406*2**(i/12) for i in range(84)]
TEXT=('                    AHOJ! TADY JE MD.js ULTRA ... MOTOROLA 68000 A CIPY %s KRESLENE PO RADCICH V CISTEM JAVASCRIPTU ... '
 'ZADNY WASM, ZADNE KNIHOVNY ... KRYCHLE, RASTRY, HUDBA I TENHLE TEXT JSOU NAPSANE PRO SKUTECNY STROJ ... ZDRAVIME VSECHNY ATARISTY, AMIGISTY I SPEKTRISTY ... ')
rgb=lambda h,s,v:[round(c*15) for c in colorsys.hsv_to_rgb(h%1,s,v)]
am=lambda c:c[0]<<8|c[1]<<4|c[2]
st=lambda c:sum(((c[i]>>1)|((c[i]&1)<<3))<<(8-4*i) for i in range(3))
rainbow=[rgb(i/128,.75,1) for i in range(512)];sky=[[round(1+y/70),0,round(2+y/50)] for y in range(256)]
bar=lambda h:[rgb(h,.8,1-abs(i-7.5)/9) for i in range(16)]
rnd=random.Random(7);noise=[max(-127,min(127,round(rnd.uniform(-90,90)*math.exp(-i/500)+100*math.sin(i*i*-.00002+i*.1)*math.exp(-i/350)))) for i in range(1600)]
arr=lambda t,n,v,extra='':f'static {t} {n}[]={{'+','.join(map(str,v))+'};\n'
clampb=lambda v:max(-127,min(127,round(v)))
wave=[70 if i<16 else -70 for i in range(32)]+[clampb(90*math.sin(i/32*6.2832)) for i in range(32)]+[clampb(80-i*5) for i in range(32)]+[0]*32
def tables(chips):
    return (f'#define LOGO_H {H}\n#define NOISE {len(noise)}\n'+arr('const s16','sine',[round(256*math.sin(i/128*math.pi)) for i in range(256)])+arr('const u8','picture',planes)
     +arr('const u8','lead',[0 if n=='-' else note(n) for n in LEAD])+arr('const u8','chords',[note(n) for n in CH])
     +arr('const u16','paula',[max(124,min(65535,round(3546895/32/f))) for f in freq])+arr('const u16','ym',[min(4095,round(125000/f)) for f in freq])+arr('const s8','wave',wave)
     +arr('const u8','message',list((TEXT%chips).encode())+[0])+arr('const u8','font',ROM[0x3d00:0x4000])+arr('const u16','wide',[sum(3<<2*b for b in range(8) if v>>b&1) for v in range(256)])
     +arr('const u16','rainbow',map(am,rainbow))+arr('const u16','sky',map(am,sky))+arr('const u16','bar1',map(am,bar(.93)))+arr('const u16','bar2',map(am,bar(.55)))
     +arr('const u16','st_rainbow',map(st,rainbow))+arr('const u16','st_sky',map(st,sky))+arr('const u16','st_bar1',map(st,bar(.93)))+arr('const u16','st_bar2',map(st,bar(.55)))
     +'static const s8 __attribute__((aligned(2))) noise[]={'+','.join(map(str,noise))+'};\n')
def build(name,base,chips):
    with tempfile.TemporaryDirectory() as t:
        t=Path(t);(t/'tables.h').write_text(tables(chips));run=lambda *a:subprocess.run(a,check=True)
        (t/'l.ld').write_text('SECTIONS{.text %d:{*(.text.start)*(.text*)*(.rodata*)*(.data*)} .bss :{*(.bss*)*(COMMON)}}'%base)
        run('m68k-linux-gnu-gcc','-m68000','-O2','-ffreestanding','-fno-pic','-fomit-frame-pointer','-fno-toplevel-reorder','-ffunction-sections','-fno-builtin','-fno-tree-loop-distribute-patterns','-Wall','-Wno-unused','-Wno-array-bounds','-I',str(t),'-I',str(HERE),'-c',str(HERE/(name+'.c')),'-o',str(t/'o.o'))
        run('m68k-linux-gnu-ld','-T',str(t/'l.ld'),'-o',str(t/'e'),str(t/'o.o'));run('m68k-linux-gnu-objcopy','-O','binary','-j','.text',str(t/'e'),str(t/'b'))
        return (t/'b').read_bytes()
def boot(name,**defs):
    with tempfile.TemporaryDirectory() as t:
        t=Path(t);subprocess.run(['m68k-linux-gnu-as','-m68000',*[x for k,v in defs.items() for x in ('--defsym',f'{k}={v}')],'-o',str(t/'o'),str(HERE/name)],check=True)
        subprocess.run(['m68k-linux-gnu-objcopy','-O','binary',str(t/'o'),str(t/'b')],check=True);return (t/'b').read_bytes()
def embed(path,var,image,note):
    path.write_text(f"/* {note}, original demo, GPL-3.0-only. Source: optional/m68k/demo/. gzip + base64. */\nvar {var}='{base64.b64encode(gzip.compress(image,9,mtime=0)).decode()}';\n")
code=build('amiga',0x10000,'AGNUS, DENISE A PAULA');size=-(-len(code)//512)*512;assert size<0x40000
b=bytearray(boot('amiga-boot.s',SIZE=size).ljust(1024,b'\0'));s=0
for i in range(0,1024,4):
    s+=struct.unpack_from('>I',b,i)[0]
    if s>0xffffffff:s=(s&0xffffffff)+1
struct.pack_into('>I',b,4,~s&0xffffffff)
adf=(bytes(b)+code).ljust(901120,b'\0');(HERE/'MDJS-ULTRA.ADF.gz').write_bytes(gzip.compress(adf,9,mtime=0));embed(OPT/'amiga/Amiga-Demo-Disk.js','MDAmigaDemo',adf,'MDJS-ULTRA.ADF')
print('amiga',len(code))
code=build('st',0x20000,'SHIFTER, MFP A YM2149');res=1+-(-len(code)//512);b=bytearray(boot('st-boot.s',RESERVED=res).ljust(512,b'\0'));w=sum(struct.unpack('>256H',b))&0xffff;assert len(b)==512
struct.pack_into('>H',b,510,(0x1234-w)&0xffff)
im=bytearray(737280);im[:512]=b;im[512:512+len(code)]=code
for f in (res,res+3):im[f*512:f*512+3]=b'\xf9\xff\xff'
im[(res+6)*512:(res+6)*512+32]=b'MDJS ULTRA \x08'.ljust(32,b'\0')
(HERE/'MDJS-ULTRA.ST.gz').write_bytes(gzip.compress(bytes(im),9,mtime=0));embed(OPT/'atari/ST-Demo-Disk.js','MDAtariDemo',bytes(im),'MDJS-ULTRA.ST');print('st',len(code),'reserved',res)
