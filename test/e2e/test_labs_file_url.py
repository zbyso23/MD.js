#!/usr/bin/env python3
"""Real pages from file:// with their real main loop, sound and keyboard: PC demos and the ZX tape. GPL-3.0-only.
Runs the separate pages and index-ultra.html. CHROMIUM=/path/to/chrome overrides the browser.
"""
import os,re,shutil,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
EXE=os.environ.get('CHROMIUM') or shutil.which('chromium') or shutil.which('google-chrome')
SCREEN="""()=>{const v=__mdPCUniversal.machine.video,o=[];if(v.isGraphics)return '[G]';for(let r=0;r<25;r++){let s='';for(let c=0;c<v.textCols;c++){const x=v.readCell(r,c);s+=x&&x.char>=32?String.fromCharCode(x.char):' ';}if(s.trim())o.push(s.trimEnd());}return o.join('\\n');}"""
errors=[];failed=[]
def check(name,ok,info=''):
    print(('ok   ' if ok else 'FAIL ')+name,info,flush=True)
    if not ok:failed.append(name)
def frame(page,probe):
    for _ in range(100):
        for f in page.frames:
            try:
                if f.evaluate(probe):return f
            except Exception:pass
        page.wait_for_timeout(100)
    raise SystemExit('page did not load: '+probe)
def pc(page,url,label):
    page.goto('about:blank');page.goto(url);f=frame(page,"typeof __mdPCUniversal!=='undefined'")
    def wait(test,seconds):
        for _ in range(int(seconds*5)):
            text=f.evaluate(SCREEN)
            if test(text):return text
            page.wait_for_timeout(200)
        return None
    prompt=lambda t:t.endswith('A:\\>')
    for profile,adapter,demo in (('xt','hercules','HGCFRAC'),('xt','cga','CGAFRAC'),('at','vga','VGA13'),('at','vga','VGA12')):
        f.select_option('#machine',profile);page.wait_for_timeout(300)
        if f.input_value('#video-adapter')!=adapter:f.select_option('#video-adapter',adapter)
        page.wait_for_timeout(300)
        if not wait(prompt,30):check(f'{label} {demo}: boot',False,f.evaluate(SCREEN)[-200:]);continue
        page.keyboard.type(demo,delay=60);page.keyboard.press('Enter')
        drawn=wait(lambda t:t=='[G]',10)
        colours=0
        for _ in range(100):
            colours=f.evaluate("()=>{const v=__mdPCUniversal.machine.video;if(!v.isGraphics)return 0;const [w,h]=v.dimensions,s=new Set();for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3)s.add(v.getPixel(x,y));return s.size}")
            if colours>1:break
            page.wait_for_timeout(200)
        back=None
        for _ in range(40):
            page.keyboard.press('Space');back=wait(prompt,1)
            if back:break
        check(f'{label} {demo} ({profile}/{adapter})',bool(drawn and colours>1 and back),f'{colours} colours')
    count="()=>{const v=__mdPCUniversal.machine.video;let n=0;for(let r=0;r<25;r++)for(let c=0;c<80;c++)n+=v.readCell(r,c)?.char===0xdb;return n}"
    if f.input_value('#video-adapter')=='vga' and wait(prompt,30):
        page.keyboard.type('BRICKS',delay=60);page.keyboard.press('Enter');page.wait_for_timeout(1500);full=f.evaluate(count);t=f.evaluate('__mdPCUniversal.machine.bios.get32(0x46c)')
        page.keyboard.press('ShiftLeft',delay=300);page.wait_for_timeout(5000);left=f.evaluate(count);t=(f.evaluate('__mdPCUniversal.machine.bios.get32(0x46c)')-t)/5.3
        check(f'{label} BRICKS: Shift starts the ball',full==546 and left<full,f'{left}/{full} blocks, {t:.1f} ticks/s')
        f.locator('#reset').click();wait(lambda t:not prompt(t),5);wait(prompt,30)
    f.evaluate("()=>{window.__peak=0;const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){for(const v of this.buffer.getChannelData(0))window.__peak=Math.max(window.__peak,Math.abs(v));return o.apply(this,a);}}")
    if f.locator(SOUND).count():f.locator(SOUND).first.click();f.locator('#video-screen').click()
    page.keyboard.type('TUNE',delay=60);page.keyboard.press('Enter')
    done=wait(lambda t:re.search(r'TUNE[\s\S]*A:\\>$',t),20)
    check(f'{label} TUNE is audible and ends',bool(done) and f.evaluate('__peak')>0.05,'peak %.3f'%f.evaluate('__peak'))
def zx(page,url,label):
    page.goto('about:blank');page.goto(url);f=frame(page,"typeof ZXULA!=='undefined'&&typeof MDUltraZxDemoTape==='string'")
    f.locator('button:has-text("📼 Demo")').click()
    shot=lambda:f.locator('.mdzx-canvas').evaluate("c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,s=new Set();for(let y=0;y<c.height;y++)s.add(d[y*c.width*4]<<16|d[y*c.width*4+1]<<8|d[y*c.width*4+2]);return s.size}")
    colours=0
    for _ in range(150):
        page.wait_for_timeout(200)
        if 'MD.js ULTRA demo' in f.inner_text('.mdzx-status'):
            colours=max(colours,shot())
            if colours>=6:break
    check(f'{label} demo tape: border rainbow',colours>=6,f'{colours} colours')
SOUND='#audio-enable'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=EXE,args=['--autoplay-policy=no-user-gesture-required'])
    page=browser.new_page(viewport={'width':1300,'height':950});page.on('pageerror',lambda e:errors.append(str(e)[:300]))
    base=ROOT.as_uri();only=sys.argv[1] if len(sys.argv)>1 else ''
    if only in ('','zx'):zx(page,base+'/zx-ultra.html','zx-ultra.html');zx(page,base+'/zx-in-markdown.html','zx-in-markdown.html');zx(page,base+'/index-ultra.html#zx-ultra.html','index-ultra.html')
    if only in ('','pc'):pc(page,base+'/optional/pc/index.html','pc')
    if only in ('','pc','single'):pc(page,base+'/index-ultra.html#optional/pc/index.html','index-ultra.html')
    browser.close()
check('no page errors',not errors,errors[:3]);sys.exit(bool(failed))
