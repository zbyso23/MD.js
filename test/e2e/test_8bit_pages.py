#!/usr/bin/env python3
"""8-bit machine pages in a real browser, separately and inside index-ultra.html. GPL-3.0-only."""
import os,shutil,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2];EXE=os.environ.get('CHROMIUM') or shutil.which('chromium') or shutil.which('google-chrome');errors=[];failed=[]
def check(name,ok,info=''):
    print(('ok   ' if ok else 'FAIL ')+name,info,flush=True)
    if not ok:failed.append(name)
def frame(page,probe):
    for _ in range(150):
        for f in page.frames:
            try:
                if f.evaluate(probe):return f
            except Exception:pass
        page.wait_for_timeout(100)
    raise SystemExit('page did not load: '+probe)
TEXT="()=>{let s='';const r=__c64.machine.ram;for(let i=0;i<1000;i++){const c=r[1024+i]&127;s+=c<32?String.fromCharCode(c+64):c<64?String.fromCharCode(c):'.';}return s;}"
def c64(page,url,label):
    page.goto('about:blank');page.goto(url);f=frame(page,"typeof __c64!=='undefined'&&!!__c64.machine&&__c64.running")
    f.evaluate("()=>{window.__peak=0;const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){for(const v of this.buffer.getChannelData(0))window.__peak=Math.max(window.__peak,Math.abs(v));return o.apply(this,a);}}")
    f.locator('button.primary').first.click();page.wait_for_timeout(9000)
    check(label+' C64: demo runs with sound',f.evaluate("__peak>0.05&&new Set(__c64.machine.pixels).size>=12"),'peak %.2f, %s'%(f.evaluate('__peak'),f.locator('.m68-lights').inner_text()))
    f.locator('button',has_text='⏏').first.click();f.locator('button',has_text='Reset').first.click();page.wait_for_timeout(5500);f.locator('.m68-screen').click()
    page.keyboard.type('print"ahoj+8"',delay=70);page.keyboard.press('Enter',delay=70);page.wait_for_timeout(700);text=f.evaluate(TEXT)
    check(label+' C64: typing in BASIC','PRINT"AHOJ+8"' in text and 'AHOJ+8  ' in text.split('PRINT"AHOJ+8"')[-1],text.strip()[-90:])
def a7800(page,url,label):
    page.goto('about:blank');page.goto(url);f=frame(page,"typeof __a7800!=='undefined'&&!!__a7800.machine&&__a7800.running");f.locator('button.primary').first.click()
    f.locator('select').first.select_option('dream');f.locator('button',has_text='Reset').first.click();page.wait_for_timeout(3000);check(label+' A7800: the first scene is the plain console',f.evaluate("!__a7800.machine.dream.running&&new Set(__a7800.machine.pixels).size>14"),f.locator('.m68-lights').inner_text())
    page.wait_for_timeout(11000);check(label+' A7800: Dream opened the door',f.evaluate("__a7800.machine.dream.running&&!__a7800.machine.dream.crash&&new Set(__a7800.machine.pixels).size>30"),f.locator('.m68-lights').inner_text());page.screenshot(path='/tmp/a7800page.png')
    f.locator('button',has_text='TUNEL').first.click();page.wait_for_timeout(5000);page.keyboard.press('Space',delay=150);page.wait_for_timeout(1500);check(label+' A7800: the game starts from the keyboard',f.evaluate("[...__a7800.machine.dream.ram.subarray(0x11856,0x1185b)].every(c=>c===0x40+49)"),f.locator('.m68-lights').inner_text());page.keyboard.down('ArrowRight');page.wait_for_timeout(1500);page.keyboard.up('ArrowRight');page.screenshot(path='/tmp/game-page.png')
    f.locator('button',has_text='THE DUSK').first.click();page.wait_for_timeout(5000);page.keyboard.press('Space',delay=150);page.wait_for_timeout(5000);check(label+' A7800: the fox runs with Dream',f.evaluate("__a7800.machine.dream.running&&!__a7800.machine.dream.crash&&new Set(__a7800.machine.pixels).size>=18"),f.locator('.m68-lights').inner_text());page.locator('body').screenshot(path='/tmp/fox-page.png')
    f.locator('select').first.select_option('legacy');page.wait_for_timeout(1500);check(label+' A7800: without Dream',f.evaluate("!__a7800.machine.dream&&__a7800.running"))
