#!/usr/bin/env python3
"""Save the state on one page, load the file on another: every machine page, wrong files, a different sound rate. GPL-3.0-only."""
import json,os,shutil,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2];EXE=os.environ.get('CHROMIUM') or shutil.which('chromium') or shutil.which('google-chrome');failed=[];errors=[]
def check(n,ok,info=''):
    print(('ok   ' if ok else 'FAIL ')+n,info if not ok else '',flush=True)
    if not ok:failed.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=EXE,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    for d,name in (('c64','c64'),('atari8','xe'),('apple2','apple2'),('a7800','a7800'),('atari','atari'),('amiga','amiga')):
        c=b.new_context(accept_downloads=True);g=c.new_page();g.on('pageerror',lambda e:errors.append(str(e)[:200]));url=(ROOT/f'optional/{d}/index.html').as_uri();g.goto(url);g.wait_for_function(f'window.__{name}&&__{name}.running');g.wait_for_timeout(9000 if d in('atari','amiga') else 5000)
        with g.expect_download() as f:g.click('button:has-text("Uložit stav")')
        file=f'/tmp/{f.value.suggested_filename}';f.value.save_as(file);o=json.load(open(file));check(d+': file',o['format']=='mdjs-snapshot' and o['media'][0]['data'],list(o));print('     ',os.path.getsize(file)//1024,'KB')
        c2=b.new_context();h=c2.new_page();h.on('pageerror',lambda e:errors.append(str(e)[:200]));h.goto(url);h.wait_for_function(f'window.__{name}&&__{name}.running')
        inp=h.locator('input[accept=".json,application/json"]');inp.set_input_files(file);h.wait_for_function("document.querySelector('.m68-status').textContent.includes('Stav načtený')",timeout=15000)
        check(d+': goes on in another browser',h.evaluate(f'__{name}.running&&!__{name}.machine.cpu.halted&&new Set(__{name}.machine.pixels).size>1'));a=h.evaluate(f'__{name}.machine.cpu.cycles||__{name}.machine.cycles||__{name}.machine.clock');h.wait_for_timeout(1000);check(d+': time runs',h.evaluate(f'__{name}.machine.cpu.cycles||__{name}.machine.cycles||__{name}.machine.clock')>a);check(d+': the medium came along',o['media'][0]['name'] in h.inner_text('.m68-drive'))
        for bad,want in (('{}','není snapshot'),('nesmysl','platný JSON'),(json.dumps({**o,'machine':'jiny','title':'Jiný'}),'jinému stroji'),(json.dumps({**o,'rom':'1-1'}),'jinou ROM'),(json.dumps({**o,'state':{'plain':'e30='}}),'nejde načíst'),(json.dumps({**o,'version':2}),'novější')):
            inp.set_input_files({'name':'x.json','mimeType':'application/json','buffer':bad.encode()});h.wait_for_timeout(400);s=h.inner_text('.m68-status');check(d+': refuses, '+want,want in s,s);check(d+': and keeps running',h.evaluate(f'__{name}.running'))
        c.close();c2.close()
    b.close()
check('no page errors',not errors,errors[:3]);sys.exit(bool(failed))
