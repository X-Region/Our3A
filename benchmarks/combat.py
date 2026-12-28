from playwright.sync_api import sync_playwright
from pathlib import Path
out=Path('dist/previews')
out.mkdir(exist_ok=True)
with sync_playwright() as api:
 b=api.chromium.launch(args=['--enable-unsafe-swiftshader'])
 ctx=b.new_context(viewport=dict(width=1024,height=660))
 errors=[]
 def start():
  p=ctx.new_page()
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto('http://127.0.0.1:4173/#game',wait_until='networkidle')
  p.keyboard.press('f')
  p.wait_for_selector('body.walking')
  return p
 p=start()
 p.wait_for_selector('#reticle.lock')
 print(p.evaluate("document.elementFromPoint(512,330).outerHTML.slice(0,100)"))
 p.screenshot(path=out/'foot.png')
 p.mouse.move(512,330)
 p.mouse.down(button='right')
 p.wait_for_selector('body[data-motion=aim]')
 p.wait_for_timeout(450)
 p.screenshot(path=out/'aim.png')
 p.mouse.down()
 p.wait_for_function("document.querySelector('#vitals').textContent.includes('击倒 1')",timeout=18000)
 p.mouse.up()
 p.mouse.up(button='right')
 p.keyboard.press('r')
 p.wait_for_function("document.querySelector('#ammo').textContent.includes('16 / 16')")
 print('solo OK')
 p.keyboard.press('f')
 p.wait_for_selector('body.walking',state='detached')
 p.keyboard.press('v')
 p.keyboard.press('f')
 q=start()
 for page in (p,q):
  page.wait_for_function("document.querySelector('#vitals').textContent.includes('双人')")
  page.wait_for_selector('#reticle.lock')
 for shooter,victim in ((q,p),(p,q)):
  shooter.bring_to_front()
  hp=victim.locator('#vitals').text_content()
  shooter.mouse.click(512,330)
  victim.wait_for_function("s=>document.querySelector('#vitals').textContent!==s",arg=hp,timeout=8000)
  print(hp,'=>',victim.locator('#vitals').text_content())
 assert not errors,errors
 b.close()
