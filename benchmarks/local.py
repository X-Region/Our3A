from playwright.sync_api import sync_playwright
from pathlib import Path
out=Path('dist/previews')
out.mkdir(exist_ok=True)
with sync_playwright() as api:
 b=api.chromium.launch(args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1200,height=740))
 errors=[]
 p.on("pageerror",lambda e: errors.append(str(e)))
 p.on("console",lambda m: errors.append(m.text[:300]) if m.type=="error" else None)
 p.goto("http://127.0.0.1:4173/#game",wait_until="networkidle")
 def snap(n):
  p.screenshot(path=out/(n+'.png'))
 def packs():
  return p.evaluate("performance.getEntriesByType('resource').filter(r=>r.name.includes('districts/') && !r.name.includes('index.json')).map(r=>r.encodedBodySize)")
 print(errors, packs())
 snap('drive')
 assert '失败' not in p.locator('#network').inner_text() and 3<=len(packs())<=5 and min(packs())>0 and not errors
 p.locator('#race').click()
 p.keyboard.down('w')
 try:
  p.wait_for_function("document.querySelector('#race').textContent.includes('2/5')",timeout=45000)
  snap('challenge')
  p.wait_for_function("document.querySelector('#name').textContent==='珊瑚湾'",timeout=25000)
 finally:
  p.keyboard.up('w')
 p.locator('#network').click()
 snap('traffic')
 print(packs(),errors)
 assert 7<=len(packs())<=9
 p.keyboard.press('Escape')
 p.keyboard.press('m')
 p.locator('.pin').first.click()
 assert p.locator('#name').inner_text()=='星港大道'
 p.locator('.down').click()
 p.wait_for_timeout(900)
 snap('board')
 for n in range(6):p.locator('[data-tab="'+str(n)+'"]').click()
 p.locator('[data-tab="1"]').click()
 p.locator('.identity').first.click()
 p.locator('.entry').first.click()
 p.set_viewport_size(dict(width=390,height=844))
 p.wait_for_timeout(600)
 snap('mobile')
 assert not errors, errors
 b.close()



