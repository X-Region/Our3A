from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as api:
 b=api.chromium.launch(args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=860,height=560))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://127.0.0.1:4173/#game',wait_until="networkidle")
 p.keyboard.press('n')
 assert p.evaluate("localStorage.getItem('our3a-mute')")=='1'
 p.keyboard.press('n')
 p.keyboard.down('w')
 p.wait_for_function("Number(document.querySelector('#speed').textContent)>42")
 p.keyboard.up('w')
 p.keyboard.press('f')
 assert not p.locator('body.walking').count()
 p.keyboard.down('a')
 p.keyboard.down('Space')
 p.wait_for_function("Number(document.querySelector('#speed').textContent)<31")
 p.screenshot(path='dist/previews/slide.png')
 p.keyboard.up('a')
 p.wait_for_function("Number(document.querySelector('#speed').textContent)===0")
 p.keyboard.up('Space')
 p.keyboard.press('f')
 p.wait_for_selector('body.walking')
 assert not errors,errors
 print('sound toggle, speed gate, handbrake, stop and exit OK')
 b.close()
