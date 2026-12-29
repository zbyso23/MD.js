#!/usr/bin/env python3
"""G3P demo on the pages of the C64, Atari XE and ZX in a real browser, separately and inside index-ultra.html. GPL-3.0-only."""
import os,shutil,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2];EXE=os.environ.get('CHROMIUM') or shutil.which('chromium') or shutil.which('google-chrome');OUT=os.environ.get('SHOTS');errors=[];failed=[]
def check(name,ok,info=''):
    print(('ok   ' if ok else 'FAIL ')+name,info,flush=True)
    if not ok:failed.append(name)
def frame(page,probe):
    for _ in range(200):
        for f in page.frames:
            try:
                if f.evaluate(probe):return f
            except Exception:pass
        page.wait_for_timeout(100)
    raise SystemExit('page did not load: '+probe)
def shot(f,sel,name):
    if OUT:f.locator(sel).first.screenshot(path=f'{OUT}/{name}.png')
def eight(page,url,label,var):
    page.goto('about:blank');page.goto(url);f=frame(page,f"typeof {var}!=='undefined'&&!!{var}.machine&&{var}.running")
    check(label+': no card at first',f.evaluate(f"!{var}.machine.g3p"))
    f.get_by_role('button',name='Demo G3P').click()
    f.wait_for_function(f"{var}.machine&&{var}.machine.g3p&&{var}.machine.g3p.stats.frames>60",timeout=60000)
    check(label+': demo runs with the card',f.evaluate(f"{var}.machine.g3p.code===0&&{var}.running"),f.evaluate(f"{var}.machine.g3p.stats.frames"))
    shot(f,'canvas',label.replace(' ','-'))
    for game in ('STINY','SERPENTINA','BOXER LEAGUE'):
        f.locator('button',has_text=game).first.click();f.wait_for_function(f"{var}.running&&{var}.machine&&{var}.machine.g3p&&{var}.machine.g3p.stats.frames>40",timeout=90000);check(label+': '+game+' runs',f.evaluate(f"{var}.machine.g3p.code===0"));shot(f,'canvas',label.replace(' ','-')+'-'+game.lower().replace(' ','-'))
    o=f.evaluate(f"async()=>{{const o=await {var}.snapshot();const n=o.card;await {var}.restore(o);return [n,!!{var}.machine.g3p,{var}.machine.g3p.stats.frames>30];}}");check(label+': snapshot keeps the card',o==['g3p',True,True],o)
    f.get_by_label('Rozšiřující konektor').select_option('');f.wait_for_function(f"{var}.machine&&!{var}.machine.g3p&&{var}.running",timeout=30000);check(label+': card out',True)
def zx(page,url,label):
    page.goto('about:blank');page.goto(url);f=frame(page,"!!document.querySelector('.mdzx-canvas')");f.get_by_role('button',name='Demo G3P').click()
    seen=lambda:f.evaluate("()=>{const c=document.querySelector('.mdzx-canvas'),d=c.getContext('2d').getImageData(32,24,256,192).data,s=new Set();for(let i=0;i<d.length;i+=4)s.add(d[i]<<16|d[i+1]<<8|d[i+2]);return s.size;}")
    n=0
    for _ in range(60):
        page.wait_for_timeout(1000);n=seen()
        if n>=7:break
    check(label+': demo from the tape',n>=7,n);shot(f,'.mdzx-canvas',label.replace(' ','-'))
    f.get_by_role('button',name='Hra STINY').click();n=99
    for _ in range(60):
        page.wait_for_timeout(1000);n=seen()
        if n>=6:break
    page.wait_for_timeout(1500);check(label+': STINY from the tape',n>=6,n);shot(f,'.mdzx-canvas',label.replace(' ','-')+'-stiny')
    f.get_by_role('button',name='Hra SERPENTINA').click();page.wait_for_timeout(9000);n=seen();check(label+': SERPENTINA from the tape',n>=6,n);shot(f,'.mdzx-canvas',label.replace(' ','-')+'-serpentina')
    f.get_by_role('button',name='SERPENTINE DELUXE').click();page.wait_for_timeout(16000);n=seen();check(label+': SERPENTINE DELUXE from the tape',n>=6,n);shot(f,'.mdzx-canvas',label.replace(' ','-')+'-deluxe')
    f.get_by_role('button',name='BOXER LEAGUE').click();page.wait_for_timeout(12000);n=seen();check(label+': BOXER LEAGUE from the tape',n>=6,n);shot(f,'.mdzx-canvas',label.replace(' ','-')+'-boxer')
    f.get_by_role('button',name='BOXER DEMO').click();page.wait_for_timeout(12000);n=seen();check(label+': BOXER DEMO from the tape',n>=6,n);shot(f,'.mdzx-canvas',label.replace(' ','-')+'-boxer-demo')
    f.get_by_role('button',name='RACE SUB-87').click();page.wait_for_timeout(24000);n=seen();check(label+': RACE SUB-87 from the tape',n>=6,n);shot(f,'.mdzx-canvas',label.replace(' ','-')+'-sub87')
    f.get_by_role('button',name='LOADING GAMES').click();page.wait_for_timeout(16000);n=seen();check(label+': LOADING GAMES from the tape',n>=4,n);shot(f,'.mdzx-canvas',label.replace(' ','-')+'-loading')
