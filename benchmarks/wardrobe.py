from playwright.sync_api import sync_playwright
with sync_playwright() as api:
 b=api.chromium.launch(args=['--enable-unsafe-swiftshader'])
 p=b.new_page()
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://127.0.0.1:4173/#game',wait_until='networkidle')
 assert not p.evaluate("performance.getEntriesByType('resource').some(r=>r.name.endsWith('.glb'))")
 p.keyboard.press('k')
 assert p.locator('input[type=file]').count()==0
 assert p.locator('[data-skin]').count()==6
 p.locator('#use2').click()
 p.wait_for_selector('dialog',state='hidden')
 p.reload(wait_until='networkidle')
 p.keyboard.press('k')
 assert p.locator('.chosen').get_attribute('data-skin')=='claude'
 p.locator('#original').click()
 p.wait_for_selector('dialog',state='hidden')
 assert p.evaluate("localStorage.getItem('our3a-local-skin')")=='deepseek'
 assert not errors,errors
 print('built-ins only, lazy loading, persistence and reset OK')
 b.close()
