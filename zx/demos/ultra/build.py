#!/usr/bin/env python3
"""Draw the picture, write music data, assemble the demo and pack MDJS-ULTRA.TAP + zx/ZX-Demo-Tape.js. GPL-3.0-only.
Needs Pillow and the Poppins Bold font. Not needed to run MD.js.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import base64,math,os,random,struct
from z80asm import assemble
HERE=Path(__file__).resolve().parent;ZX=HERE.parents[1]
FONT=os.environ.get('DEMO_FONT','/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf')
# --- picture 256x192, one ink per cell on black
im=Image.new('1',(256,192));d=ImageDraw.Draw(im);attr=[[0x47]*32 for _ in range(24)];rnd=random.Random(48)
def text(s,top,height,spread=0):
    size=300;f=ImageFont.truetype(FONT,size);w=Image.new('L',(1600,500));ImageDraw.Draw(w).text((20,20),s,255,font=f)
    w=w.crop(w.getbbox());width=min(248,round(w.width*height/w.height)+spread)//8*8
    im.paste(w.resize((width,height),Image.LANCZOS).point(lambda v:255 if v>120 else 0).convert('1'),((256-width)//2//8*8,top))
def ridge(base,amp,seed):
    r=random.Random(seed);p=[(r.uniform(.4,1),r.uniform(0,6.3),k) for k in (1,2.3,4.1,7.7)]
    return [base-amp*abs(sum(a*math.sin(k*x/256*6.3+o) for a,o,k in p))/2 for x in range(256)]
far=ridge(170,26,5);near=ridge(180,20,11)
for x in range(256):
    for y in range(140,184):
        if y>=near[x]:on=(x+y)%2==0 if y-near[x]<4 else (x%4==0 and y%4==(x//4%2)*2)
        elif y>=far[x]:on=y-far[x]<3 or (x+2*y)%4==0
        else:continue
        im.putpixel((x,y),1 if on else 0)
for row in range(17,23):
    for col in range(32):attr[row][col]=0x45 if row<21 else 0x41
d.rectangle((0,104,255,143),fill=0) # room for ULTRA
text('MD.js',22,66);text('ULTRA',106,36,40)
for row in range(2,12):
    for col in range(32):attr[row][col]=[0x47,0x47,0x47,0x45,0x45,0x45,0x45,0x41,0x41,0x41][row-2]
stars=[]
for _ in range(400):
    c,r=rnd.randrange(32),rnd.choice([0,1,2,3,11,12]);box=(c*8,r*8,c*8+8,r*8+8)
    if len(stars)<26 and not im.crop(box).getbbox() and (c,r) not in stars:
        stars.append((c,r));im.putpixel((c*8+rnd.randrange(8),r*8+rnd.randrange(8)),1);attr[r][c]=rnd.choice([0x47,0x01])
for col in range(32):attr[23][col]=0x46
d.rectangle((0,184,255,191),fill=0)
scr=bytearray(6912)
for y in range(192):
    for c in range(32):
        scr[(y&0xc0)<<5|(y&7)<<8|(y&0x38)<<2|c]=sum(128>>b for b in range(8) if im.getpixel((c*8+b,y)))
for r in range(24):scr[6144+r*32:6176+r*32]=bytes(attr[r])
# --- music: note 0 = C2
N={n:i for i,n in enumerate('C C# D D# E F F# G G# A A# B'.split())};note=lambda s:N[s[:-1]]+12*(int(s[-1])-2)
LEAD='''A4 C5 E5 - D5 C5 B4 -  A4 - C5 F5 E5 - C5 -  G4 C5 E5 G5 - E5 D5 C5  B4 - D5 G5 F5 E5 D5 B4
A5 - G5 E5 - C5 D5 E5  F5 - E5 C5 A4 - C5 -  D5 B4 G4 B4 D5 - F5 D5  E5 - G#4 B4 E5 D5 C5 B4'''.split()
CH='A2 A3 C4 E4  F2 F3 A3 C4  C2 G3 C4 E4  G2 G3 B3 D4  A2 A3 C4 E4  F2 A3 C4 F4  G2 G3 B3 D4  E2 G#3 B3 E4'.split()
TEXT=('        AHOJ! TOHLE JE MD.js ULTRA NA ZX SPECTRUM 48K + MELODIK ...  RASTRY V BORDERU KRESLI PAPRSEK ULA PRIMO V PROHLIZECI ...  '
      'ZADNE KNIHOVNY, ZADNY WASM, JEN JAVASCRIPT ...  ZDRAVIME VSECHNY, KDO JESTE PAMATUJI NACITANI Z KAZETY ...  MEZERNIK = ZPATKY DO BASICU ...        ')
db=lambda v:'\n'.join(' db '+','.join(map(str,v[i:i+16])) for i in range(0,len(v),16))
periods=[round(1773400/16/(65.406*2**(i/12))) for i in range(60)]
(HERE/'data.inc').write_text('notes:\n'+'\n'.join(f' dw {p}' for p in periods)+'\nlead:\n'+db([0 if n=='-' else note(n) for n in LEAD])
  +'\nchords:\n'+db([note(n) for n in CH])+'\ntext:\n'+db(list(TEXT.encode())+[0])+'\nstarlist:\n'+'\n'.join(f' dw {0x5800+r*32+c}' for c,r in stars)+'\n dw 0\n')
INK=[0x42]*8+[0x46]*8+[0x44]*8+[0x45]*16+[0x41]*8+[0x43]*8+[0x42]*8
(HERE/'wave.inc').write_text('wave:\n'+db(INK*4)+'\nwhite:\n'+db([0x47]*256)+'\n')
# cells sorted from the centre; the small spiral term makes the edge swirl
cells=sorted(range(768),key=lambda n:(lambda x,y:math.hypot(x,y*1.15)+.5*math.atan2(y,x)/math.pi)(n%32-15.5,n//32-11.5))
(HERE/'order.inc').write_text(' db 255\norder:\n'+'\n'.join(' dw '+','.join(map(str,cells[i:i+16])) for i in range(0,768,16))+'\norderend:\n dw 65535\n')
assert len(LEAD)==64 and len(CH)==32
code,sym=assemble((HERE/'ultra.asm').read_text(),lambda n:(HERE/n).read_text());assert len(code)<0x2000,len(code)
# --- tape
num=lambda n:str(n).encode()+b'\x0e\0\0'+struct.pack('<H',n)+b'\0'
def line(n,b):b+=b'\r';return struct.pack('>H',n)+struct.pack('<H',len(b))+b
basic=line(10,b'\xe7'+num(0)+b':\xda'+num(0)+b':\xd9'+num(0)+b':\xfb:\xfd'+num(32767))+line(20,b'\xef""\xaf:\xef""\xaf:\xf9\xc0'+num(32768))+line(30,b'\xe7'+num(7)+b':\xda'+num(7)+b':\xd9'+num(0)+b':\xfb')
def block(flag,data):
    b=bytes([flag])+data;x=0
    for v in b:x^=v
    b+=bytes([x]);return struct.pack('<H',len(b))+b
def file(kind,name,data,p1,p2):return block(0,struct.pack('<B10sHHH',kind,name.ljust(10).encode(),len(data),p1,p2))+block(255,data)
tap=file(0,'MD.js',basic,10,len(basic))+file(3,'ULTRA',code,0x8000,32768)+file(3,'PICTURE',bytes(scr),0xa000,32768)
(HERE.parent/'MDJS-ULTRA.TAP').write_bytes(tap);(HERE.parent/'MDJS-ULTRA.SCR').write_bytes(scr)
(ZX/'ZX-Demo-Tape.js').write_text("/* MDJS-ULTRA.TAP, original demo, GPL-3.0-only. Source: zx/demos/ultra/ */\nvar MDUltraZxDemoTape='"+base64.b64encode(tap).decode()+"';\n")
im.resize((768,576)).save('/tmp/demo-bitmap.png');print('waitn',hex(sym['waitn']),'code',len(code),'tape',len(tap),'stars',len(stars))