def amiga(page,url,label):
    page.goto('about:blank');page.goto(url);f=frame(page,"typeof __amiga!=='undefined'&&!!__amiga.machine&&__amiga.running");check(label+': no card at first',f.evaluate("!__amiga.machine.g3p"))
    f.get_by_role('button',name='Hra STINY').click();f.wait_for_function("__amiga.machine&&__amiga.machine.g3p&&__amiga.machine.g3p.stats.frames>30",timeout=120000);f.locator('.m68-screen').click();page.keyboard.press('ControlRight',delay=200);page.wait_for_timeout(5000)
    check(label+': the duel is on',f.evaluate("__amiga.machine.g3p.code===0&&__amiga.running&&__amiga.machine.chip[0x118]===0"),f.locator('.m68-lights').inner_text());shot(f,'canvas',label.replace(' ','-'));f.get_by_label('Rozšiřující konektor').select_option('');f.wait_for_function("__amiga.machine&&!__amiga.machine.g3p",timeout=30000);check(label+': card out',True)
def atari(page,url,label):
    page.goto('about:blank');page.goto(url);f=frame(page,"typeof __atari!=='undefined'&&!!__atari.machine&&__atari.running");check(label+': no card at first',f.evaluate("!__atari.machine.g3p"))
    f.get_by_role('button',name='Hra STINY').click();f.wait_for_function("__atari.machine&&__atari.machine.g3p&&__atari.machine.g3p.stats.frames>30",timeout=120000);f.locator('.m68-screen').click();page.keyboard.press('ControlRight',delay=200);page.wait_for_timeout(5000)
    check(label+': the duel is on',f.evaluate("__atari.machine.g3p.code===0&&__atari.running&&__atari.machine.ram[0x608]===0"),f.locator('.m68-lights').inner_text());shot(f,'canvas',label.replace(' ','-'));f.get_by_label('Rozšiřující konektor').select_option('');f.wait_for_function("__atari.machine&&!__atari.machine.g3p",timeout=30000);check(label+': card out',True)
def dream(page,url,label):
    page.goto('about:blank');page.goto(url);f=frame(page,"typeof __a7800!=='undefined'&&!!__a7800.machine&&__a7800.running");check(label+': no card at first',f.evaluate("!__a7800.machine.dream.g3p"))
    f.locator('button',has_text='STINY').first.click();f.wait_for_function("__a7800.machine&&__a7800.machine.dream.g3p&&__a7800.machine.dream.g3p.stats.frames>100",timeout=60000);f.locator('.m68-screen').click();page.keyboard.press('Space',delay=200);page.wait_for_timeout(5000);check(label+': the fighters move',f.evaluate("__a7800.machine.dream.g3p.code===0&&__a7800.running"),f.locator('.m68-lights').inner_text());shot(f,'canvas',label.replace(' ','-'))
    f.get_by_label('Rozšiřující konektor').select_option('');f.wait_for_function("__a7800.machine&&!__a7800.machine.dream.g3p",timeout=30000);f.locator('button',has_text='TUNEL').first.click();f.wait_for_function("__a7800.machine&&__a7800.machine.dream.running",timeout=30000);check(label+': card out, TUNEL still runs',True)
