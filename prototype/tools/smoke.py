from playwright.sync_api import sync_playwright
from PIL import Image
from pathlib import Path
out = Path(__file__).resolve().parents[1] / 'screenshots'
out.mkdir(exist_ok=True)
with sync_playwright() as api:
 b=api.chromium.launch(args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1360,height=800))
 p.on("pageerror",lambda e: print(str(e)[:500]))
 p.on("console",lambda m: print(m.text[:500]) if m.type=="error" else None)
 p.goto("http://127.0.0.1:5173",wait_until="networkidle")
 def snap(n,w):
  p.wait_for_timeout(550)
  p.screenshot(path=out/(n+'.png'))
  im=Image.open(out/(n+'.png'));im.thumbnail((w,850));im.save(out/(n+'-s.png'))
 snap('drive',940)
 p.keyboard.down('w');p.wait_for_timeout(1600);print(p.locator('#speed').inner_text());p.keyboard.up('w')
 p.keyboard.press('m');snap('map',820);p.locator('.citymap button').first.click()
 print(p.locator('h1').inner_text())
 p.keyboard.press('f');p.keyboard.press('g');snap('gift',680);p.locator('[data-tip="5"]').click()
 print(p.locator('#cash').inner_text())
 p.locator('.down').click();p.wait_for_timeout(900)
 snap('board',820)
 for t in range(6):p.locator('[data-tab="'+str(t)+'"]').click()
 p.locator('[data-tab="1"]').click()
 p.locator('.row .identity').first.click();snap('profile',720);p.locator('.entry').first.click()
 p.set_viewport_size(dict(width=390,height=844));snap('mobile',360)
 p.locator('.mini').click();snap('map-phone',360)
 p.locator('.citymap button').nth(4).click()
 p.locator('[data-do="join"]').click();snap('join',360)
 p.keyboard.press("Escape")
 p.locator('[data-do="help"]').click();snap('help',360)
 b.close()
