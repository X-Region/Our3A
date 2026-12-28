from pathlib import Path
from playwright.sync_api import sync_playwright
Path('dist/previews').mkdir(exist_ok=True)
with sync_playwright() as api:
 b=api.chromium.launch(args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1120,height=800))
 p.on('console',lambda m:print(m.text[:160]) if m.type=='error' else None)
 p.goto('http://127.0.0.1:4173/',wait_until='networkidle')
 p.get_by_text('加入建设',exact=False).first.click()
 p.wait_for_selector('#retry')
 print(p.locator('#jobs').inner_text()[:120])
 p.screenshot(path='dist/previews/tasks.png')
 assert p.locator('[data-slot]').count()==9
 p.locator('[data-slot="2"]').click()
 assert 'world/harbor/02.json' in p.locator('#jobs textarea').input_value()
 b.close()