XETEXT="()=>{let s='';const r=__xe.machine.ram,a=r[88]|r[89]<<8;for(let i=0;i<960;i++){const c=r[a+i]&127;s+=c<64?String.fromCharCode(c+32):c<96?'.':String.fromCharCode(c);}return s;}"
def xe(page,url,label):
    page.goto('about:blank');page.goto(url);f=frame(page,"typeof __xe!=='undefined'&&!!__xe.machine&&__xe.running")
    f.evaluate("()=>{window.__peak=0;const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){for(const v of this.buffer.getChannelData(0))window.__peak=Math.max(window.__peak,Math.abs(v));return o.apply(this,a);}}")
    f.locator('button',has_text='SOUMRAK').first.click();page.wait_for_timeout(6000);page.keyboard.press('Space',delay=150);page.wait_for_timeout(4000)
    check(label+' 130XE: the fox runs with sound',f.evaluate("__xe.machine.ram[0x80]===1&&__peak>0.05&&__peak<0.8&&new Set(__xe.machine.pixels).size>=18"),'peak %.2f, %s'%(f.evaluate('__peak'),f.locator('.m68-lights').inner_text()));page.locator('body').screenshot(path='/tmp/xe-page.png')
    f.locator('button',has_text='⏏').first.click();f.locator('button',has_text='Reset').first.click();page.wait_for_timeout(4000);f.locator('.m68-screen').click()
    page.keyboard.type('?"ahoj+";6*7',delay=70);page.keyboard.press('Enter',delay=70);page.wait_for_timeout(700);text=f.evaluate(XETEXT);check(label+' 130XE: typing in BASIC','AHOJ+42' in text,text.strip()[-90:])
A2TEXT="()=>{let s='';const r=__apple2.machine.main;for(let y=0;y<24;y++)for(let x=0;x<40;x++){const c=r[0x400+(y&7)*128+(y>>3)*40+x]&127;s+=String.fromCharCode(c<32?c+64:c);}return s;}"
def apple2(page,url,label):
    page.goto('about:blank');page.goto(url);f=frame(page,"typeof __apple2!=='undefined'&&!!__apple2.machine&&__apple2.running")
    f.evaluate("()=>{window.__peak=0;const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){for(const v of this.buffer.getChannelData(0))window.__peak=Math.max(window.__peak,Math.abs(v));return o.apply(this,a);}}")
    f.locator('select').first.select_option('colour');f.locator('button',has_text='Naše demo').first.click();page.wait_for_timeout(8000);check(label+' Apple IIe: demo runs with sound',f.evaluate("__peak>0.05&&new Set(__apple2.machine.pixels).size>=8"),'peak %.2f, %s'%(f.evaluate('__peak'),f.locator('.m68-lights').inner_text()));page.locator('body').screenshot(path='/tmp/a2-page.png')
    f.locator('select').first.select_option('green');page.wait_for_timeout(1500);f.locator('button',has_text='⏏').first.click();f.locator('button',has_text='Reset').first.click();page.wait_for_timeout(3000);f.locator('.m68-screen').click()
    page.keyboard.type('print "ahoj+";6*7',delay=70);page.keyboard.press('Enter',delay=70);page.wait_for_timeout(700);text=f.evaluate(A2TEXT);check(label+' Apple IIe: typing in BASIC on the green screen','AHOJ+42' in text and f.evaluate("new Set(__apple2.machine.pixels).size===2"),text.strip()[-90:])
    f.locator('select').first.select_option('colour');f.locator('button',has_text='HONZA').first.click();page.wait_for_timeout(12500);page.keyboard.press('Space',delay=700);page.wait_for_timeout(1500);room=f.evaluate('__apple2.machine.main[0x8b]')
    for _ in range(16):
        page.keyboard.press('Space',delay=300);page.wait_for_timeout(2600)
        if f.evaluate('__apple2.machine.main[0x8b]')==13:break
    x=f.evaluate('__apple2.machine.main[0x80]');page.wait_for_timeout(900);page.keyboard.down('ArrowRight');page.wait_for_timeout(1100);page.keyboard.up('ArrowRight');check(label+' Apple IIe: Honza runs from the arrows',room==12 and f.evaluate('__apple2.machine.main[0x8b]')==13 and f.evaluate('__apple2.machine.main[0x80]')>x+10,(room,x,f.evaluate('__apple2.machine.main[0x80]')));page.locator('body').screenshot(path='/tmp/honza-page.png')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=EXE,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']);page=b.new_page(viewport={'width':1280,'height':950});page.on('pageerror',lambda e:errors.append(str(e)))
    c64(page,(ROOT/'optional/c64/index.html').as_uri(),'page');page.screenshot(path='/tmp/c64page.png')
    if (ROOT/'index-ultra.html').exists():c64(page,(ROOT/'index-ultra.html').as_uri()+'#optional/c64/index.html','index-ultra')
    a7800(page,(ROOT/'optional/a7800/index.html').as_uri(),'page');a7800(page,(ROOT/'index-ultra.html').as_uri()+'#optional/a7800/index.html','index-ultra')
    xe(page,(ROOT/'optional/atari8/index.html').as_uri(),'page');xe(page,(ROOT/'index-ultra.html').as_uri()+'#optional/atari8/index.html','index-ultra')
    apple2(page,(ROOT/'optional/apple2/index.html').as_uri(),'page');apple2(page,(ROOT/'index-ultra.html').as_uri()+'#optional/apple2/index.html','index-ultra')
    b.close()
check('no page errors',not errors,errors[:3]);sys.exit(bool(failed))