def deluxe(page,url,label,var,card,probe):
    page.goto('about:blank');page.goto(url);f=frame(page,f"typeof {var}!=='undefined'&&!!{var}.machine&&{var}.running")
    f.locator('button',has_text='DELUXE').first.click();f.wait_for_function(f"{var}.machine&&{var}.machine{card}&&{var}.machine{card}.stats.frames>20&&{var}.machine{probe}===9",timeout=120000);f.locator('.m68-screen').click();key='Space' if 'Dream' in label else 'ControlRight'
    page.keyboard.press(key,delay=250);page.wait_for_timeout(5500);page.keyboard.down('ArrowUp');page.wait_for_timeout(4500);check(label+': DELUXE drives',f.evaluate(f"{var}.machine{card}.code===0&&{var}.machine{probe}===1"),f.locator('.m68-lights').inner_text());shot(f,'canvas',label.replace(' ','-')+'-deluxe');page.keyboard.up('ArrowUp');f.get_by_label('Rozšiřující konektor').select_option('');f.wait_for_function(f"{var}.machine&&!{var}.machine{card}",timeout=30000) # the page remembers the card
def sub87(page,url,label,var,card,probe,name='RACE SUB-87'):
    page.goto('about:blank');page.goto(url);f=frame(page,f"typeof {var}!=='undefined'&&!!{var}.machine&&{var}.running")
    f.locator('button',has_text=name).first.click();f.wait_for_function(f"{var}.machine&&{var}.machine{card}&&{var}.machine{card}.stats.frames>20&&{var}.machine{probe}[23]===0x87",timeout=120000);f.locator('.m68-screen').click();shot(f,'canvas',label.replace(' ','-')+'-sub87')
    page.keyboard.press('Space' if 'Dream' in label else 'ControlRight',delay=250);f.wait_for_function(f"{var}.machine{probe}[0]===1",timeout=20000);page.wait_for_timeout(3000);check(label+': RACE SUB-87',f.evaluate(f"{var}.machine{card}.code===0&&{var}.running"),f.locator('.m68-lights').inner_text());f.get_by_label('Rozšiřující konektor').select_option('');f.wait_for_function(f"{var}.machine&&!{var}.machine{card}",timeout=30000)
def boxer(page,url,label):
    page.goto('about:blank');page.goto(url);f=frame(page,"typeof __a7800!=='undefined'&&!!__a7800.machine&&__a7800.running")
    f.locator('button',has_text='BOXER LEAGUE').first.click();f.wait_for_function("__a7800.machine&&__a7800.machine.dream.g3p&&__a7800.machine.dream.g3p.stats.frames>100",timeout=60000);f.locator('.m68-screen').click();shot(f,'canvas',label.replace(' ','-')+'-boxer')
    page.keyboard.press('Space',delay=200);f.wait_for_function("__a7800.machine.dream.ram[0x100]===1",timeout=20000);page.wait_for_timeout(700);page.keyboard.press('Space',delay=200);f.wait_for_function("__a7800.machine.dream.ram[0x100]===2",timeout=20000);check(label+': BOXER LEAGUE, the ladder',f.evaluate("__a7800.machine.dream.g3p.code===0&&__a7800.running"),f.locator('.m68-lights').inner_text());f.get_by_label('Rozšiřující konektor').select_option('');f.wait_for_function("__a7800.machine&&!__a7800.machine.dream.g3p",timeout=30000)
def boxer_disk(page,url,label,var,probe):
    page.goto('about:blank');page.goto(url);f=frame(page,f"typeof {var}!=='undefined'&&!!{var}.machine&&{var}.running")
    f.locator('button',has_text='BOXER LEAGUE').first.click();f.wait_for_function(f"{var}.machine&&{var}.machine.g3p&&{var}.machine.g3p.stats.frames>20&&{var}.machine{probe}[7]===10",timeout=120000);f.locator('.m68-screen').click();shot(f,'canvas',label.replace(' ','-')+'-boxer')
    page.keyboard.press('ControlRight',delay=250);f.wait_for_function(f"{var}.machine{probe}[0]===1",timeout=20000);check(label+': BOXER LEAGUE, choosing',f.evaluate(f"{var}.machine.g3p.code===0&&{var}.running"),f.locator('.m68-lights').inner_text());f.get_by_label('Rozšiřující konektor').select_option('');f.wait_for_function(f"{var}.machine&&!{var}.machine.g3p",timeout=30000)
