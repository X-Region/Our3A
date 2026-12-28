from pathlib import Path
from playwright.sync_api import sync_playwright
Path('dist/previews').mkdir(exist_ok=True)
with sync_playwright() as api:
 b=api.chromium.launch(args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1120,height=800))
 p.context.grant_permissions(['clipboard-read','clipboard-write'])
 def check_copy(command):
  p.locator('#copyJob').click()
  p.wait_for_function("()=>document.querySelector('#copyJob').textContent.includes('已复制')")
  copied=p.evaluate("navigator.clipboard.readText()")
  assert command in copied and copied.splitlines()==p.locator('#jobs textarea').input_value().splitlines()
 p.on('console',lambda m:print(m.text[:160]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:4173/',wait_until='networkidle')
 p.get_by_text('加入建设',exact=False).first.click()
 p.wait_for_selector('#retry')
 print(p.locator('#jobs').inner_text()[:120])
 p.wait_for_function("()=>location.hash==='#construction' && document.querySelector('#construction').getBoundingClientRect().top<10")
 assert p.evaluate("document.querySelector('#boards').nextElementSibling.id==='construction' && !document.querySelector('dialog[open]')")
 p.screenshot(path='dist/previews/tasks.png')
 assert p.locator('[data-slot]').count()==9
 for button in p.locator('[data-state=done]').all():
  button.click()
  check_copy('claim auto')
  assert '/pull/' in p.locator('#jobs a[href*="/pull/"]').get_attribute('href')
 if p.locator('[data-state=open]').count():
  slot=p.locator('[data-state=open]').first
  n=slot.get_attribute('data-slot')
  slot.click()
  check_copy('claim 0'+n)
  p.locator('#login').fill('test')
  p.keyboard.press('m')
  assert p.locator('#login').input_value()=='testm'
  assert f'world/harbor/0{n}.json' in p.locator('#jobs textarea').input_value()
 rows=p.request.get('http://127.0.0.1:4173/api/tasks').json()
 sizes=p.evaluate("performance.getEntriesByType('resource').filter(e=>e.name.includes('districts/')).map(e=>[e.name,e.encodedBodySize])")
 index=p.evaluate("async()=>await (await fetch('/districts/index.json.br')).json()")
 for job in rows:
  if job['state']!='done':continue
  item=index[job['n']-1]
  assert item['bytes']==job['bytes']
  p.locator('#construction a[href="#game"]').click()
  p.wait_for_function("()=>Math.abs(document.querySelector('#game').getBoundingClientRect().top)<1")
  p.keyboard.press('m')
  p.locator('.pin').nth(job['n']-1).click()
  p.wait_for_function("path=>performance.getEntriesByType('resource').some(e=>e.name.endsWith(path))",arg=item['path'])
  actual=p.evaluate("path=>performance.getEntriesByType('resource').find(e=>e.name.endsWith(path)).encodedBodySize",item['path'])
  assert actual==job['bytes']
  print('Verified',job['n'],actual)
  p.get_by_text('加入建设',exact=False).first.click()
  p.wait_for_selector('#retry')
 p.set_viewport_size(dict(width=390,height=844))
 p.locator('#construction').scroll_into_view_if_needed()
 assert p.evaluate("document.querySelector('#jobs').scrollWidth<=document.querySelector('#jobs').clientWidth")
 b.close()
