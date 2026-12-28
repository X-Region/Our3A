from playwright.sync_api import sync_playwright
with sync_playwright() as api:
 b=api.chromium.launch(args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1160,height=720))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://127.0.0.1:4173/studio.html')
 p.wait_for_selector('#status',state='hidden')
 assert p.locator('section span').count()==6
 buttons=p.locator('#actions button')
 assert buttons.count()==21
 for btn in buttons.all():
  btn.click()
  assert btn.get_attribute('class')=='on'
 for label in ['瞄准','暂停','前进一帧','继续','射击']:
  p.get_by_role('button',name=label,exact=True).click()
 p.wait_for_timeout(600)
 p.screenshot(path='dist/previews/studio.png')
 assert not errors,errors
 b.close()