def boxer_demo(page,url,label,var,card,probe,last):
    page.goto('about:blank');page.goto(url);f=frame(page,f"typeof {var}!=='undefined'&&!!{var}.machine&&{var}.running")
    f.get_by_role('button',name='BOXER DEMO').click();f.wait_for_function(f"{var}.machine&&{var}.machine{card}&&{var}.machine{card}.stats.frames>20&&{var}.machine{probe}[7]==={last}",timeout=120000);page.wait_for_timeout(1500);check(label+': BOXER DEMO beside the full game',f.evaluate(f"{var}.machine{card}.code===0&&{var}.running"),f.locator('button',has_text='BOXER LEAGUE').count());shot(f,'canvas',label.replace(' ','-')+'-boxer-demo');f.get_by_label('Rozšiřující konektor').select_option('');f.wait_for_function(f"{var}.machine&&!{var}.machine{card}",timeout=30000)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=EXE,args=['--autoplay-policy=no-user-gesture-required','--allow-file-access-from-files']);page=b.new_page(viewport={'width':1100,'height':950});page.on('pageerror',lambda e:errors.append(str(e)))
    base='file://'+str(ROOT)+'/';one=sys.argv[1] if len(sys.argv)>1 else base+'index-ultra.html'
    for kind,make in (('file',lambda q:base+q),('ultra',lambda q:one+'#'+q)):
        eight(page,make('optional/c64/index.html'),kind+' C64','__c64');eight(page,make('optional/atari8/index.html'),kind+' XE','__xe');zx(page,make('zx-ultra.html'),kind+' ZX');amiga(page,make('optional/amiga/index.html'),kind+' Amiga');atari(page,make('optional/atari/index.html'),kind+' ST');dream(page,make('optional/a7800/index.html'),kind+' Dream');boxer(page,make('optional/a7800/index.html'),kind+' Dream');boxer_disk(page,make('optional/atari/index.html'),kind+' ST','__atari','.ram.subarray(0x600)');boxer_disk(page,make('optional/amiga/index.html'),kind+' Amiga','__amiga','.chip.subarray(0x110)')
        for q,n,var,card,probe,last in (('a7800','Dream','__a7800','.dream.g3p','.dream.ram.subarray(0x100)',10),('atari','ST','__atari','.g3p','.ram.subarray(0x600)',10),('amiga','Amiga','__amiga','.g3p','.chip.subarray(0x110)',10),('c64','C64','__c64','.g3p','.ram.subarray(0x2f0)',5),('atari8','XE','__xe','.g3p','.ram.subarray(0x600)',5)):boxer_demo(page,make('optional/'+q+'/index.html'),kind+' '+n,var,card,probe,last)
        sub87(page,make('optional/a7800/index.html'),kind+' Dream','__a7800','.dream.g3p','.dream.ram.subarray(0x100)');sub87(page,make('optional/amiga/index.html'),kind+' Amiga','__amiga','.g3p','.chip.subarray(0x110)');sub87(page,make('optional/atari/index.html'),kind+' ST','__atari','.g3p','.ram.subarray(0x600)');sub87(page,make('optional/atari/index.html'),kind+' ST demo','__atari','.g3p','.ram.subarray(0x600)','SUB-87 DEMO');sub87(page,make('optional/c64/index.html'),kind+' C64','__c64','.g3p','.ram.subarray(0x2f0)');sub87(page,make('optional/atari8/index.html'),kind+' XE','__xe','.g3p','.ram.subarray(0x600)')
        deluxe(page,make('optional/a7800/index.html'),kind+' Dream','__a7800','.dream.g3p','.dream.ram[0x100]');deluxe(page,make('optional/atari/index.html'),kind+' ST','__atari','.g3p','.ram[0x600]');deluxe(page,make('optional/amiga/index.html'),kind+' Amiga','__amiga','.g3p','.chip[0x110]')
        deluxe(page,make('optional/c64/index.html'),kind+' C64','__c64','.g3p','.ram[0x2f0]');deluxe(page,make('optional/atari8/index.html'),kind+' XE','__xe','.g3p','.ram[0x600]')
    b.close()
check('no page errors',not errors,errors[:3])
sys.exit(1 if failed else 0)
