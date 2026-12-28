#!/usr/bin/env python3
"""The studio of the 8-bit machines in a browser: every machine runs, breakpoints, steps, variables, errors, sprites, memory, projects. GPL-3.0-only."""
import json,os,shutil,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2];EXE=os.environ.get('CHROMIUM') or shutil.which('chromium') or shutil.which('google-chrome');failed=[];errors=[]
def check(n,ok,info=''):
    print(('ok   ' if ok else 'FAIL ')+n,info if not ok else '',flush=True)
    if not ok:failed.append(n)
def until(g,f,js,n=120):
    for _ in range(n):
        if f.evaluate(js):return True
        g.wait_for_timeout(50)
    return False
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=EXE,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    for url,label in ((ROOT.as_uri()+'/optional/studio/index.html','page '),(ROOT.as_uri()+'/index-ultra.html#optional/studio/index.html','index-ultra ')):
        g=b.new_page(viewport={'width':1500,'height':1100},accept_downloads=True);g.on('pageerror',lambda e:errors.append(str(e)[:300]));g.on('dialog',lambda d:d.accept());g.goto(url);f=None
        for _ in range(150):
            g.wait_for_timeout(100)
            for x in g.frames:
                try:
                    if x.evaluate('!!(window.__studio8&&__studio8.page&&__studio8.page.running)'):f=x
                except Exception:pass
            if f:break
        for t,sub in (('zx','xor16'),('c64','draw'),('atari8','draw'),('apple2','draw'),('a7800','draw'),('dream','')):
            k=label+t+': ';f.click(f'button[data-id={t}]');check(k+'example runs',until(g,f,f"__studio8.target==='{t}'&&__studio8.page.running&&new Set(__studio8.page.machine.pixels).size>=5"),f.inner_text('.c68-message'))
            if t=='dream':continue
            src=f.evaluate('__studio8.asm.text.value').split('\n');call=next(i for i,l in enumerate(src) if l.strip().startswith(('jsr '+sub,'call '+sub)) and i>next(j for j,m in enumerate(src) if m.startswith('main:')))+1 if t!='zx' else next(i for i,l in enumerate(src) if l.strip()=='call score')+1
            f.click(f'#s8-panel-asm .c68-gutter button:nth-child({call})');f.click('button:has-text("Přeložit a spustit")');check(k+'breakpoint',until(g,f,"__studio8.paused==='asm'") and f.evaluate('__studio8.line()')==call,f.inner_text('.c68-message'));v=f.inner_text('.c68-vars');check(k+'registers and variables','PC $' in v and ('seed' in v),v[:200])
            f.click('button:has-text("Krok")');until(g,f,"__studio8.paused==='asm'");got=f.evaluate('__studio8.line()');check(k+'step over the call',got==call+1,got)
            f.click('.s8-work button:has-text("Pokračovat")');until(g,f,"!__studio8.paused");until(g,f,"__studio8.paused==='asm'");f.locator('#s8-panel-asm .c68-text').press('F11');until(g,f,"__studio8.paused==='asm'&&__studio8.line()!==%d"%call);inside=f.evaluate('__studio8.line()');name='score' if t=='zx' else sub
            check(k+'step into the call',src[inside-1].startswith(name+':'),(inside,src[inside-1]))
            for _ in range(3):f.locator('#s8-panel-asm .c68-text').press('F10');g.wait_for_timeout(150)
            check(k+'single steps',f.evaluate("__studio8.paused==='asm'") and f.evaluate('__studio8.line()')>inside,f.evaluate('__studio8.line()'))
            f.click(f'#s8-panel-asm .c68-gutter button:nth-child({call})');f.click('.s8-work button:has-text("Pokračovat")');g.wait_for_timeout(700);check(k+'runs on',f.evaluate('__studio8.page.running&&!__studio8.paused'))
            f.click('#s8-tab-mem');g.wait_for_timeout(500);check(k+'memory',len(f.inner_text('.s8-dump').split('\n'))>=16)
            if t not in('zx','apple2'):check(k+'time of the lines','nejplnější' in f.inner_text('.s8-mem') and '(0 %)' not in f.inner_text('.s8-mem'))
            f.click('#s8-tab-asm')
        k=label+'dream: ';f.click('#s8-tab-c');src=f.evaluate('__studio8.cee.text.value').split('\n');line=src.index('    game();')+1;f.click(f'#s8-panel-c .c68-gutter button:nth-child({line})');f.click('button:has-text("Přeložit a spustit")');check(k+'breakpoint in C',until(g,f,"__studio8.paused==='c'") and f.evaluate('__studio8.line()')==line,f.inner_text('.c68-message'))
        v=f.inner_text('.c68-vars');check(k+'variables of C','ship' in v and 'px' in v,v[:300]);f.click('button:has-text("Dovnitř")');until(g,f,"__studio8.paused==='c'");got=f.evaluate('__studio8.line()');check(k+'into the function','game' in src[got-2]+src[got-1] or 'joy()' in src[got-1],got)
        f.click('button:has-text("Krok")');until(g,f,"__studio8.paused==='c'");check(k+'step in C',f.evaluate('__studio8.line()')>got);f.click(f'#s8-panel-c .c68-gutter button:nth-child({line})');f.click('.s8-work button:has-text("Pokračovat")');g.wait_for_timeout(600);check(k+'both processors go on',f.evaluate("__studio8.page.running&&!__studio8.page.machine.dream.held&&!__studio8.page.machine.dream.crash"))
        f.evaluate("()=>{__studio8.cee.text.value='int main(void){\\n  x=1;\\n}';}");f.click('button:has-text("Jen přeložit")');g.wait_for_timeout(200);check(k+'error in C','řádek 2' in f.inner_text('.c68-message') and f.is_visible('#s8-panel-c .c68-mark.bad'))
        for t in ('st','amiga'):
            k=label+t+': ';f.click(f'button[data-id={t}]');check(k+'example runs',until(g,f,f"__studio8.target==='{t}'&&__studio8.page.running&&new Set(__studio8.page.machine.pixels).size>=20",300),f.inner_text('.c68-message'))
            src=f.evaluate('__studio8.asm.text.value').split('\n');line=next(i for i,l in enumerate(src) if l.startswith('sprite:'))+1;f.click(f'#s8-panel-asm .c68-gutter button:nth-child({line})');f.click('button:has-text("Přeložit a spustit")');check(k+'breakpoint in the assembler',until(g,f,"__studio8.paused==='asm'",300) and f.evaluate('__studio8.line()')==line,f.inner_text('.c68-message'));v=f.inner_text('.c68-vars');check(k+'registers and data','D0' in v and 'pictures' in v and '(sp)' in v,v[:200])
            f.click('.s8-work button:has-text("Krok")');until(g,f,"__studio8.paused==='asm'");got=f.evaluate('__studio8.line()');check(k+'step',got==line+1,got);f.click(f'#s8-panel-asm .c68-gutter button:nth-child({line})');f.click('#s8-tab-c');src=f.evaluate('__studio8.cee.text.value').split('\n');line=next(i for i,l in enumerate(src) if 'sprite(s, i' in l)+1
            f.click(f'#s8-panel-c .c68-gutter button:nth-child({line})');f.click('.s8-work button:has-text("Pokračovat")');check(k+'breakpoint in C',until(g,f,"__studio8.paused==='c'") and f.evaluate('__studio8.line()')==line);v=f.inner_text('.c68-vars');check(k+'variables of C','score' in v and 'page' in v,v[:200]);f.click('button:has-text("Dovnitř")');until(g,f,"__studio8.paused==='asm'");check(k+'from C into the assembler',f.evaluate("__studio8.paused==='asm'") and f.evaluate('__studio8.asm.text.value').split('\n')[f.evaluate('__studio8.line()')-1].startswith('sprite:'),f.evaluate('__studio8.line()'))
            f.click('#s8-tab-c');f.click(f'#s8-panel-c .c68-gutter button:nth-child({line})');f.click('.s8-work button:has-text("Pokračovat")');g.wait_for_timeout(500);check(k+'runs on',f.evaluate('__studio8.page.running&&!__studio8.paused'))
            f.click('#s8-tab-sprites');f.click('.s8-ink[aria-label="Kreslit barvou 14"]');f.locator('.s8-grid').press('Space');f.locator('.s8-edit input[type=color]').fill('#1133ff');q=f.evaluate('__studio8.project()');check(k+'drawing in sixteen colours',q['sprites'][0]['rows'][0][0]=='e' and q['palette'][14]==0x13f,(q['sprites'][0]['rows'][0],q['palette'][14]))
            snap=f.evaluate('__studio8.page.snapshot()');text=json.dumps(snap);f.evaluate("()=>{__studio8.asm.text.value='zmena';__studio8.page.stop();const r=__studio8.page.machine.ram||__studio8.page.machine.chip;r.fill(0);}");f.evaluate('t=>__studio8.page.restore(JSON.parse(t))',text);g.wait_for_timeout(900);check(k+'snapshot brings back the machine and the project',f.evaluate('__studio8.page.running&&!__studio8.page.machine.cpu.halted&&new Set(__studio8.page.machine.pixels).size>=20') and f.evaluate('__studio8.project()')==q,len(text));f.click('#s8-tab-asm')
        f.click('button[data-id=a7800]');until(g,f,"__studio8.target==='a7800'&&__studio8.page.running");k=label+'a7800: ';f.click('#s8-tab-sprites');before=f.evaluate('JSON.stringify(__studio8.project().sprites)');box=f.locator('.s8-grid').bounding_box();g.mouse.click(box['x']+box['width']-8,box['y']+8);s=json.loads(before);now=f.evaluate('__studio8.project().sprites');check(k+'drawing',now[0]['rows'][0][-1]=='1' and now!=s,now[0]['rows'][0])
        f.click('.s8-edit button:has-text("1 = $")');f.click('.s8-palette button:nth-child(20)');check(k+'palette',f.evaluate('__studio8.project().sprites[0].colors[0]')==38);f.click('button:has-text("Nový sprite")');f.locator('.s8-fields, .s8-edit input').first.fill('kocka');f.locator('.s8-edit input').first.press('Enter');f.locator('.s8-grid').press('Space');n=f.evaluate('__studio8.project().sprites[2]');check(k+'new sprite from the keyboard',n['name']=='kocka' and n['rows'][0][0]=='1',n)
        project=f.evaluate('__studio8.project()');f.click('#s8-tab-asm');f.evaluate("()=>{__studio8.asm.text.value='*= $c000\\nstart: lda #1\\n lda blbost\\n';}");f.click('button:has-text("Jen přeložit")');g.wait_for_timeout(200);check(k+'error names the line','Řádek 3' in f.inner_text('.c68-message') and f.is_visible('#s8-panel-asm .c68-mark.bad'),f.inner_text('.c68-message'))
        f.evaluate('p=>__studio8.open(p)',project);check(k+'project comes back',f.evaluate('__studio8.project()')==project)
        if label=='page ':
            for text,end in (('⬇ .a78','.A78'),('⬇ .bin','.BIN'),('Uložit projekt','.json')):
                with g.expect_download() as d:f.click(f'button:has-text("{text}")')
                check(k+'download '+end,d.value.suggested_filename.endswith(end),d.value.suggested_filename)
            g.reload();g.wait_for_timeout(2500);check(k+'the work survives a reload',g.evaluate("__studio8.target==='a7800'&&__studio8.project().sprites.length===3"));f=g.main_frame
            for w in (390,800):g.set_viewport_size({'width':w,'height':900});g.wait_for_timeout(200);check(k+f'fits {w} px',g.evaluate('document.documentElement.scrollWidth<=innerWidth'),g.evaluate('document.documentElement.scrollWidth'))
        g.close()
    b.close()
check('no page errors',not errors,errors[:4]);sys.exit(bool(failed))
