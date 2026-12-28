#!/usr/bin/env python3
"""The built-in C on the Atari and Amiga pages: errors, run, breakpoint, stepping, variables, project, blank disks. GPL-3.0-only."""
import json,os,shutil,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2];EXE=os.environ.get('CHROMIUM') or shutil.which('chromium') or shutil.which('google-chrome');failed=[]
def check(n,ok,info=''):
    print(('ok   ' if ok else 'FAIL ')+n,info,flush=True)
    if not ok:failed.append(n)
SRC='''int total;
int add(int a, int b) {
  int c = a + b;
  return c;
}
int main(void) {
  int i;
  char name[8] = "MDJS";
  cls(3);
  for (i = 0; i < 5; i++) {
    total = add(total, i);
  }
  number(8, 8, total, 1);
  while (!key()) vsync();
  return 0;
}
'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=EXE,args=['--autoplay-policy=no-user-gesture-required']);errors=[]
    for url,label in ((ROOT.as_uri()+'/optional/%s/index.html','page'),(ROOT.as_uri()+'/index-ultra.html#optional/%s/index.html','index-ultra')):
        for w in ('atari','amiga'):
            g=b.new_page(viewport={'width':1200,'height':1500});g.on('pageerror',lambda e:errors.append(str(e)[:300]));g.goto(url%w);f=None
            for _ in range(100):
                g.wait_for_timeout(100)
                for x in g.frames:
                    try:
                        if x.evaluate('!!window.__studio&&!!window.__%s.machine'%w):f=x
                    except Exception:pass
                if f:break
            t=f'{label} {w}: ';check(t+'starts with the demo source','MD.js ULTRA' in f.input_value('.c68-text'))
            f.fill('.c68-text','int main(void) {\n  int x\n  x = 1;\n}');f.click('button:has-text("Jen přeložit")');g.wait_for_timeout(200);check(t+'error names the line','řádek 2' in f.inner_text('.c68-message') and f.is_visible('.c68-mark.bad'),f.inner_text('.c68-message'))
            f.fill('.c68-text',SRC);f.click('.c68-gutter button:nth-child(11)');f.locator('.c68-text').press('Control+Enter')
            for _ in range(300):
                g.wait_for_timeout(100)
                if f.evaluate('__studio.paused'):break
            check(t+'breakpoint',f.evaluate('__studio.line')==11,f.inner_text('.c68-message'));v=f.inner_text('.c68-vars') if f.is_visible('.c68-vars') else '';check(t+'variables','"MDJS"' in v and 'total' in v,v.replace('\n',' ')[:150])
            def step(name,want):
                f.click(f'button:has-text("{name}")')
                for _ in range(40):
                    g.wait_for_timeout(50)
                    if f.evaluate('__studio.paused'):break
                check(t+name+' -> '+str(want),f.evaluate('__studio.line') in want,f.evaluate('__studio.line'))
            step('Dovnitř',(3,));step('Krok',(4,));step('Krok',(5,10,11,12));f.click('.c68-gutter button:nth-child(11)');f.click('.c68 button:has-text("Pokračovat")');g.wait_for_timeout(1500)
            check(t+'runs on after the breakpoint is removed',f.evaluate('__%s.running'%w) and not f.evaluate('__studio.paused'))
            check(t+'picture',f.evaluate("()=>{const c=document.querySelector('.m68-canvas'),d=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;return d[1]>150&&d[0]<120}"))
            pr=f.evaluate('__studio.project()');check(t+'project',pr['source']==SRC and pr['format']=='mdjs-c68-project');f.evaluate('p=>{__studio.open({...p,source:"int main(void){return 0;}"});__studio.open(p)}',pr);check(t+'project loads',f.input_value('.c68-text')==SRC)
            f.click('.m68-drive:nth-child(2) button:has-text("Prázdná")');check(t+'blank disk','PRAZDNA' in f.inner_text('.m68-drive:nth-child(2)'))
            if label=='page':
                f.evaluate("()=>__studio.open({format:'mdjs-c68-project',source:MDC68Examples[0].source,name:'ultra'})");f.locator('.c68-text').press('Control+Enter');g.wait_for_timeout(14000)
                r=f.evaluate("""w=>{const m=window['__'+w].machine,p=__studio.build(),g=p.globals.find(g=>g.name==='frame');return [m.frames,document.querySelector('.m68-lights').textContent]}""",w);print('     ',r);g.screenshot(path=f'/tmp/studio-{w}.png')
            g.close()
    b.close()
check('no page errors',not errors,errors[:3]);sys.exit(bool(failed))
